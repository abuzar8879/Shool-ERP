import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Eye,
  FileSpreadsheet,
  IndianRupee,
  MinusCircle,
  PauseCircle,
  Printer,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import {
  MOCK_DEPARTMENTS,
  MOCK_PAYROLL_HISTORY,
  MOCK_SALARIES,
  MOCK_STAFF,
} from "../../../data/hrmsMockData.js";

const STEPS = [
  { id: 1, title: "Select Employees" },
  { id: 2, title: "Review Attendance" },
  { id: 3, title: "Review Salary" },
  { id: 4, title: "Payroll Summary" },
];

const MONTHS = ["December 2026", "November 2026", "October 2026", "January 2027", "February 2027", "March 2027"];

function statusBadgeStyle(st) {
  if (st === "Paid") return { bg: "#DCFCE7", color: "#15803D" };
  if (st === "Finalised") return { bg: "#DBEAFE", color: "#1D4ED8" };
  if (st === "Under Review") return { bg: "#FFEDD5", color: "#C2410C" };
  if (st === "On Hold") return { bg: "#FEE2E2", color: "#B91C1C" };
  return { bg: "#F1F5F9", color: "#475569" };
}

export default function PayrollProcessingPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void activeYear; void academicYears; void user; void permissions;

  const navigate = useNavigate();
  const [tab, setTab] = useState("process"); // process | history
  const [step, setStep] = useState(1);

  // Selection filters
  const [fy, setFy] = useState("2026-2027");
  const [month, setMonth] = useState("December 2026");
  const [deptFilter, setDeptFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [empTypeFilter, setEmpTypeFilter] = useState("ALL");
  const [loaded, setLoaded] = useState(true);

  // Step 1 selection
  const [search, setSearch] = useState("");
  const [structFilter, setStructFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState(() => MOCK_SALARIES.map((s) => s.employeeId));
  const [heldIds, setHeldIds] = useState([]);

  // History filters
  const [hSearch, setHSearch] = useState("");
  const [hMonth, setHMonth] = useState("ALL");
  const [hStatus, setHStatus] = useState("ALL");

  // Drawers & Modals
  const [attDrawer, setAttDrawer] = useState(null);
  const [salDrawer, setSalDrawer] = useState(null);
  const [adjTarget, setAdjTarget] = useState(null);
  const [adjForm, setAdjForm] = useState({ type: "Additional Earning", component: "", amount: "", reason: "" });
  const [holdTarget, setHoldTarget] = useState(null);
  const [holdForm, setHoldForm] = useState({ reason: "", remarks: "" });
  const [finaliseOpen, setFinaliseOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const salaryByEmp = useMemo(() => new Map(MOCK_SALARIES.map((s) => [s.employeeId, s])), []);

  const pool = useMemo(() => {
    if (!loaded) return [];
    const q = search.trim().toLowerCase();
    return MOCK_STAFF.filter((s) => {
      const hasSal = salaryByEmp.has(s.id);
      if (deptFilter && s.department !== deptFilter) return false;
      if (staffTypeFilter !== "ALL" && s.staffType !== staffTypeFilter) return false;
      if (empTypeFilter !== "ALL" && s.employmentType !== empTypeFilter) return false;
      if (structFilter === "Assigned" && !hasSal) return false;
      if (structFilter === "Not Assigned" && hasSal) return false;
      if (q && !`${s.name} ${s.employeeId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [loaded, deptFilter, staffTypeFilter, empTypeFilter, structFilter, search, salaryByEmp]);

  const selectedSalaries = useMemo(
    () => MOCK_SALARIES.filter((s) => selectedIds.includes(s.employeeId) && !heldIds.includes(s.employeeId)),
    [selectedIds, heldIds]
  );

  const totals = useMemo(() => ({
    count: selectedIds.length,
    basic: selectedSalaries.reduce((a, r) => a + r.basic, 0),
    allowances: selectedSalaries.reduce((a, r) => a + r.allowances, 0),
    gross: selectedSalaries.reduce((a, r) => a + r.gross, 0),
    deductions: selectedSalaries.reduce((a, r) => a + r.deductions, 0),
    net: selectedSalaries.reduce((a, r) => a + r.net, 0),
  }), [selectedIds.length, selectedSalaries]);

  const deptSummary = useMemo(() => {
    const map = new Map();
    selectedSalaries.forEach((s) => {
      const cur = map.get(s.department) || { dept: s.department, count: 0, gross: 0, deductions: 0, net: 0 };
      cur.count += 1; cur.gross += s.gross; cur.deductions += s.deductions; cur.net += s.net;
      map.set(s.department, cur);
    });
    return Array.from(map.values());
  }, [selectedSalaries]);

  const filteredHistory = useMemo(() => {
    const q = hSearch.trim().toLowerCase();
    return MOCK_PAYROLL_HISTORY.filter((h) => {
      if (hMonth !== "ALL" && h.month !== hMonth) return false;
      if (hStatus !== "ALL" && h.status !== hStatus) return false;
      if (q && !`${h.refNo} ${h.month} ${h.processedBy}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [hSearch, hMonth, hStatus]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyAdj = () => {
    setToast({ type: "success", message: `Adjustment noted for ${adjTarget?.name} (UI preview only).` });
    setAdjTarget(null);
    setAdjForm({ type: "Additional Earning", component: "", amount: "", reason: "" });
  };

  const confirmHold = () => {
    if (!holdTarget) return;
    setHeldIds((prev) => (prev.includes(holdTarget.employeeId) ? prev : [...prev, holdTarget.employeeId]));
    setToast({ type: "success", message: `${holdTarget.name} placed on Hold (UI session only).` });
    setHoldTarget(null);
    setHoldForm({ reason: "", remarks: "" });
  };

  return (
    <div className="pp-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .pp-page .pp-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .pp-page .pp-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .pp-page .pp-filter-card input, .pp-page .pp-filter-card select { height: 38px; box-sizing: border-box; }
        .pp-page .pp-sticky-id { position: sticky; left: 0; z-index: 2; background: #fff; min-width: 118px; }
        .pp-page .pp-sticky-name { position: sticky; left: 118px; z-index: 2; background: #fff; min-width: 180px; box-shadow: 2px 0 6px rgba(15,23,42,0.06); }
        @media (max-width: 960px) { .pp-page .pp-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .pp-page .pp-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Payroll Processing</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled title="Pending backend export"><FileSpreadsheet size={14} /> Export Excel</Button>
          <Button variant="secondary" disabled title="Pending backend print"><Printer size={14} /> Print</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="pp-kpi-grid">
        {[
          { label: "Total Employees", value: totals.count, bg: "#EFF6FF", color: "#1D4ED8", Icon: Users },
          { label: "Gross Salary", value: `₹${totals.gross.toLocaleString("en-IN")}`, bg: "#DCFCE7", color: "#15803D", Icon: IndianRupee },
          { label: "Total Deductions", value: `₹${totals.deductions.toLocaleString("en-IN")}`, bg: "#FEE2E2", color: "#DC2626", Icon: MinusCircle },
          { label: "Net Payable Salary", value: `₹${totals.net.toLocaleString("en-IN")}`, bg: "#DBEAFE", color: "#1E40AF", Icon: Wallet },
        ].map((k) => (
          <div key={k.label} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", height: "100%" }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div><div style={{ fontSize: 22, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div></div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><k.Icon size={19} /></div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[["process", "Process Payroll"], ["history", `Payroll History (${MOCK_PAYROLL_HISTORY.length})`]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setTab(id)} style={{ padding: "9px 16px", fontSize: 13.5, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{lbl}</button>
        ))}
      </div>

      {/* TAB 1: PROCESS PAYROLL */}
      {tab === "process" && (
        <>
          {/* Selection Card */}
          <div className="pp-filter-card" style={cardStyle}>
            <div className="pp-filter-grid">
              <div><label style={labelStyle}>Financial Year</label><Select value={fy} onChange={(e) => setFy(e.target.value)}><option>2026-2027</option><option>2025-2026</option></Select></div>
              <div><label style={labelStyle}>Payroll Month *</label><Select value={month} onChange={(e) => setMonth(e.target.value)}>{MONTHS.map((m) => <option key={m}>{m}</option>)}</Select></div>
              <div><label style={labelStyle}>Branch</label><Input readOnly disabled value={activeBranch?.name || "Main Campus"} /></div>
              <div><label style={labelStyle}>Department</label><SearchableSelect options={deptOptions} value={deptFilter} onChange={setDeptFilter} placeholder="All Departments" /></div>
              <div><label style={labelStyle}>Staff Type</label><Select value={staffTypeFilter} onChange={(e) => setStaffTypeFilter(e.target.value)}><option value="ALL">All Staff</option><option>Teaching</option><option>Non-Teaching</option></Select></div>
              <div><label style={labelStyle}>Employment Type</label><Select value={empTypeFilter} onChange={(e) => setEmpTypeFilter(e.target.value)}><option value="ALL">All Types</option><option>Permanent</option><option>Contractual</option><option>Probation</option><option>Part-time</option></Select></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
              <Button variant="primary" onClick={() => setLoaded(true)}><Users size={14} /> Load Employees</Button>
            </div>
          </div>

          {/* Horizontal 4-Step Stepper */}
          <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between" }}>
            {STEPS.map((s) => {
              const active = step === s.id;
              const done = s.id < step;
              return (
                <button key={s.id} type="button" onClick={() => setStep(s.id)} style={{ flex: "1 1 180px", display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 10, border: active ? "1.5px solid #2563EB" : "1px solid var(--border)", background: active ? "#EFF6FF" : "#fff", cursor: "pointer", textAlign: "left" }}>
                  <span style={{ width: 26, height: 26, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, background: active ? "#2563EB" : done ? "#DCFCE7" : "#F1F5F9", color: active ? "#fff" : done ? "#15803D" : "#475569" }}>
                    {done ? <Check size={13} /> : s.id}
                  </span>
                  <div><div style={{ fontSize: 10.5, color: "var(--muted)", fontWeight: 600 }}>Step {s.id}</div><div style={{ fontSize: 12.5, fontWeight: 700, color: active ? "#1D4ED8" : "#0F172A" }}>{s.title}</div></div>
                </button>
              );
            })}
          </div>

          {/* STEP 1 */}
          {step === 1 && (
            <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
              <div style={{ padding: 14, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border)" }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee..." style={{ width: 210 }} />
                  <Select value={structFilter} onChange={(e) => setStructFilter(e.target.value)} style={{ width: 170 }}>
                    <option value="ALL">All Structures</option><option value="Assigned">Assigned</option><option value="Not Assigned">Not Assigned</option>
                  </Select>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <Button variant="secondary" onClick={() => setSelectedIds(pool.filter((s) => salaryByEmp.has(s.id)).map((s) => s.id))}>Select All Assigned</Button>
                  <Button variant="secondary" onClick={() => setSelectedIds([])}>Clear</Button>
                </div>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={theadRowStyle}>
                    <th style={thStyle}>Select</th><th style={thStyle}>Employee ID</th><th style={thStyle}>Employee Name</th><th style={thStyle}>Department</th><th style={thStyle}>Designation</th><th style={thStyle}>Employment Type</th><th style={thStyle}>Salary Structure</th><th style={{ ...thStyle, textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pool.map((s) => {
                    const has = salaryByEmp.has(s.id);
                    return (
                      <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={tdStyle}><input type="checkbox" disabled={!has} checked={selectedIds.includes(s.id)} onChange={() => toggleSelect(s.id)} /></td>
                        <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{s.employeeId}</td>
                        <td style={tdStyle}><strong>{s.name}</strong></td>
                        <td style={tdStyle}>{s.department}</td>
                        <td style={tdStyle}>{s.designation}</td>
                        <td style={tdStyle}>{s.employmentType}</td>
                        <td style={tdStyle}><span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: has ? "#DCFCE7" : "#FFEDD5", color: has ? "#15803D" : "#C2410C" }}>{has ? "Assigned" : "Not Assigned"}</span></td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>{!has && <Button variant="secondary" onClick={() => navigate("/workspace/hrms/payroll/salary-structure")}>Assign Salary</Button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div style={{ padding: 14, display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)" }}>
                <Button variant="secondary" onClick={() => setSelectedIds([])}><RotateCcw size={13} /> Reset</Button>
                <Button variant="primary" onClick={() => setStep(2)}>Continue to Attendance <ArrowRight size={14} /></Button>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, background: "#FEF3C7", border: "1px solid #FDE68A", color: "#92400E", fontSize: 12.5 }}>
                <AlertTriangle size={16} /> <span><strong>Demo Warning:</strong> 1 pending leave approval detected for {month}. Verify attendance before finalising payroll.</span>
              </div>
              <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead><tr style={theadRowStyle}><th style={thStyle}>Employee ID</th><th style={thStyle}>Employee Name</th><th style={thStyle}>Working</th><th style={thStyle}>Present</th><th style={thStyle}>Paid Leave</th><th style={thStyle}>Unpaid</th><th style={thStyle}>Absent</th><th style={thStyle}>Half Day</th><th style={thStyle}>Holidays</th><th style={thStyle}>Payable Days</th><th style={{ ...thStyle, textAlign: "right" }}>Action</th></tr></thead>
                  <tbody>
                    {selectedSalaries.map((s) => (
                      <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{s.empCode}</td>
                        <td style={{ ...tdStyle, fontWeight: 600 }}>{s.name}</td>
                        <td style={tdStyle}>26</td><td style={tdStyle}>22</td><td style={tdStyle}>2</td><td style={tdStyle}>0</td><td style={tdStyle}>1</td><td style={tdStyle}>1</td><td style={tdStyle}>4</td><td style={{ ...tdStyle, fontWeight: 700, color: "#15803D" }}>24.5</td>
                        <td style={{ ...tdStyle, textAlign: "right" }}><Button variant="secondary" onClick={() => setAttDrawer(s)}><Eye size={12} /> View Details</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ padding: 14, display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)" }}>
                  <Button variant="secondary" onClick={() => setStep(1)}><ArrowLeft size={14} /> Previous</Button>
                  <Button variant="primary" onClick={() => setStep(3)}>Continue to Salary Review <ArrowRight size={14} /></Button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 3 && (
            <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={theadRowStyle}>
                    <th className="pp-sticky-id" style={{ ...thStyle, background: "#F8FAFC" }}>Employee ID</th>
                    <th className="pp-sticky-name" style={{ ...thStyle, background: "#F8FAFC" }}>Employee Name</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Basic</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Allowances</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Gross</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>LWP Ded.</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Statutory</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Other Ded.</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Loan Rec.</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Net Salary</th>
                    <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_SALARIES.filter((s) => selectedIds.includes(s.employeeId)).map((s) => {
                    const held = heldIds.includes(s.employeeId);
                    return (
                      <tr key={s.id} style={{ borderTop: "1px solid var(--border)", opacity: held ? 0.6 : 1 }}>
                        <td className="pp-sticky-id" style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{s.empCode}</td>
                        <td className="pp-sticky-name" style={{ ...tdStyle, fontWeight: 600 }}>{s.name} {held && <span style={{ fontSize: 10, padding: "1px 6px", borderRadius: 99, background: "#FEE2E2", color: "#B91C1C" }}>On Hold</span>}</td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>₹{s.basic.toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right", color: "#15803D" }}>₹{s.allowances.toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700 }}>₹{s.gross.toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>₹0</td>
                        <td style={{ ...tdStyle, textAlign: "right", color: "#B91C1C" }}>₹{Math.round(s.deductions * 0.7).toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right", color: "#B91C1C" }}>₹{Math.round(s.deductions * 0.3).toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>₹0</td>
                        <td style={{ ...tdStyle, textAlign: "right", fontWeight: 800, color: "#15803D" }}>₹{s.net.toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 4 }}>
                            <button type="button" title="View Breakdown" style={iconBtnStyle} onClick={() => setSalDrawer(s)}><Eye size={13} /></button>
                            <button type="button" title="Adjust Salary" style={iconBtnStyle} onClick={() => setAdjTarget(s)}><SlidersHorizontal size={13} /></button>
                            <button type="button" title="Hold Salary" style={iconBtnStyle} onClick={() => setHoldTarget(s)}><PauseCircle size={13} color="#DC2626" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div style={{ padding: 14, display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)" }}>
                <Button variant="secondary" onClick={() => setStep(2)}><ArrowLeft size={14} /> Previous</Button>
                <Button variant="primary" onClick={() => setStep(4)}>Payroll Summary <ArrowRight size={14} /></Button>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 4 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
                <div style={cardStyle}>
                  <h3 style={secTitleStyle}>Employee Summary</h3>
                  <SumRow k="Selected Employees" v={selectedIds.length} />
                  <SumRow k="Ready for Payroll" v={selectedSalaries.length} color="#15803D" />
                  <SumRow k="On Hold" v={heldIds.length} color="#B91C1C" />
                  <SumRow k="Missing Information" v={MOCK_STAFF.length - MOCK_SALARIES.length} color="#B45309" />
                </div>
                <div style={cardStyle}>
                  <h3 style={secTitleStyle}>Financial Summary ({month})</h3>
                  <SumRow k="Total Basic Salary" v={`₹${totals.basic.toLocaleString("en-IN")}`} />
                  <SumRow k="Total Allowances" v={`₹${totals.allowances.toLocaleString("en-IN")}`} color="#15803D" />
                  <SumRow k="Total Gross Salary" v={`₹${totals.gross.toLocaleString("en-IN")}`} bold />
                  <SumRow k="Total Deductions" v={`₹${totals.deductions.toLocaleString("en-IN")}`} color="#B91C1C" />
                  <SumRow k="Total Net Payable" v={`₹${totals.net.toLocaleString("en-IN")}`} color="#15803D" bold />
                </div>
              </div>
              <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead><tr style={theadRowStyle}><th style={thStyle}>Department</th><th style={thStyle}>Employees</th><th style={{ ...thStyle, textAlign: "right" }}>Gross Salary</th><th style={{ ...thStyle, textAlign: "right" }}>Total Deductions</th><th style={{ ...thStyle, textAlign: "right" }}>Net Payable</th></tr></thead>
                  <tbody>
                    {deptSummary.map((d) => (
                      <tr key={d.dept} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ ...tdStyle, fontWeight: 600 }}>{d.dept}</td><td style={tdStyle}>{d.count}</td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>₹{d.gross.toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right", color: "#B91C1C" }}>₹{d.deductions.toLocaleString("en-IN")}</td>
                        <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#15803D" }}>₹{d.net.toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ ...cardStyle, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <Button variant="secondary" onClick={() => setStep(3)}><ArrowLeft size={14} /> Previous</Button>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Button variant="secondary" onClick={() => setToast({ type: "success", message: "Draft saved in UI session only." })}><Save size={14} /> Save Draft</Button>
                  <Button variant="primary" onClick={() => setFinaliseOpen(true)}>Finalise Payroll</Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: PAYROLL HISTORY */}
      {tab === "history" && (
        <>
          <div className="pp-filter-card" style={cardStyle}>
            <div className="pp-filter-grid">
              <div><label style={labelStyle}>Search</label><Input value={hSearch} onChange={(e) => setHSearch(e.target.value)} placeholder="Ref no., month, user..." /></div>
              <div><label style={labelStyle}>Payroll Month</label><Select value={hMonth} onChange={(e) => setHMonth(e.target.value)}><option value="ALL">All Months</option>{MONTHS.map((m) => <option key={m}>{m}</option>)}</Select></div>
              <div><label style={labelStyle}>Status</label><Select value={hStatus} onChange={(e) => setHStatus(e.target.value)}><option value="ALL">All</option><option>Draft</option><option>Under Review</option><option>Finalised</option><option>On Hold</option><option>Paid</option></Select></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
              <Button variant="secondary" onClick={() => { setHSearch(""); setHMonth("ALL"); setHStatus("ALL"); }}><RotateCcw size={13} /> Reset Filters</Button>
            </div>
          </div>
          <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead><tr style={theadRowStyle}><th style={thStyle}>Reference No.</th><th style={thStyle}>Payroll Month</th><th style={thStyle}>Department</th><th style={thStyle}>Employees</th><th style={{ ...thStyle, textAlign: "right" }}>Gross</th><th style={{ ...thStyle, textAlign: "right" }}>Deductions</th><th style={{ ...thStyle, textAlign: "right" }}>Net Payable</th><th style={thStyle}>Processed By</th><th style={thStyle}>Status</th><th style={{ ...thStyle, textAlign: "right" }}>Actions</th></tr></thead>
              <tbody>
                {filteredHistory.map((h) => {
                  const st = statusBadgeStyle(h.status);
                  return (
                    <tr key={h.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{h.refNo}</td>
                      <td style={tdStyle}>{h.month}</td><td style={tdStyle}>{h.department}</td><td style={tdStyle}>{h.employees}</td>
                      <td style={{ ...tdStyle, textAlign: "right" }}>₹{h.gross.toLocaleString("en-IN")}</td>
                      <td style={{ ...tdStyle, textAlign: "right", color: "#B91C1C" }}>₹{h.deductions.toLocaleString("en-IN")}</td>
                      <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#15803D" }}>₹{h.net.toLocaleString("en-IN")}</td>
                      <td style={tdStyle}>{h.processedBy}</td>
                      <td style={tdStyle}><span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: st.bg, color: st.color }}>{h.status}</span></td>
                      <td style={{ ...tdStyle, textAlign: "right" }}><Button variant="secondary" onClick={() => navigate("/workspace/hrms/payroll/salary-slips")}>Salary Slips</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Attendance Drawer */}
      <SideDrawer open={Boolean(attDrawer)} onClose={() => setAttDrawer(null)} title={attDrawer ? `Attendance — ${attDrawer.name}` : "Attendance"}>
        {attDrawer && (
          <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={subBoxStyle}><div><strong>{attDrawer.name}</strong> ({attDrawer.empCode})</div><div>{attDrawer.department} · {month}</div></div>
            <div style={subBoxStyle}>
              <SumRow k="Working Days" v="26" /><SumRow k="Present Days" v="22" color="#15803D" /><SumRow k="Paid Leave" v="2" /><SumRow k="Absent Days" v="1" color="#B91C1C" /><SumRow k="Payable Days" v="24.5" bold />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#64748B", fontSize: 12 }}><CalendarDays size={14} /> Monthly calendar links to Attendance Reports in the backend phase.</div>
          </div>
        )}
      </SideDrawer>

      {/* Salary Breakdown Drawer */}
      <SideDrawer open={Boolean(salDrawer)} onClose={() => setSalDrawer(null)} title={salDrawer ? `Salary Breakdown — ${salDrawer.name}` : "Breakdown"}>
        {salDrawer && (
          <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={subBoxStyle}><strong>{salDrawer.name}</strong> ({salDrawer.empCode}) · {month}</div>
            <div style={subBoxStyle}><div style={{ fontWeight: 700, color: "#15803D", marginBottom: 6 }}>Earnings</div><SumRow k="Basic Salary" v={`₹${salDrawer.basic.toLocaleString("en-IN")}`} /><SumRow k="Allowances (HRA/DA/Conv)" v={`₹${salDrawer.allowances.toLocaleString("en-IN")}`} /><SumRow k="Gross Salary" v={`₹${salDrawer.gross.toLocaleString("en-IN")}`} bold /></div>
            <div style={subBoxStyle}><div style={{ fontWeight: 700, color: "#B91C1C", marginBottom: 6 }}>Deductions</div><SumRow k="Statutory (PF/PT/TDS)" v={`₹${Math.round(salDrawer.deductions * 0.7).toLocaleString("en-IN")}`} /><SumRow k="Other Deductions" v={`₹${Math.round(salDrawer.deductions * 0.3).toLocaleString("en-IN")}`} /><SumRow k="Total Deductions" v={`₹${salDrawer.deductions.toLocaleString("en-IN")}`} bold /></div>
            <div style={{ background: "#DCFCE7", border: "1px solid #86EFAC", borderRadius: 10, padding: 14 }}><div style={{ fontSize: 12, color: "#15803D", fontWeight: 600 }}>Net Payable Salary</div><div style={{ fontSize: 22, fontWeight: 800, color: "#14532D" }}>₹{salDrawer.net.toLocaleString("en-IN")}</div></div>
          </div>
        )}
      </SideDrawer>

      {/* Adjust Salary Modal */}
      {adjTarget && (
        <div style={modalOverlayStyle} onClick={() => setAdjTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D" }}>Adjust Salary — {adjTarget.name}</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Adjustment Type</label><Select value={adjForm.type} onChange={(e) => setAdjForm((p) => ({ ...p, type: e.target.value }))}><option>Additional Earning</option><option>Additional Deduction</option></Select></div>
              <div><label style={labelStyle}>Component Name</label><Input value={adjForm.component} onChange={(e) => setAdjForm((p) => ({ ...p, component: e.target.value }))} placeholder="e.g. Bonus / Recovery" /></div>
              <div><label style={labelStyle}>Amount (₹)</label><Input type="number" value={adjForm.amount} onChange={(e) => setAdjForm((p) => ({ ...p, amount: e.target.value }))} /></div>
              <div><label style={labelStyle}>Reason</label><Textarea rows={2} value={adjForm.reason} onChange={(e) => setAdjForm((p) => ({ ...p, reason: e.target.value }))} /></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setAdjTarget(null)}>Cancel</Button>
              <Button variant="primary" onClick={applyAdj}>Apply Adjustment</Button>
            </div>
          </div>
        </div>
      )}

      {/* Hold Salary Modal */}
      {holdTarget && (
        <div style={modalOverlayStyle} onClick={() => setHoldTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#B91C1C" }}>Hold Salary — {holdTarget.name}</h3>
            <div style={{ fontSize: 12.5, color: "#475569", marginBottom: 10 }}>{holdTarget.empCode} · {month}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Reason for Hold</label><Input value={holdForm.reason} onChange={(e) => setHoldForm((p) => ({ ...p, reason: e.target.value }))} /></div>
              <div><label style={labelStyle}>Remarks</label><Textarea rows={2} value={holdForm.remarks} onChange={(e) => setHoldForm((p) => ({ ...p, remarks: e.target.value }))} /></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setHoldTarget(null)}>Cancel</Button>
              <Button variant="primary" onClick={confirmHold}>Confirm Hold</Button>
            </div>
          </div>
        </div>
      )}

      {/* Finalise Notice Modal */}
      {finaliseOpen && (
        <div style={modalOverlayStyle} onClick={() => setFinaliseOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 430 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Finalise Payroll — Pending Backend</h3>
            <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.55 }}>
              Actual payroll finalisation, salary slip generation, and bank disbursement for <strong>{month}</strong> (₹{totals.net.toLocaleString("en-IN")}) require backend implementation.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <Button variant="primary" onClick={() => setFinaliseOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function SumRow({ k, v, color = "#0F172A", bold = false }) {
  return <div style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid #F1F5F9", fontSize: 12.5 }}><span style={{ color: "#475569", fontWeight: bold ? 700 : 500 }}>{k}</span><span style={{ color, fontWeight: bold ? 800 : 600 }}>{v}</span></div>;
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const subBoxStyle = { background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12 };
const secTitleStyle = { margin: "0 0 10px", fontSize: 14.5, fontWeight: 700, color: "#17365D" };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const theadRowStyle = { background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
