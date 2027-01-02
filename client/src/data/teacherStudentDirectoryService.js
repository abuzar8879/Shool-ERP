/**
 * Scoped, privacy-allowlisted Student Directory helpers for the Teacher Portal.
 * Enforces deny-by-default access through teacherAccessService.js and never
 * exposes sensitive administrative, financial, credential, or address fields.
 */

import { getSubmissionsForAssignment, resolveAssignedStudentIds } from "./assignmentStore.js";
import { getStudentHouseAndClubs } from "./houseClubStore.js";
import { getStudentContentProgress } from "./learningContentStore.js";
import { getAttemptsForQuiz, resolveQuizAssignedStudentIds, computeAttemptResult } from "./quizStore.js";
import { getAllDailyAttendanceSessions, getAllPeriodAttendanceSessions } from "./studentAttendanceStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import {
  canMarkDailyAttendance,
  getAccessibleAssignments,
  getAccessibleClassSections,
  getAccessibleLearningMaterials,
  getAccessibleQuizzes,
  getAccessibleStudents,
  getAccessibleSubjects,
} from "./teacherAccessService.js";

/** Strictly allowlisted student projection for teacher-facing views. */
export function toTeacherStudentView(student, { house = null, clubs = [], yearName = "" } = {}) {
  if (!student) return null;
  return {
    id: String(student.id),
    admissionNo: student.admissionNo || "—",
    grNumber: student.grNumber || student.grNo || "—",
    name: student.name || "—",
    initials: student.initials || "?",
    avatarBg: student.avatarBg || "#DBEAFE",
    avatarColor: student.avatarColor || "#1D4ED8",
    photoUrl: student.photoUrl || "",
    className: student.className || "",
    section: student.section || "",
    rollNo: student.rollNo || "—",
    gender: student.gender || "Unspecified",
    status: student.status || "Active",
    academicYearId: student.academicYearId || "",
    branchId: student.branchId || "",
    yearName: yearName || student.academicYearId || "",
    house: house?.name || "Unassigned",
    houseColor: house?.color || "#64748B",
    clubs: (clubs || []).map((c) => ({ id: c.id, name: c.name, color: c.color || "#1D4ED8" })),
  };
}

/** Returns only authorized, allowlisted students for the given teacher context. */
export function getTeacherDirectoryStudents(context, { yearName = "" } = {}) {
  if (!context?.operationalAllowed) return [];
  const raw = getAccessibleStudents(context);
  const seen = new Set();
  const result = [];
  raw.forEach((student) => {
    const id = String(student.id);
    if (seen.has(id)) return;
    seen.add(id);
    const { house, clubs } = getStudentHouseAndClubs(id);
    result.push(toTeacherStudentView(student, { house, clubs, yearName }));
  });
  return result.sort((a, b) => {
    const c = a.className.localeCompare(b.className, undefined, { numeric: true });
    if (c !== 0) return c;
    const s = a.section.localeCompare(b.section);
    if (s !== 0) return s;
    const r = String(a.rollNo || "").localeCompare(String(b.rollNo || ""), undefined, { numeric: true });
    if (r !== 0) return r;
    return a.name.localeCompare(b.name);
  });
}

