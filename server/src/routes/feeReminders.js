import { z } from "zod";
import { assignmentInclude, assignmentScope, paymentSummary, paymentTypeLabel } from "./feeCollections.js";

function fail(res, status, error) { return res.status(status).json({ error }); }
const text = (value) => typeof value === "string" ? value.trim() : "";
const cents = (value) => Math.round(Number(value || 0) * 100);
const amount = (value) => Number((value / 100).toFixed(2));
const formatAmount = (value) => new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
const messageFor = (assignment, pendingAmount) => `Dear Parent, this is a reminder that fees of ₹${formatAmount(pendingAmount)} are outstanding for ${assignment.student.name} for the academic year ${assignment.academicYear.name}. Kindly arrange payment. Thank you.`;

const sendSchema = z.object({
  assignmentIds: z.array(z.string().trim().min(1).max(30)).min(1).max(100),
  pendingAmounts: z.array(z.object({ assignmentId: z.string().trim().min(1).max(30), amount: z.number().finite().nonnegative() })).min(1).max(100),
  requestKey: z.string().trim().min(12).max(64),
}).superRefine((input, context) => {
  if (new Set(input.assignmentIds).size !== input.assignmentIds.length) context.addIssue({ code: "custom", path: ["assignmentIds"], message: "A student may only be selected once." });
  if (new Set(input.pendingAmounts.map((item) => item.assignmentId)).size !== input.pendingAmounts.length) context.addIssue({ code: "custom", path: ["pendingAmounts"], message: "A pending balance snapshot may only be included once." });
  if (input.assignmentIds.length !== input.pendingAmounts.length || input.assignmentIds.some((id) => !input.pendingAmounts.some((item) => item.assignmentId === id))) context.addIssue({ code: "custom", path: ["pendingAmounts"], message: "Include the previewed pending balance for every selected student." });
});

function presentReminder(row) {
  return {
    id: row.id,
    studentId: row.studentId,
    assignmentId: row.assignmentId,
    academicYearId: row.academicYearId,
    classId: row.classId,
    studentName: row.student?.name || "",
    admissionNo: row.student?.admissionNo || "",
    academicYear: row.academicYear?.name || "",
    className: row.schoolClass?.name || "",
    pendingAmount: Number(row.pendingAmount),
    message: row.message,
    status: row.status,
    statusLabel: "Demo",
    createdAt: row.createdAt,
    sentBy: row.createdBy?.username || "",
  };
}

const reminderInclude = {
  student: { select: { id: true, name: true, admissionNo: true, schoolId: true } },
  academicYear: { select: { id: true, name: true, schoolId: true } },
  schoolClass: { select: { id: true, name: true, schoolId: true } },
  createdBy: { select: { id: true, username: true } },
};

