/**
 * Shared frontend store for Module 8 — Communication Management.
 * - Metadata persists in localStorage (`ps_communication_v1`).
 * - Attachments persist in IndexedDB (`ps_communication_files_db`).
 *
 * NOTE: External SMS, WhatsApp, and Email delivery are simulated ("Demo" mode).
 * Real provider APIs, background scheduling, delivery webhooks, and server-side
 * RBAC enforcement require backend integration in a later phase.
 */

import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getAllTeachers } from "./teacherStore.js";
import { getAllocationsByTeacher } from "./subjectTeacherAllocationStore.js";
import { getActiveTemplatesForDropdown } from "./messageTemplateStore.js";

const STORAGE_KEY = "ps_communication_v1";
const IDB_NAME = "ps_communication_files_db";
const IDB_STORE = "attachments";

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_EXTS = [".pdf", ".jpg", ".jpeg", ".png", ".docx", ".xlsx"];

export const COMM_CHANNELS = [
  { id: "SMS", label: "SMS", status: "Demo Simulation", supportsAttachments: false },
  { id: "WHATSAPP", label: "WhatsApp", status: "Demo Simulation", supportsAttachments: true },
  { id: "EMAIL", label: "Email", status: "Demo Simulation", supportsAttachments: true },
  { id: "IN_APP", label: "In-app Notification", status: "Active (Browser-local)", supportsAttachments: true },
];

export const COMM_CATEGORIES = [
  "General",
  "Academic",
  "Attendance",
  "Fees",
  "Examination",
  "Holiday",
  "Event",
  "Emergency",
  "Other",
];

export const COMM_PRIORITIES = ["Normal", "Important", "Urgent"];

export const SEND_TO_OPTIONS = [
  "All Parents",
  "All Teachers",
  "All Students",
  "Class-wise",
  "Section-wise",
  "Selected Students",
  "Selected Parents",
  "Selected Teachers",
];

export const MESSAGE_VARIABLES = [
  "{StudentName}",
  "{ParentName}",
  "{TeacherName}",
  "{Class}",
  "{Section}",
  "{RollNo}",
  "{AdmissionNo}",
  "{SchoolName}",
  "{BranchName}",
  "{AcademicYear}",
  "{Date}",
];

const listeners = new Set();

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { notifications: [], templates: [], adminReadMap: {} };
    const parsed = JSON.parse(raw);
    return {
      notifications: Array.isArray(parsed?.notifications) ? parsed.notifications : [],
      templates: Array.isArray(parsed?.templates) ? parsed.templates : [],
      adminReadMap: parsed?.adminReadMap && typeof parsed.adminReadMap === "object" ? parsed.adminReadMap : {},
    };
  } catch {
    return { notifications: [], templates: [], adminReadMap: {} };
  }
}

function makeRefPrefix(schoolId, isoDate) {
  const year = String(isoDate || new Date().toISOString()).slice(0, 4) || "2026";
  return `COM-${year}-`;
}

function nextRefNoFor(list, schoolId, isoDate) {
  const prefix = makeRefPrefix(schoolId, isoDate);
  let maxSeq = 0;
  list.forEach((n) => {
    if (String(n.schoolId || "default-school") !== String(schoolId || "default-school")) return;
    const m = String(n.refNo || "").match(/^COM-\d{4}-(\d+)$/);
    if (m && String(n.refNo).startsWith(prefix)) {
      const num = parseInt(m[1], 10);
      if (num > maxSeq) maxSeq = num;
    }
  });
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

function migrateMissingRefNos(loaded) {
  const list = loaded.notifications || [];
  if (!list.some((n) => !n.refNo)) return { data: loaded, migrated: false };
  // Assign oldest-first so permanent reference numbers follow creation order
  const chronological = [...list].sort(
    (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  );
  const assigned = new Map();
  const working = [];
  chronological.forEach((n) => {
    if (n.refNo) {
      assigned.set(n.id, n.refNo);
      working.push(n);
    } else {
      const refNo = nextRefNoFor(working, n.schoolId || "default-school", n.createdAt);
      assigned.set(n.id, refNo);
      working.push({ ...n, refNo });
    }
  });
  return {
    data: {
      ...loaded,
      notifications: list.map((n) => (n.refNo ? n : { ...n, refNo: assigned.get(n.id) })),
    },
    migrated: true,
  };
}

let state = (() => {
  const raw = readStorage();
  const { data, migrated } = migrateMissingRefNos(raw);
  if (migrated) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors during one-time migration
    }
  }
  return data;
})();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    throw new Error("Browser storage quota exceeded. Please clear old drafts and try again.");
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeCommunicationStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      state = readStorage();
      notify();
    }
  });
}

