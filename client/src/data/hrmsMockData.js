/**
 * Frontend-only demo/mock data for HRMS Staff Management UI previews.
 * Does NOT affect backend, database, teacherStore.js, or academic allocations.
 */

export const MOCK_DEPARTMENTS = [
  { id: "dept-acad", code: "ACAD", name: "Academics & Teaching", type: "Teaching", headId: "stf-101", headName: "Dr. Meera Kulkarni", description: "Core classroom instruction and curriculum delivery.", status: "Active" },
  { id: "dept-sci", code: "SCI", name: "Science & Laboratories", type: "Teaching", headId: "stf-102", headName: "Rajesh Verma", description: "Physics, Chemistry, Biology, and lab operations.", status: "Active" },
  { id: "dept-math", code: "MATH", name: "Mathematics", type: "Teaching", headId: "stf-103", headName: "Ananya Deshmukh", description: "Primary to secondary mathematics instruction.", status: "Active" },
  { id: "dept-admin", code: "ADM", name: "Administration", type: "Non-Teaching", headId: "stf-106", headName: "Sandeep Joshi", description: "General school operations and office administration.", status: "Active" },
  { id: "dept-fin", code: "FIN", name: "Accounts & Finance", type: "Non-Teaching", headId: "stf-107", headName: "Priya Nair", description: "Fee accounting, budgeting, and payroll support.", status: "Active" },
  { id: "dept-lib", code: "LIB", name: "Library & Resources", type: "Non-Teaching", headId: "stf-108", headName: "Kavita Sharma", description: "School library and digital learning resources.", status: "Inactive" },
];

export const MOCK_DESIGNATIONS = [
  { id: "desig-prin", code: "PRIN", name: "Principal", departmentId: "dept-admin", staffType: "Non-Teaching", reportingToId: "", description: "Overall academic and administrative head.", status: "Active" },
  { id: "desig-hod", code: "HOD", name: "Head of Department", departmentId: "dept-acad", staffType: "Teaching", reportingToId: "desig-prin", description: "Leads department curriculum and faculty.", status: "Active" },
  { id: "desig-pgt", code: "PGT", name: "Senior Teacher (PGT)", departmentId: "dept-sci", staffType: "Teaching", reportingToId: "desig-hod", description: "Handles secondary and higher secondary classes.", status: "Active" },
  { id: "desig-tgt", code: "TGT", name: "Trained Graduate Teacher", departmentId: "dept-math", staffType: "Teaching", reportingToId: "desig-hod", description: "Handles middle school instruction.", status: "Active" },
  { id: "desig-prt", code: "PRT", name: "Primary Teacher", departmentId: "dept-acad", staffType: "Teaching", reportingToId: "desig-hod", description: "Handles primary grades.", status: "Active" },
  { id: "desig-lab", code: "LAB", name: "Lab Assistant", departmentId: "dept-sci", staffType: "Teaching", reportingToId: "desig-pgt", description: "Maintains lab equipment and practical prep.", status: "Active" },
  { id: "desig-adm", code: "ADM", name: "Office Administrator", departmentId: "dept-admin", staffType: "Non-Teaching", reportingToId: "desig-prin", description: "Manages daily administrative operations.", status: "Active" },
  { id: "desig-acc", code: "ACC", name: "Senior Accountant", departmentId: "dept-fin", staffType: "Non-Teaching", reportingToId: "desig-prin", description: "Handles accounts, receipts, and audits.", status: "Active" },
  { id: "desig-lib", code: "LIBR", name: "Librarian", departmentId: "dept-lib", staffType: "Non-Teaching", reportingToId: "desig-adm", description: "Manages books and circulation logs.", status: "Active" },
  { id: "desig-rec", code: "REC", name: "Front Desk Executive", departmentId: "dept-admin", staffType: "Non-Teaching", reportingToId: "desig-adm", description: "Handles visitors and enquiries.", status: "Inactive" },
];

const PALETTE = [
  { bg: "#DBEAFE", color: "#1D4ED8" },
  { bg: "#DCFCE7", color: "#15803D" },
  { bg: "#F3E8FF", color: "#7E22CE" },
  { bg: "#FEF3C7", color: "#B45309" },
  { bg: "#FFE4E6", color: "#BE123C" },
  { bg: "#CCFBF1", color: "#0F766E" },
];

