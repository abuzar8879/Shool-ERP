/**
 * Shared frontend store for Document Repository.
 * Merges documents already collected on Admission Applications with
 * repository/admin uploads persisted in localStorage (metadata) + IndexedDB (file blobs).
 */

import { getDemoApplications } from "./demoApplicationStore.js";
import { getAdmissionSettings } from "./admissionSettingsStore.js";

const META_STORAGE_KEY = "ps_student_documents_meta_v1";
const IDB_NAME = "powerstudent_student_docs_db";
const IDB_STORE = "files";

const listeners = new Set();

export const OPTIONAL_EXTRA_DOC_TYPES = [
  "Previous School Marksheet",
  "Leaving Certificate",
  "Transfer Certificate",
  "Caste Certificate",
  "Income Certificate",
  "Domicile Certificate",
  "Address Proof",
  "Medical Certificate",
  "Other Documents",
];

function readMeta() {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return { docs: [] };
    const parsed = JSON.parse(raw);
    return { docs: Array.isArray(parsed?.docs) ? parsed.docs : [] };
  } catch {
    return { docs: [] };
  }
}

let state = readMeta();

function persistMeta() {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeDocumentStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// --- IndexedDB helpers for binary file storage ---
function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveFileToIdb(key, dataUrl) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore if IndexedDB is blocked
  }
}

