import { randomBytes } from "node:crypto";
import { z } from "zod";
import { ensureLateFeeHead, quoteLateFee } from "../domain/lateFee.js";

function fail(res, status, error) {
  return res.status(status).json({ error });
}

const toCents = (value) => Math.round(Number(value || 0) * 100);
const fromCents = (value) => Number((value / 100).toFixed(2));
const successfulLegacyPayments = (assignment) => (assignment.application?.payments || [])
  .filter((payment) => payment.purpose === "ADMISSION_FEE" && payment.status === "POSTED");

function legacyPaidCents(assignment) {
  return successfulLegacyPayments(assignment).reduce((sum, payment) => sum + toCents(payment.amount), 0);
}

export function paymentSummary(assignment) {
  const totalCents = toCents(assignment.totalAmount);
  const legacyPaid = legacyPaidCents(assignment);
  const receipts = assignment.feeReceipts || [];
  const receiptPaid = receipts.filter((receipt) => receipt.status === "SUCCESS").reduce((sum, receipt) => sum + Math.max(0, toCents(receipt.amount) - toCents(receipt.lateFeeAmount)), 0);
  const pendingCents = receipts.filter((receipt) => receipt.status === "PENDING").reduce((sum, receipt) => sum + Math.max(0, toCents(receipt.amount) - toCents(receipt.lateFeeAmount)), 0);
  const lateFeePaidCents = receipts.filter((receipt) => receipt.status === "SUCCESS").reduce((sum, receipt) => sum + toCents(receipt.lateFeeAmount), 0);
  const pendingLateFeeCents = receipts.filter((receipt) => receipt.status === "PENDING").reduce((sum, receipt) => sum + toCents(receipt.lateFeeAmount), 0);
  const paidCents = legacyPaid + receiptPaid;
  const balanceCents = Math.max(0, totalCents - paidCents);
  return {
    totalAmount: fromCents(totalCents),
    paidAmount: fromCents(paidCents),
    balance: fromCents(balanceCents),
    pendingAmount: fromCents(pendingCents),
    lateFeePaid: fromCents(lateFeePaidCents),
    pendingLateFee: fromCents(pendingLateFeeCents),
    totalCollectedIncludingLate: fromCents(paidCents + lateFeePaidCents),
    collectibleBalance: fromCents(Math.max(0, balanceCents - pendingCents)),
    paymentStatus: balanceCents === 0 ? "PAID" : pendingCents > 0 ? "PENDING" : paidCents > 0 ? "PARTIALLY_PAID" : "UNPAID",
  };
}

function installmentRows(assignment) {
  let remainingLegacyCents = legacyPaidCents(assignment);
  const pendingByInstallment = new Map();
  for (const receipt of assignment.feeReceipts || []) {
    if (receipt.status !== "PENDING") continue;
    for (const detail of receipt.details || []) {
      if (detail.installmentId) pendingByInstallment.set(detail.installmentId, (pendingByInstallment.get(detail.installmentId) || 0) + toCents(detail.amount));
    }
  }
  return (assignment.installments || []).map((installment) => {
    const amountCents = toCents(installment.amount);
    const savedPaidCents = Math.min(amountCents, toCents(installment.paidAmount));
    const legacyAllocatedCents = Math.min(Math.max(0, amountCents - savedPaidCents), remainingLegacyCents);
    remainingLegacyCents -= legacyAllocatedCents;
    const paidCents = savedPaidCents + legacyAllocatedCents;
    const pendingCents = pendingByInstallment.get(installment.id) || 0;
    const balanceCents = Math.max(0, amountCents - paidCents);
    return {
      id: installment.id,
      installmentNumber: installment.installmentNumber,
      amount: fromCents(amountCents),
      paidAmount: fromCents(paidCents),
      pendingAmount: fromCents(pendingCents),
      balance: fromCents(balanceCents),
      dueAt: installment.dueAt,
      status: paidCents >= amountCents ? "PAID" : pendingCents > 0 ? "PENDING" : paidCents > 0 ? "PARTIALLY_PAID" : "UNPAID",
    };
  });
}

