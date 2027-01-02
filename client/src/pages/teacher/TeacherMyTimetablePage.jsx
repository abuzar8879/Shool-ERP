import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Download,
  Eye,
  Printer,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  SideDrawer,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_SCHOOL } from "../../data/mockDemoData.js";
import { subscribeCalendarStore } from "../../data/academicCalendarStore.js";
import { subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import { subscribeSubstitutionStore } from "../../data/substitutionStore.js";
import { subscribeTimetableStore } from "../../data/timetableStore.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import { getTeacherAccessContext } from "../../data/teacherAccessService.js";
import {
  buildPersonalWeeklyTimetable,
  getMondayIso,
  shiftDaysIso,
  toIso,
} from "../../data/teacherMyTimetableService.js";

const PASTELS = [
  { bg: "#dbeafe", border: "#93c5fd", text: "#1e3a8a" },
  { bg: "#dcfce7", border: "#86efac", text: "#14532d" },
  { bg: "#fef3c7", border: "#fcd34d", text: "#78350f" },
  { bg: "#f3e8ff", border: "#d8b4fe", text: "#581c87" },
  { bg: "#e0e7ff", border: "#a5b4fc", text: "#312e81" },
  { bg: "#fce7f3", border: "#f9a8d4", text: "#831843" },
  { bg: "#ccfbf1", border: "#5eead4", text: "#134e4a" },
];

function pastel(id) {
  let h = 0;
  const s = String(id || "");
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % PASTELS.length;
  return PASTELS[h];
}

function formatTime12(hhmm) {
  if (!hhmm || !String(hhmm).includes(":")) return hhmm || "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

export default function TeacherMyTimetablePage({ teacher, accessContext = null }) {
  const navigate = useNavigate();
  const [storeVersion, setStoreVersion] = useState(0);

  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeTimetableStore(bump),
      subscribeSubstitutionStore(bump),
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

  const [selectedYearId, setSelectedYearId] = useState(defaultYearId);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [classFilter, setClassFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [activeTab, setActiveTab] = useState("WEEKLY"); // WEEKLY | DAILY
  const [drawerEntry, setDrawerEntry] = useState(null);
  const [toast, setToast] = useState("");

  const weekStartIso = useMemo(() => getMondayIso(selectedDate), [selectedDate]);

  const scope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: selectedYearId || defaultYearId,
    }),
    [accessContext?.schoolId, accessContext?.branchId, teacher?.schoolId, teacher?.branchId, selectedYearId, defaultYearId]
  );

  const context = useMemo(() => {
    void storeVersion;
    const tid = teacher?.teacherId || accessContext?.teacherId || "";
    if (!tid) return null;
    return getTeacherAccessContext(tid, scope);
  }, [teacher?.teacherId, accessContext?.teacherId, scope, storeVersion]);

  const yearOptions = useMemo(() => {
    const yObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === defaultYearId);
    return yObj
      ? [{ value: yObj.id, label: `${yObj.name}${yObj.isActive ? " · Active" : ""}` }]
      : [{ value: defaultYearId, label: defaultYearId }];
  }, [defaultYearId]);

  const activeSchoolName = MOCK_SCHOOL?.name || "PowerStudent School";
  const activeBranchName =
    MOCK_BRANCHES.find((b) => b.id === scope.branchId)?.name || "Main Campus";
  const activeYearName =
    MOCK_ACADEMIC_YEARS.find((y) => y.id === scope.academicYearId)?.name || scope.academicYearId;

  const timetableData = useMemo(() => {
    void storeVersion;
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return buildPersonalWeeklyTimetable({
      teacherId: context?.operationalAllowed ? context.teacherId : "",
      scope,
      weekStartIso,
      todayIso,
      nowMins,
      classFilter,
      subjectFilter,
    });
  }, [context, scope, weekStartIso, todayIso, classFilter, subjectFilter, storeVersion]);

  const weekLabel = useMemo(() => {
    const dates = timetableData.weekDates || [];
    if (!dates.length) return "";
    const fmt = (d) =>
      d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    return `${fmt(dates[0].date)} – ${fmt(dates[dates.length - 1].date)}`;
  }, [timetableData.weekDates]);

  const classOptions = useMemo(
    () => [
      { value: "ALL", label: "All Classes" },
      ...(timetableData.filterOptions.classes || []).map((c) => ({ value: c, label: c })),
    ],
    [timetableData.filterOptions.classes]
  );

  const subjectOptions = useMemo(
    () => [
      { value: "ALL", label: "All Subjects" },
      ...(timetableData.filterOptions.subjects || []),
    ],
    [timetableData.filterOptions.subjects]
  );

  const selectedDayMeta = useMemo(() => {
    const found = timetableData.weekDates.find((w) => w.iso === selectedDate);
    if (found) return found;
    const d = new Date(`${selectedDate}T00:00:00`);
    return {
      iso: selectedDate,
      dayName: Number.isNaN(d.getTime())
        ? ""
        : d.toLocaleDateString("en-US", { weekday: "long" }),
      date: d,
      shortDate: Number.isNaN(d.getTime())
        ? selectedDate
        : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    };
  }, [timetableData.weekDates, selectedDate]);

  const dailyLectures = useMemo(() => {
    const list = timetableData.dailyLecturesByIso[selectedDate] || [];
    return list.filter((e) => e.matchesFilter);
  }, [timetableData.dailyLecturesByIso, selectedDate]);

  const openPeriodAttendance = (entry) => {
    if (!entry) return;
    const params = new URLSearchParams({
      date: entry.date,
      class: entry.className,
      section: entry.sectionName,
      subject: entry.subjectId,
      period: entry.periodId,
    });
    navigate(`/teacher-portal/period-wise-attendance?${params.toString()}`);
  };

  const handleResetFilters = () => {
    setSelectedDate(todayIso);
    setClassFilter("ALL");
    setSubjectFilter("ALL");
  };

  const handlePrintOrPdf = (isPdf = false) => {
    if (!context?.teacherId) return;
    const title = `My_Timetable_${context.employeeId || context.teacherId}_${activeYearName}`;
    const dates = timetableData.weekDates || [];
    const head = dates
      .map(
        (wd) =>
          `<th>${escapeHtml(wd.dayName)}<br/><small>${escapeHtml(wd.shortDate)}</small></th>`
      )
      .join("");
    const bodyRows = (timetableData.rows || [])
      .map((row) => {
        const p = row.period;
        if (row.isBreak) {
          return `<tr><td colspan="${dates.length + 1}" style="background:#f1f5f9;text-align:center;font-weight:700;color:#475569;">${escapeHtml(p.name)} · ${escapeHtml(p.startTime)}–${escapeHtml(p.endTime)}</td></tr>`;
        }
        const cells = row.cells
          .map((cell) => {
            if (cell.state === "HOLIDAY") {
              return `<td style="background:#fef2f2;color:#991b1b;text-align:center;font-weight:600;">${escapeHtml(cell.holidayLabel)}</td>`;
            }
            if (cell.state === "FREE") {
              return `<td style="color:#94a3b8;text-align:center;">Free</td>`;
            }
            return `<td>${cell.entries
              .map((e) => {
                const tag =
                  e.kind === "SUBSTITUTION"
                    ? " [Substitution]"
                    : e.kind === "REASSIGNED"
                    ? " [Substituted]"
                    : e.kind === "CANCELLED"
                    ? " [Cancelled]"
                    : "";
                return `<div style="margin-bottom:3px;"><strong>${escapeHtml(e.subjectName)}${escapeHtml(tag)}</strong><br/><small>${escapeHtml(e.className)}-${escapeHtml(e.sectionName)}</small></div>`;
              })
              .join("")}</td>`;
          })
          .join("");
        return `<tr><td style="background:#f8fafc;"><strong>${escapeHtml(p.name)}</strong><br/><small>${escapeHtml(p.startTime)}–${escapeHtml(p.endTime)}</small></td>${cells}</tr>`;
      })
      .join("");

    const win = window.open("", "_blank", "width=1120,height=820");
    if (!win) {
      setToast("Please allow pop-ups to print or download PDF.");
      return;
    }
    win.document.open();
    win.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title>
      <style>
        @page{size:A4 landscape;margin:12mm;}
        body{font-family:Arial,sans-serif;color:#0f172a;margin:0;}
        h1{margin:0;color:#17365d;font-size:16pt;}
        .meta{font-size:9.5pt;color:#475569;margin:4px 0 12px;}
        table{width:100%;border-collapse:collapse;font-size:8.8pt;}
        th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;vertical-align:top;}
        th{background:#f8fafc;color:#17365d;}
      </style>
    </head><body>
      <h1>${escapeHtml(activeSchoolName)} — My Timetable</h1>
      <div class="meta">${escapeHtml(context.displayName || teacher?.displayName || "")} (${escapeHtml(context.employeeId || context.teacherId)}) · ${escapeHtml(activeBranchName)} · ${escapeHtml(activeYearName)} · Week: ${escapeHtml(weekLabel)}</div>
      <table><thead><tr><th>Period / Time</th>${head}</tr></thead><tbody>${bodyRows}</tbody></table>
    </body></html>`);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    if (isPdf) setToast(`Use "Save as PDF" in the print dialog: ${title}.pdf`);
  };

  if (!context?.operationalAllowed) {
    return (
      <div className="tmt-page">
        <div className="tmt-state-card" role="alert">
          <div className="tmt-state-icon"><ShieldAlert size={22} /></div>
          <div>
            <h1>My Timetable unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to view your personal timetable."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="tmt-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div className="tmt-header">
        <div>
          <h1>My Timetable</h1>
          <p>View your weekly and daily teaching schedule, substitution duties, and period timings.</p>
        </div>
        <div className="tmt-header-actions">
          <Button variant="secondary" icon={<Printer size={15} />} onClick={() => handlePrintOrPdf(false)}>
            Print
          </Button>
          <Button variant="primary" icon={<Download size={15} />} onClick={() => handlePrintOrPdf(true)}>
            Download PDF
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="tmt-kpi-grid">
        {[
          {
            label: "Today's Lectures",
            value: timetableData.summary.todayLectures,
            icon: CalendarCheck,
            bg: "#EFF6FF",
            color: "#1D4ED8",
            onClick: () => { setSelectedDate(todayIso); setActiveTab("DAILY"); },
          },
          {
            label: "Weekly Lectures",
            value: timetableData.summary.weeklyLectures,
            icon: CalendarDays,
            bg: "#ECFDF5",
            color: "#047857",
            onClick: () => setActiveTab("WEEKLY"),
          },
          {
            label: "Free Periods",
            value: timetableData.summary.freePeriods,
            icon: Coffee,
            bg: "#FFF7ED",
            color: "#C2410C",
            onClick: () => setActiveTab("WEEKLY"),
          },
          {
            label: "Substitution Duties",
            value: timetableData.summary.substitutionDuties,
            icon: Repeat,
            bg: "#F3E8FF",
            color: "#6D28D9",
            onClick: () => setActiveTab("WEEKLY"),
          },
        ].map(({ label, value, icon: Icon, bg, color, onClick }) => (
          <button key={label} type="button" className="tmt-kpi-card" onClick={onClick}>
            <div>
              <div className="tmt-kpi-label">{label}</div>
              <div className="tmt-kpi-value">{value}</div>
            </div>
            <div className="tmt-kpi-icon" style={{ background: bg, color }}>
              <Icon size={20} />
            </div>
          </button>
        ))}
      </div>

      {/* Filter & Week Navigation Bar */}
      <div className="tmt-filter-card">
        <div className="tmt-filter-grid">
          <div>
            <label>Academic Year</label>
            <SearchableSelect
              ariaLabel="Academic Year"
              options={yearOptions}
              value={selectedYearId}
              onChange={(v) => setSelectedYearId(v || defaultYearId)}
            />
          </div>
          <div>
            <label>Select Date</label>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || todayIso)}
            />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect
              ariaLabel="Class"
              options={classOptions}
              value={classFilter}
              onChange={(v) => setClassFilter(v || "ALL")}
            />
          </div>
          <div>
            <label>Subject</label>
            <SearchableSelect
              ariaLabel="Subject"
              options={subjectOptions}
              value={subjectFilter}
              onChange={(v) => setSubjectFilter(v || "ALL")}
            />
          </div>
          <Button
            variant="secondary"
            style={{ height: 38, whiteSpace: "nowrap" }}
            icon={<RotateCcw size={14} />}
            onClick={handleResetFilters}
          >
            Reset Filters
          </Button>
        </div>

        <div className="tmt-week-bar">
          <div className="tmt-week-nav">
            <button
              type="button"
              className="tmt-icon-btn"
              onClick={() => setSelectedDate((prev) => shiftDaysIso(prev, -7))}
              aria-label="Previous week"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="tmt-week-label">
              <Calendar size={14} /> {weekLabel}
            </span>
            <button
              type="button"
              className="tmt-icon-btn"
              onClick={() => setSelectedDate((prev) => shiftDaysIso(prev, 7))}
              aria-label="Next week"
            >
              <ChevronRight size={16} />
            </button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setSelectedDate(todayIso)}
            >
              Today
            </Button>
          </div>

          <div className="tmt-legend">
            <span><i style={{ background: "#dbeafe", borderColor: "#93c5fd" }} /> Regular</span>
            <span><i style={{ background: "#f3e8ff", borderColor: "#c084fc" }} /> Substitution</span>
            <span><i style={{ background: "#fef3c7", borderColor: "#fcd34d" }} /> Substituted</span>
            <span><i style={{ background: "#f8fafc", borderColor: "#e2e8f0" }} /> Free</span>
            <span><i style={{ background: "#fef2f2", borderColor: "#fca5a5" }} /> Holiday</span>
          </div>
        </div>
      </div>

      {/* Tabs + Main Timetable Card */}
      <section className="tmt-card">
        <div className="tmt-tabs" role="tablist" aria-label="Timetable View">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "WEEKLY"}
            className={`tmt-tab ${activeTab === "WEEKLY" ? "active" : ""}`}
            onClick={() => setActiveTab("WEEKLY")}
          >
            Weekly View
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "DAILY"}
            className={`tmt-tab ${activeTab === "DAILY" ? "active" : ""}`}
            onClick={() => setActiveTab("DAILY")}
          >
            Daily View · {selectedDayMeta.dayName} ({selectedDayMeta.shortDate})
          </button>
        </div>

        {activeTab === "WEEKLY" ? (
          <div className="tmt-table-wrap">
            <table className="tmt-grid">
              <thead>
                <tr>
                  <th className="tmt-period-col">Period / Time</th>
                  {timetableData.weekDates.map((wd) => {
                    const isToday = wd.iso === todayIso;
                    return (
                      <th
                        key={wd.iso}
                        className={isToday ? "tmt-today-th" : ""}
                        onClick={() => {
                          setSelectedDate(wd.iso);
                          setActiveTab("DAILY");
                        }}
                        title={`View ${wd.dayName} schedule`}
                      >
                        <div className="tmt-day-name">
                          {wd.dayName}
                          {isToday && <span className="tmt-today-pill">Today</span>}
                        </div>
                        <div className="tmt-day-date">{wd.shortDate}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {timetableData.rows.map((row) => {
                  const p = row.period;
                  if (row.isBreak) {
                    return (
                      <tr key={p.id}>
                        <td colSpan={timetableData.weekDates.length + 1} className="tmt-break-cell">
                          <Coffee size={13} /> {p.name.toUpperCase()} · {formatTime12(p.startTime)} – {formatTime12(p.endTime)}
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={p.id}>
                      <td className="tmt-period-cell">
                        <div className="tmt-period-name">{p.name}</div>
                        <div className="tmt-period-time">
                          {formatTime12(p.startTime)} – {formatTime12(p.endTime)}
                        </div>
                      </td>
                      {row.cells.map((cell) => {
                        if (cell.state === "HOLIDAY") {
                          return (
                            <td key={cell.iso} className="tmt-holiday-cell">
                              {cell.holidayLabel}
                            </td>
                          );
                        }
                        if (cell.state === "FREE") {
                          return (
                            <td key={cell.iso} className="tmt-free-cell">
                              Free Period
                            </td>
                          );
                        }
                        return (
                          <td
                            key={cell.iso}
                            className={`tmt-slot-cell ${cell.iso === todayIso ? "tmt-today-col" : ""}`}
                          >
                            {cell.entries.map((entry) => {
                              const pal = pastel(entry.subjectId);
                              const isSub = entry.kind === "SUBSTITUTION";
                              const isReassigned = entry.kind === "REASSIGNED";
                              const isCancelled = entry.kind === "CANCELLED";
                              const bg = isSub
                                ? "#f3e8ff"
                                : isReassigned
                                ? "#fffbeb"
                                : isCancelled
                                ? "#fef2f2"
                                : pal.bg;
                              const border = entry.isOngoing
                                ? "#1d4ed8"
                                : isSub
                                ? "#c084fc"
                                : isReassigned
                                ? "#fcd34d"
                                : isCancelled
                                ? "#fca5a5"
                                : pal.border;
                              const color = isSub
                                ? "#5b21b6"
                                : isReassigned
                                ? "#92400e"
                                : isCancelled
                                ? "#991b1b"
                                : pal.text;

                              return (
                                <button
                                  key={entry.key}
                                  type="button"
                                  className={`tmt-slot-btn ${entry.isOngoing ? "ongoing" : ""} ${!entry.matchesFilter ? "dimmed" : ""}`}
                                  style={{ background: bg, borderColor: border }}
                                  onClick={() => setDrawerEntry(entry)}
                                >
                                  <div className="tmt-slot-top">
                                    <span className="tmt-slot-subject" style={{ color }}>
                                      {entry.subjectName}
                                    </span>
                                    {entry.isOngoing && <span className="tmt-live-dot" title="Ongoing Lecture" />}
                                  </div>
                                  <div className="tmt-slot-meta">
                                    {entry.className} - {entry.sectionName}
                                  </div>
                                  {isSub && (
                                    <div className="tmt-slot-tag sub">Substitution</div>
                                  )}
                                  {isReassigned && (
                                    <div className="tmt-slot-tag reassigned">
                                      Substituted · {entry.substituteTeacherName || "Reassigned"}
                                    </div>
                                  )}
                                  {isCancelled && (
                                    <div className="tmt-slot-tag cancelled">Cancelled</div>
                                  )}
                                </button>
                              );
                            })}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Daily View Table */
          <div className="tmt-table-wrap">
            {dailyLectures.length === 0 ? (
              <div className="tmt-empty">
                <Calendar size={32} style={{ opacity: 0.35, marginBottom: 8 }} />
                <div style={{ fontWeight: 600, color: "#334155" }}>
                  No scheduled lectures for {selectedDayMeta.dayName}, {selectedDate}.
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>
                  Try selecting another working day or clearing your filters.
                </div>
              </div>
            ) : (
              <table className="tmt-daily-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Time</th>
                    <th>Class &amp; Section</th>
                    <th>Subject</th>
                    <th>Lecture Type</th>
                    <th>Lecture Status</th>
                    <th>Attendance Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyLectures.map((entry) => {
                    const lecTypeTone = entry.isSubstitution ? "purple" : "blue";
                    const lecStatusLabel = entry.isCancelled
                      ? "Cancelled"
                      : entry.isReassigned
                      ? "Substituted"
                      : entry.isOngoing
                      ? "Ongoing"
                      : entry.isUpcoming
                      ? "Upcoming"
                      : "Completed";
                    const lecStatusTone = entry.isCancelled
                      ? "danger"
                      : entry.isReassigned
                      ? "amber"
                      : entry.isOngoing
                      ? "blue"
                      : entry.isUpcoming
                      ? "neutral"
                      : "success";
                    const attTone =
                      entry.attendanceStatus === "Marked"
                        ? "success"
                        : entry.attendanceStatus === "Pending"
                        ? "amber"
                        : "neutral";
                    const canMark =
                      (entry.kind === "REGULAR" || entry.kind === "SUBSTITUTION") &&
                      !entry.isFuture;

                    return (
                      <tr key={entry.key} className={entry.isOngoing ? "tmt-ongoing-row" : ""}>
                        <td><strong>{entry.periodName}</strong></td>
                        <td className="tmt-nowrap">
                          {formatTime12(entry.startTime)} – {formatTime12(entry.endTime)}
                        </td>
                        <td className="tmt-nowrap">
                          {entry.className} - {entry.sectionName}
                        </td>
                        <td>
                          <strong>{entry.subjectName}</strong>
                          {entry.subjectCode && (
                            <span className="tmt-code"> ({entry.subjectCode})</span>
                          )}
                        </td>
                        <td>
                          <StatusBadge tone={lecTypeTone}>
                            {entry.isSubstitution ? "Substitution" : "Regular"}
                          </StatusBadge>
                        </td>
                        <td>
                          <StatusBadge tone={lecStatusTone}>{lecStatusLabel}</StatusBadge>
                        </td>
                        <td>
                          <StatusBadge tone={attTone}>{entry.attendanceStatus}</StatusBadge>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={<Eye size={13} />}
                              onClick={() => setDrawerEntry(entry)}
                            >
                              View Details
                            </Button>
                            {canMark && (
                              <Button
                                size="sm"
                                variant={entry.attendance.marked ? "secondary" : "primary"}
                                onClick={() => openPeriodAttendance(entry)}
                              >
                                {entry.attendance.marked ? "View Attendance" : "Mark Attendance"}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </section>

      {/* Read-only Lecture Details Drawer */}
      <SideDrawer
        open={Boolean(drawerEntry)}
        title={drawerEntry ? `${drawerEntry.subjectName}` : "Lecture Details"}
        subtitle={
          drawerEntry
            ? `${drawerEntry.className} - Section ${drawerEntry.sectionName} · ${drawerEntry.periodName}`
            : ""
        }
        onClose={() => setDrawerEntry(null)}
        footer={
          drawerEntry ? (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <Button variant="secondary" onClick={() => setDrawerEntry(null)}>
                Close
              </Button>
              {(drawerEntry.kind === "REGULAR" || drawerEntry.kind === "SUBSTITUTION") &&
                !drawerEntry.isFuture && (
                  <Button
                    variant="primary"
                    icon={<CalendarCheck size={14} />}
                    onClick={() => openPeriodAttendance(drawerEntry)}
                  >
                    {drawerEntry.attendance.marked ? "View Attendance" : "Mark Attendance"}
                  </Button>
                )}
            </div>
          ) : null
        }
      >
        {drawerEntry && (
          <div className="tmt-drawer-body">
            <div className="tmt-drawer-section">
              <h4>Lecture Information</h4>
              <div className="tmt-kv"><span>Date &amp; Day</span><strong>{drawerEntry.date} ({drawerEntry.dayName})</strong></div>
              <div className="tmt-kv"><span>Period</span><strong>{drawerEntry.periodName}</strong></div>
              <div className="tmt-kv"><span>Timing</span><strong>{formatTime12(drawerEntry.startTime)} – {formatTime12(drawerEntry.endTime)} ({drawerEntry.duration} min)</strong></div>
              <div className="tmt-kv"><span>Class &amp; Section</span><strong>{drawerEntry.className} - Section {drawerEntry.sectionName}</strong></div>
              <div className="tmt-kv"><span>Subject</span><strong>{drawerEntry.subjectName}{drawerEntry.subjectCode ? ` (${drawerEntry.subjectCode})` : ""}</strong></div>
              {drawerEntry.room && <div className="tmt-kv"><span>Room</span><strong>{drawerEntry.room}</strong></div>}
              <div className="tmt-kv">
                <span>Lecture Type</span>
                <StatusBadge tone={drawerEntry.isSubstitution ? "purple" : drawerEntry.isReassigned ? "amber" : drawerEntry.isCancelled ? "danger" : "blue"}>
                  {drawerEntry.isSubstitution ? "Substitution Duty" : drawerEntry.isReassigned ? "Substituted / Reassigned" : drawerEntry.isCancelled ? "Cancelled" : "Regular"}
                </StatusBadge>
              </div>
            </div>

            <div className="tmt-drawer-section">
              <h4>Teaching Information</h4>
              <div className="tmt-kv"><span>Assigned Teacher</span><strong>{context.displayName}</strong></div>
              {drawerEntry.isSubstitution && (
                <>
                  <div className="tmt-kv"><span>Original Teacher</span><strong>{drawerEntry.originalTeacherName || "—"}</strong></div>
                  <div className="tmt-kv"><span>Substitute Teacher</span><strong>{context.displayName}</strong></div>
                  {drawerEntry.reason && <div className="tmt-kv"><span>Substitution Reason</span><strong>{drawerEntry.reason}</strong></div>}
                </>
              )}
              {drawerEntry.isReassigned && (
                <>
                  <div className="tmt-kv"><span>Covering Teacher</span><strong>{drawerEntry.substituteTeacherName || "—"}</strong></div>
                  {drawerEntry.reason && <div className="tmt-kv"><span>Reason</span><strong>{drawerEntry.reason}</strong></div>}
                </>
              )}
              {drawerEntry.isCancelled && drawerEntry.reason && (
                <div className="tmt-kv"><span>Cancellation Reason</span><strong>{drawerEntry.reason}</strong></div>
              )}
            </div>

            <div className="tmt-drawer-section">
              <h4>Student &amp; Attendance Summary</h4>
              <div className="tmt-kv">
                <span><Users size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Enrolled Students</span>
                <strong>{drawerEntry.studentCount}</strong>
              </div>
              <div className="tmt-kv">
                <span><Clock size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Attendance Status</span>
                <StatusBadge tone={drawerEntry.attendanceStatus === "Marked" ? "success" : drawerEntry.attendanceStatus === "Pending" ? "amber" : "neutral"}>
                  {drawerEntry.attendanceStatus}
                </StatusBadge>
              </div>
              {drawerEntry.attendance.marked && (
                <div className="tmt-att-mini-grid">
                  <div><span>Present</span><strong style={{ color: "#15803D" }}>{drawerEntry.attendance.present}</strong></div>
                  <div><span>Absent</span><strong style={{ color: "#DC2626" }}>{drawerEntry.attendance.absent}</strong></div>
                  <div><span>On Leave</span><strong style={{ color: "#7C3AED" }}>{drawerEntry.attendance.leave}</strong></div>
                  <div><span>Late</span><strong style={{ color: "#EA580C" }}>{drawerEntry.attendance.late}</strong></div>
                </div>
              )}
            </div>
          </div>
        )}
      </SideDrawer>

      <style>{styles}</style>
    </div>
  );
}

const styles = `
  .tmt-page { display: flex; flex-direction: column; gap: 16px; padding-bottom: 28px; }
  .tmt-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .tmt-header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: var(--heading, #17365D); }
  .tmt-header p { margin: 4px 0 0; font-size: 13.5px; color: var(--text-muted, #64748B); }
  .tmt-header-actions { display: flex; gap: 8px; flex-wrap: wrap; }

  .tmt-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 960px) { .tmt-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 520px) { .tmt-kpi-grid { grid-template-columns: 1fr; } }

  .tmt-kpi-card {
    background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
    padding: 16px 18px; display: flex; align-items: center; justify-content: space-between;
    text-align: left; cursor: pointer;
    transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease;
  }
  .tmt-kpi-card:hover { transform: translateY(-2px); border-color: #93C5FD; box-shadow: 0 8px 18px rgba(29, 78, 216, 0.10); }
  .tmt-kpi-label { font-size: 12.5px; font-weight: 600; color: #64748B; }
  .tmt-kpi-value { font-size: 26px; font-weight: 700; color: #0F172A; margin-top: 4px; line-height: 1.1; }
  .tmt-kpi-icon { width: 42px; height: 42px; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0; }

  .tmt-filter-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
  .tmt-filter-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) auto; gap: 12px; align-items: end; }
  @media (max-width: 1024px) { .tmt-filter-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .tmt-filter-grid label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 5px; }

  .tmt-week-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding-top: 10px; border-top: 1px solid #F1F5F9; }
  .tmt-week-nav { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .tmt-icon-btn { width: 32px; height: 32px; border: 1px solid #E2E8F0; background: #FFFFFF; border-radius: 8px; display: grid; place-items: center; cursor: pointer; color: #334155; }
  .tmt-icon-btn:hover { background: #F8FAFC; border-color: #CBD5E1; }
  .tmt-week-label { font-size: 13px; font-weight: 600; color: #17365D; display: inline-flex; align-items: center; gap: 6px; min-width: 195px; justify-content: center; }

  .tmt-legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12px; color: #475569; }
  .tmt-legend span { display: inline-flex; align-items: center; gap: 5px; }
  .tmt-legend i { width: 11px; height: 11px; border-radius: 3px; border: 1px solid; display: inline-block; }

  .tmt-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; }
  .tmt-tabs { display: flex; gap: 4px; padding: 0 16px; border-bottom: 1px solid #E2E8F0; background: #FFFFFF; }
  .tmt-tab {
    background: none; border: none; border-bottom: 2px solid transparent; padding: 13px 14px;
    font-size: 13.5px; font-weight: 600; color: #64748B; cursor: pointer;
    transition: color .14s ease, border-color .14s ease;
  }
  .tmt-tab:hover { color: #17365D; }
  .tmt-tab.active { color: #1D4ED8; border-bottom-color: #1D4ED8; }

  .tmt-table-wrap { overflow-x: auto; }
  .tmt-grid { width: 100%; border-collapse: collapse; font-size: 12.5px; table-layout: fixed; min-width: 820px; }
  .tmt-grid th { background: #F8FAFC; color: #17365D; padding: 10px 10px; border: 1px solid #E2E8F0; text-align: left; font-size: 12px; cursor: pointer; }
  .tmt-grid th.tmt-period-col { width: 128px; cursor: default; }
  .tmt-grid th.tmt-today-th { background: #EFF6FF; color: #1D4ED8; }
  .tmt-day-name { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-weight: 700; }
  .tmt-today-pill { font-size: 10px; font-weight: 700; background: #1D4ED8; color: #FFFFFF; padding: 1px 6px; border-radius: 999px; }
  .tmt-day-date { font-size: 11px; font-weight: 500; color: #64748B; margin-top: 2px; }

  .tmt-period-cell { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 10px; vertical-align: middle; }
  .tmt-period-name { font-weight: 700; color: #17365D; font-size: 12.5px; }
  .tmt-period-time { font-size: 11px; color: #64748B; margin-top: 2px; }

  .tmt-break-cell { background: #F1F5F9; border: 1px solid #E2E8F0; text-align: center; padding: 7px 10px; font-size: 11px; font-weight: 700; color: #475569; letter-spacing: 0.04em; }
  .tmt-break-cell svg { vertical-align: -2px; margin-right: 4px; }
  .tmt-holiday-cell { background: #FEF2F2; border: 1px solid #E2E8F0; text-align: center; color: #991B1B; font-size: 11.5px; font-weight: 600; padding: 10px; }
  .tmt-free-cell { background: #F8FAFC; border: 1px solid #E2E8F0; text-align: center; color: #94A3B8; font-size: 11.5px; padding: 10px; }

  .tmt-slot-cell { border: 1px solid #E2E8F0; padding: 6px; vertical-align: top; background: #FFFFFF; }
  .tmt-slot-cell.tmt-today-col { background: #F8FAFF; }
  .tmt-slot-btn {
    width: 100%; text-align: left; border: 1px solid; border-radius: 8px; padding: 8px 9px;
    cursor: pointer; display: flex; flex-direction: column; gap: 3px;
    transition: transform .12s ease, box-shadow .12s ease, opacity .12s ease;
    margin-bottom: 4px;
  }
  .tmt-slot-btn:last-child { margin-bottom: 0; }
  .tmt-slot-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(15, 23, 42, 0.08); }
  .tmt-slot-btn.ongoing { border-width: 2px; box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.14); }
  .tmt-slot-btn.dimmed { opacity: 0.25; }
  .tmt-slot-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .tmt-slot-subject { font-size: 12.5px; font-weight: 700; line-height: 1.25; }
  .tmt-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #1D4ED8; flex-shrink: 0; }
  .tmt-slot-meta { font-size: 11px; color: #475569; font-weight: 500; }
  .tmt-slot-tag { font-size: 10.5px; font-weight: 700; margin-top: 2px; }
  .tmt-slot-tag.sub { color: #6D28D9; }
  .tmt-slot-tag.reassigned { color: #B45309; }
  .tmt-slot-tag.cancelled { color: #B91C1C; }

  .tmt-daily-table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 780px; }
  .tmt-daily-table th { background: #F8FAFC; color: #475569; font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; padding: 11px 14px; border-bottom: 1px solid #E2E8F0; text-align: left; }
  .tmt-daily-table td { padding: 12px 14px; border-bottom: 1px solid #F1F5F9; color: #1E293B; vertical-align: middle; }
  .tmt-daily-table tbody tr:hover { background: #F8FAFC; }
  .tmt-daily-table tbody tr.tmt-ongoing-row { background: #EFF6FF; }
  .tmt-nowrap { white-space: nowrap; }
  .tmt-code { color: #64748B; font-size: 12px; }

  .tmt-empty { padding: 44px 20px; text-align: center; color: #64748B; }
  .tmt-state-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 24px; display: flex; gap: 14px; align-items: flex-start; }
  .tmt-state-icon { width: 42px; height: 42px; border-radius: 10px; background: #FEF2F2; color: #DC2626; display: grid; place-items: center; flex-shrink: 0; }
  .tmt-state-card h1 { margin: 0 0 4px; font-size: 18px; color: #0F172A; }
  .tmt-state-card p { margin: 0; font-size: 13.5px; color: #64748B; }

  .tmt-drawer-body { display: flex; flex-direction: column; gap: 18px; }
  .tmt-drawer-section { border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px 16px; background: #FFFFFF; }
  .tmt-drawer-section h4 { margin: 0 0 10px; font-size: 12.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #17365D; }
  .tmt-kv { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px solid #F1F5F9; font-size: 13px; }
  .tmt-kv:last-child { border-bottom: none; }
  .tmt-kv > span { color: #64748B; }
  .tmt-kv > strong { color: #0F172A; text-align: right; }
  .tmt-att-mini-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; }
  .tmt-att-mini-grid > div { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px; text-align: center; }
  .tmt-att-mini-grid span { display: block; font-size: 11px; color: #64748B; }
  .tmt-att-mini-grid strong { display: block; font-size: 16px; margin-top: 2px; }
`;
