import React, { useState } from "react";
import { Download, FileSpreadsheet, Search } from "lucide-react";
import { Button, FormField, Select } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";
import { buildStudentFeesReportPrintHtml, downloadStudentFeesReportExcel, getStudentFeesReportColumns, getStudentFeesReportTotals } from "../utils/studentFeesReportExport.js";

const emptyFilters = { academicYearId: "", classId: "" };

export default function StudentFeesReportPage({ years = [], classes = [] }) {
  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const visibleClasses = classes.filter((item) => !item.isArchived && item.academicYearId === filters.academicYearId);
  const rows = report?.rows || [];
  const totals = getStudentFeesReportTotals(rows);
  const exportColumns = getStudentFeesReportColumns(rows);
  const yearName = years.find((year) => year.id === appliedFilters?.academicYearId)?.name || "";
  const className = classes.find((item) => item.id === appliedFilters?.classId)?.name || "";
  const generationDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date());
  const exportOptions = { rows, yearName, className, generationDate };

  async function search(event) {
    event.preventDefault();
    if (!filters.academicYearId || !filters.classId) { setError("Select an Academic Year and Class before searching."); return; }
    setLoading(true); setError(""); setReport(null); setAppliedFilters(null);
    try {
      const params = new URLSearchParams({ academicYearId: filters.academicYearId, classId: filters.classId });
      const result = await request(`/api/student-fees-report?${params.toString()}`);
      setReport(result);
      setAppliedFilters({ ...filters });
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  function downloadPdf() {
    if (!rows.length || !appliedFilters) return;
    const win = window.open("", "_blank");
    if (!win) { setError("The report window was blocked. Allow pop-ups to print or save this report as PDF."); return; }
    win.opener = null;
    win.document.open();
    win.document.write(buildStudentFeesReportPrintHtml(exportOptions));
    win.document.close();
  }

  const columns = [
    { key: "studentName", label: "Student Name", render: (row) => <strong>{row.studentName}</strong> },
    { key: "admissionNumber", label: "Admission Number" },
    { key: "className", label: "Class" },
    { key: "totalFees", label: "Total Fees", align: "right", render: (row) => money(row.totalFees) },
    { key: "paidFees", label: "Paid Fees", align: "right", render: (row) => money(row.paidFees) },
    ...(exportColumns.some((column) => column.key === "lateFees") ? [{ key: "lateFees", label: "LATE FEES", align: "right", render: (row) => money(row.lateFees) }] : []),
    { key: "pendingFees", label: "Pending Fees", align: "right", render: (row) => money(row.pendingFees) },
  ];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Student Fees Report</h1><p>View assigned fees and payment balances for each student in a class.</p></div></div>
    <form className="ps-card" onSubmit={search} style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 320px))", gap: 14, alignItems: "end" }}>
        <FormField label="Academic Year" required><Select required style={{ height: 40 }} value={filters.academicYearId} onChange={(event) => { setFilters({ academicYearId: event.target.value, classId: "" }); setReport(null); setAppliedFilters(null); setError(""); }}><option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</Select></FormField>
        <FormField label="Class" required><Select required style={{ height: 40 }} disabled={!filters.academicYearId} value={filters.classId} onChange={(event) => { setFilters((current) => ({ ...current, classId: event.target.value })); setReport(null); setAppliedFilters(null); setError(""); }}><option value="">Select Class</option>{visibleClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormField>
        <Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!filters.academicYearId || !filters.classId} style={{ width: "fit-content", minWidth: 112, height: 40 }}>Search</Button>
      </div>
      {error && <div role="alert" style={{ marginTop: 12, color: "#9f2d26" }}>{error}</div>}
    </form>
    {!report ? <section className="ps-card" style={{ padding: 24, color: "var(--text-muted)" }}>Select an Academic Year and Class, then search to load the Student Fees Report.</section> : <>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 16 }}>
        {[...[ ["Total Fees", totals.totalFees], ["Paid Fees", totals.paidFees], ["Pending Fees", totals.pendingFees] ], ...(totals.lateFees > 0 ? [["LATE FEES", totals.lateFees]] : [])].map(([label, value]) => <article className="ps-card" key={label} style={{ padding: 16 }}><div style={{ color: "var(--text-muted)", fontSize: 13 }}>{label}</div><strong style={{ display: "block", fontSize: 21, marginTop: 7 }}>{money(value)}</strong></article>)}
      </section>
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div><h2 style={{ margin: 0, fontSize: 17 }}>{yearName} · {className}</h2><p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 13 }}>{rows.length} student{rows.length === 1 ? "" : "s"} · generated {generationDate}</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button size="sm" variant="secondary" icon={<FileSpreadsheet size={14} />} disabled={!rows.length} onClick={() => downloadStudentFeesReportExcel(exportOptions)}>Export Excel</Button>
          <Button size="sm" variant="secondary" icon={<Download size={14} />} disabled={!rows.length} onClick={downloadPdf}>Download PDF</Button>
        </div>
      </div>
      <div style={{ width: "100%", overflowX: "auto", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", background: "#fff" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
          <thead><tr>{columns.map((column) => <th key={column.key} style={{ textAlign: column.align || "left", padding: "11px 14px", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--heading)", background: "var(--table-header)", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}>{column.label}</th>)}</tr></thead>
          <tbody>{rows.length ? rows.map((row) => <tr key={row.id}>{columns.map((column) => <td key={column.key} style={{ textAlign: column.align || "left", padding: "12px 14px", borderBottom: "1px solid var(--border)", verticalAlign: "middle" }}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>) : <tr><td colSpan={columns.length} style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>No students found</td></tr>}</tbody>
          <tfoot><tr>{columns.map((column, index) => <td key={column.key} style={{ textAlign: column.align || "left", padding: "12px 14px", fontWeight: 700, background: "var(--table-header)", borderTop: "1px solid var(--border)" }}>{index === 0 ? "Total" : column.key === "totalFees" ? money(totals.totalFees) : column.key === "paidFees" ? money(totals.paidFees) : column.key === "pendingFees" ? money(totals.pendingFees) : column.key === "lateFees" ? money(totals.lateFees) : ""}</td>)}</tr></tfoot>
        </table>
      </div>
    </section>
    </>}
  </>;
}
