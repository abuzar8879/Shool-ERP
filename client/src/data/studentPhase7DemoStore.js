/**
 * Student Login – Examination & Results: ONE SHARED EXAM DATA SOURCE (FRONTEND UI ONLY).
 * Used identically by:
 *  - Exam Schedule
 *  - Hall Ticket
 *  - Results & Report Cards
 *  - Performance Analysis
 *
 * Reuses the exact Phase 6 subjects & teachers (5 subjects).
 * No backend, API, database, or Admin Login module dependencies.
 */

import { SUBJECT_BY_ID } from "./studentPhase6DemoStore.js";

export const EXAM_DEFAULT_STUDENT = Object.freeze({
  studentName: "Rahul Sharma",
  admissionNo: "ADM-2026-001",
  academicYear: "2026–27",
  className: "5",
  section: "A",
  rollNo: "12",
  seatNo: "S-5A-12",
  schoolName: "Greenwood Public School",
  branchName: "Main Campus",
});

export function resolveExamStudent(selectedApp = null, studentSession = null) {
  return {
    ...EXAM_DEFAULT_STUDENT,
    studentName: selectedApp?.applicantName || studentSession?.fullName || EXAM_DEFAULT_STUDENT.studentName,
    admissionNo: selectedApp?.applicationNo || selectedApp?.admissionNo || EXAM_DEFAULT_STUDENT.admissionNo,
    academicYear: selectedApp?.academicYear || EXAM_DEFAULT_STUDENT.academicYear,
    className: selectedApp?.className || EXAM_DEFAULT_STUDENT.className,
    section: selectedApp?.section || EXAM_DEFAULT_STUDENT.section,
    photoUrl: selectedApp?.studentPhotoUrl || "",
  };
}

export const EXAM_TYPE_OPTIONS = Object.freeze([
  "Unit I",
  "Semester I",
  "Unit II",
  "Semester II",
]);

export const EXAM_INSTRUCTIONS = Object.freeze([
  "Students must carry this Hall Ticket and valid School ID Card to the examination hall.",
  "Report to your assigned venue at least 15 minutes before the exam start time.",
  "Carry only permitted stationery (blue/black pen, pencil, eraser, ruler, geometry box).",
  "Electronic gadgets, smart watches, and notes are strictly prohibited inside the exam hall.",
  "Read the question paper carefully before writing answers.",
]);

export function gradeForPercentage(pct) {
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 35) return "D";
  return "F";
}

export function formatExamDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}

const SUBJECT_CODES = {
  math: "MATH-05",
  sci: "SCI-05",
  eng: "ENG-05",
  sst: "SST-05",
  hin: "HIN-05",
};

function makeSubjectRow(subjectId, date, day, startTime, endTime, venue, maxMarks, passingMarks, marksObtained = null, remarks = "") {
  const sub = SUBJECT_BY_ID[subjectId];
  const pct = marksObtained != null && maxMarks > 0 ? Math.round((marksObtained / maxMarks) * 1000) / 10 : null;
  const passed = marksObtained != null ? marksObtained >= passingMarks : null;
  return {
    subjectId,
    subject: sub?.name || subjectId,
    code: SUBJECT_CODES[subjectId] || subjectId.toUpperCase(),
    teacher: sub?.teacher || "",
    color: sub?.color || "#2563eb",
    date,
    day,
    startTime,
    endTime,
    venue,
    maxMarks,
    passingMarks,
    marksObtained,
    percentage: pct,
    grade: pct != null ? gradeForPercentage(pct) : "—",
    result: passed == null ? "—" : passed ? "Pass" : "Fail",
    remarks,
  };
}

/** Derives the only 3 allowed statuses directly from event data. */
export function deriveExamStatus(event) {
  if (!event || !Array.isArray(event.subjects) || event.subjects.length === 0) return "Created";
  const allMarksFilled = event.subjects.every((s) => s.marksObtained != null);
  if (allMarksFilled) return "Completed";
  const hasTimetable = event.subjects.every((s) => s.date && s.startTime && s.endTime && s.venue);
  if (hasTimetable) return "Scheduled";
  return "Created";
}

/** Single source of truth for View button & detail screen access across all 4 pages. */
export function canViewExamPage(pageKey, event) {
  const status = deriveExamStatus(event);
  if (pageKey === "schedule" || pageKey === "hall-ticket") {
    return status === "Scheduled" || status === "Completed";
  }
  if (pageKey === "results" || pageKey === "analysis") {
    return status === "Completed";
  }
  return false;
}

