import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Plus,
  Printer,
  RotateCcw,
  Search,
  UserMinus,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_STAFF,
  MOCK_STAFF_EXITS,
} from "../../data/hrmsMockData.js";

const TABS = [
  { id: "applications", label: "Exit Applications" },
  { id: "pending", label: "Pending Approval" },
  { id: "clearance", label: "Clearance & Settlement" },
  { id: "history", label: "Exit History" },
];

const EXIT_STEPS = [
  { id: 1, title: "Employee & Exit" },
  { id: 2, title: "Clearance" },
  { id: 3, title: "Asset Return" },
  { id: 4, title: "Handover" },
  { id: 5, title: "Settlement" },
  { id: 6, title: "Documents" },
  { id: 7, title: "Final Review" },
];

const EXIT_DOCS = [
  "Experience Letter",
  "Relieving Letter",
  "Resignation Acceptance Letter",
  "No Dues Certificate",
  "Final Settlement Statement",
];

function badgeStyle(status) {
  if (status === "Completed" || status === "Cleared" || status === "Approved" || status === "Settled" || status === "Returned") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Serving Notice" || status === "In Progress") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (status === "Pending Approval" || status === "Clearance Pending" || status === "Settlement Pending" || status === "Pending") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (status === "Rejected" || status === "Outstanding") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function clearancePct(rec) {
  const list = rec?.clearance || [];
  if (!list.length) return 0;
  const done = list.filter((c) => c.status === "Cleared" || c.status === "Not Applicable").length;
  return Math.round((done / list.length) * 100);
}

