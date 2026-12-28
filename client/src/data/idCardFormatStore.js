import { useEffect, useState } from "react";
import { getStudentHouseAndClubs } from "./houseClubStore.js";

const DB_NAME = "powerstudent_id_cards_db";
const DB_VERSION = 1;
const STORE_NAME = "formats";

export const DEFAULT_DIMENSIONS = {
  HORIZONTAL: { widthMm: 85.6, heightMm: 54 },
  VERTICAL: { widthMm: 54, heightMm: 85.6 },
};

export const FONT_FAMILIES = [
  "Inter, Arial, sans-serif",
  "Arial, Helvetica, sans-serif",
  "Georgia, serif",
  "'Trebuchet MS', sans-serif",
  "'Times New Roman', serif",
  "'Courier New', monospace",
];

export const ELEMENT_GROUPS = [
  {
    id: "school",
    label: "School Information",
    items: [
      { key: "school.logo", label: "School logo", type: "image", w: 9, h: 9, objectFit: "contain", borderRadius: 1.5, backgroundColor: "#FFFFFF" },
      { key: "school.name", label: "School name", type: "text", w: 50, h: 6, fontSize: 9.5, fontWeight: 700, color: "#142D4E" },
      { key: "school.branch", label: "Branch name", type: "text", w: 40, h: 4.5, fontSize: 6.5, fontWeight: 500, color: "#475569" },
      { key: "school.address", label: "School address", type: "text", w: 56, h: 7, fontSize: 6, fontWeight: 400, color: "#475569" },
      { key: "school.contact", label: "School contact number", type: "text", w: 42, h: 4.5, fontSize: 6.5, fontWeight: 500, color: "#334155" },
      { key: "school.academicYear", label: "Academic year", type: "text", w: 28, h: 4.5, fontSize: 6.5, fontWeight: 600, color: "#2563EB" },
    ],
  },
  {
    id: "student",
    label: "Student Information",
    items: [
      { key: "student.photo", label: "Student photograph", type: "image", w: 20, h: 25, objectFit: "cover", borderRadius: 1.8, borderColor: "#2563EB", borderWidth: 0.45, lockAspect: true },
      { key: "student.fullName", label: "Student full name", type: "text", w: 46, h: 6.5, fontSize: 10, fontWeight: 700, color: "#142D4E" },
      { key: "student.admissionNo", label: "Admission number", type: "text", w: 36, h: 4.5, fontSize: 7, fontWeight: 600, color: "#1E293B" },
      { key: "student.className", label: "Class", type: "text", w: 24, h: 4.5, fontSize: 7, fontWeight: 600, color: "#1E293B" },
      { key: "student.section", label: "Section", type: "text", w: 18, h: 4.5, fontSize: 7, fontWeight: 600, color: "#1E293B" },
      { key: "student.rollNo", label: "Roll number", type: "text", w: 22, h: 4.5, fontSize: 7, fontWeight: 600, color: "#1E293B" },
      { key: "student.dob", label: "Date of birth", type: "text", w: 32, h: 4.5, fontSize: 6.5, fontWeight: 500, color: "#334155" },
      { key: "student.bloodGroup", label: "Blood group", type: "text", w: 20, h: 4.5, fontSize: 6.5, fontWeight: 700, color: "#DC2626" },
      { key: "student.houseName", label: "House name", type: "text", w: 28, h: 4.5, fontSize: 6.5, fontWeight: 600, color: "#2563EB" },
      { key: "student.parentName", label: "Parent name", type: "text", w: 40, h: 4.5, fontSize: 6.5, fontWeight: 500, color: "#334155" },
      { key: "student.parentContact", label: "Parent contact", type: "text", w: 34, h: 4.5, fontSize: 6.5, fontWeight: 600, color: "#1E293B" },
      { key: "student.address", label: "Address", type: "text", w: 50, h: 7.5, fontSize: 6, fontWeight: 400, color: "#475569" },
    ],
  },
  {
    id: "design",
    label: "Design Elements",
    items: [
      { key: "custom.text", label: "Custom text", type: "text", text: "STUDENT IDENTITY CARD", w: 48, h: 5, fontSize: 7.5, fontWeight: 700, color: "#142D4E" },
      { key: "design.backgroundUpload", label: "Background image", type: "bgUpload" },
      { key: "custom.image", label: "Image upload", type: "imageUpload", w: 18, h: 14, objectFit: "contain" },
      { key: "shape.rect", label: "Rectangle", type: "shape", shape: "rect", w: 30, h: 10, fillColor: "#DBEAFE", borderColor: "#2563EB", borderWidth: 0.3, borderRadius: 1 },
      { key: "shape.circle", label: "Circle", type: "shape", shape: "circle", w: 12, h: 12, fillColor: "#EFF6FF", borderColor: "#2563EB", borderWidth: 0.35, borderRadius: 99 },
      { key: "shape.line", label: "Line", type: "line", shape: "line", w: 40, h: 1.5, fillColor: "#CBD5E1", borderColor: "#CBD5E1", borderWidth: 0.4 },
      { key: "custom.signature", label: "Authorised signature", type: "image", w: 22, h: 8, objectFit: "contain" },
      { key: "custom.stamp", label: "School stamp", type: "image", w: 15, h: 15, objectFit: "contain", borderRadius: 99 },
    ],
  },
];

