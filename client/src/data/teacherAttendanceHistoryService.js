/**
 * Read-only Teacher Attendance History helpers over the shared ps_student_attendance_v1 store.
 * Zero duplicate storage — strictly enforces teacherAccessService.js responsibilities.
 */

import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getAllDailyAttendanceSessions, getAllPeriodAttendanceSessions } from "./studentAttendanceStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import {
  canMarkDailyAttendance,
  getAccessibleSubjects,
} from "./teacherAccessService.js";

function inDateRange(isoDate, dateFrom, dateTo) {
  if (!isoDate) return !dateFrom && !dateTo;
  const d = String(isoDate).slice(0, 10);
  if (dateFrom && d < dateFrom) return false;
  if (dateTo && d > dateTo) return false;
  return true;
}

function normalizeStatus(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (s === "P" || s === "PRESENT") return "Present";
  if (s === "A" || s === "ABSENT") return "Absent";
  if (s === "L" || s === "LATE") return "Late";
  if (s === "LV" || s === "LEAVE" || s === "ON LEAVE" || s === "ON_LEAVE") return "On Leave";
  if (s === "HD" || s === "HALF DAY" || s === "HALF_DAY") return "Half Day";
  return "";
}

function dayName(iso) {
  if (!iso) return "—";
  try {
    return new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long" });
  } catch {
    return "—";
  }
}

function summarizeSessionRecords(recordsObj = {}, studentMap = new Map()) {
  const rows = Object.entries(recordsObj || {}).map(([stuId, rec]) => {
    const stu = studentMap.get(String(stuId));
    const status = normalizeStatus(typeof rec === "object" ? rec?.status : rec);
    return {
      studentId: String(stuId),
      name: stu?.name || `Student ${stuId}`,
      admissionNo: stu?.admissionNo || "—",
      rollNo: stu?.rollNo || "—",
      initials: stu?.initials || "?",
      avatarBg: stu?.avatarBg || "#DBEAFE",
      avatarColor: stu?.avatarColor || "#1D4ED8",
      photoUrl: stu?.photoUrl || "",
      status: status || "Unmarked",
      updatedAt: typeof rec === "object" ? rec?.updatedAt || "" : "",
    };
  });

  let present = 0;
  let absent = 0;
  let onLeave = 0;
  let late = 0;
  rows.forEach((r) => {
    if (r.status === "Present" || r.status === "Half Day") present += 1;
    else if (r.status === "Absent") absent += 1;
    else if (r.status === "On Leave") onLeave += 1;
    else if (r.status === "Late") late += 1;
  });
  const total = rows.length;
  const pct = total > 0 ? Math.round(((present + late) / total) * 100) : null;
  rows.sort((a, b) => String(a.rollNo || "").localeCompare(String(b.rollNo || ""), undefined, { numeric: true }));
  return { rows, total, present, absent, onLeave, late, percentage: pct };
}

function buildStudentMap() {
  const map = new Map();
  (getEnrolledStudents() || []).forEach((s) => map.set(String(s.id), s));
  return map;
}

