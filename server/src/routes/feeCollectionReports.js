import { assignmentInclude, assignmentScope, paymentSummary } from "./feeCollections.js";

function fail(res, status, error) { return res.status(status).json({ error }); }
const text = (value) => typeof value === "string" ? value.trim() : "";
const cents = (value) => Math.round(Number(value || 0) * 100);
const money = (value) => Number((value / 100).toFixed(2));
const paymentDate = (receipt) => {
  const data = receipt.paymentData || {};
  return data.receiptDate || data.chequeDate || data.ddDate || data.transactionDate || new Date(receipt.createdAt).toISOString().slice(0, 10);
};
const modeLabel = (mode) => ({ CASH: "Cash", CHEQUE: "Cheque", DD: "DD", ONLINE_QR_DEMO: "Online QR (Demo)" }[mode] || mode || "Unknown");

function legacyMode(methodLabel = "") {
  const value = String(methodLabel).toLowerCase();
  if (value.includes("cash")) return "CASH";
  if (value.includes("cheque")) return "CHEQUE";
  if (value === "dd" || value.includes("demand draft")) return "DD";
  if (value.includes("upi") || value.includes("qr") || value.includes("online")) return "ONLINE_QR_DEMO";
  return "OTHER";
}

function inDateRange(date, fromDate, toDate) {
  const day = String(date).slice(0, 10);
  return (!fromDate || day >= fromDate) && (!toDate || day <= toDate);
}

function filteredTransactions(assignments, filters) {
  const rows = [];
  for (const assignment of assignments) {
    for (const receipt of assignment.feeReceipts || []) {
      if (receipt.status !== "SUCCESS") continue;
      const mode = receipt.paymentMode;
      const date = paymentDate(receipt);
      if (!inDateRange(date, filters.fromDate, filters.toDate)) continue;
      rows.push({
        id: receipt.id,
        receiptId: receipt.id,
        receiptNumber: receipt.receiptNumber,
        receiptDate: date,
        studentName: assignment.student.name,
        admissionNo: assignment.student.admissionNo,
        className: assignment.schoolClass.name,
        classId: assignment.classId,
        academicYear: assignment.academicYear.name,
        paymentMode: mode,
        paymentModeLabel: modeLabel(mode),
        amountCents: cents(receipt.amount),
        lateFeeAmountCents: cents(receipt.lateFeeAmount),
        totalFeesCents: cents(assignment.totalAmount),
        isDemo: Boolean(receipt.isDemo || mode === "ONLINE_QR_DEMO"),
        details: (receipt.details || []).map((detail) => ({ feeHeadName: detail.feeHeadNameSnapshot, amountCents: cents(detail.amount) })),
      });
    }
    for (const payment of assignment.application?.payments || []) {
      if (payment.purpose !== "ADMISSION_FEE" || payment.status !== "POSTED") continue;
      const mode = legacyMode(payment.methodLabel);
      const date = payment.receipt?.issuedAt ? new Date(payment.receipt.issuedAt).toISOString().slice(0, 10) : new Date(payment.createdAt).toISOString().slice(0, 10);
      if (!inDateRange(date, filters.fromDate, filters.toDate)) continue;
      const admissionHead = (Array.isArray(assignment.feeSnapshot) ? assignment.feeSnapshot : []).find((item) => /admission/i.test(item.name || ""));
      rows.push({
        id: `legacy-${payment.id}`,
        legacyReceiptId: payment.receipt?.id || null,
        receiptNumber: payment.receipt?.number || payment.requestKey,
        receiptDate: date,
        studentName: assignment.student.name,
        admissionNo: assignment.student.admissionNo,
        className: assignment.schoolClass.name,
        classId: assignment.classId,
        academicYear: assignment.academicYear.name,
        paymentMode: mode,
        paymentModeLabel: modeLabel(mode),
        amountCents: cents(payment.amount),
        lateFeeAmountCents: 0,
        totalFeesCents: cents(assignment.totalAmount),
        isDemo: true,
        details: [{ feeHeadName: admissionHead?.name || "Admission Fee", amountCents: cents(payment.amount) }],
      });
    }
  }
  return rows.sort((left, right) => right.receiptDate.localeCompare(left.receiptDate));
}

function addAmount(map, key, value) { map.set(key, (map.get(key) || 0) + value); }
function mapRows(map, keyName, extra = () => ({})) {
  return [...map.entries()].sort(([left], [right]) => String(left).localeCompare(String(right))).map(([key, total]) => ({ [keyName]: key, amount: money(total), ...extra(key) }));
}

