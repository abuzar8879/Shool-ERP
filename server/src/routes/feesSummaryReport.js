import { assignmentInclude, assignmentScope } from "./feeCollections.js";

function fail(res, status, error) { return res.status(status).json({ error }); }
const text = (value) => typeof value === "string" ? value.trim() : "";
const cents = (value) => Math.round(Number(value || 0) * 100);
const money = (value) => Number((value / 100).toFixed(2));
const modes = [
  { key: "CASH", label: "Cash" },
  { key: "CHEQUE", label: "Cheque" },
  { key: "DD", label: "DD" },
  { key: "ONLINE_QR_DEMO", label: "Online QR (Demo)" },
];
function legacyMode(label = "") {
  const value = String(label).toLowerCase();
  if (value.includes("cash")) return "CASH";
  if (value.includes("cheque")) return "CHEQUE";
  if (value === "dd" || value.includes("demand draft")) return "DD";
  return "ONLINE_QR_DEMO";
}

const reportInclude = {
  ...assignmentInclude,
  application: { include: { payments: { where: { purpose: "ADMISSION_FEE" }, include: { receipt: true, reversal: true } } } },
};

export function registerFeesSummaryReportRoutes(app, prisma) {
  app.get("/api/fees-summary-report", async (req, res, next) => {
    const academicYearId = text(req.query.academicYearId);
    const classId = text(req.query.classId);
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required to load the Fees Summary Report.");
    try {
      const assignments = await prisma.studentFeeAssignment.findMany({
        where: { ...assignmentScope(req.auth.schoolId), academicYearId, classId },
        include: reportInclude,
        take: 20000,
      });
      const uniqueStudents = new Set();
      const headGroups = new Map();
      let grandTotalCents = 0;
      let receivedCents = 0;
      let lateFeeCollectedCents = 0;
      const lateFeeStudentIds = new Set();
      let pendingChequeDdCents = 0;
      const paymentModes = new Map(modes.map((mode) => [mode.key, { mode: mode.label, receiptCount: 0, amountCents: 0 }]));
      const receiptNumbers = [];
      const seenReceipts = new Set();
      const addReceipt = ({ key, number, mode, amount, lateFeeAmount = 0, sortDate }) => {
        const amountCents = cents(amount);
        const lateCents = cents(lateFeeAmount);
        receivedCents += amountCents;
        lateFeeCollectedCents += lateCents;
        const summary = paymentModes.get(mode) || paymentModes.get("ONLINE_QR_DEMO");
        summary.receiptCount += 1;
        summary.amountCents += amountCents;
        if (number && !seenReceipts.has(number)) { receiptNumbers.push({ number, sortDate, key }); seenReceipts.add(number); }
      };

      for (const assignment of assignments) {
        uniqueStudents.add(assignment.studentId);
        const assignmentTotalCents = cents(assignment.totalAmount);
        grandTotalCents += assignmentTotalCents;
        const snapshotLines = Array.isArray(assignment.feeSnapshot) ? assignment.feeSnapshot : [];
        const seenAssignmentHeads = new Set();
        for (const line of snapshotLines) {
          const feeHeadName = String(line.name || "Fee");
          const amountCents = cents(line.amount);
          const feeHeadId = String(line.feeHeadId || line.code || feeHeadName);
          const key = `${feeHeadId}:${amountCents}`;
          if (seenAssignmentHeads.has(key)) continue;
          seenAssignmentHeads.add(key);
          if (!headGroups.has(key)) headGroups.set(key, { feeHeadId, feeType: feeHeadName, amountCents, studentIds: new Set() });
          headGroups.get(key).studentIds.add(assignment.studentId);
        }

        for (const receipt of assignment.feeReceipts || []) {
          if (receipt.status === "PENDING" && ["CHEQUE", "DD"].includes(receipt.paymentMode)) pendingChequeDdCents += cents(receipt.amount);
          if (receipt.status !== "SUCCESS") continue;
          addReceipt({ key: receipt.id, number: receipt.receiptNumber, mode: receipt.paymentMode, amount: receipt.amount, lateFeeAmount: receipt.lateFeeAmount, sortDate: receipt.createdAt });
          if (cents(receipt.lateFeeAmount) > 0) lateFeeStudentIds.add(assignment.studentId);
        }
        for (const payment of assignment.application?.payments || []) {
          if (payment.purpose !== "ADMISSION_FEE" || payment.status !== "POSTED" || payment.reversal) continue;
          const number = payment.receipt?.number || payment.requestKey || "";
          addReceipt({ key: payment.id, number, mode: legacyMode(payment.methodLabel), amount: payment.amount, sortDate: payment.receipt?.issuedAt || payment.createdAt });
        }
      }

      const feeHeadRows = [...headGroups.values()]
        .sort((left, right) => left.feeType.localeCompare(right.feeType, "en", { sensitivity: "base" }) || left.amountCents - right.amountCents)
        .map((row, index) => ({ srNo: index + 1, feeType: row.feeType, amount: money(row.amountCents), students: row.studentIds.size, total: money(row.amountCents * row.studentIds.size) }));
      if (lateFeeCollectedCents > 0) feeHeadRows.push({ srNo: feeHeadRows.length + 1, feeType: "LATE FEES COLLECTED", amount: money(lateFeeCollectedCents), students: lateFeeStudentIds.size, total: money(lateFeeCollectedCents) });
      const paymentModeRows = modes.map((mode) => {
        const row = paymentModes.get(mode.key);
        return { mode: row.mode, receiptCount: row.receiptCount, amount: money(row.amountCents) };
      });
      paymentModeRows.push({ mode: "Total", receiptCount: paymentModeRows.reduce((sum, row) => sum + row.receiptCount, 0), amount: money(receivedCents) });
      receiptNumbers.sort((left, right) => new Date(left.sortDate || 0) - new Date(right.sortDate || 0) || left.key.localeCompare(right.key));
      res.json({
        feeHeadRows,
        grandTotal: money(grandTotalCents),
        totalReceived: money(receivedCents),
        lateFeesCollected: money(lateFeeCollectedCents),
        totalBalance: money(Math.max(0, grandTotalCents - (receivedCents - lateFeeCollectedCents))),
        totalStudents: uniqueStudents.size,
        paymentModeRows,
        receiptNumbers: receiptNumbers.map((item) => item.number),
        pendingChequeDd: money(pendingChequeDdCents),
      });
    } catch (error) { next(error); }
  });
}
