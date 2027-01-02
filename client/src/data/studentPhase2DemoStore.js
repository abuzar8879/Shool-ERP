/**
 * Student Login – Phase 2: Certificates & Communication (FRONTEND UI ONLY demo store).
 * Reuses existing Admin Login reference constants:
 *  - CERTIFICATE_TYPES from certificateTemplateStore.js
 *  - CIRCULAR_CATEGORIES from circularStore.js
 *  - NOTICE_CATEGORIES, NOTICE_PRIORITIES from noticeBoardStore.js
 *  - COMM_CATEGORIES from communicationStore.js
 *
 * No backend, API, database, real certificate issuance, real messaging, or SMS/Email/WhatsApp.
 */

import { CERTIFICATE_TYPES } from "./certificateTemplateStore.js";

const KEYS = {
  certRequests: "ps_student_cert_requests_v1",
  demoNotifs: "ps_student_demo_notifs_v1",
  demoCircularRead: "ps_student_demo_circular_read_v1",
  teacherMessages: "ps_student_teacher_messages_v1",
};
const CHANGE_EVENT = "ps:student-phase2-change";

export const PHASE2_CERTIFICATE_TYPES = CERTIFICATE_TYPES;

export const CERTIFICATE_PURPOSE_OPTIONS = [
  "Scholarship Application",
  "Bank Account Opening",
  "Passport Application",
  "Railway Concession",
  "Bus Pass",
  "Government Scheme",
  "Educational Loan",
  "Admission Purpose",
  "Address Proof",
  "Official Documentation",
  "Other",
];

export const PHASE2_DEFAULT_STUDENT = Object.freeze({
  studentName: "Rahul Sharma",
  admissionNo: "ADM-2026-005",
  academicYear: "2026–27",
  className: "5",
  section: "A",
  schoolName: "Greenwood Public School",
  branchName: "Main Campus",
});

export function resolvePhase2Student(selectedApp = null, studentSession = null) {
  return {
    studentName: selectedApp?.applicantName || studentSession?.fullName || PHASE2_DEFAULT_STUDENT.studentName,
    admissionNo: selectedApp?.applicationNo || selectedApp?.admissionNo || PHASE2_DEFAULT_STUDENT.admissionNo,
    academicYear: selectedApp?.academicYear || PHASE2_DEFAULT_STUDENT.academicYear,
    className: selectedApp?.className || PHASE2_DEFAULT_STUDENT.className,
    section: selectedApp?.section || PHASE2_DEFAULT_STUDENT.section,
    schoolName: PHASE2_DEFAULT_STUDENT.schoolName,
    branchName: PHASE2_DEFAULT_STUDENT.branchName,
    isFallbackDemo: !(selectedApp?.applicantName || studentSession?.fullName),
  };
}

function readJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  }
  return value;
}

export function subscribeStudentPhase2(callback) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

// ---------------------------------------------------------------------------
// Certificate Requests (Demo Only)
// ---------------------------------------------------------------------------

const INITIAL_CERT_REQUESTS = [
  {
    id: "REQ-2026-101",
    certificateType: "BONAFIDE",
    certificateLabel: "Bonafide Certificate",
    studentName: "Rahul Sharma",
    admissionNo: "ADM-2026-005",
    academicYear: "2026–27",
    className: "5",
    section: "A",
    purpose: "Scholarship Application",
    requiredDate: "2027-01-12",
    submittedDate: "2027-01-02",
    remarks: "Needed for state merit scholarship verification.",
    status: "Under Review",
  },
  {
    id: "REQ-2026-098",
    certificateType: "CHARACTER",
    certificateLabel: "Character Certificate",
    studentName: "Rahul Sharma",
    admissionNo: "ADM-2026-005",
    academicYear: "2026–27",
    className: "5",
    section: "A",
    purpose: "Official Documentation",
    requiredDate: "2026-12-20",
    submittedDate: "2026-12-10",
    remarks: "Requested copy for external olympiad form.",
    status: "Issued",
  },
];

export function getDemoCertRequests() {
  const list = readJson(KEYS.certRequests, null);
  return Array.isArray(list) ? list : INITIAL_CERT_REQUESTS;
}

