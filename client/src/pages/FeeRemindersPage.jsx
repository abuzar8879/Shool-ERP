import React, { useState } from "react";
import { BellRing, History, Search, Send } from "lucide-react";
import { Button, DataTable, FormField, Input, Pagination, Select, StatusBadge, ToastNotification } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

function dateTime(value) {
  return value ? new Date(value).toLocaleString("en-IN") : "Never";
}

function Modal({ title, subtitle, onClose, children }) {
  return <div role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15, 23, 42, .5)", display: "grid", placeItems: "center", padding: 16 }}>
    <section role="dialog" aria-modal="true" aria-label={title} className="ps-card" style={{ width: "min(680px, 100%)", maxHeight: "90vh", overflowY: "auto", padding: 20, background: "var(--surface, #fff)" }}>
      <header style={{ marginBottom: 16 }}><h2 style={{ margin: 0, fontSize: 19 }}>{title}</h2>{subtitle && <p style={{ margin: "5px 0 0", color: "var(--text-muted)" }}>{subtitle}</p>}</header>
      {children}
    </section>
  </div>;
}

function ReminderPreview({ rows, onCancel, onConfirm, sending, error }) {
  return <div style={{ display: "grid", gap: 14 }}>
    <p style={{ margin: 0, color: "var(--text-muted)" }}>Review the demo reminder{rows.length === 1 ? "" : "s"}. No SMS will be sent.</p>
    <div style={{ display: "grid", gap: 10, maxHeight: "55vh", overflowY: "auto" }}>
      {rows.map((row) => <article key={row.id} style={{ border: "1px solid var(--border)", borderRadius: 9, padding: 13 }}>
        <strong>{row.studentName} · {row.admissionNo}</strong>
        <div style={{ margin: "6px 0", color: "var(--text-muted)" }}>Pending balance: {money(row.pendingBalance)}</div>
        <p style={{ margin: 0, whiteSpace: "pre-wrap", lineHeight: 1.55 }}>{row.reminderMessage}</p>
      </article>)}
    </div>
    {error && <div role="alert" style={{ color: "#9f2d26" }}>{error}</div>}
    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
      <Button onClick={onCancel} disabled={sending}>Cancel</Button>
      <Button variant="primary" icon={<Send size={15} />} loading={sending} onClick={onConfirm}>Confirm Send Reminder</Button>
    </div>
  </div>;
}

