/**
 * Shared frontend store for Period Configurations, Timetables, Conflict Detection,
 * and Auto-Generation.
 * Reused by Create Timetable, Class Timetable, Teacher Timetable, Substitution Management,
 * and Period-wise Attendance.
 */

import { getAllocationsBySection } from "./subjectTeacherAllocationStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_timetable_store_v1";
const listeners = new Set();

export const WEEKDAYS_ALL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const PERIOD_TYPES = ["Lecture", "Short Break", "Lunch Break", "Assembly", "Activity"];

function defaultPeriods() {
  return [
    { id: "P1", sequence: 1, name: "P1", type: "Lecture", startTime: "08:00", endTime: "08:45", duration: 45 },
    { id: "P2", sequence: 2, name: "P2", type: "Lecture", startTime: "08:45", endTime: "09:30", duration: 45 },
    { id: "B1", sequence: 3, name: "Recess", type: "Short Break", startTime: "09:30", endTime: "09:45", duration: 15 },
    { id: "P3", sequence: 4, name: "P3", type: "Lecture", startTime: "09:45", endTime: "10:30", duration: 45 },
    { id: "P4", sequence: 5, name: "P4", type: "Lecture", startTime: "10:30", endTime: "11:15", duration: 45 },
    { id: "B2", sequence: 6, name: "Lunch", type: "Lunch Break", startTime: "11:15", endTime: "11:45", duration: 30 },
    { id: "P5", sequence: 7, name: "P5", type: "Lecture", startTime: "11:45", endTime: "12:30", duration: 45 },
  ];
}

export function timeToMinutes(hhmm) {
  const parts = String(hhmm || "").split(":");
  if (parts.length < 2) return 0;
  return (Number(parts[0]) || 0) * 60 + (Number(parts[1]) || 0);
}