export function addDemoCertRequest(payload) {
  const list = getDemoCertRequests();
  const nextNum = 102 + Math.max(0, list.length - INITIAL_CERT_REQUESTS.length);
  const typeObj = CERTIFICATE_TYPES.find((t) => t.value === payload.certificateType);
  const record = {
    id: `REQ-2027-${nextNum}`,
    certificateType: payload.certificateType,
    certificateLabel: typeObj?.label || payload.certificateType,
    studentName: payload.studentName,
    admissionNo: payload.admissionNo,
    academicYear: payload.academicYear,
    className: payload.className,
    section: payload.section,
    purpose: payload.purpose,
    requiredDate: payload.requiredDate,
    submittedDate: new Date().toISOString().slice(0, 10),
    remarks: payload.remarks || "",
    status: "Pending Review",
  };
  return writeJson(KEYS.certRequests, [record, ...list]);
}

// ---------------------------------------------------------------------------
// Issued Demo Certificates (Sample Preview Only)
// ---------------------------------------------------------------------------

export const DEMO_ISSUED_CERTIFICATES = Object.freeze([
  {
    id: "cert-demo-1",
    certificateName: "Student Bonafide Certificate",
    certificateType: "BONAFIDE",
    certificateLabel: "Bonafide Certificate",
    certificateNo: "BON/2026-27/0142",
    issueDate: "2026-11-18",
    academicYear: "2026–27",
    purpose: "Bus Pass",
    signatory: "Principal",
    status: "Issued",
    body: "This is to certify that {{student_name}}, bearing Admission Number {{admission_number}}, is a bonafide student of {{school_name}}, {{branch_name}}, studying in Class {{class}}, Section {{section}} during the academic year {{academic_year}}.\n\nThis sample certificate is issued on request for {{purpose}}.",
  },
  {
    id: "cert-demo-2",
    certificateName: "Character & Conduct Certificate",
    certificateType: "CHARACTER",
    certificateLabel: "Character Certificate",
    certificateNo: "CHR/2026-27/0089",
    issueDate: "2026-12-16",
    academicYear: "2026–27",
    purpose: "Official Documentation",
    signatory: "Principal",
    status: "Issued",
    body: "This is to certify that {{student_name}} (Admission No. {{admission_number}}), a student of Class {{class}}, Section {{section}} in {{academic_year}}, has maintained good moral character and satisfactory conduct during their stay at {{school_name}}.\n\nThis sample preview is displayed for demonstration purposes only.",
  },
  {
    id: "cert-demo-3",
    certificateName: "Transfer Certificate (Draft Sample)",
    certificateType: "TRANSFER",
    certificateLabel: "Transfer Certificate",
    certificateNo: "TC/2026-27/PENDING",
    issueDate: "2026-12-28",
    academicYear: "2026–27",
    purpose: "Admission Purpose",
    signatory: "Authorised School Official",
    status: "Under Review",
    body: "Sample Transfer Certificate preview for {{student_name}} (Admission No. {{admission_number}}), Class {{class}}, Section {{section}}, Academic Year {{academic_year}}.\n\nNo official Transfer Certificate has been issued by the school office.",
  },
]);

// ---------------------------------------------------------------------------
// Demo Notifications (Used when live linked store has no records)
// ---------------------------------------------------------------------------

