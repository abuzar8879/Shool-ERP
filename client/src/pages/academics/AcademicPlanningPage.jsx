import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Copy,
  Eye,
  FileSpreadsheet,
  FileText,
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
  SearchableSelect,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getActiveSubjectsForClass, getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllocationsBySection } from "../../data/subjectTeacherAllocationStore.js";
import { getAllTeachers, getTeacherById } from "../../data/teacherStore.js";
import {
  calculateTeachingAvailability,
  getAcademicPlans,
  getSubjectsWithoutPlans,
  publishPlanById,
  saveAcademicPlan,
  subscribeAcademicPlanStore,
} from "../../data/academicPlanningStore.js";

const MONTHS = ["April", "May", "June", "July", "August", "September", "October", "November", "December", "January", "February", "March"];
const TERMS = ["Term 1", "Term 2", "Annual"];

function emptyRow(idx = 1) {
  return {
    id: `row-${Date.now().toString(36)}-${idx}`,
    term: "Term 1",
    month: "April",
    unit: "",
    objectives: "",
    plannedPeriods: 6,
    startDate: "",
    endDate: "",
  };
}

export default function AcademicPlanningPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("list"); // list | create

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");

  // Form
  const [editingId, setEditingId] = useState("");
  const [formClass, setFormClass] = useState("");
  const [formSections, setFormSections] = useState([]);
  const [formSubjectId, setFormSubjectId] = useState("");
  const [formTitle, setFormTitle] = useState("");
  const [startDate, setStartDate] = useState(activeYear?.startDate || "2026-04-01");
  const [endDate, setEndDate] = useState(activeYear?.endDate || "2027-03-31");
  const [rows, setRows] = useState([emptyRow(1)]);
  const [revisionPeriods, setRevisionPeriods] = useState(4);
  const [assessmentPeriods, setAssessmentPeriods] = useState(4);
  const [bufferPeriods, setBufferPeriods] = useState(2);
  const [formError, setFormError] = useState("");

  const [viewPlan, setViewPlan] = useState(null);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeAcademicPlanStore(() => setTick((v) => v + 1)), []);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027", startDate: "2026-04-01", endDate: "2027-03-31" }]),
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

  const allPlans = useMemo(() => getAcademicPlans(scope), [scope, tick]);
  const filteredPlans = useMemo(
    () => getAcademicPlans(scope, { className: filterClass, subjectId: filterSubject, teacherId: filterTeacher, status: filterStatus, search }),
    [scope, filterClass, filterSubject, filterTeacher, filterStatus, search, tick]
  );
  const missingPlanAllocs = useMemo(() => getSubjectsWithoutPlans(scope), [scope, tick]);

  const summary = useMemo(
    () => ({
      total: allPlans.length,
      published: allPlans.filter((p) => p.status === "Published").length,
      draft: allPlans.filter((p) => p.status === "Draft").length,
      withoutPlans: missingPlanAllocs.length,
    }),
    [allPlans, missingPlanAllocs.length]
  );

  const formSectionOptions = useMemo(() => {
    const cls = classList.find((c) => c.name === formClass);
    return (cls?.sections || []).map((s) => s.name);
  }, [classList, formClass]);

  const formSubjects = useMemo(
    () => getActiveSubjectsForClass(formClass, scope.academicYearId),
    [formClass, scope.academicYearId]
  );

  const autoTeacher = useMemo(() => {
    if (!formClass || !formSections.length || !formSubjectId) return null;
    const alloc = getAllocationsBySection(formClass, formSections[0], scope).find((a) => a.subjectId === formSubjectId);
    return alloc ? getTeacherById(alloc.teacherId) : null;
  }, [formClass, formSections, formSubjectId, scope]);

  const availability = useMemo(
    () =>
      formClass && formSections.length && formSubjectId
        ? calculateTeachingAvailability({
            scope,
            className: formClass,
            sectionName: formSections[0],
            subjectId: formSubjectId,
            startDate,
            endDate,
          })
        : { workingDays: 0, holidays: 0, examDays: 0, weeklyPeriods: 0, availablePeriods: 0 },
    [scope, formClass, formSections, formSubjectId, startDate, endDate]
  );

  const totalPlanned = useMemo(() => {
    const rowSum = rows.reduce((s, r) => s + Math.max(0, Number(r.plannedPeriods) || 0), 0);
    return rowSum + (Number(revisionPeriods) || 0) + (Number(assessmentPeriods) || 0) + (Number(bufferPeriods) || 0);
  }, [rows, revisionPeriods, assessmentPeriods, bufferPeriods]);

  const remainingPeriods = availability.availablePeriods - totalPlanned;

  const resetForm = () => {
    setEditingId("");
    setFormClass("");
    setFormSections([]);
    setFormSubjectId("");
    setFormTitle("");
    setStartDate(activeYear?.startDate || "2026-04-01");
    setEndDate(activeYear?.endDate || "2027-03-31");
    setRows([emptyRow(1)]);
    setRevisionPeriods(4);
    setAssessmentPeriods(4);
    setBufferPeriods(2);
    setFormError("");
  };

  const handleSave = (status = "Draft") => {
    setFormError("");
    try {
      const saved = saveAcademicPlan({
        id: editingId,
        scope,
        className: formClass,
        sectionNames: formSections,
        subjectId: formSubjectId,
        title: formTitle,
        startDate,
        endDate,
        rows,
        revisionPeriods,
        assessmentPeriods,
        bufferPeriods,
        status,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setPublishConfirm(false);
      resetForm();
      setTab("list");
      setToast({
        type: "success",
        message: `${saved.length} academic plan(s) ${status === "Published" ? "published" : "saved as draft"}.`,
      });
    } catch (err) {
      setPublishConfirm(false);
      setFormError(err.message);
    }
  };

  const handleEdit = (plan) => {
    setEditingId(plan.id);
    setFormClass(plan.className);
    setFormSections([plan.sectionName]);
    setFormSubjectId(plan.subjectId);
    setFormTitle(plan.title);
    setStartDate(plan.startDate);
    setEndDate(plan.endDate);
    setRows(plan.rows?.length ? JSON.parse(JSON.stringify(plan.rows)) : [emptyRow(1)]);
    setRevisionPeriods(plan.revisionPeriods || 0);
    setAssessmentPeriods(plan.assessmentPeriods || 0);
    setBufferPeriods(plan.bufferPeriods || 0);
    setFormError("");
    setTab("create");
  };

  const handleExportExcel = () => {
    if (!filteredPlans.length) return;
    const data = filteredPlans.map((p) => ({
      "Class & Section": `${p.className}-${p.sectionName}`,
      Subject: getSubjectById(p.subjectId)?.name || p.subjectId,
      Teacher: getTeacherById(p.teacherId)?.name || "—",
      "Plan Title": p.title,
      "Available Periods": p.availablePeriods,
      "Planned Periods": p.totalPlanned,
      Remaining: p.availablePeriods - p.totalPlanned,
      Status: p.status,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Academic Plans");
    XLSX.writeFile(wb, `Academic_Plans_${activeYear?.name || "2026-2027"}.xlsx`);
    setToast({ type: "success", message: "Exported Academic Plans to Excel." });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Academic Planning
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Annual teaching plans synchronized with Academic Calendar, Subject Teacher Allocation, and Published Timetables.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" disabled={!filteredPlans.length} onClick={handleExportExcel}><FileSpreadsheet size={14} /> Export Excel</Button>
          <Button variant="primary" onClick={() => { resetForm(); setTab("create"); }}><Plus size={14} /> Create Plan</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Academic Plans", value: summary.total, color: "#17365d", bg: "#eff6ff", Icon: FileText, onClick: () => { setFilterStatus("ALL"); setTab("list"); } },
          { label: "Published Plans", value: summary.published, color: "#166534", bg: "#f0fdf4", Icon: CheckCircle2, onClick: () => { setFilterStatus("Published"); setTab("list"); } },
          { label: "Draft Plans", value: summary.draft, color: "#b45309", bg: "#fffbeb", Icon: Pencil, onClick: () => { setFilterStatus("Draft"); setTab("list"); } },
          { label: "Subjects Without Plans", value: summary.withoutPlans, color: "#4338ca", bg: "#eef2ff", Icon: BookOpen, onClick: () => { setTab("create"); } },
        ].map(({ label, value, color, bg, Icon, onClick }) => (
          <button key={label} type="button" onClick={onClick} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "13px 16px", textAlign: "left", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 25, fontWeight: 700, color, marginTop: 3 }}>{value}</div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center" }}><Icon size={19} /></div>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, borderBottom: "1px solid #e2e8f0" }}>
        {[["list", `Academic Plans (${allPlans.length})`], ["create", editingId ? "Edit Academic Plan" : "Create Academic Plan"]].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} style={{ padding: "10px 16px", border: "none", borderBottom: tab === id ? "2.5px solid #2879c7" : "2.5px solid transparent", background: "transparent", color: tab === id ? "#17365d" : "#64748b", fontWeight: 700, fontSize: 13.5, cursor: "pointer" }}>
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: ACADEMIC PLANS */}
      {tab === "list" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8 }}>
            <Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select>
            <Select value={filterClass} onChange={(e) => setFilterClass(e.target.value)}><option value="ALL">All Classes</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select>
            <Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}><option value="ALL">All Subjects</option>{getAllSubjects().map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
            <Select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}><option value="ALL">All Teachers</option>{getAllTeachers({ branchId: scope.branchId }).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="ALL">All Statuses</option><option value="Published">Published</option><option value="Draft">Draft</option></Select>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." />
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            {filteredPlans.length === 0 ? (
              <div style={{ padding: 44, textAlign: "center", color: "#64748b" }}>No academic plans found. Click <strong>Create Plan</strong> to build your first annual teaching plan.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="ap-table">
                  <thead>
                    <tr><th>Class &amp; Sec</th><th>Subject</th><th>Assigned Teacher</th><th>Available</th><th>Planned</th><th>Remaining</th><th>Status</th><th style={{ textAlign: "right" }}>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredPlans.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.className}-{p.sectionName}</strong></td>
                        <td>{getSubjectById(p.subjectId)?.name || p.subjectId}</td>
                        <td>{getTeacherById(p.teacherId)?.name || "—"}</td>
                        <td>{p.availablePeriods}</td>
                        <td><strong>{p.totalPlanned}</strong></td>
                        <td style={{ color: p.availablePeriods - p.totalPlanned < 0 ? "#b91c1c" : "#166534", fontWeight: 600 }}>{p.availablePeriods - p.totalPlanned}</td>
                        <td>
                          <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: p.status === "Published" ? "#dcfce7" : "#fef3c7", color: p.status === "Published" ? "#166534" : "#92400e" }}>{p.status}</span>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button type="button" className="ap-act-btn" title="View" onClick={() => setViewPlan(p)}><Eye size={13} /></button>
                          <button type="button" className="ap-act-btn" title="Edit" onClick={() => handleEdit(p)}><Pencil size={13} /></button>
                          {p.status === "Draft" && (
                            <button type="button" className="ap-act-btn" style={{ color: "#166534" }} title="Publish" onClick={() => { try { publishPlanById(p.id, user?.name || "School Admin"); setToast({ type: "success", message: "Academic plan published." }); } catch (err) { setToast({ type: "error", message: err.message }); } }}><Send size={13} /></button>
                          )}
                          <button type="button" className="ap-act-btn" title="Print" onClick={() => { setViewPlan(p); setTimeout(() => window.print(), 200); }}><Printer size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CREATE / EDIT ACADEMIC PLAN */}
      {tab === "create" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Section A */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
            <h3 className="ap-sec">A. Basic Information</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
              <div><label className="ap-label">Academic Year</label><Input value={activeYear?.name || "2026-2027"} readOnly style={{ background: "#f1f5f9" }} /></div>
              <div><label className="ap-label">Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly style={{ background: "#f1f5f9" }} /></div>
              <div>
                <label className="ap-label">Class *</label>
                <SearchableSelect options={classList.map((c) => ({ value: c.name, label: c.name }))} value={formClass} disabled={Boolean(editingId)} onChange={(val) => { setFormClass(val); setFormSections([]); setFormSubjectId(""); }} placeholder="Select class" />
              </div>
              <div>
                <label className="ap-label">Subject *</label>
                <SearchableSelect options={formSubjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` }))} value={formSubjectId} disabled={Boolean(editingId) || !formClass} onChange={(val) => setFormSubjectId(val)} placeholder="Select subject" />
              </div>
              <div><label className="ap-label">Assigned Teacher (Auto)</label><Input value={autoTeacher ? `${autoTeacher.name} (${autoTeacher.employeeId})` : "Not allocated"} readOnly style={{ background: "#f1f5f9" }} /></div>
              <div><label className="ap-label">Plan Title</label><Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} placeholder="e.g. Annual Maths Plan" /></div>
              <div><label className="ap-label">Start Date</label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
              <div><label className="ap-label">End Date</label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
            </div>
            {formSectionOptions.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <label className="ap-label">Section(s) *</label>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {formSectionOptions.map((sec) => {
                    const checked = formSections.includes(sec);
                    return (
                      <label key={sec} style={{ fontSize: 12.5, padding: "4px 10px", borderRadius: 7, border: checked ? "1.5px solid #2879c7" : "1px solid #cbd5e1", background: checked ? "#eff6ff" : "#fff", cursor: editingId ? "not-allowed" : "pointer", display: "inline-flex", gap: 5, alignItems: "center" }}>
                        <input type="checkbox" disabled={Boolean(editingId)} checked={checked} onChange={() => setFormSections((p) => checked ? p.filter((s) => s !== sec) : [...p, sec])} />
                        Sec {sec}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Section B: Teaching Availability */}
          <div style={{ background: "#f8fbff", border: "1px solid #bfdbfe", borderRadius: 12, padding: 14 }}>
            <h3 className="ap-sec" style={{ marginBottom: 8 }}>B. Teaching Availability (Live from Calendar &amp; Timetable)</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: 8 }}>
              {[
                ["Working Days", availability.workingDays, "#17365d"],
                ["Holidays", availability.holidays, "#991b1b"],
                ["Exam Days", availability.examDays, "#b45309"],
                ["Weekly Periods", availability.weeklyPeriods, "#2879c7"],
                ["Available Periods", availability.availablePeriods, "#166534"],
                ["Planned Periods", totalPlanned, "#4338ca"],
                ["Remaining", remainingPeriods, remainingPeriods < 0 ? "#dc2626" : "#0f766e"],
              ].map(([lbl, val, clr]) => (
                <div key={lbl} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{lbl}</div>
                  <div style={{ fontSize: 19, fontWeight: 700, color: clr }}>{val}</div>
                </div>
              ))}
            </div>
            {availability.availablePeriods > 0 && remainingPeriods < 0 && (
              <div style={{ marginTop: 8, fontSize: 12.5, color: "#b91c1c", display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
                <AlertTriangle size={14} /> Planned periods ({totalPlanned}) exceed available teaching periods ({availability.availablePeriods}).
              </div>
            )}
          </div>

          {/* Section C: Plan Distribution */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 className="ap-sec" style={{ margin: 0 }}>C. Academic Plan Distribution</h3>
              <Button variant="secondary" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => setRows((r) => [...r, emptyRow(r.length + 1)])}><Plus size={13} /> Add Row</Button>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="ap-table">
                <thead><tr><th>#</th><th>Term</th><th>Month</th><th>Unit / Chapter</th><th>Objectives</th><th>Periods</th><th>Actions</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.id}>
                      <td>{i + 1}</td>
                      <td><Select value={r.term} onChange={(e) => setRows((prev) => prev.map((x, idx) => idx === i ? { ...x, term: e.target.value } : x))}>{TERMS.map((t) => <option key={t}>{t}</option>)}</Select></td>
                      <td><Select value={r.month} onChange={(e) => setRows((prev) => prev.map((x, idx) => idx === i ? { ...x, month: e.target.value } : x))}>{MONTHS.map((m) => <option key={m}>{m}</option>)}</Select></td>
                      <td><Input value={r.unit} onChange={(e) => setRows((prev) => prev.map((x, idx) => idx === i ? { ...x, unit: e.target.value } : x))} placeholder="Chapter / Unit" /></td>
                      <td><Input value={r.objectives} onChange={(e) => setRows((prev) => prev.map((x, idx) => idx === i ? { ...x, objectives: e.target.value } : x))} placeholder="Learning objectives" /></td>
                      <td><Input type="number" min={0} value={r.plannedPeriods} onChange={(e) => setRows((prev) => prev.map((x, idx) => idx === i ? { ...x, plannedPeriods: Number(e.target.value) } : x))} style={{ width: 70 }} /></td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <button type="button" className="ap-act-btn" title="Duplicate" onClick={() => setRows((prev) => [...prev, { ...r, id: `row-${Date.now()}` }])}><Copy size={12} /></button>
                        <button type="button" className="ap-act-btn" style={{ color: "#b91c1c" }} title="Remove" onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}><Trash2 size={12} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section D */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 16 }}>
            <h3 className="ap-sec">D. Additional Planning</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
              <div><label className="ap-label">Revision Periods</label><Input type="number" min={0} value={revisionPeriods} onChange={(e) => setRevisionPeriods(Number(e.target.value))} /></div>
              <div><label className="ap-label">Assessment Periods</label><Input type="number" min={0} value={assessmentPeriods} onChange={(e) => setAssessmentPeriods(Number(e.target.value))} /></div>
              <div><label className="ap-label">Buffer Periods</label><Input type="number" min={0} value={bufferPeriods} onChange={(e) => setBufferPeriods(Number(e.target.value))} /></div>
            </div>
          </div>

          {formError && <div style={{ padding: "9px 12px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: 13 }}>{formError}</div>}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
            <Button variant="secondary" onClick={resetForm}><RotateCcw size={14} /> Reset</Button>
            <Button variant="secondary" onClick={() => handleSave("Draft")}><Save size={14} /> Save Draft</Button>
            <Button variant="primary" onClick={() => setPublishConfirm(true)}><Send size={14} /> Publish Plan</Button>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewPlan && (
        <div className="ap-modal-backdrop" onClick={() => setViewPlan(null)}>
          <div className="ap-modal" style={{ maxWidth: 680, width: "95vw", maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="ap-modal-head"><h3>{viewPlan.title}</h3><button type="button" onClick={() => setViewPlan(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 14 }}>
                <div><strong>Class:</strong> {viewPlan.className}-{viewPlan.sectionName}</div>
                <div><strong>Subject:</strong> {getSubjectById(viewPlan.subjectId)?.name}</div>
                <div><strong>Teacher:</strong> {getTeacherById(viewPlan.teacherId)?.name || "—"}</div>
                <div><strong>Status:</strong> {viewPlan.status}</div>
                <div><strong>Available:</strong> {viewPlan.availablePeriods} periods</div>
                <div><strong>Planned:</strong> {viewPlan.totalPlanned} periods</div>
              </div>
              <table className="ap-table">
                <thead><tr><th>#</th><th>Term</th><th>Month</th><th>Unit / Chapter</th><th>Periods</th></tr></thead>
                <tbody>
                  {(viewPlan.rows || []).map((r, i) => (
                    <tr key={r.id || i}><td>{i + 1}</td><td>{r.term}</td><td>{r.month}</td><td>{r.unit}</td><td>{r.plannedPeriods}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirm */}
      {publishConfirm && (
        <div className="ap-modal-backdrop">
          <div className="ap-modal" style={{ maxWidth: 420 }}>
            <div className="ap-modal-head"><h3>Publish Academic Plan</h3><button type="button" onClick={() => setPublishConfirm(false)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13.5 }}>Publish this academic plan ({totalPlanned} planned periods) for Syllabus Planning &amp; Lesson Planning?</div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setPublishConfirm(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => handleSave("Published")}>Confirm Publish</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .ap-sec { margin: 0 0 12px; font-size: 13.5px; font-weight: 700; color: #17365d; }
        .ap-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .ap-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .ap-table th { background: #f8fafc; color: #17365d; padding: 9px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 11px; text-transform: uppercase; }
        .ap-table td { padding: 8px 10px; border-bottom: 1px solid #f1f5f9; }
        .ap-act-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 4px 6px; cursor: pointer; color: #475569; margin-left: 4px; display: inline-flex; align-items: center; }
        .ap-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .ap-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .ap-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .ap-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: #17365d; }
        .ap-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
      `}</style>
    </div>
  );
}