export const EXAM_EVENTS = Object.freeze([
  {
    id: "unit-1",
    examName: "Unit I",
    examCode: "EX-2026-U1",
    academicYear: "2026–27",
    className: "Class 5-A",
    examYear: 2026,
    examMonth: "August",
    examType: "Unit I",
    status: "Completed",
    hallTicketReleased: true,
    resultPublished: true,
    publishedDate: "2026-08-24",
    previousExamId: null,
    subjects: [
      makeSubjectRow("math", "2026-08-10", "Monday", "09:00 AM", "10:30 AM", "Room 204", 50, 18, 40, "Very good"),
      makeSubjectRow("sci", "2026-08-11", "Tuesday", "09:00 AM", "10:30 AM", "Room 204", 50, 18, 42, "Well done"),
      makeSubjectRow("eng", "2026-08-12", "Wednesday", "09:00 AM", "10:30 AM", "Room 204", 50, 18, 38, "Good expression"),
      makeSubjectRow("sst", "2026-08-13", "Thursday", "09:00 AM", "10:30 AM", "Room 204", 50, 18, 35, "Revise maps"),
      makeSubjectRow("hin", "2026-08-14", "Friday", "09:00 AM", "10:30 AM", "Room 204", 50, 18, 39, "Good effort"),
    ],
  },
  {
    id: "sem-1",
    examName: "Semester I",
    examCode: "EX-2026-S1",
    academicYear: "2026–27",
    className: "Class 5-A",
    examYear: 2026,
    examMonth: "October",
    examType: "Semester I",
    status: "Completed",
    hallTicketReleased: true,
    resultPublished: true,
    publishedDate: "2026-11-05",
    previousExamId: "unit-1",
    subjects: [
      makeSubjectRow("math", "2026-10-12", "Monday", "08:30 AM", "11:00 AM", "Room 204", 100, 35, 88, "Strong improvement (+8%)"),
      makeSubjectRow("sci", "2026-10-14", "Wednesday", "08:30 AM", "11:00 AM", "Room 204", 100, 35, 90, "Outstanding"),
      makeSubjectRow("eng", "2026-10-16", "Friday", "08:30 AM", "11:00 AM", "Room 204", 100, 35, 82, "Very good"),
      makeSubjectRow("sst", "2026-10-19", "Monday", "08:30 AM", "11:00 AM", "Room 204", 100, 35, 74, "Focus on history dates"),
      makeSubjectRow("hin", "2026-10-21", "Wednesday", "08:30 AM", "11:00 AM", "Room 204", 100, 35, 80, "Consistent work"),
    ],
  },
  {
    id: "unit-2",
    examName: "Unit II",
    examCode: "EX-2027-U2",
    academicYear: "2026–27",
    className: "Class 5-A",
    examYear: 2027,
    examMonth: "January",
    examType: "Unit II",
    status: "Scheduled",
    hallTicketReleased: true,
    resultPublished: false,
    publishedDate: "",
    previousExamId: "sem-1",
    subjects: [
      makeSubjectRow("math", "2027-01-18", "Monday", "09:00 AM", "10:30 AM", "Room 204", 50, 18),
      makeSubjectRow("sci", "2027-01-19", "Tuesday", "09:00 AM", "10:30 AM", "Room 204", 50, 18),
      makeSubjectRow("eng", "2027-01-20", "Wednesday", "09:00 AM", "10:30 AM", "Room 204", 50, 18),
      makeSubjectRow("sst", "2027-01-21", "Thursday", "09:00 AM", "10:30 AM", "Room 204", 50, 18),
      makeSubjectRow("hin", "2027-01-22", "Friday", "09:00 AM", "10:30 AM", "Room 204", 50, 18),
    ],
  },
  {
    id: "sem-2",
    examName: "Semester II",
    examCode: "EX-2027-S2",
    academicYear: "2026–27",
    className: "Class 5-A",
    examYear: 2027,
    examMonth: "March",
    examType: "Semester II",
    status: "Created",
    hallTicketReleased: false,
    resultPublished: false,
    publishedDate: "",
    previousExamId: "unit-2",
    subjects: [
      makeSubjectRow("math", "", "", "", "", "", 100, 35),
      makeSubjectRow("sci", "", "", "", "", "", 100, 35),
      makeSubjectRow("eng", "", "", "", "", "", 100, 35),
      makeSubjectRow("sst", "", "", "", "", "", 100, 35),
      makeSubjectRow("hin", "", "", "", "", "", 100, 35),
    ],
  },
].map((ev) => ({ ...ev, status: deriveExamStatus(ev) })));

