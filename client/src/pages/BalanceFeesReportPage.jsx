import React, { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer, RotateCcw, Search, ArrowUpDown } from "lucide-react";
import { Button, FormField, Pagination, Select } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";
import { buildBalanceFeesReportPrintHtml, downloadBalanceFeesReportExcel, getBalanceFeesReportTotals } from "../utils/balanceFeesReportExport.js";

const EMPTY_FILTERS = { academicYearId: "", classId: "" };
const PAGE_SIZE = 10;

export default function BalanceFeesReportPage({ years = [], classes = [] }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sort, setSort] = useState({ key: "studentName", direction: "asc" });
  const [page, setPage] = useState(1);
  const yearName = years.find((year) => year.id === appliedFilters?.academicYearId)?.name || "";
  const className = classes.find((item) => item.id === appliedFilters?.classId)?.name || "";
  const rows = report?.rows || [];
  const totals = report?.totals || getBalanceFeesReportTotals(rows);
  const generationDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date());
  const visibleClasses = classes.filter((item) => !item.isArchived && item.academicYearId === filters.academicYearId);
  const sortedRows = useMemo(() => [...rows].sort((a, b) => {
    const left = a[sort.key]; const right = b[sort.key];
    const comparison = typeof left === "number" ? left - right : String(left ?? "").localeCompare(String(right ?? ""), "en", { sensitivity: "base" });
    return sort.direction === "asc" ? comparison : -comparison;
  }), [rows, sort]);
  const pageRows = sortedRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const exportOptions = { rows, totals, yearName, className, generationDate };

  async function search(event) {
    event.preventDefault();
    if (!filters.academicYearId || !filters.classId) { setError("Select an Academic Year and Class before searching."); return; }
    setLoading(true); setError(""); setReport(null); setAppliedFilters(null); setPage(1);
    try {
      const params = new URLSearchParams(filters);
      setReport(await request(`/api/balance-fees-report?${params.toString()}`));
      setAppliedFilters({ ...filters });
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  function reset() {
    setFilters(EMPTY_FILTERS); setAppliedFilters(null); setReport(null); setError(""); setPage(1);
  }

  function printReport() {
    if (!report || !appliedFilters) return;
    const win = window.open("", "_blank");
    if (!win) { setError("The report window was blocked. Allow pop-ups to print or save as PDF."); return; }
    win.opener = null; win.document.open(); win.document.write(buildBalanceFeesReportPrintHtml(exportOptions)); win.document.close();
  }

  const columnSpecs = [
    ["studentName", "Student Name", "left"],
    ["admissionNumber", "Admission Number", "left"],
    ["className", "Class", "left"],
    ["totalFees", "Total Fees", "right"],
    ["paidFees", "Paid Fees", "right"],
    ["balanceFees", "Balance / Pending Fees", "right"],
  ];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Balance Fees Report</h1><p>Review unpaid and partially paid student balances by academic year and class.</p></div></div>
    <form className="ps-card" onSubmit={search} style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 300px))", gap: 14, alignItems: "end" }}>
        <FormField label={<span>Academic Year <span style={{ color: "#c62828" }}>*</span></span>}><Select required style={{ height: 40 }} value={filters.academicYearId} onChange={(event) => { setFilters({ academicYearId: event.target.value, classId: "" }); setReport(null); setAppliedFilters(null); setError(""); }}><option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</Select></FormField>
        <FormField label={<span>Class <span style={{ color: "#c62828" }}>*</span></span>}><Select required style={{ height: 40 }} disabled={!filters.academicYearId} value={filters.classId} onChange={(event) => { setFilters((current) => ({ ...current, classId: event.target.value })); setReport(null); setAppliedFilters(null); setError(""); }}><option value="">Select Class</option>{visibleClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormField>
        <div style={{ display: "flex", gap: 8 }}><Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!filters.academicYearId || !filters.classId} style={{ width: "fit-content", minWidth: 104, height: 40 }}>Search</Button><Button type="button" variant="secondary" icon={<RotateCcw size={15} />} onClick={reset} style={{ height: 40 }}>Reset</Button></div>
      </div>
      {error && <div role="alert" style={{ marginTop: 12, color: "#9f2d26" }}>{error}</div>}
    </form>
    {!report ? <section className="ps-card" style={{ padding: 24, color: "var(--text-muted)" }}>Select an Academic Year and Class, then search to load the Balance Fees Report.</section> : <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", margin: "0 0 12px" }}><h2 style={{ margin: 0, fontSize: 18 }}>{yearName} · {className}</h2><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Button size="sm" variant="secondary" icon={<FileSpreadsheet size={14} />} disabled={!rows.length} onClick={() => downloadBalanceFeesReportExcel(exportOptions)}>Export Excel</Button><Button size="sm" variant="secondary" icon={<Download size={14} />} disabled={!rows.length} onClick={printReport}>Download PDF</Button><Button size="sm" variant="secondary" icon={<Printer size={14} />} disabled={!rows.length} onClick={printReport}>Print Report</Button></div></div>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 16 }}>
        {[["Total Fees", totals.totalFees], ["Paid Fees", totals.paidFees], ["Balance Fees", totals.balanceFees]].map(([label, amount]) => <article key={label} className="ps-card" style={{ padding: 16, ...(label === "Balance Fees" ? { borderColor: "#efb3ad", background: "#fffafa" } : {}) }}><div style={{ color: "var(--text-muted)", fontSize: 13 }}>{label}</div><strong style={{ display: "block", fontSize: 21, marginTop: 7, ...(label === "Balance Fees" ? { color: "#a52a23" } : {}) }}>{money(amount)}</strong></article>)}
      </section>
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", color: "var(--text-muted)", fontSize: 13 }}>{rows.length} student{rows.length === 1 ? "" : "s"} with outstanding balances · generated {generationDate}</div>
        <div style={{ width: "100%", overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}><thead><tr>{columnSpecs.map(([key, label, align]) => <th key={key} style={{ textAlign: align, padding: "11px 14px", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--heading)", background: key === "balanceFees" ? "#fff2f0" : "var(--table-header)", borderBottom: "1px solid var(--border)", whiteSpace: "nowrap" }}><button type="button" onClick={() => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }))} style={{ border: 0, padding: 0, background: "transparent", color: "inherit", font: "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>{label}<ArrowUpDown size={12} /></button></th>)}</tr></thead>
          <tbody>{pageRows.length ? pageRows.map((row) => <tr key={row.id}>{columnSpecs.map(([key, , align]) => <td key={key} style={{ textAlign: align, padding: "12px 14px", borderBottom: "1px solid var(--border)", verticalAlign: "middle", ...(key === "balanceFees" ? { fontWeight: 700, color: "#a52a23", background: "#fffafa" } : {}) }}>{key.endsWith("Fees") ? money(row[key]) : key === "studentName" ? <strong>{row[key]}</strong> : row[key]}</td>)}</tr>) : <tr><td colSpan={columnSpecs.length} style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>No students with outstanding balances</td></tr>}</tbody>
          <tfoot><tr>{columnSpecs.map(([key, , align], index) => <td key={key} style={{ textAlign: align, padding: "12px 14px", fontWeight: 700, background: key === "balanceFees" ? "#fff2f0" : "var(--table-header)", borderTop: "1px solid var(--border)", ...(key === "balanceFees" ? { color: "#a52a23" } : {}) }}>{index === 0 ? "Grand Total" : key === "totalFees" ? money(totals.totalFees) : key === "paidFees" ? money(totals.paidFees) : key === "balanceFees" ? money(totals.balanceFees) : ""}</td>)}</tr></tfoot>
        </table></div>
        <div style={{ padding: "0 16px 14px" }}><Pagination page={page} pageSize={PAGE_SIZE} total={sortedRows.length} onPageChange={setPage} /></div>
      </section>
    </>}
  </>;
}
