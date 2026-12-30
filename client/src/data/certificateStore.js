/**
 * Shared frontend store for Certificate & Documents.
 * Reused across Bonafide, Leaving, Transfer, Character certificates, and Certificate History.
 */

const STORAGE_KEY = "ps_certificates_v1";
const listeners = new Set();

const TYPE_PREFIX = {
  LEAVING: "LC",
  BONAFIDE: "BC",
  TRANSFER: "TC",
  CHARACTER: "CC",
};

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { seqByType: {}, records: [] };
    const parsed = JSON.parse(raw);
    return {
      seqByType: parsed && typeof parsed.seqByType === "object" ? parsed.seqByType : {},
      records: Array.isArray(parsed?.records) ? parsed.records : [],
    };
  } catch {
    return { seqByType: {}, records: [] };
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

export function subscribeCertificateStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function previewNextCertificateNo(type = "LEAVING", yearName = "") {
  const prefix = TYPE_PREFIX[type] || "CERT";
  const year = String(yearName || new Date().getFullYear()).slice(0, 4);
  const next = (Number(state.seqByType[type]) || 0) + 1;
  const pad = type === "BONAFIDE" ? 4 : 3;
  return `${prefix}-${year}-${String(next).padStart(pad, "0")}`;
}

/**
 * Reusable placeholder replacement helper for Certificate & Documents
 * and the future Certificate Design Editor.
 * Supports double-curly {{token}} placeholders.
 */
export function renderCertificateTemplate(template, data = {}) {
  const source = String(template || "");
  const rendered = source.replace(/\{\{\s*([a-z0-9_]+)\s*\}\}/gi, (match, rawKey) => {
    const key = String(rawKey).toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(data, key)) return match;
    const val = data[key];
    return val === null || val === undefined ? "" : String(val).trim();
  });
  const unresolvedMatches = rendered.match(/\{\{\s*[a-z0-9_]+\s*\}\}/gi) || [];
  return {
    rendered: rendered.replace(/\n{3,}/g, "\n\n").trim(),
    unresolved: [...new Set(unresolvedMatches)],
  };
}

export function findDuplicateBonafide({ studentId, academicYearId, purpose, issueDate, branchId }) {
  const normPurpose = String(purpose || "").trim().toLowerCase();
  return (
    state.records.find(
      (r) =>
        r.certificateType === "BONAFIDE" &&
        String(r.studentId) === String(studentId) &&
        (!branchId || !r.branchId || r.branchId === branchId) &&
        (!academicYearId || !r.academicYearId || r.academicYearId === academicYearId) &&
        String(r.purpose || r.snapshot?.purpose || "").trim().toLowerCase() === normPurpose &&
        String(r.issueDate || "") === String(issueDate || "")
    ) || null
  );
}

export function getCertificates(scope = {}, type = "") {
  return [...state.records]
    .filter((r) => {
      if (type && r.certificateType !== type) return false;
      if (scope.branchId && r.branchId && r.branchId !== scope.branchId) return false;
      if (scope.academicYearId && r.academicYearId && r.academicYearId !== scope.academicYearId) return false;
      return true;
    })
    .sort((a, b) => new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime());
}

export function findExistingCertificate({ type, studentId, branchId, transferRecordId = "" }) {
  return (
    state.records.find(
      (r) =>
        r.certificateType === type &&
        String(r.studentId) === String(studentId) &&
        (!branchId || !r.branchId || r.branchId === branchId) &&
        (!transferRecordId || r.transferRecordId === transferRecordId)
    ) || null
  );
}

