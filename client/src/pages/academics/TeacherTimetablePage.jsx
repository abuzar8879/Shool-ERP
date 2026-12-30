import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  Printer,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import { getAllTeachers, getTeacherById, subscribeTeacherStore } from "../../data/teacherStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllocationsByTeacher, subscribeAllocationStore } from "../../data/subjectTeacherAllocationStore.js";
import { getHolidayDetails, subscribeCalendarStore } from "../../data/academicCalendarStore.js";
import {
  getPeriodSettings,
  getTeacherTimetable,
  subscribeTimetableStore,
  timeToMinutes,
} from "../../data/timetableStore.js";

const DAY_INDEX = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };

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

function toIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getMonday(iso) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return new Date();
  const diff = d.getDay() === 0 ? -6 : 1 - d.getDay();
  d.setDate(d.getDate() + diff);
  return d;
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

export default function TeacherTimetablePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
}) {
  const [ttTick, setTtTick] = useState(0);
  const [tchTick, setTchTick] = useState(0);
  const [allocTick, setAllocTick] = useState(0);
  const [calTick, setCalTick] = useState(0);

  const todayIso = useMemo(() => toIso(new Date()), []);
  const [selectedYearId, setSelectedYearId] = useState(activeYear?.id || "ay-2026-27");
  const [teacherId, setTeacherId] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(todayIso);

  const [loaded, setLoaded] = useState(null); // { yearId, teacherId }
  const [weekStart, setWeekStart] = useState(() => getMonday(todayIso));
  const [showFreeOnly, setShowFreeOnly] = useState(false);
  const [workloadOpen, setWorkloadOpen] = useState(true);
  const [lectureModal, setLectureModal] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeTimetableStore(() => setTtTick((v) => v + 1)), []);
  useEffect(() => subscribeTeacherStore(() => setTchTick((v) => v + 1)), []);
  useEffect(() => subscribeAllocationStore(() => setAllocTick((v) => v + 1)), []);
  useEffect(() => subscribeCalendarStore(() => setCalTick((v) => v + 1)), []);

  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }]),
    [academicYears, activeYear]
  );
  const selectedYearObj = useMemo(
    () => yearOptions.find((y) => y.id === selectedYearId) || activeYear || yearOptions[0],
    [yearOptions, selectedYearId, activeYear]
  );

  const teachers = useMemo(
    () => getAllTeachers({ branchId: activeBranch?.id || "" }),
    [tchTick, activeBranch?.id]
  );

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: loaded?.yearId || selectedYearObj?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, loaded?.yearId, selectedYearObj?.id]
  );

  const periodConfig = useMemo(() => getPeriodSettings(scope), [scope, ttTick]);

  const weekDates = useMemo(() => {
    return (periodConfig.workingDays || []).map((dayName) => {
      const dow = DAY_INDEX[dayName] ?? 1;
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + (dow === 0 ? 6 : dow - 1));
      return { dayName, date: d, iso: toIso(d) };
    });
  }, [periodConfig.workingDays, weekStart]);

  const weekLabel = useMemo(() => {
    if (!weekDates.length) return "";
    const fmt = (d) => d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
    return `${fmt(weekDates[0].date)} – ${fmt(weekDates[weekDates.length - 1].date)}`;
  }, [weekDates]);

  const teacherObj = useMemo(
    () => (loaded ? getTeacherById(loaded.teacherId) : null),
    [loaded, tchTick]
  );

  const lectures = useMemo(
    () => (loaded ? getTeacherTimetable(loaded.teacherId, scope) : []),
    [loaded, scope, ttTick]
  );

  const allocations = useMemo(
    () => (loaded ? getAllocationsByTeacher(loaded.teacherId, scope) : []),
    [loaded, scope, allocTick]
  );

  // Detect overlapping timings across published classes for this teacher
  const conflictIds = useMemo(() => {
    const ids = new Set();
    for (let i = 0; i < lectures.length; i += 1) {
      for (let j = i + 1; j < lectures.length; j += 1) {
        const a = lectures[i];
        const b = lectures[j];
        if (a.day !== b.day) continue;
        const s1 = timeToMinutes(a.startTime);
        const e1 = timeToMinutes(a.endTime);
        const s2 = timeToMinutes(b.startTime);
        const e2 = timeToMinutes(b.endTime);
        if (s1 < e2 && s2 < e1) {
          ids.add(a.id);
          ids.add(b.id);
        }
      }
    }
    return ids;
  }, [lectures]);

  const lecturePeriods = useMemo(
    () => periodConfig.periods.filter((p) => !["Short Break", "Lunch Break"].includes(p.type)),
    [periodConfig.periods]
  );

  const freeSlots = useMemo(() => {
    if (!loaded) return [];
    const list = [];
    weekDates.forEach((wd) => {
      if (getHolidayDetails(wd.iso, scope).isHoliday) return;
      const pStart = (p) => timeToMinutes(p.startTime);
      const pEnd = (p) => timeToMinutes(p.endTime);
      lecturePeriods.forEach((p) => {
        const busy = lectures.some(
          (l) => l.day === wd.dayName && timeToMinutes(l.startTime) < pEnd(p) && pStart(p) < timeToMinutes(l.endTime)
        );
        if (!busy) {
          list.push({ date: wd.iso, day: wd.dayName, time: `${p.startTime} – ${p.endTime}`, duration: p.duration || 45, periodName: p.name });
        }
      });
    });
    return list;
  }, [loaded, weekDates, lecturePeriods, lectures, scope, calTick]);

  const stats = useMemo(() => {
    if (!loaded) return { weeklyLectures: 0, assignedClasses: 0, totalSubjects: 0, freePeriods: 0 };
    const activeWeekLectures = lectures.filter((l) => {
      const wd = weekDates.find((d) => d.dayName === l.day);
      if (!wd) return false;
      return !getHolidayDetails(wd.iso, scope, l.className, l.sectionName).isHoliday;
    });
    return {
      weeklyLectures: activeWeekLectures.length,
      assignedClasses: new Set(lectures.map((l) => `${l.className}-${l.sectionName}`)).size,
      totalSubjects: new Set(lectures.map((l) => l.subjectId)).size,
      freePeriods: freeSlots.length,
    };
  }, [loaded, lectures, weekDates, scope, freeSlots.length, calTick]);

  const workloadRows = useMemo(() => {
    if (!loaded) return [];
    return allocations.map((a) => {
      const sub = getSubjectById(a.subjectId);
      const scheduled = lectures.filter(
        (l) => l.className === a.className && l.sectionName === a.sectionName && l.subjectId === a.subjectId
      );
      const durationMin = scheduled.reduce((sum, l) => sum + Math.max(0, timeToMinutes(l.endTime) - timeToMinutes(l.startTime)), 0);
      const allocated = Number(a.periodsPerWeek) || 0;
      return {
        id: a.id,
        subjectName: sub?.name || a.subjectId,
        className: a.className,
        sectionName: a.sectionName,
        allocated,
        scheduled: scheduled.length,
        durationMin,
        remaining: allocated - scheduled.length,
      };
    });
  }, [loaded, allocations, lectures]);

  const workloadTotals = useMemo(() => {
    return workloadRows.reduce(
      (acc, r) => ({
        allocated: acc.allocated + r.allocated,
        scheduled: acc.scheduled + r.scheduled,
        durationMin: acc.durationMin + r.durationMin,
        remaining: acc.remaining + r.remaining,
      }),
      { allocated: 0, scheduled: 0, durationMin: 0, remaining: 0 }
    );
  }, [workloadRows]);

  const handleView = () => {
    if (!teacherId) {
      setToast({ type: "error", message: "Please select a teacher first." });
      return;
    }
    setWeekStart(getMonday(effectiveDate || todayIso));
    setShowFreeOnly(false);
    setLoaded({ yearId: selectedYearObj?.id || "ay-2026-27", teacherId });
  };

  const handleReset = () => {
    setTeacherId("");
    setEffectiveDate(todayIso);
    setLoaded(null);
    setShowFreeOnly(false);
  };

  const handlePrintOrPdf = (isPdf = false) => {
    if (!loaded || !teacherObj) return;
    const title = `Teacher_Timetable_${teacherObj.employeeId}_${selectedYearObj?.name || "2026-2027"}`;
    const head = weekDates.map((wd) => `<th>${escapeHtml(wd.dayName)}<br/><small>${escapeHtml(wd.iso)}</small></th>`).join("");
    const rows = periodConfig.periods
      .map((p) => {
        if (["Short Break", "Lunch Break"].includes(p.type)) {
          return `<tr><td colspan="${weekDates.length + 1}" style="background:#f1f5f9;text-align:center;font-weight:700;">${escapeHtml(p.name)} · ${escapeHtml(p.startTime)}–${escapeHtml(p.endTime)}</td></tr>`;
        }
        const cells = weekDates
          .map((wd) => {
            if (getHolidayDetails(wd.iso, scope).isHoliday) return `<td style="background:#fef2f2;color:#991b1b;text-align:center;">Holiday</td>`;
            const match = lectures.find(
              (l) => l.day === wd.dayName && timeToMinutes(l.startTime) < timeToMinutes(p.endTime) && timeToMinutes(p.startTime) < timeToMinutes(l.endTime)
            );
            if (!match) return `<td style="color:#94a3b8;text-align:center;">Free</td>`;
            const sub = getSubjectById(match.subjectId);
            return `<td><strong>${escapeHtml(sub?.name || match.subjectId)}</strong><br/><small>${escapeHtml(match.className)}-${escapeHtml(match.sectionName)}</small></td>`;
          })
          .join("");
        return `<tr><td style="background:#f8fafc;"><strong>${escapeHtml(p.name)}</strong><br/><small>${escapeHtml(p.startTime)}–${escapeHtml(p.endTime)}</small></td>${cells}</tr>`;
      })
      .join("");

    const win = window.open("", "_blank", "width=1100,height=800");
    if (!win) {
      setToast({ type: "error", message: "Allow pop-ups to print or download PDF." });
      return;
    }
    win.document.open();
    win.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title>
    <style>@page{size:A4 landscape;margin:12mm;}body{font-family:Arial,sans-serif;color:#0f172a;margin:0;}h1{margin:0;color:#17365d;font-size:16pt;}.meta{font-size:9.5pt;color:#475569;margin:4px 0 12px;}table{width:100%;border-collapse:collapse;font-size:9pt;}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;}th{background:#f8fafc;color:#17365d;}</style>
    </head><body><h1>${escapeHtml(activeSchool?.name || "PowerStudent School")} — Teacher Timetable</h1>
    <div class="meta">${escapeHtml(teacherObj.name)} (${escapeHtml(teacherObj.employeeId)}) · ${escapeHtml(activeBranch?.name || "Main Campus")} · ${escapeHtml(selectedYearObj?.name || "")} · Week: ${escapeHtml(weekLabel)} · Scheduled: ${stats.weeklyLectures}</div>
    <table><thead><tr><th>Period / Time</th>${head}</tr></thead><tbody>${rows}</tbody></table></body></html>`);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    if (isPdf) setToast({ type: "success", message: `Save as PDF: ${title}.pdf` });
  };

  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Teacher Timetable
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Read-only schedule automatically compiled across all published class timetables.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" disabled={!loaded} onClick={() => handlePrintOrPdf(false)}>
            <Printer size={14} /> Print
          </Button>
          <Button variant="primary" disabled={!loaded} onClick={() => handlePrintOrPdf(true)}>
            <Download size={14} /> Download PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, alignItems: "end" }}>
        <div>
          <label className="ttch-label">Academic Year</label>
          <Select value={selectedYearObj?.id || ""} onChange={(e) => setSelectedYearId(e.target.value)}>
            {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
          </Select>
        </div>
        <div>
          <label className="ttch-label">Teacher *</label>
          <SearchableSelect
            ariaLabel="Teacher"
            options={teachers}
            value={teacherId}
            onChange={(val) => setTeacherId(val)}
            placeholder="Search teacher by name or employee ID"
            getOptionValue={(t) => t.id}
            getOptionLabel={(t) => t.name}
            getOptionSearchText={(t) => `${t.name} ${t.employeeId}`}
            emptyMessage="No teachers found"
            renderOption={(t) => (
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: t.avatarBg, color: t.avatarColor, fontSize: 11, fontWeight: 700, display: "grid", placeItems: "center", flexShrink: 0 }}>
                  {t.initials}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{t.name}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>{t.employeeId}</div>
                </div>
              </div>
            )}
          />
        </div>
        <div>
          <label className="ttch-label">Effective Date</label>
          <Input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Button variant="secondary" onClick={handleReset}><RotateCcw size={13} /> Reset</Button>
          <Button variant="primary" onClick={handleView}><Search size={13} /> View Timetable</Button>
        </div>
      </div>

      {!loaded ? (
        <div style={{ background: "#fff", border: "1px dashed #cbd5e1", borderRadius: 12, padding: 48, textAlign: "center", color: "#64748b" }}>
          <Calendar size={36} style={{ opacity: 0.35, marginBottom: 8 }} />
          <div style={{ fontWeight: 600, color: "#334155" }}>Select a teacher and click &ldquo;View Timetable&rdquo;.</div>
        </div>
      ) : (
        <>
          {/* Teacher Info Card */}
          {teacherObj && (
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 46, height: 46, borderRadius: "50%", background: teacherObj.avatarBg, color: teacherObj.avatarColor, fontWeight: 700, fontSize: 16, display: "grid", placeItems: "center" }}>
                {teacherObj.initials}
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#17365d" }}>{teacherObj.name}</div>
                <div style={{ fontSize: 12.5, color: "#64748b" }}>
                  {teacherObj.employeeId}{teacherObj.department ? ` · ${teacherObj.department}` : ""} · Academic Year {selectedYearObj?.name}
                </div>
              </div>
            </div>
          )}

          {conflictIds.size > 0 && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
              <AlertTriangle size={16} />
              <span>Overlapping published lecture timing detected for this teacher. <Link to="/workspace/academics/timetable/create" style={{ fontWeight: 700, color: "#991b1b" }}>Resolve in Create Timetable</Link></span>
            </div>
          )}

          {/* 4 Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
            {[
              { label: "Weekly Lectures", value: stats.weeklyLectures, color: "#17365d", onClick: () => setShowFreeOnly(false) },
              { label: "Assigned Classes", value: stats.assignedClasses, color: "#2879c7", onClick: () => setShowFreeOnly(false) },
              { label: "Total Subjects", value: stats.totalSubjects, color: "#4338ca", onClick: () => setShowFreeOnly(false) },
              { label: "Free Periods", value: stats.freePeriods, color: "#0f766e", onClick: () => setShowFreeOnly((v) => !v) },
            ].map((c) => (
              <button key={c.label} type="button" onClick={c.onClick} style={{ background: "#fff", border: c.label === "Free Periods" && showFreeOnly ? "2px solid #0f766e" : "1px solid #e2e8f0", borderRadius: 12, padding: "13px 16px", textAlign: "left", cursor: "pointer" }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{c.label}</div>
                <div style={{ fontSize: 25, fontWeight: 700, color: c.color, marginTop: 3 }}>{c.value}</div>
              </button>
            ))}
          </div>

          {showFreeOnly ? (
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ padding: "11px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ color: "#17365d" }}>Available Free Periods ({freeSlots.length})</strong>
                <Button variant="secondary" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => setShowFreeOnly(false)}>Back to Grid</Button>
              </div>
              {freeSlots.length === 0 ? (
                <div style={{ padding: 32, textAlign: "center", color: "#64748b" }}>No available free periods this week.</div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table className="ttch-grid">
                    <thead><tr><th>Date</th><th>Day</th><th>Period</th><th>Available Time</th><th>Duration</th></tr></thead>
                    <tbody>
                      {freeSlots.map((f, i) => (
                        <tr key={i}><td>{f.date}</td><td>{f.day}</td><td>{f.periodName}</td><td>{f.time}</td><td>{f.duration} min</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ padding: "11px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <strong style={{ color: "#17365d" }}>Weekly Schedule</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button type="button" className="ttch-icon-btn" onClick={() => setWeekStart((p) => { const n = new Date(p); n.setDate(p.getDate() - 7); return n; })}><ChevronLeft size={15} /></button>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "#17365d", minWidth: 210, textAlign: "center" }}>{weekLabel}</span>
                  <button type="button" className="ttch-icon-btn" onClick={() => setWeekStart((p) => { const n = new Date(p); n.setDate(p.getDate() + 7); return n; })}><ChevronRight size={15} /></button>
                  <Button variant="secondary" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => setWeekStart(getMonday(todayIso))}>Today</Button>
                </div>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table className="ttch-grid">
                  <thead>
                    <tr>
                      <th style={{ minWidth: 110 }}>Period / Time</th>
                      {weekDates.map((wd) => (
                        <th key={wd.iso} style={{ minWidth: 145, background: wd.iso === todayIso ? "#eff6ff" : "#f8fafc", color: wd.iso === todayIso ? "#1d4ed8" : "#17365d" }}>
                          <div>{wd.dayName}</div>
                          <div style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>{wd.date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {periodConfig.periods.map((p) => {
                      if (["Short Break", "Lunch Break"].includes(p.type)) {
                        return (
                          <tr key={p.id}>
                            <td colSpan={weekDates.length + 1} style={{ background: "#f1f5f9", textAlign: "center", fontWeight: 700, fontSize: 11.5, color: "#475569", padding: "8px 12px" }}>
                              {p.name.toUpperCase()} · {p.startTime} – {p.endTime}
                            </td>
                          </tr>
                        );
                      }
                      const pS = timeToMinutes(p.startTime);
                      const pE = timeToMinutes(p.endTime);
                      return (
                        <tr key={p.id}>
                          <td style={{ background: "#f8fafc", fontWeight: 700, color: "#17365d" }}>
                            <div>{p.name}</div>
                            <div style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>{p.startTime} – {p.endTime}</div>
                          </td>
                          {weekDates.map((wd) => {
                            const hol = getHolidayDetails(wd.iso, scope);
                            if (hol.isHoliday) {
                              return <td key={wd.iso} style={{ background: "#fef2f2", color: "#991b1b", textAlign: "center", fontSize: 11.5, fontWeight: 600 }}>{hol.label}</td>;
                            }
                            const matches = lectures.filter(
                              (l) => l.day === wd.dayName && timeToMinutes(l.startTime) < pE && pS < timeToMinutes(l.endTime)
                            );
                            if (!matches.length) {
                              return <td key={wd.iso} style={{ background: "#f8fafc", textAlign: "center", color: "#94a3b8", fontSize: 11.5 }}>Free</td>;
                            }
                            return (
                              <td key={wd.iso} style={{ padding: 5, background: wd.iso === todayIso && nowMins >= pS && nowMins < pE ? "#eff6ff" : "#fff" }}>
                                {matches.map((m) => {
                                  const sub = getSubjectById(m.subjectId);
                                  const pal = pastel(m.subjectId);
                                  const isConflict = conflictIds.has(m.id);
                                  return (
                                    <button
                                      key={m.id}
                                      type="button"
                                      onClick={() => setLectureModal({ ...m, sub, date: wd.iso })}
                                      style={{ width: "100%", textAlign: "left", background: pal.bg, border: isConflict ? "2px solid #dc2626" : `1px solid ${pal.border}`, borderRadius: 7, padding: "6px 8px", cursor: "pointer", marginBottom: matches.length > 1 ? 4 : 0 }}
                                    >
                                      <div style={{ fontWeight: 700, fontSize: 12, color: pal.text }}>{sub?.name || m.subjectId}</div>
                                      <div style={{ fontSize: 11, color: "#475569" }}>{m.className}-{m.sectionName}</div>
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
            </div>
          )}

          {/* Teacher Workload Summary */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            <button type="button" onClick={() => setWorkloadOpen((o) => !o)} style={{ width: "100%", padding: "11px 16px", background: "#f8fafc", border: "none", borderBottom: workloadOpen ? "1px solid #e2e8f0" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 13.5, color: "#17365d", cursor: "pointer" }}>
              <span>Teacher Workload Summary ({workloadRows.length} allocations)</span>
              {workloadOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {workloadOpen && (
              <div style={{ overflowX: "auto" }}>
                {workloadRows.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", color: "#64748b", fontSize: 13 }}>No subject-teacher allocations assigned yet.</div>
                ) : (
                  <table className="ttch-grid">
                    <thead>
                      <tr><th>Subject</th><th>Class</th><th>Section</th><th style={{ textAlign: "center" }}>Allocated/Wk</th><th style={{ textAlign: "center" }}>Scheduled</th><th style={{ textAlign: "center" }}>Duration</th><th style={{ textAlign: "center" }}>Remaining</th></tr>
                    </thead>
                    <tbody>
                      {workloadRows.map((r) => (
                        <tr key={r.id}>
                          <td><strong>{r.subjectName}</strong></td>
                          <td>{r.className}</td>
                          <td>{r.sectionName}</td>
                          <td style={{ textAlign: "center" }}>{r.allocated}</td>
                          <td style={{ textAlign: "center", fontWeight: 700 }}>{r.scheduled}</td>
                          <td style={{ textAlign: "center" }}>{r.durationMin} min</td>
                          <td style={{ textAlign: "center" }}>{r.remaining}</td>
                        </tr>
                      ))}
                      <tr style={{ background: "#f8fafc", fontWeight: 700 }}>
                        <td colSpan={3}>Total</td>
                        <td style={{ textAlign: "center" }}>{workloadTotals.allocated}</td>
                        <td style={{ textAlign: "center" }}>{workloadTotals.scheduled}</td>
                        <td style={{ textAlign: "center" }}>{(workloadTotals.durationMin / 60).toFixed(1)} hrs</td>
                        <td style={{ textAlign: "center" }}>{workloadTotals.remaining}</td>
                      </tr>
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Lecture Details Modal */}
      {lectureModal && (
        <div className="ttch-modal-backdrop" onClick={() => setLectureModal(null)}>
          <div className="ttch-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="ttch-modal-head"><h3>Lecture Details</h3><button type="button" onClick={() => setLectureModal(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13 }}>
              {[
                ["Teacher", `${teacherObj?.name || ""} (${teacherObj?.employeeId || ""})`],
                ["Subject", `${lectureModal.sub?.name || lectureModal.subjectId} (${lectureModal.sub?.code || "—"})`],
                ["Class & Section", `${lectureModal.className} - Sec ${lectureModal.sectionName}`],
                ["Period", lectureModal.periodName],
                ["Date", `${lectureModal.day}, ${lectureModal.date}`],
                ["Timing", `${lectureModal.startTime} – ${lectureModal.endTime}`],
                ["Type", "Regular"],
              ].map(([lbl, val]) => (
                <div key={lbl} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b" }}>{lbl}</span>
                  <strong>{val}</strong>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
                <Button variant="secondary" onClick={() => setLectureModal(null)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .ttch-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .ttch-icon-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 5px 7px; cursor: pointer; color: #475569; display: inline-flex; align-items: center; }
        .ttch-grid { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .ttch-grid th { background: #f8fafc; color: #17365d; padding: 9px 10px; border: 1px solid #e2e8f0; text-align: left; font-size: 11.5px; }
        .ttch-grid td { border: 1px solid #e2e8f0; padding: 7px 10px; }
        .ttch-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .ttch-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .ttch-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .ttch-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: #17365d; }
        .ttch-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
      `}</style>
    </div>
  );
}
