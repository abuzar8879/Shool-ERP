import { MOCK_ADMISSION_RULES, MOCK_SCHOOL } from "./mockDemoData.js";

export const STANDARD_FIVE_DOCUMENTS = [
  { id: "doc-aadhaar", name: "Student Aadhaar Card", formats: ["PDF", "JPG"], required: false },
  { id: "doc-student-photo", name: "Student Photo", formats: ["JPG", "PNG"], required: true },
  { id: "doc-father-photo", name: "Father Photo", formats: ["JPG", "PNG"], required: true },
  { id: "doc-mother-photo", name: "Mother Photo", formats: ["JPG", "PNG"], required: true },
  { id: "doc-birth-cert", name: "Birth Certificate", formats: ["PDF", "JPG"], required: true },
];

export const DEFAULT_CUSTOM_FIELDS = [
  { id: "cf-prev-school", name: "Previous School", type: "Text", options: "", required: false },
  {
    id: "cf-mother-tongue",
    name: "Mother Tongue",
    type: "Dropdown",
    options: "English, Hindi, Marathi, Gujarati, Tamil, Other",
    required: true,
  },
  { id: "cf-medical-notes", name: "Medical Notes", type: "Text", options: "", required: false },
];

const settingsMap = new Map();

function buildScopeKey({ schoolId = MOCK_SCHOOL.id, branchId = "main-campus", academicYearId = "ay-2026-27", className = "Class 1" }) {
  return `${schoolId}::${branchId}::${academicYearId}::${className}`;
}

export function createDefaultSettingsForClass(className = "Class 1") {
  const rule = MOCK_ADMISSION_RULES[className] || { formFee: 500, admissionFee: 18500 };
  return {
    customFields: DEFAULT_CUSTOM_FIELDS.map((f) => ({ ...f })),
    documents: STANDARD_FIVE_DOCUMENTS.map((d) => ({ ...d, formats: [...d.formats] })),
    entranceExamEnabled: true,
    examMaximumScore: 100,
    interviewEnabled: true,
    interviewRequired: false,
    approvalLevels: 1,
    formFee: Number(rule.formFee ?? 500),
    admissionFee: Number(rule.admissionFee ?? 18500),
  };
}

function cloneSettings(s) {
  return {
    customFields: (s.customFields || []).map((f) => ({ ...f })),
    documents: (s.documents || []).map((d) => ({ ...d, formats: [...(d.formats || [])] })),
    entranceExamEnabled: Boolean(s.entranceExamEnabled),
    examMaximumScore: Number(s.examMaximumScore || 100),
    interviewEnabled: Boolean(s.interviewEnabled),
    interviewRequired: Boolean(s.interviewRequired),
    approvalLevels: Math.max(1, Number(s.approvalLevels || 1)),
    formFee: Math.max(0, Number(s.formFee ?? 0)),
    admissionFee: Math.max(0, Number(s.admissionFee ?? 0)),
  };
}

export function getAdmissionSettings(scope) {
  const key = buildScopeKey(scope);
  if (!settingsMap.has(key)) {
    return createDefaultSettingsForClass(scope?.className || "Class 1");
  }
  return cloneSettings(settingsMap.get(key));
}

export function saveAdmissionSettings(scope, settings) {
  const key = buildScopeKey(scope);
  const normalized = cloneSettings(settings);
  settingsMap.set(key, normalized);
  return cloneSettings(normalized);
}