export function minutesToTime(mins) {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function buildSeedTimetables() {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const now = "2026-04-01T10:00:00.000Z";

  // Conflict-free schedule for Class 1 - Section A
  const c1aMatrix = {
    Monday:    [["P1", "sub-eng", "tch-001"], ["P2", "sub-math", "tch-002"], ["P3", "sub-sci", "tch-003"], ["P4", "sub-hin", "tch-004"], ["P5", "sub-comp", "tch-006"]],
    Tuesday:   [["P1", "sub-math", "tch-002"], ["P2", "sub-eng", "tch-001"], ["P3", "sub-comp", "tch-006"], ["P4", "sub-sci", "tch-003"], ["P5", "sub-hin", "tch-004"]],
    Wednesday: [["P1", "sub-eng", "tch-001"], ["P2", "sub-sci", "tch-003"], ["P3", "sub-math", "tch-002"], ["P4", "sub-comp", "tch-006"], ["P5", "sub-eng", "tch-001"]],
    Thursday:  [["P1", "sub-math", "tch-002"], ["P2", "sub-hin", "tch-004"], ["P3", "sub-eng", "tch-001"], ["P4", "sub-math", "tch-002"], ["P5", "sub-sci", "tch-003"]],
    Friday:    [["P1", "sub-sci", "tch-003"], ["P2", "sub-comp", "tch-006"], ["P3", "sub-hin", "tch-004"], ["P4", "sub-eng", "tch-001"], ["P5", "sub-math", "tch-002"]],
  };

  // Conflict-free schedule for Class 2 - Section A (zero teacher overlap with Class 1-A!)
  const c2aMatrix = {
    Monday:    [["P1", "sub-math", "tch-002"], ["P2", "sub-sci", "tch-003"], ["P3", "sub-sst", "tch-007"], ["P4", "sub-eng", "tch-001"], ["P5", "sub-sst", "tch-007"]],
    Tuesday:   [["P1", "sub-eng", "tch-001"], ["P2", "sub-math", "tch-002"], ["P3", "sub-sci", "tch-003"], ["P4", "sub-sst", "tch-007"], ["P5", "sub-eng", "tch-001"]],
    Wednesday: [["P1", "sub-sci", "tch-003"], ["P2", "sub-eng", "tch-001"], ["P3", "sub-sst", "tch-007"], ["P4", "sub-math", "tch-002"], ["P5", "sub-math", "tch-002"]],
    Thursday:  [["P1", "sub-sst", "tch-007"], ["P2", "sub-math", "tch-002"], ["P3", "sub-sci", "tch-003"], ["P4", "sub-eng", "tch-001"], ["P5", "sub-sst", "tch-007"]],
    Friday:    [["P1", "sub-eng", "tch-001"], ["P2", "sub-sci", "tch-003"], ["P3", "sub-math", "tch-002"], ["P4", "sub-sci", "tch-003"], ["P5", "sub-sst", "tch-007"]],
  };

  const toEntries = (prefix, matrix) => {
    const out = [];
    days.forEach((day) => {
      (matrix[day] || []).forEach(([periodId, subjectId, teacherId]) => {
        out.push({
          id: `${prefix}-${day.slice(0, 3).toLowerCase()}-${periodId}`,
          day,
          periodId,
          subjectId,
          teacherId,
          allocationId: "",
          locked: false,
        });
      });
    });
    return out;
  };

  return [
    {
      id: "tt-seed-c1a-v1",
      version: 1,
      schoolId: "default-school",
      branchId: "main-campus",
      academicYearId: "ay-2026-27",
      className: "Class 1",
      sectionName: "A",
      effectiveFrom: "2026-04-01",
      status: "Published",
      entries: toEntries("c1a", c1aMatrix),
      createdBy: "School Admin",
      publishedBy: "School Admin",
      publishedAt: now,
      updatedAt: now,
    },
    {
      id: "tt-seed-c2a-v1",
      version: 1,
      schoolId: "default-school",
      branchId: "main-campus",
      academicYearId: "ay-2026-27",
      className: "Class 2",
      sectionName: "A",
      effectiveFrom: "2026-04-01",
      status: "Published",
      entries: toEntries("c2a", c2aMatrix),
      createdBy: "School Admin",
      publishedBy: "School Admin",
      publishedAt: now,
      updatedAt: now,
    },
  ];
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { periodConfigs: [], timetables: buildSeedTimetables() };
    const parsed = JSON.parse(raw);
    const tts = Array.isArray(parsed?.timetables) ? parsed.timetables : [];
    return {
      periodConfigs: Array.isArray(parsed?.periodConfigs) ? parsed.periodConfigs : [],
      timetables: tts.length > 0 ? tts : buildSeedTimetables(),
    };
  } catch {
    return { periodConfigs: [], timetables: buildSeedTimetables() };
  }
}

let state = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeTimetableStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function getPeriodSettings(scope = {}, className = "") {
  const cfg = state.periodConfigs.find(
    (c) =>
      matchesScope(c, scope) &&
      (!className || !c.classNames?.length || c.classNames.includes(className)) &&
      Array.isArray(c.periods) &&
      c.periods.length > 0
  );
  if (cfg) return JSON.parse(JSON.stringify(cfg));
  return {
    id: "cfg-default",
    name: "Default Schedule",
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    classNames: [],
    workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    schoolStartTime: "08:00",
    schoolEndTime: "12:30",
    defaultDuration: 45,
    periods: defaultPeriods(),
  };
}

