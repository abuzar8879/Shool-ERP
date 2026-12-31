import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  FileSpreadsheet,
  Pencil,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  SideDrawer,
  ToastNotification,
} from "../../../components/ui/index.js";
import {
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_STAFF,
  MOCK_STATUTORY_CONFIGS,
} from "../../../data/hrmsMockData.js";

const TABS = [
  { id: "config", label: "Employee Configuration" },
  { id: "pf", label: "Provident Fund (PF)" },
  { id: "esic", label: "ESIC" },
  { id: "pt", label: "Professional Tax (PT)" },
  { id: "tds", label: "TDS" },
];

const FY_OPTIONS = [
  { value: "2026-2027", label: "2026-2027" },
  { value: "2025-2026", label: "2025-2026" },
];

const MONTH_OPTIONS = [
  { value: "December 2026", label: "December 2026" },
  { value: "November 2026", label: "November 2026" },
  { value: "October 2026", label: "October 2026" },
  { value: "January 2027", label: "January 2027" },
];

const DEDUCTION_TYPE_OPTIONS = [
  { value: "ALL", label: "All Types" },
  { value: "PF", label: "Provident Fund (PF)" },
  { value: "ESIC", label: "ESIC" },
  { value: "PT", label: "Professional Tax (PT)" },
  { value: "TDS", label: "TDS" },
];

const PAGE_SIZE = 6;

function fmtInr(n) {
  return n ? `₹${Number(n).toLocaleString("en-IN")}` : "—";
}

function StatusPill({ applicable }) {
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        background: applicable ? "#DCFCE7" : "#F1F5F9",
        color: applicable ? "#15803D" : "#64748B",
        border: `1px solid ${applicable ? "#BBF7D0" : "#CBD5E1"}`,
        whiteSpace: "nowrap",
      }}
    >
      {applicable ? "Applicable" : "Not Applicable"}
    </span>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 12.5, fontWeight: 600, color: checked ? "#15803D" : "#64748B" }}>
      <span
        onClick={(e) => { e.preventDefault(); onChange(!checked); }}
        style={{
          width: 38,
          height: 20,
          borderRadius: 999,
          background: checked ? "#1D4ED8" : "#CBD5E1",
          position: "relative",
          transition: "background 0.15s ease",
          display: "inline-block",
        }}
      >
        <span
          style={{
            position: "absolute",
            top: 2,
            left: checked ? 20 : 2,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#FFFFFF",
            transition: "left 0.15s ease",
            boxShadow: "0 1px 3px rgba(15,23,42,0.2)",
          }}
        />
      </span>
      {label}
    </label>
  );
}

