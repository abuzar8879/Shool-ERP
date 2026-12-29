import React, { useState } from "react";
import { Download, FileSpreadsheet, Printer, Search } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, FormField, Select } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";
import { buildFinancialMisReportHtml, downloadFinancialMisExcel } from "../utils/financialMisReportExport.js";

const COLORS = { collected: "#2563EB", outstanding: "#D97706", lateFee: "#7C3AED", neutral: "#94A3B8" };
const chartPanel = { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 14, boxShadow: "0 2px 8px rgba(15,23,42,.045)", padding: 18, minWidth: 0 };
const currencyTooltip = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));

export default function FinancialMisReportsPage({ years = [], classes = [], school = {}, presenter = {} }) {
  const [filters, setFilters] = useState({ academicYearId: "", classId: "" });
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [report, setReport] = useState(null);
  const [generatedAt, setGeneratedAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const classOptions = classes.filter((item) => !item.isArchived && item.academicYearId === filters.academicYearId);
  const yearName = years.find((item) => item.id === appliedFilters?.academicYearId)?.name || "";
  const className = appliedFilters?.classId ? classes.find((item) => item.id === appliedFilters.classId)?.name || "" : "All Classes";
  const schoolName = school?.name || "School";
  const generatedBy = presenter?.username || presenter?.name || "—";
  const exportOptions = { report, schoolName, yearName, className, generatedAt, generatedBy };

  async function search(event) {
    event.preventDefault();
    if (!filters.academicYearId) { setError("Select an Academic Year before searching."); return; }
    setLoading(true); setError(""); setReport(null); setAppliedFilters(null); setGeneratedAt("");
    try {
      const params = new URLSearchParams({ academicYearId: filters.academicYearId });
      if (filters.classId) params.set("classId", filters.classId);
      const result = await request(`/api/financial-mis-reports?${params.toString()}`);
      setReport(result);
      setAppliedFilters({ ...filters });
      setGeneratedAt(new Date().toLocaleString("en-IN"));
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  function printReport() {
    if (!report) return;
    const win = window.open("", "_blank");
    if (!win) { setError("The report window was blocked. Allow pop-ups to print or save this report as PDF."); return; }
    win.opener = null; win.document.open(); win.document.write(buildFinancialMisReportHtml(exportOptions)); win.document.close();
  }

  const classTotal = report ? { students: report.totalStudents || 0, expected: report.totalExpected, collected: report.totalCollected, lateFees: report.totalLateFees, outstanding: report.totalOutstanding, collectionPercent: report.collectionPercent } : null;
  const cards = report ? [
    { label: "Total Expected", value: report.totalExpected, color: COLORS.neutral },
    { label: "Total Collected", value: report.totalCollected, color: COLORS.collected },
    ...(report.totalLateFees > 0 ? [{ label: "Late Fees", value: report.totalLateFees, color: COLORS.lateFee }] : []),
    { label: "Outstanding", value: report.totalOutstanding, color: COLORS.outstanding },
    { label: "Overdue", value: report.totalOverdue, color: COLORS.outstanding },
    { label: "Collection %", value: `${Number(report.collectionPercent || 0).toFixed(2)}%`, color: COLORS.collected, isPercent: true },
  ] : [];
  const classColumns = [{ key: "className", label: "Class" }, { key: "students", label: "Students", numeric: true }, { key: "expected", label: "Expected", numeric: true, amount: true }, { key: "collected", label: "Collected", numeric: true, amount: true }, ...(report?.totalLateFees > 0 ? [{ key: "lateFees", label: "Late Fees", numeric: true, amount: true }] : []), { key: "outstanding", label: "Outstanding", numeric: true, amount: true }, { key: "collectionPercent", label: "Collection %", numeric: true, percent: true }];
  const collectionData = report ? [
    { name: "Collected", value: Number(report.totalCollected || 0), color: COLORS.collected },
    { name: "Outstanding", value: Number(report.totalOutstanding || 0), color: COLORS.outstanding },
  ].filter((item) => item.value > 0) : [];
  const statusData = (report?.studentStatuses || []).filter((row) => row.status !== "Total").map((row) => ({ name: row.status, value: Number(row.count || 0), color: row.status === "Fully Paid" ? COLORS.collected : row.status === "Partly Paid" ? COLORS.outstanding : COLORS.neutral })).filter((item) => item.value > 0);
  const classChartData = (report?.classes || []).map((row) => ({ ...row, normalCollected: Math.max(0, Number(row.collected || 0) - Number(row.lateFees || 0)) }));

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Financial MIS Reports</h1><p>Review expected fees, collections, outstanding balances and overdue installments.</p></div></div>
    <form className="ps-card" onSubmit={search} style={{ padding: 18, marginBottom: 16, background: "#fff", border: "1px solid #E5E7EB", boxShadow: "0 2px 8px rgba(15,23,42,.045)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 320px))", gap: 14, alignItems: "end" }}>
        <FormField label="Academic Year" required><Select required style={{ height: 42 }} value={filters.academicYearId} onChange={(event) => { setFilters({ academicYearId: event.target.value, classId: "" }); setReport(null); setAppliedFilters(null); setGeneratedAt(""); setError(""); }}><option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</Select></FormField>
        <FormField label="Class"><Select style={{ height: 42 }} disabled={!filters.academicYearId} value={filters.classId} onChange={(event) => { setFilters((current) => ({ ...current, classId: event.target.value })); setReport(null); setAppliedFilters(null); setGeneratedAt(""); setError(""); }}><option value="">All Classes</option>{classOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormField>
        <Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!filters.academicYearId} style={{ width: "fit-content", minWidth: 112, height: 42 }}>Search</Button>
      </div>
      {error && <div role="alert" style={{ marginTop: 12, color: "#9f2d26" }}>{error}</div>}
    </form>
    {!report ? <section className="ps-card" style={{ padding: 24, color: "var(--text-muted)", background: "#fff", border: "1px solid #E5E7EB" }}>Select an Academic Year, optionally choose a Class, then search to load Financial MIS Reports.</section> : <>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14, marginBottom: 16 }}>
        {cards.map((card) => <article key={card.label} style={{ background: "#fff", border: "1px solid #E5E7EB", borderTop: `3px solid ${card.color}`, borderRadius: 14, boxShadow: "0 2px 8px rgba(15,23,42,.045)", padding: "15px 17px" }}><div style={{ color: "#64748B", fontSize: 13, fontWeight: 500 }}>{card.label}</div><strong style={{ display: "block", color: card.color === COLORS.neutral ? "#1F2937" : card.color, fontSize: 21, marginTop: 8 }}>{card.isPercent ? card.value : money(card.value)}</strong></article>)}
      </section>

      <section aria-label="Financial MIS charts" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 440px), 1fr))", gap: 14, marginBottom: 16 }}>
        <ChartPanel title="Collection Progress" subtitle="Collected vs outstanding against expected fees">
          {collectionData.length ? <div style={{ height: 260, position: "relative" }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={collectionData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={96} paddingAngle={3} stroke="#fff" strokeWidth={3}>{collectionData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value, name) => [currencyTooltip(value), name]} contentStyle={tooltipStyle} /><Legend verticalAlign="bottom" height={28} /></PieChart></ResponsiveContainer><div style={{ position: "absolute", inset: "0 0 28px", display: "grid", placeContent: "center", pointerEvents: "none", textAlign: "center" }}><strong style={{ fontSize: 23, color: "#1F2937" }}>{Number(report.collectionPercent || 0).toFixed(1)}%</strong><span style={{ fontSize: 12, color: "#64748B" }}>collected</span></div></div> : <NoChartData />}
        </ChartPanel>
        <ChartPanel title="Class-wise Collection" subtitle="Collected and outstanding amounts by class">
          {classChartData.length ? <div style={{ height: 260 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={classChartData} margin={{ top: 8, right: 10, left: 6, bottom: 8 }}><CartesianGrid stroke="#E9EEF5" vertical={false} /><XAxis dataKey="className" tick={{ fill: "#64748B", fontSize: 12 }} tickLine={false} axisLine={{ stroke: "#CBD5E1" }} /><YAxis tickFormatter={(value) => compactMoney(value)} tick={{ fill: "#64748B", fontSize: 11 }} tickLine={false} axisLine={false} width={66} /><Tooltip formatter={(value, name) => [currencyTooltip(value), name]} contentStyle={tooltipStyle} /><Legend /><Bar dataKey="normalCollected" name="Collected" stackId="fees" fill={COLORS.collected} maxBarSize={38} /><Bar dataKey="lateFees" name="Late Fee" stackId="fees" fill={COLORS.lateFee} maxBarSize={38} /><Bar dataKey="outstanding" name="Outstanding" stackId="fees" fill={COLORS.outstanding} radius={[4, 4, 0, 0]} maxBarSize={38} /></BarChart></ResponsiveContainer></div> : <NoChartData />}
        </ChartPanel>
        <ChartPanel title="Fee Head-wise Collection" subtitle="Collected and outstanding by fee head">
          {report.feeHeads?.length ? <div style={{ height: Math.max(260, Math.min(420, report.feeHeads.length * 42 + 55)) }}><ResponsiveContainer width="100%" height="100%"><BarChart data={report.feeHeads} layout="vertical" margin={{ top: 6, right: 18, left: 8, bottom: 4 }}><CartesianGrid stroke="#E9EEF5" horizontal={false} /><XAxis type="number" tickFormatter={(value) => compactMoney(value)} tick={{ fill: "#64748B", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "#CBD5E1" }} /><YAxis type="category" dataKey="feeHeadName" width={120} tick={{ fill: "#475569", fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip formatter={(value, name) => [currencyTooltip(value), name]} contentStyle={tooltipStyle} /><Legend /><Bar dataKey="collected" name="Collected" stackId="fees" fill={COLORS.collected} maxBarSize={22}>{report.feeHeads.map((row, index) => <Cell key={row.feeHeadId || index} fill={/late fee/i.test(row.feeHeadName) ? COLORS.lateFee : COLORS.collected} />)}</Bar><Bar dataKey="outstanding" name="Outstanding" stackId="fees" fill={COLORS.outstanding} radius={[0, 4, 4, 0]} maxBarSize={22} /></BarChart></ResponsiveContainer></div> : <NoChartData />}
        </ChartPanel>
        <ChartPanel title="Student Payment Status" subtitle="Students grouped by their current balance status">
          {statusData.length ? <div style={{ height: 260 }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={96} paddingAngle={3} stroke="#fff" strokeWidth={3} label={({ name, value }) => `${name}: ${value}`}>{statusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value, name) => [`${value} student${Number(value) === 1 ? "" : "s"}`, name]} contentStyle={tooltipStyle} /><Legend verticalAlign="bottom" height={28} /></PieChart></ResponsiveContainer></div> : <NoChartData />}
        </ChartPanel>
      </section>

      <section style={{ ...chartPanel, color: "#1F2937" }}>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginBottom: 16, flexWrap: "wrap" }}><Button size="sm" variant="secondary" icon={<FileSpreadsheet size={14} />} onClick={() => downloadFinancialMisExcel(exportOptions)}>Export Excel</Button><Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={printReport}>Download PDF</Button><Button size="sm" variant="secondary" icon={<Printer size={14} />} onClick={printReport}>Print</Button></div>
        <header style={{ textAlign: "center", border: "1px solid #E5E7EB", borderRadius: 10, padding: 14, marginBottom: 16, background: "#F8FAFC" }}><h2 style={{ fontSize: 19, margin: "0 0 5px", color: "#172B4D" }}>{schoolName}</h2><h3 style={{ fontSize: 16, margin: "0 0 8px", color: "#334155" }}>Financial MIS Reports</h3><div style={{ color: "#64748B" }}>Academic Year: {yearName} &nbsp;&nbsp; Class: {className}</div></header>
        <ReportTable title="Class-wise" columns={classColumns} rows={report.classes} total={classTotal} totalLabel="Total" />
        <ReportTable title="Fee Head-wise" columns={[{ key: "feeHeadName", label: "Fee Head" }, { key: "expected", label: "Expected", numeric: true, amount: true }, { key: "collected", label: "Collected", numeric: true, amount: true }, { key: "outstanding", label: "Outstanding", numeric: true, amount: true }]} rows={report.feeHeads} total={{ expected: report.totalExpected, collected: report.totalCollected, outstanding: report.totalOutstanding }} totalLabel="Total" />
        <ReportTable title="Student Status" columns={[{ key: "status", label: "Status" }, { key: "count", label: "Students", numeric: true }, { key: "outstanding", label: "Outstanding", numeric: true, amount: true }]} rows={report.studentStatuses.filter((row) => row.status !== "Total")} total={{ count: report.totalStudents, outstanding: report.totalOutstanding }} totalLabel="Total" />
        <div style={noteStyle}>Demo payments included in Collected: <strong>{money(report.demoCollected)}</strong></div>
        <div style={{ ...noteStyle, marginTop: 8 }}>Full Payment overdue due dates are not stored. Outstanding Full Payment balance of <strong>{money(report.fullPaymentMissingDueDateBalance)}</strong> cannot be classified as overdue.</div>
        <footer style={{ marginTop: 18, color: "#64748B", fontSize: 13 }}>Generated: {generatedAt}<br />Generated By: {generatedBy}<div style={{ display: "flex", justifyContent: "space-between", gap: 18, marginTop: 32 }}>{["Prepared By", "Accountant", "Principal"].map((role) => <div key={role} style={{ width: "31%", borderTop: "1px solid #CBD5E1", paddingTop: 5, textAlign: "center" }}>{role}</div>)}</div></footer>
      </section>
    </>}
  </>;
}

function ChartPanel({ title, subtitle, children }) {
  return <article style={chartPanel}><header style={{ marginBottom: 12 }}><h2 style={{ margin: 0, fontSize: 16, color: "#172B4D" }}>{title}</h2><p style={{ margin: "4px 0 0", color: "#64748B", fontSize: 12 }}>{subtitle}</p></header>{children}</article>;
}

function NoChartData() {
  return <div style={{ height: 260, display: "grid", placeItems: "center", color: "#94A3B8", background: "#F8FAFC", border: "1px dashed #CBD5E1", borderRadius: 10, fontSize: 13 }}>No data</div>;
}

const tooltipStyle = { border: "1px solid #E2E8F0", borderRadius: 10, boxShadow: "0 8px 24px rgba(15,23,42,.12)", fontSize: 12 };
const noteStyle = { border: "1px solid #E5E7EB", borderRadius: 9, padding: "10px 12px", marginTop: 14, background: "#F8FAFC", color: "#475569", fontSize: 13 };
const tableBorder = "1px solid #E5E7EB";

function ReportTable({ title, columns, rows, total, totalLabel }) {
  return <section style={{ marginTop: 18 }}><div style={{ fontWeight: 700, color: "#172B4D", margin: "0 0 8px", fontSize: 15 }}>{title}</div><div style={{ overflowX: "auto", border: tableBorder, borderRadius: 10 }}><table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontSize: 13 }}><thead><tr>{columns.map((column) => <th key={column.key} style={{ textAlign: column.numeric ? "right" : "left", borderBottom: tableBorder, padding: "11px 12px", color: column.key === "lateFees" ? COLORS.lateFee : "#475569", background: "#F1F5F9", fontWeight: 700, whiteSpace: "nowrap" }}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row.classId || row.feeHeadId || row.status || index} onMouseEnter={(event) => { event.currentTarget.style.background = "#F8FAFC"; }} onMouseLeave={(event) => { event.currentTarget.style.background = "#fff"; }}>{columns.map((column) => <td key={column.key} style={{ textAlign: column.numeric ? "right" : "left", borderBottom: tableBorder, padding: "11px 12px", color: column.key === "lateFees" ? COLORS.lateFee : "#334155", fontWeight: column.key === "lateFees" ? 600 : 400, whiteSpace: column.numeric ? "nowrap" : undefined }}>{column.amount ? money(row[column.key]) : column.percent ? `${Number(row[column.key] || 0).toFixed(2)}%` : row[column.key]}</td>)}</tr>)}</tbody><tfoot><tr>{columns.map((column, index) => <td key={column.key} style={{ textAlign: column.numeric ? "right" : "left", borderTop: "1px solid #CBD5E1", padding: "12px", fontWeight: 700, color: column.key === "lateFees" ? COLORS.lateFee : "#1E293B", background: "#F8FAFC", whiteSpace: column.numeric ? "nowrap" : undefined }}>{index === 0 ? totalLabel : column.amount ? money(total[column.key]) : column.percent ? `${Number(total[column.key] || 0).toFixed(2)}%` : total?.[column.key] ?? ""}</td>)}</tr></tfoot></table></div></section>;
}

function compactMoney(value) {
  const amount = Number(value || 0);
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return `₹${amount.toFixed(0)}`;
}
