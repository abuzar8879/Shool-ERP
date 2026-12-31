import React, { useMemo, useState } from "react";
import {
  Award,
  Briefcase,
  CalendarCheck,
  CalendarDays,
  Columns3,
  Download,
  FileBarChart,
  FileSpreadsheet,
  IndianRupee,
  Landmark,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
} from "../../components/ui/index.js";
import {
  MOCK_ATTENDANCE_ROWS,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_EVALUATIONS,
  MOCK_LEAVE_APPLICATIONS,
  MOCK_LEAVE_BALANCES,
  MOCK_LOANS,
  MOCK_SALARIES,
  MOCK_STAFF,
  MOCK_STAFF_EXITS,
  MOCK_STATUTORY_CONFIGS,
  MOCK_VACANCIES,
} from "../../data/hrmsMockData.js";

const REPORTS = [
  { id: "directory", title: "Staff Directory Report", desc: "Complete staff roster, department, designation & contact fields.", icon: Users },
  { id: "attendance", title: "Staff Attendance Report", desc: "Daily, monthly & employee-wise attendance percentage summary.", icon: CalendarCheck, views: ["Daily Report", "Monthly Report", "Employee-wise Report"] },
  { id: "leave", title: "Leave Report", desc: "Leave applications, balances & historical utilisation logs.", icon: CalendarDays, views: ["Leave Applications", "Leave Balance", "Leave History"] },
  { id: "payroll", title: "Payroll Report", desc: "Monthly basic salary, allowances, gross, deductions & net pay.", icon: IndianRupee },
  { id: "loans", title: "Loan & Advance Report", desc: "Approved loans, advances, recoveries & outstanding balances.", icon: Landmark },
  { id: "statutory", title: "Statutory Deductions Report", desc: "PF, ESIC, Professional Tax & TDS records with masked IDs.", icon: ShieldCheck, views: ["Provident Fund", "ESIC", "Professional Tax", "TDS"] },
  { id: "performance", title: "Performance Evaluation Report", desc: "Period-wise ratings, evaluators & review completion status.", icon: Award },
  { id: "recruitment", title: "Recruitment Report", desc: "Vacancies, applications, shortlisting, interviews & remaining posts.", icon: Briefcase },
  { id: "exit", title: "Joining & Exit Report", desc: "New joinings, exits, pending onboarding & clearance progress.", icon: UserCheck, views: ["New Joinings", "Employee Exits", "Pending Onboarding", "Pending Clearance"] },
];