export function savePeriodSettings(scope = {}, config = {}) {
  const periods = [...(config.periods || [])].map((p, idx) => ({
    ...p,
    sequence: idx + 1,
    duration: Math.max(1, timeToMinutes(p.endTime) - timeToMinutes(p.startTime)),
  }));

  if (periods.length === 0) {
    throw new Error("Add at least one period before saving Period Settings.");
  }

  for (let i = 0; i < periods.length; i += 1) {
    const s = timeToMinutes(periods[i].startTime);
    const e = timeToMinutes(periods[i].endTime);
    if (e <= s) {
      throw new Error(`Period "${periods[i].name}": End time must be after start time.`);
    }
    if (i > 0) {
      const prevEnd = timeToMinutes(periods[i - 1].endTime);
      if (s < prevEnd) {
        throw new Error(`Period "${periods[i].name}" overlaps with "${periods[i - 1].name}".`);
      }
    }
  }

  const record = {
    id: config.id && config.id !== "cfg-default" ? config.id : `cfg-${Date.now().toString(36)}`,
    name: String(config.name || "Standard Schedule").trim(),
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    classNames: [...(config.classNames || [])],
    workingDays: config.workingDays?.length ? [...config.workingDays] : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    schoolStartTime: config.schoolStartTime || periods[0]?.startTime || "08:00",
    schoolEndTime: config.schoolEndTime || periods[periods.length - 1]?.endTime || "12:30",
    defaultDuration: Number(config.defaultDuration) || 45,
    periods,
    updatedAt: new Date().toISOString(),
  };

  const idx = state.periodConfigs.findIndex((c) => c.id === record.id || (matchesScope(c, scope) && JSON.stringify(c.classNames || []) === JSON.stringify(record.classNames || [])));
  const nextConfigs = idx >= 0
    ? state.periodConfigs.map((c, i) => (i === idx ? record : c))
    : [record, ...state.periodConfigs];

  state = { ...state, periodConfigs: nextConfigs };
  persist();
  notify();
  return record;
}

export function getTimetableRecord({ scope = {}, className, sectionName, preferPublished = false }) {
  const candidates = state.timetables.filter(
    (t) =>
      matchesScope(t, scope) &&
      t.className === className &&
      t.sectionName === sectionName
  );
  if (!candidates.length) return null;
  if (preferPublished) {
    return (
      candidates
        .filter((t) => t.status === "Published")
        .sort((a, b) => (b.version || 1) - (a.version || 1))[0] || null
    );
  }
  return candidates.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
}

export function getClassTimetable(className, sectionName, scope = {}) {
  return getTimetableRecord({ scope, className, sectionName, preferPublished: true });
}

export function getTimetableByDate({ className, sectionName, dateIso, scope = {} }) {
  const published = state.timetables
    .filter(
      (t) =>
        matchesScope(t, scope) &&
        t.className === className &&
        t.sectionName === sectionName &&
        t.status === "Published" &&
        (!t.effectiveFrom || !dateIso || t.effectiveFrom <= dateIso)
    )
    .sort((a, b) => String(b.effectiveFrom || "").localeCompare(String(a.effectiveFrom || "")));
  return published[0] || null;
}

export function getTimetableHistory(className, sectionName, scope = {}) {
  return state.timetables
    .filter((t) => matchesScope(t, scope) && t.className === className && t.sectionName === sectionName)
    .sort((a, b) => (b.version || 1) - (a.version || 1));
}

export function getTeacherTimetable(teacherId, scope = {}) {
  const results = [];
  // Keep ONLY the single latest Published version per (className, sectionName)
  // so historical published revisions never stack or create false conflicts.
  const latestByClassSec = new Map();
  state.timetables
    .filter((t) => matchesScope(t, scope) && t.status === "Published")
    .forEach((tt) => {
      const key = `${tt.className}::${tt.sectionName}`;
      const prev = latestByClassSec.get(key);
      if (
        !prev ||
        (tt.version || 1) > (prev.version || 1) ||
        String(tt.publishedAt || tt.updatedAt || "") > String(prev.publishedAt || prev.updatedAt || "")
      ) {
        latestByClassSec.set(key, tt);
      }
    });

  latestByClassSec.forEach((tt) => {
    const cfg = getPeriodSettings(scope, tt.className);
    (tt.entries || []).forEach((e) => {
      if (String(e.teacherId) === String(teacherId)) {
        const p = cfg.periods.find((item) => item.id === e.periodId);
        results.push({
          ...e,
          className: tt.className,
          sectionName: tt.sectionName,
          startTime: p?.startTime || "",
          endTime: p?.endTime || "",
          periodName: p?.name || e.periodId,
        });
      }
    });
  });
  return results;
}

/**
 * Checks real-time overlapping teacher conflicts by actual start/end minutes
 * across ALL saved/published timetables in the same scope.
 */
