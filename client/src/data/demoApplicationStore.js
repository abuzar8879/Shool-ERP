import { MOCK_APPLICATIONS } from "./mockDemoData.js";

const SESSION_KEY = "ps_demo_submitted_apps_v1";
const OVERRIDES_KEY = "ps_demo_app_overrides_v1";
const DRAFT_KEY = "ps_demo_registration_draft_v1";

// Demo parent account identity for frontend-only portal preview
export const DEMO_PARENT_ACCOUNT = {
  id: "parent-sharma-family",
  username: "2627101",
  name: "Rajesh Sharma",
  email: "rajesh.sharma@example.in",
  mobile: "9876543210",
  schoolName: "Greenwood Public School",
  linkedAppIds: ["app-2026-001", "app-2026-anaya"],
};

// Realistic second sibling linked to Rajesh Sharma (does not disturb other mock applicants)
const ANAYA_SHARMA_APPLICATION = {
  id: "app-2026-anaya",
  applicationNo: "APP-2026-006",
  parentAccountId: DEMO_PARENT_ACCOUNT.id,
  applicantName: "Anaya Sharma",
  firstName: "Anaya",
  middleName: "Rajesh",
  lastName: "Sharma",
  dob: "2023-03-18",
  gender: "Female",
  age: "3 Years 9 Months",
  className: "Nursery",
  sectionName: "A",
  branchId: "main-campus",
  branchName: "Main Campus",
  academicYearId: "ay-2026-27",
  academicYear: "2026-2027",
  applicationDate: "2026-12-04",
  status: "CONFIRMED",
  medium: "English",
  admissionType: "Fresh Admission",
  placeOfBirth: "Pune, Maharashtra",
  nationality: "Indian",
  religion: "Hindu",
  category: "General",
  motherTongue: "Hindi",
  bloodGroup: "O+",
  apaarMasked: "Not Applicable",
  studentMobile: "—",
  email: "rajesh.sharma@example.in",
  medicalInfo: "None",
  guardianName: "Rajesh Sharma",
  motherName: "Priya Sharma",
  relationship: "Father",
  mobile: "9876543210",
  address: "Flat 402, Greenwood Residency, Kothrud, Pune 411038",
  noPreviousSchool: true,
  correspondenceAddress: {
    line1: "Flat 402, Greenwood Residency, Kothrud",
    landmark: "Near Karve Statue",
    city: "Pune",
    taluka: "Pune City",
    district: "Pune",
    state: "Maharashtra",
    country: "India",
    pinCode: "411038",
  },
  permanentAddress: {
    line1: "Flat 402, Greenwood Residency, Kothrud",
    landmark: "Near Karve Statue",
    city: "Pune",
    taluka: "Pune City",
    district: "Pune",
    state: "Maharashtra",
    country: "India",
    pinCode: "411038",
  },
  parents: {
    father: {
      name: "Rajesh Sharma",
      relationship: "Father",
      qualification: "B.E. (Computer Science)",
      occupation: "Software Engineer",
      designation: "Senior Tech Lead",
      annualIncome: 1850000,
      mobile: "9876543210",
      email: "rajesh.sharma@example.in",
      officeAddress: "Tower B, Hinjewadi Phase 2, Pune",
    },
    mother: {
      name: "Priya Sharma",
      relationship: "Mother",
      qualification: "M.Com",
      occupation: "Chartered Accountant",
      designation: "Audit Manager",
      annualIncome: 1200000,
      mobile: "9876543211",
      email: "priya.sharma@example.in",
      officeAddress: "FC Road, Pune",
    },
    guardian: { name: "—", relationship: "—" },
  },
  previousEducation: {
    schoolName: "Not Applicable",
    board: "Not Applicable",
    previousClass: "Not Applicable",
    academicYear: "Not Applicable",
    medium: "Not Applicable",
    marksObtained: "Not Applicable",
    maxMarks: "Not Applicable",
    percentage: "Not Applicable",
    result: "Not Applicable",
    lcNumber: "Not Applicable",
  },
  siblings: [{ name: "Aarav Sharma", admissionNo: "APP-2026-001", className: "Class 1", division: "—", relationship: "Brother" }],
  documents: [
    { id: "doc-aadhaar", name: "Student Aadhaar Card", required: false, formats: ["PDF", "JPG"], fileName: "anaya_aadhaar.pdf", status: "Verified", verified: true },
    { id: "doc-student-photo", name: "Student Photo", required: true, formats: ["JPG", "PNG"], fileName: "anaya_photo.jpg", status: "Verified", verified: true },
    { id: "doc-father-photo", name: "Father Photo", required: true, formats: ["JPG", "PNG"], fileName: "rajesh_photo.jpg", status: "Verified", verified: true },
    { id: "doc-mother-photo", name: "Mother Photo", required: true, formats: ["JPG", "PNG"], fileName: "priya_photo.jpg", status: "Verified", verified: true },
    { id: "doc-birth-cert", name: "Birth Certificate", required: true, formats: ["PDF", "JPG"], fileName: "anaya_birth_cert.pdf", status: "Verified", verified: true },
  ],
  assessment: {
    examEnabled: false,
    examDate: "Not Applicable",
    marksObtained: "",
    maxMarks: "N/A",
    interviewEnabled: false,
    interviewDate: "Not Applicable",
    interviewResult: "Not Applicable",
    meritPosition: "Direct Admission",
    decision: "Approved",
  },
  fees: {
    formFee: 0,
    formFeePaid: false,
    paymentStatus: "Paid",
    admissionFee: 15000,
    paidAmount: 15000,
    receiptNo: "ADM-2026-0118",
    paymentMethod: "UPI",
    transactionId: "TXN-2026-884120",
    paidDate: "2026-12-12",
  },
  history: [
    { date: "12 Dec, 04:15 PM", action: "Admission Confirmed", by: "School Admin", note: "Section A assigned · Admission fee ₹15,000 paid." },
    { date: "08 Dec, 11:30 AM", action: "Application Approved", by: "Principal", note: "All mandatory documents verified." },
    { date: "04 Dec, 10:05 AM", action: "Application Registered", by: "Online Registration", note: "No registration fee required (₹0)." },
  ],
};

