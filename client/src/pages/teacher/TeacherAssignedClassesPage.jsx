import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  Download,
  Eye,
  GraduationCap,
  LayoutGrid,
  List,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Users,
} from "lucide-react";
import * as XLSX from "xlsx";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  SideDrawer,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES } from "../../data/mockDemoData.js";
import { getTeacherAccessContext, getAccessibleStudents } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import { subscribeAllocationStore } from "../../data/subjectTeacherAllocationStore.js";
import { subscribeClassTeacherStore } from "../../data/classTeacherStore.js";
import { getSubjectById, subscribeSubjectStore } from "../../data/subjectManagementStore.js";
import { getTeacherTimetable, subscribeTimetableStore } from "../../data/timetableStore.js";

const DAY_ORDER = {
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
  Sunday: 7,
};

const SUBJECT_PALETTES = {
  "sub-eng": { bg: "#EFF6FF", color: "#1D4ED8", border: "#BFDBFE" },
  "sub-math": { bg: "#EEF2FF", color: "#4338CA", border: "#C7D2FE" },
  "sub-sci": { bg: "#ECFDF5", color: "#047857", border: "#A7F3D0" },
  "sub-hin": { bg: "#FFF7ED", color: "#C2410C", border: "#FED7AA" },
  "sub-evs": { bg: "#F0FDF4", color: "#15803D", border: "#BBF7D0" },
  "sub-comp": { bg: "#F3E8FF", color: "#6D28D9", border: "#DDD6FE" },
  "sub-sst": { bg: "#FEF3C7", color: "#B45309", border: "#FDE68A" },
};

function getSubjectPalette(subjectId) {
  return SUBJECT_PALETTES[subjectId] || { bg: "#F1F5F9", color: "#334155", border: "#CBD5E1" };
}

function sanitizeCell(value) {
  const str = String(value ?? "");
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
}

function formatTime(hhmm) {
  if (!hhmm) return "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function computeSchedulingMeta(required, scheduled) {
  const req = Number(required) || 0;
  const sch = Number(scheduled) || 0;
  if (req <= 0) {
    return {
      percent: sch > 0 ? 100 : 0,
      barWidth: sch > 0 ? 100 : 0,
      remaining: 0,
      label: sch > 0 ? `${sch} scheduled` : "No target",
      overAllocated: false,
      barColor: sch > 0 ? "#2563EB" : "#CBD5E1",
    };
  }
  const rawPct = Math.round((sch / req) * 100);
  const overAllocated = sch > req;
  return {
    percent: rawPct,
    barWidth: Math.min(100, rawPct),
    remaining: Math.max(0, req - sch),
    label: `${sch} / ${req}`,
    overAllocated,
    barColor: overAllocated ? "#C2410C" : rawPct >= 100 ? "#16A34A" : "#2563EB",
  };
}

function responsibilityTone(resp) {
  if (resp === "Both") return "purple";
  if (resp === "Class Teacher") return "indigo";
  return "blue";
}

