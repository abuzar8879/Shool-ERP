import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { Button, DataTable, FormField, Input, Select, SideDrawer, StatusBadge, ToastNotification } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

const emptyForm = { academicYearId: "", classId: "", amount: "", applicableFrom: "", isActive: true };

export default function LateFeeSetupPage({ years: sourceYears = [], classes: sourceClasses = [] }) {
  const [yearFilter, setYearFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mode, setMode] = useState("create");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const years = useMemo(() => sourceYears.filter((item) => !item.isArchived), [sourceYears]);
  const classes = useMemo(() => sourceClasses.filter((item) => !item.isArchived && (!yearFilter || !item.academicYearId || item.academicYearId === yearFilter)), [sourceClasses, yearFilter]);
  const formClasses = useMemo(() => sourceClasses.filter((item) => !item.isArchived && (!form.academicYearId || !item.academicYearId || item.academicYearId === form.academicYearId)), [sourceClasses, form.academicYearId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (yearFilter) params.set("academicYearId", yearFilter);
      if (classFilter) params.set("classId", classFilter);
      const result = await request(`/api/late-fee-setups?${params}`);
      setRows(result.items || []);
    } catch (requestError) { setToastTone("error"); setToast(requestError.message); }
    finally { setLoading(false); }
  }, [yearFilter, classFilter]);

  useEffect(() => { load(); }, [load]);

  const showForm = (row = null, view = false) => {
    setMode(view ? "view" : row ? "edit" : "create");
    setSelected(row);
    setForm(row ? { academicYearId: row.academicYearId, classId: row.classId, amount: String(row.amount), applicableFrom: String(row.applicableFrom).slice(0, 10), isActive: row.isActive } : { ...emptyForm, academicYearId: yearFilter, classId: classFilter });
    setError(""); setDrawerOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving || mode === "view") return;
    if (!form.academicYearId || !form.classId || !form.applicableFrom || !Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      setError("Choose an academic year and class, enter an amount greater than zero, and set the applicable date."); return;
    }
    setSaving(true); setError("");
    const body = { ...form, amount: Number(form.amount) };
    try {
      if (mode === "edit") await request(`/api/late-fee-setups/${encodeURIComponent(selected.id)}`, { method: "PUT", body: JSON.stringify(body) });
      else await request("/api/late-fee-setups", { method: "POST", body: JSON.stringify(body) });
      setDrawerOpen(false); setToastTone("success"); setToast(mode === "edit" ? "Late Fee Setup updated." : "Late Fee Setup saved."); await load();
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  };

  const toggleStatus = async (row) => {
    try {
      await request(`/api/late-fee-setups/${encodeURIComponent(row.id)}/status`, { method: "PATCH", body: JSON.stringify({ isActive: !row.isActive }) });
      setToastTone("success"); setToast(row.isActive ? "Late Fee Setup deactivated." : "Late Fee Setup activated."); await load();
    } catch (requestError) { setToastTone("error"); setToast(requestError.message); }
  };

  const columns = [
    { key: "year", label: "Academic Year", render: (row) => row.academicYear?.name || years.find((item) => item.id === row.academicYearId)?.name || "—" },
    { key: "class", label: "Class", render: (row) => row.schoolClass?.name || sourceClasses.find((item) => item.id === row.classId)?.name || "—" },
    { key: "amount", label: "Late Fee Amount", align: "right", render: (row) => money(row.amount) },
    { key: "applicableFrom", label: "Applicable From", render: (row) => new Date(`${String(row.applicableFrom).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN") },
    { key: "status", label: "Status", render: (row) => <StatusBadge status={row.isActive ? "Active" : "Inactive"} /> },
    { key: "actions", label: "Actions", render: (row) => <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}><Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={() => showForm(row, true)}>View</Button><Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => showForm(row)}>Edit</Button><Button size="sm" variant="ghost" onClick={() => toggleStatus(row)}>{row.isActive ? "Deactivate" : "Activate"}</Button></div> },
  ];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Late Fee Setup</h1><p>Configure a one-time late fee for a class and academic year.</p></div><Button variant="primary" icon={<Plus size={15} />} onClick={() => showForm()}>Add Late Fee Setup</Button></div>
    <section className="ps-card" style={{ padding: 18, marginBottom: 14 }}><div style={{ display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap" }}><FormField label="Academic Year"><Select value={yearFilter} onChange={(event) => { setYearFilter(event.target.value); setClassFilter(""); }}><option value="">All Academic Years</option>{years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</Select></FormField><FormField label="Class"><Select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}><option value="">All Classes</option>{classes.map((schoolClass) => <option key={`${schoolClass.academicYearId || "all"}-${schoolClass.id}`} value={schoolClass.id}>{schoolClass.name}</option>)}</Select></FormField></div></section>
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}><DataTable columns={columns} rows={rows} loading={loading} emptyTitle="No Late Fee Setups" emptyDescription="Add a setup for an academic year and class to apply late fees." /></section>
    <SideDrawer open={drawerOpen} title={mode === "view" ? "Late Fee Setup Details" : mode === "edit" ? "Edit Late Fee Setup" : "Add Late Fee Setup"} subtitle="One active setup is allowed for each academic year and class." onClose={() => setDrawerOpen(false)} footer={mode === "view" ? <Button onClick={() => showForm(selected)}>Edit Setup</Button> : <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>Save Setup</Button></div>}>
      <form onSubmit={save} style={{ display: "grid", gap: 14 }}>
        <FormField label="Academic Year" required><Select disabled={mode === "view"} value={form.academicYearId} onChange={(event) => setForm({ ...form, academicYearId: event.target.value, classId: "" })}><option value="">Select Academic Year</option>{years.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</Select></FormField>
        <FormField label="Class" required><Select disabled={mode === "view"} value={form.classId} onChange={(event) => setForm({ ...form, classId: event.target.value })}><option value="">Select Class</option>{formClasses.map((schoolClass) => <option key={schoolClass.id} value={schoolClass.id}>{schoolClass.name}</option>)}</Select></FormField>
        <FormField label="Amount" required hint="Must be greater than zero."><Input disabled={mode === "view"} type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} /></FormField>
        <FormField label="Applicable From Date" required><Input disabled={mode === "view"} type="date" value={form.applicableFrom} onChange={(event) => setForm({ ...form, applicableFrom: event.target.value })} /></FormField>
        <FormField label="Status"><Select disabled={mode === "view"} value={form.isActive ? "true" : "false"} onChange={(event) => setForm({ ...form, isActive: event.target.value === "true" })}><option value="true">Active</option><option value="false">Inactive</option></Select></FormField>
        {error && <div role="alert" style={{ color: "#b42318" }}>{error}</div>}
      </form>
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
