import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Printer,
  School,
  XCircle,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Button } from "../../ui/index.js";
import ExamEventListScreen from "./ExamEventListScreen.jsx";
import {
  canViewExamPage,
  computeEventResultSummary,
  escapeExamHtml as esc,
  formatExamDate,
  openExamPrintWindow,
  resolveExamStudent,
} from "../../../data/studentPhase7DemoStore.js";

function gradeTone(grade) {
  if (grade === "A+" || grade === "A") return { bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" };
  if (grade === "B+" || grade === "B") return { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" };
  if (grade === "C" || grade === "D") return { bg: "#fffbeb", border: "#fde68a", color: "#b45309" };
  return { bg: "#fef2f2", border: "#fecaca", color: "#dc2626" };
}

export default function ParentResultsReportCardsSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(() => resolveExamStudent(selectedApp, studentSession), [selectedApp, studentSession]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  if (!selectedEvent || !canViewExamPage("results", selectedEvent)) {
    return (
      <ExamEventListScreen
        pageKey="results"
        pageTitle="Results & Report Cards"
        pageSubtitle="Select an examination event to view its marksheet and report card"
        student={student}
        icon={<ClipboardCheck size={24} color="#15803d" />}
        onViewEvent={setSelectedEvent}
      />
    );
  }

  const summary = computeEventResultSummary(selectedEvent);

  function handleExportExcel() {
    if (!summary) return;
    const rows = [
      [`${student.schoolName} — Marksheet (${selectedEvent.examName})`],
      [`Student: ${student.studentName}`, `Admission No: ${student.admissionNo}`, `Class: ${selectedEvent.className}`, `Roll No: ${student.rollNo}`],
      [`Exam Code: ${selectedEvent.examCode}`, `Month/Year: ${selectedEvent.examMonth} ${selectedEvent.examYear}`, `Published: ${formatExamDate(selectedEvent.publishedDate)}`],
      [],
      ["Subject", "Code", "Maximum Marks", "Passing Marks", "Marks Obtained", "Grade", "Result", "Remarks"],
      ...selectedEvent.subjects.map((s) => [s.subject, s.code, s.maxMarks, s.passingMarks, s.marksObtained, s.grade, s.result, s.remarks]),
      ["Grand Total", "", summary.totalMax, summary.totalPassing, summary.totalObtained, summary.grade, summary.result, `${summary.percentage}%`],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 20 }, { wch: 11 }, { wch: 14 }, { wch: 13 }, { wch: 15 }, { wch: 8 }, { wch: 10 }, { wch: 26 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Marksheet");
    XLSX.writeFile(wb, `${student.admissionNo}_${selectedEvent.examCode}_Result.xlsx`);
    onToast?.(`Exported ${selectedEvent.examName} marksheet to Excel.`);
  }

  function handlePrintOrPdf() {
    if (!summary) return;
    const rowsHtml = selectedEvent.subjects
      .map(
        (s) => `<tr>
          <td><strong>${esc(s.subject)}</strong></td>
          <td>${esc(s.code)}</td>
          <td style="text-align:center">${esc(s.maxMarks)}</td>
          <td style="text-align:center">${esc(s.passingMarks)}</td>
          <td style="text-align:center"><strong>${esc(s.marksObtained)}</strong></td>
          <td style="text-align:center">${esc(s.grade)}</td>
          <td style="text-align:center">${esc(s.result)}</td>
          <td>${esc(s.remarks)}</td>
        </tr>`
      )
      .join("");
    const ok = openExamPrintWindow({
      title: `Report Card — ${selectedEvent.examName}`,
      subtitle: "DEMO REPORT CARD — Not an officially issued mark sheet",
      bodyHtml: `
        <div class="hdr">
          <h1>${esc(student.schoolName)}</h1>
          <p>${esc(student.branchName)} · Academic Year ${esc(selectedEvent.academicYear)}</p>
          <h3 style="margin:6px 0 0;color:#1d4ed8">PROGRESS REPORT CARD — ${esc(selectedEvent.examName.toUpperCase())} (${esc(selectedEvent.examCode)})</h3>
        </div>
        <div class="grid">
          <div class="cell"><span>Student Name</span><strong>${esc(student.studentName)}</strong></div>
          <div class="cell"><span>Admission No</span><strong>${esc(student.admissionNo)}</strong></div>
          <div class="cell"><span>Roll Number</span><strong>${esc(student.rollNo)}</strong></div>
          <div class="cell"><span>Class</span><strong>${esc(selectedEvent.className)}</strong></div>
          <div class="cell"><span>Month / Year</span><strong>${esc(selectedEvent.examMonth)} ${esc(selectedEvent.examYear)}</strong></div>
          <div class="cell"><span>Published Date</span><strong>${esc(formatExamDate(selectedEvent.publishedDate))}</strong></div>
        </div>
        <table>
          <thead><tr><th>Subject</th><th>Code</th><th style="text-align:center">Max</th><th style="text-align:center">Pass</th><th style="text-align:center">Obtained</th><th style="text-align:center">Grade</th><th style="text-align:center">Result</th><th>Remarks</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot><tr><td colspan="2">Grand Total</td><td style="text-align:center">${esc(summary.totalMax)}</td><td style="text-align:center">${esc(summary.totalPassing)}</td><td style="text-align:center">${esc(summary.totalObtained)}</td><td style="text-align:center">${esc(summary.grade)}</td><td style="text-align:center">${esc(summary.result)}</td><td>${esc(summary.percentage)}%</td></tr></tfoot>
        </table>
        <div class="sigs"><div class="sig">Class Teacher</div><div class="sig">Parent / Guardian</div><div class="sig">Principal</div></div>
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
            {selectedEvent.examName} — Results &amp; Report Card
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
            {selectedEvent.examCode} · {selectedEvent.className} · {selectedEvent.examMonth} {selectedEvent.examYear}
          </p>
        </div>
        {summary && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={handleExportExcel} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#15803d", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
              <FileSpreadsheet size={14} /> Export Excel
            </button>
            <button type="button" onClick={handlePrintOrPdf} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#dc2626", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
              <Download size={14} /> Download PDF
            </button>
            <button type="button" onClick={handlePrintOrPdf} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#2563eb", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
              <Printer size={14} /> Print
            </button>
          </div>
        )}
      </div>

      {!summary ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 48, textAlign: "center" }}>
          <AlertTriangle size={36} color="#d97706" style={{ marginBottom: 10 }} />
          <h2 style={{ margin: "0 0 6px", fontSize: 20, color: "#17365d" }}>Result not published yet</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
            The result for <strong>{selectedEvent.examName} ({selectedEvent.examCode})</strong> has not been published yet.
          </p>
        </div>
      ) : (
        <section style={{ background: "#fff", border: "2px solid #17365d", borderRadius: 14, padding: 22 }}>
          <div style={{ textAlign: "center", background: "#fef3c7", color: "#92400e", border: "1px solid #fcd34d", borderRadius: 7, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 14 }}>
            DEMO REPORT CARD — Not an officially issued mark sheet
          </div>

          <div style={{ textAlign: "center", borderBottom: "2px solid #17365d", paddingBottom: 10, marginBottom: 14 }}>
            <div style={{ display: "inline-grid", placeItems: "center", width: 40, height: 40, borderRadius: "50%", background: "#eff6ff", color: "#17365d", marginBottom: 4 }}>
              <School size={22} />
            </div>
            <h2 style={{ margin: 0, fontSize: 21, color: "#17365d" }}>{student.schoolName}</h2>
            <div style={{ fontSize: 12.5, color: "#64748b" }}>
              {student.branchName} · {selectedEvent.examName} ({selectedEvent.examCode}) · Published {formatExamDate(selectedEvent.publishedDate)}
            </div>
          </div>

          {/* Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 16 }}>
            {[
              ["Total Marks", `${summary.totalObtained} / ${summary.totalMax}`, "#1d4ed8", "#eff6ff", "#bfdbfe"],
              ["Percentage", `${summary.percentage}%`, "#0369a1", "#f0f9ff", "#bae6fd"],
              ["Grade", summary.grade, "#6d28d9", "#f5f3ff", "#ddd6fe"],
              ["Result", summary.result, summary.result === "Pass" ? "#15803d" : "#dc2626", summary.result === "Pass" ? "#f0fdf4" : "#fef2f2", summary.result === "Pass" ? "#bbf7d0" : "#fecaca"],
            ].map(([label, value, color, bg, border]) => (
              <div key={label} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 10, padding: "11px 14px", textAlign: "center" }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>{label}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color, marginTop: 2 }}>{value}</div>
              </div>
            ))}
          </div>

          <div style={{ overflowX: "auto", border: "1px solid #cbd5e1", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#eff6ff", textAlign: "left", color: "#17365d", fontSize: 11.5, textTransform: "uppercase" }}>
                  {["Subject", "Code", "Max Marks", "Passing", "Obtained", "Grade", "Result", "Remarks"].map((h) => (
                    <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #cbd5e1" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedEvent.subjects.map((s) => {
                  const gt = gradeTone(s.grade);
                  const passed = s.result === "Pass";
                  return (
                    <tr key={s.subjectId} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 700, color: "#17365d" }}>{s.subject}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "ui-monospace, monospace", color: "#475569" }}>{s.code}</td>
                      <td style={{ padding: "10px 12px" }}>{s.maxMarks}</td>
                      <td style={{ padding: "10px 12px" }}>{s.passingMarks}</td>
                      <td style={{ padding: "10px 12px", fontWeight: 800, color: "#1d4ed8", fontSize: 14 }}>{s.marksObtained}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, padding: "2px 9px", borderRadius: 99, background: gt.bg, border: `1px solid ${gt.border}`, color: gt.color }}>{s.grade}</span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5, fontWeight: 700, color: passed ? "#15803d" : "#dc2626" }}>
                          {passed ? <CheckCircle2 size={13} /> : <XCircle size={13} />} {s.result}
                        </span>
                      </td>
                      <td style={{ padding: "10px 12px", color: "#475569" }}>{s.remarks}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ background: "#f1f5f9", fontWeight: 800, color: "#17365d" }}>
                  <td colSpan={2} style={{ padding: "10px 12px" }}>Grand Total</td>
                  <td style={{ padding: "10px 12px" }}>{summary.totalMax}</td>
                  <td style={{ padding: "10px 12px" }}>{summary.totalPassing}</td>
                  <td style={{ padding: "10px 12px", color: "#1d4ed8", fontSize: 14 }}>{summary.totalObtained}</td>
                  <td style={{ padding: "10px 12px" }}>{summary.grade}</td>
                  <td style={{ padding: "10px 12px", color: summary.result === "Pass" ? "#15803d" : "#dc2626" }}>{summary.result}</td>
                  <td style={{ padding: "10px 12px" }}>{summary.percentage}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