export function computeEventResultSummary(event) {
  if (!event || !event.resultPublished) return null;
  const totalMax = event.subjects.reduce((s, r) => s + r.maxMarks, 0);
  const totalPassing = event.subjects.reduce((s, r) => s + r.passingMarks, 0);
  const totalObtained = event.subjects.reduce((s, r) => s + Number(r.marksObtained || 0), 0);
  const percentage = totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0;
  const allPassed = event.subjects.every((r) => r.result === "Pass");
  const sorted = [...event.subjects].sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0));
  return {
    totalMax,
    totalPassing,
    totalObtained,
    percentage,
    grade: gradeForPercentage(percentage),
    result: allPassed ? "Pass" : "Fail",
    strongest: sorted[0] || null,
    weakest: sorted[sorted.length - 1] || null,
  };
}

export function getPreviousPublishedExam(event) {
  if (!event?.previousExamId) return null;
  const prev = EXAM_EVENTS.find((e) => e.id === event.previousExamId);
  return prev && deriveExamStatus(prev) === "Completed" ? prev : null;
}

export function computeComparisonWithPrevious(event) {
  const prev = getPreviousPublishedExam(event);
  if (!prev || deriveExamStatus(event) !== "Completed") return null;
  const currentSummary = computeEventResultSummary(event);
  const prevSummary = computeEventResultSummary(prev);
  const rows = event.subjects.map((sub) => {
    const prevSub = prev.subjects.find((p) => p.subjectId === sub.subjectId);
    const deltaPct = prevSub ? Math.round((sub.percentage - prevSub.percentage) * 10) / 10 : 0;
    return {
      subject: sub.subject,
      [prev.examName]: prevSub?.percentage ?? 0,
      [event.examName]: sub.percentage ?? 0,
      prevPct: prevSub?.percentage ?? 0,
      currentPct: sub.percentage ?? 0,
      deltaPct,
    };
  });
  return {
    prevExamName: prev.examName,
    prevPercentage: prevSummary.percentage,
    currentPercentage: currentSummary.percentage,
    overallDelta: Math.round((currentSummary.percentage - prevSummary.percentage) * 10) / 10,
    rows,
  };
}

function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

/** Shared UTF-8 A4 print/PDF window helper for all 4 Examination & Results pages. */
export function openExamPrintWindow({ title, subtitle = "", bodyHtml, landscape = false }) {
  const html = `<!doctype html><html><head><meta charset="utf-8"/>
  <title>${esc(title)}</title>
  <style>
    @page{size:A4 ${landscape ? "landscape" : "portrait"};margin:13mm}
    body{font-family:"Segoe UI","Noto Sans","DejaVu Sans",Arial,sans-serif;color:#1e293b;margin:0;font-size:12px}
    .demo{background:#fef3c7;color:#92400e;border:1px solid #fcd34d;text-align:center;padding:6px;font-weight:700;font-size:11px;margin-bottom:12px}
    .sheet{border:2px solid #17365d;border-radius:6px;padding:18px}
    .hdr{text-align:center;border-bottom:2px solid #17365d;padding-bottom:10px;margin-bottom:14px}
    .hdr h1{margin:0;color:#17365d;font-size:20px}.hdr p{margin:3px 0 0;color:#475569}
    .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
    .cell{background:#f8fafc;border:1px solid #cbd5e1;border-radius:5px;padding:6px 9px}
    .cell span{display:block;font-size:9.5px;color:#64748b;text-transform:uppercase}
    .cell strong{font-size:12.5px;color:#17365d}
    table{width:100%;border-collapse:collapse;margin-top:8px}
    th,td{border:1px solid #cbd5e1;padding:7px 8px;text-align:left}
    th{background:#eff6ff;color:#17365d;font-size:10.5px;text-transform:uppercase}
    tfoot td{background:#f1f5f9;font-weight:800;color:#17365d}
    .sigs{display:flex;justify-content:space-between;margin-top:44px;font-weight:700;color:#17365d;font-size:11.5px}
    .sig{width:160px;text-align:center;border-top:1px solid #17365d;padding-top:5px}
    .top-flex{display:flex;justify-content:space-between;gap:14px;align-items:center;margin-bottom:12px}
    .photo{width:84px;height:102px;border:2px solid #2563eb;border-radius:6px;display:grid;place-items:center;background:#eff6ff;color:#17365d;font-size:22px;font-weight:800;overflow:hidden;flex-shrink:0}
    .photo img{width:100%;height:100%;object-fit:cover}
  </style></head><body>
    <div class="demo">DEMO PREVIEW — ${esc(subtitle || title)}</div>
    <div class="sheet">${bodyHtml}</div>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`;
  const win = window.open("", "_blank", "width=920,height=780");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

export { esc as escapeExamHtml };