export default function StaffExitManagementPage({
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

  const [exits, setExits] = useState(() => MOCK_STAFF_EXITS);
  const [activeTab, setActiveTab] = useState("applications");
  const [processingId, setProcessingId] = useState(null);
  const [step, setStep] = useState(1);

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [exitTypeFilter, setExitTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Drawers
  const [initOpen, setInitOpen] = useState(false);
  const [initForm, setInitForm] = useState({
    employeeId: "",
    exitType: "Resignation",
    applicationDate: "2026-12-31",
    noticeDays: "30",
    lastWorkingDate: "2027-01-30",
    reason: "",
    remarks: "",
  });
  const [reviewRecord, setReviewRecord] = useState(null);
  const [reviewComments, setReviewComments] = useState("");
  const [finalChecks, setFinalChecks] = useState({ clearance: false, handover: false, settlement: false, docs: false });
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);
  const employeeOptions = useMemo(() => MOCK_STAFF.map((s) => ({ value: s.id, label: `${s.name} (${s.employeeId})` })), []);
  const selectedStaff = useMemo(() => MOCK_STAFF.find((s) => s.id === initForm.employeeId) || null, [initForm.employeeId]);

  const activeProcessRec = useMemo(
    () => exits.find((e) => e.id === processingId) || exits[0] || null,
    [exits, processingId]
  );

  const kpis = useMemo(() => ({
    pending: exits.filter((e) => e.status === "Pending Approval").length,
    notice: exits.filter((e) => e.status === "Serving Notice").length,
    clearance: exits.filter((e) => e.status === "Clearance Pending" || e.status === "Settlement Pending").length,
    completed: exits.filter((e) => e.status === "Completed").length,
  }), [exits]);

  const filteredExits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exits.filter((e) => {
      if (activeTab === "pending" && e.status !== "Pending Approval") return false;
      if (activeTab === "history" && e.status !== "Completed") return false;
      if (deptFilter && e.department !== deptFilter) return false;
      if (desigFilter && e.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && e.staffType !== staffTypeFilter) return false;
      if (exitTypeFilter !== "ALL" && e.exitType !== exitTypeFilter) return false;
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (dateFrom && e.lastWorkingDate < dateFrom) return false;
      if (dateTo && e.lastWorkingDate > dateTo) return false;
      if (q && !`${e.name} ${e.empCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [exits, activeTab, deptFilter, desigFilter, staffTypeFilter, exitTypeFilter, statusFilter, dateFrom, dateTo, search]);

  const resetFilters = () => {
    setSearch("");
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setExitTypeFilter("ALL");
    setStatusFilter("ALL");
    setDateFrom("");
    setDateTo("");
  };

  const handleInitiateSave = () => {
    if (!selectedStaff) {
      setToast({ type: "error", message: "Please select an employee." });
      return;
    }
    const newRec = {
      id: `ex-tmp-${Date.now()}`,
      employeeId: selectedStaff.id,
      empCode: selectedStaff.employeeId,
      name: selectedStaff.name,
      initials: selectedStaff.initials,
      avatarBg: selectedStaff.avatarBg,
      avatarColor: selectedStaff.avatarColor,
      department: selectedStaff.department,
      designation: selectedStaff.designation,
      staffType: selectedStaff.staffType,
      joiningDate: selectedStaff.joiningDate,
      employmentType: selectedStaff.employmentType,
      reportingManager: selectedStaff.reportingManager,
      exitType: initForm.exitType,
      applicationDate: initForm.applicationDate,
      noticeDays: Number(initForm.noticeDays || 30),
      lastWorkingDate: initForm.lastWorkingDate,
      reason: initForm.reason,
      status: "Pending Approval",
      clearance: ["Reporting Manager", "Human Resources", "Accounts Department", "Library", "IT Department", "Inventory & Assets", "Academic Department", "Administration"].map((dept) => ({
        dept,
        responsible: "Assigned Officer",
        status: "Pending",
        date: "",
        remarks: "",
      })),
      assets: [],
      academicHandover: null,
      settlementStatus: "Pending",
    };
    setExits((prev) => [newRec, ...prev]);
    setInitOpen(false);
    setToast({ type: "success", message: "Exit draft saved in temporary UI state (employee remains active)." });
  };

  const updateClearanceStatus = (recId, dept, newStatus) => {
    setExits((prev) =>
      prev.map((e) =>
        e.id === recId
          ? {
              ...e,
              clearance: e.clearance.map((c) => (c.dept === dept ? { ...c, status: newStatus, date: newStatus === "Cleared" ? "2026-12-31" : "" } : c)),
            }
          : e
      )
    );
  };

  const decideReview = (status) => {
    if (!reviewRecord) return;
    setExits((prev) => prev.map((e) => (e.id === reviewRecord.id ? { ...e, status } : e)));
    setReviewRecord(null);
    setReviewComments("");
    setToast({ type: "success", message: `Exit application marked as ${status} in UI session state.` });
  };

  return (
    <div className="sem-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .sem-page .sem-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .sem-page .sem-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .sem-page .sem-filter-card input, .sem-page .sem-filter-card select { height: 38px; box-sizing: border-box; }
        .sem-page .sem-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .sem-page .sem-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .sem-page .sem-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .sem-page .sem-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Staff Exit Management</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — no employee deactivation or settlement.</span>
          </div>
        </div>
        <Button onClick={() => setInitOpen(true)}><Plus size={15} /> Initiate Exit</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="sem-kpi-grid">
        {[
          { label: "Pending Approval", value: kpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C", tab: "pending" },
          { label: "Serving Notice Period", value: kpis.notice, icon: UserMinus, bg: "#EFF6FF", color: "#1D4ED8", tab: "applications" },
          { label: "Pending Clearance", value: kpis.clearance, icon: ClipboardCheck, bg: "#EEF2FF", color: "#4338CA", tab: "clearance" },
          { label: "Completed Exits", value: kpis.completed, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", tab: "history" },
        ].map(({ label, value, icon: Icon, bg, color, tab }) => (
          <div key={label} className="sem-kpi-card" onClick={() => setActiveTab(tab)} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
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

      {activeTab === "clearance" && activeProcessRec ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Horizontal 7-Step Stepper */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {EXIT_STEPS.map((st) => {
                const isActive = step === st.id;
                const isDone = step > st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStep(st.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 11px",
                      borderRadius: 999,
                      border: isActive ? "1.5px solid #1D4ED8" : "1px solid var(--border)",
                      background: isActive ? "#EFF6FF" : isDone ? "#ECFDF5" : "#fff",
                      color: isActive ? "#1D4ED8" : isDone ? "#047857" : "#475569",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ width: 18, height: 18, borderRadius: "50%", background: isActive ? "#1D4ED8" : isDone ? "#059669" : "#E2E8F0", color: isActive || isDone ? "#fff" : "#475569", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>
                      {isDone ? <Check size={11} /> : st.id}
                    </span>
                    {st.title}
                  </button>
                );
              })}
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8" }}>Clearance: {clearancePct(activeProcessRec)}%</span>
          </div>

          {/* Step Body */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0F274A" }}>
                Step {step}: {EXIT_STEPS[step - 1].title} — {activeProcessRec.name} ({activeProcessRec.empCode})
              </h3>
              <select value={activeProcessRec.id} onChange={(e) => setProcessingId(e.target.value)} style={{ height: 34, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px", fontSize: 12.5 }}>
                {exits.map((ex) => <option key={ex.id} value={ex.id}>{ex.name} ({ex.status})</option>)}
              </select>
            </div>

            {step === 1 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10, fontSize: 13 }}>
                {[
                  ["Employee Name", activeProcessRec.name],
                  ["Employee ID", activeProcessRec.empCode],
                  ["Department", activeProcessRec.department],
                  ["Designation", activeProcessRec.designation],
                  ["Joining Date", activeProcessRec.joiningDate],
                  ["Employment Type", activeProcessRec.employmentType],
                  ["Exit Type", activeProcessRec.exitType],
                  ["Application Date", activeProcessRec.applicationDate],
                  ["Notice Period", `${activeProcessRec.noticeDays} days`],
                  ["Last Working Date", activeProcessRec.lastWorkingDate],
                ].map(([k, v]) => (
                  <div key={k} style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{k}</div>
                    <div style={{ fontWeight: 600, marginTop: 2 }}>{v}</div>
                  </div>
                ))}
              </div>
            )}

            {step === 2 && (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                      <th style={{ padding: "9px 10px" }}>Department</th>
                      <th style={{ padding: "9px 10px" }}>Responsible Person</th>
                      <th style={{ padding: "9px 10px" }}>Status</th>
                      <th style={{ padding: "9px 10px" }}>Date</th>
                      <th style={{ padding: "9px 10px" }}>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeProcessRec.clearance.map((c) => (
                      <tr key={c.dept} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "9px 10px", fontWeight: 600 }}>{c.dept}</td>
                        <td style={{ padding: "9px 10px" }}>{c.responsible}</td>
                        <td style={{ padding: "9px 10px" }}>
                          <select value={c.status} onChange={(e) => updateClearanceStatus(activeProcessRec.id, c.dept, e.target.value)} style={{ height: 32, borderRadius: 6, border: "1px solid var(--border)", padding: "0 8px", fontSize: 12 }}>
                            {["Pending", "Cleared", "Not Applicable", "Outstanding"].map((st) => <option key={st} value={st}>{st}</option>)}
                          </select>
                        </td>
                        <td style={{ padding: "9px 10px" }}>{c.date || "—"}</td>
                        <td style={{ padding: "9px 10px", color: "#475569" }}>{c.remarks || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {step === 3 && (
              activeProcessRec.assets?.length ? (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                    <thead>
                      <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                        <th style={{ padding: "9px 10px" }}>Asset Name</th>
                        <th style={{ padding: "9px 10px" }}>Asset ID</th>
                        <th style={{ padding: "9px 10px" }}>Issue Date</th>
                        <th style={{ padding: "9px 10px" }}>Return Date</th>
                        <th style={{ padding: "9px 10px" }}>Condition</th>
                        <th style={{ padding: "9px 10px" }}>Status</th>
                        <th style={{ padding: "9px 10px", textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeProcessRec.assets.map((a) => (
                        <tr key={a.assetId} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "9px 10px", fontWeight: 600 }}>{a.assetName}</td>
                          <td style={{ padding: "9px 10px", fontFamily: "monospace" }}>{a.assetId}</td>
                          <td style={{ padding: "9px 10px" }}>{a.issueDate}</td>
                          <td style={{ padding: "9px 10px" }}>{a.returnDate || "—"}</td>
                          <td style={{ padding: "9px 10px" }}>{a.condition}</td>
                          <td style={{ padding: "9px 10px" }}>{a.status}</td>
                          <td style={{ padding: "9px 10px", textAlign: "right" }}>
                            <Button variant="secondary" disabled style={{ padding: "4px 8px", fontSize: 11.5 }}>Return / Damage</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: 28, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No school assets assigned to this employee.</div>
              )
            )}

            {step === 4 && (
              activeProcessRec.staffType === "Teaching" && activeProcessRec.academicHandover ? (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 13 }}>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Assigned Classes:</strong> {activeProcessRec.academicHandover.classes}</div>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Assigned Subjects:</strong> {activeProcessRec.academicHandover.subjects}</div>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Pending Lesson Plans:</strong> {activeProcessRec.academicHandover.pendingLessons}</div>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Pending Assignments:</strong> {activeProcessRec.academicHandover.pendingAssignments}</div>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Timetable Duties:</strong> {activeProcessRec.academicHandover.timetableDuties}</div>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Handover To:</strong> {activeProcessRec.academicHandover.handoverTo}</div>
                </div>
              ) : (
                <div style={{ padding: 28, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>Academic handover applies to teaching staff only.</div>
              )
            )}

            {step === 5 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, fontSize: 12.5 }}>
                <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <strong style={{ color: "#15803D" }}>Earnings (UI Placeholders)</strong>
                  {["Pending Salary", "Leave Encashment", "Pending Allowances", "Reimbursements", "Gratuity", "Other Earnings"].map((item) => (
                    <div key={item} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #E2E8F0" }}><span>{item}</span><span>₹ —</span></div>
                  ))}
                </div>
                <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <strong style={{ color: "#B91C1C" }}>Deductions (UI Placeholders)</strong>
                  {["Outstanding Loan", "Salary Advance", "Asset Recovery", "Notice Period Recovery", "Other Deductions"].map((item) => (
                    <div key={item} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px dashed #E2E8F0" }}><span>{item}</span><span>₹ —</span></div>
                  ))}
                </div>
                <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: 12 }}>
                  <strong style={{ color: "#0F274A" }}>Settlement Summary</strong>
                  <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                    <div>Total Earnings: <strong>₹ —</strong></div>
                    <div>Total Deductions: <strong>₹ —</strong></div>
                    <div style={{ fontSize: 15, color: "#1D4ED8" }}>Net Settlement: <strong>₹ —</strong></div>
                    <div>Status: <strong>{activeProcessRec.settlementStatus}</strong></div>
                    <p style={{ fontSize: 11.5, color: "#475569", margin: "4px 0 0" }}>No actual financial calculations or payments are executed in UI preview mode.</p>
                  </div>
                </div>
              </div>
            )}

            {step === 6 && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
                {EXIT_DOCS.map((doc) => (
                  <div key={doc} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <FileText size={18} color="#1D4ED8" />
                      <strong style={{ fontSize: 13 }}>{doc}</strong>
                    </div>
                    <span style={{ fontSize: 11, background: "#F1F5F9", color: "#475569", padding: "2px 8px", borderRadius: 999, alignSelf: "flex-start" }}>Not Generated</span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      <Button variant="secondary" disabled style={{ padding: "4px 8px", fontSize: 11 }}>Preview</Button>
                      <Button variant="secondary" disabled style={{ padding: "4px 8px", fontSize: 11 }}>Generate</Button>
                      <Button variant="secondary" disabled style={{ padding: "4px 8px", fontSize: 11 }}>PDF</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {step === 7 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10 }}>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Approval Status:</strong> {activeProcessRec.status}</div>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Clearance:</strong> {clearancePct(activeProcessRec)}%</div>
                  <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}><strong>Settlement:</strong> {activeProcessRec.settlementStatus}</div>
                </div>
                <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    ["clearance", "Required clearances completed"],
                    ["handover", "Assigned responsibilities handed over"],
                    ["settlement", "Settlement reviewed"],
                    ["docs", "Exit documents reviewed"],
                  ].map(([k, lbl]) => (
                    <label key={k} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                      <input type="checkbox" checked={finalChecks[k]} onChange={(e) => setFinalChecks((c) => ({ ...c, [k]: e.target.checked }))} />
                      {lbl}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Step Footer */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Button variant="secondary" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}><ArrowLeft size={14} /> Previous</Button>
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant="secondary" onClick={() => setToast({ type: "success", message: "Exit progress saved in temporary UI state." })}>Save Draft</Button>
              {step < 7 ? (
                <Button onClick={() => setStep((s) => Math.min(7, s + 1))}>Next Step <ArrowRight size={14} /></Button>
              ) : (
                <Button disabled title="Finalizing exit & disabling accounts requires backend integration">Complete Exit</Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="sem-filter-card" style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <div className="sem-filter-grid">
              <div style={{ gridColumn: "span 2" }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Employee</label>
                <div style={{ position: "relative" }}>
                  <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee name or ID..." style={{ paddingLeft: 32 }} />
                </div>
              </div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={setDeptFilter} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Designation</label><SearchableSelect options={[{ value: "", label: "All Designations" }, ...desigOptions]} value={desigFilter} onChange={setDesigFilter} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label><SearchableSelect options={[{ value: "ALL", label: "All Staff" }, { value: "Teaching", label: "Teaching" }, { value: "Non-Teaching", label: "Non-Teaching" }]} value={staffTypeFilter} onChange={(v) => setStaffTypeFilter(v || "ALL")} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Exit Type</label><SearchableSelect options={[{ value: "ALL", label: "All Exit Types" }, ...["Resignation", "Retirement", "Termination", "Contract Completion", "Other"].map((t) => ({ value: t, label: t }))]} value={exitTypeFilter} onChange={(v) => setExitTypeFilter(v || "ALL")} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>From Date</label><Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>To Date</label><Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></div>
              {activeTab === "applications" && (
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label><SearchableSelect options={[{ value: "ALL", label: "All Statuses" }, ...["Pending Approval", "Approved", "Rejected", "Serving Notice", "Clearance Pending", "Settlement Pending", "Completed", "Withdrawn"].map((s) => ({ value: s, label: s }))]} value={statusFilter} onChange={(v) => setStatusFilter(v || "ALL")} /></div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
              {activeTab === "history" && (
                <>
                  <Button variant="secondary" disabled><Printer size={14} /> Print</Button>
                  <Button variant="secondary" disabled><FileSpreadsheet size={14} /> Export Excel</Button>
                </>
              )}
              <Button variant="secondary" onClick={resetFilters}><RotateCcw size={14} /> Reset Filters</Button>
            </div>
          </div>

          {/* Table */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                    <th style={{ padding: "11px 12px" }}>Employee</th>
                    <th style={{ padding: "11px 10px" }}>Employee ID</th>
                    <th style={{ padding: "11px 10px" }}>Department</th>
                    <th style={{ padding: "11px 10px" }}>Designation</th>
                    <th style={{ padding: "11px 10px" }}>Exit Type</th>
                    <th style={{ padding: "11px 10px" }}>Last Working Day</th>
                    <th style={{ padding: "11px 10px" }}>Clearance</th>
                    <th style={{ padding: "11px 10px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExits.length === 0 ? (
                    <tr><td colSpan={9} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No staff exit records match the selected filters.</td></tr>
                  ) : (
                    filteredExits.map((e) => {
                      const b = badgeStyle(e.status);
                      const pct = clearancePct(e);
                      return (
                        <tr key={e.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ width: 30, height: 30, borderRadius: "50%", background: e.avatarBg, color: e.avatarColor, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{e.initials}</div>
                              <span style={{ fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>{e.name}</span>
                            </div>
                          </td>
                          <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{e.empCode}</td>
                          <td style={{ padding: "10px 10px", color: "#475569" }}>{e.department}</td>
                          <td style={{ padding: "10px 10px", color: "#475569" }}>{e.designation}</td>
                          <td style={{ padding: "10px 10px" }}>{e.exitType}</td>
                          <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{e.lastWorkingDate}</td>
                          <td style={{ padding: "10px 10px", minWidth: 100 }}>
                            <div style={{ fontSize: 11, fontWeight: 600, color: "#1D4ED8", marginBottom: 2 }}>{pct}%</div>
                            <div style={{ height: 5, borderRadius: 999, background: "#E2E8F0", overflow: "hidden" }}><div style={{ height: "100%", width: `${pct}%`, background: "#1D4ED8" }} /></div>
                          </td>
                          <td style={{ padding: "10px 10px" }}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: b.bg, color: b.color, border: `1px solid ${b.border}`, whiteSpace: "nowrap" }}>{e.status}</span></td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                              {e.status === "Pending Approval" ? (
                                <Button variant="secondary" onClick={() => setReviewRecord(e)} style={{ padding: "4px 10px", fontSize: 11.5 }}>Review</Button>
                              ) : (
                                <Button variant="secondary" onClick={() => { setProcessingId(e.id); setStep(1); setActiveTab("clearance"); }} style={{ padding: "4px 10px", fontSize: 11.5 }}><Eye size={12} /> Manage</Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Future Module Connectivity:</strong>
        {["Staff Directory", "Staff Attendance", "Leave Balance", "Salary Structure", "Payroll Processing", "Loan & Advance", "Inventory & Assets", "Subject Allocation", "Timetable", "Document Repository"].map((m) => (
          <span key={m} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{m}</span>
        ))}
      </div>

      {/* Initiate Exit Drawer */}
      <SideDrawer open={initOpen} onClose={() => setInitOpen(false)} title="Initiate Staff Exit" width={520}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8", textTransform: "uppercase" }}>A. Employee Information</div>
          <SearchableSelect options={employeeOptions} value={initForm.employeeId} onChange={(v) => setInitForm((f) => ({ ...f, employeeId: v }))} placeholder="Select employee..." />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Employee ID</label><Input value={selectedStaff?.employeeId || ""} readOnly /></div>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Department</label><Input value={selectedStaff?.department || ""} readOnly /></div>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Designation</label><Input value={selectedStaff?.designation || ""} readOnly /></div>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Joining Date</label><Input value={selectedStaff?.joiningDate || ""} readOnly /></div>
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8", textTransform: "uppercase", marginTop: 4 }}>B. Exit Details</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Exit Type</label>
              <select value={initForm.exitType} onChange={(e) => setInitForm((f) => ({ ...f, exitType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {["Resignation", "Retirement", "Termination", "Contract Completion", "Other"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Notice Period (Days)</label><Input type="number" value={initForm.noticeDays} onChange={(e) => setInitForm((f) => ({ ...f, noticeDays: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Application Date</label><Input type="date" value={initForm.applicationDate} onChange={(e) => setInitForm((f) => ({ ...f, applicationDate: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Proposed Last Working Day</label><Input type="date" value={initForm.lastWorkingDate} onChange={(e) => setInitForm((f) => ({ ...f, lastWorkingDate: e.target.value }))} /></div>
          </div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Exit Reason</label><Textarea rows={3} value={initForm.reason} onChange={(e) => setInitForm((f) => ({ ...f, reason: e.target.value }))} /></div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
            <Button variant="secondary" onClick={() => setInitOpen(false)}>Cancel</Button>
            <Button variant="secondary" onClick={handleInitiateSave}>Save Draft</Button>
            <Button disabled title="Workflow submission requires backend integration">Submit for Approval</Button>
          </div>
        </div>
      </SideDrawer>

      {/* Review Approval Drawer */}
      <SideDrawer open={Boolean(reviewRecord)} onClose={() => setReviewRecord(null)} title={reviewRecord ? `Review Exit — ${reviewRecord.name}` : "Review"} width={480}>
        {reviewRecord && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
              <div><strong>Employee:</strong> {reviewRecord.name} ({reviewRecord.empCode})</div>
              <div><strong>Exit Type:</strong> {reviewRecord.exitType}</div>
              <div><strong>Requested Last Working Date:</strong> {reviewRecord.lastWorkingDate}</div>
              <div><strong>Reason:</strong> {reviewRecord.reason}</div>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Approver Comments</label><Textarea rows={3} value={reviewComments} onChange={(e) => setReviewComments(e.target.value)} /></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <Button onClick={() => decideReview("Serving Notice")}>Approve</Button>
              <Button variant="secondary" onClick={() => decideReview("Rejected")} style={{ color: "#DC2626" }}>Reject</Button>
              <Button variant="secondary" onClick={() => decideReview("Pending Approval")}>Return for Correction</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
