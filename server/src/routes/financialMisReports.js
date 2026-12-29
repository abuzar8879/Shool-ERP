import { assignmentInclude, assignmentScope, paymentSummary } from "./feeCollections.js";

function fail(res, status, error) { return res.status(status).json({ error }); }
const text = (value) => typeof value === "string" ? value.trim() : "";
const cents = (value) => Math.round(Number(value || 0) * 100);
const dollars = (value) => Number((value / 100).toFixed(2));
const reportInclude = {
  ...assignmentInclude,
  application: { include: { payments: { where: { purpose: "ADMISSION_FEE" }, include: { receipt: true, reversal: true } } } },
};

function postedAdmissionPayments(assignment) {
  return (assignment.application?.payments || []).filter((payment) => payment.purpose === "ADMISSION_FEE" && payment.status === "POSTED" && !payment.reversal);
}

function legacyPaidCents(assignment) {
  return postedAdmissionPayments(assignment).reduce((sum, payment) => sum + cents(payment.amount), 0);
}

function headKey(feeHeadId, feeHeadName) { return String(feeHeadId || `name:${feeHeadName || "Unallocated Fee"}`); }
function todayDate() { return new Date().toISOString().slice(0, 10); }

function installmentOverdueCents(assignment, today) {
  let remainingLegacy = legacyPaidCents(assignment);
  let overdue = 0;
  const installments = [...(assignment.installments || [])].sort((left, right) => left.installmentNumber - right.installmentNumber);
  for (const item of installments) {
    const amount = cents(item.amount);
    const savedPaid = Math.min(amount, cents(item.paidAmount));
    const legacyAllocated = Math.min(Math.max(0, amount - savedPaid), remainingLegacy);
    remainingLegacy -= legacyAllocated;
    const unpaid = Math.max(0, amount - savedPaid - legacyAllocated);
    const due = item.dueAt instanceof Date ? item.dueAt.toISOString().slice(0, 10) : String(item.dueAt || "").slice(0, 10);
    if (due && due < today) overdue += unpaid;
  }
  return overdue;
}

