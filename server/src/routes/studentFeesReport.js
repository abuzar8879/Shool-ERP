import { assignmentInclude, assignmentScope, paymentSummary } from "./feeCollections.js";

function fail(res, status, error) { return res.status(status).json({ error }); }
const text = (value) => typeof value === "string" ? value.trim() : "";

export function registerStudentFeesReportRoutes(app, prisma) {
  app.get("/api/student-fees-report", async (req, res, next) => {
    const academicYearId = text(req.query.academicYearId);
    const classId = text(req.query.classId);
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required to load the Student Fees Report.");
    try {
      const assignments = await prisma.studentFeeAssignment.findMany({
        where: { ...assignmentScope(req.auth.schoolId), academicYearId, classId },
        include: assignmentInclude,
        orderBy: { student: { name: "asc" } },
        take: 20000,
      });
      const rows = assignments.map((assignment) => {
        const summary = paymentSummary(assignment);
        return {
          id: assignment.id,
          studentName: assignment.student.name,
          admissionNumber: assignment.student.admissionNo,
          className: assignment.schoolClass.name,
          totalFees: summary.totalAmount,
          paidFees: summary.paidAmount,
          lateFees: summary.lateFeePaid,
          pendingFees: Math.max(0, Number((summary.totalAmount - summary.paidAmount).toFixed(2))),
        };
      }).sort((left, right) => left.studentName.localeCompare(right.studentName, "en", { sensitivity: "base" }));
      res.json({ rows });
    } catch (error) { next(error); }
  });

  app.get("/api/balance-fees-report", async (req, res, next) => {
    const academicYearId = text(req.query.academicYearId);
    const classId = text(req.query.classId);
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required to load the Balance Fees Report.");
    try {
      const assignments = await prisma.studentFeeAssignment.findMany({
        where: { ...assignmentScope(req.auth.schoolId), academicYearId, classId },
        include: assignmentInclude,
        orderBy: { student: { name: "asc" } },
        take: 20000,
      });
      const rows = assignments.map((assignment) => {
        const summary = paymentSummary(assignment);
        const totalFees = Number(summary.totalAmount);
        const paidFees = Number(summary.paidAmount);
        return {
          id: assignment.id,
          studentName: assignment.student.name,
          admissionNumber: assignment.student.admissionNo,
          className: assignment.schoolClass.name,
          totalFees,
          paidFees,
          balanceFees: Math.max(0, Number((totalFees - paidFees).toFixed(2))),
        };
      }).filter((row) => row.balanceFees > 0)
        .sort((left, right) => left.studentName.localeCompare(right.studentName, "en", { sensitivity: "base" }));
      const sumCents = (key) => rows.reduce((sum, row) => sum + Math.round(Number(row[key] || 0) * 100), 0);
      res.json({
        rows,
        totals: {
          totalFees: sumCents("totalFees") / 100,
          paidFees: sumCents("paidFees") / 100,
          balanceFees: sumCents("balanceFees") / 100,
        },
      });
    } catch (error) { next(error); }
  });
}
