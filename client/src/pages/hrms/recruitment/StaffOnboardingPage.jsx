import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Play,
  Plus,
  RotateCcw,
  Search,
  Upload,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import {
  MOCK_CANDIDATES,
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_ONBOARDING,
} from "../../../data/hrmsMockData.js";

const TABS = [
  { id: "pending", label: "Pending Onboarding" },
  { id: "progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
  { id: "declined", label: "Joining Declined" },
];

const STEPS = [
  { id: 1, title: "Candidate" },
  { id: 2, title: "Employment" },
  { id: 3, title: "Documents" },
  { id: 4, title: "Salary" },
  { id: 5, title: "Bank" },
  { id: 6, title: "Checklist" },
  { id: 7, title: "Review" },
];

const DOC_TYPES = [
  "Identity Proof",
  "Address Proof",
  "PAN Card",
  "Educational Certificates",
  "Experience Certificates",
  "Relieving Letter",
  "Passport-size Photograph",
  "Bank Proof",
  "Other Supporting Documents",
];

const CHECKLIST_ITEMS = [
  "Joining Letter Received",
  "Appointment Letter Issued",
  "Documents Verified",
  "Employee ID Assigned",
  "Department Assigned",
  "Salary Structure Assigned",
  "Attendance Setup",
  "Leave Policy Assigned",
  "Staff Portal Account Created",
  "ID Card Issued",
];

function badgeStyle(status) {
  if (status === "Completed" || status === "Ready to Join" || status === "Verified") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "In Progress") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (status === "Documents Pending" || status === "Pending") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (status === "Joining Declined" || status === "Rejected") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function maskAcct(v) {
  const s = String(v || "").trim();
  if (!s) return "—";
  if (s.length <= 4) return "****";
  return `${"*".repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

export default function StaffOnboardingPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void academicYears; void user; void permissions;

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const branchLabel = activeBranch?.name || "Main Campus";
  const yearLabel = activeYear?.label || "2026-2027";

  const [mode, setMode] = useState("list"); // list | wizard
  const [step, setStep] = useState(1);
  const [activeTab, setActiveTab] = useState("pending");
  const [records, setRecords] = useState(() => MOCK_ONBOARDING);

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Wizard state (temporary React state only)
  const [wiz, setWiz] = useState({
    applicationId: "",
    name: "",
    dob: "",
    gender: "Female",
    mobile: "",
    email: "",
    address: "",
    employeeId: "EMP-2027-AUTO",
    joiningDate: "2027-04-01",
    branch: branchLabel,
    department: "",
    designation: "",
    staffType: "Teaching",
    employmentType: "Permanent",
    reportingManager: "Principal",
    probation: "6 Months",
    shift: "Morning",
    empStatus: "Active",
    structure: "",
    basic: "",
    allowances: "",
    deductions: "",
    gross: "",
    pfApplicable: false,
    esicApplicable: false,
    ptApplicable: true,
    tdsApplicable: false,
    salaryEffectiveDate: "2027-04-01",
    acctHolder: "",
    bankName: "",
    bankBranch: "",
    acctNo: "",
    confirmAcctNo: "",
    ifsc: "",
    acctType: "Savings",
  });
  const [docs, setDocs] = useState(() =>
    DOC_TYPES.map((name) => ({ name, fileName: "", status: "Pending", verifiedBy: "" }))
  );
  const [checklist, setChecklist] = useState(() =>
    Object.fromEntries(CHECKLIST_ITEMS.map((item) => [item, "Pending"]))
  );
  const [confirmed, setConfirmed] = useState(false);

  // Decline modal
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineForm, setDeclineForm] = useState({ date: "2026-12-31", reason: "", remarks: "" });
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);
  const candOptions = useMemo(() => MOCK_CANDIDATES.map((c) => ({ value: c.applicationId, label: `${c.name} (${c.applicationId})` })), []);

  const prefillFromCandidate = (appId) => {
    const c = MOCK_CANDIDATES.find((x) => x.applicationId === appId);
    const ob = records.find((x) => x.applicationId === appId);
    setWiz((w) => ({
      ...w,
      applicationId: appId,
      name: c?.name || ob?.name || w.name,
      mobile: c?.mobile || ob?.mobile || w.mobile,
      email: c?.email || ob?.email || w.email,
      address: c ? `${c.address}, ${c.city} ${c.pin}` : ob?.address || w.address,
      department: c?.department || ob?.department || w.department,
      designation: c?.designation || ob?.designation || w.designation,
      staffType: c?.staffType || ob?.staffType || w.staffType,
      joiningDate: c?.joiningDate || ob?.expectedJoiningDate || w.joiningDate,
      acctHolder: c?.name || ob?.name || w.acctHolder,
    }));
  };

  useEffect(() => {
    const cParam = searchParams.get("candidate");
    if (cParam) {
      prefillFromCandidate(cParam);
      setStep(1);
      setMode("wizard");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const checklistPct = useMemo(() => {
    const vals = Object.values(checklist);
    const done = vals.filter((v) => v === "Completed" || v === "Not Applicable").length;
    return Math.round((done / vals.length) * 100);
  }, [checklist]);

  const kpis = useMemo(() => ({
    selected: records.length,
    pending: records.filter((r) => r.status === "Pending").length,
    progress: records.filter((r) => r.status === "In Progress" || r.status === "Documents Pending").length,
    completed: records.filter((r) => r.status === "Completed").length,
  }), [records]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (activeTab === "pending" && r.status !== "Pending") return false;
      if (activeTab === "progress" && r.status !== "In Progress" && r.status !== "Documents Pending" && r.status !== "Ready to Join") return false;
      if (activeTab === "completed" && r.status !== "Completed") return false;
      if (activeTab === "declined" && r.status !== "Joining Declined") return false;
      if (deptFilter && r.department !== deptFilter) return false;
      if (desigFilter && r.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && r.staffType !== staffTypeFilter) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (q && !`${r.name} ${r.applicationId} ${r.employeeId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, activeTab, deptFilter, desigFilter, staffTypeFilter, statusFilter, search]);

  const resetFilters = () => {
    setSearch("");
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setStatusFilter("ALL");
  };

  const openWizardFor = (rec = null) => {
    if (rec) prefillFromCandidate(rec.applicationId);
    setStep(1);
    setConfirmed(false);
    setMode("wizard");
  };

  const confirmDecline = () => {
    if (!declineTarget) return;
    setRecords((prev) =>
      prev.map((r) =>
        r.id === declineTarget.id
          ? { ...r, status: "Joining Declined", declineDate: declineForm.date, declineReason: declineForm.reason }
          : r
      )
    );
    setDeclineTarget(null);
    setDeclineForm({ date: "2026-12-31", reason: "", remarks: "" });
    setToast({ type: "success", message: "Candidate marked as Joining Declined (UI session only)." });
  };

  // Dedicated 7-Step Horizontal Stepper Wizard
  if (mode === "wizard") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>Staff Onboarding Wizard</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>UI preview only — no account creation, server upload, or employee activation.</p>
          </div>
          <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back to Onboarding</Button>
        </div>

        {/* Horizontal Stepper */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {STEPS.map((st) => {
              const isActive = step === st.id;
              const isDone = step > st.id;
              return (
                <button key={st.id} type="button" onClick={() => setStep(st.id)} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 11px", borderRadius: 999, border: isActive ? "1.5px solid #1D4ED8" : "1px solid var(--border)", background: isActive ? "#EFF6FF" : isDone ? "#ECFDF5" : "#fff", color: isActive ? "#1D4ED8" : isDone ? "#047857" : "#475569", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", background: isActive ? "#1D4ED8" : isDone ? "#059669" : "#E2E8F0", color: isActive || isDone ? "#fff" : "#475569", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>
                    {isDone ? <Check size={11} /> : st.id}
                  </span>
                  {st.title}
                </button>
              );
            })}
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8" }}>Checklist: {checklistPct}%</span>
        </div>

        {/* Active Step Card */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700, color: "#0F274A" }}>Step {step}: {STEPS[step - 1].title} Details</h3>

          {step === 1 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
              <div style={{ gridColumn: "span 2" }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Selected Candidate</label>
                <SearchableSelect options={candOptions} value={wiz.applicationId} onChange={prefillFromCandidate} placeholder="Select candidate..." />
              </div>
              <div><label style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Application ID</label><Input value={wiz.applicationId} readOnly /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Full Name</label><Input value={wiz.name} onChange={(e) => setWiz((w) => ({ ...w, name: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Date of Birth</label><Input type="date" value={wiz.dob} onChange={(e) => setWiz((w) => ({ ...w, dob: e.target.value }))} /></div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Gender</label>
                <select value={wiz.gender} onChange={(e) => setWiz((w) => ({ ...w, gender: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Mobile Number</label><Input value={wiz.mobile} onChange={(e) => setWiz((w) => ({ ...w, mobile: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Email Address</label><Input type="email" value={wiz.email} onChange={(e) => setWiz((w) => ({ ...w, email: e.target.value }))} /></div>
              <div style={{ gridColumn: "span 2" }}><label style={{ fontSize: 12, fontWeight: 600 }}>Address</label><Input value={wiz.address} onChange={(e) => setWiz((w) => ({ ...w, address: e.target.value }))} /></div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Employee ID (Placeholder)</label><Input value={wiz.employeeId} readOnly /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Date of Joining</label><Input type="date" value={wiz.joiningDate} onChange={(e) => setWiz((w) => ({ ...w, joiningDate: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Branch</label><Input value={wiz.branch} onChange={(e) => setWiz((w) => ({ ...w, branch: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Department</label><SearchableSelect options={deptOptions} value={wiz.department} onChange={(v) => setWiz((w) => ({ ...w, department: v }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Designation</label><SearchableSelect options={desigOptions} value={wiz.designation} onChange={(v) => setWiz((w) => ({ ...w, designation: v }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Reporting Manager</label><Input value={wiz.reportingManager} onChange={(e) => setWiz((w) => ({ ...w, reportingManager: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Probation Period</label><Input value={wiz.probation} onChange={(e) => setWiz((w) => ({ ...w, probation: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Working Shift</label><Input value={wiz.shift} onChange={(e) => setWiz((w) => ({ ...w, shift: e.target.value }))} /></div>
            </div>
          )}

          {step === 3 && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "9px 10px" }}>Document Name</th>
                    <th style={{ padding: "9px 10px" }}>Uploaded File</th>
                    <th style={{ padding: "9px 10px" }}>Verification Status</th>
                    <th style={{ padding: "9px 10px" }}>Verified By</th>
                    <th style={{ padding: "9px 10px", textAlign: "right" }}>Upload</th>
                  </tr>
                </thead>
                <tbody>
                  {docs.map((d, idx) => (
                    <tr key={d.name} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "9px 10px", fontWeight: 600 }}>{d.name}</td>
                      <td style={{ padding: "9px 10px", color: d.fileName ? "#1D4ED8" : "#94A3B8" }}>{d.fileName || "No file"}</td>
                      <td style={{ padding: "9px 10px" }}>
                        <select value={d.status} onChange={(e) => setDocs((prev) => prev.map((x, i) => (i === idx ? { ...x, status: e.target.value, verifiedBy: e.target.value === "Verified" ? "HR Admin" : "" } : x)))} style={{ height: 32, borderRadius: 6, border: "1px solid var(--border)", padding: "0 8px", fontSize: 12 }}>
                          {["Pending", "Verified", "Rejected", "Not Applicable"].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: "9px 10px" }}>{d.verifiedBy || "—"}</td>
                      <td style={{ padding: "9px 10px", textAlign: "right" }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", borderRadius: 6, border: "1px solid var(--border)", cursor: "pointer", fontSize: 11.5, fontWeight: 600 }}>
                          <Upload size={12} /> Select
                          <input type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setDocs((prev) => prev.map((x, i) => (i === idx ? { ...x, fileName: f.name } : x))); }} />
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {step === 4 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Salary Structure</label><Input value={wiz.structure} onChange={(e) => setWiz((w) => ({ ...w, structure: e.target.value }))} placeholder="Select / enter label" /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Basic Salary (₹)</label><Input type="number" value={wiz.basic} onChange={(e) => setWiz((w) => ({ ...w, basic: e.target.value }))} placeholder="0" /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Allowances (₹)</label><Input type="number" value={wiz.allowances} onChange={(e) => setWiz((w) => ({ ...w, allowances: e.target.value }))} placeholder="0" /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Deductions (₹)</label><Input type="number" value={wiz.deductions} onChange={(e) => setWiz((w) => ({ ...w, deductions: e.target.value }))} placeholder="0" /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Gross Salary (₹)</label><Input type="number" value={wiz.gross} onChange={(e) => setWiz((w) => ({ ...w, gross: e.target.value }))} placeholder="0" /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Effective Date</label><Input type="date" value={wiz.salaryEffectiveDate} onChange={(e) => setWiz((w) => ({ ...w, salaryEffectiveDate: e.target.value }))} /></div>
              <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 16, paddingTop: 6, fontSize: 13 }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={wiz.pfApplicable} onChange={(e) => setWiz((w) => ({ ...w, pfApplicable: e.target.checked }))} /> PF Applicable</label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={wiz.esicApplicable} onChange={(e) => setWiz((w) => ({ ...w, esicApplicable: e.target.checked }))} /> ESIC Applicable</label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={wiz.ptApplicable} onChange={(e) => setWiz((w) => ({ ...w, ptApplicable: e.target.checked }))} /> Professional Tax Applicable</label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={wiz.tdsApplicable} onChange={(e) => setWiz((w) => ({ ...w, tdsApplicable: e.target.checked }))} /> TDS Applicable</label>
              </div>
            </div>
          )}

          {step === 5 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Account Holder Name</label><Input value={wiz.acctHolder} onChange={(e) => setWiz((w) => ({ ...w, acctHolder: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Bank Name</label><Input value={wiz.bankName} onChange={(e) => setWiz((w) => ({ ...w, bankName: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Branch Name</label><Input value={wiz.bankBranch} onChange={(e) => setWiz((w) => ({ ...w, bankBranch: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Account Number</label><Input value={wiz.acctNo} onChange={(e) => setWiz((w) => ({ ...w, acctNo: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Confirm Account Number</label><Input value={wiz.confirmAcctNo} onChange={(e) => setWiz((w) => ({ ...w, confirmAcctNo: e.target.value }))} /></div>
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>IFSC Code</label><Input value={wiz.ifsc} onChange={(e) => setWiz((w) => ({ ...w, ifsc: e.target.value }))} /></div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Account Type</label>
                <select value={wiz.acctType} onChange={(e) => setWiz((w) => ({ ...w, acctType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                  <option value="Savings">Savings</option>
                  <option value="Salary">Salary</option>
                  <option value="Current">Current</option>
                </select>
              </div>
            </div>
          )}

          {step === 6 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ marginBottom: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, marginBottom: 4 }}>
                  <strong>Joining Checklist Progress</strong>
                  <strong style={{ color: "#1D4ED8" }}>{checklistPct}%</strong>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: "#E2E8F0", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${checklistPct}%`, background: "#1D4ED8" }} />
                </div>
              </div>
              {CHECKLIST_ITEMS.map((item) => (
                <div key={item} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "8px 12px", background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13 }}>
                  <span>{item}</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    {["Completed", "Pending", "Not Applicable"].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setChecklist((c) => ({ ...c, [item]: opt }))}
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 600,
                          border: checklist[item] === opt ? "1px solid #1D4ED8" : "1px solid var(--border)",
                          background: checklist[item] === opt ? "#EFF6FF" : "#fff",
                          color: checklist[item] === opt ? "#1D4ED8" : "#475569",
                          cursor: "pointer",
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {step === 7 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
                <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Candidate:</strong> {wiz.name || "—"} ({wiz.applicationId || "—"})</div>
                <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Employment:</strong> {wiz.department || "—"} · {wiz.designation || "—"}</div>
                <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Documents Verified:</strong> {docs.filter((d) => d.status === "Verified").length}/{docs.length}</div>
                <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Bank (Masked):</strong> {wiz.bankName || "—"} · {maskAcct(wiz.acctNo)}</div>
                <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Checklist Progress:</strong> {checklistPct}%</div>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 8, padding: 12, background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, cursor: "pointer", fontWeight: 500 }}>
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                I confirm that the employee details and joining formalities have been reviewed.
              </label>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div style={{ position: "sticky", bottom: 0, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
          <Button variant="secondary" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}><ArrowLeft size={14} /> Previous</Button>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={() => setToast({ type: "success", message: "Onboarding draft saved in temporary UI state." })}>Save Draft</Button>
            {step < 7 ? (
              <Button onClick={() => setStep((s) => Math.min(7, s + 1))}>Next <ArrowRight size={14} /></Button>
            ) : (
              <Button disabled title="Final onboarding & Staff Directory creation requires backend integration">Complete Onboarding</Button>
            )}
          </div>
        </div>

        {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      </div>
    );
  }

  return (
    <div className="sob-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .sob-page .sob-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .sob-page .sob-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .sob-page .sob-filter-card input, .sob-page .sob-filter-card select { height: 38px; box-sizing: border-box; }
        .sob-page .sob-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .sob-page .sob-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .sob-page .sob-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .sob-page .sob-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Staff Onboarding</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — reuses Add Staff / Staff Directory structure.</span>
          </div>
        </div>
        <Button onClick={() => openWizardFor(null)}><Plus size={15} /> Start Onboarding</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="sob-kpi-grid">
        {[
          { label: "Selected Candidates", value: kpis.selected, icon: Users, bg: "#EFF6FF", color: "#1D4ED8", tab: "pending" },
          { label: "Pending Onboarding", value: kpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C", tab: "pending" },
          { label: "Onboarding in Progress", value: kpis.progress, icon: UserPlus, bg: "#EEF2FF", color: "#4338CA", tab: "progress" },
          { label: "Successfully Onboarded", value: kpis.completed, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", tab: "completed" },
        ].map(({ label, value, icon: Icon, bg, color, tab }) => (
          <div key={label} className="sob-kpi-card" onClick={() => setActiveTab(tab)} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, borderBottom: "1px solid var(--border)" }}>
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button key={t.id} type="button" onClick={() => setActiveTab(t.id)} style={{ background: active ? "#EFF6FF" : "transparent", color: active ? "#1D4ED8" : "#475569", border: "none", borderBottom: active ? "2px solid #1D4ED8" : "2px solid transparent", padding: "9px 14px", fontSize: 13.5, fontWeight: active ? 700 : 500, cursor: "pointer", borderRadius: "8px 8px 0 0" }}>
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="sob-filter-card" style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="sob-filter-grid">
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Candidate</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search candidate name or application ID..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={setDeptFilter} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Designation</label><SearchableSelect options={[{ value: "", label: "All Designations" }, ...desigOptions]} value={desigFilter} onChange={setDesigFilter} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label><SearchableSelect options={[{ value: "ALL", label: "All Staff" }, { value: "Teaching", label: "Teaching" }, { value: "Non-Teaching", label: "Non-Teaching" }]} value={staffTypeFilter} onChange={(v) => setStaffTypeFilter(v || "ALL")} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label><SearchableSelect options={[{ value: "ALL", label: "All Statuses" }, ...["Pending", "In Progress", "Documents Pending", "Ready to Join", "Completed", "Joining Declined"].map((s) => ({ value: s, label: s }))]} value={statusFilter} onChange={(v) => setStatusFilter(v || "ALL")} /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={14} /> Reset Filters</Button>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          {activeTab === "completed" ? (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Employee ID</th>
                  <th style={{ padding: "11px 10px" }}>Employee Name</th>
                  <th style={{ padding: "11px 10px" }}>Department</th>
                  <th style={{ padding: "11px 10px" }}>Designation</th>
                  <th style={{ padding: "11px 10px" }}>Joining Date</th>
                  <th style={{ padding: "11px 10px" }}>Completed By</th>
                  <th style={{ padding: "11px 10px" }}>Completion Date</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No completed onboarding records.</td></tr>
                ) : (
                  filteredRows.map((r) => (
                    <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600, color: "#1D4ED8" }}>{r.employeeId}</td>
                      <td style={{ padding: "10px 10px", fontWeight: 600 }}>{r.name}</td>
                      <td style={{ padding: "10px 10px", color: "#475569" }}>{r.department}</td>
                      <td style={{ padding: "10px 10px", color: "#475569" }}>{r.designation}</td>
                      <td style={{ padding: "10px 10px" }}>{r.expectedJoiningDate}</td>
                      <td style={{ padding: "10px 10px" }}>{r.completedBy || "—"}</td>
                      <td style={{ padding: "10px 10px" }}>{r.completionDate || "—"}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right" }}>
                        <Button variant="secondary" onClick={() => navigate("/workspace/hrms/staff")} style={{ padding: "4px 10px", fontSize: 12 }}><UserCheck size={13} /> View Staff Profile</Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Candidate</th>
                  <th style={{ padding: "11px 10px" }}>App ID</th>
                  <th style={{ padding: "11px 10px" }}>Department</th>
                  <th style={{ padding: "11px 10px" }}>Designation</th>
                  <th style={{ padding: "11px 10px" }}>Selection Date</th>
                  <th style={{ padding: "11px 10px" }}>Expected Joining</th>
                  <th style={{ padding: "11px 10px" }}>Progress</th>
                  <th style={{ padding: "11px 10px" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr><td colSpan={9} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No onboarding records match the selected filters.</td></tr>
                ) : (
                  filteredRows.map((r) => {
                    const b = badgeStyle(r.status);
                    return (
                      <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 30, height: 30, borderRadius: "50%", background: r.avatarBg, color: r.avatarColor, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{r.initials}</div>
                            <span style={{ fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>{r.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "10px 10px", fontWeight: 600, color: "#1D4ED8", whiteSpace: "nowrap" }}>{r.applicationId}</td>
                        <td style={{ padding: "10px 10px", color: "#475569" }}>{r.department}</td>
                        <td style={{ padding: "10px 10px", color: "#475569" }}>{r.designation}</td>
                        <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{r.selectionDate}</td>
                        <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{r.expectedJoiningDate}</td>
                        <td style={{ padding: "10px 10px", minWidth: 100 }}>
                          <div style={{ fontSize: 11, fontWeight: 600, color: "#1D4ED8", marginBottom: 2 }}>{r.progress}%</div>
                          <div style={{ height: 5, borderRadius: 999, background: "#E2E8F0", overflow: "hidden" }}><div style={{ height: "100%", width: `${r.progress}%`, background: "#1D4ED8" }} /></div>
                        </td>
                        <td style={{ padding: "10px 10px" }}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: b.bg, color: b.color, border: `1px solid ${b.border}`, whiteSpace: "nowrap" }}>{r.status}</span></td>
                        <td style={{ padding: "10px 12px" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                            {r.status !== "Joining Declined" && (
                              <>
                                <Button variant="secondary" onClick={() => openWizardFor(r)} style={{ padding: "4px 10px", fontSize: 11.5 }}><Play size={12} /> {r.status === "Pending" ? "Start" : "Continue"}</Button>
                                <button type="button" title="Mark Joining Declined" onClick={() => setDeclineTarget(r)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 7px", cursor: "pointer", color: "#DC2626" }}><UserX size={13} /></button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Future Module Connectivity:</strong>
        {["Vacancy Management", "Candidate Applications", "Interview & Selection", "Add Staff (Direct)", "Staff Directory", "Salary Structure", "Statutory Deductions", "Staff Attendance", "Leave Management"].map((m) => (
          <span key={m} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{m}</span>
        ))}
      </div>

      {/* Joining Declined Modal */}
      {declineTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 440, overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#B91C1C" }}>Mark Joining Declined</h3>
              <button type="button" onClick={() => setDeclineTarget(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
              <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: 10 }}>
                <div><strong>Candidate:</strong> {declineTarget.name}</div>
                <div><strong>Position:</strong> {declineTarget.designation} ({declineTarget.department})</div>
                <div><strong>Expected Joining:</strong> {declineTarget.expectedJoiningDate}</div>
              </div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Decline Date</label><Input type="date" value={declineForm.date} onChange={(e) => setDeclineForm((f) => ({ ...f, date: e.target.value }))} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Reason</label><Input value={declineForm.reason} onChange={(e) => setDeclineForm((f) => ({ ...f, reason: e.target.value }))} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Additional Remarks</label><Textarea rows={2} value={declineForm.remarks} onChange={(e) => setDeclineForm((f) => ({ ...f, remarks: e.target.value }))} /></div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setDeclineTarget(null)}>Cancel</Button>
              <Button onClick={confirmDecline} style={{ background: "#DC2626", borderColor: "#DC2626" }}>Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
