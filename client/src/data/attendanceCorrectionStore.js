/**
 * Shared frontend store for Student Attendance Correction Requests.
 * Designed for reuse by Teacher Portal (Step 10A) and future Admin approval (Step 10B).
 * Submitting a request NEVER modifies the original attendance record in studentAttendanceStore.
 */

import {
  ATTENDANCE_STATUS,
  getDailyAttendance,
  getPeriodAttendance,
  saveDailyAttendance,
  savePeriodAttendance,
} from "./studentAttendanceStore.js";

export const CORRECTION_STORAGE_KEY = "ps_attendance_correction_requests_v1";
const listeners = new Set();

export const CORRECTION_REASONS = [
  "Incorrect Attendance Marking",
  "Student Arrived Late",
  "Approved Leave Updated",
  "Technical Issue",
  "Attendance Recorded Incorrectly",
  "Other",
];

export const REJECTION_REASONS = [
  "Insufficient Information",
  "Incorrect Attendance Request",
  "Attendance Already Correct",
  "Conflicting Attendance Records",
  "Leave Record Conflict",
  "Other",
];

const ADMIN_ROLES = new Set(["SCHOOL_ADMIN", "SUPER_ADMIN"]);

function readStorage() {
  try {
    const raw = localStorage.getItem(CORRECTION_STORAGE_KEY);
    if (!raw) return { nextSeq: 1, records: [] };
    const parsed = JSON.parse(raw);
    return {
      nextSeq: Number.isInteger(parsed?.nextSeq) && parsed.nextSeq > 0 ? parsed.nextSeq : 1,
      records: Array.isArray(parsed?.records) ? parsed.records : [],
    };
  } catch {
    return { nextSeq: 1, records: [] };
  }
}

let state = readStorage();

function persist() {
  try {
    localStorage.setItem(CORRECTION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state.records));
}

export function subscribeCorrectionStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function formatRefNo(seq) {
  const yr = new Date().getFullYear();
  return `ACR-${yr}-${String(seq).padStart(4, "0")}`;
}

function sameTargetRecord(rec, target) {
  return (
    String(rec.schoolId || "") === String(target.schoolId || "") &&
    String(rec.branchId || "") === String(target.branchId || "") &&
    String(rec.academicYearId || "") === String(target.academicYearId || "") &&
    String(rec.attendanceType || "") === String(target.attendanceType || "") &&
    String(rec.attendanceDate || "") === String(target.attendanceDate || "") &&
    String(rec.className || "") === String(target.className || "") &&
    String(rec.sectionName || "") === String(target.sectionName || "") &&
    String(rec.periodId || "") === String(target.periodId || "") &&
    String(rec.studentId || "") === String(target.studentId || "")
  );
}

