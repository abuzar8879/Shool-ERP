import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CirclePlus, Eye, History, Pencil, Save, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button, DataTable, FormField, Input, Select, SideDrawer, StatusBadge, ToastNotification, useDialog } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

const cents = (value) => Math.round(Number(value || 0) * 100);

function displayLine(detail) {
  return {
    feeHeadId: detail.feeHeadId,
    name: detail.feeHead?.name || "Unknown Fee Head",
    code: detail.feeHead?.code || "—",
    isHeadActive: Boolean(detail.feeHead?.isActive),
    amount: detail.feeHead?.isActive && detail.feeHead.defaultAmount != null ? Number(detail.feeHead.defaultAmount) : Number(detail.amount),
  };
}

export default function FeeStructurePage({ years: sourceYears = [], classes: sourceClasses = [], activeYearId = "" }) {
  const { confirm } = useDialog();
  const navigate = useNavigate();
  const [feeHeads, setFeeHeads] = useState([]);
  const [yearId, setYearId] = useState("");
  const [classId, setClassId] = useState("");
  const [structure, setStructure] = useState(null);
  const [versions, setVersions] = useState([]);
  const [lines, setLines] = useState([]);
  const [editing, setEditing] = useState(false);
  const [loadingFeeHeads, setLoadingFeeHeads] = useState(true);
  const [loadingStructure, setLoadingStructure] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addHeadId, setAddHeadId] = useState("");
  const [addError, setAddError] = useState("");
  const [viewVersion, setViewVersion] = useState(null);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoadingFeeHeads(true);
      try {
        const allHeads = [];
        let page = 1;
        let total = Number.POSITIVE_INFINITY;
        while (allHeads.length < total) {
          const result = await request(`/api/fee-heads?status=ACTIVE&page=${page}&pageSize=100`);
          allHeads.push(...(result.items || []));
          total = Number(result.total || 0);
          if (!(result.items || []).length) break;
          page += 1;
        }
        if (!alive) return;
        setFeeHeads(allHeads.filter((head) => head.code?.toUpperCase() !== "LATE" && head.name?.toUpperCase() !== "LATE FEES"));
      } catch (error) {
        if (alive) { setToastTone("error"); setToast(error.message); }
      } finally { if (alive) setLoadingFeeHeads(false); }
    })();
    return () => { alive = false; };
  }, []);

  const years = useMemo(() => sourceYears.filter((item) => !item.isArchived), [sourceYears]);
  const classes = useMemo(() => sourceClasses.filter((item) => !item.isArchived && (!yearId || !item.academicYearId || item.academicYearId === yearId)), [sourceClasses, yearId]);
  const chosenYear = years.find((item) => item.id === yearId);
  const chosenClass = classes.find((item) => item.id === classId);

  useEffect(() => {
    setYearId((current) => current && years.some((item) => item.id === current) ? current : activeYearId && years.some((item) => item.id === activeYearId) ? activeYearId : years.find((item) => item.isActive)?.id || years[0]?.id || "");
    setClassId((current) => current && classes.some((item) => item.id === current) ? current : "");
  }, [years, classes, activeYearId]);

  const loadStructure = useCallback(async (academicYearId, selectedClassId) => {
    if (!academicYearId || !selectedClassId) {
      setStructure(null); setVersions([]); setLines([]); setEditing(false); return;
    }
    setLoadingStructure(true);
    try {
      const params = new URLSearchParams({ academicYearId, classId: selectedClassId });
      const [saved, history] = await Promise.all([
        request(`/api/fee-structures?${params}`),
        request(`/api/fee-structures/versions?${params}`),
      ]);
      setStructure(saved);
      setVersions(history || []);
      setLines((saved?.details || []).map(displayLine));
      setEditing(!saved);
    } catch (error) {
      setToastTone("error"); setToast(error.message);
    } finally { setLoadingStructure(false); }
  }, []);

  useEffect(() => {
    if (yearId && classId) loadStructure(yearId, classId);
    else { setStructure(null); setVersions([]); setLines([]); setEditing(false); }
  }, [yearId, classId, loadStructure]);

  const totalCents = useMemo(() => lines.reduce((sum, item) => sum + cents(item.amount), 0), [lines]);
  const addedIds = useMemo(() => new Set(lines.map((item) => item.feeHeadId)), [lines]);
  const addableHeads = feeHeads.filter((head) => !addedIds.has(head.id));

  function openAdd() {
    if (!addableHeads.length) {
      setToastTone("error"); setToast("There are no other active Fee Heads available to add."); return;
    }
    setAddHeadId(addableHeads[0].id);
    setAddError(""); setAddOpen(true);
  }

  function addLine(event) {
    event.preventDefault();
    const selected = addableHeads.find((head) => head.id === addHeadId);
    if (!selected) { setAddError("Choose an active Fee Head."); return; }
    if (selected.defaultAmount == null) { setAddError("Set this Fee Head's Default Amount in Fee Head Master first."); return; }
    const value = Number(selected.defaultAmount);
    setLines((current) => [...current, { feeHeadId: selected.id, name: selected.name, code: selected.code, isHeadActive: true, amount: value }]);
    setAddOpen(false);
  }

  async function saveStructure() {
    if (!yearId || !classId) { setToastTone("error"); setToast("Select an Academic Year and Class first."); return; }
    if (!lines.length) { setToastTone("error"); setToast("Add at least one Fee Head before saving."); return; }
    setSaving(true);
    try {
      const body = { items: lines.map(({ feeHeadId, amount: value }) => ({ feeHeadId, amount: Number(value) })) };
      const saved = structure?.id
        ? await request(`/api/fee-structures/${structure.id}`, { method: "PUT", body: JSON.stringify(body) })
        : await request("/api/fee-structures", { method: "POST", body: JSON.stringify({ academicYearId: yearId, classId, ...body }) });
      setStructure(saved); setLines(saved.details.map(displayLine)); setEditing(false);
      setToastTone("success"); setToast(`Fee Structure version ${saved.versionNumber} saved.`);
      await loadStructure(yearId, classId);
    } catch (error) {
      setToastTone("error"); setToast(error.message);
    } finally { setSaving(false); }
  }

  async function changeStructureStatus(isActive, target = structure) {
    if (!target?.id) return;
    if (!isActive) {
      const ok = await confirm({ title: "Deactivate Fee Structure?", message: `Version ${target.versionNumber} will remain available in history. No other version will be active until you activate or save one.`, confirmLabel: "Deactivate", tone: "danger" });
      if (!ok) return;
    }
    try {
      const saved = await request(`/api/fee-structures/${target.id}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) });
      setToastTone("success"); setToast(isActive ? `Fee Structure activated as version ${saved.versionNumber}.` : "Fee Structure deactivated.");
      await loadStructure(yearId, classId);
      setViewVersion(null);
    } catch (error) { setToastTone("error"); setToast(error.message); }
  }

  const columns = [
    { key: "name", label: "Fee Head", render: (row) => <><strong>{row.name}</strong><small style={{ display: "block", color: "var(--text-muted)", marginTop: 3 }}>{row.code}</small></> },
    { key: "amount", label: "Amount · from Fee Head Master", align: "right", render: (row) => <strong>{money(row.amount)}</strong> },
    { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.isHeadActive ? "active" : "neutral"}>{row.isHeadActive ? "Active" : "Inactive"}</StatusBadge> },
    { key: "actions", label: "Action", align: "right", render: (row) => editing ? <Button size="sm" variant="ghost" disabled={Boolean(structure) && lines.length <= 1} title={structure && lines.length <= 1 ? "A saved structure must keep at least one Fee Head." : undefined} onClick={() => setLines((current) => current.filter((item) => item.feeHeadId !== row.feeHeadId))}><X size={14} /> Remove</Button> : <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => setEditing(true)}>Edit</Button> },
  ];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}>
      <div><h1>Fee Structure Configuration</h1><p>Select class-wise Fee Heads. Amounts come from Fee Head Master.</p></div>
      {structure && <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}><StatusBadge tone={structure.isActive ? "active" : "neutral"}>{structure.isActive ? "Active" : "Inactive"}</StatusBadge><span style={{ color: "var(--text-muted)", fontSize: 13 }}>Version {structure.versionNumber}</span>
        {!editing && structure.isActive && <Button variant="secondary" onClick={() => changeStructureStatus(false)}>Deactivate</Button>}
        {!editing && structure && !structure.isActive && <Button variant="secondary" onClick={() => changeStructureStatus(true)}>Activate</Button>}
      </div>}
    </div>

    <section className="ps-card" style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        <FormField label="Academic Year" required>
          <Select value={yearId} onChange={(event) => { setYearId(event.target.value); setClassId(""); }}>
            <option value="">Select Academic Year</option>{years.map((year) => <option value={year.id} key={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}
          </Select>
        </FormField>
        <FormField label="Class" required>
          <Select value={classId} disabled={!yearId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">Select Class</option>{classes.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
          </Select>
        </FormField>
      </div>
      {(!years.length || !classes.length) && <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: "#FFF7ED", color: "#9A3412", fontSize: 13 }}>
        {!years.length && !classes.length ? "No saved Academic Years or Classes were returned for this school." : !years.length ? "No saved Academic Years were returned for this school." : "No saved Classes were returned for this school."} Use the database-backed School & Branches screen to add them before configuring fees.
        <Button size="sm" variant="ghost" onClick={() => navigate("/workspace/schools")}>Manage School Structure</Button>
      </div>}
    </section>

    {yearId && classId ? <>
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div><h2 style={{ margin: 0, fontSize: 17 }}>{chosenClass?.name || "Class"} · {chosenYear?.name || "Academic Year"}</h2><p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 13 }}>{structure ? `Saved version ${structure.versionNumber}${structure.isActive ? "" : " · Inactive"}` : "No fee structure saved yet"}</p></div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {versions.length > 0 && <Button variant="secondary" icon={<History size={15} />} onClick={() => setViewVersion({ historyList: true })}>Version History</Button>}
            {!editing && structure && <Button variant="secondary" icon={<Eye size={15} />} onClick={() => setViewVersion({ ...structure, details: (structure.details || []).map((detail) => ({ ...detail, amount: displayLine(detail).amount })) })}>View</Button>}
            {editing ? <><Button variant="secondary" onClick={() => { setLines((structure?.details || []).map(displayLine)); setEditing(!structure); }}>Cancel</Button><Button variant="primary" loading={saving} icon={<Save size={15} />} onClick={saveStructure}>Save Fee Structure</Button></> : <Button variant="primary" icon={<Pencil size={15} />} onClick={() => setEditing(true)} disabled={loadingStructure}>Edit Fee Heads</Button>}
            {editing && <Button variant="secondary" icon={<CirclePlus size={15} />} onClick={openAdd}>Add Fee Head</Button>}
          </div>
        </div>
        <DataTable columns={columns} rows={lines} loading={loadingStructure} emptyTitle="No Fee Heads added" emptyDescription="Add active Fee Heads to define the amount for this class and year." />
        {editing && lines.some((line) => !line.isHeadActive) && <p style={{ margin: 0, padding: "0 18px 12px", color: "var(--text-muted)", fontSize: 12 }}>Inactive Fee Heads keep their saved amount. Activate the Fee Head in Fee Head Master before changing it.</p>}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "16px 18px", background: "#F8FAFC", borderTop: "1px solid var(--border)" }}>
          <span style={{ color: "var(--text-muted)", marginRight: 14 }}>Total Fee</span><strong style={{ fontSize: 20, color: "var(--heading)" }}>{money(totalCents / 100)}</strong>
        </div>
      </section>
      {versions.length > 1 && <p style={{ margin: "10px 3px", color: "var(--text-muted)", fontSize: 12 }}>Changes are saved as new versions. Previous amounts remain available in Version History.</p>}
    </> : <section className="ps-card" style={{ padding: 26, color: "var(--text-muted)" }}>Select an Academic Year and Class to view or configure its fee structure.</section>}

    <SideDrawer open={addOpen} title="Add Fee Head" subtitle="Choose an active Fee Head. Its amount is managed in Fee Head Master." onClose={() => setAddOpen(false)} footer={<div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><Button variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button><Button variant="primary" disabled={addableHeads.find((head) => head.id === addHeadId)?.defaultAmount == null} onClick={addLine}>Add Fee Head</Button></div>}>
      <form onSubmit={addLine} style={{ display: "grid", gap: 15 }}>
        <FormField label="Fee Head" required error={addError}><Select value={addHeadId} onChange={(event) => { setAddHeadId(event.target.value); setAddError(""); }}><option value="">Select Fee Head</option>{addableHeads.map((head) => <option key={head.id} value={head.id}>{head.name} ({head.code})</option>)}</Select></FormField>
        <FormField label="Master Amount" hint="Update this value in Fee Head Master to change it across fee structures."><Input readOnly value={addableHeads.find((head) => head.id === addHeadId)?.defaultAmount == null ? "Set Default Amount in Fee Head Master" : money(addableHeads.find((head) => head.id === addHeadId).defaultAmount)} /></FormField>
      </form>
    </SideDrawer>

    <SideDrawer open={Boolean(viewVersion)} title={viewVersion?.historyList ? "Fee Structure Version History" : `Fee Structure · Version ${viewVersion?.versionNumber || ""}`} subtitle={viewVersion?.historyList ? `${chosenClass?.name || "Class"} · ${chosenYear?.name || "Academic Year"}` : viewVersion?.isActive ? "Active version" : "Historical version"} onClose={() => setViewVersion(null)} footer={viewVersion?.historyList ? null : <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>{!viewVersion?.isActive && <Button variant="secondary" onClick={() => changeStructureStatus(true, viewVersion)}>Activate as New Version</Button>}<Button onClick={() => setViewVersion(null)}>Close</Button></div>}>
      {viewVersion?.historyList ? <div style={{ display: "grid", gap: 10 }}>{versions.map((version) => <div key={version.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 13, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}><div><strong>Version {version.versionNumber}</strong><div style={{ marginTop: 5, color: "var(--text-muted)", fontSize: 12 }}>{new Date(version.createdAt).toLocaleString("en-IN")} · {money(version.totalAmount)}</div><div style={{ marginTop: 6 }}><StatusBadge tone={version.isActive ? "active" : "neutral"}>{version.isActive ? "Active" : "Inactive"}</StatusBadge></div></div><Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={() => setViewVersion(version)}>View</Button></div>)}</div> : viewVersion && <div style={{ display: "grid", gap: 8 }}><DataTable columns={[{ key: "name", label: "Fee Head", render: (row) => <>{row.feeHead?.name || "Unknown Fee Head"}<small style={{ display: "block", color: "var(--text-muted)" }}>{row.feeHead?.code || "—"}</small></> }, { key: "amount", label: "Amount", align: "right", render: (row) => money(row.amount) }, { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.feeHead?.isActive ? "active" : "neutral"}>{row.feeHead?.isActive ? "Active" : "Inactive"}</StatusBadge> }]} rows={viewVersion.details || []} /><div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 12, fontWeight: 700 }}>Total Fee: {money(viewVersion.totalAmount)}</div></div>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