const COLUMNS_BY_REPORT = {
  directory: [
    { key: "employeeId", label: "Employee ID" },
    { key: "name", label: "Employee Name" },
    { key: "department", label: "Department" },
    { key: "designation", label: "Designation" },
    { key: "staffType", label: "Staff Type" },
    { key: "employmentType", label: "Employment Type" },
    { key: "joiningDate", label: "Joining Date" },
    { key: "mobile", label: "Mobile Number" },
    { key: "email", label: "Email Address" },
    { key: "status", label: "Status" },
  ],
  attendance: [
    { key: "empCode", label: "Employee ID" },
    { key: "name", label: "Employee Name" },
    { key: "department", label: "Department" },
    { key: "shift", label: "Shift" },
    { key: "checkIn", label: "Check In" },
    { key: "checkOut", label: "Check Out" },
    { key: "hours", label: "Hours" },
    { key: "status", label: "Status" },
  ],
  leave: [
    { key: "name", label: "Employee Name" },
    { key: "department", label: "Department" },
    { key: "leaveType", label: "Leave Type / Summary" },
    { key: "allocated", label: "Allocated / Days" },
    { key: "utilised", label: "Utilised" },
    { key: "available", label: "Remaining" },
    { key: "status", label: "Status" },
  ],
  payroll: [
    { key: "empCode", label: "Employee ID" },
    { key: "name", label: "Employee Name" },
    { key: "department", label: "Department" },
    { key: "month", label: "Salary Month" },
    { key: "basic", label: "Basic Salary", numeric: true },
    { key: "allowances", label: "Total Allowances", numeric: true },
    { key: "gross", label: "Gross Salary", numeric: true },
    { key: "deductions", label: "Total Deductions", numeric: true },
    { key: "net", label: "Net Salary", numeric: true },
    { key: "status", label: "Status" },
  ],
  loans: [
    { key: "name", label: "Employee Name" },
    { key: "empCode", label: "Employee ID" },
    { key: "type", label: "Loan Type" },
    { key: "approvedAmount", label: "Approved Amount", numeric: true },
    { key: "monthlyInstalment", label: "Monthly EMI", numeric: true },
    { key: "recoveredAmount", label: "Recovered Amount", numeric: true },
    { key: "outstandingAmount", label: "Outstanding Balance", numeric: true },
    { key: "applicationDate", label: "Start Date" },
    { key: "status", label: "Status" },
  ],
  statutory: [
    { key: "empCode", label: "Employee ID" },
    { key: "name", label: "Employee Name" },
    { key: "department", label: "Department" },
    { key: "account", label: "Masked Account / ID" },
    { key: "amount", label: "Deduction Amount", numeric: true },
    { key: "status", label: "Status" },
  ],
  performance: [
    { key: "empCode", label: "Employee ID" },
    { key: "name", label: "Employee Name" },
    { key: "department", label: "Department" },
    { key: "designation", label: "Designation" },
    { key: "period", label: "Evaluation Period" },
    { key: "evaluator", label: "Evaluator" },
    { key: "overallRating", label: "Overall Rating" },
    { key: "evaluationDate", label: "Evaluation Date" },
    { key: "status", label: "Status" },
  ],
  recruitment: [
    { key: "vacancyId", label: "Vacancy ID" },
    { key: "title", label: "Job Title" },
    { key: "department", label: "Department" },
    { key: "positions", label: "Total Positions" },
    { key: "applications", label: "Applications" },
    { key: "shortlisted", label: "Shortlisted" },
    { key: "interviews", label: "Interviews" },
    { key: "selected", label: "Selected" },
    { key: "remaining", label: "Remaining" },
    { key: "status", label: "Status" },
  ],
  exit: [
    { key: "empCode", label: "Employee ID" },
    { key: "name", label: "Employee Name" },
    { key: "department", label: "Department" },
    { key: "designation", label: "Designation" },
    { key: "joiningDate", label: "Joining Date" },
    { key: "exitDate", label: "Exit Date" },
    { key: "exitType", label: "Exit Type" },
    { key: "clearanceStatus", label: "Clearance" },
    { key: "status", label: "Status" },
  ],
};

function fmtVal(key, val) {
  if (["basic", "allowances", "gross", "deductions", "net", "approvedAmount", "monthlyInstalment", "recoveredAmount", "outstandingAmount", "amount"].includes(key)) {
    return `₹${Number(val || 0).toLocaleString("en-IN")}`;
  }
  return val === "" || val === null || val === undefined ? "—" : String(val);
}