export async function getFileFromIdb(key) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || "");
      req.onerror = () => reject(req.error);
    });
  } catch {
    return "";
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

function normalizeStatus(raw) {
  const s = String(raw || "").trim().toUpperCase();
  if (s === "APPROVED" || s === "VERIFIED") return "Verified";
  if (s === "REJECTED") return "Rejected";
  if (s === "NOT_UPLOADED" || s === "MISSING") return "Not Uploaded";
  return "Pending Verification";
}

export function getDynamicDocumentTypes(scope = {}) {
  const settings = getAdmissionSettings(scope);
  const configured = (settings?.documents || []).map((d) => ({
    name: d.name,
    formats: d.formats || ["PDF", "JPG", "PNG"],
    required: Boolean(d.required),
    fromSettings: true,
  }));
  const seen = new Set(configured.map((d) => d.name.toLowerCase()));
  OPTIONAL_EXTRA_DOC_TYPES.forEach((name) => {
    if (!seen.has(name.toLowerCase())) {
      configured.push({
        name,
        formats: ["PDF", "JPG", "JPEG", "PNG"],
        required: false,
        fromSettings: false,
      });
    }
  });
  return configured;
}

function mapApplicationDocsForStudent(student) {
  if (!student) return [];
  const apps = getDemoApplications() || [];
  const matched = apps.find(
    (a) =>
      String(a.id) === String(student.id) ||
      (student.admissionNo && a.admissionNo === student.admissionNo) ||
      (student.name && a.applicantName?.toLowerCase() === student.name.toLowerCase() && student.dob && a.dob === student.dob)
  );
  if (!matched || !Array.isArray(matched.documents)) return [];

  return matched.documents.map((doc, idx) => ({
    id: `appdoc-${matched.id}-${doc.id || idx}`,
    studentId: String(student.id),
    applicationId: matched.id,
    schoolId: matched.schoolId || "default-school",
    branchId: matched.branchId || student.branchId || "main-campus",
    academicYearId: matched.academicYearId || student.academicYearId || "ay-2026-27",
    documentType: doc.name || doc.type || "Document",
    documentName: doc.name || doc.type || "Document",
    fileName: doc.fileName || "",
    fileType: (doc.fileName || "").split(".").pop()?.toUpperCase() || doc.fileType || "",
    fileSize: doc.fileSize || 0,
    source: doc.uploadedByParent ? "Parent Portal" : "Admission",
    uploadDate: (doc.createdAt || matched.applicationDate || new Date().toISOString()).slice(0, 10),
    uploadedBy: doc.uploadedBy || (doc.uploadedByParent ? "Parent" : "Admissions"),
    verificationStatus: doc.fileName ? normalizeStatus(doc.reviewStatus || doc.status) : "Not Uploaded",
    verifiedBy: doc.verifiedBy || "",
    verificationDate: doc.verificationDate || "",
    rejectionReason: doc.rejectionReason || doc.reason || "",
    version: 1,
    inlineUrl: doc.dataUrl || doc.fileUrl || "",
    idbKey: "",
    history: [],
    isFromApplication: true,
  }));
}

export function getStudentDocuments(student, scope = {}) {
  if (!student) return [];
  const stuId = String(student.id);
  const repoDocs = state.docs.filter((d) => String(d.studentId) === stuId);
  const appDocs = mapApplicationDocsForStudent(student);

  // Repo docs override matching application docs by documentName or explicit overrideId
  const byName = new Map();
  appDocs.forEach((d) => byName.set(d.documentName.toLowerCase(), d));
  repoDocs.forEach((d) => byName.set(d.documentName.toLowerCase(), d));

  // Add subtle sample status rows only for demo students with zero uploaded docs so counts are meaningful?
  // NO — strictly show real shared records without inventing fake files!
  return Array.from(byName.values()).sort((a, b) =>
    String(b.uploadDate || "").localeCompare(String(a.uploadDate || ""))
  );
}

export function getStudentDocCounts(student, scope = {}) {
  const docs = getStudentDocuments(student, scope);
  return {
    total: docs.length,
    verified: docs.filter((d) => d.verificationStatus === "Verified").length,
    pending: docs.filter((d) => d.verificationStatus === "Pending Verification").length,
    rejected: docs.filter((d) => d.verificationStatus === "Rejected").length,
  };
}

export async function uploadStudentDocument({
  student,
  scope = {},
  documentType,
  documentName,
  file,
  source = "School Admin",
  uploadedBy = "School Admin",
  replaceDocId = "",
}) {
  if (!student) throw new Error("Student is required.");
  if (!documentName?.trim()) throw new Error("Document type is required.");
  if (!file) throw new Error("Please select a file to upload.");

  const ext = String(file.name || "").split(".").pop()?.toUpperCase() || "";
  const allowed = ["PDF", "JPG", "JPEG", "PNG"];
  if (!allowed.includes(ext)) {
    throw new Error(`Unsupported file format (.${ext}). Allowed: ${allowed.join(", ")}.`);
  }
  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error("File size exceeds maximum allowed limit of 10 MB.");
  }

  const dataUrl = await readFileAsDataUrl(file);
  const nowIso = new Date().toISOString();
  const existingIdx = state.docs.findIndex(
    (d) =>
      (replaceDocId && d.id === replaceDocId) ||
      (String(d.studentId) === String(student.id) &&
        d.documentName.toLowerCase() === documentName.trim().toLowerCase())
  );

  if (existingIdx >= 0 && !replaceDocId) {
    throw new Error(`"${documentName.trim()}" already exists for this student. Use Replace to upload a new version.`);
  }

  const docId = existingIdx >= 0 ? state.docs[existingIdx].id : `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const version = existingIdx >= 0 ? (state.docs[existingIdx].version || 1) + 1 : 1;
  const idbKey = `${docId}-v${version}`;
  await saveFileToIdb(idbKey, dataUrl);

  const prev = existingIdx >= 0 ? state.docs[existingIdx] : null;
  const history = prev
    ? [
        {
          version: prev.version || 1,
          fileName: prev.fileName,
          uploadDate: prev.uploadDate,
          verificationStatus: prev.verificationStatus,
          rejectionReason: prev.rejectionReason || "",
        },
        ...(prev.history || []),
      ]
    : [];

  const record = {
    id: docId,
    studentId: String(student.id),
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || student.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || student.academicYearId || "ay-2026-27"),
    documentType: documentType || documentName.trim(),
    documentName: documentName.trim(),
    fileName: file.name,
    fileType: ext,
    fileSize: file.size,
    source,
    uploadDate: nowIso.slice(0, 10),
    uploadedBy,
    verificationStatus: "Pending Verification",
    verifiedBy: "",
    verificationDate: "",
    rejectionReason: "",
    version,
    idbKey,
    inlineUrl: "",
    history,
  };

  if (existingIdx >= 0) {
    state = { docs: state.docs.map((d, i) => (i === existingIdx ? record : d)) };
  } else {
    state = { docs: [record, ...state.docs] };
  }
  persistMeta();
  notify();
  return record;
}

function upsertStatusFromDoc(doc, patch) {
  const idx = state.docs.findIndex((d) => d.id === doc.id);
  const updated = { ...doc, ...patch };
  if (idx >= 0) {
    state = { docs: state.docs.map((d, i) => (i === idx ? updated : d)) };
  } else {
    state = { docs: [updated, ...state.docs] };
  }
  persistMeta();
  notify();
  return updated;
}

export function verifyStudentDocument(doc, verifiedBy = "School Admin") {
  return upsertStatusFromDoc(doc, {
    verificationStatus: "Verified",
    verifiedBy,
    verificationDate: new Date().toISOString().slice(0, 10),
    rejectionReason: "",
  });
}

export function rejectStudentDocument(doc, rejectedBy = "School Admin", reason = "") {
  const cleanReason = String(reason || "").trim();
  if (!cleanReason) throw new Error("Rejection reason is required.");
  return upsertStatusFromDoc(doc, {
    verificationStatus: "Rejected",
    verifiedBy: rejectedBy,
    verificationDate: new Date().toISOString().slice(0, 10),
    rejectionReason: cleanReason,
  });
}

export async function resolveDocumentFileUrl(doc) {
  if (!doc) return "";
  if (doc.inlineUrl) return doc.inlineUrl;
  if (doc.idbKey) return await getFileFromIdb(doc.idbKey);
  return "";
}
