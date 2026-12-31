import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarOff,
  CheckCircle2,
  Copy,
  Eye,
  FileCheck2,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Wallet,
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
import { MOCK_DEPARTMENTS, MOCK_DESIGNATIONS, MOCK_LEAVE_POLICIES, MOCK_LEAVE_TYPES } from "../../../data/hrmsMockData.js";

const EMPTY_TYPE = {
  id: "",
  name: "",
  code: "",
  category: "Paid Leave",
  description: "",
  color: "#2563EB",
  allowHalfDay: true,
  requireDoc: false,
  docAfterDays: 2,
  requireReason: true,
  status: "Active",
};

const EMPTY_POLICY = {
  id: "",
  name: "",
  leaveTypeId: "",
  yearType: "Academic Year",
  applicableYear: "2026-2027",
  effectiveFrom: "",
  effectiveTo: "",
  status: "Active",
  // B — Eligibility
  eligibilityScope: "All Staff",
  departments: [],
  designations: [],
  employmentTypes: ["Permanent"],
  minServiceMonths: 0,
  allowDuringProbation: false,
  // C — Allocation
  totalPerYear: 12,
  frequency: "Yearly",
  maxPerMonth: 2,
  minPerApp: 0.5,
  maxConsecutive: 5,
  advanceNoticeDays: 1,
  allowHalfDay: true,
  allowAdvanceLeave: false,
  allowNegativeBalance: false,
  prorateMidYear: true,
  // D — Carry Forward & Encashment
  allowCarryForward: false,
  maxCarryForward: 0,
  maxAccumulated: 0,
  carryExpiry: "End of Next Year",
  allowEncashment: false,
  maxEncashable: 0,
  minBalanceEncash: 0,
  // E — Holiday & Weekend
  includeWeeklyHolidays: false,
  includePublicHolidays: false,
  sandwichPolicy: false,
  // F — Approval
  approvalType: "Single-Level Approval",
  approvalLevels: ["Reporting Manager"],
  // G — Notifications
  notifyStaffSubmit: true,
  notifyApproverNew: true,
  notifyStaffApprove: true,
  notifyStaffReject: true,
  notifyHrApprove: false,
};

const EMP_TYPES = ["Permanent", "Contractual", "Probation", "Part-time", "Temporary"];
const APPROVER_OPTIONS = ["Reporting Manager", "Head of Department", "Principal", "HR Manager", "School Administrator"];