/** Returns daily attendance sessions strictly for explicit Class Teacher sections. */
export function getTeacherDailyHistory(
  context,
  { dateFrom = "", dateTo = "", className = "ALL", sectionName = "ALL" } = {}
) {
  if (!context?.operationalAllowed) return [];
  const ctSections = new Set(
    (context.classTeacherResponsibilities || []).map((r) => `${r.className}::${r.sectionName}`)
  );
  if (ctSections.size === 0) return [];

  const studentMap = buildStudentMap();
  return (getAllDailyAttendanceSessions() || [])
    .filter((s) => {
      if (String(s.schoolId || "") !== context.schoolId) return false;
      if (String(s.branchId || "") !== context.branchId) return false;
      if (String(s.academicYearId || "") !== context.academicYearId) return false;
      if (!ctSections.has(`${s.classId}::${s.sectionId}`)) return false;
      if (className && className !== "ALL" && s.classId !== className) return false;
      if (sectionName && sectionName !== "ALL" && s.sectionId !== sectionName) return false;
      if (!inDateRange(s.date, dateFrom, dateTo)) return false;
      return true;
    })
    .map((s) => {
      const stats = summarizeSessionRecords(s.records, studentMap);
      return {
        id: `daily-${s.classId}-${s.sectionId}-${s.date}`,
        type: "Daily",
        date: s.date,
        day: dayName(s.date),
        className: s.classId,
        sectionName: s.sectionId,
        subjectId: "",
        subjectName: "Full Day",
        periodId: "",
        startTime: "",
        endTime: "",
        markedBy: s.markedBy || "—",
        savedAt: s.savedAt || "",
        status: "Submitted",
        ...stats,
      };
    })
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

/** Returns period-wise sessions strictly authorized for this teacher (regular or substitution). */
export function getTeacherPeriodHistory(
  context,
  {
    dateFrom = "",
    dateTo = "",
    className = "ALL",
    sectionName = "ALL",
    subjectId = "ALL",
    periodId = "ALL",
    lectureType = "ALL",
  } = {}
) {
  if (!context?.operationalAllowed) return [];
  const allowedKeys = new Set(
    (context.allocations || []).map((a) => `${a.className}::${a.sectionName}::${a.subjectId}`)
  );
  const studentMap = buildStudentMap();

  return (getAllPeriodAttendanceSessions() || [])
    .filter((s) => {
      if (String(s.schoolId || "") !== context.schoolId) return false;
      if (String(s.branchId || "") !== context.branchId) return false;
      if (String(s.academicYearId || "") !== context.academicYearId) return false;

      const isMine = String(s.teacherId || "") === String(context.teacherId);
      const isMyAlloc = allowedKeys.has(`${s.classId}::${s.sectionId}::${s.subjectId}`);
      if (!isMine && !isMyAlloc) return false;
      if (s.teacherId && String(s.teacherId) !== String(context.teacherId)) return false;

      const isSub = Boolean(s.isSubstitution);
      if (lectureType === "Regular" && isSub) return false;
      if (lectureType === "Substitution" && !isSub) return false;

      if (className && className !== "ALL" && s.classId !== className) return false;
      if (sectionName && sectionName !== "ALL" && s.sectionId !== sectionName) return false;
      if (subjectId && subjectId !== "ALL" && s.subjectId !== subjectId) return false;
      if (periodId && periodId !== "ALL" && s.periodId !== periodId) return false;
      if (!inDateRange(s.date, dateFrom, dateTo)) return false;
      return true;
    })
    .map((s) => {
      const stats = summarizeSessionRecords(s.records, studentMap);
      return {
        id: `period-${s.classId}-${s.sectionId}-${s.date}-${s.periodId}`,
        type: "Period-wise",
        date: s.date,
        day: dayName(s.date),
        className: s.classId,
        sectionName: s.sectionId,
        subjectId: s.subjectId || "",
        subjectName: s.subjectName || getSubjectById(s.subjectId)?.name || s.subjectId || "—",
        periodId: s.periodId || "—",
        startTime: s.startTime || "",
        endTime: s.endTime || "",
        isSubstitution: Boolean(s.isSubstitution),
        lectureType: s.isSubstitution ? "Substitution" : "Regular",
        teacherName: s.teacherName || "—",
        markedBy: s.markedBy || s.teacherName || "—",
        savedAt: s.savedAt || "",
        status: "Submitted",
        ...stats,
      };
    })
    .sort((a, b) => {
      const d = String(b.date || "").localeCompare(String(a.date || ""));
      if (d !== 0) return d;
      return String(a.periodId || "").localeCompare(String(b.periodId || ""));
    });
}

/** Aggregated KPI summary for a single tab (never mixes Daily and Period-wise). */
export function summarizeAttendanceSessions(sessions = []) {
  let present = 0;
  let absent = 0;
  let onLeave = 0;
  let late = 0;
  let totalMarks = 0;
  sessions.forEach((s) => {
    present += s.present || 0;
    absent += s.absent || 0;
    onLeave += s.onLeave || 0;
    late += s.late || 0;
    totalMarks += s.total || 0;
  });
  return {
    sessions: sessions.length,
    present,
    absent,
    onLeave,
    late,
    percentage: totalMarks > 0 ? Math.round(((present + late) / totalMarks) * 100) : null,
  };
}

/** Returns authorized attendance history, summary, distribution, and monthly trend for one student. */
export function getTeacherStudentHistory(
  context,
  student,
  { attendanceType = "PERIOD", subjectId = "ALL", dateFrom = "", dateTo = "" } = {}
) {
  if (!context?.operationalAllowed || !student) {
    return {
      records: [],
      summary: { total: 0, present: 0, absent: 0, onLeave: 0, late: 0, percentage: null },
      distribution: [],
      monthlyTrend: [],
    };
  }
  const studentId = String(student.id);
  const rows = [];

  if (attendanceType === "DAILY") {
    if (!canMarkDailyAttendance(context, student.className, student.section)) {
      return {
        records: [],
        summary: { total: 0, present: 0, absent: 0, onLeave: 0, late: 0, percentage: null },
        distribution: [],
        monthlyTrend: [],
      };
    }
    getTeacherDailyHistory(context, {
      dateFrom,
      dateTo,
      className: student.className,
      sectionName: student.section,
    }).forEach((session) => {
      const rec = session.rows.find((r) => r.studentId === studentId);
      if (!rec) return;
      rows.push({
        id: `${session.id}-${studentId}`,
        date: session.date,
        day: session.day,
        attendanceType: "Daily",
        period: "—",
        subjectName: "Full Day",
        status: rec.status,
        markedBy: session.markedBy,
        markedTime: session.savedAt,
      });
    });
  } else {
    const allowedSubjects = new Set(
      getAccessibleSubjects(context, { className: student.className, sectionName: student.section })
    );
    getTeacherPeriodHistory(context, {
      dateFrom,
      dateTo,
      className: student.className,
      sectionName: student.section,
      subjectId,
    }).forEach((session) => {
      if (!session.isSubstitution && !allowedSubjects.has(session.subjectId)) return;
      const rec = session.rows.find((r) => r.studentId === studentId);
      if (!rec) return;
      rows.push({
        id: `${session.id}-${studentId}`,
        date: session.date,
        day: session.day,
        attendanceType: session.isSubstitution ? "Substitution" : "Period-wise",
        period: session.periodId,
        subjectName: session.subjectName,
        status: rec.status,
        markedBy: session.markedBy,
        markedTime: session.savedAt,
      });
    });
  }

  let present = 0;
  let absent = 0;
  let onLeave = 0;
  let late = 0;
  const byMonth = new Map();

  rows.forEach((r) => {
    if (r.status === "Present" || r.status === "Half Day") present += 1;
    else if (r.status === "Absent") absent += 1;
    else if (r.status === "On Leave") onLeave += 1;
    else if (r.status === "Late") late += 1;

    const mk = String(r.date || "").slice(0, 7);
    if (mk) {
      if (!byMonth.has(mk)) byMonth.set(mk, { month: mk, present: 0, total: 0 });
      const b = byMonth.get(mk);
      b.total += 1;
      if (r.status === "Present" || r.status === "Late" || r.status === "Half Day") b.present += 1;
    }
  });

  const total = rows.length;
  const distribution = [
    { name: "Present", value: present, color: "#16A34A" },
    { name: "Absent", value: absent, color: "#DC2626" },
    { name: "On Leave", value: onLeave, color: "#7C3AED" },
    { name: "Late", value: late, color: "#EA580C" },
  ];
  const monthlyTrend = [...byMonth.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      month: m.month,
      percentage: m.total > 0 ? Math.round((m.present / m.total) * 100) : null,
    }));

  return {
    records: rows,
    summary: {
      total,
      present,
      absent,
      onLeave,
      late,
      percentage: total > 0 ? Math.round(((present + late) / total) * 100) : null,
    },
    distribution,
    monthlyTrend,
  };
}
