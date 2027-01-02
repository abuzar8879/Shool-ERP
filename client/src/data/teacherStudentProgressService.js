/**
 * Unified Teacher Student Progress calculation layer.
 * Zero duplicate stores — computes both Class Overview and Individual Student
 * Progress from the exact same authorized records via teacherAccessService.js.
 */

import {
  deriveAssignmentStatus,
  getSubmissionsForAssignment,
  resolveAssignedStudentIds,
} from "./assignmentStore.js";
import { getStudentContentProgress } from "./learningContentStore.js";
import {
  computeAttemptResult,
  getAttemptsForQuiz,
  resolveQuizAssignedStudentIds,
} from "./quizStore.js";
import {
  getAllDailyAttendanceSessions,
  getAllPeriodAttendanceSessions,
} from "./studentAttendanceStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import {
  canMarkDailyAttendance,
  getAccessibleAssignments,
  getAccessibleLearningMaterials,
  getAccessibleQuizzes,
  getAccessibleSubjects,
} from "./teacherAccessService.js";

function inDateRange(isoDate, dateFrom, dateTo) {
  if (!isoDate) return !dateFrom && !dateTo;
  const d = String(isoDate).slice(0, 10);
  if (dateFrom && d < dateFrom) return false;
  if (dateTo && d > dateTo) return false;
  return true;
}

function normalizeAttendanceStatus(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (s === "P" || s === "PRESENT") return "Present";
  if (s === "A" || s === "ABSENT") return "Absent";
  if (s === "L" || s === "LATE") return "Late";
  if (s === "LV" || s === "LEAVE" || s === "ON LEAVE" || s === "ON_LEAVE") return "On Leave";
  if (s === "HD" || s === "HALF DAY" || s === "HALF_DAY") return "Half Day";
  return "";
}

function avgOf(values) {
  const valid = values.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (!valid.length) return null;
  return Math.round(valid.reduce((sum, v) => sum + v, 0) / valid.length);
}

/**
 * Computes attendance, assignment, quiz, and learning progress for ONE student
 * strictly within the teacher's authorized scope and optional subject/date filters.
 * Reused identically by both Class Overview and Individual Student Progress.
 */
