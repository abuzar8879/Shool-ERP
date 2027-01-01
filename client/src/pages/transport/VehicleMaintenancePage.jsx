import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Bus, CalendarClock, CircleDollarSign, Download, Eye, Fuel, MoreVertical,
  Plus, RotateCcw, Search, Wrench, X,
} from "lucide-react";
import { Button, Input, SearchableSelect } from "../../components/ui/index.js";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const blankForm = () => ({ vehicleId: "", category: "Scheduled Service", date: "2027-01-01", odometer: "", vendor: "", description: "", cost: "", status: "Scheduled" });
const fmtDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

export default function VehicleMaintenancePage({ vehicles = [], maintenance = [], onMaintenanceChange }) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [providerFilter, setProviderFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showForm, setShowForm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [formError, setFormError] = useState("");

  const vehicleOptions = vehicles.map((vehicle) => ({ value: vehicle.id, label: `${vehicle.regNo || "Vehicle"} · ${vehicle.vehicleType || ""}` }));
  const visible = useMemo(() => maintenance.filter((item) => {
    const vehicle = vehicles.find((row) => row.id === item.vehicleId);
    const term = query.trim().toLowerCase();
    return (!term || `${vehicle?.regNo || ""} ${item.category || ""} ${item.description || ""} ${item.vendor || ""}`.toLowerCase().includes(term))
      && (!typeFilter || vehicle?.vehicleType === typeFilter)
      && (!categoryFilter || item.category === categoryFilter)
      && (!providerFilter || item.vendor === providerFilter)
      && (!statusFilter || item.status === statusFilter)
      && (!fromDate || (item.date && item.date >= fromDate))
      && (!toDate || (item.date && item.date <= toDate));
  }), [maintenance, vehicles, query, typeFilter, categoryFilter, providerFilter, statusFilter, fromDate, toDate]);
  const pageCount = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const rows = visible.slice((safePage - 1) * pageSize, safePage * pageSize);
  const underMaintenance = vehicles.filter((vehicle) => vehicle.status === "Under Maintenance").length;
  const hasServiceDates = maintenance.some((item) => item.nextServiceDate);
  const upcoming = maintenance.filter((item) => item.nextServiceDate && item.nextServiceDate >= new Date().toISOString().slice(0, 10) && item.status !== "Completed" && item.status !== "Cancelled").length;
  const totalExpenses = maintenance.reduce((sum, item) => sum + Number(item.cost || 0), 0);
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === form.vehicleId);

  function resetFilters() { setQuery(""); setTypeFilter(""); setCategoryFilter(""); setProviderFilter(""); setStatusFilter(""); setFromDate(""); setToDate(""); setPage(1); }
  function openForm() { setForm(blankForm()); setFormError(""); setShowForm(true); }
  function closeForm() { setShowForm(false); setFormError(""); }
  function save(event) {
    event.preventDefault();
    if (!form.vehicleId || !form.description.trim()) { setFormError("Select a vehicle and enter a work description."); return; }
    onMaintenanceChange?.((current) => [{ ...form, id: `maintenance-${Date.now()}`, odometer: Number(form.odometer || 0), cost: Number(form.cost || 0) }, ...current]);
    closeForm();
    setForm(blankForm());
    setPage(1);
  }
  function toggleStatus(item) {
    onMaintenanceChange?.((current) => current.map((row) => row.id === item.id ? { ...row, status: row.status === "Completed" ? "Scheduled" : "Completed" } : row));
  }
  function exportExcel() {
    const records = visible.map((item) => ({ Date: item.date || "", Vehicle: vehicles.find((vehicle) => vehicle.id === item.vehicleId)?.regNo || "", Type: item.category || "", Provider: item.vendor || "", Odometer: Number(item.odometer || 0), Description: item.description || "", Cost: Number(item.cost || 0), Status: item.status || "" }));
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(records), "Maintenance");
    XLSX.writeFile(book, "vehicle-maintenance.xlsx");
  }

  return <main className="maintenance-page">
    <style>{`
      .maintenance-page{--mt-navy:#102a56;--mt-blue:#2563eb;--mt-border:var(--border,#e2e8f0);width:100%;min-width:0;padding:0 0 28px;display:flex;flex-direction:column;gap:16px;color:#334155}.maintenance-page *{box-sizing:border-box}.mt-header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}.mt-header h1{margin:2px 0 5px;color:var(--mt-navy);font-size:27px;line-height:1.2;letter-spacing:-.03em}.mt-header p{margin:0;color:#64748b;font-size:14px}.mt-actions{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
      .mt-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.mt-card{min-height:96px;padding:15px 17px;border:1px solid var(--mt-border);border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:space-between;gap:9px;text-align:left;transition:transform .16s,border-color .16s,box-shadow .16s}.mt-card.clickable{cursor:pointer}.mt-card.clickable:hover{transform:translateY(-2px);border-color:#93c5fd;box-shadow:0 8px 18px #1d4edb1a}.mt-card.selected{border-color:#2563eb;box-shadow:0 0 0 3px #2563eb12}.mt-card span{display:grid;gap:7px}.mt-card small{font-size:12px;color:#64748b;font-weight:600}.mt-card strong{font-size:24px;line-height:1.15;color:var(--mt-navy)}.mt-card i{width:40px;height:40px;display:grid;place-items:center;border-radius:10px;font-style:normal;flex:none}
      .mt-tabs{min-height:42px;display:flex;align-items:stretch;border-bottom:1px solid var(--mt-border)}.mt-tab{position:relative;padding:0 14px 11px;border:0;background:none;color:#1d4ed8;font-size:13px;font-weight:650}.mt-tab:after{content:"";position:absolute;bottom:-1px;left:0;right:0;height:2px;background:#2563eb;border-radius:2px}
      .mt-filters{padding:14px;background:#fff;border:1px solid var(--mt-border);border-radius:12px}.mt-filter-grid{display:grid;grid-template-columns:minmax(180px,1.5fr) repeat(3,minmax(125px,1fr)) auto;gap:10px;align-items:end}.mt-field{display:flex;flex-direction:column;gap:6px;min-width:0;color:#334155;font-size:12px;font-weight:600}.mt-search{position:relative}.mt-search svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);z-index:1;color:#94a3b8}.mt-search input{padding-left:32px!important}.mt-field select{height:38px;width:100%;min-width:0;border:1px solid var(--mt-border);border-radius:7px;background:#fff;padding:0 9px;color:#334155;font:inherit;font-weight:400}.mt-dates{display:grid;grid-template-columns:1fr 1fr;gap:6px}.mt-dates input{height:38px;min-width:0;width:100%;border:1px solid var(--mt-border);border-radius:7px;padding:0 8px;color:#334155}
      .mt-table-wrap{background:#fff;border:1px solid var(--mt-border);border-radius:12px;overflow:hidden}.mt-table-head{padding:13px 16px;border-bottom:1px solid var(--mt-border);display:flex;align-items:center;justify-content:space-between;gap:12px}.mt-table-head strong{font-size:14.5px;color:var(--mt-navy)}.mt-table-head span{font-size:12px;color:#64748b}.mt-scroll{overflow-x:auto}.mt-table{width:100%;min-width:950px;border-collapse:collapse;font-size:13px}.mt-table th{text-align:left;background:#f8fafc;color:#475569;font-size:11px;letter-spacing:.035em;padding:11px 12px;white-space:nowrap;border-bottom:1px solid var(--mt-border)}.mt-table td{padding:10px 12px;border-bottom:1px solid #edf1f5;color:#334155;vertical-align:middle}.mt-table tbody tr:last-child td{border-bottom:0}.mt-vehicle{display:grid;gap:3px}.mt-vehicle strong{font-size:13px;color:var(--mt-navy)}.mt-vehicle small{font-size:11px;color:#64748b}.mt-cost{text-align:right;white-space:nowrap;font-weight:700;color:var(--mt-navy)!important;font-variant-numeric:tabular-nums}.mt-badge{display:inline-flex;align-items:center;padding:2px 9px;border:1px solid;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap}.mt-badge.scheduled{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8}.mt-badge.progress{background:#fff7ed;border-color:#fed7aa;color:#c2410c}.mt-badge.completed{background:#ecfdf5;border-color:#bbf7d0;color:#15803d}.mt-badge.overdue{background:#fef2f2;border-color:#fecaca;color:#b91c1c}.mt-badge.cancelled{background:#f1f5f9;border-color:#cbd5e1;color:#64748b}.mt-row-actions{display:flex;justify-content:flex-end;gap:4px}.mt-icon-btn{width:30px;height:30px;border:1px solid var(--mt-border);border-radius:6px;background:#fff;color:#475569;display:grid;place-items:center;cursor:pointer}.mt-icon-btn:hover{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8}.mt-empty{padding:38px 20px;text-align:center;color:#64748b;font-size:13px}.mt-empty strong{display:block;margin:5px 0;color:var(--mt-navy);font-size:14px}.mt-footer{min-height:48px;padding:8px 15px;border-top:1px solid var(--mt-border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;color:#64748b;font-size:12px}.mt-footer-group{display:flex;align-items:center;gap:8px}.mt-footer select,.mt-page-btn{height:30px;border:1px solid var(--mt-border);border-radius:6px;background:white;color:#334155;padding:0 8px}.mt-page-btn{cursor:pointer}.mt-page-btn:disabled{opacity:.4;cursor:not-allowed}
      .mt-overlay{position:fixed;inset:0;z-index:90;background:#0f172a66;display:flex;justify-content:flex-end}.mt-drawer{width:min(600px,100%);height:100%;background:#f8fafc;box-shadow:-15px 0 45px #0f172a25;display:flex;flex-direction:column;animation:mt-slide .2s ease-out}.mt-drawer-head{display:flex;justify-content:space-between;align-items:flex-start;padding:17px 19px;background:#fff;border-bottom:1px solid var(--mt-border)}.mt-drawer-head h2{font-size:19px;color:var(--mt-navy);margin:0}.mt-drawer-head p{font-size:13px;color:#64748b;margin:5px 0 0}.mt-close{width:31px;height:31px;border:0;background:#f1f5f9;color:#475569;border-radius:8px;display:grid;place-items:center;cursor:pointer}.mt-drawer-body{padding:15px 18px;overflow:auto;display:grid;gap:13px}.mt-section{background:#fff;border:1px solid var(--mt-border);border-radius:10px;padding:13px}.mt-section h3{font-size:13px;color:var(--mt-navy);margin:0 0 11px}.mt-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mt-form-field{display:flex;flex-direction:column;gap:6px;min-width:0;color:#334155;font-size:12px;font-weight:600}.mt-form-field.full{grid-column:1/-1}.mt-form-field input,.mt-form-field select{width:100%;height:37px;border:1px solid var(--mt-border);border-radius:7px;padding:0 9px;color:#334155;background:#fff;font:inherit;font-weight:400}.mt-vehicle-preview{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}.mt-vehicle-preview div{padding:9px;background:#f8fafc;border-radius:7px;display:grid;gap:4px}.mt-vehicle-preview small{font-size:10px;color:#64748b}.mt-vehicle-preview strong{font-size:11px;color:#334155}.mt-amount{position:relative}.mt-amount span{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#64748b}.mt-amount input{padding-left:27px}.mt-error{font-size:12px;color:#b91c1c;margin:0}.mt-drawer-foot{position:sticky;bottom:0;padding:12px 18px;display:flex;justify-content:flex-end;gap:8px;background:#fff;border-top:1px solid var(--mt-border);box-shadow:0 -4px 12px #0f172a0a}
      .mt-detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mt-detail-grid div{padding:10px;background:#f8fafc;border-radius:8px;display:grid;gap:4px}.mt-detail-grid small{font-size:10px;color:#64748b}.mt-detail-grid strong{font-size:12px;color:#334155;overflow-wrap:anywhere}.mt-detail-cost{font-weight:700;color:var(--mt-navy)!important}.mt-detail-actions{display:flex;justify-content:flex-end;margin-top:14px}.mt-status-toggle{cursor:pointer}
      @keyframes mt-slide{from{transform:translateX(20px);opacity:.7}to{transform:translateX(0);opacity:1}}@media(max-width:1100px){.mt-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.mt-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:760px){.mt-header{flex-direction:column}.mt-filter-grid{grid-template-columns:1fr 1fr}.mt-dates{grid-template-columns:1fr}.mt-form-grid{grid-template-columns:1fr}.mt-form-field.full{grid-column:auto}.mt-vehicle-preview{grid-template-columns:1fr 1fr}}@media(max-width:440px){.mt-filter-grid{grid-template-columns:1fr}.mt-summary{gap:8px}.mt-card{min-height:80px;padding:11px}.mt-card strong{font-size:20px}.mt-card i{width:34px;height:34px}.mt-table-head{align-items:flex-start;flex-direction:column}.mt-footer{align-items:flex-start}.mt-vehicle-preview,.mt-detail-grid{grid-template-columns:1fr 1fr}}
    `}</style>

    <header className="mt-header"><div><h1>Vehicle Maintenance</h1><p>Manage vehicle servicing, repairs, fuel expenses and maintenance schedules.</p></div><div className="mt-actions"><Button variant="secondary" onClick={exportExcel} icon={<Download size={15}/>}>Export Excel</Button><Button variant="primary" onClick={openForm} icon={<Plus size={15}/>}>Add Maintenance</Button></div></header>

    <section className="mt-summary" aria-label="Maintenance summary">
      {[["Total Vehicles", vehicles.length, Bus, "#eff6ff", "#2563eb"], ["Under Maintenance", underMaintenance, Wrench, "#fff7ed", "#c2410c"], ["Upcoming Services", hasServiceDates ? upcoming : "—", CalendarClock, "#f5f3ff", "#7c3aed"], ["Total Maintenance Expenses", money(totalExpenses), CircleDollarSign, "#ecfdf5", "#15803d"]].map(([label, value, Icon, bg, color]) => <article className="mt-card" key={label}><span><small>{label}</small><strong>{value}</strong></span><i style={{ background: bg, color }}><Icon size={19}/></i></article>)}
    </section>

    <nav className="mt-tabs" aria-label="Maintenance views"><button type="button" className="mt-tab">Maintenance Records</button></nav>

    <section className="mt-filters"><div className="mt-filter-grid">
      <label className="mt-field">Search Vehicle<div className="mt-search"><Search size={15}/><Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Registration, work or provider"/></div></label>
      <label className="mt-field">Vehicle Type<SearchableSelect options={[{ value: "", label: "All vehicle types" }, ...[...new Set(vehicles.map((vehicle) => vehicle.vehicleType).filter(Boolean))].map((value) => ({ value, label: value }))]} value={typeFilter} onChange={(value) => { setTypeFilter(value || ""); setPage(1); }}/></label>
      <label className="mt-field">Maintenance Type<SearchableSelect options={[{ value: "", label: "All maintenance types" }, ...[...new Set(maintenance.map((item) => item.category).filter(Boolean))].map((value) => ({ value, label: value }))]} value={categoryFilter} onChange={(value) => { setCategoryFilter(value || ""); setPage(1); }}/></label>
      <label className="mt-field">Service Provider<SearchableSelect options={[{ value: "", label: "All providers" }, ...[...new Set(maintenance.map((item) => item.vendor).filter(Boolean))].map((value) => ({ value, label: value }))]} value={providerFilter} onChange={(value) => { setProviderFilter(value || ""); setPage(1); }}/></label>
      <label className="mt-field">Service Date<div className="mt-dates"><input aria-label="From date" type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }}/><input aria-label="To date" type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1); }}/></div></label>
      <label className="mt-field">Status<SearchableSelect options={[{ value: "", label: "All statuses" }, ...[...new Set(maintenance.map((item) => item.status).filter(Boolean))].map((value) => ({ value, label: value }))]} value={statusFilter} onChange={(value) => { setStatusFilter(value || ""); setPage(1); }}/></label>
      <Button variant="secondary" onClick={resetFilters} icon={<RotateCcw size={14}/>} style={{ height: 38, whiteSpace: "nowrap" }}>Reset Filters</Button>
    </div></section>

    <section className="mt-table-wrap"><div className="mt-table-head"><strong>Maintenance Overview</strong><span>Matching records: {visible.length}</span></div><div className="mt-scroll"><table className="mt-table"><thead><tr>{["Vehicle Number", "Maintenance Type", "Service Date", "Service Provider", "Odometer Reading", "Total Cost", "Next Service Date", "Status", "Actions"].map((label) => <th key={label} style={label === "Total Cost" ? { textAlign: "right" } : undefined}>{label}</th>)}</tr></thead><tbody>
      {rows.map((item) => { const vehicle = vehicles.find((row) => row.id === item.vehicleId); const statusClass = item.status === "Completed" ? "completed" : item.status === "In Progress" ? "progress" : item.status === "Overdue" ? "overdue" : item.status === "Cancelled" ? "cancelled" : "scheduled"; return <tr key={item.id}>
        <td><div className="mt-vehicle"><strong>{vehicle?.regNo || "Vehicle unavailable"}</strong><small>{vehicle?.vehicleType || "—"}</small></div></td><td>{item.category || "—"}</td><td>{fmtDate(item.date)}</td><td>{item.vendor || "—"}</td><td>{Number(item.odometer || 0).toLocaleString("en-IN")} km</td><td className="mt-cost">{money(item.cost)}</td><td>{fmtDate(item.nextServiceDate)}</td>
        <td><button type="button" className={`mt-badge ${statusClass} mt-status-toggle`} title="Toggle demo status" onClick={() => toggleStatus(item)}>{item.status || "Scheduled"}</button></td>
        <td><div className="mt-row-actions"><button type="button" className="mt-icon-btn" title="View maintenance details" aria-label={`View maintenance record for ${vehicle?.regNo || "vehicle"}`} onClick={() => setDetail(item)}><Eye size={14}/></button><button type="button" className="mt-icon-btn" title="More actions" aria-label={`More actions for ${vehicle?.regNo || "vehicle"}`} onClick={() => setDetail(item)}><MoreVertical size={14}/></button></div></td>
      </tr>; })}
      {!rows.length && <tr><td colSpan={9}><div className="mt-empty"><Wrench size={22} color="#2563eb"/><strong>No maintenance records found</strong>Try changing the filters or add a maintenance record.</div></td></tr>}
    </tbody></table></div>
    <footer className="mt-footer"><div className="mt-footer-group"><span>Rows per page:</span><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50].map((size) => <option key={size} value={size}>{size}</option>)}</select><span>Showing {visible.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, visible.length)} of {visible.length}</span></div><div className="mt-footer-group"><span>Page {safePage} of {pageCount}</span><button className="mt-page-btn" disabled={safePage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><button className="mt-page-btn" disabled={safePage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next</button></div></footer></section>

    {showForm && <div className="mt-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}><form className="mt-drawer" onSubmit={save}>
      <header className="mt-drawer-head"><div><h2>Add Maintenance Record</h2><p>Record a service or repair against a vehicle in the shared transport list.</p></div><button className="mt-close" type="button" aria-label="Close" onClick={closeForm}><X size={17}/></button></header>
      <div className="mt-drawer-body">
        <section className="mt-section"><h3>Vehicle Information</h3><label className="mt-form-field">Select Vehicle<SearchableSelect options={vehicleOptions} value={form.vehicleId} onChange={(value) => setForm((current) => ({ ...current, vehicleId: value || "" }))} placeholder="Choose vehicle"/>
          {selectedVehicle && <span className="mt-vehicle-preview"><div><small>Registration</small><strong>{selectedVehicle.regNo || "—"}</strong></div><div><small>Vehicle type</small><strong>{selectedVehicle.vehicleType || "—"}</strong></div><div><small>Current status</small><strong>{selectedVehicle.status || "—"}</strong></div></span>}</label></section>
        <section className="mt-section"><h3>Maintenance Details</h3><div className="mt-form-grid"><label className="mt-form-field">Maintenance Type<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}><option>Scheduled Service</option><option>Repair</option><option>Inspection</option><option>Tyre Service</option></select></label><label className="mt-form-field">Service Date<Input type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}/></label><label className="mt-form-field">Odometer Reading (km)<Input type="number" min="0" value={form.odometer} onChange={(event) => setForm((current) => ({ ...current, odometer: event.target.value }))}/></label><label className="mt-form-field">Service Provider<Input value={form.vendor} onChange={(event) => setForm((current) => ({ ...current, vendor: event.target.value }))}/></label><label className="mt-form-field">Status<select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}><option>Scheduled</option><option>In Progress</option><option>Completed</option></select></label><label className="mt-form-field full">Problem / Work Description<Input value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}/></label></div></section>
        <section className="mt-section"><h3>Expense Details</h3><label className="mt-form-field">Total Maintenance Cost<div className="mt-amount"><span>₹</span><Input type="number" min="0" value={form.cost} onChange={(event) => setForm((current) => ({ ...current, cost: event.target.value }))}/></div></label></section>
        {formError && <p className="mt-error" role="alert">{formError}</p>}
      </div>
      <footer className="mt-drawer-foot"><Button type="button" variant="secondary" onClick={closeForm}>Cancel</Button><Button type="button" variant="secondary" onClick={() => { setForm(blankForm()); setFormError(""); }}>Reset</Button><Button type="submit" variant="primary">Save Maintenance</Button></footer>
    </form></div>}

    {detail && <div className="mt-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetail(null); }}><aside className="mt-drawer" role="dialog" aria-modal="true"><header className="mt-drawer-head"><div><h2>Maintenance Details</h2><p>{vehicles.find((vehicle) => vehicle.id === detail.vehicleId)?.regNo || "Vehicle unavailable"} · {detail.category || "Maintenance"}</p></div><button className="mt-close" type="button" aria-label="Close details" onClick={() => setDetail(null)}><X size={17}/></button></header><div className="mt-drawer-body"><section className="mt-section"><h3>Record Summary</h3><div className="mt-detail-grid">{[["Vehicle", vehicles.find((vehicle) => vehicle.id === detail.vehicleId)?.regNo], ["Vehicle Type", vehicles.find((vehicle) => vehicle.id === detail.vehicleId)?.vehicleType], ["Maintenance Type", detail.category], ["Service Date", fmtDate(detail.date)], ["Service Provider", detail.vendor], ["Odometer Reading", `${Number(detail.odometer || 0).toLocaleString("en-IN")} km`], ["Work Description", detail.description], ["Next Service Date", fmtDate(detail.nextServiceDate)], ["Status", detail.status]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value || "—"}</strong></div>)}</div></section><section className="mt-section"><h3>Expense</h3><div className="mt-detail-grid"><div><small>Total Maintenance Cost</small><strong className="mt-detail-cost">{money(detail.cost)}</strong></div><div><small>Invoice / Documents</small><strong>—</strong></div></div></section><div className="mt-detail-actions"><Button variant="secondary" onClick={() => setDetail(null)}>Close</Button></div></div></aside></div>}
  </main>;
}