export const DYNAMIC_FIELD_OPTIONS = [
  { value: "custom.text", label: "Custom Text" },
  { value: "school.name", label: "School Name" },
  { value: "school.branch", label: "Branch Name" },
  { value: "school.address", label: "School Address" },
  { value: "school.contact", label: "School Contact" },
  { value: "school.academicYear", label: "Academic Year" },
  { value: "student.fullName", label: "Student Full Name" },
  { value: "student.admissionNo", label: "Admission Number" },
  { value: "student.className", label: "Class" },
  { value: "student.section", label: "Section" },
  { value: "student.classSection", label: "Class & Section" },
  { value: "student.rollNo", label: "Roll Number" },
  { value: "student.dob", label: "Date of Birth" },
  { value: "student.bloodGroup", label: "Blood Group" },
  { value: "student.houseName", label: "House Name" },
  { value: "student.parentName", label: "Parent Name" },
  { value: "student.parentContact", label: "Parent Contact" },
  { value: "student.address", label: "Address" },
];

export function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function resolveFieldValue(fieldKey, student, schoolCtx = {}, fallbackText = "") {
  const schoolName = schoolCtx.schoolName || "Greenwood Public School";
  const branchName = schoolCtx.branchName || "Main Campus";
  const yearName = schoolCtx.yearName || "2026-2027";
  const schoolAddress = schoolCtx.schoolAddress || "14, Paud Road, Kothrud, Pune - 411038";
  const schoolContact = schoolCtx.schoolContact || "+91 20 2543 8800";

  if (!student && fieldKey?.startsWith("student.")) {
    const placeholders = {
      "student.fullName": "Student Name",
      "student.admissionNo": "ADM-000",
      "student.className": "Class 1",
      "student.section": "A",
      "student.classSection": "Class 1 - A",
      "student.rollNo": "01",
      "student.dob": "14 May 2019",
      "student.bloodGroup": "O+",
      "student.houseName": "Blue House",
      "student.parentName": "Parent Name",
      "student.parentContact": "9876543210",
      "student.address": "Kothrud, Pune",
    };
    return placeholders[fieldKey] || fallbackText || "Field Value";
  }

  let houseName = "";
  if (student?.id && fieldKey === "student.houseName") {
    try {
      houseName = getStudentHouseAndClubs(student.id)?.house?.name || "";
    } catch {
      houseName = "";
    }
  }

  switch (fieldKey) {
    case "school.name":
      return schoolName;
    case "school.branch":
      return branchName;
    case "school.address":
      return schoolAddress;
    case "school.contact":
      return schoolContact;
    case "school.academicYear":
      return yearName;
    case "student.fullName":
      return student?.name || "Student Name";
    case "student.admissionNo":
      return student?.admissionNo || "—";
    case "student.className":
      return student?.className || "—";
    case "student.section":
      return student?.section || "—";
    case "student.classSection":
      return student ? `${student.className || ""}${student.section ? ` - ${student.section}` : ""}` : "Class 1 - A";
    case "student.rollNo":
      return student?.rollNo || "—";
    case "student.dob":
      return formatShortDate(student?.dob);
    case "student.bloodGroup":
      return student?.bloodGroup || "B+";
    case "student.houseName":
      return houseName || "Unassigned";
    case "student.parentName":
      return student?.parentName || "—";
    case "student.parentContact":
      return student?.mobile || "—";
    case "student.address":
      return student?.address || "—";
    case "custom.text":
    default:
      return fallbackText ?? "";
  }
}

