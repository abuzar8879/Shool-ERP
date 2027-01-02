/**
 * Shared frontend store for Student Attendance Management.
 *
 * Scopes every attendance record by:
 *   schoolId, branchId, academicYearId, classId, sectionId, date, studentId
 *
 * Designed for reuse across:
 *   - Daily Attendance
 *   - Period-wise Attendance
 *   - Mobile Attendance
 *   - RFID Attendance
 *   - Absentee Notifications
 *   - Leave Management
 *   - Attendance Reports
 *   - Attendance Analysis
 */

export const ATTENDANCE_STATUS = {
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
  LEAVE: "LEAVE",
  LATE: "LATE",
};

// Temporary shared demo threshold until an Attendance Settings module is configured
export const DEFAULT_ATTENDANCE_THRESHOLD_PCT = 75;

const STORAGE_KEY = "ps_student_attendance_v1";
const listeners = new Set();

function makeScopeKey({ schoolId, branchId, academicYearId, classId, sectionId, date }) {
  return [
    String(schoolId || "default-school"),
    String(branchId || "default-branch"),
    String(academicYearId || "default-year"),
    String(classId || "default-class"),
    String(sectionId || "default-section"),
    String(date || ""),
  ].join("::");
}

function makePeriodScopeKey({ schoolId, branchId, academicYearId, classId, sectionId, date, periodId }) {
  return [
    String(schoolId || "default-school"),
    String(branchId || "default-branch"),
    String(academicYearId || "default-year"),
    String(classId || "default-class"),
    String(sectionId || "default-section"),
    String(date || ""),
    String(periodId || ""),
  ].join("::");
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { daily: {}, periodWise: {}, leaves: [] };
    const parsed = JSON.parse(raw);
    return {
      daily: parsed && typeof parsed.daily === "object" ? parsed.daily : {},
      periodWise: parsed && typeof parsed.periodWise === "object" ? parsed.periodWise : {},
      leaves: Array.isArray(parsed?.leaves) ? parsed.leaves : [],
    };
  } catch {
    return { daily: {}, periodWise: {}, leaves: [] };
  }
}

let state = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeAttendanceStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Returns the saved daily attendance session for the exact scope, or null.
 * Record shape:
 * {
 *   schoolId, branchId, academicYearId, classId, sectionId, date,
 *   records: { [studentId]: { status, source, updatedAt } },
 *   savedAt
 * }
 */
export function getDailyAttendance(scope) {
  const key = makeScopeKey(scope);
  const entry = state.daily[key];
  if (!entry) return null;
  return {
    ...entry,
    records: { ...(entry.records || {}) },
  };
}

/**
 * Saves or updates daily attendance for the given scope.
 * Prevents duplicate student records by keying `records` by studentId.
 */
export function saveDailyAttendance(scope, statusMap, { source = "DAILY_WEB", markedBy = "" } = {}) {
  const key = makeScopeKey(scope);
  const now = new Date().toISOString();
  const records = {};
  Object.entries(statusMap || {}).forEach(([studentId, status]) => {
    if (!status) return;
    records[String(studentId)] = {
      studentId: String(studentId),
      status,
      source,
      updatedAt: now,
    };
  });

  state = {
    ...state,
    daily: {
      ...state.daily,
      [key]: {
        schoolId: String(scope.schoolId || "default-school"),
        branchId: String(scope.branchId || "default-branch"),
        academicYearId: String(scope.academicYearId || "default-year"),
        classId: String(scope.classId || "default-class"),
        sectionId: String(scope.sectionId || "default-section"),
        date: String(scope.date || ""),
        records,
        ...(markedBy ? { markedBy: String(markedBy) } : {}),
        savedAt: now,
      },
    },
  };
  persist();
  notify();
  return state.daily[key];
}

/**
 * Returns a Set of studentIds with approved leave covering `date` within scope.
 * Ready for future Leave Management integration.
 */
