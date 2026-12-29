import { renderCertificateTemplate } from "./certificateStore.js";

const STORAGE_KEY = "ps_certificate_templates_v1";
const listeners = new Set();

export const CERTIFICATE_TYPES = [
  { value: "BONAFIDE", label: "Bonafide Certificate", heading: "BONAFIDE CERTIFICATE" },
  { value: "LEAVING", label: "Leaving Certificate", heading: "SCHOOL LEAVING CERTIFICATE" },
  { value: "TRANSFER", label: "Transfer Certificate", heading: "TRANSFER CERTIFICATE" },
  { value: "CHARACTER", label: "Character Certificate", heading: "CHARACTER CERTIFICATE" },
  { value: "CUSTOM", label: "Custom Certificate", heading: "CERTIFICATE" },
];

export const CERTIFICATE_TYPE_LABELS = Object.fromEntries(
  CERTIFICATE_TYPES.map((t) => [t.value, t.label])
);

export const CERTIFICATE_TYPE_HEADINGS = Object.fromEntries(
  CERTIFICATE_TYPES.map((t) => [t.value, t.heading])
);

export const PAPER_SIZES = ["A4", "Letter", "Legal"];
export const ORIENTATIONS = ["Portrait", "Landscape"];

// Base dimensions in px at 96dpi
export const PAPER_DIMENSIONS_PX = {
  A4: { width: 794, height: 1123 },
  Letter: { width: 816, height: 1056 },
  Legal: { width: 816, height: 1344 },
};

export function getTemplateDimensions(paperSize = "A4", orientation = "Portrait") {
  const base = PAPER_DIMENSIONS_PX[paperSize] || PAPER_DIMENSIONS_PX.A4;
  if (orientation === "Landscape") {
    return { width: base.height, height: base.width };
  }
  return { width: base.width, height: base.height };
}

export const SUPPORTED_PLACEHOLDERS = [
  "{{student_name}}",
  "{{admission_number}}",
  "{{gr_number}}",
  "{{roll_number}}",
  "{{class}}",
  "{{section}}",
  "{{academic_year}}",
  "{{date_of_birth}}",
  "{{father_name}}",
  "{{mother_name}}",
  "{{nationality}}",
  "{{school_name}}",
  "{{school_address}}",
  "{{school_logo}}",
  "{{school_code}}",
  "{{udise_code}}",
  "{{branch_name}}",
  "{{certificate_number}}",
  "{{issue_date}}",
  "{{admission_date}}",
  "{{leaving_date}}",
  "{{transfer_date}}",
  "{{purpose}}",
  "{{conduct}}",
  "{{character}}",
  "{{remarks}}",
  "{{signatory_name}}",
  "{{signatory_designation}}",
  "{{signature}}",
  "{{school_stamp}}",
];

// Strictly fictional sample data used for gallery thumbnails & template previews
export const SAMPLE_PREVIEW_DATA = {
  student_name: "Aarav Verma",
  admission_number: "ADM-2026-001",
  gr_number: "GR-1042",
  roll_number: "01",
  class: "Class 5",
  section: "Section A",
  academic_year: "2026-2027",
  date_of_birth: "14 May 2015",
  father_name: "Sanjay Verma",
  mother_name: "Meera Verma",
  nationality: "Indian",
  school_name: "Greenwood Public School",
  school_address: "14, Paud Road, Kothrud, Pune - 411038",
  school_logo: "/PS-LOGO-07-09-2020.webp",
  school_code: "GPS-001",
  udise_code: "27250400102",
  branch_name: "Main Campus",
  certificate_number: "CERT-2026-0001",
  issue_date: "29 December 2026",
  admission_date: "10 April 2021",
  leaving_date: "31 March 2027",
  transfer_date: "31 March 2027",
  purpose: "Scholarship Application",
  conduct: "Good",
  character: "Excellent",
  remarks: "No dues pending.",
  signatory_name: "Principal",
  signatory_designation: "Principal",
  signature: "",
  school_stamp: "",
};

