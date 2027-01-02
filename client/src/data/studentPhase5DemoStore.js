/**
 * Student Login – Phase 5: My Child & Attendance (FRONTEND UI ONLY demo store).
 * Field names, statuses, and relationships mirror existing Admin Login modules:
 *  - studentAttendanceStore.js (PRESENT | ABSENT | LEAVE | LATE, 75% threshold)
 *  - studentLeaveStore.js (PENDING | APPROVED | REJECTED, LV-YYYY-XXX)
 *  - idCardFormatStore.js (85.6mm x 54mm standard card, Admin dynamic fields)
 *  - studentDirectoryStore.js
 *
 * No backend, API, database, or Admin Login changes.
 */

const PROFILE_STORAGE_KEY = "ps_student_phase5_profile_v1";
const CHANGE_EVENT = "ps:student-phase5-change";

export const PHASE5_DEFAULT_PROFILE = Object.freeze({
  // Controlled / Read-only academic fields
  studentName: "Rahul Sharma",
  admissionNo: "ADM-2026-001",
  academicYear: "2026–27",
  className: "5",
  section: "A",
  rollNo: "12",
  admissionDate: "2024-06-12",
  studentStatus: "Active",
  houseName: "Emerald House",
  // Personal
  dob: "2016-04-18",
  gender: "Male",
  bloodGroup: "O+",
  nationality: "Indian",
  religion: "Hindu",
  category: "General",
  // Parent / Guardian
  fatherName: "Rajesh Sharma",
  motherName: "Priya Sharma",
  guardianName: "Rajesh Sharma",
  // Student-editable contact fields (permitted demo edits)
  parentContact: "+91 98765 43210",
  mobile: "+91 98765 43210",
  email: "rahul.parent@demo.invalid",
  address: "42, Shanti Nagar, Near City Centre",
  city: "Pune",
  state: "Maharashtra",
  pinCode: "411004",
  // School metadata (mirrors Admin ID card reference)
  schoolName: "Greenwood Public School",
  branchName: "Main Campus",
  schoolAddress: "Survey No. 18, Greenwood Road, Pune – 411004",
  schoolContact: "+91 20 2555 0140",
  cardValidUntil: "2027-05-31",
});

