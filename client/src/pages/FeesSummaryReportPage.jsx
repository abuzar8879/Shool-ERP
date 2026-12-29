import React, { useState } from "react";
import { Banknote, CircleDollarSign, Download, FileSpreadsheet, Landmark, Printer, QrCode, Search, TrendingUp, UsersRound } from "lucide-react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Button, FormField, Select } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";
import { buildFeesSummaryReportHtml, downloadFeesSummaryExcel } from "../utils/feesSummaryReportExport.js";

const COLORS = { blue: "#2563EB", amber: "#D97706", green: "#16A34A", grey: "#64748B", pale: "#94A3B8" };
const panel = { background: "#fff", border: "1px solid #E3EAF2", borderRadius: 14, boxShadow: "0 3px 12px rgba(15,23,42,.055)" };
const amountFormat = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
const tooltipStyle = { border: "1px solid #E2E8F0", borderRadius: 10, boxShadow: "0 8px 24px rgba(15,23,42,.12)", fontSize: 12 };

export default function FeesSummaryReportPage({ years = [], classes = [], school = {}, presenter = {} }) {
  const [filters, setFilters] = useState({ academicYearId: "", classId: "" });
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [report, setReport] = useState(null);
  const [generatedAt, setGeneratedAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showAllReceipts, setShowAllReceipts] = useState(false);
  const visibleClasses = classes.filter((item) => !item.isArchived && item.academicYearId === filters.academicYearId);
  const yearName = years.find((item) => item.id === appliedFilters?.academicYearId)?.name || "";
  const className = classes.find((item) => item.id === appliedFilters?.classId)?.name || "";
  const schoolName = school?.name || "School";
  const generatedBy = presenter?.username || presenter?.name || "—";
  const exportOptions = { report, schoolName, yearName, className, generatedAt, generatedBy };
  const normalReceived = Math.max(0, Number(report?.totalReceived || 0) - Number(report?.lateFeesCollected || 0));
  const collectionPercent = Number(report?.grandTotal || 0) > 0 ? Math.min(100, normalReceived * 100 / Number(report.grandTotal)) : 0;
  const donutData = report ? [{ name: "Received", value: normalReceived, color: COLORS.blue }, { name: "Balance", value: Number(report.totalBalance || 0), color: COLORS.amber }].filter((row) => row.value > 0) : [];
  const paymentChartData = (report?.paymentModeRows || []).filter((row) => row.mode !== "Total").map((row) => ({ mode: row.mode, amount: Number(row.amount || 0) }));

  async function search(event) {
    event.preventDefault();
    if (!filters.academicYearId || !filters.classId) { setError("Select an Academic Year and Class before searching."); return; }
    setLoading(true); setError(""); setReport(null); setAppliedFilters(null); setGeneratedAt(""); setShowAllReceipts(false);
    try {
      const params = new URLSearchParams({ academicYearId: filters.academicYearId, classId: filters.classId });
      const result = await request(`/api/fees-summary-report?${params.toString()}`);
      setReport(result); setAppliedFilters({ ...filters }); setGeneratedAt(new Date().toLocaleString("en-IN"));
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  function openReportPrint() {
    if (!report) return;
    const win = window.open("", "_blank");
    if (!win) { setError("The report window was blocked. Allow pop-ups to print or save this report as PDF."); return; }
    win.opener = null; win.document.open(); win.document.write(buildFeesSummaryReportHtml(exportOptions)); win.document.close();
  }

  const shownReceipts = showAllReceipts ? report?.receiptNumbers || [] : (report?.receiptNumbers || []).slice(0, 20);

  return <>
    <header style={{ ...panel, padding: "18px 20px", marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
      <div><div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "#64748B", marginBottom: 5 }}>{schoolName}</div><h1 style={{ margin: 0, color: "#172B4D", fontSize: 24 }}>Student Admission Fees Summary</h1><div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>{report && <><span style={chipStyle}>Academic Year · {yearName}</span><span style={chipStyle}>Class · {className}</span></>}</div></div>
      {report && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Button size="sm" variant="secondary" icon={<Printer size={14} />} onClick={openReportPrint}>Print</Button><Button size="sm" variant="secondary" icon={<FileSpreadsheet size={14} />} onClick={() => downloadFeesSummaryExcel(exportOptions)}>Excel</Button><Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={openReportPrint}>PDF</Button></div>}
    </header>

    <form onSubmit={search} style={{ ...panel, padding: "13px 16px", marginBottom: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 280px))", alignItems: "end", gap: 12 }}>
        <FormField label="Academic Year" required><Select required style={{ height: 40 }} value={filters.academicYearId} onChange={(event) => { setFilters({ academicYearId: event.target.value, classId: "" }); setReport(null); setAppliedFilters(null); setGeneratedAt(""); setError(""); }}><option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</Select></FormField>
        <FormField label="Class" required><Select required style={{ height: 40 }} disabled={!filters.academicYearId} value={filters.classId} onChange={(event) => { setFilters((current) => ({ ...current, classId: event.target.value })); setReport(null); setAppliedFilters(null); setGeneratedAt(""); setError(""); }}><option value="">Select Class</option>{visibleClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormField>
        <Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!filters.academicYearId || !filters.classId} style={{ width: "fit-content", minWidth: 106, height: 40 }}>Search</Button>
      </div>
      {error && <div role="alert" style={{ marginTop: 10, color: "#9f2d26" }}>{error}</div>}
    </form>

    {!report ? <section style={{ ...panel, padding: 22, color: "#64748B" }}>Select an Academic Year and Class, then search to load the fees summary.</section> : <>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(205px, 1fr))", gap: 12, marginBottom: 14 }}>
        <SummaryCard title="Total Fees Received" value={money(report.totalReceived)} color={COLORS.blue} Icon={Banknote} footnote={Number(report.lateFeesCollected || 0) > 0 ? `Includes ${money(report.lateFeesCollected)} late fees` : "Successful and cleared receipts"} />
        <SummaryCard title="Total Balance" value={money(report.totalBalance)} color={COLORS.amber} Icon={CircleDollarSign} footnote="Late fees excluded" />
        <SummaryCard title="Total Students" value={new Intl.NumberFormat("en-IN").format(report.totalStudents)} color={COLORS.grey} Icon={UsersRound} footnote="Unique students" />
        <article style={{ ...panel, padding: 16, borderTop: `3px solid ${COLORS.green}` }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#64748B", fontSize: 13, fontWeight: 600 }}><span>Collection %</span><TrendingUp size={18} color={COLORS.green} /></div><strong style={{ display: "block", fontSize: 23, color: COLORS.green, margin: "7px 0 9px" }}>{collectionPercent.toFixed(1)}%</strong><div style={{ width: "100%", height: 7, background: "#E7F5EC", borderRadius: 99, overflow: "hidden" }}><span style={{ display: "block", width: `${collectionPercent}%`, height: "100%", background: COLORS.green, borderRadius: 99 }} /></div><small style={{ display: "block", marginTop: 8, color: "#94A3B8" }}>Late fees excluded</small></article>
      </section>

      <section aria-label="Fees summary charts" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 430px), 1fr))", gap: 14, marginBottom: 14 }}>
        <ChartCard title="Received vs Balance" subtitle="Late fees excluded from both values">
          {donutData.length ? <div style={{ height: 265 }}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={donutData} dataKey="value" nameKey="name" innerRadius={72} outerRadius={102} paddingAngle={3} stroke="#fff" strokeWidth={3}>{donutData.map((row) => <Cell key={row.name} fill={row.color} />)}</Pie><Tooltip formatter={(value, name) => [amountFormat(value), name]} contentStyle={tooltipStyle} /><Legend verticalAlign="bottom" height={28} /></PieChart></ResponsiveContainer></div> : <NoChartData />}
        </ChartCard>
        <ChartCard title="Amount by Payment Mode" subtitle="Successful and cleared receipts, including late fees">
          {paymentChartData.some((row) => row.amount > 0) ? <div style={{ height: 265 }}><ResponsiveContainer width="100%" height="100%"><BarChart data={paymentChartData} margin={{ top: 8, right: 14, left: 8, bottom: 8 }}><CartesianGrid stroke="#E8EEF5" vertical={false} /><XAxis dataKey="mode" tick={{ fill: "#64748B", fontSize: 11 }} tickLine={false} axisLine={{ stroke: "#CBD5E1" }} interval={0} /><YAxis tickFormatter={compactMoney} tick={{ fill: "#64748B", fontSize: 11 }} tickLine={false} axisLine={false} width={68} /><Tooltip formatter={(value) => [amountFormat(value), "Amount"]} contentStyle={tooltipStyle} /><Bar dataKey="amount" name="Amount" fill={COLORS.blue} radius={[5, 5, 0, 0]} maxBarSize={46} /></BarChart></ResponsiveContainer></div> : <NoChartData />}
        </ChartCard>
      </section>

      <section style={{ ...panel, padding: 18, marginBottom: 14 }}>
        <PanelTitle title="Fee Type Summary" subtitle="Assigned fee head amounts across the selected class" />
        <div style={scrollTable}><table style={tableStyle}><thead><tr>{["Sr No", "Fee Type", "Amount", "Students", "Total"].map((title, index) => <th key={title} style={{ ...thStyle, textAlign: index === 1 ? "left" : index === 0 ? "center" : "right" }}>{title}</th>)}</tr></thead><tbody>{report.feeHeadRows.map((row) => <tr key={`${row.srNo}-${row.feeType}-${row.amount}`} style={row.feeType.toUpperCase().includes("LATE FEE") ? lateFeeRow : undefined} onMouseEnter={(event) => { if (!row.feeType.toUpperCase().includes("LATE FEE")) event.currentTarget.style.background = "#F7FAFD"; }} onMouseLeave={(event) => { if (!row.feeType.toUpperCase().includes("LATE FEE")) event.currentTarget.style.background = "#fff"; }}><td style={{ ...tdStyle, textAlign: "center", color: "#64748B" }}>{row.srNo}</td><td style={{ ...tdStyle, fontWeight: 600 }}>{row.feeType}</td><td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>{money(row.amount)}</td><td style={{ ...tdStyle, textAlign: "right" }}>{row.students}</td><td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap", fontWeight: 600 }}>{money(row.total)}</td></tr>)}</tbody><tfoot><tr><td colSpan={4} style={{ ...totalCell, textAlign: "left" }}>Grand Total</td><td style={{ ...totalCell, textAlign: "right" }}>{money(report.grandTotal)}</td></tr></tfoot></table></div>
      </section>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 430px), 1fr))", gap: 14, alignItems: "start" }}>
        <article style={{ ...panel, padding: 18 }}><PanelTitle title="Payment Mode" subtitle="Receipt count and successful collection amount" /><div style={scrollTable}><table style={tableStyle}><thead><tr>{["Mode", "No. of Receipts", "Amount"].map((title, index) => <th key={title} style={{ ...thStyle, textAlign: index === 0 ? "left" : "right" }}>{title}</th>)}</tr></thead><tbody>{report.paymentModeRows.map((row) => { const Icon = modeIcon(row.mode); const isTotal = row.mode === "Total"; return <tr key={row.mode} style={isTotal ? totalRowStyle : undefined} onMouseEnter={(event) => { if (!isTotal) event.currentTarget.style.background = "#F7FAFD"; }} onMouseLeave={(event) => { if (!isTotal) event.currentTarget.style.background = "#fff"; }}><td style={{ ...tdStyle, fontWeight: isTotal ? 700 : 500 }}><span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}><Icon size={16} color={Number(row.amount) > 0 ? COLORS.blue : COLORS.pale} />{row.mode}</span></td><td style={{ ...tdStyle, textAlign: "right", color: row.receiptCount === 0 ? "#A8B2C0" : "#334155" }}>{row.receiptCount}</td><td style={{ ...tdStyle, textAlign: "right", color: Number(row.amount) === 0 ? "#A8B2C0" : "#334155", fontWeight: isTotal ? 700 : 500, whiteSpace: "nowrap" }}>{money(row.amount)}</td></tr>; })}</tbody></table></div></article>
        <article style={{ ...panel, padding: 18 }}><PanelTitle title="Receipt Numbers" subtitle={`${report.receiptNumbers.length} successful receipt${report.receiptNumbers.length === 1 ? "" : "s"}`} /><div style={{ display: "flex", flexWrap: "wrap", gap: 7, minHeight: 42, alignContent: "flex-start" }}>{shownReceipts.length ? shownReceipts.map((receipt, index) => <span key={`${receipt}-${index}`} style={receiptChip}>{receipt}</span>) : <span style={{ color: "#94A3B8", fontSize: 13 }}>No successful receipts</span>}</div>{report.receiptNumbers.length > 20 && <Button size="sm" variant="secondary" style={{ marginTop: 12 }} onClick={() => setShowAllReceipts((shown) => !shown)}>{showAllReceipts ? "Show less" : `Show all (${report.receiptNumbers.length})`}</Button>}
          <div style={pendingNote}><Landmark size={16} />Pending Cheque/DD (not included): <strong>{money(report.pendingChequeDd)}</strong></div>
          <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid #E8EEF5", color: "#64748B", fontSize: 12 }}>Generated {generatedAt} · By {generatedBy}</div>
        </article>
      </section>
    </>}
  </>;
}