function makeEl(partial) {
  return {
    id: partial.id || `el-${Math.random().toString(36).slice(2, 9)}`,
    type: partial.type || "text",
    fieldKey: partial.fieldKey || "custom.text",
    label: partial.label || "Element",
    text: partial.text || "",
    prefix: partial.prefix || "",
    src: partial.src || "",
    shape: partial.shape || "rect",
    x: partial.x ?? 5,
    y: partial.y ?? 5,
    w: partial.w ?? 20,
    h: partial.h ?? 6,
    rotation: partial.rotation ?? 0,
    opacity: partial.opacity ?? 1,
    locked: Boolean(partial.locked),
    zIndex: partial.zIndex ?? 1,
    fontFamily: partial.fontFamily || "Inter, Arial, sans-serif",
    fontSize: partial.fontSize ?? 7.5,
    fontWeight: partial.fontWeight ?? 400,
    fontStyle: partial.fontStyle || "normal",
    textDecoration: partial.textDecoration || "none",
    textAlign: partial.textAlign || "left",
    color: partial.color || "#1E293B",
    backgroundColor: partial.backgroundColor || "transparent",
    letterSpacing: partial.letterSpacing ?? 0,
    fillColor: partial.fillColor || "#DBEAFE",
    borderColor: partial.borderColor || "transparent",
    borderWidth: partial.borderWidth ?? 0,
    borderRadius: partial.borderRadius ?? 0,
    objectFit: partial.objectFit || "cover",
    lockAspect: Boolean(partial.lockAspect),
  };
}

function createStandardHorizontalFront() {
  return {
    backgroundColor: "#FFFFFF",
    backgroundImage: "",
    backgroundFit: "cover",
    elements: [
      makeEl({ id: "std-f-hdr", type: "shape", shape: "rect", label: "Header Banner", x: 0, y: 0, w: 85.6, h: 13.5, fillColor: "#17365D", zIndex: 1 }),
      makeEl({ id: "std-f-accent", type: "shape", shape: "rect", label: "Accent Strip", x: 0, y: 13.5, w: 85.6, h: 1.2, fillColor: "#2563EB", zIndex: 2 }),
      makeEl({ id: "std-f-logo", type: "image", fieldKey: "school.logo", label: "School logo", x: 3.2, y: 2.3, w: 8.8, h: 8.8, objectFit: "contain", backgroundColor: "#FFFFFF", borderRadius: 1.5, zIndex: 3 }),
      makeEl({ id: "std-f-sname", type: "text", fieldKey: "school.name", label: "School name", x: 14, y: 2.4, w: 68, h: 5.5, fontSize: 9.8, fontWeight: 700, color: "#FFFFFF", zIndex: 3 }),
      makeEl({ id: "std-f-branch", type: "text", fieldKey: "school.branch", label: "Branch name", x: 14, y: 7.8, w: 40, h: 4, fontSize: 6.2, fontWeight: 400, color: "#DBEAFE", zIndex: 3 }),
      makeEl({ id: "std-f-year", type: "text", fieldKey: "school.academicYear", label: "Academic year", x: 58, y: 7.8, w: 24, h: 4, fontSize: 6.2, fontWeight: 600, color: "#BFDBFE", textAlign: "right", zIndex: 3 }),
      makeEl({ id: "std-f-photo", type: "image", fieldKey: "student.photo", label: "Student photograph", x: 4, y: 18, w: 21, h: 26, objectFit: "cover", borderColor: "#2563EB", borderWidth: 0.45, borderRadius: 1.8, lockAspect: true, zIndex: 4 }),
      makeEl({ id: "std-f-name", type: "text", fieldKey: "student.fullName", label: "Student full name", x: 28, y: 18.2, w: 54, h: 6.2, fontSize: 10.5, fontWeight: 700, color: "#142D4E", zIndex: 4 }),
      makeEl({ id: "std-f-adm", type: "text", fieldKey: "student.admissionNo", prefix: "Adm No: ", label: "Admission number", x: 28, y: 25.2, w: 50, h: 4.3, fontSize: 7.2, fontWeight: 600, color: "#1E293B", zIndex: 4 }),
      makeEl({ id: "std-f-cls", type: "text", fieldKey: "student.classSection", prefix: "Class: ", label: "Class & Section", x: 28, y: 29.8, w: 50, h: 4.3, fontSize: 7.2, fontWeight: 600, color: "#1E293B", zIndex: 4 }),
      makeEl({ id: "std-f-roll", type: "text", fieldKey: "student.rollNo", prefix: "Roll No: ", label: "Roll number", x: 28, y: 34.4, w: 26, h: 4.3, fontSize: 7.2, fontWeight: 600, color: "#1E293B", zIndex: 4 }),
      makeEl({ id: "std-f-bg", type: "text", fieldKey: "student.bloodGroup", prefix: "Blood: ", label: "Blood group", x: 56, y: 34.4, w: 26, h: 4.3, fontSize: 7, fontWeight: 700, color: "#DC2626", zIndex: 4 }),
      makeEl({ id: "std-f-house", type: "text", fieldKey: "student.houseName", prefix: "House: ", label: "House name", x: 28, y: 39.1, w: 52, h: 4.3, fontSize: 6.8, fontWeight: 600, color: "#2563EB", zIndex: 4 }),
      makeEl({ id: "std-f-foot", type: "shape", shape: "rect", label: "Footer Strip", x: 0, y: 47.6, w: 85.6, h: 6.4, fillColor: "#17365D", zIndex: 1 }),
      makeEl({ id: "std-f-ftxt", type: "text", fieldKey: "custom.text", text: "STUDENT IDENTITY CARD", label: "Custom text", x: 0, y: 48.6, w: 85.6, h: 4.5, fontSize: 6.2, fontWeight: 700, color: "#FFFFFF", textAlign: "center", letterSpacing: 1.2, zIndex: 3 }),
    ],
  };
}