export function paymentTypeLabel(assignment) {
  return assignment.paymentType === "FULL"
    ? "Full Payment"
    : `${assignment.installmentFrequency === "QUARTERLY" ? "Quarterly" : "Monthly"} Installment`;
}

function serialize(assignment, includeDetails = false) {
  const row = {
    id: assignment.id,
    studentId: assignment.student.id,
    admissionNo: assignment.student.admissionNo,
    studentName: assignment.student.name,
    className: assignment.schoolClass.name,
    academicYear: assignment.academicYear.name,
    paymentType: paymentTypeLabel(assignment),
    ...paymentSummary(assignment),
  };
  if (includeDetails) {
    row.student = { id: assignment.student.id, name: assignment.student.name, admissionNo: assignment.student.admissionNo };
    row.feeBreakdown = Array.isArray(assignment.feeSnapshot) ? assignment.feeSnapshot : [];
    row.installments = installmentRows(assignment);
    const receiptSummary = (receipt) => ({
      id: receipt.id,
      receiptNumber: receipt.receiptNumber,
      amount: Number(receipt.amount),
      lateFeeAmount: Number(receipt.lateFeeAmount || 0),
      paymentMode: receipt.paymentMode,
      status: receipt.status,
      paymentData: receipt.paymentData,
      isDemo: receipt.isDemo,
      createdAt: receipt.createdAt,
    });
    row.receipts = (assignment.feeReceipts || []).map(receiptSummary);
    row.pendingReceipts = (assignment.feeReceipts || []).filter((receipt) => receipt.status === "PENDING").map(receiptSummary);
  }
  return row;
}

export const assignmentInclude = {
  student: true,
  schoolClass: true,
  academicYear: true,
  application: {
    include: {
      payments: {
        where: { purpose: "ADMISSION_FEE", status: "POSTED" },
        select: { amount: true, purpose: true, status: true },
      },
    },
  },
  installments: { orderBy: { installmentNumber: "asc" } },
  feeReceipts: { include: { details: true }, orderBy: { createdAt: "asc" } },
};

export function assignmentScope(schoolId) {
  return {
    schoolId,
    student: { is: { schoolId, isActive: true } },
    application: { is: { schoolId, status: { in: ["APPROVED", "CONFIRMED"] } } },
  };
}

const collectionInput = z.object({
  requestKey: z.string().trim().min(8).max(100),
  paymentMode: z.enum(["CASH", "CHEQUE", "DD", "ONLINE_QR_DEMO"]),
  installmentCount: z.number().int().min(1).max(36).optional(),
  receiptDate: z.string().date().optional(),
  remarks: z.string().trim().max(1000).optional().nullable(),
  chequeNumber: z.string().trim().max(80).optional(),
  chequeDate: z.string().date().optional(),
  ddNumber: z.string().trim().max(80).optional(),
  ddDate: z.string().date().optional(),
  bankName: z.string().trim().max(160).optional(),
  transactionDate: z.string().date().optional(),
  demoReference: z.string().trim().max(120).optional(),
}).superRefine((value, context) => {
  const required = (key, label) => {
    if (!String(value[key] || "").trim()) context.addIssue({ code: "custom", path: [key], message: `${label} is required.` });
  };
  if (value.paymentMode === "CASH") required("receiptDate", "Receipt date");
  if (value.paymentMode === "CHEQUE") {
    required("chequeNumber", "Cheque number"); required("chequeDate", "Cheque date"); required("bankName", "Bank name");
  }
  if (value.paymentMode === "DD") {
    required("ddNumber", "DD number"); required("ddDate", "DD date"); required("bankName", "Bank name");
  }
  if (value.paymentMode === "ONLINE_QR_DEMO") {
    required("transactionDate", "Transaction date"); required("demoReference", "Demo reference");
  }
});

function feeLinesByPriority(assignment) {
  const rows = (Array.isArray(assignment.feeSnapshot) ? assignment.feeSnapshot : []).map((line, index) => ({
    feeHeadId: line.feeHeadId,
    name: String(line.name || "Fee Head"),
    amountCents: toCents(line.amount),
    index,
  }));
  const priority = (name) => /admission/i.test(name) ? 0 : /tuition/i.test(name) ? 1 : 2;
  return rows.sort((a, b) => priority(a.name) - priority(b.name) || a.index - b.index);
}