// ---------- IndexedDB attachments ----------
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
    req.onerror = () => reject(req.error || new Error("Could not open attachment storage."));
  });
}

export function validateCommAttachment(file) {
  if (!file) return "No file selected.";
  const lower = String(file.name || "").toLowerCase();
  if (!ALLOWED_ATTACHMENT_EXTS.some((ext) => lower.endsWith(ext))) {
    return `Unsupported file type. Allowed: ${ALLOWED_ATTACHMENT_EXTS.join(", ")}`;
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `"${file.name}" exceeds the 10 MB limit.`;
  }
  return "";
}

export async function saveCommAttachment(file) {
  const err = validateCommAttachment(file);
  if (err) throw new Error(err);
  const fileId = uid("ca");
  const data = await file.arrayBuffer();
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put({
      fileId,
      name: file.name,
      type: file.type || "application/octet-stream",
      size: file.size,
      data,
      uploadedAt: new Date().toISOString(),
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Failed to save attachment."));
  });
  return { fileId, name: file.name, type: file.type || "application/octet-stream", size: file.size };
}

export async function getCommAttachmentBlob(fileId) {
  if (!fileId) return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(fileId);
    req.onsuccess = () => {
      const r = req.result;
      if (!r) return resolve(null);
      resolve({ name: r.name, type: r.type, size: r.size, blob: new Blob([r.data], { type: r.type }) });
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteCommAttachment(fileId) {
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
    // ignore cleanup error
  }
}

// ---------- SMS segment & variable helpers ----------
export function estimateSmsSegments(text) {
  const s = String(text || "");
  if (!s.length) return { chars: 0, encoding: "GSM-7", segments: 0 };
  const isUnicode = /[^\x00-\x7F]/.test(s);
  if (isUnicode) {
    const per = s.length <= 70 ? 70 : 67;
    return { chars: s.length, encoding: "Unicode", segments: Math.ceil(s.length / per) };
  }
  const per = s.length <= 160 ? 160 : 153;
  return { chars: s.length, encoding: "GSM-7", segments: Math.ceil(s.length / per) };
}

export function findUnsupportedVariables(text) {
  const matches = String(text || "").match(/\{[A-Za-z0-9_]+\}/g) || [];
  const validSet = new Set(MESSAGE_VARIABLES);
  return Array.from(new Set(matches.filter((m) => !validSet.has(m))));
}

export function resolveMessageVariables(text, recipient = {}, meta = {}) {
  const map = {
    "{StudentName}": recipient.studentName || recipient.name || "",
    "{ParentName}": recipient.parentName || "",
    "{TeacherName}": recipient.teacherName || (recipient.kind === "TEACHER" ? recipient.name : "") || "",
    "{Class}": recipient.className || "",
    "{Section}": recipient.section || "",
    "{RollNo}": recipient.rollNo || "",
    "{AdmissionNo}": recipient.admissionNo || "",
    "{SchoolName}": meta.schoolName || "Greenwood Public School",
    "{BranchName}": meta.branchName || "Main Campus",
    "{AcademicYear}": meta.academicYear || "2026-2027",
    "{Date}": meta.date || new Date().toLocaleDateString("en-IN"),
  };
  return String(text || "").replace(/\{[A-Za-z0-9_]+\}/g, (tok) => (map[tok] !== undefined ? map[tok] : tok));
}

// ---------- Recipient resolution & deduplication ----------
function isValidPhone(raw) {
  const d = String(raw || "").replace(/\D/g, "");
  return d.length >= 10;
}

function isValidEmail(raw) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(raw || "").trim());
}

