/**
 * Shared frontend store for Learning Management Course Content.
 * - Metadata persists in localStorage (`ps_learning_content_v1`).
 * - Uploaded file blobs persist in IndexedDB (`ps_learning_files_db`).
 *   Large files are NEVER stored as Base64 in localStorage.
 *
 * NOTE: Browser-local storage is scoped to this device/browser profile.
 * Server-side object storage, CDN streaming, auth checks, and push notifications
 * require backend integration in a later phase.
 */

import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getActiveSubjectsForClass, getSubjectById } from "./subjectManagementStore.js";

const STORAGE_KEY = "ps_learning_content_v1";
const ACTIVITY_KEY = "ps_learning_activity_v1";
const IDB_NAME = "ps_learning_files_db";
const IDB_STORE = "files";

export const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB (frontend demo limit)

export const CONTENT_TYPES = [
  "Video Lecture",
  "PDF Notes",
  "PowerPoint Presentation",
  "Word Document",
  "Image",
  "YouTube Video",
  "External Resource Link",
  "Text-based Lesson",
  "Worksheet",
];

export const CONTENT_LANGUAGES = ["English", "Hindi", "Marathi", "Gujarati", "Tamil", "Telugu", "Other"];

export const ALLOWED_EXTENSIONS_BY_TYPE = {
  "Video Lecture": [".mp4", ".webm"],
  "PDF Notes": [".pdf"],
  "PowerPoint Presentation": [".ppt", ".pptx"],
  "Word Document": [".doc", ".docx"],
  Image: [".jpg", ".jpeg", ".png", ".webp"],
  Worksheet: [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".csv"],
};

export const FILE_BASED_TYPES = new Set(Object.keys(ALLOWED_EXTENSIONS_BY_TYPE));

const listeners = new Set();

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ---------- URL helpers ----------
export function parseYouTubeEmbedUrl(rawUrl) {
  const s = String(rawUrl || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    let videoId = "";
    if (host === "youtu.be") {
      videoId = u.pathname.replace("/", "").split("/")[0];
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname === "/watch") videoId = u.searchParams.get("v") || "";
      else if (u.pathname.startsWith("/embed/")) videoId = u.pathname.split("/embed/")[1]?.split("/")[0] || "";
      else if (u.pathname.startsWith("/shorts/")) videoId = u.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    }
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return "";
    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return "";
  }
}

export function isValidHttpUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || "").trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

// ---------- IndexedDB file helpers ----------
function openDb() {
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
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB."));
  });
}

export function validateLearningFile(file, contentType) {
  if (!file) return "No file selected.";
  const allowed = ALLOWED_EXTENSIONS_BY_TYPE[contentType] || [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".jpg", ".jpeg", ".png", ".webp", ".mp4", ".webm"];
  const lower = String(file.name || "").toLowerCase();
  if (!allowed.some((ext) => lower.endsWith(ext))) {
    return `Invalid file format for ${contentType}. Allowed: ${allowed.join(", ")}`;
  }
  const limit = contentType === "Video Lecture" ? MAX_VIDEO_BYTES : MAX_DOC_BYTES;
  if (file.size > limit) {
    const mb = Math.round(limit / (1024 * 1024));
    return `File "${file.name}" exceeds the ${mb} MB frontend limit.`;
  }
  return "";
}

export async function saveLearningFile(file, contentType) {
  const err = validateLearningFile(file, contentType);
  if (err) throw new Error(err);
  const fileId = uid("lf");
  const buffer = await file.arrayBuffer();
  const db = await openDb();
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
    tx.onerror = () => reject(tx.error || new Error("Could not save file in IndexedDB."));
  });
  return {
    fileId,
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
  };
}

export async function getLearningFileBlob(fileId) {
  if (!fileId) return null;
  const db = await openDb();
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
        size: rec.size,
        blob: new Blob([rec.data], { type: rec.type }),
      });
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteLearningFile(fileId) {
  if (!fileId) return;
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup failures
  }
}

