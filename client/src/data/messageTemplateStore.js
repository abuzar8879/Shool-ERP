/**
 * Shared frontend store for Communication -> Message Templates (`ps_message_templates_v1`).
 * Provides reusable starter templates, shared dynamic variable registry, and channel-specific
 * formats consumed by Send Notification, Automated Notifications, Circulars, and Notice Board.
 */

import { getAutomationRules } from "./notificationAutomationStore.js";

const STORAGE_KEY = "ps_message_templates_v1";

export const TEMPLATE_MODULES = [
  "General Communication",
  "Admissions",
  "Student Attendance",
  "Leave Management",
  "Fee Management",
  "Academics",
  "Learning Management",
  "Examination",
  "Certificates",
  "Circulars",
  "Notice Board",
];

export const TEMPLATE_LANGUAGES = ["English", "Hindi", "Marathi"];

export const TEMPLATE_VARIABLE_GROUPS = {
  General: ["{SchoolName}", "{BranchName}", "{AcademicYear}", "{Date}", "{Time}"],
  Student: ["{StudentName}", "{AdmissionNo}", "{RollNo}", "{Class}", "{Section}", "{ParentName}"],
  Teacher: ["{TeacherName}", "{Subject}", "{Period}"],
  Attendance: ["{AttendanceDate}", "{AttendanceStatus}", "{AttendancePercentage}", "{EntryTime}", "{ExitTime}"],
  Fee: ["{DueAmount}", "{PaidAmount}", "{DueDate}", "{ReceiptNumber}", "{OutstandingAmount}"],
  Academic: ["{AssignmentTitle}", "{QuizTitle}", "{SubmissionDeadline}", "{ExamName}", "{ResultDate}"],
  Other: ["{CircularTitle}", "{NoticeTitle}", "{CertificateType}", "{LeaveFrom}", "{LeaveTo}", "{LeaveStatus}"],
};

export const ALL_TEMPLATE_VARIABLES = Object.values(TEMPLATE_VARIABLE_GROUPS).flat();

export const SAMPLE_PREVIEW_VARS = {
  "{SchoolName}": "Greenwood Public School",
  "{BranchName}": "Main Campus",
  "{AcademicYear}": "2026-2027",
  "{Date}": new Date().toLocaleDateString("en-IN"),
  "{Time}": "09:30 AM",
  "{StudentName}": "Aarav Sharma",
  "{AdmissionNo}": "ADM-001",
  "{RollNo}": "01",
  "{Class}": "Class 1",
  "{Section}": "A",
  "{ParentName}": "Rajesh Sharma",
  "{TeacherName}": "Priya Shah",
  "{Subject}": "Mathematics",
  "{Period}": "Period 2",
  "{AttendanceDate}": new Date().toLocaleDateString("en-IN"),
  "{AttendanceStatus}": "Absent",
  "{AttendancePercentage}": "68%",
  "{EntryTime}": "08:05 AM",
  "{ExitTime}": "02:30 PM",
  "{DueAmount}": "₹12,500",
  "{PaidAmount}": "₹12,500",
  "{DueDate}": "15-01-2027",
  "{ReceiptNumber}": "RCPT-2026-101",
  "{OutstandingAmount}": "₹5,000",
  "{AssignmentTitle}": "Fractions Worksheet",
  "{QuizTitle}": "Unit 1 Maths Quiz",
  "{SubmissionDeadline}": "10-01-2027",
  "{ExamName}": "Mid-Term Exam",
  "{ResultDate}": "20-02-2027",
  "{CircularTitle}": "Annual Sports Day Circular",
  "{NoticeTitle}": "Winter Vacation Notice",
  "{CertificateType}": "Bonafide Certificate",
  "{LeaveFrom}": "05-01-2027",
  "{LeaveTo}": "07-01-2027",
  "{LeaveStatus}": "Approved",
};