/** Returns correction requests strictly owned by the given teacher context and scope. */
export function getTeacherCorrectionRequests(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.records]
    .filter((r) => {
      if (String(r.schoolId || "") !== context.schoolId) return false;
      if (String(r.branchId || "") !== context.branchId) return false;
      if (String(r.academicYearId || "") !== context.academicYearId) return false;
      if (String(r.requestingTeacherId || "") !== String(context.teacherId)) return false;
      if (filters.status && filters.status !== "ALL" && r.status !== filters.status) return false;
      if (filters.attendanceType && filters.attendanceType !== "ALL" && r.attendanceType !== filters.attendanceType) return false;
      if (filters.className && filters.className !== "ALL" && r.className !== filters.className) return false;
      if (filters.sectionName && filters.sectionName !== "ALL" && r.sectionName !== filters.sectionName) return false;
      if (filters.subjectId && filters.subjectId !== "ALL" && r.subjectId !== filters.subjectId) return false;
      if (filters.dateFrom && r.attendanceDate < filters.dateFrom) return false;
      if (filters.dateTo && r.attendanceDate > filters.dateTo) return false;
      if (q) {
        const hay = `${r.referenceNo} ${r.studentName} ${r.admissionNo} ${r.rollNo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => String(b.requestedAt || "").localeCompare(String(a.requestedAt || "")));
}

export function findPendingCorrectionForRecord(target) {
  return (
    state.records.find((r) => r.status === "Pending" && sameTargetRecord(r, target)) || null
  );
}

/**
 * Validates and creates a Pending correction request WITHOUT modifying original attendance.
 */
export function submitCorrectionRequest({
  context,
  attendanceType,
  attendanceDate,
  className,
  sectionName,
  periodId = "",
  subjectId = "",
  subjectName = "",
  studentId,
  studentName = "",
  admissionNo = "",
  rollNo = "",
  requestedStatus,
  reason,
  explanation,
  previousRequestId = "",
}) {
  if (!context?.operationalAllowed) throw new Error("Active teacher authorization is required.");
  if (!attendanceDate) throw new Error("Attendance date is required.");
  if (attendanceDate > todayIso()) throw new Error("Cannot request a correction for a future date.");
  if (!className || !sectionName) throw new Error("Class and section are required.");
  if (!studentId) throw new Error("Select a student from the recorded attendance session.");
  if (!Object.values(ATTENDANCE_STATUS).includes(requestedStatus)) {
    throw new Error("Select a valid requested attendance status.");
  }
  if (!String(reason || "").trim()) throw new Error("Select a correction reason.");
  if (!String(explanation || "").trim()) throw new Error("Provide a correction explanation.");

  const scope = {
    schoolId: context.schoolId,
    branchId: context.branchId,
    academicYearId: context.academicYearId,
    classId: className,
    sectionId: sectionName,
    date: attendanceDate,
    ...(attendanceType === "PERIOD" ? { periodId } : {}),
  };

  const session =
    attendanceType === "DAILY" ? getDailyAttendance(scope) : getPeriodAttendance(scope);
  if (!session) throw new Error("No recorded attendance session found for the selected selection.");

  const existingStudentRec = session.records?.[String(studentId)];
  if (!existingStudentRec || !existingStudentRec.status) {
    throw new Error("No existing attendance mark found for the selected student.");
  }

  const originalStatus = existingStudentRec.status;
  if (originalStatus === requestedStatus) {
    throw new Error("Requested status must differ from the original attendance status.");
  }

  const target = {
    schoolId: context.schoolId,
    branchId: context.branchId,
    academicYearId: context.academicYearId,
    attendanceType,
    attendanceDate,
    className,
    sectionName,
    periodId: attendanceType === "PERIOD" ? String(periodId || "") : "",
    studentId: String(studentId),
  };

  if (findPendingCorrectionForRecord(target)) {
    throw new Error("A pending correction request already exists for this student and attendance record.");
  }

  const now = new Date().toISOString();
  const seq = state.nextSeq;
  const referenceNo = formatRefNo(seq);
  const record = {
    id: `acr-${Date.now().toString(36)}-${seq}`,
    referenceNo,
    schoolId: context.schoolId,
    branchId: context.branchId,
    academicYearId: context.academicYearId,
    attendanceType,
    attendanceDate,
    className,
    sectionName,
    subjectId: attendanceType === "PERIOD" ? String(subjectId || session.subjectId || "") : "",
    subjectName: attendanceType === "PERIOD" ? String(subjectName || session.subjectName || "") : "",
    periodId: attendanceType === "PERIOD" ? String(periodId || session.periodId || "") : "",
    studentId: String(studentId),
    studentName: String(studentName || studentId),
    admissionNo: String(admissionNo || "—"),
    rollNo: String(rollNo || "—"),
    requestingTeacherId: String(context.teacherId),
    requestingTeacherName: String(context.displayName || context.teacherId),
    originalTeacherId: String(session.teacherId || session.markedBy || ""),
    originalStatus,
    requestedStatus,
    reason: String(reason).trim(),
    explanation: String(explanation).trim(),
    status: "Pending",
    requestedAt: now,
    reviewedBy: "",
    reviewedAt: "",
    reviewReason: "",
    withdrawnAt: "",
    previousRequestId: String(previousRequestId || ""),
    timeline: [
      { event: "Attendance Recorded", at: session.savedAt || "", by: session.markedBy || session.teacherName || "Teacher", note: `Status: ${originalStatus}` },
      { event: "Correction Requested", at: now, by: context.displayName || context.teacherId, note: `${originalStatus} → ${requestedStatus}` },
      { event: "Pending Approval", at: now, by: "System", note: "Awaiting administrator review." },
    ],
  };

  state = {
    nextSeq: seq + 1,
    records: [record, ...state.records],
  };
  persist();
  notify();
  return record;
}

/** Withdraws a teacher's own Pending correction request without deleting history. */
export function withdrawCorrectionRequest(requestId, context) {
  if (!context?.operationalAllowed) throw new Error("Active teacher authorization is required.");
  const target = state.records.find((r) => r.id === requestId);
  if (!target) throw new Error("Correction request not found.");
  if (String(target.requestingTeacherId) !== String(context.teacherId)) {
    throw new Error("You can only withdraw your own correction requests.");
  }
  if (target.status !== "Pending") {
    throw new Error("Only pending correction requests can be withdrawn.");
  }
  const now = new Date().toISOString();
  state = {
    ...state,
    records: state.records.map((r) =>
      r.id === requestId
        ? {
            ...r,
            status: "Withdrawn",
            withdrawnAt: now,
            timeline: [
              ...(r.timeline || []),
              { event: "Withdrawn", at: now, by: context.displayName || context.teacherId, note: "Withdrawn by requesting teacher." },
            ],
          }
        : r
    ),
  };
  persist();
  notify();
  return state.records.find((r) => r.id === requestId);
}

/** Reads the live actual attendance status for a correction request's target record. */
export function getCurrentAttendanceStatus(record) {
  if (!record) return null;
  const scope = {
    schoolId: record.schoolId,
    branchId: record.branchId,
    academicYearId: record.academicYearId,
    classId: record.className,
    sectionId: record.sectionName,
    date: record.attendanceDate,
    ...(record.attendanceType === "PERIOD" ? { periodId: record.periodId } : {}),
  };
  const session = record.attendanceType === "DAILY" ? getDailyAttendance(scope) : getPeriodAttendance(scope);
  if (!session) return null;
  return session.records?.[String(record.studentId)]?.status || null;
}

/** Returns correction requests strictly scoped for an authorized Admin view. */
export function getAdminCorrectionRequests(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.records]
    .filter((r) => {
      if (scope.schoolId && String(r.schoolId || "") !== String(scope.schoolId)) return false;
      if (scope.branchId && String(r.branchId || "") !== String(scope.branchId)) return false;
      if (scope.academicYearId && String(r.academicYearId || "") !== String(scope.academicYearId)) return false;
      if (filters.status && filters.status !== "ALL" && r.status !== filters.status) return false;
      if (filters.teacherId && filters.teacherId !== "ALL" && String(r.requestingTeacherId) !== String(filters.teacherId)) return false;
      if (filters.attendanceType && filters.attendanceType !== "ALL" && r.attendanceType !== filters.attendanceType) return false;
      if (filters.className && filters.className !== "ALL" && r.className !== filters.className) return false;
      if (filters.sectionName && filters.sectionName !== "ALL" && r.sectionName !== filters.sectionName) return false;
      if (filters.subjectId && filters.subjectId !== "ALL" && r.subjectId !== filters.subjectId) return false;
      if (filters.dateFrom && r.attendanceDate < filters.dateFrom) return false;
      if (filters.dateTo && r.attendanceDate > filters.dateTo) return false;
      if (q) {
        const hay = `${r.referenceNo} ${r.studentName} ${r.admissionNo} ${r.requestingTeacherName} ${r.requestingTeacherId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => String(b.requestedAt || "").localeCompare(String(a.requestedAt || "")));
}

export function getPendingCorrectionCount(scope = {}) {
  return getAdminCorrectionRequests(scope, { status: "Pending" }).length;
}

/**
 * Atomically validates and approves a Pending correction request, updating ONLY
 * the target student's status in the original attendance session.
 */
export function approveCorrectionRequest(
  requestId,
  { reviewerId = "", reviewerName = "School Admin", reviewerRole = "", note = "", schoolId = "", branchId = "", academicYearId = "" } = {}
) {
  if (!ADMIN_ROLES.has(String(reviewerRole || "").toUpperCase())) {
    throw new Error("You do not have permission to approve attendance corrections.");
  }
  const target = state.records.find((r) => r.id === requestId);
  if (!target) throw new Error("Correction request not found.");
  if (schoolId && String(target.schoolId) !== String(schoolId)) {
    throw new Error("Cross-school approval is not permitted.");
  }
  if (branchId && String(target.branchId) !== String(branchId)) {
    throw new Error("Cross-branch approval is not permitted.");
  }
  if (academicYearId && String(target.academicYearId) !== String(academicYearId)) {
    throw new Error("Academic year scope mismatch.");
  }
  if (reviewerId && String(reviewerId) === String(target.requestingTeacherId)) {
    throw new Error("Self-approval of your own correction request is not allowed.");
  }
  if (target.status !== "Pending") {
    throw new Error(`Cannot approve a request with status "${target.status}".`);
  }

  const attScope = {
    schoolId: target.schoolId,
    branchId: target.branchId,
    academicYearId: target.academicYearId,
    classId: target.className,
    sectionId: target.sectionName,
    date: target.attendanceDate,
    ...(target.attendanceType === "PERIOD" ? { periodId: target.periodId } : {}),
  };

  const session = target.attendanceType === "DAILY" ? getDailyAttendance(attScope) : getPeriodAttendance(attScope);
  if (!session) throw new Error("Original attendance session could not be found.");

  const currentStatus = session.records?.[String(target.studentId)]?.status || null;
  if (!currentStatus) throw new Error("Original student attendance record could not be found.");
  if (currentStatus !== target.originalStatus) {
    throw new Error(
      "This attendance record has changed since the correction request was submitted. Please review the latest record."
    );
  }

  // Build updated status map preserving EVERY other student untouched
  const nextStatusMap = {};
  Object.entries(session.records || {}).forEach(([sid, rec]) => {
    nextStatusMap[sid] = rec.status;
  });
  nextStatusMap[String(target.studentId)] = target.requestedStatus;

  // Update the exact original attendance session first; abort if it throws
  if (target.attendanceType === "DAILY") {
    saveDailyAttendance(attScope, nextStatusMap, {
      source: session.records?.[String(target.studentId)]?.source || "DAILY_WEB",
      markedBy: session.markedBy || "",
    });
  } else {
    savePeriodAttendance(attScope, nextStatusMap, {
      subjectId: session.subjectId || target.subjectId,
      subjectName: session.subjectName || target.subjectName,
      teacherId: session.teacherId || target.originalTeacherId,
      teacherName: session.teacherName || "",
      markedBy: session.markedBy || session.teacherName || "",
      isSubstitution: Boolean(session.isSubstitution),
      originalTeacherId: session.originalTeacherId || "",
      startTime: session.startTime || "",
      endTime: session.endTime || "",
      source: session.records?.[String(target.studentId)]?.source || "PERIOD_WEB",
    });
  }

  const now = new Date().toISOString();
  const cleanNote = String(note || "").trim();
  state = {
    ...state,
    records: state.records.map((r) =>
      r.id === requestId
        ? {
            ...r,
            status: "Approved",
            finalStatus: target.requestedStatus,
            reviewedBy: String(reviewerName || reviewerId || "School Admin"),
            reviewedAt: now,
            reviewReason: cleanNote,
            timeline: [
              ...(r.timeline || []),
              {
                event: "Approved",
                at: now,
                by: String(reviewerName || reviewerId || "School Admin"),
                note: cleanNote || "Correction request approved.",
              },
              {
                event: "Attendance Updated",
                at: now,
                by: "System",
                note: `${target.originalStatus} → ${target.requestedStatus}`,
              },
            ],
          }
        : r
    ),
  };
  persist();
  notify();
  return state.records.find((r) => r.id === requestId);
}

/** Rejects a Pending correction request WITHOUT modifying the original attendance record. */
export function rejectCorrectionRequest(
  requestId,
  { reviewerId = "", reviewerName = "School Admin", reviewerRole = "", reason = "", note = "", schoolId = "", branchId = "", academicYearId = "" } = {}
) {
  if (!ADMIN_ROLES.has(String(reviewerRole || "").toUpperCase())) {
    throw new Error("You do not have permission to reject attendance corrections.");
  }
  if (!String(reason || "").trim()) {
    throw new Error("Rejection reason is required.");
  }
  const target = state.records.find((r) => r.id === requestId);
  if (!target) throw new Error("Correction request not found.");
  if (schoolId && String(target.schoolId) !== String(schoolId)) {
    throw new Error("Cross-school rejection is not permitted.");
  }
  if (branchId && String(target.branchId) !== String(branchId)) {
    throw new Error("Cross-branch rejection is not permitted.");
  }
  if (academicYearId && String(target.academicYearId) !== String(academicYearId)) {
    throw new Error("Academic year scope mismatch.");
  }
  if (target.status !== "Pending") {
    throw new Error(`Cannot reject a request with status "${target.status}".`);
  }

  const now = new Date().toISOString();
  const fullReason = [String(reason).trim(), String(note || "").trim()].filter(Boolean).join(" — ");
  state = {
    ...state,
    records: state.records.map((r) =>
      r.id === requestId
        ? {
            ...r,
            status: "Rejected",
            finalStatus: target.originalStatus,
            reviewedBy: String(reviewerName || reviewerId || "School Admin"),
            reviewedAt: now,
            reviewReason: fullReason,
            timeline: [
              ...(r.timeline || []),
              {
                event: "Rejected",
                at: now,
                by: String(reviewerName || reviewerId || "School Admin"),
                note: fullReason,
              },
            ],
          }
        : r
    ),
  };
  persist();
  notify();
  return state.records.find((r) => r.id === requestId);
}