export const INITIAL_DEMO_NOTIFICATIONS = [
  {
    id: "demo-notif-1",
    subject: "Examination schedule updated",
    message: "Your examination schedule has been updated for the upcoming Second Unit Test. Please check the revised timetable under Circulars.",
    category: "Examination",
    priority: "Important",
    senderName: "Examination Cell",
    sentAt: "2027-01-02T09:15:00",
    isUnread: true,
    isDemo: true,
  },
  {
    id: "demo-notif-2",
    subject: "New circular published by the school",
    message: "New circular published by the school regarding Annual Day Celebration rehearsals and costume guidelines for Class 5 students.",
    category: "Event",
    priority: "Normal",
    senderName: "School Office",
    sentAt: "2027-01-01T15:30:00",
    isUnread: true,
    isDemo: true,
  },
  {
    id: "demo-notif-3",
    subject: "Certificate request under review",
    message: "Your certificate request (REQ-2026-101 · Bonafide Certificate) is under review by the administration desk.",
    category: "General",
    priority: "Normal",
    senderName: "Administration",
    sentAt: "2027-01-02T08:05:00",
    isUnread: true,
    isDemo: true,
  },
  {
    id: "demo-notif-4",
    subject: "New homework notification",
    message: "New homework notification: Mathematics worksheet on Fractions has been posted for Class 5-A. Submission due Monday.",
    category: "Academic",
    priority: "Normal",
    senderName: "Mrs. Kavita Deshmukh",
    sentAt: "2026-12-30T14:20:00",
    isUnread: false,
    isDemo: true,
  },
  {
    id: "demo-notif-5",
    subject: "School holiday announcement",
    message: "School holiday announcement: The school will remain closed on 14 January 2027 on account of Makar Sankranti.",
    category: "Holiday",
    priority: "Important",
    senderName: "Principal's Office",
    sentAt: "2026-12-28T11:00:00",
    isUnread: false,
    isDemo: true,
  },
];

export function getDemoStudentNotifications() {
  const list = readJson(KEYS.demoNotifs, null);
  return Array.isArray(list) ? list : INITIAL_DEMO_NOTIFICATIONS;
}

export function setDemoStudentNotifRead(id, isRead) {
  const next = getDemoStudentNotifications().map((n) =>
    n.id === id ? { ...n, isUnread: !isRead } : n
  );
  return writeJson(KEYS.demoNotifs, next);
}

export function markAllDemoStudentNotifsRead() {
  const next = getDemoStudentNotifications().map((n) => ({ ...n, isUnread: false }));
  return writeJson(KEYS.demoNotifs, next);
}

// ---------------------------------------------------------------------------
// Demo Circulars (Used when live circular store has no records)
// ---------------------------------------------------------------------------

export const DEMO_CIRCULARS = Object.freeze([
  {
    id: "demo-circ-1",
    circularNo: "CIR-2026-27-041",
    title: "School Holiday Announcement – Makar Sankranti",
    category: "Holiday",
    academicYear: "2026–27",
    publishAt: "2026-12-28T10:30:00",
    targetAudience: "Entire School",
    status: "Published",
    requireAcknowledgement: false,
    description:
      "Parents and students are informed that Greenwood Public School will remain closed on Thursday, 14 January 2027 on the occasion of Makar Sankranti.\n\nRegular classes and transport routes will resume as per normal timings on Friday, 15 January 2027.",
    attachments: [{ name: "Holiday_Notice_Jan2027.pdf", size: "128 KB", type: "PDF (Demo)" }],
    isDemo: true,
  },
  {
    id: "demo-circ-2",
    circularNo: "CIR-2026-27-042",
    title: "Second Unit Test – Examination Instructions",
    category: "Examination",
    academicYear: "2026–27",
    publishAt: "2027-01-02T09:00:00",
    targetAudience: "Selected Classes (Class 5–8)",
    status: "Published",
    requireAcknowledgement: true,
    description:
      "The Second Unit Test will be conducted from 18 January to 23 January 2027.\n\nStudents must carry their school ID card and required stationery. Reporting time during examination days is 07:45 AM sharp. Detailed subject-wise seating plans will be shared in class.",
    attachments: [{ name: "UnitTest_2_Instructions_Demo.pdf", size: "245 KB", type: "PDF (Demo)" }],
    isDemo: true,
  },
  {
    id: "demo-circ-3",
    circularNo: "CIR-2026-27-043",
    title: "Annual Day Celebration Information",
    category: "Event",
    academicYear: "2026–27",
    publishAt: "2027-01-01T14:15:00",
    targetAudience: "Entire School",
    status: "Published",
    requireAcknowledgement: false,
    description:
      "We are pleased to announce our Annual Day Celebration scheduled for Saturday, 6 February 2027 at the School Auditorium.\n\nRehearsals for cultural participants will take place during the last two periods starting next week. Costume details will be shared by class teachers.",
    attachments: [{ name: "Annual_Day_Schedule_Demo.pdf", size: "312 KB", type: "PDF (Demo)" }],
    isDemo: true,
  },
  {
    id: "demo-circ-4",
    circularNo: "CIR-2026-27-044",
    title: "Parent Teacher Meeting (PTM) Circular",
    category: "Academic",
    academicYear: "2026–27",
    publishAt: "2026-12-26T11:45:00",
    targetAudience: "Parents Only (Class 5)",
    status: "Published",
    requireAcknowledgement: true,
    description:
      "A Parent Teacher Meeting will be held on Saturday, 16 January 2027 from 09:00 AM to 12:30 PM in the respective classrooms.\n\nParents are requested to review student progress notebooks and attend during their allotted time slot.",
    attachments: [],
    isDemo: true,
  },
  {
    id: "demo-circ-5",
    circularNo: "CIR-2026-27-045",
    title: "Winter Uniform Guidelines",
    category: "General",
    academicYear: "2026–27",
    publishAt: "2026-12-18T10:00:00",
    targetAudience: "Students Only",
    status: "Published",
    requireAcknowledgement: false,
    description:
      "Due to cooler mornings, students are permitted to wear the regulation navy-blue school sweater or blazer over the regular uniform.\n\nPlease ensure all winter wear is labelled with the student's name, class, and section.",
    attachments: [{ name: "Uniform_Guidelines_Demo.jpg", size: "184 KB", type: "Image (Demo)" }],
    isDemo: true,
  },
]);