export function checkTeacherConflict({ scope = {}, className, sectionName, day, startTime, endTime, teacherId, ignoreEntryId = "" }) {
  if (!teacherId || !day || !startTime || !endTime) return null;
  const s1 = timeToMinutes(startTime);
  const e1 = timeToMinutes(endTime);

  for (const tt of state.timetables) {
    if (!matchesScope(tt, scope)) continue;
    // Compare against latest record of other class-sections
    if (tt.className === className && tt.sectionName === sectionName) continue;
    const cfg = getPeriodSettings(scope, tt.className);
    for (const entry of tt.entries || []) {
      if (entry.id === ignoreEntryId) continue;
      if (String(entry.teacherId) !== String(teacherId)) continue;
      if (entry.day !== day) continue;
      const p = cfg.periods.find((item) => item.id === entry.periodId);
      if (!p) continue;
      const s2 = timeToMinutes(p.startTime);
      const e2 = timeToMinutes(p.endTime);
      if (s1 < e2 && s2 < e1) {
        const tch = getTeacherById(teacherId);
        return {
          message: `Teacher conflict: ${tch?.name || teacherId} is already assigned to ${tt.className}-${tt.sectionName} on ${day} from ${p.startTime} to ${p.endTime}.`,
          conflictingClass: `${tt.className}-${tt.sectionName}`,
          day,
          time: `${p.startTime}–${p.endTime}`,
        };
      }
    }
  }
  return null;
}

export function getWeeklySubjectCounts({ scope = {}, className, sectionName, entries = [] }) {
  const allocs = getAllocationsBySection(className, sectionName, scope);
  const countMap = new Map();
  entries.forEach((e) => {
    if (!e.subjectId) return;
    countMap.set(e.subjectId, (countMap.get(e.subjectId) || 0) + 1);
  });

  return allocs.map((a) => {
    const sub = getSubjectById(a.subjectId);
    const tch = getTeacherById(a.teacherId);
    const scheduled = countMap.get(a.subjectId) || 0;
    const required = Number(a.periodsPerWeek) || 0;
    const remaining = required - scheduled;
    const status = remaining === 0 ? "Completed" : remaining > 0 ? "Pending" : "Exceeded";
    return {
      subjectId: a.subjectId,
      subjectName: sub?.name || a.subjectId,
      teacherId: a.teacherId,
      teacherName: tch?.name || a.teacherId,
      required,
      scheduled,
      remaining,
      status,
    };
  });
}

export function saveTimetableDraft({ scope = {}, className, sectionName, effectiveFrom, entries = [], existingId = "", createdBy = "School Admin" }) {
  const now = new Date().toISOString();
  const existing = existingId ? state.timetables.find((t) => t.id === existingId) : getTimetableRecord({ scope, className, sectionName });
  const isNewRevision = !existing || existing.status === "Published";
  const version = existing ? (isNewRevision ? (existing.version || 1) + 1 : existing.version || 1) : 1;

  const record = {
    id: isNewRevision ? `tt-${Date.now().toString(36)}` : existing.id,
    version,
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    className,
    sectionName,
    effectiveFrom: effectiveFrom || now.slice(0, 10),
    status: "Draft",
    entries: JSON.parse(JSON.stringify(entries)),
    createdBy: existing?.createdBy || createdBy,
    updatedAt: now,
  };

  state = {
    ...state,
    timetables: isNewRevision
      ? [record, ...state.timetables]
      : state.timetables.map((t) => (t.id === record.id ? record : t)),
  };
  persist();
  notify();
  return record;
}

export function publishTimetable({ scope = {}, className, sectionName, effectiveFrom, entries = [], existingId = "", publishedBy = "School Admin" }) {
  const cfg = getPeriodSettings(scope, className);
  const blocking = [];

  entries.forEach((e) => {
    const p = cfg.periods.find((item) => item.id === e.periodId);
    if (!p) return;
    const conflict = checkTeacherConflict({
      scope,
      className,
      sectionName,
      day: e.day,
      startTime: p.startTime,
      endTime: p.endTime,
      teacherId: e.teacherId,
      ignoreEntryId: e.id,
    });
    if (conflict) blocking.push(conflict.message);
  });

  if (blocking.length > 0) {
    throw new Error(`Cannot publish with unresolved conflicts:\n${blocking[0]}`);
  }
  if (!entries.length) {
    throw new Error("Cannot publish an empty timetable.");
  }

  const now = new Date().toISOString();
  const draft = saveTimetableDraft({ scope, className, sectionName, effectiveFrom, entries, existingId, createdBy: publishedBy });
  const published = {
    ...draft,
    status: "Published",
    publishedBy,
    publishedAt: now,
    updatedAt: now,
  };
  state = {
    ...state,
    timetables: state.timetables.map((t) => (t.id === published.id ? published : t)),
  };
  persist();
  notify();
  return published;
}