export function resolveRecipients({
  sendTo = "All Parents",
  classNames = [],
  sectionNames = [],
  recipientType = "Parents", // Students | Parents | Both
  selectedIds = [],
  scope = {},
  isTeacher = false,
  teacherId = "",
} = {}) {
  const enrolledAll = getEnrolledStudents().filter((s) => s.status === "Active");
  const teachersAll = getAllTeachers({ activeOnly: true });

  // Restrict teachers to their allocated classes & sections
  const teacherAllocs = isTeacher && teacherId ? getAllocationsByTeacher(teacherId, scope) : [];
  const enrolled = enrolledAll.filter((s) => {
    // Allow matching across Prisma cuid year/branch IDs and seeded demo IDs (`main-campus`, `ay-2026-27`)
    const sameBranch = !scope.branchId || !s.branchId || s.branchId === scope.branchId || s.branchId === "main-campus";
    const sameYear =
      !scope.academicYearId ||
      !s.academicYearId ||
      s.academicYearId === scope.academicYearId ||
      (s.academicYearId === "ay-2026-27" && !String(scope.academicYearId).startsWith("ay-"));
    if (!sameBranch || !sameYear) return false;
    if (isTeacher && teacherId) {
      return teacherAllocs.some((a) => a.className === s.className && a.sectionName === s.section);
    }
    return true;
  });

  const rawList = [];
  const addStudent = (s, kind) => {
    const mobile = String(s.mobile || "").trim();
    const email = String(s.email || "").trim();
    rawList.push({
      id: kind === "PARENT" ? `parent:${s.id}` : `student:${s.id}`,
      baseId: s.id,
      kind,
      name: kind === "PARENT" ? s.parentName || `Parent of ${s.name}` : s.name,
      studentName: s.name,
      parentName: s.parentName || "",
      teacherName: "",
      admissionNo: s.admissionNo || "",
      rollNo: s.rollNo || "",
      className: s.className || "",
      section: s.section || "",
      mobile: mobile === "—" ? "" : mobile,
      email,
      smsEligible: isValidPhone(mobile),
      whatsappEligible: isValidPhone(mobile),
      emailEligible: isValidEmail(email),
      inAppEligible: true,
    });
  };
  const addTeacher = (t) => {
    const mobile = String(t.mobile || t.phone || "").trim();
    const email = String(t.email || "").trim();
    rawList.push({
      id: `teacher:${t.id}`,
      baseId: t.id,
      kind: "TEACHER",
      name: t.name,
      studentName: "",
      parentName: "",
      teacherName: t.name,
      admissionNo: t.employeeId || t.code || t.id,
      rollNo: "",
      className: "",
      section: "",
      mobile,
      email,
      smsEligible: isValidPhone(mobile),
      whatsappEligible: isValidPhone(mobile),
      emailEligible: isValidEmail(email),
      inAppEligible: true,
    });
  };

  if (sendTo === "All Parents") enrolled.forEach((s) => addStudent(s, "PARENT"));
  else if (sendTo === "All Students") enrolled.forEach((s) => addStudent(s, "STUDENT"));
  else if (sendTo === "All Teachers") {
    if (!isTeacher) teachersAll.forEach(addTeacher);
  } else if (sendTo === "Class-wise" || sendTo === "Section-wise") {
    const filtered = enrolled.filter((s) => {
      if (classNames.length && !classNames.includes(s.className)) return false;
      if (sendTo === "Section-wise" && sectionNames.length && !sectionNames.includes(`${s.className}::${s.section}`)) return false;
      return true;
    });
    filtered.forEach((s) => {
      if (recipientType === "Students" || recipientType === "Both") addStudent(s, "STUDENT");
      if (recipientType === "Parents" || recipientType === "Both") addStudent(s, "PARENT");
    });
  } else if (sendTo === "Selected Students") {
    const idSet = new Set(selectedIds);
    enrolled.filter((s) => idSet.has(s.id)).forEach((s) => addStudent(s, "STUDENT"));
  } else if (sendTo === "Selected Parents") {
    const idSet = new Set(selectedIds);
    enrolled.filter((s) => idSet.has(s.id)).forEach((s) => addStudent(s, "PARENT"));
  } else if (sendTo === "Selected Teachers") {
    const idSet = new Set(selectedIds);
    if (!isTeacher) teachersAll.filter((t) => idSet.has(t.id)).forEach(addTeacher);
  }

  // Deduplicate by recipient ID
  const seen = new Set();
  const deduped = [];
  let duplicatesRemoved = 0;
  for (const r of rawList) {
    if (seen.has(r.id)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(r.id);
    deduped.push(r);
  }

  const missingContactCount = deduped.filter((r) => !r.smsEligible || !r.emailEligible).length;
  return {
    recipients: deduped,
    duplicatesRemoved,
    missingContactCount,
    counts: {
      total: deduped.length,
      SMS: deduped.filter((r) => r.smsEligible).length,
      WHATSAPP: deduped.filter((r) => r.whatsappEligible).length,
      EMAIL: deduped.filter((r) => r.emailEligible).length,
      IN_APP: deduped.filter((r) => r.inAppEligible).length,
    },
  };
}

// ---------- Scoped Queries & CRUD ----------
function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function getNotifications(scope = {}) {
  return [...state.notifications]
    .filter((n) => matchesScope(n, scope))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getNotificationById(id) {
  return state.notifications.find((n) => n.id === id) || null;
}

export function getTemplates(scope = {}) {
  const fromStore = getActiveTemplatesForDropdown();
  if (fromStore.length) return fromStore;
  return [...state.templates].filter((t) => matchesScope(t, scope));
}

export function getNotificationSummary(scope = {}) {
  const list = getNotifications(scope);
  const todayKey = new Date().toISOString().slice(0, 10);
  const sentToday = list.filter((n) => n.status === "Sent" && String(n.sentAt || n.createdAt).slice(0, 10) === todayKey).length;
  const scheduled = list.filter((n) => n.status === "Scheduled").length;
  let totalRecipients = 0;
  let failed = 0;
  list.forEach((n) => {
    totalRecipients += n.recipientCount || 0;
    failed += (n.deliveryRecords || []).filter((d) => d.status === "Failed").length;
  });
  return { totalRecipients, sentToday, scheduled, failed, totalCount: list.length };
}

export function saveNotification({ data = {}, mode = "DRAFT", sender = {} }) {
  // mode: "DRAFT" | "SCHEDULED" | "SEND_NOW"
  const now = new Date().toISOString();
  const existing = data.id ? state.notifications.find((n) => n.id === data.id) : null;
  const status = mode === "SEND_NOW" ? "Sent" : mode === "SCHEDULED" ? "Scheduled" : "Draft";
  const channels = Array.isArray(data.channels) ? data.channels : [];
  const recipients = Array.isArray(data.recipients) ? data.recipients : [];
  const schoolId = String(data.schoolId || existing?.schoolId || "default-school");
  const branchId = String(data.branchId || existing?.branchId || "main-campus");
  const academicYearId = String(data.academicYearId || existing?.academicYearId || "ay-2026-27");
  const createdAt = existing?.createdAt || data.createdAt || now;
  const refNo = existing?.refNo || data.refNo || nextRefNoFor(state.notifications, schoolId, createdAt);

  const deliveryRecords = [];
  if (mode === "SEND_NOW" || mode === "SCHEDULED") {
    recipients.forEach((r) => {
      channels.forEach((ch) => {
        const eligible =
          ch === "SMS"
            ? r.smsEligible
            : ch === "WHATSAPP"
            ? r.whatsappEligible
            : ch === "EMAIL"
            ? r.emailEligible
            : true;
        const contact =
          ch === "EMAIL"
            ? String(r.email || "").trim()
            : ch === "SMS" || ch === "WHATSAPP"
            ? String(r.mobile || "").trim()
            : "";
        deliveryRecords.push({
          recipientId: r.id,
          baseId: r.baseId,
          recipientName: r.name,
          kind: r.kind,
          studentId: r.kind === "TEACHER" ? "" : r.baseId || "",
          admissionNo: r.kind === "TEACHER" ? "" : r.admissionNo || "",
          employeeId: r.kind === "TEACHER" ? r.employeeId || r.admissionNo || "" : "",
          className: r.className || "",
          section: r.section || "",
          contact,
          channel: ch,
          status: !eligible ? "Failed" : mode === "SCHEDULED" ? "Scheduled" : "Sent",
          reason: !eligible ? "Missing contact detail" : "",
          readAt: "",
          firstReadAt: "",
          updatedAt: now,
        });
      });
    });
  }

  const saved = {
    id: existing?.id || data.id || uid("comm"),
    refNo,
    schoolId,
    branchId,
    academicYearId,
    senderId: sender?.id || existing?.senderId || data.senderId || "",
    senderName: sender?.name || sender?.username || existing?.senderName || "School Admin",
    senderRole: sender?.role || existing?.senderRole || data.senderRole || "SCHOOL_ADMIN",
    sendTo: data.sendTo || existing?.sendTo || "All Parents",
    recipientType: data.recipientType || existing?.recipientType || "Parents",
    recipientIds: recipients.map((r) => r.id),
    recipientCount: recipients.length,
    channels,
    category: data.category || existing?.category || "General",
    priority: data.priority || existing?.priority || "Normal",
    subject: String(data.subject || "").trim(),
    message: String(data.message || "").trim(),
    attachments: Array.isArray(data.attachments) ? data.attachments : [],
    scheduledAt: mode === "SCHEDULED" ? data.scheduledAt || "" : "",
    sourceType: data.sourceType || existing?.sourceType || "Manual",
    sourceModule: data.sourceModule || existing?.sourceModule || "",
    sourceEvent: data.sourceEvent || existing?.sourceEvent || "",
    sourceRecordId: data.sourceRecordId || existing?.sourceRecordId || "",
    templateId: data.templateId || existing?.templateId || "",
    automationRuleId: data.automationRuleId || existing?.automationRuleId || "",
    deliveryMode: data.deliveryMode || existing?.deliveryMode || "Demo",
    status,
    deliveryRecords,
    createdAt,
    updatedAt: now,
    ...(mode === "SEND_NOW" ? { sentAt: now } : {}),
  };

  const exists = state.notifications.some((n) => n.id === saved.id);
  state = {
    ...state,
    notifications: exists
      ? state.notifications.map((n) => (n.id === saved.id ? saved : n))
      : [saved, ...state.notifications],
  };
  persist();
  notify();
  return saved;
}

// ---------- Portal & Notification Bell Helpers ----------
export function getRecipientInbox(baseStudentOrTeacherId) {
  if (!baseStudentOrTeacherId) return [];
  return state.notifications
    .filter(
      (n) =>
        n.status === "Sent" &&
        (n.channels || []).includes("IN_APP") &&
        (n.deliveryRecords || []).some((d) => d.baseId === baseStudentOrTeacherId && d.channel === "IN_APP")
    )
    .map((n) => {
      const rec = (n.deliveryRecords || []).find((d) => d.baseId === baseStudentOrTeacherId && d.channel === "IN_APP");
      const isUnread = rec?.status === "Unread" || (!rec?.readAt && rec?.status !== "Read");
      return {
        ...n,
        readAt: rec?.readAt || "",
        firstReadAt: rec?.firstReadAt || rec?.readAt || "",
        deliveryStatus: rec?.status || "Sent",
        isUnread,
        recipientKind: rec?.kind || "STUDENT",
        recipientName: rec?.recipientName || "",
      };
    })
    .sort((a, b) => new Date(b.sentAt || b.createdAt).getTime() - new Date(a.sentAt || a.createdAt).getTime());
}

function adminReadKey(schoolId, branchId, userId, notificationId) {
  return `${schoolId || "default-school"}::${branchId || "main-campus"}::${userId || "anon"}::${notificationId}`;
}

export function markAdminAlertRead({ notificationId, schoolId, branchId, userId }) {
  if (!notificationId || !userId) return;
  const key = adminReadKey(schoolId, branchId, userId, notificationId);
  if (state.adminReadMap?.[key]) return;
  state = {
    ...state,
    adminReadMap: { ...(state.adminReadMap || {}), [key]: new Date().toISOString() },
  };
  persist();
  notify();
}

export function markAllAdminAlertsRead({ notificationIds = [], schoolId, branchId, userId }) {
  if (!userId || !notificationIds.length) return;
  const now = new Date().toISOString();
  const next = { ...(state.adminReadMap || {}) };
  let changed = false;
  notificationIds.forEach((notificationId) => {
    const key = adminReadKey(schoolId, branchId, userId, notificationId);
    if (!next[key]) {
      next[key] = now;
      changed = true;
    }
  });
  if (changed) {
    state = { ...state, adminReadMap: next };
    persist();
    notify();
  }
}

export function getStaffInbox({ role = "", userId = "", scope = {} } = {}) {
  if (role === "PARENT_STUDENT") return [];
  const inAppSent = state.notifications.filter(
    (n) => matchesScope(n, scope) && n.status === "Sent" && (n.channels || []).includes("IN_APP")
  );
  if (role === "TEACHER") {
    return inAppSent
      .filter((n) =>
        (n.deliveryRecords || []).some((d) => d.kind === "TEACHER" && (!userId || d.baseId === userId) && d.channel === "IN_APP")
      )
      .map((n) => {
        const rec = (n.deliveryRecords || []).find((d) => d.kind === "TEACHER" && (!userId || d.baseId === userId) && d.channel === "IN_APP");
        const isUnread = rec?.status === "Unread" || (!rec?.readAt && rec?.status !== "Read");
        return { ...n, readAt: rec?.readAt || "", firstReadAt: rec?.firstReadAt || rec?.readAt || "", isUnread, targetBaseId: rec?.baseId || userId };
      })
      .sort((a, b) => new Date(b.sentAt || b.createdAt).getTime() - new Date(a.sentAt || a.createdAt).getTime());
  }
  // School Admin / Super Admin: show actual failed communication alerts scoped by school, branch & user
  const failedItems = state.notifications
    .filter((n) => matchesScope(n, scope) && (n.deliveryRecords || []).some((d) => d.status === "Failed"))
    .map((n) => {
      const fCount = (n.deliveryRecords || []).filter((d) => d.status === "Failed").length;
      const key = adminReadKey(scope.schoolId || n.schoolId, scope.branchId || n.branchId, userId, n.id);
      const wasRead = Boolean(state.adminReadMap?.[key]);
      return {
        id: `alert-failed-${n.id}`,
        notificationId: n.id,
        schoolId: scope.schoolId || n.schoolId,
        branchId: scope.branchId || n.branchId,
        category: n.category || "General",
        priority: "Urgent",
        subject: `Failed delivery (${fCount}): ${n.subject}`,
        message: `${fCount} delivery record(s) failed for "${n.subject}". Open Communication History to review or retry.`,
        sentAt: n.updatedAt || n.sentAt || n.createdAt,
        createdAt: n.createdAt,
        isUnread: !wasRead,
        targetPath: "/workspace/communication/history",
      };
    })
    .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
  return failedItems;
}

export function markRecipientNotificationRead(notificationId, baseStudentOrTeacherId) {
  const now = new Date().toISOString();
  state = {
    ...state,
    notifications: state.notifications.map((n) => {
      if (n.id !== notificationId) return n;
      return {
        ...n,
        deliveryRecords: (n.deliveryRecords || []).map((d) =>
          d.baseId === baseStudentOrTeacherId && d.channel === "IN_APP"
            ? {
                ...d,
                status: "Read",
                firstReadAt: d.firstReadAt || d.readAt || now,
                readAt: now,
                updatedAt: now,
              }
            : d
        ),
      };
    }),
  };
  persist();
  notify();
}

export function markRecipientNotificationUnread(notificationId, baseStudentOrTeacherId) {
  const now = new Date().toISOString();
  state = {
    ...state,
    notifications: state.notifications.map((n) => {
      if (n.id !== notificationId) return n;
      return {
        ...n,
        deliveryRecords: (n.deliveryRecords || []).map((d) =>
          d.baseId === baseStudentOrTeacherId && d.channel === "IN_APP"
            ? {
                ...d,
                status: "Unread",
                firstReadAt: d.firstReadAt || d.readAt || "",
                readAt: "",
                updatedAt: now,
              }
            : d
        ),
      };
    }),
  };
  persist();
  notify();
}

export function markAllRecipientNotificationsRead(baseStudentOrTeacherId) {
  if (!baseStudentOrTeacherId) return;
  const now = new Date().toISOString();
  let changed = false;
  state = {
    ...state,
    notifications: state.notifications.map((n) => {
      if (n.status !== "Sent" || !(n.channels || []).includes("IN_APP")) return n;
      let hit = false;
      const next = (n.deliveryRecords || []).map((d) => {
        if (d.baseId === baseStudentOrTeacherId && d.channel === "IN_APP" && d.status !== "Read") {
          hit = true;
          changed = true;
          return {
            ...d,
            status: "Read",
            firstReadAt: d.firstReadAt || d.readAt || now,
            readAt: now,
            updatedAt: now,
          };
        }
        return d;
      });
      return hit ? { ...n, deliveryRecords: next } : n;
    }),
  };
  if (changed) {
    persist();
    notify();
  }
}

export function retryFailedDelivery({ notificationId, recipientId = null, channel = null, user = {} }) {
  const now = new Date().toISOString();
  let retriedCount = 0;
  state = {
    ...state,
    notifications: state.notifications.map((n) => {
      if (n.id !== notificationId) return n;
      const nextRecords = (n.deliveryRecords || []).map((d) => {
        if (d.status !== "Failed") return d;
        if (recipientId && d.recipientId !== recipientId) return d;
        if (channel && d.channel !== channel) return d;
        retriedCount += 1;
        return {
          ...d,
          previousFailureReason: d.reason || "Unknown error",
          retriedBy: user?.name || user?.username || "School Admin",
          lastRetriedAt: now,
          retryCount: (d.retryCount || 0) + 1,
          status: n.deliveryMode === "Live" ? "Sent" : "Simulated",
          reason: "",
          updatedAt: now,
        };
      });
      return { ...n, deliveryRecords: nextRecords, updatedAt: now };
    }),
  };
  persist();
  notify();
  return retriedCount;
}

export function cancelScheduledNotification(notificationId, user = {}) {
  const now = new Date().toISOString();
  state = {
    ...state,
    notifications: state.notifications.map((n) =>
      n.id === notificationId && n.status === "Scheduled"
        ? { ...n, status: "Cancelled", cancelledAt: now, cancelledBy: user?.name || user?.username || "School Admin", updatedAt: now }
        : n
    ),
  };
  persist();
  notify();
}

export function rescheduleNotification(notificationId, scheduledAt) {
  if (!scheduledAt || new Date(scheduledAt).getTime() <= Date.now()) {
    throw new Error("Scheduled date and time must be in the future.");
  }
  const now = new Date().toISOString();
  state = {
    ...state,
    notifications: state.notifications.map((n) =>
      n.id === notificationId && n.status === "Scheduled"
        ? { ...n, scheduledAt, updatedAt: now }
        : n
    ),
  };
  persist();
  notify();
}

export function duplicateNotificationAsDraft(notificationId, user = {}) {
  const src = state.notifications.find((n) => n.id === notificationId);
  if (!src) return null;
  return saveNotification({
    data: {
      schoolId: src.schoolId,
      branchId: src.branchId,
      academicYearId: src.academicYearId,
      sendTo: src.sendTo,
      recipientType: src.recipientType,
      channels: [...(src.channels || [])],
      category: src.category,
      priority: src.priority,
      subject: `${src.subject} (Copy)`,
      message: src.message,
      attachments: Array.isArray(src.attachments) ? [...src.attachments] : [],
      templateId: src.templateId || "",
      sourceType: "Manual",
      sourceModule: "",
      sourceEvent: "",
      sourceRecordId: "",
      automationRuleId: "",
      deliveryMode: src.deliveryMode || "Demo",
      recipients: [],
      scheduledAt: "",
      createdAt: new Date().toISOString(),
    },
    mode: "DRAFT",
    sender: user,
  });
}