export function getApprovedLeaveStudentIds({ schoolId, branchId, academicYearId, date }) {
  const ids = new Set();
  if (!date) return ids;
  state.leaves.forEach((leave) => {
    if (String(leave.status || "").toUpperCase() !== "APPROVED") return;
    if (schoolId && leave.schoolId && String(leave.schoolId) !== String(schoolId)) return;
    if (branchId && leave.branchId && String(leave.branchId) !== String(branchId)) return;
    if (academicYearId && leave.academicYearId && String(leave.academicYearId) !== String(academicYearId)) return;
    if (date >= leave.fromDate && date <= leave.toDate) {
      ids.add(String(leave.studentId));
    }
  });
  return ids;
}

/**
 * Adds or updates an approved leave record in the attendance store so
 * Daily Attendance, Period-wise Attendance, and Absentee Notifications
 * immediately reflect approved leave without overwriting locked records.
 */
export function syncApprovedLeave(leave) {
  if (!leave?.id) return;
  const nextLeaves = state.leaves.filter((l) => l.id !== leave.id);
  if (String(leave.status || "").toUpperCase() === "APPROVED") {
    nextLeaves.push({
      id: leave.id,
      schoolId: String(leave.schoolId || "default-school"),
      branchId: String(leave.branchId || "main-campus"),
      academicYearId: String(leave.academicYearId || "ay-2026-27"),
      studentId: String(leave.studentId),
      fromDate: String(leave.fromDate),
      toDate: String(leave.toDate),
      status: "APPROVED",
    });
  }
  state = { ...state, leaves: nextLeaves };
  persist();
  notify();
}

/**
 * Helper for Leave Management / future pages to list all saved daily sessions.
 */
export function getAllDailyAttendanceSessions() {
  return Object.values(state.daily);
}

/**
 * Helper for future Absentee Notifications / Reports.
 */
export function getAbsentStudentsForDate(scope) {
  const session = getDailyAttendance(scope);
  if (!session) return [];
  return Object.values(session.records)
    .filter((r) => r.status === ATTENDANCE_STATUS.ABSENT)
    .map((r) => r.studentId);
}

/**
 * Period-wise Attendance (kept completely separate from Daily Attendance).
 * Scoped by: schoolId, branchId, academicYearId, classId, sectionId, date, periodId
 * Stores subjectId, subjectName, teacherId, teacherName, startTime, endTime.
 */
export function getPeriodAttendance(scope) {
  const key = makePeriodScopeKey(scope);
  const entry = state.periodWise[key];
  if (!entry) return null;
  return {
    ...entry,
    records: { ...(entry.records || {}) },
  };
}

export function savePeriodAttendance(
  scope,
  statusMap,
  {
    subjectId = "",
    subjectName = "",
    teacherId = "",
    teacherName = "",
    markedBy = "",
    originalTeacherId = "",
    isSubstitution = false,
    startTime = "",
    endTime = "",
    source = "PERIOD_WEB",
  } = {}
) {
  const key = makePeriodScopeKey(scope);
  const now = new Date().toISOString();
  const records = {};
  Object.entries(statusMap || {}).forEach(([studentId, status]) => {
    if (!status) return;
    records[String(studentId)] = {
      studentId: String(studentId),
      status,
      source,
      updatedAt: now,
    };
  });

  state = {
    ...state,
    periodWise: {
      ...state.periodWise,
      [key]: {
        schoolId: String(scope.schoolId || "default-school"),
        branchId: String(scope.branchId || "default-branch"),
        academicYearId: String(scope.academicYearId || "default-year"),
        classId: String(scope.classId || "default-class"),
        sectionId: String(scope.sectionId || "default-section"),
        date: String(scope.date || ""),
        periodId: String(scope.periodId || ""),
        subjectId: String(subjectId || ""),
        subjectName: String(subjectName || ""),
        teacherId: String(teacherId || ""),
        teacherName: String(teacherName || ""),
        ...(markedBy ? { markedBy: String(markedBy) } : {}),
        ...(isSubstitution ? { isSubstitution: true, originalTeacherId: String(originalTeacherId || "") } : {}),
        startTime: String(startTime || ""),
        endTime: String(endTime || ""),
        records,
        savedAt: now,
      },
    },
  };
  persist();
  notify();
  return state.periodWise[key];
}

export function getAllPeriodAttendanceSessions() {
  return Object.values(state.periodWise);
}
