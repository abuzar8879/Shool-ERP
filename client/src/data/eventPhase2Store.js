import { useEffect, useState } from "react";
import { getTodayIso } from "./eventCalendarStore.js";

function offsetDaysIso(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function makeSamplePhotoSvg(title, subtitle, c1, c2, badge = "DEMO PHOTO") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="520" fill="url(#bg)"/><circle cx="690" cy="110" r="160" fill="#ffffff" opacity="0.11"/><circle cx="130" cy="430" r="130" fill="#ffffff" opacity="0.09"/><rect x="44" y="42" width="136" height="32" rx="16" fill="#ffffff" opacity="0.22"/><text x="112" y="63" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#ffffff">${badge}</text><text x="48" y="252" font-family="Arial,sans-serif" font-size="38" font-weight="800" fill="#ffffff">${title}</text><text x="48" y="296" font-family="Arial,sans-serif" font-size="21" fill="#ffffff" opacity="0.9">${subtitle}</text><text x="48" y="468" font-family="Arial,sans-serif" font-size="15" fill="#ffffff" opacity="0.72">PowerStudent ERP · Local Demo Gallery Preview</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const PARTICIPATION_TYPES = ["Participant", "Volunteer", "Audience"];

export const REGISTRATION_STATUSES = [
  "Registered",
  "Confirmed",
  "Attended",
  "Absent",
  "Cancelled",
];

export const REG_STATUS_STYLES = {
  Registered: { tone: "blue", bg: "#EFF6FF", color: "#1D4ED8" },
  Confirmed: { tone: "indigo", bg: "#EEF2FF", color: "#4338CA" },
  Attended: { tone: "success", bg: "#F0FDF4", color: "#15803D" },
  Absent: { tone: "amber", bg: "#FFFBEB", color: "#B45309" },
  Cancelled: { tone: "red", bg: "#FEF2F2", color: "#B91C1C" },
};

export const RECIPIENT_TYPES = [
  "All School",
  "Selected Class",
  "Registered Participants",
  "Staff",
];

export const NOTIFICATION_STATUSES = [
  "Draft",
  "Ready to Send",
  "Demo Sent",
  "Cancelled",
];

export const NOTIFICATION_STATUS_STYLES = {
  Draft: { tone: "amber" },
  "Ready to Send": { tone: "blue" },
  "Demo Sent": { tone: "success" },
  Cancelled: { tone: "red" },
};

export const PHOTO_CONSENT_OPTIONS = [
  "Consent Received",
  "Consent Pending",
  "Not Applicable",
];

export const CONSENT_STYLES = {
  "Consent Received": { tone: "success" },
  "Consent Pending": { tone: "amber" },
  "Not Applicable": { tone: "neutral" },
};

export const EVENT_NOTIFICATION_TEMPLATES = [
  {
    id: "tpl-announce",
    label: "New Event Announcement",
    title: "Upcoming Event: {eventName}",
    body: "Dear School Community, we are pleased to announce {eventName} scheduled on {eventDate} at {venue}. Please check details with the school office.",
  },
  {
    id: "tpl-reminder",
    label: "Event Reminder",
    title: "Reminder: {eventName}",
    body: "Gentle reminder that {eventName} will be held on {eventDate} at {venue}. Participants are requested to report 30 minutes prior to start time.",
  },
  {
    id: "tpl-confirm",
    label: "Registration Confirmation",
    title: "Registration Confirmed — {eventName}",
    body: "Thank you for registering for {eventName} on {eventDate} at {venue}. Please note the event instructions shared by your coordinator.",
  },
  {
    id: "tpl-change",
    label: "Event Date or Venue Change",
    title: "Schedule Update: {eventName}",
    body: "Please note an update regarding {eventName}. Revised schedule: {eventDate} at {venue}. Kindly contact the coordinator for clarifications.",
  },
  {
    id: "tpl-cancel",
    label: "Event Cancellation",
    title: "Cancellation Notice: {eventName}",
    body: "We regret to inform you that {eventName} originally planned on {eventDate} at {venue} has been cancelled. Further updates will follow shortly.",
  },
];

// Hardcoded demo student directory for searchable dropdown / class registration
export const DEMO_EVENT_STUDENTS = [
  { id: "evstu-01", admissionNo: "ADM-2026-101", name: "Aarav Sharma", className: "Class 1", section: "A" },
  { id: "evstu-02", admissionNo: "ADM-2026-102", name: "Ananya Patel", className: "Class 1", section: "A" },
  { id: "evstu-03", admissionNo: "ADM-2026-103", name: "Vivaan Kulkarni", className: "Class 1", section: "B" },
  { id: "evstu-04", admissionNo: "ADM-2026-104", name: "Saanvi Deshmukh", className: "Class 2", section: "A" },
  { id: "evstu-05", admissionNo: "ADM-2026-105", name: "Ishaan Verma", className: "Class 2", section: "B" },
  { id: "evstu-06", admissionNo: "ADM-2026-106", name: "Diya Nair", className: "Class 3", section: "A" },
  { id: "evstu-07", admissionNo: "ADM-2026-107", name: "Reyansh Joshi", className: "Class 3", section: "C" },
  { id: "evstu-08", admissionNo: "ADM-2026-108", name: "Meera Iyer", className: "Class 4", section: "B" },
  { id: "evstu-09", admissionNo: "ADM-2026-109", name: "Rohan Deshmukh", className: "Class 5", section: "A" },
  { id: "evstu-10", admissionNo: "ADM-2026-110", name: "Devansh Kulkarni", className: "Class 5", section: "B" },
  { id: "evstu-11", admissionNo: "ADM-2026-111", name: "Kabir Verma", className: "Class 6", section: "A" },
  { id: "evstu-12", admissionNo: "ADM-2026-112", name: "Nisha Mehta", className: "Class 6", section: "B" },
  { id: "evstu-13", admissionNo: "ADM-2026-113", name: "Pranav Gokhale", className: "Nursery", section: "A" },
  { id: "evstu-14", admissionNo: "ADM-2026-114", name: "Kavya More", className: "LKG", section: "A" },
  { id: "evstu-15", admissionNo: "ADM-2026-115", name: "Arjun Rao", className: "UKG", section: "B" },
];

// Hardcoded demo staff directory & departments for Staff event registration
export const DEMO_DEPARTMENTS = [
  "Mathematics",
  "Science",
  "Languages",
  "Administration",
  "Sports / PE",
  "Examinations",
  "Art & Culture",
  "Transport",
];

export const DEMO_EVENT_STAFF = [
  { id: "evstf-01", employeeId: "EMP-2026-001", name: "Mrs. Kavita Deshmukh", department: "Administration", role: "Vice Principal" },
  { id: "evstf-02", employeeId: "EMP-2026-002", name: "Mr. Rajesh Kulkarni", department: "Mathematics", role: "Senior Teacher" },
  { id: "evstf-03", employeeId: "EMP-2026-003", name: "Ms. Sunita Joshi", department: "Examinations", role: "Exam Coordinator" },
  { id: "evstf-04", employeeId: "EMP-2026-004", name: "Dr. Meena Iyer", department: "Science", role: "HOD Science" },
  { id: "evstf-05", employeeId: "EMP-2026-005", name: "Coach Vikram Rathore", department: "Sports / PE", role: "Sports Director" },
  { id: "evstf-06", employeeId: "EMP-2026-006", name: "Ms. Neha Joshi", department: "Art & Culture", role: "Art Teacher" },
  { id: "evstf-07", employeeId: "EMP-2026-007", name: "Mrs. Priya Nair", department: "Languages", role: "English Teacher" },
  { id: "evstf-08", employeeId: "EMP-2026-008", name: "Mr. Ramesh Pawar", department: "Transport", role: "Transport Supervisor" },
];

/**
 * Determines which registration options are valid for an event based on
 * registrationRequired and targetAudience.
 */
export function getRegistrationOptionsForEvent(event) {
  if (!event) return { required: true, allowStudent: true, allowStaff: true, studentModes: ["Individual Student", "Entire Class"], staffModes: ["Individual Staff", "All Staff"], note: "" };
  if (!event.registrationRequired) {
    return {
      required: false,
      allowStudent: false,
      allowStaff: false,
      studentModes: [],
      staffModes: [],
      note: "Registration is not required for this event.",
    };
  }
  switch (event.targetAudience) {
    case "Staff":
      return {
        required: true,
        allowStudent: false,
        allowStaff: true,
        studentModes: [],
        staffModes: ["Individual Staff", "All Staff"],
        note: "Staff event — only Staff registration options are available.",
      };
    case "Selected Students":
      return {
        required: true,
        allowStudent: true,
        allowStaff: false,
        studentModes: ["Individual Student"],
        staffModes: [],
        note: "Selected Students event — Individual Student registration only.",
      };
    case "Selected Classes":
      return {
        required: true,
        allowStudent: true,
        allowStaff: false,
        studentModes: ["Entire Class"],
        staffModes: [],
        note: "Selected Classes event — Entire Class registration only.",
      };
    default:
      return {
        required: true,
        allowStudent: true,
        allowStaff: true,
        studentModes: ["Individual Student", "Entire Class"],
        staffModes: ["Individual Staff", "All Staff"],
        note: "All School event — registration is optional.",
      };
  }
}

// Realistic demo registrations (both Student and Staff) linked to Phase 1 events
const INITIAL_REGISTRATIONS = [
  { id: "REG-2027-001", eventId: "EVT-2027-001", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-01", personName: "Aarav Sharma", studentName: "Aarav Sharma", identifier: "ADM-2026-101", admissionNo: "ADM-2026-101", employeeId: "", className: "Class 1", section: "A", department: "", registrationDate: offsetDaysIso(-10), participationType: "Participant", status: "Confirmed", remarks: "Group dance performance" },
  { id: "REG-2027-002", eventId: "EVT-2027-001", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-04", personName: "Saanvi Deshmukh", studentName: "Saanvi Deshmukh", identifier: "ADM-2026-104", admissionNo: "ADM-2026-104", employeeId: "", className: "Class 2", section: "A", department: "", registrationDate: offsetDaysIso(-9), participationType: "Participant", status: "Confirmed", remarks: "Classical vocal solo" },
  { id: "REG-2027-003", eventId: "EVT-2027-001", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-09", personName: "Rohan Deshmukh", studentName: "Rohan Deshmukh", identifier: "ADM-2026-109", admissionNo: "ADM-2026-109", employeeId: "", className: "Class 5", section: "A", department: "", registrationDate: offsetDaysIso(-8), participationType: "Volunteer", status: "Registered", remarks: "Backstage coordination" },
  { id: "REG-2027-004", eventId: "EVT-2027-002", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-06", personName: "Diya Nair", studentName: "Diya Nair", identifier: "ADM-2026-106", admissionNo: "ADM-2026-106", employeeId: "", className: "Class 3", section: "A", department: "", registrationDate: offsetDaysIso(-7), participationType: "Participant", status: "Confirmed", remarks: "Patriotic speech" },
  { id: "REG-2027-005", eventId: "EVT-2027-002", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-11", personName: "Kabir Verma", studentName: "Kabir Verma", identifier: "ADM-2026-111", admissionNo: "ADM-2026-111", employeeId: "", className: "Class 6", section: "A", department: "", registrationDate: offsetDaysIso(-7), participationType: "Volunteer", status: "Confirmed", remarks: "March past flag escort" },
  { id: "REG-2027-006", eventId: "EVT-2027-005", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-02", personName: "Ananya Patel", studentName: "Ananya Patel", identifier: "ADM-2026-102", admissionNo: "ADM-2026-102", employeeId: "", className: "Class 1", section: "A", department: "", registrationDate: offsetDaysIso(-5), participationType: "Audience", status: "Attended", remarks: "Slot 10:00 AM" },
  { id: "REG-2027-007", eventId: "EVT-2027-005", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-03", personName: "Vivaan Kulkarni", studentName: "Vivaan Kulkarni", identifier: "ADM-2026-103", admissionNo: "ADM-2026-103", employeeId: "", className: "Class 1", section: "B", department: "", registrationDate: offsetDaysIso(-5), participationType: "Audience", status: "Registered", remarks: "Slot 11:30 AM" },
  { id: "REG-2027-008", eventId: "EVT-2027-007", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-08", personName: "Meera Iyer", studentName: "Meera Iyer", identifier: "ADM-2026-108", admissionNo: "ADM-2026-108", employeeId: "", className: "Class 4", section: "B", department: "", registrationDate: offsetDaysIso(-3), participationType: "Participant", status: "Registered", remarks: "Solar irrigation model" },
  { id: "REG-2027-009", eventId: "EVT-2027-008", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-10", personName: "Devansh Kulkarni", studentName: "Devansh Kulkarni", identifier: "ADM-2026-110", admissionNo: "ADM-2026-110", employeeId: "", className: "Class 5", section: "B", department: "", registrationDate: offsetDaysIso(-14), participationType: "Participant", status: "Attended", remarks: "Forward — U-14 squad" },
  { id: "REG-2027-010", eventId: "EVT-2027-008", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-12", personName: "Nisha Mehta", studentName: "Nisha Mehta", identifier: "ADM-2026-112", admissionNo: "ADM-2026-112", employeeId: "", className: "Class 6", section: "B", department: "", registrationDate: offsetDaysIso(-14), participationType: "Volunteer", status: "Attended", remarks: "Scoreboard assistant" },
  { id: "REG-2027-011", eventId: "EVT-2027-008", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-05", personName: "Ishaan Verma", studentName: "Ishaan Verma", identifier: "ADM-2026-105", admissionNo: "ADM-2026-105", employeeId: "", className: "Class 2", section: "B", department: "", registrationDate: offsetDaysIso(-13), participationType: "Audience", status: "Absent", remarks: "On medical leave" },
  { id: "REG-2027-012", eventId: "EVT-2027-001", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-07", personName: "Reyansh Joshi", studentName: "Reyansh Joshi", identifier: "ADM-2026-107", admissionNo: "ADM-2026-107", employeeId: "", className: "Class 3", section: "C", department: "", registrationDate: offsetDaysIso(-4), participationType: "Participant", status: "Cancelled", remarks: "Travel conflict" },
  // Staff registration demo rows
  { id: "REG-2027-013", eventId: "EVT-2027-009", academicYearId: "", academicYearName: "2026-2027", personType: "Staff", staffId: "evstf-03", studentId: "", personName: "Ms. Sunita Joshi", studentName: "Ms. Sunita Joshi", identifier: "EMP-2026-003", admissionNo: "", employeeId: "EMP-2026-003", className: "", section: "", department: "Examinations", registrationDate: offsetDaysIso(-3), participationType: "Participant", status: "Confirmed", remarks: "Meeting chair" },
  { id: "REG-2027-014", eventId: "EVT-2027-009", academicYearId: "", academicYearName: "2026-2027", personType: "Staff", staffId: "evstf-02", studentId: "", personName: "Mr. Rajesh Kulkarni", studentName: "Mr. Rajesh Kulkarni", identifier: "EMP-2026-002", admissionNo: "", employeeId: "EMP-2026-002", className: "", section: "", department: "Mathematics", registrationDate: offsetDaysIso(-2), participationType: "Participant", status: "Registered", remarks: "Paper moderation lead" },
  { id: "REG-2027-015", eventId: "EVT-2027-010", academicYearId: "", academicYearName: "2026-2027", personType: "Staff", staffId: "evstf-01", studentId: "", personName: "Mrs. Kavita Deshmukh", studentName: "Mrs. Kavita Deshmukh", identifier: "EMP-2026-001", admissionNo: "", employeeId: "EMP-2026-001", className: "", section: "", department: "Administration", registrationDate: offsetDaysIso(-2), participationType: "Volunteer", status: "Confirmed", remarks: "Opening keynote" },
  { id: "REG-2027-016", eventId: "EVT-2027-010", academicYearId: "", academicYearName: "2026-2027", personType: "Staff", staffId: "evstf-04", studentId: "", personName: "Dr. Meena Iyer", studentName: "Dr. Meena Iyer", identifier: "EMP-2026-004", admissionNo: "", employeeId: "EMP-2026-004", className: "", section: "", department: "Science", registrationDate: offsetDaysIso(-2), participationType: "Participant", status: "Attended", remarks: "Lab safety session" },
  { id: "REG-2027-017", eventId: "EVT-2027-011", academicYearId: "", academicYearName: "2026-2027", personType: "Student", studentId: "evstu-14", personName: "Kavya More", studentName: "Kavya More", identifier: "ADM-2026-114", admissionNo: "ADM-2026-114", employeeId: "", className: "LKG", section: "A", department: "", registrationDate: offsetDaysIso(-1), participationType: "Participant", status: "Confirmed", remarks: "Crayon sketching group" },
];

// 6 realistic demo event notifications (DEMO ONLY — nothing sent)
const INITIAL_NOTIFICATIONS = [
  { id: "ENTF-2027-001", eventId: "EVT-2027-001", title: "Annual Day Celebration Announced", recipientType: "All School", recipientDetail: "All School", templateUsed: "New Event Announcement", message: "Dear School Community, Annual Day Celebration will be held at Main School Auditorium. Please coordinate with class teachers for rehearsal schedules.", scheduledAt: "", date: offsetDaysIso(-10), status: "Demo Sent" },
  { id: "ENTF-2027-002", eventId: "EVT-2027-002", title: "Independence Day Assembly Reminder", recipientType: "All School", recipientDetail: "All School", templateUsed: "Event Reminder", message: "Gentle reminder to arrive in crisp white uniform by 07:45 AM for the Independence Day flag hoisting ceremony.", scheduledAt: `${offsetDaysIso(2)}T08:00`, date: offsetDaysIso(-4), status: "Ready to Send" },
  { id: "ENTF-2027-003", eventId: "EVT-2027-005", title: "PTM Slot Confirmation", recipientType: "Registered Participants", recipientDetail: "Registered Participants", templateUsed: "Registration Confirmation", message: "Your Parent Teacher Meeting slot is confirmed. Please arrive 5 minutes early at your respective classroom.", scheduledAt: "", date: offsetDaysIso(-2), status: "Demo Sent" },
  { id: "ENTF-2027-004", eventId: "EVT-2027-003", title: "First Term Exam Hall Allocation", recipientType: "Selected Class", recipientDetail: "Class 1 – Class 8", templateUsed: "New Event Announcement", message: "Draft notice detailing room seating plan and stationery rules for First Term Examination.", scheduledAt: "", date: offsetDaysIso(-1), status: "Draft" },
  { id: "ENTF-2027-005", eventId: "EVT-2027-008", title: "Football Match Thank You Note", recipientType: "Staff", recipientDetail: "Staff", templateUsed: "Event Reminder", message: "Thank you to all PE coaches and supervising teachers for supporting the Inter-School Football Competition.", scheduledAt: "", date: offsetDaysIso(-3), status: "Demo Sent" },
  { id: "ENTF-2027-006", eventId: "EVT-2027-004", title: "Sports Day Briefing (On Hold)", recipientType: "Staff", recipientDetail: "Staff", templateUsed: "Event Date or Venue Change", message: "Preliminary staff briefing notice cancelled until final Sports Day track list is approved.", scheduledAt: "", date: offsetDaysIso(-5), status: "Cancelled" },
];

// 4 demo event albums with local SVG sample photos & explicit consent statuses
const INITIAL_ALBUMS = [
  {
    id: "ALB-2027-001",
    eventId: "EVT-2027-008",
    name: "Inter-School Football Highlights",
    description: "Match moments, team huddle, and runners-up trophy presentation from the district tournament.",
    createdAt: offsetDaysIso(-3),
    photos: [
      { id: "PH-001", name: "Opening Kickoff", url: makeSamplePhotoSvg("Opening Kickoff", "Main Football Turf Ground", "#C2410C", "#EA580C"), consentStatus: "Consent Received", addedAt: offsetDaysIso(-3) },
      { id: "PH-002", name: "Team Strategy Huddle", url: makeSamplePhotoSvg("Team Strategy Huddle", "U-14 Squad Half-Time", "#9A3412", "#F97316"), consentStatus: "Consent Pending", addedAt: offsetDaysIso(-3) },
      { id: "PH-003", name: "Trophy Presentation", url: makeSamplePhotoSvg("Runners-Up Trophy", "Closing Ceremony Stage", "#B45309", "#F59E0B"), consentStatus: "Not Applicable", addedAt: offsetDaysIso(-3) },
    ],
  },
  {
    id: "ALB-2027-002",
    eventId: "EVT-2027-001",
    name: "Annual Day Stage Rehearsals",
    description: "Preparation snapshots for dance, music, and lighting check inside the main auditorium.",
    createdAt: offsetDaysIso(-2),
    photos: [
      { id: "PH-004", name: "Auditorium Lighting Check", url: makeSamplePhotoSvg("Stage Lighting Check", "Main School Auditorium", "#5B21B6", "#7C3AED"), consentStatus: "Not Applicable", addedAt: offsetDaysIso(-2) },
      { id: "PH-005", name: "Classical Choir Practice", url: makeSamplePhotoSvg("Choir Practice", "Cultural Wing Rehearsal", "#6D28D9", "#9333EA"), consentStatus: "Consent Pending", addedAt: offsetDaysIso(-2) },
    ],
  },
  {
    id: "ALB-2027-003",
    eventId: "EVT-2027-002",
    name: "Independence Day Preparations",
    description: "Ground setup, flag podium decoration, and student speech rehearsals.",
    createdAt: offsetDaysIso(-1),
    photos: [
      { id: "PH-006", name: "Assembly Ground Setup", url: makeSamplePhotoSvg("Ground Decoration", "Central Assembly Ground", "#1E40AF", "#2563EB"), consentStatus: "Not Applicable", addedAt: offsetDaysIso(-1) },
      { id: "PH-007", name: "Flag March Rehearsal", url: makeSamplePhotoSvg("March Past Rehearsal", "Morning Practice Session", "#1D4ED8", "#0EA5E9"), consentStatus: "Consent Received", addedAt: offsetDaysIso(-1) },
    ],
  },
];

let regState = INITIAL_REGISTRATIONS;
let regSeq = INITIAL_REGISTRATIONS.length + 1;
const regListeners = new Set();

let ntfState = INITIAL_NOTIFICATIONS;
let ntfSeq = INITIAL_NOTIFICATIONS.length + 1;
const ntfListeners = new Set();

let albState = INITIAL_ALBUMS;
let albSeq = INITIAL_ALBUMS.length + 1;
let photoSeq = 8;
const albListeners = new Set();

function emit(set, value) {
  for (const l of set) l(value);
}

export const registrationActions = {
  addIndividual({ eventId, academicYearId = "", academicYearName = "", student, participationType = "Participant", remarks = "" }) {
    if (!eventId || !student) return { ok: false, error: "Event and student are required." };
    const dup = regState.find(
      (r) => r.eventId === eventId && r.studentId === student.id && r.status !== "Cancelled"
    );
    if (dup) {
      return { ok: false, error: `${student.name} is already registered for this event.` };
    }
    const record = {
      id: `REG-${getTodayIso().slice(0, 4)}-${String(regSeq++).padStart(3, "0")}`,
      eventId,
      academicYearId,
      academicYearName,
      personType: "Student",
      studentId: student.id,
      staffId: "",
      personName: student.name,
      studentName: student.name,
      identifier: student.admissionNo,
      admissionNo: student.admissionNo,
      employeeId: "",
      className: student.className,
      section: student.section || "",
      department: "",
      registrationDate: getTodayIso(),
      participationType,
      status: "Registered",
      remarks: String(remarks || "").trim(),
    };
    regState = [record, ...regState];
    emit(regListeners, regState);
    return { ok: true, record };
  },

  addEntireClass({ eventId, academicYearId = "", academicYearName = "", className, section = "", participationType = "Participant", remarks = "" }) {
    if (!eventId || !className) return { ok: false, error: "Event and class are required." };
    const targetStudents = DEMO_EVENT_STUDENTS.filter((s) => {
      if (s.className.toLowerCase() !== className.toLowerCase()) return false;
      if (section && s.section.toLowerCase() !== section.toLowerCase()) return false;
      return true;
    });
    if (targetStudents.length === 0) {
      return { ok: false, error: `No demo students found in ${className}${section ? ` · Sec ${section}` : ""}.` };
    }
    const created = [];
    const skipped = [];
    for (const stu of targetStudents) {
      const dup = regState.find(
        (r) => r.eventId === eventId && r.studentId === stu.id && r.status !== "Cancelled"
      );
      if (dup) {
        skipped.push(stu.name);
        continue;
      }
      created.push({
        id: `REG-${getTodayIso().slice(0, 4)}-${String(regSeq++).padStart(3, "0")}`,
        eventId,
        academicYearId,
        academicYearName,
        personType: "Student",
        studentId: stu.id,
        staffId: "",
        personName: stu.name,
        studentName: stu.name,
        identifier: stu.admissionNo,
        admissionNo: stu.admissionNo,
        employeeId: "",
        className: stu.className,
        section: stu.section || "",
        department: "",
        registrationDate: getTodayIso(),
        participationType,
        status: "Registered",
        remarks: String(remarks || "").trim(),
      });
    }
    if (created.length > 0) {
      regState = [...created, ...regState];
      emit(regListeners, regState);
    }
    return { ok: true, addedCount: created.length, skippedCount: skipped.length, records: created };
  },

  addIndividualStaff({ eventId, academicYearId = "", academicYearName = "", staff, participationType = "Participant", remarks = "" }) {
    if (!eventId || !staff) return { ok: false, error: "Event and staff member are required." };
    const dup = regState.find(
      (r) => r.eventId === eventId && r.staffId === staff.id && r.status !== "Cancelled"
    );
    if (dup) {
      return { ok: false, error: `${staff.name} is already registered for this event.` };
    }
    const record = {
      id: `REG-${getTodayIso().slice(0, 4)}-${String(regSeq++).padStart(3, "0")}`,
      eventId,
      academicYearId,
      academicYearName,
      personType: "Staff",
      studentId: "",
      staffId: staff.id,
      personName: staff.name,
      studentName: staff.name,
      identifier: staff.employeeId,
      admissionNo: "",
      employeeId: staff.employeeId,
      className: "",
      section: "",
      department: staff.department || "",
      registrationDate: getTodayIso(),
      participationType,
      status: "Registered",
      remarks: String(remarks || "").trim(),
    };
    regState = [record, ...regState];
    emit(regListeners, regState);
    return { ok: true, record };
  },

  addAllStaff({ eventId, academicYearId = "", academicYearName = "", department = "", participationType = "Participant", remarks = "" }) {
    if (!eventId) return { ok: false, error: "Event is required." };
    const targetStaff = DEMO_EVENT_STAFF.filter(
      (s) => !department || s.department.toLowerCase() === department.toLowerCase()
    );
    if (targetStaff.length === 0) {
      return { ok: false, error: `No demo staff found in ${department}.` };
    }
    const created = [];
    const skipped = [];
    for (const stf of targetStaff) {
      const dup = regState.find(
        (r) => r.eventId === eventId && r.staffId === stf.id && r.status !== "Cancelled"
      );
      if (dup) {
        skipped.push(stf.name);
        continue;
      }
      created.push({
        id: `REG-${getTodayIso().slice(0, 4)}-${String(regSeq++).padStart(3, "0")}`,
        eventId,
        academicYearId,
        academicYearName,
        personType: "Staff",
        studentId: "",
        staffId: stf.id,
        personName: stf.name,
        studentName: stf.name,
        identifier: stf.employeeId,
        admissionNo: "",
        employeeId: stf.employeeId,
        className: "",
        section: "",
        department: stf.department || "",
        registrationDate: getTodayIso(),
        participationType,
        status: "Registered",
        remarks: String(remarks || "").trim(),
      });
    }
    if (created.length > 0) {
      regState = [...created, ...regState];
      emit(regListeners, regState);
    }
    return { ok: true, addedCount: created.length, skippedCount: skipped.length, records: created };
  },

  updateStatus(regId, status) {
    if (!REGISTRATION_STATUSES.includes(status)) return { ok: false, error: "Invalid status." };
    let updated = null;
    regState = regState.map((r) => {
      if (r.id !== regId) return r;
      updated = { ...r, status };
      return updated;
    });
    emit(regListeners, regState);
    return { ok: Boolean(updated), record: updated };
  },
};

export const notificationActions = {
  addNotification(data) {
    if (!data.eventId || !String(data.title || "").trim() || !String(data.message || "").trim()) {
      return { ok: false, error: "Event, Title, and Message Content are required." };
    }
    const allowedStatuses = ["Draft", "Ready to Send", "Demo Sent"];
    const status = allowedStatuses.includes(data.status) ? data.status : "Draft";
    const record = {
      id: `ENTF-${getTodayIso().slice(0, 4)}-${String(ntfSeq++).padStart(3, "0")}`,
      eventId: data.eventId,
      title: String(data.title).trim(),
      recipientType: data.recipientType || "All School",
      recipientDetail: String(data.recipientDetail || data.recipientType || "All School").trim(),
      templateUsed: String(data.templateUsed || "Custom Message").trim(),
      message: String(data.message).trim(),
      scheduledAt: String(data.scheduledAt || "").trim(),
      date: getTodayIso(),
      status,
    };
    ntfState = [record, ...ntfState];
    emit(ntfListeners, ntfState);
    return { ok: true, record };
  },

  updateStatus(id, status) {
    if (!NOTIFICATION_STATUSES.includes(status)) return { ok: false, error: "Invalid status." };
    const existing = ntfState.find((n) => n.id === id);
    if (!existing) return { ok: false, error: "Notification not found." };
    if (existing.status === "Demo Sent") {
      return { ok: false, error: "Demo Sent notifications are read-only." };
    }
    let updated = null;
    ntfState = ntfState.map((n) => {
      if (n.id !== id) return n;
      updated = { ...n, status };
      return updated;
    });
    emit(ntfListeners, ntfState);
    return { ok: true, record: updated };
  },
};

export const galleryActions = {
  createAlbum({ eventId, name, description = "", photos = [] }) {
    if (!eventId || !String(name || "").trim()) {
      return { ok: false, error: "Event and Album Name are required." };
    }
    const preparedPhotos = photos.map((p) => ({
      id: `PH-${String(photoSeq++).padStart(3, "0")}`,
      name: String(p.name || "Event Photo").trim(),
      url: p.url,
      consentStatus: PHOTO_CONSENT_OPTIONS.includes(p.consentStatus) ? p.consentStatus : "Consent Pending",
      addedAt: getTodayIso(),
    }));
    const record = {
      id: `ALB-${getTodayIso().slice(0, 4)}-${String(albSeq++).padStart(3, "0")}`,
      eventId,
      name: String(name).trim(),
      description: String(description || "").trim(),
      createdAt: getTodayIso(),
      photos: preparedPhotos,
    };
    albState = [record, ...albState];
    emit(albListeners, albState);
    return { ok: true, record };
  },

  updateAlbum(albumId, { name, description }) {
    let updated = null;
    albState = albState.map((a) => {
      if (a.id !== albumId) return a;
      updated = {
        ...a,
        name: String(name ?? a.name).trim(),
        description: String(description ?? a.description).trim(),
      };
      return updated;
    });
    emit(albListeners, albState);
    return { ok: Boolean(updated), record: updated };
  },

  deleteAlbum(albumId) {
    albState = albState.filter((a) => a.id !== albumId);
    emit(albListeners, albState);
    return { ok: true };
  },

  addPhotos(albumId, photos = []) {
    const added = photos.map((p) => ({
      id: `PH-${String(photoSeq++).padStart(3, "0")}`,
      name: String(p.name || "Event Photo").trim(),
      url: p.url,
      consentStatus: PHOTO_CONSENT_OPTIONS.includes(p.consentStatus) ? p.consentStatus : "Consent Pending",
      addedAt: getTodayIso(),
    }));
    albState = albState.map((a) =>
      a.id === albumId ? { ...a, photos: [...a.photos, ...added] } : a
    );
    emit(albListeners, albState);
    return { ok: true, addedCount: added.length };
  },

  updatePhotoConsent(albumId, photoId, consentStatus) {
    if (!PHOTO_CONSENT_OPTIONS.includes(consentStatus)) return { ok: false };
    albState = albState.map((a) =>
      a.id === albumId
        ? {
            ...a,
            photos: a.photos.map((p) => (p.id === photoId ? { ...p, consentStatus } : p)),
          }
        : a
    );
    emit(albListeners, albState);
    return { ok: true };
  },

  removePhoto(albumId, photoId) {
    albState = albState.map((a) =>
      a.id === albumId
        ? { ...a, photos: a.photos.filter((p) => p.id !== photoId) }
        : a
    );
    emit(albListeners, albState);
    return { ok: true };
  },
};

export function useEventRegistrationsStore() {
  const [snap, setSnap] = useState(regState);
  useEffect(() => {
    const fn = (next) => setSnap(next);
    regListeners.add(fn);
    return () => { regListeners.delete(fn); };
  }, []);
  return snap;
}

export function useEventNotificationsStore() {
  const [snap, setSnap] = useState(ntfState);
  useEffect(() => {
    const fn = (next) => setSnap(next);
    ntfListeners.add(fn);
    return () => { ntfListeners.delete(fn); };
  }, []);
  return snap;
}

export function useEventGalleryStore() {
  const [snap, setSnap] = useState(albState);
  useEffect(() => {
    const fn = (next) => setSnap(next);
    albListeners.add(fn);
    return () => { albListeners.delete(fn); };
  }, []);
  return snap;
}
