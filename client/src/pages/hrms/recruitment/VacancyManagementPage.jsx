import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import {
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_VACANCIES,
} from "../../../data/hrmsMockData.js";

const TABS = [
  { id: "all", label: "All Vacancies" },
  { id: "open", label: "Open Vacancies" },
  { id: "draft", label: "Drafts" },
  { id: "closed", label: "Closed Vacancies" },
];

const STAFF_TYPE_OPTIONS = [
  { value: "ALL", label: "All Staff" },
  { value: "Teaching", label: "Teaching" },
  { value: "Non-Teaching", label: "Non-Teaching" },
];

const EMP_TYPE_OPTIONS = [
  { value: "ALL", label: "All Types" },
  { value: "Full-Time", label: "Full-Time" },
  { value: "Part-Time", label: "Part-Time" },
  { value: "Contract", label: "Contract" },
  { value: "Temporary", label: "Temporary" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "Draft", label: "Draft" },
  { value: "Open", label: "Open" },
  { value: "Closed", label: "Closed" },
  { value: "Expired", label: "Expired" },
];

const PAGE_SIZE = 5;

function fmtInr(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`;
}

function statusBadgeStyle(status) {
  if (status === "Open") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Draft") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (status === "Expired") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

const EMPTY_FORM = {
  vacancyId: "VAC-2026-AUTO",
  title: "",
  branch: "Main Campus",
  department: "",
  designation: "",
  staffType: "Teaching",
  positions: "1",
  employmentType: "Full-Time",
  minExp: "",
  maxExp: "",
  minSalary: "",
  maxSalary: "",
  joiningDate: "",
  qualification: "",
  specialisation: "",
  subject: "",
  classes: "",
  skills: "",
  description: "",
  responsibilities: "",
  additionalReq: "",
  startDate: "",
  deadline: "",
  contactEmail: "hr@greenwood.edu",
  contactNumber: "+91 20 2567 8901",
};

export default function VacancyManagementPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void academicYears; void user; void permissions;

  const navigate = useNavigate();
  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchLabel = activeBranch?.name || "Main Campus";
  const yearLabel = activeYear?.label || "2026-2027";

  const [mode, setMode] = useState("list"); // list | form
  const [activeTab, setActiveTab] = useState("all");
  const [vacancies, setVacancies] = useState(() => MOCK_VACANCIES);

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [empTypeFilter, setEmpTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  // Form, drawers, modals
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [previewVacancy, setPreviewVacancy] = useState(null);
  const [detailVacancy, setDetailVacancy] = useState(null);
  const [closeTarget, setCloseTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);

  const kpis = useMemo(() => ({
    total: vacancies.length,
    open: vacancies.filter((v) => v.status === "Open").length,
    apps: vacancies.reduce((a, v) => a + Number(v.applications || 0), 0),
    closed: vacancies.filter((v) => v.status === "Closed").length,
  }), [vacancies]);

  const filteredVacancies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vacancies.filter((v) => {
      if (activeTab === "open" && v.status !== "Open") return false;
      if (activeTab === "draft" && v.status !== "Draft") return false;
      if (activeTab === "closed" && v.status !== "Closed") return false;
      if (deptFilter && v.department !== deptFilter) return false;
      if (desigFilter && v.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && v.staffType !== staffTypeFilter) return false;
      if (empTypeFilter !== "ALL" && v.employmentType !== empTypeFilter) return false;
      if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
      if (q && !`${v.title} ${v.vacancyId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [vacancies, activeTab, deptFilter, desigFilter, staffTypeFilter, empTypeFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredVacancies.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredVacancies.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredVacancies, safePage]
  );

  const resetFilters = () => {
    setSearch("");
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setEmpTypeFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, branch: branchLabel, vacancyId: `VAC-2026-${String(vacancies.length + 1).padStart(3, "0")}` });
    setMode("form");
  };

  const openEditForm = (v) => {
    setEditingId(v.id);
    setForm({
      ...EMPTY_FORM,
      ...v,
      positions: String(v.positions || 1),
      minExp: String(v.minExp ?? ""),
      maxExp: String(v.maxExp ?? ""),
      minSalary: String(v.minSalary ?? ""),
      maxSalary: String(v.maxSalary ?? ""),
    });
    setMode("form");
  };

  const handleDuplicate = (v) => {
    const nextId = `VAC-2026-${String(vacancies.length + 1).padStart(3, "0")}`;
    setVacancies((prev) => [
      { ...v, id: `vac-tmp-${Date.now()}`, vacancyId: nextId, title: `${v.title} (Copy)`, applications: 0, shortlisted: 0, interviews: 0, selected: 0, publishedDate: "", status: "Draft" },
      ...prev,
    ]);
    setToast({ type: "success", message: `Duplicated as ${nextId} (Draft, temporary UI state).` });
  };

  const handleSaveDraft = () => {
    if (!form.title.trim()) {
      setToast({ type: "error", message: "Job Title is required." });
      return;
    }
    const payload = {
      ...form,
      positions: Number(form.positions || 1),
      minExp: Number(form.minExp || 0),
      maxExp: Number(form.maxExp || 0),
      minSalary: Number(form.minSalary || 0),
      maxSalary: Number(form.maxSalary || 0),
      status: "Draft",
    };
    if (editingId) {
      setVacancies((prev) => prev.map((v) => (v.id === editingId ? { ...v, ...payload } : v)));
    } else {
      setVacancies((prev) => [
        { id: `vac-tmp-${Date.now()}`, applications: 0, shortlisted: 0, interviews: 0, selected: 0, publishedDate: "", ...payload },
        ...prev,
      ]);
    }
    setMode("list");
    setToast({ type: "success", message: "Vacancy draft saved in temporary UI state (not published)." });
  };

  const confirmCloseVacancy = () => {
    if (!closeTarget) return;
    setVacancies((prev) => prev.map((v) => (v.id === closeTarget.id ? { ...v, status: "Closed" } : v)));
    setCloseTarget(null);
    setToast({ type: "success", message: `${closeTarget.vacancyId} marked as Closed (UI session only).` });
  };

  const PreviewModal = previewVacancy && (
    <div style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 640, maxHeight: "90vh", overflow: "auto", boxShadow: "0 20px 50px rgba(15,23,42,0.28)" }}>
        <div style={{ padding: "12px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#F8FAFC" }}>
          <strong style={{ fontSize: 14, color: "var(--heading)" }}>Job Advertisement Preview</strong>
          <button type="button" onClick={() => setPreviewVacancy(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}><X size={18} /></button>
        </div>
        <div style={{ padding: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, borderBottom: "2px solid #0F274A", paddingBottom: 14 }}>
            <div style={{ width: 50, height: 50, borderRadius: 10, background: "#0F274A", color: "#fff", fontWeight: 800, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>PS</div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0F274A" }}>{schoolName}</div>
              <div style={{ fontSize: 12, color: "#475569" }}>{previewVacancy.branch || branchLabel} · We Are Hiring</div>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <span style={{ fontSize: 11, fontWeight: 700, background: "#DBEAFE", color: "#1D4ED8", padding: "3px 9px", borderRadius: 999 }}>{previewVacancy.vacancyId}</span>
            <h2 style={{ margin: "8px 0 4px", fontSize: 22, color: "#0F172A" }}>{previewVacancy.title || "Untitled Position"}</h2>
            <div style={{ fontSize: 13, color: "#475569" }}>{previewVacancy.department || "—"} · {previewVacancy.employmentType} · {previewVacancy.positions || 1} Position(s)</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 16, fontSize: 12.5, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
            <div><strong>Qualification:</strong> {previewVacancy.qualification || "—"}</div>
            <div><strong>Experience:</strong> {previewVacancy.minExp || 0} – {previewVacancy.maxExp || 0} years</div>
            <div><strong>Salary Range:</strong> {previewVacancy.minSalary ? `${fmtInr(previewVacancy.minSalary)} – ${fmtInr(previewVacancy.maxSalary)}` : "As per school norms"}</div>
            <div><strong>Application Deadline:</strong> {previewVacancy.deadline || "—"}</div>
          </div>
          <div style={{ marginTop: 16, fontSize: 13, color: "#334155", lineHeight: 1.55 }}>
            <strong style={{ color: "#0F274A" }}>Job Description</strong>
            <p style={{ margin: "4px 0 12px" }}>{previewVacancy.description || "—"}</p>
            {previewVacancy.responsibilities && (
              <>
                <strong style={{ color: "#0F274A" }}>Roles &amp; Responsibilities</strong>
                <p style={{ margin: "4px 0 12px" }}>{previewVacancy.responsibilities}</p>
              </>
            )}
          </div>
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)", display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12.5, color: "#334155" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Mail size={14} /> {previewVacancy.contactEmail || "—"}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Phone size={14} /> {previewVacancy.contactNumber || "—"}</span>
          </div>
        </div>
      </div>
    </div>
  );

  // Full-Page Create / Edit Vacancy Form
  if (mode === "form") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>{editingId ? "Edit Vacancy" : "Create Vacancy"}</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>UI preview only — vacancies are stored in temporary React state and not published.</p>
          </div>
          <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back to Vacancies</Button>
        </div>

        {/* A. Basic Information */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>A. Basic Information</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vacancy ID</label><Input value={form.vacancyId} readOnly /></div>
            <div style={{ gridColumn: "span 2" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Job Title *</label><Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Senior Mathematics Teacher (TGT)" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Branch</label><Input value={form.branch} onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={deptOptions} value={form.department} onChange={(v) => setForm((f) => ({ ...f, department: v }))} placeholder="Select department" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Designation</label><SearchableSelect options={desigOptions} value={form.designation} onChange={(v) => setForm((f) => ({ ...f, designation: v }))} placeholder="Select designation" /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label>
              <select value={form.staffType} onChange={(e) => setForm((f) => ({ ...f, staffType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="Teaching">Teaching</option>
                <option value="Non-Teaching">Non-Teaching</option>
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Number of Positions</label><Input type="number" min="1" value={form.positions} onChange={(e) => setForm((f) => ({ ...f, positions: e.target.value }))} /></div>
          </div>
        </div>

        {/* B. Employment Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>B. Employment Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Employment Type</label>
              <select value={form.employmentType} onChange={(e) => setForm((f) => ({ ...f, employmentType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {["Full-Time", "Part-Time", "Contract", "Temporary"].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Min Experience (yrs)</label><Input type="number" value={form.minExp} onChange={(e) => setForm((f) => ({ ...f, minExp: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Max Experience (yrs)</label><Input type="number" value={form.maxExp} onChange={(e) => setForm((f) => ({ ...f, maxExp: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Min Salary (₹)</label><Input type="number" value={form.minSalary} onChange={(e) => setForm((f) => ({ ...f, minSalary: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Max Salary (₹)</label><Input type="number" value={form.maxSalary} onChange={(e) => setForm((f) => ({ ...f, maxSalary: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Expected Joining Date</label><Input type="date" value={form.joiningDate} onChange={(e) => setForm((f) => ({ ...f, joiningDate: e.target.value }))} /></div>
          </div>
        </div>

        {/* C. Academic Requirements */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>C. Academic Requirements</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Required Qualification</label><Input value={form.qualification} onChange={(e) => setForm((f) => ({ ...f, qualification: e.target.value }))} placeholder="e.g. M.Sc. + B.Ed." /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Specialisation</label><Input value={form.specialisation} onChange={(e) => setForm((f) => ({ ...f, specialisation: e.target.value }))} /></div>
            {form.staffType === "Teaching" && (
              <>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Subject (Teaching only)</label><Input value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} /></div>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Classes to Teach</label><Input value={form.classes} onChange={(e) => setForm((f) => ({ ...f, classes: e.target.value }))} placeholder="e.g. Class 6 – Class 10" /></div>
              </>
            )}
            <div style={{ gridColumn: "span 2" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Required Skills</label><Input value={form.skills} onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))} /></div>
          </div>
        </div>

        {/* D. Job Description */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>D. Job Description</h3>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Job Description</label><Textarea rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Roles and Responsibilities</label><Textarea rows={3} value={form.responsibilities} onChange={(e) => setForm((f) => ({ ...f, responsibilities: e.target.value }))} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Additional Requirements</label><Textarea rows={2} value={form.additionalReq} onChange={(e) => setForm((f) => ({ ...f, additionalReq: e.target.value }))} /></div>
        </div>

        {/* E. Application Settings */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>E. Application Settings</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Application Start Date</label><Input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Application Deadline</label><Input type="date" value={form.deadline} onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Contact Email</label><Input type="email" value={form.contactEmail} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Contact Number</label><Input value={form.contactNumber} onChange={(e) => setForm((f) => ({ ...f, contactNumber: e.target.value }))} /></div>
          </div>
        </div>

        {/* Sticky Bottom Bar */}
        <div style={{ position: "sticky", bottom: 0, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "flex-end", gap: 8, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
          <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <Button variant="secondary" onClick={handleSaveDraft}>Save Draft</Button>
          <Button variant="secondary" onClick={() => setPreviewVacancy(form)}><Eye size={14} /> Preview Vacancy</Button>
          <Button disabled title="Publishing vacancies requires backend integration"><Send size={14} /> Publish Vacancy</Button>
        </div>

        {PreviewModal}
        {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      </div>
    );
  }

  return (
    <div className="vm-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .vm-page .vm-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .vm-page .vm-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .vm-page .vm-filter-card input, .vm-page .vm-filter-card select { height: 38px; box-sizing: border-box; }
        .vm-page .vm-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .vm-page .vm-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .vm-page .vm-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .vm-page .vm-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Vacancy Management</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — no actual job publishing.</span>
          </div>
        </div>
        <Button onClick={openCreateForm}><Plus size={15} /> Create Vacancy</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="vm-kpi-grid">
        {[
          { label: "Total Vacancies", value: kpis.total, icon: Briefcase, bg: "#EFF6FF", color: "#1D4ED8", tab: "all" },
          { label: "Open Vacancies", value: kpis.open, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", tab: "open" },
          { label: "Total Applications", value: kpis.apps, icon: Users, bg: "#EEF2FF", color: "#4338CA", tab: "all" },
          { label: "Closed Vacancies", value: kpis.closed, icon: Lock, bg: "#F1F5F9", color: "#475569", tab: "closed" },
        ].map(({ label, value, icon: Icon, bg, color, tab }) => (
          <div key={label} className="vm-kpi-card" onClick={() => { setActiveTab(tab); setPage(1); }} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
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

      {/* Filters */}
      <div className="vm-filter-card" style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="vm-filter-grid">
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Vacancy</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by job title or vacancy ID..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Designation</label><SearchableSelect options={[{ value: "", label: "All Designations" }, ...desigOptions]} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label><SearchableSelect options={STAFF_TYPE_OPTIONS} value={staffTypeFilter} onChange={(v) => { setStaffTypeFilter(v || "ALL"); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Employment Type</label><SearchableSelect options={EMP_TYPE_OPTIONS} value={empTypeFilter} onChange={(v) => { setEmpTypeFilter(v || "ALL"); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label><SearchableSelect options={STATUS_OPTIONS} value={statusFilter} onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }} /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={14} /> Reset Filters</Button>
        </div>
      </div>

      {/* Vacancy Table */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                <th style={{ padding: "11px 12px" }}>Vacancy ID</th>
                <th style={{ padding: "11px 10px" }}>Job Title</th>
                <th style={{ padding: "11px 10px" }}>Department</th>
                <th style={{ padding: "11px 10px" }}>Staff Type</th>
                <th style={{ padding: "11px 10px" }}>Employment</th>
                <th style={{ padding: "11px 10px", textAlign: "center" }}>Positions</th>
                <th style={{ padding: "11px 10px", textAlign: "center" }}>Applications</th>
                <th style={{ padding: "11px 10px" }}>Published</th>
                <th style={{ padding: "11px 10px" }}>Deadline</th>
                <th style={{ padding: "11px 10px" }}>Status</th>
                <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length === 0 ? (
                <tr><td colSpan={11} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No vacancies match the selected filters.</td></tr>
              ) : (
                pagedRows.map((v) => {
                  const badge = statusBadgeStyle(v.status);
                  return (
                    <tr key={v.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600, color: "#1D4ED8", whiteSpace: "nowrap" }}>{v.vacancyId}</td>
                      <td style={{ padding: "10px 10px", fontWeight: 600, color: "var(--heading)" }}>{v.title}</td>
                      <td style={{ padding: "10px 10px", color: "#475569" }}>{v.department}</td>
                      <td style={{ padding: "10px 10px" }}>{v.staffType}</td>
                      <td style={{ padding: "10px 10px" }}>{v.employmentType}</td>
                      <td style={{ padding: "10px 10px", textAlign: "center", fontWeight: 600 }}>{v.positions}</td>
                      <td style={{ padding: "10px 10px", textAlign: "center", fontWeight: 600, color: "#1D4ED8" }}>{v.applications}</td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{v.publishedDate || "—"}</td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{v.deadline || "—"}</td>
                      <td style={{ padding: "10px 10px" }}>
                        <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>{v.status}</span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                          <button type="button" title="View Details" onClick={() => setDetailVacancy(v)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={13} /></button>
                          <button type="button" title="Edit Vacancy" onClick={() => openEditForm(v)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Pencil size={13} /></button>
                          <button type="button" title="View Applications" onClick={() => navigate(`/workspace/hrms/recruitment/applications?vacancy=${encodeURIComponent(v.vacancyId)}`)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#1D4ED8" }}><FileText size={13} /></button>
                          <button type="button" title="Duplicate Vacancy" onClick={() => handleDuplicate(v)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#475569" }}><Copy size={13} /></button>
                          <button type="button" title="Close Vacancy" disabled={v.status === "Closed"} onClick={() => setCloseTarget(v)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: v.status === "Closed" ? "not-allowed" : "pointer", color: v.status === "Closed" ? "#CBD5E1" : "#DC2626" }}><Lock size={13} /></button>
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

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Future Module Connectivity:</strong>
        {["Department & Designation", "Subject Management", "Classes & Sections", "Candidate Applications", "Interview & Selection", "Staff Onboarding", "Staff Directory"].map((m) => (
          <span key={m} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{m}</span>
        ))}
      </div>

      {/* Details Drawer */}
      <SideDrawer open={Boolean(detailVacancy)} onClose={() => setDetailVacancy(null)} title={detailVacancy ? `${detailVacancy.vacancyId} — ${detailVacancy.title}` : "Vacancy Details"} width={540}>
        {detailVacancy && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              {[
                ["Applications", detailVacancy.applications, "#EFF6FF", "#1D4ED8"],
                ["Shortlisted", detailVacancy.shortlisted, "#EEF2FF", "#4338CA"],
                ["Interviews", detailVacancy.interviews, "#FFF7ED", "#C2410C"],
                ["Selected", detailVacancy.selected, "#ECFDF5", "#047857"],
                ["Positions", detailVacancy.positions, "#F8FAFC", "#0F172A"],
                ["Remaining", Math.max(0, detailVacancy.positions - detailVacancy.selected), "#FEF2F2", "#B91C1C"],
              ].map(([lbl, val, bg, col]) => (
                <div key={lbl} style={{ background: bg, border: "1px solid var(--border)", borderRadius: 8, padding: 10, textAlign: "center" }}>
                  <div style={{ fontSize: 11, color: "#475569" }}>{lbl}</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: col }}>{val}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12.5 }}>
              <div><strong>Department:</strong> {detailVacancy.department}</div>
              <div><strong>Designation:</strong> {detailVacancy.designation}</div>
              <div><strong>Staff Type:</strong> {detailVacancy.staffType}</div>
              <div><strong>Employment:</strong> {detailVacancy.employmentType}</div>
              <div><strong>Experience:</strong> {detailVacancy.minExp}–{detailVacancy.maxExp} yrs</div>
              <div><strong>Salary:</strong> {fmtInr(detailVacancy.minSalary)}–{fmtInr(detailVacancy.maxSalary)}</div>
              <div><strong>Qualification:</strong> {detailVacancy.qualification}</div>
              <div><strong>Deadline:</strong> {detailVacancy.deadline || "—"}</div>
            </div>
            <div><strong>Job Description</strong><p style={{ margin: "4px 0 0", color: "#334155" }}>{detailVacancy.description || "—"}</p></div>
            <div style={{ display: "flex", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" onClick={() => setPreviewVacancy(detailVacancy)}><Eye size={14} /> Preview Ad</Button>
              <Button onClick={() => navigate(`/workspace/hrms/recruitment/applications?vacancy=${encodeURIComponent(detailVacancy.vacancyId)}`)}>View Applications</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Close Confirmation Modal */}
      {closeTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 420, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.22)" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700 }}>Close Vacancy?</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-muted)" }}>
              Mark <strong>{closeTarget.vacancyId}</strong> ({closeTarget.title}) as Closed in temporary UI state?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setCloseTarget(null)}>Cancel</Button>
              <Button onClick={confirmCloseVacancy} style={{ background: "#DC2626", borderColor: "#DC2626" }}>Confirm Close</Button>
            </div>
          </div>
        </div>
      )}

      {PreviewModal}
      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
