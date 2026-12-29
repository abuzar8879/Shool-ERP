import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, PackagePlus, Pencil, Plus, RefreshCw, Search } from "lucide-react";
import { Button, DataTable, FormField, Input, Pagination, Select, SideDrawer, StatusBadge, Textarea, ToastNotification, useDialog } from "../components/ui/index.js";
import { request } from "../utils/api.js";

const PAGE_SIZE = 10;
const emptyForm = { name: "", code: "", description: "", isActive: true, categoryId: "", itemType: "CONSUMABLE", unitId: "", minimumStockLevel: "", reorderLevel: "", defaultStoreId: "", locationDescription: "", responsiblePerson: "" };
const config = {
  categories: { title: "Inventory Category Master", singular: "Category", endpoint: "/api/inventory/categories", nameLabel: "Category Name", codeLabel: "Category Code", descriptionLabel: "Description" },
  units: { title: "Unit of Measurement Master", singular: "Unit", endpoint: "/api/inventory/units", nameLabel: "Unit Name", codeLabel: "Unit Code", descriptionLabel: "Description" },
  stores: { title: "Store / Location Master", singular: "Store / Location", endpoint: "/api/inventory/stores", nameLabel: "Store / Location Name", codeLabel: "Store Code", descriptionLabel: "Location Description" },
  departments: { title: "Department Master", singular: "Department", endpoint: "/api/inventory/departments", nameLabel: "Department Name", codeLabel: "Department Code", descriptionLabel: "Description" },
  items: { title: "Inventory Item Master", singular: "Item", endpoint: "/api/inventory/items", nameLabel: "Item Name", codeLabel: "Item Code", descriptionLabel: "Description" },
};

