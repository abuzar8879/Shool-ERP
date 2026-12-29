import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Eye,
  FileSpreadsheet,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getActiveSubjectsForClass, getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllocationsBySection } from "../../data/subjectTeacherAllocationStore.js";
import { getAllTeachers, getTeacherById } from "../../data/teacherStore.js";
import { getEnrolledStudents, getStudentInitials } from "../../data/studentDirectoryStore.js";
import {
  DIFFICULTY_LEVELS,
  QUESTION_TYPES,
  duplicateQuestion,
  getQuestions,
  saveQuestion,
  subscribeQuestionBank,
  toggleQuestionActive,
} from "../../data/questionBankStore.js";
import {
  closeQuizById,
  deleteDraftQuiz,
  deriveQuizStatus,
  duplicateQuiz,
  extendQuizDeadline,
  getAttemptsForQuiz,
  getQuizStats,
  getQuizTotalMarks,
  getQuizzes,
  publishQuizById,
  resolveQuizAssignedStudentIds,
  saveQuiz,
  subscribeQuizStore,
} from "../../data/quizStore.js";

function uid(p) {
  return `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function nowLocal(offsetHours = 0) {
  const d = new Date(Date.now() + offsetHours * 3600 * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function statusPill(st) {
  if (st === "Active") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  if (st === "Scheduled") return { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe" };
  if (st === "Closed") return { bg: "#e2e8f0", color: "#334155", border: "#cbd5e1" };
  return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
}

function emptyQuestion(className = "", subjectId = "") {
  return {
    id: uid("q"),
    className,
    subjectId,
    chapter: "",
    topic: "",
    questionType: "Multiple Choice (Single Answer)",
    text: "",
    options: ["", "", "", ""],
    correctAnswer: "",
    marks: 2,
    explanation: "",
    difficulty: "Medium",
  };
}

export default function QuizzesPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("manage"); // manage | create | bank
  const [step, setStep] = useState(1);

  // Filters (Manage)
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 4-step Quiz form
  const [editingId, setEditingId] = useState("");
  const [qClass, setQClass] = useState("");
  const [qSections, setQSections] = useState([]);
  const [qSubjectId, setQSubjectId] = useState("");
  const [qTitle, setQTitle] = useState("");
  const [qInstructions, setQInstructions] = useState("");
  const [qStartAt, setQStartAt] = useState(() => nowLocal(0));
  const [qEndAt, setQEndAt] = useState(() => nowLocal(72));
  const [qDuration, setQDuration] = useState(20);
  const [qPassingMarks, setQPassingMarks] = useState("");
  const [qQuestions, setQQuestions] = useState([]);
  const [qAssignMode, setQAssignMode] = useState("SELECTED_SECTIONS");
  const [qSelectedStudents, setQSelectedStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [settings, setSettings] = useState({
    shuffleQuestions: false,
    shuffleOptions: false,
    allowMultipleAttempts: false,
    maxAttempts: 2,
    negativeMarking: false,
    negativeMarksPerWrong: 0.5,
    showResultImmediately: true,
    showAnswersAfterClose: true,
    allowPreviousNav: true,
  });

  // Question editor modal (used in Step 2 & Question Bank)
  const [qModal, setQModal] = useState(null); // { mode: 'quiz' | 'bank', index?, data }
  const [qbPickerOpen, setQbPickerOpen] = useState(false);
  const [qbPickedIds, setQbPickedIds] = useState([]);
  const [qbFilterSubject, setQbFilterSubject] = useState("ALL");
  const [qbFilterType, setQbFilterType] = useState("ALL");
  const [qbFilterDiff, setQbFilterDiff] = useState("ALL");
  const [qbSearch, setQbSearch] = useState("");

  // Results / Extend / Publish / Preview
  const [resultsQuiz, setResultsQuiz] = useState(null);
  const [previewQuiz, setPreviewQuiz] = useState(null);
  const [extendModal, setExtendModal] = useState(null);
  const [newEndAt, setNewEndAt] = useState("");
  const [publishConfirm, setPublishConfirm] = useState(null);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const u1 = subscribeQuizStore(() => setTick((v) => v + 1));
    const u2 = subscribeQuestionBank(() => setTick((v) => v + 1));
    return () => { u1(); u2(); };
  }, []);
  useEffect(() => { if (activeYear?.id) setFilterYear(activeYear.id); }, [activeYear?.id]);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }]),
    [academicYears, activeYear]
  );
  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: filterYear || activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, filterYear, activeYear?.id]
  );

  const allSubjects = useMemo(() => getAllSubjects(), [tick]);
  const enrolledStudents = useMemo(() => getEnrolledStudents().filter((s) => s.status === "Active"), [tick]);
  const allQuizzes = useMemo(() => getQuizzes(scope), [scope, tick]);
  const filteredQuizzes = useMemo(
    () => getQuizzes(scope, { className: filterClass, subjectId: filterSubject, status: filterStatus, search }),
    [scope, filterClass, filterSubject, filterStatus, search, tick]
  );
  const paginatedQuizzes = useMemo(
    () => filteredQuizzes.slice((page - 1) * pageSize, page * pageSize),
    [filteredQuizzes, page, pageSize]
  );
  const bankQuestions = useMemo(
    () => getQuestions(scope, { subjectId: qbFilterSubject, questionType: qbFilterType, difficulty: qbFilterDiff, search: qbSearch, includeInactive: true }),
    [scope, qbFilterSubject, qbFilterType, qbFilterDiff, qbSearch, tick]
  );

  const summary = useMemo(() => {
    const sts = allQuizzes.map((q) => deriveQuizStatus(q));
    return {
      total: allQuizzes.length,
      active: sts.filter((s) => s === "Active").length,
      scheduled: sts.filter((s) => s === "Scheduled").length,
      completed: sts.filter((s) => s === "Closed").length,
    };
  }, [allQuizzes]);

  const qSectionOptions = useMemo(() => (classList.find((c) => c.name === qClass)?.sections || []).map((s) => s.name), [classList, qClass]);
  const qSubjects = useMemo(() => (qClass ? getActiveSubjectsForClass(qClass, scope.academicYearId) : allSubjects), [qClass, scope.academicYearId, allSubjects]);
  const autoTeacher = useMemo(() => {
    const sec = qSections[0] || qSectionOptions[0] || "";
    if (!qClass || !sec || !qSubjectId) return null;
    const alloc = getAllocationsBySection(qClass, sec, scope).find((a) => a.subjectId === qSubjectId);
    return alloc ? getTeacherById(alloc.teacherId) : null;
  }, [qClass, qSections, qSectionOptions, qSubjectId, scope]);

  const totalQuizMarks = useMemo(() => getQuizTotalMarks(qQuestions), [qQuestions]);
  const eligibleStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return enrolledStudents
      .filter((s) => !qClass || s.className === qClass)
      .filter((s) => qSections.length === 0 || qSections.includes(s.section))
      .filter((s) => !q || `${s.fullName} ${s.admissionNo} ${s.rollNo}`.toLowerCase().includes(q));
  }, [enrolledStudents, qClass, qSections, studentSearch]);

  const assignedCount = useMemo(
    () => resolveQuizAssignedStudentIds({ className: qClass, sectionNames: qSections, assignMode: qAssignMode, selectedStudentIds: qSelectedStudents }).length,
    [qClass, qSections, qAssignMode, qSelectedStudents]
  );

  const resetForm = () => {
    setEditingId(""); setStep(1); setQClass(""); setQSections([]); setQSubjectId("");
    setQTitle(""); setQInstructions(""); setQStartAt(nowLocal(0)); setQEndAt(nowLocal(72));
    setQDuration(20); setQPassingMarks(""); setQQuestions([]); setQAssignMode("SELECTED_SECTIONS");
    setQSelectedStudents([]); setFormError("");
  };

  const handleEditQuiz = (qz) => {
    setEditingId(qz.id); setQClass(qz.className || ""); setQSections(qz.sectionNames || []);
    setQSubjectId(qz.subjectId || ""); setQTitle(qz.title || ""); setQInstructions(qz.instructions || "");
    setQStartAt((qz.startAt || "").slice(0, 16) || nowLocal(0)); setQEndAt((qz.endAt || "").slice(0, 16) || nowLocal(72));
    setQDuration(qz.durationMinutes || 20); setQPassingMarks(qz.passingMarks ?? "");
    setQQuestions(JSON.parse(JSON.stringify(qz.questions || [])));
    setQAssignMode(qz.assignMode || "SELECTED_SECTIONS"); setQSelectedStudents(qz.selectedStudentIds || []);
    setSettings({
      shuffleQuestions: Boolean(qz.shuffleQuestions),
      shuffleOptions: Boolean(qz.shuffleOptions),
      allowMultipleAttempts: Boolean(qz.allowMultipleAttempts),
      maxAttempts: qz.maxAttempts || 2,
      negativeMarking: Boolean(qz.negativeMarking),
      negativeMarksPerWrong: qz.negativeMarksPerWrong ?? 0.5,
      showResultImmediately: qz.showResultImmediately !== false,
      showAnswersAfterClose: qz.showAnswersAfterClose !== false,
      allowPreviousNav: qz.allowPreviousNav !== false,
    });
    setStep(1); setFormError(""); setTab("create");
  };

  const handleSaveQuiz = (publish = false) => {
    setFormError("");
    try {
      saveQuiz({
        data: {
          id: editingId,
          schoolId: scope.schoolId,
          branchId: scope.branchId,
          academicYearId: scope.academicYearId,
          className: qClass,
          sectionNames: qSections,
          subjectId: qSubjectId,
          teacherId: autoTeacher?.id || "",
          title: qTitle,
          instructions: qInstructions,
          startAt: qStartAt,
          endAt: qEndAt,
          durationMinutes: Number(qDuration),
          passingMarks: qPassingMarks === "" ? null : Number(qPassingMarks),
          questions: qQuestions,
          assignMode: qAssignMode,
          selectedStudentIds: qSelectedStudents,
          ...settings,
        },
        publish,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setPublishConfirm(null);
      resetForm();
      setTab("manage");
      setToast({ type: "success", message: publish ? "Quiz published and available to assigned students." : "Quiz saved as draft." });
    } catch (err) {
      setPublishConfirm(null);
      setFormError(err.message);
    }
  };

  const handleSaveQModal = () => {
    if (!qModal) return;
    if (!String(qModal.data.text || "").trim()) { setToast({ type: "error", message: "Question text is required." }); return; }
    if (Number(qModal.data.marks) <= 0) { setToast({ type: "error", message: "Marks must be greater than 0." }); return; }
    if (qModal.mode === "bank") {
      try {
        saveQuestion(qModal.data, scope);
        setQModal(null);
        setToast({ type: "success", message: "Question saved to Question Bank." });
      } catch (e) { setToast({ type: "error", message: e.message }); }
      return;
    }
    setQQuestions((prev) => {
      const next = [...prev];
      if (qModal.index != null) next[qModal.index] = qModal.data;
      else next.push({ ...qModal.data, id: uid("qq") });
      return next;
    });
    setQModal(null);
  };

  const handleExportQuizzesExcel = () => {
    if (!filteredQuizzes.length) return;
    const rows = filteredQuizzes.map((qz) => {
      const st = getQuizStats(qz.id);
      return {
        Title: qz.title,
        Class: qz.className,
        Sections: (qz.sectionNames || []).join(", ") || "All",
        Subject: getSubjectById(qz.subjectId)?.name || qz.subjectId,
        Questions: qz.questions?.length || 0,
        "Total Marks": qz.totalMarks || 0,
        Duration: `${qz.durationMinutes} min`,
        Attempts: `${st.attempted}/${st.assigned} (${st.percent}%)`,
        Status: deriveQuizStatus(qz),
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Quizzes");
    XLSX.writeFile(wb, "Quizzes_Report.xlsx");
    setToast({ type: "success", message: `Exported ${rows.length} quiz(zes).` });
  };

  const classOptions = useMemo(() => classList.map((c) => ({ value: c.name, label: c.name })), [classList]);
  const subjectOptions = useMemo(() => qSubjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code || "SUB"})` })), [qSubjects]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Quizzes</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Build online quizzes with reusable Question Bank items, auto-evaluation, timers, and Student Portal integration.
          </p>
        </div>
        {tab === "manage" && (
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" disabled={!filteredQuizzes.length} onClick={handleExportQuizzesExcel}><FileSpreadsheet size={14} /> Export Excel</Button>
            <Button variant="primary" onClick={() => { resetForm(); setTab("create"); }}><Plus size={14} /> Create Quiz</Button>
          </div>
        )}
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Quizzes", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: BookOpen },
          { key: "Active", label: "Active Quizzes", value: summary.active, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { key: "Scheduled", label: "Scheduled Quizzes", value: summary.scheduled, color: "#0369A1", bg: "#E0F2FE", icon: Clock },
          { key: "Closed", label: "Completed Quizzes", value: summary.completed, color: "#475569", bg: "#F1F5F9", icon: Lock },
        ].map((card) => {
          const Icon = card.icon;
          const active = tab === "manage" && filterStatus === card.key;
          return (
            <button key={card.key} type="button" onClick={() => { setTab("manage"); setFilterStatus(card.key); }} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", borderRadius: 12, background: "#fff", border: active ? `1.5px solid ${card.color}` : "1px solid var(--border)", cursor: "pointer", textAlign: "left" }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{card.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{card.value}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: card.bg, color: card.color, display: "grid", placeItems: "center" }}><Icon size={20} /></div>
            </button>
          );
        })}
      </div>

      {/* Internal Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[
          { id: "manage", label: "Manage Quizzes" },
          { id: "create", label: editingId ? "Edit Quiz" : "Create Quiz" },
          { id: "bank", label: `Question Bank (${bankQuestions.length})` },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} style={{ padding: "10px 16px", fontSize: 13.5, fontWeight: active ? 700 : 500, color: active ? "#2563EB" : "var(--muted)", background: "transparent", border: "none", borderBottom: active ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MANAGE QUIZZES */}
      {tab === "manage" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ ...cardStyle, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
            <div><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Class</label><Select value={filterClass} onChange={(e) => setFilterClass(e.target.value)}><option value="ALL">All Classes</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Subject</label><Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}><option value="ALL">All Subjects</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Status</label><Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="ALL">All</option>{["Draft", "Scheduled", "Active", "Closed"].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
            <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Quiz title..." /></div>
            <Button variant="secondary" onClick={() => { setFilterClass("ALL"); setFilterSubject("ALL"); setFilterStatus("ALL"); setSearch(""); }}><RotateCcw size={13} /> Reset</Button>
          </div>
          <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                    <th style={{ padding: "11px 12px" }}>Quiz Title</th>
                    <th style={{ padding: "11px 12px" }}>Class & Section</th>
                    <th style={{ padding: "11px 12px" }}>Subject</th>
                    <th style={{ padding: "11px 12px", textAlign: "center" }}>Qs / Marks</th>
                    <th style={{ padding: "11px 12px", textAlign: "center" }}>Duration</th>
                    <th style={{ padding: "11px 12px", minWidth: 150 }}>Attempts</th>
                    <th style={{ padding: "11px 12px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedQuizzes.length === 0 ? (
                    <tr><td colSpan={8} style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>No quizzes yet. Click <strong>Create Quiz</strong> to begin.</td></tr>
                  ) : (
                    paginatedQuizzes.map((qz) => {
                      const st = deriveQuizStatus(qz);
                      const pill = statusPill(st);
                      const stats = getQuizStats(qz.id);
                      return (
                        <tr key={qz.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 12px", fontWeight: 600 }}>{qz.title}</td>
                          <td style={{ padding: "10px 12px" }}>{qz.className} {qz.sectionNames?.length ? `(${qz.sectionNames.join(", ")})` : "(All)"}</td>
                          <td style={{ padding: "10px 12px" }}>{getSubjectById(qz.subjectId)?.name || qz.subjectId}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>{qz.questions?.length || 0} / {qz.totalMarks || 0}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>{qz.durationMinutes} min</td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>{stats.attempted}/{stats.assigned} — {stats.percent}%</div>
                            <div style={{ height: 6, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}><div style={{ width: `${stats.percent}%`, height: "100%", background: "#2563EB" }} /></div>
                          </td>
                          <td style={{ padding: "10px 12px" }}><span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{st}</span></td>
                          <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 3 }}>
                              <button type="button" title="Preview" onClick={() => setPreviewQuiz(qz)} style={iconBtnStyle}><Eye size={13} /></button>
                              <button type="button" title="Edit" onClick={() => handleEditQuiz(qz)} style={iconBtnStyle}><Pencil size={13} /></button>
                              <button type="button" title="Duplicate" onClick={() => { duplicateQuiz(qz.id, user?.name || "School Admin"); setToast({ type: "success", message: "Quiz duplicated as draft." }); }} style={iconBtnStyle}><Copy size={13} /></button>
                              {st === "Draft" && <button type="button" title="Publish" onClick={() => setPublishConfirm({ mode: "row", id: qz.id })} style={{ ...iconBtnStyle, color: "#15803D" }}><Send size={13} /></button>}
                              {st !== "Draft" && <button type="button" title="View Results" onClick={() => setResultsQuiz(qz)} style={iconBtnStyle}><Users size={13} /></button>}
                              {st !== "Draft" && <button type="button" title="Extend Deadline" onClick={() => { setExtendModal(qz); setNewEndAt((qz.endAt || "").slice(0, 16) || nowLocal(48)); }} style={iconBtnStyle}><CalendarClock size={13} /></button>}
                              {st !== "Draft" && st !== "Closed" && <button type="button" title="Close" onClick={() => { closeQuizById(qz.id); setToast({ type: "success", message: "Quiz closed." }); }} style={iconBtnStyle}><Lock size={13} /></button>}
                              {st === "Draft" && <button type="button" title="Delete Draft" onClick={() => { try { deleteDraftQuiz(qz.id); setToast({ type: "success", message: "Draft deleted." }); } catch (e) { setToast({ type: "error", message: e.message }); } }} style={{ ...iconBtnStyle, color: "#DC2626" }}><Trash2 size={13} /></button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {filteredQuizzes.length > 0 && <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}><Pagination page={page} pageSize={pageSize} total={filteredQuizzes.length} onPageChange={setPage} onPageSizeChange={setPageSize} /></div>}
          </div>
        </div>
      )}

      {/* TAB 2: 4-STEP CREATE QUIZ */}
      {tab === "create" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Stepper */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
            {["1. Quiz Details", "2. Add Questions", "3. Assign Students", "4. Settings & Preview"].map((lbl, idx) => {
              const s = idx + 1;
              const active = step === s;
              return (
                <button key={lbl} type="button" onClick={() => setStep(s)} style={{ padding: "10px 12px", borderRadius: 10, fontSize: 13, fontWeight: active ? 700 : 500, background: active ? "#2563EB" : "#fff", color: active ? "#fff" : "#334155", border: active ? "1px solid #2563EB" : "1px solid var(--border)", cursor: "pointer" }}>
                  {lbl}
                </button>
              );
            })}
          </div>
          {formError && <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 13 }}>{formError}</div>}

          {step === 1 && (
            <div style={cardStyle}>
              <h3 style={secTitleStyle}>Step 1 — Quiz Details</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <div><label style={labelStyle}>Class *</label><SearchableSelect options={classOptions} value={qClass} onChange={(v) => { setQClass(v); setQSections([]); setQSubjectId(""); }} placeholder="Select class..." /></div>
                <div><label style={labelStyle}>Subject *</label><SearchableSelect options={subjectOptions} value={qSubjectId} onChange={setQSubjectId} placeholder="Select subject..." disabled={!qClass} /></div>
                <div><label style={labelStyle}>Teacher (Auto-filled)</label><Input value={autoTeacher?.name || ""} readOnly disabled /></div>
                <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Quiz Title *</label><Input value={qTitle} onChange={(e) => setQTitle(e.target.value)} placeholder="e.g., Unit 1 Mathematics Check" /></div>
                <div><label style={labelStyle}>Start Date & Time *</label><Input type="datetime-local" value={qStartAt} onChange={(e) => setQStartAt(e.target.value)} /></div>
                <div><label style={labelStyle}>End Date & Time *</label><Input type="datetime-local" value={qEndAt} onChange={(e) => setQEndAt(e.target.value)} /></div>
                <div><label style={labelStyle}>Duration (Minutes) *</label><Input type="number" min="1" value={qDuration} onChange={(e) => setQDuration(e.target.value)} /></div>
                <div><label style={labelStyle}>Passing Marks (Optional)</label><Input type="number" min="0" value={qPassingMarks} onChange={(e) => setQPassingMarks(e.target.value)} placeholder={`Out of ${totalQuizMarks}`} /></div>
                <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Instructions</label><Textarea rows={3} value={qInstructions} onChange={(e) => setQInstructions(e.target.value)} placeholder="Instructions shown before starting the quiz..." /></div>
              </div>
              {qClass && qSectionOptions.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <label style={labelStyle}>Section(s)</label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {qSectionOptions.map((sec) => {
                      const on = qSections.includes(sec);
                      return <button key={sec} type="button" onClick={() => setQSections((p) => on ? p.filter((x) => x !== sec) : [...p, sec])} style={{ padding: "5px 12px", borderRadius: 99, fontSize: 12.5, fontWeight: 600, background: on ? "#2563EB" : "#F1F5F9", color: on ? "#fff" : "#334155", border: "none", cursor: "pointer" }}>Section {sec}</button>;
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>Step 2 — Questions ({qQuestions.length} · Total {totalQuizMarks} marks)</h3>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button variant="secondary" onClick={() => { setQbPickedIds([]); setQbPickerOpen(true); }}><Database size={14} /> Select From Question Bank</Button>
                  <Button variant="primary" onClick={() => setQModal({ mode: "quiz", data: emptyQuestion(qClass, qSubjectId) })}><Plus size={14} /> Add New Question</Button>
                </div>
              </div>
              {qQuestions.length === 0 ? (
                <div style={{ padding: 28, textAlign: "center", color: "var(--muted)", border: "1px dashed #CBD5E1", borderRadius: 10 }}>Add new questions or import from the Question Bank.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {qQuestions.map((q, idx) => (
                    <div key={q.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>Q{idx + 1}. {q.text}</div>
                        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3 }}>{q.questionType} · {q.difficulty} · <strong>{q.marks} mark(s)</strong></div>
                      </div>
                      <div style={{ display: "flex", gap: 4, alignItems: "flex-start" }}>
                        <button type="button" title="Save to Question Bank" onClick={() => { saveQuestion({ ...q, id: "", className: qClass, subjectId: qSubjectId }, scope); setToast({ type: "success", message: "Saved to Question Bank." }); }} style={iconBtnStyle}><Database size={13} /></button>
                        <button type="button" title="Move Up" disabled={idx === 0} onClick={() => setQQuestions((p) => { const n = [...p]; [n[idx - 1], n[idx]] = [n[idx], n[idx - 1]]; return n; })} style={iconBtnStyle}><ArrowUp size={13} /></button>
                        <button type="button" title="Move Down" disabled={idx === qQuestions.length - 1} onClick={() => setQQuestions((p) => { const n = [...p]; [n[idx], n[idx + 1]] = [n[idx + 1], n[idx]]; return n; })} style={iconBtnStyle}><ArrowDown size={13} /></button>
                        <button type="button" title="Edit" onClick={() => setQModal({ mode: "quiz", index: idx, data: JSON.parse(JSON.stringify(q)) })} style={iconBtnStyle}><Pencil size={13} /></button>
                        <button type="button" title="Duplicate" onClick={() => setQQuestions((p) => { const n = [...p]; n.splice(idx + 1, 0, { ...q, id: uid("qq") }); return n; })} style={iconBtnStyle}><Copy size={13} /></button>
                        <button type="button" title="Delete" onClick={() => setQQuestions((p) => p.filter((_, i) => i !== idx))} style={{ ...iconBtnStyle, color: "#DC2626" }}><Trash2 size={13} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>Step 3 — Assign Students</h3>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#2563EB" }}>{assignedCount} student(s) selected</span>
              </div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, flexWrap: "wrap" }}>
                {[["ENTIRE_CLASS", "Entire Class"], ["SELECTED_SECTIONS", "Selected Sections"], ["SELECTED_STUDENTS", "Selected Students"]].map(([id, lbl]) => (
                  <label key={id} style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}><input type="radio" name="qAssign" checked={qAssignMode === id} onChange={() => setQAssignMode(id)} />{lbl}</label>
                ))}
              </div>
              {qAssignMode === "SELECTED_STUDENTS" && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                    <Input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Search students..." style={{ maxWidth: 260 }} />
                    <Button variant="secondary" onClick={() => setQSelectedStudents(eligibleStudents.map((s) => s.id))}>Select All</Button>
                    <Button variant="secondary" onClick={() => setQSelectedStudents([])}>Clear</Button>
                  </div>
                  <div style={{ maxHeight: 240, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                      <tbody>
                        {eligibleStudents.map((s) => {
                          const on = qSelectedStudents.includes(s.id);
                          return (
                            <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                              <td style={{ padding: 8, width: 36 }}><input type="checkbox" checked={on} onChange={() => setQSelectedStudents((p) => on ? p.filter((x) => x !== s.id) : [...p, s.id])} /></td>
                              <td style={{ padding: 8, display: "flex", alignItems: "center", gap: 8 }}><span style={{ width: 24, height: 24, borderRadius: "50%", background: "#DBEAFE", color: "#1D4ED8", display: "inline-grid", placeItems: "center", fontSize: 10, fontWeight: 700 }}>{getStudentInitials(s.fullName)}</span>{s.fullName}</td>
                              <td style={{ padding: 8 }}>{s.admissionNo}</td>
                              <td style={{ padding: 8 }}>{s.className}-{s.section}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div style={cardStyle}>
              <h3 style={secTitleStyle}>Step 4 — Quiz Settings & Summary</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, fontSize: 13 }}>
                {[
                  ["shuffleQuestions", "Shuffle Questions"],
                  ["shuffleOptions", "Shuffle Answer Options"],
                  ["allowMultipleAttempts", "Allow Multiple Attempts"],
                  ["negativeMarking", "Negative Marking"],
                  ["showResultImmediately", "Show Result Immediately"],
                  ["showAnswersAfterClose", "Show Correct Answers After Close"],
                  ["allowPreviousNav", "Allow Previous Question Navigation"],
                ].map(([k, lbl]) => (
                  <label key={k} style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input type="checkbox" checked={Boolean(settings[k])} onChange={(e) => setSettings((p) => ({ ...p, [k]: e.target.checked }))} />
                    {lbl}
                  </label>
                ))}
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
                {settings.allowMultipleAttempts && <div style={{ width: 170 }}><label style={labelStyle}>Maximum Attempts</label><Input type="number" min="2" value={settings.maxAttempts} onChange={(e) => setSettings((p) => ({ ...p, maxAttempts: Number(e.target.value) }))} /></div>}
                {settings.negativeMarking && <div style={{ width: 200 }}><label style={labelStyle}>Negative Marks / Wrong</label><Input type="number" step="0.25" min="0" value={settings.negativeMarksPerWrong} onChange={(e) => setSettings((p) => ({ ...p, negativeMarksPerWrong: Number(e.target.value) }))} /></div>}
              </div>
              <div style={{ marginTop: 14, padding: 12, background: "#F8FAFC", borderRadius: 10, fontSize: 13 }}>
                <strong>Summary:</strong> {qTitle || "Untitled"} · {qQuestions.length} question(s) · {totalQuizMarks} marks · {qDuration} min · {assignedCount} student(s)
              </div>
            </div>
          )}

          {/* Stepper Actions */}
          <div style={{ ...cardStyle, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <Button variant="secondary" disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1))}>Previous</Button>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button variant="secondary" onClick={() => handleSaveQuiz(false)}><Save size={14} /> Save Draft</Button>
              {step < 4 ? (
                <Button variant="primary" onClick={() => setStep((s) => Math.min(4, s + 1))}>Next</Button>
              ) : (
                <Button variant="primary" onClick={() => setPublishConfirm({ mode: "form" })}><Send size={14} /> Publish Quiz</Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QUESTION BANK */}
      {tab === "bank" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ ...cardStyle, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
            <div><label style={labelStyle}>Subject</label><Select value={qbFilterSubject} onChange={(e) => setQbFilterSubject(e.target.value)}><option value="ALL">All</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Type</label><Select value={qbFilterType} onChange={(e) => setQbFilterType(e.target.value)}><option value="ALL">All</option>{QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
            <div><label style={labelStyle}>Difficulty</label><Select value={qbFilterDiff} onChange={(e) => setQbFilterDiff(e.target.value)}><option value="ALL">All</option>{DIFFICULTY_LEVELS.map((d) => <option key={d} value={d}>{d}</option>)}</Select></div>
            <div><label style={labelStyle}>Search</label><Input value={qbSearch} onChange={(e) => setQbSearch(e.target.value)} placeholder="Question text..." /></div>
            <Button variant="primary" onClick={() => setQModal({ mode: "bank", data: emptyQuestion("", "") })}><Plus size={14} /> Add Question</Button>
          </div>
          <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}><th style={{ padding: 10 }}>Question</th><th style={{ padding: 10 }}>Subject</th><th style={{ padding: 10 }}>Type</th><th style={{ padding: 10 }}>Difficulty</th><th style={{ padding: 10, textAlign: "center" }}>Marks</th><th style={{ padding: 10, textAlign: "right" }}>Actions</th></tr></thead>
              <tbody>
                {bankQuestions.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>Question Bank is empty. Click <strong>Add Question</strong> to create reusable questions.</td></tr>
                ) : bankQuestions.map((q) => (
                  <tr key={q.id} style={{ borderBottom: "1px solid var(--border)", opacity: q.isActive === false ? 0.55 : 1 }}>
                    <td style={{ padding: 10, fontWeight: 600 }}>{q.text}</td>
                    <td style={{ padding: 10 }}>{getSubjectById(q.subjectId)?.name || "—"}</td>
                    <td style={{ padding: 10, fontSize: 12 }}>{q.questionType}</td>
                    <td style={{ padding: 10 }}>{q.difficulty}</td>
                    <td style={{ padding: 10, textAlign: "center" }}>{q.marks}</td>
                    <td style={{ padding: 10, textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button type="button" title="Edit" onClick={() => setQModal({ mode: "bank", data: JSON.parse(JSON.stringify(q)) })} style={iconBtnStyle}><Pencil size={13} /></button>
                        <button type="button" title="Duplicate" onClick={() => duplicateQuestion(q.id)} style={iconBtnStyle}><Copy size={13} /></button>
                        <button type="button" title="Toggle Active" onClick={() => toggleQuestionActive(q.id)} style={iconBtnStyle}><Lock size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Question Editor Modal */}
      {qModal && (
        <div style={modalOverlayStyle} onClick={() => setQModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 12px", fontSize: 16, color: "#17365D" }}>{qModal.data.id && qModal.mode === "bank" ? "Edit Question" : "Question Details"}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><label style={labelStyle}>Question Type</label><Select value={qModal.data.questionType} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, questionType: e.target.value, correctAnswer: e.target.value === "True / False" ? "True" : "" } }))}>{QUESTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
              <div><label style={labelStyle}>Difficulty</label><Select value={qModal.data.difficulty} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, difficulty: e.target.value } }))}>{DIFFICULTY_LEVELS.map((d) => <option key={d} value={d}>{d}</option>)}</Select></div>
              <div><label style={labelStyle}>Marks *</label><Input type="number" min="0.5" step="0.5" value={qModal.data.marks} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, marks: Number(e.target.value) } }))} /></div>
              <div><label style={labelStyle}>Subject</label><Select value={qModal.data.subjectId || ""} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, subjectId: e.target.value } }))}><option value="">Optional</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
              <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Question Text *</label><Textarea rows={3} value={qModal.data.text} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, text: e.target.value } }))} /></div>
              {(qModal.data.questionType === "Multiple Choice (Single Answer)" || qModal.data.questionType === "Multiple Choice (Multiple Answers)") && (
                <div style={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {(qModal.data.options || ["", "", "", ""]).map((opt, oi) => (
                    <Input key={oi} value={opt} placeholder={`Option ${oi + 1}`} onChange={(e) => setQModal((m) => { const opts = [...(m.data.options || ["", "", "", ""])]; opts[oi] = e.target.value; return { ...m, data: { ...m.data, options: opts } }; })} />
                  ))}
                </div>
              )}
              {qModal.data.questionType === "True / False" ? (
                <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Correct Answer</label><Select value={qModal.data.correctAnswer || "True"} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, correctAnswer: e.target.value } }))}><option value="True">True</option><option value="False">False</option></Select></div>
              ) : (qModal.data.questionType !== "Short Answer" && qModal.data.questionType !== "Descriptive Answer") && (
                <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Correct Answer (comma-separated for Multiple / Fill Blanks)</label><Input value={Array.isArray(qModal.data.correctAnswer) ? qModal.data.correctAnswer.join(", ") : (qModal.data.correctAnswer || "")} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, correctAnswer: m.data.questionType === "Multiple Choice (Multiple Answers)" ? e.target.value.split(",").map((x) => x.trim()).filter(Boolean) : e.target.value } }))} placeholder="Exact option text or accepted answers" /></div>
              )}
              <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Explanation (Optional)</label><Input value={qModal.data.explanation || ""} onChange={(e) => setQModal((m) => ({ ...m, data: { ...m.data, explanation: e.target.value } }))} /></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setQModal(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveQModal}>Save Question</Button>
            </div>
          </div>
        </div>
      )}

      {/* Question Bank Picker Modal */}
      {qbPickerOpen && (
        <div style={modalOverlayStyle} onClick={() => setQbPickerOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", fontSize: 16, color: "#17365D" }}>Select Questions From Bank</h3>
            <div style={{ maxHeight: 320, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
              {bankQuestions.filter((q) => q.isActive !== false).length === 0 ? (
                <div style={{ padding: 20, textAlign: "center", color: "var(--muted)" }}>No active questions in Question Bank.</div>
              ) : bankQuestions.filter((q) => q.isActive !== false).map((q) => {
                const on = qbPickedIds.includes(q.id);
                return (
                  <label key={q.id} style={{ display: "flex", gap: 10, padding: 10, borderBottom: "1px solid var(--border)", cursor: "pointer", fontSize: 13 }}>
                    <input type="checkbox" checked={on} onChange={() => setQbPickedIds((p) => on ? p.filter((x) => x !== q.id) : [...p, q.id])} />
                    <div><strong>{q.text}</strong><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{q.questionType} · {q.marks} marks</div></div>
                  </label>
                );
              })}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <Button variant="secondary" onClick={() => setQbPickerOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                const picked = bankQuestions.filter((q) => qbPickedIds.includes(q.id)).map((q) => ({ ...JSON.parse(JSON.stringify(q)), id: uid("qq"), sourceBankId: q.id }));
                setQQuestions((prev) => [...prev, ...picked]);
                setQbPickerOpen(false);
                setToast({ type: "success", message: `Added ${picked.length} question(s).` });
              }}>Add Selected ({qbPickedIds.length})</Button>
            </div>
          </div>
        </div>
      )}

      {/* Results Modal */}
      {resultsQuiz && (() => {
        const stats = getQuizStats(resultsQuiz.id);
        const attempts = getAttemptsForQuiz(resultsQuiz.id);
        return (
          <div style={modalOverlayStyle} onClick={() => setResultsQuiz(null)}>
            <div style={{ ...modalCardStyle, maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 18, color: "#17365D" }}>Quiz Results — {resultsQuiz.title}</h3>
                <button type="button" onClick={() => setResultsQuiz(null)} style={iconBtnStyle}><X size={16} /></button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 12 }}>
                {[["Assigned", stats.assigned, "#EFF6FF", "#1D4ED8"], ["Attempted", stats.attempted, "#DCFCE7", "#15803D"], ["Not Attempted", stats.notAttempted, "#F1F5F9", "#334155"], ["Pending Eval", stats.pendingEval, "#FEF3C7", "#B45309"]].map(([l, v, bg, c]) => (
                  <div key={l} style={{ background: bg, borderRadius: 8, padding: "10px 12px" }}><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{l}</div><div style={{ fontSize: 20, fontWeight: 700, color: c }}>{v}</div></div>
                ))}
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead><tr style={{ background: "#F1F5F9", textAlign: "left" }}><th style={{ padding: 7 }}>Student</th><th style={{ padding: 7 }}>Attempt</th><th style={{ padding: 7 }}>Marks</th><th style={{ padding: 7 }}>%</th><th style={{ padding: 7 }}>Status</th><th style={{ padding: 7 }}>Action</th></tr></thead>
                <tbody>
                  {attempts.length === 0 ? <tr><td colSpan={6} style={{ padding: 18, textAlign: "center", color: "var(--muted)" }}>No attempts yet.</td></tr> : attempts.map((a) => {
                    const stu = enrolledStudents.find((s) => s.id === a.studentId);
                    return (
                      <tr key={a.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: 7 }}>{stu?.fullName || a.studentId}</td>
                        <td style={{ padding: 7 }}>#{a.attemptNumber}</td>
                        <td style={{ padding: 7 }}>{a.result ? `${a.result.obtainedMarks}/${a.result.totalMarks}` : "—"}</td>
                        <td style={{ padding: 7 }}>{a.result ? `${a.result.percentage}%` : "—"}</td>
                        <td style={{ padding: 7 }}>{a.evaluationStatus}</td>
                        <td style={{ padding: 7 }}><button type="button" onClick={() => navigate(`/workspace/academics/submissions?quizId=${resultsQuiz.id}&attemptId=${a.id}`)} style={{ color: "#2563EB", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>Evaluate</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Preview Modal */}
      {previewQuiz && (
        <div style={modalOverlayStyle} onClick={() => setPreviewQuiz(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>Preview — {previewQuiz.title}</h3>
              <button type="button" onClick={() => setPreviewQuiz(null)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10 }}>{previewQuiz.durationMinutes} min · {previewQuiz.totalMarks} marks · {previewQuiz.questions?.length || 0} question(s)</div>
            {(previewQuiz.questions || []).map((q, i) => (
              <div key={q.id} style={{ borderTop: "1px solid var(--border)", padding: "8px 0", fontSize: 13 }}>
                <strong>Q{i + 1}. {q.text}</strong> <span style={{ color: "var(--muted)" }}>({q.marks}m)</span>
                {q.options?.filter(Boolean).length > 0 && <ul style={{ margin: "4px 0 0 18px", fontSize: 12.5 }}>{q.options.filter(Boolean).map((o, oi) => <li key={oi}>{o}</li>)}</ul>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Extend Modal */}
      {extendModal && (
        <div style={modalOverlayStyle} onClick={() => setExtendModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", fontSize: 16, color: "#17365D" }}>Extend Deadline</h3>
            <Input type="datetime-local" value={newEndAt} onChange={(e) => setNewEndAt(e.target.value)} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <Button variant="secondary" onClick={() => setExtendModal(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => { try { extendQuizDeadline(extendModal.id, newEndAt); setExtendModal(null); setToast({ type: "success", message: "Deadline extended." }); } catch (e) { setToast({ type: "error", message: e.message }); } }}>Save</Button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation */}
      {publishConfirm && (
        <div style={modalOverlayStyle} onClick={() => setPublishConfirm(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, color: "#17365D" }}>Publish Quiz?</h3>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--muted)" }}>A snapshot of the current questions will be saved and assigned students can attempt the quiz during the scheduled window.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setPublishConfirm(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                if (publishConfirm.mode === "form") handleSaveQuiz(true);
                else { try { publishQuizById(publishConfirm.id); setPublishConfirm(null); setToast({ type: "success", message: "Quiz published." }); } catch (e) { setPublishConfirm(null); setToast({ type: "error", message: e.message }); } }
              }}>Confirm Publish</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D" };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
