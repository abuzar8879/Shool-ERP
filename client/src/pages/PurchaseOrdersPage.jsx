import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Ban, Check, Eye, FileDown, Pencil, Plus, Printer, RefreshCw, Search, Send, X } from "lucide-react";
import { Button, DataTable, DatePicker, FormField, Input, Pagination, Select, SideDrawer, StatusBadge, Textarea, ToastNotification } from "../components/ui/index.js";
import { request } from "../utils/api.js";

const PAGE_SIZE = 10;
const today = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const EMPTY_FILTERS = { fromDate: "", toDate: "", vendorId: "ALL", status: "ALL", poNumber: "" };
const emptyForm = () => ({ requisitionId: "", vendorId: "", orderDate: today(), expectedDeliveryDate: today(), deliveryStoreId: "", terms: "", remarks: "", items: [] });
const STATUS_OPTIONS = ["ALL", "DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"];
const currency = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dateLabel = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN") : "—";
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const errorFields = (error) => Object.fromEntries((error.details || []).map((entry) => [entry.path, entry.message]));
const preview = (item) => { const subtotal = Number(item.quantity || 0) * Number(item.rate || 0); const tax = subtotal * Number(item.taxPercent || 0) / 100; return { subtotal, tax, total: subtotal + tax }; };

function makeDocument(order, schoolName, pdf = false) {
  const rows = (order.items || []).map((item, index) => `<tr><td>${index + 1}</td><td>${esc(item.itemNameSnapshot)} (${esc(item.itemCodeSnapshot)})</td><td>${esc(item.quantity)} ${esc(item.unitCodeSnapshot)}</td><td class="num">${currency(item.rate)}</td><td class="num">${Number(item.taxPercent).toFixed(2)}%</td><td class="num">${currency(item.lineTotal)}</td></tr>`).join("");
  const vendor = order.vendor || {};
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(order.poNumber)}</title><style>
    *{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#172b4d;margin:28px}.head{text-align:center;border-bottom:2px solid #1d4ed8;padding:0 0 14px;margin-bottom:20px}.head h1{font-size:23px;margin:0 0 7px}.head h2{font-size:19px;margin:0}.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px 22px;margin-bottom:18px}.meta div{padding:8px 0;border-bottom:1px solid #d8e0ea}.meta b{display:inline-block;min-width:155px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccd5e1;padding:8px;text-align:left}th{background:#eef3f8}.num{text-align:right;white-space:nowrap}.totals{margin:18px 0 0 auto;width:330px}.grand{font-size:16px;font-weight:700;background:#eff6ff}.terms{margin-top:18px;border:1px solid #d6deea;padding:12px;white-space:pre-wrap}.sign{display:flex;justify-content:space-between;margin-top:65px}.sign span{border-top:1px solid #334155;padding-top:7px;width:28%;text-align:center}.actions{display:flex;justify-content:flex-end;gap:8px;margin:0 0 20px}.actions button{padding:8px 13px;border:1px solid #cbd5e1;background:white;border-radius:7px;cursor:pointer}@page{size:A4 portrait;margin:12mm}@media print{body{margin:0}.actions{display:none}tr{page-break-inside:avoid}thead{display:table-header-group}}</style></head><body>
    ${pdf ? "" : `<div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div>`}<header class="head"><h1>${esc(schoolName || "School")}</h1><h2>Purchase Order</h2></header>
    <section class="meta"><div><b>PO Number</b> ${esc(order.poNumber)}</div><div><b>Status</b> ${esc(order.status)}</div><div><b>PO Date</b> ${dateLabel(order.orderDate)}</div><div><b>Expected Delivery</b> ${dateLabel(order.expectedDeliveryDate)}</div><div><b>Vendor</b> ${esc(vendor.name)} (${esc(vendor.code)})</div><div><b>Delivery Store</b> ${esc(order.deliveryStore?.name)} (${esc(order.deliveryStore?.code)})</div><div><b>Vendor Address</b> ${esc([vendor.addressLine1, vendor.addressLine2, vendor.city, vendor.state, vendor.pinCode, vendor.country].filter(Boolean).join(", "))}</div><div><b>Requisition</b> ${esc(order.requisition?.requisitionNumber)}</div></section>
    <table><thead><tr><th>Sr.</th><th>Item</th><th>Quantity</th><th class="num">Rate</th><th class="num">Tax</th><th class="num">Line Total</th></tr></thead><tbody>${rows}</tbody></table><table class="totals"><tbody><tr><td>Subtotal</td><td class="num">${currency(order.subtotal)}</td></tr><tr><td>Tax</td><td class="num">${currency(order.taxTotal)}</td></tr><tr class="grand"><td>Grand Total</td><td class="num">${currency(order.grandTotal)}</td></tr></tbody></table>${order.terms ? `<section class="terms"><b>Terms and Conditions</b><br>${esc(order.terms)}</section>` : ""}${order.remarks ? `<section class="terms"><b>Remarks</b><br>${esc(order.remarks)}</section>` : ""}<footer class="sign"><span>Prepared By</span><span>Authorised By</span><span>Vendor Acceptance</span></footer></body></html>`;
  return html;
}

export default function PurchaseOrdersPage() {
  const [rows, setRows] = useState([]); const [total, setTotal] = useState(0); const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(EMPTY_FILTERS); const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [options, setOptions] = useState({ vendors: [], stores: [], requisitions: [] }); const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false); const [mode, setMode] = useState("create"); const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm); const [errors, setErrors] = useState({}); const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState(""); const [reasonAction, setReasonAction] = useState(""); const [toast, setToast] = useState(""); const [toastTone, setToastTone] = useState("success");

  const loadOptions = useCallback(async () => { try { setOptions(await request("/api/inventory/purchase-orders/options")); } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Purchase Order options."); } }, []);
  useEffect(() => { loadOptions(); }, [loadOptions]);
  const load = useCallback(async () => {
    setLoading(true);
    try { const query = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), status: applied.status });
      if (applied.fromDate) query.set("fromDate", applied.fromDate); if (applied.toDate) query.set("toDate", applied.toDate);
      if (applied.vendorId !== "ALL") query.set("vendorId", applied.vendorId); if (applied.poNumber.trim()) query.set("poNumber", applied.poNumber.trim());
      const result = await request(`/api/inventory/purchase-orders?${query}`); setRows(result.items || []); setTotal(result.total || 0);
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Purchase Orders."); }
    finally { setLoading(false); }
  }, [applied, page]);
  useEffect(() => { load(); }, [load]);

  const setItem = (index, patch) => setForm((current) => ({ ...current, items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item) }));
  const openCreate = async () => { await loadOptions(); setSelected(null); setMode("create"); setForm(emptyForm()); setErrors({}); setReasonAction(""); setOpen(true); };
  const openEdit = async (row) => { try { const detail = await request(`/api/inventory/purchase-orders/${row.id}`); if (detail.status !== "DRAFT") return;
    setSelected(detail); setMode("edit"); setForm({ requisitionId: detail.requisitionId, vendorId: detail.vendorId, orderDate: detail.orderDate, expectedDeliveryDate: detail.expectedDeliveryDate, deliveryStoreId: detail.deliveryStoreId, terms: detail.terms || "", remarks: detail.remarks || "", items: detail.items.map((item) => ({ requisitionItemId: item.requisitionItemId, quantity: String(item.quantity), rate: String(item.rate), taxPercent: String(item.taxPercent) })) }); setErrors({}); setOpen(true);
  } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Purchase Order."); } };
  const openView = async (row) => { try { setSelected(await request(`/api/inventory/purchase-orders/${row.id}`)); setMode("view"); setReasonAction(""); setReason(""); setOpen(true); } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Purchase Order."); } };

  const save = async (event) => { event?.preventDefault(); setSaving(true); setErrors({});
    try { const url = mode === "edit" ? `/api/inventory/purchase-orders/${selected.id}` : "/api/inventory/purchase-orders";
      const result = await request(url, { method: mode === "edit" ? "PATCH" : "POST", body: JSON.stringify(form) });
      setSelected(result); setMode("view"); setToastTone("success"); setToast(mode === "edit" ? "Draft Purchase Order updated." : `Draft ${result.poNumber} created.`); await load(); await loadOptions();
    } catch (error) { setErrors(errorFields(error)); setToastTone("error"); setToast(error.message || "Could not save Purchase Order."); }
    finally { setSaving(false); }
  };
  const act = async (action, actionReason = "") => { if (!selected) return; setSaving(true);
    try { const result = await request(`/api/inventory/purchase-orders/${selected.id}/${action}`, { method: "POST", body: JSON.stringify(actionReason ? { reason: actionReason } : {}) });
      setSelected(result); setReasonAction(""); setReason(""); setToastTone("success"); setToast(`${result.poNumber}: ${result.status.toLowerCase()}.`); await load(); await loadOptions();
    } catch (error) { setToastTone("error"); setToast(error.message || `Could not ${action} Purchase Order.`); }
    finally { setSaving(false); }
  };
  const confirmReason = async () => { if (!reason.trim()) { setErrors({ reason: "A reason is required." }); return; } await act(reasonAction, reason.trim()); };
  const printOrder = async (row, pdf = false) => { const target = window.open("", "_blank"); if (!target) { setToastTone("error"); setToast("Allow pop-ups to view the Purchase Order."); return; }
    try { const detail = row.items ? row : await request(`/api/inventory/purchase-orders/${row.id}`); if (detail.status !== "APPROVED") { target.close(); setToastTone("error"); setToast("Only approved Purchase Orders can be printed or saved as PDF."); return; }
      target.document.open(); target.document.write(makeDocument(detail, window.localStorage.getItem("ps-school-name") || "PowerStudent School", pdf)); target.document.close(); target.focus(); setTimeout(() => target.print(), 350);
    } catch (error) { target.close(); setToastTone("error"); setToast(error.message || "Could not open the Purchase Order."); } };

  const columns = useMemo(() => [
    { key: "poNumber", label: "PO No", render: (row) => <strong>{row.poNumber}</strong> },
    { key: "orderDate", label: "Date", render: (row) => dateLabel(row.orderDate) },
    { key: "vendor", label: "Vendor", render: (row) => row.vendor?.name || "—" },
    { key: "requisition", label: "Requisition No", render: (row) => row.requisition?.requisitionNumber || "—" },
    { key: "grandTotal", label: "Total", render: (row) => <strong>{currency(row.grandTotal)}</strong> },
    { key: "status", label: "Status", render: (row) => <div style={{ display: "grid", justifyItems: "start", gap: 3 }}><StatusBadge tone={row.status === "SUBMITTED" ? "blue" : row.status.toLowerCase()}>{row.status}</StatusBadge>{row.receiptStatus && row.receiptStatus !== "NOT_RECEIVED" && <small style={{ color: "var(--text-muted)" }}>{row.receiptStatus === "FULLY_RECEIVED" ? "Fully Received" : "Partially Received"}</small>}</div> },
    { key: "actions", label: "Actions", render: (row) => <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
      <Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={(event) => { event.stopPropagation(); openView(row); }}>View</Button>
      {row.status === "DRAFT" && <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={(event) => { event.stopPropagation(); openEdit(row); }}>Edit</Button>}
      {row.status === "APPROVED" && <><Button size="sm" variant="ghost" icon={<Printer size={14} />} onClick={(event) => { event.stopPropagation(); printOrder(row); }}>Print</Button><Button size="sm" variant="ghost" icon={<FileDown size={14} />} onClick={(event) => { event.stopPropagation(); printOrder(row, true); }}>PDF</Button></>}
    </div> },
  ], []);

  const sourceRequisition = options.requisitions.find((entry) => entry.id === form.requisitionId) || (selected?.requisitionId === form.requisitionId ? { id: form.requisitionId, items: selected.items.map((item) => ({ id: item.requisitionItemId, itemNameSnapshot: item.itemNameSnapshot, itemCodeSnapshot: item.itemCodeSnapshot, unitNameSnapshot: item.unitNameSnapshot, unitCodeSnapshot: item.unitCodeSnapshot, quantity: item.quantity, remainingQuantity: item.quantity })) } : null);
  const eligibleItems = sourceRequisition?.items || [];
  const totals = form.items.reduce((acc, item) => { const line = preview(item); acc.subtotal += line.subtotal; acc.tax += line.tax; return acc; }, { subtotal: 0, tax: 0 });

  const footer = mode === "view" && selected ? <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
    {selected.status === "APPROVED" && <><Button variant="secondary" icon={<Printer size={15} />} onClick={() => printOrder(selected)}>Print</Button><Button variant="secondary" icon={<FileDown size={15} />} onClick={() => printOrder(selected, true)}>Download PDF</Button></>}
    {selected.status === "DRAFT" && <><Button variant="secondary" icon={<Pencil size={15} />} onClick={() => openEdit(selected)}>Edit</Button><Button variant="secondary" icon={<Send size={15} />} onClick={() => act("submit")}>Submit</Button></>}
    {selected.status === "SUBMITTED" && selected.canReview && <><Button variant="secondary" icon={<Check size={15} />} onClick={() => act("approve")}>Approve</Button><Button variant="secondary" icon={<X size={15} />} onClick={() => { setReasonAction("reject"); setReason(""); }}>Reject</Button></>}
    {["DRAFT", "SUBMITTED", "APPROVED"].includes(selected.status) && <Button variant="secondary" icon={<Ban size={15} />} onClick={() => { setReasonAction("cancel"); setReason(""); }}>Cancel</Button>}
  </div> : <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><Button variant="secondary" onClick={() => setOpen(false)}>Close</Button><Button variant="primary" loading={saving} onClick={save}>Save Draft</Button></div>;

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Purchase Orders</h1><p>Create and review purchase orders from approved requisitions.</p></div><Button variant="primary" icon={<Plus size={16} />} onClick={openCreate}>Create Purchase Order</Button></div>
    <section className="ps-card" style={{ padding: 16, marginBottom: 14 }}><div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
      <DatePicker aria-label="From Date" style={{ width: 148, height: 42 }} value={filters.fromDate} onChange={(event) => setFilters({ ...filters, fromDate: event.target.value })} />
      <DatePicker aria-label="To Date" style={{ width: 148, height: 42 }} value={filters.toDate} onChange={(event) => setFilters({ ...filters, toDate: event.target.value })} />
      <Select aria-label="Filter by Vendor" style={{ width: 190, height: 42 }} value={filters.vendorId} onChange={(event) => setFilters({ ...filters, vendorId: event.target.value })}><option value="ALL">All Vendors</option>{options.vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}</Select>
      <Select aria-label="Filter by Status" style={{ width: 150, height: 42 }} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>{STATUS_OPTIONS.map((value) => <option key={value} value={value}>{value === "ALL" ? "All Statuses" : value[0] + value.slice(1).toLowerCase()}</option>)}</Select>
      <Input aria-label="Filter by PO Number" style={{ width: 170, height: 42 }} placeholder="PO Number" value={filters.poNumber} onChange={(event) => setFilters({ ...filters, poNumber: event.target.value })} />
      <Button variant="primary" style={{ height: 42 }} icon={<Search size={14} />} onClick={() => { setPage(1); setApplied(filters); }}>Search</Button>
      <Button variant="secondary" style={{ height: 42 }} icon={<RefreshCw size={14} />} onClick={() => { setFilters(EMPTY_FILTERS); setApplied(EMPTY_FILTERS); setPage(1); }}>Reset</Button>
    </div></section>
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}><DataTable columns={columns} rows={rows} loading={loading} emptyTitle="No Purchase Orders found" emptyDescription="Create a Purchase Order from an approved requisition." /><div style={{ padding: "0 16px 14px" }}><Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} /></div></section>

    <SideDrawer open={open} title={mode === "create" ? "Create Purchase Order" : mode === "edit" ? "Edit Draft Purchase Order" : "Purchase Order Details"} subtitle={selected?.poNumber || "From approved requisition"} onClose={() => setOpen(false)} footer={footer}>
      {mode === "view" && selected ? <div style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>
          {[["PO Number", selected.poNumber], ["Status", selected.status], ["PO Date", dateLabel(selected.orderDate)], ["Expected Delivery", dateLabel(selected.expectedDeliveryDate)], ["Vendor", `${selected.vendor?.name || ""} (${selected.vendor?.code || ""})`], ["Requisition", selected.requisition?.requisitionNumber], ["Delivery Store", selected.deliveryStore?.name], ["Subtotal", currency(selected.subtotal)], ["Tax", currency(selected.taxTotal)], ["Grand Total", currency(selected.grandTotal)]].map(([label, value]) => <div key={label}><small style={{ color: "var(--text-muted)" }}>{label}</small><div style={{ fontWeight: 650 }}>{value}</div></div>)}
        </div>
        <div style={{ fontSize: 13 }}><b>Receipt Status:</b> {selected.receiptStatus === "FULLY_RECEIVED" ? "Fully Received" : selected.receiptStatus === "PARTIALLY_RECEIVED" ? "Partially Received" : "Not Received"}</div>
        <div style={{ overflowX: "auto" }}><table className="ps-table" style={{ width: "100%" }}><thead><tr><th>Item</th><th>Quantity</th><th>Rate</th><th>Tax</th><th>Line Total</th></tr></thead><tbody>{selected.items.map((item) => <tr key={item.id}><td>{item.itemNameSnapshot} <small>({item.itemCodeSnapshot})</small></td><td>{item.quantity} {item.unitCodeSnapshot}</td><td>{currency(item.rate)}</td><td>{Number(item.taxPercent).toFixed(2)}%</td><td>{currency(item.lineTotal)}</td></tr>)}</tbody></table></div>
        {selected.rejectionReason && <p><b>Rejection reason:</b> {selected.rejectionReason}</p>}{selected.cancellationReason && <p><b>Cancellation reason:</b> {selected.cancellationReason}</p>}
        {reasonAction && <section style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12 }}><FormField label={reasonAction === "reject" ? "Rejection Reason" : "Cancellation Reason"} required error={errors.reason}><Textarea value={reason} invalid={Boolean(errors.reason)} onChange={(event) => { setReason(event.target.value); setErrors({}); }} /></FormField><div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 9 }}><Button variant="secondary" onClick={() => setReasonAction("")}>Back</Button><Button variant="primary" loading={saving} onClick={confirmReason}>{reasonAction === "reject" ? "Confirm Rejection" : "Confirm Cancellation"}</Button></div></section>}
      </div> : <form onSubmit={save} style={{ display: "grid", gap: 13 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 11 }}>
          <FormField label="Approved Requisition" required error={errors.requisitionId}><Select value={form.requisitionId} invalid={Boolean(errors.requisitionId)} onChange={(event) => { setForm((current) => ({ ...current, requisitionId: event.target.value, items: [] })); setErrors({}); }}><option value="">{options.requisitions.length ? "Select approved requisition" : "No approved requisitions available"}</option>{options.requisitions.map((req) => <option key={req.id} value={req.id}>{req.requisitionNumber} · {req.departmentName}</option>)}</Select></FormField>
          <FormField label="Vendor" required error={errors.vendorId}><Select value={form.vendorId} invalid={Boolean(errors.vendorId)} onChange={(event) => setForm({ ...form, vendorId: event.target.value })}><option value="">Select vendor</option>{options.vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name} ({vendor.code})</option>)}</Select></FormField>
          <FormField label="PO Date" required error={errors.orderDate}><DatePicker value={form.orderDate} invalid={Boolean(errors.orderDate)} onChange={(event) => setForm({ ...form, orderDate: event.target.value })} /></FormField>
          <FormField label="Expected Delivery Date" required error={errors.expectedDeliveryDate}><DatePicker value={form.expectedDeliveryDate} invalid={Boolean(errors.expectedDeliveryDate)} onChange={(event) => setForm({ ...form, expectedDeliveryDate: event.target.value })} /></FormField>
          <FormField label="Delivery Store" required error={errors.deliveryStoreId}><Select value={form.deliveryStoreId} invalid={Boolean(errors.deliveryStoreId)} onChange={(event) => setForm({ ...form, deliveryStoreId: event.target.value })}><option value="">Select delivery store</option>{options.stores.map((store) => <option key={store.id} value={store.id}>{store.name} ({store.code})</option>)}</Select></FormField>
        </div>
        <section style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12 }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}><strong>Items and Pricing</strong><Button size="sm" variant="secondary" icon={<Plus size={14} />} disabled={!eligibleItems.length || form.items.length >= eligibleItems.length} onClick={() => setForm((current) => ({ ...current, items: [...current.items, { requisitionItemId: "", quantity: "", rate: "", taxPercent: "0" }] }))}>Add Item</Button></div>
          {!eligibleItems.length ? <p style={{ color: "var(--text-muted)" }}>Select an approved requisition with available quantities.</p> : form.items.map((item, index) => { const source = eligibleItems.find((entry) => entry.id === item.requisitionItemId); const line = preview(item); return <div key={`${index}-${item.requisitionItemId}`} style={{ display: "grid", gridTemplateColumns: "minmax(180px,2fr) repeat(3,minmax(90px,1fr)) minmax(105px,1fr) 34px", gap: 7, alignItems: "end", marginBottom: 9 }}>
            <FormField label={index === 0 ? "Requisition Item" : ""} required error={errors[`items.${index}.requisitionItemId`]}><Select value={item.requisitionItemId} invalid={Boolean(errors[`items.${index}.requisitionItemId`])} onChange={(event) => setItem(index, { requisitionItemId: event.target.value })}><option value="">Select item</option>{eligibleItems.map((entry) => <option key={entry.id} value={entry.id}>{entry.itemNameSnapshot} · available {Number(entry.remainingQuantity).toFixed(3)} {entry.unitCodeSnapshot}</option>)}</Select>{source && <small style={{ color: "var(--text-muted)" }}>Requested {Number(source.quantity).toFixed(3)} {source.unitCodeSnapshot}</small>}</FormField>
            <FormField label={index === 0 ? "Quantity" : ""} required error={errors[`items.${index}.quantity`]}><Input type="number" min="0.001" step="0.001" value={item.quantity} invalid={Boolean(errors[`items.${index}.quantity`])} onChange={(event) => setItem(index, { quantity: event.target.value })} /></FormField>
            <FormField label={index === 0 ? "Rate (₹)" : ""} required error={errors[`items.${index}.rate`]}><Input type="number" min="0.01" step="0.01" value={item.rate} invalid={Boolean(errors[`items.${index}.rate`])} onChange={(event) => setItem(index, { rate: event.target.value })} /></FormField>
            <FormField label={index === 0 ? "Tax %" : ""} error={errors[`items.${index}.taxPercent`]}><Input type="number" min="0" max="100" step="0.01" value={item.taxPercent} invalid={Boolean(errors[`items.${index}.taxPercent`])} onChange={(event) => setItem(index, { taxPercent: event.target.value })} /></FormField>
            <FormField label={index === 0 ? "Line Total" : ""}><Input readOnly value={currency(line.total)} /></FormField><Button size="sm" variant="ghost" aria-label="Remove item" disabled={form.items.length === 1} onClick={() => setForm((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }))}><X size={15} /></Button>
          </div>; })}
          {errors.items && <p style={{ color: "var(--danger)" }}>{errors.items}</p>}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 18, borderTop: "1px solid var(--border)", paddingTop: 10 }}><span>Subtotal: <b>{currency(totals.subtotal)}</b></span><span>Tax: <b>{currency(totals.tax)}</b></span><span>Grand Total: <b>{currency(totals.subtotal + totals.tax)}</b></span></div>
        </section>
        <FormField label="Terms and Conditions"><Textarea value={form.terms} onChange={(event) => setForm({ ...form, terms: event.target.value })} /></FormField>
        <FormField label="Remarks"><Textarea value={form.remarks} onChange={(event) => setForm({ ...form, remarks: event.target.value })} /></FormField>
      </form>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