function createStandardHorizontalBack() {
  return {
    backgroundColor: "#F8FAFC",
    backgroundImage: "",
    backgroundFit: "cover",
    elements: [
      makeEl({ id: "std-b-hdr", type: "shape", shape: "rect", label: "Top Strip", x: 0, y: 0, w: 85.6, h: 8, fillColor: "#17365D", zIndex: 1 }),
      makeEl({ id: "std-b-htxt", type: "text", fieldKey: "custom.text", text: "IF FOUND, PLEASE RETURN TO SCHOOL", label: "Return Notice", x: 4, y: 1.8, w: 77.6, h: 4.4, fontSize: 6.2, fontWeight: 700, color: "#FFFFFF", textAlign: "center", letterSpacing: 0.7, zIndex: 2 }),
      makeEl({ id: "std-b-dob", type: "text", fieldKey: "student.dob", prefix: "Date of Birth: ", label: "Date of birth", x: 5, y: 11.5, w: 75, h: 4.3, fontSize: 6.8, fontWeight: 500, color: "#1E293B", zIndex: 3 }),
      makeEl({ id: "std-b-parent", type: "text", fieldKey: "student.parentName", prefix: "Parent / Guardian: ", label: "Parent name", x: 5, y: 16.5, w: 75, h: 4.3, fontSize: 6.8, fontWeight: 500, color: "#1E293B", zIndex: 3 }),
      makeEl({ id: "std-b-pphone", type: "text", fieldKey: "student.parentContact", prefix: "Emergency Contact: ", label: "Parent contact", x: 5, y: 21.5, w: 75, h: 4.3, fontSize: 6.8, fontWeight: 600, color: "#142D4E", zIndex: 3 }),
      makeEl({ id: "std-b-saddr", type: "text", fieldKey: "student.address", prefix: "Address: ", label: "Address", x: 5, y: 26.5, w: 75, h: 6.5, fontSize: 6.4, fontWeight: 400, color: "#475569", zIndex: 3 }),
      makeEl({ id: "std-b-line", type: "line", shape: "line", label: "Divider", x: 5, y: 34.5, w: 75.6, h: 0.8, fillColor: "#CBD5E1", borderColor: "#CBD5E1", borderWidth: 0.35, zIndex: 2 }),
      makeEl({ id: "std-b-schaddr", type: "text", fieldKey: "school.address", label: "School address", x: 5, y: 36.8, w: 48, h: 6.5, fontSize: 6, fontWeight: 500, color: "#334155", zIndex: 3 }),
      makeEl({ id: "std-b-schph", type: "text", fieldKey: "school.contact", prefix: "Tel: ", label: "School contact", x: 5, y: 44.2, w: 46, h: 4.2, fontSize: 6.2, fontWeight: 600, color: "#17365D", zIndex: 3 }),
      makeEl({ id: "std-b-sigline", type: "line", shape: "line", label: "Signature Line", x: 56, y: 44.5, w: 24, h: 0.6, fillColor: "#64748B", borderColor: "#64748B", borderWidth: 0.3, zIndex: 2 }),
      makeEl({ id: "std-b-siglbl", type: "text", fieldKey: "custom.text", text: "Principal Signature", label: "Signature Label", x: 54, y: 45.8, w: 28, h: 3.8, fontSize: 5.5, fontWeight: 600, color: "#475569", textAlign: "center", zIndex: 3 }),
    ],
  };
}