export default function StatutoryDeductionsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void academicYears; void user; void permissions;

  const branchLabel = activeBranch?.name || "Main Campus";
  const yearLabel = activeYear?.label || "2026-2027";

  const [configs, setConfigs] = useState(() => MOCK_STATUTORY_CONFIGS);
  const [activeTab, setActiveTab] = useState("config");

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [dedTypeFilter, setDedTypeFilter] = useState("ALL");
  const [fyFilter, setFyFilter] = useState("2026-2027");
  const [monthFilter, setMonthFilter] = useState("December 2026");
  const [page, setPage] = useState(1);

  // Drawers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [originalDraft, setOriginalDraft] = useState(null);
  const [expanded, setExpanded] = useState({ pf: true, esic: true, pt: false, tds: false });
  const [viewRecord, setViewRecord] = useState(null);
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);
  const employeeOptions = useMemo(() => MOCK_STAFF.map((s) => ({ value: s.id, label: `${s.name} (${s.employeeId})` })), []);

  const counts = useMemo(() => ({
    pf: configs.filter((c) => c.pf.enabled).length,
    esic: configs.filter((c) => c.esic.enabled).length,
    pt: configs.filter((c) => c.pt.enabled).length,
    tds: configs.filter((c) => c.tds.enabled).length,
  }), [configs]);

  const filteredConfigs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return configs.filter((c) => {
      if (fyFilter && c.fy !== fyFilter) return false;
      if (deptFilter && c.department !== deptFilter) return false;
      if (activeTab === "config" && desigFilter && c.designation !== desigFilter) return false;
      if (activeTab === "config" && dedTypeFilter === "PF" && !c.pf.enabled) return false;
      if (activeTab === "config" && dedTypeFilter === "ESIC" && !c.esic.enabled) return false;
      if (activeTab === "config" && dedTypeFilter === "PT" && !c.pt.enabled) return false;
      if (activeTab === "config" && dedTypeFilter === "TDS" && !c.tds.enabled) return false;
      if (activeTab === "pf" && !c.pf.enabled) return false;
      if (activeTab === "esic" && !c.esic.enabled) return false;
      if (activeTab === "pt" && !c.pt.enabled) return false;
      if (activeTab === "tds" && !c.tds.enabled) return false;
      if (q && !`${c.name} ${c.empCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [configs, fyFilter, deptFilter, desigFilter, dedTypeFilter, activeTab, search]);

  const totalPages = Math.max(1, Math.ceil(filteredConfigs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredConfigs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredConfigs, safePage]
  );

  const resetFilters = () => {
    setSearch("");
    setDeptFilter("");
    setDesigFilter("");
    setDedTypeFilter("ALL");
    setFyFilter("2026-2027");
    setMonthFilter("December 2026");
    setPage(1);
  };

  const openConfigure = (rec = null) => {
    const target = rec || configs[0];
    const cloned = JSON.parse(JSON.stringify(target));
    setDraft(cloned);
    setOriginalDraft(JSON.parse(JSON.stringify(target)));
    setDrawerOpen(true);
  };

  const switchEmployeeInDrawer = (empId) => {
    const found = configs.find((c) => c.employeeId === empId);
    if (found) {
      const cloned = JSON.parse(JSON.stringify(found));
      setDraft(cloned);
      setOriginalDraft(JSON.parse(JSON.stringify(found)));
    }
  };

  const handleSavePreview = () => {
    if (!draft) return;
    setConfigs((prev) => prev.map((c) => (c.employeeId === draft.employeeId ? draft : c)));
    setDrawerOpen(false);
    setToast({ type: "success", message: `Configuration updated for ${draft.name} in UI session only (not persisted).` });
  };

  return (
    <div className="sd-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .sd-page .sd-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .sd-page .sd-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .sd-page .sd-filter-card input, .sd-page .sd-filter-card select { height: 38px; box-sizing: border-box; }
        .sd-page .sd-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .sd-page .sd-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .sd-page .sd-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .sd-page .sd-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Statutory Deductions
          </h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — no tax or statutory calculations.</span>
          </div>
        </div>
        <Button onClick={() => openConfigure(null)}>
          <Settings2 size={15} /> Configure Deductions
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="sd-kpi-grid">
        {[
          { label: "PF Enrolled Employees", value: counts.pf, icon: ShieldCheck, bg: "#EFF6FF", color: "#1D4ED8", tab: "pf" },
          { label: "ESIC Enrolled Employees", value: counts.esic, icon: Users, bg: "#EEF2FF", color: "#4338CA", tab: "esic" },
          { label: "Professional Tax Applicable", value: counts.pt, icon: FileSpreadsheet, bg: "#ECFDF5", color: "#047857", tab: "pt" },
          { label: "TDS Applicable", value: counts.tds, icon: SlidersHorizontal, bg: "#FFF7ED", color: "#C2410C", tab: "tds" },
        ].map(({ label, value, icon: Icon, bg, color, tab }) => (
          <div
            key={label}
            className="sd-kpi-card"
            onClick={() => { setActiveTab(tab); setPage(1); }}
            style={{
              background: "#FFFFFF",
              border: activeTab === tab ? "1.5px solid #1D4ED8" : "1px solid var(--border)",
              borderRadius: 12,
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, borderBottom: "1px solid var(--border)", paddingBottom: 1 }}>
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => { setActiveTab(t.id); setPage(1); }}
              style={{
                background: active ? "#EFF6FF" : "transparent",
                color: active ? "#1D4ED8" : "#475569",
                border: "none",
                borderBottom: active ? "2px solid #1D4ED8" : "2px solid transparent",
                padding: "9px 14px",
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                borderRadius: "8px 8px 0 0",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="sd-filter-card" style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="sd-filter-grid">
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Search Employee</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by employee name or ID..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Financial Year</label>
            <SearchableSelect options={FY_OPTIONS} value={fyFilter} onChange={(v) => { setFyFilter(v || "2026-2027"); setPage(1); }} placeholder="Select FY" />
          </div>
          {activeTab !== "config" && (
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Month</label>
              <SearchableSelect options={MONTH_OPTIONS} value={monthFilter} onChange={(v) => setMonthFilter(v || "December 2026")} placeholder="Select Month" />
            </div>
          )}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Department</label>
            <SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" />
          </div>
          {activeTab === "config" && (
            <>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Designation</label>
                <SearchableSelect options={[{ value: "", label: "All Designations" }, ...desigOptions]} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} placeholder="All Designations" />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Deduction Type</label>
                <SearchableSelect options={DEDUCTION_TYPE_OPTIONS} value={dedTypeFilter} onChange={(v) => { setDedTypeFilter(v || "ALL"); setPage(1); }} placeholder="All Types" />
              </div>
            </>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              {activeTab === "config" && (
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Employee</th>
                  <th style={{ padding: "11px 10px" }}>Employee ID</th>
                  <th style={{ padding: "11px 10px" }}>Department</th>
                  <th style={{ padding: "11px 10px" }}>Designation</th>
                  <th style={{ padding: "11px 10px" }}>PF</th>
                  <th style={{ padding: "11px 10px" }}>ESIC</th>
                  <th style={{ padding: "11px 10px" }}>Professional Tax</th>
                  <th style={{ padding: "11px 10px" }}>TDS</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              )}
              {activeTab === "pf" && (
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Employee</th>
                  <th style={{ padding: "11px 10px" }}>Employee ID</th>
                  <th style={{ padding: "11px 10px" }}>UAN (Masked)</th>
                  <th style={{ padding: "11px 10px" }}>PF Account No.</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Employee Contrib.</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Employer Contrib.</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Deduction (₹)</th>
                  <th style={{ padding: "11px 10px" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              )}
              {activeTab === "esic" && (
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Employee</th>
                  <th style={{ padding: "11px 10px" }}>Employee ID</th>
                  <th style={{ padding: "11px 10px" }}>ESIC No. (Masked)</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Employee Contrib.</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Employer Contrib.</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Deduction (₹)</th>
                  <th style={{ padding: "11px 10px" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              )}
              {activeTab === "pt" && (
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Employee</th>
                  <th style={{ padding: "11px 10px" }}>Employee ID</th>
                  <th style={{ padding: "11px 10px" }}>Department</th>
                  <th style={{ padding: "11px 10px" }}>Applicable State</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Deduction Amount</th>
                  <th style={{ padding: "11px 10px" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              )}
              {activeTab === "tds" && (
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Employee</th>
                  <th style={{ padding: "11px 10px" }}>Employee ID</th>
                  <th style={{ padding: "11px 10px" }}>PAN (Masked)</th>
                  <th style={{ padding: "11px 10px" }}>Tax Regime</th>
                  <th style={{ padding: "11px 10px", textAlign: "right" }}>Monthly TDS (₹)</th>
                  <th style={{ padding: "11px 10px" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              )}
            </thead>
            <tbody>
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>
                    No statutory deduction records match the selected filters.
                  </td>
                </tr>
              ) : (
                pagedRows.map((c) => {
                  const empCell = (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 30, height: 30, borderRadius: "50%", background: c.avatarBg, color: c.avatarColor, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {c.initials}
                      </div>
                      <span style={{ fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>{c.name}</span>
                    </div>
                  );
                  return (
                    <tr key={c.employeeId} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px" }}>{empCell}</td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap", color: "#334155" }}>{c.empCode}</td>

                      {activeTab === "config" && (
                        <>
                          <td style={{ padding: "10px 10px", color: "#475569" }}>{c.department}</td>
                          <td style={{ padding: "10px 10px", color: "#475569" }}>{c.designation}</td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.pf.enabled} /></td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.esic.enabled} /></td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.pt.enabled} /></td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.tds.enabled} /></td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                              <button type="button" title="View Details" onClick={() => setViewRecord(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={13} /></button>
                              <button type="button" title="Configure" onClick={() => openConfigure(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#1D4ED8" }}><Settings2 size={13} /></button>
                              <button type="button" title="Edit" onClick={() => openConfigure(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Pencil size={13} /></button>
                            </div>
                          </td>
                        </>
                      )}

                      {activeTab === "pf" && (
                        <>
                          <td style={{ padding: "10px 10px", fontFamily: "monospace" }}>{c.pf.uan}</td>
                          <td style={{ padding: "10px 10px", fontFamily: "monospace" }}>{c.pf.accountNo}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right" }}>{c.pf.employeePct ? `${c.pf.employeePct}%` : "Config"}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right" }}>{c.pf.employerPct ? `${c.pf.employerPct}%` : "Config"}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 600 }}>{fmtInr(c.pf.amount)}</td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.pf.enabled} /></td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <button type="button" onClick={() => setViewRecord(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#1D4ED8", fontSize: 12 }}>View</button>
                          </td>
                        </>
                      )}

                      {activeTab === "esic" && (
                        <>
                          <td style={{ padding: "10px 10px", fontFamily: "monospace" }}>{c.esic.insuranceNo}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right" }}>{c.esic.employeePct ? `${c.esic.employeePct}%` : "Config"}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right" }}>{c.esic.employerPct ? `${c.esic.employerPct}%` : "Config"}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 600 }}>{fmtInr(c.esic.amount)}</td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.esic.enabled} /></td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <button type="button" onClick={() => setViewRecord(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#1D4ED8", fontSize: 12 }}>View</button>
                          </td>
                        </>
                      )}

                      {activeTab === "pt" && (
                        <>
                          <td style={{ padding: "10px 10px", color: "#475569" }}>{c.department}</td>
                          <td style={{ padding: "10px 10px" }}>{c.pt.state}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 600 }}>{fmtInr(c.pt.amount)}</td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.pt.enabled} /></td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <button type="button" onClick={() => setViewRecord(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#1D4ED8", fontSize: 12 }}>View</button>
                          </td>
                        </>
                      )}

                      {activeTab === "tds" && (
                        <>
                          <td style={{ padding: "10px 10px", fontFamily: "monospace" }}>{c.tds.pan}</td>
                          <td style={{ padding: "10px 10px" }}>{c.tds.regime}</td>
                          <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 600 }}>{fmtInr(c.tds.monthlyAmount)}</td>
                          <td style={{ padding: "10px 10px" }}><StatusPill applicable={c.tds.enabled} /></td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <button type="button" onClick={() => setViewRecord(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#1D4ED8", fontSize: 12 }}>View</button>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-muted)" }}>
          <span>Page {safePage} of {totalPages}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <Button variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Previous</Button>
            <Button variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Next</Button>
          </div>
        </div>
      </div>

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Future Module Connectivity:</strong>
        {["Staff Directory", "Salary Structure", "Payroll Processing", "Salary Slip Generation", "Allowances & Deductions"].map((mod) => (
          <span key={mod} style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{mod}</span>
        ))}
      </div>

      {/* Configure Deductions Right-Side Drawer */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Configure Statutory Deductions"
        width={560}
      >
        {draft && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingBottom: 70 }}>
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 10, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "#1D4ED8" }}>Employee Information</div>
              <SearchableSelect options={employeeOptions} value={draft.employeeId} onChange={switchEmployeeInDrawer} placeholder="Select employee..." />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Employee ID</label><Input value={draft.empCode} readOnly /></div>
                <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Department</label><Input value={draft.department} readOnly /></div>
                <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Designation</label><Input value={draft.designation} readOnly /></div>
                <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Effective From</label><Input type="date" value={draft.effectiveFrom} onChange={(e) => setDraft({ ...draft, effectiveFrom: e.target.value })} /></div>
              </div>
            </div>

            {/* Section A — PF */}
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
              <div onClick={() => setExpanded((s) => ({ ...s, pf: !s.pf }))} style={{ padding: "10px 14px", background: "#F8FAFC", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <strong style={{ fontSize: 13.5 }}>A. Provident Fund (PF)</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }} onClick={(e) => e.stopPropagation()}>
                  <Toggle checked={draft.pf.enabled} onChange={(v) => setDraft({ ...draft, pf: { ...draft.pf, enabled: v } })} label={draft.pf.enabled ? "Enabled" : "Off"} />
                  {expanded.pf ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </div>
              {expanded.pf && (
                <div style={{ padding: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, opacity: draft.pf.enabled ? 1 : 0.55 }}>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>UAN Number</label><Input disabled={!draft.pf.enabled} value={draft.pf.uan} onChange={(e) => setDraft({ ...draft, pf: { ...draft.pf, uan: e.target.value } })} /></div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>PF Account Number</label><Input disabled={!draft.pf.enabled} value={draft.pf.accountNo} onChange={(e) => setDraft({ ...draft, pf: { ...draft.pf, accountNo: e.target.value } })} /></div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Employee Contribution (%)</label><Input type="number" disabled={!draft.pf.enabled} value={draft.pf.employeePct} placeholder="Configure" onChange={(e) => setDraft({ ...draft, pf: { ...draft.pf, employeePct: e.target.value } })} /></div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Employer Contribution (%)</label><Input type="number" disabled={!draft.pf.enabled} value={draft.pf.employerPct} placeholder="Configure" onChange={(e) => setDraft({ ...draft, pf: { ...draft.pf, employerPct: e.target.value } })} /></div>
                  <div style={{ gridColumn: "span 2" }}><label style={{ fontSize: 11.5, fontWeight: 600 }}>Effective Date</label><Input type="date" disabled={!draft.pf.enabled} value={draft.pf.effectiveDate} onChange={(e) => setDraft({ ...draft, pf: { ...draft.pf, effectiveDate: e.target.value } })} /></div>
                </div>
              )}
            </div>

            {/* Section B — ESIC */}
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
              <div onClick={() => setExpanded((s) => ({ ...s, esic: !s.esic }))} style={{ padding: "10px 14px", background: "#F8FAFC", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <strong style={{ fontSize: 13.5 }}>B. ESIC</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }} onClick={(e) => e.stopPropagation()}>
                  <Toggle checked={draft.esic.enabled} onChange={(v) => setDraft({ ...draft, esic: { ...draft.esic, enabled: v } })} label={draft.esic.enabled ? "Enabled" : "Off"} />
                  {expanded.esic ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </div>
              {expanded.esic && (
                <div style={{ padding: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, opacity: draft.esic.enabled ? 1 : 0.55 }}>
                  <div style={{ gridColumn: "span 2" }}><label style={{ fontSize: 11.5, fontWeight: 600 }}>ESIC Insurance Number</label><Input disabled={!draft.esic.enabled} value={draft.esic.insuranceNo} onChange={(e) => setDraft({ ...draft, esic: { ...draft.esic, insuranceNo: e.target.value } })} /></div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Employee Contribution (%)</label><Input type="number" disabled={!draft.esic.enabled} value={draft.esic.employeePct} placeholder="Configure" onChange={(e) => setDraft({ ...draft, esic: { ...draft.esic, employeePct: e.target.value } })} /></div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Employer Contribution (%)</label><Input type="number" disabled={!draft.esic.enabled} value={draft.esic.employerPct} placeholder="Configure" onChange={(e) => setDraft({ ...draft, esic: { ...draft.esic, employerPct: e.target.value } })} /></div>
                  <div style={{ gridColumn: "span 2" }}><label style={{ fontSize: 11.5, fontWeight: 600 }}>Effective Date</label><Input type="date" disabled={!draft.esic.enabled} value={draft.esic.effectiveDate} onChange={(e) => setDraft({ ...draft, esic: { ...draft.esic, effectiveDate: e.target.value } })} /></div>
                </div>
              )}
            </div>

            {/* Section C — PT */}
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
              <div onClick={() => setExpanded((s) => ({ ...s, pt: !s.pt }))} style={{ padding: "10px 14px", background: "#F8FAFC", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <strong style={{ fontSize: 13.5 }}>C. Professional Tax (PT)</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }} onClick={(e) => e.stopPropagation()}>
                  <Toggle checked={draft.pt.enabled} onChange={(v) => setDraft({ ...draft, pt: { ...draft.pt, enabled: v } })} label={draft.pt.enabled ? "Enabled" : "Off"} />
                  {expanded.pt ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </div>
              {expanded.pt && (
                <div style={{ padding: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, opacity: draft.pt.enabled ? 1 : 0.55 }}>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Applicable State</label><Input disabled={!draft.pt.enabled} value={draft.pt.state} onChange={(e) => setDraft({ ...draft, pt: { ...draft.pt, state: e.target.value } })} /></div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Deduction Amount (₹)</label><Input type="number" disabled={!draft.pt.enabled} value={draft.pt.amount} onChange={(e) => setDraft({ ...draft, pt: { ...draft.pt, amount: Number(e.target.value || 0) } })} /></div>
                  <div style={{ gridColumn: "span 2" }}><label style={{ fontSize: 11.5, fontWeight: 600 }}>Effective Date</label><Input type="date" disabled={!draft.pt.enabled} value={draft.pt.effectiveDate} onChange={(e) => setDraft({ ...draft, pt: { ...draft.pt, effectiveDate: e.target.value } })} /></div>
                </div>
              )}
            </div>

            {/* Section D — TDS */}
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
              <div onClick={() => setExpanded((s) => ({ ...s, tds: !s.tds }))} style={{ padding: "10px 14px", background: "#F8FAFC", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                <strong style={{ fontSize: 13.5 }}>D. Tax Deducted at Source (TDS)</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }} onClick={(e) => e.stopPropagation()}>
                  <Toggle checked={draft.tds.enabled} onChange={(v) => setDraft({ ...draft, tds: { ...draft.tds, enabled: v } })} label={draft.tds.enabled ? "Enabled" : "Off"} />
                  {expanded.tds ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </div>
              {expanded.tds && (
                <div style={{ padding: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, opacity: draft.tds.enabled ? 1 : 0.55 }}>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>PAN Number</label><Input disabled={!draft.tds.enabled} value={draft.tds.pan} onChange={(e) => setDraft({ ...draft, tds: { ...draft.tds, pan: e.target.value } })} /></div>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 600 }}>Tax Regime</label>
                    <select disabled={!draft.tds.enabled} value={draft.tds.regime} onChange={(e) => setDraft({ ...draft, tds: { ...draft.tds, regime: e.target.value } })} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                      <option value="New Regime">New Regime</option>
                      <option value="Old Regime">Old Regime</option>
                    </select>
                  </div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Monthly TDS Amount (₹)</label><Input type="number" disabled={!draft.tds.enabled} value={draft.tds.monthlyAmount} onChange={(e) => setDraft({ ...draft, tds: { ...draft.tds, monthlyAmount: Number(e.target.value || 0) } })} /></div>
                  <div><label style={{ fontSize: 11.5, fontWeight: 600 }}>Effective Date</label><Input type="date" disabled={!draft.tds.enabled} value={draft.tds.effectiveDate} onChange={(e) => setDraft({ ...draft, tds: { ...draft.tds, effectiveDate: e.target.value } })} /></div>
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div style={{ position: "sticky", bottom: -16, margin: "0 -16px -16px", background: "#FFFFFF", borderTop: "1px solid var(--border)", padding: "12px 16px", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
              <Button variant="secondary" onClick={() => setDraft(JSON.parse(JSON.stringify(originalDraft)))}>Reset</Button>
              <Button onClick={handleSavePreview}>Save Configuration</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Read-Only View Details Drawer */}
      <SideDrawer
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        title={viewRecord ? `${viewRecord.name} — Statutory Details` : "Details"}
        width={480}
      >
        {viewRecord && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
              <div><strong>Employee ID:</strong> {viewRecord.empCode}</div>
              <div><strong>Department:</strong> {viewRecord.department}</div>
              <div><strong>Designation:</strong> {viewRecord.designation}</div>
              <div><strong>Financial Year:</strong> {viewRecord.fy}</div>
            </div>
            {[
              { title: "Provident Fund (PF)", enabled: viewRecord.pf.enabled, items: [["UAN", viewRecord.pf.uan], ["Account No.", viewRecord.pf.accountNo], ["Amount", fmtInr(viewRecord.pf.amount)]] },
              { title: "ESIC", enabled: viewRecord.esic.enabled, items: [["Insurance No.", viewRecord.esic.insuranceNo], ["Amount", fmtInr(viewRecord.esic.amount)]] },
              { title: "Professional Tax (PT)", enabled: viewRecord.pt.enabled, items: [["State", viewRecord.pt.state], ["Amount", fmtInr(viewRecord.pt.amount)]] },
              { title: "TDS", enabled: viewRecord.tds.enabled, items: [["PAN", viewRecord.tds.pan], ["Regime", viewRecord.tds.regime], ["Monthly Amount", fmtInr(viewRecord.tds.monthlyAmount)]] },
            ].map((sec) => (
              <div key={sec.title} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <strong>{sec.title}</strong>
                  <StatusPill applicable={sec.enabled} />
                </div>
                {sec.items.map(([k, v]) => (
                  <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, padding: "2px 0" }}>
                    <span style={{ color: "var(--text-muted)" }}>{k}</span>
                    <span style={{ fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </SideDrawer>

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
