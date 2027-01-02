import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarCheck,
  CalendarDays,
  Download,
  Eye,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  SideDrawer,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_SCHOOL } from "../../data/mockDemoData.js";
import { subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import { subscribeClassTeacherStore } from "../../data/classTeacherStore.js";
import { subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { canMarkDailyAttendance, getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import { getTeacherDirectoryStudents } from "../../data/teacherStudentDirectoryService.js";
import {
  getTeacherDailyHistory,
  getTeacherPeriodHistory,
  getTeacherStudentHistory,
  summarizeAttendanceSessions,
} from "../../data/teacherAttendanceHistoryService.js";

function currentMonthBounds() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const first = `${y}-${String(m + 1).padStart(2, "0")}-01`;
  const lastDay = new Date(y, m + 1, 0).getDate();
  const last = `${y}-${String(m + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { first, last };
}

function formatTime12(hhmm) {
  if (!hhmm || !String(hhmm).includes(":")) return "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

function statusTone(status) {
  if (status === "Present" || status === "Submitted") return "success";
  if (status === "Absent") return "red";
  if (status === "Late" || status === "Half Day") return "amber";
  if (status === "On Leave") return "purple";
  return "neutral";
}

function sanitizeCell(value) {
  const str = String(value ?? "");
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
}

export default function TeacherAttendanceHistoryPage({ teacher, accessContext = null }) {
  const navigate = useNavigate();
  const [storeVersion, setStoreVersion] = useState(0);
  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeAttendanceStore(bump),
      subscribeClassTeacherStore(bump),
      subscribeStudentStore(bump),
    ];
    return () => unsubs.forEach((fn) => fn && fn());
  }, []);

  const defaults = useMemo(currentMonthBounds, []);
  const [yearFilter, setYearFilter] = useState(
    accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId
  );
  const [dateFrom, setDateFrom] = useState(defaults.first);
  const [dateTo, setDateTo] = useState(defaults.last);
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [periodFilter, setPeriodFilter] = useState("ALL");
  const [lectureTypeFilter, setLectureTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Student-wise tab state
  const [studentId, setStudentId] = useState("");
  const [studentAttType, setStudentAttType] = useState("PERIOD");
  const [studentStatusFilter, setStudentStatusFilter] = useState("ALL");

  // Details drawer state
  const [drawerSession, setDrawerSession] = useState(null);
  const [drawerSearch, setDrawerSearch] = useState("");
  const [drawerStatusFilter, setDrawerStatusFilter] = useState("ALL");
  const [toast, setToast] = useState("");

  const scope = useMemo(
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
    return getTeacherAccessContext(tid, scope);
  }, [teacher?.teacherId, accessContext?.teacherId, scope, storeVersion]);

  const hasDailyAccess = (context?.classTeacherResponsibilities || []).length > 0;
  const [activeTab, setActiveTab] = useState(() => (hasDailyAccess ? "daily" : "period"));

  useEffect(() => {
    if (!hasDailyAccess && activeTab === "daily") setActiveTab("period");
  }, [hasDailyAccess, activeTab]);

  const authorizedYears = useMemo(() => {
    const activeId = accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId;
    const yearObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === activeId);
    return yearObj
      ? [{ value: yearObj.id, label: `${yearObj.name}${yearObj.isActive ? " · Active" : ""}` }]
      : [{ value: activeId, label: activeId }];
  }, [accessContext?.academicYearId, teacher?.academicYearId]);

  const yearName = useMemo(
    () => MOCK_ACADEMIC_YEARS.find((y) => y.id === scope.academicYearId)?.name || scope.academicYearId,
    [scope.academicYearId]
  );

  // Authorized class / section / subject options for the active tab
  const classOptions = useMemo(() => {
    const source =
      activeTab === "daily"
        ? context?.classTeacherResponsibilities || []
        : context?.allocations || [];
    const names = [...new Set(source.map((r) => r.className))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return [{ value: "ALL", label: "All Classes" }, ...names.map((c) => ({ value: c, label: c }))];
  }, [context, activeTab]);

  const sectionOptions = useMemo(() => {
    const source =
      activeTab === "daily"
        ? context?.classTeacherResponsibilities || []
        : context?.allocations || [];
    const filtered = classFilter === "ALL" ? source : source.filter((r) => r.className === classFilter);
    const names = [...new Set(filtered.map((r) => r.sectionName))].sort();
    return [{ value: "ALL", label: "All Sections" }, ...names.map((s) => ({ value: s, label: `Section ${s}` }))];
  }, [context, activeTab, classFilter]);

  const subjectOptions = useMemo(() => {
    const filtered = (context?.allocations || []).filter(
      (a) => (classFilter === "ALL" || a.className === classFilter) && (sectionFilter === "ALL" || a.sectionName === sectionFilter)
    );
    const map = new Map();
    filtered.forEach((a) => map.set(a.subjectId, getSubjectById(a.subjectId)?.name || a.subjectId));
    return [{ value: "ALL", label: "All Subjects" }, ...[...map.entries()].map(([value, label]) => ({ value, label }))];
  }, [context, classFilter, sectionFilter]);

  const dailySessions = useMemo(() => {
    void storeVersion;
    return getTeacherDailyHistory(context, { dateFrom, dateTo, className: classFilter, sectionName: sectionFilter });
  }, [context, dateFrom, dateTo, classFilter, sectionFilter, storeVersion]);

  const periodSessions = useMemo(() => {
    void storeVersion;
    return getTeacherPeriodHistory(context, {
      dateFrom,
      dateTo,
      className: classFilter,
      sectionName: sectionFilter,
      subjectId: subjectFilter,
      periodId: periodFilter,
      lectureType: lectureTypeFilter,
    });
  }, [context, dateFrom, dateTo, classFilter, sectionFilter, subjectFilter, periodFilter, lectureTypeFilter, storeVersion]);

  const periodOptions = useMemo(() => {
    const ids = [...new Set(periodSessions.map((s) => s.periodId))].sort();
    return [{ value: "ALL", label: "All Periods" }, ...ids.map((id) => ({ value: id, label: id }))];
  }, [periodSessions]);

  const allStudents = useMemo(() => {
    void storeVersion;
    return getTeacherDirectoryStudents(context, { yearName });
  }, [context, yearName, storeVersion]);

  const filteredStudentOptions = useMemo(() => {
    return allStudents
      .filter((s) => (classFilter === "ALL" || s.className === classFilter) && (sectionFilter === "ALL" || s.section === sectionFilter))
      .map((s) => ({ value: s.id, label: `${s.name} (${s.admissionNo} · ${s.className}-${s.section} · Roll ${s.rollNo})` }));
  }, [allStudents, classFilter, sectionFilter]);

  const selectedStudent = useMemo(
    () => allStudents.find((s) => s.id === studentId) || null,
    [allStudents, studentId]
  );

  const studentHistory = useMemo(() => {
    void storeVersion;
    if (!selectedStudent) return null;
    const type =
      studentAttType === "DAILY" && canMarkDailyAttendance(context, selectedStudent.className, selectedStudent.section)
        ? "DAILY"
        : "PERIOD";
    return getTeacherStudentHistory(context, selectedStudent, {
      attendanceType: type,
      subjectId: subjectFilter,
      dateFrom,
      dateTo,
    });
  }, [context, selectedStudent, studentAttType, subjectFilter, dateFrom, dateTo, storeVersion]);

  const activeKpis = useMemo(() => {
    if (activeTab === "daily") return summarizeAttendanceSessions(dailySessions);
    if (activeTab === "period") return summarizeAttendanceSessions(periodSessions);
    const s = studentHistory?.summary || { total: 0, present: 0, absent: 0, percentage: null };
    return { sessions: s.total, present: s.present, absent: s.absent, percentage: s.percentage };
  }, [activeTab, dailySessions, periodSessions, studentHistory]);

  const activeRows = activeTab === "daily" ? dailySessions : periodSessions;
  const totalPages = Math.max(1, Math.ceil(activeRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = activeRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setDateFrom(defaults.first);
    setDateTo(defaults.last);
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setSubjectFilter("ALL");
    setPeriodFilter("ALL");
    setLectureTypeFilter("ALL");
    setStudentStatusFilter("ALL");
    setPage(1);
  };

  const handleExportExcel = () => {
    let exportRows = [];
    if (activeTab === "daily") {
      exportRows = dailySessions.map((r, i) => ({
        "Sr. No.": i + 1,
        Date: sanitizeCell(r.date),
        Day: sanitizeCell(r.day),
        "Class & Section": sanitizeCell(`${r.className} - ${r.sectionName}`),
        "Total Students": r.total,
        Present: r.present,
        Absent: r.absent,
        "On Leave": r.onLeave,
        Late: r.late,
        "Attendance %": r.percentage != null ? r.percentage : "N/A",
        "Marked By": sanitizeCell(r.markedBy),
        Status: sanitizeCell(r.status),
      }));
    } else if (activeTab === "period") {
      exportRows = periodSessions.map((r, i) => ({
        "Sr. No.": i + 1,
        Date: sanitizeCell(r.date),
        Period: sanitizeCell(r.periodId),
        "Class & Section": sanitizeCell(`${r.className} - ${r.sectionName}`),
        Subject: sanitizeCell(r.subjectName),
        "Lecture Type": sanitizeCell(r.lectureType),
        "Total Students": r.total,
        Present: r.present,
        Absent: r.absent,
        "On Leave": r.onLeave,
        Late: r.late,
        "Attendance %": r.percentage != null ? r.percentage : "N/A",
        "Marked By": sanitizeCell(r.markedBy),
      }));
    } else if (studentHistory && selectedStudent) {
      exportRows = studentHistory.records.map((r, i) => ({
        "Sr. No.": i + 1,
        Student: sanitizeCell(selectedStudent.name),
        "Admission No.": sanitizeCell(selectedStudent.admissionNo),
        Date: sanitizeCell(r.date),
        Day: sanitizeCell(r.day),
        Type: sanitizeCell(r.attendanceType),
        Period: sanitizeCell(r.period),
        Subject: sanitizeCell(r.subjectName),
        Status: sanitizeCell(r.status),
        "Marked By": sanitizeCell(r.markedBy),
      }));
    }
    if (!exportRows.length) {
      setToast("No attendance records available to export.");
      return;
    }
    const sheet = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Attendance History");
    XLSX.writeFile(wb, `Attendance_History_${activeTab}_${yearName.replace(/[^a-zA-Z0-9-]/g, "_")}.xlsx`);
    setToast(`Exported ${exportRows.length} record${exportRows.length === 1 ? "" : "s"}.`);
  };

  if (!context?.operationalAllowed) {
    return (
      <div className="tah-page">
        <div className="tah-denied-card" role="alert">
          <div className="tah-denied-icon"><ShieldAlert size={22} /></div>
          <div>
            <h1>Attendance History unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to view attendance history."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const drawerFilteredRows = drawerSession
    ? drawerSession.rows.filter((r) => {
        if (drawerStatusFilter !== "ALL" && r.status !== drawerStatusFilter) return false;
        const q = drawerSearch.trim().toLowerCase();
        if (q && !`${r.name} ${r.admissionNo} ${r.rollNo}`.toLowerCase().includes(q)) return false;
        return true;
      })
    : [];

  return (
    <div className="tah-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div className="tah-header">
        <div>
          <h1>Attendance History</h1>
          <p>Review previously recorded daily and period-wise student attendance.</p>
        </div>
        <div className="tah-header-actions tah-no-print">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={15} /> Print
          </Button>
          <Button variant="secondary" onClick={handleExportExcel}>
            <Download size={15} /> Export Excel
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="tah-kpi-grid">
        {[
          { label: "Attendance Sessions", value: activeKpis.sessions, icon: CalendarDays, bg: "#EFF6FF", color: "#1D4ED8" },
          { label: "Present Records", value: activeKpis.present, icon: UserCheck, bg: "#ECFDF5", color: "#047857" },
          { label: "Absent Records", value: activeKpis.absent, icon: UserX, bg: "#FEE2E2", color: "#B91C1C" },
          { label: "Attendance Percentage", value: activeKpis.percentage != null ? `${activeKpis.percentage}%` : "—", icon: CalendarCheck, bg: "#F3E8FF", color: "#6D28D9" },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <div key={label} className="tah-kpi-card">
            <div>
              <div className="tah-kpi-label">{label}</div>
              <div className="tah-kpi-value">{value}</div>
            </div>
            <div className="tah-kpi-icon" style={{ background: bg, color }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {/* Royal Blue Underline Tabs */}
      <div className="tah-tabs tah-no-print" role="tablist">
        {hasDailyAccess && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "daily"}
            className={activeTab === "daily" ? "active" : ""}
            onClick={() => { setActiveTab("daily"); setPage(1); setClassFilter("ALL"); setSectionFilter("ALL"); }}
          >
            Daily Attendance
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "period"}
          className={activeTab === "period" ? "active" : ""}
          onClick={() => { setActiveTab("period"); setPage(1); setClassFilter("ALL"); setSectionFilter("ALL"); }}
        >
          Period-wise Attendance
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "student"}
          className={activeTab === "student" ? "active" : ""}
          onClick={() => { setActiveTab("student"); setPage(1); }}
        >
          Student-wise Attendance
        </button>
      </div>

      {/* Filter Bar */}
      <div className="tah-filter-card tah-no-print">
        <div className="tah-filter-grid">
          <div>
            <label>Academic Year</label>
            <SearchableSelect ariaLabel="Academic Year" options={authorizedYears} value={yearFilter} onChange={(v) => setYearFilter(v || authorizedYears[0]?.value || "")} />
          </div>
          <div>
            <label>Date From</label>
            <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
          </div>
          <div>
            <label>Date To</label>
            <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect ariaLabel="Class" options={classOptions} value={classFilter} onChange={(v) => { setClassFilter(v || "ALL"); setSectionFilter("ALL"); setPage(1); }} />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect ariaLabel="Section" options={sectionOptions} value={sectionFilter} onChange={(v) => { setSectionFilter(v || "ALL"); setPage(1); }} />
          </div>
          {activeTab === "period" && (
            <>
              <div>
                <label>Subject</label>
                <SearchableSelect ariaLabel="Subject" options={subjectOptions} value={subjectFilter} onChange={(v) => { setSubjectFilter(v || "ALL"); setPage(1); }} />
              </div>
              <div>
                <label>Period</label>
                <SearchableSelect ariaLabel="Period" options={periodOptions} value={periodFilter} onChange={(v) => { setPeriodFilter(v || "ALL"); setPage(1); }} />
              </div>
              <div>
                <label>Lecture Type</label>
                <SearchableSelect
                  ariaLabel="Lecture Type"
                  options={[
                    { value: "ALL", label: "All Types" },
                    { value: "Regular", label: "Regular" },
                    { value: "Substitution", label: "Substitution" },
                  ]}
                  value={lectureTypeFilter}
                  onChange={(v) => { setLectureTypeFilter(v || "ALL"); setPage(1); }}
                />
              </div>
            </>
          )}
          {activeTab === "student" && (
            <>
              <div style={{ gridColumn: "span 2" }}>
                <label>Student</label>
                <SearchableSelect
                  ariaLabel="Student"
                  options={filteredStudentOptions}
                  value={studentId}
                  onChange={setStudentId}
                  placeholder="Search name, adm no., GR or roll..."
                />
              </div>
              <div>
                <label>Attendance Type</label>
                <SearchableSelect
                  ariaLabel="Attendance Type"
                  options={[
                    ...(hasDailyAccess ? [{ value: "DAILY", label: "Daily Attendance" }] : []),
                    { value: "PERIOD", label: "Period-wise Attendance" },
                  ]}
                  value={studentAttType}
                  onChange={(v) => setStudentAttType(v || "PERIOD")}
                />
              </div>
            </>
          )}
          <Button variant="secondary" style={{ height: 38 }} onClick={resetFilters}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "daily" && (
        <section className="tah-card">
          <div className="tah-card-head">
            <strong>Daily Attendance Records</strong>
            <span className="tah-muted">Matching sessions: {dailySessions.length}</span>
          </div>
          {!hasDailyAccess ? (
            <div className="tah-empty">You are not assigned as a Class Teacher.</div>
          ) : dailySessions.length === 0 ? (
            <div className="tah-empty">No attendance records found for the selected period.</div>
          ) : (
            <>
              <div className="tah-table-wrap">
                <table className="tah-table">
                  <thead>
                    <tr>
                      <th style={{ width: 60 }}>Sr. No.</th>
                      <th>Date</th>
                      <th>Day</th>
                      <th>Class &amp; Section</th>
                      <th style={{ textAlign: "right" }}>Total</th>
                      <th style={{ textAlign: "right" }}>Present</th>
                      <th style={{ textAlign: "right" }}>Absent</th>
                      <th style={{ textAlign: "right" }}>On Leave</th>
                      <th style={{ textAlign: "right" }}>Late</th>
                      <th style={{ textAlign: "right" }}>Attendance %</th>
                      <th>Marked By</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }} className="tah-no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((row, idx) => (
                      <tr key={row.id}>
                        <td className="tah-muted">{(safePage - 1) * pageSize + idx + 1}</td>
                        <td className="tah-nowrap"><strong>{row.date}</strong></td>
                        <td>{row.day}</td>
                        <td className="tah-nowrap">{row.className} - {row.sectionName}</td>
                        <td style={{ textAlign: "right" }}>{row.total}</td>
                        <td style={{ textAlign: "right", color: "#15803D", fontWeight: 600 }}>{row.present}</td>
                        <td style={{ textAlign: "right", color: "#B91C1C", fontWeight: 600 }}>{row.absent}</td>
                        <td style={{ textAlign: "right", color: "#6D28D9", fontWeight: 600 }}>{row.onLeave}</td>
                        <td style={{ textAlign: "right", color: "#C2410C", fontWeight: 600 }}>{row.late}</td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{row.percentage != null ? `${row.percentage}%` : "—"}</td>
                        <td>{row.markedBy}</td>
                        <td><StatusBadge tone="success">{row.status}</StatusBadge></td>
                        <td style={{ textAlign: "right" }} className="tah-no-print">
                          <button type="button" className="tah-icon-btn" title="View Details" onClick={() => { setDrawerSession(row); setDrawerSearch(""); setDrawerStatusFilter("ALL"); }}>
                            <Eye size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="tah-pagination-wrap tah-no-print">
                <Pagination page={safePage} pageSize={pageSize} total={dailySessions.length} onPageChange={setPage} />
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === "period" && (
        <section className="tah-card">
          <div className="tah-card-head">
            <strong>Period-wise Attendance Records</strong>
            <span className="tah-muted">Matching sessions: {periodSessions.length}</span>
          </div>
          {periodSessions.length === 0 ? (
            <div className="tah-empty">No attendance records found for the selected period.</div>
          ) : (
            <>
              <div className="tah-table-wrap">
                <table className="tah-table">
                  <thead>
                    <tr>
                      <th style={{ width: 60 }}>Sr. No.</th>
                      <th>Date</th>
                      <th>Period</th>
                      <th>Time</th>
                      <th>Class &amp; Section</th>
                      <th>Subject</th>
                      <th>Lecture Type</th>
                      <th style={{ textAlign: "right" }}>Total</th>
                      <th style={{ textAlign: "right" }}>Present</th>
                      <th style={{ textAlign: "right" }}>Absent</th>
                      <th style={{ textAlign: "right" }}>On Leave</th>
                      <th style={{ textAlign: "right" }}>Late</th>
                      <th style={{ textAlign: "right" }}>Attendance %</th>
                      <th>Marked By</th>
                      <th style={{ textAlign: "right" }} className="tah-no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedRows.map((row, idx) => (
                      <tr key={row.id}>
                        <td className="tah-muted">{(safePage - 1) * pageSize + idx + 1}</td>
                        <td className="tah-nowrap"><strong>{row.date}</strong></td>
                        <td>{row.periodId}</td>
                        <td className="tah-nowrap">{row.startTime ? `${formatTime12(row.startTime)} – ${formatTime12(row.endTime)}` : "—"}</td>
                        <td className="tah-nowrap">{row.className} - {row.sectionName}</td>
                        <td>{row.subjectName}</td>
                        <td><StatusBadge tone={row.isSubstitution ? "purple" : "blue"}>{row.lectureType}</StatusBadge></td>
                        <td style={{ textAlign: "right" }}>{row.total}</td>
                        <td style={{ textAlign: "right", color: "#15803D", fontWeight: 600 }}>{row.present}</td>
                        <td style={{ textAlign: "right", color: "#B91C1C", fontWeight: 600 }}>{row.absent}</td>
                        <td style={{ textAlign: "right", color: "#6D28D9", fontWeight: 600 }}>{row.onLeave}</td>
                        <td style={{ textAlign: "right", color: "#C2410C", fontWeight: 600 }}>{row.late}</td>
                        <td style={{ textAlign: "right", fontWeight: 700 }}>{row.percentage != null ? `${row.percentage}%` : "—"}</td>
                        <td>{row.markedBy}</td>
                        <td style={{ textAlign: "right" }} className="tah-no-print">
                          <button type="button" className="tah-icon-btn" title="View Details" onClick={() => { setDrawerSession(row); setDrawerSearch(""); setDrawerStatusFilter("ALL"); }}>
                            <Eye size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="tah-pagination-wrap tah-no-print">
                <Pagination page={safePage} pageSize={pageSize} total={periodSessions.length} onPageChange={setPage} />
              </div>
            </>
          )}
        </section>
      )}

      {activeTab === "student" && (
        !selectedStudent || !studentHistory ? (
          <div className="tah-card"><div className="tah-empty">Select a student to view attendance history.</div></div>
        ) : (
          <div className="tah-student-wrap">
            <div className="tah-student-hero">
              <span className="tah-avatar" style={{ background: selectedStudent.avatarBg, color: selectedStudent.avatarColor }}>
                {selectedStudent.initials}
              </span>
              <div>
                <h2>{selectedStudent.name}</h2>
                <p>{selectedStudent.admissionNo} · {selectedStudent.className} - {selectedStudent.section} · Roll {selectedStudent.rollNo} · {studentAttType === "DAILY" ? "Daily Attendance" : "Period-wise Attendance"}</p>
              </div>
            </div>

            <div className="tah-mini-grid">
              <div><span>Recorded</span><strong>{studentHistory.summary.total}</strong></div>
              <div><span>Present</span><strong style={{ color: "#15803D" }}>{studentHistory.summary.present}</strong></div>
              <div><span>Absent</span><strong style={{ color: "#B91C1C" }}>{studentHistory.summary.absent}</strong></div>
              <div><span>On Leave</span><strong style={{ color: "#6D28D9" }}>{studentHistory.summary.onLeave}</strong></div>
              <div><span>Late</span><strong style={{ color: "#C2410C" }}>{studentHistory.summary.late}</strong></div>
              <div><span>Attendance %</span><strong style={{ color: "#1D4ED8" }}>{studentHistory.summary.percentage != null ? `${studentHistory.summary.percentage}%` : "—"}</strong></div>
            </div>

            {studentHistory.records.length > 0 && (
              <div className="tah-charts-row">
                <section className="tah-card" style={{ padding: 16 }}>
                  <h3 className="tah-chart-title">Attendance Distribution</h3>
                  <div style={{ width: "100%", height: 220 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={studentHistory.distribution} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                        <Tooltip />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={44}>
                          {studentHistory.distribution.map((d) => <Cell key={d.name} fill={d.color} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
                <section className="tah-card" style={{ padding: 16 }}>
                  <h3 className="tah-chart-title"><TrendingUp size={15} /> Monthly Attendance Trend</h3>
                  <div style={{ width: "100%", height: 220 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={studentHistory.monthlyTrend} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#475569" }} />
                        <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: "#64748B" }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="percentage" name="Attendance %" stroke="#1D4ED8" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>
            )}

            <section className="tah-card">
              <div className="tah-card-head">
                <strong>Attendance History</strong>
                <select className="tah-select-sm tah-no-print" value={studentStatusFilter} onChange={(e) => setStudentStatusFilter(e.target.value)}>
                  <option value="ALL">All Statuses</option>
                  <option value="Present">Present</option>
                  <option value="Absent">Absent</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Late">Late</option>
                </select>
              </div>
              {studentHistory.records.length === 0 ? (
                <div className="tah-empty">No attendance records found for the selected period.</div>
              ) : (
                <div className="tah-table-wrap">
                  <table className="tah-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Day</th>
                        <th>Type</th>
                        <th>Period</th>
                        <th>Subject</th>
                        <th>Status</th>
                        <th>Marked By</th>
                        <th>Marked Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentHistory.records
                        .filter((r) => studentStatusFilter === "ALL" || r.status === studentStatusFilter)
                        .map((r) => (
                          <tr key={r.id}>
                            <td className="tah-nowrap"><strong>{r.date}</strong></td>
                            <td>{r.day}</td>
                            <td>{r.attendanceType}</td>
                            <td>{r.period}</td>
                            <td>{r.subjectName}</td>
                            <td><StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge></td>
                            <td>{r.markedBy}</td>
                            <td className="tah-nowrap">{formatDateTime(r.markedTime)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )
      )}

      {/* Read-Only Details Drawer */}
      <SideDrawer
        open={Boolean(drawerSession)}
        onClose={() => setDrawerSession(null)}
        title={drawerSession ? `${drawerSession.className} - ${drawerSession.sectionName} · ${drawerSession.date}` : "Attendance Details"}
        subtitle={drawerSession ? `${drawerSession.type}${drawerSession.periodId ? ` · ${drawerSession.periodId} · ${drawerSession.subjectName}` : ""}` : ""}
        width={560}
        footer={
          <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
            <Button variant="secondary" onClick={() => setDrawerSession(null)}>Close</Button>
            <Button
              variant="secondary"
              onClick={() => {
                const type = drawerSession.type === "Daily" ? "DAILY" : "PERIOD";
                const qs = new URLSearchParams({
                  type,
                  date: drawerSession.date,
                  class: drawerSession.className,
                  section: drawerSession.sectionName,
                  ...(drawerSession.periodId ? { period: drawerSession.periodId } : {}),
                }).toString();
                setDrawerSession(null);
                navigate(`/teacher-portal/correction-requests?${qs}`);
              }}
            >
              Request Correction
            </Button>
          </div>
        }
      >
        {drawerSession && (
          <div className="tah-drawer-body">
            <div className="tah-info-grid">
              <div><span>School</span><strong>{MOCK_SCHOOL.name || "Greenwood Public School"}</strong></div>
              <div><span>Academic Year</span><strong>{yearName}</strong></div>
              <div><span>Date &amp; Day</span><strong>{drawerSession.date} ({drawerSession.day})</strong></div>
              <div><span>Class &amp; Section</span><strong>{drawerSession.className} - {drawerSession.sectionName}</strong></div>
              <div><span>Type</span><strong>{drawerSession.type}</strong></div>
              {drawerSession.periodId && <div><span>Period &amp; Subject</span><strong>{drawerSession.periodId} · {drawerSession.subjectName}</strong></div>}
              <div><span>Marked By</span><strong>{drawerSession.markedBy}</strong></div>
              <div><span>Marked At</span><strong>{formatDateTime(drawerSession.savedAt)}</strong></div>
            </div>

            <div className="tah-mini-grid">
              <div><span>Total</span><strong>{drawerSession.total}</strong></div>
              <div><span>Present</span><strong style={{ color: "#15803D" }}>{drawerSession.present}</strong></div>
              <div><span>Absent</span><strong style={{ color: "#B91C1C" }}>{drawerSession.absent}</strong></div>
              <div><span>On Leave</span><strong style={{ color: "#6D28D9" }}>{drawerSession.onLeave}</strong></div>
              <div><span>Late</span><strong style={{ color: "#C2410C" }}>{drawerSession.late}</strong></div>
              <div><span>Attendance %</span><strong>{drawerSession.percentage != null ? `${drawerSession.percentage}%` : "—"}</strong></div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <div style={{ position: "relative", flex: 1, minWidth: 180 }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                <Input value={drawerSearch} onChange={(e) => setDrawerSearch(e.target.value)} placeholder="Search student..." style={{ paddingLeft: 32, height: 34 }} />
              </div>
              <select className="tah-select-sm" value={drawerStatusFilter} onChange={(e) => setDrawerStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="On Leave">On Leave</option>
                <option value="Late">Late</option>
              </select>
            </div>

            <div className="tah-table-wrap">
              <table className="tah-table" style={{ minWidth: 0 }}>
                <thead><tr><th>Roll</th><th>Student Name</th><th>Admission No.</th><th>Status</th></tr></thead>
                <tbody>
                  {drawerFilteredRows.map((r) => (
                    <tr key={r.studentId}>
                      <td>{r.rollNo}</td>
                      <td><strong>{r.name}</strong></td>
                      <td className="tah-mono">{r.admissionNo}</td>
                      <td><StatusBadge tone={statusTone(r.status)}>{r.status}</StatusBadge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </SideDrawer>

      <style>{styles}</style>
    </div>
  );
}

const styles = `
.tah-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:24px;color:var(--text-primary)}
.tah-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.tah-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.tah-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}
.tah-header-actions{display:flex;gap:8px;flex-wrap:wrap}

.tah-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tah-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tah-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tah-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.tah-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.tah-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.tah-tabs{display:flex;gap:20px;border-bottom:1px solid var(--border);overflow-x:auto}
.tah-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 10px;margin-bottom:-1px;font-size:13.5px;font-weight:600;color:#64748B;cursor:pointer;white-space:nowrap}
.tah-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}

