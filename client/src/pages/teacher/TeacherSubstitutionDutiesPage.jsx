import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  Calendar,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  History,
  Printer,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Users,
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
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_SCHOOL } from "../../data/mockDemoData.js";
import { subscribeCalendarStore } from "../../data/academicCalendarStore.js";
import { subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import { subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { subscribeSubstitutionStore } from "../../data/substitutionStore.js";
import { subscribeTimetableStore } from "../../data/timetableStore.js";
import { getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import { toIso } from "../../data/teacherMyTimetableService.js";
import { buildTeacherSubstitutionsView } from "../../data/teacherSubstitutionService.js";

function formatTime12(hhmm) {
  if (!hhmm || !String(hhmm).includes(":")) return hhmm || "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sanitizeCell(value) {
  const str = String(value ?? "");
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function dutyStatusTone(status) {
  if (status === "Ongoing") return "amber";
  if (status === "Upcoming") return "blue";
  if (status === "Cancelled") return "neutral";
  if (status === "Holiday") return "danger";
  return "neutral";
}

function attStatusTone(status) {
  if (status === "Marked") return "success";
  if (status === "Pending") return "amber";
  return "neutral";
}

function TeacherAvatar({ initials, bg, color, name }) {
  return (
    <span className="tsd-teacher-cell">
      <span className="tsd-avatar" style={{ background: bg, color }}>
        {initials}
      </span>
      <span>{name}</span>
    </span>
  );
}

export default function TeacherSubstitutionDutiesPage({ teacher, accessContext = null }) {
  const navigate = useNavigate();
  const [storeVersion, setStoreVersion] = useState(0);

  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeSubstitutionStore(bump),
      subscribeTimetableStore(bump),
      subscribeCalendarStore(bump),
      subscribeAttendanceStore(bump),
      subscribeStudentStore(bump),
    ];
    return () => unsubs.forEach((fn) => fn && fn());
  }, []);

  const todayIso = useMemo(() => toIso(new Date()), []);
  const defaultYearId =
    accessContext?.academicYearId ||
    teacher?.academicYearId ||
    DEFAULT_TEACHER_SCOPE.academicYearId;

  const [activeTab, setActiveTab] = useState("ASSIGNED"); // ASSIGNED | REASSIGNED | HISTORY
  const [yearFilter, setYearFilter] = useState(defaultYearId);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dutyTypeFilter, setDutyTypeFilter] = useState("ALL"); // History tab only
  const [cardMode, setCardMode] = useState("ALL"); // ALL | TODAY | UPCOMING | PAST
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [drawerItem, setDrawerItem] = useState(null);
  const [toast, setToast] = useState("");

  const scope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: yearFilter || defaultYearId,
    }),
    [accessContext?.schoolId, accessContext?.branchId, teacher?.schoolId, teacher?.branchId, yearFilter, defaultYearId]
  );

  const context = useMemo(() => {
    void storeVersion;
    const tid = teacher?.teacherId || accessContext?.teacherId || "";
    if (!tid) return null;
    return getTeacherAccessContext(tid, scope);
  }, [teacher?.teacherId, accessContext?.teacherId, scope, storeVersion]);

  const data = useMemo(() => {
    void storeVersion;
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return buildTeacherSubstitutionsView({
      context,
      scope,
      todayIso,
      nowMins,
    });
  }, [context, scope, todayIso, storeVersion]);

  const yearOptions = useMemo(() => {
    const yObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === defaultYearId);
    return yObj
      ? [{ value: yObj.id, label: `${yObj.name}${yObj.isActive ? " · Active" : ""}` }]
      : [{ value: defaultYearId, label: defaultYearId }];
  }, [defaultYearId]);

  const classOptions = useMemo(
    () => [
      { value: "ALL", label: "All Classes" },
      ...(data.filterOptions.classes || []).map((c) => ({ value: c, label: c })),
    ],
    [data.filterOptions.classes]
  );

  const sectionOptions = useMemo(
    () => [
      { value: "ALL", label: "All Sections" },
      ...(data.filterOptions.sections || []).map((s) => ({ value: s, label: `Section ${s}` })),
    ],
    [data.filterOptions.sections]
  );

  const subjectOptions = useMemo(
    () => [
      { value: "ALL", label: "All Subjects" },
      ...(data.filterOptions.subjects || []),
    ],
    [data.filterOptions.subjects]
  );

  const statusOptions = [
    { value: "ALL", label: "All Statuses" },
    { value: "Upcoming", label: "Upcoming" },
    { value: "Ongoing", label: "Ongoing" },
    { value: "Ended", label: "Ended" },
    { value: "Cancelled", label: "Cancelled" },
  ];

  const dutyTypeOptions = [
    { value: "ALL", label: "All Duty Types" },
    { value: "Assigned to Me", label: "Assigned to Me" },
    { value: "My Reassigned Lectures", label: "My Reassigned Lectures" },
  ];

  const activeSourceList = useMemo(() => {
    if (activeTab === "REASSIGNED") return data.reassignedFromMe;
    if (activeTab === "HISTORY") return data.history;
    return data.assignedToMe;
  }, [activeTab, data]);

  const filteredRows = useMemo(() => {
    return activeSourceList.filter((r) => {
      if (fromDate && r.date < fromDate) return false;
      if (toDate && r.date > toDate) return false;
      if (classFilter !== "ALL" && r.className !== classFilter) return false;
      if (sectionFilter !== "ALL" && r.sectionName !== sectionFilter) return false;
      if (subjectFilter !== "ALL" && r.subjectId !== subjectFilter) return false;
      if (statusFilter !== "ALL" && r.dutyStatus !== statusFilter) return false;
      if (activeTab === "HISTORY" && dutyTypeFilter !== "ALL" && r.dutyType !== dutyTypeFilter) return false;
      if (cardMode === "TODAY" && !(r.isAssignedToMe && !r.isCancelled && !r.isHoliday && r.isToday)) return false;
      if (cardMode === "UPCOMING" && !(r.isAssignedToMe && !r.isCancelled && !r.isHoliday && r.isFuture)) return false;
      if (cardMode === "PAST" && !(r.isAssignedToMe && !r.isCancelled && !r.isHoliday && r.isPast)) return false;
      return true;
    });
  }, [activeSourceList, fromDate, toDate, classFilter, sectionFilter, subjectFilter, statusFilter, activeTab, dutyTypeFilter, cardMode]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, fromDate, toDate, classFilter, sectionFilter, subjectFilter, statusFilter, dutyTypeFilter, cardMode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const pagedRows = useMemo(
    () => filteredRows.slice((page - 1) * pageSize, page * pageSize),
    [filteredRows, page, pageSize]
  );

  const activeSchoolName = MOCK_SCHOOL?.name || "PowerStudent School";
  const activeBranchName =
    MOCK_BRANCHES.find((b) => b.id === scope.branchId)?.name || "Main Campus";
  const activeYearName =
    MOCK_ACADEMIC_YEARS.find((y) => y.id === scope.academicYearId)?.name || scope.academicYearId;

  const hasFilters = Boolean(
    fromDate || toDate || classFilter !== "ALL" || sectionFilter !== "ALL" ||
    subjectFilter !== "ALL" || statusFilter !== "ALL" || dutyTypeFilter !== "ALL" || cardMode !== "ALL"
  );

  const handleResetFilters = () => {
    setFromDate("");
    setToDate("");
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setSubjectFilter("ALL");
    setStatusFilter("ALL");
    setDutyTypeFilter("ALL");
    setCardMode("ALL");
  };

  const openPeriodAttendance = (item) => {
    if (!item?.canViewAttendance) return;
    const params = new URLSearchParams({
      date: item.date,
      class: item.className,
      section: item.sectionName,
      subject: item.subjectId,
      period: item.periodId,
    });
    navigate(`/teacher-portal/period-wise-attendance?${params.toString()}`);
  };

  const openClassTimetable = (item) => {
    if (!item) return;
    const params = new URLSearchParams({
      class: item.className,
      section: item.sectionName,
      date: item.date,
    });
    navigate(`/teacher-portal/class-timetable?${params.toString()}`);
  };

  const handleExportExcel = () => {
    if (!filteredRows.length) {
      setToast("No authorized substitution records to export.");
      return;
    }
    const rows = filteredRows.map((r) => ({
      Date: sanitizeCell(r.date),
      Day: sanitizeCell(r.day),
      Period: sanitizeCell(r.periodName),
      Timing: sanitizeCell(`${formatTime12(r.startTime)} - ${formatTime12(r.endTime)}`),
      Class: sanitizeCell(r.className),
      Section: sanitizeCell(r.sectionName),
      Subject: sanitizeCell(r.subjectName),
      "Original Teacher": sanitizeCell(r.originalTeacherName),
      "Substitute Teacher": sanitizeCell(r.substituteTeacherName),
      "Duty Type": sanitizeCell(r.dutyType),
      "Duty Status": sanitizeCell(r.dutyStatus),
      "Attendance Status": sanitizeCell(r.canViewAttendance ? r.attendanceStatus : "Not Applicable"),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Substitutions");
    XLSX.writeFile(wb, `Substitution_Duties_${context?.employeeId || context?.teacherId}_${activeYearName}.xlsx`);
    setToast(`Exported ${rows.length} substitution record${rows.length === 1 ? "" : "s"}.`);
  };

  const handlePrint = () => {
    if (!filteredRows.length) {
      setToast("No authorized substitution records to print.");
      return;
    }
    const trs = filteredRows
      .map(
        (r) => `<tr>
          <td>${escapeHtml(r.date)}</td>
          <td>${escapeHtml(r.periodName)}</td>
          <td>${escapeHtml(formatTime12(r.startTime))} – ${escapeHtml(formatTime12(r.endTime))}</td>
          <td>${escapeHtml(r.className)}-${escapeHtml(r.sectionName)}</td>
          <td>${escapeHtml(r.subjectName)}</td>
          <td>${escapeHtml(r.originalTeacherName)}</td>
          <td>${escapeHtml(r.substituteTeacherName)}</td>
          <td>${escapeHtml(r.dutyType)}</td>
          <td>${escapeHtml(r.dutyStatus)}</td>
        </tr>`
      )
      .join("");
    const win = window.open("", "_blank", "width=1100,height=780");
    if (!win) {
      setToast("Please allow pop-ups to print.");
      return;
    }
    win.document.open();
    win.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>Substitution Duties</title>
      <style>
        @page{size:A4 landscape;margin:12mm;}
        body{font-family:Arial,sans-serif;color:#0f172a;margin:0;}
        h1{margin:0;color:#17365d;font-size:16pt;}
        .meta{font-size:9.5pt;color:#475569;margin:4px 0 12px;}
        table{width:100%;border-collapse:collapse;font-size:8.8pt;}
        th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;}
        th{background:#f8fafc;color:#17365d;}
      </style>
    </head><body>
      <h1>${escapeHtml(activeSchoolName)} — Substitution Duties</h1>
      <div class="meta">${escapeHtml(context?.displayName || "")} (${escapeHtml(context?.employeeId || context?.teacherId)}) · ${escapeHtml(activeBranchName)} · Academic Year ${escapeHtml(activeYearName)} · Tab: ${escapeHtml(activeTab)}</div>
      <table><thead><tr><th>Date</th><th>Period</th><th>Timing</th><th>Class</th><th>Subject</th><th>Original Teacher</th><th>Substitute Teacher</th><th>Duty Type</th><th>Status</th></tr></thead><tbody>${trs}</tbody></table>
    </body></html>`);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
  };

  if (!context?.operationalAllowed) {
    return (
      <div className="tsd-page">
        <div className="tsd-state-card" role="alert">
          <div className="tsd-state-icon"><ShieldAlert size={22} /></div>
          <div>
            <h1>Substitution Duties unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to view substitution duties."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="tsd-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div className="tsd-header">
        <div>
          <h1>Substitution Duties</h1>
          <p>View your assigned substitution duties and reassigned lectures.</p>
        </div>
        <div className="tsd-header-actions">
          <Button variant="secondary" icon={<CalendarDays size={15} />} onClick={() => navigate("/teacher-portal/my-timetable")}>
            My Timetable
          </Button>
          <Button variant="secondary" icon={<Printer size={15} />} onClick={handlePrint}>
            Print
          </Button>
          <Button variant="primary" icon={<FileSpreadsheet size={15} />} onClick={handleExportExcel}>
            Export Excel
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="tsd-kpi-grid">
        {[
          {
            key: "TODAY",
            label: "Today's Duties",
            value: data.summary.todayDuties,
            icon: Calendar,
            bg: "#EFF6FF",
            color: "#1D4ED8",
            onClick: () => { setActiveTab("ASSIGNED"); setCardMode((p) => (p === "TODAY" ? "ALL" : "TODAY")); },
          },
          {
            key: "UPCOMING",
            label: "Upcoming Duties",
            value: data.summary.upcomingDuties,
            icon: Clock,
            bg: "#FFF7ED",
            color: "#C2410C",
            onClick: () => { setActiveTab("ASSIGNED"); setCardMode((p) => (p === "UPCOMING" ? "ALL" : "UPCOMING")); },
          },
          {
            key: "REASSIGNED",
            label: "My Reassigned Lectures",
            value: data.summary.reassignedLectures,
            icon: Repeat,
            bg: "#F3E8FF",
            color: "#6D28D9",
            onClick: () => { setActiveTab("REASSIGNED"); setCardMode("ALL"); },
          },
          {
            key: "PAST",
            label: "Past Duties",
            value: data.summary.pastDuties,
            icon: CheckCircle2,
            bg: "#ECFDF5",
            color: "#047857",
            onClick: () => { setActiveTab("HISTORY"); setCardMode((p) => (p === "PAST" ? "ALL" : "PAST")); },
          },
        ].map(({ key, label, value, icon: Icon, bg, color, onClick }) => (
          <button
            key={key}
            type="button"
            className={`tsd-kpi-card ${(cardMode === key || (key === "REASSIGNED" && activeTab === "REASSIGNED")) ? "active" : ""}`}
            onClick={onClick}
          >
            <div>
              <div className="tsd-kpi-label">{label}</div>
              <div className="tsd-kpi-value">{value}</div>
            </div>
            <div className="tsd-kpi-icon" style={{ background: bg, color }}>
              <Icon size={20} />
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="tsd-filter-card">
        <div className="tsd-filter-grid">
          <div>
            <label>Academic Year</label>
            <SearchableSelect ariaLabel="Academic Year" options={yearOptions} value={yearFilter} onChange={(v) => setYearFilter(v || defaultYearId)} />
          </div>
          <div>
            <label>Date From</label>
            <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div>
            <label>Date To</label>
            <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect ariaLabel="Class" options={classOptions} value={classFilter} onChange={(v) => setClassFilter(v || "ALL")} />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect ariaLabel="Section" options={sectionOptions} value={sectionFilter} onChange={(v) => setSectionFilter(v || "ALL")} />
          </div>
          <div>
            <label>Subject</label>
            <SearchableSelect ariaLabel="Subject" options={subjectOptions} value={subjectFilter} onChange={(v) => setSubjectFilter(v || "ALL")} />
          </div>
          <div>
            <label>Status</label>
            <SearchableSelect ariaLabel="Status" options={statusOptions} value={statusFilter} onChange={(v) => setStatusFilter(v || "ALL")} />
          </div>
          {activeTab === "HISTORY" && (
            <div>
              <label>Duty Type</label>
              <SearchableSelect ariaLabel="Duty Type" options={dutyTypeOptions} value={dutyTypeFilter} onChange={(v) => setDutyTypeFilter(v || "ALL")} />
            </div>
          )}
          <Button variant="secondary" style={{ height: 38, whiteSpace: "nowrap" }} icon={<RotateCcw size={14} />} onClick={handleResetFilters}>
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Main Card with Tabs */}
      <section className="tsd-card">
        <div className="tsd-tabs" role="tablist" aria-label="Substitution Duties Tabs">
          {[
            { id: "ASSIGNED", label: "Assigned to Me", count: data.assignedToMe.length },
            { id: "REASSIGNED", label: "My Reassigned Lectures", count: data.reassignedFromMe.length },
            { id: "HISTORY", label: "Substitution History", count: data.history.length },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className={`tsd-tab ${activeTab === t.id ? "active" : ""}`}
              onClick={() => { setActiveTab(t.id); setCardMode("ALL"); }}
            >
              {t.label} <span className="tsd-tab-count">{t.count}</span>
            </button>
          ))}
        </div>

        <div className="tsd-subhead">
          <strong>
            {activeTab === "ASSIGNED"
              ? "My Substitution Duties"
              : activeTab === "REASSIGNED"
              ? "My Reassigned Lectures"
              : "Substitution History"}
          </strong>
          <span className="tsd-muted">Showing {filteredRows.length} record{filteredRows.length === 1 ? "" : "s"}</span>
        </div>

        {pagedRows.length === 0 ? (
          <div className="tsd-empty">
            <History size={30} style={{ opacity: 0.35, marginBottom: 8 }} />
            <div>
              {hasFilters
                ? "No substitution records match your filters."
                : activeTab === "ASSIGNED"
                ? "No substitution duties are assigned to you."
                : activeTab === "REASSIGNED"
                ? "None of your lectures have been reassigned."
                : "No substitution history is available."}
            </div>
          </div>
        ) : (
          <div className="tsd-table-wrap">
            <table className="tsd-table">
              <thead>
                {activeTab === "ASSIGNED" && (
                  <tr>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Period</th>
                    <th>Time</th>
                    <th>Class &amp; Section</th>
                    <th>Subject</th>
                    <th>Original Teacher</th>
                    <th>Room</th>
                    <th>Duty Status</th>
                    <th>Attendance</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                )}
                {activeTab === "REASSIGNED" && (
                  <tr>
                    <th>Date</th>
                    <th>Day</th>
                    <th>Period</th>
                    <th>Time</th>
                    <th>Class &amp; Section</th>
                    <th>Subject</th>
                    <th>Substitute Teacher</th>
                    <th>Room</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                )}
                {activeTab === "HISTORY" && (
                  <tr>
                    <th>Date</th>
                    <th>Period</th>
                    <th>Class &amp; Section</th>
                    <th>Subject</th>
                    <th>Original Teacher</th>
                    <th>Substitute Teacher</th>
                    <th>Duty Type</th>
                    <th>Attendance</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {pagedRows.map((row) => (
                  <tr key={row.id} className={row.isOngoing ? "tsd-ongoing-row" : ""}>
                    <td className="tsd-nowrap"><strong>{row.date}</strong></td>
                    {activeTab !== "HISTORY" && <td className="tsd-nowrap">{row.day}</td>}
                    <td><strong>{row.periodName}</strong></td>
                    {activeTab !== "HISTORY" && (
                      <td className="tsd-nowrap">{formatTime12(row.startTime)} – {formatTime12(row.endTime)}</td>
                    )}
                    <td className="tsd-nowrap">{row.className} - {row.sectionName}</td>
                    <td><strong>{row.subjectName}</strong></td>
                    {(activeTab === "ASSIGNED" || activeTab === "HISTORY") && (
                      <td>
                        <TeacherAvatar
                          initials={row.originalTeacherInitials}
                          bg={row.originalTeacherAvatarBg}
                          color={row.originalTeacherAvatarColor}
                          name={row.originalTeacherName}
                        />
                      </td>
                    )}
                    {(activeTab === "REASSIGNED" || activeTab === "HISTORY") && (
                      <td>
                        <TeacherAvatar
                          initials={row.substituteTeacherInitials}
                          bg={row.substituteTeacherAvatarBg}
                          color={row.substituteTeacherAvatarColor}
                          name={row.substituteTeacherName}
                        />
                      </td>
                    )}
                    {activeTab !== "HISTORY" && <td>{row.room || "—"}</td>}
                    {activeTab === "HISTORY" && (
                      <td>
                        <StatusBadge tone={row.isAssignedToMe ? "purple" : "blue"}>
                          {row.dutyType}
                        </StatusBadge>
                      </td>
                    )}
                    {activeTab !== "REASSIGNED" && (
                      <td>
                        {row.canViewAttendance ? (
                          <StatusBadge tone={attStatusTone(row.attendanceStatus)}>
                            {row.attendanceStatus}
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="neutral">Locked</StatusBadge>
                        )}
                      </td>
                    )}
                    <td>
                      <StatusBadge tone={dutyStatusTone(row.dutyStatus)}>
                        {row.dutyStatus}
                      </StatusBadge>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setDrawerItem(row)}>
                          View Details
                        </Button>
                        {activeTab === "REASSIGNED" && (
                          <Button size="sm" variant="secondary" onClick={() => openClassTimetable(row)}>
                            View Timetable
                          </Button>
                        )}
                        {activeTab !== "REASSIGNED" && row.canViewAttendance && !row.isFuture && (
                          <Button
                            size="sm"
                            variant={row.attendance?.marked ? "secondary" : "primary"}
                            onClick={() => openPeriodAttendance(row)}
                          >
                            {row.attendance?.marked ? "View Attendance" : "Mark Attendance"}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredRows.length > pageSize && (
          <div style={{ padding: "12px 16px", borderTop: "1px solid #E2E8F0" }}>
            <Pagination
              page={page}
              totalPages={totalPages}
              total={filteredRows.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
            />
          </div>
        )}
      </section>

      {/* Substitution Details Drawer */}
      <SideDrawer
        open={Boolean(drawerItem)}
        title={drawerItem ? `${drawerItem.subjectName} — Substitution` : "Substitution Details"}
        subtitle={drawerItem ? `${drawerItem.className} - Section ${drawerItem.sectionName} · ${drawerItem.date} (${drawerItem.periodName})` : ""}
        onClose={() => setDrawerItem(null)}
        footer={
          drawerItem ? (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <Button variant="secondary" onClick={() => setDrawerItem(null)}>Close</Button>
              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="secondary" onClick={() => openClassTimetable(drawerItem)}>
                  View Timetable
                </Button>
                {drawerItem.canViewAttendance && !drawerItem.isFuture && (
                  <Button variant="primary" icon={<CalendarCheck size={14} />} onClick={() => openPeriodAttendance(drawerItem)}>
                    {drawerItem.attendance?.marked ? "View Attendance" : "Mark Attendance"}
                  </Button>
                )}
              </div>
            </div>
          ) : null
        }
      >
        {drawerItem && (
          <div className="tsd-drawer-body">
            <div className="tsd-drawer-section">
              <h4>Duty Information</h4>
              <div className="tsd-kv"><span>Reference</span><strong>{drawerItem.id}</strong></div>
              <div className="tsd-kv"><span>Academic Year</span><strong>{activeYearName}</strong></div>
              <div className="tsd-kv"><span>Branch</span><strong>{activeBranchName}</strong></div>
              <div className="tsd-kv"><span>Date &amp; Day</span><strong>{drawerItem.date} ({drawerItem.day})</strong></div>
              <div className="tsd-kv">
                <span>Duty Status</span>
                <StatusBadge tone={dutyStatusTone(drawerItem.dutyStatus)}>{drawerItem.dutyStatus}</StatusBadge>
              </div>
            </div>

            <div className="tsd-drawer-section">
              <h4>Lecture Information</h4>
              <div className="tsd-kv"><span>Class &amp; Section</span><strong>{drawerItem.className} - Section {drawerItem.sectionName}</strong></div>
              <div className="tsd-kv"><span>Subject</span><strong>{drawerItem.subjectName}{drawerItem.subjectCode ? ` (${drawerItem.subjectCode})` : ""}</strong></div>
              <div className="tsd-kv"><span>Period</span><strong>{drawerItem.periodName}</strong></div>
              <div className="tsd-kv"><span>Timing</span><strong>{formatTime12(drawerItem.startTime)} – {formatTime12(drawerItem.endTime)} ({drawerItem.duration} min)</strong></div>
              {drawerItem.room && <div className="tsd-kv"><span>Room</span><strong>{drawerItem.room}</strong></div>}
            </div>

            <div className="tsd-drawer-section">
              <h4>Teacher Information</h4>
              <div className="tsd-kv">
                <span>Original Teacher</span>
                <TeacherAvatar
                  initials={drawerItem.originalTeacherInitials}
                  bg={drawerItem.originalTeacherAvatarBg}
                  color={drawerItem.originalTeacherAvatarColor}
                  name={drawerItem.originalTeacherName}
                />
              </div>
              <div className="tsd-kv">
                <span>Substitute Teacher</span>
                <TeacherAvatar
                  initials={drawerItem.substituteTeacherInitials}
                  bg={drawerItem.substituteTeacherAvatarBg}
                  color={drawerItem.substituteTeacherAvatarColor}
                  name={drawerItem.substituteTeacherName}
                />
              </div>
              {drawerItem.assignedAt && (
                <div className="tsd-kv"><span>Assigned On</span><strong>{new Date(drawerItem.assignedAt).toLocaleDateString("en-IN")}</strong></div>
              )}
              {drawerItem.assignedBy && (
                <div className="tsd-kv"><span>Assigned By</span><strong>{drawerItem.assignedBy}</strong></div>
              )}
            </div>

            {drawerItem.canViewAttendance && (
              <div className="tsd-drawer-section">
                <h4>Attendance Summary</h4>
                <div className="tsd-kv">
                  <span><Users size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Total Students</span>
                  <strong>{drawerItem.studentCount ?? 0}</strong>
                </div>
                <div className="tsd-kv">
                  <span>Attendance Status</span>
                  <StatusBadge tone={attStatusTone(drawerItem.attendanceStatus)}>{drawerItem.attendanceStatus}</StatusBadge>
                </div>
                {drawerItem.attendance?.marked && (
                  <div className="tsd-att-mini-grid">
                    <div><span>Present</span><strong style={{ color: "#15803D" }}>{drawerItem.attendance.present}</strong></div>
                    <div><span>Absent</span><strong style={{ color: "#DC2626" }}>{drawerItem.attendance.absent}</strong></div>
                    <div><span>On Leave</span><strong style={{ color: "#7C3AED" }}>{drawerItem.attendance.leave}</strong></div>
                    <div><span>Late</span><strong style={{ color: "#EA580C" }}>{drawerItem.attendance.late}</strong></div>
                  </div>
                )}
              </div>
            )}

            {drawerItem.timeline.length > 0 && (
              <div className="tsd-drawer-section">
                <h4>Duty Timeline</h4>
                <div className="tsd-timeline">
                  {drawerItem.timeline.map((ev, idx) => (
                    <div key={`${ev.action}-${idx}`} className="tsd-tl-item">
                      <strong>{ev.action}</strong>
                      <span>
                        {ev.at ? new Date(ev.at).toLocaleString("en-IN") : "—"}
                        {ev.by ? ` · ${ev.by}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </SideDrawer>

      <style>{styles}</style>
    </div>
  );
}

const styles = `
  .tsd-page { display: flex; flex-direction: column; gap: 16px; padding-bottom: 28px; }
  .tsd-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .tsd-header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: var(--heading, #17365D); }
  .tsd-header p { margin: 4px 0 0; font-size: 13.5px; color: var(--text-muted, #64748B); }
  .tsd-header-actions { display: flex; gap: 8px; flex-wrap: wrap; }

  .tsd-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 960px) { .tsd-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 520px) { .tsd-kpi-grid { grid-template-columns: 1fr; } }
  .tsd-kpi-card {
    background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
    padding: 16px 18px; display: flex; align-items: center; justify-content: space-between;
    text-align: left; cursor: pointer;
    transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease;
  }
  .tsd-kpi-card:hover { transform: translateY(-2px); border-color: #93C5FD; box-shadow: 0 8px 18px rgba(29, 78, 216, 0.10); }
  .tsd-kpi-card.active { border-color: #1D4ED8; box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.12); }
  .tsd-kpi-label { font-size: 12.5px; font-weight: 600; color: #64748B; }
  .tsd-kpi-value { font-size: 26px; font-weight: 700; color: #0F172A; margin-top: 4px; line-height: 1.1; }
  .tsd-kpi-icon { width: 42px; height: 42px; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0; }

  .tsd-filter-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px 16px; }
  .tsd-filter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; align-items: end; }
  .tsd-filter-grid label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 5px; }

  .tsd-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; }
  .tsd-tabs { display: flex; gap: 4px; padding: 0 16px; border-bottom: 1px solid #E2E8F0; overflow-x: auto; }
  .tsd-tab {
    background: none; border: none; border-bottom: 2px solid transparent; padding: 13px 14px;
    font-size: 13.5px; font-weight: 600; color: #64748B; cursor: pointer; white-space: nowrap;
    display: inline-flex; align-items: center; gap: 7px;
  }
  .tsd-tab.active { color: #1D4ED8; border-bottom-color: #1D4ED8; }
  .tsd-tab-count { background: #F1F5F9; color: #475569; font-size: 11px; font-weight: 700; padding: 1px 7px; border-radius: 999px; }
  .tsd-tab.active .tsd-tab-count { background: #EFF6FF; color: #1D4ED8; }

  .tsd-subhead { padding: 12px 16px; border-bottom: 1px solid #F1F5F9; display: flex; justify-content: space-between; align-items: center; font-size: 13.5px; color: #17365D; }
  .tsd-muted { color: #64748B; font-size: 12.5px; }

  .tsd-table-wrap { overflow-x: auto; }
  .tsd-table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 900px; }
  .tsd-table th { background: #F8FAFC; color: #475569; font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; padding: 11px 12px; border-bottom: 1px solid #E2E8F0; text-align: left; }
  .tsd-table td { padding: 11px 12px; border-bottom: 1px solid #F1F5F9; color: #1E293B; vertical-align: middle; }
  .tsd-table tbody tr:hover { background: #F8FAFC; }
  .tsd-ongoing-row { background: #FFFBEB; }
  .tsd-nowrap { white-space: nowrap; }

  .tsd-teacher-cell { display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
  .tsd-avatar { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 10.5px; font-weight: 700; flex-shrink: 0; }

  .tsd-empty { padding: 48px 20px; text-align: center; color: #64748B; font-size: 13.5px; font-weight: 600; }
  .tsd-state-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 24px; display: flex; gap: 14px; align-items: flex-start; }
  .tsd-state-icon { width: 42px; height: 42px; border-radius: 10px; background: #FEF2F2; color: #DC2626; display: grid; place-items: center; flex-shrink: 0; }
  .tsd-state-card h1 { margin: 0 0 4px; font-size: 18px; color: #0F172A; }
  .tsd-state-card p { margin: 0; font-size: 13.5px; color: #64748B; }

  .tsd-drawer-body { display: flex; flex-direction: column; gap: 16px; }
  .tsd-drawer-section { border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px 16px; background: #FFFFFF; }
  .tsd-drawer-section h4 { margin: 0 0 10px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #17365D; }
  .tsd-kv { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px solid #F1F5F9; font-size: 13px; }
  .tsd-kv:last-child { border-bottom: none; }
  .tsd-kv > span { color: #64748B; }
  .tsd-kv > strong { color: #0F172A; text-align: right; }
  .tsd-att-mini-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; }
  .tsd-att-mini-grid > div { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px; text-align: center; }
  .tsd-att-mini-grid span { display: block; font-size: 11px; color: #64748B; }
  .tsd-att-mini-grid strong { display: block; font-size: 16px; margin-top: 2px; }

  .tsd-timeline { display: flex; flex-direction: column; gap: 10px; }
  .tsd-tl-item { border-left: 2px solid #93C5FD; padding-left: 10px; }
  .tsd-tl-item strong { display: block; font-size: 13px; color: #0F172A; }
  .tsd-tl-item span { display: block; font-size: 11.5px; color: #64748B; margin-top: 1px; }
`;
