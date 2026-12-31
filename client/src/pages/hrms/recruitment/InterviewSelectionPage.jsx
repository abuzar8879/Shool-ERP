import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Ban,
  Calendar,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  List,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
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
  MOCK_INTERVIEWS,
  MOCK_STAFF,
  MOCK_VACANCIES,
} from "../../../data/hrmsMockData.js";

const TABS = [
  { id: "shortlisted", label: "Shortlisted Candidates" },
  { id: "scheduled", label: "Scheduled Interviews" },
  { id: "feedback", label: "Interview Feedback" },
  { id: "selection", label: "Final Selection" },
];

const ROUNDS = [
  "Initial Interview",
  "Technical Interview",
  "Teaching Demonstration",
  "HR Interview",
  "Principal Interview",
  "Final Interview",
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "Scheduled", label: "Scheduled" },
  { value: "Rescheduled", label: "Rescheduled" },
  { value: "Completed", label: "Completed" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "Absent", label: "Absent" },
];

const FEEDBACK_CRITERIA = [
  "Subject Knowledge",
  "Communication Skills",
  "Relevant Experience",
  "Problem Solving",
  "Teaching Demonstration",
  "Job-Specific Skills",
];

function badgeStyle(status) {
  if (status === "Selected" || status === "Completed") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Scheduled" || status === "Shortlisted") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (status === "Rescheduled" || status === "On Hold") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (status === "Rejected" || status === "Cancelled" || status === "Absent") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

export default function InterviewSelectionPage({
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

  const [activeTab, setActiveTab] = useState("shortlisted");
  const [viewMode, setViewMode] = useState("list"); // list | calendar
  const [interviews, setInterviews] = useState(() => MOCK_INTERVIEWS);

  // Filters
  const [search, setSearch] = useState("");
  const [vacancyFilter, setVacancyFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [roundFilter, setRoundFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Drawers & modals
  const [schedOpen, setSchedOpen] = useState(false);
  const [schedForm, setSchedForm] = useState({
    applicationId: "",
    round: "Initial Interview",
    date: "2027-01-05",
    startTime: "10:00",
    endTime: "10:45",
    mode: "In Person",
    venue: "Conference Room A",
    meetingLink: "",
    panel: [],
    leadInterviewer: "",
    instructions: "",
  });

  const [feedbackTarget, setFeedbackTarget] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({
    interviewer: "Dr. Meera Kulkarni",
    date: "2026-12-31",
    ratings: {},
    strengths: "",
    improvements: "",
    comments: "",
    recommendation: "Recommend for Next Round",
  });

  const [selectionTarget, setSelectionTarget] = useState(null);
  const [selectionForm, setSelectionForm] = useState({
    proposedSalary: "",
    employmentType: "Full-Time",
    joiningDate: "2027-04-01",
    reportingManager: "Principal",
    decisionBy: "Principal",
    decision: "Selected",
    remarks: "",
  });

  const [detailTarget, setDetailTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const candidateOptions = useMemo(() => MOCK_CANDIDATES.map((c) => ({ value: c.applicationId, label: `${c.name} (${c.applicationId})` })), []);
  const vacancyOptions = useMemo(() => MOCK_VACANCIES.map((v) => ({ value: v.vacancyId, label: `${v.vacancyId} — ${v.title}` })), []);
  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const selectedCand = useMemo(() => MOCK_CANDIDATES.find((c) => c.applicationId === schedForm.applicationId) || null, [schedForm.applicationId]);

  useEffect(() => {
    const cParam = searchParams.get("candidate");
    if (cParam && MOCK_CANDIDATES.some((c) => c.applicationId === cParam)) {
      setSchedForm((f) => ({ ...f, applicationId: cParam }));
      setSchedOpen(true);
    }
  }, [searchParams]);

  const kpis = useMemo(() => ({
    scheduled: interviews.filter((i) => i.status === "Scheduled" || i.status === "Rescheduled").length,
    completed: interviews.filter((i) => i.status === "Completed").length,
    selected: interviews.filter((i) => i.finalDecision === "Selected").length,
    rejected: interviews.filter((i) => i.finalDecision === "Rejected").length,
  }), [interviews]);

  const shortlistedCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MOCK_CANDIDATES.filter((c) => {
      if (c.status !== "Shortlisted" && c.status !== "Interview Scheduled") return false;
      if (vacancyFilter && c.vacancyId !== vacancyFilter) return false;
      if (deptFilter && c.department !== deptFilter) return false;
      if (q && !`${c.name} ${c.applicationId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, vacancyFilter, deptFilter]);

  const filteredInterviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return interviews.filter((i) => {
      if (vacancyFilter && i.vacancyId !== vacancyFilter) return false;
      if (deptFilter && i.department !== deptFilter) return false;
      if (roundFilter !== "ALL" && i.round !== roundFilter) return false;
      if (statusFilter !== "ALL" && i.status !== statusFilter) return false;
      if (dateFrom && i.date < dateFrom) return false;
      if (dateTo && i.date > dateTo) return false;
      if (q && !`${i.candidateName} ${i.applicationId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [interviews, vacancyFilter, deptFilter, roundFilter, statusFilter, dateFrom, dateTo, search]);

  const completedInterviews = useMemo(
    () => filteredInterviews.filter((i) => i.status === "Completed"),
    [filteredInterviews]
  );

  const resetFilters = () => {
    setSearch("");
    setVacancyFilter("");
    setDeptFilter("");
    setRoundFilter("ALL");
    setStatusFilter("ALL");
    setDateFrom("");
    setDateTo("");
  };

  const handleSchedule = () => {
    if (!selectedCand) {
      setToast({ type: "error", message: "Please select a candidate." });
      return;
    }
    const newInt = {
      id: `int-tmp-${Date.now()}`,
      applicationId: selectedCand.applicationId,
      candidateName: selectedCand.name,
      vacancyId: selectedCand.vacancyId,
      position: selectedCand.position,
      department: selectedCand.department,
      staffType: selectedCand.staffType,
      round: schedForm.round,
      date: schedForm.date,
      startTime: schedForm.startTime,
      endTime: schedForm.endTime,
      mode: schedForm.mode,
      venue: schedForm.venue,
      meetingLink: schedForm.meetingLink,
      panel: schedForm.panel.length ? schedForm.panel : [schedForm.leadInterviewer || "Principal"],
      leadInterviewer: schedForm.leadInterviewer || "Principal",
      instructions: schedForm.instructions,
      status: "Scheduled",
      feedbackSubmitted: false,
      feedback: null,
      finalDecision: "Pending",
      decisionDate: "",
    };
    setInterviews((prev) => [newInt, ...prev]);
    setSchedOpen(false);
    setActiveTab("scheduled");
    setToast({ type: "success", message: "Interview scheduled in temporary UI state (no emails sent)." });
  };

  const openFeedback = (rec) => {
    setFeedbackTarget(rec);
    setFeedbackForm({
      interviewer: rec.leadInterviewer || "Dr. Meera Kulkarni",
      date: rec.date || "2026-12-31",
      ratings: { ...(rec.feedback?.ratings || {}) },
      strengths: rec.feedback?.strengths || "",
      improvements: rec.feedback?.improvements || "",
      comments: rec.feedback?.comments || "",
      recommendation: rec.feedback?.recommendation || "Recommend for Next Round",
    });
  };

  const saveFeedbackDraft = () => {
    if (!feedbackTarget) return;
    setInterviews((prev) =>
      prev.map((i) =>
        i.id === feedbackTarget.id
          ? { ...i, status: "Completed", feedbackSubmitted: true, feedback: { ...feedbackForm } }
          : i
      )
    );
    setFeedbackTarget(null);
    setToast({ type: "success", message: "Feedback saved in temporary UI state." });
  };

  const confirmFinalSelection = () => {
    if (!selectionTarget) return;
    setInterviews((prev) =>
      prev.map((i) =>
        i.id === selectionTarget.id
          ? { ...i, finalDecision: selectionForm.decision, decisionDate: "2026-12-31" }
          : i
      )
    );
    setSelectionTarget(null);
    setToast({ type: "success", message: `Decision marked as "${selectionForm.decision}" in UI session state.` });
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    setInterviews((prev) => prev.map((i) => (i.id === cancelTarget.id ? { ...i, status: "Cancelled" } : i)));
    setCancelTarget(null);
    setToast({ type: "success", message: "Interview cancelled in temporary UI state." });
  };

  const togglePanelMember = (name) => {
    setSchedForm((f) => ({
      ...f,
      panel: f.panel.includes(name) ? f.panel.filter((p) => p !== name) : [...f.panel, name],
    }));
  };

  return (
    <div className="is-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .is-page .is-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .is-page .is-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .is-page .is-filter-card input, .is-page .is-filter-card select { height: 38px; box-sizing: border-box; }
        .is-page .is-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .is-page .is-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .is-page .is-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .is-page .is-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Interview &amp; Selection</h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview only — manual human selection decisions.</span>
          </div>
        </div>
        <Button onClick={() => setSchedOpen(true)}><Plus size={15} /> Schedule Interview</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="is-kpi-grid">
        {[
          { label: "Scheduled Interviews", value: kpis.scheduled, icon: CalendarCheck2, bg: "#EFF6FF", color: "#1D4ED8", tab: "scheduled" },
          { label: "Interviews Completed", value: kpis.completed, icon: ClipboardCheck, bg: "#EEF2FF", color: "#4338CA", tab: "feedback" },
          { label: "Selected Candidates", value: kpis.selected, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", tab: "selection" },
          { label: "Rejected Candidates", value: kpis.rejected, icon: UserX, bg: "#FEF2F2", color: "#B91C1C", tab: "selection" },
        ].map(({ label, value, icon: Icon, bg, color, tab }) => (
          <div key={label} className="is-kpi-card" onClick={() => setActiveTab(tab)} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setActiveTab(t.id)} style={{ background: active ? "#EFF6FF" : "transparent", color: active ? "#1D4ED8" : "#475569", border: "none", borderBottom: active ? "2px solid #1D4ED8" : "2px solid transparent", padding: "9px 14px", fontSize: 13.5, fontWeight: active ? 700 : 500, cursor: "pointer", borderRadius: "8px 8px 0 0" }}>
                {t.label}
              </button>
            );
          })}
        </div>
        {activeTab === "scheduled" && (
          <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
            <Button variant={viewMode === "list" ? "primary" : "secondary"} onClick={() => setViewMode("list")} style={{ padding: "5px 10px", fontSize: 12 }}><List size={13} /> List View</Button>
            <Button variant={viewMode === "calendar" ? "primary" : "secondary"} onClick={() => setViewMode("calendar")} style={{ padding: "5px 10px", fontSize: 12 }}><Calendar size={13} /> Calendar View</Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="is-filter-card" style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="is-filter-grid">
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Candidate</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search candidate name or application ID..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vacancy</label><SearchableSelect options={[{ value: "", label: "All Vacancies" }, ...vacancyOptions]} value={vacancyFilter} onChange={setVacancyFilter} /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Department</label><SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={setDeptFilter} /></div>
          {activeTab !== "shortlisted" && (
            <>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Interview Round</label><SearchableSelect options={[{ value: "ALL", label: "All Rounds" }, ...ROUNDS.map((r) => ({ value: r, label: r }))]} value={roundFilter} onChange={(v) => setRoundFilter(v || "ALL")} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label><SearchableSelect options={STATUS_OPTIONS} value={statusFilter} onChange={(v) => setStatusFilter(v || "ALL")} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>From Date</label><Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>To Date</label><Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></div>
            </>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={14} /> Reset Filters</Button>
        </div>
      </div>

      {/* Tab Content */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        {activeTab === "shortlisted" && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>App ID</th>
                  <th style={{ padding: "11px 10px" }}>Candidate</th>
                  <th style={{ padding: "11px 10px" }}>Applied Position</th>
                  <th style={{ padding: "11px 10px" }}>Qualification</th>
                  <th style={{ padding: "11px 10px" }}>Experience</th>
                  <th style={{ padding: "11px 10px" }}>Shortlisted Date</th>
                  <th style={{ padding: "11px 10px" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shortlistedCandidates.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No shortlisted candidates match your filters.</td></tr>
                ) : (
                  shortlistedCandidates.map((c) => {
                    const b = badgeStyle(c.status);
                    return (
                      <tr key={c.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px", fontWeight: 600, color: "#1D4ED8" }}>{c.applicationId}</td>
                        <td style={{ padding: "10px 10px", fontWeight: 600, color: "var(--heading)" }}>{c.name}</td>
                        <td style={{ padding: "10px 10px" }}>{c.position}</td>
                        <td style={{ padding: "10px 10px", color: "#475569" }}>{c.qualification}</td>
                        <td style={{ padding: "10px 10px" }}>{c.experienceYears ? `${c.experienceYears} yrs` : "Fresher"}</td>
                        <td style={{ padding: "10px 10px" }}>{c.applicationDate}</td>
                        <td style={{ padding: "10px 10px" }}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: b.bg, color: b.color, border: `1px solid ${b.border}` }}>{c.status}</span></td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>
                          <Button variant="secondary" onClick={() => { setSchedForm((f) => ({ ...f, applicationId: c.applicationId })); setSchedOpen(true); }} style={{ padding: "5px 10px", fontSize: 12 }}><CalendarPlus size={13} /> Schedule Interview</Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "scheduled" && viewMode === "list" && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Candidate</th>
                  <th style={{ padding: "11px 10px" }}>Position</th>
                  <th style={{ padding: "11px 10px" }}>Round</th>
                  <th style={{ padding: "11px 10px" }}>Date</th>
                  <th style={{ padding: "11px 10px" }}>Time</th>
                  <th style={{ padding: "11px 10px" }}>Mode</th>
                  <th style={{ padding: "11px 10px" }}>Panel</th>
                  <th style={{ padding: "11px 10px" }}>Status</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInterviews.length === 0 ? (
                  <tr><td colSpan={9} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No scheduled interviews found.</td></tr>
                ) : (
                  filteredInterviews.map((i) => {
                    const b = badgeStyle(i.status);
                    return (
                      <tr key={i.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--heading)" }}>{i.candidateName}<div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 400 }}>{i.applicationId}</div></td>
                        <td style={{ padding: "10px 10px" }}>{i.position}</td>
                        <td style={{ padding: "10px 10px" }}>{i.round}</td>
                        <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{i.date}</td>
                        <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{i.startTime} – {i.endTime}</td>
                        <td style={{ padding: "10px 10px" }}>{i.mode}</td>
                        <td style={{ padding: "10px 10px", color: "#475569" }}>{(i.panel || []).join(", ")}</td>
                        <td style={{ padding: "10px 10px" }}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: b.bg, color: b.color, border: `1px solid ${b.border}` }}>{i.status}</span></td>
                        <td style={{ padding: "10px 12px" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                            <button type="button" title="View Details" onClick={() => setDetailTarget(i)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={13} /></button>
                            <button type="button" title="Enter Feedback" onClick={() => openFeedback(i)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#1D4ED8" }}><ClipboardCheck size={13} /></button>
                            <button type="button" title="Cancel Interview" disabled={i.status === "Cancelled" || i.status === "Completed"} onClick={() => setCancelTarget(i)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#DC2626" }}><Ban size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "scheduled" && viewMode === "calendar" && (
          <div style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
            {filteredInterviews.map((i) => {
              const b = badgeStyle(i.status);
              return (
                <div key={i.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, background: "#F8FAFC" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8" }}>{i.date}</span>
                    <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 10.5, fontWeight: 600, background: b.bg, color: b.color }}>{i.status}</span>
                  </div>
                  <div style={{ fontWeight: 700, color: "#0F172A" }}>{i.candidateName}</div>
                  <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>{i.round} · {i.mode}</div>
                  <div style={{ fontSize: 11.5, color: "#64748B", marginTop: 4 }}>{i.startTime} – {i.endTime}</div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "feedback" && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Candidate</th>
                  <th style={{ padding: "11px 10px" }}>Position</th>
                  <th style={{ padding: "11px 10px" }}>Round</th>
                  <th style={{ padding: "11px 10px" }}>Date</th>
                  <th style={{ padding: "11px 10px" }}>Feedback Status</th>
                  <th style={{ padding: "11px 10px" }}>Recommendation</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInterviews.map((i) => (
                  <tr key={i.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 600 }}>{i.candidateName}</td>
                    <td style={{ padding: "10px 10px" }}>{i.position}</td>
                    <td style={{ padding: "10px 10px" }}>{i.round}</td>
                    <td style={{ padding: "10px 10px" }}>{i.date}</td>
                    <td style={{ padding: "10px 10px" }}>
                      <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: i.feedbackSubmitted ? "#DCFCE7" : "#FFEDD5", color: i.feedbackSubmitted ? "#15803D" : "#C2410C" }}>
                        {i.feedbackSubmitted ? "Submitted" : "Pending Feedback"}
                      </span>
                    </td>
                    <td style={{ padding: "10px 10px", color: "#334155" }}>{i.feedback?.recommendation || "—"}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right" }}>
                      <Button variant="secondary" onClick={() => openFeedback(i)} style={{ padding: "5px 10px", fontSize: 12 }}>
                        {i.feedbackSubmitted ? "View / Edit Feedback" : "Enter Feedback"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "selection" && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Candidate</th>
                  <th style={{ padding: "11px 10px" }}>Position</th>
                  <th style={{ padding: "11px 10px" }}>Department</th>
                  <th style={{ padding: "11px 10px" }}>Round</th>
                  <th style={{ padding: "11px 10px" }}>Recommendation</th>
                  <th style={{ padding: "11px 10px" }}>Final Decision</th>
                  <th style={{ padding: "11px 10px" }}>Decision Date</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {completedInterviews.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No completed interviews awaiting selection.</td></tr>
                ) : (
                  completedInterviews.map((i) => {
                    const b = badgeStyle(i.finalDecision);
                    return (
                      <tr key={i.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px", fontWeight: 600 }}>{i.candidateName}</td>
                        <td style={{ padding: "10px 10px" }}>{i.position}</td>
                        <td style={{ padding: "10px 10px", color: "#475569" }}>{i.department}</td>
                        <td style={{ padding: "10px 10px" }}>{i.round}</td>
                        <td style={{ padding: "10px 10px" }}>{i.feedback?.recommendation || "—"}</td>
                        <td style={{ padding: "10px 10px" }}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: b.bg, color: b.color, border: `1px solid ${b.border}` }}>{i.finalDecision}</span></td>
                        <td style={{ padding: "10px 10px" }}>{i.decisionDate || "—"}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                            <Button variant="secondary" onClick={() => setSelectionTarget(i)} style={{ padding: "5px 10px", fontSize: 12 }}><UserCheck size={13} /> Decide</Button>
                            {i.finalDecision === "Selected" && (
                              <Button onClick={() => navigate(`/workspace/hrms/recruitment/onboarding?candidate=${encodeURIComponent(i.applicationId)}`)} style={{ padding: "5px 10px", fontSize: 12 }}>Onboarding <ArrowRight size={13} /></Button>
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
        )}
      </div>

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Recruitment Workflow:</strong>
        <span>Vacancy Management → Candidate Applications → Shortlisting → Schedule Interview → Interview Feedback → Final Selection → Staff Onboarding</span>
      </div>

      {/* Schedule Interview Drawer */}
      <SideDrawer open={schedOpen} onClose={() => setSchedOpen(false)} title="Schedule Interview" width={540}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8", textTransform: "uppercase" }}>A. Candidate Details</div>
          <SearchableSelect options={candidateOptions} value={schedForm.applicationId} onChange={(v) => setSchedForm((f) => ({ ...f, applicationId: v }))} placeholder="Select candidate..." />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Application ID</label><Input value={selectedCand?.applicationId || ""} readOnly /></div>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Position</label><Input value={selectedCand?.position || ""} readOnly /></div>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Department</label><Input value={selectedCand?.department || ""} readOnly /></div>
            <div><label style={{ fontSize: 11, color: "var(--text-muted)" }}>Mobile</label><Input value={selectedCand?.mobile || ""} readOnly /></div>
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8", textTransform: "uppercase", marginTop: 4 }}>B. Interview Details</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Interview Round</label>
              <select value={schedForm.round} onChange={(e) => setSchedForm((f) => ({ ...f, round: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {ROUNDS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Interview Mode</label>
              <select value={schedForm.mode} onChange={(e) => setSchedForm((f) => ({ ...f, mode: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="In Person">In Person</option>
                <option value="Online">Online</option>
                <option value="Telephone">Telephone</option>
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Date</label><Input type="date" value={schedForm.date} onChange={(e) => setSchedForm((f) => ({ ...f, date: e.target.value }))} /></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Start</label><Input type="time" value={schedForm.startTime} onChange={(e) => setSchedForm((f) => ({ ...f, startTime: e.target.value }))} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>End</label><Input type="time" value={schedForm.endTime} onChange={(e) => setSchedForm((f) => ({ ...f, endTime: e.target.value }))} /></div>
            </div>
            <div style={{ gridColumn: "span 2" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Venue</label><Input value={schedForm.venue} onChange={(e) => setSchedForm((f) => ({ ...f, venue: e.target.value }))} /></div>
            {schedForm.mode === "Online" && (
              <div style={{ gridColumn: "span 2" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Meeting Link</label><Input value={schedForm.meetingLink} onChange={(e) => setSchedForm((f) => ({ ...f, meetingLink: e.target.value }))} placeholder="https://..." /></div>
            )}
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8", textTransform: "uppercase", marginTop: 4 }}>C. Interview Panel</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {MOCK_STAFF.slice(0, 6).map((s) => {
              const active = schedForm.panel.includes(s.name);
              return (
                <button key={s.id} type="button" onClick={() => togglePanelMember(s.name)} style={{ border: active ? "1px solid #1D4ED8" : "1px solid var(--border)", background: active ? "#EFF6FF" : "#fff", color: active ? "#1D4ED8" : "#334155", borderRadius: 999, padding: "4px 10px", fontSize: 11.5, fontWeight: 600, cursor: "pointer" }}>
                  {s.name}
                </button>
              );
            })}
          </div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Lead Interviewer</label><Input value={schedForm.leadInterviewer} onChange={(e) => setSchedForm((f) => ({ ...f, leadInterviewer: e.target.value }))} placeholder="e.g. Dr. Meera Kulkarni" /></div>
          <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Additional Instructions</label><Textarea rows={2} value={schedForm.instructions} onChange={(e) => setSchedForm((f) => ({ ...f, instructions: e.target.value }))} /></div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
            <Button variant="secondary" onClick={() => setSchedOpen(false)}>Cancel</Button>
            <Button onClick={handleSchedule}>Schedule Interview</Button>
          </div>
        </div>
      </SideDrawer>

      {/* Enter Feedback Drawer */}
      <SideDrawer open={Boolean(feedbackTarget)} onClose={() => setFeedbackTarget(null)} title={feedbackTarget ? `Interview Feedback — ${feedbackTarget.candidateName}` : "Feedback"} width={540}>
        {feedbackTarget && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontSize: 12.5 }}>
              <strong>{feedbackTarget.position}</strong> · {feedbackTarget.round} · {feedbackTarget.date}
            </div>
            {FEEDBACK_CRITERIA.filter((c) => c !== "Teaching Demonstration" || feedbackTarget.staffType === "Teaching").map((c) => {
              const cur = Number(feedbackForm.ratings[c] || 0);
              return (
                <div key={c} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600 }}>{c}</span>
                  <div style={{ display: "flex", gap: 4 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => setFeedbackForm((f) => ({ ...f, ratings: { ...f.ratings, [c]: n } }))} style={{ width: 28, height: 28, borderRadius: 6, border: cur === n ? "1.5px solid #1D4ED8" : "1px solid var(--border)", background: cur >= n && cur > 0 ? "#EFF6FF" : "#fff", color: cur >= n && cur > 0 ? "#1D4ED8" : "#64748B", fontWeight: 700, cursor: "pointer" }}>{n}</button>
                    ))}
                  </div>
                </div>
              );
            })}
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Strengths</label><Textarea rows={2} value={feedbackForm.strengths} onChange={(e) => setFeedbackForm((f) => ({ ...f, strengths: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Areas for Improvement</label><Textarea rows={2} value={feedbackForm.improvements} onChange={(e) => setFeedbackForm((f) => ({ ...f, improvements: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Interviewer Comments</label><Textarea rows={2} value={feedbackForm.comments} onChange={(e) => setFeedbackForm((f) => ({ ...f, comments: e.target.value }))} /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Recommendation</label>
              <select value={feedbackForm.recommendation} onChange={(e) => setFeedbackForm((f) => ({ ...f, recommendation: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="Recommend for Next Round">Recommend for Next Round</option>
                <option value="Recommend for Selection">Recommend for Selection</option>
                <option value="Hold">Hold</option>
                <option value="Recommend for Rejection">Recommend for Rejection</option>
              </select>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" onClick={() => setFeedbackTarget(null)}>Cancel</Button>
              <Button variant="secondary" onClick={saveFeedbackDraft}>Save Draft</Button>
              <Button onClick={saveFeedbackDraft}>Submit Feedback</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Final Selection Modal */}
      {selectionTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 480, overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Final Selection Decision</h3>
              <button type="button" onClick={() => setSelectionTarget(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
              <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                <div><strong>Candidate:</strong> {selectionTarget.candidateName}</div>
                <div><strong>Position:</strong> {selectionTarget.position} ({selectionTarget.department})</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Decision</label>
                  <select value={selectionForm.decision} onChange={(e) => setSelectionForm((f) => ({ ...f, decision: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                    <option value="Selected">Selected</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Proposed Salary (₹)</label><Input type="number" value={selectionForm.proposedSalary} onChange={(e) => setSelectionForm((f) => ({ ...f, proposedSalary: e.target.value }))} /></div>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Expected Joining</label><Input type="date" value={selectionForm.joiningDate} onChange={(e) => setSelectionForm((f) => ({ ...f, joiningDate: e.target.value }))} /></div>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Decision By</label><Input value={selectionForm.decisionBy} onChange={(e) => setSelectionForm((f) => ({ ...f, decisionBy: e.target.value }))} /></div>
              </div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Final Remarks</label><Textarea rows={2} value={selectionForm.remarks} onChange={(e) => setSelectionForm((f) => ({ ...f, remarks: e.target.value }))} /></div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setSelectionTarget(null)}>Cancel</Button>
              <Button onClick={confirmFinalSelection}>Save Decision</Button>
            </div>
          </div>
        </div>
      )}

      {/* Details Drawer */}
      <SideDrawer open={Boolean(detailTarget)} onClose={() => setDetailTarget(null)} title="Interview Details" width={460}>
        {detailTarget && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
            <div><strong>Candidate:</strong> {detailTarget.candidateName} ({detailTarget.applicationId})</div>
            <div><strong>Position:</strong> {detailTarget.position}</div>
            <div><strong>Round:</strong> {detailTarget.round}</div>
            <div><strong>Date &amp; Time:</strong> {detailTarget.date} · {detailTarget.startTime} – {detailTarget.endTime}</div>
            <div><strong>Mode:</strong> {detailTarget.mode}</div>
            <div><strong>Venue / Link:</strong> {detailTarget.venue || detailTarget.meetingLink || "—"}</div>
            <div><strong>Panel:</strong> {(detailTarget.panel || []).join(", ")}</div>
            <div><strong>Instructions:</strong> {detailTarget.instructions || "—"}</div>
          </div>
        )}
      </SideDrawer>

      {/* Cancel Modal */}
      {cancelTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 96, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 400, padding: 20 }}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700 }}>Cancel Interview?</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-muted)" }}>Cancel interview for <strong>{cancelTarget.candidateName}</strong> ({cancelTarget.round}) in temporary UI state?</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep</Button>
              <Button onClick={confirmCancel} style={{ background: "#DC2626", borderColor: "#DC2626" }}>Confirm Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
