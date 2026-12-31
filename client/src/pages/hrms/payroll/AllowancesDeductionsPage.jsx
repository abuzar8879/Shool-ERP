import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Eye,
  Info,
  MinusCircle,
  Pencil,
  Plus,
  PlusCircle,
  Power,
  RotateCcw,
  XCircle,
} from "lucide-react";
import {
  Button,
  ConfirmModal,
  Input,
  Pagination,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import {
  MOCK_ALLOWANCES,
  MOCK_DEDUCTIONS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
} from "../../../data/hrmsMockData.js";

const FREQUENCIES = ["Monthly", "Quarterly", "Half-Yearly", "Yearly", "One-Time"];
const STAFF_SCOPES = ["All Staff", "Teaching Staff", "Non-Teaching Staff", "Specific Departments", "Specific Designations"];

const EMPTY_COMP = (kind) => ({
  id: "",
  kind,
  name: "",
  code: "",
  description: "",
  calcType: "Fixed Amount",
  defaultValue: "",
  calcBase: "Basic Salary",
  frequency: "Monthly",
  staffScope: "All Staff",
  departments: [],
  designations: [],
  allowOverride: true,
  showOnSlip: true,
  status: "Active",
});

export default function AllowancesDeductionsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void activeBranch; void activeYear; void academicYears; void user; void permissions;

  const navigate = useNavigate();
  const [allowances, setAllowances] = useState(() => MOCK_ALLOWANCES);
  const [deductions, setDeductions] = useState(() => MOCK_DEDUCTIONS);
  const [tab, setTab] = useState("allowance"); // allowance | deduction

  // Filters
  const [search, setSearch] = useState("");
  const [calcFilter, setCalcFilter] = useState("ALL");
  const [freqFilter, setFreqFilter] = useState("ALL");
  const [staffFilter, setStaffFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawer & modal
  const [drawer, setDrawer] = useState({ open: false, mode: "add", form: EMPTY_COMP("allowance") });
  const [toggleTarget, setToggleTarget] = useState(null);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const counts = useMemo(() => {
    const all = [...allowances, ...deductions];
    return {
      allowances: allowances.length,
      deductions: deductions.length,
      active: all.filter((c) => c.status === "Active").length,
      inactive: all.filter((c) => c.status === "Inactive").length,
    };
  }, [allowances, deductions]);

  const activeList = tab === "allowance" ? allowances : deductions;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeList.filter((c) => {
      if (calcFilter !== "ALL" && c.calcType !== calcFilter) return false;
      if (freqFilter !== "ALL" && c.frequency !== freqFilter) return false;
      if (staffFilter !== "ALL" && c.staffScope !== staffFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (q && !`${c.name} ${c.code}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activeList, search, calcFilter, freqFilter, staffFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setSearch(""); setCalcFilter("ALL"); setFreqFilter("ALL"); setStaffFilter("ALL"); setStatusFilter("ALL"); setPage(1);
  };

  const openAdd = (kind) => {
    setFormError("");
    setDrawer({ open: true, mode: "add", form: EMPTY_COMP(kind) });
  };

  const saveComponent = () => {
    const f = drawer.form;
    if (!f.name.trim() || !f.code.trim() || f.defaultValue === "") {
      setFormError("Name, Code, and Default Value are required.");
      return;
    }
    const next = {
      ...f,
      id: f.id || `${f.kind}-${Date.now().toString(36)}`,
      name: f.name.trim(),
      code: f.code.trim().toUpperCase(),
      defaultValue: Number(f.defaultValue),
      calcBase: f.calcType === "Percentage" ? f.calcBase : "—",
    };
    const setter = f.kind === "allowance" ? setAllowances : setDeductions;
    setter((prev) => (drawer.mode === "edit" ? prev.map((x) => (x.id === next.id ? next : x)) : [next, ...prev]));
    setDrawer({ open: false, mode: "add", form: EMPTY_COMP(f.kind) });
    setTab(f.kind);
    setToast({ type: "success", message: `${next.name} ${drawer.mode === "edit" ? "updated" : "added"} (UI session state).` });
  };

  const confirmToggle = () => {
    if (!toggleTarget) return;
    const nextStatus = toggleTarget.status === "Active" ? "Inactive" : "Active";
    const setter = toggleTarget.kind === "allowance" ? setAllowances : setDeductions;
    setter((prev) => prev.map((x) => (x.id === toggleTarget.id ? { ...x, status: nextStatus } : x)));
    setToast({ type: "success", message: `${toggleTarget.name} marked ${nextStatus} (UI session state).` });
    setToggleTarget(null);
  };

  const toggleArr = (key, val) => {
    setDrawer((s) => {
      const cur = s.form[key] || [];
      return { ...s, form: { ...s.form, [key]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] } };
    });
  };

  const f = drawer.form;
  const isView = drawer.mode === "view";
  const isAllowance = f.kind === "allowance";

  return (
    <div className="ad-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .ad-page .ad-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .ad-page .ad-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .ad-page .ad-filter-card input, .ad-page .ad-filter-card select { height: 38px; box-sizing: border-box; }
        @media (max-width: 960px) { .ad-page .ad-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .ad-page .ad-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Allowances &amp; Deductions
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => openAdd("allowance")}><Plus size={14} /> Add Allowance</Button>
          <Button variant="primary" onClick={() => openAdd("deduction")}><Plus size={14} /> Add Deduction</Button>
        </div>
      </div>

      {/* Info Banner */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E3A8A", fontSize: 12.5, flexWrap: "wrap" }}>
        <Info size={15} style={{ flexShrink: 0 }} />
        <span>
          Statutory deductions (PF, ESIC, PT, TDS) are managed in{" "}
          <button type="button" onClick={() => navigate("/workspace/hrms/payroll/statutory")} style={linkBtnStyle}>Statutory Deductions</button>{" "}
          and loan recoveries in{" "}
          <button type="button" onClick={() => navigate("/workspace/hrms/payroll/loans")} style={linkBtnStyle}>Loan &amp; Advance</button>.
        </span>
      </div>

      {/* 4 Summary Cards */}
      <div className="ad-kpi-grid">
        {[
          { label: "Total Allowances", value: counts.allowances, bg: "#DCFCE7", color: "#15803D", Icon: PlusCircle, onClick: () => { setTab("allowance"); setStatusFilter("ALL"); } },
          { label: "Total Deductions", value: counts.deductions, bg: "#FEE2E2", color: "#DC2626", Icon: MinusCircle, onClick: () => { setTab("deduction"); setStatusFilter("ALL"); } },
          { label: "Active Components", value: counts.active, bg: "#DBEAFE", color: "#1D4ED8", Icon: CheckCircle2, onClick: () => setStatusFilter("Active") },
          { label: "Inactive Components", value: counts.inactive, bg: "#F1F5F9", color: "#475569", Icon: XCircle, onClick: () => setStatusFilter("Inactive") },
        ].map((k) => (
          <button key={k.label} type="button" onClick={k.onClick} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left", height: "100%" }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div><div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div></div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><k.Icon size={19} /></div>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[["allowance", `Allowances (${counts.allowances})`], ["deduction", `Deductions (${counts.deductions})`]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setPage(1); }} style={{ padding: "9px 16px", fontSize: 13.5, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{lbl}</button>
        ))}
      </div>

      {/* Filters */}
      <div className="ad-filter-card" style={cardStyle}>
        <div className="ad-filter-grid">
          <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name or code..." /></div>
          <div><label style={labelStyle}>Calculation Type</label><Select value={calcFilter} onChange={(e) => { setCalcFilter(e.target.value); setPage(1); }}><option value="ALL">All Types</option><option>Fixed Amount</option><option>Percentage</option></Select></div>
          <div><label style={labelStyle}>Frequency</label><Select value={freqFilter} onChange={(e) => { setFreqFilter(e.target.value); setPage(1); }}><option value="ALL">All</option>{FREQUENCIES.map((fr) => <option key={fr}>{fr}</option>)}</Select></div>
          <div><label style={labelStyle}>Staff Type</label><Select value={staffFilter} onChange={(e) => { setStaffFilter(e.target.value); setPage(1); }}><option value="ALL">All</option>{STAFF_SCOPES.map((sc) => <option key={sc}>{sc}</option>)}</Select></div>
          <div><label style={labelStyle}>Status</label><Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}><option value="ALL">All</option><option>Active</option><option>Inactive</option></Select></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset Filters</Button>
        </div>
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={theadRowStyle}>
              <th style={thStyle}>Sr. No.</th>
              <th style={thStyle}>{tab === "allowance" ? "Allowance Code" : "Deduction Code"}</th>
              <th style={thStyle}>{tab === "allowance" ? "Allowance Name" : "Deduction Name"}</th>
              <th style={thStyle}>Calculation Type</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Default Value</th>
              <th style={thStyle}>Calculation Base</th>
              <th style={thStyle}>Frequency</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={9} style={{ padding: 44, textAlign: "center", color: "var(--muted)" }}>No components found matching the selected filters.</td></tr>
            ) : paged.map((c, idx) => (
              <tr key={c.id} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={tdStyle}>{(safePage - 1) * pageSize + idx + 1}</td>
                <td style={{ ...tdStyle, fontWeight: 700, color: tab === "allowance" ? "#15803D" : "#B91C1C" }}>{c.code}</td>
                <td style={{ ...tdStyle, fontWeight: 600, color: "#0F172A" }}>{c.name}</td>
                <td style={tdStyle}>{c.calcType}</td>
                <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: tab === "allowance" ? "#15803D" : "#B91C1C" }}>
                  {c.calcType === "Percentage" ? `${c.defaultValue}%` : `₹${Number(c.defaultValue).toLocaleString("en-IN")}`}
                </td>
                <td style={tdStyle}>{c.calcBase || "—"}</td>
                <td style={tdStyle}>{c.frequency}</td>
                <td style={tdStyle}><StatusPill status={c.status} /></td>
                <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                  <div style={{ display: "inline-flex", gap: 4 }}>
                    <button type="button" title="View" style={iconBtnStyle} onClick={() => setDrawer({ open: true, mode: "view", form: { ...c } })}><Eye size={13} /></button>
                    <button type="button" title="Edit" style={iconBtnStyle} onClick={() => { setFormError(""); setDrawer({ open: true, mode: "edit", form: { ...c } }); }}><Pencil size={13} /></button>
                    <button type="button" title={c.status === "Active" ? "Deactivate" : "Activate"} style={iconBtnStyle} onClick={() => setToggleTarget(c)}><Power size={13} color={c.status === "Active" ? "#DC2626" : "#15803D"} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div style={{ padding: "12px 16px" }}>
            <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
          </div>
        )}
      </div>

      {/* Add / Edit / View Drawer */}
      <SideDrawer
        open={drawer.open}
        onClose={() => setDrawer({ open: false, mode: "add", form: EMPTY_COMP(tab) })}
        title={isView ? `${isAllowance ? "Allowance" : "Deduction"} Details` : `${drawer.mode === "edit" ? "Edit" : "Add"} ${isAllowance ? "Allowance" : "Deduction"}`}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {formError && !isView && <div style={errorBoxStyle}>{formError}</div>}
          <div><label style={labelStyle}>Name <Req /></label><Input disabled={isView} value={f.name} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, name: e.target.value } }))} /></div>
          <div><label style={labelStyle}>Code <Req /></label><Input disabled={isView} value={f.code} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, code: e.target.value } }))} /></div>
          <div><label style={labelStyle}>Description</label><Textarea rows={2} disabled={isView} value={f.description} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, description: e.target.value } }))} /></div>
          <div><label style={labelStyle}>Calculation Type <Req /></label><Select disabled={isView} value={f.calcType} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, calcType: e.target.value } }))}><option>Fixed Amount</option><option>Percentage</option></Select></div>
          <div><label style={labelStyle}>{f.calcType === "Percentage" ? "Percentage (%)" : "Amount (₹)"} <Req /></label><Input type="number" min={0} disabled={isView} value={f.defaultValue} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, defaultValue: e.target.value } }))} /></div>
          {f.calcType === "Percentage" && (
            <div>
              <label style={labelStyle}>Calculation Base</label>
              <Select disabled={isView} value={f.calcBase} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, calcBase: e.target.value } }))}>
                <option>Basic Salary</option>
                <option>{isAllowance ? "Other Eligible Earnings" : "Gross Salary"}</option>
              </Select>
            </div>
          )}
          <div><label style={labelStyle}>{isAllowance ? "Payment Frequency" : "Deduction Frequency"}</label><Select disabled={isView} value={f.frequency} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, frequency: e.target.value } }))}>{FREQUENCIES.map((fr) => <option key={fr}>{fr}</option>)}</Select></div>
          <div><label style={labelStyle}>Applicability</label><Select disabled={isView} value={f.staffScope} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, staffScope: e.target.value } }))}>{STAFF_SCOPES.map((sc) => <option key={sc}>{sc}</option>)}</Select></div>
          {f.staffScope === "Specific Departments" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{MOCK_DEPARTMENTS.map((d) => <button key={d.id} type="button" disabled={isView} onClick={() => toggleArr("departments", d.name)} style={chipStyle((f.departments || []).includes(d.name))}>{d.name}</button>)}</div>
          )}
          {f.staffScope === "Specific Designations" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{MOCK_DESIGNATIONS.map((d) => <button key={d.id} type="button" disabled={isView} onClick={() => toggleArr("designations", d.name)} style={chipStyle((f.designations || []).includes(d.name))}>{d.name}</button>)}</div>
          )}
          <label style={toggleRowStyle}><span>Allow Employee-wise Override</span><input type="checkbox" disabled={isView} checked={Boolean(f.allowOverride)} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, allowOverride: e.target.checked } }))} /></label>
          <label style={toggleRowStyle}><span>Show on Salary Slip</span><input type="checkbox" disabled={isView} checked={Boolean(f.showOnSlip)} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, showOnSlip: e.target.checked } }))} /></label>
          <div><label style={labelStyle}>Status</label><Select disabled={isView} value={f.status} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, status: e.target.value } }))}><option>Active</option><option>Inactive</option></Select></div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
            <Button variant="secondary" onClick={() => setDrawer({ open: false, mode: "add", form: EMPTY_COMP(tab) })}>{isView ? "Close" : "Cancel"}</Button>
            {isView ? (
              <Button variant="primary" onClick={() => setDrawer((s) => ({ ...s, mode: "edit" }))}>Edit</Button>
            ) : (
              <Button variant="primary" onClick={saveComponent}>{drawer.mode === "edit" ? `Update ${isAllowance ? "Allowance" : "Deduction"}` : `Save ${isAllowance ? "Allowance" : "Deduction"}`}</Button>
            )}
          </div>
        </div>
      </SideDrawer>

      <ConfirmModal
        open={Boolean(toggleTarget)}
        title={toggleTarget?.status === "Active" ? "Deactivate Component" : "Activate Component"}
        message={toggleTarget ? `Change status of "${toggleTarget.name}" (${toggleTarget.code}) from ${toggleTarget.status} to ${toggleTarget.status === "Active" ? "Inactive" : "Active"}?` : ""}
        confirmLabel="Confirm"
        onConfirm={confirmToggle}
        onCancel={() => setToggleTarget(null)}
      />

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function StatusPill({ status }) {
  const active = status === "Active";
  return <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: active ? "#DCFCE7" : "#F1F5F9", color: active ? "#15803D" : "#475569", whiteSpace: "nowrap" }}>{status}</span>;
}

function Req() { return <span style={{ color: "#DC2626" }}>*</span>; }

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const theadRowStyle = { background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const linkBtnStyle = { background: "none", border: "none", color: "#1D4ED8", fontWeight: 700, textDecoration: "underline", cursor: "pointer", padding: 0 };
const toggleRowStyle = { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", borderRadius: 9, border: "1px solid var(--border)", background: "#F8FAFC", fontSize: 13, fontWeight: 500, cursor: "pointer" };
const errorBoxStyle = { background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 8, padding: "8px 10px", fontSize: 12.5 };
const chipStyle = (active) => ({ padding: "5px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600, border: active ? "1.5px solid #2563EB" : "1px solid var(--border)", background: active ? "#EFF6FF" : "#fff", color: active ? "#1D4ED8" : "#334155", cursor: "pointer" });