export function getDemoCircularReadMap() {
  return readJson(KEYS.demoCircularRead, {});
}

export function markDemoCircularRead(id) {
  const current = getDemoCircularReadMap();
  return writeJson(KEYS.demoCircularRead, { ...current, [id]: true });
}

// ---------------------------------------------------------------------------
// Demo Notices (Used when live notice board store has no records)
// ---------------------------------------------------------------------------

export const DEMO_NOTICES = Object.freeze([
  {
    id: "demo-notice-1",
    title: "Revised Morning Reporting Time for Unit Test Week",
    description: "During the Second Unit Test week (18–23 Jan 2027), all students from Class 5 to 8 must report by 07:45 AM. Late entries will be permitted only with a written note from parents.",
    category: "Examination",
    priority: "Urgent",
    pinned: true,
    publishAt: "2027-01-02T09:10:00",
    validUntil: "2027-01-23",
    audience: "Selected Classes",
    attachments: [{ name: "Reporting_Schedule_Demo.pdf", size: "96 KB" }],
    isDemo: true,
  },
  {
    id: "demo-notice-2",
    title: "Annual Sports & Cultural Registration Open",
    description: "Students interested in participating in track events, relay races, or Annual Day cultural groups can register their names with their class teacher before 12 January 2027.",
    category: "Event",
    priority: "Important",
    pinned: true,
    publishAt: "2027-01-01T12:00:00",
    validUntil: "2027-01-12",
    audience: "Entire School",
    attachments: [],
    isDemo: true,
  },
  {
    id: "demo-notice-3",
    title: "Library Book Return Drive Before Term Assessment",
    description: "All borrowed library books due in December must be returned or renewed at the main library counter by Friday, 9 January 2027.",
    category: "Academic",
    priority: "Normal",
    pinned: false,
    publishAt: "2026-12-29T10:00:00",
    validUntil: "2027-01-09",
    audience: "Students Only",
    attachments: [],
    isDemo: true,
  },
  {
    id: "demo-notice-4",
    title: "Science Exhibition Project Guidelines",
    description: "Chart paper and eco-friendly working model materials are encouraged for the upcoming Class 5 Science Exhibition. Group lists are displayed outside Lab 2.",
    category: "Competition",
    priority: "Important",
    pinned: false,
    publishAt: "2026-12-27T13:30:00",
    validUntil: "2027-01-20",
    audience: "Selected Classes",
    attachments: [{ name: "Science_Exhibition_Rubric_Demo.pdf", size: "152 KB" }],
    isDemo: true,
  },
  {
    id: "demo-notice-5",
    title: "Makar Sankranti School Holiday",
    description: "The school office and all classes will remain closed on 14 January 2027 for Makar Sankranti. Wishes for a joyful festival to all families.",
    category: "Holiday",
    priority: "Normal",
    pinned: false,
    publishAt: "2026-12-28T09:00:00",
    validUntil: "2027-01-14",
    audience: "Entire School",
    attachments: [],
    isDemo: true,
  },
]);

