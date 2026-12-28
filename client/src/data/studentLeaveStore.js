import { syncApprovedLeave } from "./studentAttendanceStore.js";

const STORAGE_KEY = "ps_student_leaves_v1";
const listeners = new Set();

export function calculateTotalDays(fromDate, toDate) {
  if (!fromDate || !toDate) return 0;
  const a = new Date(`${fromDate}T00:00:00`);
  const b = new Date(`${toDate}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || b < a) return 0;
  return Math.round((b - a) / 86400000) + 1;
}

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function createInitialState() {
  const today = getTodayIso();
  return {
    seq: 2,
    applications: [
      {
        id: "leave-seed-1",
        applicationNo: "LV-2026-001",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        studentId: "sis-stu-001",
        studentName: "Aarav Sharma",
        admissionNo: "ADM-001",
        className: "Class 1",
        section: "A",
        parentId: "parent-demo-1",
        parentName: "Rajesh Sharma",
        fromDate: today,
        toDate: today,
        totalDays: 1,
        reason: "Family medical appointment in the morning.",
        status: "PENDING",
        appliedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        decisionBy: "",
        decisionAt: "",
        decisionNote: "",
      },
      {
        id: "leave-seed-2",
        applicationNo: "LV-2026-002",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        studentId: "sis-stu-003",
        studentName: "Rohan Verma",
        admissionNo: "ADM-003",
        className: "Class 2",
        section: "A",
        parentId: "parent-verma",
        parentName: "Neha Verma",
        fromDate: today,
        toDate: today,
        totalDays: 1,
        reason: "Attending a family wedding out of station.",
        status: "APPROVED",
        appliedAt: new Date(Date.now() - 86400000).toISOString(),
        decisionBy: "School Admin",
        decisionAt: new Date(Date.now() - 43200000).toISOString(),
        decisionNote: "Approved as requested.",
      },
    ],
  };
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.applications)) return createInitialState();
    return { seq: Number(parsed.seq) || parsed.applications.length, applications: parsed.applications };
  } catch {
    return createInitialState();
  }
}

let state = readStorage();

// Keep approved seed leaves synced with attendance store on startup
state.applications.forEach((app) => {
  if (app.status === "APPROVED") syncApprovedLeave(app);
});

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeLeaveStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function matchScope(app, scope) {
  if (!scope) return true;
  if (scope.branchId && app.branchId && app.branchId !== scope.branchId) return false;
  if (scope.academicYearId && app.academicYearId && app.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function getLeaveApplications(scope) {
  const exact = state.applications.filter((a) => matchScope(a, scope));
  const list =
    exact.length > 0
      ? exact
      : state.applications.filter((a) => a.branchId === "main-campus" && a.academicYearId === "ay-2026-27");
  return [...list].sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
}

export function getLeaveApplicationsForParent({ parentId, studentIds = [] }) {
  const idSet = new Set(studentIds.map(String));
  return [...state.applications]
    .filter((a) => (parentId && String(a.parentId) === String(parentId)) || idSet.has(String(a.studentId)))
    .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
}

export function submitLeaveApplication({ scope, student, parentId, parentName, fromDate, toDate, reason }) {
  if (!student) throw new Error("Please select a child.");
  if (!fromDate || !toDate) throw new Error("From Date and To Date are required.");
  const totalDays = calculateTotalDays(fromDate, toDate);
  if (totalDays <= 0) throw new Error("To Date cannot be earlier than From Date.");
  const cleanReason = String(reason || "").trim();
  if (!cleanReason) throw new Error("Reason for leave is required.");

  // Prevent overlapping pending or approved leave requests for the same student
  const overlap = state.applications.find(
    (a) =>
      String(a.studentId) === String(student.id) &&
      (a.status === "PENDING" || a.status === "APPROVED") &&
      fromDate <= a.toDate &&
      toDate >= a.fromDate
  );
  if (overlap) {
    throw new Error(
      `Overlapping ${overlap.status.toLowerCase()} leave request (${overlap.applicationNo}: ${overlap.fromDate} to ${overlap.toDate}) already exists.`
    );
  }

  const nextSeq = (state.seq || 0) + 1;
  const newApp = {
    id: `leave-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    applicationNo: `LV-2026-${String(nextSeq).padStart(3, "0")}`,
    schoolId: String(scope?.schoolId || "default-school"),
    branchId: String(scope?.branchId || student.branchId || "main-campus"),
    academicYearId: String(scope?.academicYearId || student.academicYearId || "ay-2026-27"),
    studentId: String(student.id),
    studentName: student.name || student.applicantName || "Student",
    admissionNo: student.admissionNo || "—",
    className: student.className || "Class 1",
    section: student.section || student.sectionName || "A",
    parentId: String(parentId || "parent-demo-1"),
    parentName: parentName || student.parentName || "Parent / Guardian",
    fromDate,
    toDate,
    totalDays,
    reason: cleanReason,
    status: "PENDING",
    appliedAt: new Date().toISOString(),
    decisionBy: "",
    decisionAt: "",
    decisionNote: "",
  };

  state = { seq: nextSeq, applications: [newApp, ...state.applications] };
  persist();
  notify();
  return newApp;
}

export function approveLeaveApplication(leaveId, { decisionBy = "School Admin", decisionNote = "" } = {}) {
  const existing = state.applications.find((a) => a.id === leaveId);
  if (!existing) throw new Error("Leave application not found.");
  if (existing.status !== "PENDING") {
    throw new Error(`Application ${existing.applicationNo} is already ${existing.status.toLowerCase()}.`);
  }
  const updated = {
    ...existing,
    status: "APPROVED",
    decisionBy,
    decisionAt: new Date().toISOString(),
    decisionNote: String(decisionNote || "").trim(),
  };
  state = {
    ...state,
    applications: state.applications.map((a) => (a.id === leaveId ? updated : a)),
  };
  persist();
  syncApprovedLeave(updated);
  notify();
  return updated;
}

export function rejectLeaveApplication(leaveId, { decisionBy = "School Admin", decisionNote = "" } = {}) {
  const existing = state.applications.find((a) => a.id === leaveId);
  if (!existing) throw new Error("Leave application not found.");
  if (existing.status !== "PENDING") {
    throw new Error(`Application ${existing.applicationNo} is already ${existing.status.toLowerCase()}.`);
  }
  const cleanNote = String(decisionNote || "").trim();
  if (!cleanNote) throw new Error("Rejection reason is required.");
  const updated = {
    ...existing,
    status: "REJECTED",
    decisionBy,
    decisionAt: new Date().toISOString(),
    decisionNote: cleanNote,
  };
  state = {
    ...state,
    applications: state.applications.map((a) => (a.id === leaveId ? updated : a)),
  };
  persist();
  notify();
  return updated;
}
