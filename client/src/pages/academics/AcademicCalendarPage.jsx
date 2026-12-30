import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Settings,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import {
  DAY_NAMES,
  EVENT_COLOR_MAP,
  EVENT_TYPES,
  SATURDAY_MODES,
  WORKING_STATUSES,
  createCalendarEvent,
  getCalendarEvents,
  getEventsByDate,
  getHolidayDetails,
  getMonthlyWorkingDays,
  getWeeklyHolidaySettings,
  removeCalendarEvent,
  subscribeCalendarStore,
  updateCalendarEvent,
  updateWeeklyHolidaySettings,
} from "../../data/academicCalendarStore.js";

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function toIso(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function getTodayIso() {
  const d = new Date();
  return toIso(d.getFullYear(), d.getMonth(), d.getDate());
}

export default function AcademicCalendarPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("calendar"); // calendar | list
  const [calMode, setCalMode] = useState("monthly"); // monthly | yearly

  const [selectedYearId, setSelectedYearId] = useState(activeYear?.id || "ay-2026-27");
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  const [filterClass, setFilterClass] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [listSearch, setListSearch] = useState("");
  const [listStatus, setListStatus] = useState("ALL");

  // Modals
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState("");
  const [eventForm, setEventForm] = useState({
    name: "",
    eventType: "School Holiday",
    startDate: getTodayIso(),
    endDate: getTodayIso(),
    classNames: [],
    workingDayStatus: "Non-Working Day",
    description: "",
  });
  const [eventError, setEventError] = useState("");

  const [dateDetailIso, setDateDetailIso] = useState("");
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeCalendarStore(() => setTick((v) => v + 1)), []);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027", startDate: "2026-04-01", endDate: "2027-03-31" }]),
    [academicYears, activeYear]
  );

  const selectedYearObj = useMemo(
    () => yearOptions.find((y) => y.id === selectedYearId) || activeYear || yearOptions[0],
    [yearOptions, selectedYearId, activeYear]
  );

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: selectedYearObj?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, selectedYearObj?.id]
  );

  const weeklySettings = useMemo(() => getWeeklyHolidaySettings(scope), [scope, tick]);

  const allEvents = useMemo(
    () =>
      getCalendarEvents(scope, {
        type: filterType,
        className: filterClass === "ALL" ? "" : filterClass,
        workingStatus: listStatus,
        search: listSearch,
      }),
    [scope, filterType, filterClass, listStatus, listSearch, tick]
  );

  const summary = useMemo(() => {
    const workingDays = getMonthlyWorkingDays(viewYear, viewMonth, scope, filterClass === "ALL" ? "" : filterClass);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    let holidays = 0;
    for (let d = 1; d <= daysInMonth; d += 1) {
      if (getHolidayDetails(toIso(viewYear, viewMonth, d), scope, filterClass === "ALL" ? "" : filterClass).isHoliday) {
        holidays += 1;
      }
    }
    const allYearEvents = getCalendarEvents(scope, { className: filterClass === "ALL" ? "" : filterClass });
    return {
      workingDays,
      holidays,
      schoolEvents: allYearEvents.filter((e) => ["School Event", "Academic Activity", "Other"].includes(e.eventType)).length,
      examDays: allYearEvents.filter((e) => e.eventType === "Examination").reduce((s, e) => s + (e.totalDays || 1), 0),
    };
  }, [viewYear, viewMonth, scope, filterClass, tick]);

  // Calendar grid cells (Sunday -> Saturday)
  const monthCells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDow; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  // Yearly 12-month list starting from April of academic year start
  const academicMonths = useMemo(() => {
    const startYear = Number(String(selectedYearObj?.startDate || selectedYearObj?.name || "2026").slice(0, 4)) || 2026;
    const months = [];
    for (let i = 0; i < 12; i += 1) {
      const m = (3 + i) % 12;
      const y = 3 + i >= 12 ? startYear + 1 : startYear;
      months.push({ year: y, monthIndex: m });
    }
    return months;
  }, [selectedYearObj]);

  const openAddEvent = (dateIso = getTodayIso()) => {
    setEditingEventId("");
    setEventForm({
      name: "",
      eventType: "School Holiday",
      startDate: dateIso,
      endDate: dateIso,
      classNames: [],
      workingDayStatus: "Non-Working Day",
      description: "",
    });
    setEventError("");
    setEventModalOpen(true);
  };

  const openEditEvent = (ev) => {
    setEditingEventId(ev.id);
    setEventForm({
      name: ev.name,
      eventType: ev.eventType,
      startDate: ev.startDate,
      endDate: ev.endDate,
      classNames: [...(ev.classNames || [])],
      workingDayStatus: ev.workingDayStatus,
      description: ev.description || "",
    });
    setEventError("");
    setEventModalOpen(true);
  };

  const handleSaveEvent = (e) => {
    e.preventDefault();
    setEventError("");
    try {
      if (editingEventId) {
        updateCalendarEvent(editingEventId, eventForm);
        setToast({ type: "success", message: `Event "${eventForm.name}" updated.` });
      } else {
        createCalendarEvent({
          scope,
          ...eventForm,
          createdBy: user?.name || user?.username || "School Admin",
        });
        setToast({ type: "success", message: `Event "${eventForm.name}" added to Academic Calendar.` });
      }
      setEventModalOpen(false);
    } catch (err) {
      setEventError(err.message);
    }
  };

  const handleRemoveConfirm = () => {
    if (!removeTarget) return;
    removeCalendarEvent(removeTarget.id);
    setToast({ type: "success", message: `Removed "${removeTarget.name}". Historical attendance preserved.` });
    setRemoveTarget(null);
  };

  const handleExportExcel = () => {
    const yr = String(selectedYearObj?.name || "2026-2027").replace(/[^0-9-]/g, "");
    const rows = allEvents.map((ev) => ({
      School: activeSchool?.name || "PowerStudent School",
      Branch: activeBranch?.name || "Main Campus",
      "Academic Year": selectedYearObj?.name || yr,
      "Event Name": ev.name,
      "Event Type": ev.eventType,
      "Start Date": ev.startDate,
      "End Date": ev.endDate,
      "Total Days": ev.totalDays,
      "Applicable Classes": ev.classNames?.length ? ev.classNames.join(", ") : "Entire School",
      "Working Day Status": ev.workingDayStatus,
    }));
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Message: "No events configured" }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Academic Calendar");
    XLSX.writeFile(wb, `Academic_Calendar_${yr}.xlsx`);
    setToast({ type: "success", message: "Academic Calendar exported to Excel." });
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else setViewMonth((m) => m + 1);
  };

  const todayIso = getTodayIso();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Academic Calendar
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Shared source of working days, holidays, and academic events across Attendance &amp; Academics.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setWeeklyOpen(true)}>
            <Settings size={14} /> Weekly Holidays
          </Button>
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={14} /> Print
          </Button>
          <Button variant="secondary" onClick={handleExportExcel}>
            <FileSpreadsheet size={14} /> Export Excel
          </Button>
          <Button variant="primary" onClick={() => openAddEvent(todayIso)}>
            <Plus size={15} /> Add Event
          </Button>
        </div>
      </div>

      {/* 4 Dynamic Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
        {[
          { label: `Working Days (${MONTH_NAMES[viewMonth].slice(0, 3)})`, value: summary.workingDays, color: "#1d4ed8", bg: "#eff6ff", onClick: () => setTab("calendar") },
          { label: `Holidays (${MONTH_NAMES[viewMonth].slice(0, 3)})`, value: summary.holidays, color: "#991b1b", bg: "#fef2f2", onClick: () => { setFilterType("School Holiday"); setTab("list"); } },
          { label: "School Events", value: summary.schoolEvents, color: "#7e22ce", bg: "#f3e8ff", onClick: () => { setFilterType("School Event"); setTab("list"); } },
          { label: "Examination Days", value: summary.examDays, color: "#b45309", bg: "#fffbeb", onClick: () => { setFilterType("Examination"); setTab("list"); } },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={c.onClick}
            style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "13px 16px", textAlign: "left", cursor: "pointer" }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{c.label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, color: c.color, marginTop: 4 }}>{c.value}</div>
          </button>
        ))}
      </div>

      {/* Tabs & Filters */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 12, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", gap: 6 }}>
          <button type="button" className={`ac-tab ${tab === "calendar" ? "active" : ""}`} onClick={() => setTab("calendar")}>Calendar View</button>
          <button type="button" className={`ac-tab ${tab === "list" ? "active" : ""}`} onClick={() => setTab("list")}>List View ({allEvents.length})</button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Select value={selectedYearObj?.id || ""} onChange={(e) => setSelectedYearId(e.target.value)} style={{ width: 145 }}>
            {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
          </Select>
          <Select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} style={{ width: 135 }}>
            <option value="ALL">All Classes</option>
            {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </Select>
          <Select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ width: 155 }}>
            <option value="ALL">All Event Types</option>
            {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <Button variant="secondary" onClick={() => { setFilterClass("ALL"); setFilterType("ALL"); setListSearch(""); setListStatus("ALL"); }}>
            <RotateCcw size={13} /> Reset
          </Button>
        </div>
      </div>

      {/* CALENDAR VIEW */}
      {tab === "calendar" && (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button type="button" className="ac-icon-btn" onClick={prevMonth}><ChevronLeft size={16} /></button>
              <strong style={{ fontSize: 16, color: "#17365d", minWidth: 160, textAlign: "center" }}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </strong>
              <button type="button" className="ac-icon-btn" onClick={nextMonth}><ChevronRight size={16} /></button>
              <Button variant="secondary" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => { setViewYear(today.getFullYear()); setViewMonth(today.getMonth()); }}>
                Today
              </Button>
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              <button type="button" className={`ac-tab ${calMode === "monthly" ? "active" : ""}`} onClick={() => setCalMode("monthly")}>Monthly</button>
              <button type="button" className={`ac-tab ${calMode === "yearly" ? "active" : ""}`} onClick={() => setCalMode("yearly")}>Yearly</button>
            </div>
          </div>

          {calMode === "monthly" ? (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                {DAY_NAMES.map((d) => (
                  <div key={d} style={{ padding: "8px 6px", textAlign: "center", fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                    {d.slice(0, 3)}
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
                {monthCells.map((day, i) => {
                  if (!day) {
                    return <div key={`empty-${i}`} style={{ minHeight: 92, background: "#f8fafc", borderRight: "1px solid #f1f5f9", borderBottom: "1px solid #f1f5f9" }} />;
                  }
                  const iso = toIso(viewYear, viewMonth, day);
                  const details = getHolidayDetails(iso, scope, filterClass === "ALL" ? "" : filterClass);
                  const evs = getEventsByDate(iso, scope, filterClass === "ALL" ? "" : filterClass);
                  const isToday = iso === todayIso;
                  return (
                    <div
                      key={iso}
                      onClick={() => setDateDetailIso(iso)}
                      style={{
                        minHeight: 92,
                        padding: 6,
                        borderRight: "1px solid #f1f5f9",
                        borderBottom: "1px solid #f1f5f9",
                        background: details.isHoliday ? "#fef2f2" : details.isSpecialWorkingDay ? "#f0fdfa" : isToday ? "#eff6ff" : "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: isToday ? "#fff" : details.isHoliday ? "#b91c1c" : "#1e293b", background: isToday ? "#2879c7" : "transparent", borderRadius: "50%", width: 22, height: 22, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                          {day}
                        </span>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {evs.slice(0, 2).map((ev) => {
                          const c = EVENT_COLOR_MAP[ev.eventType] || EVENT_COLOR_MAP.Other;
                          return (
                            <div key={ev.id} style={{ fontSize: 10.5, fontWeight: 600, padding: "2px 5px", borderRadius: 4, background: c.bg, color: c.color, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {ev.name}
                            </div>
                          );
                        })}
                        {evs.length > 2 && <div style={{ fontSize: 10, color: "#64748b", fontWeight: 600 }}>+{evs.length - 2} more</div>}
                        {evs.length === 0 && details.source === "WEEKLY" && (
                          <div style={{ fontSize: 10, color: "#b91c1c", fontWeight: 600 }}>Weekly Holiday</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div style={{ padding: "10px 14px", borderTop: "1px solid #e2e8f0", display: "flex", flexWrap: "wrap", gap: 12, fontSize: 11.5, color: "#475569" }}>
                {[["Working Day", "#1d4ed8"], ["Holiday", "#991b1b"], ["School Event", "#7e22ce"], ["Examination", "#b45309"], ["Vacation", "#9a3412"], ["Special Working Day", "#0f766e"]].map(([lbl, clr]) => (
                  <span key={lbl} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: clr }} />
                    {lbl}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div style={{ padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
              {academicMonths.map(({ year, monthIndex }) => {
                const wd = getMonthlyWorkingDays(year, monthIndex, scope, filterClass === "ALL" ? "" : filterClass);
                return (
                  <button
                    key={`${year}-${monthIndex}`}
                    type="button"
                    onClick={() => { setViewYear(year); setViewMonth(monthIndex); setCalMode("monthly"); }}
                    style={{ textAlign: "left", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, cursor: "pointer" }}
                  >
                    <div style={{ fontWeight: 700, color: "#17365d", fontSize: 13.5 }}>{MONTH_NAMES[monthIndex]} {year}</div>
                    <div style={{ fontSize: 12, color: "#2879c7", marginTop: 4 }}>{wd} working days</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LIST VIEW */}
      {tab === "list" && (
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: 12, borderBottom: "1px solid #f1f5f9", display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Input value={listSearch} onChange={(e) => setListSearch(e.target.value)} placeholder="Search event name..." style={{ maxWidth: 260 }} />
            <Select value={listStatus} onChange={(e) => setListStatus(e.target.value)} style={{ maxWidth: 190 }}>
              <option value="ALL">All Working Statuses</option>
              {WORKING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          {allEvents.length === 0 ? (
            <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>No events found. Click <strong>+ Add Event</strong> to create holidays or academic events.</div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="ac-table">
                <thead>
                  <tr>
                    <th>Event Name</th>
                    <th>Type</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Days</th>
                    <th>Applicable To</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td><strong>{ev.name}</strong></td>
                      <td>{ev.eventType}</td>
                      <td>{ev.startDate}</td>
                      <td>{ev.endDate}</td>
                      <td>{ev.totalDays}</td>
                      <td>{ev.classNames?.length ? ev.classNames.join(", ") : "Entire School"}</td>
                      <td>{ev.workingDayStatus}</td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <button type="button" className="ac-icon-btn" onClick={() => openEditEvent(ev)}><Pencil size={13} /></button>
                        <button type="button" className="ac-icon-btn" style={{ color: "#b91c1c", marginLeft: 4 }} onClick={() => setRemoveTarget(ev)}><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DATE DETAIL MODAL */}
      {dateDetailIso && (
        <div className="ac-modal-backdrop" onClick={() => setDateDetailIso("")}>
          <div className="ac-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="ac-modal-head">
              <h3>{dateDetailIso}</h3>
              <button type="button" onClick={() => setDateDetailIso("")}><X size={16} /></button>
            </div>
            <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
              {getEventsByDate(dateDetailIso, scope, filterClass === "ALL" ? "" : filterClass).map((ev) => (
                <div key={ev.id} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 700, color: "#17365d" }}>{ev.name}</div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>{ev.eventType} · {ev.workingDayStatus}</div>
                  </div>
                  <button type="button" className="ac-icon-btn" onClick={() => { setDateDetailIso(""); openEditEvent(ev); }}><Pencil size={13} /></button>
                </div>
              ))}
              {getEventsByDate(dateDetailIso, scope, filterClass === "ALL" ? "" : filterClass).length === 0 && (
                <div style={{ fontSize: 13, color: "#64748b" }}>
                  {getHolidayDetails(dateDetailIso, scope).label || "Normal Working Day — no events scheduled."}
                </div>
              )}
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <Button variant="primary" onClick={() => { const d = dateDetailIso; setDateDetailIso(""); openAddEvent(d); }}>
                  <Plus size={14} /> Add Event on Date
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT EVENT MODAL */}
      {eventModalOpen && (
        <div className="ac-modal-backdrop">
          <div className="ac-modal" style={{ maxWidth: 480 }}>
            <div className="ac-modal-head">
              <h3>{editingEventId ? "Edit Calendar Event" : "Add Calendar Event"}</h3>
              <button type="button" onClick={() => setEventModalOpen(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveEvent} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 11 }}>
              <div>
                <label className="ac-label">Event Name *</label>
                <Input value={eventForm.name} onChange={(e) => setEventForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Independence Day" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div>
                  <label className="ac-label">Event Type *</label>
                  <Select value={eventForm.eventType} onChange={(e) => {
                    const t = e.target.value;
                    setEventForm((f) => ({
                      ...f,
                      eventType: t,
                      workingDayStatus: ["Public Holiday", "School Holiday", "Festival", "Vacation"].includes(t)
                        ? "Non-Working Day"
                        : "Working Day",
                    }));
                  }}>
                    {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="ac-label">Working Day Status</label>
                  <Select value={eventForm.workingDayStatus} onChange={(e) => setEventForm((f) => ({ ...f, workingDayStatus: e.target.value }))}>
                    {WORKING_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div>
                  <label className="ac-label">Start Date *</label>
                  <Input type="date" value={eventForm.startDate} onChange={(e) => setEventForm((f) => ({ ...f, startDate: e.target.value }))} />
                </div>
                <div>
                  <label className="ac-label">End Date *</label>
                  <Input type="date" value={eventForm.endDate} onChange={(e) => setEventForm((f) => ({ ...f, endDate: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="ac-label">Applicable Classes (leave empty for Entire School)</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {classList.map((c) => {
                    const checked = eventForm.classNames.includes(c.name);
                    return (
                      <label key={c.name} style={{ fontSize: 12, border: checked ? "1.5px solid #2879c7" : "1px solid #cbd5e1", background: checked ? "#eff6ff" : "#fff", borderRadius: 6, padding: "4px 8px", cursor: "pointer", display: "inline-flex", gap: 4, alignItems: "center" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEventForm((f) => ({
                              ...f,
                              classNames: checked ? f.classNames.filter((n) => n !== c.name) : [...f.classNames, c.name],
                            }))
                          }
                        />
                        {c.name}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="ac-label">Description</label>
                <textarea rows={2} value={eventForm.description} onChange={(e) => setEventForm((f) => ({ ...f, description: e.target.value }))} style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 8, padding: 8, fontSize: 12.5 }} />
              </div>
              {eventError && <div style={{ color: "#b91c1c", fontSize: 12 }}>{eventError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" type="button" onClick={() => setEventModalOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit">Save Event</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* WEEKLY HOLIDAY SETTINGS MODAL */}
      {weeklyOpen && (
        <div className="ac-modal-backdrop">
          <div className="ac-modal" style={{ maxWidth: 420 }}>
            <div className="ac-modal-head">
              <h3>Weekly Holiday Settings</h3>
              <button type="button" onClick={() => setWeeklyOpen(false)}><X size={16} /></button>
            </div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
              <div>
                <div className="ac-label">Weekly Holidays</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {DAY_NAMES.slice(0, 6).map((name, idx) => {
                    const checked = (weeklySettings.holidayDays || []).includes(idx);
                    return (
                      <label key={name} style={{ fontSize: 12, border: checked ? "1.5px solid #dc2626" : "1px solid #cbd5e1", background: checked ? "#fef2f2" : "#fff", padding: "4px 8px", borderRadius: 6, cursor: "pointer", display: "inline-flex", gap: 5, alignItems: "center" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const next = checked
                              ? weeklySettings.holidayDays.filter((d) => d !== idx)
                              : [...weeklySettings.holidayDays, idx];
                            updateWeeklyHolidaySettings(scope, { holidayDays: next });
                          }}
                        />
                        {name}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="ac-label">Saturday Policy</label>
                <Select
                  value={weeklySettings.saturdayMode}
                  onChange={(e) => updateWeeklyHolidaySettings(scope, { saturdayMode: e.target.value })}
                >
                  {SATURDAY_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </Select>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button variant="primary" onClick={() => { setWeeklyOpen(false); setToast({ type: "success", message: "Weekly holiday settings saved." }); }}>Done</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REMOVE CONFIRM MODAL */}
      {removeTarget && (
        <div className="ac-modal-backdrop">
          <div className="ac-modal" style={{ maxWidth: 400 }}>
            <div className="ac-modal-head"><h3>Remove Event</h3><button type="button" onClick={() => setRemoveTarget(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13.5, color: "#334155" }}>
              Remove <strong>{removeTarget.name}</strong>? Historical attendance records will be preserved.
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setRemoveTarget(null)}>Cancel</Button>
              <Button variant="primary" style={{ background: "#b91c1c" }} onClick={handleRemoveConfirm}>Remove Event</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .ac-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .ac-tab { border: 1px solid #cbd5e1; background: #fff; padding: 6px 12px; border-radius: 7px; font-size: 12.5px; font-weight: 600; color: #475569; cursor: pointer; }
        .ac-tab.active { background: #17365d; border-color: #17365d; color: #fff; }
        .ac-icon-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 5px 6px; cursor: pointer; color: #475569; display: inline-flex; align-items: center; }
        .ac-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .ac-table th { text-align: left; padding: 10px 12px; background: #f8fafc; color: #475569; font-size: 11px; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }
        .ac-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; }
        .ac-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .ac-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .ac-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .ac-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: #17365d; }
        .ac-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
      `}</style>
    </div>
  );
}
