import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Mail,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserX,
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
  MOCK_CANDIDATES,
  MOCK_DEPARTMENTS,
  MOCK_VACANCIES,
} from "../../../data/hrmsMockData.js";

const TABS = [
  { id: "all", label: "All Applications" },
  { id: "pending", label: "Pending Review" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "rejected", label: "Rejected" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "Pending Review", label: "Pending Review" },
  { value: "Shortlisted", label: "Shortlisted" },
  { value: "Interview Scheduled", label: "Interview Scheduled" },
  { value: "Selected", label: "Selected" },
  { value: "Rejected", label: "Rejected" },
  { value: "Withdrawn", label: "Withdrawn" },
];

const EXP_OPTIONS = [
  { value: "ALL", label: "All Experience" },
  { value: "0", label: "Fresher (0 yrs)" },
  { value: "1-3", label: "1 – 3 years" },
  { value: "4+", label: "4+ years" },
];

const PAGE_SIZE = 5;

function statusBadgeStyle(status) {
  if (status === "Shortlisted") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (status === "Interview Scheduled") return { bg: "#EEF2FF", color: "#4338CA", border: "#C7D2FE" };
  if (status === "Selected") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Rejected") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  if (status === "Withdrawn") return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
  return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
}

function mkInitials(name) {
  return String(name || "CA").replace(/^Dr\.\s*/i, "").split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

const EMPTY_FORM = {
  vacancyId: "",
  applicationDate: "2026-12-31",
  name: "",
  photoPreview: "",
  mobile: "",
  altMobile: "",
  email: "",
  address: "",
  city: "",
  state: "",
  pin: "",
  qualifications: [{ degree: "", specialisation: "", university: "", year: "", score: "" }],
  isExperienced: true,
  experienceYears: "",
  currentOrg: "",
  currentDesig: "",
  expectedSalary: "",
  noticePeriod: "",
  joiningDate: "",
  workHistory: [],
  skills: "",
  certifications: "",
  languages: "",
  subjects: "",
  additionalInfo: "",
  documents: [],
};

export default function CandidateApplicationsPage({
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

  const [mode, setMode] = useState("list"); // list | form
  const [activeTab, setActiveTab] = useState("all");
  const [candidates, setCandidates] = useState(() => MOCK_CANDIDATES);

  // Filters
  const [search, setSearch] = useState("");
  const [vacancyFilter, setVacancyFilter] = useState(() => searchParams.get("vacancy") || "");
  const [deptFilter, setDeptFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [qualFilter, setQualFilter] = useState("");
  const [expFilter, setExpFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const vParam = searchParams.get("vacancy");
    if (vParam) setVacancyFilter(vParam);
  }, [searchParams]);

  // Form, drawers & modals
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [profileCandidate, setProfileCandidate] = useState(null);
  const [resumeCandidate, setResumeCandidate] = useState(null);
  const [shortlistTarget, setShortlistTarget] = useState(null);
  const [shortlistComments, setShortlistComments] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectComments, setRejectComments] = useState("");
  const [toast, setToast] = useState(null);

  const vacancyOptions = useMemo(() => MOCK_VACANCIES.map((v) => ({ value: v.vacancyId, label: `${v.vacancyId} — ${v.title}` })), []);
  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const selectedVacancy = useMemo(() => MOCK_VACANCIES.find((v) => v.vacancyId === form.vacancyId) || null, [form.vacancyId]);

  const kpis = useMemo(() => ({
    total: candidates.length,
    pending: candidates.filter((c) => c.status === "Pending Review").length,
    shortlisted: candidates.filter((c) => c.status === "Shortlisted").length,
    rejected: candidates.filter((c) => c.status === "Rejected").length,
  }), [candidates]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const ql = qualFilter.trim().toLowerCase();
    return candidates.filter((c) => {
      if (activeTab === "pending" && c.status !== "Pending Review") return false;
      if (activeTab === "shortlisted" && c.status !== "Shortlisted") return false;
      if (activeTab === "rejected" && c.status !== "Rejected") return false;
      if (vacancyFilter && c.vacancyId !== vacancyFilter) return false;
      if (deptFilter && c.department !== deptFilter) return false;
      if (staffTypeFilter !== "ALL" && c.staffType !== staffTypeFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (ql && !String(c.qualification || "").toLowerCase().includes(ql)) return false;
      if (expFilter === "0" && c.experienceYears > 0) return false;
      if (expFilter === "1-3" && (c.experienceYears < 1 || c.experienceYears > 3)) return false;
      if (expFilter === "4+" && c.experienceYears < 4) return false;
      if (dateFrom && c.applicationDate < dateFrom) return false;
      if (dateTo && c.applicationDate > dateTo) return false;
      if (q && !`${c.name} ${c.applicationId} ${c.email} ${c.mobile}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [candidates, activeTab, vacancyFilter, deptFilter, staffTypeFilter, statusFilter, qualFilter, expFilter, dateFrom, dateTo, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE), [filteredRows, safePage]);

  const resetFilters = () => {
    setSearch("");
    setVacancyFilter("");
    setDeptFilter("");
    setStaffTypeFilter("ALL");
    setQualFilter("");
    setExpFilter("ALL");
    setDateFrom("");
    setDateTo("");
    setStatusFilter("ALL");
    setPage(1);
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, vacancyId: vacancyFilter || "" });
    setMode("form");
  };

  const openEditForm = (c) => {
    setEditingId(c.id);
    setForm({
      ...EMPTY_FORM,
      ...c,
      photoPreview: "",
      experienceYears: String(c.experienceYears ?? ""),
      expectedSalary: String(c.expectedSalary ?? ""),
      qualifications: c.qualifications?.length ? c.qualifications : [{ degree: c.qualification || "", specialisation: "", university: "", year: "", score: "" }],
      workHistory: c.workHistory || [],
      documents: c.documents || [],
    });
    setMode("form");
  };

  const handleSaveApplication = () => {
    if (!form.name.trim() || !form.vacancyId) {
      setToast({ type: "error", message: "Please select a Vacancy and enter Full Name." });
      return;
    }
    const vac = selectedVacancy || MOCK_VACANCIES.find((v) => v.vacancyId === form.vacancyId);
    const payload = {
      vacancyId: form.vacancyId,
      position: vac?.title || "",
      department: vac?.department || "",
      designation: vac?.designation || "",
      staffType: vac?.staffType || "Teaching",
      name: form.name.trim(),
      initials: mkInitials(form.name),
      avatarBg: "#DBEAFE",
      avatarColor: "#1D4ED8",
      mobile: form.mobile,
      altMobile: form.altMobile,
      email: form.email,
      address: form.address,
      city: form.city,
      state: form.state,
      pin: form.pin,
      applicationDate: form.applicationDate,
      qualification: form.qualifications[0]?.degree || "—",
      experienceYears: Number(form.experienceYears || 0),
      isExperienced: form.isExperienced,
      currentOrg: form.currentOrg,
      currentDesig: form.currentDesig,
      expectedSalary: Number(form.expectedSalary || 0),
      noticePeriod: form.noticePeriod,
      joiningDate: form.joiningDate,
      skills: form.skills,
      certifications: form.certifications,
      languages: form.languages,
      subjects: form.subjects,
      additionalInfo: form.additionalInfo,
      qualifications: form.qualifications,
      workHistory: form.workHistory,
      documents: form.documents,
      resumeName: form.documents.find((d) => d.name === "Resume / CV")?.fileName || "",
    };
    if (editingId) {
      setCandidates((prev) => prev.map((c) => (c.id === editingId ? { ...c, ...payload } : c)));
    } else {
      const nextId = `APP-REC-${String(candidates.length + 1).padStart(3, "0")}`;
      setCandidates((prev) => [
        { id: `cand-tmp-${Date.now()}`, applicationId: nextId, status: "Pending Review", timeline: [{ date: form.applicationDate, event: "Application Added (UI Preview)" }], reviewerComments: "", ...payload },
        ...prev,
      ]);
    }
    setMode("list");
    setToast({ type: "success", message: "Application saved in temporary UI state (not uploaded to server)." });
  };

  const confirmShortlist = () => {
    if (!shortlistTarget) return;
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === shortlistTarget.id
          ? {
              ...c,
              status: "Shortlisted",
              reviewerComments: shortlistComments || c.reviewerComments,
              timeline: [...(c.timeline || []), { date: "2026-12-31", event: "Manually Shortlisted (UI Session)" }],
            }
          : c
      )
    );
    setShortlistTarget(null);
    setShortlistComments("");
    setProfileCandidate(null);
    setToast({ type: "success", message: "Candidate marked as Shortlisted (UI session only)." });
  };

  const confirmReject = () => {
    if (!rejectTarget || !rejectReason.trim()) {
      setToast({ type: "error", message: "Please enter a rejection reason." });
      return;
    }
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === rejectTarget.id
          ? {
              ...c,
              status: "Rejected",
              reviewerComments: `${rejectReason}${rejectComments ? ` — ${rejectComments}` : ""}`,
              timeline: [...(c.timeline || []), { date: "2026-12-31", event: `Manually Rejected: ${rejectReason}` }],
            }
          : c
      )
    );
    setRejectTarget(null);
    setRejectReason("");
    setRejectComments("");
    setProfileCandidate(null);
    setToast({ type: "success", message: "Candidate marked as Rejected (UI session only)." });
  };

  const addLocalDoc = (docType, file) => {
    if (!file) return;
    setForm((f) => ({
      ...f,
      documents: [...f.documents.filter((d) => d.name !== docType || docType === "Other Supporting Documents"), { name: docType, fileName: file.name }],
    }));
  };

  // Dedicated Full-Page Form
  if (mode === "form") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>{editingId ? "Edit Candidate Application" : "Add Candidate Application"}</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>UI preview only — documents stay in browser memory and are not uploaded.</p>
          </div>
          <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back to Applications</Button>
        </div>

        {/* A. Vacancy Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>A. Vacancy Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div style={{ gridColumn: "span 2" }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vacancy *</label>
              <SearchableSelect options={vacancyOptions} value={form.vacancyId} onChange={(v) => setForm((f) => ({ ...f, vacancyId: v }))} placeholder="Select vacancy..." />
            </div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Job Title</label><Input value={selectedVacancy?.title || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Department</label><Input value={selectedVacancy?.department || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Designation</label><Input value={selectedVacancy?.designation || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>Staff Type</label><Input value={selectedVacancy?.staffType || ""} readOnly placeholder="Auto-filled" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Application Date</label><Input type="date" value={form.applicationDate} onChange={(e) => setForm((f) => ({ ...f, applicationDate: e.target.value }))} /></div>
          </div>
        </div>

        {/* B. Personal Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>B. Personal Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Full Name *</label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Mobile Number</label><Input value={form.mobile} onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Alternate Mobile</label><Input value={form.altMobile} onChange={(e) => setForm((f) => ({ ...f, altMobile: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email Address</label><Input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></div>
            <div style={{ gridColumn: "span 2" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Current Address</label><Input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>City</label><Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>State</label><Input value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>PIN Code</label><Input value={form.pin} onChange={(e) => setForm((f) => ({ ...f, pin: e.target.value }))} /></div>
          </div>
        </div>

        {/* C. Educational Qualifications */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>C. Educational Qualifications</h3>
            <Button variant="secondary" onClick={() => setForm((f) => ({ ...f, qualifications: [...f.qualifications, { degree: "", specialisation: "", university: "", year: "", score: "" }] }))}><Plus size={14} /> Add Qualification</Button>
          </div>
          {form.qualifications.map((q, idx) => (
            <div key={idx} style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1.2fr 0.7fr 0.8fr auto", gap: 8, marginBottom: 8, alignItems: "center" }}>
              <Input placeholder="Qualification" value={q.degree} onChange={(e) => setForm((f) => ({ ...f, qualifications: f.qualifications.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x)) }))} />
              <Input placeholder="Specialisation" value={q.specialisation} onChange={(e) => setForm((f) => ({ ...f, qualifications: f.qualifications.map((x, i) => (i === idx ? { ...x, specialisation: e.target.value } : x)) }))} />
              <Input placeholder="University" value={q.university} onChange={(e) => setForm((f) => ({ ...f, qualifications: f.qualifications.map((x, i) => (i === idx ? { ...x, university: e.target.value } : x)) }))} />
              <Input placeholder="Year" value={q.year} onChange={(e) => setForm((f) => ({ ...f, qualifications: f.qualifications.map((x, i) => (i === idx ? { ...x, year: e.target.value } : x)) }))} />
              <Input placeholder="% / CGPA" value={q.score} onChange={(e) => setForm((f) => ({ ...f, qualifications: f.qualifications.map((x, i) => (i === idx ? { ...x, score: e.target.value } : x)) }))} />
              <button type="button" disabled={form.qualifications.length === 1} onClick={() => setForm((f) => ({ ...f, qualifications: f.qualifications.filter((_, i) => i !== idx) }))} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "8px", cursor: "pointer", color: "#DC2626" }}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        {/* D. Work Experience */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>D. Work Experience</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Candidate Type</label>
              <select value={form.isExperienced ? "exp" : "fresher"} onChange={(e) => setForm((f) => ({ ...f, isExperienced: e.target.value === "exp" }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="exp">Experienced</option>
                <option value="fresher">Fresher</option>
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Total Experience (yrs)</label><Input type="number" disabled={!form.isExperienced} value={form.experienceYears} onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Current Organisation</label><Input disabled={!form.isExperienced} value={form.currentOrg} onChange={(e) => setForm((f) => ({ ...f, currentOrg: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Current Designation</label><Input disabled={!form.isExperienced} value={form.currentDesig} onChange={(e) => setForm((f) => ({ ...f, currentDesig: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Expected Salary (₹)</label><Input type="number" value={form.expectedSalary} onChange={(e) => setForm((f) => ({ ...f, expectedSalary: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Notice Period</label><Input value={form.noticePeriod} onChange={(e) => setForm((f) => ({ ...f, noticePeriod: e.target.value }))} placeholder="e.g. 30 Days" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Available Joining Date</label><Input type="date" value={form.joiningDate} onChange={(e) => setForm((f) => ({ ...f, joiningDate: e.target.value }))} /></div>
          </div>
        </div>

        {/* E. Skills & F. Documents */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>E. Skills &amp; Additional Info</h3>
            <div><label style={{ fontSize: 12, fontWeight: 600 }}>Skills</label><Input value={form.skills} onChange={(e) => setForm((f) => ({ ...f, skills: e.target.value }))} /></div>
            <div><label style={{ fontSize: 12, fontWeight: 600 }}>Certifications</label><Input value={form.certifications} onChange={(e) => setForm((f) => ({ ...f, certifications: e.target.value }))} /></div>
            <div><label style={{ fontSize: 12, fontWeight: 600 }}>Languages Known</label><Input value={form.languages} onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))} /></div>
            {selectedVacancy?.staffType !== "Non-Teaching" && (
              <div><label style={{ fontSize: 12, fontWeight: 600 }}>Teaching Subjects</label><Input value={form.subjects} onChange={(e) => setForm((f) => ({ ...f, subjects: e.target.value }))} /></div>
            )}
            <div><label style={{ fontSize: 12, fontWeight: 600 }}>Additional Information</label><Textarea rows={2} value={form.additionalInfo} onChange={(e) => setForm((f) => ({ ...f, additionalInfo: e.target.value }))} /></div>
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>F. Document Upload (Browser Memory Only)</h3>
            {["Resume / CV", "Educational Certificates", "Experience Certificates", "Other Supporting Documents"].map((docType) => {
              const existing = form.documents.find((d) => d.name === docType);
              return (
                <div key={docType} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "8px 10px", background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12.5 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{docType}</div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{existing ? existing.fileName : "No file selected"}</div>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "#fff", cursor: "pointer", fontSize: 11.5, fontWeight: 600 }}>
                      <Upload size={12} /> Select
                      <input type="file" hidden onChange={(e) => addLocalDoc(docType, e.target.files?.[0])} />
                    </label>
                    {existing && (
                      <button type="button" onClick={() => setForm((f) => ({ ...f, documents: f.documents.filter((d) => d !== existing) }))} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px", color: "#DC2626", cursor: "pointer" }}><Trash2 size={12} /></button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div style={{ position: "sticky", bottom: 0, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "flex-end", gap: 8, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
          <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <Button variant="secondary" onClick={() => setToast({ type: "success", message: "Application preview ready in form above." })}><Eye size={14} /> Preview Application</Button>
          <Button onClick={handleSaveApplication}>Save Application</Button>
        </div>

        {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      </div>
    );
  }

  return (
    <div className="ca-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .ca-page .ca-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .ca-page .ca-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; align-items: end; }
        .ca-page .ca-filter-card input, .ca-page .ca-filter-card select { height: 38px; box-sizing: border-box; }
        .ca-page .ca-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .ca-page .ca-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .ca-page .ca-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .ca-page .ca-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Candidate Applications</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — manual review &amp; temporary React state.</span>
          </div>
        </div>
        <Button onClick={openAddForm}><Plus size={15} /> Add Application</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="ca-kpi-grid">
        {[
          { label: "Total Applications", value: kpis.total, icon: Users, bg: "#EFF6FF", color: "#1D4ED8", tab: "all" },
          { label: "Pending Review", value: kpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C", tab: "pending" },
          { label: "Shortlisted Candidates", value: kpis.shortlisted, icon: CheckCircle2, bg: "#EEF2FF", color: "#4338CA", tab: "shortlisted" },
          { label: "Rejected Candidates", value: kpis.rejected, icon: UserX, bg: "#FEF2F2", color: "#B91C1C", tab: "rejected" },
        ].map(({ label, value, icon: Icon, bg, color, tab }) => (
          <div key={label} className="ca-kpi-card" onClick={() => { setActiveTab(tab); setPage(1); }} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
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
      <div className="ca-filter-card" style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="ca-filter-grid">
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Candidate</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name, application ID, email or mobile..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vacancy</label><SearchableSelect options={[{ value: "", label: "All Vacancies" }, ...vacancyOptions]} value={vacancyFilter} onChange={(v) => { setVacancyFilter(v); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Staff Type</label><SearchableSelect options={[{ value: "ALL", label: "All Staff" }, { value: "Teaching", label: "Teaching" }, { value: "Non-Teaching", label: "Non-Teaching" }]} value={staffTypeFilter} onChange={(v) => { setStaffTypeFilter(v || "ALL"); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Qualification</label><Input value={qualFilter} onChange={(e) => { setQualFilter(e.target.value); setPage(1); }} placeholder="e.g. M.Sc., B.Ed." /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Experience</label><SearchableSelect options={EXP_OPTIONS} value={expFilter} onChange={(v) => { setExpFilter(v || "ALL"); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>From Date</label><Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>To Date</label><Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label><SearchableSelect options={STATUS_OPTIONS} value={statusFilter} onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }} /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={14} /> Reset Filters</Button>
        </div>
      </div>

      {/* Applications Table */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                <th style={{ padding: "11px 12px" }}>App ID</th>
                <th style={{ padding: "11px 10px" }}>Candidate</th>
                <th style={{ padding: "11px 10px" }}>Applied Position</th>
                <th style={{ padding: "11px 10px" }}>Qualification</th>
                <th style={{ padding: "11px 10px" }}>Experience</th>
                <th style={{ padding: "11px 10px" }}>Mobile</th>
                <th style={{ padding: "11px 10px" }}>Date</th>
                <th style={{ padding: "11px 10px" }}>Resume</th>
                <th style={{ padding: "11px 10px" }}>Status</th>
                <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length === 0 ? (
                <tr><td colSpan={10} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No candidate applications match the selected filters.</td></tr>
              ) : (
                pagedRows.map((c) => {
                  const badge = statusBadgeStyle(c.status);
                  return (
                    <tr key={c.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600, color: "#1D4ED8", whiteSpace: "nowrap" }}>{c.applicationId}</td>
                      <td style={{ padding: "10px 10px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 30, height: 30, borderRadius: "50%", background: c.avatarBg, color: c.avatarColor, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{c.initials}</div>
                          <span style={{ fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>{c.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: "10px 10px" }}>{c.position}</td>
                      <td style={{ padding: "10px 10px", color: "#475569" }}>{c.qualification}</td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{c.experienceYears ? `${c.experienceYears} yrs` : "Fresher"}</td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{c.mobile}</td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{c.applicationDate}</td>
                      <td style={{ padding: "10px 10px" }}>
                        {c.resumeName ? (
                          <button type="button" onClick={() => setResumeCandidate(c)} style={{ border: "none", background: "none", color: "#1D4ED8", fontWeight: 600, cursor: "pointer", padding: 0, display: "inline-flex", alignItems: "center", gap: 4 }}><FileText size={13} /> View</button>
                        ) : "—"}
                      </td>
                      <td style={{ padding: "10px 10px" }}>
                        <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`, whiteSpace: "nowrap" }}>{c.status}</span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                          <button type="button" title="View Application" onClick={() => setProfileCandidate(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={13} /></button>
                          <button type="button" title="Edit Application" onClick={() => openEditForm(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Pencil size={13} /></button>
                          <button type="button" title="Shortlist" disabled={c.status === "Shortlisted" || c.status === "Selected" || c.status === "Rejected"} onClick={() => setShortlistTarget(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#15803D" }}><UserCheck size={13} /></button>
                          <button type="button" title="Schedule Interview" onClick={() => navigate(`/workspace/hrms/recruitment/interviews?candidate=${encodeURIComponent(c.applicationId)}`)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#1D4ED8" }}><CalendarPlus size={13} /></button>
                          <button type="button" title="Reject Application" disabled={c.status === "Rejected" || c.status === "Selected"} onClick={() => setRejectTarget(c)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#DC2626" }}><UserX size={13} /></button>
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
        {["Vacancy Management", "Department & Designation", "Subject Management", "Interview & Selection", "Staff Onboarding", "Staff Directory", "Communication"].map((m) => (
          <span key={m} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{m}</span>
        ))}
      </div>

      {/* Candidate Profile Drawer */}
      <SideDrawer open={Boolean(profileCandidate)} onClose={() => setProfileCandidate(null)} title={profileCandidate ? `${profileCandidate.name} (${profileCandidate.applicationId})` : "Candidate Profile"} width={580}>
        {profileCandidate && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13, paddingBottom: 70 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "center", background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 10, padding: 12 }}>
              <div style={{ width: 52, height: 52, borderRadius: "50%", background: profileCandidate.avatarBg, color: profileCandidate.avatarColor, fontSize: 18, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{profileCandidate.initials}</div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>{profileCandidate.name}</div>
                <div style={{ fontSize: 12.5, color: "#475569" }}>{profileCandidate.position} · {profileCandidate.department}</div>
                <div style={{ display: "flex", gap: 12, marginTop: 4, fontSize: 12, color: "#334155" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Phone size={12} /> {profileCandidate.mobile}</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Mail size={12} /> {profileCandidate.email}</span>
                </div>
              </div>
            </div>

            <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
              <strong>Educational Qualifications</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, color: "#334155" }}>
                {(profileCandidate.qualifications || []).map((q, i) => <li key={i}>{q.degree} ({q.specialisation}) — {q.university}, {q.year} [{q.score}]</li>)}
              </ul>
            </div>

            <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
              <strong>Experience &amp; Skills</strong>
              <p style={{ margin: "4px 0 0", color: "#334155" }}>Experience: {profileCandidate.experienceYears ? `${profileCandidate.experienceYears} years` : "Fresher"} · Current: {profileCandidate.currentOrg || "—"}</p>
              <p style={{ margin: "4px 0 0", color: "#334155" }}>Skills: {profileCandidate.skills || "—"}</p>
            </div>

            <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
              <strong>Application Status Timeline</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18, color: "#334155" }}>
                {(profileCandidate.timeline || []).map((t, i) => <li key={i}><strong>{t.date}:</strong> {t.event}</li>)}
              </ul>
            </div>

            {profileCandidate.reviewerComments && (
              <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: 10, fontSize: 12.5 }}>
                <strong>Reviewer Comments:</strong> {profileCandidate.reviewerComments}
              </div>
            )}

            <div style={{ position: "sticky", bottom: -16, margin: "0 -16px -16px", background: "#fff", borderTop: "1px solid var(--border)", padding: "12px 16px", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setRejectTarget(profileCandidate)} style={{ color: "#DC2626" }}>Reject</Button>
              <Button variant="secondary" onClick={() => navigate(`/workspace/hrms/recruitment/interviews?candidate=${encodeURIComponent(profileCandidate.applicationId)}`)}>Schedule Interview</Button>
              <Button onClick={() => setShortlistTarget(profileCandidate)}>Shortlist</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Resume Preview Modal */}
      {resumeCandidate && (
        <div style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 540, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>Resume Preview — {resumeCandidate.resumeName}</strong>
              <button type="button" onClick={() => setResumeCandidate(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ padding: 36, textAlign: "center", background: "#F8FAFC", color: "#475569" }}>
              <FileText size={36} color="#1D4ED8" style={{ margin: "0 auto 10px" }} />
              <div style={{ fontWeight: 600, color: "#0F172A" }}>{resumeCandidate.name} — {resumeCandidate.position}</div>
              <p style={{ fontSize: 12.5, marginTop: 6 }}>UI preview placeholder for <strong>{resumeCandidate.resumeName}</strong>. Server file storage is pending backend integration.</p>
            </div>
          </div>
        </div>
      )}

      {/* Shortlist Modal */}
      {shortlistTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 96, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 440, padding: 20 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 700 }}>Shortlist Candidate</h3>
            <div style={{ fontSize: 13, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10, marginBottom: 12 }}>
              <div><strong>Candidate:</strong> {shortlistTarget.name}</div>
              <div><strong>Position:</strong> {shortlistTarget.position}</div>
            </div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Reviewer Comments</label>
            <Textarea rows={3} value={shortlistComments} onChange={(e) => setShortlistComments(e.target.value)} placeholder="Optional review notes..." />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setShortlistTarget(null)}>Cancel</Button>
              <Button onClick={confirmShortlist}>Confirm Shortlist</Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 96, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 440, padding: 20 }}>
            <h3 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 700, color: "#B91C1C" }}>Reject Application</h3>
            <div style={{ fontSize: 13, background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: 10, marginBottom: 12 }}>
              <div><strong>Candidate:</strong> {rejectTarget.name}</div>
              <div><strong>Position:</strong> {rejectTarget.position}</div>
            </div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Rejection Reason *</label>
            <Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="e.g. Insufficient experience / missing degree" />
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, margin: "10px 0 4px" }}>Internal Comments</label>
            <Textarea rows={2} value={rejectComments} onChange={(e) => setRejectComments(e.target.value)} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button onClick={confirmReject} style={{ background: "#DC2626", borderColor: "#DC2626" }}>Confirm Rejection</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
