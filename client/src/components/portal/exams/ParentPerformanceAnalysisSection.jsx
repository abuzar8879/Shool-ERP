import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  Download,
  Printer,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "../../ui/index.js";
import ExamEventListScreen from "./ExamEventListScreen.jsx";
import {
  canViewExamPage,
  computeComparisonWithPrevious,
  computeEventResultSummary,
  escapeExamHtml as esc,
  openExamPrintWindow,
  resolveExamStudent,
} from "../../../data/studentPhase7DemoStore.js";

export default function ParentPerformanceAnalysisSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(() => resolveExamStudent(selectedApp, studentSession), [selectedApp, studentSession]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  if (!selectedEvent || !canViewExamPage("analysis", selectedEvent)) {
    return (
      <ExamEventListScreen
        pageKey="analysis"
        pageTitle="Performance Analysis"
        pageSubtitle="Select an examination event to view subject charts and comparison"
        student={student}
        icon={<BarChart3 size={24} color="#0891b2" />}
        onViewEvent={setSelectedEvent}
      />
    );
  }

  const summary = computeEventResultSummary(selectedEvent);
  const comparison = computeComparisonWithPrevious(selectedEvent);

  function handlePrintOrPdf() {
    if (!summary) return;
    const rowsHtml = selectedEvent.subjects
      .map(
        (s) => `<tr>
          <td><strong>${esc(s.subject)}</strong></td>
          <td style="text-align:center">${esc(s.marksObtained)} / ${esc(s.maxMarks)}</td>
          <td style="text-align:center">${esc(s.percentage)}%</td>
          <td style="text-align:center">${esc(s.grade)}</td>
        </tr>`
      )
      .join("");
    const ok = openExamPrintWindow({
      title: `Performance Analysis — ${selectedEvent.examName}`,
      subtitle: "Official exam marks only (quiz scores excluded)",
      bodyHtml: `
        <div class="hdr">
          <h1>${esc(student.schoolName)}</h1>
          <h3 style="margin:6px 0 0;color:#1d4ed8">PERFORMANCE ANALYSIS — ${esc(selectedEvent.examName.toUpperCase())} (${esc(selectedEvent.examCode)})</h3>
        </div>
        <div class="grid">
          <div class="cell"><span>Percentage</span><strong>${esc(summary.percentage)}%</strong></div>
          <div class="cell"><span>Strongest Subject</span><strong>${esc(summary.strongest?.subject)} (${esc(summary.strongest?.percentage)}%)</strong></div>
          <div class="cell"><span>Weakest Subject</span><strong>${esc(summary.weakest?.subject)} (${esc(summary.weakest?.percentage)}%)</strong></div>
        </div>
        <table><thead><tr><th>Subject</th><th style="text-align:center">Marks</th><th style="text-align:center">Percentage</th><th style="text-align:center">Grade</th></tr></thead><tbody>${rowsHtml}</tbody></table>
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
            {selectedEvent.examName} — Performance Analysis
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
            {selectedEvent.examCode} · {selectedEvent.className} · {selectedEvent.examMonth} {selectedEvent.examYear}
          </p>
        </div>
        {summary && (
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

      {!summary ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 48, textAlign: "center" }}>
          <AlertTriangle size={36} color="#d97706" style={{ marginBottom: 10 }} />
          <h2 style={{ margin: "0 0 6px", fontSize: 20, color: "#17365d" }}>Result not published yet</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
            Performance analysis for <strong>{selectedEvent.examName} ({selectedEvent.examCode})</strong> will appear after results are published.
          </p>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Overall Percentage</span>
                <TrendingUp size={17} color="#1d4ed8" />
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#1d4ed8", marginTop: 4 }}>{summary.percentage}%</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>{summary.totalObtained} / {summary.totalMax} marks · Grade {summary.grade}</div>
            </div>

            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Strongest Subject</span>
                <Award size={17} color="#15803d" />
              </div>
              <div style={{ fontSize: 21, fontWeight: 800, color: "#15803d", marginTop: 6 }}>{summary.strongest?.subject}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>{summary.strongest?.marksObtained}/{summary.strongest?.maxMarks} ({summary.strongest?.percentage}%)</div>
            </div>

            <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Weakest Subject</span>
                <AlertCircle size={17} color="#b45309" />
              </div>
              <div style={{ fontSize: 21, fontWeight: 800, color: "#b45309", marginTop: 6 }}>{summary.weakest?.subject}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>{summary.weakest?.marksObtained}/{summary.weakest?.maxMarks} ({summary.weakest?.percentage}%)</div>
            </div>
          </div>

          {/* Subject Bar Chart */}
          <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 16, color: "#17365d" }}>Subject-wise Marks (%) — {selectedEvent.examName}</h2>
            <p style={{ margin: "0 0 12px", fontSize: 12, color: "#64748b" }}>Matches the exact published marksheet values</p>
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={selectedEvent.subjects} margin={{ top: 8, right: 16, left: -12, bottom: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11.5, fill: "#475569" }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                  <Tooltip formatter={(v, _n, item) => [`${v}% (${item.payload.marksObtained}/${item.payload.maxMarks})`, "Score"]} />
                  <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                    {selectedEvent.subjects.map((s) => <Cell key={s.subjectId} fill={s.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Comparison with Previous Published Exam */}
          <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
            <h2 style={{ margin: "0 0 6px", fontSize: 16, color: "#17365d" }}>
              Comparison with Previous Exam
            </h2>
            {!comparison ? (
              <p style={{ margin: 0, fontSize: 13.5, color: "#64748b" }}>
                This is the first published examination for {selectedEvent.academicYear}, so there is no previous published exam to compare yet.
              </p>
            ) : (
              <>
                <p style={{ margin: "0 0 12px", fontSize: 13, color: "#475569" }}>
                  Comparing <strong>{selectedEvent.examName} ({comparison.currentPercentage}%)</strong> vs{" "}
                  <strong>{comparison.prevExamName} ({comparison.prevPercentage}%)</strong> — Overall change:{" "}
                  <strong style={{ color: comparison.overallDelta >= 0 ? "#15803d" : "#dc2626" }}>
                    {comparison.overallDelta >= 0 ? "+" : ""}{comparison.overallDelta}%
                  </strong>
                </p>
                <div style={{ width: "100%", height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={comparison.rows} margin={{ top: 8, right: 16, left: -12, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="subject" tick={{ fontSize: 11.5, fill: "#475569" }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                      <Tooltip formatter={(v) => [`${v}%`]} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey={comparison.prevExamName} fill="#60a5fa" radius={[5, 5, 0, 0]} />
                      <Bar dataKey={selectedEvent.examName} fill="#1d4ed8" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
