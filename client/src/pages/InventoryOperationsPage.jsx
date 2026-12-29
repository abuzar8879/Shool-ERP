import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, ArrowLeftRight, Boxes, Download, FileSpreadsheet, History, PackagePlus, Printer, RefreshCw, RotateCcw, Wrench } from "lucide-react";
import * as XLSX from "xlsx";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, DatePicker, FormField, Input, Select, SideDrawer, StatusBadge, Textarea, ToastNotification } from "../components/ui/index.js";
import { request } from "../utils/api.js";

const PAGE = {
  stock: { title: "Stock Management", subtitle: "Current consumable stock by store, with a complete movement ledger." },
  consumables: { title: "Consumable Management", subtitle: "Issue, return and review department usage." },
  assets: { title: "Asset Management", subtitle: "Register fixed assets, maintain location and assignment history." },
  alerts: { title: "Stock Alerts", subtitle: "Low stock and reorder items by store." },
  reports: { title: "Inventory Reports", subtitle: "Review stock, purchase, GRN, consumption, asset and vendor data." },
  dashboard: { title: "Inventory Dashboard", subtitle: "Current inventory position and recent activity for this school." },
};
const REPORTS = ["stock", "purchase", "grn", "consumption", "asset", "vendor"];
const REPORT_FILTER_KEYS = {
  stock: ["storeId", "categoryId"],
  purchase: ["fromDate", "toDate", "vendorId"],
  grn: ["fromDate", "toDate", "vendorId"],
  consumption: ["fromDate", "toDate", "departmentId"],
  asset: ["categoryId", "status"],
  vendor: ["status"],
};
const REPORT_STATUS_OPTIONS = {
  asset: ["IN_STORE", "ASSIGNED", "UNDER_REPAIR", "DISPOSED"],
  vendor: ["ACTIVE", "INACTIVE"],
};
const REPORT_LABELS = {
  stock: "Stock",
  purchase: "Purchase",
  grn: "GRN",
  consumption: "Consumption",
  asset: "Asset",
  vendor: "Vendor",
};
const REPORT_COLUMNS = {
  stock: [
    { key: "date", label: "Date", val: (r) => dateLabel(r.date) },
    { key: "itemName", label: "Item", val: (r) => r.itemName || "—" },
    { key: "storeName", label: "Store", val: (r) => r.storeName || "—" },
    { key: "movementType", label: "Movement", val: (r) => (r.movementType || "").replaceAll("_", " ") || "—" },
    { key: "quantity", label: "Quantity", num: true, val: (r) => Number(r.quantity || 0) },
    { key: "amount", label: "Amount", money: true, val: (r) => (r.amount == null ? null : Number(r.amount)) },
  ],
  purchase: [
    { key: "date", label: "Date", val: (r) => dateLabel(r.date) },
    { key: "number", label: "PO Number", val: (r) => r.number || "—" },
    { key: "vendor", label: "Vendor", val: (r) => r.vendor || "—" },
    { key: "status", label: "Status", val: (r) => (r.status || "").replaceAll("_", " ") || "—" },
    { key: "amount", label: "Amount", money: true, val: (r) => Number(r.amount || 0) },
  ],
  grn: [
    { key: "date", label: "Date", val: (r) => dateLabel(r.date) },
    { key: "number", label: "GRN Number", val: (r) => r.number || "—" },
    { key: "vendor", label: "Vendor", val: (r) => r.vendor || "—" },
    { key: "store", label: "Store", val: (r) => r.store || "—" },
    { key: "status", label: "Status", val: (r) => (r.status || "").replaceAll("_", " ") || "—" },
    { key: "quantity", label: "Accepted Qty", num: true, val: (r) => Number(r.quantity || 0) },
  ],
  consumption: [
    { key: "date", label: "Date", val: (r) => dateLabel(r.date) },
    { key: "number", label: "Issue No", val: (r) => r.number || "—" },
    { key: "departmentName", label: "Department", val: (r) => r.departmentName || "—" },
    { key: "itemName", label: "Item", val: (r) => r.itemName || "—" },
    { key: "quantity", label: "Quantity", num: true, val: (r) => Number(r.quantity || 0) },
    { key: "purpose", label: "Purpose", val: (r) => r.purpose || "—" },
  ],
  asset: [
    { key: "date", label: "Registered Date", val: (r) => dateLabel(r.date) },
    { key: "assetCode", label: "Asset Code", val: (r) => r.assetCode || "—" },
    { key: "itemName", label: "Item", val: (r) => r.itemName || "—" },
    { key: "categoryName", label: "Category", val: (r) => r.categoryName || "—" },
    { key: "storeName", label: "Store", val: (r) => r.storeName || "—" },
    { key: "condition", label: "Condition", val: (r) => (r.condition || "").replaceAll("_", " ") || "—" },
    { key: "status", label: "Status", val: (r) => (r.status || "").replaceAll("_", " ") || "—" },
    { key: "assignedTo", label: "Assigned To", val: (r) => r.assignedTo || "—" },
  ],
  vendor: [
    { key: "vendorCode", label: "Vendor Code", val: (r) => r.vendorCode || "—" },
    { key: "vendor", label: "Vendor Name", val: (r) => r.vendor || "—" },
    { key: "type", label: "Type", val: (r) => (r.type || "").replaceAll("_", " ") || "—" },
    { key: "city", label: "City", val: (r) => r.city || "—" },
    { key: "status", label: "Status", val: (r) => r.status || "—" },
  ],
};
const emptyFilters = { storeId: "", categoryId: "", itemId: "", departmentId: "", vendorId: "", status: "ALL", fromDate: "", toDate: "", reportType: "stock" };
const formatQty = (value) => Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 3 });
const formatMoney = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const dateLabel = (value) => value ? new Date(value).toLocaleDateString("en-IN") : "—";

function Table({ columns, rows, empty = "No data found" }) {
  return <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680, fontSize: 13 }}><thead><tr style={{ background: "#eef3f8", textAlign: "left" }}>{columns.map((column) => <th key={column.key} style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{column.label}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={row.id || row.assetCode || row.issueNumber || row.poNumber || row.grnNumber || `${index}`} style={{ borderBottom: "1px solid #e7edf3" }}>{columns.map((column) => <td key={column.key} style={{ padding: "10px 12px", verticalAlign: "middle" }}>{column.render ? column.render(row) : row[column.key] ?? "—"}</td>)}</tr>) : <tr><td colSpan={columns.length} style={{ padding: 24, textAlign: "center", color: "#64748b" }}>{empty}</td></tr>}</tbody></table></div>;
}

