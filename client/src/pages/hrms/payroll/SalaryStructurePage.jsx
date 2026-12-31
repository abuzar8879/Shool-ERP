import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  History,
  IndianRupee,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  TrendingUp,
  UserCheck,
  UserMinus,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  SideDrawer,
  Textarea,
} from "../../../components/ui/index.js";
import { MOCK_DEPARTMENTS, MOCK_DESIGNATIONS, MOCK_SALARIES, MOCK_STAFF } from "../../../data/hrmsMockData.js";

const EARNING_SUGGESTIONS = ["House Rent Allowance (HRA)", "Dearness Allowance (DA)", "Conveyance Allowance", "Medical Allowance", "Special Allowance", "Other Allowance"];
const DEDUCTION_SUGGESTIONS = ["Provident Fund (PF)", "Professional Tax (PT)", "ESIC", "TDS", "Loan / Advance Recovery", "Other Deduction"];

const EMPTY_ROW = (prefix) => ({
  id: `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
  name: "",
  calcType: "Fixed Amount", // Fixed Amount | Percentage
  base: "Basic Salary",
  value: "",
  monthlyAmount: "",
  statutory: false,
});

const EMPTY_FORM = {
  employeeId: "",
  effectiveFrom: "",
  paymentMode: "Bank Transfer",
  basicSalary: "",
  earnings: [EMPTY_ROW("earn")],
  deductions: [EMPTY_ROW("ded")],
};

export default function SalaryStructurePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void activeBranch; void activeYear; void academicYears; void user; void permissions;

  const [mode, setMode] = useState("list"); // list | form
  const [tab, setTab] = useState("assigned"); // assigned | unassigned
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [empTypeFilter, setEmpTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Demo mock salary structures for UI preview (no persistent store / backend changes)
  const [assigned] = useState(() => MOCK_SALARIES);
  const assignedIds = useMemo(() => new Set(assigned.map((a) => a.employeeId)), [assigned]);
  const totalMonthlyGross = useMemo(() => assigned.reduce((a, r) => a + r.gross, 0), [assigned]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [revisionTarget, setRevisionTarget] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);
  const [revType, setRevType] = useState("Fixed Increment");
  const [revBasic, setRevBasic] = useState("");
  const [revDate, setRevDate] = useState("");
  const [revReason, setRevReason] = useState("");

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);
  const empOptions = useMemo(() => MOCK_STAFF.map((s) => ({ value: s.id, label: s.name, subtitle: `${s.employeeId} · ${s.department}` })), []);
  const selectedEmp = useMemo(() => MOCK_STAFF.find((s) => s.id === form.employeeId) || null, [form.employeeId]);

  const unassignedStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MOCK_STAFF.filter((s) => {
      if (assignedIds.has(s.id)) return false;
      if (deptFilter && s.department !== deptFilter) return false;
      if (desigFilter && s.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && s.staffType !== staffTypeFilter) return false;
      if (empTypeFilter !== "ALL" && s.employmentType !== empTypeFilter) return false;
      if (q && !`${s.name} ${s.employeeId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assignedIds, deptFilter, desigFilter, staffTypeFilter, empTypeFilter, search]);

  const filteredAssigned = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assigned.filter((s) => {
      if (deptFilter && s.department !== deptFilter) return false;
      if (desigFilter && s.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && s.staffType !== staffTypeFilter) return false;
      if (empTypeFilter !== "ALL" && s.employmentType !== empTypeFilter) return false;
      if (q && !`${s.name} ${s.empCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assigned, deptFilter, desigFilter, staffTypeFilter, empTypeFilter, search]);

  const totalPages = Math.max(1, Math.ceil(unassignedStaff.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedUnassigned = unassignedStaff.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openAssignForm = (empId = "") => {
    setForm({ ...EMPTY_FORM, employeeId: empId, earnings: [EMPTY_ROW("earn")], deductions: [EMPTY_ROW("ded")] });
    setMode("form");
  };

  const resetFilters = () => {
    setSearch(""); setDeptFilter(""); setDesigFilter(""); setStaffTypeFilter("ALL"); setEmpTypeFilter("ALL"); setPage(1);
  };

  // ---------- ASSIGN SALARY FORM (70% / 30%) ----------
  if (mode === "form") {
    return (
      <div className="ss-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <style>{`
          .ss-page .ss-layout { display: grid; grid-template-columns: minmax(0, 70fr) minmax(260px, 30fr); gap: 16px; align-items: start; }
          .ss-page .ss-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
          .ss-page .ss-sticky { position: sticky; bottom: 0; z-index: 20; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 12px 16px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; box-shadow: 0 -4px 18px rgba(15,23,42,0.06); }
          @media (max-width: 1024px) { .ss-page .ss-layout { grid-template-columns: 1fr; } }
          @media (max-width: 640px) { .ss-page .ss-grid-3 { grid-template-columns: 1fr; } }
        `}</style>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>Assign Salary Structure</h1>
          <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back to Salary Structure</Button>
        </div>

        <div className="ss-layout">
          {/* LEFT 70% */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Section A */}
            <div style={cardStyle}>
              <h3 style={secTitleStyle}>Section A — Employee Information</h3>
              <div className="ss-grid-3">
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={labelStyle}>Select Employee <Req /></label>
                  <SearchableSelect options={empOptions} value={form.employeeId} onChange={(v) => setForm((p) => ({ ...p, employeeId: v }))} placeholder="Search employee..." />
                </div>
                <div><label style={labelStyle}>Employee ID</label><Input readOnly disabled value={selectedEmp?.employeeId || "—"} /></div>
                <div><label style={labelStyle}>Department</label><Input readOnly disabled value={selectedEmp?.department || "—"} /></div>
                <div><label style={labelStyle}>Designation</label><Input readOnly disabled value={selectedEmp?.designation || "—"} /></div>
                <div><label style={labelStyle}>Staff Type</label><Input readOnly disabled value={selectedEmp?.staffType || "—"} /></div>
                <div><label style={labelStyle}>Employment Type</label><Input readOnly disabled value={selectedEmp?.employmentType || "—"} /></div>
                <div><label style={labelStyle}>Joining Date</label><Input readOnly disabled value={selectedEmp?.joiningDate || "—"} /></div>
                <div><label style={labelStyle}>Effective From <Req /></label><Input type="date" value={form.effectiveFrom} onChange={(e) => setForm((p) => ({ ...p, effectiveFrom: e.target.value }))} /></div>
                <div><label style={labelStyle}>Payment Mode</label><Select value={form.paymentMode} onChange={(e) => setForm((p) => ({ ...p, paymentMode: e.target.value }))}><option>Bank Transfer</option><option>Cash</option><option>Cheque</option></Select></div>
              </div>
            </div>

            {/* Section B — Earnings */}
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <h3 style={{ ...secTitleStyle, margin: 0, color: "#15803D" }}>Section B — Earnings</h3>
                <Button variant="secondary" onClick={() => setForm((p) => ({ ...p, earnings: [...p.earnings, EMPTY_ROW("earn")] }))}><Plus size={13} /> Add Allowance</Button>
              </div>
              <div style={{ maxWidth: 260, marginBottom: 14 }}>
                <label style={labelStyle}>Basic Salary (₹ / Month) <Req /></label>
                <Input type="number" min={0} value={form.basicSalary} onChange={(e) => setForm((p) => ({ ...p, basicSalary: e.target.value }))} placeholder="Enter basic salary" />
              </div>
              <ComponentTable
                rows={form.earnings}
                suggestions={EARNING_SUGGESTIONS}
                accent="#15803D"
                onUpdate={(id, patch) => setForm((p) => ({ ...p, earnings: p.earnings.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))}
                onRemove={(id) => setForm((p) => ({ ...p, earnings: p.earnings.filter((r) => r.id !== id) }))}
              />
            </div>

            {/* Section C — Deductions */}
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <h3 style={{ ...secTitleStyle, margin: 0, color: "#B91C1C" }}>Section C — Deductions</h3>
                <Button variant="secondary" onClick={() => setForm((p) => ({ ...p, deductions: [...p.deductions, EMPTY_ROW("ded")] }))}><Plus size={13} /> Add Deduction</Button>
              </div>
              <ComponentTable
                rows={form.deductions}
                suggestions={DEDUCTION_SUGGESTIONS}
                accent="#B91C1C"
                onUpdate={(id, patch) => setForm((p) => ({ ...p, deductions: p.deductions.map((r) => (r.id === id ? { ...r, ...patch } : r)) }))}
                onRemove={(id) => setForm((p) => ({ ...p, deductions: p.deductions.filter((r) => r.id !== id) }))}
              />
              <div style={{ fontSize: 11.5, color: "#64748B", marginTop: 8 }}>
                Statutory deduction rates (PF, PT, ESIC, TDS) will be wired from Statutory Deductions in the backend phase.
              </div>
            </div>
          </div>

          {/* RIGHT 30% — SALARY SUMMARY */}
          <aside style={{ ...cardStyle, position: "sticky", top: 76 }}>
            <h3 style={secTitleStyle}><IndianRupee size={15} /> Salary Summary</h3>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748B", textTransform: "uppercase", marginBottom: 6 }}>Monthly Salary</div>
            <SummaryRow label="Basic Salary" value={form.basicSalary ? `₹${Number(form.basicSalary).toLocaleString("en-IN")}` : "—"} />
            <SummaryRow label="Total Allowances" value="—" color="#15803D" />
            <SummaryRow label="Gross Salary" value="—" bold />
            <SummaryRow label="Total Deductions" value="—" color="#B91C1C" />
            <div style={{ marginTop: 10, padding: "12px 14px", borderRadius: 10, background: "#DCFCE7", border: "1px solid #86EFAC" }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "#15803D" }}>Net Payable Salary</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#14532D", marginTop: 2 }}>—</div>
            </div>

            <div style={{ fontSize: 11, fontWeight: 700, color: "#64748B", textTransform: "uppercase", margin: "16px 0 6px" }}>Annual Salary</div>
            <SummaryRow label="Annual Gross Salary" value="—" />
            <SummaryRow label="Annual Deductions" value="—" color="#B91C1C" />
            <SummaryRow label="Annual Net Salary" value="—" color="#15803D" bold />
            <div style={{ fontSize: 11, color: "#64748B", marginTop: 10 }}>
              Calculations are disabled in this UI-only phase.
            </div>
          </aside>
        </div>

        {/* Sticky Bottom Bar */}
        <div className="ss-sticky">
          <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="secondary" onClick={() => setForm({ ...EMPTY_FORM, earnings: [EMPTY_ROW("earn")], deductions: [EMPTY_ROW("ded")] })}><RotateCcw size={13} /> Reset</Button>
            <Button variant="secondary" onClick={() => setPreviewOpen(true)}><Eye size={13} /> Preview Salary</Button>
            <Button variant="primary" onClick={() => setSaveModalOpen(true)}><Save size={14} /> Save Salary Structure</Button>
          </div>
        </div>

        <SideDrawer open={previewOpen} onClose={() => setPreviewOpen(false)} title="Salary Structure Preview">
          <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={subBoxStyle}>
              <div><strong>Employee:</strong> {selectedEmp?.name || "—"}</div>
              <div><strong>Effective From:</strong> {form.effectiveFrom || "—"}</div>
              <div><strong>Payment Mode:</strong> {form.paymentMode}</div>
              <div><strong>Basic Salary:</strong> {form.basicSalary ? `₹${Number(form.basicSalary).toLocaleString("en-IN")}` : "—"}</div>
            </div>
            <div style={{ color: "var(--muted)", fontSize: 12 }}>Full salary calculation preview activates in the backend phase.</div>
          </div>
        </SideDrawer>

        {saveModalOpen && (
          <div style={modalOverlayStyle} onClick={() => setSaveModalOpen(false)}>
            <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Save Pending Backend Integration</h3>
              <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.55 }}>
                This page is strictly UI-only. Salary calculation, validation, and database persistence are pending backend implementation.
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
                <Button variant="primary" onClick={() => setSaveModalOpen(false)}>Close</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- MAIN LIST VIEW ----------
  return (
    <div className="ss-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .ss-page .ss-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .ss-page .ss-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .ss-page .ss-filter-card input, .ss-page .ss-filter-card select { height: 38px; box-sizing: border-box; }
        @media (max-width: 960px) { .ss-page .ss-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .ss-page .ss-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Salary Structure</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled title="Pending backend salary data"><FileSpreadsheet size={14} /> Export Excel</Button>
          <Button variant="primary" onClick={() => openAssignForm()}><Plus size={14} /> Assign Salary Structure</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="ss-kpi-grid">
        {[
          { label: "Total Staff", value: MOCK_STAFF.length, bg: "#EFF6FF", color: "#1D4ED8", Icon: Users },
          { label: "Salary Assigned", value: assigned.length, bg: "#DCFCE7", color: "#15803D", Icon: UserCheck },
          { label: "Salary Not Assigned", value: MOCK_STAFF.length - assigned.length, bg: "#FEF3C7", color: "#B45309", Icon: UserMinus },
          { label: "Total Monthly Gross Salary", value: `₹${totalMonthlyGross.toLocaleString("en-IN")}`, bg: "#DBEAFE", color: "#1E40AF", Icon: IndianRupee },
        ].map((k) => (
          <div key={k.label} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", height: "100%" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
              <div style={{ fontSize: 23, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><k.Icon size={19} /></div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[["assigned", `Assigned Salary (${assigned.length})`], ["unassigned", `Unassigned Staff (${MOCK_STAFF.length - assigned.length})`]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setPage(1); }} style={{ padding: "9px 16px", fontSize: 13.5, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{lbl}</button>
        ))}
      </div>

      {/* Filters */}
      <div className="ss-filter-card" style={cardStyle}>
        <div className="ss-filter-grid">
          <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name or employee ID..." /></div>
          <div><label style={labelStyle}>Department</label><SearchableSelect options={deptOptions} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" /></div>
          <div><label style={labelStyle}>Designation</label><SearchableSelect options={desigOptions} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} placeholder="All Designations" /></div>
          <div><label style={labelStyle}>Staff Type</label><Select value={staffTypeFilter} onChange={(e) => { setStaffTypeFilter(e.target.value); setPage(1); }}><option value="ALL">All Staff</option><option>Teaching</option><option>Non-Teaching</option></Select></div>
          <div><label style={labelStyle}>Employment Type</label><Select value={empTypeFilter} onChange={(e) => { setEmpTypeFilter(e.target.value); setPage(1); }}><option value="ALL">All Types</option><option>Permanent</option><option>Contractual</option><option>Probation</option><option>Part-time</option></Select></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset Filters</Button>
        </div>
      </div>

      {/* ASSIGNED TAB */}
      {tab === "assigned" && (
        <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={theadRowStyle}>
                <th style={thStyle}>Employee ID</th><th style={thStyle}>Employee Name</th><th style={thStyle}>Department</th><th style={thStyle}>Designation</th><th style={{ ...thStyle, textAlign: "right" }}>Basic</th><th style={{ ...thStyle, textAlign: "right" }}>Allowances</th><th style={{ ...thStyle, textAlign: "right" }}>Gross</th><th style={{ ...thStyle, textAlign: "right" }}>Deductions</th><th style={{ ...thStyle, textAlign: "right" }}>Net Salary</th><th style={thStyle}>Effective From</th><th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssigned.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ padding: 48, textAlign: "center", color: "var(--muted)" }}>
                    No salary structures match the selected filters.
                  </td>
                </tr>
              ) : filteredAssigned.map((s) => (
                <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{s.empCode}</td>
                  <td style={tdStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <span style={{ width: 32, height: 32, borderRadius: "50%", background: s.avatarBg, color: s.avatarColor, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700 }}>{s.initials}</span>
                      <div><div style={{ fontWeight: 600 }}>{s.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{s.staffType}</div></div>
                    </div>
                  </td>
                  <td style={tdStyle}>{s.department}</td>
                  <td style={tdStyle}>{s.designation}</td>
                  <td style={{ ...tdStyle, textAlign: "right" }}>₹{s.basic.toLocaleString("en-IN")}</td>
                  <td style={{ ...tdStyle, textAlign: "right", color: "#15803D" }}>₹{s.allowances.toLocaleString("en-IN")}</td>
                  <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700 }}>₹{s.gross.toLocaleString("en-IN")}</td>
                  <td style={{ ...tdStyle, textAlign: "right", color: "#B91C1C" }}>₹{s.deductions.toLocaleString("en-IN")}</td>
                  <td style={{ ...tdStyle, textAlign: "right", fontWeight: 800, color: "#15803D" }}>₹{s.net.toLocaleString("en-IN")}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{s.effectiveFrom}</td>
                  <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button type="button" title="Edit" style={iconBtnStyle} onClick={() => openAssignForm(s.employeeId)}><Eye size={13} /></button>
                      <button type="button" title="Revision" style={iconBtnStyle} onClick={() => setRevisionTarget(s)}><TrendingUp size={13} /></button>
                      <button type="button" title="History" style={iconBtnStyle} onClick={() => setHistoryTarget(s)}><History size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* UNASSIGNED TAB */}
      {tab === "unassigned" && (
        <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={theadRowStyle}>
                <th style={thStyle}>Employee ID</th><th style={thStyle}>Employee Name</th><th style={thStyle}>Department</th><th style={thStyle}>Designation</th><th style={thStyle}>Employment Type</th><th style={thStyle}>Joining Date</th><th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedUnassigned.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: 44, textAlign: "center", color: "var(--muted)" }}>No staff match the selected filters.</td></tr>
              ) : pagedUnassigned.map((s) => (
                <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{s.employeeId}</td>
                  <td style={tdStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      <span style={{ width: 32, height: 32, borderRadius: "50%", background: s.avatarBg, color: s.avatarColor, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700 }}>{s.initials}</span>
                      <div><div style={{ fontWeight: 600 }}>{s.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{s.staffType}</div></div>
                    </div>
                  </td>
                  <td style={tdStyle}>{s.department}</td>
                  <td style={tdStyle}>{s.designation}</td>
                  <td style={tdStyle}>{s.employmentType}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{s.joiningDate}</td>
                  <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: 6 }}>
                      <button type="button" title="Revision UI" style={iconBtnStyle} onClick={() => setRevisionTarget(s)}><TrendingUp size={13} /></button>
                      <button type="button" title="History UI" style={iconBtnStyle} onClick={() => setHistoryTarget(s)}><History size={13} /></button>
                      <Button variant="primary" onClick={() => openAssignForm(s.id)}>Assign Salary</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {unassignedStaff.length > 0 && (
            <div style={{ padding: "12px 16px" }}>
              <Pagination page={safePage} totalPages={totalPages} totalItems={unassignedStaff.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
            </div>
          )}
        </div>
      )}

      {/* Salary Revision Drawer */}
      <SideDrawer open={Boolean(revisionTarget)} onClose={() => setRevisionTarget(null)} title={revisionTarget ? `Salary Revision — ${revisionTarget.name}` : "Salary Revision"}>
        {revisionTarget && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
            <div style={subBoxStyle}>
              <div><strong>Employee:</strong> {revisionTarget.name} ({revisionTarget.employeeId})</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 8 }}>
                <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Current Basic</div><strong>—</strong></div>
                <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Current Gross</div><strong>—</strong></div>
                <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Current Net</div><strong>—</strong></div>
              </div>
            </div>
            <div><label style={labelStyle}>Revision Type</label><Select value={revType} onChange={(e) => setRevType(e.target.value)}><option>Fixed Increment</option><option>Percentage Increment</option><option>Manual Revision</option></Select></div>
            <div><label style={labelStyle}>Revised Basic Salary</label><Input type="number" value={revBasic} onChange={(e) => setRevBasic(e.target.value)} placeholder="UI only" /></div>
            <div><label style={labelStyle}>Effective From</label><Input type="date" value={revDate} onChange={(e) => setRevDate(e.target.value)} /></div>
            <div><label style={labelStyle}>Reason for Revision</label><Textarea rows={2} value={revReason} onChange={(e) => setRevReason(e.target.value)} /></div>
            <div style={{ ...subBoxStyle, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
              <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Current</div><strong>—</strong></div>
              <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Revised</div><strong>—</strong></div>
              <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Difference</div><strong>—</strong></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setRevisionTarget(null)}>Cancel</Button>
              <Button variant="primary" disabled title="Pending backend calculation">Confirm Revision</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Salary History Drawer */}
      <SideDrawer open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title={historyTarget ? `Salary History — ${historyTarget.name}` : "Salary History"}>
        <div style={{ textAlign: "center", padding: 36, color: "var(--muted)", fontSize: 13 }}>
          <History size={30} color="#94A3B8" style={{ marginBottom: 8 }} />
          <div>No salary revision history available yet.</div>
        </div>
      </SideDrawer>
    </div>
  );
}

function ComponentTable({ rows, suggestions, accent, onUpdate, onRemove }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
        <thead>
          <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5 }}>
            <th style={{ padding: 8 }}>Component</th>
            <th style={{ padding: 8 }}>Calculation Type</th>
            <th style={{ padding: 8 }}>Value</th>
            <th style={{ padding: 8, textAlign: "right" }}>Monthly (₹)</th>
            <th style={{ padding: 8, textAlign: "right" }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} style={{ borderTop: "1px solid var(--border)" }}>
              <td style={{ padding: 6, minWidth: 180 }}>
                <Select value={r.name} onChange={(e) => onUpdate(r.id, { name: e.target.value })}>
                  <option value="">Select component</option>
                  {suggestions.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </td>
              <td style={{ padding: 6, minWidth: 150 }}>
                <Select value={r.calcType} onChange={(e) => onUpdate(r.id, { calcType: e.target.value })}>
                  <option>Fixed Amount</option>
                  <option>Percentage</option>
                </Select>
                {r.calcType === "Percentage" && (
                  <Select value={r.base} onChange={(e) => onUpdate(r.id, { base: e.target.value })} style={{ marginTop: 4 }}>
                    <option>Basic Salary</option>
                    <option>Gross Salary</option>
                  </Select>
                )}
              </td>
              <td style={{ padding: 6, width: 110 }}>
                <Input type="number" min={0} value={r.value} onChange={(e) => onUpdate(r.id, { value: e.target.value })} placeholder={r.calcType === "Percentage" ? "%" : "₹"} />
              </td>
              <td style={{ padding: 6, textAlign: "right", fontWeight: 700, color: accent }}>—</td>
              <td style={{ padding: 6, textAlign: "right" }}>
                <button type="button" onClick={() => onRemove(r.id)} style={iconBtnStyle} title="Remove"><Trash2 size={13} color="#DC2626" /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SummaryRow({ label, value, color = "#0F172A", bold = false }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #F1F5F9", fontSize: 13 }}>
      <span style={{ color: "#475569", fontWeight: bold ? 700 : 500 }}>{label}</span>
      <span style={{ color, fontWeight: bold ? 800 : 600 }}>{value}</span>
    </div>
  );
}

function Req() { return <span style={{ color: "#DC2626" }}>*</span>; }

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const subBoxStyle = { background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D", display: "flex", alignItems: "center", gap: 7 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const theadRowStyle = { background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
