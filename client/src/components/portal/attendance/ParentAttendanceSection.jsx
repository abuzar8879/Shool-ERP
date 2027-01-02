import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  Printer,
  RotateCcw,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Button, Select } from "../../ui/index.js";
import { openStudentPrintReport } from "../../../utils/studentPrintUtil.js";
import {
  ATTENDANCE_MONTHS,
  ATTENDANCE_STATUS_META,
  ATTENDANCE_SUBJECTS,
  ATTENDANCE_THRESHOLD_PCT,
  DEMO_DAILY_ATTENDANCE,
  DEMO_MONTHLY_TREND,
  DEMO_SUBJECT_ATTENDANCE,
  formatPhase5Date,
  resolvePhase5Student,
  summarizeAttendanceRows,
} from "../../../data/studentPhase5DemoStore.js";

export default function ParentAttendanceSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(() => resolvePhase5Student(selectedApp, studentSession), [selectedApp, studentSession]);
  const [monthKey, setMonthKey] = useState(ATTENDANCE_MONTHS[0].key);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [viewTab, setViewTab] = useState("CALENDAR"); // CALENDAR | SUBJECT

  const monthObj = ATTENDANCE_MONTHS.find((m) => m.key === monthKey) || ATTENDANCE_MONTHS[0];
  const monthRows = DEMO_DAILY_ATTENDANCE[monthKey] || [];
  const summary = useMemo(() => summarizeAttendanceRows(monthRows), [monthRows]);

  const filteredTableRows = useMemo(
    () => monthRows.filter((r) => statusFilter === "ALL" || r.status === statusFilter),
    [monthRows, statusFilter]
  );

  const filteredSubjects = useMemo(
    () => DEMO_SUBJECT_ATTENDANCE.filter((s) => subjectFilter === "ALL" || s.subject === subjectFilter),
    [subjectFilter]
  );

  const firstDayOffset = useMemo(() => {
    const dow = new Date(monthObj.year, monthObj.month, 1).getDay(); // 0=Sun..6=Sat
    return dow === 0 ? 0 : dow - 1; // Mon=0..Sat=5
  }, [monthObj.year, monthObj.month]);

  function handleExportExcel() {
    const title = `Student Attendance Report - ${monthObj.label}`;
    const meta = `Student: ${student.studentName} (${student.admissionNo}) · Class ${student.className}-${student.section} · AY ${student.academicYear} · Filter: ${statusFilter}`;
    const headers = ["Date", "Day", "Attendance Status", "Remarks"];
    const rows = filteredTableRows.map((r) => [
      formatPhase5Date(r.date),
      r.dayName,
      ATTENDANCE_STATUS_META[r.status]?.label || r.status,
      r.remarks,
    ]);
    const sheet = XLSX.utils.aoa_to_sheet([
      [title],
      [meta],
      [`Generated: ${new Date().toLocaleString("en-IN")}`],
      [],
      headers,
      ...rows,
      [],
      ["Summary", `Working Days: ${summary.totalWorkingDays}`, `Present: ${summary.presentDays}`, `Absent: ${summary.absentDays}`, `Leave: ${summary.leaveDays}`, `${summary.percentage}%`],
    ]);
    sheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }];
    sheet["!cols"] = [{ wch: 16 }, { wch: 10 }, { wch: 18 }, { wch: 28 }];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Attendance");
    XLSX.writeFile(book, `attendance_${student.admissionNo}_${monthKey}.xlsx`);
    onToast?.("Exported filtered attendance report to Excel.");
  }

  function handlePrintOrPdf() {
    const ok = openStudentPrintReport({
      title: `Attendance Report – ${monthObj.label}`,
      subtitle: `Status Filter: ${statusFilter} · Minimum Required: ${ATTENDANCE_THRESHOLD_PCT}%`,
      student,
      details: [
        ["Total Working Days", summary.totalWorkingDays],
        ["Present Days (incl. Late)", `${summary.presentDays} (${summary.lateDays} Late)`],
        ["Absent Days", summary.absentDays],
        ["Leave Days", summary.leaveDays],
        ["Attendance Percentage", `${summary.percentage}%`],
      ],
      columns: ["Date", "Day", "Attendance Status", "Remarks"],
      rows: filteredTableRows.map((r) => [
        formatPhase5Date(r.date),
        r.dayName,
        ATTENDANCE_STATUS_META[r.status]?.label || r.status,
        r.remarks,
      ]),
    });
    if (!ok) onToast?.("Allow pop-ups to download PDF or print attendance.", "error");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Attendance & Leave / <strong style={{ color: "#17365d" }}>Attendance</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Attendance</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Monthly and subject-wise attendance for {student.studentName} · Class {student.className}-{student.section} ({student.academicYear}).
            </p>
          </div>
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
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Demo attendance data:</strong> Statuses follow Admin Attendance Management (<code>PRESENT</code>, <code>ABSENT</code>, <code>LEAVE</code>, <code>LATE</code>). Minimum required threshold: {ATTENDANCE_THRESHOLD_PCT}%.
        </span>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: 11 }}>
        {[
          { label: "Total Working Days", value: summary.totalWorkingDays, color: "#17365d", bg: "#f1f5f9", Icon: Calendar },
          { label: "Present Days", value: summary.presentDays, hint: `${summary.lateDays} Late`, color: "#15803d", bg: "#f0fdf4", Icon: CheckCircle2 },
          { label: "Absent Days", value: summary.absentDays, color: "#dc2626", bg: "#fef2f2", Icon: XCircle },
          { label: "Leave Days", value: summary.leaveDays, color: "#d97706", bg: "#fffbeb", Icon: CalendarCheck },
          { label: "Attendance %", value: `${summary.percentage}%`, hint: summary.percentage >= ATTENDANCE_THRESHOLD_PCT ? "On Track" : "Below 75%", color: summary.percentage >= ATTENDANCE_THRESHOLD_PCT ? "#1d4ed8" : "#dc2626", bg: summary.percentage >= ATTENDANCE_THRESHOLD_PCT ? "#eff6ff" : "#fef2f2", Icon: UserCheck },
        ].map(({ label, value, hint, color, bg, Icon }) => (
          <div key={label} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 15px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
              {hint && <div style={{ fontSize: 11, color: "#64748b" }}>{hint}</div>}
            </div>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Icon size={17} />
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Academic Year
          <Select value={student.academicYear} disabled><option>{student.academicYear}</option></Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Class & Section
          <Select value={`${student.className}-${student.section}`} disabled><option>Class {student.className} - {student.section}</option></Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Month
          <Select value={monthKey} onChange={(e) => setMonthKey(e.target.value)}>
            {ATTENDANCE_MONTHS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Status
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            {["PRESENT", "ABSENT", "LEAVE", "LATE", "HOLIDAY"].map((k) => <option key={k} value={k}>{ATTENDANCE_STATUS_META[k].label}</option>)}
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Subject
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="ALL">All Subjects</option>
            {ATTENDANCE_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </label>
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setMonthKey(ATTENDANCE_MONTHS[0].key); setStatusFilter("ALL"); setSubjectFilter("ALL"); }}>
          Reset
        </Button>
      </div>

      {/* View Switch */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[
          ["CALENDAR", "Monthly Calendar & History"],
          ["SUBJECT", "Subject-wise Attendance"],
        ].map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setViewTab(k)}
            style={{ padding: "7px 15px", borderRadius: 9, border: "1px solid #cbd5e1", background: viewTab === k ? "#2563eb" : "#fff", color: viewTab === k ? "#fff" : "#334155", fontSize: 13, fontWeight: 650, cursor: "pointer" }}
          >
            {lbl}
          </button>
        ))}
      </div>

      {viewTab === "CALENDAR" ? (
        <>
          {/* Calendar Grid */}
          <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 16, color: "#17365d" }}>{monthObj.label} Attendance Calendar</h2>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 11.5 }}>
                {Object.entries(ATTENDANCE_STATUS_META).map(([k, m]) => (
                  <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 650, color: m.color }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: m.bg, border: `1px solid ${m.color}` }} />
                    {m.label}
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 6, marginBottom: 6 }}>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d} style={{ textAlign: "center", fontSize: 11.5, fontWeight: 700, color: "#64748b", padding: "4px 0" }}>{d}</div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 6 }}>
              {Array.from({ length: firstDayOffset }).map((_, i) => <div key={`pad-${i}`} />)}
              {monthRows.map((r) => {
                const m = ATTENDANCE_STATUS_META[r.status] || ATTENDANCE_STATUS_META.PRESENT;
                return (
                  <div
                    key={r.date}
                    title={`${formatPhase5Date(r.date)}: ${m.label} (${r.remarks})`}
                    style={{
                      background: m.bg,
                      border: `1px solid ${m.border}`,
                      borderRadius: 9,
                      padding: "8px 6px",
                      textAlign: "center",
                      display: "flex",
                      flexDirection: "column",
                      gap: 3,
                    }}
                  >
                    <strong style={{ fontSize: 13.5, color: "#17365d" }}>{r.day}</strong>
                    <span style={{ fontSize: 10.5, fontWeight: 750, color: m.color }}>{m.short}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 10 }}>Sundays are weekly holidays and excluded from the school day grid.</div>
          </section>

          {/* Daily Attendance Table */}
          <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16, color: "#17365d" }}>Attendance History ({filteredTableRows.length} days)</h2>
            <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
              <table style={{ width: "100%", minWidth: 560, borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                    {["Date", "Day", "Attendance Status", "Remarks"].map((h) => (
                      <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredTableRows.map((r) => {
                    const m = ATTENDANCE_STATUS_META[r.status] || ATTENDANCE_STATUS_META.PRESENT;
                    return (
                      <tr key={r.date} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "9px 12px", fontWeight: 650, color: "#17365d", whiteSpace: "nowrap" }}>{formatPhase5Date(r.date)}</td>
                        <td style={{ padding: "9px 12px", color: "#475569" }}>{r.dayName}</td>
                        <td style={{ padding: "9px 12px" }}>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 9px", borderRadius: 99, background: m.bg, border: `1px solid ${m.border}`, color: m.color }}>
                            {m.label}
                          </span>
                        </td>
                        <td style={{ padding: "9px 12px", color: "#64748b" }}>{r.remarks}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        /* Subject-wise Attendance (matches Admin Period-wise support) */
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18, display: "flex", flexDirection: "column", gap: 16 }}>
          <h2 style={{ margin: 0, fontSize: 16, color: "#17365d" }}>Subject-wise Attendance Summary (Demo)</h2>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filteredSubjects}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val) => `${val}%`} />
                <Bar dataKey="percentage" name="Attendance %" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 580, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                  {["Subject Name", "Total Classes", "Present", "Absent", "Attendance %"].map((h) => (
                    <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredSubjects.map((s) => (
                  <tr key={s.subject} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "#17365d" }}>{s.subject}</td>
                    <td style={{ padding: "10px 12px" }}>{s.totalClasses}</td>
                    <td style={{ padding: "10px 12px", color: "#15803d", fontWeight: 650 }}>{s.present}</td>
                    <td style={{ padding: "10px 12px", color: "#dc2626", fontWeight: 650 }}>{s.absent}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 750, color: s.percentage >= ATTENDANCE_THRESHOLD_PCT ? "#1d4ed8" : "#dc2626" }}>{s.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Monthly Attendance Trend Chart */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 16, color: "#17365d" }}>Monthly Attendance Analysis</h2>
        <div style={{ width: "100%", height: 250 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={DEMO_MONTHLY_TREND}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="present" name="Present Days" fill="#16a34a" radius={[5, 5, 0, 0]} />
              <Bar dataKey="absent" name="Absent Days" fill="#dc2626" radius={[5, 5, 0, 0]} />
              <Bar dataKey="leave" name="Leave Days" fill="#d97706" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
