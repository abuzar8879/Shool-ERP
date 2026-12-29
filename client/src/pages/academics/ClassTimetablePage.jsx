import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  History,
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
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getTeacherById } from "../../data/teacherStore.js";
import { getHolidayDetails, subscribeCalendarStore } from "../../data/academicCalendarStore.js";
import { getSubstitutionForSlot, subscribeSubstitutionStore } from "../../data/substitutionStore.js";
import {
  getPeriodSettings,
  getTimetableByDate,
  getTimetableHistory,
  subscribeTimetableStore,
  timeToMinutes,
} from "../../data/timetableStore.js";

const DAY_INDEX_BY_NAME = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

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

function getMonday(dateIso) {
  const d = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function formatShortDate(d) {
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function formatFullDate(d) {
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

export default function ClassTimetablePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
}) {
  const [searchParams] = useSearchParams();
  const [ttTick, setTtTick] = useState(0);
  const [calTick, setCalTick] = useState(0);
  const [subTick, setSubTick] = useState(0);

  const todayIso = useMemo(() => toIso(new Date()), []);
  const qpClass = searchParams.get("class") || "";
  const qpSection = searchParams.get("section") || "";
  const qpDate = searchParams.get("date") || "";

  const [selectedYearId, setSelectedYearId] = useState(activeYear?.id || "ay-2026-27");
  const [classInput, setClassInput] = useState(qpClass);
  const [sectionInput, setSectionInput] = useState(qpSection);
  const [effectiveDate, setEffectiveDate] = useState(qpDate || todayIso);

  const [loaded, setLoaded] = useState(() =>
    qpClass && qpSection
      ? { yearId: activeYear?.id || "ay-2026-27", className: qpClass, sectionName: qpSection }
      : null
  ); // { yearId, className, sectionName }
  const [weekStart, setWeekStart] = useState(() => getMonday(qpDate || todayIso));
  const [historyVersionOverride, setHistoryVersionOverride] = useState(null);

  const [summaryOpen, setSummaryOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [lectureModal, setLectureModal] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeTimetableStore(() => setTtTick((v) => v + 1)), []);
  useEffect(() => subscribeCalendarStore(() => setCalTick((v) => v + 1)), []);
  useEffect(() => subscribeSubstitutionStore(() => setSubTick((v) => v + 1)), []);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }]),
    [academicYears, activeYear]
  );

  const selectedYearObj = useMemo(
    () => yearOptions.find((y) => y.id === selectedYearId) || activeYear || yearOptions[0],
    [yearOptions, selectedYearId, activeYear]
  );

  const sectionOptions = useMemo(() => {
    const cls = classList.find((c) => c.name === classInput);
    return (cls?.sections || []).map((s) => ({ value: s.name, label: `Section ${s.name}` }));
  }, [classList, classInput]);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: loaded?.yearId || selectedYearObj?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, loaded?.yearId, selectedYearObj?.id]
  );

  const periodConfig = useMemo(
    () => getPeriodSettings(scope, loaded?.className || classInput),
    [scope, loaded?.className, classInput, ttTick]
  );

  const weekDates = useMemo(() => {
    return (periodConfig.workingDays || []).map((dayName) => {
      const targetDow = DAY_INDEX_BY_NAME[dayName] ?? 1;
      const d = new Date(weekStart);
      const offset = targetDow === 0 ? 6 : targetDow - 1;
      d.setDate(weekStart.getDate() + offset);
      return { dayName, date: d, iso: toIso(d) };
    });
  }, [periodConfig.workingDays, weekStart]);

  const weekRangeLabel = useMemo(() => {
    if (!weekDates.length) return "";
    return `${formatFullDate(weekDates[0].date)} – ${formatFullDate(weekDates[weekDates.length - 1].date)}`;
  }, [weekDates]);

  // Resolve published timetable PER DATE in the visible week so a timetable
  // effective mid-week (e.g. Tuesday 29 Dec) still appears on Tue–Sat of that week!
  const timetableByDateMap = useMemo(() => {
    const map = {};
    if (!loaded) return map;
    weekDates.forEach((wd) => {
      map[wd.iso] = historyVersionOverride
        ? historyVersionOverride
        : getTimetableByDate({
            className: loaded.className,
            sectionName: loaded.sectionName,
            dateIso: wd.iso,
            scope,
          });
    });
    return map;
  }, [loaded, historyVersionOverride, weekDates, scope, ttTick]);

  const activeTimetable = useMemo(() => {
    if (!loaded) return null;
    if (historyVersionOverride) return historyVersionOverride;
    // Prefer the timetable effective on the user's selected effectiveDate, or
    // the latest date in the viewed week that has a published timetable.
    const forSelectedDate = getTimetableByDate({
      className: loaded.className,
      sectionName: loaded.sectionName,
      dateIso: effectiveDate,
      scope,
    });
    const inWeek = [...weekDates].reverse().map((wd) => timetableByDateMap[wd.iso]).find(Boolean);
    return inWeek || forSelectedDate || null;
  }, [loaded, historyVersionOverride, effectiveDate, weekDates, timetableByDateMap, scope, ttTick]);

  const publishedHistory = useMemo(() => {
    if (!loaded) return [];
    return getTimetableHistory(loaded.className, loaded.sectionName, scope).filter((t) => t.status === "Published");
  }, [loaded, scope, ttTick]);

  const stats = useMemo(() => {
    if (!activeTimetable) return { weeklyPeriods: 0, totalSubjects: 0, totalTeachers: 0, workingDays: 0 };
    const entries = activeTimetable.entries || [];
    const subjects = new Set(entries.map((e) => e.subjectId));
    const teachers = new Set(entries.map((e) => e.teacherId));
    const workingDays = weekDates.filter(
      (wd) => !getHolidayDetails(wd.iso, scope, loaded.className, loaded.sectionName).isHoliday
    ).length;
    return {
      weeklyPeriods: entries.length,
      totalSubjects: subjects.size,
      totalTeachers: teachers.size,
      workingDays,
    };
  }, [activeTimetable, weekDates, scope, loaded, calTick]);

  const subjectSummary = useMemo(() => {
    if (!activeTimetable) return [];
    const map = new Map();
    (activeTimetable.entries || []).forEach((e) => {
      const cur = map.get(e.subjectId) || { subjectId: e.subjectId, teacherId: e.teacherId, count: 0 };
      cur.count += 1;
      map.set(e.subjectId, cur);
    });
    return Array.from(map.values()).map((row) => {
      const sub = getSubjectById(row.subjectId);
      const tch = getTeacherById(row.teacherId);
      return {
        subjectId: row.subjectId,
        subjectName: sub?.name || row.subjectId,
        subjectCode: sub?.code || "—",
        teacherName: tch?.name || row.teacherId,
        weeklyPeriods: row.count,
      };
    });
  }, [activeTimetable]);

  const handleViewTimetable = () => {
    if (!classInput || !sectionInput) {
      setToast({ type: "error", message: "Please select both class and section." });
      return;
    }
    setHistoryVersionOverride(null);
    setWeekStart(getMonday(effectiveDate || todayIso));
    setLoaded({ yearId: selectedYearObj?.id || "ay-2026-27", className: classInput, sectionName: sectionInput });
  };

  const handleReset = () => {
    setClassInput("");
    setSectionInput("");
    setEffectiveDate(todayIso);
    setLoaded(null);
    setHistoryVersionOverride(null);
  };

  const shiftWeek = (deltaDays) => {
    setHistoryVersionOverride(null);
    setWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + deltaDays);
      return next;
    });
  };

  const buildPrintHtml = (tt = activeTimetable) => {
    if (!tt || !loaded) return "";
    const title = `Class_Timetable_${loaded.className.replace(/\s+/g, "")}_${loaded.sectionName}_${selectedYearObj?.name || "2026-2027"}`;
    const headCols = weekDates
      .map((wd) => `<th>${escapeHtml(wd.dayName)}<br/><small>${escapeHtml(formatShortDate(wd.date))}</small></th>`)
      .join("");
    const bodyRows = periodConfig.periods
      .map((p) => {
        if (["Short Break", "Lunch Break"].includes(p.type)) {
          return `<tr><td colspan="${weekDates.length + 1}" style="background:#f1f5f9;text-align:center;font-weight:700;">${escapeHtml(p.name)} · ${escapeHtml(p.startTime)}–${escapeHtml(p.endTime)}</td></tr>`;
        }
        const cells = weekDates
          .map((wd) => {
            const hol = getHolidayDetails(wd.iso, scope, loaded.className, loaded.sectionName);
            if (hol.isHoliday) return `<td style="background:#fef2f2;color:#991b1b;font-weight:600;text-align:center;">${escapeHtml(hol.label)}</td>`;
            const entry = (tt.entries || []).find((e) => e.day === wd.dayName && e.periodId === p.id);
            if (!entry) return `<td>—</td>`;
            const sub = getSubjectById(entry.subjectId);
            const tch = getTeacherById(entry.teacherId);
            return `<td><strong>${escapeHtml(sub?.name || entry.subjectId)}</strong><br/><small>${escapeHtml(tch?.name || entry.teacherId)}</small></td>`;
          })
          .join("");
        return `<tr><td style="background:#f8fafc;"><strong>${escapeHtml(p.name)}</strong><br/><small>${escapeHtml(p.startTime)}–${escapeHtml(p.endTime)}</small></td>${cells}</tr>`;
      })
      .join("");

    return `<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4 landscape; margin: 12mm; }
      body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; }
      h1 { margin: 0; color: #17365d; font-size: 16pt; }
      .meta { font-size: 9.5pt; color: #475569; margin: 4px 0 12px; }
      table { width: 100%; border-collapse: collapse; font-size: 9pt; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
      th { background: #f8fafc; color: #17365d; }
    </style></head><body>
      <h1>${escapeHtml(activeSchool?.name || "PowerStudent School")} — Class Timetable (${escapeHtml(loaded.className)} - Sec ${escapeHtml(loaded.sectionName)})</h1>
      <div class="meta">${escapeHtml(activeBranch?.name || "Main Campus")} · Academic Year ${escapeHtml(selectedYearObj?.name || "")} · Week: ${escapeHtml(weekRangeLabel)} · Version v${tt.version || 1}</div>
      <table><thead><tr><th>Period / Time</th>${headCols}</tr></thead><tbody>${bodyRows}</tbody></table>
    </body></html>`;
  };

  const handlePrintOrPdf = (tt = activeTimetable, isPdf = false) => {
    const html = buildPrintHtml(tt);
    if (!html) return;
    const win = window.open("", "_blank", "width=1100,height=800");
    if (!win) {
      setToast({ type: "error", message: "Please allow pop-ups to print or download PDF." });
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    if (isPdf) {
      setToast({ type: "success", message: `Save as PDF: Class_Timetable_${loaded.className.replace(/\s+/g, "")}_${loaded.sectionName}_${selectedYearObj?.name || "2026-2027"}.pdf` });
    }
  };

  const nowMins = new Date().getHours() * 60 + new Date().getMinutes();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Class Timetable
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Read-only published weekly timetable synchronized with Create Timetable and Academic Calendar.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!loaded} onClick={() => setHistoryOpen(true)}>
            <History size={14} /> View History
          </Button>
          <Button variant="secondary" disabled={!activeTimetable} onClick={() => handlePrintOrPdf(activeTimetable, false)}>
            <Printer size={14} /> Print
          </Button>
          <Button variant="primary" disabled={!activeTimetable} onClick={() => handlePrintOrPdf(activeTimetable, true)}>
            <Download size={14} /> Download PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, alignItems: "end" }}>
        <div>
          <label className="ct-label">Academic Year</label>
          <Select value={selectedYearObj?.id || ""} onChange={(e) => setSelectedYearId(e.target.value)}>
            {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
          </Select>
        </div>
        <div>
          <label className="ct-label">Class</label>
          <SearchableSelect
            ariaLabel="Class"
            options={classList.map((c) => ({ value: c.name, label: c.name }))}
            value={classInput}
            onChange={(val) => { setClassInput(val); setSectionInput(""); }}
            placeholder="Select class"
          />
        </div>
        <div>
          <label className="ct-label">Section</label>
          <SearchableSelect
            ariaLabel="Section"
            options={sectionOptions}
            value={sectionInput}
            disabled={!classInput}
            onChange={(val) => setSectionInput(val)}
            placeholder={classInput ? "Select section" : "Select class first"}
          />
        </div>
        <div>
          <label className="ct-label">Effective Date</label>
          <Input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <Button variant="secondary" onClick={handleReset}><RotateCcw size={13} /> Reset</Button>
          <Button variant="primary" onClick={handleViewTimetable}><Search size={13} /> View Timetable</Button>
        </div>
      </div>

      {/* Empty States */}
      {!loaded ? (
        <div style={{ background: "#fff", border: "1px dashed #cbd5e1", borderRadius: 12, padding: 48, textAlign: "center", color: "#64748b" }}>
          <Calendar size={36} style={{ opacity: 0.35, marginBottom: 8 }} />
          <div style={{ fontWeight: 600, color: "#334155" }}>Select class and section, then click &ldquo;View Timetable&rdquo;.</div>
        </div>
      ) : !activeTimetable ? (
        <div style={{ background: "#fff", border: "1px dashed #cbd5e1", borderRadius: 12, padding: 48, textAlign: "center", color: "#64748b" }}>
          <div style={{ fontWeight: 700, color: "#17365d", marginBottom: 6 }}>No published timetable available for {loaded.className} - Section {loaded.sectionName}.</div>
          <div style={{ fontSize: 13, marginBottom: 14 }}>Publish a timetable first from Create Timetable to display it here.</div>
          <Link to="/workspace/academics/timetable/create">
            <Button variant="primary">Go to Create Timetable</Button>
          </Link>
        </div>
      ) : (
        <>
          {/* Historical Version Banner */}
          {historyVersionOverride && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: 13, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Viewing historical version <strong>v{historyVersionOverride.version}</strong> (Effective {historyVersionOverride.effectiveFrom}).</span>
              <Button variant="secondary" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => setHistoryVersionOverride(null)}>Back to Active</Button>
            </div>
          )}

          {/* 4 Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
            {[
              { label: "Weekly Periods", value: stats.weeklyPeriods, color: "#17365d" },
              { label: "Total Subjects", value: stats.totalSubjects, color: "#2879c7" },
              { label: "Assigned Teachers", value: stats.totalTeachers, color: "#166534" },
              { label: "Working Days (Week)", value: stats.workingDays, color: "#4338ca" },
            ].map((c) => (
              <div key={c.label} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "13px 16px" }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{c.label}</div>
                <div style={{ fontSize: 25, fontWeight: 700, color: c.color, marginTop: 3 }}>{c.value}</div>
              </div>
            ))}
          </div>

          {/* Timetable Meta + Week Navigation */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <strong style={{ color: "#17365d", fontSize: 15 }}>
                  {loaded.className} - Sec {loaded.sectionName}
                </strong>
                <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "#dcfce7", color: "#166534" }}>
                  Published · v{activeTimetable.version || 1}
                </span>
                <span style={{ fontSize: 12, color: "#64748b" }}>Effective from {activeTimetable.effectiveFrom}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button type="button" className="ct-icon-btn" onClick={() => shiftWeek(-7)}><ChevronLeft size={15} /></button>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "#17365d", minWidth: 210, textAlign: "center" }}>{weekRangeLabel}</span>
                <button type="button" className="ct-icon-btn" onClick={() => shiftWeek(7)}><ChevronRight size={15} /></button>
                <Button variant="secondary" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => { setHistoryVersionOverride(null); setWeekStart(getMonday(todayIso)); }}>Today</Button>
              </div>
            </div>

            {/* Grid */}
            <div style={{ overflowX: "auto" }}>
              <table className="ct-grid">
                <thead>
                  <tr>
                    <th style={{ minWidth: 110 }}>Period / Time</th>
                    {weekDates.map((wd) => {
                      const isToday = wd.iso === todayIso;
                      return (
                        <th key={wd.iso} style={{ minWidth: 145, background: isToday ? "#eff6ff" : "#f8fafc", color: isToday ? "#1d4ed8" : "#17365d" }}>
                          <div>{wd.dayName}</div>
                          <div style={{ fontSize: 11, fontWeight: 500, color: isToday ? "#2563eb" : "#64748b" }}>{formatShortDate(wd.date)}</div>
                        </th>
                      );
                    })}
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
                    const pStart = timeToMinutes(p.startTime);
                    const pEnd = timeToMinutes(p.endTime);

                    return (
                      <tr key={p.id}>
                        <td style={{ background: "#f8fafc", fontWeight: 700, color: "#17365d" }}>
                          <div>{p.name}</div>
                          <div style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>{p.startTime} – {p.endTime}</div>
                        </td>
                        {weekDates.map((wd) => {
                          const hol = getHolidayDetails(wd.iso, scope, loaded.className, loaded.sectionName);
                          if (hol.isHoliday) {
                            return (
                              <td key={wd.iso} style={{ background: "#fef2f2", textAlign: "center", color: "#991b1b", fontSize: 11.5, fontWeight: 600 }}>
                                <div>{hol.label}</div>
                                <div style={{ fontSize: 10, opacity: 0.8 }}>Holiday</div>
                              </td>
                            );
                          }
                          const dayTimetable = timetableByDateMap[wd.iso];
                          const entry = dayTimetable
                            ? (dayTimetable.entries || []).find((e) => e.day === wd.dayName && e.periodId === p.id)
                            : null;
                          const isRunning = wd.iso === todayIso && nowMins >= pStart && nowMins < pEnd;
                          if (!dayTimetable) {
                            return <td key={wd.iso} style={{ textAlign: "center", color: "#94a3b8", fontSize: 10.5 }} title="Not effective on this date">—</td>;
                          }
                          if (!entry) return <td key={wd.iso} style={{ textAlign: "center", color: "#cbd5e1" }}>—</td>;

                          const sub = getSubjectById(entry.subjectId);
                          const substitution = getSubstitutionForSlot({ scope, date: wd.iso, className: loaded.className, sectionName: loaded.sectionName, periodId: p.id });
                          const tch = getTeacherById(substitution ? substitution.substituteTeacherId : entry.teacherId);
                          const pal = pastel(entry.subjectId);

                          return (
                            <td key={wd.iso} style={{ padding: 6, background: isRunning ? "#eff6ff" : "#fff" }}>
                              <button
                                type="button"
                                onClick={() => setLectureModal({ entry, sub, tch, substitution, origTch: substitution ? getTeacherById(entry.teacherId) : null, period: p, date: wd.iso, dayName: wd.dayName })}
                                style={{
                                  width: "100%",
                                  textAlign: "left",
                                  background: pal.bg,
                                  border: substitution ? "1.5px solid #9333ea" : isRunning ? "2px solid #2879c7" : `1px solid ${pal.border}`,
                                  borderRadius: 8,
                                  padding: "7px 9px",
                                  cursor: "pointer",
                                }}
                              >
                                <div style={{ fontWeight: 700, fontSize: 12.5, color: pal.text }}>{sub?.name || entry.subjectId}</div>
                                <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{tch?.name || entry.teacherId}</div>
                                {substitution && (
                                  <span style={{ display: "inline-block", marginTop: 3, fontSize: 9.5, fontWeight: 700, background: "#f3e8ff", color: "#7e22ce", padding: "1px 6px", borderRadius: 999 }}>
                                    Substituted
                                  </span>
                                )}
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
          </div>

          {/* Weekly Subject Summary */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            <button
              type="button"
              onClick={() => setSummaryOpen((o) => !o)}
              style={{ width: "100%", padding: "11px 16px", background: "#f8fafc", border: "none", borderBottom: summaryOpen ? "1px solid #e2e8f0" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 13.5, color: "#17365d", cursor: "pointer" }}
            >
              <span>Weekly Subject Summary ({subjectSummary.length} subjects)</span>
              {summaryOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {summaryOpen && (
              <div style={{ overflowX: "auto" }}>
                <table className="ct-grid">
                  <thead>
                    <tr>
                      <th>Subject Name</th>
                      <th>Subject Code</th>
                      <th>Assigned Teacher</th>
                      <th style={{ textAlign: "center" }}>Weekly Periods</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subjectSummary.map((row) => (
                      <tr key={row.subjectId}>
                        <td><strong>{row.subjectName}</strong></td>
                        <td>{row.subjectCode}</td>
                        <td>{row.teacherName}</td>
                        <td style={{ textAlign: "center", fontWeight: 700 }}>{row.weeklyPeriods}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* LECTURE DETAILS MODAL (READ-ONLY) */}
      {lectureModal && (
        <div className="ct-modal-backdrop" onClick={() => setLectureModal(null)}>
          <div className="ct-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="ct-modal-head"><h3>Lecture Details</h3><button type="button" onClick={() => setLectureModal(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13 }}>
              {[
                ["Subject", `${lectureModal.sub?.name || lectureModal.entry.subjectId} (${lectureModal.sub?.code || "—"})`],
                ["Teacher", lectureModal.tch?.name || lectureModal.entry.teacherId],
                ...(lectureModal.substitution && lectureModal.origTch ? [["Original Teacher", `${lectureModal.origTch.name} (Substituted)`]] : []),
                ["Class & Section", `${loaded?.className} - Section ${loaded?.sectionName}`],
                ["Period", lectureModal.period.name],
                ["Date", `${lectureModal.dayName}, ${lectureModal.date}`],
                ["Timing", `${lectureModal.period.startTime} – ${lectureModal.period.endTime} (${lectureModal.period.duration} min)`],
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

      {/* TIMETABLE HISTORY MODAL */}
      {historyOpen && (
        <div className="ct-modal-backdrop" onClick={() => setHistoryOpen(false)}>
          <div className="ct-modal" style={{ maxWidth: 760, width: "95vw" }} onClick={(e) => e.stopPropagation()}>
            <div className="ct-modal-head"><h3>Published Timetable History</h3><button type="button" onClick={() => setHistoryOpen(false)}><X size={16} /></button></div>
            <div style={{ padding: 16, overflowX: "auto" }}>
              {publishedHistory.length === 0 ? (
                <div style={{ padding: 32, textAlign: "center", color: "#64748b" }}>No historical published versions available.</div>
              ) : (
                <table className="ct-grid">
                  <thead>
                    <tr>
                      <th>Version</th>
                      <th>Effective From</th>
                      <th>Published By</th>
                      <th>Published At</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {publishedHistory.map((h) => (
                      <tr key={h.id}>
                        <td><strong>v{h.version || 1}</strong></td>
                        <td>{h.effectiveFrom}</td>
                        <td>{h.publishedBy || "—"}</td>
                        <td>{h.publishedAt ? new Date(h.publishedAt).toLocaleDateString("en-IN") : "—"}</td>
                        <td><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: "#dcfce7", color: "#166534" }}>{h.status}</span></td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <Button variant="secondary" style={{ padding: "4px 8px", fontSize: 12, marginRight: 4 }} onClick={() => { setHistoryVersionOverride(h); setHistoryOpen(false); }}>View</Button>
                          <Button variant="secondary" style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => handlePrintOrPdf(h, false)}><Printer size={12} /></Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .ct-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .ct-icon-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 5px 7px; cursor: pointer; color: #475569; display: inline-flex; align-items: center; }
        .ct-grid { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .ct-grid th { background: #f8fafc; color: #17365d; padding: 9px 10px; border: 1px solid #e2e8f0; text-align: left; font-size: 11.5px; }
        .ct-grid td { border: 1px solid #e2e8f0; padding: 7px 10px; }
        .ct-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .ct-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .ct-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .ct-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: #17365d; }
        .ct-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
      `}</style>
    </div>
  );
}