function SummaryCard({ title, value, color, Icon, footnote }) {
  return <article style={{ ...panel, padding: 16, borderTop: `3px solid ${color}` }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#64748B", fontSize: 13, fontWeight: 600 }}><span>{title}</span><Icon size={18} color={color} /></div><strong style={{ display: "block", color, fontSize: 22, margin: "8px 0 5px" }}>{value}</strong><small style={{ color: "#94A3B8" }}>{footnote}</small></article>;
}

function ChartCard({ title, subtitle, children }) {
  return <article style={{ ...panel, padding: 17, minWidth: 0 }}><PanelTitle title={title} subtitle={subtitle} />{children}</article>;
}

function PanelTitle({ title, subtitle }) {
  return <header style={{ marginBottom: 12 }}><h2 style={{ margin: 0, color: "#172B4D", fontSize: 16 }}>{title}</h2><p style={{ margin: "4px 0 0", color: "#64748B", fontSize: 12 }}>{subtitle}</p></header>;
}

function NoChartData() {
  return <div style={{ height: 265, display: "grid", placeItems: "center", borderRadius: 10, border: "1px dashed #CBD5E1", color: "#94A3B8", background: "#F8FAFC", fontSize: 13 }}>No data</div>;
}

function modeIcon(mode) {
  if (/cash/i.test(mode)) return Banknote;
  if (/cheque|dd/i.test(mode)) return Landmark;
  if (/qr/i.test(mode)) return QrCode;
  return CircleDollarSign;
}

function compactMoney(value) {
  const amount = Number(value || 0);
  if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(1)}Cr`;
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}k`;
  return `₹${amount.toFixed(0)}`;
}

