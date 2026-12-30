import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getActiveSubjectsForClass, getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllocationsBySection } from "../../data/subjectTeacherAllocationStore.js";
import { getAllTeachers, getTeacherById } from "../../data/teacherStore.js";
import {
  TEACHING_METHODS,
  getPublishedSyllabusForLessonPlanning,
  subscribeSyllabusPlanStore,
} from "../../data/syllabusPlanningStore.js";
import {
  PLANNING_TYPES,
  autoScheduleLessons,
  computePlanProgress,
  duplicateLessonPlan,
  formatIso,
  getAllLessons,
  getAvailableTeachingSlots,
  getLessonPlans,
  getLessonsByPlanId,
  getMondayOfWeek,
  getWeekScheduleGrid,
  publishLessonPlanById,
  saveLessonPlanBundle,
  subscribeLessonPlanStore,
  upsertLessonFromWeekDrawer,
} from "../../data/lessonPlanningStore.js";
import { subscribeTimetableStore } from "../../data/timetableStore.js";
import { subscribeSubstitutionStore } from "../../data/substitutionStore.js";

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusPill(status) {
  if (status === "Published" || status === "Completed") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  if (status === "In Progress") return { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe" };
  return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
}

export default function LessonPlanningPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("manage"); // manage | unit | week

  // Filters (Manage tab)
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Unit-wise form
  const [editingPlanId, setEditingPlanId] = useState("");
  const [uClass, setUClass] = useState("");
  const [uSection, setUSection] = useState("");
  const [uSubjectId, setUSubjectId] = useState("");
  const [uUnitId, setUUnitId] = useState("");
  const [uTitle, setUTitle] = useState("");
  const [uStartDate, setUStartDate] = useState(activeYear?.startDate || "2026-04-01");
  const [uEndDate, setUEndDate] = useState(activeYear?.endDate || "2026-04-30");
  const [draftLessons, setDraftLessons] = useState([]);
  const [formError, setFormError] = useState("");

  // Week-wise state
  const [wClass, setWClass] = useState("Class 1");
  const [wSection, setWSection] = useState("A");
  const [wSubject, setWSubject] = useState("ALL");
  const [wTeacher, setWTeacher] = useState("ALL");
  const [weekStart, setWeekStart] = useState(() => getMondayOfWeek(formatIso(new Date())));
  const [drawerCell, setDrawerCell] = useState(null);
  const [drawerForm, setDrawerForm] = useState({
    unitId: "",
    unitName: "",
    topicId: "",
    topicName: "",
    title: "",
    learningObjectives: "",
    teachingMethod: "Classroom Teaching",
    resources: "",
    activities: "",
    assessment: "",
    homework: "",
    expectedOutcomes: "",
  });

  // Modals / Toast
  const [viewPlan, setViewPlan] = useState(null);
  const [publishConfirm, setPublishConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const unsubs = [
      subscribeLessonPlanStore(() => setTick((v) => v + 1)),
      subscribeSyllabusPlanStore(() => setTick((v) => v + 1)),
      subscribeTimetableStore(() => setTick((v) => v + 1)),
      subscribeSubstitutionStore(() => setTick((v) => v + 1)),
    ];
    return () => unsubs.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    if (activeYear?.id) setFilterYear(activeYear.id);
  }, [activeYear?.id]);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearOptions = useMemo(
    () =>
      Array.isArray(academicYears) && academicYears.length
        ? academicYears
        : activeYear
        ? [activeYear]
        : [{ id: "ay-2026-27", name: "2026-2027", startDate: "2026-04-01", endDate: "2027-03-31" }],
    [academicYears, activeYear]
  );
  const selectedYearObj = useMemo(
    () => yearOptions.find((y) => y.id === filterYear) || activeYear || yearOptions[0],
    [yearOptions, filterYear, activeYear]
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
  const allPlans = useMemo(() => getLessonPlans(scope), [scope, tick]);
  const allLessons = useMemo(() => getAllLessons(scope), [scope, tick]);

  const filteredPlans = useMemo(
    () =>
      getLessonPlans(scope, {
        className: filterClass,
        sectionName: filterSection,
        subjectId: filterSubject,
        teacherId: filterTeacher,
        planningType: filterType,
        status: filterStatus,
        fromDate,
        toDate,
      }),
    [scope, filterClass, filterSection, filterSubject, filterTeacher, filterType, filterStatus, fromDate, toDate, tick]
  );

  const paginatedPlans = useMemo(
    () => filteredPlans.slice((page - 1) * pageSize, page * pageSize),
    [filteredPlans, page, pageSize]
  );

  const summary = useMemo(
    () => ({
      total: allPlans.length,
      draft: allPlans.filter((p) => p.status === "Draft").length,
      published: allPlans.filter((p) => p.status === "Published").length,
      completed: allLessons.filter((l) => l.teachingStatus === "Completed").length,
    }),
    [allPlans, allLessons]
  );

  // Unit-wise linked syllabus & units
  const uSectionOptions = useMemo(
    () => (classList.find((c) => c.name === uClass)?.sections || []).map((s) => s.name),
    [classList, uClass]
  );
  const uSubjects = useMemo(
    () => (uClass ? getActiveSubjectsForClass(uClass, scope.academicYearId) : allSubjects),
    [uClass, scope.academicYearId, allSubjects]
  );
  const uSyllabus = useMemo(
    () =>
      uClass && uSection && uSubjectId
        ? getPublishedSyllabusForLessonPlanning(scope, uClass, uSection, uSubjectId)
        : null,
    [scope, uClass, uSection, uSubjectId, tick]
  );
  const uUnits = uSyllabus?.units || [];
  const selectedUnit = useMemo(() => uUnits.find((u) => u.id === uUnitId) || null, [uUnits, uUnitId]);
  const uTeacher = useMemo(() => {
    if (!uClass || !uSection || !uSubjectId) return null;
    if (uSyllabus?.teacherId) return getTeacherById(uSyllabus.teacherId);
    const alloc = getAllocationsBySection(uClass, uSection, scope).find((a) => a.subjectId === uSubjectId);
    return alloc ? getTeacherById(alloc.teacherId) : null;
  }, [uClass, uSection, uSubjectId, uSyllabus, scope]);

  const availableSlots = useMemo(
    () =>
      uClass && uSection && uSubjectId && uStartDate && uEndDate
        ? getAvailableTeachingSlots({ scope, className: uClass, sectionName: uSection, subjectId: uSubjectId, startDate: uStartDate, endDate: uEndDate })
        : [],
    [scope, uClass, uSection, uSubjectId, uStartDate, uEndDate, tick]
  );

  const unitTotals = useMemo(() => {
    const allocated = Number(selectedUnit?.allocatedPeriods) || 0;
    const planned = draftLessons.reduce((s, l) => s + Math.max(0, Number(l.requiredPeriods) || 0), 0);
    const scheduled = draftLessons.filter((l) => l.scheduledDate && l.periodId).length;
    return {
      totalTopics: selectedUnit?.topics?.length || 0,
      allocated,
      planned,
      remaining: allocated - planned,
      totalLessons: draftLessons.length,
      scheduledPeriods: scheduled,
    };
  }, [selectedUnit, draftLessons]);

  // Week-wise grid
  const wSectionOptions = useMemo(
    () => (classList.find((c) => c.name === wClass)?.sections || []).map((s) => s.name),
    [classList, wClass]
  );
  const weekGrid = useMemo(
    () =>
      wClass && wSection
        ? getWeekScheduleGrid({ scope, className: wClass, sectionName: wSection, weekStartIso: weekStart, subjectFilter: wSubject, teacherFilter: wTeacher })
        : { weekDates: [], rows: [] },
    [scope, wClass, wSection, weekStart, wSubject, wTeacher, tick]
  );
  const drawerSyllabus = useMemo(
    () =>
      drawerCell?.subjectId
        ? getPublishedSyllabusForLessonPlanning(scope, wClass, wSection, drawerCell.subjectId)
        : null,
    [scope, wClass, wSection, drawerCell?.subjectId, tick]
  );

  // When selecting a unit in Unit-wise mode, auto-populate lessons from its topics
  const handleSelectUnit = (unitId) => {
    setUUnitId(unitId);
    const u = uUnits.find((item) => item.id === unitId);
    if (!u) {
      setDraftLessons([]);
      return;
    }
    if (u.startDate) setUStartDate(u.startDate);
    if (u.endDate) setUEndDate(u.endDate);
    setUTitle(`${uClass}-${uSection} · ${u.unitName}`);
    const seeded = (u.topics || []).map((t) => ({
      id: uid("les"),
      unitId: u.id,
      unitName: u.unitName,
      topicId: t.id,
      topicName: t.name,
      subtopic: t.subtopic || "",
      title: t.name || "Untitled Lesson",
      learningObjectives: u.objectives || "",
      teachingMethod: t.teachingMethod || "Classroom Teaching",
      resources: "",
      activities: "",
      assessment: "",
      homework: "",
      expectedOutcomes: t.learningOutcome || "",
      requiredPeriods: Math.max(1, Number(t.requiredPeriods) || 1),
      scheduledDate: "",
      day: "",
      periodId: "",
      periodLabel: "",
      startTime: "",
      endTime: "",
      effectiveTeacherId: uTeacher?.id || "",
      teachingStatus: "Not Started",
    }));
    setDraftLessons(seeded);
  };

  const resetUnitForm = () => {
    setEditingPlanId("");
    setUClass("");
    setUSection("");
    setUSubjectId("");
    setUUnitId("");
    setUTitle("");
    setUStartDate(selectedYearObj?.startDate || "2026-04-01");
    setUEndDate(selectedYearObj?.endDate || "2026-04-30");
    setDraftLessons([]);
    setFormError("");
  };

  const handleEditPlan = (plan) => {
    setEditingPlanId(plan.id);
    setUClass(plan.className);
    setUSection(plan.sectionName);
    setUSubjectId(plan.subjectId);
    setUUnitId(plan.unitId || "");
    setUTitle(plan.title || "");
    setUStartDate(plan.startDate || selectedYearObj?.startDate || "2026-04-01");
    setUEndDate(plan.endDate || selectedYearObj?.endDate || "2026-04-30");
    setDraftLessons(JSON.parse(JSON.stringify(getLessonsByPlanId(plan.id))));
    setFormError("");
    setTab("unit");
  };

  const handleAutoSchedule = () => {
    setFormError("");
    if (!draftLessons.length) {
      setFormError("Add at least one lesson before running Auto Schedule.");
      return;
    }
    const res = autoScheduleLessons({
      scope,
      className: uClass,
      sectionName: uSection,
      subjectId: uSubjectId,
      startDate: uStartDate,
      endDate: uEndDate,
      lessons: draftLessons,
      existingPlanId: editingPlanId,
    });
    setDraftLessons(res.lessons);
    if (res.availableSlotCount === 0) {
      setToast({ type: "error", message: "No available published timetable periods found in this date range." });
    } else if (res.unscheduled.length > 0) {
      setToast({ type: "error", message: `${res.unscheduled.length} lesson(s) could not be scheduled: ${res.unscheduled.join(", ")}` });
    } else {
      setToast({ type: "success", message: "All lessons scheduled into available published timetable periods." });
    }
  };

  const handleSaveUnitPlan = (status = "Draft") => {
    setFormError("");
    try {
      saveLessonPlanBundle({
        plan: {
          id: editingPlanId,
          schoolId: scope.schoolId,
          branchId: scope.branchId,
          academicYearId: scope.academicYearId,
          className: uClass,
          sectionName: uSection,
          subjectId: uSubjectId,
          teacherId: uTeacher?.id || "",
          syllabusId: uSyllabus?.id || "",
          unitId: uUnitId,
          unitName: selectedUnit?.unitName || "",
          title: uTitle,
          planningType: "Unit-wise",
          startDate: uStartDate,
          endDate: uEndDate,
        },
        lessons: draftLessons,
        status,
        yearRange: selectedYearObj ? { startDate: selectedYearObj.startDate, endDate: selectedYearObj.endDate } : null,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setPublishConfirm(null);
      resetUnitForm();
      setTab("manage");
      setToast({ type: "success", message: `Lesson plan ${status === "Published" ? "published" : "saved as draft"}.` });
    } catch (err) {
      setPublishConfirm(null);
      setFormError(err.message);
    }
  };

  const shiftWeek = (deltaDays) => {
    const d = new Date(`${weekStart}T00:00:00`);
    d.setDate(d.getDate() + deltaDays);
    setWeekStart(formatIso(d));
  };

  const openCellDrawer = (cell) => {
    if (!cell || ["BREAK", "HOLIDAY", "EMPTY", "FILTERED", "EXAM"].includes(cell.kind)) return;
    setDrawerCell(cell);
    const l = cell.lesson;
    setDrawerForm({
      unitId: l?.unitId || "",
      unitName: l?.unitName || "",
      topicId: l?.topicId || "",
      topicName: l?.topicName || "",
      title: l?.title || "",
      learningObjectives: l?.learningObjectives || "",
      teachingMethod: l?.teachingMethod || "Classroom Teaching",
      resources: l?.resources || "",
      activities: l?.activities || "",
      assessment: l?.assessment || "",
      homework: l?.homework || "",
      expectedOutcomes: l?.expectedOutcomes || "",
    });
  };

  const handleSaveDrawer = () => {
    if (!drawerCell) return;
    try {
      upsertLessonFromWeekDrawer({
        scope,
        className: wClass,
        sectionName: wSection,
        subjectId: drawerCell.subjectId,
        teacherId: drawerCell.effectiveTeacherId || "",
        syllabusId: drawerSyllabus?.id || "",
        date: drawerCell.iso,
        day: drawerCell.day,
        periodId: drawerCell.period.id,
        periodLabel: drawerCell.period.label || drawerCell.period.id,
        startTime: drawerCell.period.startTime,
        endTime: drawerCell.period.endTime,
        lessonData: {
          ...drawerForm,
          title: drawerForm.title || drawerForm.topicName || "Lesson",
        },
        createdBy: user?.name || user?.username || "School Admin",
      });
      setDrawerCell(null);
      setToast({ type: "success", message: "Lesson saved and synced with Unit-wise Planning." });
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  };

  const handlePrintOrPdf = (plan, isPdf = false) => {
    if (!plan) return;
    const lessons = getLessonsByPlanId(plan.id);
    const subName = getSubjectById(plan.subjectId)?.name || plan.subjectId;
    const tchName = getTeacherById(plan.teacherId)?.name || "Unassigned";
    const rowsHtml = lessons
      .map(
        (l, i) => `
        <tr>
          <td style="text-align:center;">${i + 1}</td>
          <td><strong>${escapeHtml(l.title || l.topicName)}</strong>${l.subtopic ? `<div style="font-size:11px;color:#475569;">${escapeHtml(l.subtopic)}</div>` : ""}</td>
          <td>${escapeHtml(l.scheduledDate || "—")} ${l.periodLabel ? `(${escapeHtml(l.periodLabel)})` : ""}</td>
          <td>${escapeHtml(l.teachingMethod || "—")}</td>
          <td>${escapeHtml(l.homework || "—")}</td>
          <td style="text-align:center;">${escapeHtml(l.teachingStatus || "Not Started")}</td>
        </tr>`
      )
      .join("");
    const html = `<!doctype html><html><head><title>${escapeHtml(plan.title)}</title>
      <style>body{font-family:Arial,sans-serif;margin:20px;color:#0f172a}th,td{border:1px solid #cbd5e1;padding:6px 8px;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:12px}</style>
      </head><body>
      <h2 style="margin:0;color:#17365D">${escapeHtml(activeSchool?.name || "PowerStudent School")} — Lesson Plan</h2>
      <div style="font-size:12px;color:#475569;margin-top:4px">${escapeHtml(plan.title)} · ${escapeHtml(plan.className)}-${escapeHtml(plan.sectionName)} · ${escapeHtml(subName)} · Teacher: ${escapeHtml(tchName)}</div>
      <table><thead><tr style="background:#e2e8f0"><th>#</th><th>Lesson / Topic</th><th>Date & Period</th><th>Method</th><th>Homework</th><th>Status</th></tr></thead><tbody>${rowsHtml || `<tr><td colspan="6" style="text-align:center">No lessons</td></tr>`}</tbody></table>
      </body></html>`;
    const win = window.open("", "_blank", "width=1050,height=780");
    if (!win) {
      setToast({ type: "error", message: "Please allow pop-ups to print or download PDF." });
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    if (isPdf) setToast({ type: "success", message: `Save as PDF: ${plan.title}.pdf` });
  };

  const handleExportExcel = () => {
    if (!filteredPlans.length) return;
    const rowsData = filteredPlans.map((p) => {
      const m = computePlanProgress(p.id);
      return {
        "Lesson Plan Title": p.title,
        "Class & Section": `${p.className}-${p.sectionName}`,
        Subject: getSubjectById(p.subjectId)?.name || p.subjectId,
        Teacher: getTeacherById(p.teacherId)?.name || "—",
        "Unit / Chapter": p.unitName || "—",
        "Planning Type": p.planningType,
        "Start Date": p.startDate,
        "End Date": p.endDate,
        "Total Periods": m.totalPeriods,
        "Completion %": m.completionPercent,
        Status: p.status,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rowsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Lesson Plans");
    XLSX.writeFile(wb, `Lesson_Plans_${selectedYearObj?.name || "2026-2027"}.xlsx`);
    setToast({ type: "success", message: `Exported ${rowsData.length} lesson plan(s).` });
  };

  const classOptions = useMemo(() => classList.map((c) => ({ value: c.name, label: c.name })), [classList]);
  const uSectionSelectOptions = useMemo(() => uSectionOptions.map((s) => ({ value: s, label: `Section ${s}` })), [uSectionOptions]);
  const uSubjectSelectOptions = useMemo(() => uSubjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code || "SUB"})` })), [uSubjects]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: tab === "unit" ? 96 : 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Lesson Planning
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Unit-wise and week-wise lesson plans synchronized with published timetables, calendars, and substitutions.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => navigate("/workspace/academics/syllabus")}>
            <ExternalLink size={14} /> Syllabus Planning
          </Button>
          {tab === "manage" && (
            <>
              <Button variant="secondary" disabled={!filteredPlans.length} onClick={handleExportExcel}>
                <FileSpreadsheet size={14} /> Export Excel
              </Button>
              <Button variant="primary" onClick={() => { resetUnitForm(); setTab("unit"); }}>
                <Plus size={14} /> New Lesson Plan
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Lesson Plans", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: BookOpen },
          { key: "Draft", label: "Draft Plans", value: summary.draft, color: "#B45309", bg: "#FEF3C7", icon: FileText },
          { key: "Published", label: "Published Plans", value: summary.published, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { key: "COMPLETED", label: "Completed Lessons", value: summary.completed, color: "#7C3AED", bg: "#F3E8FF", icon: CalendarDays },
        ].map((card) => {
          const Icon = card.icon;
          const active = tab === "manage" && filterStatus === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setTab("manage");
                if (card.key !== "COMPLETED") setFilterStatus(card.key);
              }}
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
          { id: "manage", label: "Manage Lesson Plans" },
          { id: "unit", label: "Unit-wise Planning" },
          { id: "week", label: "Week-wise Planning" },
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

      {/* TAB 1: MANAGE LESSON PLANS */}
      {tab === "manage" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, alignItems: "end" }}>
            <div>
              <label style={labelStyle}>Academic Year</label>
              <Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
                {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Class</label>
              <Select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setFilterSection("ALL"); }}>
                <option value="ALL">All Classes</option>
                {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Section</label>
              <Select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} disabled={filterClass === "ALL"}>
                <option value="ALL">All Sections</option>
                {(classList.find((c) => c.name === filterClass)?.sections || []).map((s) => (
                  <option key={s.name} value={s.name}>Section {s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Subject</label>
              <Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
                <option value="ALL">All Subjects</option>
                {allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Teacher</label>
              <Select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}>
                <option value="ALL">All Teachers</option>
                {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Planning Type</label>
              <Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="ALL">All Types</option>
                {PLANNING_TYPES.map((pt) => <option key={pt} value={pt}>{pt}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>From</label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>To</label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Status</label>
              <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={() => { setFilterClass("ALL"); setFilterSection("ALL"); setFilterSubject("ALL"); setFilterTeacher("ALL"); setFilterType("ALL"); setFilterStatus("ALL"); setFromDate(""); setToDate(""); }}>
              <RotateCcw size={13} /> Reset Filters
            </Button>
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                    <th style={{ padding: "11px 12px" }}>Lesson Plan Title</th>
                    <th style={{ padding: "11px 12px" }}>Class & Section</th>
                    <th style={{ padding: "11px 12px" }}>Subject</th>
                    <th style={{ padding: "11px 12px" }}>Teacher</th>
                    <th style={{ padding: "11px 12px" }}>Unit / Chapter</th>
                    <th style={{ padding: "11px 12px" }}>Type</th>
                    <th style={{ padding: "11px 12px" }}>Dates</th>
                    <th style={{ padding: "11px 12px", textAlign: "center" }}>Periods</th>
                    <th style={{ padding: "11px 12px", minWidth: 120 }}>Progress</th>
                    <th style={{ padding: "11px 12px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPlans.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>
                        <div style={{ fontWeight: 600, color: "var(--heading)", marginBottom: 4 }}>No lesson plans created yet</div>
                        <div style={{ fontSize: 12.5, marginBottom: 12 }}>Use Unit-wise Planning or Week-wise Planning to schedule lessons from your published syllabus.</div>
                        <Button variant="primary" onClick={() => { resetUnitForm(); setTab("unit"); }}>
                          <Plus size={14} /> Create Lesson Plan
                        </Button>
                      </td>
                    </tr>
                  ) : (
                    paginatedPlans.map((p) => {
                      const m = computePlanProgress(p.id);
                      const pill = statusPill(p.status);
                      return (
                        <tr key={p.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--heading)" }}>{p.title}</td>
                          <td style={{ padding: "10px 12px" }}>{p.className} - {p.sectionName}</td>
                          <td style={{ padding: "10px 12px" }}>{getSubjectById(p.subjectId)?.name || p.subjectId}</td>
                          <td style={{ padding: "10px 12px" }}>{getTeacherById(p.teacherId)?.name || "—"}</td>
                          <td style={{ padding: "10px 12px" }}>{p.unitName || "—"}</td>
                          <td style={{ padding: "10px 12px" }}>{p.planningType}</td>
                          <td style={{ padding: "10px 12px", fontSize: 12 }}>{p.startDate}{p.endDate && p.endDate !== p.startDate ? ` → ${p.endDate}` : ""}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>{m.totalPeriods}</td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <div style={{ flex: 1, height: 6, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                                <div style={{ width: `${m.completionPercent}%`, height: "100%", background: "#2563EB" }} />
                              </div>
                              <span style={{ fontSize: 11.5, fontWeight: 600 }}>{m.completionPercent}%</span>
                            </div>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{p.status}</span>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 4 }}>
                              <button type="button" title="View" onClick={() => setViewPlan(p)} style={iconBtnStyle}><Eye size={14} /></button>
                              <button type="button" title="Edit" onClick={() => handleEditPlan(p)} style={iconBtnStyle}><Pencil size={14} /></button>
                              <button type="button" title="Duplicate" onClick={() => { duplicateLessonPlan(p.id, user?.name || "School Admin"); setToast({ type: "success", message: "Lesson plan duplicated as draft." }); }} style={iconBtnStyle}><Copy size={14} /></button>
                              {p.status !== "Published" && (
                                <button type="button" title="Publish" onClick={() => setPublishConfirm({ mode: "row", id: p.id, title: p.title })} style={{ ...iconBtnStyle, color: "#15803D" }}><Send size={14} /></button>
                              )}
                              <button type="button" title="Print" onClick={() => handlePrintOrPdf(p, false)} style={iconBtnStyle}><Printer size={14} /></button>
                              <button type="button" title="Download PDF" onClick={() => handlePrintOrPdf(p, true)} style={iconBtnStyle}><Download size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {filteredPlans.length > 0 && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                <Pagination page={page} pageSize={pageSize} total={filteredPlans.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: UNIT-WISE PLANNING */}
      {tab === "unit" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {formError && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <AlertTriangle size={16} /> {formError}
            </div>
          )}

          {/* Section A: Basic Information */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <h3 style={secTitleStyle}>Section A — Basic Information</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <div><label style={labelStyle}>Academic Year</label><Input value={selectedYearObj?.name || ""} readOnly disabled /></div>
              <div><label style={labelStyle}>Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly disabled /></div>
              <div>
                <label style={labelStyle}>Class *</label>
                <SearchableSelect options={classOptions} value={uClass} onChange={(v) => { setUClass(v); setUSection(""); setUSubjectId(""); setUUnitId(""); setDraftLessons([]); }} placeholder="Select class..." />
              </div>
              <div>
                <label style={labelStyle}>Section *</label>
                <SearchableSelect options={uSectionSelectOptions} value={uSection} onChange={(v) => { setUSection(v); setUUnitId(""); setDraftLessons([]); }} placeholder="Select section..." disabled={!uClass} />
              </div>
              <div>
                <label style={labelStyle}>Subject *</label>
                <SearchableSelect options={uSubjectSelectOptions} value={uSubjectId} onChange={(v) => { setUSubjectId(v); setUUnitId(""); setDraftLessons([]); }} placeholder="Select subject..." disabled={!uClass} />
              </div>
              <div><label style={labelStyle}>Assigned Teacher</label><Input value={uTeacher?.name || ""} readOnly disabled placeholder="Auto-filled" /></div>
              <div>
                <label style={labelStyle}>Unit / Chapter *</label>
                <Select value={uUnitId} onChange={(e) => handleSelectUnit(e.target.value)} disabled={!uSyllabus}>
                  <option value="">{uSyllabus ? "Select unit..." : "Publish syllabus first"}</option>
                  {uUnits.map((u) => <option key={u.id} value={u.id}>Unit {u.unitNumber}: {u.unitName} ({u.allocatedPeriods} periods)</option>)}
                </Select>
              </div>
              <div><label style={labelStyle}>Plan Title</label><Input value={uTitle} onChange={(e) => setUTitle(e.target.value)} placeholder="Lesson plan title" /></div>
              <div><label style={labelStyle}>Start Date</label><Input type="date" value={uStartDate} onChange={(e) => setUStartDate(e.target.value)} /></div>
              <div><label style={labelStyle}>End Date</label><Input type="date" value={uEndDate} onChange={(e) => setUEndDate(e.target.value)} /></div>
            </div>
            {uClass && uSection && uSubjectId && !uSyllabus && (
              <div style={{ marginTop: 12, padding: 12, borderRadius: 10, background: "#F8FAFC", border: "1px dashed #CBD5E1", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>No published syllabus found for <strong>{uClass}-{uSection}</strong> and this subject.</span>
                <Button variant="primary" onClick={() => navigate("/workspace/academics/syllabus")}><ExternalLink size={14} /> Open Syllabus Planning</Button>
              </div>
            )}
          </div>

          {/* Section B: Unit Summary */}
          {selectedUnit && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
              {[
                { label: "Total Topics", val: unitTotals.totalTopics, bg: "#F1F5F9", color: "#17365D" },
                { label: "Allocated Periods", val: unitTotals.allocated, bg: "#EFF6FF", color: "#2563EB" },
                { label: "Planned Periods", val: unitTotals.planned, bg: "#E0F2FE", color: "#0369A1" },
                { label: "Remaining Periods", val: unitTotals.remaining, bg: unitTotals.remaining < 0 ? "#FEF2F2" : "#DCFCE7", color: unitTotals.remaining < 0 ? "#B91C1C" : "#15803D" },
              ].map((k) => (
                <div key={k.label} style={{ background: k.bg, borderRadius: 10, padding: "12px 14px" }}>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: k.color }}>{k.val}</div>
                </div>
              ))}
            </div>
          )}

          {/* Section C & D: Lesson Details & Schedule */}
          {uClass && uSection && uSubjectId && (
            <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>
                  Section C & D — Lesson Details & Schedule ({availableSlots.length} available periods)
                </h3>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Button variant="secondary" onClick={() => setDraftLessons((prev) => [...prev, { id: uid("les"), unitId: uUnitId, unitName: selectedUnit?.unitName || "", topicId: "", topicName: "", subtopic: "", title: "", learningObjectives: selectedUnit?.objectives || "", teachingMethod: "Classroom Teaching", resources: "", activities: "", assessment: "", homework: "", expectedOutcomes: "", requiredPeriods: 1, scheduledDate: "", day: "", periodId: "", periodLabel: "", startTime: "", endTime: "", effectiveTeacherId: uTeacher?.id || "", teachingStatus: "Not Started" }])}>
                    <Plus size={14} /> Add Lesson
                  </Button>
                  <Button variant="primary" onClick={handleAutoSchedule}>
                    <Sparkles size={14} /> Auto Schedule
                  </Button>
                  <Button variant="secondary" onClick={() => setDraftLessons((prev) => prev.map((l) => ({ ...l, scheduledDate: "", day: "", periodId: "", periodLabel: "", startTime: "", endTime: "" })))}>
                    <RotateCcw size={14} /> Reset Schedule
                  </Button>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "var(--muted)" }}>
                      <th style={{ padding: 8, minWidth: 160 }}>Lesson Title / Topic</th>
                      <th style={{ padding: 8, minWidth: 140 }}>Method</th>
                      <th style={{ padding: 8, minWidth: 140 }}>Homework</th>
                      <th style={{ padding: 8, width: 70 }}>Periods</th>
                      <th style={{ padding: 8, minWidth: 180 }}>Scheduled Slot</th>
                      <th style={{ padding: 8, width: 100 }}>Status</th>
                      <th style={{ padding: 8, width: 52, textAlign: "right" }}>Del</th>
                    </tr>
                  </thead>
                  <tbody>
                    {draftLessons.length === 0 ? (
                      <tr><td colSpan={7} style={{ padding: 18, textAlign: "center", color: "var(--muted)" }}>Select a unit or click <strong>Add Lesson</strong>.</td></tr>
                    ) : (
                      draftLessons.map((l, idx) => (
                        <tr key={l.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: 6 }}>
                            <Input value={l.title} onChange={(e) => setDraftLessons((prev) => prev.map((x, i) => i === idx ? { ...x, title: e.target.value } : x))} placeholder="Lesson title" />
                          </td>
                          <td style={{ padding: 6 }}>
                            <Select value={l.teachingMethod} onChange={(e) => setDraftLessons((prev) => prev.map((x, i) => i === idx ? { ...x, teachingMethod: e.target.value } : x))}>
                              {TEACHING_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                            </Select>
                          </td>
                          <td style={{ padding: 6 }}>
                            <Input value={l.homework} onChange={(e) => setDraftLessons((prev) => prev.map((x, i) => i === idx ? { ...x, homework: e.target.value } : x))} placeholder="Optional homework" />
                          </td>
                          <td style={{ padding: 6 }}>
                            <Input type="number" min="1" value={l.requiredPeriods} onChange={(e) => setDraftLessons((prev) => prev.map((x, i) => i === idx ? { ...x, requiredPeriods: Number(e.target.value) } : x))} />
                          </td>
                          <td style={{ padding: 6, fontSize: 12 }}>
                            {l.scheduledDate ? (
                              <div>
                                <strong>{l.scheduledDate}</strong> ({l.day})
                                <div style={{ color: "var(--muted)" }}>{l.periodLabel} · {l.startTime}–{l.endTime} {l.isSubstituted ? "· Substituted" : ""}</div>
                              </div>
                            ) : (
                              <span style={{ color: "var(--muted)" }}>Unscheduled</span>
                            )}
                          </td>
                          <td style={{ padding: 6 }}>
                            <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 99, background: "#F1F5F9", color: "#334155" }}>{l.teachingStatus || "Not Started"}</span>
                          </td>
                          <td style={{ padding: 6, textAlign: "right" }}>
                            <button type="button" onClick={() => setDraftLessons((prev) => prev.filter((_, i) => i !== idx))} style={{ ...iconBtnStyle, color: "#DC2626" }}><Trash2 size={13} /></button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Sticky Action Bar */}
          <div style={{ position: "sticky", bottom: 0, zIndex: 20, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
            <div style={{ display: "flex", gap: 16, fontSize: 13, flexWrap: "wrap" }}>
              <span>Total Lessons: <strong>{unitTotals.totalLessons}</strong></span>
              <span>Scheduled Periods: <strong>{unitTotals.scheduledPeriods}</strong></span>
              <span>Remaining Periods: <strong style={{ color: unitTotals.remaining < 0 ? "#DC2626" : "#15803D" }}>{unitTotals.remaining}</strong></span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button variant="secondary" onClick={resetUnitForm}><RotateCcw size={14} /> Reset Changes</Button>
              <Button variant="secondary" onClick={() => handleSaveUnitPlan("Draft")} disabled={!uClass || !uSection || !uSubjectId}><Save size={14} /> Save Draft</Button>
              <Button variant="primary" onClick={() => setPublishConfirm({ mode: "form" })} disabled={!uClass || !uSection || !uSubjectId}><Send size={14} /> Publish Plan</Button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WEEK-WISE PLANNING */}
      {tab === "week" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "end", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "end" }}>
              <div style={{ width: 140 }}>
                <label style={labelStyle}>Class</label>
                <Select value={wClass} onChange={(e) => { setWClass(e.target.value); setWSection((classList.find((c) => c.name === e.target.value)?.sections?.[0]?.name) || ""); }}>
                  {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </Select>
              </div>
              <div style={{ width: 120 }}>
                <label style={labelStyle}>Section</label>
                <Select value={wSection} onChange={(e) => setWSection(e.target.value)}>
                  {wSectionOptions.map((s) => <option key={s} value={s}>Section {s}</option>)}
                </Select>
              </div>
              <div style={{ width: 160 }}>
                <label style={labelStyle}>Subject</label>
                <Select value={wSubject} onChange={(e) => setWSubject(e.target.value)}>
                  <option value="ALL">All Subjects</option>
                  {allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
              <div style={{ width: 160 }}>
                <label style={labelStyle}>Teacher</label>
                <Select value={wTeacher} onChange={(e) => setWTeacher(e.target.value)}>
                  <option value="ALL">All Teachers</option>
                  {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Button variant="secondary" onClick={() => shiftWeek(-7)}><ChevronLeft size={14} /> Prev</Button>
              <Input type="date" value={weekStart} onChange={(e) => setWeekStart(getMondayOfWeek(e.target.value))} style={{ width: 150 }} />
              <Button variant="secondary" onClick={() => shiftWeek(7)}>Next <ChevronRight size={14} /></Button>
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 12 }}>
            {[
              ["Unplanned", "#F8FAFC", "#CBD5E1"],
              ["Planned Lesson", "#EFF6FF", "#93C5FD"],
              ["Completed", "#DCFCE7", "#86EFAC"],
              ["Substituted", "#FEF3C7", "#FCD34D"],
              ["Holiday", "#FEE2E2", "#FCA5A5"],
              ["Break", "#F1F5F9", "#CBD5E1"],
            ].map(([label, bg, border]) => (
              <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: bg, border: `1px solid ${border}` }} />
                {label}
              </span>
            ))}
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 820 }}>
              <thead>
                <tr style={{ background: "#17365D", color: "#fff" }}>
                  <th style={{ padding: "10px 8px", width: 110, textAlign: "left" }}>Period / Time</th>
                  {weekGrid.weekDates.map((wd) => (
                    <th key={wd.iso} style={{ padding: "10px 8px", textAlign: "left" }}>
                      <div>{wd.day}</div>
                      <div style={{ fontSize: 11, opacity: 0.85, fontWeight: 400 }}>{wd.iso}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weekGrid.rows.map((row) => (
                  <tr key={row.period.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: 8, background: row.isBreak ? "#F1F5F9" : "#F8FAFC", fontWeight: 600 }}>
                      <div>{row.period.label || row.period.name}</div>
                      <div style={{ fontSize: 11, color: "var(--muted)", fontWeight: 400 }}>{row.period.startTime}–{row.period.endTime}</div>
                    </td>
                    {row.cells.map((cell) => {
                      const cellBg =
                        cell.kind === "BREAK" ? "#F1F5F9" :
                        cell.kind === "HOLIDAY" ? "#FEE2E2" :
                        cell.kind === "COMPLETED" ? "#DCFCE7" :
                        cell.kind === "PLANNED" ? "#EFF6FF" :
                        cell.kind === "SUBSTITUTED" ? "#FEF3C7" : "#fff";
                      const clickable = ["UNPLANNED", "PLANNED", "COMPLETED", "SUBSTITUTED"].includes(cell.kind);
                      return (
                        <td
                          key={cell.iso}
                          onClick={() => clickable && openCellDrawer(cell)}
                          style={{ padding: 8, background: cellBg, borderLeft: "1px solid var(--border)", verticalAlign: "top", cursor: clickable ? "pointer" : "default", minWidth: 120 }}
                        >
                          {cell.kind === "BREAK" && <div style={{ color: "#64748B", fontWeight: 600 }}>{cell.label}</div>}
                          {cell.kind === "HOLIDAY" && <div style={{ color: "#991B1B", fontWeight: 600 }}>{cell.label}</div>}
                          {cell.kind === "EXAM" && <div style={{ color: "#92400E", fontWeight: 600 }}>{cell.label}</div>}
                          {cell.kind === "EMPTY" && <div style={{ color: "#94A3B8" }}>—</div>}
                          {clickable && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                              <div style={{ fontWeight: 700, color: "#17365D" }}>{getSubjectById(cell.subjectId)?.name || cell.subjectId}</div>
                              <div style={{ fontSize: 11, color: "#475569" }}>
                                {getTeacherById(cell.effectiveTeacherId)?.name || "Unassigned"}
                                {cell.isSubstituted ? " (Sub)" : ""}
                              </div>
                              {cell.lesson ? (
                                <div style={{ fontSize: 11.5, fontWeight: 600, color: "#1D4ED8", marginTop: 2 }}>
                                  {cell.lesson.title || cell.lesson.topicName}
                                </div>
                              ) : (
                                <div style={{ fontSize: 11, color: "#64748B", fontStyle: "italic", marginTop: 2 }}>Click to plan</div>
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Side Drawer for Week-wise cell editing */}
      <SideDrawer
        open={Boolean(drawerCell)}
        onClose={() => setDrawerCell(null)}
        title={drawerCell ? `${getSubjectById(drawerCell.subjectId)?.name || ""} · ${drawerCell.day} (${drawerCell.iso})` : "Lesson Plan"}
      >
        {drawerCell && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 12.5, color: "var(--muted)", background: "#F8FAFC", padding: 10, borderRadius: 8 }}>
              <strong>{drawerCell.period.label}</strong> ({drawerCell.period.startTime}–{drawerCell.period.endTime}) · Teacher: {getTeacherById(drawerCell.effectiveTeacherId)?.name || "Unassigned"}
              {drawerCell.isSubstituted ? " (Substituted)" : ""}
            </div>
            {drawerSyllabus && (
              <div>
                <label style={labelStyle}>Unit / Chapter (from Syllabus)</label>
                <Select
                  value={drawerForm.unitId}
                  onChange={(e) => {
                    const u = drawerSyllabus.units.find((x) => x.id === e.target.value);
                    setDrawerForm((prev) => ({ ...prev, unitId: e.target.value, unitName: u?.unitName || "", learningObjectives: prev.learningObjectives || u?.objectives || "" }));
                  }}
                >
                  <option value="">Select unit...</option>
                  {drawerSyllabus.units.map((u) => <option key={u.id} value={u.id}>Unit {u.unitNumber}: {u.unitName}</option>)}
                </Select>
              </div>
            )}
            <div><label style={labelStyle}>Topic / Lesson Title *</label><Input value={drawerForm.title} onChange={(e) => setDrawerForm((p) => ({ ...p, title: e.target.value, topicName: e.target.value }))} placeholder="Enter lesson title or topic" /></div>
            <div><label style={labelStyle}>Learning Objectives</label><Textarea rows={2} value={drawerForm.learningObjectives} onChange={(e) => setDrawerForm((p) => ({ ...p, learningObjectives: e.target.value }))} /></div>
            <div>
              <label style={labelStyle}>Teaching Method</label>
              <Select value={drawerForm.teachingMethod} onChange={(e) => setDrawerForm((p) => ({ ...p, teachingMethod: e.target.value }))}>
                {TEACHING_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </Select>
            </div>
            <div><label style={labelStyle}>Teaching Resources</label><Input value={drawerForm.resources} onChange={(e) => setDrawerForm((p) => ({ ...p, resources: e.target.value }))} /></div>
            <div><label style={labelStyle}>Classroom Activity</label><Textarea rows={2} value={drawerForm.activities} onChange={(e) => setDrawerForm((p) => ({ ...p, activities: e.target.value }))} /></div>
            <div><label style={labelStyle}>Assessment</label><Input value={drawerForm.assessment} onChange={(e) => setDrawerForm((p) => ({ ...p, assessment: e.target.value }))} /></div>
            <div><label style={labelStyle}>Homework</label><Textarea rows={2} value={drawerForm.homework} onChange={(e) => setDrawerForm((p) => ({ ...p, homework: e.target.value }))} /></div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
              <Button variant="secondary" onClick={() => setDrawerCell(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveDrawer}><Save size={14} /> Save Lesson</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* View Modal */}
      {viewPlan && (
        <div style={modalOverlayStyle} onClick={() => setViewPlan(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, color: "#17365D" }}>{viewPlan.title}</h2>
                <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{viewPlan.className}-{viewPlan.sectionName} · {getSubjectById(viewPlan.subjectId)?.name} · {viewPlan.status}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="secondary" onClick={() => handlePrintOrPdf(viewPlan, false)}><Printer size={14} /> Print</Button>
                <Button variant="primary" onClick={() => handlePrintOrPdf(viewPlan, true)}><Download size={14} /> PDF</Button>
                <button type="button" onClick={() => setViewPlan(null)} style={iconBtnStyle}><X size={16} /></button>
              </div>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead><tr style={{ background: "#F1F5F9", textAlign: "left" }}><th style={{ padding: 8 }}>#</th><th style={{ padding: 8 }}>Lesson</th><th style={{ padding: 8 }}>Date / Period</th><th style={{ padding: 8 }}>Method</th><th style={{ padding: 8 }}>Homework</th><th style={{ padding: 8 }}>Status</th></tr></thead>
              <tbody>
                {getLessonsByPlanId(viewPlan.id).map((l, i) => (
                  <tr key={l.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ padding: 8 }}>{i + 1}</td>
                    <td style={{ padding: 8 }}><strong>{l.title || l.topicName}</strong></td>
                    <td style={{ padding: 8 }}>{l.scheduledDate || "Unscheduled"} {l.periodLabel ? `· ${l.periodLabel}` : ""}</td>
                    <td style={{ padding: 8 }}>{l.teachingMethod}</td>
                    <td style={{ padding: 8 }}>{l.homework || "—"}</td>
                    <td style={{ padding: 8 }}>{l.teachingStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {publishConfirm && (
        <div style={modalOverlayStyle} onClick={() => setPublishConfirm(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, color: "#17365D" }}>Publish Lesson Plan?</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--muted)" }}>
              {publishConfirm.mode === "form"
                ? "Publishing validates all lessons and makes them available to Teacher Work Diary."
                : `Publish "${publishConfirm.title}"?`}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setPublishConfirm(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                if (publishConfirm.mode === "form") handleSaveUnitPlan("Published");
                else {
                  try {
                    publishLessonPlanById(publishConfirm.id, selectedYearObj ? { startDate: selectedYearObj.startDate, endDate: selectedYearObj.endDate } : null, user?.name || "School Admin");
                    setPublishConfirm(null);
                    setToast({ type: "success", message: "Lesson plan published." });
                  } catch (err) {
                    setPublishConfirm(null);
                    setToast({ type: "error", message: err.message });
                  }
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

const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D" };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
