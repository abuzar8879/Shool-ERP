import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Download,
  Eye,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS } from "../../data/mockDemoData.js";
import { subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { subscribeAllocationStore } from "../../data/subjectTeacherAllocationStore.js";
import { subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import { subscribeAssignmentStore } from "../../data/assignmentStore.js";
import { subscribeQuizStore } from "../../data/quizStore.js";
import { subscribeLearningContentStore } from "../../data/learningContentStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import { getTeacherDirectoryStudents } from "../../data/teacherStudentDirectoryService.js";
import {
  computeClassProgressSummary,
  computeProgressTrends,
  computeStudentProgressMetrics,
} from "../../data/teacherStudentProgressService.js";

function pctLabel(value) {
  return typeof value === "number" && Number.isFinite(value) ? `${value}%` : "—";
}

function sanitizeCell(value) {
  const str = String(value ?? "");
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
}

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso).slice(0, 10);
  }
}

function statusTone(status) {
  const s = String(status || "").toLowerCase();
  if (s === "present" || s === "completed" || s === "evaluated" || s === "submitted" || s === "pass") return "success";
  if (s === "absent" || s === "fail" || s === "overdue") return "red";
  if (s === "late" || s === "half day" || s === "in progress" || s === "pending evaluation") return "amber";
  if (s === "on leave") return "purple";
  return "neutral";
}

function StudentAvatar({ student, size = 32 }) {
  if (student?.photoUrl) {
    return <img src={student.photoUrl} alt={student.name} className="tsp-avatar-img" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="tsp-avatar"
      style={{
        width: size,
        height: size,
        background: student?.avatarBg || "#DBEAFE",
        color: student?.avatarColor || "#1D4ED8",
        fontSize: Math.max(11, Math.round(size * 0.36)),
      }}
    >
      {student?.initials || "?"}
    </span>
  );
}

function ProgressCell({ value, color = "#2563EB" }) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return <span className="tsp-muted">—</span>;
  }
  return (
    <div className="tsp-prog-cell">
      <div className="tsp-prog-track">
        <span style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
      </div>
      <strong>{value}%</strong>
    </div>
  );
}

