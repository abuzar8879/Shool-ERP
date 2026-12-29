import { amountInWords } from "../domain/amountInWords.js";
import { buildFeeReceiptPdf } from "../domain/simplePdf.js";

function fail(res, status, error) {
  return res.status(status).json({ error });
}

const MODES = ["CASH", "CHEQUE", "DD", "ONLINE_QR_DEMO"];
const STATUSES = ["PENDING", "SUCCESS", "FAILED"];
const MODE_LABEL = { CASH: "Cash", CHEQUE: "Cheque", DD: "DD", ONLINE_QR_DEMO: "Online QR (Demo)" };
const STATUS_LABEL = { PENDING: "Pending", SUCCESS: "Successful", FAILED: "Failed" };

function queryText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function receiptDateValue(receipt) {
  const data = receipt.paymentData || {};
  return data.receiptDate || data.chequeDate || data.ddDate || data.transactionDate || null;
}

function referenceDetails(receipt) {
  const data = receipt.paymentData || {};
  if (receipt.paymentMode === "CHEQUE") return { label: "Cheque reference", value: [data.chequeNumber, data.chequeDate, data.bankName].filter(Boolean).join(" · ") };
  if (receipt.paymentMode === "DD") return { label: "DD reference", value: [data.ddNumber, data.ddDate, data.bankName].filter(Boolean).join(" · ") };
  if (receipt.paymentMode === "ONLINE_QR_DEMO") return { label: "Demo reference", value: data.demoReference || "" };
  return { label: "Transaction reference", value: "" };
}

export function presentFeeReceipt(receipt) {
  const reference = referenceDetails(receipt);
  const amount = Number(receipt.amount);
  return {
    id: receipt.id,
    receiptNumber: receipt.receiptNumber,
    receiptDate: receiptDateValue(receipt),
    createdAt: receipt.createdAt,
    studentName: receipt.student?.name || "",
    admissionNo: receipt.student?.admissionNo || "",
    academicYear: receipt.assignment?.academicYear?.name || "",
    academicYearId: receipt.assignment?.academicYear?.id || "",
    className: receipt.assignment?.schoolClass?.name || "",
    classId: receipt.assignment?.schoolClass?.id || "",
    paymentMode: receipt.paymentMode,
    paymentModeLabel: MODE_LABEL[receipt.paymentMode] || receipt.paymentMode,
    amount,
    lateFeeAmount: Number(receipt.lateFeeAmount || 0),
    amountInWords: amountInWords(amount),
    status: receipt.status,
    statusLabel: STATUS_LABEL[receipt.status] || receipt.status,
    isDemo: Boolean(receipt.isDemo || receipt.paymentMode === "ONLINE_QR_DEMO"),
    remarks: receipt.paymentData?.remarks || "",
    referenceLabel: reference.label,
    referenceValue: reference.value,
    school: {
      name: receipt.school?.name || "",
      logoPath: receipt.school?.logoPath || "",
      address: "",
      contact: "",
    },
    details: (receipt.details || []).map((detail) => ({
      id: detail.id,
      feeHeadName: detail.feeHeadNameSnapshot,
      amount: Number(detail.amount),
    })),
  };
}

const receiptInclude = {
  details: true,
  school: { select: { id: true, name: true, logoPath: true } },
  student: { select: { id: true, name: true, admissionNo: true, schoolId: true } },
  assignment: { select: { id: true, schoolId: true, academicYear: { select: { id: true, name: true } }, schoolClass: { select: { id: true, name: true } } } },
};

function ownedReceipt(receipt, schoolId) {
  if (!receipt || receipt.schoolId !== schoolId) return null;
  if (receipt.student?.schoolId && receipt.student.schoolId !== schoolId) return null;
  if (receipt.assignment?.schoolId && receipt.assignment.schoolId !== schoolId) return null;
  return receipt;
}

function listWhere(schoolId, query) {
  const academicYearId = queryText(query.academicYearId);
  const classId = queryText(query.classId);
  const studentName = queryText(query.studentName);
  const admissionNo = queryText(query.admissionNo);
  const paymentMode = queryText(query.paymentMode);
  const status = queryText(query.status);
  const receiptDate = queryText(query.receiptDate);
  const where = { schoolId };
  if (paymentMode) where.paymentMode = paymentMode;
  if (status) where.status = status;
  if (receiptDate) {
    where.OR = ["receiptDate", "chequeDate", "ddDate", "transactionDate"].map((key) => ({ paymentData: { path: [key], equals: receiptDate } }));
  }
  const assignment = {};
  if (academicYearId) assignment.academicYearId = academicYearId;
  if (classId) assignment.classId = classId;
  if (Object.keys(assignment).length) where.assignment = { is: assignment };
  const student = {};
  if (studentName) student.name = { contains: studentName };
  if (admissionNo) student.admissionNo = { contains: admissionNo };
  if (Object.keys(student).length) where.student = { is: student };
  return where;
}

export function registerFeeReceiptRoutes(app, prisma) {
  app.get("/api/fee-receipts", async (req, res, next) => {
    const paymentMode = queryText(req.query.paymentMode);
    const status = queryText(req.query.status);
    const receiptDate = queryText(req.query.receiptDate);
    const academicYearId = queryText(req.query.academicYearId);
    const classId = queryText(req.query.classId);
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required to search fee receipts.");
    if (paymentMode && !MODES.includes(paymentMode)) return fail(res, 400, "Choose a valid payment mode.");
    if (status && !STATUSES.includes(status)) return fail(res, 400, "Choose a valid payment status.");
    if (receiptDate && !/^\d{4}-\d{2}-\d{2}$/.test(receiptDate)) return fail(res, 400, "Receipt date must be a calendar date.");
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(req.query.pageSize, 10) || 10));
    try {
      const where = listWhere(req.auth.schoolId, req.query);
      const [total, rows] = await Promise.all([
        prisma.feeReceipt.count({ where }),
        prisma.feeReceipt.findMany({
          where,
          include: receiptInclude,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
      ]);
      res.json({
        items: rows.filter((row) => ownedReceipt(row, req.auth.schoolId)).map(presentFeeReceipt),
        total,
        page,
        pageSize,
      });
    } catch (error) { next(error); }
  });

  app.get("/api/fee-receipts/:id", async (req, res, next) => {
    try {
      const receipt = ownedReceipt(await prisma.feeReceipt.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: receiptInclude }), req.auth.schoolId);
      if (!receipt) return fail(res, 404, "Fee receipt not found in your school.");
      res.json(presentFeeReceipt(receipt));
    } catch (error) { next(error); }
  });

  app.get("/api/fee-receipts/:id/pdf", async (req, res, next) => {
    try {
      const receipt = ownedReceipt(await prisma.feeReceipt.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: receiptInclude }), req.auth.schoolId);
      if (!receipt) return fail(res, 404, "Fee receipt not found in your school.");
      const filename = String(receipt.receiptNumber || "fee-receipt").replace(/[^A-Za-z0-9._-]/g, "_");
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}.pdf"`);
      res.send(buildFeeReceiptPdf(presentFeeReceipt(receipt)));
    } catch (error) { next(error); }
  });
}