export async function downloadLearningFile(fileMeta) {
  const res = await getLearningFileBlob(fileMeta?.fileId);
  if (!res) return false;
  const url = URL.createObjectURL(res.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = res.name || fileMeta.name || "material";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

// ---------- localStorage metadata ----------
function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { items: [] };
    const parsed = JSON.parse(raw);
    return { items: Array.isArray(parsed?.items) ? parsed.items : [] };
  } catch {
    return { items: [] };
  }
}

function readActivityStorage() {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

let state = readStorage();
let activityMap = readActivityStorage(); // { [contentId]: { [studentId]: { firstViewedAt, lastViewedAt, downloadedAt, completedAt } } }

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activityMap));
  } catch {
    throw new Error("Browser storage quota exceeded. Please try again after clearing old drafts.");
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeLearningContentStore(fn) {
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
 * Dynamically calculates content lifecycle status:
 * Draft | Scheduled | Published | Expired | Unpublished
 */
export function deriveContentStatus(item, nowMs = Date.now()) {
  if (!item) return "Draft";
  if (item.isUnpublished) return "Unpublished";
  if (item.isDraft) return "Draft";
  const pubMs = item.publishAt ? new Date(item.publishAt).getTime() : 0;
  const expMs = item.expiryDate ? new Date(`${item.expiryDate}T23:59:59`).getTime() : 0;
  if (expMs && nowMs > expMs) return "Expired";
  if (pubMs && nowMs < pubMs) return "Scheduled";
  return "Published";
}

export function getEligibleStudentsForSections(className, sectionNames = []) {
  if (!className || !Array.isArray(sectionNames) || sectionNames.length === 0) return [];
  return getEnrolledStudents().filter(
    (s) => s.status === "Active" && s.className === className && sectionNames.includes(s.section)
  );
}

export function getLearningContents(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.items]
    .filter((i) => matchesScope(i, scope))
    .filter((i) => (!filters.className || filters.className === "ALL" || i.className === filters.className))
    .filter((i) => (!filters.sectionName || filters.sectionName === "ALL" || (i.sectionNames || []).includes(filters.sectionName)))
    .filter((i) => (!filters.subjectId || filters.subjectId === "ALL" || i.subjectId === filters.subjectId))
    .filter((i) => (!filters.contentType || filters.contentType === "ALL" || i.contentType === filters.contentType))
    .filter((i) => (!filters.status || filters.status === "ALL" || deriveContentStatus(i) === filters.status))
    .filter((i) => (!q || `${i.title} ${i.description || ""} ${i.chapterName || ""} ${i.topicName || ""}`.toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getLearningContentById(id) {
  return state.items.find((i) => i.id === id) || null;
}

/**
 * Student Portal query: strictly returns active Published content for student's class & section.
 */
export function getStudentActiveContents(className, sectionName) {
  const nowMs = Date.now();
  return [...state.items]
    .filter((i) => {
      if (deriveContentStatus(i, nowMs) !== "Published") return false;
      return i.className === className && (i.sectionNames || []).includes(sectionName);
    })
    .sort((a, b) => new Date(b.publishAt || b.createdAt).getTime() - new Date(a.publishAt || a.createdAt).getTime());
}

export function saveLearningContent({ data = {}, publishMode = "DRAFT", createdBy = "School Admin" }) {
  const scope = {
    schoolId: String(data.schoolId || "default-school"),
    branchId: String(data.branchId || "main-campus"),
    academicYearId: String(data.academicYearId || "ay-2026-27"),
  };

  const isPublishing = publishMode === "IMMEDIATE" || publishMode === "SCHEDULED";
  if (isPublishing) {
    if (!data.className) throw new Error("Class is required.");
    if (!Array.isArray(data.sectionNames) || data.sectionNames.length === 0) {
      throw new Error("Select at least one section.");
    }
    if (!data.subjectId) throw new Error("Subject is required.");
    if (!String(data.title || "").trim()) throw new Error("Content title is required.");

    const eligible = getEligibleStudentsForSections(data.className, data.sectionNames);
    if (eligible.length === 0) {
      throw new Error("Cannot publish without eligible active enrolled students in the selected class & section(s).");
    }

    if (FILE_BASED_TYPES.has(data.contentType) && !data.fileMeta?.fileId) {
      throw new Error(`Upload a file for ${data.contentType}.`);
    }
    if (data.contentType === "YouTube Video" && !parseYouTubeEmbedUrl(data.youtubeUrl)) {
      throw new Error("Enter a valid YouTube video URL.");
    }
    if (data.contentType === "External Resource Link" && !isValidHttpUrl(data.resourceUrl)) {
      throw new Error("Enter a valid http:// or https:// resource URL.");
    }
    if (data.contentType === "Text-based Lesson" && !String(data.textContent || "").replace(/<[^>]+>/g, "").trim()) {
      throw new Error("Enter lesson text before publishing.");
    }

    if (publishMode === "SCHEDULED") {
      if (!data.publishAt) throw new Error("Select a scheduled publish date and time.");
      if (new Date(data.publishAt).getTime() <= Date.now()) {
        throw new Error("Scheduled publication date & time must be in the future.");
      }
    }
    if (data.expiryDate) {
      const pubBase = publishMode === "SCHEDULED" && data.publishAt ? new Date(data.publishAt).getTime() : Date.now();
      const expEnd = new Date(`${data.expiryDate}T23:59:59`).getTime();
      if (expEnd <= pubBase) {
        throw new Error("Expiry date must be after the publication date.");
      }
    }
  }

  const now = new Date().toISOString();
  const prev = data.id ? state.items.find((i) => i.id === data.id) : null;
  const saved = {
    ...prev,
    ...data,
    id: data.id || uid("lc"),
    schoolId: scope.schoolId,
    branchId: scope.branchId,
    academicYearId: scope.academicYearId,
    title: String(data.title || "Untitled Content").trim(),
    contentType: data.contentType || "PDF Notes",
    sectionNames: Array.isArray(data.sectionNames) ? data.sectionNames : [],
    isDraft: !isPublishing,
    isUnpublished: false,
    publishAt: publishMode === "SCHEDULED" ? data.publishAt : isPublishing ? now : data.publishAt || "",
    source: data.source || "MANUAL", // ready for future "AI_GENERATED"
    createdBy: prev?.createdBy || createdBy,
    createdAt: prev?.createdAt || now,
    updatedAt: now,
    ...(isPublishing ? { publishedAt: now } : {}),
  };

  state = {
    items: prev
      ? state.items.map((i) => (i.id === saved.id ? saved : i))
      : [saved, ...state.items],
  };
  persist();
  notify();
  return saved;
}

export function toggleContentPublishState(id, unpublish = true) {
  state = {
    items: state.items.map((i) =>
      i.id === id ? { ...i, isUnpublished: Boolean(unpublish), updatedAt: new Date().toISOString() } : i
    ),
  };
  persist();
  notify();
}

export function deleteDraftContent(id) {
  const target = state.items.find((i) => i.id === id);
  if (!target) return;
  if (!target.isDraft) {
    throw new Error("Only draft content can be permanently deleted. Unpublish published materials instead.");
  }
  if (target.fileMeta?.fileId) deleteLearningFile(target.fileMeta.fileId);
  state = { items: state.items.filter((i) => i.id !== id) };
  persist();
  notify();
}

export function publishContentNow(id) {
  const target = state.items.find((i) => i.id === id);
  if (!target) throw new Error("Content not found.");
  const now = new Date().toISOString();
  state = {
    items: state.items.map((i) =>
      i.id === id
        ? { ...i, isDraft: false, isUnpublished: false, publishAt: now, publishedAt: i.publishedAt || now, updatedAt: now }
        : i
    ),
  };
  persist();
  notify();
}

export function rescheduleContent(id, publishAt) {
  if (!publishAt || new Date(publishAt).getTime() <= Date.now()) {
    throw new Error("Scheduled date & time must be in the future.");
  }
  state = {
    items: state.items.map((i) =>
      i.id === id ? { ...i, isDraft: false, isUnpublished: false, publishAt, updatedAt: new Date().toISOString() } : i
    ),
  };
  persist();
  notify();
}

// ---------- Cross-tab sync ----------
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      state = readStorage();
      notify();
    } else if (e.key === ACTIVITY_KEY) {
      activityMap = readActivityStorage();
      notify();
    }
  });
}