const DEFAULT_TEMPLATES = [
  {
    id: "tpl-bonafide-std",
    name: "Standard Bonafide",
    certificateType: "BONAFIDE",
    schoolId: "ALL",
    branchId: "ALL",
    paperSize: "A4",
    orientation: "Portrait",
    content: `This is to certify that {{student_name}}, bearing Admission Number {{admission_number}}, is a bonafide student of {{school_name}}, studying in {{class}} {{section}} during the academic year {{academic_year}}.\n\nThis certificate is issued for {{purpose}}.`,
    headerConfig: { showLogo: true, showAddress: true, showBranch: true, showContact: true, showCodes: true },
    footerConfig: { showStamp: true, showSignature: true },
    logoConfig: { position: "left", size: 68 },
    borderConfig: { style: "double", color: "#17365d", innerAccent: "#93c5fd" },
    fontConfig: { family: 'Georgia, "Times New Roman", serif', titleSize: 22, bodySize: 16.5 },
    signatureConfig: { label: "Principal", designation: "Principal" },
    stampConfig: { label: "School Stamp" },
    placeholders: SUPPORTED_PLACEHOLDERS,
    isDefault: true,
    status: "Active",
    version: 1,
    createdBy: "System Default",
    createdAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "tpl-leaving-std",
    name: "Standard Leaving",
    certificateType: "LEAVING",
    schoolId: "ALL",
    branchId: "ALL",
    paperSize: "A4",
    orientation: "Portrait",
    content: `This is to certify that {{student_name}} (Admission No.: {{admission_number}}, GR No.: {{gr_number}}), son/daughter of {{father_name}} and {{mother_name}}, was admitted to {{school_name}} on {{admission_date}} and left school on {{leaving_date}}.\n\nDuring the period of study, the student's conduct was {{conduct}}. {{remarks}}`,
    headerConfig: { showLogo: true, showAddress: true, showBranch: true, showContact: true, showCodes: true },
    footerConfig: { showStamp: true, showSignature: true },
    logoConfig: { position: "left", size: 64 },
    borderConfig: { style: "double", color: "#17365d", innerAccent: "#93c5fd" },
    fontConfig: { family: 'Georgia, "Times New Roman", serif', titleSize: 21, bodySize: 15.5 },
    signatureConfig: { label: "Principal", designation: "Principal" },
    stampConfig: { label: "School Stamp" },
    placeholders: SUPPORTED_PLACEHOLDERS,
    isDefault: true,
    status: "Active",
    version: 1,
    createdBy: "System Default",
    createdAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "tpl-transfer-std",
    name: "Standard Transfer",
    certificateType: "TRANSFER",
    schoolId: "ALL",
    branchId: "ALL",
    paperSize: "A4",
    orientation: "Portrait",
    content: `This is to certify that {{student_name}}, son/daughter of {{father_name}}, bearing Admission Number {{admission_number}}, was enrolled in {{class}} {{section}} at {{school_name}} during the academic year {{academic_year}}.\n\nDate of Transfer: {{transfer_date}}\nConduct: {{conduct}}\nRemarks: {{remarks}}`,
    headerConfig: { showLogo: true, showAddress: true, showBranch: true, showContact: true, showCodes: true },
    footerConfig: { showStamp: true, showSignature: true },
    logoConfig: { position: "left", size: 64 },
    borderConfig: { style: "double", color: "#17365d", innerAccent: "#93c5fd" },
    fontConfig: { family: 'Georgia, "Times New Roman", serif', titleSize: 21, bodySize: 15.5 },
    signatureConfig: { label: "Principal", designation: "Principal" },
    stampConfig: { label: "School Stamp" },
    placeholders: SUPPORTED_PLACEHOLDERS,
    isDefault: true,
    status: "Active",
    version: 1,
    createdBy: "System Default",
    createdAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  {
    id: "tpl-character-std",
    name: "Standard Character",
    certificateType: "CHARACTER",
    schoolId: "ALL",
    branchId: "ALL",
    paperSize: "A4",
    orientation: "Portrait",
    content: `This is to certify that {{student_name}}, bearing Admission Number {{admission_number}}, has been a student of {{school_name}} during the academic year {{academic_year}}.\n\nDuring this period, the student's character is {{character}} and conduct is {{conduct}}.\n\nThis certificate is issued for {{purpose}}.\n\nWe wish the student success in all future endeavours.`,
    headerConfig: { showLogo: true, showAddress: true, showBranch: true, showContact: true, showCodes: true },
    footerConfig: { showStamp: true, showSignature: true },
    logoConfig: { position: "left", size: 66 },
    borderConfig: { style: "double", color: "#17365d", innerAccent: "#93c5fd" },
    fontConfig: { family: 'Georgia, "Times New Roman", serif', titleSize: 22, bodySize: 16 },
    signatureConfig: { label: "Principal", designation: "Principal" },
    stampConfig: { label: "School Stamp" },
    placeholders: SUPPORTED_PLACEHOLDERS,
    isDefault: true,
    status: "Active",
    version: 1,
    createdBy: "System Default",
    createdAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
];

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TEMPLATES.map((t) => ({ ...t }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_TEMPLATES.map((t) => ({ ...t }));
    }
    return parsed;
  } catch {
    return DEFAULT_TEMPLATES.map((t) => ({ ...t }));
  }
}

let templates = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(templates));
}

