import { MOCK_APPLICATIONS } from "./mockDemoData.js";

const SESSION_KEY = "ps_demo_submitted_apps_v1";
const OVERRIDES_KEY = "ps_demo_app_overrides_v1";
const DRAFT_KEY = "ps_demo_registration_draft_v1";
const ACCOUNTS_KEY = "ps_demo_student_accounts_v1";
const ACTIVE_STUDENT_SESSION_KEY = "ps_demo_student_session_v1";
const ENQUIRY_PREFILL_PREFIX = "ps_demo_enquiry_prefill_";
const ENQUIRY_LINKS_KEY = "ps_demo_enquiry_links_v1";
const STORE_PING_KEY = "ps_demo_store_ping_v1";
const STORE_EVENT_NAME = "ps-demo-store-change";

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

// Persist demo applications, overrides, and generated student credentials across reloads and tabs.
// Existing MOCK_APPLICATIONS remain untouched as the baseline seed list.

function readJson(storage, key, fallback) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[PowerStudent] Could not persist ${key} to browser storage (quota exceeded?):`, err?.message || err);
    return false;
  }
}

export function notifyDemoStoreChange() {
  try {
    localStorage.setItem(STORE_PING_KEY, String(Date.now()));
  } catch {
    // ignore
  }
  try {
    window.dispatchEvent(new Event(STORE_EVENT_NAME));
  } catch {
    // ignore
  }
}

export function subscribeDemoStoreChange(callback) {
  const onLocal = () => callback();
  const onStorage = (e) => {
    if (
      !e.key ||
      e.key === SESSION_KEY ||
      e.key === OVERRIDES_KEY ||
      e.key === ACCOUNTS_KEY ||
      e.key === ENQUIRY_LINKS_KEY ||
      e.key === STORE_PING_KEY
    ) {
      callback();
    }
  };
  const onFocus = () => callback();
  window.addEventListener(STORE_EVENT_NAME, onLocal);
  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", onFocus);
  return () => {
    window.removeEventListener(STORE_EVENT_NAME, onLocal);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", onFocus);
  };
}

function readSubmitted() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getLocallySubmittedApplications() {
  return readSubmitted();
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

async function postJson(url, method, body) {
  try {
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      console.warn(`[PowerStudent] Demo sync ${method} ${url} failed with HTTP ${res.status}`);
      return null;
    }
    return await res.json().catch(() => null);
  } catch (err) {
    console.warn(`[PowerStudent] Demo sync ${method} ${url} network error:`, err?.message || err);
    return null;
  }
}

let syncInFlight = null;

export async function syncDemoStoreWithServer() {
  if (syncInFlight) return syncInFlight;
  syncInFlight = (async () => {
    try {
      const localAccounts = readJson(localStorage, ACCOUNTS_KEY, []);
      const localApps = readSubmitted();
      const localOverrides = readOverrides();
      const localLinks = readJson(localStorage, ENQUIRY_LINKS_KEY, {});

      const remote = await postJson("/api/public/demo-portal/sync", "POST", {
        accounts: localAccounts,
        applications: localApps,
        overrides: localOverrides,
        enquiryLinks: localLinks,
      });
      if (!remote) return null;

      // Merge remote applications into localStorage (server wins so cross-window edits always appear)
      if (Array.isArray(remote.applications)) {
        const mergedApps = new Map();
        for (const a of localApps) if (a?.id) mergedApps.set(a.id, a);
        for (const a of remote.applications) if (a?.id) mergedApps.set(a.id, a);
        writeSubmitted([...mergedApps.values()]);
      }
      if (remote.overrides && typeof remote.overrides === "object") {
        writeOverrides({ ...localOverrides, ...remote.overrides });
      }
      if (remote.enquiryLinks && typeof remote.enquiryLinks === "object") {
        writeJson(localStorage, ENQUIRY_LINKS_KEY, { ...localLinks, ...remote.enquiryLinks });
      }

      window.dispatchEvent(new Event(STORE_EVENT_NAME));
      return remote;
    } finally {
      syncInFlight = null;
    }
  })();
  return syncInFlight;
}

export async function refreshDemoStoreFromServer() {
  try {
    const res = await fetch("/api/public/demo-portal/state");
    if (!res.ok) return null;
    const remote = await res.json();
    if (Array.isArray(remote.applications)) {
      const localApps = readSubmitted();
      const merged = new Map();
      for (const a of localApps) if (a?.id) merged.set(a.id, a);
      for (const a of remote.applications) if (a?.id) merged.set(a.id, a);
      writeSubmitted([...merged.values()]);
    }
    if (remote.overrides && typeof remote.overrides === "object") {
      writeOverrides({ ...readOverrides(), ...remote.overrides });
    }
    if (remote.enquiryLinks && typeof remote.enquiryLinks === "object") {
      writeJson(localStorage, ENQUIRY_LINKS_KEY, { ...readJson(localStorage, ENQUIRY_LINKS_KEY, {}), ...remote.enquiryLinks });
    }
    window.dispatchEvent(new Event(STORE_EVENT_NAME));
    return remote;
  } catch {
    return null;
  }
}

export function addDemoApplication(newApp) {
  const submitted = readSubmitted();
  const next = [newApp, ...submitted.filter((a) => a.id !== newApp.id)];
  writeSubmitted(next);
  notifyDemoStoreChange();
  postJson("/api/public/demo-portal/applications", "POST", newApp);
  return newApp;
}

function isDocUploadedLocal(d) {
  if (!d) return false;
  const s = String(d.status || "").toLowerCase();
  const fn = String(d.fileName || "").trim().toLowerCase();
  const hasFile = Boolean(d.dataUrl) || (Boolean(fn) && fn !== "—" && fn !== "not uploaded" && fn !== "not uploaded yet");
  return hasFile && s !== "not uploaded" && s !== "not submitted";
}

function mergeDocumentsSafe(currentDocs, patchDocs) {
  if (!Array.isArray(patchDocs)) return currentDocs;
  if (!Array.isArray(currentDocs) || currentDocs.length === 0) return patchDocs;
  const byKey = new Map();
  const docKey = (d) => String(d?.id || d?.name || "").trim().toLowerCase();
  currentDocs.forEach((d) => byKey.set(docKey(d), d));
  patchDocs.forEach((incoming) => {
    const k = docKey(incoming);
    const existing = byKey.get(k);
    if (existing && isDocUploadedLocal(existing) && !isDocUploadedLocal(incoming)) {
      return;
    }
    byKey.set(k, existing ? { ...existing, ...incoming } : incoming);
  });
  return Array.from(byKey.values());
}

export function updateDemoApplication(appId, patch) {
  const submitted = readSubmitted();
  const subIdx = submitted.findIndex((a) => a.id === appId);
  if (subIdx >= 0) {
    const next = [...submitted];
    const current = next[subIdx];
    next[subIdx] = {
      ...current,
      ...patch,
      documents: patch.documents ? mergeDocumentsSafe(current.documents, patch.documents) : current.documents,
      fees: patch.fees ? { ...(current.fees || {}), ...patch.fees } : current.fees,
      parents: patch.parents ? { ...(current.parents || {}), ...patch.parents } : current.parents,
      correspondenceAddress: patch.correspondenceAddress
        ? { ...(current.correspondenceAddress || {}), ...patch.correspondenceAddress }
        : current.correspondenceAddress,
      permanentAddress: patch.permanentAddress
        ? { ...(current.permanentAddress || {}), ...patch.permanentAddress }
        : current.permanentAddress,
      previousEducation: patch.previousEducation
        ? { ...(current.previousEducation || {}), ...patch.previousEducation }
        : current.previousEducation,
    };
    writeSubmitted(next);
    notifyDemoStoreChange();
    postJson(`/api/public/demo-portal/applications/${encodeURIComponent(appId)}`, "PATCH", patch);
    return next[subIdx];
  }
  const overrides = readOverrides();
  const prevOverride = overrides[appId] || {};
  overrides[appId] = {
    ...prevOverride,
    ...patch,
    fees: patch.fees ? { ...(prevOverride.fees || {}), ...patch.fees } : prevOverride.fees,
  };
  writeOverrides(overrides);
  notifyDemoStoreChange();
  postJson(`/api/public/demo-portal/applications/${encodeURIComponent(appId)}`, "PATCH", patch);
  return getDemoApplicationById(appId);
}

export function computeProfileCompletion(app) {
  if (!app) {
    return {
      profileCompleted: false,
      documentsCompleted: false,
      percent: 0,
      requiredTotal: 0,
      requiredUploaded: 0,
      requiredRejected: 0,
      hasRejectedDocs: false,
    };
  }
  // Existing baseline seed apps without explicit profileCompleted flag are treated as 100% complete.
  const isLegacySeed = app.profileCompleted === undefined;
  const docs = Array.isArray(app.documents) ? app.documents : [];
  const requiredDocs = docs.filter((d) => d.required !== false);
  const requiredTotal = requiredDocs.length;
  const isDocUploaded = (d) => {
    const s = String(d.status || "").toLowerCase();
    const fn = String(d.fileName || "").trim().toLowerCase();
    const hasFile = Boolean(d.dataUrl) || (Boolean(fn) && fn !== "—" && fn !== "not uploaded" && fn !== "not uploaded yet");
    return hasFile && s !== "not uploaded" && s !== "not submitted" && s !== "rejected";
  };
  const requiredUploaded = requiredDocs.filter(isDocUploaded).length;
  const requiredRejected = docs.filter((d) => String(d.status || "").toLowerCase() === "rejected").length;
  const profileCompleted = isLegacySeed ? true : Boolean(app.profileCompleted);
  const documentsCompleted = isLegacySeed
    ? true
    : Boolean(requiredTotal === 0 || (requiredUploaded === requiredTotal && requiredRejected === 0));

  let percent = 0;
  if (profileCompleted && documentsCompleted) percent = 100;
  else if (profileCompleted) percent = 50;
  else percent = 0;

  return {
    profileCompleted,
    documentsCompleted,
    percent,
    requiredTotal,
    requiredUploaded,
    requiredRejected,
    hasRejectedDocs: requiredRejected > 0,
  };
}

export function isAppVisibleToAdmin(app) {
  if (!app) return false;
  if (app.profileCompleted === undefined) return true; // legacy seed apps
  if (app.submittedForVerification) return true; // once 100% reached, stays visible (even if a doc is rejected)
  const status = computeProfileCompletion(app);
  return status.percent === 100;
}

export function getDemoStudentAccounts() {
  return readJson(localStorage, ACCOUNTS_KEY, []);
}

export function registerDemoStudentAccount({ username, password, applicationId, fullName, schoolName }) {
  const accounts = getDemoStudentAccounts().filter(
    (a) => a.username.toLowerCase() !== String(username || "").toLowerCase()
  );
  const account = {
    id: `stu-acc-${Date.now().toString(36)}`,
    username: String(username || "").trim(),
    password: String(password || ""),
    applicationId,
    fullName: fullName || "Student",
    schoolName: schoolName || "Greenwood Public School",
    role: "PARENT_STUDENT",
    createdAt: new Date().toISOString(),
  };
  accounts.unshift(account);
  writeJson(localStorage, ACCOUNTS_KEY, accounts);
  notifyDemoStoreChange();
  postJson("/api/public/demo-portal/accounts", "POST", account);
  return account;
}

export function findDemoStudentByCredentials(username, password) {
  const u = String(username || "").trim().toLowerCase();
  const p = String(password || "");
  if (!u || !p) return null;
  return getDemoStudentAccounts().find(
    (a) => a.username.toLowerCase() === u && a.password === p
  ) || null;
}

export async function loginDemoStudentRemote(username, password) {
  const u = String(username || "").trim();
  const p = String(password || "");
  if (!u || !p) return null;

  // 1. Check server-side shared store first (works across Incognito / other browsers / devices)
  const remote = await postJson("/api/public/demo-portal/login", "POST", { username: u, password: p });
  if (remote?.account) {
    if (remote.application?.id) {
      const submitted = readSubmitted();
      const next = [remote.application, ...submitted.filter((a) => a.id !== remote.application.id)];
      writeSubmitted(next);
    }
    await refreshDemoStoreFromServer();
    return remote.account;
  }

  // 2. Fallback to local browser storage (and push it to server if found!)
  const localMatch = findDemoStudentByCredentials(u, p);
  if (localMatch) {
    await syncDemoStoreWithServer();
    return localMatch;
  }
  return null;
}

export function setActiveDemoStudentSession(account) {
  if (!account) {
    sessionStorage.removeItem(ACTIVE_STUDENT_SESSION_KEY);
    return;
  }
  writeJson(sessionStorage, ACTIVE_STUDENT_SESSION_KEY, {
    id: account.id,
    username: account.username,
    applicationId: account.applicationId,
    fullName: account.fullName,
    schoolName: account.schoolName,
    role: "PARENT_STUDENT",
  });
}

export function getActiveDemoStudentSession() {
  return readJson(sessionStorage, ACTIVE_STUDENT_SESSION_KEY, null);
}

export function clearActiveDemoStudentSession() {
  try {
    sessionStorage.removeItem(ACTIVE_STUDENT_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getDemoApplicationsForStudentSession(session) {
  if (!session?.applicationId) return [];
  const all = getDemoApplications();
  const own = all.filter(
    (app) => app.id === session.applicationId || (session.id && app.studentAccountId === session.id)
  );
  return own;
}

export function saveEnquiryPrefill(enquiry) {
  if (!enquiry?.id) return;
  writeJson(localStorage, `${ENQUIRY_PREFILL_PREFIX}${enquiry.id}`, enquiry);
}

export function loadEnquiryPrefill(enquiryId) {
  if (!enquiryId) return null;
  return readJson(localStorage, `${ENQUIRY_PREFILL_PREFIX}${enquiryId}`, null);
}

export function clearEnquiryPrefill(enquiryId) {
  if (!enquiryId) return;
  try {
    localStorage.removeItem(`${ENQUIRY_PREFILL_PREFIX}${enquiryId}`);
  } catch {
    // ignore
  }
}

export function linkEnquiryToApplication(enquiryId, applicationId) {
  if (!enquiryId || !applicationId) return;
  const links = readJson(localStorage, ENQUIRY_LINKS_KEY, {});
  links[enquiryId] = applicationId;
  writeJson(localStorage, ENQUIRY_LINKS_KEY, links);
  notifyDemoStoreChange();
  postJson("/api/public/demo-portal/enquiry-links", "POST", { enquiryId, applicationId });
}

export function getEnquiryLinks() {
  return readJson(localStorage, ENQUIRY_LINKS_KEY, {});
}

export function splitFullName(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", middleName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], middleName: "", lastName: "" };
  if (parts.length === 2) return { firstName: parts[0], middleName: "", lastName: parts[1] };
  return {
    firstName: parts[0],
    middleName: parts.slice(1, -1).join(" "),
    lastName: parts[parts.length - 1],
  };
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
