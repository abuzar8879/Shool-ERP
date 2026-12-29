import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Ban, Check, Eye, Pencil, Plus, RefreshCw, Search, Send, X } from "lucide-react";
import { Button, DataTable, DatePicker, FormField, Input, Pagination, Select, SideDrawer, StatusBadge, Textarea, ToastNotification, useDialog } from "../components/ui/index.js";
import { request } from "../utils/api.js";

const PAGE_SIZE = 10;
const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const emptyForm = () => ({ requisitionDate: today(), departmentId: "", requiredDate: today(), purpose: "", academicYearId: "", remarks: "", items: [{ itemId: "", quantity: "", note: "" }] });
const STATUS_OPTIONS = ["ALL", "DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"];
const dateLabel = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN") : "—";
const errorFields = (error) => Object.fromEntries((error.details || []).map((entry) => [entry.path, entry.message]));

export default function PurchaseRequisitionPage() {
  const { confirm } = useDialog();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ fromDate: "", toDate: "", departmentId: "ALL", status: "ALL", requisitionNumber: "" });
  const [options, setOptions] = useState({ departments: [], items: [], academicYears: [], requestedBy: null });
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mode, setMode] = useState("create");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const loadOptions = useCallback(async () => {
    try { setOptions(await request("/api/inventory/requisitions/options")); }
    catch (error) { setToastTone("error"); setToast(error.message || "Could not load requisition options."); }
  }, []);
  useEffect(() => { loadOptions(); }, [loadOptions]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), status: filters.status });
      if (filters.fromDate) query.set("fromDate", filters.fromDate);
      if (filters.toDate) query.set("toDate", filters.toDate);
      if (filters.departmentId !== "ALL") query.set("departmentId", filters.departmentId);
      if (filters.requisitionNumber.trim()) query.set("requisitionNumber", filters.requisitionNumber.trim());
      const result = await request(`/api/inventory/requisitions?${query}`);
      setRows(result.items || []); setTotal(result.total || 0);
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Purchase Requisitions."); }
    finally { setLoading(false); }
  }, [filters, page]);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setMode("create"); setSelected(null); setForm(emptyForm()); setErrors({}); setRejecting(false); setDrawerOpen(true);
  };
  const openEdit = async (row) => {
    try {
      const detail = await request(`/api/inventory/requisitions/${row.id}`);
      if (detail.status !== "DRAFT") return;
      setSelected(detail); setMode("edit"); setRejecting(false); setErrors({});
      setForm({
        requisitionDate: detail.requisitionDate, departmentId: detail.departmentId,
        requiredDate: detail.requiredDate, purpose: detail.purpose, academicYearId: detail.academicYearId || "",
        remarks: detail.remarks || "", items: (detail.items || []).map((item) => ({ itemId: item.itemId, quantity: String(item.quantity), note: item.note || "" })),
      });
      setDrawerOpen(true);
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not load requisition."); }
  };
  const openView = async (row, startReject = false) => {
    try {
      const detail = await request(`/api/inventory/requisitions/${row.id}`);
      setSelected(detail); setMode("view"); setRejecting(startReject); setRejectReason(""); setDrawerOpen(true);
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not load requisition."); }
  };

  const save = async (event, submit = false) => {
    event?.preventDefault();
    const nextErrors = {};
    if (!form.departmentId) nextErrors.departmentId = "Department is required.";
    if (!form.requiredDate) nextErrors.requiredDate = "Required Date is required.";
    if (!form.purpose.trim()) nextErrors.purpose = "Purpose is required.";
    if (!form.items.length) nextErrors.items = "Add at least one item.";
    const ids = form.items.map((item) => item.itemId).filter(Boolean);
    if (new Set(ids).size !== ids.length) nextErrors.items = "An item cannot be added more than once.";
    form.items.forEach((item, index) => {
      if (!item.itemId) nextErrors[`item-${index}`] = "Choose an item.";
      if (!Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0) nextErrors[`quantity-${index}`] = "Enter a quantity greater than zero.";
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSaving(true);
    const body = {
      requisitionDate: form.requisitionDate || today(), departmentId: form.departmentId, requiredDate: form.requiredDate,
      purpose: form.purpose.trim(), academicYearId: form.academicYearId || null, remarks: form.remarks.trim() || null,
      items: form.items.map((item) => ({ itemId: item.itemId, quantity: Number(item.quantity), note: item.note.trim() || null })),
      submit: mode === "create" && submit,
    };
    try {
      const result = await request(mode === "edit" ? `/api/inventory/requisitions/${selected.id}` : "/api/inventory/requisitions", {
        method: mode === "edit" ? "PATCH" : "POST", body: JSON.stringify(body),
      });
      if (mode === "edit" && submit) await request(`/api/inventory/requisitions/${selected.id}/submit`, { method: "POST", body: "{}" });
      setDrawerOpen(false); setToastTone("success");
      setToast(submit ? `Purchase Requisition ${result.requisitionNumber} saved and submitted.` : `Purchase Requisition ${result.requisitionNumber} saved as Draft.`);
      await load();
    } catch (error) {
      setErrors(errorFields(error)); setToastTone("error"); setToast(error.message || "Could not save requisition.");
    } finally { setSaving(false); }
  };

  const act = async (row, action) => {
    const prompts = {
      submit: { title: "Submit requisition?", message: "A submitted requisition can no longer be edited.", confirmLabel: "Submit" },
      approve: { title: "Approve requisition?", message: "Confirm approval of this requisition.", confirmLabel: "Approve" },
      cancel: { title: "Cancel requisition?", message: "This requisition will be marked Cancelled.", confirmLabel: "Cancel Requisition", tone: "danger" },
    };
    if (prompts[action] && !(await confirm(prompts[action]))) return;
    try {
      const result = await request(`/api/inventory/requisitions/${row.id}/${action}`, { method: "POST", body: "{}" });
      setToastTone("success"); setToast(`Requisition ${result.requisitionNumber}: ${result.status.toLowerCase()}.`);
      if (drawerOpen) setDrawerOpen(false);
      await load();
    } catch (error) { setToastTone("error"); setToast(error.message || `Could not ${action} requisition.`); }
  };

  const reject = async () => {
    if (!rejectReason.trim()) { setErrors({ rejectionReason: "Rejection reason is required." }); return; }
    setSaving(true);
    try {
      const result = await request(`/api/inventory/requisitions/${selected.id}/reject`, { method: "POST", body: JSON.stringify({ reason: rejectReason.trim() }) });
      setDrawerOpen(false); setToastTone("success"); setToast(`Requisition ${result.requisitionNumber} rejected.`); await load();
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not reject requisition."); }
    finally { setSaving(false); }
  };

  const columns = useMemo(() => [
    { key: "requisitionNumber", label: "Requisition No", render: (row) => <strong>{row.requisitionNumber}</strong> },
    { key: "requisitionDate", label: "Date", render: (row) => dateLabel(row.requisitionDate) },
    { key: "department", label: "Department", render: (row) => row.department?.name || "—" },
    { key: "requestedBy", label: "Requested By", render: (row) => row.requestedBy?.username || "—" },
    { key: "requiredDate", label: "Required Date", render: (row) => dateLabel(row.requiredDate) },
    { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.status === "SUBMITTED" ? "blue" : row.status.toLowerCase()}>{row.status}</StatusBadge> },
    { key: "actions", label: "Actions", render: (row) => <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      <Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={(event) => { event.stopPropagation(); openView(row); }}>View</Button>
      {row.status === "DRAFT" && <>
        <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={(event) => { event.stopPropagation(); openEdit(row); }}>Edit</Button>
        <Button size="sm" variant="ghost" icon={<Send size={14} />} onClick={(event) => { event.stopPropagation(); act(row, "submit"); }}>Submit</Button>
      </>}
      {row.status === "SUBMITTED" && <>
        {row.canReview && <Button size="sm" variant="ghost" icon={<Check size={14} />} onClick={(event) => { event.stopPropagation(); act(row, "approve"); }}>Approve</Button>}
        {row.canReview && <Button size="sm" variant="ghost" icon={<X size={14} />} onClick={(event) => { event.stopPropagation(); openView(row, true); }}>Reject</Button>}
      </>}
      {["DRAFT", "SUBMITTED"].includes(row.status) && <Button size="sm" variant="ghost" icon={<Ban size={14} />} onClick={(event) => { event.stopPropagation(); act(row, "cancel"); }}>Cancel</Button>}
    </div> },
  ], [confirm, load]);

  const selectedItemIds = form.items.map((row) => row.itemId).filter(Boolean);
  const title = mode === "create" ? "New Purchase Requisition" : mode === "edit" ? "Edit Draft Requisition" : "Purchase Requisition Details";

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}>
      <div><h1>Purchase Requisition</h1><p>Request school inventory items for a department.</p></div>
      <Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>New Requisition</Button>
    </div>
    <section className="ps-card" style={{ padding: 16, marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
        <DatePicker aria-label="From Date" style={{ width: 148, height: 42 }} value={filters.fromDate} onChange={(event) => setFilters({ ...filters, fromDate: event.target.value })} />
        <DatePicker aria-label="To Date" style={{ width: 148, height: 42 }} value={filters.toDate} onChange={(event) => setFilters({ ...filters, toDate: event.target.value })} />
        <Select aria-label="Filter by Department" style={{ width: 175, height: 42 }} value={filters.departmentId} onChange={(event) => setFilters({ ...filters, departmentId: event.target.value })}>
          <option value="ALL">All Departments</option>{options.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
        </Select>
        <Select aria-label="Filter by Status" style={{ width: 145, height: 42 }} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>
          {STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status === "ALL" ? "All Statuses" : status[0] + status.slice(1).toLowerCase()}</option>)}
        </Select>
        <Input aria-label="Filter by Requisition Number" style={{ width: 180, height: 42 }} placeholder="Requisition No." value={filters.requisitionNumber} onChange={(event) => setFilters({ ...filters, requisitionNumber: event.target.value })} />
        <Button variant="primary" style={{ height: 42, minWidth: 98 }} icon={<Search size={14} />} onClick={() => { setPage(1); load(); }}>Search</Button>
        <Button variant="secondary" style={{ height: 42, minWidth: 92 }} icon={<RefreshCw size={14} />} onClick={() => { setFilters({ fromDate: "", toDate: "", departmentId: "ALL", status: "ALL", requisitionNumber: "" }); setPage(1); }}>Reset</Button>
      </div>
    </section>
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <DataTable columns={columns} rows={rows} loading={loading} emptyTitle="No Purchase Requisitions found" emptyDescription="Create a requisition to request inventory items." />
      <div style={{ padding: "0 16px 14px" }}><Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} /></div>
    </section>
    <SideDrawer open={drawerOpen} title={title} subtitle={selected?.requisitionNumber || (mode === "create" ? "Requisition number is assigned when saved." : "")} onClose={() => setDrawerOpen(false)} footer={mode === "view" ? <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
      {selected?.status === "DRAFT" && <Button variant="secondary" icon={<Pencil size={14} />} onClick={() => openEdit(selected)}>Edit Draft</Button>}
      {selected?.status === "DRAFT" && <Button variant="secondary" icon={<Send size={14} />} onClick={() => act(selected, "submit")}>Submit</Button>}
      {selected?.status === "SUBMITTED" && selected?.canReview && <>
        <Button variant="danger" icon={<X size={14} />} onClick={() => setRejecting(true)}>Reject</Button>
        <Button variant="primary" icon={<Check size={14} />} onClick={() => act(selected, "approve")}>Approve</Button>
      </>}
      {selected && ["DRAFT", "SUBMITTED"].includes(selected.status) && <Button variant="secondary" icon={<Ban size={14} />} onClick={() => act(selected, "cancel")}>Cancel</Button>}
    </div> : <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
      <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Close</Button>
      <Button variant="secondary" loading={saving} onClick={(event) => save(event, false)}>Save Draft</Button>
      <Button variant="primary" loading={saving} icon={<Send size={14} />} onClick={(event) => save(event, true)}>Save & Submit</Button>
    </div>}>
      {mode === "view" && selected ? <div style={{ display: "grid", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          {[
            ["Date", dateLabel(selected.requisitionDate)], ["Department", selected.department?.name], ["Requested By", selected.requestedBy?.username],
            ["Required Date", dateLabel(selected.requiredDate)], ["Academic Year", selected.academicYear?.name], ["Status", selected.status],
            ["Purpose", selected.purpose], ["Remarks", selected.remarks], ["Submitted By", selected.submittedBy?.username],
            ["Submitted At", selected.submittedAt ? new Date(selected.submittedAt).toLocaleString("en-IN") : "—"],
            ["Approved By", selected.approvedBy?.username], ["Approved At", selected.approvedAt ? new Date(selected.approvedAt).toLocaleString("en-IN") : "—"],
            ["Rejected By", selected.rejectedBy?.username], ["Rejected At", selected.rejectedAt ? new Date(selected.rejectedAt).toLocaleString("en-IN") : "—"],
            ["Rejection Reason", selected.rejectionReason], ["Cancelled By", selected.cancelledBy?.username],
            ["Cancelled At", selected.cancelledAt ? new Date(selected.cancelledAt).toLocaleString("en-IN") : "—"],
          ].map(([label, value]) => <div key={label}><div style={{ color: "var(--text-muted)", fontSize: 12 }}>{label}</div><div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{value || "—"}</div></div>)}
        </div>
        <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 10 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 450 }}>
            <thead><tr>{["Item", "Unit", "Quantity", "Note"].map((label) => <th key={label} style={{ textAlign: "left", padding: 10, background: "var(--table-header)" }}>{label}</th>)}</tr></thead>
            <tbody>{(selected.items || []).map((item) => <tr key={item.id}><td style={{ padding: 10 }}>{item.itemNameSnapshot} ({item.itemCodeSnapshot})</td><td style={{ padding: 10 }}>{item.unitNameSnapshot} ({item.unitCodeSnapshot})</td><td style={{ padding: 10 }}>{item.quantity}</td><td style={{ padding: 10 }}>{item.note || "—"}</td></tr>)}</tbody>
          </table>
        </div>
        {rejecting && <div style={{ padding: 12, border: "1px solid var(--border)", borderRadius: 10 }}>
          <FormField label="Rejection Reason" required error={errors.rejectionReason}><Textarea value={rejectReason} invalid={Boolean(errors.rejectionReason)} onChange={(event) => setRejectReason(event.target.value)} /></FormField>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}><Button variant="secondary" onClick={() => setRejecting(false)}>Back</Button><Button variant="danger" loading={saving} onClick={reject}>Confirm Reject</Button></div>
        </div>}
      </div> : <form onSubmit={save} style={{ display: "grid", gap: 15 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          <FormField label="Requisition Date"><DatePicker value={form.requisitionDate} onChange={(event) => setForm({ ...form, requisitionDate: event.target.value })} /></FormField>
          <FormField label="Department" required error={errors.departmentId}><Select value={form.departmentId} invalid={Boolean(errors.departmentId)} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}><option value="">Select Department</option>{options.departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}{selected?.department && !options.departments.some((department) => department.id === selected.department.id) && <option value={selected.department.id}>{selected.department.name} (Inactive · existing)</option>}</Select></FormField>
          <FormField label="Required Date" required error={errors.requiredDate}><DatePicker value={form.requiredDate} onChange={(event) => setForm({ ...form, requiredDate: event.target.value })} /></FormField>
          <FormField label="Academic Year"><Select value={form.academicYearId} onChange={(event) => setForm({ ...form, academicYearId: event.target.value })}><option value="">Optional</option>{options.academicYears.map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</Select></FormField>
        </div>
        <FormField label="Purpose" required error={errors.purpose}><Textarea value={form.purpose} maxLength={4000} invalid={Boolean(errors.purpose)} onChange={(event) => setForm({ ...form, purpose: event.target.value })} /></FormField>
        <FormField label="Remarks"><Textarea value={form.remarks} maxLength={4000} onChange={(event) => setForm({ ...form, remarks: event.target.value })} /></FormField>
        <section style={{ display: "grid", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15, color: "var(--heading)" }}>Requested Items</h3>
            <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => setForm({ ...form, items: [...form.items, { itemId: "", quantity: "", note: "" }] })}>Add Item</Button>
          </div>
          {errors.items && <div style={{ color: "var(--red-700)", fontSize: 13 }}>{errors.items}</div>}
          {form.items.map((row, index) => {
            const item = options.items.find((option) => option.id === row.itemId);
            const oldSnapshot = selected?.items?.find((option) => option.itemId === row.itemId);
            return <div key={index} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 8, padding: 10, border: "1px solid var(--border)", borderRadius: 10 }}>
              <FormField label="Item" required error={errors[`item-${index}`]}>
                <Select value={row.itemId} invalid={Boolean(errors[`item-${index}`])} onChange={(event) => setForm({ ...form, items: form.items.map((itemRow, rowIndex) => rowIndex === index ? { ...itemRow, itemId: event.target.value } : itemRow) })}>
                  <option value="">Select active item</option>
                  {options.items.map((option) => <option key={option.id} value={option.id} disabled={selectedItemIds.includes(option.id) && option.id !== row.itemId}>{option.name} ({option.code})</option>)}
                  {oldSnapshot && !item && <option value={oldSnapshot.itemId}>{oldSnapshot.itemNameSnapshot} ({oldSnapshot.itemCodeSnapshot}) · existing</option>}
                </Select>
              </FormField>
              <FormField label="Unit"><Input value={item ? `${item.unitName} (${item.unitCode})` : oldSnapshot ? `${oldSnapshot.unitNameSnapshot} (${oldSnapshot.unitCodeSnapshot})` : ""} disabled /></FormField>
              <FormField label="Quantity" required error={errors[`quantity-${index}`]}><Input type="number" min="0.001" step="0.001" value={row.quantity} invalid={Boolean(errors[`quantity-${index}`])} onChange={(event) => setForm({ ...form, items: form.items.map((itemRow, rowIndex) => rowIndex === index ? { ...itemRow, quantity: event.target.value } : itemRow) })} /></FormField>
              <FormField label="Note"><Input value={row.note} maxLength={1000} onChange={(event) => setForm({ ...form, items: form.items.map((itemRow, rowIndex) => rowIndex === index ? { ...itemRow, note: event.target.value } : itemRow) })} /></FormField>
              <div style={{ display: "flex", alignItems: "end" }}><Button size="sm" variant="ghost" disabled={form.items.length < 2} icon={<X size={14} />} onClick={() => setForm({ ...form, items: form.items.filter((_item, rowIndex) => rowIndex !== index) })}>Remove</Button></div>
            </div>;
          })}
        </section>
      </form>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
