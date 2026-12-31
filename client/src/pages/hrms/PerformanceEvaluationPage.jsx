import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Pencil,
  Play,
  Plus,
  Power,
  Printer,
  RotateCcw,
  Search,
  Star,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_EVALUATIONS,
  MOCK_EVALUATION_CRITERIA,
  MOCK_STAFF,
} from "../../data/hrmsMockData.js";

const TABS = [
  { id: "all", label: "All Evaluations" },
  { id: "pending", label: "Pending Evaluations" },
  { id: "completed", label: "Completed Evaluations" },
  { id: "criteria", label: "Evaluation Criteria" },
];

const SCALE_LABELS = {
  1: "Poor",
  2: "Needs Improvement",
  3: "Satisfactory",
  4: "Very Good",
  5: "Excellent",
};

const PERIOD_OPTIONS = [
  { value: "ALL", label: "All Periods" },
  { value: "Monthly", label: "Monthly" },
  { value: "Quarterly", label: "Quarterly" },
  { value: "Half-Yearly", label: "Half-Yearly" },
  { value: "Annual", label: "Annual" },
];

const RATING_FILTER_OPTIONS = [
  { value: "ALL", label: "All Ratings" },
  { value: "4+", label: "4.0 & above" },
  { value: "3-4", label: "3.0 – 3.9" },
  { value: "<3", label: "Below 3.0" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Draft", label: "Draft" },
  { value: "Completed", label: "Completed" },
];

const FY_OPTIONS = [
  { value: "2026-2027", label: "2026-2027" },
  { value: "2025-2026", label: "2025-2026" },
];

const PAGE_SIZE = 5;

function statusBadgeStyle(status) {
  if (status === "Completed") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Draft") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
}

function RatingStars({ value }) {
  const n = Number(value || 0);
  if (!n) return <span style={{ color: "#94A3B8" }}>—</span>;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontWeight: 700, color: "#0F172A" }}>
      <Star size={13} fill="#F59E0B" color="#F59E0B" />
      {n.toFixed(1)}
    </span>
  );
}