export function subscribeStudentPhase5(cb) {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

export function getEditableProfileOverrides() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveEditableProfileOverrides(patch) {
  if (typeof window === "undefined") return;
  const allowed = {
    mobile: String(patch.mobile ?? "").trim(),
    parentContact: String(patch.parentContact ?? patch.mobile ?? "").trim(),
    email: String(patch.email ?? "").trim(),
    address: String(patch.address ?? "").trim(),
    city: String(patch.city ?? "").trim(),
    state: String(patch.state ?? "").trim(),
    pinCode: String(patch.pinCode ?? "").trim(),
  };
  const next = { ...getEditableProfileOverrides(), ...allowed };
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function resolvePhase5Student(selectedApp = null, studentSession = null) {
  const overrides = getEditableProfileOverrides();
  const base = PHASE5_DEFAULT_PROFILE;
  return {
    ...base,
    studentName: selectedApp?.applicantName || studentSession?.fullName || base.studentName,
    admissionNo: selectedApp?.applicationNo || selectedApp?.admissionNo || base.admissionNo,
    academicYear: selectedApp?.academicYear || base.academicYear,
    className: selectedApp?.className || base.className,
    section: selectedApp?.section || base.section,
    photoUrl: selectedApp?.studentPhotoUrl || "",
    dob: selectedApp?.dob || base.dob,
    gender: selectedApp?.gender || base.gender,
    bloodGroup: selectedApp?.bloodGroup || base.bloodGroup,
    fatherName: selectedApp?.parents?.father?.name || base.fatherName,
    motherName: selectedApp?.parents?.mother?.name || base.motherName,
    mobile: overrides.mobile || selectedApp?.mobile || base.mobile,
    parentContact: overrides.parentContact || selectedApp?.mobile || base.parentContact,
    email: overrides.email || selectedApp?.email || base.email,
    address: overrides.address || selectedApp?.address || base.address,
    city: overrides.city || selectedApp?.city || base.city,
    state: overrides.state || selectedApp?.state || base.state,
    pinCode: overrides.pinCode || selectedApp?.pinCode || base.pinCode,
  };
}

// ---------------------------------------------------------------------------
// Academic History (Demo records matching Admin progression structure)
// ---------------------------------------------------------------------------

export const ACADEMIC_HISTORY_RECORDS = Object.freeze([
  {
    id: "ah-2026-27",
    academicYear: "2026–27",
    className: "5",
    section: "A",
    rollNo: "12",
    academicStatus: "Active",
    promotionStatus: "Current Year",
    isCurrent: true,
    classTeacher: "Mrs. Kavita Deshmukh",
    attendancePct: "91.7%",
    remarks: "Currently enrolled in Term 2.",
  },
  {
    id: "ah-2025-26",
    academicYear: "2025–26",
    className: "4",
    section: "A",
    rollNo: "14",
    academicStatus: "Completed",
    promotionStatus: "Promoted to Class 5",
    isCurrent: false,
    classTeacher: "Ms. Sneha Joshi",
    attendancePct: "94.2%",
    remarks: "Successfully completed all assessments and promoted.",
  },
  {
    id: "ah-2024-25",
    academicYear: "2024–25",
    className: "3",
    section: "B",
    rollNo: "09",
    academicStatus: "Completed",
    promotionStatus: "Promoted to Class 4",
    isCurrent: false,
    classTeacher: "Mr. Rohan Kulkarni",
    attendancePct: "92.8%",
    remarks: "Active participation in Science & Sports clubs.",
  },
]);

// ---------------------------------------------------------------------------
// Attendance Data (Mirrors Admin ATTENDANCE_STATUS: PRESENT | ABSENT | LEAVE | LATE)
// ---------------------------------------------------------------------------

export const ATTENDANCE_THRESHOLD_PCT = 75;

export const ATTENDANCE_STATUS_META = Object.freeze({
  PRESENT: { label: "Present", short: "P", color: "#15803d", bg: "#f0fdf4", border: "#bbf7d0" },
  ABSENT: { label: "Absent", short: "A", color: "#dc2626", bg: "#fef2f2", border: "#fecaca" },
  LEAVE: { label: "Leave", short: "L", color: "#d97706", bg: "#fffbeb", border: "#fde68a" },
  LATE: { label: "Late", short: "LT", color: "#1d4ed8", bg: "#eff6ff", border: "#bfdbfe" },
  HOLIDAY: { label: "Holiday", short: "H", color: "#64748b", bg: "#f1f5f9", border: "#cbd5e1" },
});

export const ATTENDANCE_MONTHS = Object.freeze([
  { key: "2026-12", label: "December 2026", year: 2026, month: 11 }, // 0-indexed month
  { key: "2026-11", label: "November 2026", year: 2026, month: 10 },
  { key: "2026-10", label: "October 2026", year: 2026, month: 9 },
]);

export const ATTENDANCE_SUBJECTS = Object.freeze([
  "Mathematics",
  "Science",
  "English",
  "Social Studies",
  "Hindi",
  "Computer Science",
]);

function buildMonthRecords(monthKey, year, monthIndex, absentDays, leaveDays, lateDays, holidayDays) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const rows = [];
  for (let d = 1; d <= daysInMonth; d += 1) {
    const dt = new Date(year, monthIndex, d);
    const dow = dt.getDay(); // 0=Sun, 6=Sat
    const dateIso = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayName = dt.toLocaleDateString("en-IN", { weekday: "short" });
    if (dow === 0) continue; // Sunday excluded from school calendar grid display
    let status = "PRESENT";
    let remarks = "On time";
    if (dow === 6 || holidayDays.includes(d)) {
      status = "HOLIDAY";
      remarks = dow === 6 ? "Weekend (Saturday)" : "School Holiday";
    } else if (absentDays.includes(d)) {
      status = "ABSENT";
      remarks = "Absent (uninformed)";
    } else if (leaveDays.includes(d)) {
      status = "LEAVE";
      remarks = "Approved leave";
    } else if (lateDays.includes(d)) {
      status = "LATE";
      remarks = "Arrived 10 mins late";
    }
    rows.push({ date: dateIso, day: d, dayName, monthKey, status, remarks });
  }
  return rows;
}

export const DEMO_DAILY_ATTENDANCE = Object.freeze({
  "2026-12": buildMonthRecords("2026-12", 2026, 11, [14], [18], [9], [25, 26, 28, 29, 30, 31]),
  "2026-11": buildMonthRecords("2026-11", 2026, 10, [17], [10], [4], [9, 10]),
  "2026-10": buildMonthRecords("2026-10", 2026, 9, [22], [15], [7], [2, 20, 21]),
});

export function summarizeAttendanceRows(rows = []) {
  const working = rows.filter((r) => r.status !== "HOLIDAY");
  const present = working.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
  const late = working.filter((r) => r.status === "LATE").length;
  const absent = working.filter((r) => r.status === "ABSENT").length;
  const leave = working.filter((r) => r.status === "LEAVE").length;
  const totalWorkingDays = working.length;
  const percentage = totalWorkingDays > 0 ? Math.round((present / totalWorkingDays) * 1000) / 10 : 0;
  return { totalWorkingDays, presentDays: present, lateDays: late, absentDays: absent, leaveDays: leave, percentage };
}

export const DEMO_MONTHLY_TREND = Object.freeze(
  ATTENDANCE_MONTHS.slice()
    .reverse()
    .map((m) => {
      const s = summarizeAttendanceRows(DEMO_DAILY_ATTENDANCE[m.key]);
      return {
        month: m.label.split(" ")[0].slice(0, 3),
        monthKey: m.key,
        present: s.presentDays,
        absent: s.absentDays,
        leave: s.leaveDays,
        percentage: s.percentage,
      };
    })
);

export const DEMO_SUBJECT_ATTENDANCE = Object.freeze([
  { subject: "Mathematics", totalClasses: 22, present: 21, absent: 1 },
  { subject: "Science", totalClasses: 20, present: 18, absent: 2 },
  { subject: "English", totalClasses: 21, present: 20, absent: 1 },
  { subject: "Social Studies", totalClasses: 18, present: 16, absent: 2 },
  { subject: "Hindi", totalClasses: 19, present: 18, absent: 1 },
  { subject: "Computer Science", totalClasses: 12, present: 12, absent: 0 },
].map((row) => ({ ...row, percentage: Math.round((row.present / row.totalClasses) * 1000) / 10 })));

// ---------------------------------------------------------------------------
// Leave History (Mirrors Admin studentLeaveStore.js statuses: PENDING | APPROVED | REJECTED)
// ---------------------------------------------------------------------------

export const DEMO_LEAVE_HISTORY = Object.freeze([
  {
    id: "lv-hist-1",
    applicationNo: "LV-2026-014",
    academicYear: "2026–27",
    leaveType: "Medical Leave",
    fromDate: "2026-12-18",
    toDate: "2026-12-18",
    totalDays: 1,
    reason: "Morning dental appointment and rest.",
    appliedAt: "2026-12-16T10:15:00",
    status: "APPROVED",
    decisionBy: "School Admin",
    decisionAt: "2026-12-17T09:20:00",
    decisionNote: "Approved as requested.",
  },
  {
    id: "lv-hist-2",
    applicationNo: "LV-2026-019",
    academicYear: "2026–27",
    leaveType: "Personal Leave",
    fromDate: "2027-01-08",
    toDate: "2027-01-09",
    totalDays: 2,
    reason: "Attending cousin's wedding ceremony out of town.",
    appliedAt: "2027-01-01T18:05:00",
    status: "PENDING",
    decisionBy: "",
    decisionAt: "",
    decisionNote: "Awaiting class teacher review.",
  },
  {
    id: "lv-hist-3",
    applicationNo: "LV-2026-011",
    academicYear: "2026–27",
    leaveType: "Sick Leave",
    fromDate: "2026-11-10",
    toDate: "2026-11-10",
    totalDays: 1,
    reason: "Mild viral fever; advised rest by doctor.",
    appliedAt: "2026-11-09T20:10:00",
    status: "APPROVED",
    decisionBy: "School Admin",
    decisionAt: "2026-11-10T08:05:00",
    decisionNote: "Approved. Get well soon.",
  },
  {
    id: "lv-hist-4",
    applicationNo: "LV-2026-007",
    academicYear: "2026–27",
    leaveType: "Personal Leave",
    fromDate: "2026-10-22",
    toDate: "2026-10-22",
    totalDays: 1,
    reason: "Family travel request during unit assessment day.",
    appliedAt: "2026-10-20T14:30:00",
    status: "REJECTED",
    decisionBy: "School Admin",
    decisionAt: "2026-10-21T11:00:00",
    decisionNote: "Leave cannot be approved on scheduled examination date.",
  },
]);

export function formatPhase5Date(iso) {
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

export function formatPhase5DateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(iso);
  }
}