/**
 * Constraint-based automatic timetable generator.
 * Distributes allocated subjects across available lecture slots avoiding teacher overlaps
 * and consecutive repeats where possible.
 */
export function generateTimetable({
  scope = {},
  className,
  sectionName,
  currentEntries = [],
  mode = "FILL_EMPTY", // FILL_EMPTY | REGENERATE_UNLOCKED
}) {
  const cfg = getPeriodSettings(scope, className);
  const allocs = getAllocationsBySection(className, sectionName, scope);
  if (!allocs.length) {
    return {
      entries: currentEntries,
      assigned: 0,
      unassigned: 0,
      reasons: ["No teacher allocations found for this class and section. Allocate subjects in Subject Teacher Allocation first."],
    };
  }

  const lecturePeriods = cfg.periods.filter((p) => p.type === "Lecture" || p.type === "Activity" || p.type === "Assembly");
  const baseEntries = mode === "REGENERATE_UNLOCKED"
    ? currentEntries.filter((e) => e.locked)
    : [...currentEntries];

  const occupiedKeys = new Set(baseEntries.map((e) => `${e.day}::${e.periodId}`));
  const usedBySubject = new Map();
  baseEntries.forEach((e) => usedBySubject.set(e.subjectId, (usedBySubject.get(e.subjectId) || 0) + 1));

  // Build queue of remaining subject slots
  const queue = [];
  allocs.forEach((a) => {
    const need = Math.max(0, (Number(a.periodsPerWeek) || 0) - (usedBySubject.get(a.subjectId) || 0));
    for (let i = 0; i < need; i += 1) {
      queue.push({ subjectId: a.subjectId, teacherId: a.teacherId, allocationId: a.id });
    }
  });

  const resultEntries = [...baseEntries];
  const reasons = [];
  let assigned = 0;
  let unassigned = 0;

  for (const item of queue) {
    let placed = false;
    // Prefer spreading across days with fewest occurrences of this subject
    const dayOrder = [...cfg.workingDays].sort((d1, d2) => {
      const c1 = resultEntries.filter((e) => e.day === d1 && e.subjectId === item.subjectId).length;
      const c2 = resultEntries.filter((e) => e.day === d2 && e.subjectId === item.subjectId).length;
      return c1 - c2;
    });

    for (const day of dayOrder) {
      for (const p of lecturePeriods) {
        const key = `${day}::${p.id}`;
        if (occupiedKeys.has(key)) continue;
        const conflict = checkTeacherConflict({
          scope,
          className,
          sectionName,
          day,
          startTime: p.startTime,
          endTime: p.endTime,
          teacherId: item.teacherId,
        });
        if (conflict) continue;

        resultEntries.push({
          id: `ent-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          day,
          periodId: p.id,
          subjectId: item.subjectId,
          teacherId: item.teacherId,
          allocationId: item.allocationId,
          locked: false,
        });
        occupiedKeys.add(key);
        assigned += 1;
        placed = true;
        break;
      }
      if (placed) break;
    }

    if (!placed) {
      unassigned += 1;
      const sub = getSubjectById(item.subjectId);
      const tch = getTeacherById(item.teacherId);
      const msg = `${sub?.name || item.subjectId} (${tch?.name || item.teacherId}) could not be placed — insufficient free slots or teacher overlap.`;
      if (!reasons.includes(msg)) reasons.push(msg);
    }
  }

  return { entries: resultEntries, assigned, unassigned, reasons };
}
