import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  Pencil,
  Printer,
  RotateCcw,
  Save,
  Send,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getTeacherById } from "../../data/teacherStore.js";
import { getEnrolledStudents, getStudentInitials } from "../../data/studentDirectoryStore.js";
import {
  downloadAssignmentFile,
  evaluateAssignmentSubmission,
  getAssignmentStats,
  getAssignments,
  getSubmissionsForAssignment,
  recordOfflineSubmission,
  releaseAssignmentResults,
  resolveAssignedStudentIds,
  subscribeAssignmentStore,
} from "../../data/assignmentStore.js";
import {
  computeAttemptResult,
  evaluateAttemptManualQuestions,
  getAttemptsForQuiz,
  getQuizStats,
  getQuizzes,
  isManualQuestionType,
  releaseQuizResults,
  subscribeQuizStore,
} from "../../data/quizStore.js";

function evalPill(st) {
  if (st === "Result Released") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  if (st === "Evaluated") return { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe" };
  if (st === "Resubmission Requested") return { bg: "#fee2e2", color: "#b91c1c", border: "#fecaca" };
  if (st === "Evaluation Draft") return { bg: "#f3e8ff", color: "#7e22ce", border: "#d8b4fe" };
  return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
}

export default function SubmissionsEvaluationPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const [searchParams] = useSearchParams();
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState(() => (searchParams.get("quizId") ? "quiz" : "assignment"));

  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(() => searchParams.get("assignmentId") || "");
  const [selectedQuizId, setSelectedQuizId] = useState(() => searchParams.get("quizId") || "");
  const [selectedIds, setSelectedIds] = useState([]);

  // Assignment eval drawer
  const [evalStudentId, setEvalStudentId] = useState("");
  const [evalMarks, setEvalMarks] = useState("");
  const [evalFeedback, setEvalFeedback] = useState("");
  const [evalResub, setEvalResub] = useState(false);
  const [evalResubDeadline, setEvalResubDeadline] = useState("");

  // Offline modal
  const [offlineStudentId, setOfflineStudentId] = useState("");
  const [offlineDate, setOfflineDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [offlineMarks, setOfflineMarks] = useState("");
  const [offlineFeedback, setOfflineFeedback] = useState("");

  // Quiz eval drawer
  const [evalAttemptId, setEvalAttemptId] = useState(() => searchParams.get("attemptId") || "");
  const [manualMarksDraft, setManualMarksDraft] = useState({});
  const [manualFeedbackDraft, setManualFeedbackDraft] = useState({});

  const [releaseConfirm, setReleaseConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const u1 = subscribeAssignmentStore(() => setTick((v) => v + 1));
    const u2 = subscribeQuizStore(() => setTick((v) => v + 1));
    return () => { u1(); u2(); };
  }, []);
  useEffect(() => { if (activeYear?.id) setFilterYear(activeYear.id); }, [activeYear?.id]);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const allSubjects = useMemo(() => getAllSubjects(), [tick]);
  const students = useMemo(() => getEnrolledStudents(), [tick]);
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

  const assignments = useMemo(() => getAssignments(scope, { className: filterClass, subjectId: filterSubject }).filter((a) => !a.isDraft), [scope, filterClass, filterSubject, tick]);
  const quizzes = useMemo(() => getQuizzes(scope, { className: filterClass, subjectId: filterSubject }).filter((q) => !q.isDraft), [scope, filterClass, filterSubject, tick]);

  const activeAssignment = useMemo(() => assignments.find((a) => a.id === selectedAssignmentId) || assignments[0] || null, [assignments, selectedAssignmentId]);
  const activeQuiz = useMemo(() => quizzes.find((q) => q.id === selectedQuizId) || quizzes[0] || null, [quizzes, selectedQuizId]);

  useEffect(() => { setSelectedIds([]); }, [tab, activeAssignment?.id, activeQuiz?.id]);

  // Assignment rows
  const assignmentRows = useMemo(() => {
    if (!activeAssignment) return [];
    const assigned = resolveAssignedStudentIds(activeAssignment);
    const subMap = new Map(getSubmissionsForAssignment(activeAssignment.id).map((s) => [s.studentId, s]));
    const q = search.trim().toLowerCase();
    return assigned
      .map((sid) => {
        const stu = students.find((s) => s.id === sid) || { id: sid, fullName: sid, admissionNo: "—", rollNo: "—", className: activeAssignment.className, section: "—" };
        const sub = subMap.get(sid) || null;
        return { student: stu, submission: sub };
      })
      .filter((r) => !q || `${r.student.fullName} ${r.student.admissionNo} ${r.student.rollNo}`.toLowerCase().includes(q));
  }, [activeAssignment, students, search, tick]);

  // Quiz rows
  const quizAttempts = useMemo(() => {
    if (!activeQuiz) return [];
    const q = search.trim().toLowerCase();
    return getAttemptsForQuiz(activeQuiz.id)
      .filter((a) => a.status !== "In Progress")
      .map((att) => {
        const stu = students.find((s) => s.id === att.studentId) || { id: att.studentId, fullName: att.studentId, admissionNo: "—", rollNo: "—", className: activeQuiz.className, section: "—" };
        return { attempt: att, student: stu };
      })
      .filter((r) => !q || `${r.student.fullName} ${r.student.admissionNo}`.toLowerCase().includes(q));
  }, [activeQuiz, students, search, tick]);

  // Summary cards
  const summary = useMemo(() => {
    if (tab === "quiz") {
      return {
        total: quizAttempts.length,
        pending: quizAttempts.filter((r) => r.attempt.evaluationStatus === "Pending Evaluation" || r.attempt.evaluationStatus === "Evaluation Draft").length,
        evaluated: quizAttempts.filter((r) => r.attempt.evaluationStatus === "Evaluated").length,
        released: quizAttempts.filter((r) => r.attempt.evaluationStatus === "Result Released").length,
      };
    }
    const subs = assignmentRows.filter((r) => r.submission);
    return {
      total: subs.length,
      pending: subs.filter((r) => !r.submission.evaluationStatus || r.submission.evaluationStatus === "Pending Evaluation" || r.submission.evaluationStatus === "Evaluation Draft").length,
      evaluated: subs.filter((r) => r.submission.evaluationStatus === "Evaluated").length,
      released: subs.filter((r) => r.submission.evaluationStatus === "Result Released").length,
    };
  }, [tab, assignmentRows, quizAttempts]);

  const openAssignmentEval = (row) => {
    setEvalStudentId(row.student.id);
    setEvalMarks(row.submission?.marksAwarded ?? "");
    setEvalFeedback(row.submission?.feedback || "");
    setEvalResub(row.submission?.evaluationStatus === "Resubmission Requested");
    setEvalResubDeadline(row.submission?.resubmissionDeadline || "");
  };

  const activeEvalRow = useMemo(() => assignmentRows.find((r) => r.student.id === evalStudentId) || null, [assignmentRows, evalStudentId]);

  const handleSaveAssignmentEval = (isDraft = false, advance = false) => {
    if (!activeAssignment || !activeEvalRow) return;
    try {
      evaluateAssignmentSubmission({
        assignmentId: activeAssignment.id,
        studentId: activeEvalRow.student.id,
        marksAwarded: evalMarks,
        feedback: evalFeedback,
        requestResubmission: evalResub,
        resubmissionDeadline: evalResubDeadline,
        isDraft,
        evaluatedBy: user?.name || user?.username || "School Admin",
      });
      setToast({ type: "success", message: isDraft ? "Evaluation draft saved." : "Evaluation saved (results remain hidden until released)." });
      if (advance) {
        const idx = assignmentRows.findIndex((r) => r.student.id === activeEvalRow.student.id);
        const next = assignmentRows.slice(idx + 1).find((r) => r.submission);
        if (next) openAssignmentEval(next);
        else setEvalStudentId("");
      } else {
        setEvalStudentId("");
      }
    } catch (e) {
      setToast({ type: "error", message: e.message });
    }
  };

  const openQuizEval = (att) => {
    setEvalAttemptId(att.id);
    setManualMarksDraft({ ...(att.manualMarks || {}) });
    setManualFeedbackDraft({ ...(att.manualFeedback || {}) });
  };

  const activeQuizEvalRow = useMemo(() => quizAttempts.find((r) => r.attempt.id === evalAttemptId) || null, [quizAttempts, evalAttemptId]);

  const liveQuizPreview = useMemo(() => {
    if (!activeQuiz || !activeQuizEvalRow) return null;
    return computeAttemptResult(activeQuiz, { ...activeQuizEvalRow.attempt, manualMarks: manualMarksDraft });
  }, [activeQuiz, activeQuizEvalRow, manualMarksDraft]);

  const handleSaveQuizEval = (isDraft = false, advance = false) => {
    if (!activeQuizEvalRow) return;
    try {
      evaluateAttemptManualQuestions(activeQuizEvalRow.attempt.id, manualMarksDraft, {
        isDraft,
        feedbackMap: manualFeedbackDraft,
      });
      setToast({ type: "success", message: isDraft ? "Draft saved." : "Quiz evaluation completed." });
      if (advance) {
        const idx = quizAttempts.findIndex((r) => r.attempt.id === activeQuizEvalRow.attempt.id);
        const next = quizAttempts[idx + 1];
        if (next) openQuizEval(next.attempt);
        else setEvalAttemptId("");
      } else {
        setEvalAttemptId("");
      }
    } catch (e) {
      setToast({ type: "error", message: e.message });
    }
  };

  const handleRelease = (mode) => {
    try {
      if (tab === "assignment" && activeAssignment) {
        const ids = mode === "all" ? [] : selectedIds;
        const n = releaseAssignmentResults({ assignmentId: activeAssignment.id, studentIds: ids });
        setToast({ type: "success", message: `Released ${n} assignment result(s) to Student Portal.` });
      } else if (tab === "quiz" && activeQuiz) {
        const ids = mode === "all" ? [] : selectedIds;
        const n = releaseQuizResults({ quizId: activeQuiz.id, attemptIds: ids });
        setToast({ type: "success", message: `Released ${n} quiz result(s) to Student Portal.` });
      }
      setSelectedIds([]);
      setReleaseConfirm(null);
    } catch (e) {
      setReleaseConfirm(null);
      setToast({ type: "error", message: e.message });
    }
  };

  const handleExportExcel = () => {
    if (tab === "assignment" && activeAssignment) {
      const rows = assignmentRows.map((r) => ({
        "Admission No": r.student.admissionNo,
        "Roll No": r.student.rollNo,
        "Student Name": r.student.fullName,
        Class: r.student.className,
        Section: r.student.section,
        Subject: getSubjectById(activeAssignment.subjectId)?.name || "",
        Title: activeAssignment.title,
        "Max Marks": activeAssignment.isGraded ? activeAssignment.maxMarks : "Ungraded",
        "Obtained Marks": r.submission?.marksAwarded ?? "",
        "Submission Status": r.submission?.status || "Not Submitted",
        "Evaluation Status": r.submission?.evaluationStatus || "—",
        Released: r.submission?.resultReleased ? "Yes" : "No",
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Assignment Evaluation");
      XLSX.writeFile(wb, `Evaluation_${activeAssignment.title.replace(/\s+/g, "_")}.xlsx`);
    } else if (tab === "quiz" && activeQuiz) {
      const rows = quizAttempts.map((r) => ({
        "Admission No": r.student.admissionNo,
        "Roll No": r.student.rollNo,
        "Student Name": r.student.fullName,
        Attempt: r.attempt.attemptNumber,
        "Obtained Marks": r.attempt.result?.obtainedMarks ?? "",
        "Max Marks": activeQuiz.totalMarks,
        Percentage: r.attempt.result?.percentage ?? "",
        "Evaluation Status": r.attempt.evaluationStatus,
        Released: r.attempt.resultReleased ? "Yes" : "No",
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Quiz Evaluation");
      XLSX.writeFile(wb, `Quiz_Eval_${activeQuiz.title.replace(/\s+/g, "_")}.xlsx`);
    }
    setToast({ type: "success", message: "Exported evaluation records to Excel." });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Submissions &amp; Evaluation
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Evaluate student assignments and quiz attempts, record offline submissions, and control result releases separately.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => window.print()}><Printer size={14} /> Print</Button>
          <Button variant="secondary" onClick={handleExportExcel}><FileSpreadsheet size={14} /> Export Excel</Button>
          <Button variant="primary" onClick={() => setReleaseConfirm("all")}><Send size={14} /> Release All Evaluated</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Submissions", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: ClipboardCheck },
          { label: "Pending Evaluation", value: summary.pending, color: "#B45309", bg: "#FEF3C7", icon: Clock },
          { label: "Evaluated", value: summary.evaluated, color: "#0369A1", bg: "#E0F2FE", icon: Pencil },
          { label: "Results Released", value: summary.released, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px", borderRadius: 12, background: "#fff", border: "1px solid var(--border)" }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{card.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{card.value}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: card.bg, color: card.color, display: "grid", placeItems: "center" }}><Icon size={20} /></div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[["assignment", "Assignment Evaluation"], ["quiz", "Quiz Evaluation"]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setTab(id)} style={{ padding: "10px 16px", fontSize: 13.5, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "transparent", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{lbl}</button>
        ))}
      </div>

      {/* Shared Filters */}
      <div style={{ ...cardStyle, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
        <div><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
        <div><label style={labelStyle}>Class</label><Select value={filterClass} onChange={(e) => setFilterClass(e.target.value)}><option value="ALL">All</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
        <div><label style={labelStyle}>Subject</label><Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}><option value="ALL">All</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
        {tab === "assignment" ? (
          <div><label style={labelStyle}>Assignment</label><Select value={activeAssignment?.id || ""} onChange={(e) => setSelectedAssignmentId(e.target.value)}>{assignments.length === 0 ? <option value="">No published assignments</option> : assignments.map((a) => <option key={a.id} value={a.id}>{a.title} ({a.className})</option>)}</Select></div>
        ) : (
          <div><label style={labelStyle}>Quiz</label><Select value={activeQuiz?.id || ""} onChange={(e) => setSelectedQuizId(e.target.value)}>{quizzes.length === 0 ? <option value="">No published quizzes</option> : quizzes.map((q) => <option key={q.id} value={q.id}>{q.title} ({q.className})</option>)}</Select></div>
        )}
        <div><label style={labelStyle}>Search Student</label><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, admission no..." /></div>
        <Button variant="secondary" onClick={() => { setFilterClass("ALL"); setFilterSubject("ALL"); setSearch(""); }}><RotateCcw size={13} /> Reset</Button>
      </div>

      {/* ASSIGNMENT EVALUATION TAB */}
      {tab === "assignment" && activeAssignment && (() => {
        const stats = getAssignmentStats(activeAssignment.id);
        return (
          <>
            <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 13 }}>
                <strong style={{ color: "#17365D", fontSize: 15 }}>{activeAssignment.title}</strong>
                <div style={{ color: "var(--muted)", marginTop: 2 }}>
                  {getSubjectById(activeAssignment.subjectId)?.name} · Teacher: {getTeacherById(activeAssignment.teacherId)?.name || "—"} · Max Marks: {activeAssignment.isGraded ? activeAssignment.maxMarks : "Ungraded"} · Due: {(activeAssignment.dueAt || "").replace("T", " ")}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{stats.submitted}/{stats.assigned} Submitted ({stats.percent}%)</span>
                {selectedIds.length > 0 && <Button variant="primary" onClick={() => setReleaseConfirm("selected")}>Release Selected ({selectedIds.length})</Button>}
              </div>
            </div>
            <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead><tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}><th style={{ padding: 10, width: 38 }}><input type="checkbox" checked={assignmentRows.length > 0 && selectedIds.length === assignmentRows.length} onChange={(e) => setSelectedIds(e.target.checked ? assignmentRows.map((r) => r.student.id) : [])} /></th><th style={{ padding: 10 }}>Roll</th><th style={{ padding: 10 }}>Student</th><th style={{ padding: 10 }}>Class</th><th style={{ padding: 10 }}>Submission</th><th style={{ padding: 10 }}>Marks</th><th style={{ padding: 10 }}>Eval Status</th><th style={{ padding: 10, textAlign: "right" }}>Actions</th></tr></thead>
                  <tbody>
                    {assignmentRows.map((r) => {
                      const sub = r.submission;
                      const pill = evalPill(sub?.evaluationStatus || "Pending Evaluation");
                      return (
                        <tr key={r.student.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: 10 }}><input type="checkbox" checked={selectedIds.includes(r.student.id)} onChange={() => setSelectedIds((p) => p.includes(r.student.id) ? p.filter((x) => x !== r.student.id) : [...p, r.student.id])} /></td>
                          <td style={{ padding: 10 }}>{r.student.rollNo || "—"}</td>
                          <td style={{ padding: 10, display: "flex", alignItems: "center", gap: 8 }}><span style={{ width: 26, height: 26, borderRadius: "50%", background: "#DBEAFE", color: "#1D4ED8", display: "inline-grid", placeItems: "center", fontSize: 11, fontWeight: 700 }}>{getStudentInitials(r.student.fullName)}</span><div><strong>{r.student.fullName}</strong><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{r.student.admissionNo}</div></div></td>
                          <td style={{ padding: 10 }}>{r.student.className}-{r.student.section}</td>
                          <td style={{ padding: 10 }}>{sub ? sub.status : "Not Submitted"}</td>
                          <td style={{ padding: 10, fontWeight: 600 }}>{sub?.marksAwarded != null ? `${sub.marksAwarded}/${activeAssignment.maxMarks}` : "—"}</td>
                          <td style={{ padding: 10 }}>{sub ? <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{sub.evaluationStatus || "Pending Evaluation"}</span> : "—"}</td>
                          <td style={{ padding: 10, textAlign: "right", whiteSpace: "nowrap" }}>
                            {sub ? (
                              <Button variant="primary" onClick={() => openAssignmentEval(r)}><Eye size={13} /> Evaluate</Button>
                            ) : activeAssignment.submissionMode !== "Online" ? (
                              <Button variant="secondary" onClick={() => { setOfflineStudentId(r.student.id); setOfflineMarks(""); setOfflineFeedback(""); }}>Mark Offline</Button>
                            ) : (
                              <span style={{ fontSize: 12, color: "var(--muted)" }}>Awaiting submission</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
      })()}

      {/* QUIZ EVALUATION TAB */}
      {tab === "quiz" && activeQuiz && (() => {
        const stats = getQuizStats(activeQuiz.id);
        return (
          <>
            <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 13 }}>
                <strong style={{ color: "#17365D", fontSize: 15 }}>{activeQuiz.title}</strong>
                <div style={{ color: "var(--muted)", marginTop: 2 }}>{activeQuiz.questions?.length || 0} Qs · Max Marks: {activeQuiz.totalMarks} · Attempted: {stats.attempted}/{stats.assigned} · Pending Manual: {stats.pendingEval}</div>
              </div>
              {selectedIds.length > 0 && <Button variant="primary" onClick={() => setReleaseConfirm("selected")}>Release Selected ({selectedIds.length})</Button>}
            </div>
            <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead><tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}><th style={{ padding: 10, width: 38 }}><input type="checkbox" checked={quizAttempts.length > 0 && selectedIds.length === quizAttempts.length} onChange={(e) => setSelectedIds(e.target.checked ? quizAttempts.map((r) => r.attempt.id) : [])} /></th><th style={{ padding: 10 }}>Student</th><th style={{ padding: 10 }}>Attempt</th><th style={{ padding: 10 }}>Total Marks</th><th style={{ padding: 10 }}>%</th><th style={{ padding: 10 }}>Status</th><th style={{ padding: 10, textAlign: "right" }}>Action</th></tr></thead>
                <tbody>
                  {quizAttempts.length === 0 ? <tr><td colSpan={7} style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}>No submitted quiz attempts yet.</td></tr> : quizAttempts.map((r) => {
                    const pill = evalPill(r.attempt.evaluationStatus);
                    return (
                      <tr key={r.attempt.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: 10 }}><input type="checkbox" checked={selectedIds.includes(r.attempt.id)} onChange={() => setSelectedIds((p) => p.includes(r.attempt.id) ? p.filter((x) => x !== r.attempt.id) : [...p, r.attempt.id])} /></td>
                        <td style={{ padding: 10 }}><strong>{r.student.fullName}</strong><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{r.student.admissionNo}</div></td>
                        <td style={{ padding: 10 }}>#{r.attempt.attemptNumber}</td>
                        <td style={{ padding: 10, fontWeight: 600 }}>{r.attempt.result ? `${r.attempt.result.obtainedMarks}/${r.attempt.result.totalMarks}` : "—"}</td>
                        <td style={{ padding: 10 }}>{r.attempt.result ? `${r.attempt.result.percentage}%` : "—"}</td>
                        <td style={{ padding: 10 }}><span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{r.attempt.evaluationStatus}</span></td>
                        <td style={{ padding: 10, textAlign: "right" }}><Button variant="primary" onClick={() => openQuizEval(r.attempt)}>Evaluate</Button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        );
      })()}

      {/* ASSIGNMENT EVALUATION DRAWER */}
      <SideDrawer open={Boolean(activeEvalRow)} onClose={() => setEvalStudentId("")} title={activeEvalRow ? `Evaluate — ${activeEvalRow.student.fullName}` : "Evaluate"}>
        {activeEvalRow && activeAssignment && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontSize: 13 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Student Response ({activeEvalRow.submission?.status})</div>
              <div style={{ whiteSpace: "pre-wrap" }}>{activeEvalRow.submission?.textResponse || "—"}</div>
              {activeEvalRow.submission?.attachments?.length > 0 && (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  {activeEvalRow.submission.attachments.map((att) => (
                    <button key={att.fileId} type="button" onClick={() => downloadAssignmentFile(att)} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, padding: "4px 8px", borderRadius: 6, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1D4ED8", cursor: "pointer" }}><Download size={12} /> {att.name}</button>
                  ))}
                </div>
              )}
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={evalResub} onChange={(e) => setEvalResub(e.target.checked)} /> Request Resubmission
            </label>
            {evalResub ? (
              <div><label style={labelStyle}>Resubmission Deadline</label><Input type="datetime-local" value={evalResubDeadline} onChange={(e) => setEvalResubDeadline(e.target.value)} /></div>
            ) : activeAssignment.isGraded && (
              <div>
                <label style={labelStyle}>Obtained Marks (Max {activeAssignment.maxMarks})</label>
                <Input type="number" min="0" max={activeAssignment.maxMarks} value={evalMarks} onChange={(e) => setEvalMarks(e.target.value)} />
                {evalMarks !== "" && Number(activeAssignment.maxMarks) > 0 && (
                  <div style={{ fontSize: 12, color: "#2563EB", marginTop: 4 }}>Percentage: {((Number(evalMarks) / Number(activeAssignment.maxMarks)) * 100).toFixed(1)}%</div>
                )}
              </div>
            )}
            <div><label style={labelStyle}>Teacher Feedback</label><Textarea rows={3} value={evalFeedback} onChange={(e) => setEvalFeedback(e.target.value)} /></div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
              <Button variant="secondary" onClick={() => handleSaveAssignmentEval(true, false)}><Save size={14} /> Save Draft</Button>
              <Button variant="primary" onClick={() => handleSaveAssignmentEval(false, false)}>Save Evaluation</Button>
              <Button variant="primary" onClick={() => handleSaveAssignmentEval(false, true)}>Save &amp; Next</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* QUIZ EVALUATION DRAWER */}
      <SideDrawer open={Boolean(activeQuizEvalRow)} onClose={() => setEvalAttemptId("")} title={activeQuizEvalRow ? `Quiz Eval — ${activeQuizEvalRow.student.fullName}` : "Quiz Eval"}>
        {activeQuizEvalRow && activeQuiz && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {liveQuizPreview && (
              <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: 10, fontSize: 12.5 }}>
                <strong>Live Score:</strong> {liveQuizPreview.obtainedMarks}/{liveQuizPreview.totalMarks} ({liveQuizPreview.percentage}%) · Negative: -{liveQuizPreview.negativeMarks}
              </div>
            )}
            {(activeQuiz.questions || []).map((q, i) => {
              const manual = isManualQuestionType(q.questionType);
              const ans = activeQuizEvalRow.attempt.answers?.[q.id];
              return (
                <div key={q.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontSize: 12.5 }}>
                  <div style={{ fontWeight: 700 }}>Q{i + 1}. {q.text} <span style={{ color: "var(--muted)" }}>({q.marks}m)</span></div>
                  <div style={{ marginTop: 4 }}><strong>Student Answer:</strong> {Array.isArray(ans) ? ans.join(", ") : (ans || "Unanswered")}</div>
                  {manual ? (
                    <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 8, marginTop: 8 }}>
                      <Input type="number" min="0" max={q.marks} value={manualMarksDraft[q.id] ?? ""} placeholder={`0-${q.marks}`} onChange={(e) => setManualMarksDraft((p) => ({ ...p, [q.id]: e.target.value }))} />
                      <Input value={manualFeedbackDraft[q.id] || ""} placeholder="Feedback..." onChange={(e) => setManualFeedbackDraft((p) => ({ ...p, [q.id]: e.target.value }))} />
                    </div>
                  ) : (
                    <div style={{ color: "var(--muted)", marginTop: 4 }}>Correct Answer: {Array.isArray(q.correctAnswer) ? q.correctAnswer.join(", ") : q.correctAnswer}</div>
                  )}
                </div>
              );
            })}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
              <Button variant="secondary" onClick={() => handleSaveQuizEval(true, false)}>Save Draft</Button>
              <Button variant="primary" onClick={() => handleSaveQuizEval(false, false)}>Complete Evaluation</Button>
              <Button variant="primary" onClick={() => handleSaveQuizEval(false, true)}>Save &amp; Next</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Offline Submission Modal */}
      {offlineStudentId && activeAssignment && (
        <div style={modalOverlayStyle} onClick={() => setOfflineStudentId("")}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D" }}>Record Offline Submission</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Submission Date</label><Input type="date" value={offlineDate} onChange={(e) => setOfflineDate(e.target.value)} /></div>
              {activeAssignment.isGraded && <div><label style={labelStyle}>Obtained Marks (Max {activeAssignment.maxMarks})</label><Input type="number" min="0" max={activeAssignment.maxMarks} value={offlineMarks} onChange={(e) => setOfflineMarks(e.target.value)} /></div>}
              <div><label style={labelStyle}>Feedback</label><Textarea rows={2} value={offlineFeedback} onChange={(e) => setOfflineFeedback(e.target.value)} /></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setOfflineStudentId("")}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                try {
                  recordOfflineSubmission({ assignmentId: activeAssignment.id, studentId: offlineStudentId, submissionDate: offlineDate, marksAwarded: offlineMarks, feedback: offlineFeedback, evaluatedBy: user?.name || "School Admin" });
                  setOfflineStudentId("");
                  setToast({ type: "success", message: "Offline submission recorded." });
                } catch (e) { setToast({ type: "error", message: e.message }); }
              }}>Save</Button>
            </div>
          </div>
        </div>
      )}

      {/* Release Confirmation */}
      {releaseConfirm && (
        <div style={modalOverlayStyle} onClick={() => setReleaseConfirm(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Release Results to Students?</h3>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>Only completed evaluations will be released to the Student Portal.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setReleaseConfirm(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => handleRelease(releaseConfirm)}>Confirm Release</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