function createPortraitFront() {
  return {
    backgroundColor: "#FFFFFF",
    backgroundImage: "",
    backgroundFit: "cover",
    elements: [
      makeEl({ id: "prt-f-hdr", type: "shape", shape: "rect", label: "Header Banner", x: 0, y: 0, w: 54, h: 17.5, fillColor: "#17365D", zIndex: 1 }),
      makeEl({ id: "prt-f-accent", type: "shape", shape: "rect", label: "Accent Strip", x: 0, y: 17.5, w: 54, h: 1.4, fillColor: "#2563EB", zIndex: 2 }),
      makeEl({ id: "prt-f-logo", type: "image", fieldKey: "school.logo", label: "School logo", x: 22.5, y: 2.2, w: 9, h: 9, objectFit: "contain", backgroundColor: "#FFFFFF", borderRadius: 1.6, zIndex: 3 }),
      makeEl({ id: "prt-f-sname", type: "text", fieldKey: "school.name", label: "School name", x: 2.5, y: 11.7, w: 49, h: 4.5, fontSize: 7.4, fontWeight: 700, color: "#FFFFFF", textAlign: "center", zIndex: 3 }),
      makeEl({ id: "prt-f-photo", type: "image", fieldKey: "student.photo", label: "Student photograph", x: 15, y: 22, w: 24, h: 30, objectFit: "cover", borderColor: "#2563EB", borderWidth: 0.45, borderRadius: 2, lockAspect: true, zIndex: 4 }),
      makeEl({ id: "prt-f-name", type: "text", fieldKey: "student.fullName", label: "Student full name", x: 3, y: 54.5, w: 48, h: 6, fontSize: 9.2, fontWeight: 700, color: "#142D4E", textAlign: "center", zIndex: 4 }),
      makeEl({ id: "prt-f-adm", type: "text", fieldKey: "student.admissionNo", prefix: "Adm: ", label: "Admission number", x: 4, y: 61.5, w: 46, h: 4, fontSize: 6.8, fontWeight: 600, color: "#334155", textAlign: "center", zIndex: 4 }),
      makeEl({ id: "prt-f-cls", type: "text", fieldKey: "student.classSection", prefix: "Class: ", label: "Class & Section", x: 4, y: 66, w: 46, h: 4, fontSize: 6.8, fontWeight: 600, color: "#1E293B", textAlign: "center", zIndex: 4 }),
      makeEl({ id: "prt-f-roll", type: "text", fieldKey: "student.rollNo", prefix: "Roll No: ", label: "Roll number", x: 4, y: 70.5, w: 46, h: 4, fontSize: 6.6, fontWeight: 600, color: "#475569", textAlign: "center", zIndex: 4 }),
      makeEl({ id: "prt-f-year", type: "text", fieldKey: "school.academicYear", label: "Academic year", x: 4, y: 75, w: 46, h: 3.6, fontSize: 6, fontWeight: 700, color: "#2563EB", textAlign: "center", zIndex: 4 }),
      makeEl({ id: "prt-f-foot", type: "shape", shape: "rect", label: "Footer Strip", x: 0, y: 79.4, w: 54, h: 6.2, fillColor: "#17365D", zIndex: 1 }),
      makeEl({ id: "prt-f-ftxt", type: "text", fieldKey: "custom.text", text: "STUDENT IDENTITY CARD", label: "Custom text", x: 0, y: 80.5, w: 54, h: 4, fontSize: 5.5, fontWeight: 700, color: "#FFFFFF", textAlign: "center", letterSpacing: 0.7, zIndex: 3 }),
    ],
  };
}