export function subscribeTemplateStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function matchesSchool(tpl, schoolId) {
  if (!schoolId || tpl.schoolId === "ALL") return true;
  return tpl.schoolId === String(schoolId);
}

export function getCertificateTemplates({ schoolId = "", type = "", status = "", search = "" } = {}) {
  const q = String(search || "").trim().toLowerCase();
  return templates
    .filter((t) => matchesSchool(t, schoolId))
    .filter((t) => (!type || type === "ALL" ? true : t.certificateType === type))
    .filter((t) => (!status || status === "ALL" ? true : t.status === status))
    .filter((t) => (!q ? true : t.name.toLowerCase().includes(q) || String(CERTIFICATE_TYPE_LABELS[t.certificateType] || "").toLowerCase().includes(q)));
}

export function getActiveTemplatesForType(type, schoolId = "") {
  return templates.filter(
    (t) =>
      t.certificateType === type &&
      t.status === "Active" &&
      matchesSchool(t, schoolId)
  );
}

export function getDefaultTemplateForType(type, schoolId = "") {
  const active = getActiveTemplatesForType(type, schoolId);
  return active.find((t) => t.isDefault) || active[0] || null;
}

export function getTemplateById(id) {
  return templates.find((t) => t.id === id) || null;
}

function ensureUniqueName({ name, certificateType, schoolId = "ALL", excludeId = "" }) {
  const norm = String(name || "").trim().toLowerCase();
  const conflict = templates.find(
    (t) =>
      t.id !== excludeId &&
      t.certificateType === certificateType &&
      matchesSchool(t, schoolId === "ALL" ? "" : schoolId) &&
      t.name.trim().toLowerCase() === norm
  );
  if (conflict) {
    throw new Error(`A template named "${name.trim()}" already exists for ${CERTIFICATE_TYPE_LABELS[certificateType] || certificateType}.`);
  }
}

export function createCertificateTemplate({
  name,
  certificateType,
  paperSize = "A4",
  orientation = "Portrait",
  startFrom = "BLANK",
  sourceTemplateId = "",
  isDefault = false,
  schoolId = "ALL",
  branchId = "ALL",
  createdBy = "School Admin",
}) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("Template name is required.");
  if (!certificateType) throw new Error("Certificate type is required.");
  ensureUniqueName({ name: cleanName, certificateType, schoolId });

  const source = startFrom === "EXISTING" && sourceTemplateId ? getTemplateById(sourceTemplateId) : null;
  const now = new Date().toISOString();
  const id = `tpl-${certificateType.toLowerCase()}-${Date.now().toString(36)}`;

  const record = {
    id,
    name: cleanName,
    certificateType,
    schoolId: String(schoolId || "ALL"),
    branchId: String(branchId || "ALL"),
    paperSize,
    orientation,
    content: source
      ? source.content
      : certificateType === "BONAFIDE"
      ? DEFAULT_TEMPLATES[0].content
      : certificateType === "LEAVING"
      ? DEFAULT_TEMPLATES[1].content
      : certificateType === "TRANSFER"
      ? DEFAULT_TEMPLATES[2].content
      : certificateType === "CHARACTER"
      ? DEFAULT_TEMPLATES[3].content
      : `This is to certify that {{student_name}}, bearing Admission Number {{admission_number}}, is associated with {{school_name}}.\n\n{{remarks}}`,
    headerConfig: source ? { ...source.headerConfig } : { showLogo: true, showAddress: true, showBranch: true, showContact: true, showCodes: true },
    footerConfig: source ? { ...source.footerConfig } : { showStamp: true, showSignature: true },
    logoConfig: source ? { ...source.logoConfig } : { position: "left", size: 66 },
    borderConfig: source ? { ...source.borderConfig } : { style: "double", color: "#17365d", innerAccent: "#93c5fd" },
    fontConfig: source ? { ...source.fontConfig } : { family: 'Georgia, "Times New Roman", serif', titleSize: 22, bodySize: 16 },
    signatureConfig: source ? { ...source.signatureConfig } : { label: "Principal", designation: "Principal" },
    stampConfig: source ? { ...source.stampConfig } : { label: "School Stamp" },
    placeholders: SUPPORTED_PLACEHOLDERS,
    isDefault: Boolean(isDefault),
    status: "Active",
    version: 1,
    createdBy,
    createdAt: now,
    updatedAt: now,
  };

  templates = templates.map((t) => {
    if (record.isDefault && t.certificateType === certificateType && matchesSchool(t, schoolId === "ALL" ? "" : schoolId)) {
      return { ...t, isDefault: false };
    }
    return t;
  });
  templates = [record, ...templates];
  persist();
  notify();
  return record;
}