// ---------- Authenticated Student Resolution ----------
/**
 * Strictly resolves the currently authenticated student from verified account identifiers
 * (`studentId`, `applicationId`, `admissionNo`) against active enrolled students in Student Directory.
 *
 * NEVER:
 * - falls back to the first student or dummy records
 * - matches by name alone
 * - bypasses CONFIRMED enrolment validation
 */
export function resolveAuthenticatedStudent({ studentSession = null, selectedApp = null, presenter = null } = {}) {
  const enrolled = getEnrolledStudents().filter((s) => s.status === "Active");
  if (!enrolled.length) return null;

  const sessionStudentId = String(studentSession?.studentId || presenter?.studentId || "").trim();
  const appId = String(studentSession?.applicationId || selectedApp?.id || "").trim();
  const admNo = String(studentSession?.admissionNo || selectedApp?.admissionNo || "").trim();

  if (!sessionStudentId && !appId && !admNo) return null;

  const matched =
    enrolled.find(
      (s) =>
        (sessionStudentId && String(s.id) === sessionStudentId) ||
        (appId && String(s.id) === appId) ||
        (admNo && String(s.admissionNo || "") === admNo)
    ) || null;

  if (!matched) return null;
  return {
    ...matched,
    fullName: matched.fullName || matched.name || "",
  };
}