function currentHeadBalances(assignment) {
  const lines = feeLinesByPriority(assignment);
  const balances = new Map(lines.map((line) => [line.feeHeadId, line.amountCents]));
  const consume = (amountCents) => {
    let remaining = amountCents;
    for (const line of lines) {
      const current = balances.get(line.feeHeadId) || 0;
      const used = Math.min(current, remaining);
      balances.set(line.feeHeadId, current - used);
      remaining -= used;
      if (!remaining) break;
    }
  };
  consume(legacyPaidCents(assignment));
  for (const receipt of assignment.feeReceipts || []) {
    if (receipt.status !== "SUCCESS") continue;
    for (const detail of receipt.details || []) balances.set(detail.feeHeadId, Math.max(0, (balances.get(detail.feeHeadId) || 0) - toCents(detail.amount)));
  }
  return { lines, balances };
}

function allocateFeeDetails(assignment, balances, amountCents, installmentId = null) {
  let remaining = amountCents;
  const details = [];
  for (const line of feeLinesByPriority(assignment)) {
    const balance = balances.get(line.feeHeadId) || 0;
    const amount = Math.min(balance, remaining);
    if (amount > 0) {
      details.push({ feeHeadId: line.feeHeadId, feeHeadNameSnapshot: line.name, installmentId, amount: fromCents(amount) });
      balances.set(line.feeHeadId, balance - amount);
      remaining -= amount;
    }
    if (!remaining) break;
  }
  if (remaining > 0) throw Object.assign(new Error("The saved fee breakdown does not match the outstanding balance."), { status: 409 });
  return details;
}

function installmentBalances(assignment) {
  let legacyRemaining = legacyPaidCents(assignment);
  return (assignment.installments || []).map((installment) => {
    const amount = toCents(installment.amount);
    const storedPaid = Math.min(amount, toCents(installment.paidAmount));
    const legacyPaid = Math.min(Math.max(0, amount - storedPaid), legacyRemaining);
    legacyRemaining -= legacyPaid;
    return { installment, remainingCents: Math.max(0, amount - storedPaid - legacyPaid) };
  });
}

function receiptNumber() {
  const date = new Date();
  const year = date.getFullYear();
  return `FEES-${year}-${randomBytes(6).toString("hex").toUpperCase()}`;
}

function receiptPayload(receipt) {
  return { id: receipt.id, receiptNumber: receipt.receiptNumber, amount: Number(receipt.amount), lateFeeAmount: Number(receipt.lateFeeAmount || 0), paymentMode: receipt.paymentMode, status: receipt.status, isDemo: receipt.isDemo, createdAt: receipt.createdAt };
}

function parseInput(req, res) {
  const parsed = collectionInput.safeParse(req.body);
  if (!parsed.success) {
    fail(res, 400, parsed.error.issues[0]?.message || "Check the payment details and try again.");
    return null;
  }
  return parsed.data;
}

