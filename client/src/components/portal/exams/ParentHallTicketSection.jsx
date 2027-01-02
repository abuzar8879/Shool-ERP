import React, { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Download, IdCard, Printer, School } from "lucide-react";
import { Button } from "../../ui/index.js";
import ExamEventListScreen from "./ExamEventListScreen.jsx";
import {
  EXAM_INSTRUCTIONS,
  canViewExamPage,
  escapeExamHtml as esc,
  formatExamDate,
  openExamPrintWindow,
  resolveExamStudent,
} from "../../../data/studentPhase7DemoStore.js";

export default function ParentHallTicketSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(() => resolveExamStudent(selectedApp, studentSession), [selectedApp, studentSession]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  if (!selectedEvent || !canViewExamPage("hall-ticket", selectedEvent)) {
    return (
      <ExamEventListScreen
        pageKey="hall-ticket"
        pageTitle="Hall Ticket"
        pageSubtitle="Select an examination event to view or print your hall ticket"
        student={student}
        icon={<IdCard size={24} color="#7c3aed" />}
        onViewEvent={setSelectedEvent}
      />
    );
  }

  const initials = String(student.studentName || "RS")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  function handlePrintOrPdf() {
    if (!selectedEvent.hallTicketReleased) return;
    const rowsHtml = selectedEvent.subjects
      .map(
        (s) => `<tr>
          <td><strong>${esc(s.subject)}</strong> (${esc(s.code)})</td>
          <td>${esc(formatExamDate(s.date))} (${esc(s.day)})</td>
          <td>${esc(s.startTime)} – ${esc(s.endTime)}</td>
          <td>${esc(s.venue)}</td>
        </tr>`
      )
      .join("");
    const ok = openExamPrintWindow({
      title: `Hall Ticket — ${selectedEvent.examName}`,
      subtitle: "DEMO HALL TICKET — Not an officially issued admit card",
      bodyHtml: `
        <div class="hdr">
          <h1>${esc(student.schoolName)}</h1>
          <p>${esc(student.branchName)} · Academic Year ${esc(selectedEvent.academicYear)}</p>
          <h3 style="margin:6px 0 0;color:#1d4ed8">HALL TICKET — ${esc(selectedEvent.examName.toUpperCase())} (${esc(selectedEvent.examCode)})</h3>
        </div>
        <div class="top-flex">
          <div class="grid" style="flex:1;margin:0">
            <div class="cell"><span>Student Name</span><strong>${esc(student.studentName)}</strong></div>
            <div class="cell"><span>Admission No</span><strong>${esc(student.admissionNo)}</strong></div>
            <div class="cell"><span>Class</span><strong>${esc(selectedEvent.className)}</strong></div>
            <div class="cell"><span>Roll Number</span><strong>${esc(student.rollNo)}</strong></div>
            <div class="cell"><span>Seat Number</span><strong>${esc(student.seatNo)}</strong></div>
            <div class="cell"><span>Month / Year</span><strong>${esc(selectedEvent.examMonth)} ${esc(selectedEvent.examYear)}</strong></div>
          </div>
          <div class="photo">${student.photoUrl ? `<img src="${esc(student.photoUrl)}" alt=""/>` : esc(initials)}</div>
        </div>
        <table><thead><tr><th>Subject</th><th>Date &amp; Day</th><th>Timing</th><th>Venue</th></tr></thead><tbody>${rowsHtml}</tbody></table>
        <div style="margin-top:12px"><strong>Instructions:</strong><ul style="margin:4px 0 0;padding-left:18px;line-height:1.5">${EXAM_INSTRUCTIONS.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></div>
        <div class="sigs"><div class="sig">Student Signature</div><div class="sig">Controller / Principal</div></div>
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
            {selectedEvent.examName} — Hall Ticket
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
            {selectedEvent.examCode} · {selectedEvent.className} · {selectedEvent.examMonth} {selectedEvent.examYear}
          </p>
        </div>
        {selectedEvent.hallTicketReleased && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={handlePrintOrPdf} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#dc2626", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
              <Download size={14} /> Download PDF
            </button>
            <button type="button" onClick={handlePrintOrPdf} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#2563eb", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
              <Printer size={14} /> Print
            </button>
          </div>
        )}
      </div>

      {!selectedEvent.hallTicketReleased ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 48, textAlign: "center" }}>
          <AlertTriangle size={36} color="#d97706" style={{ marginBottom: 10 }} />
          <h2 style={{ margin: "0 0 6px", fontSize: 20, color: "#17365d" }}>Hall ticket not available yet</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
            The hall ticket for <strong>{selectedEvent.examName} ({selectedEvent.examCode})</strong> is not currently released.
          </p>
        </div>
      ) : (
        <section style={{ background: "#fff", border: "2px solid #17365d", borderRadius: 14, padding: 24 }}>
          <div style={{ textAlign: "center", background: "#fef3c7", color: "#92400e", border: "1px solid #fcd34d", borderRadius: 7, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 16 }}>
            DEMO PREVIEW — Not an officially issued Hall Ticket
          </div>

          <div style={{ textAlign: "center", borderBottom: "2px solid #17365d", paddingBottom: 12, marginBottom: 16 }}>
            <div style={{ display: "inline-grid", placeItems: "center", width: 44, height: 44, borderRadius: "50%", background: "#eff6ff", color: "#17365d", marginBottom: 6 }}>
              <School size={24} />
            </div>
            <h2 style={{ margin: 0, fontSize: 22, color: "#17365d" }}>{student.schoolName}</h2>
            <div style={{ fontSize: 12.5, color: "#64748b" }}>{student.branchName} · Academic Year {selectedEvent.academicYear}</div>
            <div style={{ marginTop: 8, fontSize: 15, fontWeight: 800, color: "#1d4ed8", letterSpacing: "0.05em" }}>
              HALL TICKET — {selectedEvent.examName.toUpperCase()} ({selectedEvent.examCode})
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", gap: 18, flexWrap: "wrap-reverse", alignItems: "center", marginBottom: 18 }}>
            <div style={{ flex: 1, minWidth: 240, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
              {[
                ["Student Name", student.studentName],
                ["Admission Number", student.admissionNo],
                ["Class & Section", selectedEvent.className],
                ["Roll Number", student.rollNo],
                ["Seat Number", student.seatNo],
                ["Exam Month / Year", `${selectedEvent.examMonth} ${selectedEvent.examYear}`],
              ].map(([k, v]) => (
                <div key={k} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 11px" }}>
                  <div style={{ fontSize: 10.5, fontWeight: 600, color: "#64748b" }}>{k}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d" }}>{v}</div>
                </div>
              ))}
            </div>
            {student.photoUrl ? (
              <img src={student.photoUrl} alt={student.studentName} style={{ width: 96, height: 116, objectFit: "cover", borderRadius: 10, border: "2px solid #2563eb" }} />
            ) : (
              <div style={{ width: 96, height: 116, borderRadius: 10, background: "#eff6ff", border: "2px solid #2563eb", color: "#17365d", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 800 }}>
                {initials}
              </div>
            )}
          </div>

          <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: 8, marginBottom: 16 }}>
            <table style={{ width: "100%", minWidth: 580, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#eff6ff", color: "#17365d", textAlign: "left", fontSize: 11.5, textTransform: "uppercase" }}>
                  {["Subject", "Date & Day", "Timing", "Venue"].map((h) => (
                    <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #cbd5e1" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedEvent.subjects.map((s) => (
                  <tr key={s.subjectId} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "9px 12px", fontWeight: 700, color: "#17365d" }}>{s.subject} ({s.code})</td>
                    <td style={{ padding: "9px 12px" }}>{formatExamDate(s.date)} ({s.day})</td>
                    <td style={{ padding: "9px 12px" }}>{s.startTime} – {s.endTime}</td>
                    <td style={{ padding: "9px 12px" }}>{s.venue}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ fontSize: 12.5, color: "#475569", marginBottom: 32 }}>
            <strong style={{ color: "#17365d" }}>Instructions:</strong>
            <ul style={{ margin: "5px 0 0", paddingLeft: 18, lineHeight: 1.65 }}>
              {EXAM_INSTRUCTIONS.map((line, i) => <li key={i}>{line}</li>)}
            </ul>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", gap: 20, flexWrap: "wrap", paddingTop: 12 }}>
            <div style={{ width: 180, textAlign: "center", borderTop: "1.5px solid #17365d", paddingTop: 6, fontSize: 12.5, fontWeight: 700, color: "#17365d" }}>Student Signature</div>
            <div style={{ width: 180, textAlign: "center", borderTop: "1.5px solid #17365d", paddingTop: 6, fontSize: 12.5, fontWeight: 700, color: "#17365d" }}>Controller / Principal</div>
          </div>
        </section>
      )}
    </div>
  );
}