export function computeStudentProgressMetrics(
  context,
  student,
  { subjectId = "", dateFrom = "", dateTo = "" } = {}
) {
  if (!context?.operationalAllowed || !student) {
    return {
      student,
      attendance: { total: 0, present: 0, absent: 0, late: 0, onLeave: 0, percentage: null, records: [] },
      assignments: { total: 0, submitted: 0, pending: 0, evaluated: 0, late: 0, completionPercent: null, items: [] },
      quizzes: { total: 0, attempted: 0, pending: 0, averagePercent: null, highestPercent: null, items: [] },
      learning: { total: 0, completed: 0, inProgress: 0, notStarted: 0, completionPercent: null, items: [] },
      attentionFlags: [],
    };
  }

  const studentId = String(student.id);
  const authorizedSubjects = getAccessibleSubjects(context, {
    className: student.className,
    sectionName: student.section,
  });
  const allowedSubjectSet = new Set(
    subjectId ? authorizedSubjects.filter((id) => id === subjectId) : authorizedSubjects
  );

  // 1. Attendance (period-wise for authorized subjects; full-day ONLY for explicit Class Teachers)
  const attRecords = [];
  (getAllPeriodAttendanceSessions() || []).forEach((session) => {
    if (session.schoolId && session.schoolId !== context.schoolId) return;
    if (session.branchId && session.branchId !== context.branchId) return;
    if (session.academicYearId && session.academicYearId !== context.academicYearId) return;
    if (session.classId !== student.className || session.sectionId !== student.section) return;
    if (!session.subjectId || !allowedSubjectSet.has(session.subjectId)) return;
    if (!inDateRange(session.date, dateFrom, dateTo)) return;
    const status = normalizeAttendanceStatus(session.records?.[studentId] ?? session.statusMap?.[studentId]);
    if (!status) return;
    attRecords.push({
      id: `p-${session.date}-${session.periodId}-${session.subjectId}`,
      date: session.date,
      period: session.periodId || "—",
      subjectId: session.subjectId,
      subjectName: getSubjectById(session.subjectId)?.name || session.subjectId,
      status,
    });
  });

  if (canMarkDailyAttendance(context, student.className, student.section)) {
    (getAllDailyAttendanceSessions() || []).forEach((session) => {
      if (session.schoolId && session.schoolId !== context.schoolId) return;
      if (session.branchId && session.branchId !== context.branchId) return;
      if (session.academicYearId && session.academicYearId !== context.academicYearId) return;
      if (session.classId !== student.className || session.sectionId !== student.section) return;
      if (!inDateRange(session.date, dateFrom, dateTo)) return;
      const status = normalizeAttendanceStatus(session.records?.[studentId] ?? session.statusMap?.[studentId]);
      if (!status) return;
      attRecords.push({
        id: `d-${session.date}`,
        date: session.date,
        period: "Full Day",
        subjectId: "",
        subjectName: "Daily Attendance",
        status,
      });
    });
  }
  attRecords.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  const attSummary = attRecords.reduce(
    (acc, r) => {
      acc.total += 1;
      if (r.status === "Present" || r.status === "Half Day") acc.present += 1;
      else if (r.status === "Absent") acc.absent += 1;
      else if (r.status === "Late") acc.late += 1;
      else if (r.status === "On Leave") acc.onLeave += 1;
      return acc;
    },
    { total: 0, present: 0, absent: 0, late: 0, onLeave: 0 }
  );
  const attendancePercent =
    attSummary.total > 0 ? Math.round(((attSummary.present + attSummary.late) / attSummary.total) * 100) : null;

  // 2. Assignments (strictly authorized teacher + class + section + subject)
  const scopedAssignments = getAccessibleAssignments(context).filter(
    (a) =>
      a.className === student.className &&
      (a.sectionNames || []).includes(student.section) &&
      allowedSubjectSet.has(a.subjectId) &&
      resolveAssignedStudentIds(a).map(String).includes(studentId) &&
      inDateRange(a.dueAt || a.createdAt, dateFrom, dateTo)
  );
  let asgSubmitted = 0;
  let asgEvaluated = 0;
  let asgLate = 0;
  const asgItems = scopedAssignments.map((a) => {
    const sub = getSubmissionsForAssignment(a.id).find((s) => String(s.studentId) === studentId) || null;
    if (sub) {
      asgSubmitted += 1;
      if (sub.evaluationStatus === "Evaluated") asgEvaluated += 1;
      if (sub.isLate || String(sub.status || "").toLowerCase().includes("late")) asgLate += 1;
    }
    return {
      id: a.id,
      title: a.title,
      subjectName: getSubjectById(a.subjectId)?.name || a.subjectId,
      assignedDate: a.publishAt || a.createdAt || "",
      dueDate: a.dueAt || "",
      submittedAt: sub?.submittedAt || "",
      marksObtained: sub?.marksAwarded ?? null,
      maxMarks: a.maxMarks ?? null,
      submissionStatus: sub ? sub.status || "Submitted" : "Pending",
      evaluationStatus: sub ? sub.evaluationStatus || "Pending Evaluation" : "—",
      assignmentStatus: deriveAssignmentStatus(a),
      feedback: sub?.feedback || "",
    };
  });
  const asgCompletionPercent =
    scopedAssignments.length > 0 ? Math.round((asgSubmitted / scopedAssignments.length) * 100) : null;

  // 3. Quizzes (strictly authorized teacher + class + section + subject)
  const scopedQuizzes = getAccessibleQuizzes(context).filter(
    (q) =>
      q.className === student.className &&
      (q.sectionNames || []).includes(student.section) &&
      allowedSubjectSet.has(q.subjectId) &&
      resolveQuizAssignedStudentIds(q).map(String).includes(studentId) &&
      inDateRange(q.startAt || q.endAt || q.createdAt, dateFrom, dateTo)
  );
  let quizAttemptedCount = 0;
  const quizPcts = [];
  const quizItems = [];
  scopedQuizzes.forEach((q) => {
    const stAttempts = getAttemptsForQuiz(q.id).filter(
      (att) => String(att.studentId) === studentId && att.status !== "In Progress"
    );
    if (stAttempts.length > 0) {
      quizAttemptedCount += 1;
      stAttempts.forEach((att, idx) => {
        const res = computeAttemptResult(q, att);
        const pct = typeof res?.percentage === "number" && Number.isFinite(res.percentage) ? Math.round(res.percentage) : null;
        if (pct != null) quizPcts.push(pct);
        quizItems.push({
          id: `${q.id}-${att.id || idx}`,
          quizTitle: q.title,
          quizDate: att.submittedAt || q.startAt || q.createdAt || "",
          attemptNumber: idx + 1,
          marksObtained: res?.obtainedMarks ?? null,
          maxMarks: res?.totalMarks ?? q.totalMarks ?? null,
          percentage: pct,
          result: res?.resultStatus || (pct != null ? "Completed" : "Pending"),
        });
      });
    } else {
      quizItems.push({
        id: `${q.id}-pending`,
        quizTitle: q.title,
        quizDate: q.endAt || q.startAt || q.createdAt || "",
        attemptNumber: "—",
        marksObtained: null,
        maxMarks: q.totalMarks ?? null,
        percentage: null,
        result: "Pending",
      });
    }
  });

  // 4. Learning Materials (strictly authorized published materials for subject & section)
  const scopedMaterials = getAccessibleLearningMaterials(context).filter(
    (m) =>
      m.className === student.className &&
      (m.sectionNames || []).includes(student.section) &&
      allowedSubjectSet.has(m.subjectId) &&
      inDateRange(m.publishAt || m.createdAt, dateFrom, dateTo)
  );
  let matCompleted = 0;
  let matInProgress = 0;
  let matNotStarted = 0;
  const matItems = scopedMaterials.map((m) => {
    const prog = getStudentContentProgress(m.id, studentId);
    const rawStatus = String(prog?.status || "").toUpperCase();
    let status = "Not Started";
    if (rawStatus === "COMPLETED") {
      status = "Completed";
      matCompleted += 1;
    } else if (rawStatus === "IN_PROGRESS" || rawStatus === "IN PROGRESS" || rawStatus === "VIEWED") {
      status = "In Progress";
      matInProgress += 1;
    } else {
      matNotStarted += 1;
    }
    return {
      id: m.id,
      chapter: m.chapterName || m.chapter || "General",
      topic: m.topicName || m.topic || "—",
      title: m.title,
      contentType: m.contentType || "Material",
      status,
      lastAccessed: prog?.lastViewedAt || prog?.updatedAt || "",
      completedAt: prog?.completedAt || "",
    };
  });
  const learningPercent =
    scopedMaterials.length > 0 ? Math.round((matCompleted / scopedMaterials.length) * 100) : null;

  // Factual attention flags (no invented grading thresholds)
  const attentionFlags = [];
  if (scopedAssignments.length - asgSubmitted > 0) attentionFlags.push("Pending Assignments");
  if (scopedQuizzes.length - quizAttemptedCount > 0) attentionFlags.push("Pending Quizzes");
  if (matNotStarted + matInProgress > 0) attentionFlags.push("Incomplete Materials");
  if (attSummary.absent > 0) attentionFlags.push("Recorded Absences");

  return {
    student,
    attendance: {
      ...attSummary,
      percentage: attendancePercent,
      records: attRecords,
    },
    assignments: {
      total: scopedAssignments.length,
      submitted: asgSubmitted,
      pending: Math.max(0, scopedAssignments.length - asgSubmitted),
      evaluated: asgEvaluated,
      late: asgLate,
      completionPercent: asgCompletionPercent,
      items: asgItems,
    },
    quizzes: {
      total: scopedQuizzes.length,
      attempted: quizAttemptedCount,
      pending: Math.max(0, scopedQuizzes.length - quizAttemptedCount),
      averagePercent: avgOf(quizPcts),
      highestPercent: quizPcts.length ? Math.max(...quizPcts) : null,
      items: quizItems,
    },
    learning: {
      total: scopedMaterials.length,
      completed: matCompleted,
      inProgress: matInProgress,
      notStarted: matNotStarted,
      completionPercent: learningPercent,
      items: matItems,
    },
    attentionFlags,
  };
}