export function registerFinancialMisReportRoutes(app, prisma) {
  app.get("/api/financial-mis-reports", async (req, res, next) => {
    const academicYearId = text(req.query.academicYearId);
    const classId = text(req.query.classId);
    if (!academicYearId) return fail(res, 400, "Academic Year is required to load Financial MIS Reports.");
    try {
      const where = { ...assignmentScope(req.auth.schoolId), academicYearId };
      if (classId) where.classId = classId;
      const assignments = await prisma.studentFeeAssignment.findMany({ where, include: reportInclude, take: 20000 });
      const today = todayDate();
      const classes = new Map();
      const heads = new Map();
      const students = new Map();
      let totalExpectedCents = 0;
      let totalCollectedCents = 0;
      let totalOutstandingCents = 0;
      let totalOverdueCents = 0;
      let demoCollectedCents = 0;
      let fullPaymentMissingDueDateBalanceCents = 0;

      for (const assignment of assignments) {
        const summary = paymentSummary(assignment);
        const expected = cents(summary.totalAmount);
        const normalCollected = cents(summary.paidAmount);
        const lateCollected = cents(summary.lateFeePaid);
        const collected = normalCollected + lateCollected;
        const outstanding = cents(summary.balance);
        totalExpectedCents += expected;
        totalCollectedCents += collected;
        totalOutstandingCents += outstanding;
        if (assignment.paymentType === "FULL") fullPaymentMissingDueDateBalanceCents += outstanding;
        else totalOverdueCents += installmentOverdueCents(assignment, today);

        const className = assignment.schoolClass.name;
        if (!classes.has(assignment.classId)) classes.set(assignment.classId, { classId: assignment.classId, className, students: new Set(), expectedCents: 0, collectedCents: 0, lateFeeCents: 0, outstandingCents: 0 });
        const classRow = classes.get(assignment.classId);
        classRow.students.add(assignment.studentId);
        classRow.expectedCents += expected;
        classRow.collectedCents += collected;
        classRow.lateFeeCents += lateCollected;
        classRow.outstandingCents += outstanding;

        const snapshot = Array.isArray(assignment.feeSnapshot) ? assignment.feeSnapshot : [];
        const assignmentHeadKeys = new Set();
        const remainingByHead = new Map();
        for (const line of snapshot) {
          const key = headKey(line.feeHeadId, line.name);
          if (assignmentHeadKeys.has(key)) continue;
          assignmentHeadKeys.add(key);
          remainingByHead.set(key, cents(line.amount));
          if (!heads.has(key)) heads.set(key, { feeHeadId: line.feeHeadId || null, feeHeadName: line.name || "Unallocated Fee", expectedCents: 0, collectedCents: 0 });
          heads.get(key).expectedCents += cents(line.amount);
        }
        const collectHeadAmount = (key, amountCents) => {
          let head = heads.get(key);
          if (!head) {
            const detail = (assignment.feeReceipts || []).flatMap((receipt) => receipt.details || []).find((line) => headKey(line.feeHeadId, line.feeHeadNameSnapshot) === key);
            if (!detail) return;
            head = { feeHeadId: detail.feeHeadId || null, feeHeadName: detail.feeHeadNameSnapshot || "LATE FEES", expectedCents: 0, collectedCents: 0 };
            heads.set(key, head);
          }
          head.collectedCents += amountCents;
          if (remainingByHead.has(key)) remainingByHead.set(key, Math.max(0, remainingByHead.get(key) - amountCents));
        };
        const allocateWithoutDetails = (amountCents) => {
          let remaining = amountCents;
          for (const [key, available] of remainingByHead) {
            if (remaining <= 0) break;
            const allocated = Math.min(remaining, available);
            if (allocated) collectHeadAmount(key, allocated);
            remaining -= allocated;
          }
        };

        for (const receipt of assignment.feeReceipts || []) {
          if (receipt.status !== "SUCCESS") continue;
          if (receipt.isDemo || receipt.paymentMode === "ONLINE_QR_DEMO") demoCollectedCents += cents(receipt.amount);
          if (receipt.details?.length) {
            for (const detail of receipt.details) {
              const key = headKey(detail.feeHeadId, detail.feeHeadNameSnapshot);
              collectHeadAmount(key, cents(detail.amount));
            }
          } else allocateWithoutDetails(cents(receipt.amount));
        }
        for (const payment of postedAdmissionPayments(assignment)) {
          demoCollectedCents += cents(payment.amount);
          const admission = snapshot.find((line) => /admission/i.test(line.name || "")) || snapshot[0];
          if (admission) collectHeadAmount(headKey(admission.feeHeadId, admission.name), cents(payment.amount));
        }

        if (!students.has(assignment.studentId)) students.set(assignment.studentId, { expectedCents: 0, collectedCents: 0, lateFeeCents: 0, outstandingCents: 0 });
        const studentTotals = students.get(assignment.studentId);
        studentTotals.expectedCents += expected;
        studentTotals.collectedCents += normalCollected;
        studentTotals.lateFeeCents += lateCollected;
        studentTotals.outstandingCents += outstanding;
      }

      const classRows = [...classes.values()].sort((left, right) => left.className.localeCompare(right.className, "en", { sensitivity: "base" })).map((row) => ({
        classId: row.classId, className: row.className, students: row.students.size,
        expected: dollars(row.expectedCents), collected: dollars(row.collectedCents), lateFees: dollars(row.lateFeeCents), outstanding: dollars(row.outstandingCents),
        collectionPercent: row.expectedCents > 0 ? Number((row.collectedCents * 100 / row.expectedCents).toFixed(2)) : 0,
      }));
      const feeHeadRows = [...heads.values()].sort((left, right) => left.feeHeadName.localeCompare(right.feeHeadName, "en", { sensitivity: "base" })).map((row) => ({
        feeHeadId: row.feeHeadId, feeHeadName: row.feeHeadName, expected: dollars(row.expectedCents), collected: dollars(row.collectedCents), outstanding: dollars(Math.max(0, row.expectedCents - row.collectedCents)),
      }));
      const statusRows = [
        { status: "Fully Paid", key: "fullyPaid" },
        { status: "Partly Paid", key: "partlyPaid" },
        { status: "Not Paid", key: "notPaid" },
      ].map(({ status, key }) => {
        const matching = [...students.values()].filter((row) => (row.outstandingCents === 0 ? "fullyPaid" : row.collectedCents > 0 ? "partlyPaid" : "notPaid") === key);
        return { status, count: matching.length, outstanding: dollars(matching.reduce((sum, row) => sum + row.outstandingCents, 0)) };
      });
      statusRows.push({ status: "Total", count: students.size, outstanding: dollars(totalOutstandingCents) });

      res.json({
        totalExpected: dollars(totalExpectedCents),
        totalCollected: dollars(totalCollectedCents),
        totalLateFees: dollars([...students.values()].reduce((sum, row) => sum + row.lateFeeCents, 0)),
        totalOutstanding: dollars(totalOutstandingCents),
        totalOverdue: dollars(totalOverdueCents),
        totalStudents: students.size,
        collectionPercent: totalExpectedCents > 0 ? Number((totalCollectedCents * 100 / totalExpectedCents).toFixed(2)) : 0,
        demoCollected: dollars(demoCollectedCents),
        fullPaymentMissingDueDateBalance: dollars(fullPaymentMissingDueDateBalanceCents),
        classes: classRows,
        feeHeads: feeHeadRows,
        studentStatuses: statusRows,
      });
    } catch (error) { next(error); }
  });
}