/** Filters allowlisted teacher students by search (name/adm/GR/roll), class, section, and gender. */
export function filterTeacherStudents(
  students = [],
  { search = "", className = "ALL", section = "ALL", gender = "ALL" } = {}
) {
  const q = String(search || "").trim().toLowerCase();
  return students.filter((s) => {
    if (className && className !== "ALL" && s.className !== className) return false;
    if (section && section !== "ALL" && s.section !== section) return false;
    if (gender && gender !== "ALL") {
      const g = String(s.gender || "").trim().toLowerCase();
      if (gender === "Male" && g !== "male" && g !== "boy") return false;
      if (gender === "Female" && g !== "female" && g !== "girl") return false;
      if (gender === "Other" && (g === "male" || g === "boy" || g === "female" || g === "girl")) return false;
    }
    if (q) {
      const hay = `${s.name} ${s.admissionNo} ${s.grNumber} ${s.rollNo}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/** Computes unique student counts and class-section counts cleanly handling other/unspecified gender. */
export function getTeacherStudentSummary(students = [], context = null) {
  const unique = new Map();
  students.forEach((s) => unique.set(String(s.id), s));
  let boys = 0;
  let girls = 0;
  let other = 0;
  unique.forEach((s) => {
    const g = String(s.gender || "").trim().toLowerCase();
    if (g === "male" || g === "boy") boys += 1;
    else if (g === "female" || g === "girl") girls += 1;
    else other += 1;
  });
  const classSections = context?.operationalAllowed ? getAccessibleClassSections(context) : [];
  return {
    total: unique.size,
    boys,
    girls,
    other,
    assignedClasses: classSections.length,
  };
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

/**
 * Computes authorized attendance records for one student.
 * Subject teachers see only period-wise records for their authorized subjects;
 * full-day attendance is included only for explicit Class Teachers.
 */
export function getStudentAttendanceOverviewForTeacher(context, student, monthFilter = "") {
  if (!context?.operationalAllowed || !student) {
    return { records: [], summary: { total: 0, present: 0, absent: 0, late: 0, onLeave: 0, percentage: null } };
  }

  const studentId = String(student.id);
  const authorizedSubjects = new Set(
    getAccessibleSubjects(context, { className: student.className, sectionName: student.section })
  );
  const records = [];

  // Period-wise records restricted strictly to teacher's authorized subject & class-section
  const periodSessions = getAllPeriodAttendanceSessions() || [];
  periodSessions.forEach((session) => {
    if (session.schoolId && session.schoolId !== context.schoolId) return;
    if (session.branchId && session.branchId !== context.branchId) return;
    if (session.academicYearId && session.academicYearId !== context.academicYearId) return;
    if (session.classId !== student.className || session.sectionId !== student.section) return;
    if (!session.subjectId || !authorizedSubjects.has(session.subjectId)) return;
    if (monthFilter && !String(session.date || "").startsWith(monthFilter)) return;

    const status = normalizeAttendanceStatus(session.records?.[studentId] ?? session.statusMap?.[studentId]);
    if (!status) return;
    records.push({
      id: `p-${session.date}-${session.periodId}-${session.subjectId}`,
      date: session.date,
      period: session.periodId || "—",
      subjectName: getSubjectById(session.subjectId)?.name || session.subjectId,
      type: "Period-wise",
      status,
    });
  });

  // Daily attendance ONLY if teacher has explicit Class Teacher responsibility for this section
  if (canMarkDailyAttendance(context, student.className, student.section)) {
    const dailySessions = getAllDailyAttendanceSessions() || [];
    dailySessions.forEach((session) => {
      if (session.schoolId && session.schoolId !== context.schoolId) return;
      if (session.branchId && session.branchId !== context.branchId) return;
      if (session.academicYearId && session.academicYearId !== context.academicYearId) return;
      if (session.classId !== student.className || session.sectionId !== student.section) return;
      if (monthFilter && !String(session.date || "").startsWith(monthFilter)) return;

      const status = normalizeAttendanceStatus(session.records?.[studentId] ?? session.statusMap?.[studentId]);
      if (!status) return;
      records.push({
        id: `d-${session.date}`,
        date: session.date,
        period: "Full Day",
        subjectName: "Daily Attendance",
        type: "Daily",
        status,
      });
    });
  }

  records.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  const summary = records.reduce(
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

  return {
    records,
    summary: {
      ...summary,
      percentage: summary.total > 0 ? Math.round(((summary.present + summary.late) / summary.total) * 100) : null,
    },
  };
}

/**
 * Computes authorized academic overview for one student strictly scoped to the
 * logged-in teacher's assigned subjects for that student's class & section.
 */
export function getStudentAcademicOverviewForTeacher(context, student) {
  if (!context?.operationalAllowed || !student) {
    return {
      subjects: [],
      assignments: { total: 0, submitted: 0, pending: 0, evaluated: 0 },
      quizzes: { total: 0, attempts: 0, averagePercent: null },
      learning: { total: 0, completed: 0, percent: null },
    };
  }

  const studentId = String(student.id);
  const subjectIds = getAccessibleSubjects(context, {
    className: student.className,
    sectionName: student.section,
  });
  const allowedSubjects = new Set(subjectIds);

  const subjects = subjectIds.map((id) => ({
    id,
    name: getSubjectById(id)?.name || id,
    code: getSubjectById(id)?.code || "",
  }));

  // Assignments restricted strictly to teacher's authorized subject & section
  const scopedAssignments = getAccessibleAssignments(context).filter(
    (a) =>
      a.className === student.className &&
      (a.sectionNames || []).includes(student.section) &&
      allowedSubjects.has(a.subjectId) &&
      resolveAssignedStudentIds(a).map(String).includes(studentId)
  );
  let submitted = 0;
  let evaluated = 0;
  scopedAssignments.forEach((a) => {
    const sub = getSubmissionsForAssignment(a.id).find((s) => String(s.studentId) === studentId);
    if (sub) {
      submitted += 1;
      if (sub.evaluationStatus === "Evaluated") evaluated += 1;
    }
  });

  // Quizzes restricted strictly to teacher's authorized subject & section
  const scopedQuizzes = getAccessibleQuizzes(context).filter(
    (q) =>
      q.className === student.className &&
      (q.sectionNames || []).includes(student.section) &&
      allowedSubjects.has(q.subjectId) &&
      resolveQuizAssignedStudentIds(q).map(String).includes(studentId)
  );
  let attempts = 0;
  const pctList = [];
  scopedQuizzes.forEach((q) => {
    const stAttempts = getAttemptsForQuiz(q.id).filter(
      (att) => String(att.studentId) === studentId && att.status !== "In Progress"
    );
    attempts += stAttempts.length;
    stAttempts.forEach((att) => {
      const res = computeAttemptResult(q, att);
      if (typeof res?.percentage === "number" && Number.isFinite(res.percentage)) {
        pctList.push(res.percentage);
      }
    });
  });

  // Learning materials restricted strictly to teacher's authorized subject & section
  const scopedMaterials = getAccessibleLearningMaterials(context).filter(
    (m) =>
      m.className === student.className &&
      (m.sectionNames || []).includes(student.section) &&
      allowedSubjects.has(m.subjectId)
  );
  let completedMaterials = 0;
  scopedMaterials.forEach((m) => {
    const prog = getStudentContentProgress(m.id, studentId);
    if (prog && String(prog.status || "").toUpperCase() === "COMPLETED") completedMaterials += 1;
  });

  return {
    subjects,
    assignments: {
      total: scopedAssignments.length,
      submitted,
      pending: Math.max(0, scopedAssignments.length - submitted),
      evaluated,
    },
    quizzes: {
      total: scopedQuizzes.length,
      attempts,
      averagePercent: pctList.length ? Math.round(pctList.reduce((a, b) => a + b, 0) / pctList.length) : null,
    },
    learning: {
      total: scopedMaterials.length,
      completed: completedMaterials,
      percent: scopedMaterials.length ? Math.round((completedMaterials / scopedMaterials.length) * 100) : null,
    },
  };
}