export function registerFeeCollectionRoutes(app, prisma) {
  app.get("/api/student-fee-collections", async (req, res, next) => {
    const academicYearId = typeof req.query.academicYearId === "string" ? req.query.academicYearId.trim() : "";
    const classId = typeof req.query.classId === "string" ? req.query.classId.trim() : "";
    const studentName = typeof req.query.studentName === "string" ? req.query.studentName.trim() : "";
    const admissionNo = typeof req.query.admissionNo === "string" ? req.query.admissionNo.trim() : "";
    if ((!academicYearId || !classId) && !studentName && !admissionNo) {
      return fail(res, 400, "Select an Academic Year and Class, or enter a Student Name or Admission Number.");
    }
    try {
      const where = assignmentScope(req.auth.schoolId);
      if (academicYearId) where.academicYearId = academicYearId;
      if (classId) where.classId = classId;
      if (studentName) where.student.is.name = { contains: studentName };
      if (admissionNo) where.student.is.admissionNo = { contains: admissionNo };
      const rows = await prisma.studentFeeAssignment.findMany({ where, include: assignmentInclude, orderBy: { createdAt: "desc" }, take: 200 });
      res.json(rows.map((row) => serialize(row)));
    } catch (error) { next(error); }
  });

  app.get("/api/student-fee-collections/:assignmentId", async (req, res, next) => {
    try {
      const row = await prisma.studentFeeAssignment.findFirst({
        where: { ...assignmentScope(req.auth.schoolId), id: req.params.assignmentId },
        include: assignmentInclude,
      });
      if (!row) return fail(res, 404, "Student fee assignment not found in your school.");
      const result = serialize(row, true);
      const lateFee = await quoteLateFee(prisma, row);
      result.lateFeeQuote = lateFee.amount;
      res.json(result);
    } catch (error) { next(error); }
  });

  app.post("/api/student-fee-collections/:assignmentId/receipts", async (req, res, next) => {
    const input = parseInput(req, res); if (!input) return;
    try {
      const result = await prisma.$transaction(async (tx) => {
        if (tx.$queryRawUnsafe) await tx.$queryRawUnsafe("SELECT `id` FROM `StudentFeeAssignment` WHERE `id` = ? FOR UPDATE", req.params.assignmentId);
        const duplicate = await tx.feeReceipt.findUnique({ where: { requestKey: input.requestKey } });
        if (duplicate) {
          if (duplicate.assignmentId !== req.params.assignmentId || duplicate.schoolId !== req.auth.schoolId) throw Object.assign(new Error("This request key was already used."), { status: 409 });
          return { receipt: duplicate, duplicate: true };
        }
        const assignment = await tx.studentFeeAssignment.findFirst({ where: { ...assignmentScope(req.auth.schoolId), id: req.params.assignmentId }, include: assignmentInclude });
        if (!assignment) throw Object.assign(new Error("Student fee assignment not found in your school."), { status: 404 });
        const summary = paymentSummary(assignment);
        if (summary.pendingAmount > 0) throw Object.assign(new Error("Resolve the pending cheque or DD before collecting another payment."), { status: 409 });
        if (summary.balance <= 0) throw Object.assign(new Error("This student has no outstanding balance."), { status: 409 });

        let amountCents;
        const selectedInstallments = [];
        if (assignment.paymentType === "FULL") {
          if (input.installmentCount) throw Object.assign(new Error("Full Payment students pay the whole outstanding balance."), { status: 400 });
          amountCents = toCents(summary.balance);
        } else if (assignment.paymentType === "INSTALLMENT") {
          if (!input.installmentCount) throw Object.assign(new Error("Select one or more installments."), { status: 400 });
          const openInstallments = installmentBalances(assignment).filter((row) => row.remainingCents > 0);
          if (input.installmentCount > openInstallments.length) throw Object.assign(new Error("The selected installment count exceeds the remaining schedule."), { status: 409 });
          selectedInstallments.push(...openInstallments.slice(0, input.installmentCount));
          amountCents = selectedInstallments.reduce((sum, row) => sum + row.remainingCents, 0);
        } else {
          throw Object.assign(new Error("This fee assignment has an unsupported payment type."), { status: 409 });
        }
        if (!amountCents || amountCents > toCents(summary.balance)) throw Object.assign(new Error("The calculated payment is invalid or exceeds the outstanding balance."), { status: 409 });

        const lateQuote = await quoteLateFee(tx, assignment);
        const lateFeeCents = toCents(lateQuote.amount);
        const { balances } = currentHeadBalances(assignment);
        const feeDetails = selectedInstallments.length
          ? selectedInstallments.flatMap(({ installment, remainingCents }) => allocateFeeDetails(assignment, balances, remainingCents, installment.id))
          : allocateFeeDetails(assignment, balances, amountCents);
        const details = [...feeDetails];
        if (lateFeeCents > 0) {
          const lateHead = await ensureLateFeeHead(tx, req.auth.schoolId, req.auth.id);
          details.push({ feeHeadId: lateHead.id, feeHeadNameSnapshot: "LATE FEES", installmentId: null, amount: fromCents(lateFeeCents) });
        }
        const successMode = input.paymentMode === "CASH" || input.paymentMode === "ONLINE_QR_DEMO";
        const data = { ...input };
        delete data.requestKey; delete data.installmentCount; delete data.paymentMode;
        const receipt = await tx.feeReceipt.create({
          data: {
            schoolId: req.auth.schoolId,
            assignmentId: assignment.id,
            applicationId: assignment.applicationId,
            studentId: assignment.studentId,
            receiptNumber: receiptNumber(),
            requestKey: input.requestKey,
            amount: fromCents(amountCents + lateFeeCents),
            lateFeeAmount: fromCents(lateFeeCents),
            paymentMode: input.paymentMode,
            status: successMode ? "SUCCESS" : "PENDING",
            paymentData: data,
            isDemo: input.paymentMode === "ONLINE_QR_DEMO",
            createdById: req.auth.id,
            ...(successMode && selectedInstallments.length ? {
              details: { create: details },
            } : { details: { create: details } }),
          },
          include: { details: true },
        });
        if (successMode) {
          const updates = new Map();
          for (const detail of details) if (detail.installmentId) updates.set(detail.installmentId, (updates.get(detail.installmentId) || 0) + toCents(detail.amount));
          for (const [id, amount] of updates) {
            const current = assignment.installments.find((item) => item.id === id);
            if (!current || toCents(current.paidAmount) + amount > toCents(current.amount)) throw Object.assign(new Error("The installment balance changed. Refresh and retry."), { status: 409 });
            await tx.studentFeeInstallment.update({ where: { id }, data: { paidAmount: { increment: fromCents(amount) }, paidAt: new Date() } });
          }
        }
        return { receipt, duplicate: false };
      });
      res.status(result.duplicate ? 200 : 201).json({ ...receiptPayload(result.receipt), duplicate: result.duplicate });
    } catch (error) {
      if (error.status) return fail(res, error.status, error.message);
      if (error.code === "P2002") return fail(res, 409, "A matching payment request was already saved. Refresh the student fee details.");
      next(error);
    }
  });

  app.post("/api/student-fee-collections/receipts/:receiptId/resolve", async (req, res, next) => {
    const decision = req.body?.decision;
    if (!["CLEARED", "FAILED"].includes(decision)) return fail(res, 400, "Select Mark Cleared or Mark Failed.");
    try {
      const saved = await prisma.$transaction(async (tx) => {
        const receipt = await tx.feeReceipt.findFirst({ where: { id: req.params.receiptId, schoolId: req.auth.schoolId, status: "PENDING" }, include: { details: true } });
        if (!receipt) throw Object.assign(new Error("Pending fee receipt not found in your school."), { status: 404 });
        const nextStatus = decision === "CLEARED" ? "SUCCESS" : "FAILED";
        const changed = await tx.feeReceipt.updateMany({
          where: { id: receipt.id, schoolId: req.auth.schoolId, status: "PENDING" },
          data: { status: nextStatus, resolvedAt: new Date(), resolvedById: req.auth.id },
        });
        if (changed.count !== 1) throw Object.assign(new Error("This pending payment was already resolved. Refresh and review the current status."), { status: 409 });
        if (decision === "CLEARED") {
          const byInstallment = new Map();
          for (const detail of receipt.details) if (detail.installmentId) byInstallment.set(detail.installmentId, (byInstallment.get(detail.installmentId) || 0) + toCents(detail.amount));
          for (const [id, amount] of byInstallment) {
            const installment = await tx.studentFeeInstallment.findFirst({ where: { id, assignmentId: receipt.assignmentId } });
            if (!installment || toCents(installment.paidAmount) + amount > toCents(installment.amount)) throw Object.assign(new Error("The installment balance changed. Refresh and review this payment."), { status: 409 });
            await tx.studentFeeInstallment.update({ where: { id }, data: { paidAmount: { increment: fromCents(amount) }, paidAt: new Date() } });
          }
        }
        return tx.feeReceipt.findUnique({ where: { id: receipt.id } });
      });
      res.json(receiptPayload(saved));
    } catch (error) { if (error.status) return fail(res, error.status, error.message); next(error); }
  });
}
