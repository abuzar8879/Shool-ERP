/**
 * Student Login – Phase 6: Academics & My Learning (FRONTEND UI ONLY demo store).
 * Reuses existing Admin Login reference structures:
 *  - timetableStore.js (P1-P5, Recess, Lunch Break, Monday-Friday)
 *  - academicCalendarStore.js (EVENT_TYPES, EVENT_COLOR_MAP)
 *  - syllabusPlanningStore.js (TOPIC_STATUSES: Not Started | In Progress | Completed)
 *
 * Existing working pages preserved untouched:
 *  - ParentAssignmentsSection.jsx
 *  - ParentQuizzesSection.jsx
 *  - StudentStudyMaterialsSection.jsx
 *  - StudentMyProgressSection.jsx
 *
 * No backend, API, database, or Admin Login modifications.
 */

const HOMEWORK_KEY = "ps_student_homework_demo_v1";
const CHANGE_EVENT = "ps:student-phase6-change";

export const PHASE6_DEFAULT_STUDENT = Object.freeze({
  studentName: "Rahul Sharma",
  admissionNo: "ADM-2026-001",
  academicYear: "2026–27",
  className: "5",
  section: "A",
  rollNo: "12",
});

export function resolvePhase6Student(selectedApp = null, studentSession = null) {
  return {
    studentName: selectedApp?.applicantName || studentSession?.fullName || PHASE6_DEFAULT_STUDENT.studentName,
    admissionNo: selectedApp?.applicationNo || selectedApp?.admissionNo || PHASE6_DEFAULT_STUDENT.admissionNo,
    academicYear: selectedApp?.academicYear || PHASE6_DEFAULT_STUDENT.academicYear,
    className: selectedApp?.className || PHASE6_DEFAULT_STUDENT.className,
    section: selectedApp?.section || PHASE6_DEFAULT_STUDENT.section,
    rollNo: PHASE6_DEFAULT_STUDENT.rollNo,
  };
}

export const PHASE6_SUBJECTS = Object.freeze([
  { id: "math", name: "Mathematics", teacher: "Mrs. Kavita Deshmukh", color: "#2563eb", bg: "#eff6ff", room: "Room 204" },
  { id: "sci", name: "Science", teacher: "Mr. Rohan Kulkarni", color: "#15803d", bg: "#f0fdf4", room: "Lab 2 / Room 204" },
  { id: "eng", name: "English", teacher: "Ms. Sneha Joshi", color: "#7c3aed", bg: "#f5f3ff", room: "Room 204" },
  { id: "sst", name: "Social Studies", teacher: "Mr. Rajesh Pawar", color: "#d97706", bg: "#fffbeb", room: "Room 204" },
  { id: "hin", name: "Hindi", teacher: "Mrs. Meena Gupta", color: "#be123c", bg: "#fff1f2", room: "Room 204" },
  { id: "cs", name: "Computer Science", teacher: "Mr. Arjun Nair", color: "#0891b2", bg: "#ecfeff", room: "Computer Lab 1" },
]);

export const SUBJECT_BY_ID = Object.fromEntries(PHASE6_SUBJECTS.map((s) => [s.id, s]));

// ---------------------------------------------------------------------------
// Class Timetable (Mirrors Admin timetableStore.js period structure)
// ---------------------------------------------------------------------------

export const TIMETABLE_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export const TIMETABLE_PERIODS = Object.freeze([
  { id: "P1", name: "Period 1", type: "Lecture", startTime: "08:00", endTime: "08:45" },
  { id: "P2", name: "Period 2", type: "Lecture", startTime: "08:45", endTime: "09:30" },
  { id: "B1", name: "Recess", type: "Short Break", startTime: "09:30", endTime: "09:45" },
  { id: "P3", name: "Period 3", type: "Lecture", startTime: "09:45", endTime: "10:30" },
  { id: "P4", name: "Period 4", type: "Lecture", startTime: "10:30", endTime: "11:15" },
  { id: "B2", name: "Lunch", type: "Lunch Break", startTime: "11:15", endTime: "11:45" },
  { id: "P5", name: "Period 5", type: "Lecture", startTime: "11:45", endTime: "12:30" },
]);