function createPortraitBack() {
  return {
    backgroundColor: "#F8FAFC",
    backgroundImage: "",
    backgroundFit: "cover",
    elements: [
      makeEl({ id: "prt-b-hdr", type: "shape", shape: "rect", label: "Header Strip", x: 0, y: 0, w: 54, h: 9, fillColor: "#17365D", zIndex: 1 }),
      makeEl({ id: "prt-b-htxt", type: "text", fieldKey: "custom.text", text: "EMERGENCY DETAILS", label: "Title", x: 2, y: 2.5, w: 50, h: 4.2, fontSize: 6.2, fontWeight: 700, color: "#FFFFFF", textAlign: "center", letterSpacing: 0.8, zIndex: 2 }),
      makeEl({ id: "prt-b-dob", type: "text", fieldKey: "student.dob", prefix: "DOB: ", label: "Date of birth", x: 4, y: 14, w: 46, h: 4.5, fontSize: 6.6, fontWeight: 500, color: "#1E293B", zIndex: 3 }),
      makeEl({ id: "prt-b-bg", type: "text", fieldKey: "student.bloodGroup", prefix: "Blood Group: ", label: "Blood group", x: 4, y: 19.5, w: 46, h: 4.5, fontSize: 6.6, fontWeight: 700, color: "#DC2626", zIndex: 3 }),
      makeEl({ id: "prt-b-parent", type: "text", fieldKey: "student.parentName", prefix: "Parent: ", label: "Parent name", x: 4, y: 25, w: 46, h: 4.5, fontSize: 6.6, fontWeight: 500, color: "#1E293B", zIndex: 3 }),
      makeEl({ id: "prt-b-ph", type: "text", fieldKey: "student.parentContact", prefix: "Phone: ", label: "Parent contact", x: 4, y: 30.5, w: 46, h: 4.5, fontSize: 6.8, fontWeight: 600, color: "#142D4E", zIndex: 3 }),
      makeEl({ id: "prt-b-addr", type: "text", fieldKey: "student.address", prefix: "Address: ", label: "Address", x: 4, y: 36, w: 46, h: 8, fontSize: 6.2, fontWeight: 400, color: "#475569", zIndex: 3 }),
      makeEl({ id: "prt-b-line", type: "line", shape: "line", label: "Divider", x: 4, y: 47, w: 46, h: 0.8, fillColor: "#CBD5E1", borderColor: "#CBD5E1", borderWidth: 0.35, zIndex: 2 }),
      makeEl({ id: "prt-b-sch", type: "text", fieldKey: "school.name", label: "School name", x: 4, y: 50, w: 46, h: 5, fontSize: 6.8, fontWeight: 700, color: "#17365D", textAlign: "center", zIndex: 3 }),
      makeEl({ id: "prt-b-saddr", type: "text", fieldKey: "school.address", label: "School address", x: 4, y: 55.5, w: 46, h: 7.5, fontSize: 5.8, fontWeight: 400, color: "#475569", textAlign: "center", zIndex: 3 }),
      makeEl({ id: "prt-b-sph", type: "text", fieldKey: "school.contact", label: "School contact", x: 4, y: 63.5, w: 46, h: 4.2, fontSize: 6, fontWeight: 600, color: "#2563EB", textAlign: "center", zIndex: 3 }),
      makeEl({ id: "prt-b-sigline", type: "line", shape: "line", label: "Signature Line", x: 14, y: 76.5, w: 26, h: 0.6, fillColor: "#64748B", borderColor: "#64748B", borderWidth: 0.3, zIndex: 2 }),
      makeEl({ id: "prt-b-siglbl", type: "text", fieldKey: "custom.text", text: "Authorised Signatory", label: "Signature Label", x: 8, y: 77.8, w: 38, h: 3.8, fontSize: 5.5, fontWeight: 600, color: "#475569", textAlign: "center", zIndex: 3 }),
    ],
  };
}

function createPrimaryFront() {
  return {
    backgroundColor: "#F0F7FF",
    backgroundImage: "",
    backgroundFit: "cover",
    elements: [
      makeEl({ id: "pri-f-hdr", type: "shape", shape: "rect", label: "Header Banner", x: 0, y: 0, w: 85.6, h: 14, fillColor: "#2563EB", zIndex: 1 }),
      makeEl({ id: "pri-f-logo", type: "image", fieldKey: "school.logo", label: "School logo", x: 3.5, y: 2.5, w: 9, h: 9, objectFit: "contain", backgroundColor: "#FFFFFF", borderRadius: 2, zIndex: 3 }),
      makeEl({ id: "pri-f-sname", type: "text", fieldKey: "school.name", label: "School name", x: 14.5, y: 2.8, w: 66, h: 5.5, fontSize: 9.5, fontWeight: 700, color: "#FFFFFF", zIndex: 3 }),
      makeEl({ id: "pri-f-sub", type: "text", fieldKey: "custom.text", text: "PRIMARY WING · STUDENT ID", label: "Wing Subtitle", x: 14.5, y: 8.3, w: 60, h: 4, fontSize: 6.2, fontWeight: 600, color: "#DBEAFE", letterSpacing: 0.8, zIndex: 3 }),
      makeEl({ id: "pri-f-photo", type: "image", fieldKey: "student.photo", label: "Student photograph", x: 4.5, y: 18, w: 22, h: 27, objectFit: "cover", borderColor: "#2563EB", borderWidth: 0.5, borderRadius: 2.5, lockAspect: true, zIndex: 4 }),
      makeEl({ id: "pri-f-name", type: "text", fieldKey: "student.fullName", label: "Student full name", x: 30, y: 19, w: 52, h: 6.5, fontSize: 11, fontWeight: 700, color: "#142D4E", zIndex: 4 }),
      makeEl({ id: "pri-f-cls", type: "text", fieldKey: "student.classSection", prefix: "Class: ", label: "Class & Section", x: 30, y: 26.8, w: 50, h: 4.6, fontSize: 7.8, fontWeight: 600, color: "#2563EB", zIndex: 4 }),
      makeEl({ id: "pri-f-adm", type: "text", fieldKey: "student.admissionNo", prefix: "Adm No: ", label: "Admission number", x: 30, y: 32.2, w: 50, h: 4.4, fontSize: 7.2, fontWeight: 600, color: "#334155", zIndex: 4 }),
      makeEl({ id: "pri-f-pph", type: "text", fieldKey: "student.parentContact", prefix: "Parent Tel: ", label: "Parent contact", x: 30, y: 37.4, w: 50, h: 4.4, fontSize: 7.2, fontWeight: 600, color: "#1E293B", zIndex: 4 }),
      makeEl({ id: "pri-f-bar", type: "shape", shape: "rect", label: "Bottom Accent", x: 0, y: 50, w: 85.6, h: 4, fillColor: "#17365D", zIndex: 1 }),
    ],
  };
}

