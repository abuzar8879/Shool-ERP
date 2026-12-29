import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
  StickyActionBar,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getActiveSubjectsForClass, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllocationsBySection, subscribeAllocationStore } from "../../data/subjectTeacherAllocationStore.js";
import { getTeacherById } from "../../data/teacherStore.js";
import {
  PERIOD_TYPES,
  WEEKDAYS_ALL,
  checkTeacherConflict,
  generateTimetable,
  getPeriodSettings,
  getTimetableRecord,
  getWeeklySubjectCounts,
  minutesToTime,
  publishTimetable,
  savePeriodSettings,
  saveTimetableDraft,
  subscribeTimetableStore,
  timeToMinutes,
} from "../../data/timetableStore.js";

const SUBJECT_PASTELS = [
  { bg: "#dbeafe", border: "#93c5fd", text: "#1e3a8a" },
  { bg: "#dcfce7", border: "#86efac", text: "#14532d" },
  { bg: "#fef3c7", border: "#fcd34d", text: "#78350f" },
  { bg: "#f3e8ff", border: "#d8b4fe", text: "#581c87" },
  { bg: "#e0e7ff", border: "#a5b4fc", text: "#312e81" },
  { bg: "#fce7f3", border: "#f9a8d4", text: "#831843" },
  { bg: "#ccfbf1", border: "#5eead4", text: "#134e4a" },
];

function pastelForSubject(subjectId) {
  let h = 0;
  const s = String(subjectId || "");
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % SUBJECT_PASTELS.length;
  return SUBJECT_PASTELS[h];
}

function getTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CreateTimetablePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  user = null,
}) {
  const [ttTick, setTtTick] = useState(0);
  const [allocTick, setAllocTick] = useState(0);

  const [classInput, setClassInput] = useState("");
  const [sectionInput, setSectionInput] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(getTodayIso);

  const [loadedKey, setLoadedKey] = useState(null); // { className, sectionName }
  const [entries, setEntries] = useState([]);
  const [existingRecord, setExistingRecord] = useState(null);
  const [dirty, setDirty] = useState(false);

  const [weeklyOpen, setWeeklyOpen] = useState(true);
  const [swapSource, setSwapSource] = useState(null); // entry being moved/swapped

  // Modals
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cfgDraft, setCfgDraft] = useState(null);
  const [cfgError, setCfgError] = useState("");

  const [cellModal, setCellModal] = useState(null); // { day, period, entry }
  const [modalSubjectId, setModalSubjectId] = useState("");
  const [modalTeacherId, setModalTeacherId] = useState("");
  const [modalLocked, setModalLocked] = useState(false);

  const [autoOpen, setAutoOpen] = useState(false);
  const [autoMode, setAutoMode] = useState("FILL_EMPTY");
  const [autoResult, setAutoResult] = useState(null);

  const [publishOpen, setPublishOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeTimetableStore(() => setTtTick((v) => v + 1)), []);
  useEffect(() => subscribeAllocationStore(() => setAllocTick((v) => v + 1)), []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, activeYear?.id]
  );

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const sectionOptions = useMemo(() => {
    const cls = classList.find((c) => c.name === classInput);
    return (cls?.sections || []).map((s) => ({ value: s.name, label: `Section ${s.name}` }));
  }, [classList, classInput]);

  const periodConfig = useMemo(
    () => getPeriodSettings(scope, loadedKey?.className || classInput),
    [scope, loadedKey?.className, classInput, ttTick]
  );

  const handleLoadTimetable = () => {
    if (!classInput || !sectionInput) {
      setToast({ type: "error", message: "Please select both class and section." });
      return;
    }
    const existing = getTimetableRecord({ scope, className: classInput, sectionName: sectionInput });
    setLoadedKey({ className: classInput, sectionName: sectionInput });
    setExistingRecord(existing);
    setEntries(existing ? JSON.parse(JSON.stringify(existing.entries || [])) : []);
    if (existing?.effectiveFrom) setEffectiveFrom(existing.effectiveFrom);
    setDirty(false);
    setSwapSource(null);
  };

  // Real-time conflict map { [entryId]: message }
  const conflictMap = useMemo(() => {
    const map = {};
    if (!loadedKey) return map;
    entries.forEach((e) => {
      const p = periodConfig.periods.find((item) => item.id === e.periodId);
      if (!p) return;
      const conflict = checkTeacherConflict({
        scope,
        className: loadedKey.className,
        sectionName: loadedKey.sectionName,
        day: e.day,
        startTime: p.startTime,
        endTime: p.endTime,
        teacherId: e.teacherId,
        ignoreEntryId: e.id,
      });
      if (conflict) map[e.id] = conflict.message;
    });
    return map;
  }, [entries, periodConfig, loadedKey, scope, ttTick]);

  const conflictList = Object.values(conflictMap);

  const lecturePeriods = useMemo(
    () => periodConfig.periods.filter((p) => !["Short Break", "Lunch Break"].includes(p.type)),
    [periodConfig.periods]
  );

  const totalSlots = lecturePeriods.length * (periodConfig.workingDays?.length || 0);
  const assignedCount = entries.length;
  const remainingSlots = Math.max(0, totalSlots - assignedCount);

  const weeklyCounts = useMemo(
    () =>
      loadedKey
        ? getWeeklySubjectCounts({
            scope,
            className: loadedKey.className,
            sectionName: loadedKey.sectionName,
            entries,
          })
        : [],
    [loadedKey, scope, entries, allocTick]
  );

  const sectionAllocations = useMemo(
    () => (loadedKey ? getAllocationsBySection(loadedKey.className, loadedKey.sectionName, scope) : []),
    [loadedKey, scope, allocTick]
  );

  const classSubjects = useMemo(
    () => (loadedKey ? getActiveSubjectsForClass(loadedKey.className, scope.academicYearId) : []),
    [loadedKey, scope.academicYearId]
  );

  const openCellModal = (day, period, entry = null) => {
    if (["Short Break", "Lunch Break"].includes(period.type)) return;

    // Click-based Swap / Move mode
    if (swapSource) {
      if (swapSource.day === day && swapSource.periodId === period.id) {
        setSwapSource(null);
        return;
      }
      setEntries((prev) => {
        const next = prev.map((e) => {
          if (e.id === swapSource.id) return { ...e, day, periodId: period.id };
          if (entry && e.id === entry.id) return { ...e, day: swapSource.day, periodId: swapSource.periodId };
          return e;
        });
        return next;
      });
      setDirty(true);
      setSwapSource(null);
      setToast({ type: "success", message: entry ? "Swapped lectures." : "Moved lecture." });
      return;
    }

    setCellModal({ day, period, entry });
    setModalSubjectId(entry?.subjectId || "");
    setModalTeacherId(entry?.teacherId || "");
    setModalLocked(Boolean(entry?.locked));
  };

  const handleSubjectPickInModal = (subId) => {
    setModalSubjectId(subId);
    const alloc = sectionAllocations.find((a) => a.subjectId === subId);
    setModalTeacherId(alloc ? alloc.teacherId : "");
  };

  const handleSaveCell = (e) => {
    e.preventDefault();
    if (!cellModal || !modalSubjectId || !modalTeacherId) return;
    const alloc = sectionAllocations.find((a) => a.subjectId === modalSubjectId && a.teacherId === modalTeacherId);

    setEntries((prev) => {
      const filtered = prev.filter((item) => !(item.day === cellModal.day && item.periodId === cellModal.period.id));
      return [
        ...filtered,
        {
          id: cellModal.entry?.id || `ent-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          day: cellModal.day,
          periodId: cellModal.period.id,
          subjectId: modalSubjectId,
          teacherId: modalTeacherId,
          allocationId: alloc?.id || "",
          locked: modalLocked,
        },
      ];
    });
    setDirty(true);
    setCellModal(null);
  };

  const handleRemoveCell = () => {
    if (!cellModal?.entry) return;
    setEntries((prev) => prev.filter((item) => item.id !== cellModal.entry.id));
    setDirty(true);
    setCellModal(null);
  };

  const handleSaveDraft = () => {
    if (!loadedKey) return;
    const rec = saveTimetableDraft({
      scope,
      className: loadedKey.className,
      sectionName: loadedKey.sectionName,
      effectiveFrom,
      entries,
      existingId: existingRecord?.id || "",
      createdBy: user?.name || user?.username || "School Admin",
    });
    setExistingRecord(rec);
    setDirty(false);
    setToast({ type: "success", message: `Timetable draft saved (v${rec.version}).` });
  };

  const handleConfirmPublish = () => {
    if (!loadedKey) return;
    try {
      const pub = publishTimetable({
        scope,
        className: loadedKey.className,
        sectionName: loadedKey.sectionName,
        effectiveFrom,
        entries,
        existingId: existingRecord?.id || "",
        publishedBy: user?.name || user?.username || "School Admin",
      });
      setExistingRecord(pub);
      setDirty(false);
      setPublishOpen(false);
      setToast({
        type: "success",
        message: "Timetable published successfully.",
      });
    } catch (err) {
      setPublishOpen(false);
      setToast({ type: "error", message: err.message });
    }
  };

  const handleRunAutoGenerate = () => {
    if (!loadedKey) return;
    const res = generateTimetable({
      scope,
      className: loadedKey.className,
      sectionName: loadedKey.sectionName,
      currentEntries: entries,
      mode: autoMode,
    });
    setEntries(res.entries);
    setDirty(true);
    setAutoResult(res);
  };

  const openPeriodSettings = () => {
    setCfgDraft(JSON.parse(JSON.stringify(periodConfig)));
    setCfgError("");
    setSettingsOpen(true);
  };

  const handleAutoCalcTimings = () => {
    if (!cfgDraft) return;
    let cursor = timeToMinutes(cfgDraft.schoolStartTime || "08:00");
    const nextPeriods = cfgDraft.periods.map((p) => {
      const dur = Number(p.duration) || Number(cfgDraft.defaultDuration) || 45;
      const startTime = minutesToTime(cursor);
      cursor += dur;
      return { ...p, startTime, endTime: minutesToTime(cursor), duration: dur };
    });
    setCfgDraft({ ...cfgDraft, periods: nextPeriods });
  };

  const handleSavePeriodSettings = () => {
    setCfgError("");
    try {
      savePeriodSettings(scope, cfgDraft);
      setSettingsOpen(false);
      setToast({ type: "success", message: "Period settings saved." });
    } catch (err) {
      setCfgError(err.message);
    }
  };

  const modalSubjectAlloc = sectionAllocations.find((a) => a.subjectId === modalSubjectId);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, paddingBottom: 86 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Create Timetable
          </h1>
          {loadedKey && (
            <span
              style={{
                padding: "3px 10px",
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                background:
                  existingRecord?.status === "Published" && !dirty
                    ? "#dcfce7"
                    : existingRecord?.status === "Published" && dirty
                    ? "#ffedd5"
                    : "#fef3c7",
                color:
                  existingRecord?.status === "Published" && !dirty
                    ? "#166534"
                    : existingRecord?.status === "Published" && dirty
                    ? "#9a3412"
                    : "#92400e",
              }}
            >
              {existingRecord?.status === "Published" && !dirty
                ? `Published (v${existingRecord.version})`
                : existingRecord?.status === "Published" && dirty
                ? "Unpublished Changes"
                : "Draft"}
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {loadedKey && existingRecord?.status === "Published" && (
            <Link
              to={`/workspace/academics/timetable/class?class=${encodeURIComponent(loadedKey.className)}&section=${encodeURIComponent(loadedKey.sectionName)}&date=${encodeURIComponent(effectiveFrom)}`}
            >
              <Button variant="secondary">View Class Timetable</Button>
            </Link>
          )}
          <Button variant="secondary" onClick={openPeriodSettings}>
            <Settings size={14} /> Period Settings
          </Button>
          <Button variant="primary" disabled={!loadedKey} onClick={() => { setAutoResult(null); setAutoOpen(true); }}>
            <Sparkles size={14} /> Auto Generate
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, alignItems: "end" }}>
        <div>
          <label className="tt-label">Academic Year</label>
          <Input value={activeYear?.name || "2026-2027"} readOnly style={{ background: "#f1f5f9" }} />
        </div>
        <div>
          <label className="tt-label">Branch</label>
          <Input value={activeBranch?.name || "Main Campus"} readOnly style={{ background: "#f1f5f9" }} />
        </div>
        <div>
          <label className="tt-label">Class</label>
          <SearchableSelect
            ariaLabel="Class"
            options={classList.map((c) => ({ value: c.name, label: c.name }))}
            value={classInput}
            onChange={(val) => { setClassInput(val); setSectionInput(""); }}
            placeholder="Select class"
          />
        </div>
        <div>
          <label className="tt-label">Section</label>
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
          <label className="tt-label">Effective From</label>
          <Input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
        </div>
        <Button variant="primary" onClick={handleLoadTimetable}>Load Timetable</Button>
      </div>

      {/* Conflict Alert */}
      {conflictList.length > 0 && (
        <div style={{ padding: "10px 14px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <AlertTriangle size={16} />
          <span>{conflictList[0]} {conflictList.length > 1 ? `(+${conflictList.length - 1} more conflict)` : ""}</span>
        </div>
      )}

      {swapSource && (
        <div style={{ padding: "8px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #93c5fd", color: "#1d4ed8", fontSize: 12.5, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Move/Swap mode active — click any destination lecture slot to move or swap.</span>
          <Button variant="secondary" style={{ padding: "3px 8px", fontSize: 12 }} onClick={() => setSwapSource(null)}>Cancel</Button>
        </div>
      )}

      {/* Weekly Timetable Grid */}
      {!loadedKey ? (
        <div style={{ background: "#fff", border: "1px dashed #cbd5e1", borderRadius: 12, padding: 48, textAlign: "center", color: "#64748b" }}>
          Select a class and section above, then click <strong>Load Timetable</strong>.
        </div>
      ) : (
        <>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflowX: "auto" }}>
            <table className="tt-grid">
              <thead>
                <tr>
                  <th style={{ minWidth: 115 }}>Period / Time</th>
                  {periodConfig.workingDays.map((day) => (
                    <th key={day} style={{ minWidth: 145 }}>{day}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periodConfig.periods.map((p) => {
                  const isBreak = ["Short Break", "Lunch Break"].includes(p.type);
                  if (isBreak) {
                    return (
                      <tr key={p.id}>
                        <td colSpan={periodConfig.workingDays.length + 1} style={{ background: "#f1f5f9", textAlign: "center", fontWeight: 700, fontSize: 12, color: "#475569", padding: "8px 12px", letterSpacing: "0.06em" }}>
                          {p.name.toUpperCase()} · {p.startTime} – {p.endTime}
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={p.id}>
                      <td style={{ background: "#f8fafc", fontWeight: 700, color: "#17365d" }}>
                        <div>{p.name}</div>
                        <div style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>{p.startTime} – {p.endTime}</div>
                      </td>
                      {periodConfig.workingDays.map((day) => {
                        const entry = entries.find((e) => e.day === day && e.periodId === p.id);
                        const hasConflict = entry && Boolean(conflictMap[entry.id]);
                        const sub = entry ? getSubjectById(entry.subjectId) : null;
                        const tch = entry ? getTeacherById(entry.teacherId) : null;
                        const pal = entry ? pastelForSubject(entry.subjectId) : null;
                        const isSwapOrigin = swapSource && swapSource.id === entry?.id;

                        return (
                          <td
                            key={day}
                            onClick={() => openCellModal(day, p, entry)}
                            style={{
                              padding: 6,
                              cursor: "pointer",
                              verticalAlign: "middle",
                              background: hasConflict ? "#fef2f2" : "#fff",
                              outline: hasConflict ? "2px solid #dc2626" : isSwapOrigin ? "2px dashed #2879c7" : "none",
                              outlineOffset: -2,
                            }}
                          >
                            {entry ? (
                              <div style={{ background: pal.bg, border: `1px solid ${hasConflict ? "#dc2626" : pal.border}`, borderRadius: 8, padding: "7px 9px", position: "relative" }}>
                                <div style={{ fontWeight: 700, fontSize: 12.5, color: pal.text, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                                  <span>{sub?.name || entry.subjectId}</span>
                                  {entry.locked && <Lock size={11} />}
                                </div>
                                <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{tch?.name || entry.teacherId}</div>
                              </div>
                            ) : (
                              <div style={{ height: 50, border: "1px dashed #cbd5e1", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8" }}>
                                <Plus size={16} />
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Weekly Period Allocation Tracker */}
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            <button
              type="button"
              onClick={() => setWeeklyOpen((o) => !o)}
              style={{ width: "100%", padding: "11px 16px", background: "#f8fafc", border: "none", borderBottom: weeklyOpen ? "1px solid #e2e8f0" : "none", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 13.5, color: "#17365d", cursor: "pointer" }}
            >
              <span>Weekly Period Allocation ({weeklyCounts.length} subjects)</span>
              {weeklyOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {weeklyOpen && (
              <div style={{ overflowX: "auto" }}>
                {weeklyCounts.length === 0 ? (
                  <div style={{ padding: 18, fontSize: 13, color: "#64748b" }}>
                    No subject-teacher allocations found for {loadedKey.className}-{loadedKey.sectionName}.{" "}
                    <Link to="/workspace/academics/teacher-allocation" style={{ color: "#2879c7", fontWeight: 600 }}>Allocate Teachers</Link>
                  </div>
                ) : (
                  <table className="tt-grid">
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Allocated Teacher</th>
                        <th style={{ textAlign: "center" }}>Required</th>
                        <th style={{ textAlign: "center" }}>Scheduled</th>
                        <th style={{ textAlign: "center" }}>Remaining</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {weeklyCounts.map((row) => (
                        <tr key={row.subjectId}>
                          <td><strong>{row.subjectName}</strong></td>
                          <td>{row.teacherName}</td>
                          <td style={{ textAlign: "center" }}>{row.required}</td>
                          <td style={{ textAlign: "center", fontWeight: 700 }}>{row.scheduled}</td>
                          <td style={{ textAlign: "center" }}>{row.remaining}</td>
                          <td>
                            <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: row.status === "Completed" ? "#dcfce7" : row.status === "Exceeded" ? "#fee2e2" : "#fef3c7", color: row.status === "Completed" ? "#166534" : row.status === "Exceeded" ? "#991b1b" : "#92400e" }}>
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Sticky Bottom Action Bar */}
      {loadedKey && (
        <StickyActionBar
          left={
            <span style={{ fontSize: 13, color: "#334155" }}>
              Available: <strong>{totalSlots}</strong> · Assigned: <strong>{assignedCount}</strong> · Remaining: <strong>{remainingSlots}</strong> · Conflicts: <strong style={{ color: conflictList.length ? "#dc2626" : "#166534" }}>{conflictList.length}</strong>
            </span>
          }
        >
          <Button variant="secondary" onClick={handleLoadTimetable} disabled={!dirty}>
            <RotateCcw size={14} /> Reset Changes
          </Button>
          <Button variant="secondary" onClick={handleSaveDraft}>
            <Save size={14} /> Save Draft
          </Button>
          <Button variant="primary" disabled={conflictList.length > 0 || entries.length === 0} onClick={() => setPublishOpen(true)}>
            <Send size={14} /> Publish Timetable
          </Button>
        </StickyActionBar>
      )}

      {/* ASSIGN / EDIT PERIOD MODAL */}
      {cellModal && (
        <div className="tt-modal-backdrop">
          <div className="tt-modal" style={{ maxWidth: 440 }}>
            <div className="tt-modal-head">
              <h3>{cellModal.entry ? "Edit Period" : "Assign Period"}</h3>
              <button type="button" onClick={() => setCellModal(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveCell} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, fontSize: 12.5 }}>
                <strong>{loadedKey.className} - Sec {loadedKey.sectionName}</strong> · {cellModal.day} · {cellModal.period.name} ({cellModal.period.startTime}–{cellModal.period.endTime})
              </div>
              <div>
                <label className="tt-label">Subject *</label>
                <SearchableSelect
                  ariaLabel="Subject"
                  options={classSubjects.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` }))}
                  value={modalSubjectId}
                  onChange={handleSubjectPickInModal}
                  placeholder="Select subject"
                />
              </div>
              {modalSubjectId && !modalSubjectAlloc && (
                <div style={{ padding: "8px 10px", borderRadius: 8, background: "#fffbeb", border: "1px solid #fde68a", fontSize: 12, color: "#92400e" }}>
                  No teacher allocated for this subject.{" "}
                  <Link to="/workspace/academics/teacher-allocation" style={{ color: "#1d4ed8", fontWeight: 600 }}>Allocate Teacher</Link>
                </div>
              )}
              {modalSubjectAlloc && (
                <div style={{ fontSize: 12.5, color: "#334155", background: "#eff6ff", padding: "8px 10px", borderRadius: 8 }}>
                  Teacher: <strong>{getTeacherById(modalTeacherId)?.name || modalTeacherId}</strong> ({modalSubjectAlloc.periodsPerWeek} periods/week)
                </div>
              )}
              <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12.5, cursor: "pointer" }}>
                <input type="checkbox" checked={modalLocked} onChange={(e) => setModalLocked(e.target.checked)} />
                Lock period (preserve during Auto Generate)
              </label>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", paddingTop: 4 }}>
                <div style={{ display: "flex", gap: 6 }}>
                  {cellModal.entry && (
                    <>
                      <Button variant="secondary" type="button" onClick={() => { setSwapSource(cellModal.entry); setCellModal(null); }}>
                        <ArrowLeftRight size={13} /> Move/Swap
                      </Button>
                      <Button variant="secondary" type="button" style={{ color: "#b91c1c" }} onClick={handleRemoveCell}>
                        <Trash2 size={13} />
                      </Button>
                    </>
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button variant="secondary" type="button" onClick={() => setCellModal(null)}>Cancel</Button>
                  <Button variant="primary" type="submit" disabled={!modalSubjectId || !modalTeacherId}>Save Period</Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AUTO GENERATE MODAL */}
      {autoOpen && (
        <div className="tt-modal-backdrop">
          <div className="tt-modal" style={{ maxWidth: 460 }}>
            <div className="tt-modal-head"><h3>Auto Generate Timetable</h3><button type="button" onClick={() => setAutoOpen(false)}><X size={16} /></button></div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
              <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                <input type="radio" checked={autoMode === "FILL_EMPTY"} onChange={() => setAutoMode("FILL_EMPTY")} />
                <span>Fill Empty Periods Only</span>
              </label>
              <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                <input type="radio" checked={autoMode === "REGENERATE_UNLOCKED"} onChange={() => setAutoMode("REGENERATE_UNLOCKED")} />
                <span>Regenerate Unlocked Periods (preserves locked slots)</span>
              </label>
              {autoResult && (
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                  <div><strong>Assigned:</strong> {autoResult.assigned} · <strong>Unassigned:</strong> {autoResult.unassigned}</div>
                  {autoResult.reasons?.length > 0 && (
                    <ul style={{ margin: "6px 0 0", paddingLeft: 18, color: "#92400e", fontSize: 12 }}>
                      {autoResult.reasons.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  )}
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" onClick={() => setAutoOpen(false)}>Close</Button>
                <Button variant="primary" onClick={handleRunAutoGenerate}><Sparkles size={14} /> Run Generator</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PERIOD SETTINGS MODAL */}
      {settingsOpen && cfgDraft && (
        <div className="tt-modal-backdrop">
          <div className="tt-modal" style={{ maxWidth: 740, width: "95vw", maxHeight: "88vh", display: "flex", flexDirection: "column" }}>
            <div className="tt-modal-head"><h3>Period Settings</h3><button type="button" onClick={() => setSettingsOpen(false)}><X size={16} /></button></div>
            <div style={{ padding: 18, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                <div>
                  <label className="tt-label">Config Name</label>
                  <Input value={cfgDraft.name} onChange={(e) => setCfgDraft({ ...cfgDraft, name: e.target.value })} />
                </div>
                <div>
                  <label className="tt-label">Start Time</label>
                  <Input type="time" value={cfgDraft.schoolStartTime} onChange={(e) => setCfgDraft({ ...cfgDraft, schoolStartTime: e.target.value })} />
                </div>
                <div>
                  <label className="tt-label">Default Duration (min)</label>
                  <Input type="number" value={cfgDraft.defaultDuration} onChange={(e) => setCfgDraft({ ...cfgDraft, defaultDuration: Number(e.target.value) })} />
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {WEEKDAYS_ALL.map((day) => {
                  const active = (cfgDraft.workingDays || []).includes(day);
                  return (
                    <label key={day} style={{ fontSize: 12, padding: "4px 8px", borderRadius: 6, border: active ? "1.5px solid #2879c7" : "1px solid #cbd5e1", background: active ? "#eff6ff" : "#fff", cursor: "pointer", display: "inline-flex", gap: 4, alignItems: "center" }}>
                      <input type="checkbox" checked={active} onChange={() => setCfgDraft({ ...cfgDraft, workingDays: active ? cfgDraft.workingDays.filter((d) => d !== day) : [...cfgDraft.workingDays, day] })} />
                      {day.slice(0, 3)}
                    </label>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Button variant="secondary" onClick={() => setCfgDraft({ ...cfgDraft, periods: [...cfgDraft.periods, { id: `P${Date.now().toString(36)}`, name: `P${cfgDraft.periods.length + 1}`, type: "Lecture", startTime: "12:30", endTime: "13:15", duration: 45 }] })}>+ Add Period</Button>
                <Button variant="secondary" onClick={() => setCfgDraft({ ...cfgDraft, periods: [...cfgDraft.periods, { id: `B${Date.now().toString(36)}`, name: "Break", type: "Short Break", startTime: "10:00", endTime: "10:15", duration: 15 }] })}>+ Add Break</Button>
                <Button variant="secondary" onClick={handleAutoCalcTimings}>Auto-Calculate Timings</Button>
              </div>
              <table className="tt-grid">
                <thead><tr><th>Name</th><th>Type</th><th>Start</th><th>End</th><th>Min</th><th></th></tr></thead>
                <tbody>
                  {cfgDraft.periods.map((p, i) => (
                    <tr key={p.id}>
                      <td><Input value={p.name} onChange={(e) => setCfgDraft({ ...cfgDraft, periods: cfgDraft.periods.map((it, idx) => idx === i ? { ...it, name: e.target.value } : it) })} /></td>
                      <td>
                        <Select value={p.type} onChange={(e) => setCfgDraft({ ...cfgDraft, periods: cfgDraft.periods.map((it, idx) => idx === i ? { ...it, type: e.target.value } : it) })}>
                          {PERIOD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </Select>
                      </td>
                      <td><Input type="time" value={p.startTime} onChange={(e) => setCfgDraft({ ...cfgDraft, periods: cfgDraft.periods.map((it, idx) => idx === i ? { ...it, startTime: e.target.value } : it) })} /></td>
                      <td><Input type="time" value={p.endTime} onChange={(e) => setCfgDraft({ ...cfgDraft, periods: cfgDraft.periods.map((it, idx) => idx === i ? { ...it, endTime: e.target.value } : it) })} /></td>
                      <td><Input type="number" min={1} value={p.duration} onChange={(e) => setCfgDraft({ ...cfgDraft, periods: cfgDraft.periods.map((it, idx) => idx === i ? { ...it, duration: Number(e.target.value) } : it) })} style={{ width: 65 }} /></td>
                      <td><button type="button" onClick={() => setCfgDraft({ ...cfgDraft, periods: cfgDraft.periods.filter((_, idx) => idx !== i) })} style={{ border: "none", background: "none", color: "#b91c1c", cursor: "pointer" }}><Trash2 size={14} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {cfgError && <div style={{ color: "#b91c1c", fontSize: 12.5 }}>{cfgError}</div>}
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setSettingsOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleSavePeriodSettings}>Save Period Settings</Button>
            </div>
          </div>
        </div>
      )}

      {/* PUBLISH CONFIRM MODAL */}
      {publishOpen && (
        <div className="tt-modal-backdrop">
          <div className="tt-modal" style={{ maxWidth: 420 }}>
            <div className="tt-modal-head"><h3>Publish Timetable</h3><button type="button" onClick={() => setPublishOpen(false)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13.5, color: "#334155" }}>
              Publish timetable for <strong>{loadedKey?.className} - Sec {loadedKey?.sectionName}</strong> effective from <strong>{effectiveFrom}</strong>? It will immediately become live in Period-wise Attendance.
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setPublishOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleConfirmPublish}>Confirm &amp; Publish</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .tt-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .tt-grid { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .tt-grid th { background: #f8fafc; color: #17365d; padding: 9px 10px; border: 1px solid #e2e8f0; text-align: left; font-size: 11.5px; text-transform: uppercase; }
        .tt-grid td { border: 1px solid #e2e8f0; padding: 7px 10px; }
        .tt-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .tt-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .tt-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .tt-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: #17365d; }
        .tt-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
      `}</style>
    </div>
  );
}
