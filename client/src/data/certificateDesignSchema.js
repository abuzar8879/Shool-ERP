/**
 * Structured JSON schema and defaults for the Certificate Design Editor.
 * Measurements are stored in millimetres (mm) for print-accurate rendering.
 */

import { CERTIFICATE_TYPE_HEADINGS } from "./certificateTemplateStore.js";

export const MM_TO_PX = 96 / 25.4; // ~3.7795 px/mm

export const PAPER_MM = {
  A4: { width: 210, height: 297 },
  Letter: { width: 215.9, height: 279.4 },
  Legal: { width: 215.9, height: 355.6 },
};

export function getPaperSizeMm(paperSize = "A4", orientation = "Portrait") {
  const base = PAPER_MM[paperSize] || PAPER_MM.A4;
  return orientation === "Landscape"
    ? { width: base.height, height: base.width }
    : { width: base.width, height: base.height };
}

export const FONT_OPTIONS = [
  { label: "Georgia (Serif)", value: 'Georgia, "Times New Roman", serif' },
  { label: "Times New Roman", value: '"Times New Roman", Times, serif' },
  { label: "Garamond", value: 'Garamond, Georgia, serif' },
  { label: "Arial (Sans)", value: "Arial, Helvetica, sans-serif" },
  { label: "Calibri", value: 'Calibri, "Segoe UI", Arial, sans-serif' },
  { label: "Segoe UI", value: '"Segoe UI", system-ui, sans-serif' },
  { label: "Noto Sans", value: '"Noto Sans", Arial, sans-serif' },
];

export const DYNAMIC_FIELD_GROUPS = [
  {
    id: "student",
    title: "Student Details",
    fields: [
      { label: "Student Full Name", token: "{{student_name}}" },
      { label: "Admission Number", token: "{{admission_number}}" },
      { label: "General Register Number", token: "{{gr_number}}" },
      { label: "Roll Number", token: "{{roll_number}}" },
      { label: "Class", token: "{{class}}" },
      { label: "Section", token: "{{section}}" },
      { label: "Academic Year", token: "{{academic_year}}" },
      { label: "Date of Birth", token: "{{date_of_birth}}" },
      { label: "Date of Birth in Words", token: "{{date_of_birth_words}}" },
      { label: "Gender", token: "{{gender}}" },
      { label: "Nationality", token: "{{nationality}}" },
      { label: "Place of Birth", token: "{{place_of_birth}}" },
      { label: "Religion", token: "{{religion}}" },
      { label: "Caste", token: "{{caste}}" },
      { label: "Student Photograph", token: "{{student_photo}}" },
    ],
  },
  {
    id: "parent",
    title: "Parent Details",
    fields: [
      { label: "Father's Name", token: "{{father_name}}" },
      { label: "Mother's Name", token: "{{mother_name}}" },
      { label: "Guardian Name", token: "{{guardian_name}}" },
      { label: "Parent Mobile Number", token: "{{parent_mobile}}" },
    ],
  },
  {
    id: "school",
    title: "School Details",
    fields: [
      { label: "School Name", token: "{{school_name}}" },
      { label: "School Logo", token: "{{school_logo}}" },
      { label: "School Address", token: "{{school_address}}" },
      { label: "School Code", token: "{{school_code}}" },
      { label: "UDISE+ Code", token: "{{udise_code}}" },
      { label: "Affiliation Number", token: "{{affiliation_number}}" },
      { label: "Board Name", token: "{{board_name}}" },
      { label: "Branch Name", token: "{{branch_name}}" },
      { label: "School Email", token: "{{school_email}}" },
      { label: "School Contact Number", token: "{{school_contact}}" },
    ],
  },
  {
    id: "academic",
    title: "Academic Details",
    fields: [
      { label: "Admission Date", token: "{{admission_date}}" },
      { label: "Class at Admission", token: "{{class_at_admission}}" },
      { label: "Last Class Attended", token: "{{last_class_attended}}" },
      { label: "Previous School", token: "{{previous_school}}" },
      { label: "Examination Result", token: "{{exam_result}}" },
      { label: "Subjects Studied", token: "{{subjects_studied}}" },
      { label: "Total Working Days", token: "{{total_working_days}}" },
      { label: "Total Days Present", token: "{{total_days_present}}" },
      { label: "Last Attendance Date", token: "{{last_attendance_date}}" },
      { label: "Promotion Eligibility", token: "{{promotion_eligibility}}" },
    ],
  },
  {
    id: "certificate",
    title: "Certificate Details",
    fields: [
      { label: "Certificate Number", token: "{{certificate_number}}" },
      { label: "Issue Date", token: "{{issue_date}}" },
      { label: "Purpose", token: "{{purpose}}" },
      { label: "Leaving Date", token: "{{leaving_date}}" },
      { label: "Transfer Date", token: "{{transfer_date}}" },
      { label: "Reason for Leaving", token: "{{reason_for_leaving}}" },
      { label: "Destination School", token: "{{destination_school}}" },
      { label: "Character", token: "{{character}}" },
      { label: "Conduct", token: "{{conduct}}" },
      { label: "Remarks", token: "{{remarks}}" },
      { label: "Signatory Name", token: "{{signatory_name}}" },
      { label: "Signatory Designation", token: "{{signatory_designation}}" },
      { label: "Authorised Signature", token: "{{signature}}" },
      { label: "School Stamp", token: "{{school_stamp}}" },
    ],
  },
];