// ---------------------------------------------------------------------------
// Demo Teacher Messages (Frontend-only inbox & conversation replies)
// ---------------------------------------------------------------------------

const INITIAL_TEACHER_MESSAGES = [
  {
    id: "tmsg-1",
    teacherName: "Mrs. Kavita Deshmukh",
    department: "Mathematics",
    subject: "Fractions Worksheet Feedback",
    dateTime: "2027-01-02T10:15:00",
    read: false,
    messages: [
      {
        id: "m-1-1",
        sender: "Mrs. Kavita Deshmukh",
        role: "teacher",
        text: "Hello Rahul, well done on completing the Fractions practice sheet! Please revise question 6 (equivalent fractions) before Monday's quiz.",
        time: "2027-01-02T10:15:00",
      },
    ],
  },
  {
    id: "tmsg-2",
    teacherName: "Mr. Rohan Kulkarni",
    department: "Science",
    subject: "Science Exhibition Group Allotment",
    dateTime: "2027-01-01T14:40:00",
    read: false,
    messages: [
      {
        id: "m-2-1",
        sender: "Mr. Rohan Kulkarni",
        role: "teacher",
        text: "Hi Rahul, you are placed in Group B for the Water Cycle model. Please bring your project outline notebook on Wednesday.",
        time: "2027-01-01T14:40:00",
      },
    ],
  },
  {
    id: "tmsg-3",
    teacherName: "Ms. Sneha Joshi",
    department: "English",
    subject: "Book Reading Log Reminder",
    dateTime: "2026-12-30T11:25:00",
    read: true,
    messages: [
      {
        id: "m-3-1",
        sender: "Ms. Sneha Joshi",
        role: "teacher",
        text: "Dear Rahul, kindly submit your December reading summary log by Friday so we can review it before the PTM.",
        time: "2026-12-30T11:25:00",
      },
      {
        id: "m-3-2",
        sender: "Rahul Sharma",
        role: "student",
        text: "Thank you Ma'am, I have written the summary and will bring my notebook on Friday.",
        time: "2026-12-30T17:05:00",
      },
    ],
  },
  {
    id: "tmsg-4",
    teacherName: "Mr. Deepak Shinde",
    department: "Physical Education",
    subject: "Sports Day Track Trial Timing",
    dateTime: "2026-12-28T09:50:00",
    read: true,
    messages: [
      {
        id: "m-4-1",
        sender: "Mr. Deepak Shinde",
        role: "teacher",
        text: "Reminder: 100m sprint practice trials for Class 5-A will be held on Tuesday morning at 08:15 AM on the main playground. Wear sports shoes.",
        time: "2026-12-28T09:50:00",
      },
    ],
  },
];

export function getTeacherMessages() {
  const list = readJson(KEYS.teacherMessages, null);
  return Array.isArray(list) && list.length ? list : INITIAL_TEACHER_MESSAGES;
}

export function markTeacherMessageRead(id, read = true) {
  const next = getTeacherMessages().map((t) => (t.id === id ? { ...t, read } : t));
  return writeJson(KEYS.teacherMessages, next);
}

export function sendDemoTeacherReply(threadId, text, studentName = "Rahul Sharma") {
  const clean = String(text || "").trim();
  if (!clean) return getTeacherMessages();
  const now = new Date().toISOString();
  const next = getTeacherMessages().map((t) =>
    t.id === threadId
      ? {
          ...t,
          read: true,
          dateTime: now,
          messages: [
            ...(t.messages || []),
            { id: `reply-${Date.now()}`, sender: studentName, role: "student", text: clean, time: now },
          ],
        }
      : t
  );
  return writeJson(KEYS.teacherMessages, next);
}

export function formatPhase2DateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(iso);
  }
}

export function formatPhase2Date(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}