/** Aggregates summary KPIs from per-student rows without fabricating 0% for missing data. */
export function computeClassProgressSummary(rows = []) {
  return {
    totalStudents: rows.length,
    avgAttendance: avgOf(rows.map((r) => r.attendance.percentage)),
    avgAssignmentCompletion: avgOf(rows.map((r) => r.assignments.completionPercent)),
    avgQuizScore: avgOf(rows.map((r) => r.quizzes.averagePercent)),
    avgLearningProgress: avgOf(rows.map((r) => r.learning.completionPercent)),
  };
}

/** Builds chronological trend points ONLY from actual dated records (never fake history). */
export function computeProgressTrends(rows = []) {
  const byDate = new Map();
  const ensure = (d) => {
    if (!byDate.has(d)) byDate.set(d, { date: d, attPresent: 0, attTotal: 0, quizSum: 0, quizCount: 0 });
    return byDate.get(d);
  };
  rows.forEach((row) => {
    row.attendance.records.forEach((rec) => {
      if (!rec.date) return;
      const bucket = ensure(String(rec.date).slice(0, 10));
      bucket.attTotal += 1;
      if (rec.status === "Present" || rec.status === "Late" || rec.status === "Half Day") bucket.attPresent += 1;
    });
    row.quizzes.items.forEach((item) => {
      if (!item.quizDate || item.percentage == null) return;
      const bucket = ensure(String(item.quizDate).slice(0, 10));
      bucket.quizSum += item.percentage;
      bucket.quizCount += 1;
    });
  });
  return [...byDate.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((b) => ({
      date: b.date,
      attendance: b.attTotal > 0 ? Math.round((b.attPresent / b.attTotal) * 100) : null,
      quizScore: b.quizCount > 0 ? Math.round(b.quizSum / b.quizCount) : null,
    }));
}
