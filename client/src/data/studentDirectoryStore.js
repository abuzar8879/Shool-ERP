import { getDemoApplications } from "./demoApplicationStore.js";

const AVATAR_PALETTES = [
  { bg: "#DBEAFE", color: "#1D4ED8" },
  { bg: "#DCFCE7", color: "#15803D" },
  { bg: "#FEF3C7", color: "#B45309" },
  { bg: "#F3E8FF", color: "#7E22CE" },
  { bg: "#E0E7FF", color: "#4338CA" },
  { bg: "#FCE7F3", color: "#BE185D" },
];

export function getStudentInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// 12 realistic fictional enrolled demo students across classes, sections, genders, and statuses
const DEMO_ENROLLED_STUDENTS = [
  {
    id: "sis-stu-001",
    admissionNo: "ADM-001",
    name: "Aarav Sharma",
    className: "Class 1",
    section: "A",
    rollNo: "01",
    gender: "Male",
    dob: "2019-05-14",
    parentName: "Rajesh Sharma",
    mobile: "9876543210",
    email: "rajesh.sharma@example.com",
    address: "Kothrud, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-10",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-002",
    admissionNo: "ADM-002",
    name: "Ananya Patel",
    className: "Class 1",
    section: "B",
    rollNo: "02",
    gender: "Female",
    dob: "2019-08-22",
    parentName: "Suresh Patel",
    mobile: "9822011223",
    email: "suresh.patel@example.com",
    address: "Baner, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-12",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-003",
    admissionNo: "ADM-003",
    name: "Rohan Verma",
    className: "Class 2",
    section: "A",
    rollNo: "03",
    gender: "Male",
    dob: "2018-03-09",
    parentName: "Neha Verma",
    mobile: "9811223344",
    email: "neha.verma@example.com",
    address: "Aundh, Pune",
    status: "Active",
    isNewAdmission: false,
    admissionDate: "2025-04-05",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-004",
    admissionNo: "ADM-004",
    name: "Diya Nair",
    className: "Class 2",
    section: "B",
    rollNo: "04",
    gender: "Female",
    dob: "2018-11-18",
    parentName: "Arun Nair",
    mobile: "9845001122",
    email: "arun.nair@example.com",
    address: "Wakad, Pune",
    status: "Inactive",
    isNewAdmission: false,
    admissionDate: "2025-04-08",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-005",
    admissionNo: "ADM-005",
    name: "Kabir Khan",
    className: "Class 3",
    section: "A",
    rollNo: "05",
    gender: "Male",
    dob: "2017-07-02",
    parentName: "Imran Khan",
    mobile: "9890112233",
    email: "imran.khan@example.com",
    address: "Kharadi, Pune",
    status: "Active",
    isNewAdmission: false,
    admissionDate: "2024-04-02",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-006",
    admissionNo: "ADM-006",
    name: "Ishita Kulkarni",
    className: "Nursery",
    section: "A",
    rollNo: "01",
    gender: "Female",
    dob: "2022-01-19",
    parentName: "Prakash Kulkarni",
    mobile: "9765432101",
    email: "prakash.k@example.com",
    address: "Kothrud, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-15",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-007",
    admissionNo: "ADM-007",
    name: "Vivaan Deshmukh",
    className: "LKG",
    section: "A",
    rollNo: "01",
    gender: "Male",
    dob: "2021-04-11",
    parentName: "Nitin Deshmukh",
    mobile: "9823456712",
    email: "nitin.d@example.com",
    address: "Bavdhan, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-16",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-008",
    admissionNo: "ADM-008",
    name: "Meera Joshi",
    className: "LKG",
    section: "B",
    rollNo: "02",
    gender: "Female",
    dob: "2021-09-30",
    parentName: "Amit Joshi",
    mobile: "9988776655",
    email: "amit.joshi@example.com",
    address: "Shivajinagar, Pune",
    status: "Active",
    isNewAdmission: false,
    admissionDate: "2025-04-11",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-009",
    admissionNo: "ADM-009",
    name: "Reyansh Mehta",
    className: "UKG",
    section: "A",
    rollNo: "01",
    gender: "Male",
    dob: "2020-02-27",
    parentName: "Kiran Mehta",
    mobile: "9850123456",
    email: "kiran.mehta@example.com",
    address: "Hadapsar, Pune",
    status: "Active",
    isNewAdmission: false,
    admissionDate: "2025-04-09",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-010",
    admissionNo: "ADM-010",
    name: "Saanvi Rao",
    className: "UKG",
    section: "B",
    rollNo: "02",
    gender: "Female",
    dob: "2020-06-15",
    parentName: "Deepak Rao",
    mobile: "9860987654",
    email: "deepak.rao@example.com",
    address: "Pashan, Pune",
    status: "Inactive",
    isNewAdmission: false,
    admissionDate: "2024-04-20",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-011",
    admissionNo: "ADM-011",
    name: "Arjun Malhotra",
    className: "Class 1",
    section: "C",
    rollNo: "03",
    gender: "Male",
    dob: "2019-12-03",
    parentName: "Vikram Malhotra",
    mobile: "9820012345",
    email: "vikram.m@example.com",
    address: "Viman Nagar, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-18",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-012",
    admissionNo: "ADM-012",
    name: "Myra Iyer",
    className: "Class 3",
    section: "B",
    rollNo: "06",
    gender: "Female",
    dob: "2017-10-05",
    parentName: "Karthik Iyer",
    mobile: "9833004455",
    email: "karthik.iyer@example.com",
    address: "Koregaon Park, Pune",
    status: "Active",
    isNewAdmission: false,
    admissionDate: "2024-04-06",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  // 5 realistic unassigned demo students in Class 1 for Class & Section Allocation
  {
    id: "sis-stu-013",
    admissionNo: "ADM-013",
    name: "Siddharth Rao",
    className: "Class 1",
    section: "",
    rollNo: "",
    gender: "Male",
    dob: "2019-06-12",
    parentName: "Manoj Rao",
    mobile: "9812345601",
    email: "manoj.rao@example.com",
    address: "Kothrud, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-20",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-014",
    admissionNo: "ADM-014",
    name: "Avni Kulkarni",
    className: "Class 1",
    section: "",
    rollNo: "",
    gender: "Female",
    dob: "2019-09-04",
    parentName: "Ramesh Kulkarni",
    mobile: "9812345602",
    email: "ramesh.k@example.com",
    address: "Baner, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-21",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-015",
    admissionNo: "ADM-015",
    name: "Devansh Joshi",
    className: "Class 1",
    section: "",
    rollNo: "",
    gender: "Male",
    dob: "2019-04-17",
    parentName: "Sanjay Joshi",
    mobile: "9812345603",
    email: "sanjay.j@example.com",
    address: "Aundh, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-22",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-016",
    admissionNo: "ADM-016",
    name: "Kavya Menon",
    className: "Class 1",
    section: "",
    rollNo: "",
    gender: "Female",
    dob: "2019-11-23",
    parentName: "Sandeep Menon",
    mobile: "9812345604",
    email: "sandeep.m@example.com",
    address: "Wakad, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-23",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
  {
    id: "sis-stu-017",
    admissionNo: "ADM-017",
    name: "Pranav Deshpande",
    className: "Class 1",
    section: "",
    rollNo: "",
    gender: "Male",
    dob: "2019-07-08",
    parentName: "Ashish Deshpande",
    mobile: "9812345605",
    email: "ashish.d@example.com",
    address: "Shivajinagar, Pune",
    status: "Active",
    isNewAdmission: true,
    admissionDate: "2026-04-24",
    photoUrl: "",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  },
];

// Shared in-memory overrides so saved allocations immediately sync across SIS pages
const allocationOverrides = new Map();
const statusOverrides = new Map();
const branchOverrides = new Map();
const academicHistory = new Map(); // studentId -> [{ type, date, from, to, reason, remarks }]
const promotedRecords = new Set(); // `${studentId}::${destYearId}`
const storeListeners = new Set();

function notifyStudentStore() {
  storeListeners.forEach((fn) => fn());
}

export function subscribeStudentStore(listener) {
  storeListeners.add(listener);
  return () => storeListeners.delete(listener);
}

export function saveStudentAllocations(updates = []) {
  updates.forEach(({ id, section, rollNo }) => {
    allocationOverrides.set(String(id), {
      section: section ?? "",
      rollNo: rollNo ?? "",
    });
  });
  notifyStudentStore();
}

export function getStudentAcademicHistory(studentId) {
  return academicHistory.get(String(studentId)) || [];
}

export function isStudentPromotedForYear(studentId, destYearId) {
  return promotedRecords.has(`${studentId}::${destYearId}`);
}

export function recordPromotions({ students, fromYearName, toYearId, toYearName, fromClassName }) {
  const today = new Date().toISOString().slice(0, 10);
  students.forEach(({ id, nextClassName, nextSection }) => {
    const key = `${id}::${toYearId}`;
    if (promotedRecords.has(key)) return;
    promotedRecords.add(key);
    const list = academicHistory.get(String(id)) || [];
    list.unshift({
      type: "PROMOTION",
      date: today,
      from: `${fromYearName} · ${fromClassName}`,
      to: `${toYearName} · ${nextClassName} - Section ${nextSection}`,
      reason: nextClassName === fromClassName ? "Retained in same class" : "Annual promotion",
      remarks: "Previous academic year enrolment preserved; roll number reset for allocation.",
    });
    academicHistory.set(String(id), list);
  });
  notifyStudentStore();
}

export function recordBranchTransfer({ studentId, fromBranchName, toBranchId, toBranchName, fromClassSection, toClassName, toSection, effectiveDate, reason, remarks }) {
  const list = academicHistory.get(String(studentId)) || [];
  list.unshift({
    type: "BRANCH_TRANSFER",
    date: effectiveDate || new Date().toISOString().slice(0, 10),
    from: `${fromBranchName} · ${fromClassSection}`,
    to: `${toBranchName} · ${toClassName} - Section ${toSection}`,
    reason: reason || "Branch transfer",
    remarks: remarks || "",
  });
  academicHistory.set(String(studentId), list);
  branchOverrides.set(String(studentId), toBranchId);
  allocationOverrides.set(String(studentId), { section: toSection, rollNo: "" });
  notifyStudentStore();
}

export function recordSchoolLeaving({ studentId, fromLabel, leavingDate, reason, remarks }) {
  const list = academicHistory.get(String(studentId)) || [];
  list.unshift({
    type: "SCHOOL_LEAVING",
    date: leavingDate || new Date().toISOString().slice(0, 10),
    from: fromLabel,
    to: "Inactive (Left School)",
    reason: reason || "School leaving",
    remarks: remarks || "",
  });
  academicHistory.set(String(studentId), list);
  statusOverrides.set(String(studentId), "Inactive");
  allocationOverrides.set(String(studentId), { section: "", rollNo: "" });
  notifyStudentStore();
}

function normalizeKey(name, dob) {
  return `${String(name || "").trim().toLowerCase()}::${String(dob || "").trim()}`;
}

/**
 * Returns enrolled students by combining:
 * 1. CONFIRMED applications from Admissions (never pending/rejected/waitlisted!)
 * 2. Shared demo enrolled student records
 * Deduplicates by admission number or (name + dob).
 */
export function getEnrolledStudents() {
  const seenKeys = new Set();
  const seenAdm = new Set();
  const result = [];

  // 1. Pull only CONFIRMED admissions
  const demoApps = getDemoApplications() || [];
  demoApps.forEach((app) => {
    if (String(app.status || "").toUpperCase() !== "CONFIRMED") return;
    const admNo = app.admissionNo || `ADM-${app.applicationNo || app.id}`;
    const key = normalizeKey(app.applicantName, app.dob);
    if (seenAdm.has(admNo) || seenKeys.has(key)) return;
    seenAdm.add(admNo);
    seenKeys.add(key);

    result.push({
      id: app.id,
      admissionNo: admNo,
      name: app.applicantName,
      className: app.className || "Class 1",
      section: app.sectionName || "A",
      rollNo: String(result.length + 1).padStart(2, "0"),
      gender: app.gender || "Male",
      dob: app.dob || "",
      parentName: app.guardianName || "—",
      mobile: app.mobile || "—",
      email: app.email || "",
      address: app.address || "",
      status: "Active",
      isNewAdmission: true,
      admissionDate: app.applicationDate || new Date().toISOString().slice(0, 10),
      photoUrl: app.photoUrl || app.studentPhotoUrl || "",
      branchId: app.branchId || "main-campus",
      academicYearId: app.academicYearId || "ay-2026-27",
      source: "ADMISSION",
    });
  });

  // 2. Add remaining demo enrolled records (skip duplicates)
  DEMO_ENROLLED_STUDENTS.forEach((stu) => {
    const key = normalizeKey(stu.name, stu.dob);
    if (seenAdm.has(stu.admissionNo) || seenKeys.has(key)) return;
    seenAdm.add(stu.admissionNo);
    seenKeys.add(key);
    result.push({ ...stu, source: "DIRECTORY" });
  });

  return result.map((stu, idx) => {
    const pal = AVATAR_PALETTES[idx % AVATAR_PALETTES.length];
    const override = allocationOverrides.get(String(stu.id));
    const statusOverride = statusOverrides.get(String(stu.id));
    const branchOverride = branchOverrides.get(String(stu.id));
    return {
      ...stu,
      ...(override ? { section: override.section, rollNo: override.rollNo } : {}),
      ...(statusOverride ? { status: statusOverride } : {}),
      ...(branchOverride ? { branchId: branchOverride } : {}),
      initials: getStudentInitials(stu.name),
      avatarBg: pal.bg,
      avatarColor: pal.color,
    };
  });
}

export function getStudentById(studentId) {
  return getEnrolledStudents().find((s) => String(s.id) === String(studentId)) || null;
}