export const ALL_DYNAMIC_TOKENS = new Set(
  DYNAMIC_FIELD_GROUPS.flatMap((g) => g.fields.map((f) => f.token.toLowerCase()))
);

export function createElementId(prefix = "el") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function buildDefaultElementsForTemplate(template) {
  const paper = getPaperSizeMm(template?.paperSize || "A4", template?.orientation || "Portrait");
  const isLandscape = template?.orientation === "Landscape";
  const contentW = paper.width - 36;
  const heading =
    CERTIFICATE_TYPE_HEADINGS[template?.certificateType] ||
    String(template?.name || "CERTIFICATE").toUpperCase();
  const fontFamily = template?.fontConfig?.family || 'Georgia, "Times New Roman", serif';
  const borderColor = template?.borderConfig?.color || "#17365d";

  const elements = [
    {
      id: createElementId("logo"),
      type: "logo",
      x: 18,
      y: isLandscape ? 14 : 18,
      w: 22,
      h: 22,
      rotation: 0,
      opacity: 1,
      locked: false,
      src: "{{school_logo}}",
      fit: "contain",
    },
    {
      id: createElementId("hdr"),
      type: "text",
      x: 42,
      y: isLandscape ? 14 : 18,
      w: paper.width - 84,
      h: 10,
      rotation: 0,
      opacity: 1,
      locked: false,
      text: "{{school_name}}",
      fontFamily,
      fontSize: 20,
      fontWeight: "bold",
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: "center",
      color: borderColor,
      backgroundColor: "transparent",
      lineHeight: 1.2,
      letterSpacing: 0.4,
      textTransform: "none",
    },
    {
      id: createElementId("sub"),
      type: "text",
      x: 42,
      y: isLandscape ? 24 : 28,
      w: paper.width - 84,
      h: 11,
      rotation: 0,
      opacity: 1,
      locked: false,
      text: "{{branch_name}}\n{{school_address}}",
      fontFamily: '"Segoe UI", Arial, sans-serif',
      fontSize: 9.5,
      fontWeight: "normal",
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: "center",
      color: "#475569",
      backgroundColor: "transparent",
      lineHeight: 1.4,
      letterSpacing: 0,
      textTransform: "none",
    },
    {
      id: createElementId("line"),
      type: "hline",
      x: 18,
      y: isLandscape ? 39 : 44,
      w: contentW,
      h: 1.5,
      rotation: 0,
      opacity: 1,
      locked: false,
      borderColor,
      borderWidth: 1.8,
      borderStyle: "solid",
    },
    {
      id: createElementId("certno"),
      type: "text",
      x: 18,
      y: isLandscape ? 43 : 49,
      w: 80,
      h: 7,
      rotation: 0,
      opacity: 1,
      locked: false,
      text: "Certificate No.: {{certificate_number}}",
      fontFamily: '"Segoe UI", Arial, sans-serif',
      fontSize: 9.5,
      fontWeight: "bold",
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: "left",
      color: "#1e293b",
      backgroundColor: "transparent",
      lineHeight: 1.2,
      letterSpacing: 0,
      textTransform: "none",
    },
    {
      id: createElementId("date"),
      type: "text",
      x: paper.width - 98,
      y: isLandscape ? 43 : 49,
      w: 80,
      h: 7,
      rotation: 0,
      opacity: 1,
      locked: false,
      text: "Date: {{issue_date}}",
      fontFamily: '"Segoe UI", Arial, sans-serif',
      fontSize: 9.5,
      fontWeight: "bold",
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: "right",
      color: "#1e293b",
      backgroundColor: "transparent",
      lineHeight: 1.2,
      letterSpacing: 0,
      textTransform: "none",
    },
    {
      id: createElementId("title"),
      type: "heading",
      x: 28,
      y: isLandscape ? 54 : 64,
      w: paper.width - 56,
      h: 13,
      rotation: 0,
      opacity: 1,
      locked: false,
      text: heading,
      fontFamily,
      fontSize: 16,
      fontWeight: "bold",
      fontStyle: "normal",
      textDecoration: "none",
      textAlign: "center",
      color: borderColor,
      backgroundColor: "#f8fbff",
      borderColor,
      borderWidth: 1.5,
      borderStyle: "solid",
      lineHeight: 1.3,
      letterSpacing: 2,
      textTransform: "uppercase",
    },
  ];

  const isTableType =
    template?.certificateType === "LEAVING" ||
    template?.certificateType === "TRANSFER";

  if (isTableType) {
    elements.push({
      id: createElementId("tbl"),
      type: "table",
      x: 18,
      y: isLandscape ? 72 : 86,
      w: contentW,
      h: isLandscape ? 54 : 62,
      rotation: 0,
      opacity: 1,
      locked: false,
      borderColor: "#cbd5e1",
      borderWidth: 1,
      fontSize: 10,
      fontFamily: '"Segoe UI", Arial, sans-serif',
      colWidths: [38, 62],
      rows: [
        ["1. Student Full Name", "{{student_name}}"],
        ["2. Admission Number / GR No.", "{{admission_number}} / {{gr_number}}"],
        ["3. Father's Name", "{{father_name}}"],
        ["4. Date of Birth", "{{date_of_birth}}"],
        ["5. Nationality", "{{nationality}}"],
        ["6. Last Class Attended", "{{class}} {{section}}"],
      ],
      cellAlign: ["left", "left"],
    });
  }

  elements.push({
    id: createElementId("body"),
    type: "paragraph",
    x: 18,
    y: isTableType ? (isLandscape ? 132 : 158) : (isLandscape ? 76 : 92),
    w: contentW,
    h: isTableType ? 42 : 76,
    rotation: 0,
    opacity: 1,
    locked: false,
    text:
      template?.content ||
      "This is to certify that {{student_name}}, bearing Admission Number {{admission_number}}, is a bonafide student of {{school_name}}, studying in {{class}} {{section}} during the academic year {{academic_year}}.\n\nThis certificate is issued for {{purpose}}.",
    fontFamily,
    fontSize: 12.5,
    fontWeight: "normal",
    fontStyle: "normal",
    textDecoration: "none",
    textAlign: "justify",
    color: "#0f172a",
    backgroundColor: "transparent",
    lineHeight: 1.85,
    letterSpacing: 0,
    textTransform: "none",
  });

  const footerY = paper.height - (isLandscape ? 46 : 62);
  elements.push(
    {
      id: createElementId("stamp"),
      type: "stamp",
      x: 22,
      y: footerY,
      w: 36,
      h: 36,
      rotation: 0,
      opacity: 1,
      locked: false,
      label: template?.stampConfig?.label || "School Stamp",
      color: "#64748b",
    },
    {
      id: createElementId("sig"),
      type: "signature",
      x: paper.width - 78,
      y: footerY + 10,
      w: 56,
      h: 24,
      rotation: 0,
      opacity: 1,
      locked: false,
      label: template?.signatureConfig?.label || "Principal",
      designation: template?.signatureConfig?.designation || "Authorised Signatory",
      color: borderColor,
    }
  );

  return elements;
}