export default function HrReportsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void academicYears; void user; void permissions;

  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchLabel = activeBranch?.name || "Main Campus";
  const yearLabel = activeYear?.label || "2026-2027";

  const [selectedReport, setSelectedReport] = useState("directory");
  const [subView, setSubView] = useState("");
  const [generated, setGenerated] = useState(false);

  // Common Filters
  const [yearFilter, setYearFilter] = useState("2026-2027");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState("December 2026");
  const [search, setSearch] = useState("");

  // Table state
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [hiddenCols, setHiddenCols] = useState({});
  const [sortCol, setSortCol] = useState("");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const reportDef = REPORTS.find((r) => r.id === selectedReport) || REPORTS[0];
  const allCols = COLUMNS_BY_REPORT[selectedReport] || [];
  const visibleCols = allCols.filter((c) => !hiddenCols[`${selectedReport}:${c.key}`]);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);

  const rawRows = useMemo(() => {
    if (!generated) return [];
    if (selectedReport === "directory") return MOCK_STAFF;
    if (selectedReport === "attendance") return MOCK_ATTENDANCE_ROWS;
    if (selectedReport === "leave") {
      if (subView === "Leave Balance") {
        return MOCK_LEAVE_BALANCES.map((b) => ({ name: b.name, department: b.department, leaveType: "All Leave Types", allocated: b.allocated, utilised: b.utilised, available: b.available, status: "Active" }));
      }
      return MOCK_LEAVE_APPLICATIONS.map((a) => ({ name: a.empName, department: a.department, leaveType: a.leaveType, allocated: a.totalDays, utilised: a.totalDays, available: a.availableBalance, status: a.status }));
    }
    if (selectedReport === "payroll") return MOCK_SALARIES.map((s) => ({ ...s, month: monthFilter, status: "Finalised" }));
    if (selectedReport === "loans") return MOCK_LOANS;
    if (selectedReport === "statutory") {
      const view = subView || "Provident Fund";
      return MOCK_STATUTORY_CONFIGS.map((c) => {
        if (view === "ESIC") return { empCode: c.empCode, name: c.name, department: c.department, account: c.esic.insuranceNo, amount: c.esic.amount, status: c.esic.enabled ? "Applicable" : "Not Applicable" };
        if (view === "Professional Tax") return { empCode: c.empCode, name: c.name, department: c.department, account: c.pt.state, amount: c.pt.amount, status: c.pt.enabled ? "Applicable" : "Not Applicable" };
        if (view === "TDS") return { empCode: c.empCode, name: c.name, department: c.department, account: c.tds.pan, amount: c.tds.monthlyAmount, status: c.tds.enabled ? "Applicable" : "Not Applicable" };
        return { empCode: c.empCode, name: c.name, department: c.department, account: c.pf.uan, amount: c.pf.amount, status: c.pf.enabled ? "Applicable" : "Not Applicable" };
      });
    }
    if (selectedReport === "performance") return MOCK_EVALUATIONS;
    if (selectedReport === "recruitment") return MOCK_VACANCIES.map((v) => ({ ...v, remaining: Math.max(0, v.positions - v.selected) }));
    if (selectedReport === "exit") {
      const view = subView || "Employee Exits";
      if (view === "New Joinings") return MOCK_STAFF.map((s) => ({ empCode: s.employeeId, name: s.name, department: s.department, designation: s.designation, joiningDate: s.joiningDate, exitDate: "—", exitType: "—", clearanceStatus: "—", status: s.status }));
      return MOCK_STAFF_EXITS.map((e) => ({ empCode: e.empCode, name: e.name, department: e.department, designation: e.designation, joiningDate: e.joiningDate, exitDate: e.lastWorkingDate, exitType: e.exitType, clearanceStatus: `${e.clearance.filter((c) => c.status === "Cleared").length}/${e.clearance.length}`, status: e.status }));
    }
    return [];
  }, [generated, selectedReport, subView, monthFilter]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rawRows.filter((r) => {
      if (deptFilter && r.department && r.department !== deptFilter) return false;
      if (desigFilter && r.designation && r.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && r.staffType && r.staffType !== staffTypeFilter) return false;
      if (statusFilter !== "ALL" && r.status && r.status !== statusFilter) return false;
      if (q && !JSON.stringify(r).toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortCol) {
      return [...list].sort((a, b) => {
        const av = a[sortCol] ?? "";
        const bv = b[sortCol] ?? "";
        const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return list;
  }, [rawRows, deptFilter, desigFilter, staffTypeFilter, statusFilter, search, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize), [filteredRows, safePage, pageSize]);

  const handleSelectReport = (id) => {
    setSelectedReport(id);
    const def = REPORTS.find((r) => r.id === id);
    setSubView(def?.views?.[0] || "");
    setGenerated(false);
    setSortCol("");
    setPage(1);
    setColMenuOpen(false);
  };

  const resetFilters = () => {
    setYearFilter("2026-2027");
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setStatusFilter("ALL");
    setSearch("");
    setGenerated(false);
    setPage(1);
  };

  const toggleSort = (key) => {
    if (sortCol === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortCol(key); setSortDir("asc"); }
  };

  return (
    <div className="hrr-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .hrr-page .hrr-card-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .hrr-page .hrr-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .hrr-page .hrr-filter-card input, .hrr-page .hrr-filter-card select { height: 38px; box-sizing: border-box; }
        @media (max-width: 960px) { .hrr-page .hrr-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 580px) { .hrr-page .hrr-card-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>HR Reports</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — exports disabled until backend integration.</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled title="Printing requires backend integration"><Printer size={14} /> Print</Button>
          <Button variant="secondary" disabled title="PDF export requires backend integration"><Download size={14} /> Download PDF</Button>
          <Button variant="secondary" disabled title="Excel export requires backend integration"><FileSpreadsheet size={14} /> Export Excel</Button>
        </div>
      </div>

      {/* 3 × 3 Report Selection Cards */}
      <div className="hrr-card-grid">
        {REPORTS.map(({ id, title, desc, icon: Icon }) => {
          const active = selectedReport === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectReport(id)}
              style={{
                textAlign: "left",
                background: active ? "#EFF6FF" : "#FFFFFF",
                border: active ? "1.5px solid #1D4ED8" : "1px solid var(--border)",
                borderRadius: 12,
                padding: "14px 16px",
                cursor: "pointer",
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
                transition: "all 0.15s ease",
                minHeight: 84,
              }}
            >
              <div style={{ width: 38, height: 38, borderRadius: 10, background: active ? "#1D4ED8" : "#F1F5F9", color: active ? "#FFFFFF" : "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: active ? "#0F274A" : "var(--heading)" }}>{title}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3, lineHeight: 1.4 }}>{desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Internal Sub-views (when applicable) */}
      {reportDef.views && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, borderBottom: "1px solid var(--border)" }}>
          {reportDef.views.map((v) => {
            const cur = subView || reportDef.views[0];
            const active = cur === v;
            return (
              <button key={v} type="button" onClick={() => { setSubView(v); setPage(1); }} style={{ background: active ? "#EFF6FF" : "transparent", color: active ? "#1D4ED8" : "#475569", border: "none", borderBottom: active ? "2px solid #1D4ED8" : "2px solid transparent", padding: "8px 14px", fontSize: 13, fontWeight: active ? 700 : 500, cursor: "pointer", borderRadius: "8px 8px 0 0" }}>
                {v}
              </button>
            );
          })}
        </div>
      )}

      {/* Common Filters */}
      <div className="hrr-filter-card" style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="hrr-filter-grid">
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search records..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Academic / Financial Year</label><SearchableSelect options={[{ value: "2026-2027", label: "2026-2027" }, { value: "2025-2026", label: "2025-2026" }]} value={yearFilter} onChange={(v) => setYearFilter(v || "2026-2027")} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={setDeptFilter} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Designation</label><SearchableSelect options={[{ value: "", label: "All Designations" }, ...desigOptions]} value={desigFilter} onChange={setDesigFilter} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label><SearchableSelect options={[{ value: "ALL", label: "All Staff" }, { value: "Teaching", label: "Teaching" }, { value: "Non-Teaching", label: "Non-Teaching" }]} value={staffTypeFilter} onChange={(v) => setStaffTypeFilter(v || "ALL")} /></div>
          {(selectedReport === "payroll" || selectedReport === "statutory" || selectedReport === "attendance") && (
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Month</label><SearchableSelect options={["December 2026", "November 2026", "October 2026", "January 2027"].map((m) => ({ value: m, label: m }))} value={monthFilter} onChange={(v) => setMonthFilter(v || "December 2026")} /></div>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={14} /> Reset Filters</Button>
          <Button onClick={() => { setGenerated(true); setPage(1); }}><FileBarChart size={14} /> Generate Report</Button>
        </div>
      </div>

      {/* Report Results */}
      {!generated ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "56px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 10 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: "#EFF6FF", color: "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center" }}><FileBarChart size={24} /></div>
          <div style={{ fontSize: 16, fontWeight: 600, color: "var(--heading)" }}>Select filters and click Generate Report.</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Active report: <strong>{reportDef.title}</strong> ({schoolName} · {branchLabel})</div>
        </div>
      ) : (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, position: "relative" }}>
            <div>
              <strong style={{ fontSize: 15, color: "var(--heading)" }}>{reportDef.title}{subView ? ` — ${subView}` : ""}</strong>
              <span style={{ marginLeft: 10, fontSize: 12, color: "var(--text-muted)" }}>Matching records: {filteredRows.length}</span>
            </div>
            <div style={{ position: "relative" }}>
              <Button variant="secondary" onClick={() => setColMenuOpen((o) => !o)} style={{ padding: "5px 10px", fontSize: 12 }}>
                <Columns3 size={13} /> Columns ({visibleCols.length}/{allCols.length})
              </Button>
              {colMenuOpen && (
                <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", zIndex: 30, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 12px 30px rgba(15,23,42,0.16)", padding: 10, minWidth: 210 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, marginBottom: 6, paddingBottom: 6, borderBottom: "1px solid var(--border)" }}>
                    <button type="button" onClick={() => setHiddenCols({})} style={{ background: "none", border: "none", color: "#1D4ED8", fontWeight: 600, cursor: "pointer", padding: 0 }}>Select All</button>
                    <button type="button" onClick={() => { const next = {}; allCols.slice(1).forEach((c) => { next[`${selectedReport}:${c.key}`] = true; }); setHiddenCols(next); }} style={{ background: "none", border: "none", color: "#DC2626", fontWeight: 600, cursor: "pointer", padding: 0 }}>Clear</button>
                  </div>
                  {allCols.map((c) => {
                    const checked = !hiddenCols[`${selectedReport}:${c.key}`];
                    return (
                      <label key={c.key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, padding: "4px 2px", cursor: "pointer" }}>
                        <input type="checkbox" checked={checked} onChange={() => setHiddenCols((h) => ({ ...h, [`${selectedReport}:${c.key}`]: checked }))} />
                        {c.label}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div style={{ overflowX: "auto", maxHeight: 520 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead style={{ position: "sticky", top: 0, zIndex: 2, background: "#F8FAFC" }}>
                <tr style={{ borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  {visibleCols.map((c) => (
                    <th key={c.key} onClick={() => toggleSort(c.key)} style={{ padding: "10px 12px", cursor: "pointer", whiteSpace: "nowrap", textAlign: c.numeric ? "right" : "left" }}>
                      {c.label} {sortCol === c.key ? (sortDir === "asc" ? "↑" : "↓") : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pagedRows.length === 0 ? (
                  <tr><td colSpan={Math.max(1, visibleCols.length)} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No records match the selected filters.</td></tr>
                ) : (
                  pagedRows.map((row, idx) => (
                    <tr key={row.id || idx} style={{ borderBottom: "1px solid var(--border)" }}>
                      {visibleCols.map((c) => (
                        <td key={c.key} style={{ padding: "9px 12px", textAlign: c.numeric ? "right" : "left", fontVariantNumeric: c.numeric ? "tabular-nums" : "normal", whiteSpace: "nowrap" }}>
                          {fmtVal(c.key, row[c.key])}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
              {visibleCols.some((c) => c.numeric) && filteredRows.length > 0 && (
                <tfoot>
                  <tr style={{ background: "#EFF6FF", fontWeight: 700, borderTop: "2px solid #BFDBFE" }}>
                    {visibleCols.map((c, idx) => (
                      <td key={c.key} style={{ padding: "9px 12px", textAlign: c.numeric ? "right" : "left", whiteSpace: "nowrap" }}>
                        {idx === 0 ? "Total" : c.numeric ? fmtVal(c.key, filteredRows.reduce((a, r) => a + Number(r[c.key] || 0), 0)) : ""}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          <div style={{ padding: "10px 16px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-muted)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span>Rows per page:</span>
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} style={{ height: 30, borderRadius: 6, border: "1px solid var(--border)", padding: "0 6px" }}>
                {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <span>Page {safePage} of {totalPages}</span>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <Button variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Previous</Button>
              <Button variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Next</Button>
            </div>
          </div>
        </div>
      )}

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Data Sources (Shared — No Duplicates):</strong>
        {["Staff Directory", "Attendance", "Leave", "Payroll", "Loans", "Statutory", "Performance", "Recruitment", "Staff Exit"].map((m) => (
          <span key={m} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{m}</span>
        ))}
      </div>
    </div>
  );
}