function mkInitials(name) {
  return String(name || "ST")
    .replace(/^Dr\.\s*/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export const MOCK_STAFF = [
  {
    id: "stf-101",
    employeeId: "EMP-2026-001",
    name: "Dr. Meera Kulkarni",
    email: "meera.kulkarni@greenwood.edu",
    mobile: "+91 98201 11223",
    department: "Academics & Teaching",
    designation: "Head of Department",
    staffType: "Teaching",
    employmentType: "Permanent",
    workShift: "Morning",
    gender: "Female",
    dob: "1982-04-12",
    bloodGroup: "O+",
    joiningDate: "2018-06-01",
    reportingManager: "Principal",
    primarySubject: "English",
    status: "Active",
    address: "14 Shivaji Nagar, Pune, Maharashtra 411005",
    permanentAddress: "14 Shivaji Nagar, Pune, Maharashtra 411005",
    emergencyContact: "Vikram Kulkarni (+91 98201 99887)",
    qualifications: [
      { qualification: "Ph.D. English Literature", university: "Savitribai Phule Pune University", year: "2012", result: "Awarded" },
      { qualification: "B.Ed.", university: "Mumbai University", year: "2008", result: "81%" },
    ],
    experiences: [
      { organisation: "St. Xavier's High School", designation: "Senior English Teacher", from: "2012-06-01", to: "2018-05-15" },
    ],
    bankName: "HDFC Bank",
    accountNo: "501002348791",
    ifsc: "HDFC0000148",
    pan: "ABCPK1234M",
    aadhaar: "456789012345",
    uan: "100987654321",
    documents: [
      { name: "Staff Photograph", fileName: "meera_photo.jpg", status: "Uploaded" },
      { name: "PAN Card", fileName: "meera_pan.pdf", status: "Uploaded" },
      { name: "Educational Certificates", fileName: "phd_certificate.pdf", status: "Uploaded" },
      { name: "Appointment Letter", fileName: "", status: "Pending" },
    ],
  },
  {
    id: "stf-102",
    employeeId: "EMP-2026-002",
    name: "Rajesh Verma",
    email: "rajesh.verma@greenwood.edu",
    mobile: "+91 98112 33445",
    department: "Science & Laboratories",
    designation: "Senior Teacher (PGT)",
    staffType: "Teaching",
    employmentType: "Permanent",
    workShift: "Morning",
    gender: "Male",
    dob: "1986-09-21",
    bloodGroup: "B+",
    joiningDate: "2020-07-10",
    reportingManager: "Dr. Meera Kulkarni",
    primarySubject: "Physics",
    status: "Active",
    address: "22 Kothrud Road, Pune, Maharashtra 411038",
    permanentAddress: "22 Kothrud Road, Pune, Maharashtra 411038",
    emergencyContact: "Sunita Verma (+91 98112 55667)",
    qualifications: [{ qualification: "M.Sc. Physics", university: "Delhi University", year: "2010", result: "78%" }],
    experiences: [{ organisation: "DPS Pune", designation: "PGT Physics", from: "2015-04-01", to: "2020-06-30" }],
    bankName: "State Bank of India",
    accountNo: "309876541203",
    ifsc: "SBIN0004561",
    pan: "BCKPV5678L",
    aadhaar: "678901234567",
    uan: "100234567890",
    documents: [
      { name: "Identity Proof", fileName: "rajesh_aadhaar.pdf", status: "Uploaded" },
      { name: "Experience Certificates", fileName: "dps_exp.pdf", status: "Uploaded" },
    ],
  },
  {
    id: "stf-103",
    employeeId: "EMP-2026-003",
    name: "Ananya Deshmukh",
    email: "ananya.deshmukh@greenwood.edu",
    mobile: "+91 97654 22110",
    department: "Mathematics",
    designation: "Trained Graduate Teacher",
    staffType: "Teaching",
    employmentType: "Probation",
    workShift: "Morning",
    gender: "Female",
    dob: "1993-11-05",
    bloodGroup: "A+",
    joiningDate: "2025-06-15",
    reportingManager: "Dr. Meera Kulkarni",
    primarySubject: "Mathematics",
    status: "Active",
    address: "8 Baner Link Road, Pune",
    permanentAddress: "8 Baner Link Road, Pune",
    emergencyContact: "Rohan Deshmukh (+91 97654 99001)",
    qualifications: [{ qualification: "M.Sc. Mathematics", university: "Pune University", year: "2016", result: "84%" }],
    experiences: [],
    bankName: "ICICI Bank",
    accountNo: "004501998822",
    ifsc: "ICIC0000045",
    pan: "DFGPD9012K",
    aadhaar: "234567890123",
    uan: "—",
    documents: [{ name: "Educational Certificates", fileName: "msc_math.pdf", status: "Uploaded" }],
  },
  {
    id: "stf-104",
    employeeId: "EMP-2026-004",
    name: "Imran Shaikh",
    email: "imran.shaikh@greenwood.edu",
    mobile: "+91 98901 44556",
    department: "Science & Laboratories",
    designation: "Lab Assistant",
    staffType: "Teaching",
    employmentType: "Contractual",
    workShift: "Afternoon",
    gender: "Male",
    dob: "1995-02-19",
    bloodGroup: "AB+",
    joiningDate: "2024-08-01",
    reportingManager: "Rajesh Verma",
    primarySubject: "Chemistry Lab",
    status: "Active",
    address: "19 Camp Area, Pune",
    permanentAddress: "19 Camp Area, Pune",
    emergencyContact: "Firoz Shaikh (+91 98901 77889)",
    qualifications: [{ qualification: "B.Sc. Chemistry", university: "Pune University", year: "2018", result: "74%" }],
    experiences: [],
    bankName: "Axis Bank",
    accountNo: "918010045612",
    ifsc: "UTIB0000123",
    pan: "GHIPI3456J",
    aadhaar: "345678901234",
    uan: "—",
    documents: [],
  },
  {
    id: "stf-105",
    employeeId: "EMP-2026-005",
    name: "Neha Patil",
    email: "neha.patil@greenwood.edu",
    mobile: "+91 98450 66778",
    department: "Academics & Teaching",
    designation: "Primary Teacher",
    staffType: "Teaching",
    employmentType: "Part-time",
    workShift: "Morning",
    gender: "Female",
    dob: "1991-07-30",
    bloodGroup: "O-",
    joiningDate: "2022-01-10",
    reportingManager: "Dr. Meera Kulkarni",
    primarySubject: "Hindi",
    status: "Inactive",
    address: "5 Aundh Road, Pune",
    permanentAddress: "5 Aundh Road, Pune",
    emergencyContact: "Amit Patil (+91 98450 11220)",
    qualifications: [{ qualification: "B.A. Hindi + D.Ed.", university: "Kolhapur University", year: "2014", result: "76%" }],
    experiences: [],
    bankName: "Bank of Maharashtra",
    accountNo: "601234567890",
    ifsc: "MAHB0000432",
    pan: "JKLPN7890H",
    aadhaar: "567890123456",
    uan: "—",
    documents: [],
  },
  {
    id: "stf-106",
    employeeId: "EMP-2026-006",
    name: "Sandeep Joshi",
    email: "sandeep.joshi@greenwood.edu",
    mobile: "+91 98220 55443",
    department: "Administration",
    designation: "Office Administrator",
    staffType: "Non-Teaching",
    employmentType: "Permanent",
    workShift: "General",
    gender: "Male",
    dob: "1984-03-14",
    bloodGroup: "B-",
    joiningDate: "2019-04-01",
    reportingManager: "Principal",
    primarySubject: "",
    status: "Active",
    address: "11 Deccan Gymkhana, Pune",
    permanentAddress: "11 Deccan Gymkhana, Pune",
    emergencyContact: "Madhuri Joshi (+91 98220 88776)",
    qualifications: [{ qualification: "MBA Administration", university: "Symbiosis University", year: "2009", result: "79%" }],
    experiences: [],
    bankName: "HDFC Bank",
    accountNo: "501009988776",
    ifsc: "HDFC0000148",
    pan: "MNOPJ2345G",
    aadhaar: "789012345678",
    uan: "100456789012",
    documents: [{ name: "Appointment Letter", fileName: "sandeep_appt.pdf", status: "Uploaded" }],
  },
  {
    id: "stf-107",
    employeeId: "EMP-2026-007",
    name: "Priya Nair",
    email: "priya.nair@greenwood.edu",
    mobile: "+91 98600 99112",
    department: "Accounts & Finance",
    designation: "Senior Accountant",
    staffType: "Non-Teaching",
    employmentType: "Permanent",
    workShift: "General",
    gender: "Female",
    dob: "1989-12-08",
    bloodGroup: "A-",
    joiningDate: "2021-02-15",
    reportingManager: "Principal",
    primarySubject: "",
    status: "Active",
    address: "42 Viman Nagar, Pune",
    permanentAddress: "42 Viman Nagar, Pune",
    emergencyContact: "Arun Nair (+91 98600 33221)",
    qualifications: [{ qualification: "M.Com. Accounting", university: "Mumbai University", year: "2012", result: "83%" }],
    experiences: [],
    bankName: "ICICI Bank",
    accountNo: "004501776655",
    ifsc: "ICIC0000045",
    pan: "PQRPN6789F",
    aadhaar: "890123456789",
    uan: "100567890123",
    documents: [{ name: "PAN Card", fileName: "priya_pan.pdf", status: "Uploaded" }],
  },
  {
    id: "stf-108",
    employeeId: "EMP-2026-008",
    name: "Kavita Sharma",
    email: "kavita.sharma@greenwood.edu",
    mobile: "+91 99210 77880",
    department: "Library & Resources",
    designation: "Librarian",
    staffType: "Non-Teaching",
    employmentType: "Contractual",
    workShift: "General",
    gender: "Female",
    dob: "1990-05-25",
    bloodGroup: "O+",
    joiningDate: "2023-09-01",
    reportingManager: "Sandeep Joshi",
    primarySubject: "",
    status: "Active",
    address: "3 Wakad Main Road, Pune",
    permanentAddress: "3 Wakad Main Road, Pune",
    emergencyContact: "Rakesh Sharma (+91 99210 44332)",
    qualifications: [{ qualification: "M.Lib.Sc.", university: "Pune University", year: "2015", result: "80%" }],
    experiences: [],
    bankName: "State Bank of India",
    accountNo: "309811223344",
    ifsc: "SBIN0004561",
    pan: "STUPS1122E",
    aadhaar: "901234567890",
    uan: "—",
    documents: [],
  },
].map((s, idx) => ({
  ...s,
  initials: mkInitials(s.name),
  avatarBg: PALETTE[idx % PALETTE.length].bg,
  avatarColor: PALETTE[idx % PALETTE.length].color,
  isDemo: true,
}));

export const MOCK_LEAVE_TYPES = [
  { id: "lt-cl", name: "Casual Leave", code: "CL", category: "Paid Leave", description: "Short personal leave.", color: "#2563EB", allowHalfDay: true, requireDoc: false, docAfterDays: 0, requireReason: true, status: "Active" },
  { id: "lt-sl", name: "Sick Leave", code: "SL", category: "Paid Leave", description: "Medical/health related leave.", color: "#DC2626", allowHalfDay: true, requireDoc: true, docAfterDays: 2, requireReason: true, status: "Active" },
  { id: "lt-el", name: "Earned Leave", code: "EL", category: "Paid Leave", description: "Accumulated annual leave.", color: "#15803D", allowHalfDay: false, requireDoc: false, docAfterDays: 0, requireReason: true, status: "Active" },
  { id: "lt-ml", name: "Maternity Leave", code: "ML", category: "Paid Leave", description: "Statutory maternity leave.", color: "#7E22CE", allowHalfDay: false, requireDoc: true, docAfterDays: 1, requireReason: true, status: "Active" },
  { id: "lt-lwp", name: "Leave Without Pay", code: "LWP", category: "Unpaid Leave", description: "Unpaid emergency absence.", color: "#64748B", allowHalfDay: true, requireDoc: false, docAfterDays: 0, requireReason: true, status: "Active" },
];

export const MOCK_LEAVE_POLICIES = [
  { id: "lp-1", name: "Casual Leave — All Permanent Staff", leaveTypeId: "lt-cl", yearType: "Academic Year", applicableYear: "2026-2027", effectiveFrom: "2026-04-01", effectiveTo: "2027-03-31", status: "Active", eligibilityScope: "All Staff", departments: [], designations: [], employmentTypes: ["Permanent"], minServiceMonths: 3, allowDuringProbation: false, totalPerYear: 12, frequency: "Yearly", maxPerMonth: 2, minPerApp: 0.5, maxConsecutive: 3, advanceNoticeDays: 1, allowHalfDay: true, allowAdvanceLeave: false, allowNegativeBalance: false, prorateMidYear: true, allowCarryForward: false, maxCarryForward: 0, maxAccumulated: 0, carryExpiry: "N/A", allowEncashment: false, maxEncashable: 0, minBalanceEncash: 0, includeWeeklyHolidays: false, includePublicHolidays: false, sandwichPolicy: false, approvalType: "Single-Level Approval", approvalLevels: ["Head of Department"] },
  { id: "lp-2", name: "Sick Leave — Teaching & Non-Teaching", leaveTypeId: "lt-sl", yearType: "Academic Year", applicableYear: "2026-2027", effectiveFrom: "2026-04-01", effectiveTo: "2027-03-31", status: "Active", eligibilityScope: "All Staff", departments: [], designations: [], employmentTypes: ["Permanent", "Probation"], minServiceMonths: 0, allowDuringProbation: true, totalPerYear: 10, frequency: "Yearly", maxPerMonth: 3, minPerApp: 0.5, maxConsecutive: 7, advanceNoticeDays: 0, allowHalfDay: true, allowAdvanceLeave: false, allowNegativeBalance: false, prorateMidYear: true, allowCarryForward: true, maxCarryForward: 5, maxAccumulated: 20, carryExpiry: "Next Year", allowEncashment: false, maxEncashable: 0, minBalanceEncash: 0, includeWeeklyHolidays: false, includePublicHolidays: false, sandwichPolicy: false, approvalType: "Multi-Level Approval", approvalLevels: ["Head of Department", "Principal"] },
  { id: "lp-3", name: "Earned Leave — Permanent Staff", leaveTypeId: "lt-el", yearType: "Academic Year", applicableYear: "2026-2027", effectiveFrom: "2026-04-01", effectiveTo: "2027-03-31", status: "Active", eligibilityScope: "Teaching Staff", departments: [], designations: [], employmentTypes: ["Permanent"], minServiceMonths: 12, allowDuringProbation: false, totalPerYear: 15, frequency: "Quarterly", maxPerMonth: 5, minPerApp: 1, maxConsecutive: 10, advanceNoticeDays: 7, allowHalfDay: false, allowAdvanceLeave: false, allowNegativeBalance: false, prorateMidYear: true, allowCarryForward: true, maxCarryForward: 10, maxAccumulated: 45, carryExpiry: "3 Years", allowEncashment: true, maxEncashable: 10, minBalanceEncash: 15, includeWeeklyHolidays: true, includePublicHolidays: false, sandwichPolicy: true, approvalType: "Multi-Level Approval", approvalLevels: ["Head of Department", "Principal", "HR Manager"] },
  { id: "lp-4", name: "Leave Without Pay — Contractual", leaveTypeId: "lt-lwp", yearType: "Academic Year", applicableYear: "2026-2027", effectiveFrom: "2026-04-01", effectiveTo: "2027-03-31", status: "Inactive", eligibilityScope: "Non-Teaching Staff", departments: [], designations: [], employmentTypes: ["Contractual"], minServiceMonths: 0, allowDuringProbation: true, totalPerYear: 0, frequency: "Yearly", maxPerMonth: 5, minPerApp: 0.5, maxConsecutive: 15, advanceNoticeDays: 1, allowHalfDay: true, allowAdvanceLeave: false, allowNegativeBalance: true, prorateMidYear: false, allowCarryForward: false, maxCarryForward: 0, maxAccumulated: 0, carryExpiry: "N/A", allowEncashment: false, maxEncashable: 0, minBalanceEncash: 0, includeWeeklyHolidays: false, includePublicHolidays: false, sandwichPolicy: false, approvalType: "Single-Level Approval", approvalLevels: ["HR Manager"] },
];

export const MOCK_LEAVE_APPLICATIONS = [
  { id: "la-1", appNo: "LV-2026-0001", employeeId: "stf-102", empName: "Rajesh Verma", empCode: "EMP-2026-002", initials: "RV", avatarBg: "#DCFCE7", avatarColor: "#15803D", department: "Science & Laboratories", designation: "Senior Teacher (PGT)", staffType: "Teaching", leaveType: "Casual Leave (CL)", duration: "Full Day", fromDate: "2027-01-05", toDate: "2027-01-06", totalDays: 2, availableBalance: 8, appliedOn: "2026-12-29", reason: "Family wedding in Nashik.", status: "Pending" },
  { id: "la-2", appNo: "LV-2026-0002", employeeId: "stf-103", empName: "Ananya Deshmukh", empCode: "EMP-2026-003", initials: "AD", avatarBg: "#F3E8FF", avatarColor: "#7E22CE", department: "Mathematics", designation: "Trained Graduate Teacher", staffType: "Teaching", leaveType: "Sick Leave (SL)", duration: "Full Day", fromDate: "2026-12-30", toDate: "2026-12-31", totalDays: 2, availableBalance: 7, appliedOn: "2026-12-29", reason: "Seasonal fever and medical rest.", docName: "medical_note.pdf", status: "Pending" },
  { id: "la-3", appNo: "LV-2026-0003", employeeId: "stf-107", empName: "Priya Nair", empCode: "EMP-2026-007", initials: "PN", avatarBg: "#DBEAFE", avatarColor: "#1D4ED8", department: "Accounts & Finance", designation: "Senior Accountant", staffType: "Non-Teaching", leaveType: "Half Day (First Half)", duration: "Half Day", halfDaySlot: "First Half", fromDate: "2027-01-02", toDate: "2027-01-02", totalDays: 0.5, availableBalance: 10, appliedOn: "2026-12-30", reason: "Bank appointment.", status: "Pending" },
  { id: "la-4", appNo: "LV-2026-0004", employeeId: "stf-101", empName: "Dr. Meera Kulkarni", empCode: "EMP-2026-001", initials: "MK", avatarBg: "#DBEAFE", avatarColor: "#1D4ED8", department: "Academics & Teaching", designation: "Head of Department", staffType: "Teaching", leaveType: "Earned Leave (EL)", duration: "Full Day", fromDate: "2026-12-20", toDate: "2026-12-22", totalDays: 3, availableBalance: 12, appliedOn: "2026-12-10", reason: "Academic conference travel.", status: "Approved", decidedBy: "Principal", decidedOn: "2026-12-12", remarks: "Approved; hand over timetable duties." },
  { id: "la-5", appNo: "LV-2026-0005", employeeId: "stf-106", empName: "Sandeep Joshi", empCode: "EMP-2026-006", initials: "SJ", avatarBg: "#CCFBF1", avatarColor: "#0F766E", department: "Administration", designation: "Office Administrator", staffType: "Non-Teaching", leaveType: "Casual Leave (CL)", duration: "Full Day", fromDate: "2026-12-15", toDate: "2026-12-16", totalDays: 2, availableBalance: 9, appliedOn: "2026-12-12", reason: "Personal errand.", status: "Rejected", decidedBy: "Principal", decidedOn: "2026-12-13", remarks: "Inspection week — reschedule if possible." },
  { id: "la-6", appNo: "LV-2026-0006", employeeId: "stf-104", empName: "Imran Shaikh", empCode: "EMP-2026-004", initials: "IS", avatarBg: "#FEF3C7", avatarColor: "#B45309", department: "Science & Laboratories", designation: "Lab Assistant", staffType: "Teaching", leaveType: "Leave Without Pay (LWP)", duration: "Full Day", fromDate: "2026-12-18", toDate: "2026-12-18", totalDays: 1, availableBalance: 0, appliedOn: "2026-12-17", reason: "Travel delay.", status: "Cancelled" },
];

export const MOCK_LEAVE_BALANCES = MOCK_STAFF.map((s, idx) => ({
  ...s,
  allocated: 37,
  utilised: [11, 9, 6, 4, 14, 7, 5, 3][idx % 8],
  pending: [0, 2, 2, 0, 0, 0, 0.5, 0][idx % 8],
  available: 37 - [11, 9, 6, 4, 14, 7, 5, 3][idx % 8] - [0, 2, 2, 0, 0, 0, 0.5, 0][idx % 8],
  cl: `${[8, 8, 9, 10, 6, 9, 10, 11][idx % 8]}/12`,
  sl: `${[7, 8, 7, 9, 5, 8, 9, 9][idx % 8]}/10`,
  el: `${[11, 10, 13, 14, 12, 13, 13, 14][idx % 8]}/15`,
}));

export const MOCK_SALARIES = [
  { id: "sal-1", employeeId: "stf-101", empCode: "EMP-2026-001", name: "Dr. Meera Kulkarni", initials: "MK", avatarBg: "#DBEAFE", avatarColor: "#1D4ED8", department: "Academics & Teaching", designation: "Head of Department", staffType: "Teaching", employmentType: "Permanent", basic: 58000, allowances: 24200, gross: 82200, deductions: 8600, net: 73600, effectiveFrom: "2026-04-01" },
  { id: "sal-2", employeeId: "stf-102", empCode: "EMP-2026-002", name: "Rajesh Verma", initials: "RV", avatarBg: "#DCFCE7", avatarColor: "#15803D", department: "Science & Laboratories", designation: "Senior Teacher (PGT)", staffType: "Teaching", employmentType: "Permanent", basic: 46000, allowances: 18400, gross: 64400, deductions: 6900, net: 57500, effectiveFrom: "2026-04-01" },
  { id: "sal-3", employeeId: "stf-103", empCode: "EMP-2026-003", name: "Ananya Deshmukh", initials: "AD", avatarBg: "#F3E8FF", avatarColor: "#7E22CE", department: "Mathematics", designation: "Trained Graduate Teacher", staffType: "Teaching", employmentType: "Probation", basic: 36000, allowances: 12600, gross: 48600, deductions: 4500, net: 44100, effectiveFrom: "2026-06-15" },
  { id: "sal-4", employeeId: "stf-106", empCode: "EMP-2026-006", name: "Sandeep Joshi", initials: "SJ", avatarBg: "#CCFBF1", avatarColor: "#0F766E", department: "Administration", designation: "Office Administrator", staffType: "Non-Teaching", employmentType: "Permanent", basic: 42000, allowances: 15800, gross: 57800, deductions: 5800, net: 52000, effectiveFrom: "2026-04-01" },
  { id: "sal-5", employeeId: "stf-107", empCode: "EMP-2026-007", name: "Priya Nair", initials: "PN", avatarBg: "#DBEAFE", avatarColor: "#1D4ED8", department: "Accounts & Finance", designation: "Senior Accountant", staffType: "Non-Teaching", employmentType: "Permanent", basic: 44000, allowances: 16200, gross: 60200, deductions: 6100, net: 54100, effectiveFrom: "2026-04-01" },
];

export const MOCK_ATTENDANCE_ROWS = [
  { id: "att-1", date: "2026-12-31", empCode: "EMP-2026-001", name: "Dr. Meera Kulkarni", department: "Academics & Teaching", designation: "Head of Department", shift: "Morning", checkIn: "08:15", checkOut: "15:30", hours: "7h 15m", status: "Present", schedIn: "08:30", lateBy: "0m", schedOut: "15:30", earlyBy: "0m", mobile: "+91 98201 11223", leaveStatus: "—" },
  { id: "att-2", date: "2026-12-31", empCode: "EMP-2026-002", name: "Rajesh Verma", department: "Science & Laboratories", designation: "Senior Teacher (PGT)", shift: "Morning", checkIn: "08:48", checkOut: "15:30", hours: "6h 42m", status: "Late", schedIn: "08:30", lateBy: "18m", schedOut: "15:30", earlyBy: "0m", mobile: "+91 98112 33445", leaveStatus: "—" },
  { id: "att-3", date: "2026-12-31", empCode: "EMP-2026-003", name: "Ananya Deshmukh", department: "Mathematics", designation: "Trained Graduate Teacher", shift: "Morning", checkIn: "—", checkOut: "—", hours: "0h 00m", status: "On Leave", schedIn: "08:30", lateBy: "—", schedOut: "15:30", earlyBy: "—", mobile: "+91 97654 22110", leaveStatus: "Pending" },
  { id: "att-4", date: "2026-12-31", empCode: "EMP-2026-004", name: "Imran Shaikh", department: "Science & Laboratories", designation: "Lab Assistant", shift: "Afternoon", checkIn: "12:02", checkOut: "18:00", hours: "5h 58m", status: "Half Day", schedIn: "12:00", lateBy: "2m", schedOut: "18:30", earlyBy: "30m", mobile: "+91 98901 44556", leaveStatus: "—" },
  { id: "att-5", date: "2026-12-31", empCode: "EMP-2026-006", name: "Sandeep Joshi", department: "Administration", designation: "Office Administrator", shift: "General", checkIn: "09:00", checkOut: "17:30", hours: "8h 30m", status: "Present", schedIn: "09:00", lateBy: "0m", schedOut: "17:30", earlyBy: "0m", mobile: "+91 98220 55443", leaveStatus: "—" },
  { id: "att-6", date: "2026-12-31", empCode: "EMP-2026-007", name: "Priya Nair", department: "Accounts & Finance", designation: "Senior Accountant", shift: "General", checkIn: "—", checkOut: "—", hours: "0h 00m", status: "Absent", schedIn: "09:00", lateBy: "—", schedOut: "17:30", earlyBy: "—", mobile: "+91 98600 99112", leaveStatus: "Not Applied" },
];

export const MOCK_ALLOWANCES = [
  { id: "alw-hra", kind: "allowance", code: "HRA", name: "House Rent Allowance", description: "Housing support allowance.", calcType: "Percentage", defaultValue: 20, calcBase: "Basic Salary", frequency: "Monthly", staffScope: "All Staff", departments: [], designations: [], allowOverride: true, showOnSlip: true, status: "Active" },
  { id: "alw-da", kind: "allowance", code: "DA", name: "Dearness Allowance", description: "Cost of living adjustment.", calcType: "Percentage", defaultValue: 12, calcBase: "Basic Salary", frequency: "Monthly", staffScope: "All Staff", departments: [], designations: [], allowOverride: false, showOnSlip: true, status: "Active" },
  { id: "alw-conv", kind: "allowance", code: "CONV", name: "Conveyance Allowance", description: "Local commute support.", calcType: "Fixed Amount", defaultValue: 2000, calcBase: "—", frequency: "Monthly", staffScope: "All Staff", departments: [], designations: [], allowOverride: true, showOnSlip: true, status: "Active" },
  { id: "alw-med", kind: "allowance", code: "MED", name: "Medical Allowance", description: "Annual medical reimbursement.", calcType: "Fixed Amount", defaultValue: 1500, calcBase: "—", frequency: "Monthly", staffScope: "Teaching Staff", departments: [], designations: [], allowOverride: true, showOnSlip: true, status: "Active" },
  { id: "alw-spl", kind: "allowance", code: "SPL", name: "Special Responsibility Allowance", description: "For department heads and coordinators.", calcType: "Fixed Amount", defaultValue: 3500, calcBase: "—", frequency: "Monthly", staffScope: "Specific Designations", departments: [], designations: ["Head of Department"], allowOverride: true, showOnSlip: true, status: "Inactive" },
];

export const MOCK_DEDUCTIONS = [
  { id: "ded-cant", kind: "deduction", code: "CANT", name: "Canteen Deduction", description: "Optional monthly meal plan.", calcType: "Fixed Amount", defaultValue: 800, calcBase: "—", frequency: "Monthly", staffScope: "All Staff", departments: [], designations: [], allowOverride: true, showOnSlip: true, status: "Active" },
  { id: "ded-bus", kind: "deduction", code: "TRNS", name: "Staff Transport Deduction", description: "School bus commute fee.", calcType: "Fixed Amount", defaultValue: 1200, calcBase: "—", frequency: "Monthly", staffScope: "All Staff", departments: [], designations: [], allowOverride: true, showOnSlip: true, status: "Active" },
  { id: "ded-wel", kind: "deduction", code: "SWF", name: "Staff Welfare Fund", description: "Annual staff welfare contribution.", calcType: "Percentage", defaultValue: 1, calcBase: "Basic Salary", frequency: "Monthly", staffScope: "All Staff", departments: [], designations: [], allowOverride: false, showOnSlip: true, status: "Active" },
  { id: "ded-unif", kind: "deduction", code: "UNIF", name: "Uniform Recovery", description: "One-time uniform cost recovery.", calcType: "Fixed Amount", defaultValue: 1500, calcBase: "—", frequency: "One-Time", staffScope: "Non-Teaching Staff", departments: [], designations: [], allowOverride: true, showOnSlip: true, status: "Inactive" },
];

export const MOCK_PAYROLL_HISTORY = [
  { id: "pay-1", refNo: "PAY-2026-11", month: "November 2026", fy: "2026-2027", department: "All Departments", employees: 5, gross: 313200, deductions: 31900, net: 281300, processedBy: "School Admin", status: "Paid" },
  { id: "pay-2", refNo: "PAY-2026-10", month: "October 2026", fy: "2026-2027", department: "All Departments", employees: 5, gross: 313200, deductions: 31900, net: 281300, processedBy: "School Admin", status: "Paid" },
  { id: "pay-3", refNo: "PAY-2026-09", month: "September 2026", fy: "2026-2027", department: "All Departments", employees: 5, gross: 311000, deductions: 31400, net: 279600, processedBy: "HR Manager", status: "Finalised" },
  { id: "pay-4", refNo: "PAY-2026-12", month: "December 2026", fy: "2026-2027", department: "All Departments", employees: 5, gross: 313200, deductions: 31900, net: 281300, processedBy: "School Admin", status: "Under Review" },
];

function maskValue(value, keep = 4) {
  const s = String(value || "").trim();
  if (!s || s === "—") return "—";
  if (s.length <= keep) return "*".repeat(s.length);
  return `${"*".repeat(Math.max(4, s.length - keep))}${s.slice(-keep)}`;
}

// Placeholder breakdown rows strictly for A4 Salary Slip UI preview (no statutory calculations).
export const MOCK_SALARY_SLIPS = MOCK_STAFF.map((staff, idx) => {
  const sal = MOCK_SALARIES.find((r) => r.employeeId === staff.id);
  const statusMap = {
    "stf-101": "Generated",
    "stf-102": "Generated",
    "stf-103": "Pending",
    "stf-106": "Pending",
    "stf-107": "On Hold",
  };
  const slipStatus = sal ? statusMap[staff.id] || "Pending" : "Payroll Not Finalised";
  const basic = sal ? sal.basic : 0;
  const hra = sal ? Math.round(sal.allowances * 0.45) : 0;
  const da = sal ? Math.round(sal.allowances * 0.25) : 0;
  const conv = sal ? Math.round(sal.allowances * 0.12) : 0;
  const med = sal ? Math.round(sal.allowances * 0.08) : 0;
  const special = sal ? Math.max(0, sal.allowances - hra - da - conv - med) : 0;

  const pf = sal ? Math.round(sal.deductions * 0.35) : 0;
  const pt = sal ? 200 : 0;
  const esic = sal ? 0 : 0;
  const tds = sal ? Math.round(sal.deductions * 0.35) : 0;
  const loan = sal ? Math.max(0, sal.deductions - pf - pt - esic - tds) : 0;

  return {
    id: `slip-${staff.id}`,
    employeeId: staff.id,
    empCode: staff.employeeId,
    name: staff.name,
    initials: staff.initials,
    avatarBg: staff.avatarBg,
    avatarColor: staff.avatarColor,
    department: staff.department,
    designation: staff.designation,
    staffType: staff.staffType,
    employmentType: staff.employmentType,
    joiningDate: staff.joiningDate,
    bankName: staff.bankName || "—",
    maskedAccountNo: maskValue(staff.accountNo, 4),
    maskedPan: maskValue(staff.pan, 4),
    maskedUan: maskValue(staff.uan, 4),
    maskedEsic: staff.id === "stf-104" ? "******4821" : "—",
    paymentMode: "Bank Transfer (NEFT)",
    payrollFinalised: Boolean(sal),
    slipStatus,
    slipNumber: sal ? `SLIP/2026-12/${String(idx + 1).padStart(3, "0")}` : "—",
    issueDate: slipStatus === "Generated" ? "31-12-2026" : "Pending",
    attendance: {
      workingDays: 26,
      presentDays: sal ? [25, 24, 23, 22, 26, 25, 24, 22][idx % 8] : 0,
      paidLeave: sal ? [1, 2, 2, 0, 0, 1, 1, 0][idx % 8] : 0,
      unpaidLeave: sal ? [0, 0, 1, 0, 0, 0, 1, 0][idx % 8] : 0,
      payableDays: sal ? [26, 26, 25, 22, 26, 26, 25, 22][idx % 8] : 0,
    },
    earnings: sal
      ? [
          { label: "Basic Salary", amount: basic },
          { label: "House Rent Allowance", amount: hra },
          { label: "Dearness Allowance", amount: da },
          { label: "Conveyance Allowance", amount: conv },
          { label: "Medical Allowance", amount: med },
          { label: "Special Allowance", amount: special },
          { label: "Other Earnings", amount: 0 },
        ]
      : [],
    deductions: sal
      ? [
          { label: "Provident Fund", amount: pf },
          { label: "Professional Tax", amount: pt },
          { label: "ESIC", amount: esic },
          { label: "TDS", amount: tds },
          { label: "Loan Recovery", amount: loan },
          { label: "Other Deductions", amount: 0 },
        ]
      : [],
    gross: sal ? sal.gross : 0,
    totalDeductions: sal ? sal.deductions : 0,
    net: sal ? sal.net : 0,
  };
});
