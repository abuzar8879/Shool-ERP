/**
 * Shared frontend store for Communication -> Notice Board (`ps_notice_board_v1`).
 * Reuses communicationStore.js for IndexedDB attachments, recipient resolution,
 * and notification dispatch (SMS/WhatsApp/Email Demo + In-app).
 *
 * NOTE: Cross-device sync and server-side RBAC require backend integration.
 */

import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { resolveRecipients, saveNotification } from "./communicationStore.js";

const STORAGE_KEY = "ps_notice_board_v1";

export const NOTICE_CATEGORIES = [
  "General",
  "Academic",
  "Examination",
  "Holiday",
  "Event",
  "Sports",
  "Competition",
  "Admission",
  "Fees",
  "Emergency",
  "Other",
];

export const NOTICE_PRIORITIES = ["Normal", "Important", "Urgent"];

export const NOTICE_AUDIENCES = [
  "Entire School",
  "Selected Classes",
  "Selected Sections",
  "Teachers Only",
  "Parents Only",
  "Students Only",
];

const listeners = new Set();

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { notices: [] };
    const parsed = JSON.parse(raw);
    return { notices: Array.isArray(parsed?.notices) ? parsed.notices : [] };
  } catch {
    return { notices: [] };
  }
}

let state = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    throw new Error("Browser storage quota exceeded.");
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeNoticeBoardStore(fn) {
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

export function deriveNoticeStatus(n, nowMs = Date.now()) {
  if (!n) return "Draft";
  if (n.isArchived) return "Archived";
  if (n.isUnpublished) return "Unpublished";
  if (n.isDraft) return "Draft";
  const pubMs = n.publishAt ? new Date(n.publishAt).getTime() : 0;
  const expMs = n.expiresAt ? new Date(n.expiresAt).getTime() : n.expiryDate ? new Date(`${n.expiryDate}T23:59:59`).getTime() : 0;
  if (expMs && nowMs > expMs) return "Expired";
  if (pubMs && nowMs < pubMs) return "Scheduled";
  return "Active";
}

function sameScope(n, scope = {}) {
  if (scope.schoolId && n.schoolId && n.schoolId !== scope.schoolId) return false;
  if (scope.branchId && n.branchId && n.branchId !== scope.branchId && n.branchId !== "main-campus") return false;
  if (
    scope.academicYearId &&
    n.academicYearId &&
    n.academicYearId !== scope.academicYearId &&
    !(n.academicYearId === "ay-2026-27" && !String(scope.academicYearId).startsWith("ay-"))
  ) {
    return false;
  }
  return true;
}

export function getNotices(scope = {}) {
  return [...state.notices]
    .filter((n) => sameScope(n, scope))
    .sort((a, b) => {
      if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
      return new Date(b.publishAt || b.updatedAt || b.createdAt).getTime() - new Date(a.publishAt || a.updatedAt || a.createdAt).getTime();
    });
}

export function getDashboardNotices(scope = {}, limit = 5) {
  const nowMs = Date.now();
  return getNotices(scope)
    .filter((n) => n.showOnDashboard !== false && deriveNoticeStatus(n, nowMs) === "Active")
    .slice(0, limit);
}

export function getEligibleNoticesForStudent(student) {
  if (!student) return [];
  const nowMs = Date.now();
  return [...state.notices]
    .filter((n) => {
      if (deriveNoticeStatus(n, nowMs) !== "Active") return false;
      if (n.audience === "Teachers Only") return false;
      if (n.branchId && student.branchId && n.branchId !== student.branchId && student.branchId !== "main-campus") return false;
      if (n.audience === "Selected Classes" && (n.classNames || []).length) {
        return n.classNames.includes(student.className);
      }
      if (n.audience === "Selected Sections" && (n.sectionKeys || []).length) {
        return n.sectionKeys.includes(`${student.className}::${student.section}`);
      }
      return true;
    })
    .sort((a, b) => {
      if (Boolean(b.isPinned) !== Boolean(a.isPinned)) return b.isPinned ? 1 : -1;
      return new Date(b.publishAt || b.createdAt).getTime() - new Date(a.publishAt || a.createdAt).getTime();
    });
}

export function getNoticeViewStats(n) {
  if (!n) return { eligibleCount: 0, uniqueViewers: 0, notViewed: 0, totalViews: 0 };
  const views = n.viewRecords || {};
  const entries = Object.values(views);
  const uniqueViewers = entries.length;
  const totalViews = entries.reduce((sum, e) => sum + (e.viewCount || 1), 0);
  const enrolled = getEnrolledStudents().filter((s) => {
    if (s.status !== "Active") return false;
    if (n.audience === "Teachers Only") return false;
    if (n.audience === "Selected Classes" && (n.classNames || []).length) return n.classNames.includes(s.className);
    if (n.audience === "Selected Sections" && (n.sectionKeys || []).length) return n.sectionKeys.includes(`${s.className}::${s.section}`);
    return true;
  });
  const eligibleCount = enrolled.length;
  return {
    eligibleCount,
    uniqueViewers,
    notViewed: Math.max(0, eligibleCount - uniqueViewers),
    totalViews,
  };
}

export function recordNoticeView(noticeId, { userId, userRole = "PARENT_STUDENT" }) {
  if (!noticeId || !userId) return;
  const now = new Date().toISOString();
  state = {
    notices: state.notices.map((n) => {
      if (n.id !== noticeId) return n;
      const views = { ...(n.viewRecords || {}) };
      const prev = views[userId] || {};
      views[userId] = {
        userId,
        userRole,
        firstViewedAt: prev.firstViewedAt || now,
        lastViewedAt: now,
        viewCount: (prev.viewCount || 0) + 1,
      };
      return { ...n, viewRecords: views };
    }),
  };
  persist();
  notify();
}

export function saveNotice({ data = {}, mode = "DRAFT", user = {} }) {
  const isPublishing = mode === "IMMEDIATE" || mode === "SCHEDULED";
  const now = new Date().toISOString();
  const prev = data.id ? state.notices.find((n) => n.id === data.id) : null;

  if (isPublishing) {
    if (!String(data.title || "").trim()) throw new Error("Notice Title is required.");
    if (!String(data.description || "").replace(/<[^>]+>/g, "").trim()) throw new Error("Notice Description is required.");
    if (mode === "SCHEDULED" && (!data.publishAt || new Date(data.publishAt).getTime() <= Date.now())) {
      throw new Error("Scheduled publication date & time must be in the future.");
    }
  }

  const saved = {
    ...prev,
    ...data,
    id: data.id || uid("ntc"),
    schoolId: String(data.schoolId || prev?.schoolId || "default-school"),
    branchId: String(data.branchId || prev?.branchId || "main-campus"),
    academicYearId: String(data.academicYearId || prev?.academicYearId || "ay-2026-27"),
    title: String(data.title || "Untitled Notice").trim(),
    category: data.category || "General",
    priority: data.priority || "Normal",
    audience: data.audience || "Entire School",
    recipientType: data.recipientType || "All Applicable Recipients",
    classNames: Array.isArray(data.classNames) ? data.classNames : [],
    sectionKeys: Array.isArray(data.sectionKeys) ? data.sectionKeys : [],
    attachments: Array.isArray(data.attachments) ? data.attachments : [],
    isPinned: Boolean(data.isPinned),
    showOnDashboard: data.showOnDashboard !== false,
    sendNotification: Boolean(data.sendNotification),
    channels: Array.isArray(data.channels) ? data.channels : ["IN_APP"],
    isDraft: !isPublishing,
    isUnpublished: false,
    isArchived: false,
    publishAt: mode === "SCHEDULED" ? data.publishAt : isPublishing ? now : data.publishAt || "",
    viewRecords: prev?.viewRecords || {},
    createdBy: prev?.createdBy || user?.name || user?.username || "School Admin",
    creatorId: prev?.creatorId || user?.id || "",
    createdAt: prev?.createdAt || now,
    updatedAt: now,
    ...(isPublishing ? { publishedAt: prev?.publishedAt || now } : {}),
  };

  state = {
    notices: prev ? state.notices.map((n) => (n.id === saved.id ? saved : n)) : [saved, ...state.notices],
  };
  persist();
  notify();

  // Dispatch notification via shared communicationStore when enabled
  if (isPublishing && saved.sendNotification && saved.channels.length > 0) {
    const sendTo =
      saved.audience === "Teachers Only"
        ? "All Teachers"
        : saved.audience === "Parents Only"
        ? "All Parents"
        : saved.audience === "Students Only"
        ? "All Students"
        : saved.audience === "Selected Sections"
        ? "Section-wise"
        : saved.audience === "Selected Classes"
        ? "Class-wise"
        : "All Parents";
    const resolved = resolveRecipients({
      sendTo,
      classNames: saved.classNames,
      sectionNames: saved.sectionKeys,
      recipientType: saved.recipientType === "Students" ? "Students" : saved.recipientType === "Parents" ? "Parents" : "Both",
      scope: { schoolId: saved.schoolId, branchId: saved.branchId, academicYearId: saved.academicYearId },
    });
    if (resolved.recipients.length > 0) {
      saveNotification({
        data: {
          schoolId: saved.schoolId,
          branchId: saved.branchId,
          academicYearId: saved.academicYearId,
          sendTo,
          recipientType: saved.recipientType,
          recipients: resolved.recipients,
          channels: saved.channels,
          category: saved.category,
          priority: saved.priority,
          subject: `Notice: ${saved.title}`,
          message: String(saved.description || "").replace(/<[^>]+>/g, " ").trim().slice(0, 600),
          attachments: saved.attachments,
          scheduledAt: mode === "SCHEDULED" ? saved.publishAt : "",
        },
        mode: mode === "SCHEDULED" ? "SCHEDULED" : "SEND_NOW",
        sender: user,
      });
    }
  }
  return saved;
}

export function updateNoticeFlags(id, patch) {
  state = {
    notices: state.notices.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)),
  };
  persist();
  notify();
}

export function duplicateNotice(id) {
  const src = state.notices.find((n) => n.id === id);
  if (!src) return null;
  return saveNotice({
    data: { ...src, id: undefined, title: `${src.title} (Copy)`, isDraft: true, isUnpublished: false, isArchived: false, isPinned: false, viewRecords: {} },
    mode: "DRAFT",
  });
}

export function deleteDraftNotice(id) {
  const t = state.notices.find((n) => n.id === id);
  if (!t) return;
  if (!t.isDraft) throw new Error("Only draft notices can be deleted. Unpublish or archive active notices instead.");
  state = { notices: state.notices.filter((n) => n.id !== id) };
  persist();
  notify();
}