export function createDefaultSideDesign() {
  return {
    backgroundColor: "#FFFFFF",
    backgroundImage: "",
    backgroundFit: "cover",
    elements: [],
  };
}

export function createInitialFormats() {
  const now = new Date().toISOString();
  return [
    {
      id: "fmt-standard-student",
      name: "Standard Student ID",
      orientation: "HORIZONTAL",
      widthMm: 85.6,
      heightMm: 54,
      sides: "DOUBLE",
      isDefault: true,
      active: true,
      updatedAt: now,
      frontDesign: createStandardHorizontalFront(),
      backDesign: createStandardHorizontalBack(),
    },
    {
      id: "fmt-portrait-id",
      name: "Portrait ID",
      orientation: "VERTICAL",
      widthMm: 54,
      heightMm: 85.6,
      sides: "DOUBLE",
      isDefault: false,
      active: true,
      updatedAt: now,
      frontDesign: createPortraitFront(),
      backDesign: createPortraitBack(),
    },
    {
      id: "fmt-primary-id",
      name: "Primary ID",
      orientation: "HORIZONTAL",
      widthMm: 85.6,
      heightMm: 54,
      sides: "SINGLE",
      isDefault: false,
      active: false,
      updatedAt: now,
      frontDesign: createPrimaryFront(),
      backDesign: createDefaultSideDesign(),
    },
  ];
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

let formatsCache = createInitialFormats();
let hydrated = false;
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(formatsCache));
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function persistAll(list) {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      list.forEach((item) => store.put(item));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful fallback if IndexedDB is blocked in private mode
  }
}

export async function hydrateIdCardFormats() {
  if (hydrated) return formatsCache;
  hydrated = true;
  try {
    const db = await openDb();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (rows.length > 0) {
      formatsCache = rows;
      notify();
    } else {
      await persistAll(formatsCache);
    }
  } catch {
    // Keep in-memory defaults
  }
  return formatsCache;
}

export function getIdCardFormats() {
  return formatsCache;
}

export function getIdCardFormatById(id) {
  return formatsCache.find((f) => f.id === id) || null;
}

export function getDefaultActiveFormat() {
  return (
    formatsCache.find((f) => f.active && f.isDefault) ||
    formatsCache.find((f) => f.active) ||
    formatsCache[0] ||
    null
  );
}

export function useIdCardFormats() {
  const [list, setList] = useState(formatsCache);
  useEffect(() => {
    listeners.add(setList);
    hydrateIdCardFormats();
    return () => listeners.delete(setList);
  }, []);
  return list;
}