export function registerFeeReminderRoutes(app, prisma) {
  app.get("/api/fee-reminders", async (req, res, next) => {
    const academicYearId = text(req.query.academicYearId);
    const classId = text(req.query.classId);
    const studentName = text(req.query.studentName);
    const admissionNo = text(req.query.admissionNo);
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required to search fee reminders.");
    try {
      const where = { ...assignmentScope(req.auth.schoolId), academicYearId, classId };
      if (studentName) where.student.is.name = { contains: studentName };
      if (admissionNo) where.student.is.admissionNo = { contains: admissionNo };
      const assignments = await prisma.studentFeeAssignment.findMany({ where, include: assignmentInclude, orderBy: { createdAt: "desc" }, take: 300 });
      const rows = assignments.map((assignment) => {
        const summary = paymentSummary(assignment);
        return {
          assignment,
          summary,
          row: {
            id: assignment.id,
            studentId: assignment.student.id,
            studentName: assignment.student.name,
            admissionNo: assignment.student.admissionNo,
            className: assignment.schoolClass.name,
            academicYear: assignment.academicYear.name,
            academicYearId: assignment.academicYearId,
            classId: assignment.classId,
            paymentType: paymentTypeLabel(assignment),
            totalAmount: summary.totalAmount,
            paidAmount: summary.paidAmount,
            pendingBalance: summary.balance,
            lastReminderAt: null,
            reminderMessage: messageFor(assignment, summary.balance),
          },
        };
      }).filter(({ summary }) => summary.balance > 0);
      if (!rows.length) return res.json([]);
      const reminders = await prisma.feeReminder.findMany({
        where: { schoolId: req.auth.schoolId, assignmentId: { in: rows.map(({ assignment }) => assignment.id) } },
        orderBy: { createdAt: "desc" },
      });
      const lastReminderByAssignment = new Map();
      for (const reminder of reminders) if (!lastReminderByAssignment.has(reminder.assignmentId)) lastReminderByAssignment.set(reminder.assignmentId, reminder.createdAt);
      res.json(rows.map(({ assignment, row }) => ({ ...row, lastReminderAt: lastReminderByAssignment.get(assignment.id) || null })));
    } catch (error) { next(error); }
  });

  app.get("/api/fee-reminders/:assignmentId/history", async (req, res, next) => {
    try {
      const assignment = await prisma.studentFeeAssignment.findFirst({ where: { ...assignmentScope(req.auth.schoolId), id: req.params.assignmentId }, include: assignmentInclude });
      if (!assignment) return fail(res, 404, "Student fee assignment not found in your school.");
      const rows = await prisma.feeReminder.findMany({ where: { schoolId: req.auth.schoolId, assignmentId: assignment.id }, include: reminderInclude, orderBy: { createdAt: "desc" } });
      res.json(rows.filter((row) => row.student?.schoolId === req.auth.schoolId && row.academicYear?.schoolId === req.auth.schoolId && row.schoolClass?.schoolId === req.auth.schoolId).map(presentReminder));
    } catch (error) { next(error); }
  });

  app.post("/api/fee-reminders", async (req, res, next) => {
    const parsed = sendSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, parsed.error.issues[0]?.message || "Check the selected students and try again.");
    const input = parsed.data;
    const requestKeys = input.assignmentIds.map((id) => `${input.requestKey}:${id}`);
    try {
      const result = await prisma.$transaction(async (tx) => {
        const previous = await tx.feeReminder.findMany({ where: { requestKey: { in: requestKeys }, schoolId: req.auth.schoolId }, include: reminderInclude });
        if (previous.length === requestKeys.length) return { rows: previous, duplicate: true };
        if (previous.length) throw Object.assign(new Error("Some reminders from this request already exist. Refresh the page before retrying."), { status: 409 });
        const assignments = await tx.studentFeeAssignment.findMany({
          where: { ...assignmentScope(req.auth.schoolId), id: { in: input.assignmentIds } },
          include: assignmentInclude,
          take: input.assignmentIds.length,
        });
        if (assignments.length !== input.assignmentIds.length) throw Object.assign(new Error("One or more selected students are not active fee assignments in your school."), { status: 404 });
        const snapshots = new Map(input.pendingAmounts.map((item) => [item.assignmentId, cents(item.amount)]));
        const created = [];
        for (const assignment of assignments) {
          const pendingAmount = paymentSummary(assignment).balance;
          if (pendingAmount <= 0) throw Object.assign(new Error(`${assignment.student.name} has no outstanding balance. Refresh the list and try again.`), { status: 409 });
          if (cents(pendingAmount) !== snapshots.get(assignment.id)) throw Object.assign(new Error(`${assignment.student.name}'s balance changed after preview. Refresh the list and review the reminder again.`), { status: 409 });
          created.push(await tx.feeReminder.create({
            data: {
              schoolId: req.auth.schoolId,
              studentId: assignment.studentId,
              assignmentId: assignment.id,
              academicYearId: assignment.academicYearId,
              classId: assignment.classId,
              pendingAmount,
              message: messageFor(assignment, pendingAmount),
              status: "DEMO_SENT",
              requestKey: `${input.requestKey}:${assignment.id}`,
              createdById: req.auth.id,
            },
            include: reminderInclude,
          }));
        }
        return { rows: created, duplicate: false };
      });
      res.status(result.duplicate ? 200 : 201).json({ message: "Reminder marked as sent successfully (Demo – No SMS was sent).", duplicate: result.duplicate, reminders: result.rows.map(presentReminder) });
    } catch (error) {
      if (error.status) return fail(res, error.status, error.message);
      if (error.code === "P2002") {
        try {
          const previous = await prisma.feeReminder.findMany({ where: { requestKey: { in: requestKeys }, schoolId: req.auth.schoolId }, include: reminderInclude });
          if (previous.length === requestKeys.length) return res.status(200).json({ message: "Reminder marked as sent successfully (Demo – No SMS was sent).", duplicate: true, reminders: previous.map(presentReminder) });
        } catch (lookupError) { return next(lookupError); }
        return fail(res, 409, "This reminder request was already processed. Refresh the page to review its status.");
      }
      next(error);
    }
  });
}
