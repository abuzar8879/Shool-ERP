import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Plus, RefreshCw, Search } from "lucide-react";
import { Button, DataTable, FormField, Input, Pagination, Select, SideDrawer, StatusBadge, Textarea, ToastNotification, useDialog } from "../components/ui/index.js";
import { request } from "../utils/api.js";

const PAGE_SIZE = 10;
const EMPTY = {
  name: "", code: "", vendorType: "GOODS_SUPPLIER", contactPerson: "", mobile: "", alternateMobile: "", email: "",
  addressLine1: "", addressLine2: "", city: "", state: "", pinCode: "", country: "India",
  gstNumber: "", panNumber: "", website: "", bankName: "", bankAccountHolderName: "", accountNumber: "", ifscCode: "",
  remarks: "", isActive: true,
};
const VENDOR_TYPES = [
  ["GOODS_SUPPLIER", "Goods Supplier"],
  ["SERVICE_PROVIDER", "Service Provider"],
  ["BOTH", "Both"],
];
const displayType = (value) => VENDOR_TYPES.find(([key]) => key === value)?.[1] || value || "—";
const display = (value) => value || "—";

export default function VendorManagementPage() {
  const { confirm } = useDialog();
  const [vendors, setVendors] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [vendorType, setVendorType] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mode, setMode] = useState("create");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ search, status, vendorType, page: String(page), pageSize: String(PAGE_SIZE) });
      const result = await request(`/api/inventory/vendors?${query}`);
      setVendors(result.items || []);
      setTotal(result.total || 0);
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not load vendors."); }
    finally { setLoading(false); }
  }, [page, search, status, vendorType]);
  useEffect(() => { load(); }, [load]);

  const openForm = (vendor = null) => {
    setMode(vendor ? "edit" : "create");
    setSelected(vendor);
    setForm(vendor ? Object.fromEntries(Object.keys(EMPTY).map((key) => [key, key === "isActive" ? Boolean(vendor[key]) : vendor[key] ?? ""])) : { ...EMPTY });
    setErrors({});
    setDrawerOpen(true);
  };

  const openDetails = async (vendor) => {
    try {
      const details = await request(`/api/inventory/vendors/${vendor.id}`);
      setSelected(details); setMode("view"); setDrawerOpen(true);
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not load vendor details."); }
  };

  const save = async (event) => {
    event.preventDefault();
    setErrors({});
    setSaving(true);
    const body = { ...form, name: form.name.trim(), code: form.code.trim().toUpperCase(), mobile: form.mobile.trim(), pinCode: form.pinCode.trim(), country: form.country.trim() || "India" };
    try {
      await request(mode === "edit" ? `/api/inventory/vendors/${selected.id}` : "/api/inventory/vendors", {
        method: mode === "edit" ? "PATCH" : "POST", body: JSON.stringify(body),
      });
      setDrawerOpen(false); setToastTone("success"); setToast(mode === "edit" ? "Vendor updated." : "Vendor added."); await load();
    } catch (error) {
      if (error.details?.length) setErrors(Object.fromEntries(error.details.map((detail) => [detail.path, detail.message])));
      setToastTone("error"); setToast(error.message || "Could not save vendor.");
    } finally { setSaving(false); }
  };

  const changeStatus = async (vendor) => {
    const nextStatus = !vendor.isActive;
    if (!nextStatus && !(await confirm({ title: "Deactivate Vendor?", message: `${vendor.name} will not be available for new purchasing transactions. Vendor details remain available.`, confirmLabel: "Deactivate", tone: "danger" }))) return;
    try {
      await request(`/api/inventory/vendors/${vendor.id}/status`, { method: "PATCH", body: JSON.stringify({ isActive: nextStatus }) });
      setToastTone("success"); setToast(nextStatus ? "Vendor activated." : "Vendor deactivated."); await load();
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not update vendor status."); }
  };

  const columns = useMemo(() => [
    { key: "code", label: "Vendor Code", render: (row) => <strong>{row.code}</strong> },
    { key: "name", label: "Vendor Name" },
    { key: "contactPerson", label: "Contact Person", render: (row) => display(row.contactPerson) },
    { key: "mobile", label: "Mobile Number" },
    { key: "email", label: "Email Address", render: (row) => display(row.email) },
    { key: "city", label: "City" },
    { key: "gstNumber", label: "GST Number", render: (row) => display(row.gstNumber) },
    { key: "vendorType", label: "Vendor Type", render: (row) => displayType(row.vendorType) },
    { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.isActive ? "active" : "neutral"}>{row.isActive ? "Active" : "Inactive"}</StatusBadge> },
    { key: "actions", label: "Actions", render: (row) => <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
      <Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={(event) => { event.stopPropagation(); openDetails(row); }}>View</Button>
      <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={(event) => { event.stopPropagation(); openForm(row); }}>Edit</Button>
      <Button size="sm" variant="ghost" onClick={(event) => { event.stopPropagation(); changeStatus(row); }}>{row.isActive ? "Deactivate" : "Activate"}</Button>
    </div> },
  ], []);

  const field = (key, label, options = {}) => (
    <FormField label={label} required={options.required} hint={options.hint} error={errors[key]}>
      <Input
        type={options.type || "text"}
        maxLength={options.maxLength}
        autoFocus={options.autoFocus}
        value={form[key] ?? ""}
        invalid={Boolean(errors[key])}
        onChange={(event) => setForm((current) => ({ ...current, [key]: options.uppercase ? event.target.value.toUpperCase() : event.target.value }))}
      />
    </FormField>
  );
  const selectField = (key, label, entries, required = false) => (
    <FormField label={label} required={required} error={errors[key]}>
      <Select value={String(form[key])} invalid={Boolean(errors[key])} onChange={(event) => setForm((current) => ({ ...current, [key]: key === "isActive" ? event.target.value === "true" : event.target.value }))}>
        {entries.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </Select>
    </FormField>
  );
  const infoRow = (label, value) => <div key={label} style={{ minWidth: 0 }}><div style={{ color: "var(--text-muted)", fontSize: 12, marginBottom: 3 }}>{label}</div><div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{display(value)}</div></div>;
  const sectionStyle = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, padding: 14, border: "1px solid var(--border)", borderRadius: 12 };
  const sectionTitleStyle = { gridColumn: "1 / -1", margin: 0, fontSize: 14, color: "var(--heading)" };

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}>
      <div><h1>Vendor Management</h1><p>Manage goods suppliers and service providers for your school.</p></div>
      <Button variant="primary" icon={<Plus size={16} />} onClick={() => openForm()}>Add Vendor</Button>
    </div>
    <section className="ps-card" style={{ padding: 18, marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 250px", maxWidth: 440 }}>
          <Search size={15} style={{ position: "absolute", left: 11, top: 12, color: "var(--text-muted)" }} />
          <Input aria-label="Search vendor name, code or mobile" style={{ paddingLeft: 34, height: 42 }} placeholder="Search by vendor name, code or mobile" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <Select aria-label="Filter vendor type" style={{ minWidth: 170, height: 42 }} value={vendorType} onChange={(event) => { setVendorType(event.target.value); setPage(1); }}>
          <option value="ALL">All vendor types</option>{VENDOR_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Select aria-label="Filter vendor status" style={{ minWidth: 145, height: 42 }} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
        </Select>
        <Button variant="primary" icon={<Search size={14} />} style={{ height: 42, minWidth: 100 }} onClick={load}>Search</Button>
        <Button variant="secondary" icon={<RefreshCw size={14} />} style={{ height: 42, minWidth: 96 }} onClick={() => { setSearch(""); setVendorType("ALL"); setStatus("ALL"); setPage(1); }}>Reset</Button>
      </div>
    </section>
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <DataTable columns={columns} rows={vendors} loading={loading} emptyTitle="No vendors found" emptyDescription="Add a vendor to start building your school’s supplier directory." />
      <div style={{ padding: "0 16px 14px" }}><Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} /></div>
    </section>
    <SideDrawer open={drawerOpen} title={mode === "view" ? "Vendor Details" : mode === "edit" ? "Edit Vendor" : "Add Vendor"} subtitle={mode === "view" ? selected?.code : "Vendor Management"} onClose={() => setDrawerOpen(false)} footer={mode === "view" ? <Button onClick={() => openForm(selected)}>Edit Vendor</Button> : <div style={{ display: "flex", justifyContent: "flex-end", gap: 9 }}><Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>Save Vendor</Button></div>}>
      {mode === "view" && selected ? <div style={{ display: "grid", gap: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14 }}>
          {[
            ["Vendor Name", selected.name], ["Vendor Code", selected.code], ["Vendor Type", displayType(selected.vendorType)],
            ["Contact Person", selected.contactPerson], ["Mobile Number", selected.mobile], ["Alternate Mobile", selected.alternateMobile],
            ["Email Address", selected.email], ["City", selected.city], ["State", selected.state], ["PIN Code", selected.pinCode],
            ["Country", selected.country], ["Address Line 1", selected.addressLine1], ["Address Line 2", selected.addressLine2],
            ["GST Number", selected.gstNumber], ["PAN Number", selected.panNumber], ["Website", selected.website],
            ["Bank Name", selected.bankName], ["Bank Account Holder", selected.bankAccountHolderName], ["Account Number", selected.accountNumber],
            ["IFSC Code", selected.ifscCode], ["Remarks", selected.remarks], ["Created Date", selected.createdAt ? new Date(selected.createdAt).toLocaleString("en-IN") : "—"],
            ["Current Status", selected.isActive ? "Active" : "Inactive"],
          ].map(([label, value]) => infoRow(label, value))}
        </div>
        <section style={{ padding: 14, background: "#f8fafc", border: "1px solid var(--border)", borderRadius: 12 }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 14, color: "var(--heading)" }}>Purchase History</h3>
          {selected.purchaseOrders?.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr style={{ background: "#edf2f7", textAlign: "left" }}><th style={{ padding: 9 }}>PO Number</th><th style={{ padding: 9 }}>Date</th><th style={{ padding: 9 }}>Status</th><th style={{ padding: 9, textAlign: "right" }}>Total</th></tr></thead><tbody>{selected.purchaseOrders.map((order) => <tr key={order.id} style={{ borderTop: "1px solid var(--border)" }}><td style={{ padding: 9 }}><strong>{order.poNumber}</strong></td><td style={{ padding: 9 }}>{order.orderDate ? new Date(`${String(order.orderDate).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN") : "—"}</td><td style={{ padding: 9 }}>{order.status}</td><td style={{ padding: 9, textAlign: "right" }}>₹{Number(order.grandTotal || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>)}</tbody></table></div> : <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>No approved Purchase Orders yet.</p>}
        </section>
      </div> : <form onSubmit={save} style={{ display: "grid", gap: 16 }}>
        <section style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Basic Information</h3>
          {field("name", "Vendor Name", { required: true, autoFocus: true, maxLength: 160 })}
          {field("code", "Vendor Code", { required: true, uppercase: true, maxLength: 40, hint: "Unique within your school." })}
          {selectField("vendorType", "Vendor Type", VENDOR_TYPES, true)}
          {field("contactPerson", "Contact Person", { maxLength: 160 })}
          {field("mobile", "Mobile Number", { required: true, type: "tel", maxLength: 15, hint: "10-digit Indian mobile number." })}
          {field("alternateMobile", "Alternate Mobile Number", { type: "tel", maxLength: 15 })}
          {field("email", "Email Address", { type: "email", maxLength: 254 })}
        </section>
        <section style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Address Details</h3>
          {field("addressLine1", "Address Line 1", { required: true, maxLength: 240 })}
          {field("addressLine2", "Address Line 2", { maxLength: 240 })}
          {field("city", "City", { required: true, maxLength: 120 })}
          {field("state", "State", { required: true, maxLength: 120 })}
          {field("pinCode", "PIN Code", { required: true, maxLength: 6 })}
          {field("country", "Country", { required: true, maxLength: 100 })}
        </section>
        <section style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Business and Bank Details</h3>
          {field("gstNumber", "GST Number", { uppercase: true, maxLength: 15 })}
          {field("panNumber", "PAN Number", { uppercase: true, maxLength: 10 })}
          {field("website", "Website", { maxLength: 300 })}
          {field("bankName", "Bank Name", { maxLength: 160 })}
          {field("bankAccountHolderName", "Bank Account Holder Name", { maxLength: 160 })}
          {field("accountNumber", "Account Number", { maxLength: 34 })}
          {field("ifscCode", "IFSC Code", { uppercase: true, maxLength: 11 })}
        </section>
        <section style={sectionStyle}>
          <h3 style={sectionTitleStyle}>Additional Information</h3>
          <FormField label="Remarks" error={errors.remarks}><Textarea value={form.remarks} maxLength={4000} invalid={Boolean(errors.remarks)} onChange={(event) => setForm((current) => ({ ...current, remarks: event.target.value }))} /></FormField>
          {selectField("isActive", "Status", [["true", "Active"], ["false", "Inactive"]])}
        </section>
      </form>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
