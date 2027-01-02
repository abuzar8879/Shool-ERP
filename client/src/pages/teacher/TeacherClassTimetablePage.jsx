import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Download,
  Eye,
  Lock,
  Printer,
  Repeat,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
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
import { subscribeClassTeacherStore } from "../../data/classTeacherStore.js";
import { subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import { subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { subscribeSubstitutionStore } from "../../data/substitutionStore.js";
import { subscribeTimetableStore } from "../../data/timetableStore.js";
import {
  getAccessibleClassSections,
  getTeacherAccessContext,
} from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import {
  getMondayIso,
  shiftDaysIso,
  toIso,
} from "../../data/teacherMyTimetableService.js";
import { buildAuthorizedClassTimetable } from "../../data/teacherClassTimetableService.js";

// Match Admin ClassTimetablePage subject colour hash exactly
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

export default function TeacherClassTimetablePage({ teacher, accessContext = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [storeVersion, setStoreVersion] = useState(0);

  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeTimetableStore(bump),
      subscribeSubstitutionStore(bump),
      subscribeCalendarStore(bump),
      subscribeClassTeacherStore(bump),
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
  const [classInput, setClassInput] = useState("");
  const [sectionInput, setSectionInput] = useState("");
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [loaded, setLoaded] = useState(null); // { className, sectionName }
  const [activeTab, setActiveTab] = useState("WEEKLY"); // WEEKLY | DAILY
  const [drawerEntry, setDrawerEntry] = useState(null);
  const [toast, setToast] = useState("");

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

  const authorizedPairs = useMemo(() => {
    if (!context?.operationalAllowed) return [];
    const seen = new Set();
    const out = [];
    const add = (className, sectionName) => {
      const k = `${className}::${sectionName}`;
      if (!className || !sectionName || seen.has(k)) return;
      seen.add(k);
      out.push({ className, sectionName });
    };
    // Class Teacher responsibilities + subject allocations
    (context.classTeacherResponsibilities || []).forEach((r) => add(r.className, r.sectionName));
    getAccessibleClassSections(context).forEach((r) => add(r.className, r.sectionName));
    return out.sort(
      (a, b) => a.className.localeCompare(b.className) || a.sectionName.localeCompare(b.sectionName)
    );
  }, [context]);

  // Preselect single authorized combination or validated query params
  useEffect(() => {
    if (!authorizedPairs.length) return;
    const params = new URLSearchParams(location.search);
    const qpClass = params.get("class") || "";
    const qpSection = params.get("section") || "";
    const qpDate = params.get("date") || "";

    if (qpDate && /^\d{4}-\d{2}-\d{2}$/.test(qpDate)) {
      setSelectedDate(qpDate);
    }

    if (qpClass && qpSection) {
      const allowed = authorizedPairs.some(
        (p) => p.className === qpClass && p.sectionName === qpSection
      );
      if (allowed) {
        setClassInput(qpClass);
        setSectionInput(qpSection);
        setLoaded({ className: qpClass, sectionName: qpSection });
      } else {
        setToast("You are not authorized to view the requested class timetable.");
      }
      return;
    }

    if (!loaded && authorizedPairs.length === 1) {
      const only = authorizedPairs[0];
      setClassInput(only.className);
      setSectionInput(only.sectionName);
      setLoaded({ className: only.className, sectionName: only.sectionName });
    }
  }, [location.search, authorizedPairs]);

  const yearOptions = useMemo(() => {
    const yObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === defaultYearId);
    return yObj
      ? [{ value: yObj.id, label: `${yObj.name}${yObj.isActive ? " · Active" : ""}` }]
      : [{ value: defaultYearId, label: defaultYearId }];
  }, [defaultYearId]);

  const classOptions = useMemo(
    () => [...new Set(authorizedPairs.map((p) => p.className))].map((c) => ({ value: c, label: c })),
    [authorizedPairs]
  );

  const sectionOptions = useMemo(
    () =>
      authorizedPairs
        .filter((p) => p.className === classInput)
        .map((p) => ({ value: p.sectionName, label: `Section ${p.sectionName}` })),
    [authorizedPairs, classInput]
  );

  const weekStartIso = useMemo(() => getMondayIso(selectedDate), [selectedDate]);

  const data = useMemo(() => {
    void storeVersion;
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    return buildAuthorizedClassTimetable({
      context,
      scope,
      className: loaded?.className || "",
      sectionName: loaded?.sectionName || "",
      weekStartIso,
      selectedDateIso: selectedDate,
      todayIso,
      nowMins,
    });
  }, [context, scope, loaded, weekStartIso, selectedDate, todayIso, storeVersion]);

  const weekLabel = useMemo(() => {
    const dates = data.weekDates || [];
    if (!dates.length) return "";
    const fmt = (d) =>
      d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
    return `${fmt(dates[0].date)} – ${fmt(dates[dates.length - 1].date)}`;
  }, [data.weekDates]);

  const activeSchoolName = MOCK_SCHOOL?.name || "PowerStudent School";
  const activeBranchName =
    MOCK_BRANCHES.find((b) => b.id === scope.branchId)?.name || "Main Campus";
  const activeYearName =
    MOCK_ACADEMIC_YEARS.find((y) => y.id === scope.academicYearId)?.name || scope.academicYearId;

  const selectedDayMeta = useMemo(() => {
    const found = data.weekDates.find((w) => w.iso === selectedDate);
    if (found) return found;
    const d = new Date(`${selectedDate}T00:00:00`);
    return {
      iso: selectedDate,
      dayName: Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { weekday: "long" }),
      shortDate: Number.isNaN(d.getTime())
        ? selectedDate
        : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    };
  }, [data.weekDates, selectedDate]);

  const dailyRows = useMemo(
    () => data.dailyRowsByIso[selectedDate] || [],
    [data.dailyRowsByIso, selectedDate]
  );

  const handleView = () => {
    if (!classInput || !sectionInput) {
      setToast("Please select both class and section.");
      return;
    }
    const allowed = authorizedPairs.some(
      (p) => p.className === classInput && p.sectionName === sectionInput
    );
    if (!allowed) {
      setToast("You are not authorized to view this class timetable.");
      return;
    }
    setLoaded({ className: classInput, sectionName: sectionInput });
  };

  const handleReset = () => {
    setClassInput(authorizedPairs.length === 1 ? authorizedPairs[0].className : "");
    setSectionInput(authorizedPairs.length === 1 ? authorizedPairs[0].sectionName : "");
    setSelectedDate(todayIso);
    setLoaded(authorizedPairs.length === 1 ? authorizedPairs[0] : null);
  };

  const openPeriodAttendance = (entry) => {
    if (!entry?.canViewAttendance) return;
    const params = new URLSearchParams({
      date: entry.date,
      class: entry.className,
      section: entry.sectionName,
      subject: entry.subjectId,
      period: entry.periodId,
    });
    navigate(`/teacher-portal/period-wise-attendance?${params.toString()}`);
  };

  const handlePrintOrPdf = (isPdf = false) => {
    if (!loaded || !data.activeTimetable) return;
    const title = `Class_Timetable_${loaded.className.replace(/\s+/g, "")}_${loaded.sectionName}_${activeYearName}`;
    const dates = data.weekDates || [];
    const head = dates
      .map(
        (wd) =>
          `<th>${escapeHtml(wd.dayName)}<br/><small>${escapeHtml(wd.shortDate)}</small></th>`
      )
      .join("");
    const bodyRows = (data.rows || [])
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
            if (cell.state === "RESTRICTED") {
              return `<td style="background:#f1f5f9;color:#64748b;text-align:center;">Restricted</td>`;
            }
            if (cell.state === "FREE" || cell.state === "UNPUBLISHED") {
              return `<td style="color:#94a3b8;text-align:center;">${cell.state === "FREE" ? "Free" : "—"}</td>`;
            }
            const e = cell.entry;
            const subTag = e.isSubstitution ? " [Substitution]" : e.isCancelled ? " [Cancelled]" : "";
            return `<td><strong>${escapeHtml(e.subjectName)}${escapeHtml(subTag)}</strong><br/><small>${escapeHtml(e.teacherName)}</small></td>`;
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
      <h1>${escapeHtml(activeSchoolName)} — Class Timetable (${escapeHtml(loaded.className)} - Sec ${escapeHtml(loaded.sectionName)})</h1>
      <div class="meta">${escapeHtml(activeBranchName)} · Academic Year ${escapeHtml(activeYearName)} · Class Teacher: ${escapeHtml(data.classTeacher?.teacherName || "Unassigned")} · Week: ${escapeHtml(weekLabel)}</div>
      <table><thead><tr><th>Period / Time</th>${head}</tr></thead><tbody>${bodyRows}</tbody></table>
    </body></html>`);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    if (isPdf) setToast(`Use "Save as PDF" in the print dialog: ${title}.pdf`);
  };

  if (!context?.operationalAllowed) {
    return (
      <div className="tct-page">
        <div className="tct-state-card" role="alert">
          <div className="tct-state-icon"><ShieldAlert size={22} /></div>
          <div>
            <h1>Class Timetable unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to view class timetables."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="tct-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div className="tct-header">
        <div>
          <h1>Class Timetable</h1>
          <p>View published schedules for your assigned classes and sections.</p>
        </div>
        <div className="tct-header-actions">
          <Button
            variant="secondary"
            disabled={!data.activeTimetable}
            icon={<Printer size={15} />}
            onClick={() => handlePrintOrPdf(false)}
          >
            Print
          </Button>
          <Button
            variant="primary"
            disabled={!data.activeTimetable}
            icon={<Download size={15} />}
            onClick={() => handlePrintOrPdf(true)}
          >
            Download PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="tct-filter-card">
        <div className="tct-filter-grid">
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
            <label>Class</label>
            <SearchableSelect
              ariaLabel="Class"
              options={classOptions}
              value={classInput}
              onChange={(v) => { setClassInput(v || ""); setSectionInput(""); }}
              placeholder="Select class"
            />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect
              ariaLabel="Section"
              options={sectionOptions}
              value={sectionInput}
              disabled={!classInput}
              onChange={(v) => setSectionInput(v || "")}
              placeholder={classInput ? "Select section" : "Select class first"}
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
          <div className="tct-filter-btns">
            <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleReset}>
              Reset
            </Button>
            <Button variant="primary" icon={<Search size={14} />} onClick={handleView}>
              View Timetable
            </Button>
          </div>
        </div>
      </div>

      {/* Empty States */}
      {authorizedPairs.length === 0 ? (
        <div className="tct-empty-card">
          <Calendar size={34} style={{ opacity: 0.35, marginBottom: 8 }} />
          <div>No classes are assigned to you.</div>
        </div>
      ) : !loaded ? (
        <div className="tct-empty-card">
          <Calendar size={34} style={{ opacity: 0.35, marginBottom: 8 }} />
          <div>Select a class and section to view the timetable.</div>
        </div>
      ) : !data.activeTimetable ? (
        <div className="tct-empty-card">
          <Calendar size={34} style={{ opacity: 0.35, marginBottom: 8 }} />
          <div>No published timetable is available for this class.</div>
        </div>
      ) : (
        <>
          {/* Compact Class Info Bar */}
          <div className="tct-meta-card">
            <div className="tct-meta-item">
              <span>Class &amp; Section</span>
              <strong>{loaded.className} - Section {loaded.sectionName}</strong>
            </div>
            <div className="tct-meta-item">
              <span>Class Teacher</span>
              <strong>{data.classTeacher?.teacherName || "Unassigned"}</strong>
            </div>
            <div className="tct-meta-item">
              <span>Academic Year</span>
              <strong>{activeYearName}</strong>
            </div>
            <div className="tct-meta-item">
              <span>Effective From</span>
              <strong>{data.activeTimetable.effectiveFrom || "—"}</strong>
            </div>
            <div className="tct-meta-item">
              <span>Working Days</span>
              <strong>{(data.periodConfig.workingDays || []).length} Days</strong>
            </div>
            <div className="tct-meta-item">
              <span>Status</span>
              <StatusBadge tone="success">
                Published · v{data.activeTimetable.version || 1}
              </StatusBadge>
            </div>
          </div>

          {!data.fullViewAllowed && (
            <div className="tct-scope-notice">
              <Lock size={15} />
              <span>
                Showing your authorized teaching periods and substitution duties for{" "}
                <strong>{loaded.className} - Section {loaded.sectionName}</strong>. Periods taught by other teachers are marked Restricted.
              </span>
            </div>
          )}

          {/* 4 Animated Summary Cards */}
          <div className="tct-kpi-grid">
            {[
              { label: "Weekly Lectures", value: data.summary.weeklyLectures, icon: CalendarDays, bg: "#EFF6FF", color: "#1D4ED8" },
              { label: "Subjects", value: data.summary.uniqueSubjects, icon: BookOpen, bg: "#ECFDF5", color: "#047857" },
              { label: "My Lectures", value: data.summary.myLectures, icon: UserCheck, bg: "#F3E8FF", color: "#6D28D9" },
              { label: "Substitutions", value: data.summary.substitutions, icon: Repeat, bg: "#FFF7ED", color: "#C2410C" },
            ].map(({ label, value, icon: Icon, bg, color }) => (
              <div key={label} className="tct-kpi-card">
                <div>
                  <div className="tct-kpi-label">{label}</div>
                  <div className="tct-kpi-value">{value}</div>
                </div>
                <div className="tct-kpi-icon" style={{ background: bg, color }}>
                  <Icon size={20} />
                </div>
              </div>
            ))}
          </div>

          {/* Main Timetable Card */}
          <section className="tct-card">
            <div className="tct-toolbar">
              <div className="tct-tabs" role="tablist" aria-label="Class Timetable View">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "WEEKLY"}
                  className={`tct-tab ${activeTab === "WEEKLY" ? "active" : ""}`}
                  onClick={() => setActiveTab("WEEKLY")}
                >
                  Weekly View
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "DAILY"}
                  className={`tct-tab ${activeTab === "DAILY" ? "active" : ""}`}
                  onClick={() => setActiveTab("DAILY")}
                >
                  Daily View · {selectedDayMeta.dayName} ({selectedDayMeta.shortDate})
                </button>
              </div>

              <div className="tct-week-nav">
                <button
                  type="button"
                  className="tct-icon-btn"
                  onClick={() => setSelectedDate((p) => shiftDaysIso(p, activeTab === "DAILY" ? -1 : -7))}
                  aria-label={activeTab === "DAILY" ? "Previous day" : "Previous week"}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="tct-week-label">
                  {activeTab === "DAILY" ? `${selectedDayMeta.dayName}, ${selectedDate}` : weekLabel}
                </span>
                <button
                  type="button"
                  className="tct-icon-btn"
                  onClick={() => setSelectedDate((p) => shiftDaysIso(p, activeTab === "DAILY" ? 1 : 7))}
                  aria-label={activeTab === "DAILY" ? "Next day" : "Next week"}
                >
                  <ChevronRight size={16} />
                </button>
                <Button size="sm" variant="secondary" onClick={() => setSelectedDate(todayIso)}>
                  Today
                </Button>
              </div>
            </div>

            <div className="tct-legend">
              <span><i style={{ background: "#dbeafe", borderColor: "#1d4ed8", borderWidth: 2 }} /> My Lecture</span>
              <span><i style={{ background: "#dcfce7", borderColor: "#86efac" }} /> Regular Lecture</span>
              <span><i style={{ background: "#f3e8ff", borderColor: "#c084fc" }} /> Substitution</span>
              <span><i style={{ background: "#f8fafc", borderColor: "#e2e8f0" }} /> Free Period</span>
              <span><i style={{ background: "#f1f5f9", borderColor: "#cbd5e1" }} /> Break</span>
              <span><i style={{ background: "#fef2f2", borderColor: "#fca5a5" }} /> Holiday</span>
              <span><i style={{ background: "#fef2f2", borderColor: "#f87171" }} /> Cancelled</span>
              {data.hasRestrictedPeriods && (
                <span><i style={{ background: "#f1f5f9", borderColor: "#94a3b8" }} /> Restricted</span>
              )}
            </div>

            {activeTab === "WEEKLY" ? (
              <div className="tct-table-wrap">
                <table className="tct-grid">
                  <thead>
                    <tr>
                      <th className="tct-period-col">Period / Time</th>
                      {data.weekDates.map((wd) => {
                        const isToday = wd.iso === todayIso;
                        return (
                          <th
                            key={wd.iso}
                            className={isToday ? "tct-today-th" : ""}
                            onClick={() => { setSelectedDate(wd.iso); setActiveTab("DAILY"); }}
                          >
                            <div className="tct-day-name">
                              {wd.dayName}
                              {isToday && <span className="tct-today-pill">Today</span>}
                            </div>
                            <div className="tct-day-date">{wd.shortDate}</div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row) => {
                      const p = row.period;
                      if (row.isBreak) {
                        return (
                          <tr key={p.id}>
                            <td colSpan={data.weekDates.length + 1} className="tct-break-cell">
                              <Coffee size={13} /> {p.name.toUpperCase()} · {formatTime12(p.startTime)} – {formatTime12(p.endTime)}
                            </td>
                          </tr>
                        );
                      }
                      return (
                        <tr key={p.id}>
                          <td className="tct-period-cell">
                            <div className="tct-period-name">{p.name}</div>
                            <div className="tct-period-time">
                              {formatTime12(p.startTime)} – {formatTime12(p.endTime)}
                            </div>
                          </td>
                          {row.cells.map((cell) => {
                            if (cell.state === "HOLIDAY") {
                              return <td key={cell.iso} className="tct-holiday-cell">{cell.holidayLabel}</td>;
                            }
                            if (cell.state === "RESTRICTED") {
                              return (
                                <td key={cell.iso} className="tct-restricted-cell">
                                  <Lock size={12} /> Restricted
                                </td>
                              );
                            }
                            if (cell.state === "FREE") {
                              return <td key={cell.iso} className="tct-free-cell">Free Period</td>;
                            }
                            if (cell.state === "UNPUBLISHED") {
                              return <td key={cell.iso} className="tct-free-cell">—</td>;
                            }
                            const e = cell.entry;
                            const pal = pastel(e.subjectId);
                            const bg = e.isCancelled ? "#fef2f2" : e.isSubstitution ? "#f3e8ff" : pal.bg;
                            const border = e.isMine
                              ? "#1d4ed8"
                              : e.isSubstitution
                              ? "#9333ea"
                              : e.isCancelled
                              ? "#f87171"
                              : pal.border;
                            const color = e.isCancelled ? "#991b1b" : e.isSubstitution ? "#5b21b6" : pal.text;

                            return (
                              <td key={cell.iso} className={`tct-slot-cell ${cell.iso === todayIso ? "tct-today-col" : ""}`}>
                                <button
                                  type="button"
                                  className={`tct-slot-btn ${e.isMine ? "mine" : ""} ${e.isOngoing ? "ongoing" : ""}`}
                                  style={{ background: bg, borderColor: border }}
                                  onClick={() => setDrawerEntry(e)}
                                >
                                  <div className="tct-slot-top">
                                    <span className="tct-slot-subject" style={{ color }}>{e.subjectName}</span>
                                    {e.isOngoing && <span className="tct-live-dot" title="Ongoing Lecture" />}
                                  </div>
                                  <div className="tct-slot-meta">{e.teacherName}</div>
                                  {e.room && <div className="tct-slot-room">{e.room}</div>}
                                  <div className="tct-badges">
                                    {e.isMine && <span className="tct-chip mine">My Lecture</span>}
                                    {e.isSubstitution && <span className="tct-chip sub">Substitution</span>}
                                    {e.isCancelled && <span className="tct-chip cancel">Cancelled</span>}
                                  </div>
                                </button>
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
              <div className="tct-table-wrap">
                {dailyRows.length === 0 ? (
                  <div className="tct-empty-inline">
                    No lectures are scheduled for this date.
                  </div>
                ) : (
                  <table className="tct-daily-table">
                    <thead>
                      <tr>
                        <th>Period</th>
                        <th>Start Time</th>
                        <th>End Time</th>
                        <th>Subject</th>
                        <th>Teacher</th>
                        <th>Room</th>
                        <th>Lecture Type</th>
                        <th>Status</th>
                        <th style={{ textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyRows.map((row) => {
                        if (row.state === "BREAK") {
                          return (
                            <tr key={row.key} className="tct-break-row">
                              <td><strong>{row.periodName}</strong></td>
                              <td>{formatTime12(row.startTime)}</td>
                              <td>{formatTime12(row.endTime)}</td>
                              <td colSpan={3}><Coffee size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />{row.periodName}</td>
                              <td><StatusBadge tone="neutral">Break</StatusBadge></td>
                              <td>—</td>
                              <td />
                            </tr>
                          );
                        }
                        if (row.state === "FREE") {
                          return (
                            <tr key={row.key}>
                              <td><strong>{row.periodName}</strong></td>
                              <td>{formatTime12(row.startTime)}</td>
                              <td>{formatTime12(row.endTime)}</td>
                              <td colSpan={3} className="tct-muted">Free Period</td>
                              <td><StatusBadge tone="neutral">Free Period</StatusBadge></td>
                              <td>—</td>
                              <td />
                            </tr>
                          );
                        }
                        if (row.state === "RESTRICTED") {
                          return (
                            <tr key={row.key} className="tct-restricted-row">
                              <td><strong>{row.periodName}</strong></td>
                              <td>{formatTime12(row.startTime)}</td>
                              <td>{formatTime12(row.endTime)}</td>
                              <td colSpan={3}><Lock size={12} style={{ verticalAlign: "-1px", marginRight: 4 }} />Restricted Period</td>
                              <td><StatusBadge tone="neutral">Restricted</StatusBadge></td>
                              <td>—</td>
                              <td />
                            </tr>
                          );
                        }

                        const statusTone = row.isCancelled
                          ? "danger"
                          : row.statusLabel === "Reassigned"
                          ? "amber"
                          : row.isOngoing
                          ? "blue"
                          : row.statusLabel === "Ended"
                          ? "neutral"
                          : "indigo";

                        return (
                          <tr key={row.key} className={`${row.isOngoing ? "tct-ongoing-row" : ""} ${row.isMine ? "tct-mine-row" : ""}`}>
                            <td><strong>{row.periodName}</strong></td>
                            <td className="tct-nowrap">{formatTime12(row.startTime)}</td>
                            <td className="tct-nowrap">{formatTime12(row.endTime)}</td>
                            <td>
                              <strong>{row.subjectName}</strong>
                              {row.isMine && <span className="tct-chip mine" style={{ marginLeft: 6 }}>My Lecture</span>}
                            </td>
                            <td>{row.teacherName}</td>
                            <td>{row.room || "—"}</td>
                            <td>
                              <StatusBadge tone={row.isSubstitution ? "purple" : "blue"}>
                                {row.isSubstitution ? "Substitution" : "Regular"}
                              </StatusBadge>
                            </td>
                            <td><StatusBadge tone={statusTone}>{row.statusLabel}</StatusBadge></td>
                            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                              <div style={{ display: "inline-flex", gap: 6 }}>
                                <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setDrawerEntry(row)}>
                                  View Details
                                </Button>
                                {row.canViewAttendance && !row.isFuture && (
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
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {/* Read-only Lecture Details Drawer */}
      <SideDrawer
        open={Boolean(drawerEntry)}
        title={drawerEntry ? drawerEntry.subjectName : "Lecture Details"}
        subtitle={
          drawerEntry
            ? `${drawerEntry.className} - Section ${drawerEntry.sectionName} · ${drawerEntry.periodName}`
            : ""
        }
        onClose={() => setDrawerEntry(null)}
        footer={
          drawerEntry ? (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <Button variant="secondary" onClick={() => setDrawerEntry(null)}>Close</Button>
              {drawerEntry.canViewAttendance && !drawerEntry.isFuture && (
                <Button
                  variant="primary"
                  icon={<CalendarCheck size={14} />}
                  onClick={() => openPeriodAttendance(drawerEntry)}
                >
                  {drawerEntry.attendance?.marked ? "View Attendance" : "Mark Attendance"}
                </Button>
              )}
            </div>
          ) : null
        }
      >
        {drawerEntry && (
          <div className="tct-drawer-body">
            <div className="tct-drawer-section">
              <h4>Class Information</h4>
              <div className="tct-kv"><span>Class</span><strong>{drawerEntry.className}</strong></div>
              <div className="tct-kv"><span>Section</span><strong>{drawerEntry.sectionName}</strong></div>
              <div className="tct-kv"><span>Academic Year</span><strong>{activeYearName}</strong></div>
              <div className="tct-kv"><span>Class Teacher</span><strong>{data.classTeacher?.teacherName || "Unassigned"}</strong></div>
            </div>

            <div className="tct-drawer-section">
              <h4>Lecture Information</h4>
              <div className="tct-kv"><span>Date &amp; Day</span><strong>{drawerEntry.date} ({drawerEntry.dayName})</strong></div>
              <div className="tct-kv"><span>Subject</span><strong>{drawerEntry.subjectName}</strong></div>
              {drawerEntry.subjectCode && <div className="tct-kv"><span>Subject Code</span><strong>{drawerEntry.subjectCode}</strong></div>}
              <div className="tct-kv"><span>Period</span><strong>{drawerEntry.periodName}</strong></div>
              <div className="tct-kv"><span>Timing</span><strong>{formatTime12(drawerEntry.startTime)} – {formatTime12(drawerEntry.endTime)} ({drawerEntry.duration} min)</strong></div>
              {drawerEntry.room && <div className="tct-kv"><span>Room</span><strong>{drawerEntry.room}</strong></div>}
            </div>

            <div className="tct-drawer-section">
              <h4>Teacher Information</h4>
              <div className="tct-kv"><span>Assigned Teacher</span><strong>{drawerEntry.teacherName}</strong></div>
              <div className="tct-kv">
                <span>Lecture Type</span>
                <StatusBadge tone={drawerEntry.isSubstitution ? "purple" : drawerEntry.isCancelled ? "danger" : "blue"}>
                  {drawerEntry.isSubstitution ? "Substitution" : drawerEntry.isCancelled ? "Cancelled" : "Regular"}
                </StatusBadge>
              </div>
              {drawerEntry.isSubstitution && (
                <>
                  <div className="tct-kv"><span>Original Teacher</span><strong>{drawerEntry.originalTeacherName}</strong></div>
                  <div className="tct-kv"><span>Substitute Teacher</span><strong>{drawerEntry.teacherName}</strong></div>
                  {drawerEntry.substitutionReason && <div className="tct-kv"><span>Reason</span><strong>{drawerEntry.substitutionReason}</strong></div>}
                </>
              )}
            </div>

            {drawerEntry.canViewAttendance && (
              <div className="tct-drawer-section">
                <h4>Attendance Information</h4>
                <div className="tct-kv">
                  <span><Clock size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Attendance Status</span>
                  <StatusBadge tone={drawerEntry.attendance?.marked ? "success" : drawerEntry.isFuture ? "neutral" : "amber"}>
                    {drawerEntry.attendance?.marked ? "Marked" : drawerEntry.isFuture ? "Upcoming" : "Pending"}
                  </StatusBadge>
                </div>
                <div className="tct-kv">
                  <span><Users size={13} style={{ verticalAlign: "-2px", marginRight: 4 }} />Total Students</span>
                  <strong>{drawerEntry.studentCount ?? 0}</strong>
                </div>
                {drawerEntry.attendance?.marked && (
                  <div className="tct-att-mini-grid">
                    <div><span>Present</span><strong style={{ color: "#15803D" }}>{drawerEntry.attendance.present}</strong></div>
                    <div><span>Absent</span><strong style={{ color: "#DC2626" }}>{drawerEntry.attendance.absent}</strong></div>
                    <div><span>On Leave</span><strong style={{ color: "#7C3AED" }}>{drawerEntry.attendance.leave}</strong></div>
                    <div><span>Late</span><strong style={{ color: "#EA580C" }}>{drawerEntry.attendance.late}</strong></div>
                  </div>
                )}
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
  .tct-page { display: flex; flex-direction: column; gap: 16px; padding-bottom: 28px; }
  .tct-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .tct-header h1 { margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; color: var(--heading, #17365D); }
  .tct-header p { margin: 4px 0 0; font-size: 13.5px; color: var(--text-muted, #64748B); }
  .tct-header-actions { display: flex; gap: 8px; flex-wrap: wrap; }

  .tct-filter-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 14px 16px; }
  .tct-filter-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)) auto; gap: 12px; align-items: end; }
  @media (max-width: 1080px) { .tct-filter-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 560px) { .tct-filter-grid { grid-template-columns: 1fr; } }
  .tct-filter-grid label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 5px; }
  .tct-filter-btns { display: flex; gap: 8px; flex-wrap: nowrap; }

  .tct-meta-card {
    background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 13px 16px;
    display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; align-items: center;
  }
  @media (max-width: 1024px) { .tct-meta-card { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 560px) { .tct-meta-card { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .tct-meta-item span { display: block; font-size: 11px; font-weight: 600; color: #64748B; margin-bottom: 2px; }
  .tct-meta-item strong { font-size: 13.5px; color: #0F172A; }

  .tct-scope-notice {
    background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 10px; padding: 10px 14px;
    font-size: 12.5px; color: #475569; display: flex; align-items: center; gap: 8px;
  }

  .tct-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 960px) { .tct-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 520px) { .tct-kpi-grid { grid-template-columns: 1fr; } }
  .tct-kpi-card {
    background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px;
    padding: 16px 18px; display: flex; align-items: center; justify-content: space-between;
    transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease;
  }
  .tct-kpi-card:hover { transform: translateY(-2px); border-color: #93C5FD; box-shadow: 0 8px 18px rgba(29, 78, 216, 0.10); }
  .tct-kpi-label { font-size: 12.5px; font-weight: 600; color: #64748B; }
  .tct-kpi-value { font-size: 26px; font-weight: 700; color: #0F172A; margin-top: 4px; line-height: 1.1; }
  .tct-kpi-icon { width: 42px; height: 42px; border-radius: 10px; display: grid; place-items: center; flex-shrink: 0; }

  .tct-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; overflow: hidden; }
  .tct-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 0 16px; border-bottom: 1px solid #E2E8F0; }
  .tct-tabs { display: flex; gap: 4px; }
  .tct-tab { background: none; border: none; border-bottom: 2px solid transparent; padding: 13px 14px; font-size: 13.5px; font-weight: 600; color: #64748B; cursor: pointer; }
  .tct-tab.active { color: #1D4ED8; border-bottom-color: #1D4ED8; }
  .tct-week-nav { display: flex; align-items: center; gap: 6px; padding: 8px 0; flex-wrap: wrap; }
  .tct-icon-btn { width: 30px; height: 30px; border: 1px solid #E2E8F0; background: #FFFFFF; border-radius: 7px; display: grid; place-items: center; cursor: pointer; color: #334155; }
  .tct-week-label { font-size: 12.5px; font-weight: 600; color: #17365D; min-width: 190px; text-align: center; }

  .tct-legend { display: flex; flex-wrap: wrap; gap: 12px; padding: 9px 16px; background: #F8FAFC; border-bottom: 1px solid #E2E8F0; font-size: 12px; color: #475569; }
  .tct-legend span { display: inline-flex; align-items: center; gap: 5px; }
  .tct-legend i { width: 11px; height: 11px; border-radius: 3px; border: 1px solid; display: inline-block; }

  .tct-table-wrap { overflow-x: auto; }
  .tct-grid { width: 100%; border-collapse: collapse; font-size: 12.5px; table-layout: fixed; min-width: 820px; }
  .tct-grid th { background: #F8FAFC; color: #17365D; padding: 10px; border: 1px solid #E2E8F0; text-align: left; font-size: 12px; cursor: pointer; }
  .tct-grid th.tct-period-col { width: 128px; cursor: default; }
  .tct-grid th.tct-today-th { background: #EFF6FF; color: #1D4ED8; }
  .tct-day-name { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-weight: 700; }
  .tct-today-pill { font-size: 10px; font-weight: 700; background: #1D4ED8; color: #FFFFFF; padding: 1px 6px; border-radius: 999px; }
  .tct-day-date { font-size: 11px; font-weight: 500; color: #64748B; margin-top: 2px; }

  .tct-period-cell { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 10px; }
  .tct-period-name { font-weight: 700; color: #17365D; font-size: 12.5px; }
  .tct-period-time { font-size: 11px; color: #64748B; margin-top: 2px; }
  .tct-break-cell { background: #F1F5F9; border: 1px solid #E2E8F0; text-align: center; padding: 7px 10px; font-size: 11px; font-weight: 700; color: #475569; letter-spacing: 0.04em; }
  .tct-break-cell svg { vertical-align: -2px; margin-right: 4px; }
  .tct-holiday-cell { background: #FEF2F2; border: 1px solid #E2E8F0; text-align: center; color: #991B1B; font-size: 11.5px; font-weight: 600; padding: 10px; }
  .tct-restricted-cell { background: #F1F5F9; border: 1px solid #E2E8F0; text-align: center; color: #64748B; font-size: 11px; font-weight: 600; padding: 10px; }
  .tct-restricted-cell svg { vertical-align: -2px; margin-right: 3px; }
  .tct-free-cell { background: #F8FAFC; border: 1px solid #E2E8F0; text-align: center; color: #94A3B8; font-size: 11.5px; padding: 10px; }

  .tct-slot-cell { border: 1px solid #E2E8F0; padding: 6px; vertical-align: top; background: #FFFFFF; }
  .tct-slot-cell.tct-today-col { background: #F8FAFF; }
  .tct-slot-btn {
    width: 100%; text-align: left; border: 1px solid; border-radius: 8px; padding: 8px 9px;
    cursor: pointer; display: flex; flex-direction: column; gap: 2px;
    transition: transform .12s ease, box-shadow .12s ease;
  }
  .tct-slot-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 10px rgba(15, 23, 42, 0.08); }
  .tct-slot-btn.mine { border-width: 2px; }
  .tct-slot-btn.ongoing { box-shadow: 0 0 0 2px rgba(29, 78, 216, 0.16); }
  .tct-slot-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .tct-slot-subject { font-size: 12.5px; font-weight: 700; line-height: 1.25; }
  .tct-live-dot { width: 8px; height: 8px; border-radius: 50%; background: #1D4ED8; flex-shrink: 0; }
  .tct-slot-meta { font-size: 11px; color: #334155; font-weight: 500; }
  .tct-slot-room { font-size: 10.5px; color: #64748B; }
  .tct-badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
  .tct-chip { display: inline-block; font-size: 9.5px; font-weight: 700; padding: 1px 6px; border-radius: 999px; }
  .tct-chip.mine { background: #DBEAFE; color: #1D4ED8; }
  .tct-chip.sub { background: #F3E8FF; color: #6D28D9; }
  .tct-chip.cancel { background: #FEE2E2; color: #B91C1C; }

  .tct-daily-table { width: 100%; border-collapse: collapse; font-size: 13px; min-width: 820px; }
  .tct-daily-table th { background: #F8FAFC; color: #475569; font-size: 11.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; padding: 11px 14px; border-bottom: 1px solid #E2E8F0; text-align: left; }
  .tct-daily-table td { padding: 11px 14px; border-bottom: 1px solid #F1F5F9; color: #1E293B; vertical-align: middle; }
  .tct-daily-table tbody tr:hover { background: #F8FAFC; }
  .tct-break-row { background: #F8FAFC; color: #475569; }
  .tct-restricted-row { background: #F8FAFC; color: #64748B; }
  .tct-ongoing-row { background: #EFF6FF; }
  .tct-mine-row { box-shadow: inset 3px 0 0 #1D4ED8; }
  .tct-nowrap { white-space: nowrap; }
  .tct-muted { color: #94A3B8; }

  .tct-empty-card { background: #FFFFFF; border: 1px dashed #CBD5E1; border-radius: 12px; padding: 48px 20px; text-align: center; color: #64748B; font-size: 14px; font-weight: 600; }
  .tct-empty-inline { padding: 40px 20px; text-align: center; color: #64748B; font-size: 13.5px; }
  .tct-state-card { background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 12px; padding: 24px; display: flex; gap: 14px; align-items: flex-start; }
  .tct-state-icon { width: 42px; height: 42px; border-radius: 10px; background: #FEF2F2; color: #DC2626; display: grid; place-items: center; flex-shrink: 0; }
  .tct-state-card h1 { margin: 0 0 4px; font-size: 18px; color: #0F172A; }
  .tct-state-card p { margin: 0; font-size: 13.5px; color: #64748B; }

  .tct-drawer-body { display: flex; flex-direction: column; gap: 16px; }
  .tct-drawer-section { border: 1px solid #E2E8F0; border-radius: 10px; padding: 14px 16px; background: #FFFFFF; }
  .tct-drawer-section h4 { margin: 0 0 10px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #17365D; }
  .tct-kv { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 6px 0; border-bottom: 1px solid #F1F5F9; font-size: 13px; }
  .tct-kv:last-child { border-bottom: none; }
  .tct-kv > span { color: #64748B; }
  .tct-kv > strong { color: #0F172A; text-align: right; }
  .tct-att-mini-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 10px; }
  .tct-att-mini-grid > div { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 8px; text-align: center; }
  .tct-att-mini-grid span { display: block; font-size: 11px; color: #64748B; }
  .tct-att-mini-grid strong { display: block; font-size: 16px; margin-top: 2px; }
`;
