/**
 * Shared frontend store for Assignments & Student Submissions.
 * Metadata & submissions persist in localStorage (`ps_assignments_v1`).
 * Uploaded attachment & submission file blobs persist in IndexedDB (`ps_assignment_files_db`).
 * Note: Browser-only persistence is scoped to this device/browser profile for demo purposes.
 */

import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_assignments_v1";
const IDB_NAME = "ps_assignment_files_db";
const IDB_STORE = "files";
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const listeners = new Set();

export const ASSIGNMENT_TYPES = [
  "Homework",
  "Classwork",
  "Project",
  "Practical",
  "Worksheet",
  "Research",
  "Other",
];

export const SUBMISSION_MODES = ["Online", "Offline", "Both"];

export const ALLOWED_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv",
  ".png", ".jpg", ".jpeg", ".webp",
];

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ---------- IndexedDB file blob helpers ----------
function openFileDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: "fileId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open file database."));
  });
}

export function validateAttachmentFile(file) {
  if (!file) return "No file selected.";
  const lower = String(file.name || "").toLowerCase();
  const okExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!okExt) {
    return `Unsupported file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `File "${file.name}" exceeds the 10 MB limit.`;
  }
  return "";
}

export async function saveAssignmentFile(file) {
  const err = validateAttachmentFile(file);
  if (err) throw new Error(err);
  const fileId = uid("file");
  const buffer = await file.arrayBuffer();
  const db = await openFileDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put({
      fileId,
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      data: buffer,
      uploadedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Failed to store file."));
  });
  return { fileId, name: file.name, type: file.type || "application/octet-stream", size: file.size };
}

export async function getAssignmentFileBlob(fileId) {
  const db = await openFileDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(fileId);
    req.onsuccess = () => {
      const rec = req.result;
      if (!rec) {
        resolve(null);
        return;
      }
      resolve({
        name: rec.name,
        type: rec.type,
        blob: new Blob([rec.data], { type: rec.type }),
      });
    };
    req.onerror = () => reject(req.error);
  });
}

export async function downloadAssignmentFile(att) {
  if (!att?.fileId) return false;
  const res = await getAssignmentFileBlob(att.fileId);
  if (!res) return false;
  const url = URL.createObjectURL(res.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = res.name || att.name || "attachment";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

// ---------- localStorage state ----------
function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const createdAt = new Date().toISOString();
      const dueAt = (days) => {
        const date = new Date();
        date.setDate(date.getDate() + days);
        date.setHours(23, 59, 0, 0);
        return date.toISOString().slice(0, 16);
      };
      const first = {
        id: "asg-demo-teacher-english-1",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        teacherId: "tch-001",
        title: "Reading Comprehension Practice",
        description: "Read the assigned passage and answer the comprehension questions.",
        className: "Class 1",
        sectionNames: ["A", "B"],
        subjectId: "sub-eng",
        assignmentType: "Homework",
        assignMode: "SELECTED_SECTIONS",
        selectedStudentIds: [],
        isDraft: false,
        isClosed: false,
        isGraded: true,
        maxMarks: 20,
        publishAt: createdAt.slice(0, 16),
        dueAt: dueAt(5),
        allowLateSubmission: true,
        createdBy: "tch-001",
        createdAt,
        updatedAt: createdAt,
      };
      const second = {
        ...first,
        id: "asg-demo-teacher-english-2",
        title: "Vocabulary and Sentence Building",
        className: "Class 2",
        sectionNames: ["A"],
        dueAt: dueAt(8),
      };
      return {
        assignments: [first, second],
        submissions: ["sis-stu-001", "sis-stu-002"].map((studentId, index) => ({
          id: `sub-demo-teacher-english-${index + 1}`,
          assignmentId: first.id,
          studentId,
          textResponse: "Completed the reading practice.",
          attachments: [],
          status: "Submitted",
          evaluationStatus: "Pending Evaluation",
          resultReleased: false,
          marksAwarded: null,
          feedback: "",
          submittedAt: createdAt,
          history: [],
        })),
      };
    }
    const parsed = JSON.parse(raw);
    return {
      assignments: Array.isArray(parsed?.assignments) ? parsed.assignments : [],
      submissions: Array.isArray(parsed?.submissions) ? parsed.submissions : [],
    };
  } catch {
    return { assignments: [], submissions: [] };
  }
}

let state = readStorage();

// Persist the starter demo assignments once when this store has never existed.
// Existing (including intentionally empty) localStorage records are retained.
try {
  if (!localStorage.getItem(STORAGE_KEY) && state.assignments.length) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }
} catch {
  // Keep the in-memory demo available when browser storage is unavailable.
}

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

export function subscribeAssignmentStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

/**
 * Dynamically calculates assignment status:
 * Draft | Scheduled | Active | Overdue | Closed
 */
export function deriveAssignmentStatus(a, nowMs = Date.now()) {
  if (!a) return "Draft";
  if (a.isClosed) return "Closed";
  if (a.isDraft) return "Draft";
  const pubMs = a.publishAt ? new Date(a.publishAt).getTime() : 0;
  const dueMs = a.dueAt ? new Date(a.dueAt).getTime() : 0;
  if (pubMs && nowMs < pubMs) return "Scheduled";
  if (dueMs && nowMs > dueMs) return "Overdue";
  return "Active";
}

export function resolveAssignedStudentIds(a) {
  const students = getEnrolledStudents().filter((s) => s.status === "Active");
  if (!a) return [];
  if (a.assignMode === "SELECTED_STUDENTS") {
    return Array.isArray(a.selectedStudentIds) ? a.selectedStudentIds : [];
  }
  if (a.assignMode === "SELECTED_SECTIONS") {
    const secs = Array.isArray(a.sectionNames) ? a.sectionNames : [];
    return students
      .filter((s) => s.className === a.className && secs.includes(s.section))
      .map((s) => s.id);
  }
  // ENTIRE_CLASS
  return students.filter((s) => s.className === a.className).map((s) => s.id);
}

export function getAssignmentStats(assignmentId) {
  const a = state.assignments.find((x) => x.id === assignmentId);
  if (!a) return { assigned: 0, submitted: 0, pending: 0, evaluated: 0, percent: 0 };
  const assignedIds = resolveAssignedStudentIds(a);
  const subs = state.submissions.filter((s) => s.assignmentId === assignmentId);
  const submittedSet = new Set(subs.map((s) => s.studentId));
  const evaluatedSet = new Set(subs.filter((s) => s.evaluationStatus === "Evaluated").map((s) => s.studentId));
  const assigned = assignedIds.length;
  const submitted = assignedIds.filter((id) => submittedSet.has(id)).length;
  const evaluated = assignedIds.filter((id) => evaluatedSet.has(id)).length;
  return {
    assigned,
    submitted,
    pending: Math.max(0, assigned - submitted),
    evaluated,
    percent: assigned > 0 ? Math.round((submitted / assigned) * 100) : 0,
  };
}

export function getAssignments(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.assignments]
    .filter((a) => matchesScope(a, scope))
    .filter((a) => (!filters.className || filters.className === "ALL" || a.className === filters.className))
    .filter((a) => {
      if (!filters.sectionName || filters.sectionName === "ALL") return true;
      return (a.sectionNames || []).includes(filters.sectionName);
    })
    .filter((a) => (!filters.subjectId || filters.subjectId === "ALL" || a.subjectId === filters.subjectId))
    .filter((a) => (!filters.teacherId || filters.teacherId === "ALL" || a.teacherId === filters.teacherId))
    .filter((a) => (!filters.assignmentType || filters.assignmentType === "ALL" || a.assignmentType === filters.assignmentType))
    .filter((a) => {
      if (!filters.status || filters.status === "ALL") return true;
      return deriveAssignmentStatus(a) === filters.status;
    })
    .filter((a) => (!filters.fromDate || (a.dueAt || "").slice(0, 10) >= filters.fromDate))
    .filter((a) => (!filters.toDate || (a.dueAt || "").slice(0, 10) <= filters.toDate))
    .filter((a) => {
      if (!q) return true;
      const sub = getSubjectById(a.subjectId);
      const tch = getTeacherById(a.teacherId);
      const hay = `${a.title} ${a.className} ${(a.sectionNames || []).join(" ")} ${sub?.name || ""} ${tch?.name || ""}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getAssignmentById(id) {
  return state.assignments.find((a) => a.id === id) || null;
}

export function getSubmissionsForAssignment(assignmentId) {
  return state.submissions.filter((s) => s.assignmentId === assignmentId);
}

/**
 * Student Portal query: strictly excludes drafts and future scheduled assignments.
 */
export function getStudentAssignments(studentId, studentClass = "", studentSection = "") {
  const nowMs = Date.now();
  return [...state.assignments]
    .filter((a) => {
      const st = deriveAssignmentStatus(a, nowMs);
      if (st === "Draft" || st === "Scheduled") return false;
      if (a.assignMode === "SELECTED_STUDENTS") {
        return Array.isArray(a.selectedStudentIds) && a.selectedStudentIds.includes(studentId);
      }
      if (a.assignMode === "SELECTED_SECTIONS") {
        return a.className === studentClass && (a.sectionNames || []).includes(studentSection);
      }
      return a.className === studentClass;
    })
    .map((a) => {
      const sub = state.submissions.find((s) => s.assignmentId === a.id && s.studentId === studentId) || null;
      return {
        ...a,
        derivedStatus: deriveAssignmentStatus(a, nowMs),
        submission: sub,
      };
    })
    .sort((a, b) => new Date(b.publishAt || b.createdAt).getTime() - new Date(a.publishAt || a.createdAt).getTime());
}

export function saveAssignment({ data = {}, publish = false, createdBy = "School Admin" }) {
  const scope = {
    schoolId: String(data.schoolId || "default-school"),
    branchId: String(data.branchId || "main-campus"),
    academicYearId: String(data.academicYearId || "ay-2026-27"),
  };

  if (publish) {
    if (!String(data.title || "").trim()) throw new Error("Assignment title is required.");
    if (!String(data.description || "").trim()) throw new Error("Instructions / description are required.");
    if (!data.className) throw new Error("Select a class.");
    if (!data.subjectId) throw new Error("Select a subject.");
    if (!data.dueAt) throw new Error("Due date & time is required.");
    if (data.publishAt && new Date(data.dueAt).getTime() <= new Date(data.publishAt).getTime()) {
      throw new Error("Due date must be after the publication date.");
    }
    if (data.isGraded && (Number(data.maxMarks) <= 0 || !Number.isFinite(Number(data.maxMarks)))) {
      throw new Error("Maximum marks must be a positive number for graded assignments.");
    }
    const eligible = resolveAssignedStudentIds(data);
    if (eligible.length === 0) {
      throw new Error("Assign this assignment to at least one active enrolled student.");
    }
  }

  // Prevent accidental duplicate assignment from the same diary entry
  if (data.diaryEntryId && !data.id) {
    const dup = state.assignments.find((a) => a.diaryEntryId === data.diaryEntryId);
    if (dup) throw new Error(`An assignment ("${dup.title}") already exists for this diary entry.`);
  }

  const now = new Date().toISOString();
  const prev = data.id ? state.assignments.find((a) => a.id === data.id) : null;
  const saved = {
    ...prev,
    ...data,
    id: data.id || uid("asg"),
    schoolId: scope.schoolId,
    branchId: scope.branchId,
    academicYearId: scope.academicYearId,
    title: String(data.title || "Untitled Assignment").trim(),
    assignmentType: data.assignmentType || "Homework",
    sectionNames: Array.isArray(data.sectionNames) ? data.sectionNames : [],
    selectedStudentIds: Array.isArray(data.selectedStudentIds) ? data.selectedStudentIds : [],
    attachments: Array.isArray(data.attachments) ? data.attachments : [],
    maxMarks: data.isGraded ? Number(data.maxMarks) || 0 : 0,
    isDraft: !publish,
    isClosed: Boolean(prev?.isClosed && !publish),
    publishAt: data.publishAt || (publish ? now.slice(0, 16) : ""),
    createdBy: prev?.createdBy || createdBy,
    createdAt: prev?.createdAt || now,
    updatedAt: now,
    ...(publish ? { publishedAt: now } : {}),
  };

  state = {
    ...state,
    assignments: prev
      ? state.assignments.map((a) => (a.id === saved.id ? saved : a))
      : [saved, ...state.assignments],
  };
  persist();
  notify();
  return saved;
}

export function publishAssignmentById(id) {
  const target = state.assignments.find((a) => a.id === id);
  if (!target) throw new Error("Assignment not found.");
  return saveAssignment({ data: target, publish: true, createdBy: target.createdBy });
}

export function extendAssignmentDeadline(id, newDueAt) {
  const target = state.assignments.find((a) => a.id === id);
  if (!target) throw new Error("Assignment not found.");
  if (!newDueAt) throw new Error("Select a new deadline.");
  if (target.publishAt && new Date(newDueAt).getTime() <= new Date(target.publishAt).getTime()) {
    throw new Error("New deadline must be after the publish date.");
  }
  state = {
    ...state,
    assignments: state.assignments.map((a) =>
      a.id === id ? { ...a, dueAt: newDueAt, updatedAt: new Date().toISOString() } : a
    ),
  };
  persist();
  notify();
}

export function closeAssignmentById(id) {
  state = {
    ...state,
    assignments: state.assignments.map((a) =>
      a.id === id ? { ...a, isClosed: true, updatedAt: new Date().toISOString() } : a
    ),
  };
  persist();
  notify();
}

export function deleteDraftAssignment(id) {
  const target = state.assignments.find((a) => a.id === id);
  if (!target) return;
  const subs = state.submissions.filter((s) => s.assignmentId === id);
  if (!target.isDraft || subs.length > 0) {
    throw new Error("Published assignments containing submissions cannot be deleted.");
  }
  state = {
    ...state,
    assignments: state.assignments.filter((a) => a.id !== id),
  };
  persist();
  notify();
}

export function duplicateAssignment(id, createdBy = "School Admin") {
  const target = state.assignments.find((a) => a.id === id);
  if (!target) throw new Error("Assignment not found.");
  return saveAssignment({
    data: {
      ...target,
      id: "",
      diaryEntryId: "",
      title: `${target.title} (Copy)`,
      isDraft: true,
      isClosed: false,
    },
    publish: false,
    createdBy,
  });
}

export function submitStudentAssignment({
  assignmentId,
  studentId,
  textResponse = "",
  attachments = [],
}) {
  const a = state.assignments.find((x) => x.id === assignmentId);
  if (!a) throw new Error("Assignment not found.");
  const st = deriveAssignmentStatus(a);
  if (st === "Draft" || st === "Scheduled") throw new Error("This assignment is not open yet.");
  if (st === "Closed") throw new Error("This assignment is closed and no longer accepts submissions.");
  if (st === "Overdue" && !a.allowLateSubmission) {
    throw new Error("Deadline has passed and late submissions are not allowed.");
  }
  if (!String(textResponse || "").trim() && (!attachments || attachments.length === 0)) {
    throw new Error("Provide a text response or attach at least one file.");
  }

  const existing = state.submissions.find(
    (s) => s.assignmentId === assignmentId && s.studentId === studentId
  );
  const resubAuthorized = existing?.evaluationStatus === "Resubmission Requested";
  if (existing && !a.allowResubmission && !resubAuthorized) {
    throw new Error("Resubmission is not permitted for this assignment.");
  }

  const now = new Date().toISOString();
  const isLate = a.dueAt ? new Date(now).getTime() > new Date(a.dueAt).getTime() : false;
  const prevHistory = Array.isArray(existing?.history) ? existing.history : [];
  const nextHistory = existing
    ? [
        { submittedAt: existing.submittedAt, textResponse: existing.textResponse, attachments: existing.attachments },
        ...prevHistory,
      ].slice(0, 10)
    : [];

  const sub = {
    id: existing?.id || uid("sub"),
    assignmentId,
    studentId,
    textResponse: String(textResponse || "").trim(),
    attachments: Array.isArray(attachments) ? attachments : [],
    status: existing ? "Resubmitted" : isLate ? "Late Submission" : "Submitted",
    evaluationStatus: "Pending Evaluation",
    resultReleased: false,
    marksAwarded: null,
    feedback: "",
    submittedAt: now,
    history: nextHistory,
  };

  state = {
    ...state,
    submissions: existing
      ? state.submissions.map((s) => (s.id === existing.id ? sub : s))
      : [sub, ...state.submissions],
  };
  persist();
  notify();
  return sub;
}

/**
 * Evaluates an existing submission (separate from releasing results).
 */
export function evaluateAssignmentSubmission({
  assignmentId,
  studentId,
  marksAwarded = null,
  feedback = "",
  requestResubmission = false,
  resubmissionDeadline = "",
  isDraft = false,
  evaluatedBy = "School Admin",
}) {
  const a = state.assignments.find((x) => x.id === assignmentId);
  if (!a) throw new Error("Assignment not found.");
  const existing = state.submissions.find(
    (s) => s.assignmentId === assignmentId && s.studentId === studentId
  );
  if (!existing) throw new Error("Cannot evaluate an unsubmitted online assignment.");

  let cleanMarks = marksAwarded === "" || marksAwarded == null ? null : Number(marksAwarded);
  if (a.isGraded && !requestResubmission && !isDraft) {
    if (cleanMarks == null || !Number.isFinite(cleanMarks)) {
      throw new Error("Enter obtained marks before completing evaluation.");
    }
    if (cleanMarks < 0) throw new Error("Marks cannot be negative.");
    if (cleanMarks > Number(a.maxMarks)) {
      throw new Error(`Marks (${cleanMarks}) cannot exceed maximum marks (${a.maxMarks}).`);
    }
  } else if (cleanMarks != null && (cleanMarks < 0 || (a.isGraded && cleanMarks > Number(a.maxMarks)))) {
    throw new Error(`Marks must be between 0 and ${a.maxMarks}.`);
  }

  const now = new Date().toISOString();
  const nextEvalStatus = requestResubmission
    ? "Resubmission Requested"
    : isDraft
    ? "Evaluation Draft"
    : "Evaluated";
  const prevEvalHist = Array.isArray(existing.evalHistory) ? existing.evalHistory : [];
  const nextEvalHist =
    existing.marksAwarded != null && existing.marksAwarded !== cleanMarks
      ? [{ marksAwarded: existing.marksAwarded, feedback: existing.feedback, evaluatedAt: existing.evaluatedAt || now }, ...prevEvalHist].slice(0, 10)
      : prevEvalHist;

  const updated = {
    ...existing,
    marksAwarded: requestResubmission ? null : cleanMarks,
    feedback: String(feedback || "").trim(),
    evaluationStatus: nextEvalStatus,
    resubmissionDeadline: requestResubmission ? resubmissionDeadline : "",
    resultReleased: requestResubmission || isDraft ? false : Boolean(existing.resultReleased),
    evaluatedBy,
    evaluatedAt: now,
    evalHistory: nextEvalHist,
  };

  state = {
    ...state,
    submissions: state.submissions.map((s) => (s.id === existing.id ? updated : s)),
  };
  persist();
  notify();
  return updated;
}

/**
 * Records a physical/offline submission without requiring an uploaded file.
 */
export function recordOfflineSubmission({
  assignmentId,
  studentId,
  submissionDate,
  marksAwarded = null,
  feedback = "",
  evaluatedBy = "School Admin",
}) {
  const a = state.assignments.find((x) => x.id === assignmentId);
  if (!a) throw new Error("Assignment not found.");
  if (a.submissionMode === "Online") {
    throw new Error("This assignment accepts online submissions only.");
  }
  const cleanMarks = marksAwarded === "" || marksAwarded == null ? null : Number(marksAwarded);
  if (cleanMarks != null && (cleanMarks < 0 || (a.isGraded && cleanMarks > Number(a.maxMarks)))) {
    throw new Error(`Marks must be between 0 and ${a.maxMarks}.`);
  }

  const existing = state.submissions.find(
    (s) => s.assignmentId === assignmentId && s.studentId === studentId
  );
  const now = new Date().toISOString();
  const rec = {
    ...existing,
    id: existing?.id || uid("sub"),
    assignmentId,
    studentId,
    textResponse: "Offline / notebook submission recorded by teacher.",
    attachments: existing?.attachments || [],
    status: "Offline Submission",
    submittedAt: submissionDate ? new Date(`${submissionDate}T12:00:00`).toISOString() : now,
    marksAwarded: cleanMarks,
    feedback: String(feedback || "").trim(),
    evaluationStatus: cleanMarks != null ? "Evaluated" : "Pending Evaluation",
    resultReleased: Boolean(existing?.resultReleased),
    evaluatedBy,
    evaluatedAt: now,
    history: existing?.history || [],
  };

  state = {
    ...state,
    submissions: existing
      ? state.submissions.map((s) => (s.id === existing.id ? rec : s))
      : [rec, ...state.submissions],
  };
  persist();
  notify();
  return rec;
}

/**
 * Releases completed assignment evaluations to the Student Portal.
 */
export function releaseAssignmentResults({ assignmentId, studentIds = [] }) {
  const set = new Set(studentIds);
  const now = new Date().toISOString();
  let count = 0;
  const nextSubs = state.submissions.map((s) => {
    if (s.assignmentId !== assignmentId) return s;
    if (set.size > 0 && !set.has(s.studentId)) return s;
    if (s.evaluationStatus !== "Evaluated" && s.evaluationStatus !== "Result Released") return s;
    count += 1;
    return { ...s, evaluationStatus: "Result Released", resultReleased: true, releasedAt: now };
  });
  if (count === 0) throw new Error("No completed evaluations selected to release.");
  state = { ...state, submissions: nextSubs };
  persist();
  notify();
  return count;
}

/** Ready for upcoming Submissions & Evaluation and Academic Reports */
export function getAssignmentPerformanceReport(scope = {}) {
  return getAssignments(scope).map((a) => ({
    ...a,
    derivedStatus: deriveAssignmentStatus(a),
    stats: getAssignmentStats(a.id),
  }));
}