function Panel({ title, children, aside }) {
  return <section style={{ background: "#fff", border: "1px solid #dce5ef", borderRadius: 14, boxShadow: "0 3px 12px rgba(20,45,80,.05)", padding: 16, marginBottom: 14 }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}><h2 style={{ margin: 0, color: "#163252", fontSize: 16 }}>{title}</h2>{aside}</div>{children}</section>;
}

function htmlEscape(value) { return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])); }

export default function InventoryOperationsPage({ kind = "stock" }) {
  const page = PAGE[kind] || PAGE.stock;
  const [options, setOptions] = useState({ items: [], stores: [], categories: [], departments: [], vendors: [], academicYears: [], pendingAssets: [] });
  const [filters, setFilters] = useState(emptyFilters);
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState("");
  const [form, setForm] = useState({});
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const [saving, setSaving] = useState(false);
  const [financialYear, setFinancialYear] = useState(() => { const now = new Date(); const start = now.getFullYear() - (now.getMonth() < 3 ? 1 : 0); return `${start}-${start + 1}`; });
  const financialYearOptions = useMemo(() => { const now = new Date(); const current = now.getFullYear() - (now.getMonth() < 3 ? 1 : 0); return Array.from({ length: 6 }, (_, index) => current - index).map((year) => `${year}-${year + 1}`); }, []);

  const loadOptions = useCallback(async () => {
    try {
      const result = await request("/api/inventory/operations/options");
      setOptions((current) => ({ ...current, ...result }));
      if (kind === "assets") setOptions((current) => ({ ...current, ...result, ...(result.pendingAssets ? {} : {}) }));
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not load inventory options."); }
  }, [kind]);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      let result;
      if (kind === "stock") {
        const query = new URLSearchParams(); for (const key of ["storeId", "categoryId", "itemId"]) if (filters[key]) query.set(key, filters[key]);
        result = await request(`/api/inventory/stock?${query}`);
        const approvalResult = await request("/api/inventory/stock/approvals"); setApprovals(approvalResult.items || []);
      } else if (kind === "consumables") {
        const query = new URLSearchParams(); for (const key of ["fromDate", "toDate", "departmentId", "itemId"]) if (filters[key]) query.set(key, filters[key]);
        result = await request(`/api/inventory/consumables/issues?${query}`);
      } else if (kind === "assets") {
        const query = new URLSearchParams(); for (const key of ["categoryId", "storeId", "status"]) if (filters[key] && filters[key] !== "ALL") query.set(key, filters[key]);
        const [assets, assetOptions] = await Promise.all([request(`/api/inventory/assets?${query}`), request("/api/inventory/assets/options")]);
        result = { ...assets, pendingAssets: assetOptions.pendingAssets || [] };
        setOptions((current) => ({ ...current, ...assetOptions }));
      } else if (kind === "alerts") {
        const query = new URLSearchParams(); for (const key of ["storeId", "categoryId"]) if (filters[key]) query.set(key, filters[key]);
        result = await request(`/api/inventory/stock-alerts?${query}`);
      } else if (kind === "reports") {
        const activeKeys = REPORT_FILTER_KEYS[filters.reportType] || [];
        const query = new URLSearchParams();
        for (const key of activeKeys) {
          const val = filters[key];
          if (val && !(key === "status" && val === "ALL")) query.set(key, val);
        }
        const qs = query.toString();
        result = await request(`/api/inventory/reports/${filters.reportType}${qs ? `?${qs}` : ""}`);
      } else result = await request(`/api/inventory/dashboard?financialYear=${encodeURIComponent(financialYear)}`);
      setData(result);
    } catch (error) {
      const msg = error.message || "Could not load inventory data.";
      setData(null);
      setLoadError(msg);
      setToastTone("error");
      setToast(msg);
    }
    finally { setLoading(false); }
  }, [filters, financialYear, kind]);

  useEffect(() => { loadOptions(); }, [loadOptions]);
  useEffect(() => { load(); }, [load]);

  const openAction = (nextAction, initial = {}) => { setAction(nextAction); setForm(initial); setOpen(true); };
  const save = async (event) => {
    event?.preventDefault(); setSaving(true);
    try {
      let endpoint = ""; let body = form;
      if (action === "opening" || action === "adjustment") { endpoint = "/api/inventory/stock/approvals"; body = { ...form, requestType: action === "opening" ? "OPENING" : "ADJUSTMENT" }; }
      else if (action === "transfer") endpoint = "/api/inventory/stock/transfers";
      else if (action === "stock-return") endpoint = "/api/inventory/stock/returns";
      else if (action === "issue") endpoint = "/api/inventory/consumables/issues";
      else if (action === "asset") endpoint = "/api/inventory/assets";
      else if (action === "asset-edit") endpoint = `/api/inventory/assets/${form.id}`;
      await request(endpoint, { method: action === "asset-edit" ? "PATCH" : "POST", body: JSON.stringify(body) });
      setOpen(false); setToastTone("success"); setToast(action === "opening" || action === "adjustment" ? "Request submitted for School Admin approval." : "Inventory record saved."); await load(); await loadOptions();
    } catch (error) { setToastTone("error"); setToast(error.message || "Could not save inventory record."); }
    finally { setSaving(false); }
  };

  const review = async (row, decision) => {
    const reason = decision === "reject" ? window.prompt("Reason for rejection") : "";
    if (decision === "reject" && !reason) return;
    setSaving(true);
    try { await request(`/api/inventory/stock/approvals/${row.id}/${decision}`, { method: "POST", body: JSON.stringify(reason ? { reason } : {}) }); setToastTone("success"); setToast(`Stock request ${decision === "approve" ? "approved" : "rejected"}.`); await load(); }
    catch (error) { setToastTone("error"); setToast(error.message || "Could not review stock request."); }
    finally { setSaving(false); }
  };

  const returnIssue = (row) => openAction("consumable-return", { id: row.id, quantity: "", returnedAt: new Date().toISOString().slice(0, 10), note: "" });
  const saveReturn = async (event) => {
    event?.preventDefault(); setSaving(true);
    try { await request(`/api/inventory/consumables/issues/${form.id}/return`, { method: "POST", body: JSON.stringify({ quantity: Number(form.quantity), returnedAt: form.returnedAt, note: form.note }) }); setOpen(false); setToastTone("success"); setToast("Consumable return recorded."); await load(); }
    catch (error) { setToastTone("error"); setToast(error.message || "Could not record return."); }
    finally { setSaving(false); }
  };

  const loadAssetHistory = async (row) => { try { const result = await request(`/api/inventory/assets/${row.id}/history`); setHistory(result.items || []); openAction("history", { asset: row }); } catch (error) { setToastTone("error"); setToast(error.message || "Could not load asset history."); } };
  const editAsset = (row) => openAction("asset-edit", { id: row.id, currentStoreId: row.currentStoreId, assignedTo: row.assignedTo || "", departmentId: row.departmentId || "", condition: row.condition, status: row.status, note: "" });

  const rows = data?.items || data?.rows || [];
  const activeReportCols = REPORT_COLUMNS[filters.reportType] || REPORT_COLUMNS.stock;
  const exportRows = useMemo(() => {
    if (kind === "reports") {
      return rows.map((row) => {
        const out = {};
        for (const col of activeReportCols) {
          const v = col.val(row);
          out[col.label] = col.money ? (v == null ? "" : Number(v)) : col.num ? Number(v || 0) : (v ?? "—");
        }
        return out;
      });
    }
    return rows.map((row) => ({
      Date: dateLabel(row.date || row.createdAt || row.issuedAt || row.transferDate || row.returnDate),
      Reference: row.number || row.transferNumber || row.returnNumber || row.assetCode || row.issueNumber || row.grnNumber || "",
      Item: row.item?.name || row.itemName || row.itemNameSnapshot || "",
      Store: row.store?.name || row.storeName || "",
      Department: row.department?.name || row.departmentName || "",
      Status: row.status || row.alert || "",
      Quantity: Number(row.quantity ?? row.currentStock ?? 0),
      Amount: Number(row.amount ?? row.stockValue ?? 0),
      Vendor: row.vendor || "",
    }));
  }, [rows, kind, activeReportCols]);
  const reportSummaryText = useMemo(() => {
    if (kind !== "reports") return `Amount total: ${formatMoney(data?.total || 0)} · Quantity total: ${formatQty(data?.totalQuantity || 0)}`;
    const parts = [`Records: ${rows.length}`];
    if (["stock", "grn", "consumption"].includes(filters.reportType)) parts.push(`Total Qty: ${formatQty(data?.totalQuantity || 0)}`);
    if (["stock", "purchase"].includes(filters.reportType)) parts.push(`Total Amount: ${formatMoney(data?.total || 0)}`);
    return parts.join(" · ");
  }, [kind, filters.reportType, rows.length, data?.totalQuantity, data?.total]);
  const reportFilterText = () => {
    const allowed = kind === "reports" ? (REPORT_FILTER_KEYS[filters.reportType] || []) : ["fromDate", "toDate", "storeId", "categoryId", "departmentId", "vendorId", "status"];
    return [
      allowed.includes("fromDate") && filters.fromDate && `From ${filters.fromDate}`,
      allowed.includes("toDate") && filters.toDate && `To ${filters.toDate}`,
      allowed.includes("storeId") && filters.storeId && `Store: ${options.stores.find((row) => row.id === filters.storeId)?.name || ""}`,
      allowed.includes("categoryId") && filters.categoryId && `Category: ${options.categories.find((row) => row.id === filters.categoryId)?.name || ""}`,
      allowed.includes("departmentId") && filters.departmentId && `Department: ${options.departments.find((row) => row.id === filters.departmentId)?.name || ""}`,
      allowed.includes("vendorId") && filters.vendorId && `Vendor: ${options.vendors?.find((row) => row.id === filters.vendorId)?.name || ""}`,
      allowed.includes("status") && filters.status && filters.status !== "ALL" && `Status: ${filters.status.replaceAll("_", " ")}`,
    ].filter(Boolean).join(" · ") || "All records";
  };
  const reportHeading = kind === "reports" ? `${REPORT_LABELS[filters.reportType] || "Inventory"} Report` : page.title;
  const getTotalsRow = (headers) => headers.map((header, idx) => {
    if (idx === 0) return `Total (${rows.length} rows)`;
    if (header === "Amount") return ["stock", "purchase"].includes(filters.reportType) || kind !== "reports" ? Number(data?.total || 0) : "";
    if (header === "Quantity" || header === "Accepted Qty") return ["stock", "grn", "consumption"].includes(filters.reportType) || kind !== "reports" ? Number(data?.totalQuantity || 0) : "";
    return "";
  });
  const exportExcel = () => {
    const headers = kind === "reports" ? activeReportCols.map((c) => c.label) : Object.keys(exportRows[0] || { Date: "", Reference: "", Item: "", Store: "", Department: "", Status: "", Quantity: "", Amount: "", Vendor: "" });
    const sheet = XLSX.utils.aoa_to_sheet([[window.localStorage.getItem("ps-school-name") || "PowerStudent School"], [reportHeading], [`Generated ${new Date().toLocaleString("en-IN")}`], [`Filters: ${reportFilterText()}`], [], headers]);
    XLSX.utils.sheet_add_json(sheet, exportRows, { origin: "A6", skipHeader: true });
    XLSX.utils.sheet_add_aoa(sheet, [getTotalsRow(headers)], { origin: `A${exportRows.length + 7}` });
    sheet["!cols"] = headers.map((header) => ({ wch: Math.max(14, Math.min(28, header.length + 5)) }));
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Inventory Report"); XLSX.writeFile(book, `inventory-${kind}-${filters.reportType}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };
  const printReport = () => {
    const win = window.open("", "_blank"); if (!win) return;
    const headers = kind === "reports" ? activeReportCols.map((c) => c.label) : Object.keys(exportRows[0] || { Date: "", Reference: "", Item: "", Store: "", Department: "", Status: "", Quantity: "", Amount: "", Vendor: "" });
    const totals = getTotalsRow(headers);
    const printRows = exportRows.map((row) => {
      const copy = { ...row };
      if ("Amount" in copy) copy.Amount = copy.Amount === "" || copy.Amount == null ? "—" : formatMoney(copy.Amount);
      if ("Quantity" in copy) copy.Quantity = formatQty(copy.Quantity);
      if ("Accepted Qty" in copy) copy["Accepted Qty"] = formatQty(copy["Accepted Qty"]);
      return copy;
    });
    win.document.write(`<html><head><meta charset="utf-8"><title>${htmlEscape(reportHeading)}</title><style>body{font:12px Arial;padding:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #94a3b8;padding:7px;text-align:left}th{background:#eaf0f6}tfoot th{background:#f1f5f9}@page{size:A4 landscape;margin:12mm}</style></head><body><h1>${htmlEscape(reportHeading)}</h1><p>${htmlEscape(window.localStorage.getItem("ps-school-name") || "PowerStudent School")}</p><p>Filters: ${htmlEscape(reportFilterText())} · Generated ${htmlEscape(new Date().toLocaleString("en-IN"))}</p><p>${htmlEscape(reportSummaryText)}</p><table><thead><tr>${headers.map((head) => `<th>${htmlEscape(head)}</th>`).join("")}</tr></thead><tbody>${printRows.map((row) => `<tr>${headers.map((head) => `<td>${htmlEscape(row[head] ?? "—")}</td>`).join("")}</tr>`).join("")}</tbody><tfoot><tr>${headers.map((head, idx) => `<th>${idx === 0 ? htmlEscape(totals[idx]) : head === "Amount" && totals[idx] !== "" ? htmlEscape(formatMoney(totals[idx])) : (head === "Quantity" || head === "Accepted Qty") && totals[idx] !== "" ? htmlEscape(formatQty(totals[idx])) : ""}</th>`).join("")}</tr></tfoot></table><script>window.onload=()=>window.print()</script></body></html>`); win.document.close();
  };

  const statusDropdownOptions = kind === "reports"
    ? (REPORT_STATUS_OPTIONS[filters.reportType] || [])
    : ["ACTIVE", "INACTIVE", "DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED", "POSTED", "IN_STORE", "ASSIGNED", "UNDER_REPAIR", "DISPOSED", "LOW_STOCK", "REORDER"];
  const baseFilters = (keys, onReset) => <div style={{ display: "flex", alignItems: "flex-end", flexWrap: "nowrap", gap: 8, overflowX: "auto", paddingBottom: 2 }}>{keys.includes("storeId") && <FormField label="Store"><Select style={{ minWidth: 145, width: 155 }} value={filters.storeId} onChange={(event) => setFilters({ ...filters, storeId: event.target.value })}><option value="">All Stores</option>{options.stores.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField>}{keys.includes("categoryId") && <FormField label="Category"><Select style={{ minWidth: 145, width: 155 }} value={filters.categoryId} onChange={(event) => setFilters({ ...filters, categoryId: event.target.value })}><option value="">All Categories</option>{options.categories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField>}{keys.includes("itemId") && <FormField label="Item"><Select style={{ minWidth: 170, width: 185 }} value={filters.itemId} onChange={(event) => setFilters({ ...filters, itemId: event.target.value })}><option value="">All Items</option>{options.items.map((row) => <option key={row.id} value={row.id}>{row.name} ({row.code})</option>)}</Select></FormField>}{keys.includes("departmentId") && <FormField label="Department"><Select style={{ minWidth: 145, width: 160 }} value={filters.departmentId} onChange={(event) => setFilters({ ...filters, departmentId: event.target.value })}><option value="">All Departments</option>{options.departments.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField>}{keys.includes("vendorId") && <FormField label="Vendor"><Select style={{ minWidth: 145, width: 160 }} value={filters.vendorId} onChange={(event) => setFilters({ ...filters, vendorId: event.target.value })}><option value="">All Vendors</option>{(options.vendors || []).map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField>}{keys.includes("search") && <FormField label="Search"><Input style={{ minWidth: 160 }} value={filters.search || ""} onChange={(event) => setFilters({ ...filters, search: event.target.value })} /></FormField>}{keys.includes("status") && <FormField label="Status"><Select style={{ minWidth: 130, width: 145 }} value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="ALL">All Statuses</option>{statusDropdownOptions.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}</Select></FormField>}{keys.includes("fromDate") && <FormField label="From"><DatePicker style={{ width: 145 }} value={filters.fromDate} onChange={(event) => setFilters({ ...filters, fromDate: event.target.value })} /></FormField>}{keys.includes("toDate") && <FormField label="To"><DatePicker style={{ width: 145 }} value={filters.toDate} onChange={(event) => setFilters({ ...filters, toDate: event.target.value })} /></FormField>}<div style={{ display: "inline-flex", gap: 6, flexShrink: 0, marginBottom: 1 }}><Button size="sm" variant="primary" onClick={load} loading={loading}>Search</Button><Button size="sm" variant="secondary" onClick={onReset || (() => setFilters(emptyFilters))} icon={<RefreshCw size={13} />}>Reset</Button></div></div>;

  const stockRows = data?.rows || [];
  const stockColumns = [
    { key: "item", label: "Item", render: (row) => <><b>{row.itemName}</b><small style={{ display: "block", color: "#64748b" }}>{row.itemCode}</small></> },
    { key: "category", label: "Category", render: (row) => row.category?.name || "—" },
    { key: "store", label: "Store", render: (row) => row.storeName },
    { key: "quantity", label: "Current Stock", render: (row) => `${formatQty(row.quantity)} ${row.unit?.code || ""}` },
    { key: "value", label: "Stock Value", render: (row) => row.stockValue == null ? "—" : formatMoney(row.stockValue) },
    { key: "actions", label: "Action", render: () => <span style={{ color: "#64748b" }}>Ledger below</span> },
  ];
  const ledgerColumns = [
    { key: "createdAt", label: "Date", render: (row) => dateLabel(row.createdAt) }, { key: "item", label: "Item", render: (row) => row.item?.name || "—" }, { key: "store", label: "Store", render: (row) => row.store?.name || "—" }, { key: "movementType", label: "Movement", render: (row) => row.movementType?.replaceAll("_", " ") || "GRN INWARD" }, { key: "quantity", label: "Qty", render: (row) => `${row.direction === "OUT" ? "−" : "+"}${formatQty(row.quantity)}` }, { key: "note", label: "Note", render: (row) => row.note || "—" },
  ];
  const issueColumns = [
    { key: "issuedAt", label: "Date", render: (row) => dateLabel(row.issuedAt) }, { key: "issueNumber", label: "Issue No" }, { key: "item", label: "Item", render: (row) => row.item?.name || "—" }, { key: "department", label: "Department", render: (row) => row.department?.name || "—" }, { key: "academicYearId", label: "Academic Year", render: (row) => options.academicYears.find((year) => year.id === row.academicYearId)?.name || "—" }, { key: "quantity", label: "Issued", render: (row) => formatQty(row.quantity) }, { key: "usage", label: "Used", render: (row) => formatQty(row.usageQuantity) }, { key: "actions", label: "Action", render: (row) => <Button size="sm" onClick={() => returnIssue(row)} disabled={row.returnedQuantity >= row.quantity}>Return</Button> },
  ];
  const assetRows = data?.items || [];
  const assetColumns = [
    { key: "assetCode", label: "Asset Code" }, { key: "item", label: "Item", render: (row) => row.item?.name || row.inventoryItemId }, { key: "categoryId", label: "Category", render: (row) => options.categories.find((category) => category.id === row.categoryId)?.name || "—" }, { key: "currentStoreId", label: "Location", render: (row) => options.stores.find((store) => store.id === row.currentStoreId)?.name || "—" }, { key: "assignedTo", label: "Assigned To", render: (row) => row.assignedTo || "—" }, { key: "condition", label: "Condition" }, { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.status === "IN_STORE" ? "active" : row.status.toLowerCase()}>{row.status.replaceAll("_", " ")}</StatusBadge> }, { key: "actions", label: "Actions", render: (row) => <div style={{ display: "flex", gap: 5 }}><Button size="sm" onClick={() => editAsset(row)}>Update</Button><Button size="sm" onClick={() => loadAssetHistory(row)} icon={<History size={13} />}>History</Button></div> },
  ];
  const reportColumns = activeReportCols.map((col) => ({
    key: col.key,
    label: col.label,
    render: (row) => {
      const value = col.val(row);
      if (col.money) return value == null ? "—" : formatMoney(value);
      if (col.num) return formatQty(value);
      if (col.key === "status") return <StatusBadge tone={String(value).toUpperCase().includes("INACTIVE") || String(value).toUpperCase().includes("REJECT") || String(value).toUpperCase().includes("DISPOS") ? "red" : String(value).toUpperCase().includes("ACTIVE") || String(value).toUpperCase().includes("APPROV") || String(value).toUpperCase().includes("POSTED") ? "success" : "blue"}>{value}</StatusBadge>;
      return value ?? "—";
    },
  }));
  const dashboardCharts = [
    { title: "Monthly Purchase Amount", rows: data?.monthlyPurchases, axis: "month", type: "bar", values: [["amount", "Purchase Amount"]], money: true },
    { title: "Monthly Stock Received and Issued", rows: data?.monthlyStockMovement, axis: "month", type: "line", values: [["received", "Received"], ["issued", "Issued"]] },
    { title: "Current Stock by Category", rows: data?.stockByCategory, axis: "category", type: "bar", values: [["quantity", "Quantity"]] },
    { title: "Current Stock by Store", rows: data?.stockByStore, axis: "store", type: "horizontal", values: [["quantity", "Quantity"]] },
    { title: "Top 10 Consumed Items", rows: data?.topConsumedItems, axis: "item", type: "horizontal", values: [["quantity", "Consumed"]] },
    { title: "Consumption by Department", rows: data?.departmentUsage, axis: "department", type: "bar", values: [["quantity", "Consumed"]] },
    { title: "Asset Status", rows: data?.assetStatus, axis: "status", type: "donut", values: [["count", "Assets"]] },
    { title: "Purchase Order Status", rows: data?.purchaseOrderStatus, axis: "status", type: "donut", values: [["count", "Purchase Orders"]] },
    { title: "Purchase Amount by Vendor (Top 10)", rows: data?.purchaseByVendor, axis: "vendor", type: "horizontal", values: [["amount", "Purchase Amount"]], money: true },
    { title: "Low Stock vs Reorder Level", rows: data?.lowStockChart, axis: "item", type: "bar", values: [["current", "Current Quantity"], ["reorder", "Reorder Level"]] },
  ];
  const renderDashboardChart = (chart) => {
    const rows = chart.rows || [];
    const hasData = rows.length > 0 && rows.some((row) => chart.values.some(([key]) => Number(row[key] || 0) > 0));
    if (!hasData) return <Panel key={chart.title} title={chart.title}><div style={{ height: 245, display: "grid", placeItems: "center", color: "#64748b" }}>No data</div></Panel>;
    const colors = ["#2563EB", "#D97706", "#7C3AED"];
    const axisTick = { fill: "#64748b", fontSize: 11 };
    const tooltipValue = (value) => chart.money ? formatMoney(value) : formatQty(value);
    return <Panel key={chart.title} title={chart.title}><div style={{ height: Math.max(245, chart.type === "horizontal" ? Math.min(390, rows.length * 34 + 65) : 245) }}><ResponsiveContainer width="100%" height="100%">
      {chart.type === "donut" ? <PieChart><Pie data={rows} dataKey={chart.values[0][0]} nameKey={chart.axis} innerRadius={58} outerRadius={88} paddingAngle={3} stroke="#fff" strokeWidth={2}>{rows.map((row, index) => <Cell key={`${row[chart.axis]}-${index}`} fill={colors[index % colors.length]} />)}</Pie><Tooltip formatter={(value, name) => [formatQty(value), name]} /><Legend /></PieChart>
        : chart.type === "line" ? <LineChart data={rows} margin={{ top: 8, right: 18, left: 0, bottom: 4 }}><CartesianGrid stroke="#E8EEF5" vertical={false} /><XAxis dataKey={chart.axis} tick={axisTick} /><YAxis tickFormatter={formatQty} tick={axisTick} width={58} /><Tooltip formatter={(value, name) => [formatQty(value), name]} /><Legend />{chart.values.map(([key, name], index) => <Line key={key} type="monotone" dataKey={key} name={name} stroke={colors[index]} strokeWidth={2.5} dot={{ r: 3 }} />)}</LineChart>
          : <BarChart data={rows} layout={chart.type === "horizontal" ? "vertical" : "horizontal"} margin={{ top: 8, right: 18, left: chart.type === "horizontal" ? 20 : 0, bottom: 8 }}><CartesianGrid stroke="#E8EEF5" vertical={chart.type === "horizontal"} horizontal={chart.type !== "horizontal"} /><XAxis type={chart.type === "horizontal" ? "number" : "category"} dataKey={chart.type === "horizontal" ? undefined : chart.axis} tick={axisTick} tickFormatter={chart.money ? (value) => `₹${Number(value).toLocaleString("en-IN")}` : undefined} /><YAxis type={chart.type === "horizontal" ? "category" : "number"} dataKey={chart.type === "horizontal" ? chart.axis : undefined} tick={axisTick} width={chart.type === "horizontal" ? 118 : 58} tickFormatter={chart.type === "horizontal" ? undefined : chart.money ? (value) => `₹${Number(value).toLocaleString("en-IN")}` : formatQty} /><Tooltip formatter={(value, name) => [tooltipValue(value), name]} /><Legend />{chart.values.map(([key, name], index) => <Bar key={key} dataKey={key} name={name} fill={colors[index]} radius={chart.type === "horizontal" ? [0, 4, 4, 0] : [4, 4, 0, 0]} maxBarSize={30} />)}</BarChart>}
    </ResponsiveContainer></div></Panel>;
  };

  return <>
    <div className="page-heading" style={{ marginBottom: 18 }}><div><h1>{page.title}</h1><p>{page.subtitle}</p></div>{kind === "stock" ? <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}><Button variant="primary" icon={<PackagePlus size={15} />} onClick={() => openAction("opening", { inventoryItemId: "", storeId: "", direction: "IN", quantity: "", reason: "", unitCost: "" })}>Opening Stock</Button><Button icon={<Activity size={15} />} onClick={() => openAction("adjustment", { inventoryItemId: "", storeId: "", direction: "IN", quantity: "", reason: "" })}>Adjustment</Button><Button icon={<ArrowLeftRight size={15} />} onClick={() => openAction("transfer", { inventoryItemId: "", fromStoreId: "", toStoreId: "", quantity: "", transferDate: new Date().toISOString().slice(0, 10), reason: "" })}>Transfer</Button><Button icon={<RotateCcw size={15} />} onClick={() => openAction("stock-return", { inventoryItemId: "", storeId: "", quantity: "", returnDate: new Date().toISOString().slice(0, 10), reason: "" })}>Return</Button></div> : kind === "consumables" ? <Button variant="primary" icon={<PackagePlus size={15} />} onClick={() => openAction("issue", { inventoryItemId: "", storeId: "", departmentId: "", academicYearId: "", staffName: "", quantity: "", issuedAt: new Date().toISOString().slice(0, 10), purpose: "" })}>Issue Consumable</Button> : kind === "assets" ? <Button variant="primary" icon={<PackagePlus size={15} />} onClick={() => openAction("asset", { inventoryItemId: "", categoryId: "", currentStoreId: "", sourceGoodsReceiptItemId: "", serialNumber: "", condition: "NEW", assetCode: "" })}>Register Asset</Button> : kind === "reports" ? <div style={{ display: "flex", gap: 8 }}><Button icon={<FileSpreadsheet size={15} />} onClick={exportExcel} disabled={!rows.length}>Export Excel</Button><Button icon={<Download size={15} />} onClick={printReport} disabled={!rows.length}>Download PDF</Button><Button icon={<Printer size={15} />} onClick={printReport} disabled={!rows.length}>Print</Button></div> : null}</div>

    {kind === "stock" && <>
      <Panel title="Stock Filters">{baseFilters(["storeId", "categoryId", "itemId"])}</Panel>
      <Panel title="Current Stock"><Table columns={stockColumns} rows={stockRows} empty={loading ? "Loading stock…" : "No data found"} /></Panel>
      <Panel title="Stock Ledger"><Table columns={ledgerColumns} rows={data?.ledger || []} empty={loading ? "Loading ledger…" : "No data found"} /></Panel>
      <Panel title="Opening Stock and Adjustment Requests" aside={<small>School Admin approval</small>}><Table rows={approvals} columns={[{ key: "requestType", label: "Request" }, { key: "inventoryItemId", label: "Item", render: (row) => options.items.find((item) => item.id === row.inventoryItemId)?.name || row.inventoryItemId }, { key: "storeId", label: "Store", render: (row) => options.stores.find((store) => store.id === row.storeId)?.name || row.storeId }, { key: "direction", label: "Direction" }, { key: "quantity", label: "Quantity", render: (row) => formatQty(row.quantity) }, { key: "status", label: "Status", render: (row) => <StatusBadge tone={row.status.toLowerCase()}>{row.status}</StatusBadge> }, { key: "actions", label: "Action", render: (row) => row.status === "PENDING" ? <div style={{ display: "flex", gap: 5 }}><Button size="sm" variant="primary" loading={saving} onClick={() => review(row, "approve")}>Approve</Button><Button size="sm" variant="danger" onClick={() => review(row, "reject")}>Reject</Button></div> : row.reviewNote || "—" }]} empty="No data found" /></Panel>
    </>}

    {kind === "consumables" && <><Panel title="Usage Filters">{baseFilters(["fromDate", "toDate", "departmentId", "itemId"])}</Panel><Panel title="Consumable Usage"><Table rows={data?.items || []} columns={issueColumns} empty={loading ? "Loading usage…" : "No data found"} /></Panel></>}

    {kind === "assets" && <><Panel title="Asset Filters">{baseFilters(["categoryId", "storeId", "status"])}</Panel><Panel title="Assets"><Table rows={assetRows} columns={assetColumns} empty={loading ? "Loading assets…" : "No data found"} /></Panel><Panel title="Pending Asset Registration from GRN"><Table rows={data?.pendingAssets || []} columns={[{ key: "grnNumber", label: "GRN" }, { key: "itemName", label: "Item" }, { key: "acceptedQuantity", label: "Accepted" }, { key: "registered", label: "Registered" }, { key: "pending", label: "Pending" }, { key: "action", label: "Action", render: (row) => <Button size="sm" onClick={() => openAction("asset", { inventoryItemId: row.inventoryItemId, categoryId: row.categoryId, currentStoreId: row.storeId, sourceGoodsReceiptItemId: row.id, serialNumber: "", condition: "NEW", assetCode: "" })}>Register One</Button> }]} /></Panel></>}

    {kind === "alerts" && <><Panel title="Alert Filters">{baseFilters(["storeId", "categoryId"])}</Panel><Panel title="Low Stock and Reorder Items"><Table rows={data?.items || []} columns={[{ key: "itemName", label: "Item" }, { key: "category", label: "Category" }, { key: "storeName", label: "Store" }, { key: "currentStock", label: "Current Stock", render: (row) => `${formatQty(row.currentStock)} ${row.unit}` }, { key: "minimumStockLevel", label: "Minimum", render: (row) => row.minimumStockLevel == null ? "—" : formatQty(row.minimumStockLevel) }, { key: "reorderLevel", label: "Reorder At", render: (row) => row.reorderLevel == null ? "—" : formatQty(row.reorderLevel) }, { key: "alert", label: "Alert", render: (row) => <StatusBadge tone={row.alert === "LOW_STOCK" ? "danger" : "warning"}>{row.alert.replaceAll("_", " ")}</StatusBadge> }]} empty={loading ? "Checking stock…" : "No data found"} /></Panel></>}

    {kind === "reports" && <>
      <Panel title="Report Filters">
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "nowrap", overflowX: "auto", paddingBottom: 2 }}>
          <FormField label="Report">
            <Select
              style={{ minWidth: 145, width: 155 }}
              value={filters.reportType}
              onChange={(event) => setFilters({ ...emptyFilters, reportType: event.target.value })}
            >
              {REPORTS.map((report) => <option key={report} value={report}>{REPORT_LABELS[report]}</option>)}
            </Select>
          </FormField>
          {baseFilters(
            REPORT_FILTER_KEYS[filters.reportType] || [],
            () => setFilters({ ...emptyFilters, reportType: filters.reportType })
          )}
        </div>
      </Panel>
      <Panel
        title={reportHeading}
        aside={<span style={{ fontSize: 13, fontWeight: 600, color: "#163252" }}>{reportSummaryText}</span>}
      >
        {loadError ? (
          <div role="alert" style={{ padding: "18px 16px", borderRadius: 10, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span><strong>Could not load report:</strong> {loadError}</span>
            <Button size="sm" variant="secondary" onClick={load} icon={<RefreshCw size={13} />}>Retry</Button>
          </div>
        ) : (
          <Table rows={rows} columns={reportColumns} empty={loading ? "Loading report…" : "No data found"} />
        )}
      </Panel>
    </>}

    {kind === "dashboard" && <>
      <Panel title="Financial Year" aside={<small>Applies to purchase, stock movement and consumption charts</small>}><div style={{ display: "flex", alignItems: "end", gap: 12, flexWrap: "wrap" }}><FormField label="Financial Year"><Select style={{ width: 180 }} value={financialYear} onChange={(event) => setFinancialYear(event.target.value)}>{financialYearOptions.map((year) => <option key={year} value={year}>{year}</option>)}</Select></FormField></div></Panel>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(165px,1fr))", gap: 12, marginBottom: 14 }}>{[["Total Items", data?.summary?.totalItems, <Boxes size={18} />], ["Stock Value", formatMoney(data?.summary?.stockValue), <Activity size={18} />], ["Assets", data?.summary?.assets, <PackagePlus size={18} />], ["Pending Requisitions", data?.summary?.pendingRequisitions, <Activity size={18} />], ["Pending Purchase Orders", data?.summary?.pendingPurchaseOrders, <Activity size={18} />], ["Low Stock", data?.summary?.lowStock, <Wrench size={18} />]].map(([label, value, icon]) => <div key={label} style={{ borderRadius: 13, background: "white", border: "1px solid #dce5ef", padding: 16, boxShadow: "0 3px 12px rgba(20,45,80,.05)" }}><div style={{ color: "#2563eb", display: "flex", justifyContent: "space-between" }}>{label}{icon}</div><strong style={{ display: "block", fontSize: 22, color: "#173452", marginTop: 10 }}>{value ?? 0}</strong></div>)}</div>
      <style>{`.inventory-dashboard-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}@media(max-width:780px){.inventory-dashboard-grid{grid-template-columns:minmax(0,1fr)}}`}</style>
      <div className="inventory-dashboard-grid">{dashboardCharts.map(renderDashboardChart)}</div>
      <Panel title="Low Stock Items"><Table rows={(data?.lowStockItems || []).map((row) => ({ ...row, id: row.itemId + row.storeId }))} columns={[{ key: "itemName", label: "Item" }, { key: "storeName", label: "Store" }, { key: "currentStock", label: "Stock", render: (row) => formatQty(row.currentStock) }, { key: "alert", label: "Alert" }]} /></Panel>
      <Panel title="Recent GRNs"><Table rows={data?.recentGRNs || []} columns={[{ key: "grnNumber", label: "GRN No" }, { key: "receivedDate", label: "Received", render: (row) => dateLabel(row.receivedDate) }, { key: "vendor", label: "Vendor" }, { key: "store", label: "Store" }]} /></Panel>
    </>}

    <SideDrawer open={open} title={action === "history" ? `${form.asset?.assetCode} · Asset History` : action === "opening" ? "Opening Stock Request" : action === "adjustment" ? "Stock Adjustment Request" : action === "transfer" ? "Stock Transfer" : action === "stock-return" ? "Stock Return" : action === "issue" ? "Issue Consumable" : action === "consumable-return" ? "Return Consumable" : action === "asset-edit" ? "Update Asset" : "Register Asset"} onClose={() => setOpen(false)} footer={action === "history" ? <Button onClick={() => setOpen(false)}>Close</Button> : <div style={{ display: "flex", justifyContent: "end", gap: 8 }}><Button onClick={() => setOpen(false)}>Cancel</Button><Button variant="primary" loading={saving} onClick={action === "consumable-return" ? saveReturn : save}>{action === "opening" || action === "adjustment" ? "Submit for Approval" : "Save"}</Button></div>}>
      {action === "history" ? <Table rows={history} columns={[{ key: "createdAt", label: "Date", render: (row) => new Date(row.createdAt).toLocaleString("en-IN") }, { key: "action", label: "Action" }, { key: "storeId", label: "Store", render: (row) => options.stores.find((store) => store.id === row.storeId)?.name || "—" }, { key: "assignedTo", label: "Assigned To" }, { key: "condition", label: "Condition" }, { key: "status", label: "Status" }, { key: "note", label: "Note" }]} /> : <form onSubmit={action === "consumable-return" ? saveReturn : save} style={{ display: "grid", gap: 12 }}>
        {["opening", "adjustment", "transfer", "stock-return", "issue"].includes(action) && <FormField label="Item" required><Select value={form.inventoryItemId} onChange={(event) => setForm({ ...form, inventoryItemId: event.target.value })}><option value="">Select consumable</option>{options.items.filter((item) => item.itemType === "CONSUMABLE").map((item) => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}</Select></FormField>}
        {["opening", "adjustment", "stock-return"].includes(action) && <FormField label="Store" required><Select value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}><option value="">Select store</option>{options.stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</Select></FormField>}
        {action === "transfer" && <><FormField label="From Store" required><Select value={form.fromStoreId} onChange={(event) => setForm({ ...form, fromStoreId: event.target.value })}><option value="">Select source</option>{options.stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</Select></FormField><FormField label="To Store" required><Select value={form.toStoreId} onChange={(event) => setForm({ ...form, toStoreId: event.target.value })}><option value="">Select destination</option>{options.stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</Select></FormField></>}
        {action === "issue" && <><FormField label="Store" required><Select value={form.storeId} onChange={(event) => setForm({ ...form, storeId: event.target.value })}><option value="">Select store</option>{options.stores.map((store) => <option key={store.id} value={store.id}>{store.name}</option>)}</Select></FormField><FormField label="Department" required><Select value={form.departmentId} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}><option value="">Select department</option>{options.departments.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField><FormField label="Academic Year" required><Select value={form.academicYearId} onChange={(event) => setForm({ ...form, academicYearId: event.target.value })}><option value="">Select academic year</option>{options.academicYears.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField><FormField label="Staff Name (optional)"><Input value={form.staffName} onChange={(event) => setForm({ ...form, staffName: event.target.value })} /></FormField></>}
        {action === "asset" && <><FormField label="Fixed Asset Item" required><Select value={form.inventoryItemId} onChange={(event) => { const item = options.items.find((entry) => entry.id === event.target.value); setForm({ ...form, inventoryItemId: event.target.value, categoryId: item?.categoryId || "" }); }}><option value="">Select fixed asset item</option>{options.items.filter((item) => item.itemType === "FIXED_ASSET").map((item) => <option key={item.id} value={item.id}>{item.name} ({item.code})</option>)}</Select></FormField><FormField label="Category" required><Select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">Select category</option>{options.categories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField><FormField label="Location" required><Select value={form.currentStoreId} onChange={(event) => setForm({ ...form, currentStoreId: event.target.value })}><option value="">Select store</option>{options.stores.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField><FormField label="Asset Code (auto if blank)"><Input value={form.assetCode} onChange={(event) => setForm({ ...form, assetCode: event.target.value })} /></FormField><FormField label="Serial Number"><Input value={form.serialNumber} onChange={(event) => setForm({ ...form, serialNumber: event.target.value })} /></FormField><FormField label="Condition"><Select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })}>{["NEW", "GOOD", "FAIR", "DAMAGED", "UNDER_REPAIR"].map((v) => <option key={v}>{v}</option>)}</Select></FormField></>}
        {action === "asset-edit" && <><FormField label="Location"><Select value={form.currentStoreId || ""} onChange={(event) => setForm({ ...form, currentStoreId: event.target.value })}>{options.stores.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField><FormField label="Assigned To"><Input value={form.assignedTo} onChange={(event) => setForm({ ...form, assignedTo: event.target.value, status: event.target.value ? "ASSIGNED" : "IN_STORE" })} /></FormField><FormField label="Department"><Select value={form.departmentId || ""} onChange={(event) => setForm({ ...form, departmentId: event.target.value })}><option value="">No department</option>{options.departments.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}</Select></FormField><FormField label="Condition"><Select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })}>{["NEW", "GOOD", "FAIR", "DAMAGED", "UNDER_REPAIR"].map((v) => <option key={v}>{v}</option>)}</Select></FormField><FormField label="Status"><Select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{["IN_STORE", "ASSIGNED", "UNDER_REPAIR", "DISPOSED"].map((v) => <option key={v}>{v}</option>)}</Select></FormField><FormField label="Note"><Textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></FormField></>}
        {action === "consumable-return" && <><p>Return against issue {form.id}.</p><FormField label="Quantity" required><Input type="number" min="0.001" step="0.001" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></FormField><FormField label="Return Date" required><DatePicker value={form.returnedAt} onChange={(event) => setForm({ ...form, returnedAt: event.target.value })} /></FormField><FormField label="Note"><Textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} /></FormField></>}
        {!["asset", "asset-edit", "consumable-return"].includes(action) && <><FormField label="Quantity" required><Input type="number" min="0.001" step="0.001" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></FormField>{["opening", "adjustment"].includes(action) && <FormField label="Direction"><Select value={form.direction} onChange={(event) => setForm({ ...form, direction: event.target.value })}><option value="IN">Increase</option>{action === "adjustment" && <option value="OUT">Decrease</option>}</Select></FormField>}{action === "transfer" && <FormField label="Transfer Date" required><DatePicker value={form.transferDate} onChange={(event) => setForm({ ...form, transferDate: event.target.value })} /></FormField>}{action === "stock-return" && <FormField label="Return Date" required><DatePicker value={form.returnDate} onChange={(event) => setForm({ ...form, returnDate: event.target.value })} /></FormField>}<FormField label="Reason" required><Textarea value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></FormField></>}
      </form>}
    </SideDrawer>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