export const TIMETABLE_SCHEDULE = Object.freeze({
  Monday:    { P1: "eng", P2: "math", P3: "sci", P4: "hin", P5: "cs" },
  Tuesday:   { P1: "math", P2: "eng", P3: "cs", P4: "sci", P5: "sst" },
  Wednesday: { P1: "sci", P2: "math", P3: "eng", P4: "sst", P5: "hin" },
  Thursday:  { P1: "math", P2: "hin", P3: "sst", P4: "eng", P5: "sci" },
  Friday:    { P1: "eng", P2: "cs", P3: "math", P4: "hin", P5: "sci" },
});

export function formatTime12h(hhmm) {
  if (!hhmm) return "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

// ---------------------------------------------------------------------------
// Academic Calendar Demo Events (Mirrors Admin EVENT_TYPES)
// ---------------------------------------------------------------------------

export const DEMO_CALENDAR_EVENTS = Object.freeze([
  { id: "ac-1", title: "Winter Term Resumes", date: "2027-01-02", endDate: "2027-01-02", type: "Academic Activity", description: "Regular classes resume for Term 2 after winter break." },
  { id: "ac-2", title: "Library Book Return Drive", date: "2027-01-09", endDate: "2027-01-09", type: "Academic Activity", description: "Last date to return or renew December library books." },
  { id: "ac-3", title: "Sports Day Trials", date: "2027-01-12", endDate: "2027-01-12", type: "School Event", description: "Track and relay practice trials for Class 5 students." },
  { id: "ac-4", title: "Makar Sankranti Holiday", date: "2027-01-14", endDate: "2027-01-14", type: "Festival", description: "School remains closed for Makar Sankranti festival." },
  { id: "ac-5", title: "Parent Teacher Meeting (PTM)", date: "2027-01-16", endDate: "2027-01-16", type: "Academic Activity", description: "Term 2 progress discussion from 09:00 AM to 12:30 PM." },
  { id: "ac-6", title: "Second Unit Test Begins", date: "2027-01-18", endDate: "2027-01-23", type: "Examination", description: "Subject-wise written unit assessments for Class 5-A." },
  { id: "ac-7", title: "Republic Day Celebration", date: "2027-01-26", endDate: "2027-01-26", type: "Public Holiday", description: "Morning flag hoisting ceremony followed by holiday." },
  { id: "ac-8", title: "Science Exhibition", date: "2027-01-29", endDate: "2027-01-29", type: "School Event", description: "Eco-friendly working model exhibition in Lab 2." },
  { id: "ac-9", title: "Annual Day Celebration", date: "2027-02-06", endDate: "2027-02-06", type: "School Event", description: "Annual cultural program at the School Auditorium." },
  { id: "ac-10", title: "Winter Vacation End", date: "2027-01-01", endDate: "2027-01-01", type: "Vacation", description: "New Year holiday — final day of winter vacation." },
]);

// ---------------------------------------------------------------------------
// Syllabus & Progress (Mirrors Admin TOPIC_STATUSES)
// ---------------------------------------------------------------------------

export const DEMO_SYLLABUS = Object.freeze([
  {
    subjectId: "math",
    chapters: [
      { no: 1, name: "Large Numbers", topics: "Place value, rounding, Roman numerals", status: "Completed", date: "2026-07-18" },
      { no: 2, name: "Operations & Factors", topics: "Multiplication, division, LCM, HCF", status: "Completed", date: "2026-08-29" },
      { no: 3, name: "Fractions", topics: "Equivalent fractions, addition, subtraction", status: "Completed", date: "2026-10-12" },
      { no: 4, name: "Decimals", topics: "Tenths, hundredths, conversions", status: "In Progress", date: "" },
      { no: 5, name: "Geometry Basics", topics: "Angles, triangles, perimeter & area", status: "Not Started", date: "" },
    ],
  },
  {
    subjectId: "sci",
    chapters: [
      { no: 1, name: "Plant Reproduction", topics: "Seeds, germination, dispersal", status: "Completed", date: "2026-07-22" },
      { no: 2, name: "Human Body Systems", topics: "Skeletal, muscular, nervous system", status: "Completed", date: "2026-09-14" },
      { no: 3, name: "States of Matter", topics: "Solids, liquids, gases, changes", status: "Completed", date: "2026-11-05" },
      { no: 4, name: "Force, Work & Energy", topics: "Simple machines, renewable energy", status: "In Progress", date: "" },
    ],
  },
  {
    subjectId: "eng",
    chapters: [
      { no: 1, name: "Nouns & Pronouns", topics: "Types of nouns, usage in sentences", status: "Completed", date: "2026-07-15" },
      { no: 2, name: "Tenses & Verbs", topics: "Present, past, future simple tenses", status: "Completed", date: "2026-09-08" },
      { no: 3, name: "Comprehension & Stories", topics: "Reading skills, vocabulary", status: "Completed", date: "2026-11-18" },
      { no: 4, name: "Essay & Letter Writing", topics: "Formal and informal writing format", status: "In Progress", date: "" },
    ],
  },
  {
    subjectId: "sst",
    chapters: [
      { no: 1, name: "Globes & Maps", topics: "Latitudes, longitudes, map symbols", status: "Completed", date: "2026-08-04" },
      { no: 2, name: "Weather & Climate", topics: "Climate zones, seasons", status: "Completed", date: "2026-10-03" },
      { no: 3, name: "Indian Heritage", topics: "Monuments, festivals, traditions", status: "In Progress", date: "" },
      { no: 4, name: "Freedom Movement", topics: "Key leaders and events", status: "Not Started", date: "" },
    ],
  },
  {
    subjectId: "hin",
    chapters: [
      { no: 1, name: "भाषा और व्याकरण", topics: "वर्णमाला, संज्ञा, सर्वनाम", status: "Completed", date: "2026-08-10" },
      { no: 2, name: "कविता संग्रह", topics: "पठन, भावार्थ एवं शब्दार्थ", status: "Completed", date: "2026-10-20" },
      { no: 3, name: "पत्र और निबंध लेखन", topics: "रचनात्मक लेखन अभ्यास", status: "In Progress", date: "" },
    ],
  },
  {
    subjectId: "cs",
    chapters: [
      { no: 1, name: "Computer Fundamentals", topics: "Hardware, software, memory", status: "Completed", date: "2026-07-28" },
      { no: 2, name: "Word Processing", topics: "Formatting, tables, page layout", status: "Completed", date: "2026-09-25" },
      { no: 3, name: "Scratch Programming", topics: "Sprites, loops, simple animations", status: "Completed", date: "2026-12-08" },
      { no: 4, name: "Internet Safety", topics: "Responsible browsing & passwords", status: "Not Started", date: "" },
    ],
  },
]);

export function computeSyllabusStats() {
  let totalChapters = 0;
  let completedChapters = 0;
  let inProgressChapters = 0;
  let pendingChapters = 0;

  const bySubject = DEMO_SYLLABUS.map((item) => {
    const subj = SUBJECT_BY_ID[item.subjectId];
    const total = item.chapters.length;
    const completed = item.chapters.filter((c) => c.status === "Completed").length;
    const inProgress = item.chapters.filter((c) => c.status === "In Progress").length;
    const pending = total - completed;
    totalChapters += total;
    completedChapters += completed;
    inProgressChapters += inProgress;
    pendingChapters += pending;
    return {
      subjectId: item.subjectId,
      subjectName: subj?.name || item.subjectId,
      teacher: subj?.teacher || "",
      color: subj?.color || "#2563eb",
      bg: subj?.bg || "#eff6ff",
      total,
      completed,
      inProgress,
      pending,
      pct: total > 0 ? Math.round((completed / total) * 100) : 0,
      chapters: item.chapters,
    };
  });

  const overallPct = totalChapters > 0 ? Math.round((completedChapters / totalChapters) * 100) : 0;
  return {
    totalSubjects: DEMO_SYLLABUS.length,
    totalChapters,
    completedChapters,
    inProgressChapters,
    pendingChapters,
    overallPct,
    bySubject,
  };
}

// ---------------------------------------------------------------------------
// Homework (Frontend Demo Submission State)
// ---------------------------------------------------------------------------

const INITIAL_HOMEWORK = [
  {
    id: "hw-1",
    title: "Fractions Practice Worksheet",
    subjectId: "math",
    assignedDate: "2026-12-30",
    dueDate: "2027-01-05",
    description: "Solve questions 1 to 10 from Chapter 3 (Equivalent Fractions) in your homework notebook.",
    attachments: [{ name: "Fractions_Worksheet_Ch3.pdf", size: "184 KB" }],
    status: "Pending",
    submission: null,
    remarks: "",
  },
  {
    id: "hw-2",
    title: "Water Cycle Diagram & Labelling",
    subjectId: "sci",
    assignedDate: "2026-12-28",
    dueDate: "2027-01-01",
    description: "Draw a neat labelled diagram of the Water Cycle showing evaporation, condensation, and precipitation.",
    attachments: [],
    status: "Overdue",
    submission: null,
    remarks: "",
  },
  {
    id: "hw-3",
    title: "Essay: My Winter Vacation",
    subjectId: "eng",
    assignedDate: "2026-12-26",
    dueDate: "2027-01-04",
    description: "Write a 200-word essay describing how you spent your winter break.",
    attachments: [],
    status: "Submitted",
    submission: {
      text: "Submitted essay covering family trip and reading books.",
      files: [{ name: "Winter_Vacation_Essay.docx", size: "42 KB" }],
      submittedAt: "2027-01-01T17:15:00",
    },
    remarks: "Awaiting teacher review.",
  },
  {
    id: "hw-4",
    title: "Map Activity: Major Rivers of India",
    subjectId: "sst",
    assignedDate: "2026-12-18",
    dueDate: "2026-12-24",
    description: "Mark Ganga, Yamuna, Godavari, Krishna, and Kaveri on an outline map of India.",
    attachments: [{ name: "India_Outline_Map.pdf", size: "120 KB" }],
    status: "Evaluated",
    submission: {
      text: "Completed and coloured river map attached.",
      files: [{ name: "Rivers_Map_Rahul.jpg", size: "310 KB" }],
      submittedAt: "2026-12-23T16:40:00",
    },
    remarks: "Very neat labelling! Keep it up. (9/10)",
  },
  {
    id: "hw-5",
    title: "Scratch Loop Animation Task",
    subjectId: "cs",
    assignedDate: "2026-12-20",
    dueDate: "2026-12-28",
    description: "Create a bouncing ball sprite animation using a forever loop in Scratch.",
    attachments: [],
    status: "Evaluated",
    submission: {
      text: "Completed Scratch project with sound effect on bounce.",
      files: [{ name: "BouncingBall_Demo.png", size: "95 KB" }],
      submittedAt: "2026-12-27T18:10:00",
    },
    remarks: "Good logic and smooth animation! (10/10)",
  },
];

function readHomework() {
  if (typeof window === "undefined") return INITIAL_HOMEWORK;
  try {
    const raw = window.localStorage.getItem(HOMEWORK_KEY);
    if (!raw) return INITIAL_HOMEWORK;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : INITIAL_HOMEWORK;
  } catch {
    return INITIAL_HOMEWORK;
  }
}

export function getDemoHomeworkList() {
  return readHomework();
}

export function submitDemoHomework(homeworkId, text, files = []) {
  const now = new Date().toISOString();
  const next = readHomework().map((h) =>
    h.id === homeworkId
      ? {
          ...h,
          status: "Submitted",
          submission: { text: String(text || "").trim(), files, submittedAt: now },
          remarks: "Demo submission saved locally — awaiting teacher review.",
        }
      : h
  );
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(HOMEWORK_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  }
  return next;
}

export function subscribeStudentPhase6(cb) {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

export function formatPhase6Date(iso) {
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

export function formatPhase6DateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(iso);
  }
}
