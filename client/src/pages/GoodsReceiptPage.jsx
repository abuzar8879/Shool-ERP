import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Eye, FileDown, Pencil, Plus, Printer, RefreshCw, Search, Send, X } from "lucide-react";
import { Button, DataTable, DatePicker, FormField, Input, Pagination, Select, SideDrawer, StatusBadge, Textarea, ToastNotification } from "../components/ui/index.js";
import { request } from "../utils/api.js";

const PAGE_SIZE = 10;
const today = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const EMPTY_FILTERS = { fromDate: "", toDate: "", vendorId: "ALL", status: "ALL", grnNumber: "" };
const emptyForm = () => ({ purchaseOrderId: "", storeId: "", receivedDate: today(), vendorInvoiceNumber: "", invoiceDate: today(), remarks: "", items: [] });
const currency = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dateLabel = (value) => value ? new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN") : "—";
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const fieldsForError = (error) => Object.fromEntries((error.details || []).map((entry) => [entry.path, entry.message]));

function printableHtml(grn, schoolName) {
  const rows = (grn.items || []).map((item, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(item.itemNameSnapshot || item.purchaseOrderItem?.itemNameSnapshot)} (${escapeHtml(item.itemCodeSnapshot || item.purchaseOrderItem?.itemCodeSnapshot)})</td><td class="num">${Number(item.receivedNow).toFixed(3)} ${escapeHtml(item.purchaseOrderItem?.unitCodeSnapshot)}</td><td class="num">${Number(item.acceptedQuantity).toFixed(3)}</td><td class="num">${Number(item.rejectedQuantity).toFixed(3)}</td><td>${escapeHtml(item.rejectionReason || "—")}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(grn.grnNumber)}</title><style>*{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#172b4d;margin:28px}header{text-align:center;border-bottom:2px solid #2563eb;padding-bottom:13px;margin-bottom:16px}h1{font-size:22px;margin:0 0 7px}h2{font-size:18px;margin:0}.meta{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px;margin-bottom:20px}.meta div{border-bottom:1px solid #d7dee8;padding:8px 0}b{display:inline-block;min-width:145px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;vertical-align:top}th{background:#eef3f8}.num{text-align:right;white-space:nowrap}.note{margin-top:18px;border:1px solid #d7dee8;padding:12px;white-space:pre-wrap}.sign{display:flex;justify-content:space-between;margin-top:65px}.sign span{width:28%;text-align:center;border-top:1px solid #334155;padding-top:7px}.actions{text-align:right;margin-bottom:16px}.actions button{padding:8px 12px;background:white;border:1px solid #cbd5e1;border-radius:6px}@page{size:A4 portrait;margin:12mm}@media print{body{margin:0}.actions{display:none}thead{display:table-header-group}tr{page-break-inside:avoid}}</style></head><body><div class="actions"><button onclick="window.print()">Print / Save as PDF</button></div><header><h1>${escapeHtml(schoolName || "PowerStudent School")}</h1><h2>Goods Receipt Note</h2></header><section class="meta"><div><b>GRN Number</b> ${escapeHtml(grn.grnNumber)}</div><div><b>Status</b> ${escapeHtml(grn.status)}</div><div><b>Received Date</b> ${dateLabel(grn.receivedDate)}</div><div><b>Purchase Order</b> ${escapeHtml(grn.purchaseOrder?.poNumber)}</div><div><b>Vendor</b> ${escapeHtml(grn.vendor?.name)} (${escapeHtml(grn.vendor?.code)})</div><div><b>Store</b> ${escapeHtml(grn.store?.name)} (${escapeHtml(grn.store?.code)})</div><div><b>Vendor Invoice</b> ${escapeHtml(grn.vendorInvoiceNumber)}</div><div><b>Invoice Date</b> ${dateLabel(grn.invoiceDate)}</div></section><table><thead><tr><th>Sr.</th><th>Item</th><th>Received Now</th><th>Accepted</th><th>Rejected</th><th>Rejection Reason</th></tr></thead><tbody>${rows}</tbody></table>${grn.remarks ? `<section class="note"><b>Remarks</b><br>${escapeHtml(grn.remarks)}</section>` : ""}<footer class="sign"><span>Received By</span><span>Store In-charge</span><span>Authorised By</span></footer></body></html>`;
}

export default function GoodsReceiptPage() {
  const [rows, setRows] = useState([]); const [total, setTotal] = useState(0); const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(EMPTY_FILTERS); const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [options, setOptions] = useState({ purchaseOrders: [], stores: [] }); const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false); const [mode, setMode] = useState("create"); const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(emptyForm); const [errors, setErrors] = useState({}); const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(""); const [toastTone, setToastTone] = useState("success");
  const loadOptions = useCallback(async () => { try { setOptions(await request("/api/inventory/grn/options")); } catch (error) { setToastTone("error"); setToast(error.message || "Could not load GRN options."); } }, []);
  useEffect(() => { loadOptions(); }, [loadOptions]);
  const load = useCallback(async () => { setLoading(true); try {
    const query = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), status: applied.status });
    if (applied.fromDate) query.set("fromDate", applied.fromDate); if (applied.toDate) query.set("toDate", applied.toDate);
    if (applied.vendorId !== "ALL") query.set("vendorId", applied.vendorId); if (applied.grnNumber.trim()) query.set("grnNumber", applied.grnNumber.trim());
    const result = await request(`/api/inventory/grn?${query}`); setRows(result.items || []); setTotal(result.total || 0);
  } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Goods Receipts."); } finally { setLoading(false); } }, [applied, page]);
  useEffect(() => { load(); }, [load]);

  const selectOrder = (poId, previousItems = []) => {
    const po = options.purchaseOrders.find((entry) => entry.id === poId);
    setForm((current) => ({ ...current, purchaseOrderId: poId, items: po ? po.items.map((item) => {
      const previous = previousItems.find((line) => line.purchaseOrderItemId === item.id);
      return previous || { purchaseOrderItemId: item.id, receivedNow: "", acceptedQuantity: "", rejectedQuantity: "", rejectionReason: "", itemName: item.itemName, itemCode: item.itemCode, unitCode: item.unitCode, itemType: item.itemType, ordered: item.ordered, alreadyReceived: item.alreadyReceived, pending: item.pending };
    }) : [] }));
  };
  const setItem = (index, patch) => setForm((current) => ({ ...current, items: current.items.map((item, rowIndex) => rowIndex === index ? { ...item, ...patch } : item) }));
  const openCreate = () => { setSelected(null); setMode("create"); setForm(emptyForm()); setErrors({}); setOpen(true); };
  const openEdit = async (row) => { try { const detail = await request(`/api/inventory/grn/${row.id}`); if (detail.status !== "DRAFT") return;
    setSelected(detail); setMode("edit");
    const savedItems = (detail.items || []).map((line) => ({ purchaseOrderItemId: line.purchaseOrderItemId, receivedNow: String(line.receivedNow), acceptedQuantity: String(line.acceptedQuantity), rejectedQuantity: String(line.rejectedQuantity), rejectionReason: line.rejectionReason || "" }));
    setForm({ purchaseOrderId: detail.purchaseOrderId, storeId: detail.storeId, receivedDate: detail.receivedDate, vendorInvoiceNumber: detail.vendorInvoiceNumber, invoiceDate: detail.invoiceDate, remarks: detail.remarks || "", items: [] });
    const po = options.purchaseOrders.find((entry) => entry.id === detail.purchaseOrderId);
    if (po) setForm((current) => ({ ...current, items: po.items.map((item) => ({ ...item, purchaseOrderItemId: item.id, receivedNow: "", acceptedQuantity: "", rejectedQuantity: "", rejectionReason: "", ...savedItems.find((line) => line.purchaseOrderItemId === item.id) })) }));
    else setForm((current) => ({ ...current, items: savedItems.map((line) => { const poLine = detail.items.find((item) => item.purchaseOrderItemId === line.purchaseOrderItemId); return { ...line, itemName: poLine?.purchaseOrderItem?.itemNameSnapshot, itemCode: poLine?.purchaseOrderItem?.itemCodeSnapshot, unitCode: poLine?.purchaseOrderItem?.unitCodeSnapshot, itemType: poLine?.itemTypeSnapshot, ordered: poLine?.purchaseOrderItem?.quantity, alreadyReceived: poLine?.alreadyReceived, pending: poLine?.pendingQuantity }; }) }));
    setErrors({}); setOpen(true);
  } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Goods Receipt."); } };
  const openView = async (row) => { try { setSelected(await request(`/api/inventory/grn/${row.id}`)); setMode("view"); setOpen(true); } catch (error) { setToastTone("error"); setToast(error.message || "Could not load Goods Receipt."); } };
  const save = async (event) => { event?.preventDefault(); setSaving(true); setErrors({});
    const body = { ...form, items: form.items.filter((item) => Number(item.receivedNow) > 0).map(({ purchaseOrderItemId, receivedNow, acceptedQuantity, rejectedQuantity, rejectionReason }) => ({ purchaseOrderItemId, receivedNow, acceptedQuantity, rejectedQuantity, rejectionReason })) };
    try { const result = await request(mode === "edit" ? `/api/inventory/grn/${selected.id}` : "/api/inventory/grn", { method: mode === "edit" ? "PATCH" : "POST", body: JSON.stringify(body) });
      setSelected(result); setMode("view"); setToastTone("success"); setToast(mode === "edit" ? "Draft GRN updated." : `Draft ${result.grnNumber} created.`); await load(); await loadOptions();
    } catch (error) { setErrors(fieldsForError(error)); setToastTone("error"); setToast(error.message || "Could not save Goods Receipt."); }
    finally { setSaving(false); }
  };
  const post = async (receipt) => { setSaving(true); try { const result = await request(`/api/inventory/grn/${receipt.id}/post`, { method: "POST", body: "{}" });
      setSelected(result); setMode("view"); setToastTone("success"); setToast(`${result.grnNumber} posted. Accepted consumables were added to stock.`); await load(); await loadOptions();
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not post Goods Receipt."); }
    finally { setSaving(false); } };
  const print = async (receipt, pdf = false) => { const target = window.open("", "_blank"); if (!target) { setToastTone("error"); setToast("Allow pop-ups to print the Goods Receipt."); return; }
    try { const detail = receipt.items ? receipt : await request(`/api/inventory/grn/${receipt.id}`); target.document.open(); target.document.write(printableHtml(detail, window.localStorage.getItem("ps-school-name") || "PowerStudent School")); target.document.close(); target.focus(); setTimeout(() => target.print(), 350); if (pdf) target.document.title = `${detail.grnNumber}-PDF`; }
    catch (error) { target.close(); setToastTone("error"); setToast(error.message || "Could not open the Goods Receipt."); } };

  const vendors = useMemo(() => { const map = new Map(); for (const po of options.purchaseOrders) if (po.vendor) map.set(po.vendor.id, po.vendor); return [...map.values()]; }, [options.purchaseOrders]);
  const columns = useMemo(() => [
    { key: "grnNumber", label: "GRN No", render: (row) => <strong>{row.grnNumber}</strong> }, { key: "receivedDate", label: "Date", render: (row) => dateLabel(row.receivedDate) },
    { key: "purchaseOrder", label: "PO No", render: (row) => row.purchaseOrder?.poNumber || "—" }, { key: "vendor", label: "Vendor", render: (row) => row.vendor?.name || "—" },
    { key: "store", label: "Store", render: (row) => row.store?.name || "—" }, { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.status === "POSTED" ? "active" : "neutral"}>{row.status}</StatusBadge> },
    { key: "actions", label: "Actions", render: (row) => <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}><Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={(event) => { event.stopPropagation(); openView(row); }}>View</Button>{row.status === "DRAFT" && <><Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={(event) => { event.stopPropagation(); openEdit(row); }}>Edit</Button><Button size="sm" variant="ghost" icon={<Check size={14} />} onClick={(event) => { event.stopPropagation(); post(row); }}>Post</Button></>}<Button size="sm" variant="ghost" icon={<Printer size={14} />} onClick={(event) => { event.stopPropagation(); print(row); }}>Print</Button><Button size="sm" variant="ghost" icon={<FileDown size={14} />} onClick={(event) => { event.stopPropagation(); print(row, true); }}>PDF</Button></div> },
  ], []);
  const footer = mode === "view" && selected ? <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>{selected.status === "DRAFT" && <><Button variant="secondary" icon={<Pencil size={15} />} onClick={() => openEdit(selected)}>Edit</Button><Button variant="primary" loading={saving} icon={<Check size={15} />} onClick={() => post(selected)}>Post GRN</Button></>}<Button variant="secondary" icon={<Printer size={15} />} onClick={() => print(selected)}>Print</Button><Button variant="secondary" icon={<FileDown size={15} />} onClick={() => print(selected, true)}>Download PDF</Button></div> : <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" loading={saving} onClick={save}>Save Draft</Button></div>;

  const selectedPO = options.purchaseOrders.find((po) => po.id === form.purchaseOrderId);
  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}><div><h1>Goods Receipt (GRN)</h1><p>Record received quantities and post accepted consumables into stock.</p></div><Button variant="primary" icon={<Plus size={16} />} onClick={openCreate} disabled={!options.purchaseOrders.length}>New Goods Receipt</Button></div>
    <section className="ps-card" style={{ padding: 16, marginBottom: 14 }}><div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
      <DatePicker aria-label="From Date" style={{ width: 148, height: 42 }} value={filters.fromDate} onChange={(event) => setFilters({ ...filters, fromDate: event.target.value })} /><DatePicker aria-label="To Date" style={{ width: 148, height: 42 }} value={filters.toDate} onChange={(event) => setFilters({ ...filters, toDate: event.target.value })} />
      <Select aria-label="Filter by Vendor" style={{ width: 190, height: 42 }} value={filters.vendorId} onChange={(event) => setFilters({ ...filters, vendorId: event.target.value })}><option value="ALL">All Vendors</option>{vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}</Select>
      <Select aria-label="Filter by Status" style={{ width: 140, height: 42 }} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="ALL">All Statuses</option><option value="DRAFT">Draft</option><option value="POSTED">Posted</option></Select>
      <Input aria-label="Filter by GRN Number" style={{ width: 170, height: 42 }} placeholder="GRN Number" value={filters.grnNumber} onChange={(event) => setFilters({ ...filters, grnNumber: event.target.value })} /><Button variant="primary" style={{ height: 42 }} icon={<Search size={14} />} onClick={() => { setPage(1); setApplied(filters); }}>Search</Button><Button variant="secondary" style={{ height: 42 }} icon={<RefreshCw size={14} />} onClick={() => { setFilters(EMPTY_FILTERS); setApplied(EMPTY_FILTERS); setPage(1); }}>Reset</Button>
    </div></section>
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}><DataTable columns={columns} rows={rows} loading={loading} emptyTitle="No Goods Receipts found" emptyDescription="Select an approved Purchase Order with pending quantity to receive goods." /><div style={{ padding: "0 16px 14px" }}><Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} /></div></section>

    <SideDrawer open={open} title={mode === "create" ? "New Goods Receipt" : mode === "edit" ? "Edit Draft GRN" : "Goods Receipt Details"} subtitle={selected?.grnNumber || "Stock Inward"} onClose={() => setOpen(false)} footer={footer}>
      {mode === "view" && selected ? <div style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(175px,1fr))", gap: 12 }}>{[["GRN Number", selected.grnNumber], ["Status", selected.status], ["Received Date", dateLabel(selected.receivedDate)], ["Purchase Order", selected.purchaseOrder?.poNumber], ["Vendor", selected.vendor?.name], ["Vendor Invoice", selected.vendorInvoiceNumber], ["Invoice Date", dateLabel(selected.invoiceDate)], ["Store", selected.store?.name]].map(([label, value]) => <div key={label}><small style={{ color: "var(--text-muted)" }}>{label}</small><div style={{ fontWeight: 650 }}>{value || "—"}</div></div>)}</div>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr style={{ background: "#edf2f7", textAlign: "left" }}>{["Item", "Ordered", "Already Accepted", "Received Now", "Accepted", "Rejected", "Rejection Reason", "Disposition"].map((label) => <th key={label} style={{ padding: 8 }}>{label}</th>)}</tr></thead><tbody>{selected.items.map((item) => <tr key={item.id} style={{ borderTop: "1px solid var(--border)" }}><td style={{ padding: 8 }}>{item.purchaseOrderItem?.itemNameSnapshot} ({item.purchaseOrderItem?.itemCodeSnapshot})</td><td style={{ padding: 8 }}>{Number(item.purchaseOrderItem?.quantity).toFixed(3)}</td><td style={{ padding: 8 }}>{Number(item.alreadyReceived).toFixed(3)}</td><td style={{ padding: 8 }}>{Number(item.receivedNow).toFixed(3)}</td><td style={{ padding: 8 }}>{Number(item.acceptedQuantity).toFixed(3)}</td><td style={{ padding: 8 }}>{Number(item.rejectedQuantity).toFixed(3)}</td><td style={{ padding: 8 }}>{item.rejectionReason || "—"}</td><td style={{ padding: 8 }}>{item.assetRegistrationPending ? "Pending asset registration" : item.itemTypeSnapshot === "CONSUMABLE" && selected.status === "POSTED" && Number(item.acceptedQuantity) > 0 ? "Added to stock" : "—"}</td></tr>)}</tbody></table></div>
        {selected.remarks && <p><b>Remarks:</b> {selected.remarks}</p>}
      </div> : <form onSubmit={save} style={{ display: "grid", gap: 13 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 11 }}>
          <FormField label="Approved Purchase Order" required error={errors.purchaseOrderId}><Select value={form.purchaseOrderId} invalid={Boolean(errors.purchaseOrderId)} onChange={(event) => selectOrder(event.target.value)}><option value="">Select Purchase Order</option>{options.purchaseOrders.map((po) => <option key={po.id} value={po.id}>{po.poNumber} · {po.vendor?.name}</option>)}{mode === "edit" && !options.purchaseOrders.some((po) => po.id === form.purchaseOrderId) && <option value={form.purchaseOrderId}>{selected?.purchaseOrder?.poNumber}</option>}</Select></FormField>
          <FormField label="Received Date" required error={errors.receivedDate}><DatePicker value={form.receivedDate} invalid={Boolean(errors.receivedDate)} onChange={(event) => setForm({ ...form, receivedDate: event.target.value })} /></FormField>
          <FormField label="Store" required error={errors.storeId}><Select value={form.storeId} invalid={Boolean(errors.storeId)} onChange={(event) => setForm({ ...form, storeId: event.target.value })}><option value="">Select Store</option>{options.stores.map((store) => <option key={store.id} value={store.id}>{store.name} ({store.code})</option>)}</Select></FormField>
          <FormField label="Vendor Invoice Number" required error={errors.vendorInvoiceNumber}><Input value={form.vendorInvoiceNumber} maxLength={100} invalid={Boolean(errors.vendorInvoiceNumber)} onChange={(event) => setForm({ ...form, vendorInvoiceNumber: event.target.value })} /></FormField>
          <FormField label="Invoice Date" required error={errors.invoiceDate}><DatePicker value={form.invoiceDate} invalid={Boolean(errors.invoiceDate)} onChange={(event) => setForm({ ...form, invoiceDate: event.target.value })} /></FormField>
        </div>
        {selectedPO && <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Vendor: <b>{selectedPO.vendor?.name}</b> · PO delivery store: {selectedPO.deliveryStore?.name || "—"}</div>}
        <section style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12 }}><h3 style={{ fontSize: 14, margin: "0 0 10px" }}>Received Items</h3>
          {!form.items.length ? <p style={{ color: "var(--text-muted)" }}>Choose an approved Purchase Order with pending quantity.</p> : <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 850, fontSize: 13 }}><thead><tr style={{ background: "#edf2f7", textAlign: "left" }}>{["Item", "Ordered", "Already Accepted", "Pending", "Received Now", "Accepted", "Rejected", "Reason"].map((label) => <th key={label} style={{ padding: 7 }}>{label}</th>)}</tr></thead><tbody>{form.items.map((item, index) => <tr key={item.purchaseOrderItemId} style={{ borderTop: "1px solid var(--border)" }}>
            <td style={{ padding: 7, minWidth: 145 }}><b>{item.itemName}</b><small style={{ display: "block", color: "var(--text-muted)" }}>{item.itemCode} · {item.unitCode}{item.itemType === "FIXED_ASSET" ? " · Asset" : ""}</small></td>
            <td style={{ padding: 7 }}>{Number(item.ordered).toFixed(3)}</td><td style={{ padding: 7 }}>{Number(item.alreadyReceived).toFixed(3)}</td><td style={{ padding: 7 }}>{Number(item.pending).toFixed(3)}</td>
            {["receivedNow", "acceptedQuantity", "rejectedQuantity"].map((key) => <td key={key} style={{ padding: 7, minWidth: 92 }}><Input aria-label={`${item.itemName} ${key}`} type="number" min="0" step="0.001" value={item[key]} invalid={Boolean(errors[`items.${index}.${key}`])} onChange={(event) => setItem(index, { [key]: event.target.value })} /></td>)}
            <td style={{ padding: 7, minWidth: 150 }}><Input aria-label={`${item.itemName} rejection reason`} value={item.rejectionReason} invalid={Boolean(errors[`items.${index}.rejectionReason`])} onChange={(event) => setItem(index, { rejectionReason: event.target.value })} /></td>
          </tr>)}</tbody></table></div>}
          {Object.entries(errors).filter(([key]) => key.startsWith("items.")).map(([key, message]) => <p key={key} style={{ color: "var(--danger)", margin: "7px 0 0", fontSize: 12 }}>{message}</p>)}
          <p style={{ color: "var(--text-muted)", fontSize: 12, margin: "10px 0 0" }}>Accepted quantity adds consumables to stock when posted. Accepted fixed assets remain pending asset registration. Rejected quantity does not reduce the remaining accepted order quantity.</p>
        </section>
        <FormField label="Remarks"><Textarea value={form.remarks} onChange={(event) => setForm({ ...form, remarks: event.target.value })} /></FormField>
      </form>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
