/**
 * Student Login – Phase 3: Helpdesk & Library (FRONTEND UI ONLY demo store).
 * Helpdesk field names, categories, departments, priorities, and statuses mirror
 * the existing Admin Login Helpdesk module (client/src/pages/HelpdeskPage.jsx).
 * Note: No Admin Login Library module exists yet in this repository, so Library
 * catalogue, issue/return, and fine records use standard school ERP demo fields.
 *
 * No backend, API, database, real ticket creation, or real fine payments.
 */

const TICKETS_KEY = "ps_student_helpdesk_tickets_v1";
const CHANGE_EVENT = "ps:student-phase3-change";

export const HELPDESK_DEPARTMENTS = [
  "Administration",
  "Accounts",
  "Examination",
  "Admission",
  "IT Support",
  "Transport",
  "Library",
  "Infrastructure",
  "Other",
];

export const HELPDESK_CATEGORIES = [
  "IT Support",
  "Fee Related",
  "Infrastructure",
  "Admission",
  "Transport",
  "Examination",
  "Library",
  "Other",
];

export const HELPDESK_PRIORITIES = ["Low", "Medium", "High", "Critical"];

export const HELPDESK_STATUSES = [
  "Open",
  "Assigned",
  "In Progress",
  "Waiting for Response",
  "Escalated",
  "Resolved",
  "Closed",
];

export const LIBRARY_CATEGORIES = [
  "Science",
  "Mathematics",
  "Literature",
  "History",
  "Computer Science",
  "General Knowledge",
  "Languages",
];

export const PHASE3_DEFAULT_STUDENT = Object.freeze({
  studentName: "Rahul Sharma",
  admissionNo: "ADM-2026-005",
  academicYear: "2026–27",
  className: "5",
  section: "A",
});