export default function PerformanceEvaluationPage({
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

  // View mode: list | form | view
  const [mode, setMode] = useState("list");
  const [activeTab, setActiveTab] = useState("all");

  // Temporary React state (no localStorage / backend)
  const [evaluations, setEvaluations] = useState(() => MOCK_EVALUATIONS);
  const [criteriaList, setCriteriaList] = useState(() => MOCK_EVALUATION_CRITERIA);

  // Filters
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("2026-2027");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [periodFilter, setPeriodFilter] = useState("ALL");
  const [ratingFilter, setRatingFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  // Form state
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    employeeId: "",
    academicYear: "2026-2027",
    period: "Half-Yearly",
    fromDate: "2026-06-01",
    toDate: "2026-11-30",
    evaluator: "Principal",
    evaluationDate: "2026-12-31",
    ratings: {},
    comments: {},
    strengths: "",
    improvements: "",
    training: "",
    evaluatorComments: "",
  });

  // View Report record
  const [viewRecord, setViewRecord] = useState(null);

  // Criteria modal
  const [critModalOpen, setCritModalOpen] = useState(false);
  const [critEditId, setCritEditId] = useState(null);
  const [critForm, setCritForm] = useState({ name: "", staffType: "Teaching", description: "", status: "Active" });

  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);
  const employeeOptions = useMemo(() => MOCK_STAFF.map((s) => ({ value: s.id, label: `${s.name} (${s.employeeId})` })), []);
  const selectedStaff = useMemo(() => MOCK_STAFF.find((s) => s.id === form.employeeId) || null, [form.employeeId]);

  const activeCriteriaForForm = useMemo(() => {
    const type = selectedStaff?.staffType || "Teaching";
    return criteriaList.filter((c) => c.staffType === type && c.status === "Active");
  }, [criteriaList, selectedStaff]);

  const computedFormAvg = useMemo(() => {
    const vals = activeCriteriaForForm.map((c) => Number(form.ratings[c.name] || 0)).filter((v) => v > 0);
    if (!vals.length) return 0;
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }, [activeCriteriaForForm, form.ratings]);

  const kpis = useMemo(() => {
    const pending = evaluations.filter((e) => e.status === "Pending").length;
    const completed = evaluations.filter((e) => e.status === "Completed").length;
    const rated = evaluations.filter((e) => e.overallRating > 0);
    const avg = rated.length ? rated.reduce((a, e) => a + e.overallRating, 0) / rated.length : 0;
    return { total: MOCK_STAFF.length, pending, completed, avg };
  }, [evaluations]);

  const filteredEvaluations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return evaluations.filter((e) => {
      if (activeTab === "pending" && e.status !== "Pending") return false;
      if (activeTab === "completed" && e.status !== "Completed") return false;
      if (yearFilter && e.academicYear !== yearFilter) return false;
      if (deptFilter && e.department !== deptFilter) return false;
      if (desigFilter && e.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && e.staffType !== staffTypeFilter) return false;
      if (periodFilter !== "ALL" && e.period !== periodFilter) return false;
      if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
      if (ratingFilter === "4+" && e.overallRating < 4) return false;
      if (ratingFilter === "3-4" && (e.overallRating < 3 || e.overallRating >= 4)) return false;
      if (ratingFilter === "<3" && (e.overallRating === 0 || e.overallRating >= 3)) return false;
      if (q && !`${e.name} ${e.empCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [evaluations, activeTab, yearFilter, deptFilter, desigFilter, staffTypeFilter, periodFilter, statusFilter, ratingFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredEvaluations.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredEvaluations.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredEvaluations, safePage]
  );

  const resetFilters = () => {
    setSearch("");
    setYearFilter("2026-2027");
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setPeriodFilter("ALL");
    setRatingFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const openNewForm = () => {
    setEditingId(null);
    setForm({
      employeeId: "",
      academicYear: "2026-2027",
      period: "Half-Yearly",
      fromDate: "2026-06-01",
      toDate: "2026-11-30",
      evaluator: "Principal",
      evaluationDate: "2026-12-31",
      ratings: {},
      comments: {},
      strengths: "",
      improvements: "",
      training: "",
      evaluatorComments: "",
    });
    setMode("form");
  };

  const openEditForm = (rec) => {
    setEditingId(rec.id);
    setForm({
      employeeId: rec.employeeId,
      academicYear: rec.academicYear,
      period: rec.period,
      fromDate: rec.fromDate,
      toDate: rec.toDate,
      evaluator: rec.evaluator,
      evaluationDate: rec.evaluationDate || "2026-12-31",
      ratings: { ...(rec.ratings || {}) },
      comments: { ...(rec.comments || {}) },
      strengths: rec.strengths || "",
      improvements: rec.improvements || "",
      training: rec.training || "",
      evaluatorComments: rec.evaluatorComments || "",
    });
    setMode("form");
  };

  const saveDraft = () => {
    if (!selectedStaff) {
      setToast({ type: "error", message: "Please select an employee first." });
      return;
    }
    const payload = {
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
      academicYear: form.academicYear,
      period: form.period,
      fromDate: form.fromDate,
      toDate: form.toDate,
      evaluator: form.evaluator,
      evaluationDate: form.evaluationDate,
      overallRating: Number(computedFormAvg.toFixed(1)),
      status: "Draft",
      ratings: form.ratings,
      comments: form.comments,
      strengths: form.strengths,
      improvements: form.improvements,
      training: form.training,
      evaluatorComments: form.evaluatorComments,
    };
    if (editingId) {
      setEvaluations((prev) => prev.map((e) => (e.id === editingId ? { ...e, ...payload } : e)));
    } else {
      setEvaluations((prev) => [{ id: `ev-tmp-${Date.now()}`, ...payload }, ...prev]);
    }
    setMode("list");
    setToast({ type: "success", message: "Evaluation draft saved in temporary UI state (not persisted)." });
  };

  const saveCriteriaModal = () => {
    if (!critForm.name.trim()) {
      setToast({ type: "error", message: "Criteria Name is required." });
      return;
    }
    if (critEditId) {
      setCriteriaList((prev) => prev.map((c) => (c.id === critEditId ? { ...c, ...critForm } : c)));
      setToast({ type: "success", message: "Criteria updated in UI session state." });
    } else {
      setCriteriaList((prev) => [{ id: `ec-tmp-${Date.now()}`, ...critForm }, ...prev]);
      setToast({ type: "success", message: "Criteria added to UI session state." });
    }
    setCritModalOpen(false);
  };

  // Dedicated Full-Page Form
  if (mode === "form") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>
              {editingId ? "Edit Performance Evaluation" : "New Performance Evaluation"}
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>UI preview only — ratings are manual and stored in temporary React state.</p>
          </div>
          <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back to Evaluations</Button>
        </div>

        {/* Section A — Employee Information */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>A. Employee Information</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div style={{ gridColumn: "span 2" }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Employee *</label>
              <SearchableSelect options={employeeOptions} value={form.employeeId} onChange={(v) => setForm((f) => ({ ...f, employeeId: v, ratings: {} }))} placeholder="Search employee..." />
            </div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Employee ID</label><Input value={selectedStaff?.employeeId || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Department</label><Input value={selectedStaff?.department || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Designation</label><Input value={selectedStaff?.designation || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Staff Type</label><Input value={selectedStaff?.staffType || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Date of Joining</label><Input value={selectedStaff?.joiningDate || ""} readOnly placeholder="Auto-filled" /></div>
          </div>
        </div>

        {/* Section B — Evaluation Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>B. Evaluation Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Academic Year</label>
              <select value={form.academicYear} onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="2026-2027">2026-2027</option>
                <option value="2025-2026">2025-2026</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Evaluation Period</label>
              <select value={form.period} onChange={(e) => setForm((f) => ({ ...f, period: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {["Monthly", "Quarterly", "Half-Yearly", "Annual"].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>From Date</label><Input type="date" value={form.fromDate} onChange={(e) => setForm((f) => ({ ...f, fromDate: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>To Date</label><Input type="date" value={form.toDate} onChange={(e) => setForm((f) => ({ ...f, toDate: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Evaluator</label><Input value={form.evaluator} onChange={(e) => setForm((f) => ({ ...f, evaluator: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Evaluation Date</label><Input type="date" value={form.evaluationDate} onChange={(e) => setForm((f) => ({ ...f, evaluationDate: e.target.value }))} /></div>
          </div>
        </div>

        {/* Section C — Performance Criteria */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>
              C. Performance Criteria ({selectedStaff?.staffType || "Teaching"} Staff)
            </h3>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
              Scale: 1 Poor · 2 Needs Improvement · 3 Satisfactory · 4 Very Good · 5 Excellent
            </div>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                  <th style={{ padding: "10px 14px", width: "30%" }}>Evaluation Criteria</th>
                  <th style={{ padding: "10px 12px", width: "36%" }}>Rating (1–5)</th>
                  <th style={{ padding: "10px 14px" }}>Comments</th>
                </tr>
              </thead>
              <tbody>
                {activeCriteriaForForm.map((c) => {
                  const current = Number(form.ratings[c.name] || 0);
                  return (
                    <tr key={c.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ fontWeight: 600, color: "var(--heading)" }}>{c.name}</div>
                        <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{c.description}</div>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          {[1, 2, 3, 4, 5].map((score) => (
                            <button
                              key={score}
                              type="button"
                              onClick={() => setForm((f) => ({ ...f, ratings: { ...f.ratings, [c.name]: score } }))}
                              title={SCALE_LABELS[score]}
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 8,
                                border: current === score ? "1.5px solid #1D4ED8" : "1px solid var(--border)",
                                background: current >= score && current > 0 ? "#EFF6FF" : "#FFFFFF",
                                color: current >= score && current > 0 ? "#1D4ED8" : "#64748B",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {score}
                            </button>
                          ))}
                          {current > 0 && <span style={{ fontSize: 11.5, color: "#1D4ED8", fontWeight: 600, marginLeft: 4 }}>{SCALE_LABELS[current]}</span>}
                        </div>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <Input
                          value={form.comments[c.name] || ""}
                          onChange={(e) => setForm((f) => ({ ...f, comments: { ...f.comments, [c.name]: e.target.value } }))}
                          placeholder="Optional comment..."
                          style={{ height: 34 }}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section D — Summary */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>D. Evaluation Summary</h3>
            <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: "6px 14px", fontSize: 13, color: "#1D4ED8", fontWeight: 700 }}>
              Overall Rating: {computedFormAvg ? `${computedFormAvg.toFixed(1)} / 5.0` : "—"}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Strengths</label><Textarea rows={3} value={form.strengths} onChange={(e) => setForm((f) => ({ ...f, strengths: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Areas for Improvement</label><Textarea rows={3} value={form.improvements} onChange={(e) => setForm((f) => ({ ...f, improvements: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Training Recommendations</label><Textarea rows={2} value={form.training} onChange={(e) => setForm((f) => ({ ...f, training: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Evaluator Comments</label><Textarea rows={2} value={form.evaluatorComments} onChange={(e) => setForm((f) => ({ ...f, evaluatorComments: e.target.value }))} /></div>
          </div>
        </div>

        {/* Sticky Bottom Bar */}
        <div style={{ position: "sticky", bottom: 0, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "flex-end", gap: 8, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
          <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <Button variant="secondary" onClick={saveDraft}>Save Draft</Button>
          <Button disabled title="Final submission requires backend integration">Submit Evaluation</Button>
        </div>

        {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      </div>
    );
  }

  // Read-Only View Evaluation Report
  if (mode === "view" && viewRecord) {
    const crits = Object.entries(viewRecord.ratings || {});
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>Evaluation Report</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>{viewRecord.name} · {viewRecord.empCode} ({viewRecord.period})</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back</Button>
            <Button variant="secondary" disabled title="Printing requires backend integration"><Printer size={14} /> Print</Button>
            <Button variant="secondary" disabled title="PDF export requires backend integration"><Download size={14} /> Download PDF</Button>
          </div>
        </div>

        <div style={{ background: "#fff", border: "1px solid #CBD5E1", borderRadius: 12, padding: 28, maxWidth: 860, width: "100%", margin: "0 auto", boxShadow: "0 8px 24px rgba(15,23,42,0.08)" }}>
          <div style={{ textAlign: "center", borderBottom: "2px solid #0F274A", paddingBottom: 14, marginBottom: 16 }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#0F274A" }}>{schoolName}</div>
            <div style={{ fontSize: 12.5, color: "#475569", marginTop: 2 }}>{branchLabel} · Staff Performance Evaluation Report</div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 14, marginBottom: 16 }}>
            <div><strong>Employee:</strong> {viewRecord.name}</div>
            <div><strong>Employee ID:</strong> {viewRecord.empCode}</div>
            <div><strong>Department:</strong> {viewRecord.department}</div>
            <div><strong>Designation:</strong> {viewRecord.designation}</div>
            <div><strong>Evaluation Period:</strong> {viewRecord.period} ({viewRecord.fromDate} to {viewRecord.toDate})</div>
            <div><strong>Evaluator:</strong> {viewRecord.evaluator}</div>
            <div><strong>Evaluation Date:</strong> {viewRecord.evaluationDate || "—"}</div>
            <div><strong>Overall Rating:</strong> <RatingStars value={viewRecord.overallRating} /> / 5.0</div>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, marginBottom: 18 }}>
            <thead>
              <tr style={{ background: "#0F274A", color: "#fff", textAlign: "left" }}>
                <th style={{ padding: "8px 10px" }}>Criteria</th>
                <th style={{ padding: "8px 10px", textAlign: "center", width: 110 }}>Rating</th>
                <th style={{ padding: "8px 10px" }}>Comments</th>
              </tr>
            </thead>
            <tbody>
              {!crits.length ? (
                <tr><td colSpan={3} style={{ padding: 20, textAlign: "center", color: "var(--text-muted)" }}>No criteria ratings recorded yet.</td></tr>
              ) : (
                crits.map(([k, v]) => (
                  <tr key={k} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "8px 10px", fontWeight: 600 }}>{k}</td>
                    <td style={{ padding: "8px 10px", textAlign: "center" }}><RatingStars value={v} /> ({SCALE_LABELS[v] || ""})</td>
                    <td style={{ padding: "8px 10px", color: "#475569" }}>{viewRecord.comments?.[k] || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 13, marginBottom: 28 }}>
            <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}><strong>Strengths</strong><p style={{ margin: "6px 0 0", color: "#334155" }}>{viewRecord.strengths || "—"}</p></div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}><strong>Areas for Improvement</strong><p style={{ margin: "6px 0 0", color: "#334155" }}>{viewRecord.improvements || "—"}</p></div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12, gridColumn: "span 2" }}><strong>Evaluator Comments</strong><p style={{ margin: "6px 0 0", color: "#334155" }}>{viewRecord.evaluatorComments || "—"}</p></div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, textAlign: "center", fontSize: 12.5, paddingTop: 20 }}>
            <div><div style={{ height: 40, borderBottom: "1px solid #94A3B8", marginBottom: 6 }} /><strong>Evaluator Signature</strong></div>
            <div><div style={{ height: 40, borderBottom: "1px solid #94A3B8", marginBottom: 6 }} /><strong>Principal Signature</strong></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pe-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .pe-page .pe-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .pe-page .pe-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .pe-page .pe-filter-card input, .pe-page .pe-filter-card select { height: 38px; box-sizing: border-box; }
        .pe-page .pe-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .pe-page .pe-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .pe-page .pe-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .pe-page .pe-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Performance Evaluation
          </h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — no automatic ratings or persistence.</span>
          </div>
        </div>
        <Button onClick={openNewForm}><Plus size={15} /> New Evaluation</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="pe-kpi-grid">
        {[
          { label: "Total Employees", value: kpis.total, icon: Users, bg: "#EFF6FF", color: "#1D4ED8", onClick: () => { setActiveTab("all"); setPage(1); } },
          { label: "Pending Evaluations", value: kpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C", onClick: () => { setActiveTab("pending"); setPage(1); } },
          { label: "Completed Evaluations", value: kpis.completed, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", onClick: () => { setActiveTab("completed"); setPage(1); } },
          { label: "Average Rating", value: kpis.avg ? kpis.avg.toFixed(1) : "—", icon: Award, bg: "#EEF2FF", color: "#4338CA", onClick: () => { setActiveTab("completed"); setPage(1); } },
        ].map(({ label, value, icon: Icon, bg, color, onClick }) => (
          <div key={label} className="pe-kpi-card" onClick={onClick} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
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
            <button key={t.id} type="button" onClick={() => { setActiveTab(t.id); setPage(1); }} style={{ background: active ? "#EFF6FF" : "transparent", color: active ? "#1D4ED8" : "#475569", border: "none", borderBottom: active ? "2px solid #1D4ED8" : "2px solid transparent", padding: "9px 14px", fontSize: 13.5, fontWeight: active ? 700 : 500, cursor: "pointer", borderRadius: "8px 8px 0 0" }}>
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "criteria" ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <strong style={{ fontSize: 15, color: "var(--heading)" }}>Evaluation Criteria ({criteriaList.length})</strong>
            <Button onClick={() => { setCritEditId(null); setCritForm({ name: "", staffType: "Teaching", description: "", status: "Active" }); setCritModalOpen(true); }}><Plus size={14} /> Add Criteria</Button>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "10px 14px" }}>Criteria Name</th>
                  <th style={{ padding: "10px 12px" }}>Staff Type</th>
                  <th style={{ padding: "10px 12px" }}>Description</th>
                  <th style={{ padding: "10px 12px" }}>Status</th>
                  <th style={{ padding: "10px 14px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {criteriaList.map((c) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 14px", fontWeight: 600, color: "var(--heading)" }}>{c.name}</td>
                    <td style={{ padding: "10px 12px" }}>{c.staffType}</td>
                    <td style={{ padding: "10px 12px", color: "#475569" }}>{c.description}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: c.status === "Active" ? "#DCFCE7" : "#F1F5F9", color: c.status === "Active" ? "#15803D" : "#64748B" }}>{c.status}</span>
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                        <button type="button" onClick={() => { setCritEditId(c.id); setCritForm({ name: c.name, staffType: c.staffType, description: c.description, status: c.status }); setCritModalOpen(true); }} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 7px", cursor: "pointer", color: "#334155" }} title="Edit Criteria"><Pencil size={13} /></button>
                        <button type="button" onClick={() => setCriteriaList((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: x.status === "Active" ? "Inactive" : "Active" } : x)))} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 7px", cursor: "pointer", color: c.status === "Active" ? "#DC2626" : "#15803D" }} title={c.status === "Active" ? "Deactivate" : "Activate"}><Power size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="pe-filter-card" style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <div className="pe-filter-grid">
              <div style={{ gridColumn: "span 2" }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Employee</label>
                <div style={{ position: "relative" }}>
                  <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                  <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by employee name or ID..." style={{ paddingLeft: 32 }} />
                </div>
              </div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Academic Year</label><SearchableSelect options={FY_OPTIONS} value={yearFilter} onChange={(v) => { setYearFilter(v || "2026-2027"); setPage(1); }} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Designation</label><SearchableSelect options={[{ value: "", label: "All Designations" }, ...desigOptions]} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label><SearchableSelect options={[{ value: "ALL", label: "All Staff" }, { value: "Teaching", label: "Teaching" }, { value: "Non-Teaching", label: "Non-Teaching" }]} value={staffTypeFilter} onChange={(v) => { setStaffTypeFilter(v || "ALL"); setPage(1); }} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Evaluation Period</label><SearchableSelect options={PERIOD_OPTIONS} value={periodFilter} onChange={(v) => { setPeriodFilter(v || "ALL"); setPage(1); }} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Rating</label><SearchableSelect options={RATING_FILTER_OPTIONS} value={ratingFilter} onChange={(v) => { setRatingFilter(v || "ALL"); setPage(1); }} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label><SearchableSelect options={STATUS_OPTIONS} value={statusFilter} onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }} /></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" onClick={resetFilters}><RotateCcw size={14} /> Reset Filters</Button>
            </div>
          </div>

          {/* Evaluations Table */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                    <th style={{ padding: "11px 12px" }}>Employee</th>
                    <th style={{ padding: "11px 10px" }}>Employee ID</th>
                    <th style={{ padding: "11px 10px" }}>Department</th>
                    <th style={{ padding: "11px 10px" }}>Designation</th>
                    <th style={{ padding: "11px 10px" }}>Period</th>
                    <th style={{ padding: "11px 10px" }}>Evaluated By</th>
                    <th style={{ padding: "11px 10px" }}>Rating</th>
                    <th style={{ padding: "11px 10px" }}>Date</th>
                    <th style={{ padding: "11px 10px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.length === 0 ? (
                    <tr><td colSpan={10} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No evaluations match the selected filters.</td></tr>
                  ) : (
                    pagedRows.map((e) => {
                      const badge = statusBadgeStyle(e.status);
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
                          <td style={{ padding: "10px 10px" }}>{e.period}</td>
                          <td style={{ padding: "10px 10px" }}>{e.evaluator}</td>
                          <td style={{ padding: "10px 10px" }}><RatingStars value={e.overallRating} /></td>
                          <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{e.evaluationDate || "—"}</td>
                          <td style={{ padding: "10px 10px" }}>
                            <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>{e.status}</span>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                              {e.status === "Pending" && <button type="button" title="Start Evaluation" onClick={() => openEditForm(e)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#1D4ED8" }}><Play size={13} /></button>}
                              {e.status === "Draft" && <button type="button" title="Edit Draft" onClick={() => openEditForm(e)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#1D4ED8" }}><Pencil size={13} /></button>}
                              <button type="button" title="View Evaluation" onClick={() => { setViewRecord(e); setMode("view"); }} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={13} /></button>
                              <button type="button" title="Print Evaluation (Disabled)" disabled style={{ border: "1px solid var(--border)", background: "#F8FAFC", borderRadius: 6, padding: "5px 6px", cursor: "not-allowed", color: "#CBD5E1" }}><Printer size={13} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-muted)" }}>
              <span>Page {safePage} of {totalPages}</span>
              <div style={{ display: "flex", gap: 6 }}>
                <Button variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Previous</Button>
                <Button variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Next</Button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Future Module Connectivity:</strong>
        {["Staff Directory", "Staff Attendance", "Leave Management", "Teacher Work Diary", "Lesson Planning", "Syllabus Planning", "Subject Teacher Allocation"].map((mod) => (
          <span key={mod} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{mod}</span>
        ))}
      </div>

      {/* Add/Edit Criteria Modal */}
      {critModalOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 440, overflow: "hidden", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{critEditId ? "Edit Criteria" : "Add Evaluation Criteria"}</h3>
              <button type="button" onClick={() => setCritModalOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Criteria Name *</label><Input value={critForm.name} onChange={(e) => setCritForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Research Contribution" /></div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label>
                <select value={critForm.staffType} onChange={(e) => setCritForm((f) => ({ ...f, staffType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                  <option value="Teaching">Teaching</option>
                  <option value="Non-Teaching">Non-Teaching</option>
                </select>
              </div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Description</label><Textarea rows={3} value={critForm.description} onChange={(e) => setCritForm((f) => ({ ...f, description: e.target.value }))} /></div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label>
                <select value={critForm.status} onChange={(e) => setCritForm((f) => ({ ...f, status: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setCritModalOpen(false)}>Cancel</Button>
              <Button onClick={saveCriteriaModal}>Save Criteria</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
