/**
 * Shared frontend store for Communication -> Circular Management (`ps_circulars_v1`).
 * Reuses communicationStore.js for IndexedDB attachments, recipient resolution,
 * and notification dispatch (SMS / WhatsApp / Email Demo + In-app).
 *
 * NOTE: Cross-device sync, background scheduling, and server-side RBAC require backend integration.
 */

import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { resolveRecipients, saveNotification } from "./communicationStore.js";

const STORAGE_KEY = "ps_circulars_v1";

export const CIRCULAR_CATEGORIES = [
  "General",
  "Academic",
  "Examination",
  "Holiday",
  "Fees",
  "Sports",
  "Event",
  "Administrative",
  "Emergency",
  "Other",
];

const listeners = new Set();

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { circulars: [] };
    const parsed = JSON.parse(raw);
    return { circulars: Array.isArray(parsed?.circulars) ? parsed.circulars : [] };
  } catch {
    return { circulars: [] };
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

export function subscribeCircularStore(fn) {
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

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function yearShortCode(yearLabel = "2026-2027") {
  const m = String(yearLabel).match(/(\d{4})\D+(\d{2,4})/);
  if (!m) return "2026-27";
  return `${m[1]}-${m[2].slice(-2)}`;
}

export function generateCircularNumber(schoolId, academicYearId, academicYearLabel) {
  const prefix = `CIR/${yearShortCode(academicYearLabel)}/`;
  const existing = state.circulars.filter(
    (c) =>
      c.schoolId === String(schoolId || "default-school") &&
      c.academicYearId === String(academicYearId || "ay-2026-27") &&
      String(c.circularNo || "").startsWith(prefix)
  );
  let maxNum = 0;
  existing.forEach((c) => {
    const num = Number(String(c.circularNo).replace(prefix, "")) || 0;
    if (num > maxNum) maxNum = num;
  });
  return `${prefix}${String(maxNum + 1).padStart(3, "0")}`;
}

export function deriveCircularStatus(c, nowMs = Date.now()) {
  if (!c) return "Draft";
  if (c.isArchived) return "Archived";
  if (c.isUnpublished) return "Unpublished";
  if (c.isDraft) return "Draft";
  const pubMs = c.publishAt ? new Date(c.publishAt).getTime() : 0;
  const expMs = c.expiryDate ? new Date(`${c.expiryDate}T23:59:59`).getTime() : 0;
  if (expMs && nowMs > expMs) return "Expired";
  if (pubMs && nowMs < pubMs) return "Scheduled";
  return "Published";
}

function matchesScope(c, scope = {}) {
  if (scope.schoolId && c.schoolId && c.schoolId !== scope.schoolId) return false;
  if (scope.branchId && c.branchId && c.branchId !== scope.branchId) return false;
  if (scope.academicYearId && c.academicYearId && c.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function getCirculars(scope = {}) {
  return [...state.circulars]
    .filter((c) => matchesScope(c, scope))
    .sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime());
}

export function getCircularById(id) {
  return state.circulars.find((c) => c.id === id) || null;
}

export function getParentKey(student) {
  if (!student) return "";
  return String(student.parentAccountId || student.mobile || student.id);
}

/**
 * Returns unique eligible parent records for a circular (deduplicated per parent account/mobile).
 */
export function getCircularEligibleParents(c) {
  if (!c) return [];
  const includesParents = c.recipientType === "Parents" || c.recipientType === "All Applicable Recipients";
  if (!includesParents) return [];
  const enrolled = getEnrolledStudents().filter((s) => {
    if (s.status !== "Active") return false;
    const sameBranch = !c.branchId || !s.branchId || s.branchId === c.branchId || s.branchId === "main-campus";
    const sameYear =
      !c.academicYearId ||
      !s.academicYearId ||
      s.academicYearId === c.academicYearId ||
      (s.academicYearId === "ay-2026-27" && !String(c.academicYearId).startsWith("ay-"));
    if (!sameBranch || !sameYear) return false;
    if (c.audienceScope === "Selected Classes" && (c.classNames || []).length) {
      return c.classNames.includes(s.className);
    }
    if (c.audienceScope === "Selected Sections" && (c.sectionKeys || []).length) {
      return c.sectionKeys.includes(`${s.className}::${s.section}`);
    }
    return true;
  });
  const seenParents = new Set();
  const list = [];
  enrolled.forEach((s) => {
    const pk = getParentKey(s);
    if (seenParents.has(pk)) return;
    seenParents.add(pk);
    list.push({
      parentKey: pk,
      studentId: s.id,
      studentName: s.name,
      admissionNo: s.admissionNo,
      className: s.className,
      section: s.section,
      parentName: s.parentName || `Parent of ${s.name}`,
      mobile: s.mobile || "",
      email: s.email || "",
    });
  });
  return list;
}

export function getCircularTrackingStats(c) {
  const parents = getCircularEligibleParents(c);
  const reads = c?.readRecords || {};
  const acks = c?.ackRecords || {};
  const readCount = parents.filter((p) => Boolean(reads[p.parentKey])).length;
  const ackCount = parents.filter((p) => Boolean(acks[p.parentKey])).length;
  const pendingCount = c?.requireAcknowledgement ? Math.max(0, parents.length - ackCount) : 0;
  return {
    totalParents: parents.length,
    readCount,
    ackCount,
    pendingCount,
    readPct: parents.length ? Math.round((readCount / parents.length) * 100) : 0,
    ackPct: parents.length ? Math.round((ackCount / parents.length) * 100) : 0,
    parents: parents.map((p) => ({
      ...p,
      readAt: reads[p.parentKey] || "",
      ackAt: acks[p.parentKey] || "",
      status: acks[p.parentKey] ? "Acknowledged" : reads[p.parentKey] ? "Read" : "Not Read",
    })),
  };
}

export function saveCircular({ data = {}, mode = "DRAFT", user = {}, academicYearLabel = "2026-2027" }) {
  // mode: "DRAFT" | "IMMEDIATE" | "SCHEDULED"
  const isPublishing = mode === "IMMEDIATE" || mode === "SCHEDULED";
  const now = new Date().toISOString();
  const prev = data.id ? state.circulars.find((c) => c.id === data.id) : null;

  if (isPublishing) {
    if (!String(data.title || "").trim()) throw new Error("Circular Title is required.");
    if (!String(data.contentHtml || "").replace(/<[^>]+>/g, "").trim()) {
      throw new Error("Circular Description / Content is required.");
    }
    if (mode === "SCHEDULED") {
      if (!data.publishAt || new Date(data.publishAt).getTime() <= Date.now()) {
        throw new Error("Scheduled publication date & time must be in the future.");
      }
    }
  }

  const schoolId = String(data.schoolId || prev?.schoolId || "default-school");
  const branchId = String(data.branchId || prev?.branchId || "main-campus");
  const academicYearId = String(data.academicYearId || prev?.academicYearId || "ay-2026-27");
  const circularNo =
    prev?.circularNo || data.circularNo || generateCircularNumber(schoolId, academicYearId, academicYearLabel);

  const saved = {
    ...prev,
    ...data,
    id: data.id || uid("cir"),
    circularNo,
    schoolId,
    branchId,
    academicYearId,
    title: String(data.title || "Untitled Circular").trim(),
    category: data.category || "General",
    audienceScope: data.audienceScope || "Entire School",
    recipientType: data.recipientType || "All Applicable Recipients",
    classNames: Array.isArray(data.classNames) ? data.classNames : [],
    sectionKeys: Array.isArray(data.sectionKeys) ? data.sectionKeys : [],
    attachments: Array.isArray(data.attachments) ? data.attachments : [],
    channels: Array.isArray(data.channels) ? data.channels : ["IN_APP"],
    requireAcknowledgement:
      Boolean(data.requireAcknowledgement) &&
      (data.recipientType === "Parents" || data.recipientType === "All Applicable Recipients"),
    isDraft: !isPublishing,
    isUnpublished: false,
    isArchived: false,
    publishAt: mode === "SCHEDULED" ? data.publishAt : isPublishing ? now : data.publishAt || "",
    readRecords: prev?.readRecords || {},
    ackRecords: prev?.ackRecords || {},
    reminderHistory: prev?.reminderHistory || [],
    createdBy: prev?.createdBy || user?.name || user?.username || "School Admin",
    creatorId: prev?.creatorId || user?.id || "",
    createdAt: prev?.createdAt || now,
    updatedAt: now,
    ...(isPublishing ? { publishedAt: prev?.publishedAt || now } : {}),
  };

  state = {
    circulars: prev
      ? state.circulars.map((c) => (c.id === saved.id ? saved : c))
      : [saved, ...state.circulars],
  };
  persist();
  notify();

  // Dispatch notification via shared communicationStore when publishing
  if (isPublishing && saved.channels.length > 0) {
    const sendTo =
      saved.audienceScope === "Entire School"
        ? saved.recipientType === "Teachers"
          ? "All Teachers"
          : saved.recipientType === "Students"
          ? "All Students"
          : "All Parents"
        : saved.audienceScope === "Selected Sections"
        ? "Section-wise"
        : "Class-wise";
    const resolved = resolveRecipients({
      sendTo,
      classNames: saved.classNames,
      sectionNames: saved.sectionKeys,
      recipientType: saved.recipientType === "Students" ? "Students" : saved.recipientType === "Parents" ? "Parents" : "Both",
      scope: { schoolId, branchId, academicYearId },
    });
    if (resolved.recipients.length > 0) {
      saveNotification({
        data: {
          schoolId,
          branchId,
          academicYearId,
          sendTo,
          recipientType: saved.recipientType,
          recipients: resolved.recipients,
          channels: saved.channels,
          category: saved.category,
          priority: saved.category === "Emergency" ? "Urgent" : "Normal",
          subject: `${saved.circularNo}: ${saved.title}`,
          message: String(saved.contentHtml || "").replace(/<[^>]+>/g, " ").trim().slice(0, 600),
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

export function updateCircularFlags(id, patch) {
  state = {
    circulars: state.circulars.map((c) =>
      c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
    ),
  };
  persist();
  notify();
}

export function duplicateCircular(id, academicYearLabel = "2026-2027") {
  const src = state.circulars.find((c) => c.id === id);
  if (!src) return null;
  return saveCircular({
    data: {
      ...src,
      id: undefined,
      circularNo: generateCircularNumber(src.schoolId, src.academicYearId, academicYearLabel),
      title: `${src.title} (Copy)`,
      isDraft: true,
      isUnpublished: false,
      isArchived: false,
      readRecords: {},
      ackRecords: {},
      reminderHistory: [],
    },
    mode: "DRAFT",
    academicYearLabel,
  });
}

export function deleteDraftCircular(id) {
  const target = state.circulars.find((c) => c.id === id);
  if (!target) return;
  if (!target.isDraft) throw new Error("Only draft circulars can be deleted. Unpublish or archive published circulars instead.");
  state = { circulars: state.circulars.filter((c) => c.id !== id) };
  persist();
  notify();
}

export function markCircularRead(circularId, student) {
  const pk = getParentKey(student);
  if (!circularId || !pk) return;
  const now = new Date().toISOString();
  state = {
    circulars: state.circulars.map((c) => {
      if (c.id !== circularId) return c;
      if (c.readRecords?.[pk]) return c;
      return { ...c, readRecords: { ...(c.readRecords || {}), [pk]: now } };
    }),
  };
  persist();
  notify();
}

export function acknowledgeCircular(circularId, student) {
  const pk = getParentKey(student);
  if (!circularId || !pk) return;
  const now = new Date().toISOString();
  state = {
    circulars: state.circulars.map((c) => {
      if (c.id !== circularId) return c;
      if (c.ackRecords?.[pk]) return c; // prevent duplicate ack
      return {
        ...c,
        readRecords: { ...(c.readRecords || {}), [pk]: c.readRecords?.[pk] || now },
        ackRecords: { ...(c.ackRecords || {}), [pk]: now },
      };
    }),
  };
  persist();
  notify();
}

export function sendCircularReminders({ circularId, channels = ["IN_APP"], message = "", user = {} }) {
  const c = state.circulars.find((x) => x.id === circularId);
  if (!c) throw new Error("Circular not found.");
  const stats = getCircularTrackingStats(c);
  const pending = stats.parents.filter((p) => !p.ackAt);
  if (!pending.length) throw new Error("No pending acknowledgements remain.");

  const recipients = pending.map((p) => ({
    id: `parent:${p.studentId}`,
    baseId: p.studentId,
    kind: "PARENT",
    name: p.parentName,
    studentName: p.studentName,
    parentName: p.parentName,
    admissionNo: p.admissionNo,
    className: p.className,
    section: p.section,
    mobile: p.mobile,
    email: p.email,
    smsEligible: String(p.mobile || "").replace(/\D/g, "").length >= 10,
    whatsappEligible: String(p.mobile || "").replace(/\D/g, "").length >= 10,
    emailEligible: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(p.email || "")),
    inAppEligible: true,
  }));

  saveNotification({
    data: {
      schoolId: c.schoolId,
      branchId: c.branchId,
      academicYearId: c.academicYearId,
      sendTo: "Selected Parents",
      recipientType: "Parents",
      recipients,
      channels,
      category: c.category,
      priority: "Important",
      subject: `Reminder: ${c.circularNo} — ${c.title}`,
      message: message || `Reminder: Please read and acknowledge circular ${c.circularNo} (${c.title}).`,
    },
    mode: "SEND_NOW",
    sender: user,
  });

  const entry = {
    id: uid("rem"),
    sentAt: new Date().toISOString(),
    sentBy: user?.name || user?.username || "School Admin",
    count: pending.length,
    channels,
  };
  state = {
    circulars: state.circulars.map((x) =>
      x.id === circularId ? { ...x, reminderHistory: [entry, ...(x.reminderHistory || [])] } : x
    ),
  };
  persist();
  notify();
  return entry;
}

export function getEligibleCircularsForParent(student) {
  if (!student) return [];
  const nowMs = Date.now();
  return state.circulars
    .filter((c) => {
      if (deriveCircularStatus(c, nowMs) !== "Published") return false;
      if (c.branchId && student.branchId && c.branchId !== student.branchId) return false;
      if (c.academicYearId && student.academicYearId && c.academicYearId !== student.academicYearId) return false;
      const includesParents = c.recipientType === "Parents" || c.recipientType === "All Applicable Recipients";
      if (!includesParents) return false;
      if (c.audienceScope === "Selected Classes" && (c.classNames || []).length) {
        return c.classNames.includes(student.className);
      }
      if (c.audienceScope === "Selected Sections" && (c.sectionKeys || []).length) {
        return c.sectionKeys.includes(`${student.className}::${student.section}`);
      }
      return true;
    })
    .sort((a, b) => new Date(b.publishAt || b.createdAt).getTime() - new Date(a.publishAt || a.createdAt).getTime());
}

export function buildCircularA4Html(c, school = {}, branch = {}) {
  const logo = school?.logoUrl || school?.logoPath || "/PS-LOGO-07-09-2020.webp";
  return `<!doctype html><html><head><title>${escapeHtml(c.circularNo)} - ${escapeHtml(c.title)}</title>
    <style>
      body{font-family:Georgia,serif;margin:0;padding:18mm;color:#0f172a;font-size:12pt;line-height:1.6}
      .hdr{display:flex;align-items:center;gap:14px;border-bottom:2px solid #17365d;padding-bottom:10px;margin-bottom:14px}
      .hdr img{width:64px;height:64px;object-fit:contain}
      .meta{display:flex;justify-content:space-between;font-family:Arial,sans-serif;font-size:10pt;margin-bottom:16px;color:#334155}
      .title{text-align:center;font-size:15pt;font-weight:700;color:#17365d;margin:14px 0 18px;text-transform:uppercase;letter-spacing:0.03em}
      .sign{margin-top:46px;text-align:right;font-family:Arial,sans-serif;font-size:10.5pt}
      @page{size:A4 portrait;margin:12mm}
    </style></head><body>
    <div class="hdr">
      <img src="${escapeHtml(logo)}" alt="Logo" />
      <div>
        <div style="font-size:18pt;font-weight:700;color:#17365d">${escapeHtml(school?.name || "Greenwood Public School")}</div>
        <div style="font-family:Arial,sans-serif;font-size:9.5pt;color:#475569">${escapeHtml(branch?.name || "Main Campus")}${branch?.address ? ` · ${escapeHtml(branch.address)}` : ""}</div>
      </div>
    </div>
    <div class="meta">
      <div><strong>Circular No.:</strong> ${escapeHtml(c.circularNo)}</div>
      <div><strong>Date:</strong> ${escapeHtml(c.circularDate || (c.publishAt || c.createdAt || "").slice(0, 10))}</div>
    </div>
    <div class="title">${escapeHtml(c.title)}</div>
    <div>${c.contentHtml || ""}</div>
    <div class="sign">
      <div style="font-weight:700;color:#17365d">${escapeHtml(c.signatoryName || "Principal")}</div>
      <div style="color:#475569">${escapeHtml(c.signatoryDesignation || "Authorised Signatory")}</div>
    </div>
  </body></html>`;
}
