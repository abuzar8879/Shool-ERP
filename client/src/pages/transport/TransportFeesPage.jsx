import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Banknote, Bus, CheckCircle2, CircleDollarSign, Clock3, Download, Eye,
  MoreVertical, Pencil, Plus, RotateCcw, Search, X,
} from "lucide-react";
import { Button, Input, SearchableSelect } from "../../components/ui/index.js";

const money = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;
const blankForm = () => ({ routeId: "", name: "", amount: "", frequency: "Academic Year", status: "Active" });

export default function TransportFeesPage({ routes = [], feePlans = [], onFeePlansChange, activeBranch = null, activeYear = null }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [routeFilter, setRouteFilter] = useState("");
  const [frequencyFilter, setFrequencyFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(blankForm);
  const [formError, setFormError] = useState("");
  const [detail, setDetail] = useState(null);

  const routeOptions = routes.map((route) => ({ value: route.id, label: `${route.routeCode || "Route"} · ${route.routeName || ""}` }));
  const visible = useMemo(() => feePlans.filter((plan) => {
    const route = routes.find((item) => item.id === plan.routeId);
    const term = query.trim().toLowerCase();
    return (!status || plan.status === status)
      && (!routeFilter || plan.routeId === routeFilter)
      && (!frequencyFilter || plan.frequency === frequencyFilter)
      && (!term || `${plan.name || ""} ${route?.routeCode || ""} ${route?.routeName || ""}`.toLowerCase().includes(term));
  }), [feePlans, routes, status, routeFilter, frequencyFilter, query]);
  const totalPages = Math.max(1, Math.ceil(visible.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = visible.slice((safePage - 1) * pageSize, safePage * pageSize);
  const configuredTotal = feePlans.reduce((sum, plan) => sum + Number(plan.amount || 0), 0);

  function resetFilters() {
    setQuery(""); setStatus(""); setRouteFilter(""); setFrequencyFilter(""); setPage(1);
  }
  function openAdd() { setEditing(null); setForm(blankForm()); setFormError(""); setShowForm(true); }
  function openEdit(plan) { setEditing(plan.id); setForm({ ...blankForm(), ...plan }); setFormError(""); setShowForm(true); }
  function closeForm() { setShowForm(false); setEditing(null); setFormError(""); }
  function save(event) {
    event.preventDefault();
    if (!form.routeId || !form.name.trim() || Number(form.amount) < 0 || form.amount === "") {
      setFormError("Select a route, enter a plan name and provide a valid amount.");
      return;
    }
    const next = { ...form, id: editing || `feeplan-${Date.now()}`, amount: Number(form.amount), schoolId: activeBranch?.schoolId || "school-default", branchId: activeBranch?.id || "branch-default", academicYearId: activeYear?.id || "year-default" };
    onFeePlansChange?.((current) => editing ? current.map((plan) => plan.id === editing ? next : plan) : [next, ...current]);
    closeForm();
  }
  function exportExcel() {
    const rows = visible.map((plan) => {
      const route = routes.find((item) => item.id === plan.routeId);
      return { "Fee Plan": plan.name, "Route Code": route?.routeCode || "", "Route Name": route?.routeName || "", "Academic Year": activeYear?.name || "", "Billing Frequency": plan.frequency, Amount: Number(plan.amount || 0), Status: plan.status };
    });
    const sheet = XLSX.utils.json_to_sheet(rows);
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, sheet, "Transport Fees");
    XLSX.writeFile(book, "transport-fees.xlsx");
  }

  return <main className="tf-page">
    <style>{`
      .tf-page{--tf-navy:#102a56;--tf-blue:#2563eb;--tf-border:var(--border,#e2e8f0);width:100%;min-width:0;color:#334155;display:flex;flex-direction:column;gap:16px;padding:0 0 28px;}
      .tf-page *{box-sizing:border-box}.tf-header{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}.tf-header h1{margin:2px 0 5px;color:var(--tf-navy);font-size:27px;line-height:1.2;letter-spacing:-.03em}.tf-header p{margin:0;color:#64748b;font-size:14px}.tf-header-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
      .tf-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.tf-metric{min-height:96px;border:1px solid var(--tf-border);border-radius:12px;background:#fff;padding:16px 17px;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;transition:border-color .15s,box-shadow .15s,transform .15s}.tf-metric:hover{border-color:#93c5fd;box-shadow:0 8px 18px #1d4edb1a;transform:translateY(-2px)}.tf-metric>span{display:grid;gap:8px}.tf-metric small{font-size:12px;color:#64748b;font-weight:600}.tf-metric strong{font-size:22px;line-height:1.15;color:var(--tf-navy);overflow-wrap:anywhere}.tf-metric-icon{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;flex:none}.tf-metric-note{color:#64748b;font-size:11px;font-weight:500}
      .tf-tabs{display:flex;gap:4px;border-bottom:1px solid var(--tf-border);min-height:42px}.tf-tab{position:relative;border:0;background:transparent;color:#475569;padding:0 14px 11px;font-size:13px;font-weight:600;cursor:pointer}.tf-tab.active{color:#1d4ed8}.tf-tab.active:after{content:"";position:absolute;bottom:-1px;left:0;right:0;height:2px;background:#2563eb;border-radius:2px}
      .tf-filter{background:#fff;border:1px solid var(--tf-border);border-radius:12px;padding:14px}.tf-filter-grid{display:grid;grid-template-columns:minmax(200px,1.5fr) repeat(3,minmax(140px,1fr)) auto;align-items:end;gap:10px}.tf-field{display:flex;flex-direction:column;gap:6px;min-width:0;color:#334155;font-size:12px;font-weight:600}.tf-search{position:relative}.tf-search svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#94a3b8;z-index:1}.tf-search input{padding-left:32px!important}.tf-field select{height:38px;width:100%;border:1px solid var(--tf-border);border-radius:7px;padding:0 10px;background:#fff;color:#334155;font:inherit;font-weight:400}.tf-year-context{height:38px;display:flex;align-items:center;border:1px solid var(--tf-border);border-radius:7px;padding:0 10px;background:#f8fafc;color:#475569;font-weight:400}
      .tf-table-wrap{background:#fff;border:1px solid var(--tf-border);border-radius:12px;overflow:hidden}.tf-table-head{padding:13px 16px;border-bottom:1px solid var(--tf-border);display:flex;align-items:center;justify-content:space-between;gap:12px}.tf-table-head strong{font-size:14.5px;color:var(--tf-navy)}.tf-table-head span{font-size:12px;color:#64748b}.tf-scroll{width:100%;overflow-x:auto}.tf-table{width:100%;min-width:850px;border-collapse:collapse;font-size:13px}.tf-table th{text-align:left;background:#f8fafc;color:#475569;font-size:11px;font-weight:700;letter-spacing:.035em;padding:11px 12px;white-space:nowrap;border-bottom:1px solid var(--tf-border)}.tf-table td{padding:11px 12px;border-bottom:1px solid #edf1f5;color:#334155;vertical-align:middle}.tf-table tbody tr:last-child td{border-bottom:0}.tf-plan-name{display:grid;gap:3px}.tf-plan-name strong{color:var(--tf-navy);font-size:13px}.tf-plan-name small{font-size:11px;color:#64748b}.tf-money{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;color:var(--tf-navy)!important;white-space:nowrap}.tf-badge{display:inline-flex;align-items:center;padding:2px 9px;border:1px solid;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap}.tf-actions{display:flex;justify-content:flex-end;gap:4px}.tf-action{width:30px;height:30px;border:1px solid var(--tf-border);background:#fff;border-radius:6px;color:#475569;display:grid;place-items:center;cursor:pointer}.tf-action:hover{background:#eff6ff;border-color:#bfdbfe;color:#1d4ed8}.tf-empty{padding:40px 20px;text-align:center;color:#64748b;font-size:13px}.tf-empty strong{display:block;color:var(--tf-navy);font-size:14px;margin-bottom:5px}.tf-footer{padding:10px 15px;border-top:1px solid var(--tf-border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;color:#64748b;font-size:12px}.tf-footer-group{display:flex;align-items:center;gap:8px}.tf-footer select{height:30px;border:1px solid var(--tf-border);border-radius:6px;background:#fff;color:#334155;padding:0 6px}.tf-page-control{height:30px;padding:0 10px;border:1px solid var(--tf-border);border-radius:6px;background:#fff;color:#334155;cursor:pointer}.tf-page-control:disabled{opacity:.4;cursor:not-allowed}
      .tf-overlay{position:fixed;inset:0;z-index:90;background:#0f172a66;display:flex;justify-content:flex-end}.tf-drawer{width:min(560px,100%);height:100%;background:#fff;box-shadow:-16px 0 40px #0f172a24;display:flex;flex-direction:column;animation:tf-slide-in .18s ease-out}.tf-drawer-head{padding:20px 22px 16px;border-bottom:1px solid var(--tf-border);display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.tf-drawer-head h2{margin:0;color:var(--tf-navy);font-size:19px}.tf-drawer-head p{margin:5px 0 0;color:#64748b;font-size:13px}.tf-close{width:32px;height:32px;border:1px solid var(--tf-border);border-radius:7px;background:#fff;color:#64748b;display:grid;place-items:center;cursor:pointer}.tf-drawer-body{overflow:auto;padding:18px 22px;display:grid;gap:14px}.tf-form-field{display:flex;flex-direction:column;gap:6px;color:#334155;font-size:12px;font-weight:600}.tf-form-field input{width:100%}.tf-form-field select{height:38px;border:1px solid var(--tf-border);border-radius:7px;padding:0 10px;background:white;color:#334155;font:inherit;font-weight:400}.tf-amount-wrap{position:relative}.tf-amount-wrap span{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:#64748b;font-weight:600}.tf-amount-wrap input{padding-left:30px!important}.tf-preview{border:1px solid #dbeafe;background:#f8fbff;border-radius:10px;padding:13px;display:grid;gap:9px}.tf-preview h3{font-size:13px;color:var(--tf-navy);margin:0}.tf-preview-row{display:flex;justify-content:space-between;gap:12px;font-size:12px;color:#64748b}.tf-preview-row strong{color:#334155;text-align:right}.tf-error{margin:0;color:#b91c1c;font-size:12px}.tf-drawer-foot{margin-top:auto;padding:13px 22px;border-top:1px solid var(--tf-border);display:flex;justify-content:flex-end;gap:8px;background:#fff}
      .tf-detail{position:fixed;inset:0;z-index:91;background:#0f172a66;display:grid;place-items:center;padding:18px}.tf-detail-card{width:min(520px,100%);background:#fff;border-radius:13px;border:1px solid var(--tf-border);box-shadow:0 20px 50px #0f172a30;padding:20px}.tf-detail-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}.tf-detail-head h2{margin:0;color:var(--tf-navy);font-size:18px}.tf-detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:18px 0}.tf-detail-grid div{padding:11px;background:#f8fafc;border-radius:8px;display:grid;gap:5px}.tf-detail-grid span{font-size:11px;color:#64748b}.tf-detail-grid strong{font-size:13px;color:#334155}
      @keyframes tf-slide-in{from{transform:translateX(18px);opacity:.7}to{transform:translateX(0);opacity:1}}@media(max-width:1050px){.tf-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.tf-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:680px){.tf-header{flex-direction:column}.tf-header-actions{width:100%}.tf-header-actions>*{flex:1}.tf-filter-grid{grid-template-columns:1fr 1fr}.tf-tab{padding-left:9px;padding-right:9px}.tf-table-head{align-items:flex-start;flex-direction:column}.tf-detail-grid{grid-template-columns:1fr 1fr}}@media(max-width:430px){.tf-filter-grid{grid-template-columns:1fr}.tf-metrics{gap:9px}.tf-metric{min-height:82px;padding:12px}.tf-metric strong{font-size:18px}.tf-metric-icon{width:34px;height:34px}}
    `}</style>

    <header className="tf-header">
      <div><h1>Transport Fees</h1><p>Configure transport charges and monitor student transport fee payments.</p></div>
      <div className="tf-header-actions">
        <Button variant="secondary" onClick={exportExcel} icon={<Download size={15}/>}>
          Export Excel
        </Button>
        <Button variant="primary" onClick={openAdd} icon={<Plus size={15}/>}>Configure Fees</Button>
      </div>
    </header>

    <section className="tf-metrics" aria-label="Transport fee summary">
      {[
        ["Total Transport Fees", money(configuredTotal), CircleDollarSign, "#eff6ff", "#2563eb", `${feePlans.length} configured plans`],
        ["Collected Amount", "Unavailable", CheckCircle2, "#ecfdf5", "#15803d", "No collection records connected"],
        ["Outstanding Amount", "Unavailable", Banknote, "#fff7ed", "#c2410c", "No student balances connected"],
        ["Overdue Amount", "Unavailable", Clock3, "#fef2f2", "#b91c1c", "No due-date records connected"],
      ].map(([label, value, Icon, bg, color, note]) => <article className="tf-metric" key={label}>
        <span><small>{label}</small><strong>{value}</strong><small className="tf-metric-note">{note}</small></span>
        <i className="tf-metric-icon" style={{ background: bg, color }}><Icon size={19}/></i>
      </article>)}
    </section>

    <nav className="tf-tabs" aria-label="Transport fee views"><button className="tf-tab active" type="button">Fee Configuration</button></nav>

    <section className="tf-filter">
      <div className="tf-filter-grid">
        <label className="tf-field">Search fee plan or route<div className="tf-search"><Search size={15}/><Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search by plan, route code or name"/></div></label>
        <label className="tf-field">Academic Year<div className="tf-year-context" title="Change the academic year using the workspace header">{activeYear?.name || "Current academic year"}</div></label>
        <label className="tf-field">Route<SearchableSelect options={[{ value: "", label: "All routes" }, ...routeOptions]} value={routeFilter} onChange={(value) => { setRouteFilter(value || ""); setPage(1); }}/></label>
        <label className="tf-field">Billing Frequency<select value={frequencyFilter} onChange={(event) => { setFrequencyFilter(event.target.value); setPage(1); }}><option value="">All frequencies</option>{[...new Set(feePlans.map((plan) => plan.frequency).filter(Boolean))].map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="tf-field">Status<SearchableSelect options={[{ value: "", label: "All statuses" }, { value: "Active", label: "Active" }, { value: "Draft", label: "Draft" }, { value: "Inactive", label: "Inactive" }]} value={status} onChange={(value) => { setStatus(value || ""); setPage(1); }}/></label>
        <Button variant="secondary" onClick={resetFilters} icon={<RotateCcw size={14}/>} style={{ height: 38, whiteSpace: "nowrap" }}>Reset Filters</Button>
      </div>
    </section>

    <section className="tf-table-wrap">
      <div className="tf-table-head"><strong>Transport Fee Structure</strong><span>Matching records: {visible.length}</span></div>
      <div className="tf-scroll"><table className="tf-table">
        <thead><tr><th>Fee Plan</th><th>Route Code</th><th>Route Name</th><th>Billing Frequency</th><th style={{ textAlign: "right" }}>Amount</th><th>Academic Year</th><th>Status</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
        <tbody>{paged.map((plan) => {
          const route = routes.find((item) => item.id === plan.routeId);
          const badge = plan.status === "Active" ? { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" } : plan.status === "Scheduled" ? { bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" } : { bg: "#f1f5f9", color: "#64748b", border: "#cbd5e1" };
          return <tr key={plan.id}>
            <td><div className="tf-plan-name"><strong>{plan.name}</strong><small>{plan.frequency || "Transport plan"}</small></div></td>
            <td>{route?.routeCode || "—"}</td><td>{route?.routeName || "Route unavailable"}</td>
            <td>{plan.frequency || "—"}</td><td className="tf-money">{money(plan.amount)}</td><td>{activeYear?.name || "—"}</td>
            <td><span className="tf-badge" style={{ background: badge.bg, color: badge.color, borderColor: badge.border }}>{plan.status || "Draft"}</span></td>
            <td><div className="tf-actions"><button className="tf-action" type="button" title="View fee plan" aria-label={`View ${plan.name}`} onClick={() => setDetail(plan)}><Eye size={14}/></button><button className="tf-action" type="button" title="Edit fee plan" aria-label={`Edit ${plan.name}`} onClick={() => openEdit(plan)}><Pencil size={14}/></button><button className="tf-action" type="button" title="More actions" aria-label={`More actions for ${plan.name}`} onClick={() => setDetail(plan)}><MoreVertical size={14}/></button></div></td>
          </tr>;
        })}
        {!paged.length && <tr><td colSpan={8}><div className="tf-empty"><Bus size={22} style={{ color: "#2563eb", marginBottom: 7 }}/><strong>No fee plans found</strong>Adjust your filters or configure a transport fee plan.</div></td></tr>}
        </tbody>
      </table></div>
      <footer className="tf-footer"><div className="tf-footer-group"><span>Rows per page</span><select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50].map((size) => <option key={size} value={size}>{size}</option>)}</select><span>Showing {visible.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, visible.length)} of {visible.length}</span></div><div className="tf-footer-group"><span>Page {safePage} of {totalPages}</span><button className="tf-page-control" disabled={safePage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</button><button className="tf-page-control" disabled={safePage >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}>Next</button></div></footer>
    </section>

    {showForm && <div className="tf-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}><form className="tf-drawer" onSubmit={save}>
      <div className="tf-drawer-head"><div><h2>{editing ? "Edit Fee Configuration" : "Configure Fees"}</h2><p>Set the route and billing details for this transport fee plan.</p></div><button className="tf-close" type="button" aria-label="Close" onClick={closeForm}><X size={17}/></button></div>
      <div className="tf-drawer-body">
        <label className="tf-form-field">Route<SearchableSelect options={routeOptions} value={form.routeId} onChange={(value) => { const route = routes.find((item) => item.id === value); setForm((current) => ({ ...current, routeId: value || "", name: current.name || `${route?.routeCode || ""} Annual Transport Fee` })); }}/></label>
        <label className="tf-form-field">Plan name<Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}/></label>
        <label className="tf-form-field">Amount<div className="tf-amount-wrap"><span>₹</span><Input type="number" min="0" step="1" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}/></div></label>
        <label className="tf-form-field">Billing frequency<select value={form.frequency} onChange={(event) => setForm((current) => ({ ...current, frequency: event.target.value }))}><option>Academic Year</option><option>Monthly</option><option>Term</option></select></label>
        <label className="tf-form-field">Status<select value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}><option>Active</option><option>Draft</option><option>Inactive</option></select></label>
        <section className="tf-preview"><h3>Fee Preview</h3><div className="tf-preview-row"><span>Route</span><strong>{routes.find((route) => route.id === form.routeId)?.routeName || "Select a route"}</strong></div><div className="tf-preview-row"><span>Billing frequency</span><strong>{form.frequency || "—"}</strong></div><div className="tf-preview-row"><span>Configured amount</span><strong>{form.amount === "" ? "—" : money(form.amount)}</strong></div></section>
        {formError && <p className="tf-error" role="alert">{formError}</p>}
      </div>
      <div className="tf-drawer-foot"><Button type="button" variant="secondary" onClick={closeForm}>Cancel</Button><Button type="button" variant="secondary" onClick={() => { setForm(blankForm()); setFormError(""); }}>Reset</Button><Button type="submit" variant="primary">Save Configuration</Button></div>
    </form></div>}

    {detail && <div className="tf-detail" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetail(null); }}><section className="tf-detail-card"><div className="tf-detail-head"><div><h2>{detail.name}</h2><p style={{ color: "#64748b", margin: "5px 0 0", fontSize: 13 }}>Transport fee plan details</p></div><button className="tf-close" aria-label="Close details" onClick={() => setDetail(null)}><X size={17}/></button></div><div className="tf-detail-grid"><div><span>Route</span><strong>{routes.find((route) => route.id === detail.routeId)?.routeName || "Route unavailable"}</strong></div><div><span>Billing frequency</span><strong>{detail.frequency || "—"}</strong></div><div><span>Academic year</span><strong>{activeYear?.name || "—"}</strong></div><div><span>Amount</span><strong>{money(detail.amount)}</strong></div></div><div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><Button variant="secondary" onClick={() => setDetail(null)}>Close</Button><Button variant="primary" onClick={() => { setDetail(null); openEdit(detail); }} icon={<Pencil size={14}/>}>Edit</Button></div></section></div>}
  </main>;
}
