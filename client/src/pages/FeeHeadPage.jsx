import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Eye, Pencil, Plus, RefreshCw, Search, Upload } from "lucide-react";
import { Button, DataTable, FormField, Input, Pagination, Select, SideDrawer, StatusBadge, Textarea, ToastNotification, useDialog } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

const emptyForm = { name: "", code: "", description: "", defaultAmount: "", isActive: true };

export default function FeeHeadPage() {
  const { confirm } = useDialog();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mode, setMode] = useState("create");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const importFileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ search, status, page: String(page), pageSize: "10" });
      const result = await request(`/api/fee-heads?${query}`);
      setRows(result.items || []);
      setTotal(result.total || 0);
    } catch (error) {
      setToastTone("error"); setToast(error.message);
    } finally { setLoading(false); }
  }, [search, status, page]);

  useEffect(() => { load(); }, [load]);

  const showForm = (row = null) => {
    setMode(row ? "edit" : "create");
    setSelected(row);
    setForm(row ? { name: row.name, code: row.code, description: row.description || "", defaultAmount: row.defaultAmount ?? "", isActive: row.isActive } : emptyForm);
    setErrors({}); setDrawerOpen(true);
  };

  const showDetails = async (row) => {
    try {
      const details = await request(`/api/fee-heads/${row.id}`);
      setMode("view"); setSelected(details); setDrawerOpen(true);
    } catch (error) { setToastTone("error"); setToast(error.message); }
  };

  const save = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Fee Head Name is required.";
    if (!form.code.trim()) nextErrors.code = "Fee Head Code is required.";
    if (form.defaultAmount !== "" && (!Number.isFinite(Number(form.defaultAmount)) || Number(form.defaultAmount) < 0)) nextErrors.defaultAmount = "Enter zero or a positive amount.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const body = { name: form.name.trim(), code: form.code.trim(), description: form.description.trim() || null, defaultAmount: form.defaultAmount === "" ? null : Number(form.defaultAmount), isActive: Boolean(form.isActive) };
    setSaving(true);
    try {
      if (mode === "edit") await request(`/api/fee-heads/${selected.id}`, { method: "PATCH", body: JSON.stringify(body) });
      else await request("/api/fee-heads", { method: "POST", body: JSON.stringify(body) });
      setDrawerOpen(false); setToastTone("success"); setToast(mode === "edit" ? "Fee Head updated." : "Fee Head added.");
      await load();
    } catch (error) {
      if (error.details?.length) {
        const mapped = Object.fromEntries(error.details.map((item) => [item.path, item.message]));
        setErrors(mapped);
      }
      setToastTone("error"); setToast(error.message);
    } finally { setSaving(false); }
  };

  const changeStatus = async (row) => {
    const nextStatus = !row.isActive;
    if (!nextStatus && !(await confirm({ title: "Deactivate Fee Head?", message: `${row.name} will no longer be available for new fee structures. Existing records retain this Fee Head.`, confirmLabel: "Deactivate", tone: "danger" }))) return;
    try {
      await request(`/api/fee-heads/${row.id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: nextStatus }) });
      setToastTone("success"); setToast(nextStatus ? "Fee Head activated." : "Fee Head deactivated."); await load();
    } catch (error) { setToastTone("error"); setToast(error.message); }
  };

  const importFeeHeadBackup = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (!Array.isArray(backup.feeHeads)) throw new Error("This JSON file does not contain a Fee Head export.");
      const result = await request("/api/master-data/import", { method: "POST", body: JSON.stringify({ feeHeads: backup.feeHeads }) });
      setToastTone(result.conflicts?.length ? "error" : "success");
      setToast(`${result.feeHeadsCreated} Fee Head(s) imported. ${result.preserved?.length || 0} existing records preserved.${result.conflicts?.length ? ` ${result.conflicts.length} conflict(s) need review.` : ""}`);
      await load();
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not read the Fee Head export file."); }
  };

  const exportFeeHeadBackup = async () => {
    try {
      const backup = await request("/api/master-data/export");
      const blob = new Blob([JSON.stringify({ exportedAt: backup.exportedAt, feeHeads: backup.feeHeads }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = "powerstudent-fee-heads.json"; link.click();
      URL.revokeObjectURL(url);
    } catch (error) { setToastTone("error"); setToast(error.message); }
  };

  const columns = useMemo(() => [
    { key: "number", label: "Sr. No.", render: (row) => row.serial },
    { key: "name", label: "Fee Head Name", render: (row) => <strong>{row.name}</strong> },
    { key: "code", label: "Fee Head Code" },
    { key: "description", label: "Description", render: (row) => row.description || "—" },
    { key: "defaultAmount", label: "Default Amount", align: "right", render: (row) => row.defaultAmount == null ? "—" : money(row.defaultAmount) },
    { key: "status", label: "Status", render: (row) => <StatusBadge status={row.isActive ? "Active" : "Inactive"} /> },
    { key: "createdAt", label: "Created Date", render: (row) => new Date(row.createdAt).toLocaleDateString("en-IN") },
    { key: "actions", label: "Action", render: (row) => <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
      <Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={(event) => { event.stopPropagation(); showDetails(row); }}>View</Button>
      <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={(event) => { event.stopPropagation(); showForm(row); }}>Edit</Button>
      <Button size="sm" variant="ghost" onClick={(event) => { event.stopPropagation(); changeStatus(row); }}>{row.isActive ? "Deactivate" : "Activate"}</Button>
    </div> },
  ], []);

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}>
      <div><h1>Fee Head Master</h1><p>Manage school fee categories and their reference amounts.</p></div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input ref={importFileRef} type="file" accept="application/json,.json" onChange={importFeeHeadBackup} style={{ display: "none" }} />
        <Button variant="secondary" icon={<Upload size={15} />} onClick={() => importFileRef.current?.click()}>Import Fee Head backup</Button>
        <Button variant="secondary" icon={<Download size={15} />} onClick={exportFeeHeadBackup}>Export Fee Heads</Button>
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => showForm()}>Add Fee Head</Button>
      </div>
    </div>
    <section className="ps-card" style={{ padding: 18, marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 420 }}>
          <Search size={15} style={{ position: "absolute", left: 11, top: 12, color: "var(--text-muted)" }} />
          <Input aria-label="Search Fee Head name or code" style={{ paddingLeft: 34 }} placeholder="Search by Fee Head name or code" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <Select aria-label="Filter Fee Head status" style={{ minWidth: 150 }} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
        </Select>
        <Button variant="secondary" icon={<RefreshCw size={14} />} onClick={() => { setSearch(""); setStatus("ALL"); setPage(1); }}>Reset</Button>
      </div>
    </section>
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <DataTable columns={columns} rows={rows.map((row, index) => ({ ...row, serial: (page - 1) * 10 + index + 1 }))} loading={loading} emptyTitle="No Fee Heads found" emptyDescription="Add a Fee Head to start managing your school fee categories." />
      <div style={{ padding: "0 16px 14px" }}><Pagination page={page} pageSize={10} total={total} onPageChange={setPage} /></div>
    </section>
    <SideDrawer open={drawerOpen} title={mode === "view" ? "Fee Head Details" : mode === "edit" ? "Edit Fee Head" : "Add Fee Head"} subtitle={mode === "view" ? selected?.code : "Fee Head Master"} onClose={() => setDrawerOpen(false)} footer={mode === "view" ? <Button onClick={() => showForm(selected)}>Edit Fee Head</Button> : <div style={{ display: "flex", justifyContent: "flex-end", gap: 9 }}><Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>{mode === "edit" ? "Save Changes" : "Save Fee Head"}</Button></div>}>
      {mode === "view" && selected ? <div style={{ display: "grid", gap: 14 }}>
        {[ ["Fee Head Name", selected.name], ["Fee Head Code", selected.code], ["Description", selected.description || "—"], ["Default Amount", selected.defaultAmount == null ? "—" : money(selected.defaultAmount)], ["Status", selected.isActive ? "Active" : "Inactive"], ["Created By", selected.createdBy?.username || "—"], ["Created Date", new Date(selected.createdAt).toLocaleString("en-IN")], ["Updated By", selected.updatedBy?.username || "—"], ["Updated Date", selected.updatedBy ? new Date(selected.updatedAt).toLocaleString("en-IN") : "—"] ].map(([label, value]) => <div key={label}><div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 3 }}>{label}</div><div style={{ fontWeight: 600 }}>{value}</div></div>)}
      </div> : <form onSubmit={save} style={{ display: "grid", gap: 15 }}>
      <FormField label="Fee Head Name" required error={errors.name} hint="Saved in uppercase."><Input autoFocus maxLength={120} value={form.name} invalid={Boolean(errors.name)} onChange={(event) => setForm({ ...form, name: event.target.value.toUpperCase() })} placeholder="e.g. TUITION FEE" /></FormField>
        <FormField label="Fee Head Code" required error={errors.code} hint={mode === "edit" ? "Code is locked after creation." : "Unique within your school. Saved in uppercase."}><Input maxLength={30} value={form.code} disabled={mode === "edit"} invalid={Boolean(errors.code)} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="e.g. TUIT" /></FormField>
        <FormField label="Description"><Textarea maxLength={4000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Optional details" /></FormField>
        <FormField label="Default Amount" error={errors.defaultAmount} hint="Optional reference amount; this does not assign a fee to a student."><Input type="number" min="0" step="0.01" value={form.defaultAmount} invalid={Boolean(errors.defaultAmount)} onChange={(event) => setForm({ ...form, defaultAmount: event.target.value })} placeholder="0.00" /></FormField>
        <FormField label="Status"><Select value={form.isActive ? "true" : "false"} onChange={(event) => setForm({ ...form, isActive: event.target.value === "true" })}><option value="true">Active</option><option value="false">Inactive</option></Select></FormField>
      </form>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
