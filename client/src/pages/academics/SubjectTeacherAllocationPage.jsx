import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Pencil,
  RefreshCw,
  RotateCcw,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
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
import { getAllTeachers, getTeacherById, subscribeTeacherStore } from "../../data/teacherStore.js";
import {
  getActiveSubjectsForClass,
  getAllSubjects,
  getSubjectById,
  subscribeSubjectStore,
} from "../../data/subjectManagementStore.js";
import {
  createTeacherAllocation,
  getAllocations,
  getTeacherWorkload,
  getUnassignedSubjects,
  reassignTeacher,
  removeTeacherAllocation,
  subscribeAllocationStore,
  updateTeacherAllocation,
} from "../../data/subjectTeacherAllocationStore.js";

export default function SubjectTeacherAllocationPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
}) {
  const [allocTick, setAllocTick] = useState(0);
  const [subTick, setSubTick] = useState(0);
  const [tchTick, setTchTick] = useState(0);

  const [viewMode, setViewMode] = useState("allocations"); // allocations | unassigned

  // Filters
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("Active");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Form (Right Panel)
  const [editingId, setEditingId] = useState("");
  const [formClass, setFormClass] = useState("");
  const [formSections, setFormSections] = useState([]);
  const [formSubjectId, setFormSubjectId] = useState("");
  const [formTeacherId, setFormTeacherId] = useState("");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [formPeriods, setFormPeriods] = useState("6");
  const [formError, setFormError] = useState("");

  // Modals
  const [reassignTarget, setReassignTarget] = useState(null);
  const [reassignTeacherId, setReassignTeacherId] = useState("");
  const [reassignDate, setReassignDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reassignError, setReassignError] = useState("");

  const [removeTarget, setRemoveTarget] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeAllocationStore(() => setAllocTick((v) => v + 1)), []);
  useEffect(() => subscribeSubjectStore(() => setSubTick((v) => v + 1)), []);
  useEffect(() => subscribeTeacherStore(() => setTchTick((v) => v + 1)), []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, activeYear?.id]
  );

  // Reset form/filters cleanly when academic year or branch switches
  useEffect(() => {
    setEditingId("");
    setFormClass("");
    setFormSections([]);
    setFormSubjectId("");
    setFormTeacherId("");
    setFormError("");
    setPage(1);
  }, [scope.branchId, scope.academicYearId]);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const allSubjects = useMemo(
    () => getAllSubjects({ academicYearId: scope.academicYearId }),
    [subTick, scope.academicYearId]
  );
  const allTeachers = useMemo(
    () => getAllTeachers({ branchId: scope.branchId }),
    [tchTick, scope.branchId]
  );
  const activeTeachers = useMemo(
    () => allTeachers.filter((t) => t.status === "Active"),
    [allTeachers]
  );

  const formSectionOptions = useMemo(() => {
    const cls = classList.find((c) => c.name === formClass);
    return (cls?.sections || []).map((s) => s.name);
  }, [classList, formClass]);

  const formSubjectOptions = useMemo(
    () => getActiveSubjectsForClass(formClass, scope.academicYearId),
    [formClass, scope.academicYearId, subTick]
  );

  const filterSectionOptions = useMemo(() => {
    if (filterClass === "ALL") return [];
    const cls = classList.find((c) => c.name === filterClass);
    return (cls?.sections || []).map((s) => s.name);
  }, [classList, filterClass]);

  const activeAllocations = useMemo(
    () => getAllocations(scope, { includeInactive: false }),
    [allocTick, scope]
  );
  const allAllocationsIncludingHistory = useMemo(
    () => getAllocations(scope, { includeInactive: true }),
    [allocTick, scope]
  );
  const unassignedList = useMemo(
    () => getUnassignedSubjects(scope),
    [allocTick, subTick, scope]
  );

  const summary = useMemo(() => {
    const assignedTeacherSet = new Set(activeAllocations.map((a) => a.teacherId));
    return {
      totalTeachers: activeTeachers.length,
      assignedTeachers: assignedTeacherSet.size,
      totalAllocations: activeAllocations.length,
      unassignedSubjects: unassignedList.length,
    };
  }, [activeTeachers.length, activeAllocations, unassignedList.length]);

  const filteredAllocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allAllocationsIncludingHistory.filter((a) => {
      if (filterStatus !== "ALL" && a.status !== filterStatus) return false;
      if (filterClass !== "ALL" && a.className !== filterClass) return false;
      if (filterSection !== "ALL" && a.sectionName !== filterSection) return false;
      if (filterSubject !== "ALL" && a.subjectId !== filterSubject) return false;
      if (filterTeacher !== "ALL" && a.teacherId !== filterTeacher) return false;
      if (q) {
        const t = getTeacherById(a.teacherId);
        const hay = `${t?.name || ""} ${t?.employeeId || ""} ${a.className} ${a.sectionName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allAllocationsIncludingHistory, filterStatus, filterClass, filterSection, filterSubject, filterTeacher, search]);

  const pagedAllocations = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAllocations.slice(start, start + pageSize);
  }, [filteredAllocations, page]);

  const totalPages = Math.max(1, Math.ceil(filteredAllocations.length / pageSize));

  const selectedTeacherObj = useMemo(
    () => (formTeacherId ? getTeacherById(formTeacherId) : null),
    [formTeacherId, tchTick]
  );

  const teacherWorkload = useMemo(() => {
    if (!formTeacherId) return null;
    const base = getTeacherWorkload(formTeacherId, scope);
    const periodsNum = Number(formPeriods) || 0;
    const additional = editingId ? periodsNum : periodsNum * Math.max(formSections.length, 1);
    const prevEditingPeriods = editingId
      ? Number(activeAllocations.find((a) => a.id === editingId)?.periodsPerWeek || 0)
      : 0;
    return {
      ...base,
      additional,
      totalAfter: base.weeklyPeriods - prevEditingPeriods + additional,
    };
  }, [formTeacherId, formPeriods, formSections.length, editingId, activeAllocations, scope, allocTick]);

  const filteredTeacherDropdown = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return activeTeachers;
    return activeTeachers.filter(
      (t) => t.name.toLowerCase().includes(q) || t.employeeId.toLowerCase().includes(q)
    );
  }, [activeTeachers, teacherSearch]);

  const resetForm = () => {
    setEditingId("");
    setFormClass("");
    setFormSections([]);
    setFormSubjectId("");
    setFormTeacherId("");
    setTeacherSearch("");
    setFormPeriods("6");
    setFormError("");
  };

  const toggleSection = (sec) => {
    setFormSections((prev) =>
      prev.includes(sec) ? prev.filter((s) => s !== sec) : [...prev, sec]
    );
  };

  const handleToggleAllSections = () => {
    if (formSections.length === formSectionOptions.length) {
      setFormSections([]);
    } else {
      setFormSections([...formSectionOptions]);
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError("");
    try {
      if (editingId) {
        updateTeacherAllocation(editingId, {
          teacherId: formTeacherId,
          periodsPerWeek: Number(formPeriods),
        });
        setToast({ type: "success", message: "Allocation updated successfully." });
      } else {
        const created = createTeacherAllocation({
          scope,
          className: formClass,
          sectionNames: formSections,
          subjectId: formSubjectId,
          teacherId: formTeacherId,
          periodsPerWeek: Number(formPeriods),
        });
        setToast({
          type: "success",
          message: `Created ${created.length} teacher allocation(s).`,
        });
      }
      resetForm();
      setViewMode("allocations");
    } catch (err) {
      setFormError(err.message || "Could not save allocation.");
    }
  };

  const handleEditRow = (alloc) => {
    setEditingId(alloc.id);
    setFormClass(alloc.className);
    setFormSections([alloc.sectionName]);
    setFormSubjectId(alloc.subjectId);
    setFormTeacherId(alloc.teacherId);
    setFormPeriods(String(alloc.periodsPerWeek));
    setFormError("");
  };

  const handleAssignFromUnassigned = (row) => {
    setEditingId("");
    setFormClass(row.className);
    setFormSections([row.sectionName]);
    setFormSubjectId(row.subjectId);
    setFormError("");
  };

  const handleReassignSubmit = (e) => {
    e.preventDefault();
    if (!reassignTarget) return;
    setReassignError("");
    try {
      reassignTeacher({
        allocationId: reassignTarget.id,
        newTeacherId: reassignTeacherId,
        effectiveDate: reassignDate,
      });
      setReassignTarget(null);
      setToast({
        type: "success",
        message: "Teacher reassigned. Previous allocation history preserved & future timetable flagged for review.",
      });
    } catch (err) {
      setReassignError(err.message);
    }
  };

  const handleConfirmRemove = () => {
    if (!removeTarget) return;
    try {
      removeTeacherAllocation(removeTarget.id);
      setRemoveTarget(null);
      setToast({
        type: "success",
        message: "Allocation removed (history preserved). Subject is now listed in Unassigned Subjects.",
      });
    } catch (err) {
      setRemoveTarget(null);
      setToast({ type: "error", message: err.message });
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Subject Teacher Allocation
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            {activeBranch?.name || "Main Campus"} · Academic Year {activeYear?.name || "2026-2027"} · Demo teacher dataset active
          </p>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Teachers", value: summary.totalTeachers, onClick: () => { setViewMode("allocations"); setFilterStatus("Active"); }, color: "#17365d", bg: "#eff6ff", Icon: Users },
          { label: "Assigned Teachers", value: summary.assignedTeachers, onClick: () => { setViewMode("allocations"); setFilterStatus("Active"); }, color: "#166534", bg: "#f0fdf4", Icon: UserCheck },
          { label: "Subject Allocations", value: summary.totalAllocations, onClick: () => { setViewMode("allocations"); setFilterStatus("Active"); }, color: "#2879c7", bg: "#eff6ff", Icon: BookOpen },
          { label: "Unassigned Subjects", value: summary.unassignedSubjects, onClick: () => setViewMode("unassigned"), color: "#b45309", bg: "#fffbeb", Icon: AlertCircle },
        ].map(({ label, value, onClick, color, bg, Icon }) => {
          const active = (label === "Unassigned Subjects" && viewMode === "unassigned") || (label === "Subject Allocations" && viewMode === "allocations");
          return (
            <button
              key={label}
              type="button"
              onClick={onClick}
              style={{
                background: "#fff",
                border: active ? `2px solid ${color}` : "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "13px 16px",
                textAlign: "left",
                cursor: "pointer",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{label}</div>
                <div style={{ fontSize: 25, fontWeight: 700, color, marginTop: 3 }}>{value}</div>
              </div>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={19} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Two-Column Layout */}
      <div className="sta-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.65fr) minmax(320px, 1fr)", gap: 16, alignItems: "start" }}>
        {/* LEFT PANEL — Existing Allocations OR Unassigned Subjects */}
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ display: "flex", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
            <button
              type="button"
              onClick={() => setViewMode("allocations")}
              style={{
                padding: "11px 16px",
                border: "none",
                borderBottom: viewMode === "allocations" ? "2.5px solid #2879c7" : "2.5px solid transparent",
                background: "transparent",
                fontWeight: 700,
                fontSize: 13,
                color: viewMode === "allocations" ? "#17365d" : "#64748b",
                cursor: "pointer",
              }}
            >
              Existing Allocations ({activeAllocations.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("unassigned")}
              style={{
                padding: "11px 16px",
                border: "none",
                borderBottom: viewMode === "unassigned" ? "2.5px solid #b45309" : "2.5px solid transparent",
                background: "transparent",
                fontWeight: 700,
                fontSize: 13,
                color: viewMode === "unassigned" ? "#b45309" : "#64748b",
                cursor: "pointer",
              }}
            >
              Unassigned Subjects ({unassignedList.length})
            </button>
          </div>

          {viewMode === "allocations" ? (
            <>
              <div style={{ padding: 12, borderBottom: "1px solid #f1f5f9", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
                <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search teacher / ID..." />
                <Select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setFilterSection("ALL"); setPage(1); }}>
                  <option value="ALL">All Classes</option>
                  {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </Select>
                <Select value={filterSection} onChange={(e) => { setFilterSection(e.target.value); setPage(1); }} disabled={filterClass === "ALL"}>
                  <option value="ALL">All Sections</option>
                  {filterSectionOptions.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
                </Select>
                <Select value={filterSubject} onChange={(e) => { setFilterSubject(e.target.value); setPage(1); }}>
                  <option value="ALL">All Subjects</option>
                  {allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                <Select value={filterTeacher} onChange={(e) => { setFilterTeacher(e.target.value); setPage(1); }}>
                  <option value="ALL">All Teachers</option>
                  {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
                <Select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}>
                  <option value="Active">Active</option>
                  <option value="Reassigned">Reassigned (History)</option>
                  <option value="Removed">Removed (History)</option>
                  <option value="ALL">All Statuses</option>
                </Select>
                <Button variant="secondary" onClick={() => { setSearch(""); setFilterClass("ALL"); setFilterSection("ALL"); setFilterSubject("ALL"); setFilterTeacher("ALL"); setFilterStatus("Active"); setPage(1); }}>
                  <RotateCcw size={13} /> Reset
                </Button>
              </div>

              {filteredAllocations.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontSize: 13.5 }}>
                  No allocations match the current filters. Assign a teacher using the right panel or click <strong>Unassigned Subjects</strong>.
                </div>
              ) : (
                <>
                  <div style={{ overflowX: "auto" }}>
                    <table className="sta-table">
                      <thead>
                        <tr>
                          <th>Teacher</th>
                          <th>Emp ID</th>
                          <th>Class</th>
                          <th>Sec</th>
                          <th>Subject</th>
                          <th style={{ textAlign: "center" }}>Periods/Wk</th>
                          <th>Status</th>
                          <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedAllocations.map((a) => {
                          const t = getTeacherById(a.teacherId);
                          const sub = getSubjectById(a.subjectId);
                          const isActive = a.status === "Active";
                          return (
                            <tr key={a.id} style={{ opacity: isActive ? 1 : 0.72 }}>
                              <td>
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: t?.avatarBg || "#dbeafe", color: t?.avatarColor || "#1d4ed8", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                    {t?.initials || "?"}
                                  </div>
                                  <strong style={{ color: "#17365d" }}>{t?.name || a.teacherId}</strong>
                                </div>
                              </td>
                              <td style={{ fontSize: 12, color: "#64748b" }}>{t?.employeeId || "—"}</td>
                              <td>{a.className}</td>
                              <td>{a.sectionName}</td>
                              <td>{sub?.name || a.subjectId}</td>
                              <td style={{ textAlign: "center", fontWeight: 700 }}>{a.periodsPerWeek}</td>
                              <td>
                                <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: isActive ? "#dcfce7" : "#f1f5f9", color: isActive ? "#166534" : "#475569" }}>
                                  {a.status}
                                </span>
                              </td>
                              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                {isActive && (
                                  <>
                                    <button type="button" className="sta-act-btn" title="Edit Allocation" onClick={() => handleEditRow(a)}><Pencil size={13} /></button>
                                    <button type="button" className="sta-act-btn" title="Reassign Teacher" onClick={() => { setReassignTarget(a); setReassignTeacherId(""); setReassignError(""); }}><RefreshCw size={13} /></button>
                                    <button type="button" className="sta-act-btn" style={{ color: "#b91c1c" }} title="Remove Allocation" onClick={() => setRemoveTarget(a)}><Trash2 size={13} /></button>
                                  </>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid #e2e8f0", fontSize: 12.5, color: "#64748b" }}>
                    <span>{filteredAllocations.length} allocation record(s)</span>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: "3px 9px", fontSize: 12 }}>Prev</Button>
                      <span>Page {page} / {totalPages}</span>
                      <Button variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: "3px 9px", fontSize: 12 }}>Next</Button>
                    </div>
                  </div>
                </>
              )}
            </>
          ) : (
            <div style={{ overflowX: "auto" }}>
              {unassignedList.length === 0 ? (
                <div style={{ padding: 40, textAlign: "center", color: "#166534", fontWeight: 600 }}>
                  <CheckCircle2 size={28} style={{ marginBottom: 6 }} />
                  <div>All active class-section subjects have assigned teachers!</div>
                </div>
              ) : (
                <table className="sta-table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Section</th>
                      <th>Subject Name</th>
                      <th>Code</th>
                      <th style={{ textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unassignedList.map((row) => (
                      <tr key={`${row.className}-${row.sectionName}-${row.subjectId}`}>
                        <td><strong>{row.className}</strong></td>
                        <td>Section {row.sectionName}</td>
                        <td>{row.subjectName}</td>
                        <td style={{ fontSize: 12, color: "#64748b" }}>{row.subjectCode}</td>
                        <td style={{ textAlign: "right" }}>
                          <Button variant="primary" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => handleAssignFromUnassigned(row)}>
                            <UserPlus size={13} /> Assign Teacher
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>

        {/* RIGHT PANEL — Assign / Edit Teacher Form */}
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 18 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700, color: "#17365d" }}>
            {editingId ? "Update Teacher Allocation" : "Assign Teacher"}
          </h2>

          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div>
                <label className="sta-label">Academic Year</label>
                <Input value={activeYear?.name || "2026-2027"} readOnly style={{ background: "#f1f5f9" }} />
              </div>
              <div>
                <label className="sta-label">Branch</label>
                <Input value={activeBranch?.name || "Main Campus"} readOnly style={{ background: "#f1f5f9" }} />
              </div>
            </div>

            <div>
              <label className="sta-label">Class *</label>
              <Select
                value={formClass}
                disabled={Boolean(editingId)}
                onChange={(e) => {
                  setFormClass(e.target.value);
                  setFormSections([]);
                  setFormSubjectId("");
                }}
              >
                <option value="">Select class</option>
                {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </Select>
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <label className="sta-label" style={{ margin: 0 }}>Section(s) *</label>
                {!editingId && formSectionOptions.length > 0 && (
                  <button type="button" onClick={handleToggleAllSections} style={{ fontSize: 11.5, color: "#2879c7", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>
                    {formSections.length === formSectionOptions.length ? "Clear All" : "Select All Sections"}
                  </button>
                )}
              </div>
              {formSectionOptions.length === 0 ? (
                <div style={{ fontSize: 12, color: "#64748b", padding: "6px 0" }}>Select a class first.</div>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {formSectionOptions.map((sec) => {
                    const checked = formSections.includes(sec);
                    return (
                      <label
                        key={sec}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 8,
                          border: checked ? "1.5px solid #2879c7" : "1px solid #cbd5e1",
                          background: checked ? "#eff6ff" : "#fff",
                          fontSize: 12.5,
                          fontWeight: 600,
                          color: checked ? "#17365d" : "#475569",
                          cursor: editingId ? "not-allowed" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                        }}
                      >
                        <input
                          type="checkbox"
                          disabled={Boolean(editingId)}
                          checked={checked}
                          onChange={() => toggleSection(sec)}
                        />
                        Sec {sec}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="sta-label">Subject *</label>
              <Select
                value={formSubjectId}
                disabled={Boolean(editingId) || !formClass}
                onChange={(e) => setFormSubjectId(e.target.value)}
              >
                <option value="">{formClass ? "Select subject" : "Select class first"}</option>
                {formSubjectOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="sta-label">Teacher *</label>
              <SearchableSelect
                ariaLabel="Teacher"
                options={activeTeachers}
                value={formTeacherId}
                onChange={(nextVal) => setFormTeacherId(nextVal)}
                placeholder="Search teacher by name or employee ID"
                getOptionValue={(t) => t.id}
                getOptionLabel={(t) => t.name}
                getOptionSearchText={(t) => `${t.name} ${t.employeeId}`}
                emptyMessage="No active teachers found"
                renderOption={(t) => (
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: "50%",
                        background: t.avatarBg || "#dbeafe",
                        color: t.avatarColor || "#1d4ed8",
                        fontSize: 11,
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        overflow: "hidden",
                      }}
                    >
                      {t.photoUrl ? (
                        <img src={t.photoUrl} alt={t.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        t.initials
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: "#0f172a" }}>{t.name}</div>
                      <div style={{ fontSize: 11.5, color: "#64748b" }}>{t.employeeId}</div>
                    </div>
                  </div>
                )}
              />
            </div>

            <div>
              <label className="sta-label">Periods Per Week *</label>
              <Input
                type="number"
                min={1}
                step={1}
                value={formPeriods}
                onChange={(e) => setFormPeriods(e.target.value)}
              />
            </div>

            {/* Teacher Workload Card */}
            {selectedTeacherObj && teacherWorkload && (
              <div style={{ background: "#f8fbff", border: "1px solid #bfdbfe", borderRadius: 10, padding: 12, fontSize: 12.5 }}>
                <div style={{ fontWeight: 700, color: "#17365d", marginBottom: 6 }}>
                  {selectedTeacherObj.name} · {selectedTeacherObj.employeeId}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 10px", color: "#334155" }}>
                  <span>Assigned Classes: <strong>{teacherWorkload.assignedClasses}</strong></span>
                  <span>Assigned Subjects: <strong>{teacherWorkload.assignedSubjects}</strong></span>
                  <span>Current Weekly: <strong>{teacherWorkload.weeklyPeriods}</strong></span>
                  <span>Additional: <strong>+{teacherWorkload.additional}</strong></span>
                </div>
                <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid #dbeafe", fontWeight: 700, color: "#2879c7" }}>
                  Total After Allocation: {teacherWorkload.totalAfter} periods/week
                </div>
              </div>
            )}

            {formError && (
              <div style={{ padding: "8px 10px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: 12.5 }}>
                {formError}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, paddingTop: 4 }}>
              <Button variant="secondary" type="button" onClick={resetForm}>
                <RotateCcw size={14} /> Reset
              </Button>
              <Button variant="primary" type="submit">
                {editingId ? "Update Allocation" : "Save Allocation"}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Reassign Modal */}
      {reassignTarget && (
        <div className="sta-modal-backdrop">
          <div className="sta-modal" style={{ maxWidth: 420 }}>
            <div className="sta-modal-head">
              <h3>Reassign Teacher</h3>
              <button type="button" onClick={() => setReassignTarget(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleReassignSubmit} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 11, fontSize: 13 }}>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10 }}>
                <div><strong>Current:</strong> {getTeacherById(reassignTarget.teacherId)?.name}</div>
                <div><strong>Class:</strong> {reassignTarget.className} - Sec {reassignTarget.sectionName}</div>
                <div><strong>Subject:</strong> {getSubjectById(reassignTarget.subjectId)?.name}</div>
              </div>
              <div>
                <label className="sta-label">Replacement Teacher *</label>
                <Select value={reassignTeacherId} onChange={(e) => setReassignTeacherId(e.target.value)}>
                  <option value="">Select replacement</option>
                  {activeTeachers
                    .filter((t) => t.id !== reassignTarget.teacherId)
                    .map((t) => <option key={t.id} value={t.id}>{t.name} ({t.employeeId})</option>)}
                </Select>
              </div>
              <div>
                <label className="sta-label">Effective Date</label>
                <Input type="date" value={reassignDate} onChange={(e) => setReassignDate(e.target.value)} />
              </div>
              {reassignError && <div style={{ color: "#b91c1c", fontSize: 12 }}>{reassignError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" type="button" onClick={() => setReassignTarget(null)}>Cancel</Button>
                <Button variant="primary" type="submit">Confirm Reassign</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove Confirm Modal */}
      {removeTarget && (
        <div className="sta-modal-backdrop">
          <div className="sta-modal" style={{ maxWidth: 420 }}>
            <div className="sta-modal-head">
              <h3>Remove Allocation</h3>
              <button type="button" onClick={() => setRemoveTarget(null)}><X size={16} /></button>
            </div>
            <div style={{ padding: 18, fontSize: 13.5, color: "#334155" }}>
              Remove <strong>{getTeacherById(removeTarget.teacherId)?.name}</strong> from <strong>{removeTarget.className} - Sec {removeTarget.sectionName} ({getSubjectById(removeTarget.subjectId)?.name})</strong>? Historical records are preserved and the subject returns to Unassigned Subjects.
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setRemoveTarget(null)}>Cancel</Button>
              <Button variant="primary" style={{ background: "#b91c1c" }} onClick={handleConfirmRemove}>Confirm Remove</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .sta-label { display: block; font-size: 12px; font-weight: 600; color: #334155; margin-bottom: 4px; }
        .sta-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .sta-table th { text-align: left; padding: 9px 12px; background: #f8fafc; color: #475569; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
        .sta-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
        .sta-act-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 4px 6px; cursor: pointer; color: #475569; margin-left: 4px; display: inline-flex; align-items: center; }
        .sta-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .sta-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .sta-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .sta-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: #17365d; }
        .sta-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
        @media (max-width: 1024px) {
          .sta-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
