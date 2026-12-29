import React, { useState } from "react";
import { Download, FileSpreadsheet, Printer, Search } from "lucide-react";
import { Button, DataTable, FormField, Input, Pagination, Select } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";
import { buildDailyFeesReportPrintHtml, downloadDailyFeesReportExcel, getDailyFeesReportColumns } from "../utils/dailyFeesReportExport.js";

const emptyGroupOne = { academicYearId: "", classId: "" };
const emptyGroupTwo = { fromDate: "", toDate: "" };
const amountColumns = (name) => [{ key: name, label: name === "date" ? "Date" : name === "month" ? "Month" : name === "feeHead" ? "Fee Head" : "Payment Mode" }, { key: "amount", label: "Collected", align: "right", render: (row) => money(row.amount) }];

function ReportBreakdown({ title, rows, columns }) {
  return <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}><div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)" }}><h3 style={{ margin: 0, fontSize: 16 }}>{title}</h3></div><DataTable columns={columns} rows={rows || []} emptyTitle="No breakdown data" emptyDescription="No successful collections match the active filters." /></section>;
}

export default function FeeCollectionReportsPage({ years = [], classes = [] }) {
  const [groupOne, setGroupOne] = useState(emptyGroupOne);
  const [groupTwo, setGroupTwo] = useState(emptyGroupTwo);
  const [appliedGroupOne, setAppliedGroupOne] = useState(null);
  const [appliedGroupTwo, setAppliedGroupTwo] = useState(emptyGroupTwo);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const visibleClasses = classes.filter((item) => !item.isArchived && item.academicYearId === groupOne.academicYearId);
  const groupTwoReady = Boolean(report && appliedGroupOne && appliedGroupOne.academicYearId === groupOne.academicYearId && appliedGroupOne.classId === groupOne.classId);

  async function fetchReport(groupOneFilters, dateFilters = emptyGroupTwo) {
    const params = new URLSearchParams({ academicYearId: groupOneFilters.academicYearId, classId: groupOneFilters.classId });
    if (dateFilters.fromDate) params.set("fromDate", dateFilters.fromDate);
    if (dateFilters.toDate) params.set("toDate", dateFilters.toDate);
    return request(`/api/fee-collection-reports?${params.toString()}`);
  }

  async function searchGroupOne(event) {
    event?.preventDefault();
    if (!groupOne.academicYearId || !groupOne.classId) { setError("Select an Academic Year and Class before searching."); return; }
    const submitted = { ...groupOne };
    setLoading(true); setError(""); setReport(null); setAppliedGroupOne(null); setGroupTwo(emptyGroupTwo); setAppliedGroupTwo(emptyGroupTwo);
    try {
      setReport(await fetchReport(submitted));
      setAppliedGroupOne(submitted);
      setPage(1);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  async function searchGroupTwo(event) {
    event?.preventDefault();
    if (!groupTwoReady || !appliedGroupOne) return;
    if (groupTwo.fromDate && groupTwo.toDate && groupTwo.fromDate > groupTwo.toDate) { setError("From Date cannot be later than To Date."); return; }
    const dates = { ...groupTwo };
    setLoading(true); setError("");
    try {
      setReport(await fetchReport(appliedGroupOne, dates));
      setAppliedGroupTwo(dates);
      setPage(1);
    } catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }

  const rows = report?.rows || [];
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize);
  const tableColumns = [
    { key: "receiptNumber", label: "Receipt Number", render: (row) => <strong>{row.receiptNumber}</strong> },
    { key: "receiptDate", label: "Receipt / Transaction Date", render: (row) => row.receiptDate ? new Date(`${row.receiptDate}T00:00:00`).toLocaleDateString("en-IN") : "â€”" },
    { key: "studentName", label: "Student Name" },
    { key: "admissionNo", label: "Admission Number" },
    { key: "className", label: "Class" },
    { key: "paymentModeLabel", label: "Payment Mode" },
    { key: "totalFees", label: "Total Fees", align: "right", render: (row) => money(row.totalFees) },
    ...(getDailyFeesReportColumns(rows).some((column) => column.key === "lateFees") ? [{ key: "lateFees", label: "LATE FEES", align: "right", render: (row) => money(row.lateFees) }] : []),
    { key: "paymentAmount", label: "Payment Amount", align: "right", render: (row) => money(row.paymentAmount) },
  ];
  function exportMeta() {
    const yearName = years.find((item) => item.id === appliedGroupOne?.academicYearId)?.name || "";
    const className = classes.find((item) => item.id === appliedGroupOne?.classId)?.name || "";
    return { yearName, className, fromDate: appliedGroupTwo.fromDate, toDate: appliedGroupTwo.toDate };
  }

  function downloadExcel() {
    if (!report || !appliedGroupOne) return;
    const meta = exportMeta();
    downloadDailyFeesReportExcel({ rows, ...meta, totalPaymentAmount: report.summary.totalAmountCollected });
  }

  function openPrintView() {
    if (!report || !appliedGroupOne) return;
    const win = window.open("", "_blank");
    if (!win) { setError("The report window was blocked. Allow pop-ups to print or save this report as PDF."); return; }
    win.opener = null;
    const html = buildDailyFeesReportPrintHtml({ rows, ...exportMeta(), totalPaymentAmount: money(report.summary.totalAmountCollected) });
    win.document.open(); win.document.write(html); win.document.close();
  }

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Daily Fees Report</h1><p>Review assigned fees, collections and outstanding balances for the selected class.</p></div></div>
    <form className="ps-card" onSubmit={searchGroupOne} style={{ padding: 18, marginBottom: 12 }}>
      <h2 style={{ margin: "0 0 14px", fontSize: 16 }}>Academic Year and Class</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 320px))", gap: 14, alignItems: "end" }}>
        <FormField label="Academic Year" required><Select required style={{ height: 40 }} value={groupOne.academicYearId} onChange={(event) => { setGroupOne({ academicYearId: event.target.value, classId: "" }); setReport(null); setAppliedGroupOne(null); setGroupTwo(emptyGroupTwo); setAppliedGroupTwo(emptyGroupTwo); setError(""); }}><option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " Â· Active" : ""}</option>)}</Select></FormField>
        <FormField label="Class" required><Select required style={{ height: 40 }} disabled={!groupOne.academicYearId} value={groupOne.classId} onChange={(event) => { setGroupOne((old) => ({ ...old, classId: event.target.value })); setReport(null); setAppliedGroupOne(null); setGroupTwo(emptyGroupTwo); setAppliedGroupTwo(emptyGroupTwo); setError(""); }}><option value="">Select Class</option>{visibleClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormField>
        <Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!groupOne.academicYearId || !groupOne.classId} style={{ width: "fit-content", minWidth: 112, height: 40 }}>Search</Button>
      </div>
    </form>
    <form className="ps-card" onSubmit={searchGroupTwo} style={{ padding: 18, marginBottom: 16, opacity: groupTwoReady ? 1 : 0.65 }}>
      <h2 style={{ margin: "0 0 14px", fontSize: 16 }}>Date Range <span style={{ color: "var(--text-muted)", fontSize: 13, fontWeight: 400 }}>Optional Â· filters the collection and payment list</span></h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 320px))", gap: 14, alignItems: "end" }}>
        <FormField label={<span>From Date <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>}><Input type="date" style={{ height: 40 }} disabled={!groupTwoReady} value={groupTwo.fromDate} max={groupTwo.toDate || undefined} onChange={(event) => setGroupTwo((old) => ({ ...old, fromDate: event.target.value }))} /></FormField>
        <FormField label={<span>To Date <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>}><Input type="date" style={{ height: 40 }} disabled={!groupTwoReady} value={groupTwo.toDate} min={groupTwo.fromDate || undefined} onChange={(event) => setGroupTwo((old) => ({ ...old, toDate: event.target.value }))} /></FormField>
        <Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!groupTwoReady} style={{ width: "fit-content", minWidth: 112, height: 40 }}>Search</Button>
      </div>
      {error && <div role="alert" style={{ marginTop: 10, color: "#9f2d26" }}>{error}</div>}
      {groupOne.academicYearId && groupOne.classId && !groupTwoReady && <p style={{ margin: "10px 0 0", fontSize: 13, color: "var(--text-muted)" }}>Search Academic Year and Class first to enable date filters.</p>}
    </form>
    {!report ? <section className="ps-card" style={{ padding: 24, color: "var(--text-muted)" }}>Select an Academic Year and Class, then search to load the Daily Fees Report.</section> : <>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 16 }}>
        {[ ["Total Fee Assigned", report.summary.totalFeeAssigned], ["Total Amount Collected", report.summary.totalAmountCollected], ["Total Outstanding", report.summary.totalOutstanding], ["Total Successful Transactions", report.summary.totalSuccessfulTransactions], ["Pending Payment Amount", report.summary.pendingPaymentAmount] ].map(([label, value]) => <article className="ps-card" key={label} style={{ padding: 16 }}><div style={{ color: "var(--text-muted)", fontSize: 13 }}>{label}</div><strong style={{ display: "block", fontSize: 21, marginTop: 7 }}>{label === "Total Successful Transactions" ? value : money(value)}</strong></article>)}
      </section>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14, marginBottom: 16 }}>
        <ReportBreakdown title="Class-wise Fee Collection" rows={report.breakdowns.classWise} columns={[{ key: "className", label: "Class" }, { key: "feeAssigned", label: "Fee Assigned", align: "right", render: (row) => money(row.feeAssigned) }, { key: "collected", label: "Collected", align: "right", render: (row) => money(row.collected) }, { key: "outstanding", label: "Outstanding", align: "right", render: (row) => money(row.outstanding) }]} />
        <ReportBreakdown title="Fee Head-wise Collection" rows={report.breakdowns.feeHeadWise} columns={amountColumns("feeHead")} />
        <ReportBreakdown title="Payment Mode-wise Collection" rows={report.breakdowns.paymentModeWise} columns={amountColumns("paymentMode")} />
        <ReportBreakdown title="Daily Collection" rows={report.breakdowns.daily} columns={amountColumns("date")} />
        <ReportBreakdown title="Monthly Collection" rows={report.breakdowns.monthly} columns={amountColumns("month")} />
      </div>
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><div><h2 style={{ margin: 0, fontSize: 17 }}>Student Payment List</h2><p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 13 }}>{rows.length} successful receipt{rows.length === 1 ? "" : "s"} Â· total fee assigned repeats per student and is not summed</p></div><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Button size="sm" variant="secondary" icon={<FileSpreadsheet size={14} />} onClick={downloadExcel}>Excel</Button><Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={openPrintView}>PDF</Button><Button size="sm" variant="primary" icon={<Printer size={14} />} onClick={openPrintView}>Print</Button></div></div>
        <DataTable columns={tableColumns} rows={visibleRows} emptyTitle="No successful receipts found" emptyDescription="No successful or cleared payments match the selected year, class and dates." />
        <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", fontWeight: 700 }}>Total Payment Amount: <span style={{ marginLeft: 12 }}>{money(report.summary.totalAmountCollected)}</span></div>
        <div style={{ padding: "0 18px 16px" }}><Pagination page={page} pageSize={pageSize} total={rows.length} onPageChange={setPage} /></div>
      </section>
      {error && <div role="alert" style={{ marginTop: 10, color: "#9f2d26" }}>{error}</div>}
    </>}
  </>;
}
