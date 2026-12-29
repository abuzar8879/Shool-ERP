import React, { useEffect, useState } from "react";
import { Download, Eye, Printer, Search } from "lucide-react";
import { Button, DataTable, FormField, Input, Pagination, Select, StatusBadge } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

const tone = (status) => status === "SUCCESS" ? "paid" : status === "PENDING" ? "pending" : "rejected";

export default function FeeReceiptManagementPage({ years = [], classes = [] }) {
  const emptyFilters = { academicYearId: "", classId: "", studentName: "", admissionNo: "" };
  const [filters, setFilters] = useState(emptyFilters);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const pageSize = 10;

  async function load(nextPage = page, event) {
    event?.preventDefault();
    if (!filters.academicYearId || !filters.classId) {
      setError("Select an Academic Year and Class before searching.");
      return;
    }
    setLoading(true); setError(""); setSearched(true);
    try {
      const params = new URLSearchParams({ page: String(nextPage), pageSize: String(pageSize) });
      for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
      const result = await request(`/api/fee-receipts?${params.toString()}`);
      setItems(result.items || []); setTotal(Number(result.total || 0)); setPage(nextPage);
    } catch (requestError) { setError(requestError.message); setItems([]); setTotal(0); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (searched) load(page); }, [page]);
  const visibleClasses = classes.filter((item) => !item.isArchived && (!filters.academicYearId || !item.academicYearId || item.academicYearId === filters.academicYearId));
  const columns = [
    { key: "receiptNumber", label: "Receipt Number", render: (row) => <strong>{row.receiptNumber}</strong> },
    { key: "receiptDate", label: "Receipt Date", render: (row) => row.receiptDate ? new Date(`${row.receiptDate}T00:00:00`).toLocaleDateString("en-IN") : new Date(row.createdAt).toLocaleDateString("en-IN") },
    { key: "studentName", label: "Student Name" },
    { key: "admissionNo", label: "Admission Number" },
    { key: "className", label: "Class" },
    { key: "paymentModeLabel", label: "Payment Mode" },
    { key: "amount", label: "Amount", align: "right", render: (row) => money(row.amount) },
    { key: "status", label: "Status", render: (row) => <StatusBadge tone={tone(row.status)}>{row.statusLabel}</StatusBadge> },
    { key: "actions", label: "Actions", align: "right", render: (row) => <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}><Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={() => window.open(`/fee-receipts/${encodeURIComponent(row.id)}`, "_blank", "noopener,noreferrer")}>View</Button><Button size="sm" variant="ghost" icon={<Printer size={14} />} onClick={() => window.open(`/fee-receipts/${encodeURIComponent(row.id)}?print=1`, "_blank", "noopener,noreferrer")}>Print</Button><a className="ps-btn ps-btn-ghost ps-btn-sm" href={`/api/fee-receipts/${encodeURIComponent(row.id)}/pdf`} download><Download size={14} />Download</a></div> },
  ];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Students Fees Receipts</h1><p>Search, view, print, or download saved fee receipts.</p></div></div>
    <form className="ps-card" onSubmit={(event) => load(1, event)} style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 13, alignItems: "end" }}>
        <FormField label="Academic Year" required><Select required value={filters.academicYearId} onChange={(event) => setFilters((old) => ({ ...old, academicYearId: event.target.value, classId: "" }))}><option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</Select></FormField>
        <FormField label="Class" required><Select required value={filters.classId} disabled={!filters.academicYearId} onChange={(event) => setFilters((old) => ({ ...old, classId: event.target.value }))}><option value="">Select Class</option>{visibleClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormField>
        <FormField label={<span>Student Name <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>}><Input value={filters.studentName} onChange={(event) => setFilters((old) => ({ ...old, studentName: event.target.value }))} /></FormField>
        <FormField label={<span>Admission Number <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>}><Input value={filters.admissionNo} onChange={(event) => setFilters((old) => ({ ...old, admissionNo: event.target.value }))} /></FormField>
        <div style={{ display: "flex", gap: 8 }}><Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!filters.academicYearId || !filters.classId}>Search</Button><Button type="button" onClick={() => { setFilters(emptyFilters); setItems([]); setTotal(0); setSearched(false); setError(""); }}>Reset</Button></div>
      </div>
      {error && <div role="alert" style={{ marginTop: 10, color: "#9f2d26" }}>{error}</div>}
    </form>
    {searched ? <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}><div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)" }}><h2 style={{ margin: 0, fontSize: 17 }}>Students Fees Receipts</h2><p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 13 }}>{total} matching receipt{total === 1 ? "" : "s"}</p></div><DataTable columns={columns} rows={items} loading={loading} emptyTitle="No fee receipts found" emptyDescription="Try adjusting the receipt filters." /><div style={{ padding: "0 18px 16px" }}><Pagination page={page} pageSize={pageSize} total={total} onPageChange={load} /></div></section> : <section className="ps-card" style={{ padding: 24, color: "var(--text-muted)" }}>Select an Academic Year and Class, then Search to load fee receipts.</section>}
  </>;
}
