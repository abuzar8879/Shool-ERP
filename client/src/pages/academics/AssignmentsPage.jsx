import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Lock,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Upload,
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
import { getPublishedSyllabusForLessonPlanning } from "../../data/syllabusPlanningStore.js";
import { getLessonPlans } from "../../data/lessonPlanningStore.js";
import {
  ASSIGNMENT_TYPES,
  SUBMISSION_MODES,
  closeAssignmentById,
  deleteDraftAssignment,
  deriveAssignmentStatus,
  downloadAssignmentFile,
  duplicateAssignment,
  extendAssignmentDeadline,
  getAssignmentStats,
  getAssignments,
  getSubmissionsForAssignment,
  publishAssignmentById,
  resolveAssignedStudentIds,
  saveAssignment,
  saveAssignmentFile,
  subscribeAssignmentStore,
} from "../../data/assignmentStore.js";

function statusStyle(st) {
  if (st === "Active") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  if (st === "Scheduled") return { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe" };
  if (st === "Overdue") return { bg: "#fee2e2", color: "#b91c1c", border: "#fecaca" };
  if (st === "Closed") return { bg: "#e2e8f0", color: "#334155", border: "#cbd5e1" };
  return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
}

function defaultPublishAt() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function defaultDueAt() {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T17:00`;
}

function formatBytes(b) {
  if (!b) return "0 KB";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AssignmentsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("manage"); // manage | create

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Create / Edit Form
  const [editingId, setEditingId] = useState("");
  const [diaryEntryId, setDiaryEntryId] = useState("");
  const [fClass, setFClass] = useState("");
  const [fSections, setFSections] = useState([]);
  const [fSubjectId, setFSubjectId] = useState("");
  const [fUnitId, setFUnitId] = useState("");
  const [fTopicId, setFTopicId] = useState("");
  const [fLessonPlanId, setFLessonPlanId] = useState("");
  const [fTitle, setFTitle] = useState("");
  const [fType, setFType] = useState("Homework");
  const [fDesc, setFDesc] = useState("");
  const [fIsGraded, setFIsGraded] = useState(true);
  const [fMaxMarks, setFMaxMarks] = useState(20);
  const [fPublishAt, setFPublishAt] = useState(defaultPublishAt);
  const [fDueAt, setFDueAt] = useState(defaultDueAt);
  const [fAttachments, setFAttachments] = useState([]);
  const [fAssignMode, setFAssignMode] = useState("SELECTED_SECTIONS"); // ENTIRE_CLASS | SELECTED_SECTIONS | SELECTED_STUDENTS
  const [fSelectedStudents, setFSelectedStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [fSubmissionMode, setFSubmissionMode] = useState("Online");
  const [fAllowLate, setFAllowLate] = useState(false);
  const [fAllowResub, setFAllowResub] = useState(false);
  const [fAllowText, setFAllowText] = useState(true);
  const [fAllowFile, setFAllowFile] = useState(true);
  const [formError, setFormError] = useState("");
  const [uploading, setUploading] = useState(false);

  // Modals
  const [viewItem, setViewItem] = useState(null);
  const [publishConfirm, setPublishConfirm] = useState(null);
  const [extendModal, setExtendModal] = useState(null);
  const [newDeadline, setNewDeadline] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeAssignmentStore(() => setTick((v) => v + 1)), []);
  useEffect(() => { if (activeYear?.id) setFilterYear(activeYear.id); }, [activeYear?.id]);

  // Pre-fill from Teacher Work Diary link if query params exist
  useEffect(() => {
    const fromDiary = searchParams.get("fromDiary");
    if (!fromDiary) return;
    setEditingId("");
    setDiaryEntryId(fromDiary);
    const cls = searchParams.get("class") || "";
    const sec = searchParams.get("section") || "";
    const sub = searchParams.get("subject") || "";
    const topic = searchParams.get("topic") || "";
    const hw = searchParams.get("homework") || "";
    setFClass(cls);
    setFSections(sec ? [sec] : []);
    setFSubjectId(sub);
    setFTitle(topic ? `Homework: ${topic}` : "Homework Assignment");
    setFType("Homework");
    setFDesc(hw || topic || "");
    setFAssignMode(sec ? "SELECTED_SECTIONS" : "ENTIRE_CLASS");
    setTab("create");
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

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
  const allTeachers = useMemo(() => getAllTeachers(), [tick]);
  const enrolledStudents = useMemo(() => getEnrolledStudents().filter((s) => s.status === "Active"), [tick]);

  const allAssignments = useMemo(() => getAssignments(scope), [scope, tick]);
  const filteredAssignments = useMemo(
    () =>
      getAssignments(scope, {
        className: filterClass,
        sectionName: filterSection,
        subjectId: filterSubject,
        teacherId: filterTeacher,
        assignmentType: filterType,
        status: filterStatus,
        fromDate,
        toDate,
        search,
      }),
    [scope, filterClass, filterSection, filterSubject, filterTeacher, filterType, filterStatus, fromDate, toDate, search, tick]
  );
  const paginated = useMemo(
    () => filteredAssignments.slice((page - 1) * pageSize, page * pageSize),
    [filteredAssignments, page, pageSize]
  );

  const summary = useMemo(() => {
    const statuses = allAssignments.map((a) => deriveAssignmentStatus(a));
    return {
      total: allAssignments.length,
      active: statuses.filter((s) => s === "Active").length,
      draft: statuses.filter((s) => s === "Draft").length,
      overdue: statuses.filter((s) => s === "Overdue").length,
    };
  }, [allAssignments]);

  const fSectionOptions = useMemo(
    () => (classList.find((c) => c.name === fClass)?.sections || []).map((s) => s.name),
    [classList, fClass]
  );
  const fSubjects = useMemo(
    () => (fClass ? getActiveSubjectsForClass(fClass, scope.academicYearId) : allSubjects),
    [fClass, scope.academicYearId, allSubjects]
  );
  const autoTeacher = useMemo(() => {
    if (!fClass || !fSubjectId) return null;
    const sec = fSections[0] || fSectionOptions[0] || "";
    if (!sec) return null;
    const alloc = getAllocationsBySection(fClass, sec, scope).find((a) => a.subjectId === fSubjectId);
    return alloc ? getTeacherById(alloc.teacherId) : null;
  }, [fClass, fSections, fSectionOptions, fSubjectId, scope]);

  const linkedSyllabus = useMemo(
    () => (fClass && fSections[0] && fSubjectId ? getPublishedSyllabusForLessonPlanning(scope, fClass, fSections[0], fSubjectId) : null),
    [scope, fClass, fSections, fSubjectId]
  );
  const linkedLessons = useMemo(
    () => (fClass && fSubjectId ? getLessonPlans(scope, { className: fClass, subjectId: fSubjectId }) : []),
    [scope, fClass, fSubjectId]
  );

  const eligibleStudentsForTable = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return enrolledStudents
      .filter((s) => !fClass || s.className === fClass)
      .filter((s) => fSections.length === 0 || fSections.includes(s.section))
      .filter((s) => {
        if (!q) return true;
        return `${s.fullName} ${s.admissionNo} ${s.rollNo}`.toLowerCase().includes(q);
      });
  }, [enrolledStudents, fClass, fSections, studentSearch]);

  const resolvedAssignedCount = useMemo(
    () =>
      resolveAssignedStudentIds({
        className: fClass,
        sectionNames: fSections,
        assignMode: fAssignMode,
        selectedStudentIds: fSelectedStudents,
      }).length,
    [fClass, fSections, fAssignMode, fSelectedStudents]
  );

  const resetForm = () => {
    setEditingId("");
    setDiaryEntryId("");
    setFClass("");
    setFSections([]);
    setFSubjectId("");
    setFUnitId("");
    setFTopicId("");
    setFLessonPlanId("");
    setFTitle("");
    setFType("Homework");
    setFDesc("");
    setFIsGraded(true);
    setFMaxMarks(20);
    setFPublishAt(defaultPublishAt());
    setFDueAt(defaultDueAt());
    setFAttachments([]);
    setFAssignMode("SELECTED_SECTIONS");
    setFSelectedStudents([]);
    setFSubmissionMode("Online");
    setFAllowLate(false);
    setFAllowResub(false);
    setFAllowText(true);
    setFAllowFile(true);
    setFormError("");
  };

  const handleEdit = (a) => {
    setEditingId(a.id);
    setDiaryEntryId(a.diaryEntryId || "");
    setFClass(a.className || "");
    setFSections(a.sectionNames || []);
    setFSubjectId(a.subjectId || "");
    setFUnitId(a.unitId || "");
    setFTopicId(a.topicId || "");
    setFLessonPlanId(a.lessonPlanId || "");
    setFTitle(a.title || "");
    setFType(a.assignmentType || "Homework");
    setFDesc(a.description || "");
    setFIsGraded(a.isGraded !== false);
    setFMaxMarks(a.maxMarks || 0);
    setFPublishAt((a.publishAt || "").slice(0, 16) || defaultPublishAt());
    setFDueAt((a.dueAt || "").slice(0, 16) || defaultDueAt());
    setFAttachments(a.attachments || []);
    setFAssignMode(a.assignMode || "SELECTED_SECTIONS");
    setFSelectedStudents(a.selectedStudentIds || []);
    setFSubmissionMode(a.submissionMode || "Online");
    setFAllowLate(Boolean(a.allowLateSubmission));
    setFAllowResub(Boolean(a.allowResubmission));
    setFAllowText(a.allowTextResponse !== false);
    setFAllowFile(a.allowFileUpload !== false);
    setFormError("");
    setTab("create");
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setFormError("");
    try {
      const saved = [];
      for (const file of files) {
        saved.push(await saveAssignmentFile(file));
      }
      setFAttachments((prev) => [...prev, ...saved]);
      setToast({ type: "success", message: `Attached ${saved.length} file(s).` });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = (publish = false) => {
    setFormError("");
    try {
      saveAssignment({
        data: {
          id: editingId,
          diaryEntryId,
          schoolId: scope.schoolId,
          branchId: scope.branchId,
          academicYearId: scope.academicYearId,
          className: fClass,
          sectionNames: fSections,
          subjectId: fSubjectId,
          teacherId: autoTeacher?.id || "",
          unitId: fUnitId,
          topicId: fTopicId,
          lessonPlanId: fLessonPlanId,
          title: fTitle,
          assignmentType: fType,
          description: fDesc,
          isGraded: fIsGraded,
          maxMarks: fIsGraded ? Number(fMaxMarks) : 0,
          publishAt: fPublishAt,
          dueAt: fDueAt,
          attachments: fAttachments,
          assignMode: fAssignMode,
          selectedStudentIds: fSelectedStudents,
          submissionMode: fSubmissionMode,
          allowLateSubmission: fAllowLate,
          allowResubmission: fAllowResub,
          allowTextResponse: fAllowText,
          allowFileUpload: fAllowFile,
        },
        publish,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setPublishConfirm(null);
      resetForm();
      setTab("manage");
      setToast({
        type: "success",
        message: publish ? "Assignment published and visible to assigned students." : "Assignment saved as draft.",
      });
    } catch (err) {
      setPublishConfirm(null);
      setFormError(err.message);
    }
  };

  const handleExportExcel = () => {
    if (!filteredAssignments.length) return;
    const rows = filteredAssignments.map((a) => {
      const st = getAssignmentStats(a.id);
      return {
        Title: a.title,
        Class: a.className,
        Sections: (a.sectionNames || []).join(", ") || "All",
        Subject: getSubjectById(a.subjectId)?.name || a.subjectId,
        Teacher: getTeacherById(a.teacherId)?.name || "—",
        Type: a.assignmentType,
        "Due Date": (a.dueAt || "").replace("T", " "),
        "Max Marks": a.isGraded ? a.maxMarks : "Ungraded",
        Submitted: `${st.submitted}/${st.assigned} (${st.percent}%)`,
        Status: deriveAssignmentStatus(a),
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Assignments");
    XLSX.writeFile(wb, "Assignments_Report.xlsx");
    setToast({ type: "success", message: `Exported ${rows.length} assignment(s).` });
  };

  const classOptions = useMemo(() => classList.map((c) => ({ value: c.name, label: c.name })), [classList]);
  const subjectOptions = useMemo(() => fSubjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code || "SUB"})` })), [fSubjects]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: tab === "create" ? 96 : 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Assignments
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Create, attach files, assign to classes or specific students, and track Student Portal submissions.
          </p>
        </div>
        {tab === "manage" && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="secondary" disabled={!filteredAssignments.length} onClick={handleExportExcel}>
              <FileSpreadsheet size={14} /> Export Excel
            </Button>
            <Button variant="primary" onClick={() => { resetForm(); setTab("create"); }}>
              <Plus size={14} /> Create Assignment
            </Button>
          </div>
        )}
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Assignments", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: BookOpen },
          { key: "Active", label: "Active Assignments", value: summary.active, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { key: "Draft", label: "Draft Assignments", value: summary.draft, color: "#B45309", bg: "#FEF3C7", icon: FileText },
          { key: "Overdue", label: "Overdue Assignments", value: summary.overdue, color: "#B91C1C", bg: "#FEE2E2", icon: AlertCircle },
        ].map((card) => {
          const Icon = card.icon;
          const active = tab === "manage" && filterStatus === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => { setTab("manage"); setFilterStatus(card.key); }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 16px",
                borderRadius: 12,
                background: "#fff",
                border: active ? `1.5px solid ${card.color}` : "1px solid var(--border)",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{card.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{card.value}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: card.bg, color: card.color, display: "grid", placeItems: "center" }}>
                <Icon size={20} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[
          { id: "manage", label: "Manage Assignments" },
          { id: "create", label: editingId ? "Edit Assignment" : "Create Assignment" },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: "10px 16px",
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                color: active ? "#2563EB" : "var(--muted)",
                background: "transparent",
                border: "none",
                borderBottom: active ? "2.5px solid #2563EB" : "2.5px solid transparent",
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MANAGE */}
      {tab === "manage" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, alignItems: "end" }}>
            <div><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Class</label><Select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setFilterSection("ALL"); }}><option value="ALL">All Classes</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Section</label><Select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} disabled={filterClass === "ALL"}><option value="ALL">All Sections</option>{(classList.find((c) => c.name === filterClass)?.sections || []).map((s) => <option key={s.name} value={s.name}>Section {s.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Subject</label><Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}><option value="ALL">All Subjects</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Teacher</label><Select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}><option value="ALL">All Teachers</option>{allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Type</label><Select value={filterType} onChange={(e) => setFilterType(e.target.value)}><option value="ALL">All Types</option>{ASSIGNMENT_TYPES.map((tp) => <option key={tp} value={tp}>{tp}</option>)}</Select></div>
            <div><label style={labelStyle}>Status</label><Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="ALL">All Statuses</option>{["Draft", "Scheduled", "Active", "Overdue", "Closed"].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
            <div><label style={labelStyle}>From</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
            <div><label style={labelStyle}>To</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
            <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Title, subject..." /></div>
            <Button variant="secondary" onClick={() => { setFilterClass("ALL"); setFilterSection("ALL"); setFilterSubject("ALL"); setFilterTeacher("ALL"); setFilterType("ALL"); setFilterStatus("ALL"); setFromDate(""); setToDate(""); setSearch(""); }}><RotateCcw size={13} /> Reset</Button>
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                    <th style={{ padding: "11px 12px" }}>Assignment Title</th>
                    <th style={{ padding: "11px 12px" }}>Class & Section</th>
                    <th style={{ padding: "11px 12px" }}>Subject</th>
                    <th style={{ padding: "11px 12px" }}>Assigned By</th>
                    <th style={{ padding: "11px 12px" }}>Due Date</th>
                    <th style={{ padding: "11px 12px", textAlign: "center" }}>Marks</th>
                    <th style={{ padding: "11px 12px", minWidth: 150 }}>Submissions</th>
                    <th style={{ padding: "11px 12px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr><td colSpan={9} style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>No assignments found. Click <strong>Create Assignment</strong> to get started.</td></tr>
                  ) : (
                    paginated.map((a) => {
                      const st = deriveAssignmentStatus(a);
                      const pill = statusStyle(st);
                      const stats = getAssignmentStats(a.id);
                      return (
                        <tr key={a.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ fontWeight: 600, color: "var(--heading)" }}>{a.title}</div>
                            <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{a.assignmentType}{(a.attachments?.length || 0) > 0 ? ` · ${a.attachments.length} file(s)` : ""}</div>
                          </td>
                          <td style={{ padding: "10px 12px" }}>{a.className} {a.sectionNames?.length ? `(${a.sectionNames.join(", ")})` : "(All)"}</td>
                          <td style={{ padding: "10px 12px" }}>{getSubjectById(a.subjectId)?.name || a.subjectId}</td>
                          <td style={{ padding: "10px 12px" }}>{getTeacherById(a.teacherId)?.name || a.createdBy || "—"}</td>
                          <td style={{ padding: "10px 12px", fontSize: 12 }}>{(a.dueAt || "").replace("T", " ") || "—"}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>{a.isGraded ? a.maxMarks : "—"}</td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>{stats.submitted}/{stats.assigned} Submitted — {stats.percent}%</div>
                            <div style={{ height: 6, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                              <div style={{ width: `${stats.percent}%`, height: "100%", background: "#2563EB" }} />
                            </div>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{st}</span>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 3 }}>
                              <button type="button" title="View" onClick={() => setViewItem(a)} style={iconBtnStyle}><Eye size={13} /></button>
                              <button type="button" title="Edit" onClick={() => handleEdit(a)} style={iconBtnStyle}><Pencil size={13} /></button>
                              <button type="button" title="Duplicate" onClick={() => { duplicateAssignment(a.id, user?.name || "School Admin"); setToast({ type: "success", message: "Duplicated as draft." }); }} style={iconBtnStyle}><Copy size={13} /></button>
                              {st === "Draft" && <button type="button" title="Publish" onClick={() => setPublishConfirm({ mode: "row", id: a.id, title: a.title })} style={{ ...iconBtnStyle, color: "#15803D" }}><Send size={13} /></button>}
                              {st !== "Draft" && <button type="button" title="View Submissions" onClick={() => navigate(`/workspace/academics/submissions?assignmentId=${a.id}`)} style={iconBtnStyle}><Users size={13} /></button>}
                              {st !== "Closed" && st !== "Draft" && <button type="button" title="Extend Deadline" onClick={() => { setExtendModal(a); setNewDeadline((a.dueAt || "").slice(0, 16) || defaultDueAt()); }} style={iconBtnStyle}><CalendarClock size={13} /></button>}
                              {st !== "Closed" && st !== "Draft" && <button type="button" title="Close" onClick={() => { closeAssignmentById(a.id); setToast({ type: "success", message: "Assignment closed." }); }} style={iconBtnStyle}><Lock size={13} /></button>}
                              {st === "Draft" && <button type="button" title="Delete Draft" onClick={() => { try { deleteDraftAssignment(a.id); setToast({ type: "success", message: "Draft deleted." }); } catch (e) { setToast({ type: "error", message: e.message }); } }} style={{ ...iconBtnStyle, color: "#DC2626" }}><Trash2 size={13} /></button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {filteredAssignments.length > 0 && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                <Pagination page={page} pageSize={pageSize} total={filteredAssignments.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CREATE / EDIT */}
      {tab === "create" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {formError && <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 13 }}>{formError}</div>}

          {/* Section A */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Section A — Academic Information</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <div><label style={labelStyle}>Academic Year</label><Input value={yearOptions.find((y) => y.id === filterYear)?.name || ""} readOnly disabled /></div>
              <div><label style={labelStyle}>Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly disabled /></div>
              <div><label style={labelStyle}>Class *</label><SearchableSelect options={classOptions} value={fClass} onChange={(v) => { setFClass(v); setFSections([]); setFSubjectId(""); }} placeholder="Select class..." /></div>
              <div><label style={labelStyle}>Subject *</label><SearchableSelect options={subjectOptions} value={fSubjectId} onChange={setFSubjectId} placeholder="Select subject..." disabled={!fClass} /></div>
              <div><label style={labelStyle}>Teacher (Auto-filled)</label><Input value={autoTeacher?.name || ""} readOnly disabled placeholder="From allocation" /></div>
              {linkedSyllabus && (
                <div>
                  <label style={labelStyle}>Unit / Chapter (Optional)</label>
                  <Select value={fUnitId} onChange={(e) => { setFUnitId(e.target.value); setFTopicId(""); }}>
                    <option value="">None</option>
                    {linkedSyllabus.units.map((u) => <option key={u.id} value={u.id}>Unit {u.unitNumber}: {u.unitName}</option>)}
                  </Select>
                </div>
              )}
              {linkedLessons.length > 0 && (
                <div>
                  <label style={labelStyle}>Linked Lesson Plan (Optional)</label>
                  <Select value={fLessonPlanId} onChange={(e) => setFLessonPlanId(e.target.value)}>
                    <option value="">None</option>
                    {linkedLessons.map((lp) => <option key={lp.id} value={lp.id}>{lp.title}</option>)}
                  </Select>
                </div>
              )}
            </div>
            {fClass && fSectionOptions.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <label style={labelStyle}>Section(s)</label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {fSectionOptions.map((sec) => {
                    const checked = fSections.includes(sec);
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setFSections((prev) => checked ? prev.filter((x) => x !== sec) : [...prev, sec])}
                        style={{ padding: "5px 12px", borderRadius: 99, fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: checked ? "#2563EB" : "#F1F5F9", color: checked ? "#fff" : "#334155", border: "none" }}
                      >
                        Section {sec}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section B */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Section B — Assignment Details</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Assignment Title *</label><Input value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="e.g., Chapter 2 Practice Worksheet" /></div>
              <div><label style={labelStyle}>Assignment Type</label><Select value={fType} onChange={(e) => setFType(e.target.value)}>{ASSIGNMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
              <div><label style={labelStyle}>Publish Date & Time</label><Input type="datetime-local" value={fPublishAt} onChange={(e) => setFPublishAt(e.target.value)} /></div>
              <div><label style={labelStyle}>Due Date & Time *</label><Input type="datetime-local" value={fDueAt} onChange={(e) => setFDueAt(e.target.value)} /></div>
              {fIsGraded && <div><label style={labelStyle}>Maximum Marks *</label><Input type="number" min="1" value={fMaxMarks} onChange={(e) => setFMaxMarks(e.target.value)} /></div>}
              <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Description / Instructions *</label><Textarea rows={4} value={fDesc} onChange={(e) => setFDesc(e.target.value)} placeholder="Write clear instructions for students..." /></div>
            </div>
          </div>

          {/* Section C: Attachments */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Section C — Attachments (IndexedDB, max 10 MB each)</h3>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, background: "#EFF6FF", color: "#1D4ED8", border: "1px solid #BFDBFE", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
                <Upload size={14} /> {uploading ? "Uploading..." : "Attach File"}
                <input type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp" onChange={handleFileUpload} />
              </label>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>PDF, Word, Excel, CSV, PNG, JPG, WEBP</span>
            </div>
            {fAttachments.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12 }}>
                {fAttachments.map((att, i) => (
                  <div key={att.fileId || i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", borderRadius: 8, background: "#F8FAFC", border: "1px solid var(--border)", fontSize: 12.5 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Paperclip size={13} /> <strong>{att.name}</strong> <span style={{ color: "var(--muted)" }}>({formatBytes(att.size)})</span></span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" onClick={() => downloadAssignmentFile(att)} style={iconBtnStyle} title="Download"><Download size={13} /></button>
                      <button type="button" onClick={() => setFAttachments((prev) => prev.filter((_, idx) => idx !== i))} style={{ ...iconBtnStyle, color: "#DC2626" }} title="Remove"><Trash2 size={13} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section D: Assign To */}
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>Section D — Assign To</h3>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: "#2563EB" }}>{resolvedAssignedCount} student(s) assigned</span>
            </div>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13 }}>
              {[
                { id: "ENTIRE_CLASS", label: "Entire Class" },
                { id: "SELECTED_SECTIONS", label: "Selected Sections" },
                { id: "SELECTED_STUDENTS", label: "Selected Students" },
              ].map((opt) => (
                <label key={opt.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                  <input type="radio" name="assignMode" checked={fAssignMode === opt.id} onChange={() => setFAssignMode(opt.id)} />
                  {opt.label}
                </label>
              ))}
            </div>
            {fAssignMode === "SELECTED_STUDENTS" && (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                  <Input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Search student name, admission no..." style={{ maxWidth: 280 }} />
                  <Button variant="secondary" onClick={() => setFSelectedStudents(eligibleStudentsForTable.map((s) => s.id))}>Select All</Button>
                  <Button variant="secondary" onClick={() => setFSelectedStudents([])}>Clear</Button>
                </div>
                <div style={{ maxHeight: 240, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                    <thead><tr style={{ background: "#F8FAFC", textAlign: "left" }}><th style={{ padding: 8, width: 38 }}></th><th style={{ padding: 8 }}>Student</th><th style={{ padding: 8 }}>Adm No.</th><th style={{ padding: 8 }}>Roll</th><th style={{ padding: 8 }}>Class</th></tr></thead>
                    <tbody>
                      {eligibleStudentsForTable.map((s) => {
                        const checked = fSelectedStudents.includes(s.id);
                        return (
                          <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                            <td style={{ padding: 8 }}><input type="checkbox" checked={checked} onChange={() => setFSelectedStudents((prev) => checked ? prev.filter((x) => x !== s.id) : [...prev, s.id])} /></td>
                            <td style={{ padding: 8, display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ width: 26, height: 26, borderRadius: "50%", background: "#DBEAFE", color: "#1D4ED8", display: "inline-grid", placeItems: "center", fontSize: 11, fontWeight: 700 }}>{getStudentInitials(s.fullName)}</span>
                              {s.fullName}
                            </td>
                            <td style={{ padding: 8 }}>{s.admissionNo}</td>
                            <td style={{ padding: 8 }}>{s.rollNo || "—"}</td>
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

          {/* Section E: Submission Settings */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Section E — Submission Settings</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, alignItems: "center" }}>
              <div><label style={labelStyle}>Submission Mode</label><Select value={fSubmissionMode} onChange={(e) => setFSubmissionMode(e.target.value)}>{SUBMISSION_MODES.map((m) => <option key={m} value={m}>{m}</option>)}</Select></div>
              <label style={checkLabel}><input type="checkbox" checked={fIsGraded} onChange={(e) => setFIsGraded(e.target.checked)} /> Graded Assignment</label>
              <label style={checkLabel}><input type="checkbox" checked={fAllowLate} onChange={(e) => setFAllowLate(e.target.checked)} /> Allow Late Submission</label>
              <label style={checkLabel}><input type="checkbox" checked={fAllowResub} onChange={(e) => setFAllowResub(e.target.checked)} /> Allow Resubmission</label>
              <label style={checkLabel}><input type="checkbox" checked={fAllowText} onChange={(e) => setFAllowText(e.target.checked)} /> Allow Text Response</label>
              <label style={checkLabel}><input type="checkbox" checked={fAllowFile} onChange={(e) => setFAllowFile(e.target.checked)} /> Allow File Upload</label>
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div style={{ position: "sticky", bottom: 0, zIndex: 20, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
            <span style={{ fontSize: 13 }}>Assigned Students: <strong>{resolvedAssignedCount}</strong></span>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button variant="secondary" onClick={resetForm}><RotateCcw size={14} /> Reset</Button>
              <Button variant="secondary" onClick={() => handleSave(false)}><Save size={14} /> Save Draft</Button>
              <Button variant="primary" onClick={() => setPublishConfirm({ mode: "form", title: fTitle })}><Send size={14} /> Publish Assignment</Button>
            </div>
          </div>
        </div>
      )}

      {/* View Assignment Modal */}
      {viewItem && (() => {
        const stats = getAssignmentStats(viewItem.id);
        const subs = getSubmissionsForAssignment(viewItem.id);
        const assignedIds = resolveAssignedStudentIds(viewItem);
        const subMap = new Map(subs.map((s) => [s.studentId, s]));
        return (
          <div style={modalOverlayStyle} onClick={() => setViewItem(null)}>
            <div style={{ ...modalCardStyle, maxWidth: 800 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, color: "#17365D" }}>{viewItem.title}</h2>
                  <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{viewItem.className} · {getSubjectById(viewItem.subjectId)?.name} · Due: {(viewItem.dueAt || "").replace("T", " ")}</div>
                </div>
                <button type="button" onClick={() => setViewItem(null)} style={iconBtnStyle}><X size={16} /></button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 12 }}>
                {[["Assigned", stats.assigned, "#EFF6FF", "#1D4ED8"], ["Submitted", stats.submitted, "#DCFCE7", "#15803D"], ["Pending", stats.pending, "#FEF3C7", "#B45309"], ["Evaluated", stats.evaluated, "#F3E8FF", "#7C3AED"]].map(([l, v, bg, c]) => (
                  <div key={l} style={{ background: bg, borderRadius: 8, padding: "10px 12px" }}><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{l}</div><div style={{ fontSize: 20, fontWeight: 700, color: c }}>{v}</div></div>
                ))}
              </div>
              <p style={{ fontSize: 13, whiteSpace: "pre-wrap", background: "#F8FAFC", padding: 10, borderRadius: 8 }}>{viewItem.description}</p>
              {viewItem.attachments?.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                  {viewItem.attachments.map((att) => (
                    <button key={att.fileId} type="button" onClick={() => downloadAssignmentFile(att)} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, padding: "5px 10px", borderRadius: 6, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1D4ED8", cursor: "pointer" }}>
                      <Download size={12} /> {att.name}
                    </button>
                  ))}
                </div>
              )}
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead><tr style={{ background: "#F1F5F9", textAlign: "left" }}><th style={{ padding: 7 }}>Student</th><th style={{ padding: 7 }}>Status</th><th style={{ padding: 7 }}>Marks</th></tr></thead>
                <tbody>
                  {assignedIds.map((sid) => {
                    const stu = enrolledStudents.find((s) => s.id === sid);
                    const sub = subMap.get(sid);
                    return (
                      <tr key={sid} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: 7 }}>{stu?.fullName || sid}</td>
                        <td style={{ padding: 7 }}>{sub ? sub.status : "Pending"}</td>
                        <td style={{ padding: 7 }}>{sub?.marksAwarded != null ? `${sub.marksAwarded}/${viewItem.maxMarks}` : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Extend Deadline Modal */}
      {extendModal && (
        <div style={modalOverlayStyle} onClick={() => setExtendModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", fontSize: 16, color: "#17365D" }}>Extend Deadline</h3>
            <Input type="datetime-local" value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setExtendModal(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => { try { extendAssignmentDeadline(extendModal.id, newDeadline); setExtendModal(null); setToast({ type: "success", message: "Deadline extended." }); } catch (e) { setToast({ type: "error", message: e.message }); } }}>Save</Button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation */}
      {publishConfirm && (
        <div style={modalOverlayStyle} onClick={() => setPublishConfirm(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, color: "#17365D" }}>Publish Assignment?</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--muted)" }}>Published assignments become visible to assigned students in the Student Portal at the configured publish time.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setPublishConfirm(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                if (publishConfirm.mode === "form") handleSave(true);
                else {
                  try { publishAssignmentById(publishConfirm.id); setPublishConfirm(null); setToast({ type: "success", message: "Assignment published." }); }
                  catch (e) { setPublishConfirm(null); setToast({ type: "error", message: e.message }); }
                }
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
const checkLabel = { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