export default function LeavePoliciesPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void activeBranch; void user; void permissions;

  // Temporary React state pre-seeded with demo mock data for UI preview
  const [leaveTypes, setLeaveTypes] = useState(() => MOCK_LEAVE_TYPES);
  const [policies, setPolicies] = useState(() => MOCK_LEAVE_POLICIES);
  const [tab, setTab] = useState("types"); // types | policies
  const [mode, setMode] = useState("list"); // list | policy-form

  // Type filters
  const [typeSearch, setTypeSearch] = useState("");
  const [typeCatFilter, setTypeCatFilter] = useState("ALL");
  const [typeStatusFilter, setTypeStatusFilter] = useState("ALL");
  const [typePage, setTypePage] = useState(1);
  const [typePageSize, setTypePageSize] = useState(10);

  // Policy filters
  const [polYear, setPolYear] = useState("ALL");
  const [polDept, setPolDept] = useState("ALL");
  const [polDesig, setPolDesig] = useState("ALL");
  const [polStaffType, setPolStaffType] = useState("ALL");
  const [polEmpType, setPolEmpType] = useState("ALL");
  const [polLeaveType, setPolLeaveType] = useState("ALL");
  const [polStatus, setPolStatus] = useState("ALL");

  // Drawers, forms & modals
  const [typeDrawer, setTypeDrawer] = useState({ open: false, mode: "add", form: EMPTY_TYPE });
  const [policyForm, setPolicyForm] = useState(() => ({ ...EMPTY_POLICY, applicableYear: activeYear?.name || academicYears[0]?.name || "2026-2027" }));
  const [viewPolicy, setViewPolicy] = useState(null);
  const [toggleConfirm, setToggleConfirm] = useState(null);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const counts = useMemo(() => ({
    totalTypes: leaveTypes.length,
    activePolicies: policies.filter((p) => p.status === "Active").length,
    paidTypes: leaveTypes.filter((t) => t.category === "Paid Leave").length,
    unpaidTypes: leaveTypes.filter((t) => t.category === "Unpaid Leave").length,
  }), [leaveTypes, policies]);

  const filteredTypes = useMemo(() => {
    const q = typeSearch.trim().toLowerCase();
    return leaveTypes.filter((t) => {
      if (typeCatFilter !== "ALL" && t.category !== typeCatFilter) return false;
      if (typeStatusFilter !== "ALL" && t.status !== typeStatusFilter) return false;
      if (q && !`${t.name} ${t.code}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [leaveTypes, typeSearch, typeCatFilter, typeStatusFilter]);

  const filteredPolicies = useMemo(() => {
    return policies.filter((p) => {
      if (polYear !== "ALL" && p.applicableYear !== polYear) return false;
      if (polLeaveType !== "ALL" && p.leaveTypeId !== polLeaveType) return false;
      if (polStatus !== "ALL" && p.status !== polStatus) return false;
      if (polStaffType !== "ALL" && !String(p.eligibilityScope).toLowerCase().includes(polStaffType.toLowerCase()) && p.eligibilityScope !== "All Staff") return false;
      if (polEmpType !== "ALL" && !(p.employmentTypes || []).includes(polEmpType)) return false;
      if (polDept !== "ALL" && p.eligibilityScope === "Specific Departments" && !(p.departments || []).includes(polDept)) return false;
      if (polDesig !== "ALL" && p.eligibilityScope === "Specific Designations" && !(p.designations || []).includes(polDesig)) return false;
      return true;
    });
  }, [policies, polYear, polLeaveType, polStatus, polStaffType, polEmpType, polDept, polDesig]);

  const typeTotalPages = Math.max(1, Math.ceil(filteredTypes.length / typePageSize));
  const safeTypePage = Math.min(typePage, typeTotalPages);
  const pagedTypes = filteredTypes.slice((safeTypePage - 1) * typePageSize, safeTypePage * typePageSize);

  const getTypeName = (id) => leaveTypes.find((t) => t.id === id)?.name || "—";

  const saveType = () => {
    const f = typeDrawer.form;
    if (!f.name.trim() || !f.code.trim()) {
      setFormError("Leave Name and Leave Code are required.");
      return;
    }
    const next = { ...f, name: f.name.trim(), code: f.code.trim().toUpperCase(), id: f.id || `lt-${Date.now().toString(36)}` };
    setLeaveTypes((prev) => (typeDrawer.mode === "edit" ? prev.map((x) => (x.id === next.id ? next : x)) : [next, ...prev]));
    setTypeDrawer({ open: false, mode: "add", form: EMPTY_TYPE });
    setToast({ type: "success", message: `Leave type ${typeDrawer.mode === "edit" ? "updated" : "added"} (UI session state).` });
  };

  const openCreatePolicy = () => {
    setFormError("");
    setPolicyForm({ ...EMPTY_POLICY, applicableYear: activeYear?.name || academicYears[0]?.name || "2026-2027" });
    setMode("policy-form");
  };

  const openEditPolicy = (p) => {
    setFormError("");
    setPolicyForm({ ...p });
    setViewPolicy(null);
    setMode("policy-form");
  };

  const savePolicy = () => {
    if (!policyForm.name.trim() || !policyForm.leaveTypeId || !policyForm.effectiveFrom) {
      setFormError("Policy Name, Leave Type, and Effective From are required.");
      return;
    }
    const isEdit = Boolean(policyForm.id);
    const next = { ...policyForm, id: policyForm.id || `lp-${Date.now().toString(36)}`, name: policyForm.name.trim() };
    setPolicies((prev) => (isEdit ? prev.map((x) => (x.id === next.id ? next : x)) : [next, ...prev]));
    setMode("list");
    setTab("policies");
    setToast({ type: "success", message: `Leave policy ${isEdit ? "updated" : "saved"} (UI session state).` });
  };

  const duplicatePolicy = (p) => {
    const copy = { ...p, id: `lp-${Date.now().toString(36)}`, name: `${p.name} (Copy)`, status: "Inactive" };
    setPolicies((prev) => [copy, ...prev]);
    setToast({ type: "success", message: "Policy duplicated (UI session state)." });
  };

  const handleConfirmToggle = () => {
    if (!toggleConfirm) return;
    const { entity, item } = toggleConfirm;
    const nextStatus = item.status === "Active" ? "Inactive" : "Active";
    if (entity === "type") setLeaveTypes((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: nextStatus } : x)));
    else setPolicies((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: nextStatus } : x)));
    setToast({ type: "success", message: `${item.name} marked ${nextStatus} (UI session state).` });
    setToggleConfirm(null);
  };

  const toggleArrItem = (key, val) => {
    setPolicyForm((prev) => {
      const cur = prev[key] || [];
      return { ...prev, [key]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] };
    });
  };

  const setP = (k, v) => setPolicyForm((prev) => ({ ...prev, [k]: v }));

  // ---------- CREATE / EDIT POLICY FULL-WIDTH FORM ----------
  if (mode === "policy-form") {
    return (
      <div className="lp-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <style>{`
          .lp-page .lp-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
          .lp-page .lp-sticky { position: sticky; bottom: 0; z-index: 20; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 12px 16px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; box-shadow: 0 -4px 18px rgba(15,23,42,0.06); }
          @media (max-width: 960px) { .lp-page .lp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
          @media (max-width: 600px) { .lp-page .lp-grid { grid-template-columns: 1fr; } }
        `}</style>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>
            {policyForm.id ? "Edit Leave Policy" : "Create Leave Policy"}
          </h1>
          <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back to Policies</Button>
        </div>

        {formError && <div style={errorBoxStyle}>{formError}</div>}

        {/* A */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section A — Basic Information</h3>
          <div className="lp-grid">
            <div><label style={labelStyle}>Policy Name <Req /></label><Input value={policyForm.name} onChange={(e) => setP("name", e.target.value)} placeholder="e.g. Casual Leave — Teaching" /></div>
            <div>
              <label style={labelStyle}>Leave Type <Req /></label>
              <Select value={policyForm.leaveTypeId} onChange={(e) => setP("leaveTypeId", e.target.value)}>
                <option value="">Select leave type</option>
                {leaveTypes.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.code})</option>)}
              </Select>
            </div>
            <div><label style={labelStyle}>Leave Year Type</label><Select value={policyForm.yearType} onChange={(e) => setP("yearType", e.target.value)}><option value="Academic Year">Academic Year</option><option value="Calendar Year">Calendar Year</option><option value="Financial Year">Financial Year</option></Select></div>
            <div><label style={labelStyle}>Applicable Year</label><Input value={policyForm.applicableYear} onChange={(e) => setP("applicableYear", e.target.value)} /></div>
            <div><label style={labelStyle}>Effective From <Req /></label><Input type="date" value={policyForm.effectiveFrom} onChange={(e) => setP("effectiveFrom", e.target.value)} /></div>
            <div><label style={labelStyle}>Effective To</label><Input type="date" value={policyForm.effectiveTo} onChange={(e) => setP("effectiveTo", e.target.value)} /></div>
            <div><label style={labelStyle}>Status</label><Select value={policyForm.status} onChange={(e) => setP("status", e.target.value)}><option value="Active">Active</option><option value="Inactive">Inactive</option></Select></div>
          </div>
        </div>

        {/* B */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section B — Staff Eligibility</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            {["All Staff", "Teaching Staff", "Non-Teaching Staff", "Specific Departments", "Specific Designations"].map((opt) => (
              <label key={opt} style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "7px 12px", borderRadius: 9, border: policyForm.eligibilityScope === opt ? "1.5px solid #2563EB" : "1px solid var(--border)", background: policyForm.eligibilityScope === opt ? "#EFF6FF" : "#fff", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                <input type="radio" name="eligScope" checked={policyForm.eligibilityScope === opt} onChange={() => setP("eligibilityScope", opt)} />
                {opt}
              </label>
            ))}
          </div>
          {policyForm.eligibilityScope === "Specific Departments" && (
            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle}>Select Departments</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {MOCK_DEPARTMENTS.map((d) => <button key={d.id} type="button" onClick={() => toggleArrItem("departments", d.name)} style={chipStyle((policyForm.departments || []).includes(d.name))}>{d.name}</button>)}
              </div>
            </div>
          )}
          {policyForm.eligibilityScope === "Specific Designations" && (
            <div style={{ marginBottom: 12 }}>
              <label style={labelStyle}>Select Designations</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {MOCK_DESIGNATIONS.map((d) => <button key={d.id} type="button" onClick={() => toggleArrItem("designations", d.name)} style={chipStyle((policyForm.designations || []).includes(d.name))}>{d.name}</button>)}
              </div>
            </div>
          )}
          <div className="lp-grid">
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>Employment Types</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {EMP_TYPES.map((t) => <button key={t} type="button" onClick={() => toggleArrItem("employmentTypes", t)} style={chipStyle((policyForm.employmentTypes || []).includes(t))}>{t}</button>)}
              </div>
            </div>
            <div><label style={labelStyle}>Minimum Service Period (Months)</label><Input type="number" min={0} value={policyForm.minServiceMonths} onChange={(e) => setP("minServiceMonths", Number(e.target.value))} /></div>
            <ToggleRow label="Allow During Probation" checked={policyForm.allowDuringProbation} onChange={(v) => setP("allowDuringProbation", v)} />
          </div>
        </div>

        {/* C */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section C — Leave Allocation</h3>
          <div className="lp-grid">
            <div><label style={labelStyle}>Total Leaves Per Year</label><Input type="number" min={0} value={policyForm.totalPerYear} onChange={(e) => setP("totalPerYear", Number(e.target.value))} /></div>
            <div><label style={labelStyle}>Allocation Frequency</label><Select value={policyForm.frequency} onChange={(e) => setP("frequency", e.target.value)}><option>Yearly</option><option>Half-Yearly</option><option>Quarterly</option><option>Monthly</option></Select></div>
            <div><label style={labelStyle}>Maximum Leaves Per Month</label><Input type="number" min={0} value={policyForm.maxPerMonth} onChange={(e) => setP("maxPerMonth", Number(e.target.value))} /></div>
            <div><label style={labelStyle}>Minimum Leaves Per Application</label><Input type="number" min={0} step="0.5" value={policyForm.minPerApp} onChange={(e) => setP("minPerApp", Number(e.target.value))} /></div>
            <div><label style={labelStyle}>Maximum Consecutive Leave Days</label><Input type="number" min={0} value={policyForm.maxConsecutive} onChange={(e) => setP("maxConsecutive", Number(e.target.value))} /></div>
            <div><label style={labelStyle}>Advance Notice Required (Days)</label><Input type="number" min={0} value={policyForm.advanceNoticeDays} onChange={(e) => setP("advanceNoticeDays", Number(e.target.value))} /></div>
            <ToggleRow label="Allow Half Day" checked={policyForm.allowHalfDay} onChange={(v) => setP("allowHalfDay", v)} />
            <ToggleRow label="Allow Advance Leave" checked={policyForm.allowAdvanceLeave} onChange={(v) => setP("allowAdvanceLeave", v)} />
            <ToggleRow label="Allow Negative Leave Balance" checked={policyForm.allowNegativeBalance} onChange={(v) => setP("allowNegativeBalance", v)} />
            <ToggleRow label="Prorate Leave for Mid-Year Joining" checked={policyForm.prorateMidYear} onChange={(v) => setP("prorateMidYear", v)} />
          </div>
        </div>

        {/* D */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section D — Carry Forward &amp; Encashment</h3>
          <div className="lp-grid">
            <ToggleRow label="Allow Carry Forward" checked={policyForm.allowCarryForward} onChange={(v) => setP("allowCarryForward", v)} />
            <ToggleRow label="Allow Leave Encashment" checked={policyForm.allowEncashment} onChange={(v) => setP("allowEncashment", v)} />
            {policyForm.allowCarryForward && (
              <>
                <div><label style={labelStyle}>Max Carry Forward Days</label><Input type="number" min={0} value={policyForm.maxCarryForward} onChange={(e) => setP("maxCarryForward", Number(e.target.value))} /></div>
                <div><label style={labelStyle}>Max Accumulated Balance</label><Input type="number" min={0} value={policyForm.maxAccumulated} onChange={(e) => setP("maxAccumulated", Number(e.target.value))} /></div>
                <div><label style={labelStyle}>Carry Forward Expiry</label><Input value={policyForm.carryExpiry} onChange={(e) => setP("carryExpiry", e.target.value)} /></div>
              </>
            )}
            {policyForm.allowEncashment && (
              <>
                <div><label style={labelStyle}>Max Encashable Days</label><Input type="number" min={0} value={policyForm.maxEncashable} onChange={(e) => setP("maxEncashable", Number(e.target.value))} /></div>
                <div><label style={labelStyle}>Minimum Balance Required</label><Input type="number" min={0} value={policyForm.minBalanceEncash} onChange={(e) => setP("minBalanceEncash", Number(e.target.value))} /></div>
              </>
            )}
          </div>
        </div>

        {/* E */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section E — Holiday &amp; Weekend Rules</h3>
          <div className="lp-grid">
            <ToggleRow label="Include Weekly Holidays" helper="Count weekly offs falling inside leave period." checked={policyForm.includeWeeklyHolidays} onChange={(v) => setP("includeWeeklyHolidays", v)} />
            <ToggleRow label="Include Public Holidays" helper="Count declared school holidays within leave dates." checked={policyForm.includePublicHolidays} onChange={(v) => setP("includePublicHolidays", v)} />
            <ToggleRow label="Enable Sandwich Leave Policy" helper="Count intervening weekends/holidays between absent days." checked={policyForm.sandwichPolicy} onChange={(v) => setP("sandwichPolicy", v)} />
          </div>
        </div>

        {/* F */}
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            <h3 style={{ ...secTitleStyle, margin: 0 }}>Section F — Approval Settings</h3>
            <Select value={policyForm.approvalType} onChange={(e) => {
              const nextType = e.target.value;
              setPolicyForm((prev) => ({
                ...prev,
                approvalType: nextType,
                approvalLevels: nextType === "Single-Level Approval" ? [prev.approvalLevels[0] || "Reporting Manager"] : prev.approvalLevels.length < 2 ? ["Reporting Manager", "Principal"] : prev.approvalLevels,
              }));
            }} style={{ width: 220 }}>
              <option>Single-Level Approval</option>
              <option>Multi-Level Approval</option>
            </Select>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {policyForm.approvalLevels.map((lvl, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "#17365D", minWidth: 120 }}>Level {idx + 1} Approver</span>
                <Select value={lvl} onChange={(e) => setPolicyForm((prev) => ({ ...prev, approvalLevels: prev.approvalLevels.map((x, i) => (i === idx ? e.target.value : x)) }))} style={{ maxWidth: 260 }}>
                  {APPROVER_OPTIONS.map((o) => <option key={o}>{o}</option>)}
                </Select>
                {policyForm.approvalType === "Multi-Level Approval" && policyForm.approvalLevels.length > 1 && (
                  <button type="button" onClick={() => setPolicyForm((prev) => ({ ...prev, approvalLevels: prev.approvalLevels.filter((_, i) => i !== idx) }))} style={iconBtnStyle}><Trash2 size={13} color="#DC2626" /></button>
                )}
              </div>
            ))}
            {policyForm.approvalType === "Multi-Level Approval" && policyForm.approvalLevels.length < 3 && (
              <div><Button variant="secondary" onClick={() => setPolicyForm((prev) => ({ ...prev, approvalLevels: [...prev.approvalLevels, "HR Manager"] }))}><Plus size={13} /> Add Approval Level</Button></div>
            )}
          </div>
        </div>

        {/* G */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section G — Notification Preferences (UI Only)</h3>
          <div className="lp-grid">
            {[
              ["notifyStaffSubmit", "Notify Staff on Application Submission"],
              ["notifyApproverNew", "Notify Approver on New Application"],
              ["notifyStaffApprove", "Notify Staff on Approval"],
              ["notifyStaffReject", "Notify Staff on Rejection"],
              ["notifyHrApprove", "Notify HR on Approval"],
            ].map(([k, lbl]) => (
              <label key={k} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
                <input type="checkbox" checked={Boolean(policyForm[k])} onChange={(e) => setP(k, e.target.checked)} />
                {lbl}
              </label>
            ))}
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="lp-sticky">
          <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="secondary" onClick={() => setPolicyForm({ ...EMPTY_POLICY })}><RotateCcw size={13} /> Reset</Button>
            <Button variant="secondary" onClick={() => setViewPolicy(policyForm)}><Eye size={13} /> Preview Policy</Button>
            <Button variant="primary" onClick={savePolicy}><Save size={14} /> Save Policy</Button>
          </div>
        </div>

        <PolicyViewDrawer policy={viewPolicy} getTypeName={getTypeName} onClose={() => setViewPolicy(null)} onEdit={openEditPolicy} />
        {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      </div>
    );
  }

  // ---------- MAIN LIST VIEW ----------
  return (
    <div className="lp-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .lp-page .lp-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .lp-page .lp-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(165px, 1fr)); gap: 10px; align-items: end; }
        .lp-page .lp-filter-card input, .lp-page .lp-filter-card select { height: 38px; box-sizing: border-box; }
        @media (max-width: 960px) { .lp-page .lp-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .lp-page .lp-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Leave Types &amp; Policies
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => { setFormError(""); setTypeDrawer({ open: true, mode: "add", form: { ...EMPTY_TYPE } }); }}><Plus size={14} /> Add Leave Type</Button>
          <Button variant="primary" onClick={openCreatePolicy}><Plus size={14} /> Create Leave Policy</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="lp-kpi-grid">
        {[
          { label: "Total Leave Types", value: counts.totalTypes, bg: "#EFF6FF", color: "#1D4ED8", Icon: CalendarOff, onClick: () => { setTab("types"); setTypeCatFilter("ALL"); } },
          { label: "Active Leave Policies", value: counts.activePolicies, bg: "#DCFCE7", color: "#15803D", Icon: ShieldCheck, onClick: () => { setTab("policies"); setPolStatus("Active"); } },
          { label: "Paid Leave Types", value: counts.paidTypes, bg: "#DBEAFE", color: "#1E40AF", Icon: Wallet, onClick: () => { setTab("types"); setTypeCatFilter("Paid Leave"); } },
          { label: "Unpaid Leave Types", value: counts.unpaidTypes, bg: "#FEF3C7", color: "#B45309", Icon: FileCheck2, onClick: () => { setTab("types"); setTypeCatFilter("Unpaid Leave"); } },
        ].map((k) => (
          <button key={k.label} type="button" onClick={k.onClick} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left", height: "100%" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><k.Icon size={19} /></div>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[["types", `Leave Types (${leaveTypes.length})`], ["policies", `Leave Policies (${policies.length})`]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setTab(id)} style={{ padding: "9px 16px", fontSize: 13.5, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{lbl}</button>
        ))}
      </div>

      {/* LEAVE TYPES TAB */}
      {tab === "types" && (
        <>
          <div className="lp-filter-card" style={cardStyle}>
            <div className="lp-filter-grid">
              <div><label style={labelStyle}>Search</label><Input value={typeSearch} onChange={(e) => { setTypeSearch(e.target.value); setTypePage(1); }} placeholder="Leave name or code..." /></div>
              <div><label style={labelStyle}>Leave Category</label><Select value={typeCatFilter} onChange={(e) => setTypeCatFilter(e.target.value)}><option value="ALL">All Categories</option><option>Paid Leave</option><option>Unpaid Leave</option></Select></div>
              <div><label style={labelStyle}>Status</label><Select value={typeStatusFilter} onChange={(e) => setTypeStatusFilter(e.target.value)}><option value="ALL">All Statuses</option><option>Active</option><option>Inactive</option></Select></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
              <Button variant="secondary" onClick={() => { setTypeSearch(""); setTypeCatFilter("ALL"); setTypeStatusFilter("ALL"); setTypePage(1); }}><RotateCcw size={13} /> Reset Filters</Button>
            </div>
          </div>

          <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={theadRowStyle}>
                  <th style={thStyle}>Sr. No.</th><th style={thStyle}>Leave Code</th><th style={thStyle}>Leave Name</th><th style={thStyle}>Leave Category</th><th style={thStyle}>Half Day Allowed</th><th style={thStyle}>Document Required</th><th style={thStyle}>Status</th><th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedTypes.length === 0 ? (
                  <tr><td colSpan={8} style={emptyTdStyle}>No leave types added yet. Click <strong>Add Leave Type</strong> to create one.</td></tr>
                ) : pagedTypes.map((t, i) => (
                  <tr key={t.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={tdStyle}>{(safeTypePage - 1) * typePageSize + i + 1}</td>
                    <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{t.code}</td>
                    <td style={{ ...tdStyle, fontWeight: 600 }}><span style={{ display: "inline-block", width: 9, height: 9, borderRadius: 99, background: t.color, marginRight: 7 }} />{t.name}</td>
                    <td style={tdStyle}>{t.category}</td>
                    <td style={tdStyle}>{t.allowHalfDay ? "Yes" : "No"}</td>
                    <td style={tdStyle}>{t.requireDoc ? `After ${t.docAfterDays} day(s)` : "No"}</td>
                    <td style={tdStyle}><StatusPill status={t.status} /></td>
                    <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button type="button" title="View" style={iconBtnStyle} onClick={() => setTypeDrawer({ open: true, mode: "view", form: { ...t } })}><Eye size={13} /></button>
                        <button type="button" title="Edit" style={iconBtnStyle} onClick={() => { setFormError(""); setTypeDrawer({ open: true, mode: "edit", form: { ...t } }); }}><Pencil size={13} /></button>
                        <button type="button" title={t.status === "Active" ? "Deactivate" : "Activate"} style={iconBtnStyle} onClick={() => setToggleConfirm({ entity: "type", item: t })}><Power size={13} color={t.status === "Active" ? "#DC2626" : "#15803D"} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredTypes.length > 0 && (
              <div style={{ padding: "12px 16px" }}>
                <Pagination page={safeTypePage} totalPages={typeTotalPages} totalItems={filteredTypes.length} pageSize={typePageSize} onPageChange={setTypePage} onPageSizeChange={(n) => { setTypePageSize(n); setTypePage(1); }} />
              </div>
            )}
          </div>
        </>
      )}

      {/* LEAVE POLICIES TAB */}
      {tab === "policies" && (
        <>
          <div className="lp-filter-card" style={cardStyle}>
            <div className="lp-filter-grid">
              <div><label style={labelStyle}>Academic Year</label><Select value={polYear} onChange={(e) => setPolYear(e.target.value)}><option value="ALL">All Years</option><option value="2026-2027">2026-2027</option><option value="2025-2026">2025-2026</option></Select></div>
              <div><label style={labelStyle}>Department</label><Select value={polDept} onChange={(e) => setPolDept(e.target.value)}><option value="ALL">All</option>{MOCK_DEPARTMENTS.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}</Select></div>
              <div><label style={labelStyle}>Designation</label><Select value={polDesig} onChange={(e) => setPolDesig(e.target.value)}><option value="ALL">All</option>{MOCK_DESIGNATIONS.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}</Select></div>
              <div><label style={labelStyle}>Staff Type</label><Select value={polStaffType} onChange={(e) => setPolStaffType(e.target.value)}><option value="ALL">All</option><option value="Teaching">Teaching</option><option value="Non-Teaching">Non-Teaching</option></Select></div>
              <div><label style={labelStyle}>Employment Type</label><Select value={polEmpType} onChange={(e) => setPolEmpType(e.target.value)}><option value="ALL">All</option>{EMP_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></div>
              <div><label style={labelStyle}>Leave Type</label><Select value={polLeaveType} onChange={(e) => setPolLeaveType(e.target.value)}><option value="ALL">All</option>{leaveTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
              <div><label style={labelStyle}>Status</label><Select value={polStatus} onChange={(e) => setPolStatus(e.target.value)}><option value="ALL">All</option><option>Active</option><option>Inactive</option></Select></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
              <Button variant="secondary" onClick={() => { setPolYear("ALL"); setPolDept("ALL"); setPolDesig("ALL"); setPolStaffType("ALL"); setPolEmpType("ALL"); setPolLeaveType("ALL"); setPolStatus("ALL"); }}><RotateCcw size={13} /> Reset Filters</Button>
            </div>
          </div>

          <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={theadRowStyle}>
                  <th style={thStyle}>Policy Name</th><th style={thStyle}>Leave Type</th><th style={thStyle}>Applicable Staff</th><th style={thStyle}>Annual Allocation</th><th style={thStyle}>Frequency</th><th style={thStyle}>Carry Forward</th><th style={thStyle}>Approval Authority</th><th style={thStyle}>Status</th><th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPolicies.length === 0 ? (
                  <tr><td colSpan={9} style={emptyTdStyle}>No leave policies configured yet. Click <strong>Create Leave Policy</strong> to add one.</td></tr>
                ) : filteredPolicies.map((p) => (
                  <tr key={p.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ ...tdStyle, fontWeight: 600, color: "#0F172A" }}>{p.name}</td>
                    <td style={tdStyle}>{getTypeName(p.leaveTypeId)}</td>
                    <td style={tdStyle}>{p.eligibilityScope}</td>
                    <td style={tdStyle}>{p.totalPerYear} days</td>
                    <td style={tdStyle}>{p.frequency}</td>
                    <td style={tdStyle}>{p.allowCarryForward ? `Up to ${p.maxCarryForward}` : "No"}</td>
                    <td style={tdStyle}>{p.approvalLevels.join(" → ")}</td>
                    <td style={tdStyle}><StatusPill status={p.status} /></td>
                    <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button type="button" title="View" style={iconBtnStyle} onClick={() => setViewPolicy(p)}><Eye size={13} /></button>
                        <button type="button" title="Edit" style={iconBtnStyle} onClick={() => openEditPolicy(p)}><Pencil size={13} /></button>
                        <button type="button" title="Duplicate" style={iconBtnStyle} onClick={() => duplicatePolicy(p)}><Copy size={13} /></button>
                        <button type="button" title={p.status === "Active" ? "Deactivate" : "Activate"} style={iconBtnStyle} onClick={() => setToggleConfirm({ entity: "policy", item: p })}><Power size={13} color={p.status === "Active" ? "#DC2626" : "#15803D"} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Leave Type Drawer */}
      <SideDrawer
        open={typeDrawer.open}
        onClose={() => setTypeDrawer({ open: false, mode: "add", form: EMPTY_TYPE })}
        title={typeDrawer.mode === "view" ? "Leave Type Details" : typeDrawer.mode === "edit" ? "Edit Leave Type" : "Add Leave Type"}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {formError && typeDrawer.mode !== "view" && <div style={errorBoxStyle}>{formError}</div>}
          <div><label style={labelStyle}>Leave Name <Req /></label><Input disabled={typeDrawer.mode === "view"} value={typeDrawer.form.name} onChange={(e) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, name: e.target.value } }))} placeholder="e.g. Casual Leave" /></div>
          <div><label style={labelStyle}>Leave Code <Req /></label><Input disabled={typeDrawer.mode === "view"} value={typeDrawer.form.code} onChange={(e) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, code: e.target.value } }))} placeholder="e.g. CL" /></div>
          <div><label style={labelStyle}>Leave Category <Req /></label><Select disabled={typeDrawer.mode === "view"} value={typeDrawer.form.category} onChange={(e) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, category: e.target.value } }))}><option>Paid Leave</option><option>Unpaid Leave</option></Select></div>
          <div><label style={labelStyle}>Description</label><Textarea rows={2} disabled={typeDrawer.mode === "view"} value={typeDrawer.form.description} onChange={(e) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, description: e.target.value } }))} /></div>
          <div><label style={labelStyle}>Display Colour</label><input type="color" disabled={typeDrawer.mode === "view"} value={typeDrawer.form.color} onChange={(e) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, color: e.target.value } }))} style={{ width: 64, height: 34, border: "1px solid var(--border)", borderRadius: 6, padding: 2 }} /></div>
          <ToggleRow label="Allow Half Day" disabled={typeDrawer.mode === "view"} checked={typeDrawer.form.allowHalfDay} onChange={(v) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, allowHalfDay: v } }))} />
          <ToggleRow label="Require Supporting Document" disabled={typeDrawer.mode === "view"} checked={typeDrawer.form.requireDoc} onChange={(v) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, requireDoc: v } }))} />
          {typeDrawer.form.requireDoc && (
            <div><label style={labelStyle}>Document Required After ___ Days</label><Input type="number" min={0} disabled={typeDrawer.mode === "view"} value={typeDrawer.form.docAfterDays} onChange={(e) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, docAfterDays: Number(e.target.value) } }))} /></div>
          )}
          <ToggleRow label="Require Leave Reason" disabled={typeDrawer.mode === "view"} checked={typeDrawer.form.requireReason} onChange={(v) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, requireReason: v } }))} />
          <div><label style={labelStyle}>Status</label><Select disabled={typeDrawer.mode === "view"} value={typeDrawer.form.status} onChange={(e) => setTypeDrawer((s) => ({ ...s, form: { ...s.form, status: e.target.value } }))}><option>Active</option><option>Inactive</option></Select></div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
            <Button variant="secondary" onClick={() => setTypeDrawer({ open: false, mode: "add", form: EMPTY_TYPE })}>{typeDrawer.mode === "view" ? "Close" : "Cancel"}</Button>
            {typeDrawer.mode !== "view" && <Button variant="primary" onClick={saveType}>Save Leave Type</Button>}
          </div>
        </div>
      </SideDrawer>

      <PolicyViewDrawer policy={viewPolicy} getTypeName={getTypeName} onClose={() => setViewPolicy(null)} onEdit={openEditPolicy} />

      <ConfirmModal
        open={Boolean(toggleConfirm)}
        title={toggleConfirm?.item?.status === "Active" ? "Deactivate Record" : "Activate Record"}
        message={toggleConfirm ? `Are you sure you want to ${toggleConfirm.item.status === "Active" ? "deactivate" : "activate"} "${toggleConfirm.item.name}"?` : ""}
        confirmLabel={toggleConfirm?.item?.status === "Active" ? "Deactivate" : "Activate"}
        onConfirm={handleConfirmToggle}
        onCancel={() => setToggleConfirm(null)}
      />

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function PolicyViewDrawer({ policy, getTypeName, onClose, onEdit }) {
  return (
    <SideDrawer open={Boolean(policy)} onClose={onClose} title={policy ? `Policy: ${policy.name || "Preview"}` : "Policy Details"}>
      {policy && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 12.5 }}>
          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div><strong>Leave Type:</strong> {getTypeName(policy.leaveTypeId)}</div>
            <div><strong>Year Type:</strong> {policy.yearType}</div>
            <div><strong>Effective From:</strong> {policy.effectiveFrom || "—"}</div>
            <div><strong>Status:</strong> {policy.status}</div>
            <div><strong>Applicable Staff:</strong> {policy.eligibilityScope}</div>
            <div><strong>Allocation:</strong> {policy.totalPerYear} / {policy.frequency}</div>
            <div><strong>Carry Forward:</strong> {policy.allowCarryForward ? `Yes (max ${policy.maxCarryForward})` : "No"}</div>
            <div><strong>Encashment:</strong> {policy.allowEncashment ? `Yes (max ${policy.maxEncashable})` : "No"}</div>
            <div style={{ gridColumn: "1 / -1" }}><strong>Holidays / Sandwich:</strong> Weekly: {policy.includeWeeklyHolidays ? "Yes" : "No"} · Public: {policy.includePublicHolidays ? "Yes" : "No"} · Sandwich: {policy.sandwichPolicy ? "Yes" : "No"}</div>
            <div style={{ gridColumn: "1 / -1" }}><strong>Approval Hierarchy:</strong> {(policy.approvalLevels || []).join(" → ")}</div>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button variant="secondary" onClick={onClose}>Close</Button>
            {policy.id && <Button variant="primary" onClick={() => onEdit(policy)}><CheckCircle2 size={13} /> Edit Policy</Button>}
          </div>
        </div>
      )}
    </SideDrawer>
  );
}

function ToggleRow({ label, helper, checked, onChange, disabled = false }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 2, padding: "9px 12px", borderRadius: 9, border: "1px solid var(--border)", background: "#F8FAFC", cursor: disabled ? "not-allowed" : "pointer" }}>
      <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 13, fontWeight: 500, color: "#0F172A" }}>
        <span>{label}</span>
        <input type="checkbox" disabled={disabled} checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} style={{ width: 16, height: 16, accentColor: "#2563EB" }} />
      </span>
      {helper && <span style={{ fontSize: 11, color: "#64748B" }}>{helper}</span>}
    </label>
  );
}

function StatusPill({ status }) {
  const active = status === "Active";
  return <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: active ? "#DCFCE7" : "#F1F5F9", color: active ? "#15803D" : "#475569", whiteSpace: "nowrap" }}>{status}</span>;
}

function Req() {
  return <span style={{ color: "#DC2626" }}>*</span>;
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D" };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const theadRowStyle = { background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const emptyTdStyle = { padding: 40, textAlign: "center", color: "var(--muted)", fontSize: 13 };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const errorBoxStyle = { background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 8, padding: "8px 10px", fontSize: 12.5 };
const chipStyle = (active) => ({ padding: "5px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600, border: active ? "1.5px solid #2563EB" : "1px solid var(--border)", background: active ? "#EFF6FF" : "#fff", color: active ? "#1D4ED8" : "#334155", cursor: "pointer" });