/**
 * Returns strict link status so the portal can distinguish:
 * - ENROLLED: confirmed & active in Student Directory
 * - PENDING_ADMISSION: account IS linked to an admission application that is not yet CONFIRMED
 * - NOT_LINKED: no linked student or application record
 */
export function getStudentLinkStatus({ studentSession = null, selectedApp = null, presenter = null } = {}) {
  const student = resolveAuthenticatedStudent({ studentSession, selectedApp, presenter });
  if (student) return { state: "ENROLLED", student, application: selectedApp || null };
  if (selectedApp?.id) {
    const appStatus = String(selectedApp.status || "PENDING").toUpperCase();
    return {
      state: "PENDING_ADMISSION",
      student: null,
      application: selectedApp,
      missingSteps: [
        appStatus !== "CONFIRMED" ? `Admission status is "${appStatus}" (must be "CONFIRMED").` : null,
        !selectedApp.admissionNo ? "Admission Number has not been issued yet." : null,
        !selectedApp.sectionName ? "Class section has not been assigned yet." : null,
      ].filter(Boolean),
    };
  }
  return { state: "NOT_LINKED", student: null, application: null, missingSteps: [] };
}

// ---------- Student Access & Copy Sanitization ----------
/**
 * Strips any internal/teacher-only fields before returning material to Student Portal.
 */
function sanitizeForStudent(item) {
  if (!item) return null;
  const {
    teacherInstructions: _ti,
    answerKey: _ak,
    aiSettings: _ai,
    settings: _s,
    internalNotes: _in,
    ...safe
  } = item;
  return safe;
}