const reportAssignmentInclude = {
  ...assignmentInclude,
  application: { include: { payments: { include: { receipt: true, reversal: true } } } },
};

export function registerFeeCollectionReportRoutes(app, prisma) {
  app.get("/api/fee-collection-reports", async (req, res, next) => {
    const academicYearId = text(req.query.academicYearId);
    const classId = text(req.query.classId);
    const fromDate = text(req.query.fromDate);
    const toDate = text(req.query.toDate);
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required to load the daily fees report.");
    if (fromDate && !/^\d{4}-\d{2}-\d{2}$/.test(fromDate)) return fail(res, 400, "From Date must be a valid calendar date.");
    if (toDate && !/^\d{4}-\d{2}-\d{2}$/.test(toDate)) return fail(res, 400, "To Date must be a valid calendar date.");
    if (fromDate && toDate && fromDate > toDate) return fail(res, 400, "From Date cannot be later than To Date.");
    try {
      const where = { ...assignmentScope(req.auth.schoolId), academicYearId };
      where.classId = classId;
      const assignments = await prisma.studentFeeAssignment.findMany({ where, include: reportAssignmentInclude, orderBy: { createdAt: "desc" }, take: 20000 });
      const transactions = filteredTransactions(assignments, { fromDate, toDate });
      const successful = transactions;
      const totalAssigned = assignments.reduce((sum, row) => sum + cents(row.totalAmount), 0);
      const totalOutstanding = assignments.reduce((sum, row) => sum + cents(paymentSummary(row).balance), 0);
      const totalCollected = successful.reduce((sum, row) => sum + row.amountCents, 0);
      const pendingAmount = assignments.reduce((sum, row) => sum + cents(paymentSummary(row).pendingAmount), 0);

      const classCollected = new Map();
      const headCollected = new Map();
      const modeCollected = new Map();
      const dailyCollected = new Map();
      const monthlyCollected = new Map();
      for (const transaction of successful) {
        addAmount(classCollected, transaction.className, transaction.amountCents);
        addAmount(modeCollected, transaction.paymentModeLabel, transaction.amountCents);
        addAmount(dailyCollected, transaction.receiptDate, transaction.amountCents);
        addAmount(monthlyCollected, transaction.receiptDate.slice(0, 7), transaction.amountCents);
        const details = transaction.details.length ? transaction.details : [{ feeHeadName: "Unallocated Fee", amountCents: transaction.amountCents }];
        for (const detail of details) addAmount(headCollected, detail.feeHeadName, detail.amountCents);
      }
      const assignedByClass = new Map();
      const collectedByClass = new Map();
      const outstandingByClass = new Map();
      for (const assignment of assignments) {
        addAmount(assignedByClass, assignment.schoolClass.name, cents(assignment.totalAmount));
        addAmount(collectedByClass, assignment.schoolClass.name, cents(paymentSummary(assignment).paidAmount));
        addAmount(outstandingByClass, assignment.schoolClass.name, cents(paymentSummary(assignment).balance));
      }
      const classNames = new Set([...assignedByClass.keys(), ...classCollected.keys()]);
      const classWise = [...classNames].map((name) => ({ className: name, feeAssigned: money(assignedByClass.get(name) || 0), collected: money(classCollected.get(name) || 0), outstanding: money(outstandingByClass.get(name) || 0) }));
      const tableRows = transactions.map((transaction) => ({
          id: transaction.id,
          receiptId: transaction.receiptId,
          legacyReceiptId: transaction.legacyReceiptId,
          receiptNumber: transaction.receiptNumber,
          receiptDate: transaction.receiptDate,
          studentName: transaction.studentName,
          admissionNo: transaction.admissionNo,
          className: transaction.className,
          paymentMode: transaction.paymentMode,
          paymentModeLabel: transaction.paymentModeLabel,
          totalFees: money(transaction.totalFeesCents),
          paymentAmount: money(transaction.amountCents),
          lateFees: money(transaction.lateFeeAmountCents),
          isDemo: transaction.isDemo,
        }));
      res.json({
        summary: {
          totalFeeAssigned: money(totalAssigned),
          totalAmountCollected: money(totalCollected),
          totalOutstanding: money(totalOutstanding),
          totalSuccessfulTransactions: successful.length,
          pendingPaymentAmount: money(pendingAmount),
        },
        rows: tableRows,
        breakdowns: {
          classWise,
          feeHeadWise: mapRows(headCollected, "feeHead"),
          paymentModeWise: mapRows(modeCollected, "paymentMode"),
          daily: mapRows(dailyCollected, "date"),
          monthly: mapRows(monthlyCollected, "month"),
        },
      });
    } catch (error) { next(error); }
  });
}