// On a full page reload of the main app, restore original sample data.
try {
  const navEntry = performance.getEntriesByType?.("navigation")?.[0];
  if (
    navEntry &&
    navEntry.type === "reload" &&
    !window.location.pathname.startsWith("/application-form/")
  ) {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(OVERRIDES_KEY);
  }
} catch {
  // ignore performance API errors
}

function readSubmitted() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeSubmitted(list) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors for oversized demo files
  }
}

function readOverrides() {
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeOverrides(map) {
  try {
    localStorage.setItem(OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

function normalizeParentDemoEnhancements(app) {
  // Only Aarav Sharma (app-2026-001) and Anaya Sharma (app-2026-anaya) belong to Rajesh Sharma.
  // All other mock applications remain untouched in the shared store.
  if (app.id === "app-2026-001") {
    const docs = [
      { id: "doc-aadhaar", name: "Student Aadhaar Card", required: false, formats: ["PDF", "JPG"], fileName: "", status: "Not uploaded", verified: false },
      { id: "doc-student-photo", name: "Student Photo", required: true, formats: ["JPG", "PNG"], fileName: "aarav_photo.jpg", status: "Verified", verified: true },
      { id: "doc-father-photo", name: "Father Photo", required: true, formats: ["JPG", "PNG"], fileName: "rajesh_photo.jpg", status: "Verified", verified: true },
      {
        id: "doc-mother-photo",
        name: "Mother Photo",
        required: true,
        formats: ["JPG", "PNG"],
        fileName: "mother_photo_blurry.jpg",
        status: "Rejected",
        verified: false,
        rejectionReason: "Document image is blurry. Please upload a clear scan.",
      },
      { id: "doc-birth-cert", name: "Birth Certificate", required: true, formats: ["PDF", "JPG"], fileName: "aarav_birth_cert.pdf", status: "Under review", verified: false },
    ];
    return {
      ...app,
      parentAccountId: DEMO_PARENT_ACCOUNT.id,
      documents: docs,
    };
  }
  return app;
}

export function getDemoApplications() {
  const submitted = readSubmitted();
  const overrides = readOverrides();
  const base = [
    ...MOCK_APPLICATIONS.map((a) => normalizeParentDemoEnhancements({ ...a })),
    { ...ANAYA_SHARMA_APPLICATION },
  ];
  return [...submitted, ...base].map((app) => {
    const patch = overrides[app.id];
    if (!patch) return app;
    return {
      ...app,
      ...patch,
      documents: patch.documents ?? app.documents,
      fees: patch.fees ? { ...app.fees, ...patch.fees } : app.fees,
      history: patch.history ?? app.history,
    };
  });
}

export function getDemoApplicationById(idOrNo) {
  const decoded = decodeURIComponent(idOrNo || "");
  return getDemoApplications().find((a) => a.id === decoded || a.applicationNo === decoded) || null;
}

export function getDemoApplicationsForParent(parentAccountId = DEMO_PARENT_ACCOUNT.id) {
  return getDemoApplications().filter(
    (app) => app.parentAccountId === parentAccountId || DEMO_PARENT_ACCOUNT.linkedAppIds.includes(app.id)
  );
}

export function addDemoApplication(newApp) {
  const submitted = readSubmitted();
  const next = [newApp, ...submitted];
  writeSubmitted(next);
  return newApp;
}

export function updateDemoApplication(appId, patch) {
  const submitted = readSubmitted();
  const subIdx = submitted.findIndex((a) => a.id === appId);
  if (subIdx >= 0) {
    const next = [...submitted];
    next[subIdx] = { ...next[subIdx], ...patch };
    writeSubmitted(next);
    return next[subIdx];
  }
  const overrides = readOverrides();
  overrides[appId] = { ...(overrides[appId] || {}), ...patch };
  writeOverrides(overrides);
  return getDemoApplicationById(appId);
}

export function saveRegistrationDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function loadRegistrationDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearRegistrationDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function maskIdentifier(val) {
  const raw = String(val || "").trim();
  if (!raw || raw === "Not Provided" || raw === "Not Applicable" || raw === "—") {
    return raw || "Not Provided";
  }
  const digits = raw.replace(/\s+/g, "");
  if (digits.startsWith("XXXX")) return digits;
  const tail = digits.slice(-4);
  return `XXXX-XXXX-${tail}`;
}