export function buildDefaultPageSettings(template) {
  return {
    paperSize: template?.paperSize || "A4",
    orientation: template?.orientation || "Portrait",
    marginTop: 10,
    marginBottom: 10,
    marginLeft: 10,
    marginRight: 10,
    backgroundColor: "#ffffff",
    backgroundImage: "",
    borderStyle: "double",
    borderColor: template?.borderConfig?.color || "#17365d",
    borderWidth: 3,
    borderSpacing: 4,
    watermarkText: "",
    watermarkImage: "",
    watermarkOpacity: 0.07,
    watermarkRotation: -32,
    showLogo: template?.headerConfig?.showLogo !== false,
    showHeader: true,
    showCertNo: true,
    showIssueDate: true,
    showStamp: template?.footerConfig?.showStamp !== false,
    showSignature: template?.footerConfig?.showSignature !== false,
    showPrincipalSignature: true,
  };
}

export function ensureTemplateDesign(template) {
  if (template?.design?.elements && Array.isArray(template.design.elements)) {
    return {
      pageSettings: { ...buildDefaultPageSettings(template), ...(template.design.pageSettings || {}) },
      elements: JSON.parse(JSON.stringify(template.design.elements)),
    };
  }
  return {
    pageSettings: buildDefaultPageSettings(template),
    elements: buildDefaultElementsForTemplate(template),
  };
}