const chipStyle = { display: "inline-flex", padding: "5px 10px", borderRadius: 999, border: "1px solid #DCE5EF", background: "#F4F7FB", color: "#475569", fontSize: 12, fontWeight: 600 };
const tableStyle = { borderCollapse: "collapse", width: "100%", minWidth: 560, fontSize: 13 };
const scrollTable = { width: "100%", overflowX: "auto", borderRadius: 10 };
const thStyle = { background: "#EEF3F8", color: "#475569", fontWeight: 700, padding: "11px 12px", borderBottom: "1px solid #DDE5EE", whiteSpace: "nowrap" };
const tdStyle = { padding: "12px", borderBottom: "1px solid #E9EEF4", color: "#334155", verticalAlign: "middle" };
const totalRowStyle = { background: "#F1F5F9", fontWeight: 700 };
const totalCell = { padding: "13px 12px", borderTop: "1px solid #CBD5E1", background: "#EAF1F8", color: "#172B4D", fontWeight: 800 };
const lateFeeRow = { background: "#F5F0FF", color: "#6D28D9" };
const receiptChip = { display: "inline-flex", padding: "5px 8px", border: "1px solid #DCE5EF", borderRadius: 7, background: "#F8FAFC", color: "#475569", fontSize: 11, fontWeight: 600, lineHeight: 1.2 };
const pendingNote = { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 7, marginTop: 16, padding: "10px 12px", borderRadius: 9, border: "1px solid #F3D19C", background: "#FFF8E8", color: "#9A5B06", fontSize: 12 };
