import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Layers,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Send,
  Trash2,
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
import { getHolidayDetails } from "../../data/academicCalendarStore.js";
import {
  getPublishedPlans,
  subscribeAcademicPlanStore,
} from "../../data/academicPlanningStore.js";
import {
  TEACHING_METHODS,
  computeSyllabusMetrics,
  duplicateSyllabusToTarget,
  getPendingAcademicPlans,
  getSyllabusById,
  getSyllabusPlans,
  importUnitsFromAcademicPlan,
  publishSyllabusById,
  saveSyllabusPlan,
  subscribeSyllabusPlanStore,
} from "../../data/syllabusPlanningStore.js";

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function emptyTopic() {
  return {
    id: uid("topic"),
    name: "",
    subtopic: "",
    learningOutcome: "",
    requiredPeriods: 1,
    teachingMethod: "Classroom Teaching",
    status: "Not Started",
  };
}

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusBadgeStyle(status) {
  if (status === "Published" || status === "Completed") {
    return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  }
  if (status === "In Progress") {
    return { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe" };
  }
  return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
}

export default function SyllabusPlanningPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("manage"); // manage | create
  const [showPendingPanel, setShowPendingPanel] = useState(false);

  // Filters (Manage Syllabus)
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form (Create / Edit Syllabus)
  const [editingId, setEditingId] = useState("");
  const [formClass, setFormClass] = useState("");
  const [formSection, setFormSection] = useState("");
  const [formSubjectId, setFormSubjectId] = useState("");
  const [linkedPlanId, setLinkedPlanId] = useState("");
  const [textbookName, setTextbookName] = useState("");
  const [referenceBook, setReferenceBook] = useState("");
  const [description, setDescription] = useState("");
  const [units, setUnits] = useState([]);
  const [expandedUnits, setExpandedUnits] = useState({});
  const [formError, setFormError] = useState("");

  // Modals / Toasts
  const [viewSyllabus, setViewSyllabus] = useState(null);
  const [publishConfirm, setPublishConfirm] = useState(null); // { mode: 'form' } | { mode: 'row', id, label }
  const [duplicateTarget, setDuplicateTarget] = useState(null); // syllabus object
  const [dupDestPlanId, setDupDestPlanId] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const u1 = subscribeSyllabusPlanStore(() => setTick((v) => v + 1));
    const u2 = subscribeAcademicPlanStore(() => setTick((v) => v + 1));
    return () => {
      u1();
      u2();
    };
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

  const allSyllabi = useMemo(() => getSyllabusPlans(scope), [scope, tick]);
  const publishedAcademicPlans = useMemo(() => getPublishedPlans(scope), [scope, tick]);
  const pendingAcademicPlans = useMemo(() => getPendingAcademicPlans(scope), [scope, tick]);

  const filteredSyllabi = useMemo(
    () =>
      getSyllabusPlans(scope, {
        className: filterClass,
        sectionName: filterSection,
        subjectId: filterSubject,
        teacherId: filterTeacher,
        status: filterStatus,
        search,
      }),
    [scope, filterClass, filterSection, filterSubject, filterTeacher, filterStatus, search, tick]
  );

  const paginatedSyllabi = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredSyllabi.slice(start, start + pageSize);
  }, [filteredSyllabi, page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [filterYear, filterClass, filterSection, filterSubject, filterTeacher, filterStatus, search, pageSize]);

  const summary = useMemo(
    () => ({
      total: allSyllabi.length,
      published: allSyllabi.filter((s) => s.status === "Published").length,
      draft: allSyllabi.filter((s) => s.status === "Draft").length,
      pending: pendingAcademicPlans.length,
    }),
    [allSyllabi, pendingAcademicPlans.length]
  );

  const filterSectionOptions = useMemo(() => {
    if (!filterClass || filterClass === "ALL") return [];
    return (classList.find((c) => c.name === filterClass)?.sections || []).map((s) => s.name);
  }, [classList, filterClass]);

  const formSectionOptions = useMemo(() => {
    if (!formClass) return [];
    return (classList.find((c) => c.name === formClass)?.sections || []).map((s) => s.name);
  }, [classList, formClass]);

  const formSubjects = useMemo(
    () => (formClass ? getActiveSubjectsForClass(formClass, scope.academicYearId) : allSubjects),
    [formClass, scope.academicYearId, allSubjects]
  );

  const matchedPlan = useMemo(() => {
    if (linkedPlanId) {
      const byId = publishedAcademicPlans.find((p) => p.id === linkedPlanId);
      if (byId) return byId;
    }
    if (!formClass || !formSection || !formSubjectId) return null;
    return (
      publishedAcademicPlans.find(
        (p) => p.className === formClass && p.sectionName === formSection && p.subjectId === formSubjectId
      ) || null
    );
  }, [publishedAcademicPlans, linkedPlanId, formClass, formSection, formSubjectId]);

  const existingDuplicate = useMemo(() => {
    if (editingId || !formClass || !formSection || !formSubjectId) return null;
    return (
      allSyllabi.find(
        (s) =>
          (matchedPlan && s.academicPlanId === matchedPlan.id) ||
          (s.className === formClass && s.sectionName === formSection && s.subjectId === formSubjectId)
      ) || null
    );
  }, [editingId, allSyllabi, matchedPlan, formClass, formSection, formSubjectId]);

  const autoTeacher = useMemo(() => {
    if (!formClass || !formSection || !formSubjectId) return null;
    if (matchedPlan?.teacherId) return getTeacherById(matchedPlan.teacherId);
    const alloc = getAllocationsBySection(formClass, formSection, scope).find((a) => a.subjectId === formSubjectId);
    return alloc ? getTeacherById(alloc.teacherId) : null;
  }, [formClass, formSection, formSubjectId, matchedPlan, scope]);

  // Auto-load published Academic Plan & units when Class + Section + Subject change (in Create mode)
  useEffect(() => {
    if (editingId) return;
    if (!formClass || !formSection || !formSubjectId) {
      setLinkedPlanId("");
      setUnits([]);
      return;
    }
    const found = publishedAcademicPlans.find(
      (p) => p.className === formClass && p.sectionName === formSection && p.subjectId === formSubjectId
    );
    if (found) {
      if (found.id !== linkedPlanId) {
        const imported = importUnitsFromAcademicPlan(found);
        setLinkedPlanId(found.id);
        setUnits(imported);
        const exp = {};
        imported.forEach((u, idx) => {
          exp[u.id] = idx === 0;
        });
        setExpandedUnits(exp);
      }
    } else {
      setLinkedPlanId("");
      setUnits([]);
    }
  }, [editingId, formClass, formSection, formSubjectId, publishedAcademicPlans, linkedPlanId]);

  const formMetrics = useMemo(() => computeSyllabusMetrics(units), [units]);

  const planSummary = useMemo(() => {
    if (!matchedPlan) {
      return { available: 0, plannedTeaching: 0, allocated: 0, remaining: 0, revision: 0, assessment: 0, buffer: 0 };
    }
    const revision = Math.max(0, Number(matchedPlan.revisionPeriods) || 0);
    const assessment = Math.max(0, Number(matchedPlan.assessmentPeriods) || 0);
    const buffer = Math.max(0, Number(matchedPlan.bufferPeriods) || 0);
    const chapterPlanned = (matchedPlan.rows || []).reduce((s, r) => s + Math.max(0, Number(r.plannedPeriods) || 0), 0);
    const available = Math.max(0, Number(matchedPlan.availablePeriods) || 0);
    return {
      available,
      plannedTeaching: chapterPlanned,
      allocated: formMetrics.usedPeriods,
      remaining: chapterPlanned - formMetrics.usedPeriods,
      revision,
      assessment,
      buffer,
    };
  }, [matchedPlan, formMetrics.usedPeriods]);

  // All published plans across all years for cross-year duplicate
  const allPublishedAcrossYears = useMemo(() => {
    const out = [];
    yearOptions.forEach((yr) => {
      const yScope = { schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: yr.id };
      getPublishedPlans(yScope).forEach((p) => {
        out.push({ ...p, yearName: yr.name });
      });
    });
    return out;
  }, [yearOptions, scope.schoolId, scope.branchId, tick]);

  const resetForm = () => {
    setEditingId("");
    setFormClass("");
    setFormSection("");
    setFormSubjectId("");
    setLinkedPlanId("");
    setTextbookName("");
    setReferenceBook("");
    setDescription("");
    setUnits([]);
    setExpandedUnits({});
    setFormError("");
  };

  const resetFilters = () => {
    setFilterClass("ALL");
    setFilterSection("ALL");
    setFilterSubject("ALL");
    setFilterTeacher("ALL");
    setFilterStatus("ALL");
    setSearch("");
    setShowPendingPanel(false);
  };

  const startFromPendingPlan = (plan) => {
    setEditingId("");
    setFormClass(plan.className);
    setFormSection(plan.sectionName);
    setFormSubjectId(plan.subjectId);
    const imported = importUnitsFromAcademicPlan(plan);
    setLinkedPlanId(plan.id);
    setUnits(imported);
    const exp = {};
    imported.forEach((u, idx) => {
      exp[u.id] = idx === 0;
    });
    setExpandedUnits(exp);
    setTextbookName("");
    setReferenceBook("");
    setDescription("");
    setFormError("");
    setShowPendingPanel(false);
    setTab("create");
  };

  const handleEdit = (syl) => {
    setEditingId(syl.id);
    setFormClass(syl.className);
    setFormSection(syl.sectionName);
    setFormSubjectId(syl.subjectId);
    setLinkedPlanId(syl.academicPlanId);
    setTextbookName(syl.textbookName || "");
    setReferenceBook(syl.referenceBook || "");
    setDescription(syl.description || "");
    const clonedUnits = JSON.parse(JSON.stringify(syl.units || []));
    setUnits(clonedUnits);
    const exp = {};
    clonedUnits.forEach((u, idx) => {
      exp[u.id] = idx === 0;
    });
    setExpandedUnits(exp);
    setFormError("");
    setTab("create");
  };

  // Topic CRUD inside units
  const addTopic = (unitId) => {
    setUnits((prev) =>
      prev.map((u) => (u.id === unitId ? { ...u, topics: [...(u.topics || []), emptyTopic()] } : u))
    );
    setExpandedUnits((prev) => ({ ...prev, [unitId]: true }));
  };

  const updateTopic = (unitId, topicId, field, value) => {
    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? {
              ...u,
              topics: (u.topics || []).map((t) =>
                t.id === topicId ? { ...t, [field]: value } : t
              ),
            }
          : u
      )
    );
  };

  const removeTopic = (unitId, topicId) => {
    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId ? { ...u, topics: (u.topics || []).filter((t) => t.id !== topicId) } : u
      )
    );
  };

  const duplicateTopic = (unitId, topicIndex) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== unitId) return u;
        const list = [...(u.topics || [])];
        const copy = { ...list[topicIndex], id: uid("topic"), status: "Not Started" };
        list.splice(topicIndex + 1, 0, copy);
        return { ...u, topics: list };
      })
    );
  };

  const moveTopic = (unitId, topicIndex, dir) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== unitId) return u;
        const list = [...(u.topics || [])];
        const nextIdx = topicIndex + dir;
        if (nextIdx < 0 || nextIdx >= list.length) return u;
        [list[topicIndex], list[nextIdx]] = [list[nextIdx], list[topicIndex]];
        return { ...u, topics: list };
      })
    );
  };

  const handleSave = (status = "Draft") => {
    setFormError("");
    try {
      saveSyllabusPlan({
        id: editingId,
        scope,
        academicPlanId: linkedPlanId || matchedPlan?.id,
        className: formClass,
        sectionName: formSection,
        subjectId: formSubjectId,
        teacherId: autoTeacher?.id || "",
        textbookName,
        referenceBook,
        description,
        units,
        status,
        yearRange: selectedYearObj ? { startDate: selectedYearObj.startDate, endDate: selectedYearObj.endDate } : null,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setPublishConfirm(null);
      resetForm();
      setTab("manage");
      setToast({
        type: "success",
        message: `Syllabus ${status === "Published" ? "published" : "saved as draft"} successfully.`,
      });
    } catch (err) {
      setPublishConfirm(null);
      setFormError(err.message);
    }
  };

  const handleRowPublish = (id) => {
    try {
      publishSyllabusById(
        id,
        selectedYearObj ? { startDate: selectedYearObj.startDate, endDate: selectedYearObj.endDate } : null,
        user?.name || user?.username || "School Admin"
      );
      setPublishConfirm(null);
      setToast({ type: "success", message: "Syllabus published successfully." });
    } catch (err) {
      setPublishConfirm(null);
      setToast({ type: "error", message: err.message });
    }
  };

  const handleConfirmDuplicate = () => {
    if (!duplicateTarget || !dupDestPlanId) {
      setToast({ type: "error", message: "Select a destination published Academic Plan." });
      return;
    }
    const targetPlan = allPublishedAcrossYears.find((p) => p.id === dupDestPlanId);
    if (!targetPlan) {
      setToast({ type: "error", message: "Destination Academic Plan not found." });
      return;
    }
    try {
      const created = duplicateSyllabusToTarget({
        sourceId: duplicateTarget.id,
        targetPlan,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setDuplicateTarget(null);
      setDupDestPlanId("");
      setToast({
        type: "success",
        message: `Syllabus duplicated as draft for ${created.className}-${created.sectionName}.`,
      });
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  };

  const handlePreviewDraft = () => {
    if (!formClass || !formSection || !formSubjectId) {
      setFormError("Select class, section, and subject to preview.");
      return;
    }
    setViewSyllabus({
      id: editingId || "preview",
      academicYearId: scope.academicYearId,
      className: formClass,
      sectionName: formSection,
      subjectId: formSubjectId,
      teacherId: autoTeacher?.id || "",
      textbookName,
      referenceBook,
      description,
      units,
      status: "Draft Preview",
      metrics: computeSyllabusMetrics(units),
    });
  };

  const handlePrintOrPdf = (syl, isPdf = false) => {
    if (!syl) return;
    const subName = getSubjectById(syl.subjectId)?.name || syl.subjectId;
    const tchName = getTeacherById(syl.teacherId)?.name || "Unassigned";
    const yrName = yearOptions.find((y) => y.id === syl.academicYearId)?.name || selectedYearObj?.name || "";
    const metrics = computeSyllabusMetrics(syl.units || []);

    const unitsHtml = (syl.units || [])
      .map((u, idx) => {
        const rowsHtml = (u.topics || [])
          .map(
            (t, ti) => `
              <tr>
                <td style="text-align:center;">${ti + 1}</td>
                <td><strong>${escapeHtml(t.name)}</strong>${t.subtopic ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(t.subtopic)}</div>` : ""}</td>
                <td>${escapeHtml(t.learningOutcome || "—")}</td>
                <td style="text-align:center;">${Number(t.requiredPeriods) || 0}</td>
                <td>${escapeHtml(t.teachingMethod || "—")}</td>
                <td style="text-align:center;">${escapeHtml(t.status || "Not Started")}</td>
              </tr>`
          )
          .join("");

        return `
          <div style="margin-top:16px;page-break-inside:avoid;">
            <div style="background:#17365D;color:#fff;padding:7px 10px;border-radius:4px 4px 0 0;display:flex;justify-content:space-between;font-size:13px;">
              <strong>Unit ${u.unitNumber || idx + 1}: ${escapeHtml(u.unitName)}</strong>
              <span>${escapeHtml(u.term || "")} ${u.month ? `• ${escapeHtml(u.month)}` : ""} • ${Number(u.allocatedPeriods) || 0} Periods</span>
            </div>
            ${u.objectives ? `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-top:none;padding:6px 10px;font-size:11px;color:#334155;"><strong>Objectives:</strong> ${escapeHtml(u.objectives)}</div>` : ""}
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="background:#e2e8f0;">
                  <th style="width:42px;">Sr.</th>
                  <th>Topic & Subtopic</th>
                  <th>Learning Outcome</th>
                  <th style="width:70px;">Periods</th>
                  <th style="width:130px;">Method</th>
                  <th style="width:90px;">Status</th>
                </tr>
              </thead>
              <tbody>${rowsHtml || `<tr><td colspan="6" style="text-align:center;color:#64748b;padding:8px;">No topics added.</td></tr>`}</tbody>
            </table>
          </div>`;
      })
      .join("");

    const docTitle = `Syllabus_${syl.className.replace(/\s+/g, "")}_${syl.sectionName}_${subName.replace(/\s+/g, "")}_${yrName}`;
    const html = `<!doctype html><html><head><title>${escapeHtml(docTitle)}</title>
      <style>
        body { font-family: Arial, sans-serif; color: #0f172a; margin: 20px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; }
        .meta { display:grid; grid-template-columns: repeat(3, 1fr); gap:8px; margin-top:12px; font-size:12px; background:#f1f5f9; padding:10px; border-radius:6px; border:1px solid #cbd5e1; }
        @media print { body { margin: 12px; } }
      </style></head><body>
        <div style="border-bottom:2px solid #17365D;padding-bottom:8px;display:flex;justify-content:space-between;align-items:flex-end;">
          <div>
            <h2 style="margin:0;color:#17365D;">${escapeHtml(activeSchool?.name || "PowerStudent School")}</h2>
            <div style="font-size:12px;color:#475569;">${escapeHtml(activeBranch?.name || "Main Campus")} • Syllabus Plan (${escapeHtml(yrName)})</div>
          </div>
          <div style="font-size:12px;font-weight:bold;color:#2563EB;">${escapeHtml(syl.status)} • Progress: ${metrics.completionPercent}%</div>
        </div>
        <div class="meta">
          <div><strong>Class & Section:</strong> ${escapeHtml(syl.className)} - ${escapeHtml(syl.sectionName)}</div>
          <div><strong>Subject:</strong> ${escapeHtml(subName)}</div>
          <div><strong>Teacher:</strong> ${escapeHtml(tchName)}</div>
          <div><strong>Textbook:</strong> ${escapeHtml(syl.textbookName || "—")}</div>
          <div><strong>Reference Book:</strong> ${escapeHtml(syl.referenceBook || "—")}</div>
          <div><strong>Totals:</strong> ${metrics.totalUnits} Units • ${metrics.totalTopics} Topics • ${metrics.allocatedPeriods} Periods</div>
        </div>
        ${syl.description ? `<p style="font-size:12px;color:#334155;margin:10px 0 0;">${escapeHtml(syl.description)}</p>` : ""}
        ${unitsHtml}
      </body></html>`;

    const win = window.open("", "_blank", "width=1050,height=800");
    if (!win) {
      setToast({ type: "error", message: "Please allow pop-ups to print or download PDF." });
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    if (isPdf) {
      setToast({ type: "success", message: `Save as PDF: ${docTitle}.pdf` });
    }
  };

  const handleExportExcel = () => {
    if (!filteredSyllabi.length) return;
    const rowsData = filteredSyllabi.map((s) => {
      const m = computeSyllabusMetrics(s);
      return {
        "Academic Year": yearOptions.find((y) => y.id === s.academicYearId)?.name || "",
        "Class & Section": `${s.className}-${s.sectionName}`,
        Subject: getSubjectById(s.subjectId)?.name || s.subjectId,
        "Assigned Teacher": getTeacherById(s.teacherId)?.name || "—",
        "Total Units": m.totalUnits,
        "Total Topics": m.totalTopics,
        "Allocated Periods": m.allocatedPeriods,
        "Used Periods": m.usedPeriods,
        "Completion %": m.completionPercent,
        Textbook: s.textbookName || "",
        Status: s.status,
      };
    });
    const ws = XLSX.utils.json_to_sheet(rowsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Syllabus Plans");
    XLSX.writeFile(wb, `Syllabus_Plans_${selectedYearObj?.name || "2026-2027"}.xlsx`);
    setToast({ type: "success", message: `Exported ${rowsData.length} syllabus record(s) to Excel.` });
  };

  const classOptions = useMemo(() => classList.map((c) => ({ value: c.name, label: c.name })), [classList]);
  const sectionSelectOptions = useMemo(() => formSectionOptions.map((s) => ({ value: s, label: `Section ${s}` })), [formSectionOptions]);
  const subjectSelectOptions = useMemo(() => formSubjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code || "SUB"})` })), [formSubjects]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: tab === "create" ? 96 : 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Syllabus Planning
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Break published academic plans into units, chapters, topics, subtopics, and learning outcomes.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => navigate("/workspace/academics/planning")}>
            <ExternalLink size={14} /> Academic Planning
          </Button>
          {tab === "manage" && (
            <>
              <Button variant="secondary" disabled={!filteredSyllabi.length} onClick={handleExportExcel}>
                <FileSpreadsheet size={14} /> Export Excel
              </Button>
              <Button variant="primary" onClick={() => { resetForm(); setTab("create"); }}>
                <Plus size={14} /> Create Syllabus
              </Button>
            </>
          )}
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Syllabus Plans", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: BookOpen },
          { key: "Published", label: "Published Syllabus", value: summary.published, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { key: "Draft", label: "Draft Syllabus", value: summary.draft, color: "#B45309", bg: "#FEF3C7", icon: FileText },
          { key: "PENDING", label: "Pending Syllabus", value: summary.pending, color: "#7C3AED", bg: "#F3E8FF", icon: Layers },
        ].map((card) => {
          const Icon = card.icon;
          const active = card.key === "PENDING" ? showPendingPanel : tab === "manage" && !showPendingPanel && filterStatus === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setTab("manage");
                if (card.key === "PENDING") {
                  setShowPendingPanel((v) => !v);
                } else {
                  setShowPendingPanel(false);
                  setFilterStatus(card.key);
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 16px",
                borderRadius: 12,
                background: "#fff",
                border: active ? `1.5px solid ${card.color}` : "1px solid var(--border)",
                boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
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
          { id: "manage", label: "Manage Syllabus" },
          { id: "create", label: editingId ? "Edit Syllabus" : "Create Syllabus" },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                if (t.id === "create") setShowPendingPanel(false);
              }}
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

      {/* Pending Syllabus Panel (Published Academic Plans without Syllabus) */}
      {tab === "manage" && showPendingPanel && (
        <div style={{ background: "#fff", border: "1px solid #DDD6FE", borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#5B21B6" }}>
                Published Academic Plans Pending Syllabus ({pendingAcademicPlans.length})
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--muted)" }}>
                Select a plan below to automatically import its units and chapters into Syllabus Planning.
              </p>
            </div>
            <Button variant="secondary" onClick={() => setShowPendingPanel(false)}>
              <X size={14} /> Close
            </Button>
          </div>
          {pendingAcademicPlans.length === 0 ? (
            <div style={{ fontSize: 13, color: "var(--muted)", padding: "10px 0" }}>
              No pending published academic plans for this scope. Publish a plan in{" "}
              <button
                type="button"
                onClick={() => navigate("/workspace/academics/planning")}
                style={{ color: "#2563EB", fontWeight: 600, background: "none", border: "none", padding: 0, cursor: "pointer", textDecoration: "underline" }}
              >
                Academic Planning
              </button>
              .
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }}>
              {pendingAcademicPlans.map((p) => (
                <div key={p.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--heading)" }}>
                    {p.className} - Section {p.sectionName} · {getSubjectById(p.subjectId)?.name || p.subjectId}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    {p.title} · {(p.rows || []).length} unit(s) · Teacher: {getTeacherById(p.teacherId)?.name || "Unassigned"}
                  </div>
                  <Button variant="primary" style={{ marginTop: 4, alignSelf: "flex-start" }} onClick={() => startFromPendingPlan(p)}>
                    <Plus size={13} /> Create Syllabus
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: MANAGE SYLLABUS */}
      {tab === "manage" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Filters */}
          <div
            style={{
              background: "#fff",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: 14,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: 10,
              alignItems: "end",
            }}
          >
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Academic Year</label>
              <Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
                {yearOptions.map((y) => (
                  <option key={y.id} value={y.id}>{y.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Class</label>
              <Select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setFilterSection("ALL"); }}>
                <option value="ALL">All Classes</option>
                {classList.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Section</label>
              <Select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} disabled={filterClass === "ALL"}>
                <option value="ALL">All Sections</option>
                {filterSectionOptions.map((s) => (
                  <option key={s} value={s}>Section {s}</option>
                ))}
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Subject</label>
              <Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
                <option value="ALL">All Subjects</option>
                {allSubjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Teacher</label>
              <Select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}>
                <option value="ALL">All Teachers</option>
                {allTeachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Status</label>
              <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </Select>
            </div>
            <div>
              <label style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Search</label>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Subject, teacher, textbook..." />
            </div>
            <div>
              <Button variant="secondary" onClick={resetFilters} style={{ width: "100%" }}>
                <RotateCcw size={13} /> Reset Filters
              </Button>
            </div>
          </div>

          {/* Table */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "var(--muted)", fontSize: 12 }}>
                    <th style={{ padding: "11px 12px" }}>Class & Section</th>
                    <th style={{ padding: "11px 12px" }}>Subject</th>
                    <th style={{ padding: "11px 12px" }}>Assigned Teacher</th>
                    <th style={{ padding: "11px 12px", textAlign: "center" }}>Units</th>
                    <th style={{ padding: "11px 12px", textAlign: "center" }}>Topics</th>
                    <th style={{ padding: "11px 12px", textAlign: "center" }}>Allocated Periods</th>
                    <th style={{ padding: "11px 12px", minWidth: 140 }}>Completion</th>
                    <th style={{ padding: "11px 12px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedSyllabi.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: 32, textAlign: "center", color: "var(--muted)" }}>
                        <div style={{ fontWeight: 600, color: "var(--heading)", marginBottom: 4 }}>No syllabus plans found</div>
                        <div style={{ fontSize: 12.5, marginBottom: 12 }}>
                          {publishedAcademicPlans.length === 0
                            ? "Publish an Academic Plan first to start building detailed syllabi."
                            : "Create a syllabus from your published academic plans."}
                        </div>
                        <div style={{ display: "inline-flex", gap: 8 }}>
                          {publishedAcademicPlans.length === 0 ? (
                            <Button variant="primary" onClick={() => navigate("/workspace/academics/planning")}>
                              <ExternalLink size={14} /> Go to Academic Planning
                            </Button>
                          ) : (
                            <Button variant="primary" onClick={() => { resetForm(); setTab("create"); }}>
                              <Plus size={14} /> Create Syllabus
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedSyllabi.map((s) => {
                      const m = computeSyllabusMetrics(s);
                      const badge = statusBadgeStyle(s.status);
                      const sub = getSubjectById(s.subjectId);
                      const tch = getTeacherById(s.teacherId);
                      return (
                        <tr key={s.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--heading)" }}>
                            {s.className} - {s.sectionName}
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ fontWeight: 600, color: "var(--heading)" }}>{sub?.name || s.subjectId}</div>
                            {s.textbookName && <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.textbookName}</div>}
                          </td>
                          <td style={{ padding: "10px 12px" }}>{tch?.name || "—"}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>{m.totalUnits}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>{m.totalTopics}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>
                            <span style={{ fontWeight: 600 }}>{m.usedPeriods}</span>
                            <span style={{ color: "var(--muted)" }}> / {m.allocatedPeriods}</span>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ flex: 1, height: 7, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                                <div style={{ width: `${m.completionPercent}%`, height: "100%", background: "#2563EB", borderRadius: 99 }} />
                              </div>
                              <span style={{ fontSize: 12, fontWeight: 600, minWidth: 32 }}>{m.completionPercent}%</span>
                            </div>
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <span style={{ display: "inline-block", padding: "3px 9px", fontSize: 11.5, fontWeight: 600, borderRadius: 999, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
                              {s.status}
                            </span>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 4 }}>
                              <button type="button" title="View" onClick={() => setViewSyllabus(s)} style={iconBtnStyle}><Eye size={14} /></button>
                              <button type="button" title="Edit" onClick={() => handleEdit(s)} style={iconBtnStyle}><Pencil size={14} /></button>
                              <button type="button" title="Duplicate" onClick={() => { setDuplicateTarget(s); setDupDestPlanId(""); }} style={iconBtnStyle}><Copy size={14} /></button>
                              {s.status !== "Published" && (
                                <button type="button" title="Publish" onClick={() => setPublishConfirm({ mode: "row", id: s.id, label: `${s.className}-${s.sectionName} (${sub?.name || ""})` })} style={{ ...iconBtnStyle, color: "#15803D" }}>
                                  <Send size={14} />
                                </button>
                              )}
                              <button type="button" title="Print" onClick={() => handlePrintOrPdf(s, false)} style={iconBtnStyle}><Printer size={14} /></button>
                              <button type="button" title="Download PDF" onClick={() => handlePrintOrPdf(s, true)} style={iconBtnStyle}><Download size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {filteredSyllabi.length > 0 && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  total={filteredSyllabi.length}
                  onPageChange={setPage}
                  onPageSizeChange={setPageSize}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CREATE / EDIT SYLLABUS */}
      {tab === "create" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {formError && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <AlertTriangle size={16} />
              <span>{formError}</span>
            </div>
          )}

          {/* Section A: Basic Information */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
            <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D" }}>
              Section A — Basic Information
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              <div>
                <label style={labelStyle}>Academic Year</label>
                <Input value={selectedYearObj?.name || ""} readOnly disabled />
              </div>
              <div>
                <label style={labelStyle}>Branch</label>
                <Input value={activeBranch?.name || "Main Campus"} readOnly disabled />
              </div>
              <div>
                <label style={labelStyle}>Class *</label>
                <SearchableSelect
                  options={classOptions}
                  value={formClass}
                  onChange={(val) => {
                    if (editingId) return;
                    setFormClass(val);
                    setFormSection("");
                    setFormSubjectId("");
                  }}
                  placeholder="Select class..."
                  disabled={Boolean(editingId)}
                />
              </div>
              <div>
                <label style={labelStyle}>Section *</label>
                <SearchableSelect
                  options={sectionSelectOptions}
                  value={formSection}
                  onChange={(val) => {
                    if (editingId) return;
                    setFormSection(val);
                  }}
                  placeholder="Select section..."
                  disabled={Boolean(editingId) || !formClass}
                />
              </div>
              <div>
                <label style={labelStyle}>Subject *</label>
                <SearchableSelect
                  options={subjectSelectOptions}
                  value={formSubjectId}
                  onChange={(val) => {
                    if (editingId) return;
                    setFormSubjectId(val);
                  }}
                  placeholder="Select subject..."
                  disabled={Boolean(editingId) || !formClass}
                />
              </div>
              <div>
                <label style={labelStyle}>Assigned Teacher (Auto-filled)</label>
                <Input value={autoTeacher?.name || (formClass && formSection && formSubjectId ? "Unassigned" : "")} readOnly disabled placeholder="Auto-filled from allocation" />
              </div>
              <div>
                <label style={labelStyle}>Linked Academic Plan</label>
                <Input value={matchedPlan ? `${matchedPlan.title} (Published)` : ""} readOnly disabled placeholder="Auto-linked when plan exists" />
              </div>
              <div>
                <label style={labelStyle}>Textbook Name</label>
                <Input value={textbookName} onChange={(e) => setTextbookName(e.target.value)} placeholder="e.g., NCERT Mathematics Class 1" />
              </div>
              <div>
                <label style={labelStyle}>Reference Book (Optional)</label>
                <Input value={referenceBook} onChange={(e) => setReferenceBook(e.target.value)} placeholder="e.g., R.D. Sharma Practice Book" />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Syllabus Description (Optional)</label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="High-level scope or notes for teachers..." />
              </div>
            </div>

            {/* Duplicate warning */}
            {existingDuplicate && (
              <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 8, background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E", fontSize: 12.5, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <span>A syllabus already exists for <strong>{formClass}-{formSection}</strong> and this subject ({existingDuplicate.status}).</span>
                <Button variant="secondary" onClick={() => handleEdit(existingDuplicate)}>Edit Existing</Button>
              </div>
            )}

            {/* Missing Academic Plan empty state */}
            {formClass && formSection && formSubjectId && !matchedPlan && !editingId && (
              <div style={{ marginTop: 12, padding: 14, borderRadius: 10, background: "#F8FAFC", border: "1px dashed #CBD5E1", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--heading)" }}>No published Academic Plan found</div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Create and publish an Academic Plan for {formClass} - Section {formSection} and this subject first.</div>
                </div>
                <Button variant="primary" onClick={() => navigate("/workspace/academics/planning")}>
                  <ExternalLink size={14} /> Open Academic Planning
                </Button>
              </div>
            )}
          </div>

          {/* Section B: Academic Plan Summary */}
          {matchedPlan && (
            <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>
                  Section B — Academic Plan Summary
                </h3>
                <div style={{ fontSize: 12, color: "var(--muted)", background: "#F1F5F9", padding: "4px 10px", borderRadius: 999 }}>
                  Separate allocations: Revision <strong>{planSummary.revision}</strong> · Assessment <strong>{planSummary.assessment}</strong> · Buffer <strong>{planSummary.buffer}</strong>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                {[
                  { label: "Total Available Teaching Periods", val: planSummary.available, color: "#17365D", bg: "#F1F5F9" },
                  { label: "Planned Teaching Periods", val: planSummary.plannedTeaching, color: "#2563EB", bg: "#EFF6FF" },
                  { label: "Syllabus Allocated Periods", val: planSummary.allocated, color: "#0369A1", bg: "#E0F2FE" },
                  {
                    label: "Remaining Teaching Periods",
                    val: planSummary.remaining,
                    color: planSummary.remaining < 0 ? "#B91C1C" : "#15803D",
                    bg: planSummary.remaining < 0 ? "#FEF2F2" : "#DCFCE7",
                  },
                ].map((k) => (
                  <div key={k.label} style={{ background: k.bg, borderRadius: 10, padding: "12px 14px" }}>
                    <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
                    <div style={{ fontSize: 22, fontWeight: 700, color: k.color, marginTop: 2 }}>{k.val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section C: Unit & Chapter Management */}
          {units.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>
                  Section C — Unit & Chapter Management ({units.length} Units)
                </h3>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>
                  Actual Teaching Completion: <strong>{formMetrics.completionPercent}%</strong> (tracked via Teacher Work Diary)
                </div>
              </div>

              {units.map((u, uIdx) => {
                const isOpen = Boolean(expandedUnits[u.id]);
                const uSummary = formMetrics.unitSummaries[uIdx] || { allocatedPeriods: 0, usedPeriods: 0, remainingPeriods: 0, topicCount: 0 };
                const isOver = uSummary.allocatedPeriods > 0 && uSummary.usedPeriods > uSummary.allocatedPeriods;
                const hasUnallocated = uSummary.remainingPeriods > 0;
                const startsOnHoliday = u.startDate ? getHolidayDetails(u.startDate, scope, formClass, formSection).isHoliday : false;
                const outOfYear =
                  selectedYearObj?.startDate &&
                  selectedYearObj?.endDate &&
                  ((u.startDate && (u.startDate < selectedYearObj.startDate || u.startDate > selectedYearObj.endDate)) ||
                    (u.endDate && (u.endDate < selectedYearObj.startDate || u.endDate > selectedYearObj.endDate)));

                return (
                  <div key={u.id} style={{ background: "#fff", border: isOver ? "1.5px solid #DC2626" : "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
                    <button
                      type="button"
                      onClick={() => setExpandedUnits((prev) => ({ ...prev, [u.id]: !prev[u.id] }))}
                      style={{
                        width: "100%",
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: "12px 16px",
                        background: isOpen ? "#F8FAFC" : "#fff",
                        border: "none",
                        borderBottom: isOpen ? "1px solid var(--border)" : "none",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {isOpen ? <ChevronDown size={16} color="#2563EB" /> : <ChevronRight size={16} color="var(--muted)" />}
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--heading)" }}>
                            Unit {u.unitNumber || uIdx + 1}: {u.unitName}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                            {u.term} {u.month ? `· ${u.month}` : ""} {u.startDate && u.endDate ? `· ${u.startDate} to ${u.endDate}` : ""}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, flexWrap: "wrap" }}>
                        <span style={{ padding: "3px 8px", borderRadius: 6, background: "#EFF6FF", color: "#1D4ED8", fontWeight: 600 }}>
                          {uSummary.topicCount} Topics
                        </span>
                        <span style={{ fontWeight: 600, color: "var(--heading)" }}>
                          Allocated: {uSummary.allocatedPeriods} · Used: {uSummary.usedPeriods} ·{" "}
                          <span style={{ color: isOver ? "#DC2626" : hasUnallocated ? "#B45309" : "#15803D" }}>
                            Remaining: {uSummary.remainingPeriods}
                          </span>
                        </span>
                      </div>
                    </button>

                    {isOpen && (
                      <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                        {u.objectives && (
                          <div style={{ fontSize: 12.5, color: "#334155", background: "#F1F5F9", padding: "8px 12px", borderRadius: 8 }}>
                            <strong>Learning Objectives:</strong> {u.objectives}
                          </div>
                        )}
                        {(isOver || outOfYear || startsOnHoliday) && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                            {isOver && (
                              <span style={warnChipStyle}>Over-allocated by {uSummary.usedPeriods - uSummary.allocatedPeriods} period(s)</span>
                            )}
                            {outOfYear && <span style={warnChipStyle}>Unit date falls outside selected academic year</span>}
                            {startsOnHoliday && <span style={warnChipStyle}>Start date falls on a calendar holiday</span>}
                          </div>
                        )}
                        {!isOver && hasUnallocated && (u.topics || []).length > 0 && (
                          <div style={{ fontSize: 12, color: "#92400E" }}>
                            {uSummary.remainingPeriods} period(s) unallocated in this unit.
                          </div>
                        )}

                        <div style={{ overflowX: "auto" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                            <thead>
                              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "var(--muted)" }}>
                                <th style={{ padding: "8px", width: 42, textAlign: "center" }}>Sr.</th>
                                <th style={{ padding: "8px", minWidth: 160 }}>Topic Name</th>
                                <th style={{ padding: "8px", minWidth: 150 }}>Subtopic</th>
                                <th style={{ padding: "8px", minWidth: 170 }}>Learning Outcome</th>
                                <th style={{ padding: "8px", width: 92 }}>Periods</th>
                                <th style={{ padding: "8px", minWidth: 160 }}>Teaching Method</th>
                                <th style={{ padding: "8px", width: 132, textAlign: "right" }}>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(u.topics || []).length === 0 ? (
                                <tr>
                                  <td colSpan={7} style={{ padding: 14, textAlign: "center", color: "var(--muted)" }}>
                                    No topics added yet. Click <strong>Add Topic</strong> to break down this unit.
                                  </td>
                                </tr>
                              ) : (
                                (u.topics || []).map((t, tIdx) => (
                                  <tr key={t.id} style={{ borderBottom: "1px solid var(--border)" }}>
                                    <td style={{ padding: "6px 8px", textAlign: "center", fontWeight: 600 }}>{tIdx + 1}</td>
                                    <td style={{ padding: "6px 8px" }}>
                                      <Input value={t.name} onChange={(e) => updateTopic(u.id, t.id, "name", e.target.value)} placeholder="Topic name" />
                                    </td>
                                    <td style={{ padding: "6px 8px" }}>
                                      <Input value={t.subtopic} onChange={(e) => updateTopic(u.id, t.id, "subtopic", e.target.value)} placeholder="Subtopics..." />
                                    </td>
                                    <td style={{ padding: "6px 8px" }}>
                                      <Input value={t.learningOutcome} onChange={(e) => updateTopic(u.id, t.id, "learningOutcome", e.target.value)} placeholder="Expected outcome" />
                                    </td>
                                    <td style={{ padding: "6px 8px" }}>
                                      <Input
                                        type="number"
                                        min="1"
                                        value={t.requiredPeriods}
                                        onChange={(e) => updateTopic(u.id, t.id, "requiredPeriods", e.target.value)}
                                      />
                                    </td>
                                    <td style={{ padding: "6px 8px" }}>
                                      <Select value={t.teachingMethod} onChange={(e) => updateTopic(u.id, t.id, "teachingMethod", e.target.value)}>
                                        {TEACHING_METHODS.map((m) => (
                                          <option key={m} value={m}>{m}</option>
                                        ))}
                                      </Select>
                                    </td>
                                    <td style={{ padding: "6px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                                      <div style={{ display: "inline-flex", gap: 3 }}>
                                        <button type="button" title="Duplicate Topic" onClick={() => duplicateTopic(u.id, tIdx)} style={iconBtnStyle}><Copy size={13} /></button>
                                        <button type="button" title="Move Up" disabled={tIdx === 0} onClick={() => moveTopic(u.id, tIdx, -1)} style={iconBtnStyle}><ArrowUp size={13} /></button>
                                        <button type="button" title="Move Down" disabled={tIdx === u.topics.length - 1} onClick={() => moveTopic(u.id, tIdx, 1)} style={iconBtnStyle}><ArrowDown size={13} /></button>
                                        <button type="button" title="Remove Topic" onClick={() => removeTopic(u.id, t.id)} style={{ ...iconBtnStyle, color: "#DC2626" }}><Trash2 size={13} /></button>
                                      </div>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                        <div>
                          <Button variant="secondary" onClick={() => addTopic(u.id)}>
                            <Plus size={14} /> Add Topic
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Sticky Bottom Action Bar */}
          <div
            style={{
              position: "sticky",
              bottom: 0,
              zIndex: 20,
              background: "#fff",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: "12px 16px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              boxShadow: "0 -4px 16px rgba(15,23,42,0.08)",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 13 }}>
              <span>Units: <strong>{formMetrics.totalUnits}</strong></span>
              <span>Topics: <strong>{formMetrics.totalTopics}</strong></span>
              <span>Allocated: <strong>{formMetrics.allocatedPeriods}</strong></span>
              <span>
                Remaining:{" "}
                <strong style={{ color: formMetrics.remainingPeriods < 0 ? "#DC2626" : "#15803D" }}>
                  {formMetrics.remainingPeriods}
                </strong>
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Button variant="secondary" onClick={resetForm}><RotateCcw size={14} /> Reset</Button>
              <Button variant="secondary" onClick={() => handleSave("Draft")} disabled={!matchedPlan}><Save size={14} /> Save Draft</Button>
              <Button variant="secondary" onClick={handlePreviewDraft} disabled={!units.length}><Eye size={14} /> Preview Syllabus</Button>
              <Button variant="primary" onClick={() => setPublishConfirm({ mode: "form" })} disabled={!matchedPlan}>
                <Send size={14} /> Publish Syllabus
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* View / Preview Modal */}
      {viewSyllabus && (
        <div style={modalOverlayStyle} onClick={() => setViewSyllabus(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 920 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, color: "#17365D" }}>
                  {viewSyllabus.className} - Section {viewSyllabus.sectionName} · {getSubjectById(viewSyllabus.subjectId)?.name || viewSyllabus.subjectId}
                </h2>
                <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>
                  {activeSchool?.name || "Greenwood Public School"} · {activeBranch?.name || "Main Campus"} ·{" "}
                  {yearOptions.find((y) => y.id === viewSyllabus.academicYearId)?.name || selectedYearObj?.name}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="secondary" onClick={() => handlePrintOrPdf(viewSyllabus, false)}><Printer size={14} /> Print</Button>
                <Button variant="primary" onClick={() => handlePrintOrPdf(viewSyllabus, true)}><Download size={14} /> Download PDF</Button>
                <button type="button" onClick={() => setViewSyllabus(null)} style={iconBtnStyle}><X size={16} /></button>
              </div>
            </div>
            {(() => {
              const m = computeSyllabusMetrics(viewSyllabus.units || []);
              return (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, padding: 12, background: "#F8FAFC", borderRadius: 10, marginBottom: 14, fontSize: 12.5 }}>
                    <div><strong>Teacher:</strong> {getTeacherById(viewSyllabus.teacherId)?.name || "Unassigned"}</div>
                    <div><strong>Textbook:</strong> {viewSyllabus.textbookName || "—"}</div>
                    <div><strong>Reference:</strong> {viewSyllabus.referenceBook || "—"}</div>
                    <div><strong>Status:</strong> {viewSyllabus.status}</div>
                    <div><strong>Total Units:</strong> {m.totalUnits}</div>
                    <div><strong>Total Topics:</strong> {m.totalTopics}</div>
                    <div><strong>Allocated Periods:</strong> {m.allocatedPeriods}</div>
                    <div><strong>Progress:</strong> {m.completionPercent}%</div>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span>Teaching Progress (from Teacher Work Diary)</span>
                      <strong>{m.completedTopics} / {m.totalTopics} completed ({m.completionPercent}%)</strong>
                    </div>
                    <div style={{ height: 8, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                      <div style={{ width: `${m.completionPercent}%`, height: "100%", background: "#2563EB" }} />
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {(viewSyllabus.units || []).map((u, idx) => (
                      <div key={u.id} style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
                        <div style={{ background: "#17365D", color: "#fff", padding: "8px 12px", display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                          <strong>Unit {u.unitNumber || idx + 1}: {u.unitName}</strong>
                          <span>{u.term} · {u.month} · {u.allocatedPeriods} Periods</span>
                        </div>
                        {u.objectives && (
                          <div style={{ background: "#F8FAFC", padding: "6px 12px", fontSize: 12, borderBottom: "1px solid var(--border)" }}>
                            <strong>Objectives:</strong> {u.objectives}
                          </div>
                        )}
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                          <thead>
                            <tr style={{ background: "#F1F5F9", textAlign: "left" }}>
                              <th style={{ padding: "7px 10px", width: 42 }}>Sr.</th>
                              <th style={{ padding: "7px 10px" }}>Topic / Subtopic</th>
                              <th style={{ padding: "7px 10px" }}>Learning Outcome</th>
                              <th style={{ padding: "7px 10px", width: 70, textAlign: "center" }}>Periods</th>
                              <th style={{ padding: "7px 10px", width: 130 }}>Method</th>
                              <th style={{ padding: "7px 10px", width: 96 }}>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(u.topics || []).length === 0 ? (
                              <tr><td colSpan={6} style={{ padding: 10, textAlign: "center", color: "var(--muted)" }}>No topics added.</td></tr>
                            ) : (
                              (u.topics || []).map((t, ti) => {
                                const tb = statusBadgeStyle(t.status || "Not Started");
                                return (
                                  <tr key={t.id} style={{ borderTop: "1px solid var(--border)" }}>
                                    <td style={{ padding: "7px 10px" }}>{ti + 1}</td>
                                    <td style={{ padding: "7px 10px" }}>
                                      <div style={{ fontWeight: 600 }}>{t.name || "—"}</div>
                                      {t.subtopic && <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{t.subtopic}</div>}
                                    </td>
                                    <td style={{ padding: "7px 10px" }}>{t.learningOutcome || "—"}</td>
                                    <td style={{ padding: "7px 10px", textAlign: "center" }}>{Number(t.requiredPeriods) || 0}</td>
                                    <td style={{ padding: "7px 10px" }}>{t.teachingMethod}</td>
                                    <td style={{ padding: "7px 10px" }}>
                                      <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 99, background: tb.bg, color: tb.color, border: `1px solid ${tb.border}` }}>
                                        {t.status || "Not Started"}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Duplicate Modal */}
      {duplicateTarget && (
        <div style={modalOverlayStyle} onClick={() => setDuplicateTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, color: "#17365D" }}>Duplicate Syllabus</h3>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--muted)" }}>
              Copy units and topics from <strong>{duplicateTarget.className}-{duplicateTarget.sectionName}</strong> into a published destination Academic Plan. Existing teaching progress is reset to <em>Not Started</em>.
            </p>
            <label style={labelStyle}>Destination Published Academic Plan</label>
            <Select value={dupDestPlanId} onChange={(e) => setDupDestPlanId(e.target.value)}>
              <option value="">Select destination plan...</option>
              {allPublishedAcrossYears
                .filter((p) => p.id !== duplicateTarget.academicPlanId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.yearName} · {p.className}-{p.sectionName} · {getSubjectById(p.subjectId)?.name || p.subjectId} ({p.title})
                  </option>
                ))}
            </Select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setDuplicateTarget(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleConfirmDuplicate}>Duplicate as Draft</Button>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {publishConfirm && (
        <div style={modalOverlayStyle} onClick={() => setPublishConfirm(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, color: "#17365D" }}>Publish Syllabus?</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--muted)" }}>
              {publishConfirm.mode === "form"
                ? "Publishing validates all units, topics, and period allocations, and makes this syllabus available for Lesson Planning and Teacher Work Diary."
                : `Publish syllabus for ${publishConfirm.label}?`}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setPublishConfirm(null)}>Cancel</Button>
              <Button
                variant="primary"
                onClick={() =>
                  publishConfirm.mode === "form"
                    ? handleSave("Published")
                    : handleRowPublish(publishConfirm.id)
                }
              >
                Confirm Publish
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <ToastNotification
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

const labelStyle = {
  fontSize: 12,
  fontWeight: 600,
  color: "var(--muted)",
  display: "block",
  marginBottom: 4,
};

const iconBtnStyle = {
  width: 28,
  height: 28,
  borderRadius: 6,
  border: "1px solid var(--border)",
  background: "#fff",
  color: "#334155",
  display: "inline-grid",
  placeItems: "center",
  cursor: "pointer",
};

const warnChipStyle = {
  fontSize: 11.5,
  fontWeight: 600,
  color: "#B91C1C",
  background: "#FEF2F2",
  border: "1px solid #FECACA",
  padding: "3px 8px",
  borderRadius: 6,
};

const modalOverlayStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(15,23,42,0.45)",
  display: "grid",
  placeItems: "center",
  padding: 16,
  zIndex: 1000,
};

const modalCardStyle = {
  width: "100%",
  maxHeight: "88vh",
  overflowY: "auto",
  background: "#fff",
  borderRadius: 14,
  padding: 20,
  boxShadow: "0 20px 50px rgba(15,23,42,0.25)",
};