function checkStudentAccess(item, { student, schoolId, branchId, academicYearId, nowMs = Date.now() } = {}) {
  if (!item || !student) return false;
  if (deriveContentStatus(item, nowMs) !== "Published") return false;
  if (schoolId && item.schoolId && String(item.schoolId) !== String(schoolId)) return false;
  if (branchId && item.branchId && String(item.branchId) !== String(branchId)) return false;
  if (academicYearId && item.academicYearId && String(item.academicYearId) !== String(academicYearId)) return false;
  if (item.className !== student.className) return false;
  if (!Array.isArray(item.sectionNames) || !item.sectionNames.includes(student.section)) return false;
  // Subject enrolment check (when class has configured active subjects)
  const enrolledSubjects = getActiveSubjectsForClass(student.className, academicYearId || item.academicYearId);
  if (enrolledSubjects.length > 0 && item.subjectId) {
    const isEnrolled = enrolledSubjects.some((s) => s.id === item.subjectId);
    if (!isEnrolled) return false;
  }
  return true;
}

export function getEligibleStudentContents({ student, schoolId, branchId, academicYearId } = {}) {
  if (!student) return [];
  const nowMs = Date.now();
  return [...state.items]
    .filter((i) => checkStudentAccess(i, { student, schoolId, branchId, academicYearId, nowMs }))
    .map(sanitizeForStudent)
    .sort((a, b) => new Date(b.publishAt || b.publishedAt || b.createdAt).getTime() - new Date(a.publishAt || a.publishedAt || a.createdAt).getTime());
}

export function isStudentEligibleForContent(contentId, ctx = {}) {
  const item = state.items.find((i) => i.id === contentId);
  if (!item) return false;
  return checkStudentAccess(item, ctx);
}

// ---------- Shared Student Activity Tracking (Student Portal <-> Manage Content <-> My Progress <-> Reports) ----------
export function recordStudentContentActivity({
  contentId,
  studentId,
  action = "VIEW",
  videoPosition = null,
  videoDuration = null,
  videoPercent = null,
}) {
  if (!contentId || !studentId) return;
  const now = new Date().toISOString();
  const byContent = { ...(activityMap[contentId] || {}) };
  const prev = byContent[studentId] || {};

  if (action === "VIEW") {
    byContent[studentId] = {
      ...prev,
      studentId,
      contentId,
      firstViewedAt: prev.firstViewedAt || now,
      lastViewedAt: now,
      viewCount: (prev.viewCount || 0) + 1,
    };
  } else if (action === "VIDEO_PROGRESS") {
    const safePos = Number.isFinite(videoPosition) ? Math.max(0, Math.round(videoPosition)) : prev.videoPosition || 0;
    const safeDur = Number.isFinite(videoDuration) ? Math.max(0, Math.round(videoDuration)) : prev.videoDuration || 0;
    const safePct = Number.isFinite(videoPercent)
      ? Math.min(100, Math.max(0, Math.round(videoPercent)))
      : safeDur > 0
      ? Math.min(100, Math.round((safePos / safeDur) * 100))
      : prev.videoPercent || 0;
    byContent[studentId] = {
      ...prev,
      studentId,
      contentId,
      firstViewedAt: prev.firstViewedAt || now,
      lastViewedAt: now,
      videoPosition: safePos,
      videoDuration: safeDur,
      videoPercent: safePct,
      inProgress: safePct > 0 && !prev.completedAt,
    };
  } else if (action === "DOWNLOAD") {
    byContent[studentId] = {
      ...prev,
      studentId,
      contentId,
      firstViewedAt: prev.firstViewedAt || now,
      lastViewedAt: now,
      downloadedAt: now,
      downloadCount: (prev.downloadCount || 0) + 1,
    };
  } else if (action === "COMPLETE") {
    byContent[studentId] = {
      ...prev,
      studentId,
      contentId,
      firstViewedAt: prev.firstViewedAt || now,
      lastViewedAt: now,
      completedAt: prev.completedAt || now,
      inProgress: false,
      ...(prev.videoDuration ? { videoPercent: 100 } : {}),
    };
  } else if (action === "UNCOMPLETE") {
    byContent[studentId] = {
      ...prev,
      studentId,
      contentId,
      lastViewedAt: now,
      completedAt: "",
    };
  }

  activityMap = { ...activityMap, [contentId]: byContent };
  persist();
  notify();
}

