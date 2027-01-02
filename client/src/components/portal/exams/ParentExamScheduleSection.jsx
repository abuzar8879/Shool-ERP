import React, { useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Download, Printer } from "lucide-react";
import { Button, StatusBadge } from "../../ui/index.js";
import ExamEventListScreen from "./ExamEventListScreen.jsx";
import {
  EXAM_INSTRUCTIONS,
  canViewExamPage,
  escapeExamHtml as esc,
  formatExamDate,
  openExamPrintWindow,
  resolveExamStudent,
} from "../../../data/studentPhase7DemoStore.js";

export default function ParentExamScheduleSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(() => resolveExamStudent(selectedApp, studentSession), [selectedApp, studentSession]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  if (!selectedEvent || !canViewExamPage("schedule", selectedEvent)) {
    return (
      <ExamEventListScreen
        pageKey="schedule"
        pageTitle="Exam Schedule"
        pageSubtitle="Select an examination event to view its subject-wise timetable"
        student={student}
        icon={<CalendarDays size={24} color="#2563eb" />}
        onViewEvent={setSelectedEvent}
      />
    );
  }

  function handlePrintOrPdf() {
    const rowsHtml = selectedEvent.subjects
      .map(
        (s) => `<tr>
          <td><strong>${esc(s.subject)}</strong></td>
          <td>${esc(s.code)}</td>
          <td>${esc(formatExamDate(s.date))}</td>
          <td>${esc(s.day)}</td>
          <td>${esc(s.startTime)} – ${esc(s.endTime)}</td>
          <td>${esc(s.venue)}</td>
          <td style="text-align:center">${esc(s.maxMarks)}</td>
          <td style="text-align:center">${esc(s.passingMarks)}</td>
        </tr>`
      )
      .join("");
    const ok = openExamPrintWindow({
      title: `Exam Schedule — ${selectedEvent.examName}`,
      subtitle: `${selectedEvent.examName} (${selectedEvent.examCode}) timetable`,
      landscape: true,
      bodyHtml: `
        <div class="hdr">
          <h1>${esc(student.schoolName)}</h1>
          <p>${esc(student.branchName)} · Academic Year ${esc(selectedEvent.academicYear)}</p>
          <h3 style="margin:6px 0 0;color:#1d4ed8">EXAM SCHEDULE — ${esc(selectedEvent.examName.toUpperCase())} (${esc(selectedEvent.examCode)})</h3>
        </div>
        <div class="grid">
          <div class="cell"><span>Student</span><strong>${esc(student.studentName)}</strong></div>
          <div class="cell"><span>Class</span><strong>${esc(selectedEvent.className)}</strong></div>
          <div class="cell"><span>Month / Year</span><strong>${esc(selectedEvent.examMonth)} ${esc(selectedEvent.examYear)}</strong></div>
        </div>
        <table>
          <thead><tr><th>Subject</th><th>Code</th><th>Date</th><th>Day</th><th>Timing</th><th>Venue</th><th style="text-align:center">Max</th><th style="text-align:center">Pass</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div style="margin-top:12px"><strong>Instructions:</strong><ul style="margin:4px 0 0;padding-left:18px;line-height:1.5">${EXAM_INSTRUCTIONS.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>
      `,
    });
    if (!ok) onToast?.("Please allow pop-ups to download PDF or print.", "error");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <Button size="sm" variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => setSelectedEvent(null)} style={{ marginBottom: 8 }}>
            Back
          </Button>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 750, color: "var(--heading)" }}>
            {selectedEvent.examName} — Exam Schedule
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
            {selectedEvent.examCode} · {selectedEvent.className} · {selectedEvent.examMonth} {selectedEvent.examYear} ({selectedEvent.academicYear})
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" onClick={handlePrintOrPdf} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#dc2626", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
            <Download size={14} /> Download PDF
          </button>
          <button type="button" onClick={handlePrintOrPdf} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#2563eb", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
            <Printer size={14} /> Print
          </button>
        </div>
      </div>

      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 16.5, color: "#17365d" }}>Subject-wise Timetable</h2>
          <StatusBadge tone={selectedEvent.status === "Completed" ? "success" : selectedEvent.status === "Scheduled" ? "blue" : "neutral"}>
            {selectedEvent.status}
          </StatusBadge>
        </div>
        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 780, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                {["Subject", "Code", "Date", "Day", "Start Time", "End Time", "Venue", "Max Marks", "Passing"].map((h) => (
                  <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {selectedEvent.subjects.map((s) => (
                <tr key={s.subjectId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "11px 12px", fontWeight: 700, color: "#17365d" }}>{s.subject}</td>
                  <td style={{ padding: "11px 12px", fontFamily: "ui-monospace, monospace", color: "#475569" }}>{s.code}</td>
                  <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{formatExamDate(s.date)}</td>
                  <td style={{ padding: "11px 12px" }}>{s.day}</td>
                  <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{s.startTime}</td>
                  <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{s.endTime}</td>
                  <td style={{ padding: "11px 12px" }}>{s.venue}</td>
                  <td style={{ padding: "11px 12px", fontWeight: 700 }}>{s.maxMarks}</td>
                  <td style={{ padding: "11px 12px" }}>{s.passingMarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 15.5, color: "#17365d" }}>Examination Instructions</h2>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "#475569", lineHeight: 1.7 }}>
          {EXAM_INSTRUCTIONS.map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      </section>
    </div>
  );
}