function makeDefault(code, name, module, eventKey, body, subject = name) {
  return {
    id: `tpl-sys-${code.toLowerCase()}`,
    code,
    name,
    module,
    eventKey,
    language: "English",
    status: "Active",
    isSystemDefault: true,
    version: 1,
    channels: {
      SMS: { enabled: true, body, dltTemplateId: "" },
      WHATSAPP: { enabled: true, templateName: name.toLowerCase().replace(/[^a-z0-9]+/g, "_"), header: "", body, footer: "{SchoolName}", providerRef: "" },
      EMAIL: { enabled: true, subject, header: "{SchoolName}", body, footer: "Regards, Administration", signature: "{SchoolName}" },
      IN_APP: { enabled: true, title: subject, body, priority: "Normal", destination: "" },
    },
    createdBy: "System",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

const SYSTEM_DEFAULTS = [
  makeDefault("TMP-0001", "Admission Successful", "Admissions", "ADMISSION_CONFIRMED", "Dear {ParentName}, admission of {StudentName} is confirmed in {Class}-{Section}. Admission No: {AdmissionNo}.", "Admission Confirmed — {AdmissionNo}"),
  makeDefault("TMP-0002", "Document Rejected", "Admissions", "DOCUMENT_REJECTED", "Dear {ParentName}, a document for {StudentName} requires re-upload. Please check the Parent Portal.", "Document Re-upload Required"),
  makeDefault("TMP-0003", "Admission Test Scheduled", "Admissions", "ADMISSION_TEST_SCHEDULED", "Dear {ParentName}, admission test for {StudentName} is scheduled on {Date} at {Time}.", "Admission Test — {Date}"),
  makeDefault("TMP-0004", "Student Absent", "Student Attendance", "STUDENT_ABSENT", "Dear {ParentName}, your child {StudentName} ({Class}-{Section}) was marked ABSENT on {AttendanceDate}.", "Absence Alert — {StudentName}"),
  makeDefault("TMP-0005", "Student Late", "Student Attendance", "STUDENT_LATE", "Dear {ParentName}, {StudentName} ({Class}-{Section}) arrived late on {AttendanceDate}.", "Late Arrival — {StudentName}"),
  makeDefault("TMP-0006", "Leave Approved", "Leave Management", "LEAVE_APPROVED", "Dear {ParentName}, leave for {StudentName} from {LeaveFrom} to {LeaveTo} is Approved.", "Leave Approved — {StudentName}"),
  makeDefault("TMP-0007", "Leave Rejected", "Leave Management", "LEAVE_REJECTED", "Dear {ParentName}, leave for {StudentName} from {LeaveFrom} to {LeaveTo} could not be approved.", "Leave Update — {StudentName}"),
  makeDefault("TMP-0008", "Fee Payment Reminder", "Fee Management", "PAYMENT_REMINDER", "Dear {ParentName}, fee of {DueAmount} for {StudentName} is due on {DueDate}. Kindly pay on time.", "Fee Reminder — {StudentName}"),
  makeDefault("TMP-0009", "Fee Payment Successful", "Fee Management", "FEE_PAID", "Dear {ParentName}, payment of {PaidAmount} for {StudentName} is received. Receipt: {ReceiptNumber}.", "Fee Receipt — {ReceiptNumber}"),
  makeDefault("TMP-0010", "Assignment Published", "Academics", "ASSIGNMENT_PUBLISHED", "New {Subject} assignment \"{AssignmentTitle}\" has been published for {Class}-{Section}. Due: {SubmissionDeadline}.", "New Assignment: {AssignmentTitle}"),
  makeDefault("TMP-0011", "Quiz Published", "Academics", "QUIZ_PUBLISHED", "New {Subject} quiz \"{QuizTitle}\" is now open for {Class}-{Section}. Deadline: {SubmissionDeadline}.", "New Quiz: {QuizTitle}"),
  makeDefault("TMP-0012", "Result Published", "Examination", "EXAM_RESULT_PUBLISHED", "Dear {ParentName}, results for {ExamName} ({StudentName}) are now published on {ResultDate}.", "Result Published: {ExamName}"),
  makeDefault("TMP-0013", "Circular Published", "Circulars", "CIRCULAR_PUBLISHED", "Dear {ParentName}, a new circular \"{CircularTitle}\" has been published by {SchoolName}.", "New Circular: {CircularTitle}"),
  makeDefault("TMP-0014", "School Holiday", "Notice Board", "NOTICE_PUBLISHED", "Dear {ParentName}, {SchoolName} will remain closed on {Date}. Notice: {NoticeTitle}.", "Holiday Notice — {Date}"),
  makeDefault("TMP-0015", "Teacher Substitution", "Academics", "SUBSTITUTION_ASSIGNED", "Dear {TeacherName}, you are assigned to substitute {Subject} for {Class}-{Section} ({Period}) on {Date}.", "Substitution Assigned — {Date}"),
];

const listeners = new Set();

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = { templates: SYSTEM_DEFAULTS };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return { templates: Array.isArray(parsed?.templates) ? parsed.templates : SYSTEM_DEFAULTS };
  } catch {
    return { templates: SYSTEM_DEFAULTS };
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

export function subscribeMessageTemplateStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getAllTemplates() {
  return [...state.templates].sort((a, b) => new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime());
}

export function getActiveTemplatesForDropdown() {
  return getAllTemplates()
    .filter((t) => t.status === "Active")
    .map((t) => ({
      id: t.id,
      code: t.code,
      name: t.name,
      category: t.module,
      subject: t.channels?.EMAIL?.subject || t.channels?.IN_APP?.title || t.name,
      message: t.channels?.SMS?.body || t.channels?.IN_APP?.body || t.channels?.WHATSAPP?.body || t.channels?.EMAIL?.body || "",
      raw: t,
    }));
}

export function getLinkedAutomationRules(templateId) {
  return getAutomationRules().filter((r) => r.templateId === templateId);
}

export function generateTemplateCode() {
  let max = 0;
  state.templates.forEach((t) => {
    const m = String(t.code || "").match(/^TMP-(\d+)$/);
    if (m) max = Math.max(max, Number(m[1]));
  });
  return `TMP-${String(max + 1).padStart(4, "0")}`;
}

export function findUnsupportedTemplateVars(text) {
  const valid = new Set(ALL_TEMPLATE_VARIABLES);
  const found = String(text || "").match(/\{[A-Za-z0-9_]+\}/g) || [];
  return Array.from(new Set(found.filter((tok) => !valid.has(tok))));
}

export function resolveTemplateText(text, customVars = {}) {
  const merged = { ...SAMPLE_PREVIEW_VARS, ...customVars };
  return String(text || "").replace(/\{[A-Za-z0-9_]+\}/g, (tok) => (merged[tok] !== undefined ? merged[tok] : tok));
}

export function saveTemplate(data = {}, user = {}) {
  const name = String(data.name || "").trim();
  const code = String(data.code || generateTemplateCode()).trim().toUpperCase();
  if (!name) throw new Error("Template Name is required.");
  if (!code) throw new Error("Template Code is required.");

  const dup = state.templates.find(
    (t) => t.id !== data.id && (String(t.code).toUpperCase() === code || String(t.name).toLowerCase() === name.toLowerCase())
  );
  if (dup) throw new Error("A template with this name or code already exists.");

  const enabledChannels = Object.entries(data.channels || {}).filter(([, c]) => c?.enabled);
  if (!enabledChannels.length) throw new Error("Select at least one communication channel.");
  for (const [key, cfg] of enabledChannels) {
    if (!String(cfg.body || "").trim()) throw new Error(`Message body is required for ${key}.`);
    if (key === "EMAIL" && !String(cfg.subject || "").trim()) throw new Error("Email subject is required.");
    const bad = findUnsupportedTemplateVars(`${cfg.subject || ""} ${cfg.body || ""} ${cfg.title || ""}`);
    if (bad.length) throw new Error(`Unsupported variable(s) in ${key}: ${bad.join(", ")}`);
  }

  const now = new Date().toISOString();
  const prev = data.id ? state.templates.find((t) => t.id === data.id) : null;
  const saved = {
    ...prev,
    ...data,
    id: data.id || uid("tpl"),
    code,
    name,
    version: prev ? (prev.version || 1) + 1 : 1,
    createdBy: prev?.createdBy || user?.name || user?.username || "School Admin",
    createdAt: prev?.createdAt || now,
    updatedAt: now,
  };
  state = {
    templates: prev ? state.templates.map((t) => (t.id === saved.id ? saved : t)) : [saved, ...state.templates],
  };
  persist();
  notify();
  return saved;
}

export function duplicateTemplate(id) {
  const src = state.templates.find((t) => t.id === id);
  if (!src) return null;
  return saveTemplate({
    ...JSON.parse(JSON.stringify(src)),
    id: undefined,
    isSystemDefault: false,
    code: generateTemplateCode(),
    name: `${src.name} (Copy)`,
    status: "Inactive",
  });
}

export function setTemplateStatus(id, status) {
  state = {
    templates: state.templates.map((t) => (t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t)),
  };
  persist();
  notify();
}

export function restoreDefaultTemplate(id) {
  const def = SYSTEM_DEFAULTS.find((d) => d.id === id);
  if (!def) throw new Error("Default template definition not found.");
  state = {
    templates: state.templates.map((t) => (t.id === id ? { ...JSON.parse(JSON.stringify(def)), updatedAt: new Date().toISOString() } : t)),
  };
  persist();
  notify();
}

export function deleteTemplate(id) {
  const linked = getLinkedAutomationRules(id);
  if (linked.length > 0) {
    throw new Error(`Cannot delete: linked to ${linked.length} automation rule(s).`);
  }
  state = { templates: state.templates.filter((t) => t.id !== id) };
  persist();
  notify();
}