export function getStudentContentProgress(contentId, studentId) {
  const act = (contentId && studentId && activityMap[contentId]?.[studentId]) || {};
  let status = "New";
  if (act.completedAt) status = "Completed";
  else if (act.inProgress || (act.videoPercent > 0 && act.videoPercent < 100)) status = "In Progress";
  else if (act.firstViewedAt) status = "Viewed";
  return {
    status,
    firstViewedAt: act.firstViewedAt || "",
    lastViewedAt: act.lastViewedAt || "",
    viewCount: act.viewCount || 0,
    downloadedAt: act.downloadedAt || "",
    downloadCount: act.downloadCount || 0,
    videoPosition: act.videoPosition || 0,
    videoDuration: act.videoDuration || 0,
    videoPercent: act.videoPercent || 0,
    completedAt: act.completedAt || "",
  };
}

export function getContentActivity(contentId) {
  return activityMap[contentId] || {};
}

export function getContentActivitySummary(item) {
  if (!item) return { eligibleCount: 0, viewedCount: 0, inProgressCount: 0, completedCount: 0, percent: 0 };
  const eligible = getEligibleStudentsForSections(item.className, item.sectionNames || []);
  const act = activityMap[item.id] || {};
  const viewedCount = eligible.filter((s) => Boolean(act[s.id]?.firstViewedAt)).length;
  const inProgressCount = eligible.filter(
    (s) => !act[s.id]?.completedAt && (act[s.id]?.inProgress || (act[s.id]?.videoPercent > 0 && act[s.id]?.videoPercent < 100))
  ).length;
  const completedCount = eligible.filter((s) => Boolean(act[s.id]?.completedAt)).length;
  return {
    eligibleCount: eligible.length,
    viewedCount,
    inProgressCount,
    completedCount,
    percent: eligible.length > 0 ? Math.round((viewedCount / eligible.length) * 100) : 0,
  };
}

/**
 * Shared progress summary prepared for Student Portal -> My Progress.
 */
export function getStudentLearningProgressSummary({ student, schoolId, branchId, academicYearId } = {}) {
  const items = getEligibleStudentContents({ student, schoolId, branchId, academicYearId });
  const withProg = items.map((item) => ({ item, progress: getStudentContentProgress(item.id, student?.id) }));
  const totalEligible = withProg.length;
  const viewedCount = withProg.filter((x) => Boolean(x.progress.firstViewedAt)).length;
  const notViewedCount = withProg.filter((x) => x.progress.status === "New").length;
  const inProgressCount = withProg.filter((x) => x.progress.status === "In Progress").length;
  const completedCount = withProg.filter((x) => x.progress.status === "Completed").length;
  const pendingCount = totalEligible - completedCount;

  const subjectMap = new Map();
  withProg.forEach(({ item, progress }) => {
    const sid = item.subjectId || "general";
    const cur = subjectMap.get(sid) || {
      subjectId: sid,
      subjectName: getSubjectById(sid)?.name || sid,
      total: 0,
      viewed: 0,
      completed: 0,
    };
    cur.total += 1;
    if (progress.firstViewedAt) cur.viewed += 1;
    if (progress.status === "Completed") cur.completed += 1;
    subjectMap.set(sid, cur);
  });
  const bySubject = Array.from(subjectMap.values()).map((s) => ({
    ...s,
    completionPercent: s.total > 0 ? Math.round((s.completed / s.total) * 100) : 0,
  }));

  const recentlyAccessed = withProg
    .filter((x) => Boolean(x.progress.lastViewedAt))
    .sort((a, b) => new Date(b.progress.lastViewedAt).getTime() - new Date(a.progress.lastViewedAt).getTime())
    .slice(0, 8);

  return {
    totalEligible,
    viewedCount,
    notViewedCount,
    inProgressCount,
    completedCount,
    pendingCount,
    overallPercent: totalEligible > 0 ? Math.round((completedCount / totalEligible) * 100) : 0,
    bySubject,
    recentlyAccessed,
  };
}