export function createIdCardFormat(payload) {
  const name = String(payload.name || "").trim();
  if (!name) throw new Error("Format name is required.");
  if (formatsCache.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
    throw new Error(`A format named "${name}" already exists.`);
  }
  const widthMm = Number(payload.widthMm);
  const heightMm = Number(payload.heightMm);
  if (!Number.isFinite(widthMm) || widthMm <= 0 || !Number.isFinite(heightMm) || heightMm <= 0) {
    throw new Error("Width and height must be positive numbers.");
  }
  const active = Boolean(payload.active);
  const isDefault = Boolean(payload.isDefault);
  if (isDefault && !active) {
    throw new Error("Inactive formats cannot be set as default.");
  }
  const orientation = payload.orientation === "VERTICAL" ? "VERTICAL" : "HORIZONTAL";
  const sides = payload.sides === "SINGLE" ? "SINGLE" : "DOUBLE";

  const newFormat = {
    id: `fmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    orientation,
    widthMm,
    heightMm,
    sides,
    isDefault,
    active,
    updatedAt: new Date().toISOString(),
    frontDesign: {
      backgroundColor: "#FFFFFF",
      backgroundImage: "",
      backgroundFit: "cover",
      elements: [
        makeEl({
          type: "shape",
          shape: "rect",
          label: "Header Banner",
          x: 0,
          y: 0,
          w: widthMm,
          h: orientation === "VERTICAL" ? 16 : 12,
          fillColor: "#17365D",
          zIndex: 1,
        }),
        makeEl({
          type: "text",
          fieldKey: "school.name",
          label: "School name",
          x: 4,
          y: 3,
          w: Math.max(20, widthMm - 8),
          h: 6,
          fontSize: orientation === "VERTICAL" ? 7.5 : 9,
          fontWeight: 700,
          color: "#FFFFFF",
          textAlign: orientation === "VERTICAL" ? "center" : "left",
          zIndex: 2,
        }),
      ],
    },
    backDesign: createDefaultSideDesign(),
  };

  formatsCache = [
    ...formatsCache.map((f) => (isDefault ? { ...f, isDefault: false } : f)),
    newFormat,
  ];
  notify();
  persistAll(formatsCache);
  return newFormat;
}

export function updateIdCardFormatMeta(id, payload) {
  const existing = formatsCache.find((f) => f.id === id);
  if (!existing) throw new Error("Format not found.");
  const name = String(payload.name ?? existing.name).trim();
  if (!name) throw new Error("Format name is required.");
  if (formatsCache.some((f) => f.id !== id && f.name.toLowerCase() === name.toLowerCase())) {
    throw new Error(`A format named "${name}" already exists.`);
  }
  const widthMm = Number(payload.widthMm ?? existing.widthMm);
  const heightMm = Number(payload.heightMm ?? existing.heightMm);
  if (!Number.isFinite(widthMm) || widthMm <= 0 || !Number.isFinite(heightMm) || heightMm <= 0) {
    throw new Error("Width and height must be positive numbers.");
  }
  const active = payload.active !== undefined ? Boolean(payload.active) : existing.active;
  const isDefault = payload.isDefault !== undefined ? Boolean(payload.isDefault) : existing.isDefault;
  if (isDefault && !active) {
    throw new Error("Inactive formats cannot be set as default.");
  }

  formatsCache = formatsCache.map((f) => {
    if (f.id === id) {
      return {
        ...f,
        name,
        orientation: payload.orientation === "VERTICAL" ? "VERTICAL" : payload.orientation === "HORIZONTAL" ? "HORIZONTAL" : f.orientation,
        widthMm,
        heightMm,
        sides: payload.sides === "SINGLE" ? "SINGLE" : payload.sides === "DOUBLE" ? "DOUBLE" : f.sides,
        active,
        isDefault,
        updatedAt: new Date().toISOString(),
        // Preserve existing frontDesign and backDesign!
      };
    }
    return isDefault ? { ...f, isDefault: false } : f;
  });
  notify();
  persistAll(formatsCache);
  return getIdCardFormatById(id);
}

export function toggleIdCardFormatActive(id) {
  const existing = formatsCache.find((f) => f.id === id);
  if (!existing) throw new Error("Format not found.");
  const nextActive = !existing.active;
  if (!nextActive && existing.isDefault) {
    throw new Error("Set another active format as default before deactivating this one.");
  }
  return updateIdCardFormatMeta(id, { active: nextActive });
}

export function saveIdCardFormatDesign(id, { frontDesign, backDesign }) {
  const existing = formatsCache.find((f) => f.id === id);
  if (!existing) throw new Error("Format not found.");
  formatsCache = formatsCache.map((f) =>
    f.id === id
      ? {
          ...f,
          frontDesign: deepClone(frontDesign),
          backDesign: deepClone(backDesign),
          updatedAt: new Date().toISOString(),
        }
      : f
  );
  notify();
  persistAll(formatsCache);
  return getIdCardFormatById(id);
}

export function makeNewElementFromPalette(paletteItem, cardW, cardH, existingCount = 0) {
  const w = Math.min(paletteItem.w || 24, cardW * 0.85);
  const h = Math.min(paletteItem.h || 6, cardH * 0.85);
  const x = Math.max(1, Number(((cardW - w) / 2).toFixed(1)));
  const y = Math.max(1, Number(((cardH - h) / 2).toFixed(1)));
  return makeEl({
    type: paletteItem.type === "imageUpload" ? "image" : paletteItem.type,
    fieldKey: paletteItem.key,
    label: paletteItem.label,
    text: paletteItem.text || "",
    shape: paletteItem.shape || "rect",
    src: paletteItem.src || "",
    x,
    y,
    w,
    h,
    zIndex: existingCount + 2,
    fontSize: paletteItem.fontSize ?? 7.5,
    fontWeight: paletteItem.fontWeight ?? 500,
    color: paletteItem.color || "#1E293B",
    backgroundColor: paletteItem.backgroundColor || "transparent",
    fillColor: paletteItem.fillColor || "#DBEAFE",
    borderColor: paletteItem.borderColor || (paletteItem.type === "shape" ? "#2563EB" : "transparent"),
    borderWidth: paletteItem.borderWidth ?? (paletteItem.type === "shape" ? 0.35 : 0),
    borderRadius: paletteItem.borderRadius ?? 0,
    objectFit: paletteItem.objectFit || "cover",
    lockAspect: Boolean(paletteItem.lockAspect),
  });
}