export function generateCertificate({
  type = "LEAVING",
  scope = {},
  studentId,
  studentName = "",
  classSection = "",
  admissionNo,
  templateId = "standard-a4",
  issueDate,
  purpose = "",
  signatory = "",
  generatedBy = "School Admin",
  yearName = "",
  transferRecordId = "",
  transferDate = "",
  destinationSchool = "",
  snapshot = {},
}) {
  const existing = findExistingCertificate({
    type,
    studentId,
    branchId: scope.branchId,
    transferRecordId,
  });
  if (existing && (type === "LEAVING" || type === "TRANSFER")) {
    throw new Error(`${type === "TRANSFER" ? "Transfer" : "Leaving"} Certificate ${existing.certificateNo} already exists for this student.`);
  }
  if (type === "BONAFIDE" && purpose) {
    const dup = findDuplicateBonafide({
      studentId,
      academicYearId: scope.academicYearId,
      purpose,
      issueDate: issueDate || new Date().toISOString().slice(0, 10),
      branchId: scope.branchId,
    });
    if (dup) {
      throw new Error(`Bonafide Certificate ${dup.certificateNo} has already been issued for "${purpose}" on this date.`);
    }
  }

  const nextSeq = (Number(state.seqByType[type]) || 0) + 1;
  const certNo = previewNextCertificateNo(type, yearName);
  const record = {
    id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    certificateType: type,
    certificateNo: certNo,
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    studentId: String(studentId),
    studentName: String(studentName || snapshot?.studentName || ""),
    classSection: String(classSection || snapshot?.classSection || ""),
    admissionNo: String(admissionNo || ""),
    transferRecordId: String(transferRecordId || ""),
    templateId,
    purpose: String(purpose || snapshot?.purpose || ""),
    issueDate: issueDate || new Date().toISOString().slice(0, 10),
    signatory: String(signatory || snapshot?.signatory || ""),
    transferDate: String(transferDate || ""),
    destinationSchool: String(destinationSchool || ""),
    generatedBy,
    generatedAt: new Date().toISOString(),
    status: "Issued",
    snapshot: JSON.parse(JSON.stringify({ ...snapshot, certificateNo: certNo })),
  };

  state = {
    seqByType: { ...state.seqByType, [type]: nextSeq },
    records: [record, ...state.records],
  };
  persist();
  notify();
  return record;
}

const ONES = ["", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth", "Thirteenth", "Fourteenth", "Fifteenth", "Sixteenth", "Seventeenth", "Eighteenth", "Nineteenth", "Twentieth", "Twenty-First", "Twenty-Second", "Twenty-Third", "Twenty-Fourth", "Twenty-Fifth", "Twenty-Sixth", "Twenty-Seventh", "Twenty-Eighth", "Twenty-Ninth", "Thirtieth", "Thirty-First"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const NUM_WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigitsToWords(n) {
  if (n < 20) return NUM_WORDS[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${NUM_WORDS[n % 10]}` : ""}`;
}

export function dateToWords(isoDate) {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "";
  const day = ONES[d.getDate()] || String(d.getDate());
  const month = MONTHS[d.getMonth()] || "";
  const y = d.getFullYear();
  let yearWord = String(y);
  if (y >= 2000 && y < 2100) {
    yearWord = `Two Thousand${y % 100 ? ` ${twoDigitsToWords(y % 100)}` : ""}`;
  } else if (y >= 1900 && y < 2000) {
    yearWord = `Nineteen Hundred${y % 100 ? ` ${twoDigitsToWords(y % 100)}` : ""}`;
  }
  return `${day} ${month} ${yearWord}`.trim();
}

export function reissueCertificate({
  originalId,
  reissueDate = "",
  reason = "",
  generatedBy = "School Admin",
}) {
  const orig = state.records.find((r) => r.id === originalId);
  if (!orig) throw new Error("Original certificate record not found.");
  const cleanReason = String(reason || "").trim();
  if (!cleanReason) throw new Error("Reissue reason is required.");

  const type = orig.certificateType || "BONAFIDE";
  const nextSeq = (Number(state.seqByType[type]) || 0) + 1;
  const yearName = orig.snapshot?.academicYear || new Date().getFullYear();
  const certNo = previewNextCertificateNo(type, yearName);
  const finalDate = reissueDate || new Date().toISOString().slice(0, 10);

  const clonedSnapshot = JSON.parse(
    JSON.stringify({
      ...(orig.snapshot || {}),
      certificateNo: certNo,
      issueDate: finalDate,
    })
  );

  const record = {
    id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    certificateType: type,
    certificateNo: certNo,
    schoolId: orig.schoolId,
    branchId: orig.branchId,
    academicYearId: orig.academicYearId,
    studentId: orig.studentId,
    studentName: orig.studentName || orig.snapshot?.studentName || "",
    classSection: orig.classSection || orig.snapshot?.classSection || "",
    admissionNo: orig.admissionNo || "",
    transferRecordId: orig.transferRecordId || "",
    templateId: orig.templateId,
    purpose: orig.purpose || orig.snapshot?.purpose || "",
    issueDate: finalDate,
    signatory: orig.signatory || orig.snapshot?.signatoryName || "",
    generatedBy,
    generatedAt: new Date().toISOString(),
    status: "Reissued",
    isReissue: true,
    reissuedFromId: orig.id,
    reissuedFromNo: orig.certificateNo,
    reissueReason: cleanReason,
    snapshot: clonedSnapshot,
  };

  state = {
    seqByType: { ...state.seqByType, [type]: nextSeq },
    records: [record, ...state.records],
  };
  persist();
  notify();
  return record;
}