export default function TeacherStudentProgressPage({ teacher, accessContext = null }) {
  const location = useLocation();
  const [storeVersion, setStoreVersion] = useState(0);
  const [activeTab, setActiveTab] = useState("overview"); // overview | individual
  const [detailTab, setDetailTab] = useState("attendance"); // attendance | assignments | quizzes | learning

  const [yearFilter, setYearFilter] = useState(
    accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId
  );
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [appliedFilters, setAppliedFilters] = useState(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name"); // name | attendance | quiz
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeStudentStore(bump),
      subscribeAllocationStore(bump),
      subscribeAttendanceStore(bump),
      subscribeAssignmentStore(bump),
      subscribeQuizStore(bump),
      subscribeLearningContentStore(bump),
    ];
    return () => unsubs.forEach((fn) => fn && fn());
  }, []);

  const baseScope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: yearFilter || DEFAULT_TEACHER_SCOPE.academicYearId,
    }),
    [accessContext?.schoolId, accessContext?.branchId, teacher?.schoolId, teacher?.branchId, yearFilter]
  );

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

  const yearName = useMemo(
    () => MOCK_ACADEMIC_YEARS.find((y) => y.id === baseScope.academicYearId)?.name || baseScope.academicYearId,
    [baseScope.academicYearId]
  );

  const allocations = context?.operationalAllowed ? context.allocations || [] : [];

  const classOptions = useMemo(() => {
    const names = [...new Set(allocations.map((a) => a.className))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
    return names.map((c) => ({ value: c, label: c }));
  }, [allocations]);

  const sectionOptions = useMemo(() => {
    const names = [
      ...new Set(allocations.filter((a) => a.className === classFilter).map((a) => a.sectionName)),
    ].sort();
    return names.map((s) => ({ value: s, label: `Section ${s}` }));
  }, [allocations, classFilter]);

  const subjectOptions = useMemo(() => {
    const ids = [
      ...new Set(
        allocations
          .filter((a) => a.className === classFilter && a.sectionName === sectionFilter)
          .map((a) => a.subjectId)
      ),
    ];
    return ids.map((id) => ({
      value: id,
      label: getSubjectById(id)?.name || id,
    }));
  }, [allocations, classFilter, sectionFilter]);

  const allAuthorizedStudents = useMemo(() => {
    void storeVersion;
    return getTeacherDirectoryStudents(context, { yearName });
  }, [context, yearName, storeVersion]);

  // Initialize default selection or validated URL query params from Student Directory
  useEffect(() => {
    if (!context?.operationalAllowed || !allocations.length) return;
    const params = new URLSearchParams(location.search);
    const reqStudent = params.get("student") || "";
    const reqClass = params.get("class") || "";
    const reqSection = params.get("section") || "";
    const reqSubject = params.get("subject") || "";

    if (reqStudent) {
      const stu = allAuthorizedStudents.find((s) => s.id === reqStudent);
      if (stu) {
        const matchAlloc = allocations.find(
          (a) =>
            a.className === stu.className &&
            a.sectionName === stu.section &&
            (!reqSubject || a.subjectId === reqSubject)
        );
        if (matchAlloc) {
          setClassFilter(matchAlloc.className);
          setSectionFilter(matchAlloc.sectionName);
          setSubjectFilter(matchAlloc.subjectId);
          setSelectedStudentId(stu.id);
          setAppliedFilters({
            className: matchAlloc.className,
            sectionName: matchAlloc.sectionName,
            subjectId: matchAlloc.subjectId,
            dateFrom: "",
            dateTo: "",
          });
          setActiveTab("individual");
          return;
        }
      }
    }

    if (!appliedFilters) {
      const match =
        allocations.find(
          (a) =>
            (!reqClass || a.className === reqClass) &&
            (!reqSection || a.sectionName === reqSection) &&
            (!reqSubject || a.subjectId === reqSubject)
        ) || allocations[0];
      if (match) {
        setClassFilter(match.className);
        setSectionFilter(match.sectionName);
        setSubjectFilter(match.subjectId);
        setAppliedFilters({
          className: match.className,
          sectionName: match.sectionName,
          subjectId: match.subjectId,
          dateFrom: "",
          dateTo: "",
        });
      }
    }
  }, [context, allocations, allAuthorizedStudents, location.search]);

  const handleClassChange = (val) => {
    setClassFilter(val);
    const nextSec = allocations.find((a) => a.className === val)?.sectionName || "";
    setSectionFilter(nextSec);
    const nextSub = allocations.find((a) => a.className === val && a.sectionName === nextSec)?.subjectId || "";
    setSubjectFilter(nextSub);
  };

  const handleSectionChange = (val) => {
    setSectionFilter(val);
    const nextSub = allocations.find((a) => a.className === classFilter && a.sectionName === val)?.subjectId || "";
    setSubjectFilter(nextSub);
  };

  const applyViewFilters = () => {
    if (!classFilter || !sectionFilter || !subjectFilter) {
      setToast("Select class, section and subject to view progress.");
      return;
    }
    setAppliedFilters({
      className: classFilter,
      sectionName: sectionFilter,
      subjectId: subjectFilter,
      dateFrom,
      dateTo,
    });
    setPage(1);
  };

  const resetFilters = () => {
    const first = allocations[0] || null;
    setYearFilter(accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId);
    setClassFilter(first?.className || "");
    setSectionFilter(first?.sectionName || "");
    setSubjectFilter(first?.subjectId || "");
    setDateFrom("");
    setDateTo("");
    setSearch("");
    setAttentionOnly(false);
    setSortBy("name");
    setPage(1);
    setAppliedFilters(
      first
        ? {
            className: first.className,
            sectionName: first.sectionName,
            subjectId: first.subjectId,
            dateFrom: "",
            dateTo: "",
          }
        : null
    );
  };

  const scopeStudents = useMemo(() => {
    if (!appliedFilters) return [];
    return allAuthorizedStudents.filter(
      (s) => s.className === appliedFilters.className && s.section === appliedFilters.sectionName
    );
  }, [allAuthorizedStudents, appliedFilters]);

  const progressRows = useMemo(() => {
    void storeVersion;
    if (!context?.operationalAllowed || !appliedFilters) return [];
    return scopeStudents.map((stu) =>
      computeStudentProgressMetrics(context, stu, {
        subjectId: appliedFilters.subjectId,
        dateFrom: appliedFilters.dateFrom,
        dateTo: appliedFilters.dateTo,
      })
    );
  }, [context, scopeStudents, appliedFilters, storeVersion]);

  const classSummary = useMemo(() => computeClassProgressSummary(progressRows), [progressRows]);
  const trendData = useMemo(() => computeProgressTrends(progressRows), [progressRows]);

  const overviewChartData = useMemo(
    () => [
      { metric: "Attendance", value: classSummary.avgAttendance ?? 0, available: classSummary.avgAttendance != null },
      { metric: "Assignments", value: classSummary.avgAssignmentCompletion ?? 0, available: classSummary.avgAssignmentCompletion != null },
      { metric: "Quizzes", value: classSummary.avgQuizScore ?? 0, available: classSummary.avgQuizScore != null },
      { metric: "Learning", value: classSummary.avgLearningProgress ?? 0, available: classSummary.avgLearningProgress != null },
    ],
    [classSummary]
  );

  const filteredTableRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = progressRows.filter((row) => {
      if (attentionOnly && row.attentionFlags.length === 0) return false;
      if (q) {
        const hay = `${row.student.name} ${row.student.admissionNo} ${row.student.grNumber} ${row.student.rollNo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === "attendance") return (b.attendance.percentage ?? -1) - (a.attendance.percentage ?? -1);
      if (sortBy === "quiz") return (b.quizzes.averagePercent ?? -1) - (a.quizzes.averagePercent ?? -1);
      return a.student.name.localeCompare(b.student.name);
    });
  }, [progressRows, search, sortBy, attentionOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredTableRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filteredTableRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Individual Student Progress selector list (strictly authorized students)
  const individualStudentOptions = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return scopeStudents
      .filter((s) => {
        if (!q) return true;
        return `${s.name} ${s.admissionNo} ${s.grNumber} ${s.rollNo}`.toLowerCase().includes(q);
      })
      .map((s) => ({
        value: s.id,
        label: `${s.name} (${s.admissionNo} · Roll ${s.rollNo})`,
      }));
  }, [scopeStudents, studentSearch]);

  const activeIndividualStudent = useMemo(() => {
    return (
      scopeStudents.find((s) => s.id === selectedStudentId) ||
      scopeStudents[0] ||
      null
    );
  }, [scopeStudents, selectedStudentId]);

  const individualMetrics = useMemo(() => {
    void storeVersion;
    if (!context?.operationalAllowed || !activeIndividualStudent || !appliedFilters) return null;
    return computeStudentProgressMetrics(context, activeIndividualStudent, {
      subjectId: appliedFilters.subjectId,
      dateFrom: appliedFilters.dateFrom,
      dateTo: appliedFilters.dateTo,
    });
  }, [context, activeIndividualStudent, appliedFilters, storeVersion]);

  const selectedSubjectName = appliedFilters?.subjectId
    ? getSubjectById(appliedFilters.subjectId)?.name || appliedFilters.subjectId
    : "—";

  const handleExportExcel = () => {
    if (!filteredTableRows.length) {
      setToast("No student progress records available to export.");
      return;
    }
    const rows = filteredTableRows.map((r, idx) => ({
      "Sr. No.": idx + 1,
      "Student Name": sanitizeCell(r.student.name),
      "Admission No.": sanitizeCell(r.student.admissionNo),
      "Roll No.": sanitizeCell(r.student.rollNo),
      "Class & Section": sanitizeCell(`${r.student.className} - ${r.student.section}`),
      Subject: sanitizeCell(selectedSubjectName),
      "Attendance %": r.attendance.percentage != null ? r.attendance.percentage : "N/A",
      "Assignments Submitted": `${r.assignments.submitted}/${r.assignments.total}`,
      "Assignment Completion %": r.assignments.completionPercent != null ? r.assignments.completionPercent : "N/A",
      "Average Quiz Score %": r.quizzes.averagePercent != null ? r.quizzes.averagePercent : "N/A",
      "Learning Progress %": r.learning.completionPercent != null ? r.learning.completionPercent : "N/A",
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Student Progress");
    XLSX.writeFile(wb, `Student_Progress_${yearName.replace(/[^a-zA-Z0-9-]/g, "_")}.xlsx`);
    setToast(`Exported ${filteredTableRows.length} student record${filteredTableRows.length === 1 ? "" : "s"}.`);
  };

  if (!context?.operationalAllowed) {
    return (
      <div className="tsp-page">
        <div className="tsp-denied-card">
          <div className="tsp-denied-icon"><ShieldAlert size={22} /></div>
          <div>
            <h1>Student Progress unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to view student progress."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="tsp-page">
      {/* Header */}
      <div className="tsp-header">
        <div>
          <h1>Student Progress</h1>
          <p>Monitor student attendance, academic performance and learning progress.</p>
        </div>
        <div className="tsp-header-actions tsp-no-print">
          <Button variant="secondary" onClick={() => window.print()} disabled={!filteredTableRows.length}>
            <Printer size={15} /> Print
          </Button>
          <Button variant="secondary" onClick={handleExportExcel} disabled={!filteredTableRows.length}>
            <Download size={15} /> Export Excel
          </Button>
        </div>
      </div>

      {/* Main Underline Tabs */}
      <div className="tsp-tabs tsp-no-print" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          className={activeTab === "overview" ? "active" : ""}
          onClick={() => setActiveTab("overview")}
        >
          Class Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "individual"}
          className={activeTab === "individual" ? "active" : ""}
          onClick={() => setActiveTab("individual")}
        >
          Individual Student Progress
        </button>
      </div>

      {/* Scope Filter Bar */}
      <div className="tsp-filter-card tsp-no-print">
        <div className="tsp-filter-grid">
          <div>
            <label>Academic Year</label>
            <SearchableSelect
              ariaLabel="Academic Year"
              options={authorizedYears}
              value={yearFilter}
              onChange={(v) => setYearFilter(v || authorizedYears[0]?.value || "")}
            />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect
              ariaLabel="Class"
              options={classOptions}
              value={classFilter}
              onChange={handleClassChange}
              placeholder="Select class"
            />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect
              ariaLabel="Section"
              options={sectionOptions}
              value={sectionFilter}
              onChange={handleSectionChange}
              placeholder="Select section"
            />
          </div>
          <div>
            <label>Subject</label>
            <SearchableSelect
              ariaLabel="Subject"
              options={subjectOptions}
              value={subjectFilter}
              onChange={setSubjectFilter}
              placeholder="Select subject"
            />
          </div>
          <div>
            <label>Date From</label>
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </div>
          <div>
            <label>Date To</label>
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </div>
          <div className="tsp-filter-btns">
            <Button variant="secondary" onClick={resetFilters} style={{ height: 38 }}>
              <RotateCcw size={14} /> Reset
            </Button>
            <Button onClick={applyViewFilters} style={{ height: 38 }}>
              View Progress
            </Button>
          </div>
        </div>
      </div>

      {!allocations.length ? (
        <div className="tsp-empty-card">
          <div className="tsp-empty-icon"><Users size={22} /></div>
          <strong>No classes have been assigned to you yet.</strong>
        </div>
      ) : activeTab === "overview" ? (
        <>
          {/* Summary Cards */}
          <div className="tsp-kpi-grid">
            {[
              { label: "Total Students", value: classSummary.totalStudents, icon: Users, bg: "#EFF6FF", color: "#1D4ED8" },
              { label: "Average Attendance", value: pctLabel(classSummary.avgAttendance), icon: CalendarCheck, bg: "#ECFDF5", color: "#047857" },
              { label: "Assignment Completion", value: pctLabel(classSummary.avgAssignmentCompletion), icon: ClipboardCheck, bg: "#F3E8FF", color: "#6D28D9" },
              { label: "Average Quiz Score", value: pctLabel(classSummary.avgQuizScore), icon: Award, bg: "#FFF7ED", color: "#C2410C" },
            ].map(({ label, value, icon: Icon, bg, color }) => (
              <div key={label} className="tsp-kpi-card">
                <div>
                  <div className="tsp-kpi-label">{label}</div>
                  <div className="tsp-kpi-value">{value}</div>
                </div>
                <div className="tsp-kpi-icon" style={{ background: bg, color }}>
                  <Icon size={20} />
                </div>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="tsp-charts-row">
            <section className="tsp-card">
              <div className="tsp-card-head">
                <div className="tsp-card-title">
                  <BarChart3 size={16} />
                  <h2>Academic Performance Overview</h2>
                </div>
              </div>
              {overviewChartData.some((d) => d.available) ? (
                <div style={{ width: "100%", height: 240 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overviewChartData} margin={{ top: 10, right: 14, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "#475569" }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748B" }} unit="%" />
                      <Tooltip formatter={(val, _name, item) => (item?.payload?.available ? [`${val}%`, "Score"] : ["Unavailable", "Score"])} />
                      <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="tsp-chart-empty">No performance records available for this selection.</div>
              )}
            </section>

            <section className="tsp-card">
              <div className="tsp-card-head">
                <div className="tsp-card-title">
                  <TrendingUp size={16} />
                  <h2>Student Progress Trends</h2>
                </div>
              </div>
              {trendData.length > 0 ? (
                <div style={{ width: "100%", height: 240 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData} margin={{ top: 10, right: 14, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11.5, fill: "#475569" }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748B" }} unit="%" />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="attendance" name="Attendance %" stroke="#16A34A" strokeWidth={2} connectNulls />
                      <Line type="monotone" dataKey="quizScore" name="Quiz Score %" stroke="#EA580C" strokeWidth={2} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="tsp-chart-empty">No dated historical records available yet.</div>
              )}
            </section>
          </div>

          {/* Student-wise Progress Table */}
          <div className="tsp-table-card">
            <div className="tsp-table-head">
              <div>
                <strong>Student-wise Progress</strong>
                <span className="tsp-count">Matching students: {filteredTableRows.length}</span>
              </div>
              <div className="tsp-table-tools tsp-no-print">
                <div className="tsp-search-wrap">
                  <Search size={14} className="tsp-search-icon" />
                  <Input
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    placeholder="Search student..."
                    style={{ paddingLeft: 32, height: 34, width: 200 }}
                  />
                </div>
                <select
                  className="tsp-select-sm"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort students"
                >
                  <option value="name">Sort: Name</option>
                  <option value="attendance">Sort: Attendance</option>
                  <option value="quiz">Sort: Quiz Score</option>
                </select>
                <button
                  type="button"
                  className={`tsp-chip-btn ${attentionOnly ? "active" : ""}`}
                  onClick={() => { setAttentionOnly((v) => !v); setPage(1); }}
                >
                  <AlertTriangle size={13} /> Needs Attention
                </button>
              </div>
            </div>

            {filteredTableRows.length === 0 ? (
              <div className="tsp-empty-inline">No students match your selected filters.</div>
            ) : (
              <>
                <div className="tsp-table-wrap">
                  <table className="tsp-table">
                    <thead>
                      <tr>
                        <th style={{ width: 60 }}>Sr. No.</th>
                        <th>Student Name</th>
                        <th>Admission No.</th>
                        <th>Roll No.</th>
                        <th>Attendance %</th>
                        <th>Assignments</th>
                        <th>Assignment %</th>
                        <th>Avg. Quiz Score</th>
                        <th>Learning Progress</th>
                        <th style={{ textAlign: "right" }} className="tsp-no-print">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedRows.map((row, idx) => (
                        <tr key={row.student.id}>
                          <td className="tsp-muted">{(safePage - 1) * pageSize + idx + 1}</td>
                          <td>
                            <div className="tsp-student-cell">
                              <StudentAvatar student={row.student} size={30} />
                              <div>
                                <strong>{row.student.name}</strong>
                                {row.attentionFlags.length > 0 && (
                                  <span className="tsp-flag-dot">{row.attentionFlags[0]}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="tsp-mono">{row.student.admissionNo}</td>
                          <td>{row.student.rollNo}</td>
                          <td><ProgressCell value={row.attendance.percentage} color="#16A34A" /></td>
                          <td>{row.assignments.total > 0 ? `${row.assignments.submitted} / ${row.assignments.total}` : "—"}</td>
                          <td><ProgressCell value={row.assignments.completionPercent} color="#7C3AED" /></td>
                          <td><ProgressCell value={row.quizzes.averagePercent} color="#EA580C" /></td>
                          <td><ProgressCell value={row.learning.completionPercent} color="#2563EB" /></td>
                          <td style={{ textAlign: "right" }} className="tsp-no-print">
                            <button
                              type="button"
                              className="tsp-icon-btn"
                              title="View Progress"
                              aria-label={`View progress for ${row.student.name}`}
                              onClick={() => {
                                setSelectedStudentId(row.student.id);
                                setActiveTab("individual");
                              }}
                            >
                              <Eye size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="tsp-pagination-wrap tsp-no-print">
                  <div className="tsp-page-size">
                    <span>Rows per page:</span>
                    <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
                      {[5, 10, 25].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>
                  <Pagination page={safePage} pageSize={pageSize} total={filteredTableRows.length} onPageChange={setPage} />
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        /* Individual Student Progress Tab */
        <div className="tsp-ind-wrap">
          <div className="tsp-ind-selector tsp-no-print">
            <div>
              <label>Search Student</label>
              <Input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Name, admission no., GR or roll..."
              />
            </div>
            <div>
              <label>Select Authorized Student</label>
              <SearchableSelect
                ariaLabel="Select Student"
                options={individualStudentOptions}
                value={activeIndividualStudent?.id || ""}
                onChange={setSelectedStudentId}
                placeholder="Select student"
              />
            </div>
          </div>

          {!activeIndividualStudent || !individualMetrics ? (
            <div className="tsp-empty-card">
              <div className="tsp-empty-icon"><Users size={22} /></div>
              <strong>No authorized student available for this selection.</strong>
            </div>
          ) : (
            <>
              {/* Compact Student Info Card */}
              <div className="tsp-profile-card">
                <StudentAvatar student={activeIndividualStudent} size={48} />
                <div className="tsp-profile-info">
                  <h2>{activeIndividualStudent.name}</h2>
                  <p>
                    {activeIndividualStudent.admissionNo} · Roll {activeIndividualStudent.rollNo} · {activeIndividualStudent.className} - {activeIndividualStudent.section} · {selectedSubjectName} · {yearName}
                  </p>
                </div>
                <StatusBadge tone={activeIndividualStudent.status === "Active" ? "success" : "neutral"}>
                  {activeIndividualStudent.status}
                </StatusBadge>
              </div>

              {/* 4 Individual Summary Cards */}
              <div className="tsp-kpi-grid">
                {[
                  { label: "Attendance Percentage", value: pctLabel(individualMetrics.attendance.percentage), icon: CalendarCheck, bg: "#ECFDF5", color: "#047857" },
                  { label: "Assignment Completion", value: pctLabel(individualMetrics.assignments.completionPercent), icon: ClipboardCheck, bg: "#F3E8FF", color: "#6D28D9" },
                  { label: "Average Quiz Score", value: pctLabel(individualMetrics.quizzes.averagePercent), icon: Award, bg: "#FFF7ED", color: "#C2410C" },
                  { label: "Learning Progress", value: pctLabel(individualMetrics.learning.completionPercent), icon: BookOpen, bg: "#EFF6FF", color: "#1D4ED8" },
                ].map(({ label, value, icon: Icon, bg, color }) => (
                  <div key={label} className="tsp-kpi-card">
                    <div>
                      <div className="tsp-kpi-label">{label}</div>
                      <div className="tsp-kpi-value">{value}</div>
                    </div>
                    <div className="tsp-kpi-icon" style={{ background: bg, color }}>
                      <Icon size={20} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Sub-tabs */}
              <div className="tsp-table-card">
                <div className="tsp-subtabs" role="tablist">
                  {[
                    { id: "attendance", label: "Attendance" },
                    { id: "assignments", label: "Assignments" },
                    { id: "quizzes", label: "Quizzes" },
                    { id: "learning", label: "Learning Progress" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={detailTab === tab.id}
                      className={detailTab === tab.id ? "active" : ""}
                      onClick={() => setDetailTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="tsp-subtab-body">
                  {detailTab === "attendance" && (
                    <>
                      <div className="tsp-mini-grid">
                        <div><span>Total Periods</span><strong>{individualMetrics.attendance.total}</strong></div>
                        <div><span>Present</span><strong>{individualMetrics.attendance.present}</strong></div>
                        <div><span>Absent</span><strong>{individualMetrics.attendance.absent}</strong></div>
                        <div><span>Late</span><strong>{individualMetrics.attendance.late}</strong></div>
                        <div><span>On Leave</span><strong>{individualMetrics.attendance.onLeave}</strong></div>
                        <div><span>Percentage</span><strong>{pctLabel(individualMetrics.attendance.percentage)}</strong></div>
                      </div>
                      {individualMetrics.attendance.records.length === 0 ? (
                        <div className="tsp-empty-inline">No attendance records available.</div>
                      ) : (
                        <div className="tsp-table-wrap">
                          <table className="tsp-table">
                            <thead><tr><th>Date</th><th>Period</th><th>Subject</th><th>Status</th></tr></thead>
                            <tbody>
                              {individualMetrics.attendance.records.map((rec) => (
                                <tr key={rec.id}>
                                  <td>{formatDate(rec.date)}</td>
                                  <td>{rec.period}</td>
                                  <td>{rec.subjectName}</td>
                                  <td><StatusBadge tone={statusTone(rec.status)}>{rec.status}</StatusBadge></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}

                  {detailTab === "assignments" && (
                    <>
                      <div className="tsp-mini-grid">
                        <div><span>Total Assignments</span><strong>{individualMetrics.assignments.total}</strong></div>
                        <div><span>Submitted</span><strong>{individualMetrics.assignments.submitted}</strong></div>
                        <div><span>Pending</span><strong>{individualMetrics.assignments.pending}</strong></div>
                        <div><span>Evaluated</span><strong>{individualMetrics.assignments.evaluated}</strong></div>
                        <div><span>Late Submissions</span><strong>{individualMetrics.assignments.late}</strong></div>
                        <div><span>Completion</span><strong>{pctLabel(individualMetrics.assignments.completionPercent)}</strong></div>
                      </div>
                      {individualMetrics.assignments.items.length === 0 ? (
                        <div className="tsp-empty-inline">No assignments available for this subject.</div>
                      ) : (
                        <div className="tsp-table-wrap">
                          <table className="tsp-table">
                            <thead>
                              <tr>
                                <th>Assignment Title</th>
                                <th>Assigned Date</th>
                                <th>Due Date</th>
                                <th>Submitted</th>
                                <th>Marks</th>
                                <th>Submission Status</th>
                                <th>Evaluation Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {individualMetrics.assignments.items.map((item) => (
                                <tr key={item.id}>
                                  <td><strong>{item.title}</strong></td>
                                  <td>{formatDate(item.assignedDate)}</td>
                                  <td>{formatDate(item.dueDate)}</td>
                                  <td>{formatDate(item.submittedAt)}</td>
                                  <td>{item.marksObtained != null ? `${item.marksObtained} / ${item.maxMarks ?? "—"}` : "—"}</td>
                                  <td><StatusBadge tone={statusTone(item.submissionStatus)}>{item.submissionStatus}</StatusBadge></td>
                                  <td><StatusBadge tone={statusTone(item.evaluationStatus)}>{item.evaluationStatus}</StatusBadge></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}

                  {detailTab === "quizzes" && (
                    <>
                      <div className="tsp-mini-grid">
                        <div><span>Eligible Quizzes</span><strong>{individualMetrics.quizzes.total}</strong></div>
                        <div><span>Attempted</span><strong>{individualMetrics.quizzes.attempted}</strong></div>
                        <div><span>Pending</span><strong>{individualMetrics.quizzes.pending}</strong></div>
                        <div><span>Average Score</span><strong>{pctLabel(individualMetrics.quizzes.averagePercent)}</strong></div>
                        <div><span>Highest Score</span><strong>{pctLabel(individualMetrics.quizzes.highestPercent)}</strong></div>
                      </div>
                      {individualMetrics.quizzes.items.length === 0 ? (
                        <div className="tsp-empty-inline">No quizzes available for this subject.</div>
                      ) : (
                        <div className="tsp-table-wrap">
                          <table className="tsp-table">
                            <thead>
                              <tr>
                                <th>Quiz Title</th>
                                <th>Quiz Date</th>
                                <th>Attempt #</th>
                                <th>Marks</th>
                                <th>Percentage</th>
                                <th>Result</th>
                              </tr>
                            </thead>
                            <tbody>
                              {individualMetrics.quizzes.items.map((item) => (
                                <tr key={item.id}>
                                  <td><strong>{item.quizTitle}</strong></td>
                                  <td>{formatDate(item.quizDate)}</td>
                                  <td>{item.attemptNumber}</td>
                                  <td>{item.marksObtained != null ? `${item.marksObtained} / ${item.maxMarks ?? "—"}` : "—"}</td>
                                  <td>{pctLabel(item.percentage)}</td>
                                  <td><StatusBadge tone={statusTone(item.result)}>{item.result}</StatusBadge></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}

                  {detailTab === "learning" && (
                    <>
                      <div className="tsp-mini-grid">
                        <div><span>Assigned Materials</span><strong>{individualMetrics.learning.total}</strong></div>
                        <div><span>Completed</span><strong>{individualMetrics.learning.completed}</strong></div>
                        <div><span>In Progress</span><strong>{individualMetrics.learning.inProgress}</strong></div>
                        <div><span>Not Started</span><strong>{individualMetrics.learning.notStarted}</strong></div>
                        <div><span>Completion</span><strong>{pctLabel(individualMetrics.learning.completionPercent)}</strong></div>
                      </div>
                      {individualMetrics.learning.items.length === 0 ? (
                        <div className="tsp-empty-inline">No learning materials available for this subject.</div>
                      ) : (
                        <div className="tsp-table-wrap">
                          <table className="tsp-table">
                            <thead>
                              <tr>
                                <th>Chapter</th>
                                <th>Topic</th>
                                <th>Content Title</th>
                                <th>Type</th>
                                <th>Status</th>
                                <th>Last Accessed</th>
                                <th>Completed</th>
                              </tr>
                            </thead>
                            <tbody>
                              {individualMetrics.learning.items.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.chapter}</td>
                                  <td>{item.topic}</td>
                                  <td><strong>{item.title}</strong></td>
                                  <td>{item.contentType}</td>
                                  <td><StatusBadge tone={statusTone(item.status)}>{item.status}</StatusBadge></td>
                                  <td>{formatDate(item.lastAccessed)}</td>
                                  <td>{formatDate(item.completedAt)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {toast && <ToastNotification message={toast} onClose={() => setToast("")} />}
      <style>{styles}</style>
    </div>
  );
}

const styles = `
.tsp-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:24px;color:var(--text-primary)}
.tsp-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.tsp-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.tsp-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}
.tsp-header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.tsp-tabs{display:flex;gap:20px;border-bottom:1px solid var(--border)}
.tsp-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 10px;margin-bottom:-1px;font-size:13.5px;font-weight:600;color:#64748B;cursor:pointer;transition:color .15s ease,border-color .15s ease}
.tsp-tabs button:hover{color:#1D4ED8}
.tsp-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}

.tsp-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.tsp-filter-grid{display:grid;grid-template-columns:repeat(6,minmax(120px,1fr)) auto;gap:10px;align-items:end}
.tsp-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}
.tsp-filter-btns{display:flex;gap:8px;align-items:center}

.tsp-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tsp-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tsp-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tsp-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.tsp-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.tsp-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.tsp-charts-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.tsp-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:16px;min-width:0}
.tsp-card-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.tsp-card-title{display:flex;align-items:center;gap:8px;color:#1D4ED8}
.tsp-card-title h2{margin:0;font-size:15px;font-weight:700;color:var(--heading)}
.tsp-chart-empty{height:160px;display:flex;align-items:center;justify-content:center;border:1px dashed var(--border);border-radius:9px;background:#F8FAFC;color:#64748B;font-size:13px}

.tsp-table-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.tsp-table-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.tsp-table-head strong{font-size:14.5px;color:var(--heading)}
.tsp-count{font-size:12px;color:var(--text-muted);margin-left:10px}
.tsp-table-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tsp-search-wrap{position:relative}
.tsp-search-icon{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#94A3B8;pointer-events:none}
.tsp-select-sm{height:34px;border-radius:8px;border:1px solid var(--border);padding:0 10px;font-size:12.5px;color:var(--heading);background:#fff}
.tsp-chip-btn{height:34px;display:inline-flex;align-items:center;gap:5px;padding:0 10px;border-radius:8px;border:1px solid var(--border);background:#fff;color:#475569;font-size:12.5px;font-weight:600;cursor:pointer}
.tsp-chip-btn.active{background:#FFF7ED;border-color:#FDBA74;color:#C2410C}

.tsp-table-wrap{overflow-x:auto}
.tsp-table{width:100%;border-collapse:collapse;font-size:13px;min-width:860px}
.tsp-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.tsp-table th{padding:10px 12px;font-size:12px;font-weight:600;white-space:nowrap}
.tsp-table td{padding:10px 12px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.tsp-table tbody tr:last-child td{border-bottom:0}
.tsp-table tbody tr:hover td{background:#F8FAFC}
.tsp-muted{color:#64748B}
.tsp-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#475569}

.tsp-avatar{border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0}
.tsp-avatar-img{border-radius:999px;object-fit:cover;flex-shrink:0;border:1px solid var(--border)}
.tsp-student-cell{display:flex;align-items:center;gap:9px}
.tsp-student-cell strong{display:block;color:var(--heading);font-weight:600}
.tsp-flag-dot{display:inline-block;font-size:11px;color:#C2410C;font-weight:500;margin-top:1px}
.tsp-prog-cell{display:flex;align-items:center;gap:8px;min-width:96px}
.tsp-prog-track{flex:1;height:6px;background:#E2E8F0;border-radius:99px;overflow:hidden}
.tsp-prog-track span{display:block;height:100%;border-radius:inherit}
.tsp-prog-cell strong{font-size:12px;color:var(--heading);min-width:30px;text-align:right}
.tsp-icon-btn{width:30px;height:30px;border-radius:7px;border:1px solid var(--border);background:#fff;color:#1D4ED8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.tsp-icon-btn:hover{border-color:#93C5FD;background:#EFF6FF}

.tsp-pagination-wrap{padding:10px 16px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
.tsp-page-size{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#64748B}
.tsp-page-size select{height:32px;border-radius:7px;border:1px solid var(--border);padding:0 8px;font-size:12.5px;color:var(--heading);background:#fff}

.tsp-ind-wrap{display:flex;flex-direction:column;gap:16px}
.tsp-ind-selector{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px;display:grid;grid-template-columns:1fr 1.6fr;gap:12px}
.tsp-ind-selector label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}
.tsp-profile-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;align-items:center;gap:14px}
.tsp-profile-info{flex:1;min-width:0}
.tsp-profile-info h2{margin:0;font-size:17px;font-weight:700;color:var(--heading)}
.tsp-profile-info p{margin:3px 0 0;font-size:12.5px;color:#64748B}

.tsp-subtabs{display:flex;gap:18px;padding:12px 16px 0;border-bottom:1px solid var(--border);overflow-x:auto}
.tsp-subtabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 10px;margin-bottom:-1px;font-size:13px;font-weight:600;color:#64748B;cursor:pointer;white-space:nowrap}
.tsp-subtabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}
.tsp-subtab-body{padding:16px;display:flex;flex-direction:column;gap:14px}
.tsp-mini-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
.tsp-mini-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:9px;padding:10px 12px}
.tsp-mini-grid span{display:block;font-size:11.5px;color:#64748B}
.tsp-mini-grid strong{display:block;font-size:17px;font-weight:700;color:var(--heading);margin-top:3px}

.tsp-empty-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:44px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center}
.tsp-empty-icon{width:46px;height:46px;border-radius:12px;background:#EFF6FF;color:#1D4ED8;display:flex;align-items:center;justify-content:center}
.tsp-empty-inline{padding:24px 16px;text-align:center;color:#64748B;font-size:13px;border:1px dashed var(--border);border-radius:9px;background:#F8FAFC}
.tsp-denied-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tsp-denied-icon{width:44px;height:44px;border-radius:10px;background:#FEE2E2;color:#B91C1C;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tsp-denied-card h1{margin:0;font-size:19px;color:var(--heading)}
.tsp-denied-card p{margin:4px 0 0;font-size:13px;color:#475569}

@media(max-width:1280px){
  .tsp-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
  .tsp-filter-btns{grid-column:span 3;justify-content:flex-end}
}
@media(max-width:960px){
  .tsp-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tsp-charts-row{grid-template-columns:1fr}
  .tsp-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tsp-filter-btns{grid-column:span 2}
  .tsp-ind-selector{grid-template-columns:1fr}
}
@media(max-width:600px){
  .tsp-kpi-grid{gap:10px}
  .tsp-filter-grid{grid-template-columns:1fr}
  .tsp-filter-btns{grid-column:span 1;justify-content:stretch}
  .tsp-profile-card{flex-direction:column;align-items:flex-start}
}
@media(max-width:390px){
  .tsp-kpi-grid{grid-template-columns:1fr}
}
@media print{
  .tsp-no-print{display:none!important}
  .tsp-table-card,.tsp-card,.tsp-kpi-card{box-shadow:none;border-color:#CBD5E1}
}
`;
