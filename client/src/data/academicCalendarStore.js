/**
 * Shared frontend store for Academic Calendar, Holidays, and Working Days.
 * Single source of truth reused by Daily Attendance, Period-wise Attendance,
 * Leave Management, Reports, Analysis, and upcoming Academics modules.
 */

const STORAGE_KEY = "ps_academic_calendar_v1";
const listeners = new Set();

export const EVENT_TYPES = [
  "Public Holiday",
  "School Holiday",
  "Festival",
  "Vacation",
  "Examination",
  "School Event",
  "Academic Activity",
  "Special Working Day",
  "Other",
];

export const WORKING_STATUSES = [
  "Working Day",
  "Non-Working Day",
  "Half Working Day",
];

export const SATURDAY_MODES = [
  { value: "ALL_WORKING", label: "All Saturdays Working" },
  { value: "ALL_HOLIDAY", label: "All Saturdays Holiday" },
  { value: "FIRST_THIRD", label: "1st & 3rd Saturday Holiday" },
  { value: "SECOND_FOURTH", label: "2nd & 4th Saturday Holiday" },
  { value: "CUSTOM", label: "Custom Saturday Selection" },
];

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const EVENT_COLOR_MAP = {
  "Working Day": { bg: "#dbeafe", color: "#1d4ed8", border: "#93c5fd" },
  "Public Holiday": { bg: "#fee2e2", color: "#991b1b", border: "#fca5a5" },
  "School Holiday": { bg: "#fee2e2", color: "#991b1b", border: "#fca5a5" },
  Festival: { bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5" },
  Vacation: { bg: "#ffedd5", color: "#9a3412", border: "#fdba74" },
  Examination: { bg: "#fef3c7", color: "#b45309", border: "#fcd34d" },
  "School Event": { bg: "#f3e8ff", color: "#7e22ce", border: "#d8b4fe" },
  "Academic Activity": { bg: "#e0e7ff", color: "#3730a3", border: "#a5b4fc" },
  "Special Working Day": { bg: "#ccfbf1", color: "#0f766e", border: "#5eead4" },
  Other: { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" },
};

function defaultWeeklySettings() {
  return {
    holidayDays: [0], // Sunday by default (configurable)
    saturdayMode: "SECOND_FOURTH",
    customHolidaySaturdays: [], // ISO date strings
  };
}

function buildSeedEvents() {
  const now = "2026-04-01T08:00:00.000Z";
  const ev = (id, name, eventType, startDate, endDate, totalDays, workingDayStatus, description = "") => ({
    id,
    schoolId: "default-school",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
    name,
    eventType,
    startDate,
    endDate,
    totalDays,
    classNames: [],
    sectionNames: [],
    workingDayStatus,
    description,
    createdBy: "School Admin",
    createdAt: now,
    updatedAt: now,
  });

  return [
    ev("cal-seed-ind", "Independence Day", "Public Holiday", "2026-08-15", "2026-08-15", 1, "Non-Working Day", "National holiday"),
    ev("cal-seed-gan", "Gandhi Jayanti", "Public Holiday", "2026-10-02", "2026-10-02", 1, "Non-Working Day", "National holiday"),
    ev("cal-seed-diw", "Diwali Vacation", "Vacation", "2026-11-08", "2026-11-12", 5, "Non-Working Day", "Festival break"),
    ev("cal-seed-ann", "Annual Day Celebration", "School Event", "2026-12-19", "2026-12-19", 1, "Working Day", "Cultural programme"),
    ev("cal-seed-xmas", "Winter Holiday", "School Holiday", "2026-12-25", "2026-12-25", 1, "Non-Working Day", "Christmas holiday"),
    ev("cal-seed-ut", "Unit Test II", "Examination", "2027-01-11", "2027-01-13", 3, "Working Day", "Term II unit assessments"),
    ev("cal-seed-rep", "Republic Day", "Public Holiday", "2027-01-26", "2027-01-26", 1, "Non-Working Day", "National holiday"),
  ];
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { events: buildSeedEvents(), weeklyByScope: {} };
    const parsed = JSON.parse(raw);
    const evs = Array.isArray(parsed?.events) ? parsed.events : [];
    return {
      events: evs.length > 0 ? evs : buildSeedEvents(),
      weeklyByScope: parsed?.weeklyByScope && typeof parsed.weeklyByScope === "object" ? parsed.weeklyByScope : {},
    };
  } catch {
    return { events: buildSeedEvents(), weeklyByScope: {} };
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

export function subscribeCalendarStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function scopeKey(scope = {}) {
  return `${scope.schoolId || "default-school"}::${scope.branchId || "main-campus"}::${scope.academicYearId || "ay-2026-27"}`;
}

export function getWeeklyHolidaySettings(scope = {}) {
  const key = scopeKey(scope);
  return { ...defaultWeeklySettings(), ...(state.weeklyByScope[key] || {}) };
}

export function updateWeeklyHolidaySettings(scope = {}, patch = {}) {
  const key = scopeKey(scope);
  const current = getWeeklyHolidaySettings(scope);
  state = {
    ...state,
    weeklyByScope: {
      ...state.weeklyByScope,
      [key]: { ...current, ...patch },
    },
  };
  persist();
  notify();
  return getWeeklyHolidaySettings(scope);
}

export function countDaysInclusive(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const s = new Date(`${startIso}T00:00:00`);
  const e = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return Math.floor((e.getTime() - s.getTime()) / 86400000) + 1;
}

function matchesEventScope(ev, scope = {}, className = "", sectionName = "") {
  if (scope.branchId && ev.branchId && ev.branchId !== "ALL" && ev.branchId !== scope.branchId) return false;
  if (scope.academicYearId && ev.academicYearId && ev.academicYearId !== scope.academicYearId) return false;
  if (className && Array.isArray(ev.classNames) && ev.classNames.length > 0 && !ev.classNames.includes(className)) return false;
  if (sectionName && Array.isArray(ev.sectionNames) && ev.sectionNames.length > 0 && !ev.sectionNames.includes(sectionName)) return false;
  return true;
}

export function getCalendarEvents(scope = {}, { type = "", workingStatus = "", className = "", search = "" } = {}) {
  const q = String(search || "").trim().toLowerCase();
  return state.events
    .filter((ev) => matchesEventScope(ev, scope, className))
    .filter((ev) => (!type || type === "ALL" ? true : ev.eventType === type))
    .filter((ev) => (!workingStatus || workingStatus === "ALL" ? true : ev.workingDayStatus === workingStatus))
    .filter((ev) => (!q ? true : ev.name.toLowerCase().includes(q) || String(ev.description || "").toLowerCase().includes(q)))
    .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
}

export function getEventsByDate(dateIso, scope = {}, className = "", sectionName = "") {
  if (!dateIso) return [];
  return state.events.filter(
    (ev) =>
      ev.startDate <= dateIso &&
      ev.endDate >= dateIso &&
      matchesEventScope(ev, scope, className, sectionName)
  );
}

export function getEventsByMonth(year, monthIndex, scope = {}, className = "") {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const start = `${year}-${mm}-01`;
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const end = `${year}-${mm}-${String(lastDay).padStart(2, "0")}`;
  return state.events.filter(
    (ev) => ev.startDate <= end && ev.endDate >= start && matchesEventScope(ev, scope, className)
  );
}

export function getEventsByAcademicYear(scope = {}) {
  return getCalendarEvents(scope);
}

function isWeeklyHolidayDate(dateIso, weekly) {
  const d = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  const dow = d.getDay();
  if (dow === 6) {
    const mode = weekly.saturdayMode || "ALL_WORKING";
    if (mode === "ALL_HOLIDAY") return true;
    if (mode === "ALL_WORKING") return false;
    const occurrence = Math.ceil(d.getDate() / 7);
    if (mode === "FIRST_THIRD") return occurrence === 1 || occurrence === 3;
    if (mode === "SECOND_FOURTH") return occurrence === 2 || occurrence === 4;
    if (mode === "CUSTOM") return (weekly.customHolidaySaturdays || []).includes(dateIso);
  }
  return (weekly.holidayDays || [0]).includes(dow);
}

/**
 * Resolves exact working-day status for a date.
 * Precedence:
 *   1. Most specific class/section event on that date
 *   2. Branch/school-wide event on that date
 *   3. Weekly holiday settings
 */
export function getHolidayDetails(dateIso, scope = {}, className = "", sectionName = "") {
  if (!dateIso) return { isHoliday: false, isSpecialWorkingDay: false, isHalfDay: false, label: "", event: null, source: "NONE" };
  const events = getEventsByDate(dateIso, scope, className, sectionName);

  // Rank specificity: section-specific > class-specific > school-wide
  const ranked = [...events].sort((a, b) => {
    const sa = (a.sectionNames?.length ? 2 : 0) + (a.classNames?.length ? 1 : 0);
    const sb = (b.sectionNames?.length ? 2 : 0) + (b.classNames?.length ? 1 : 0);
    return sb - sa;
  });

  const specialWork = ranked.find(
    (ev) => ev.eventType === "Special Working Day" || ev.workingDayStatus === "Working Day"
  );
  const nonWorking = ranked.find((ev) => ev.workingDayStatus === "Non-Working Day");
  const halfDay = ranked.find((ev) => ev.workingDayStatus === "Half Working Day");

  if (specialWork && (!nonWorking || (specialWork.classNames?.length || 0) >= (nonWorking.classNames?.length || 0))) {
    if (specialWork.eventType === "Special Working Day") {
      return { isHoliday: false, isSpecialWorkingDay: true, isHalfDay: false, label: specialWork.name, event: specialWork, source: "EVENT" };
    }
  }
  if (nonWorking) {
    return { isHoliday: true, isSpecialWorkingDay: false, isHalfDay: false, label: nonWorking.name, event: nonWorking, source: "EVENT" };
  }
  if (halfDay) {
    return { isHoliday: false, isSpecialWorkingDay: false, isHalfDay: true, label: halfDay.name, event: halfDay, source: "EVENT" };
  }

  const weekly = getWeeklyHolidaySettings(scope);
  if (isWeeklyHolidayDate(dateIso, weekly)) {
    const d = new Date(`${dateIso}T00:00:00`);
    return {
      isHoliday: true,
      isSpecialWorkingDay: false,
      isHalfDay: false,
      label: `Weekly Holiday (${DAY_NAMES[d.getDay()]})`,
      event: null,
      source: "WEEKLY",
    };
  }

  return { isHoliday: false, isSpecialWorkingDay: false, isHalfDay: false, label: "", event: ranked[0] || null, source: "DEFAULT" };
}

export function isHoliday(dateIso, scope = {}, className = "", sectionName = "") {
  return getHolidayDetails(dateIso, scope, className, sectionName).isHoliday;
}

export function isWorkingDay(dateIso, scope = {}, className = "", sectionName = "") {
  return !isHoliday(dateIso, scope, className, sectionName);
}

export function getWorkingDaysBetweenDates(startIso, endIso, scope = {}, className = "", sectionName = "") {
  const s = new Date(`${startIso}T00:00:00`);
  const e = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  let count = 0;
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (isWorkingDay(iso, scope, className, sectionName)) count += 1;
  }
  return count;
}

export function getMonthlyWorkingDays(year, monthIndex, scope = {}, className = "", sectionName = "") {
  const mm = String(monthIndex + 1).padStart(2, "0");
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return getWorkingDaysBetweenDates(
    `${year}-${mm}-01`,
    `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
    scope,
    className,
    sectionName
  );
}

export function getYearlyWorkingDays(startIso, endIso, scope = {}, className = "", sectionName = "") {
  return getWorkingDaysBetweenDates(startIso, endIso, scope, className, sectionName);
}

export function createCalendarEvent({
  scope = {},
  name,
  eventType,
  startDate,
  endDate,
  classNames = [],
  sectionNames = [],
  workingDayStatus,
  description = "",
  createdBy = "School Admin",
}) {
  const cleanName = String(name || "").trim();
  if (!cleanName) throw new Error("Event name is required.");
  if (!eventType) throw new Error("Event type is required.");
  if (!startDate || !endDate) throw new Error("Start date and end date are required.");
  if (endDate < startDate) throw new Error("End date cannot be before start date.");

  const dup = state.events.find(
    (ev) =>
      ev.name.trim().toLowerCase() === cleanName.toLowerCase() &&
      ev.startDate === startDate &&
      ev.endDate === endDate &&
      ev.academicYearId === String(scope.academicYearId || "ay-2026-27") &&
      ev.branchId === String(scope.branchId || "main-campus")
  );
  if (dup) throw new Error(`"${cleanName}" already exists for those exact dates.`);

  const now = new Date().toISOString();
  const record = {
    id: `cal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    name: cleanName,
    eventType,
    startDate,
    endDate,
    totalDays: countDaysInclusive(startDate, endDate),
    classNames: [...classNames],
    sectionNames: [...sectionNames],
    workingDayStatus: workingDayStatus || (["Public Holiday", "School Holiday", "Festival", "Vacation"].includes(eventType) ? "Non-Working Day" : "Working Day"),
    description: String(description || "").trim(),
    createdBy,
    createdAt: now,
    updatedAt: now,
  };

  state = { ...state, events: [record, ...state.events] };
  persist();
  notify();
  return record;
}

export function updateCalendarEvent(id, patch = {}) {
  const target = state.events.find((e) => e.id === id);
  if (!target) throw new Error("Event not found.");
  const startDate = patch.startDate || target.startDate;
  const endDate = patch.endDate || target.endDate;
  if (endDate < startDate) throw new Error("End date cannot be before start date.");
  const updated = {
    ...target,
    ...patch,
    startDate,
    endDate,
    totalDays: countDaysInclusive(startDate, endDate),
    updatedAt: new Date().toISOString(),
  };
  state = { ...state, events: state.events.map((e) => (e.id === id ? updated : e)) };
  persist();
  notify();
  return updated;
}

export function removeCalendarEvent(id) {
  state = { ...state, events: state.events.filter((e) => e.id !== id) };
  persist();
  notify();
  return true;
}