export function renameCertificateTemplate(id, newName) {
  const cleanName = String(newName || "").trim();
  if (!cleanName) throw new Error("Template name is required.");
  const target = getTemplateById(id);
  if (!target) throw new Error("Template not found.");
  ensureUniqueName({
    name: cleanName,
    certificateType: target.certificateType,
    schoolId: target.schoolId,
    excludeId: id,
  });
  templates = templates.map((t) =>
    t.id === id ? { ...t, name: cleanName, version: (t.version || 1) + 1, updatedAt: new Date().toISOString() } : t
  );
  persist();
  notify();
  return getTemplateById(id);
}

export function duplicateCertificateTemplate(id, newName) {
  const source = getTemplateById(id);
  if (!source) throw new Error("Template not found.");
  const cleanName = String(newName || `${source.name} (Copy)`).trim();
  if (!cleanName) throw new Error("Template name is required.");
  ensureUniqueName({
    name: cleanName,
    certificateType: source.certificateType,
    schoolId: source.schoolId,
  });
  const now = new Date().toISOString();
  const copy = {
    ...JSON.parse(JSON.stringify(source)),
    id: `tpl-${source.certificateType.toLowerCase()}-${Date.now().toString(36)}`,
    name: cleanName,
    isDefault: false,
    status: "Active",
    version: 1,
    createdAt: now,
    updatedAt: now,
  };
  templates = [copy, ...templates];
  persist();
  notify();
  return copy;
}

export function setDefaultCertificateTemplate(id) {
  const target = getTemplateById(id);
  if (!target) throw new Error("Template not found.");
  if (target.status !== "Active") throw new Error("Only active templates can be set as default.");
  templates = templates.map((t) => {
    if (t.certificateType === target.certificateType && matchesSchool(t, target.schoolId === "ALL" ? "" : target.schoolId)) {
      return { ...t, isDefault: t.id === id, updatedAt: new Date().toISOString() };
    }
    return t;
  });
  persist();
  notify();
  return getTemplateById(id);
}

export function archiveCertificateTemplate(id) {
  const target = getTemplateById(id);
  if (!target) throw new Error("Template not found.");
  if (target.isDefault) {
    throw new Error("Cannot archive the current default template. Set another template as default first.");
  }
  templates = templates.map((t) =>
    t.id === id ? { ...t, status: "Archived", isDefault: false, updatedAt: new Date().toISOString() } : t
  );
  persist();
  notify();
  return getTemplateById(id);
}

export function restoreCertificateTemplate(id) {
  const target = getTemplateById(id);
  if (!target) throw new Error("Template not found.");
  templates = templates.map((t) =>
    t.id === id ? { ...t, status: "Active", isDefault: false, updatedAt: new Date().toISOString() } : t
  );
  persist();
  notify();
  return getTemplateById(id);
}

export function updateCertificateTemplateDesign(id, patch = {}) {
  const target = getTemplateById(id);
  if (!target) throw new Error("Template not found.");
  templates = templates.map((t) =>
    t.id === id ? { ...t, ...patch, version: (t.version || 1) + 1, updatedAt: new Date().toISOString() } : t
  );
  persist();
  notify();
  return getTemplateById(id);
}

export function renderTemplateBodyWithSample(template, schoolOverrides = {}) {
  const mergedData = {
    ...SAMPLE_PREVIEW_DATA,
    ...schoolOverrides,
  };
  return renderCertificateTemplate(template?.content || "", mergedData);
}