.tah-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.tah-filter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;align-items:end}
.tah-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}

.tah-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.tah-card-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px}
.tah-card-head strong{font-size:14.5px;color:var(--heading)}
.tah-muted{color:#64748B;font-size:12.5px}
.tah-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#475569}
.tah-nowrap{white-space:nowrap}
.tah-select-sm{height:34px;border-radius:8px;border:1px solid var(--border);padding:0 10px;font-size:12.5px;color:var(--heading);background:#fff}

.tah-table-wrap{overflow-x:auto}
.tah-table{width:100%;border-collapse:collapse;font-size:13px;min-width:860px}
.tah-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.tah-table th{padding:10px 11px;font-size:12px;font-weight:600;white-space:nowrap}
.tah-table td{padding:10px 11px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.tah-table tbody tr:last-child td{border-bottom:0}
.tah-table tbody tr:hover td{background:#F8FAFC}
.tah-icon-btn{width:30px;height:30px;border-radius:7px;border:1px solid var(--border);background:#fff;color:#1D4ED8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.tah-icon-btn:hover{border-color:#93C5FD;background:#EFF6FF}
.tah-pagination-wrap{padding:10px 16px;border-top:1px solid var(--border);display:flex;justify-content:flex-end}

.tah-student-wrap{display:flex;flex-direction:column;gap:16px}
.tah-student-hero{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;align-items:center;gap:12px}
.tah-student-hero h2{margin:0;font-size:16.5px;font-weight:700;color:var(--heading)}
.tah-student-hero p{margin:3px 0 0;font-size:12.5px;color:#64748B}
.tah-avatar{width:44px;height:44px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;flex-shrink:0}
.tah-mini-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:10px}
.tah-mini-grid>div{background:#fff;border:1px solid var(--border);border-radius:9px;padding:10px 12px;text-align:center}
.tah-mini-grid span{display:block;font-size:11px;color:#64748B}
.tah-mini-grid strong{display:block;font-size:17px;font-weight:700;color:var(--heading);margin-top:2px}
.tah-charts-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.tah-chart-title{margin:0 0 10px;font-size:14px;font-weight:700;color:var(--heading);display:flex;align-items:center;gap:6px}

.tah-drawer-body{display:flex;flex-direction:column;gap:14px}
.tah-info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tah-info-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:8px 10px}
.tah-info-grid span{display:block;font-size:11px;color:#64748B}
.tah-info-grid strong{display:block;font-size:12.5px;color:var(--heading);margin-top:2px}

.tah-empty{padding:40px 20px;text-align:center;color:#64748B;font-size:13.5px}
.tah-denied-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tah-denied-icon{width:44px;height:44px;border-radius:10px;background:#FEE2E2;color:#B91C1C;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tah-denied-card h1{margin:0;font-size:19px;color:var(--heading)}
.tah-denied-card p{margin:4px 0 0;font-size:13px;color:#475569}

@media(max-width:960px){
  .tah-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tah-charts-row{grid-template-columns:1fr}
}
@media(max-width:600px){
  .tah-info-grid{grid-template-columns:1fr}
  .tah-kpi-grid{gap:10px}
}
@media(max-width:390px){
  .tah-kpi-grid{grid-template-columns:1fr}
}
@media print{
  .tah-no-print{display:none!important}
  .tah-card,.tah-kpi-card{box-shadow:none;border-color:#CBD5E1}
}
`;