export function resolvePhase3Student(selectedApp = null, studentSession = null) {
  return {
    studentName: selectedApp?.applicantName || studentSession?.fullName || PHASE3_DEFAULT_STUDENT.studentName,
    admissionNo: selectedApp?.applicationNo || selectedApp?.admissionNo || PHASE3_DEFAULT_STUDENT.admissionNo,
    academicYear: selectedApp?.academicYear || PHASE3_DEFAULT_STUDENT.academicYear,
    className: selectedApp?.className || PHASE3_DEFAULT_STUDENT.className,
    section: selectedApp?.section || PHASE3_DEFAULT_STUDENT.section,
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
      // ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  }
  return value;
}

export function subscribeStudentPhase3(callback) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

// ---------------------------------------------------------------------------
// Student Helpdesk Tickets (Mirrors Admin HelpdeskPage.jsx structure)
// ---------------------------------------------------------------------------

const INITIAL_STUDENT_TICKETS = [
  {
    id: "st-ticket-1",
    number: "HD-2026-0001",
    subject: "Computer Lab Internet Not Working",
    description: "Internet is unavailable on the computers in the main lab during today's practical class.",
    category: "IT Support",
    priority: "High",
    department: "IT Support",
    assignedTo: "Dev Mehta",
    status: "In Progress",
    studentName: "Rahul Sharma",
    admissionNo: "ADM-2026-005",
    createdDate: "2026-12-29",
    lastUpdated: "2027-01-02T09:20:00",
    attachments: [{ name: "Lab_PC_Screen_Demo.png", size: "142 KB" }],
    responses: [
      {
        id: "resp-1-1",
        sender: "Dev Mehta",
        senderRole: "Staff",
        type: "Public Response",
        message: "Thank you for reporting this. Our network team is checking the lab switch and expects to restore connectivity today.",
        date: "2026-12-30T11:15:00",
        attachments: [],
      },
      {
        id: "resp-1-internal",
        sender: "IT Head",
        senderRole: "Admin",
        type: "Internal Note", // Must NEVER be shown to students
        message: "CONFIDENTIAL: Replacing backup router pending vendor invoice approval.",
        date: "2026-12-31T10:00:00",
        attachments: [],
      },
    ],
    timeline: [
      { title: "Ticket Created", date: "2026-12-29", detail: "Submitted through Student Portal (demo)." },
      { title: "Staff Assigned", date: "2026-12-29", detail: "IT Support · Dev Mehta" },
      { title: "Status Updated", date: "2026-12-30", detail: "In Progress" },
    ],
  },
  {
    id: "st-ticket-2",
    number: "HD-2026-0008",
    subject: "Library Card Barcode Scratched",
    description: "My library card barcode is faded and does not scan properly during book checkout.",
    category: "Library",
    priority: "Low",
    department: "Library",
    assignedTo: "Ravi Kulkarni",
    status: "Open",
    studentName: "Rahul Sharma",
    admissionNo: "ADM-2026-005",
    createdDate: "2027-01-01",
    lastUpdated: "2027-01-01T14:10:00",
    attachments: [],
    responses: [],
    timeline: [
      { title: "Ticket Created", date: "2027-01-01", detail: "Submitted through Student Portal (demo)." },
      { title: "Department Selected", date: "2027-01-01", detail: "Library" },
    ],
  },
  {
    id: "st-ticket-3",
    number: "HD-2026-0005",
    subject: "Bus Stop Morning Timing Inquiry",
    description: "Please confirm whether Route R-05 pickup at City Centre is changed to 07:20 AM from Monday.",
    category: "Transport",
    priority: "Medium",
    department: "Transport",
    assignedTo: "Mahesh Pawar",
    status: "Resolved",
    studentName: "Rahul Sharma",
    admissionNo: "ADM-2026-005",
    createdDate: "2026-12-22",
    lastUpdated: "2026-12-24T15:30:00",
    attachments: [],
    responses: [
      {
        id: "resp-3-1",
        sender: "Mahesh Pawar",
        senderRole: "Staff",
        type: "Public Response",
        message: "Confirmed: City Centre pickup time for Route R-05 is 07:20 AM starting Monday.",
        date: "2026-12-24T15:30:00",
        attachments: [],
      },
    ],
    timeline: [
      { title: "Ticket Created", date: "2026-12-22", detail: "Submitted through Student Portal (demo)." },
      { title: "Staff Assigned", date: "2026-12-23", detail: "Transport · Mahesh Pawar" },
      { title: "Ticket Resolved", date: "2026-12-24", detail: "Pickup timing confirmed as 07:20 AM." },
    ],
  },
  {
    id: "st-ticket-4",
    number: "HD-2026-0003",
    subject: "Classroom 5-A Bench Repair Request",
    description: "The desk hinge on row 3 bench is loose and makes noise while writing.",
    category: "Infrastructure",
    priority: "Medium",
    department: "Infrastructure",
    assignedTo: "Nitin Verma",
    status: "Closed",
    studentName: "Rahul Sharma",
    admissionNo: "ADM-2026-005",
    createdDate: "2026-12-10",
    lastUpdated: "2026-12-14T16:00:00",
    attachments: [],
    responses: [
      {
        id: "resp-4-1",
        sender: "Nitin Verma",
        senderRole: "Staff",
        type: "Public Response",
        message: "The bench hinge was repaired and tightened by the maintenance team.",
        date: "2026-12-13T12:00:00",
        attachments: [],
      },
    ],
    timeline: [
      { title: "Ticket Created", date: "2026-12-10", detail: "Submitted through Student Portal (demo)." },
      { title: "Ticket Resolved", date: "2026-12-13", detail: "Maintenance completed repair." },
      { title: "Ticket Closed", date: "2026-12-14", detail: "Closed after confirmation." },
    ],
  },
];

export function getStudentHelpdeskTickets() {
  const list = readJson(TICKETS_KEY, null);
  return Array.isArray(list) ? list : INITIAL_STUDENT_TICKETS;
}

export function generateNextTicketNumber(list = getStudentHelpdeskTickets()) {
  const maxNum = list.reduce((max, t) => {
    const match = String(t.number || "").match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 10);
  return `HD-${new Date().getFullYear()}-${String(maxNum + 1).padStart(4, "0")}`;
}

export function addStudentHelpdeskTicket(payload) {
  const list = getStudentHelpdeskTickets();
  const number = payload.number || generateNextTicketNumber(list);
  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const ticket = {
    id: `st-ticket-${Date.now()}`,
    number,
    subject: payload.subject.trim(),
    description: payload.description.trim(),
    category: payload.category,
    priority: payload.priority,
    department: payload.department,
    assignedTo: "Unassigned",
    status: "Open",
    studentName: payload.studentName,
    admissionNo: payload.admissionNo,
    createdDate: todayStr,
    lastUpdated: nowIso,
    attachments: payload.attachments || [],
    responses: [],
    timeline: [
      { title: "Ticket Created", date: todayStr, detail: "Submitted through Student Portal (demo)." },
      { title: "Department Selected", date: todayStr, detail: payload.department },
      { title: "Priority Set", date: todayStr, detail: payload.priority },
    ],
  };
  writeJson(TICKETS_KEY, [ticket, ...list]);
  return ticket;
}

export function addStudentTicketReply(ticketId, message, senderName, attachments = []) {
  const clean = String(message || "").trim();
  if (!clean && attachments.length === 0) return getStudentHelpdeskTickets();
  const nowIso = new Date().toISOString();
  const todayStr = nowIso.slice(0, 10);
  const next = getStudentHelpdeskTickets().map((t) => {
    if (t.id !== ticketId) return t;
    const reply = {
      id: `resp-${Date.now()}`,
      sender: senderName,
      senderRole: "Student",
      type: "Public Response",
      message: clean || "Attached supporting file.",
      date: nowIso,
      attachments,
    };
    return {
      ...t,
      lastUpdated: nowIso,
      responses: [...(t.responses || []), reply],
      timeline: [
        ...(t.timeline || []),
        { title: "Student Reply Added", date: todayStr, detail: clean.slice(0, 90) || "Attachment shared" },
      ],
    };
  });
  return writeJson(TICKETS_KEY, next);
}

/**
 * Confidential internal notes are NEVER exposed to students.
 */
export function getVisibleResponsesForStudent(ticket) {
  return (ticket?.responses || []).filter((r) => r.type !== "Internal Note");
}

// ---------------------------------------------------------------------------
// Library Catalogue (Demo UI Only)
// ---------------------------------------------------------------------------

export const LIBRARY_BOOKS = Object.freeze([
  {
    id: "bk-1",
    bookCode: "LIB-SCI-101",
    isbn: "978-93-5286-101-2",
    title: "Exploring Science – Grade 5",
    author: "Dr. Meera Nair",
    category: "Science",
    publisher: "Academic Horizons Press",
    edition: "4th Edition (2026)",
    totalCopies: 12,
    availableCopies: 7,
    status: "Available",
    rackNo: "Rack A-2",
    coverColor: "#1d4ed8",
    description: "Illustrated textbook covering plants, matter, energy, human body systems, and simple hands-on classroom experiments.",
  },
  {
    id: "bk-2",
    bookCode: "LIB-MTH-204",
    isbn: "978-93-5286-204-0",
    title: "Smart Mathematics & Puzzles",
    author: "R. K. Sharma",
    category: "Mathematics",
    publisher: "National Edu Books",
    edition: "3rd Edition (2025)",
    totalCopies: 10,
    availableCopies: 2,
    status: "Limited",
    rackNo: "Rack B-1",
    coverColor: "#7c3aed",
    description: "Practice workbook featuring fractions, decimals, geometry basics, and Olympiad-style logic puzzles.",
  },
  {
    id: "bk-3",
    bookCode: "LIB-LIT-312",
    isbn: "978-0-14-333001-1",
    title: "Tales from Panchatantra",
    author: "Vishnu Sharma (Adapted)",
    category: "Literature",
    publisher: "Young Readers India",
    edition: "Illustrated Classic",
    totalCopies: 8,
    availableCopies: 5,
    status: "Available",
    rackNo: "Rack C-4",
    coverColor: "#d97706",
    description: "Timeless short stories with moral lessons adapted for middle primary readers with vibrant illustrations.",
  },
  {
    id: "bk-4",
    bookCode: "LIB-CS-405",
    isbn: "978-93-5286-405-1",
    title: "Fun with Coding & Scratch",
    author: "Ananya Verma",
    category: "Computer Science",
    publisher: "TechKids Publishing",
    edition: "2nd Edition (2026)",
    totalCopies: 6,
    availableCopies: 0,
    status: "Out of Stock",
    rackNo: "Rack D-2",
    coverColor: "#0891b2",
    description: "Beginner-friendly introduction to visual programming, animations, and simple games using Scratch.",
  },
  {
    id: "bk-5",
    bookCode: "LIB-HIS-118",
    isbn: "978-93-5286-118-0",
    title: "Discovering Indian Heritage",
    author: "Prof. Sanjay Kulkarni",
    category: "History",
    publisher: "Heritage Scholar Press",
    edition: "Revised 2025",
    totalCopies: 9,
    availableCopies: 6,
    status: "Available",
    rackNo: "Rack E-1",
    coverColor: "#b45309",
    description: "Engaging timeline of ancient civilizations, forts, cultural traditions, and freedom fighters of India.",
  },
  {
    id: "bk-6",
    bookCode: "LIB-GK-502",
    isbn: "978-93-5286-502-7",
    title: "Junior World Atlas & Facts",
    author: "Priya Deshpande",
    category: "General Knowledge",
    publisher: "Globe Learn India",
    edition: "2026 Edition",
    totalCopies: 7,
    availableCopies: 4,
    status: "Available",
    rackNo: "Rack F-3",
    coverColor: "#15803d",
    description: "Full-colour world maps, capitals, continents, oceans, and quick quiz facts for school learners.",
  },
  {
    id: "bk-7",
    bookCode: "LIB-LNG-601",
    isbn: "978-93-5286-601-7",
    title: "English Grammar Made Easy",
    author: "Neha Chatterjee",
    category: "Languages",
    publisher: "Bright Minds Press",
    edition: "5th Edition",
    totalCopies: 15,
    availableCopies: 10,
    status: "Available",
    rackNo: "Rack C-1",
    coverColor: "#be123c",
    description: "Clear rules, examples, and comprehension exercises covering tenses, nouns, adjectives, and essay writing.",
  },
  {
    id: "bk-8",
    bookCode: "LIB-SCI-119",
    isbn: "978-93-5286-119-7",
    title: "The Solar System & Beyond",
    author: "Dr. Vikram Joshi",
    category: "Science",
    publisher: "Cosmos Youth Books",
    edition: "1st Edition (2026)",
    totalCopies: 5,
    availableCopies: 1,
    status: "Limited",
    rackNo: "Rack A-3",
    coverColor: "#0f766e",
    description: "Visual guide to planets, constellations, satellites, and space missions tailored for young explorers.",
  },
  {
    id: "bk-9",
    bookCode: "LIB-LIT-330",
    isbn: "978-0-14-333110-0",
    title: "Malgudi Days (School Edition)",
    author: "R. K. Narayan",
    category: "Literature",
    publisher: "Classic Indian Press",
    edition: "Annotated Edition",
    totalCopies: 6,
    availableCopies: 3,
    status: "Available",
    rackNo: "Rack C-2",
    coverColor: "#4338ca",
    description: "Beloved collection of humorous and heartwarming short stories set in the fictional town of Malgudi.",
  },
]);

// ---------------------------------------------------------------------------
// Student Issued / Returned / Overdue Books & Fines (Demo Only)
// ---------------------------------------------------------------------------

export const FINE_RATE_PER_DAY = 5; // Demo rate: ₹5 per overdue day

export const MY_LIBRARY_RECORDS = Object.freeze([
  {
    id: "iss-1",
    bookTitle: "Exploring Science – Grade 5",
    bookCode: "LIB-SCI-101",
    isbn: "978-93-5286-101-2",
    author: "Dr. Meera Nair",
    category: "Science",
    issueDate: "2026-12-26",
    dueDate: "2027-01-09",
    returnDate: "",
    status: "Currently Issued",
    overdueDays: 0,
    fineAmount: 0,
    fineStatus: "None",
  },
  {
    id: "iss-2",
    bookTitle: "Smart Mathematics & Puzzles",
    bookCode: "LIB-MTH-204",
    isbn: "978-93-5286-204-0",
    author: "R. K. Sharma",
    category: "Mathematics",
    issueDate: "2026-12-12",
    dueDate: "2026-12-26",
    returnDate: "",
    status: "Overdue",
    overdueDays: 7,
    fineAmount: 35,
    fineStatus: "Pending",
  },
  {
    id: "iss-3",
    bookTitle: "Tales from Panchatantra",
    bookCode: "LIB-LIT-312",
    isbn: "978-0-14-333001-1",
    author: "Vishnu Sharma (Adapted)",
    category: "Literature",
    issueDate: "2026-11-28",
    dueDate: "2026-12-12",
    returnDate: "2026-12-11",
    status: "Returned",
    overdueDays: 0,
    fineAmount: 0,
    fineStatus: "None",
  },
  {
    id: "iss-4",
    bookTitle: "Fun with Coding & Scratch",
    bookCode: "LIB-CS-405",
    isbn: "978-93-5286-405-1",
    author: "Ananya Verma",
    category: "Computer Science",
    issueDate: "2026-11-05",
    dueDate: "2026-11-19",
    returnDate: "2026-11-24",
    status: "Returned",
    overdueDays: 5,
    fineAmount: 25,
    fineStatus: "Paid",
    paidDate: "2026-11-24",
  },
  {
    id: "iss-5",
    bookTitle: "Junior World Atlas & Facts",
    bookCode: "LIB-GK-502",
    isbn: "978-93-5286-502-7",
    author: "Priya Deshpande",
    category: "General Knowledge",
    issueDate: "2026-10-14",
    dueDate: "2026-10-28",
    returnDate: "2026-10-31",
    status: "Returned",
    overdueDays: 3,
    fineAmount: 15,
    fineStatus: "Pending",
  },
]);

export function getLibraryFineRecords() {
  return MY_LIBRARY_RECORDS.filter((r) => r.fineAmount > 0);
}

export function getLibraryFineSummary() {
  const fines = getLibraryFineRecords();
  const totalFine = fines.reduce((sum, r) => sum + Number(r.fineAmount || 0), 0);
  const paidFine = fines
    .filter((r) => r.fineStatus === "Paid")
    .reduce((sum, r) => sum + Number(r.fineAmount || 0), 0);
  const pendingFine = totalFine - paidFine;
  return { totalFine, paidFine, pendingFine, count: fines.length };
}

export function formatPhase3Date(iso) {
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

export function formatPhase3DateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(iso);
  }
}