export default function TeacherAssignedClassesPage({ teacher, accessContext = null }) {
  const navigate = useNavigate();
  const [storeVersion, setStoreVersion] = useState(0);
  const [viewMode, setViewMode] = useState("list");
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(
    accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId
  );
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [drawerRowId, setDrawerRowId] = useState(null);
  const [drawerTab, setDrawerTab] = useState("details");
  const [toast, setToast] = useState("");

  // Subscribe to shared stores so Admin-side changes reflect live.
  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubAlloc = subscribeAllocationStore(bump);
    const unsubCt = subscribeClassTeacherStore(bump);
    const unsubSubject = subscribeSubjectStore(bump);
    const unsubTt = subscribeTimetableStore(bump);
    return () => {
      unsubAlloc();
      unsubCt();
      unsubSubject();
      unsubTt();
    };
  }, []);

  const baseScope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: yearFilter || DEFAULT_TEACHER_SCOPE.academicYearId,
    }),
    [
      accessContext?.schoolId,
      accessContext?.branchId,
      teacher?.schoolId,
      teacher?.branchId,
      yearFilter,
    ]
  );

  // Always resolve fresh scoped access context for the active year & teacher.
  const context = useMemo(() => {
    void storeVersion;
    const tid = teacher?.teacherId || accessContext?.teacherId || "";
    if (!tid) return null;
    return getTeacherAccessContext(tid, baseScope);
  }, [teacher?.teacherId, accessContext?.teacherId, baseScope, storeVersion]);

  const authorizedYears = useMemo(() => {
    const activeId = accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId;
    const yearObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === activeId);
    return yearObj
      ? [{ value: yearObj.id, label: `${yearObj.name}${yearObj.isActive ? " · Active" : ""}` }]
      : [{ value: activeId, label: activeId }];
  }, [accessContext?.academicYearId, teacher?.academicYearId]);

  const branchName = useMemo(
    () => MOCK_BRANCHES.find((b) => b.id === baseScope.branchId)?.name || baseScope.branchId,
    [baseScope.branchId]
  );

  const yearName = useMemo(
    () => MOCK_ACADEMIC_YEARS.find((y) => y.id === baseScope.academicYearId)?.name || baseScope.academicYearId,
    [baseScope.academicYearId]
  );

  // Build normalized rows strictly from authorized allocations + connected stores.
  const allRows = useMemo(() => {
    void storeVersion;
    if (!context?.operationalAllowed) return [];

    const activeStudents = getAccessibleStudents(context);
    const studentsByClassSec = new Map();
    activeStudents.forEach((stu) => {
      const key = `${stu.className}::${stu.section}`;
      if (!studentsByClassSec.has(key)) studentsByClassSec.set(key, []);
      studentsByClassSec.get(key).push(stu);
    });

    const classTeacherKeys = new Set(
      (context.classTeacherResponsibilities || []).map((r) => `${r.className}::${r.sectionName}`)
    );

    const timetableEntries = getTeacherTimetable(context.teacherId, baseScope);

    return context.allocations
      .map((alloc) => {
        const subject = getSubjectById(alloc.subjectId);
        const classSecKey = `${alloc.className}::${alloc.sectionName}`;
        const students = studentsByClassSec.get(classSecKey) || [];
        const isClassTeacher = classTeacherKeys.has(classSecKey);
        const responsibility = isClassTeacher ? "Both" : "Subject Teacher";

        const schedule = timetableEntries
          .filter(
            (e) =>
              e.className === alloc.className &&
              e.sectionName === alloc.sectionName &&
              e.subjectId === alloc.subjectId
          )
          .sort((a, b) => {
            const dDiff = (DAY_ORDER[a.day] || 99) - (DAY_ORDER[b.day] || 99);
            if (dDiff !== 0) return dDiff;
            return String(a.startTime || "").localeCompare(String(b.startTime || ""));
          });

        const requiredPeriods = Number(alloc.periodsPerWeek) || 0;
        const scheduledPeriods = schedule.length;
        const status = alloc.status === "Active" ? "Active" : "Inactive";

        return {
          id: alloc.id,
          className: alloc.className,
          sectionName: alloc.sectionName,
          classSectionLabel: `${alloc.className} - ${alloc.sectionName}`,
          subjectId: alloc.subjectId,
          subjectName: subject?.name || alloc.subjectName || alloc.subjectId,
          subjectCode: subject?.code || "—",
          subjectType: subject?.type || "",
          totalStudents: students.length,
          students,
          requiredPeriods,
          scheduledPeriods,
          schedule,
          responsibility,
          status,
          academicYearId: alloc.academicYearId,
          branchId: alloc.branchId,
        };
      })
      .sort((a, b) => {
        const c = a.className.localeCompare(b.className, undefined, { numeric: true });
        if (c !== 0) return c;
        const s = a.sectionName.localeCompare(b.sectionName);
        if (s !== 0) return s;
        return a.subjectName.localeCompare(b.subjectName);
      });
  }, [context, baseScope, storeVersion]);

  // Dependent filter options strictly derived from authorized rows.
  const classOptions = useMemo(() => {
    const names = [...new Set(allRows.map((r) => r.className))];
    return [{ value: "ALL", label: "All Classes" }, ...names.map((c) => ({ value: c, label: c }))];
  }, [allRows]);

  const sectionOptions = useMemo(() => {
    const source = classFilter === "ALL" ? allRows : allRows.filter((r) => r.className === classFilter);
    const names = [...new Set(source.map((r) => r.sectionName))].sort();
    return [{ value: "ALL", label: "All Sections" }, ...names.map((s) => ({ value: s, label: `Section ${s}` }))];
  }, [allRows, classFilter]);

  const subjectOptions = useMemo(() => {
    const source = allRows.filter(
      (r) =>
        (classFilter === "ALL" || r.className === classFilter) &&
        (sectionFilter === "ALL" || r.sectionName === sectionFilter)
    );
    const unique = new Map();
    source.forEach((r) => {
      if (!unique.has(r.subjectId)) {
        unique.set(r.subjectId, `${r.subjectName} (${r.subjectCode})`);
      }
    });
    return [
      { value: "ALL", label: "All Subjects" },
      ...[...unique.entries()].map(([value, label]) => ({ value, label })),
    ];
  }, [allRows, classFilter, sectionFilter]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((r) => {
      if (classFilter !== "ALL" && r.className !== classFilter) return false;
      if (sectionFilter !== "ALL" && r.sectionName !== sectionFilter) return false;
      if (subjectFilter !== "ALL" && r.subjectId !== subjectFilter) return false;
      if (q) {
        const hay = `${r.className} ${r.sectionName} ${r.classSectionLabel} ${r.subjectName} ${r.subjectCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRows, classFilter, sectionFilter, subjectFilter, search]);

  // Dynamic KPI summary cards from authorized records (no duplicate student counts).
  const kpis = useMemo(() => {
    const activeRows = filteredRows.filter((r) => r.status === "Active");
    const uniqueClassSecs = new Set(activeRows.map((r) => `${r.className}::${r.sectionName}`));
    const uniqueSubjects = new Set(activeRows.map((r) => r.subjectId));
    const uniqueStudents = new Set();
    activeRows.forEach((r) => {
      r.students.forEach((s) => uniqueStudents.add(String(s.id)));
    });
    const weeklyPeriods = activeRows.reduce((sum, r) => sum + r.requiredPeriods, 0);
    return {
      assignedClasses: uniqueClassSecs.size,
      assignedSubjects: uniqueSubjects.size,
      totalStudents: uniqueStudents.size,
      weeklyPeriods,
    };
  }, [filteredRows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const drawerRow = useMemo(
    () => allRows.find((r) => r.id === drawerRowId) || null,
    [allRows, drawerRowId]
  );

  const openDrawer = (row, tab = "details") => {
    setDrawerRowId(row.id);
    setDrawerTab(tab);
  };

  const resetFilters = () => {
    setSearch("");
    setYearFilter(accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId);
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setSubjectFilter("ALL");
    setPage(1);
  };

  const handleClassChange = (value) => {
    const nextClass = value || "ALL";
    setClassFilter(nextClass);
    setSectionFilter("ALL");
    setSubjectFilter("ALL");
    setPage(1);
  };

  const handleSectionChange = (value) => {
    setSectionFilter(value || "ALL");
    setSubjectFilter("ALL");
    setPage(1);
  };

  const handleExportExcel = () => {
    if (!filteredRows.length) {
      setToast("No assigned classes available to export.");
      return;
    }
    const rows = filteredRows.map((r, idx) => ({
      "Sr. No.": idx + 1,
      "Class & Section": sanitizeCell(r.classSectionLabel),
      Subject: sanitizeCell(r.subjectName),
      "Subject Code": sanitizeCell(r.subjectCode),
      "Total Students": r.totalStudents,
      "Required Periods/Week": r.requiredPeriods,
      "Scheduled Periods/Week": r.scheduledPeriods,
      "Teacher Responsibility": sanitizeCell(r.responsibility),
      Status: sanitizeCell(r.status),
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Assigned Classes");
    XLSX.writeFile(wb, `Assigned_Classes_${yearName.replace(/[^a-zA-Z0-9-]/g, "_")}.xlsx`);
    setToast(`Exported ${filteredRows.length} record${filteredRows.length === 1 ? "" : "s"} to Excel.`);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!context?.operationalAllowed) {
    return (
      <div className="tac-page">
        <div className="tac-denied-card">
          <div className="tac-denied-icon">
            <ShieldAlert size={22} />
          </div>
          <div>
            <h1>Assigned Classes unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to view assigned classes."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const drawerStudentCounts = drawerRow
    ? drawerRow.students.reduce(
        (acc, s) => {
          const g = String(s.gender || "").trim().toLowerCase();
          if (g === "male" || g === "boy") acc.boys += 1;
          else if (g === "female" || g === "girl") acc.girls += 1;
          else acc.other += 1;
          return acc;
        },
        { boys: 0, girls: 0, other: 0 }
      )
    : { boys: 0, girls: 0, other: 0 };

  const drawerSchedMeta = drawerRow
    ? computeSchedulingMeta(drawerRow.requiredPeriods, drawerRow.scheduledPeriods)
    : null;

  return (
    <div className="tac-page">
      {/* Page Header */}
      <div className="tac-header">
        <div>
          <h1>Assigned Classes</h1>
          <p>View your assigned classes, subjects and weekly teaching schedule.</p>
        </div>
        <div className="tac-header-actions tac-no-print">
          <Button variant="secondary" onClick={handlePrint} disabled={!filteredRows.length}>
            <Printer size={15} /> Print
          </Button>
          <Button variant="secondary" onClick={handleExportExcel} disabled={!filteredRows.length}>
            <Download size={15} /> Export Excel
          </Button>
        </div>
      </div>

      {/* Summary Cards (Vehicle Management style) */}
      <div className="tac-kpi-grid">
        {[
          { label: "Assigned Classes", value: kpis.assignedClasses, icon: GraduationCap, bg: "#EFF6FF", color: "#1D4ED8" },
          { label: "Assigned Subjects", value: kpis.assignedSubjects, icon: BookOpen, bg: "#ECFDF5", color: "#047857" },
          { label: "Total Students", value: kpis.totalStudents, icon: Users, bg: "#F3E8FF", color: "#6D28D9" },
          { label: "Weekly Periods", value: kpis.weeklyPeriods, icon: CalendarClock, bg: "#FFF7ED", color: "#C2410C" },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <div key={label} className="tac-kpi-card">
            <div>
              <div className="tac-kpi-label">{label}</div>
              <div className="tac-kpi-value">{value}</div>
            </div>
            <div className="tac-kpi-icon" style={{ background: bg, color }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Filter Container */}
      <div className="tac-filter-card tac-no-print">
        <div className="tac-filter-grid">
          <div className="tac-filter-search">
            <label htmlFor="tac-search">Search Class or Subject</label>
            <div className="tac-search-wrap">
              <Search size={14} className="tac-search-icon" />
              <Input
                id="tac-search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by class, section or subject..."
                style={{ paddingLeft: 32 }}
              />
            </div>
          </div>
          <div>
            <label>Academic Year</label>
            <SearchableSelect
              ariaLabel="Academic Year"
              options={authorizedYears}
              value={yearFilter}
              onChange={(v) => {
                setYearFilter(v || authorizedYears[0]?.value || "");
                setPage(1);
              }}
              placeholder="Academic Year"
            />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect
              ariaLabel="Class"
              options={classOptions}
              value={classFilter}
              onChange={handleClassChange}
              placeholder="All Classes"
            />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect
              ariaLabel="Section"
              options={sectionOptions}
              value={sectionFilter}
              onChange={handleSectionChange}
              placeholder="All Sections"
            />
          </div>
          <div>
            <label>Subject</label>
            <SearchableSelect
              ariaLabel="Subject"
              options={subjectOptions}
              value={subjectFilter}
              onChange={(v) => {
                setSubjectFilter(v || "ALL");
                setPage(1);
              }}
              placeholder="All Subjects"
            />
          </div>
          <Button variant="secondary" onClick={resetFilters} style={{ height: 38, whiteSpace: "nowrap" }}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="tac-content-card">
        <div className="tac-content-head">
          <div className="tac-content-title">
            <strong>My Assigned Classes</strong>
            <span className="tac-count-text">Matching records: {filteredRows.length}</span>
          </div>
          <div className="tac-view-toggle tac-no-print" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === "list" ? "active" : ""}
              onClick={() => setViewMode("list")}
            >
              <List size={14} /> List View
            </button>
            <button
              type="button"
              className={viewMode === "card" ? "active" : ""}
              onClick={() => setViewMode("card")}
            >
              <LayoutGrid size={14} /> Card View
            </button>
          </div>
        </div>

        {/* Empty States */}
        {allRows.length === 0 ? (
          <div className="tac-empty-state">
            <div className="tac-empty-icon">
              <GraduationCap size={22} />
            </div>
            <strong>No classes have been assigned to you yet.</strong>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="tac-empty-state">
            <div className="tac-empty-icon">
              <Search size={20} />
            </div>
            <strong>No assigned classes match your filters.</strong>
          </div>
        ) : viewMode === "list" ? (
          <>
            <div className="tac-table-wrap">
              <table className="tac-table">
                <thead>
                  <tr>
                    <th style={{ width: 64 }}>Sr. No.</th>
                    <th>Class &amp; Section</th>
                    <th>Subject</th>
                    <th>Subject Code</th>
                    <th style={{ textAlign: "right" }}>Total Students</th>
                    <th style={{ textAlign: "right" }}>Required Periods/Week</th>
                    <th style={{ textAlign: "right" }}>Scheduled Periods/Week</th>
                    <th>Teacher Responsibility</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }} className="tac-no-print">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.map((row, index) => {
                    const palette = getSubjectPalette(row.subjectId);
                    const srNo = (safePage - 1) * pageSize + index + 1;
                    return (
                      <tr key={row.id}>
                        <td className="tac-muted">{srNo}</td>
                        <td>
                          <strong className="tac-class-name">{row.classSectionLabel}</strong>
                        </td>
                        <td>
                          <span
                            className="tac-subject-pill"
                            style={{
                              background: palette.bg,
                              color: palette.color,
                              borderColor: palette.border,
                            }}
                          >
                            {row.subjectName}
                          </span>
                        </td>
                        <td className="tac-mono">{row.subjectCode}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>{row.totalStudents}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>{row.requiredPeriods}</td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>
                          {row.scheduledPeriods}
                        </td>
                        <td>
                          <StatusBadge tone={responsibilityTone(row.responsibility)}>
                            {row.responsibility}
                          </StatusBadge>
                        </td>
                        <td>
                          <StatusBadge tone={row.status === "Active" ? "success" : "neutral"}>
                            {row.status}
                          </StatusBadge>
                        </td>
                        <td style={{ textAlign: "right" }} className="tac-no-print">
                          <div className="tac-row-actions">
                            <button
                              type="button"
                              className="tac-icon-btn"
                              title="View Details"
                              aria-label={`View details for ${row.classSectionLabel} ${row.subjectName}`}
                              onClick={() => openDrawer(row, "details")}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              type="button"
                              className="tac-icon-btn"
                              title="View Students"
                              aria-label={`View students for ${row.classSectionLabel}`}
                              onClick={() => openDrawer(row, "students")}
                            >
                              <Users size={14} />
                            </button>
                            <button
                              type="button"
                              className="tac-icon-btn"
                              title="View Timetable"
                              aria-label={`View timetable for ${row.classSectionLabel} ${row.subjectName}`}
                              onClick={() => openDrawer(row, "timetable")}
                            >
                              <CalendarDays size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="tac-pagination-wrap tac-no-print">
              <div className="tac-page-size">
                <span>Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  {[5, 10, 25].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={filteredRows.length}
                onPageChange={setPage}
              />
            </div>
          </>
        ) : (
          <div className="tac-card-grid">
            {pagedRows.map((row) => {
              const palette = getSubjectPalette(row.subjectId);
              const meta = computeSchedulingMeta(row.requiredPeriods, row.scheduledPeriods);
              return (
                <article key={row.id} className="tac-class-card">
                  <div className="tac-card-top">
                    <div>
                      <h3>{row.classSectionLabel}</h3>
                      <div className="tac-card-subject">
                        <span
                          className="tac-subject-pill"
                          style={{
                            background: palette.bg,
                            color: palette.color,
                            borderColor: palette.border,
                          }}
                        >
                          {row.subjectName} ({row.subjectCode})
                        </span>
                      </div>
                    </div>
                    <StatusBadge tone={row.status === "Active" ? "success" : "neutral"}>
                      {row.status}
                    </StatusBadge>
                  </div>

                  <div className="tac-card-role">
                    <StatusBadge tone={responsibilityTone(row.responsibility)}>
                      {row.responsibility}
                    </StatusBadge>
                  </div>

                  <div className="tac-card-stats">
                    <div>
                      <span>Students</span>
                      <strong>{row.totalStudents}</strong>
                    </div>
                    <div>
                      <span>Required</span>
                      <strong>{row.requiredPeriods}</strong>
                    </div>
                    <div>
                      <span>Scheduled</span>
                      <strong>{row.scheduledPeriods}</strong>
                    </div>
                  </div>

                  <div className="tac-card-progress">
                    <div className="tac-progress-head">
                      <span>Weekly Scheduling</span>
                      <strong>{meta.label}</strong>
                    </div>
                    <div className="tac-progress-track">
                      <span
                        style={{
                          width: `${meta.barWidth}%`,
                          background: meta.barColor,
                        }}
                      />
                    </div>
                  </div>

                  <div className="tac-card-actions tac-no-print">
                    <Button size="sm" variant="secondary" onClick={() => openDrawer(row, "details")}>
                      <Eye size={13} /> Details
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => openDrawer(row, "students")}>
                      <Users size={13} /> Students
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => openDrawer(row, "timetable")}>
                      <CalendarDays size={13} /> Timetable
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right-Side View Details Drawer */}
      <SideDrawer
        open={Boolean(drawerRow)}
        onClose={() => setDrawerRowId(null)}
        title={drawerRow ? `${drawerRow.classSectionLabel} · ${drawerRow.subjectName}` : "Class Details"}
        subtitle={drawerRow ? `Subject Code: ${drawerRow.subjectCode} · ${yearName}` : ""}
        width={540}
        footer={
          drawerRow ? (
            <div className="tac-drawer-footer">
              <Button variant="secondary" onClick={() => setDrawerRowId(null)}>
                Close
              </Button>
              <div style={{ display: "flex", gap: 8 }}>
                <Button
                  variant={drawerTab === "students" ? "primary" : "secondary"}
                  onClick={() => setDrawerTab("students")}
                >
                  <Users size={14} /> View Students
                </Button>
                <Button
                  variant={drawerTab === "timetable" ? "primary" : "secondary"}
                  onClick={() =>
                    navigate(
                      `/teacher-portal/class-timetable?${new URLSearchParams({
                        class: drawerRow.className,
                        section: drawerRow.sectionName,
                      }).toString()}`
                    )
                  }
                >
                  <CalendarDays size={14} /> View Timetable
                </Button>
              </div>
            </div>
          ) : null
        }
      >
        {drawerRow && (
          <div className="tac-drawer-body">
            {/* Drawer Tabs */}
            <div className="tac-drawer-tabs" role="tablist">
              {[
                { id: "details", label: "Overview" },
                { id: "students", label: `Students (${drawerRow.totalStudents})` },
                { id: "timetable", label: `Timetable (${drawerRow.scheduledPeriods})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={drawerTab === tab.id}
                  className={drawerTab === tab.id ? "active" : ""}
                  onClick={() => setDrawerTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {drawerTab === "details" && (
              <>
                <section className="tac-drawer-section">
                  <h3>Class Information</h3>
                  <div className="tac-info-grid">
                    <div><span>Academic Year</span><strong>{yearName}</strong></div>
                    <div><span>Branch</span><strong>{branchName}</strong></div>
                    <div><span>Class</span><strong>{drawerRow.className}</strong></div>
                    <div><span>Section</span><strong>{drawerRow.sectionName}</strong></div>
                    <div><span>Subject</span><strong>{drawerRow.subjectName}</strong></div>
                    <div><span>Subject Code</span><strong>{drawerRow.subjectCode}</strong></div>
                    <div><span>Teacher Responsibility</span><strong>{drawerRow.responsibility}</strong></div>
                    <div>
                      <span>Allocation Status</span>
                      <div style={{ marginTop: 3 }}>
                        <StatusBadge tone={drawerRow.status === "Active" ? "success" : "neutral"}>
                          {drawerRow.status}
                        </StatusBadge>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="tac-drawer-section">
                  <h3>Student Summary</h3>
                  <div className="tac-student-summary">
                    <div><span>Total Active</span><strong>{drawerRow.totalStudents}</strong></div>
                    <div><span>Boys</span><strong>{drawerStudentCounts.boys}</strong></div>
                    <div><span>Girls</span><strong>{drawerStudentCounts.girls}</strong></div>
                    <div><span>Other / Unspecified</span><strong>{drawerStudentCounts.other}</strong></div>
                  </div>
                </section>

                <section className="tac-drawer-section">
                  <h3>Weekly Teaching Allocation</h3>
                  <div className="tac-student-summary">
                    <div><span>Required Periods</span><strong>{drawerRow.requiredPeriods}</strong></div>
                    <div><span>Scheduled Periods</span><strong>{drawerRow.scheduledPeriods}</strong></div>
                    <div><span>Remaining Periods</span><strong>{drawerSchedMeta.remaining}</strong></div>
                    <div>
                      <span>Completion</span>
                      <strong>
                        {drawerRow.requiredPeriods > 0 ? `${drawerSchedMeta.percent}%` : "No target"}
                      </strong>
                    </div>
                  </div>
                  <div className="tac-progress-track" style={{ marginTop: 10 }}>
                    <span
                      style={{
                        width: `${drawerSchedMeta.barWidth}%`,
                        background: drawerSchedMeta.barColor,
                      }}
                    />
                  </div>
                  {drawerSchedMeta.overAllocated && (
                    <p className="tac-over-note">
                      Scheduled periods exceed required weekly periods by {drawerRow.scheduledPeriods - drawerRow.requiredPeriods}.
                    </p>
                  )}
                </section>

                <section className="tac-drawer-section">
                  <h3>Weekly Teaching Schedule</h3>
                  {drawerRow.schedule.length === 0 ? (
                    <div className="tac-drawer-empty">
                      <CalendarDays size={16} />
                      <span>No published timetable available.</span>
                    </div>
                  ) : (
                    <div className="tac-drawer-table-wrap">
                      <table className="tac-drawer-table">
                        <thead>
                          <tr>
                            <th>Day</th>
                            <th>Period</th>
                            <th>Start Time</th>
                            <th>End Time</th>
                            <th>Subject</th>
                          </tr>
                        </thead>
                        <tbody>
                          {drawerRow.schedule.map((slot) => (
                            <tr key={slot.id}>
                              <td><strong>{slot.day}</strong></td>
                              <td>{slot.periodName || slot.periodId}</td>
                              <td>{formatTime(slot.startTime)}</td>
                              <td>{formatTime(slot.endTime)}</td>
                              <td>{drawerRow.subjectName}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}

            {drawerTab === "students" && (
              <section className="tac-drawer-section">
                <h3>Authorized Students — {drawerRow.classSectionLabel}</h3>
                <div className="tac-student-summary" style={{ marginBottom: 12 }}>
                  <div><span>Total Active</span><strong>{drawerRow.totalStudents}</strong></div>
                  <div><span>Boys</span><strong>{drawerStudentCounts.boys}</strong></div>
                  <div><span>Girls</span><strong>{drawerStudentCounts.girls}</strong></div>
                  <div><span>Other</span><strong>{drawerStudentCounts.other}</strong></div>
                </div>
                {drawerRow.students.length === 0 ? (
                  <div className="tac-drawer-empty">
                    <Users size={16} />
                    <span>No students available for this class.</span>
                  </div>
                ) : (
                  <div className="tac-drawer-table-wrap">
                    <table className="tac-drawer-table">
                      <thead>
                        <tr>
                          <th>Roll No.</th>
                          <th>Admission No.</th>
                          <th>Student Name</th>
                          <th>Gender</th>
                        </tr>
                      </thead>
                      <tbody>
                        {drawerRow.students.map((stu) => (
                          <tr key={stu.id}>
                            <td>{stu.rollNo || "—"}</td>
                            <td className="tac-mono">{stu.admissionNo || "—"}</td>
                            <td><strong>{stu.name}</strong></td>
                            <td>{stu.gender || "Unspecified"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {drawerTab === "timetable" && (
              <section className="tac-drawer-section">
                <h3>Weekly Teaching Schedule — {drawerRow.subjectName}</h3>
                {drawerRow.schedule.length === 0 ? (
                  <div className="tac-drawer-empty">
                    <CalendarDays size={16} />
                    <span>No published timetable available.</span>
                  </div>
                ) : (
                  <div className="tac-drawer-table-wrap">
                    <table className="tac-drawer-table">
                      <thead>
                        <tr>
                          <th>Day</th>
                          <th>Period</th>
                          <th>Start Time</th>
                          <th>End Time</th>
                          <th>Subject</th>
                        </tr>
                      </thead>
                      <tbody>
                        {drawerRow.schedule.map((slot) => (
                          <tr key={slot.id}>
                            <td><strong>{slot.day}</strong></td>
                            <td>{slot.periodName || slot.periodId}</td>
                            <td>{formatTime(slot.startTime)}</td>
                            <td>{formatTime(slot.endTime)}</td>
                            <td>{drawerRow.subjectName}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </SideDrawer>

      {toast && <ToastNotification message={toast} onClose={() => setToast("")} />}
      <style>{styles}</style>
    </div>
  );
}

const styles = `
.tac-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:24px;color:var(--text-primary)}
.tac-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.tac-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.tac-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}
.tac-header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.tac-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tac-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tac-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tac-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.tac-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.tac-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.tac-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.tac-filter-grid{display:grid;grid-template-columns:minmax(220px,1.6fr) repeat(4,minmax(130px,1fr)) auto;gap:10px;align-items:end}
.tac-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}
.tac-search-wrap{position:relative}
.tac-search-icon{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#94A3B8;pointer-events:none}

.tac-content-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.tac-content-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.tac-content-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.tac-content-title strong{font-size:14.5px;color:var(--heading)}
.tac-count-text{font-size:12px;color:var(--text-muted)}

.tac-view-toggle{display:inline-flex;padding:3px;border-radius:9px;background:#F1F5F9;border:1px solid var(--border)}
.tac-view-toggle button{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:7px;border:0;font-size:12.5px;font-weight:600;cursor:pointer;background:transparent;color:#475569}
.tac-view-toggle button.active{background:#fff;color:#1D4ED8;box-shadow:0 1px 2px rgba(15,23,42,.08)}

.tac-table-wrap{overflow-x:auto}
.tac-table{width:100%;border-collapse:collapse;font-size:13px;min-width:920px}
.tac-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.tac-table th{padding:11px 12px;font-size:12px;font-weight:600;white-space:nowrap}
.tac-table td{padding:11px 12px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.tac-table tbody tr:last-child td{border-bottom:0}
.tac-table tbody tr:hover td{background:#F8FAFC}
.tac-class-name{color:var(--heading);font-weight:600}
.tac-muted{color:#64748B}
.tac-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#475569}
.tac-subject-pill{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:12px;font-weight:600;border:1px solid transparent;white-space:nowrap}

.tac-row-actions{display:inline-flex;align-items:center;gap:6px}
.tac-icon-btn{width:30px;height:30px;border-radius:7px;border:1px solid var(--border);background:#fff;color:#1D4ED8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-color .15s ease,background .15s ease}
.tac-icon-btn:hover{border-color:#93C5FD;background:#EFF6FF}

.tac-pagination-wrap{padding:10px 16px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
.tac-page-size{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#64748B}
.tac-page-size select{height:32px;border-radius:7px;border:1px solid var(--border);padding:0 8px;font-size:12.5px;color:var(--heading);background:#fff}

.tac-card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px;padding:16px}
.tac-class-card{border:1px solid var(--border);border-radius:12px;padding:14px 16px;background:#fff;display:flex;flex-direction:column;gap:12px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tac-class-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tac-card-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.tac-card-top h3{margin:0;font-size:15.5px;font-weight:700;color:var(--heading)}
.tac-card-subject{margin-top:6px}
.tac-card-role{display:flex}
.tac-card-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:#F8FAFC;border:1px solid var(--border);border-radius:9px;padding:9px 10px}
.tac-card-stats span{display:block;font-size:11px;color:#64748B}
.tac-card-stats strong{display:block;font-size:14.5px;font-weight:700;color:var(--heading);margin-top:2px}
.tac-card-progress{display:flex;flex-direction:column;gap:6px}
.tac-progress-head{display:flex;justify-content:space-between;font-size:12px;color:#475569}
.tac-progress-head strong{color:var(--heading)}
.tac-progress-track{height:7px;background:#E2E8F0;border-radius:99px;overflow:hidden}
.tac-progress-track span{display:block;height:100%;border-radius:inherit}
.tac-card-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:auto}
.tac-card-actions button{justify-content:center;padding-inline:6px;font-size:12px}

.tac-empty-state{padding:44px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center}
.tac-empty-icon{width:46px;height:46px;border-radius:12px;background:#EFF6FF;color:#1D4ED8;display:flex;align-items:center;justify-content:center}
.tac-empty-state strong{font-size:14px;color:var(--heading);font-weight:600}

.tac-denied-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tac-denied-icon{width:44px;height:44px;border-radius:10px;background:#FEE2E2;color:#B91C1C;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tac-denied-card h1{margin:0;font-size:19px;color:var(--heading)}
.tac-denied-card p{margin:4px 0 0;font-size:13px;color:#475569}

.tac-drawer-body{display:flex;flex-direction:column;gap:16px}
.tac-drawer-tabs{display:flex;gap:16px;border-bottom:1px solid var(--border)}
.tac-drawer-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 9px;margin-bottom:-1px;font-size:13px;font-weight:600;color:#64748B;cursor:pointer}
.tac-drawer-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}
.tac-drawer-section{background:#fff;border:1px solid var(--border);border-radius:10px;padding:14px}
.tac-drawer-section h3{margin:0 0 12px;font-size:13.5px;font-weight:700;color:var(--heading)}
.tac-info-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tac-info-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:9px 11px}
.tac-info-grid span{display:block;font-size:11px;color:#64748B}
.tac-info-grid strong{display:block;font-size:13px;color:var(--heading);margin-top:2px}
.tac-student-summary{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.tac-student-summary>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:9px 10px;text-align:center}
.tac-student-summary span{display:block;font-size:11px;color:#64748B}
.tac-student-summary strong{display:block;font-size:16px;font-weight:700;color:var(--heading);margin-top:2px}
.tac-over-note{margin:8px 0 0;font-size:12px;color:#C2410C;font-weight:500}
.tac-drawer-empty{display:flex;align-items:center;justify-content:center;gap:8px;padding:18px 12px;border:1px dashed var(--border);border-radius:8px;background:#F8FAFC;color:#64748B;font-size:12.5px}
.tac-drawer-table-wrap{overflow-x:auto}
.tac-drawer-table{width:100%;border-collapse:collapse;font-size:12.5px}
.tac-drawer-table th{text-align:left;padding:8px 10px;background:#F8FAFC;border-bottom:1px solid var(--border);color:#475569;font-size:11.5px;font-weight:600;white-space:nowrap}
.tac-drawer-table td{padding:9px 10px;border-bottom:1px solid var(--border);color:#334155}
.tac-drawer-table tbody tr:last-child td{border-bottom:0}
.tac-drawer-footer{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;width:100%}

@media(max-width:1200px){
  .tac-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:960px){
  .tac-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tac-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){
  .tac-header{flex-direction:column;align-items:flex-start}
  .tac-kpi-grid{gap:10px}
  .tac-filter-grid{grid-template-columns:1fr}
  .tac-student-summary{grid-template-columns:repeat(2,1fr)}
  .tac-info-grid{grid-template-columns:1fr}
  .tac-card-actions{grid-template-columns:1fr}
}
@media(max-width:390px){
  .tac-kpi-grid{grid-template-columns:1fr}
}
@media print{
  .tac-no-print{display:none!important}
  .tac-content-card,.tac-kpi-card{box-shadow:none;border-color:#CBD5E1}
}
`;