export default function InventoryMasterPage({ kind = "categories" }) {
  const setup = config[kind] || config.categories;
  const { confirm } = useDialog();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mode, setMode] = useState("create");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [stores, setStores] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ search, status, page: String(page), pageSize: String(PAGE_SIZE) });
      if (kind === "items") {
        if (categoryFilter) query.set("categoryId", categoryFilter);
        if (typeFilter !== "ALL") query.set("itemType", typeFilter);
      }
      const result = await request(`${setup.endpoint}?${query}`);
      setRows(result.items || []);
      setTotal(result.total || 0);
    } catch (error) {
      setToastTone("error"); setToast(error.message || "Could not load inventory records.");
    } finally { setLoading(false); }
  }, [categoryFilter, kind, page, search, setup.endpoint, status, typeFilter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (kind !== "items") return;
    let active = true;
    Promise.all([
      request("/api/inventory/categories?status=ACTIVE&page=1&pageSize=100"),
      request("/api/inventory/units?status=ACTIVE&page=1&pageSize=100"),
      request("/api/inventory/stores?status=ACTIVE&page=1&pageSize=100"),
    ]).then(([categoryResult, unitResult, storeResult]) => {
      if (!active) return;
      setCategories(categoryResult.items || []); setUnits(unitResult.items || []); setStores(storeResult.items || []);
    }).catch((error) => { if (active) { setToastTone("error"); setToast(error.message || "Could not load inventory dropdowns."); } });
    return () => { active = false; };
  }, [kind]);

  const showForm = (row = null) => {
    setMode(row ? "edit" : "create"); setSelected(row);
    setForm(row ? {
      ...emptyForm,
      name: row.name || "", code: row.code || "", description: row.description || "",
      isActive: Boolean(row.isActive), categoryId: row.categoryId || row.category?.id || "",
      itemType: row.itemType || "CONSUMABLE", unitId: row.unitId || row.unit?.id || "",
      minimumStockLevel: row.minimumStockLevel ?? "", reorderLevel: row.reorderLevel ?? "",
      defaultStoreId: row.defaultStoreId || row.defaultStore?.id || "",
      locationDescription: row.locationDescription || "", responsiblePerson: row.responsiblePerson || "",
    } : emptyForm);
    setErrors({}); setDrawerOpen(true);
  };

  const showDetails = async (row) => {
    try {
      const detail = await request(`${setup.endpoint}/${row.id}`);
      setSelected(detail); setMode("view"); setDrawerOpen(true);
    } catch (error) { setToastTone("error"); setToast(error.message); }
  };

  const save = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = `${setup.nameLabel} is required.`;
    if (!form.code.trim()) nextErrors.code = `${setup.codeLabel} is required.`;
    if (kind === "items") {
      if (!form.categoryId) nextErrors.categoryId = "Category is required.";
      if (!form.unitId) nextErrors.unitId = "Unit of Measurement is required.";
      for (const field of ["minimumStockLevel", "reorderLevel"]) if (form[field] !== "" && (!Number.isFinite(Number(form[field])) || Number(form[field]) < 0)) nextErrors[field] = "Enter zero or a positive value.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const body = { name: form.name.trim(), code: form.code.trim(), isActive: Boolean(form.isActive), ...(["categories", "units", "items"].includes(kind) ? { description: form.description.trim() || null } : {}) };
    if (kind === "stores") Object.assign(body, { locationDescription: form.locationDescription.trim() || null, responsiblePerson: form.responsiblePerson.trim() || null });
    if (kind === "items") Object.assign(body, {
      categoryId: form.categoryId, itemType: form.itemType, unitId: form.unitId,
      minimumStockLevel: form.minimumStockLevel === "" ? null : Number(form.minimumStockLevel),
      reorderLevel: form.reorderLevel === "" ? null : Number(form.reorderLevel),
      defaultStoreId: form.defaultStoreId || null,
    });
    setSaving(true);
    try {
      await request(mode === "edit" ? `${setup.endpoint}/${selected.id}` : setup.endpoint, { method: mode === "edit" ? "PATCH" : "POST", body: JSON.stringify(body) });
      setDrawerOpen(false); setToastTone("success"); setToast(mode === "edit" ? `${setup.singular} updated.` : `${setup.singular} added.`); await load();
    } catch (error) {
      if (error.details?.length) setErrors(Object.fromEntries(error.details.map((detail) => [detail.path, detail.message])));
      setToastTone("error"); setToast(error.message || "Could not save this record.");
    } finally { setSaving(false); }
  };

  const changeStatus = async (row) => {
    const nextStatus = !row.isActive;
    if (!nextStatus && !(await confirm({ title: `Deactivate ${setup.singular}?`, message: `${row.name} will not be available for new inventory records. Existing references will be preserved.`, confirmLabel: "Deactivate", tone: "danger" }))) return;
    try {
      await request(`${setup.endpoint}/${row.id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: nextStatus }) });
      setToastTone("success"); setToast(nextStatus ? `${setup.singular} activated.` : `${setup.singular} deactivated.`); await load();
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not update status."); }
  };

  const columns = useMemo(() => {
    const common = [
      { key: "serial", label: "Sr. No.", render: (row) => row.serial },
      { key: "name", label: setup.nameLabel, render: (row) => <strong>{row.name}</strong> },
      { key: "code", label: setup.codeLabel },
    ];
    if (kind === "items") common.push(
      { key: "category", label: "Category", render: (row) => row.category?.name || "—" },
      { key: "itemType", label: "Item Type", render: (row) => row.itemType === "FIXED_ASSET" ? "Fixed Asset" : "Consumable" },
      { key: "unit", label: "Unit", render: (row) => row.unit ? `${row.unit.name} (${row.unit.code})` : "—" },
      { key: "minimumStockLevel", label: "Minimum Stock", align: "right", render: (row) => row.minimumStockLevel ?? "—" },
      { key: "reorderLevel", label: "Reorder Level", align: "right", render: (row) => row.reorderLevel ?? "—" },
      { key: "store", label: "Default Store", render: (row) => row.defaultStore?.name || "—" },
    );
    else if (kind === "stores") common.push({ key: "responsiblePerson", label: "Responsible Person", render: (row) => row.responsiblePerson || "—" });
    else if (kind === "categories" || kind === "units") common.push({ key: "description", label: setup.descriptionLabel, render: (row) => row.description || "—" });
    common.push(
      { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.isActive ? "active" : "neutral"}>{row.isActive ? "Active" : "Inactive"}</StatusBadge> },
      { key: "actions", label: "Action", render: (row) => <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        <Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={(event) => { event.stopPropagation(); showDetails(row); }}>View</Button>
        <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={(event) => { event.stopPropagation(); showForm(row); }}>Edit</Button>
        <Button size="sm" variant="ghost" onClick={(event) => { event.stopPropagation(); changeStatus(row); }}>{row.isActive ? "Deactivate" : "Activate"}</Button>
      </div> },
    );
    return common;
  }, [kind, page, setup.codeLabel, setup.descriptionLabel, setup.nameLabel, setup.singular]);

  const itemFilterCategories = useMemo(() => categories, [categories]);
  const details = selected ? [
    [setup.nameLabel, selected.name], [setup.codeLabel, selected.code],
    ...(kind === "items" ? [
      ["Category", selected.category?.name || "—"], ["Item Type", selected.itemType === "FIXED_ASSET" ? "Fixed Asset" : "Consumable"],
      ["Unit of Measurement", selected.unit ? `${selected.unit.name} (${selected.unit.code})` : "—"],
      ["Minimum Stock Level", selected.minimumStockLevel ?? "—"], ["Reorder Level", selected.reorderLevel ?? "—"],
      ["Default Store", selected.defaultStore?.name || "—"], ["Description", selected.description || "—"],
    ] : kind === "stores" ? [
      ["Location Description", selected.locationDescription || "—"], ["Responsible Person", selected.responsiblePerson || "—"],
    ] : (kind === "categories" || kind === "units") ? [["Description", selected.description || "—"]] : []),
    ["Status", selected.isActive ? "Active" : "Inactive"],
    ["Created By", selected.createdBy?.username || "—"], ["Created Date", new Date(selected.createdAt).toLocaleString("en-IN")],
    ["Updated By", selected.updatedBy?.username || "—"], ["Updated Date", selected.updatedBy ? new Date(selected.updatedAt).toLocaleString("en-IN") : "—"],
  ] : [];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}>
      <div><h1>{setup.title}</h1><p>Manage school inventory master records.</p></div>
      <Button variant="primary" icon={<Plus size={16} />} onClick={() => showForm()}><span>Add {setup.singular}</span></Button>
    </div>
    <section className="ps-card" style={{ padding: 18, marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 410 }}>
          <Search size={15} style={{ position: "absolute", left: 11, top: 12, color: "var(--text-muted)" }} />
          <Input aria-label={`Search ${setup.singular}`} style={{ paddingLeft: 34, height: 42 }} placeholder={`Search by ${setup.nameLabel.toLowerCase()} or code`} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        {kind === "items" && <>
          <Select aria-label="Filter by category" style={{ minWidth: 170, height: 42 }} value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value); setPage(1); }}>
            <option value="">All categories</option>{itemFilterCategories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
          </Select>
          <Select aria-label="Filter by item type" style={{ minWidth: 150, height: 42 }} value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }}>
            <option value="ALL">All item types</option><option value="CONSUMABLE">Consumable</option><option value="FIXED_ASSET">Fixed Asset</option>
          </Select>
        </>}
        <Select aria-label="Filter status" style={{ minWidth: 145, height: 42 }} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
        </Select>
        <Button variant="primary" icon={<Search size={14} />} style={{ height: 42, minWidth: 100 }} onClick={load}>Search</Button>
        <Button variant="secondary" icon={<RefreshCw size={14} />} style={{ height: 42, minWidth: 96 }} onClick={() => { setSearch(""); setStatus("ALL"); setCategoryFilter(""); setTypeFilter("ALL"); setPage(1); }}>Reset</Button>
      </div>
    </section>
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <DataTable columns={columns} rows={rows.map((row, index) => ({ ...row, serial: (page - 1) * PAGE_SIZE + index + 1 }))} loading={loading} emptyTitle={`No ${setup.singular} records found`} emptyDescription={`Add a ${setup.singular.toLowerCase()} to start managing inventory.`} />
      <div style={{ padding: "0 16px 14px" }}><Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} /></div>
    </section>
    <SideDrawer open={drawerOpen} title={mode === "view" ? `${setup.singular} Details` : mode === "edit" ? `Edit ${setup.singular}` : `Add ${setup.singular}`} subtitle={mode === "view" ? selected?.code : setup.title} onClose={() => setDrawerOpen(false)} footer={mode === "view" ? <Button onClick={() => showForm(selected)}>Edit {setup.singular}</Button> : <div style={{ display: "flex", justifyContent: "flex-end", gap: 9 }}><Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>Save {setup.singular}</Button></div>}>
      {mode === "view" && selected ? <div style={{ display: "grid", gap: 14 }}>
        {details.map(([label, value]) => <div key={label}><div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 3 }}>{label}</div><div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{value}</div></div>)}
      </div> : <form onSubmit={save} style={{ display: "grid", gap: 14 }}>
        <FormField label={setup.nameLabel} required error={errors.name}><Input autoFocus maxLength={kind === "items" ? 160 : kind === "units" ? 80 : 120} value={form.name} invalid={Boolean(errors.name)} onChange={(event) => setForm({ ...form, name: event.target.value })} /></FormField>
        <FormField label={setup.codeLabel} required error={errors.code} hint="Unique within your school."><Input maxLength={kind === "items" ? 40 : kind === "units" ? 20 : 30} value={form.code} invalid={Boolean(errors.code)} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} /></FormField>
        {kind === "items" && <>
          <FormField label="Category" required error={errors.categoryId}><Select value={form.categoryId} invalid={Boolean(errors.categoryId)} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Select Category</option>{categories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}{selected?.category && !categories.some((row) => row.id === selected.category.id) && <option value={selected.category.id}>{selected.category.name} (Inactive)</option>}</Select></FormField>
          <FormField label="Item Type" required><Select value={form.itemType} onChange={(event) => setForm({ ...form, itemType: event.target.value })}><option value="CONSUMABLE">Consumable</option><option value="FIXED_ASSET">Fixed Asset</option></Select></FormField>
          <FormField label="Unit of Measurement" required error={errors.unitId}><Select value={form.unitId} invalid={Boolean(errors.unitId)} onChange={(event) => setForm({ ...form, unitId: event.target.value })}><option value="">Select Unit</option>{units.map((row) => <option key={row.id} value={row.id}>{row.name} ({row.code})</option>)}{selected?.unit && !units.some((row) => row.id === selected.unit.id) && <option value={selected.unit.id}>{selected.unit.name} ({selected.unit.code}) (Inactive)</option>}</Select></FormField>
          <FormField label="Minimum Stock Level" error={errors.minimumStockLevel}><Input type="number" min="0" step="0.001" value={form.minimumStockLevel} invalid={Boolean(errors.minimumStockLevel)} onChange={(event) => setForm({ ...form, minimumStockLevel: event.target.value })} placeholder="Optional" /></FormField>
          <FormField label="Reorder Level" error={errors.reorderLevel}><Input type="number" min="0" step="0.001" value={form.reorderLevel} invalid={Boolean(errors.reorderLevel)} onChange={(event) => setForm({ ...form, reorderLevel: event.target.value })} placeholder="Optional" /></FormField>
          <FormField label="Default Store / Location" error={errors.defaultStoreId}><Select value={form.defaultStoreId} invalid={Boolean(errors.defaultStoreId)} onChange={(event) => setForm({ ...form, defaultStoreId: event.target.value })}><option value="">No default store</option>{stores.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}{selected?.defaultStore && !stores.some((row) => row.id === selected.defaultStore.id) && <option value={selected.defaultStore.id}>{selected.defaultStore.name} (Inactive)</option>}</Select></FormField>
          <FormField label="Description"><Textarea value={form.description} maxLength={4000} onChange={(event) => setForm({ ...form, description: event.target.value })} /></FormField>
        </>}
        {kind === "stores" && <>
          <FormField label="Location Description"><Textarea value={form.locationDescription} maxLength={4000} onChange={(event) => setForm({ ...form, locationDescription: event.target.value })} /></FormField>
          <FormField label="Responsible Person" hint="No staff master is configured yet, so enter the name manually."><Input maxLength={160} value={form.responsiblePerson} onChange={(event) => setForm({ ...form, responsiblePerson: event.target.value })} /></FormField>
        </>}
        {(kind === "categories" || kind === "units") && <FormField label={setup.descriptionLabel}><Textarea value={form.description} maxLength={4000} onChange={(event) => setForm({ ...form, description: event.target.value })} /></FormField>}
        <FormField label="Status"><Select value={form.isActive ? "true" : "false"} onChange={(event) => setForm({ ...form, isActive: event.target.value === "true" })}><option value="true">Active</option><option value="false">Inactive</option></Select></FormField>
      </form>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
