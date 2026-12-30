/**
 * Shared frontend store for Communication -> Automated Notifications (`ps_notification_automation_v1`).
 * Tracks rule configurations and deduplication keys (`processedEvents`).
 *
 * NOTE: Background scheduling when the browser is closed, external SMS/WhatsApp/Email APIs,
 * and cross-device sync require backend integration in a later phase.
 */

const STORAGE_KEY = "ps_notification_automation_v1";

export const AUTOMATION_MODULES = [
  { id: "ADMISSIONS", label: "Admissions" },
  { id: "ATTENDANCE", label: "Student Attendance" },
  { id: "LEAVE", label: "Leave Management" },
  { id: "FEES", label: "Fee Management" },
  { id: "ACADEMICS", label: "Academics" },
  { id: "LEARNING", label: "Learning Management" },
  { id: "CERTIFICATES", label: "Certificates & Documents" },
  { id: "COMMUNICATION", label: "Communication" },
  { id: "EXAMS", label: "Examination and Results" },
];

const DEFAULT_RULE_DEFS = [
  // A. Admissions
  { key: "ENQUIRY_REGISTERED", module: "ADMISSIONS", label: "Enquiry Registered", recipients: ["Parent", "School Administrator"], vars: ["{StudentName}", "{ParentName}", "{SchoolName}", "{Date}"], ready: true, defaultSubject: "Enquiry Received — {SchoolName}", defaultMessage: "Dear {ParentName}, thank you for your enquiry for {StudentName}. We will contact you shortly." },
  { key: "APPLICATION_SUBMITTED", module: "ADMISSIONS", label: "Application Submitted", recipients: ["Parent", "School Administrator"], vars: ["{StudentName}", "{ParentName}", "{SchoolName}", "{Date}"], ready: true, defaultSubject: "Application Submitted — {StudentName}", defaultMessage: "Dear {ParentName}, the application for {StudentName} has been submitted successfully." },
  { key: "REGISTRATION_SUCCESSFUL", module: "ADMISSIONS", label: "Registration Successful", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{SchoolName}", "{AcademicYear}"], ready: true, defaultSubject: "Registration Confirmed — {StudentName}", defaultMessage: "Dear {ParentName}, registration for {StudentName} for {AcademicYear} is successful." },
  { key: "DOCUMENTS_PENDING", module: "ADMISSIONS", label: "Documents Pending", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{DueDate}", "{SchoolName}"], ready: true, defaultSubject: "Documents Pending — {StudentName}", defaultMessage: "Dear {ParentName}, please upload the pending documents for {StudentName} at the earliest." },
  { key: "DOCUMENT_REJECTED", module: "ADMISSIONS", label: "Document Rejected", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{SchoolName}"], ready: true, defaultSubject: "Document Re-upload Required — {StudentName}", defaultMessage: "Dear {ParentName}, a document for {StudentName} needs to be re-uploaded. Please check the portal." },
  { key: "ADMISSION_TEST_SCHEDULED", module: "ADMISSIONS", label: "Admission Test Scheduled", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Date}", "{Time}", "{SchoolName}"], ready: true, defaultSubject: "Admission Test Scheduled — {Date}", defaultMessage: "Dear {ParentName}, the admission test for {StudentName} is scheduled on {Date} at {Time}." },
  { key: "INTERVIEW_SCHEDULED", module: "ADMISSIONS", label: "Interview Scheduled", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Date}", "{Time}", "{SchoolName}"], ready: true, defaultSubject: "Interview Scheduled — {Date}", defaultMessage: "Dear {ParentName}, the interview for {StudentName} is scheduled on {Date} at {Time}." },
  { key: "STUDENT_SELECTED", module: "ADMISSIONS", label: "Student Selected", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Class}", "{SchoolName}"], ready: true, defaultSubject: "Congratulations! {StudentName} Selected", defaultMessage: "Dear {ParentName}, {StudentName} has been selected for admission to {Class}." },
  { key: "WAITING_LIST_UPDATED", module: "ADMISSIONS", label: "Waiting List Updated", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Class}", "{SchoolName}"], ready: true, defaultSubject: "Waiting List Update — {StudentName}", defaultMessage: "Dear {ParentName}, there is an update to the waiting list status of {StudentName}." },
  { key: "ADMISSION_APPROVED", module: "ADMISSIONS", label: "Admission Approved", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Class}", "{SchoolName}"], ready: true, defaultSubject: "Admission Approved — {StudentName}", defaultMessage: "Dear {ParentName}, admission for {StudentName} ({Class}) has been approved." },
  { key: "ADMISSION_REJECTED", module: "ADMISSIONS", label: "Admission Rejected", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{SchoolName}"], ready: true, defaultSubject: "Admission Status Update — {StudentName}", defaultMessage: "Dear {ParentName}, we regret to inform you that the application for {StudentName} was not approved." },
  { key: "ADMISSION_CONFIRMED", module: "ADMISSIONS", label: "Admission Confirmed", recipients: ["Parent", "Student"], vars: ["{StudentName}", "{ParentName}", "{AdmissionNo}", "{Class}", "{Section}", "{SchoolName}"], ready: true, defaultSubject: "Admission Confirmed — {AdmissionNo}", defaultMessage: "Dear {ParentName}, admission of {StudentName} is confirmed in {Class}-{Section}. Admission No: {AdmissionNo}." },

  // B. Student Attendance
  { key: "STUDENT_ABSENT", module: "ATTENDANCE", label: "Student Absent", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Class}", "{Section}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "Absence Alert — {StudentName} ({Date})", defaultMessage: "Dear {ParentName}, your child {StudentName} ({Class}-{Section}) was marked ABSENT on {Date}." },
  { key: "STUDENT_LATE", module: "ATTENDANCE", label: "Student Late", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Class}", "{Section}", "{Date}", "{Time}"], ready: true, defaultSubject: "Late Arrival — {StudentName}", defaultMessage: "Dear {ParentName}, {StudentName} ({Class}-{Section}) arrived late on {Date}." },
  { key: "RFID_ENTRY", module: "ATTENDANCE", label: "RFID Entry Recorded", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Date}", "{Time}", "{SchoolName}"], ready: true, defaultSubject: "Campus Entry — {StudentName}", defaultMessage: "Dear {ParentName}, {StudentName} entered campus on {Date} at {Time}." },
  { key: "RFID_EXIT", module: "ATTENDANCE", label: "RFID Exit Recorded", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{Date}", "{Time}", "{SchoolName}"], ready: true, defaultSubject: "Campus Exit — {StudentName}", defaultMessage: "Dear {ParentName}, {StudentName} exited campus on {Date} at {Time}." },
  { key: "LOW_ATTENDANCE", module: "ATTENDANCE", label: "Low Attendance Alert", recipients: ["Parent", "Class Teacher"], vars: ["{StudentName}", "{ParentName}", "{Class}", "{Section}", "{AttendancePercentage}", "{SchoolName}"], ready: true, hasThreshold: true, defaultSubject: "Low Attendance Alert — {StudentName}", defaultMessage: "Dear {ParentName}, {StudentName}'s attendance is currently {AttendancePercentage}%." },

  // C. Leave Management
  { key: "LEAVE_SUBMITTED", module: "LEAVE", label: "Leave Application Submitted", recipients: ["Class Teacher", "School Administrator"], vars: ["{StudentName}", "{ParentName}", "{Class}", "{Section}", "{Date}"], ready: true, defaultSubject: "Leave Request — {StudentName}", defaultMessage: "A new leave application has been submitted for {StudentName} ({Class}-{Section})." },
  { key: "LEAVE_APPROVED", module: "LEAVE", label: "Leave Approved", recipients: ["Parent", "Student"], vars: ["{StudentName}", "{ParentName}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "Leave Approved — {StudentName}", defaultMessage: "Dear {ParentName}, the leave request for {StudentName} has been approved." },
  { key: "LEAVE_REJECTED", module: "LEAVE", label: "Leave Rejected", recipients: ["Parent", "Student"], vars: ["{StudentName}", "{ParentName}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "Leave Rejected — {StudentName}", defaultMessage: "Dear {ParentName}, the leave request for {StudentName} could not be approved." },

  // D. Fee Management
  { key: "FEE_PAID", module: "FEES", label: "Fee Payment Successful", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{PaidAmount}", "{ReceiptNumber}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "Fee Payment Received — {ReceiptNumber}", defaultMessage: "Dear {ParentName}, payment of {PaidAmount} for {StudentName} is received. Receipt: {ReceiptNumber}." },
  { key: "FEE_UPCOMING_DUE", module: "FEES", label: "Upcoming Fee Due Date", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{DueAmount}", "{DueDate}", "{SchoolName}"], ready: true, hasReminderSettings: true, defaultSubject: "Upcoming Fee Due — {DueDate}", defaultMessage: "Dear {ParentName}, fee of {DueAmount} for {StudentName} is due on {DueDate}." },
  { key: "FEE_OVERDUE", module: "FEES", label: "Fee Overdue", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{DueAmount}", "{DueDate}", "{SchoolName}"], ready: true, hasReminderSettings: true, defaultSubject: "Fee Overdue Reminder — {StudentName}", defaultMessage: "Dear {ParentName}, fee of {DueAmount} for {StudentName} was due on {DueDate}. Please pay at the earliest." },
  { key: "PAYMENT_REMINDER", module: "FEES", label: "Payment Reminder", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{DueAmount}", "{DueDate}", "{SchoolName}"], ready: true, hasReminderSettings: true, defaultSubject: "Fee Payment Reminder — {StudentName}", defaultMessage: "Dear {ParentName}, kindly arrange payment of {DueAmount} for {StudentName}." },
  { key: "FEE_RECEIPT_GENERATED", module: "FEES", label: "Fee Receipt Generated", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{ReceiptNumber}", "{PaidAmount}", "{SchoolName}"], ready: true, defaultSubject: "Fee Receipt — {ReceiptNumber}", defaultMessage: "Dear {ParentName}, receipt {ReceiptNumber} for {PaidAmount} is now available." },

  // E. Academics
  { key: "TIMETABLE_PUBLISHED", module: "ACADEMICS", label: "Timetable Published", recipients: ["Parent", "Student", "Assigned Teacher"], vars: ["{Class}", "{Section}", "{AcademicYear}", "{SchoolName}"], ready: true, defaultSubject: "Timetable Published — {Class}-{Section}", defaultMessage: "The timetable for {Class}-{Section} ({AcademicYear}) has been published." },
  { key: "TIMETABLE_UPDATED", module: "ACADEMICS", label: "Timetable Updated", recipients: ["Parent", "Student", "Assigned Teacher"], vars: ["{Class}", "{Section}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "Timetable Updated — {Class}-{Section}", defaultMessage: "The timetable for {Class}-{Section} has been updated effective {Date}." },
  { key: "SUBSTITUTION_ASSIGNED", module: "ACADEMICS", label: "Teacher Substitution Assigned", recipients: ["Assigned Teacher"], vars: ["{TeacherName}", "{Class}", "{Section}", "{Subject}", "{Date}", "{Time}"], ready: true, defaultSubject: "Substitution Assigned — {Date}", defaultMessage: "Dear {TeacherName}, you are assigned to substitute {Subject} for {Class}-{Section} on {Date} ({Time})." },
  { key: "ASSIGNMENT_PUBLISHED", module: "ACADEMICS", label: "New Assignment Published", recipients: ["Student", "Parent"], vars: ["{StudentName}", "{AssignmentTitle}", "{Subject}", "{DueDate}", "{Class}", "{Section}"], ready: true, defaultSubject: "New Assignment: {AssignmentTitle}", defaultMessage: "New {Subject} assignment \"{AssignmentTitle}\" is due on {DueDate}." },
  { key: "ASSIGNMENT_REMINDER", module: "ACADEMICS", label: "Assignment Deadline Reminder", recipients: ["Student", "Parent"], vars: ["{StudentName}", "{AssignmentTitle}", "{Subject}", "{DueDate}"], ready: true, hasReminderSettings: true, defaultSubject: "Reminder: {AssignmentTitle} Due {DueDate}", defaultMessage: "Reminder: {AssignmentTitle} ({Subject}) is due on {DueDate}." },
  { key: "ASSIGNMENT_EVALUATED", module: "ACADEMICS", label: "Assignment Evaluated", recipients: ["Student", "Parent"], vars: ["{StudentName}", "{AssignmentTitle}", "{Subject}"], ready: true, defaultSubject: "Assignment Evaluated: {AssignmentTitle}", defaultMessage: "Your submission for {AssignmentTitle} ({Subject}) has been evaluated." },
  { key: "QUIZ_PUBLISHED", module: "ACADEMICS", label: "New Quiz Published", recipients: ["Student", "Parent"], vars: ["{QuizTitle}", "{Subject}", "{DueDate}", "{Class}", "{Section}"], ready: true, defaultSubject: "New Quiz: {QuizTitle}", defaultMessage: "A new {Subject} quiz \"{QuizTitle}\" is available until {DueDate}." },
  { key: "QUIZ_REMINDER", module: "ACADEMICS", label: "Quiz Deadline Reminder", recipients: ["Student", "Parent"], vars: ["{QuizTitle}", "{Subject}", "{DueDate}"], ready: true, hasReminderSettings: true, defaultSubject: "Quiz Reminder: {QuizTitle}", defaultMessage: "Reminder: Complete quiz \"{QuizTitle}\" ({Subject}) before {DueDate}." },
  { key: "QUIZ_RESULT_RELEASED", module: "ACADEMICS", label: "Quiz Result Released", recipients: ["Student", "Parent"], vars: ["{StudentName}", "{QuizTitle}", "{Subject}"], ready: true, defaultSubject: "Quiz Result Released: {QuizTitle}", defaultMessage: "Results for {QuizTitle} ({Subject}) have been released." },

  // F. Learning Management
  { key: "MATERIAL_PUBLISHED", module: "LEARNING", label: "New Study Material Published", recipients: ["Student", "Parent"], vars: ["{Subject}", "{Class}", "{Section}", "{SchoolName}"], ready: true, defaultSubject: "New Study Material — {Subject}", defaultMessage: "New study material for {Subject} has been published for {Class}-{Section}." },
  { key: "MATERIAL_UPDATED", module: "LEARNING", label: "Learning Material Updated", recipients: ["Student"], vars: ["{Subject}", "{Class}", "{Section}", "{SchoolName}"], ready: true, defaultSubject: "Study Material Updated — {Subject}", defaultMessage: "Study material for {Subject} ({Class}-{Section}) has been updated." },

  // G. Certificates & Documents
  { key: "CERTIFICATE_GENERATED", module: "CERTIFICATES", label: "Certificate Generated", recipients: ["Parent", "Student"], vars: ["{StudentName}", "{ParentName}", "{CertificateType}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "{CertificateType} Generated", defaultMessage: "Dear {ParentName}, {CertificateType} for {StudentName} has been generated on {Date}." },
  { key: "CERTIFICATE_READY", module: "CERTIFICATES", label: "Certificate Ready for Collection", recipients: ["Parent"], vars: ["{StudentName}", "{ParentName}", "{CertificateType}", "{SchoolName}"], ready: true, defaultSubject: "{CertificateType} Ready for Collection", defaultMessage: "Dear {ParentName}, {CertificateType} for {StudentName} is ready for collection." },
  { key: "DOCUMENT_UPLOADED", module: "CERTIFICATES", label: "Document Uploaded", recipients: ["School Administrator", "Parent"], vars: ["{StudentName}", "{ParentName}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "Document Uploaded — {StudentName}", defaultMessage: "A new document was uploaded for {StudentName} on {Date}." },

  // H. Communication
  { key: "CIRCULAR_PUBLISHED", module: "COMMUNICATION", label: "New Circular Published", recipients: ["Parent", "Student", "Assigned Teacher"], vars: ["{CircularTitle}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "New Circular: {CircularTitle}", defaultMessage: "A new circular \"{CircularTitle}\" has been published by {SchoolName}." },
  { key: "CIRCULAR_ACK_REMINDER", module: "COMMUNICATION", label: "Circular Acknowledgement Reminder", recipients: ["Parent"], vars: ["{ParentName}", "{StudentName}", "{CircularTitle}", "{SchoolName}"], ready: true, hasReminderSettings: true, defaultSubject: "Reminder: Acknowledge {CircularTitle}", defaultMessage: "Dear {ParentName}, please read and acknowledge \"{CircularTitle}\"." },
  { key: "NOTICE_PUBLISHED", module: "COMMUNICATION", label: "New Notice Published", recipients: ["Parent", "Student", "Assigned Teacher"], vars: ["{NoticeTitle}", "{Date}", "{SchoolName}"], ready: true, defaultSubject: "New Notice: {NoticeTitle}", defaultMessage: "New notice posted on the Notice Board: {NoticeTitle}." },

  // I. Examination and Results (Integration Pending)
  { key: "EXAM_TIMETABLE_PUBLISHED", module: "EXAMS", label: "Examination Timetable Published", recipients: ["Parent", "Student"], vars: ["{Class}", "{Section}", "{Date}"], ready: false, defaultSubject: "Exam Timetable Published", defaultMessage: "The examination timetable has been published." },
  { key: "EXAM_REMINDER", module: "EXAMS", label: "Upcoming Examination Reminder", recipients: ["Parent", "Student"], vars: ["{Subject}", "{Date}", "{Time}"], ready: false, defaultSubject: "Upcoming Exam Reminder", defaultMessage: "Reminder for upcoming examination on {Date}." },
  { key: "EXAM_RESULT_PUBLISHED", module: "EXAMS", label: "Examination Result Published", recipients: ["Parent", "Student"], vars: ["{StudentName}", "{Class}", "{Section}"], ready: false, defaultSubject: "Examination Result Published", defaultMessage: "Examination results for {StudentName} are now published." },
  { key: "PROGRESS_CARD_AVAILABLE", module: "EXAMS", label: "Progress Card Available", recipients: ["Parent", "Student"], vars: ["{StudentName}", "{Class}", "{AcademicYear}"], ready: false, defaultSubject: "Progress Card Available", defaultMessage: "Progress card for {StudentName} is now available." },
];

function buildDefaultRules() {
  const map = {};
  DEFAULT_RULE_DEFS.forEach((def) => {
    map[def.key] = {
      key: def.key,
      module: def.module,
      label: def.label,
      integrationReady: def.ready !== false,
      enabled: false, // Disabled by default until admin configures & saves
      priority: "Normal",
      allowedRecipients: def.recipients,
      selectedRecipients: def.recipients.slice(0, 1),
      channels: { SMS: false, WHATSAPP: false, EMAIL: false, IN_APP: true },
      supportedVariables: def.vars,
      templateId: "",
      subject: def.defaultSubject,
      message: def.defaultMessage,
      triggerType: def.hasReminderSettings ? "Before Event" : "Immediately",
      triggerDays: def.hasReminderSettings ? 2 : 0,
      triggerHours: 0,
      triggerTime: "09:00",
      repeatFrequency: "Once",
      maxReminders: 3,
      thresholdPercent: def.hasThreshold ? 75 : null,
      hasThreshold: Boolean(def.hasThreshold),
      hasReminderSettings: Boolean(def.hasReminderSettings),
      triggeredTodayCount: 0,
      lastTriggeredDate: "",
    };
  });
  return map;
}

const listeners = new Set();

function readStorage() {
  const defaults = buildDefaultRules();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { rules: defaults, processedKeys: {} };
    const parsed = JSON.parse(raw);
    const merged = { ...defaults };
    if (parsed?.rules && typeof parsed.rules === "object") {
      Object.keys(parsed.rules).forEach((k) => {
        if (merged[k]) merged[k] = { ...merged[k], ...parsed.rules[k], integrationReady: merged[k].integrationReady };
      });
    }
    return { rules: merged, processedKeys: parsed?.processedKeys || {} };
  } catch {
    return { rules: defaults, processedKeys: {} };
  }
}

let state = readStorage();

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

export function subscribeAutomationStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getAutomationRules() {
  return Object.values(state.rules);
}

export function getAutomationRule(key) {
  return state.rules[key] || null;
}

export function updateAutomationRule(key, patch) {
  const cur = state.rules[key];
  if (!cur) return;
  if (!cur.integrationReady && patch.enabled) return; // Block activation for Integration Pending events
  state = {
    ...state,
    rules: { ...state.rules, [key]: { ...cur, ...patch } },
  };
  persist();
  notify();
}

export function setAllAutomationsEnabled(enabled) {
  const next = {};
  Object.keys(state.rules).forEach((k) => {
    const r = state.rules[k];
    next[k] = r.integrationReady ? { ...r, enabled: Boolean(enabled) } : r;
  });
  state = { ...state, rules: next };
  persist();
  notify();
}

export function hasProcessedEvent(refKey) {
  return Boolean(state.processedKeys[refKey]);
}

export function markEventProcessed(ruleKey, refKey) {
  const today = new Date().toISOString().slice(0, 10);
  const r = state.rules[ruleKey];
  const nextRules = r
    ? {
        ...state.rules,
        [ruleKey]: {
          ...r,
          lastTriggeredDate: today,
          triggeredTodayCount: r.lastTriggeredDate === today ? (r.triggeredTodayCount || 0) + 1 : 1,
        },
      }
    : state.rules;
  state = {
    rules: nextRules,
    processedKeys: { ...state.processedKeys, [refKey]: new Date().toISOString() },
  };
  persist();
  notify();
}

export function getAutomationSummary() {
  const list = getAutomationRules();
  const today = new Date().toISOString().slice(0, 10);
  return {
    total: list.length,
    active: list.filter((r) => r.enabled && r.integrationReady).length,
    disabled: list.filter((r) => !r.enabled || !r.integrationReady).length,
    triggeredToday: list.reduce((sum, r) => sum + (r.lastTriggeredDate === today ? r.triggeredTodayCount || 0 : 0), 0),
  };
}