export default function FeeRemindersPage({ years = [], classes = [] }) {
  const initialFilters = { academicYearId: "", classId: "", studentName: "", admissionNo: "" };
  const [filters, setFilters] = useState(initialFilters);
  const [rows, setRows] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const [selectedIds, setSelectedIds] = useState([]);
  const [previewRows, setPreviewRows] = useState(null);
  const [requestKey, setRequestKey] = useState("");
  const [historyStudent, setHistoryStudent] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const visibleClasses = classes.filter((item) => !item.isArchived && (!item.academicYearId || item.academicYearId === filters.academicYearId));
  const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);

  async function search(event) {
    event?.preventDefault();
    if (!filters.academicYearId || !filters.classId) {
      setError("Select an Academic Year and Class before searching.");
      return;
    }
    setLoading(true); setError(""); setSelectedIds([]);
    try {
      const params = new URLSearchParams({ academicYearId: filters.academicYearId, classId: filters.classId });
      if (filters.studentName.trim()) params.set("studentName", filters.studentName.trim());
      if (filters.admissionNo.trim()) params.set("admissionNo", filters.admissionNo.trim());
      setRows(await request(`/api/fee-reminders?${params.toString()}`));
      setSearched(true); setPage(1);
    } catch (requestError) { setError(requestError.message); setRows([]); setSearched(true); }
    finally { setLoading(false); }
  }

  function openPreview(selectedRows) {
    if (!selectedRows.length) return;
    setError("");
    setRequestKey(globalThis.crypto?.randomUUID?.() || `reminder-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
    setPreviewRows(selectedRows);
  }

  async function confirmSend() {
    if (sending || !previewRows?.length) return;
    setSending(true); setError("");
    try {
      const result = await request("/api/fee-reminders", {
        method: "POST",
        body: JSON.stringify({
          assignmentIds: previewRows.map((row) => row.id),
          pendingAmounts: previewRows.map((row) => ({ assignmentId: row.id, amount: Number(row.pendingBalance) })),
          requestKey,
        }),
      });
      setToastTone("success");
      setToast(result.message || "Reminder marked as sent successfully (Demo – No SMS was sent).");
      setPreviewRows(null); setSelectedIds([]);
      await search();
    } catch (requestError) { setToastTone("error"); setError(requestError.message); }
    finally { setSending(false); }
  }

  async function openHistory(row) {
    setHistoryStudent(row); setHistoryRows([]); setHistoryLoading(true); setError("");
    try { setHistoryRows(await request(`/api/fee-reminders/${encodeURIComponent(row.id)}/history`)); }
    catch (requestError) { setError(requestError.message); }
    finally { setHistoryLoading(false); }
  }

  function togglePageSelection() {
    const pageIds = pageRows.map((row) => row.id);
    const alreadySelected = pageIds.every((id) => selectedIds.includes(id));
    setSelectedIds((current) => alreadySelected ? current.filter((id) => !pageIds.includes(id)) : [...new Set([...current, ...pageIds])]);
  }

  function toggleSelected(id) {
    setSelectedIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  const columns = [
    { key: "select", label: "Select", render: (row) => <input type="checkbox" aria-label={`Select ${row.studentName}`} checked={selectedIds.includes(row.id)} onChange={() => toggleSelected(row.id)} /> },
    { key: "studentName", label: "Student Name", render: (row) => <strong>{row.studentName}</strong> },
    { key: "admissionNo", label: "Admission Number" },
    { key: "className", label: "Class" },
    { key: "academicYear", label: "Academic Year" },
    { key: "paymentType", label: "Payment Type" },
    { key: "totalAmount", label: "Total Fee", align: "right", render: (row) => money(row.totalAmount) },
    { key: "paidAmount", label: "Paid Amount", align: "right", render: (row) => money(row.paidAmount) },
    { key: "pendingBalance", label: "Pending Balance", align: "right", render: (row) => <strong>{money(row.pendingBalance)}</strong> },
    { key: "lastReminderAt", label: "Last Reminder Date", render: (row) => dateTime(row.lastReminderAt) },
    { key: "actions", label: "Reminder Action", align: "right", render: (row) => <div style={{ display: "flex", justifyContent: "flex-end", gap: 5 }}><Button size="sm" variant="ghost" icon={<History size={14} />} onClick={() => openHistory(row)}>History</Button><Button size="sm" variant="soft" icon={<BellRing size={14} />} onClick={() => openPreview([row])}>Send Reminder</Button></div> },
  ];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Fee Reminders</h1><p>Review outstanding balances and record demo reminders. No SMS is sent.</p></div></div>
    <form className="ps-card" onSubmit={search} style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, alignItems: "end" }}>
        <FormField label="Academic Year" required><Select required value={filters.academicYearId} onChange={(event) => setFilters((old) => ({ ...old, academicYearId: event.target.value, classId: "" }))}><option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</Select></FormField>
        <FormField label="Class" required><Select required disabled={!filters.academicYearId} value={filters.classId} onChange={(event) => setFilters((old) => ({ ...old, classId: event.target.value }))}><option value="">Select Class</option>{visibleClasses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</Select></FormField>
        <FormField label={<span>Student Name <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>}><Input value={filters.studentName} onChange={(event) => setFilters((old) => ({ ...old, studentName: event.target.value }))} /></FormField>
        <FormField label={<span>Admission Number <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span></span>}><Input value={filters.admissionNo} onChange={(event) => setFilters((old) => ({ ...old, admissionNo: event.target.value }))} /></FormField>
        <div style={{ display: "flex", gap: 8 }}><Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading} disabled={!filters.academicYearId || !filters.classId}>Search</Button><Button type="button" onClick={() => { setFilters(initialFilters); setRows([]); setSearched(false); setSelectedIds([]); setError(""); }}>Reset</Button></div>
      </div>
      {error && !previewRows && !historyStudent && <div role="alert" style={{ marginTop: 10, color: "#9f2d26" }}>{error}</div>}
    </form>
    {searched ? <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><div><h2 style={{ margin: 0, fontSize: 17 }}>Students with Pending Fees</h2><p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 13 }}>{rows.length} student{rows.length === 1 ? "" : "s"} with an outstanding balance</p></div><div style={{ display: "flex", gap: 8 }}><Button size="sm" onClick={togglePageSelection}>{pageRows.length && pageRows.every((row) => selectedIds.includes(row.id)) ? "Clear Page Selection" : "Select Page"}</Button><Button size="sm" variant="primary" icon={<Send size={14} />} disabled={!selectedIds.length} onClick={() => openPreview(rows.filter((row) => selectedIds.includes(row.id)))}>Send Reminder ({selectedIds.length})</Button></div></div>
      {error && !previewRows && !historyStudent && <div role="alert" style={{ padding: "8px 18px", color: "#9f2d26" }}>{error}</div>}
      <DataTable columns={columns} rows={pageRows} loading={loading} emptyTitle="No students with pending fees" emptyDescription="Try another Academic Year, Class, Student Name, or Admission Number." />
      <div style={{ padding: "0 18px 16px" }}><Pagination page={page} pageSize={pageSize} total={rows.length} onPageChange={(nextPage) => { setPage(nextPage); setSelectedIds([]); }} /></div>
    </section> : <section className="ps-card" style={{ padding: 24, color: "var(--text-muted)" }}>Select an Academic Year and Class, then Search to load students with pending fees.</section>}
    {previewRows && <Modal title={previewRows.length === 1 ? "Review Fee Reminder" : `Review ${previewRows.length} Fee Reminders`} onClose={() => !sending && setPreviewRows(null)}><ReminderPreview rows={previewRows} onCancel={() => setPreviewRows(null)} onConfirm={confirmSend} sending={sending} error={error} /></Modal>}
    {historyStudent && <Modal title="Reminder History" subtitle={`${historyStudent.studentName} · ${historyStudent.admissionNo}`} onClose={() => setHistoryStudent(null)}><div style={{ display: "grid", gap: 10, maxHeight: "65vh", overflowY: "auto" }}>{historyLoading ? <p>Loading reminder history…</p> : historyRows.length ? historyRows.map((item) => <article key={item.id} style={{ border: "1px solid var(--border)", borderRadius: 9, padding: 13 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><strong>{dateTime(item.createdAt)}</strong><StatusBadge tone="neutral">{item.statusLabel}</StatusBadge></div><p style={{ margin: "8px 0" }}>{item.message}</p><div style={{ color: "var(--text-muted)", fontSize: 13 }}>Pending at reminder: {money(item.pendingAmount)} · Sent by {item.sentBy || "Unknown"}</div></article>) : <p style={{ color: "var(--text-muted)" }}>No reminders have been recorded for this student.</p>}</div>{error && <div role="alert" style={{ marginTop: 10, color: "#9f2d26" }}>{error}</div>}<div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}><Button onClick={() => setHistoryStudent(null)}>Close</Button></div></Modal>}
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
