/**
 * Shared frontend store for Teacher Work Diary.
 * Submitted diary entries are the single source of truth for actual teaching
 * progress in Lesson Planning, Syllabus Planning, Academic Planning, and Reports.
 */

import { getHolidayDetails } from "./academicCalendarStore.js";
import { getTeacherTimetable, getPeriodSettings } from "./timetableStore.js";
import { getSubstitutionsForDate } from "./substitutionStore.js";
import { getLessonForSlot, updateLessonTeachingStatus } from "./lessonPlanningStore.js";
import { updateTopicProgress } from "./syllabusPlanningStore.js";
import { getAllPeriodAttendanceSessions } from "./studentAttendanceStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_teacher_work_diary_v1";
const listeners = new Set();
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const LECTURE_STATUSES = ["Conducted", "Partially Conducted", "Not Conducted"];
export const TOPIC_COMPLETION_STATUSES = ["Not Started", "In Progress", "Completed"];
export const NOT_CONDUCTED_REASONS = [
  "Teacher Absent",
  "School Event",
  "Examination",
  "Class Cancelled",
  "Other",
];

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { entries: [] };
    const parsed = JSON.parse(raw);
    return { entries: Array.isArray(parsed?.entries) ? parsed.entries : [] };
  } catch {
    return { entries: [] };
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

export function subscribeWorkDiaryStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getAttendanceSummaryForLecture({ scope, dateIso, className, sectionName, periodId }) {
  const rawSessions = getAllPeriodAttendanceSessions();
  const sessions = Array.isArray(rawSessions) ? rawSessions : [];
  const match = sessions.find(
    (s) =>
      (!scope.branchId || !s.branchId || s.branchId === scope.branchId) &&
      (!scope.academicYearId || !s.academicYearId || s.academicYearId === scope.academicYearId) &&
      String(s.date) === String(dateIso) &&
      String(s.periodId) === String(periodId) &&
      (!s.classId || String(s.classId) === String(className) || String(s.className || "") === String(className)) &&
      (!s.sectionId || String(s.sectionId) === String(sectionName) || String(s.sectionName || "") === String(sectionName))
  );

  if (!match || !match.records) {
    return { marked: false, total: 0, present: 0, absent: 0, onLeave: 0, late: 0 };
  }
  const vals = Object.values(match.records);
  return {
    marked: true,
    total: vals.length,
    present: vals.filter((v) => v === "PRESENT").length,
    absent: vals.filter((v) => v === "ABSENT").length,
    onLeave: vals.filter((v) => v === "LEAVE" || v === "ON_LEAVE").length,
    late: vals.filter((v) => v === "LATE").length,
  };
}

export function getDiaryEntryForSlot({ scope = {}, date, className, sectionName, periodId }) {
  return (
    state.entries.find(
      (e) =>
        matchesScope(e, scope) &&
        e.date === date &&
        e.className === className &&
        e.sectionName === sectionName &&
        e.periodId === periodId
    ) || null
  );
}

/**
 * Fetches scheduled regular + substitution lectures for a teacher on a given date,
 * enriched with planned lessons, period-wise attendance status, and existing diary entries.
 */
export function getTeacherLecturesForDate({ scope = {}, teacherId, dateIso }) {
  if (!teacherId || !dateIso) return { isHoliday: false, holidayReason: "", lectures: [] };
  const hol = getHolidayDetails(dateIso, scope);
  if (hol.isHoliday) {
    return { isHoliday: true, holidayReason: hol.reason || "Holiday", lectures: [] };
  }

  const dObj = new Date(`${dateIso}T00:00:00`);
  const dayName = DAY_NAMES[dObj.getDay()];
  const tt = getTeacherTimetable(teacherId, scope);
  const subsForDate = getSubstitutionsForDate(dateIso, scope);
  const periodCfg = getPeriodSettings(scope);
  const periodMap = new Map((periodCfg.periods || []).map((p) => [p.id, p]));

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isToday = dateIso === todayIso();

  const toMins = (hhmm) => {
    if (!hhmm || !String(hhmm).includes(":")) return -1;
    const [h, m] = String(hhmm).split(":").map(Number);
    return h * 60 + m;
  };

  const lectures = [];
  const seenKeys = new Set();

  // Regular timetable lectures for this teacher on dayName
  // (getTeacherTimetable returns an array of lecture entries directly)
  const ttEntries = Array.isArray(tt) ? tt : Array.isArray(tt?.entries) ? tt.entries : [];
  ttEntries
    .filter((en) => en.day === dayName)
    .forEach((en) => {
      const subOut = subsForDate.find(
        (s) =>
          s.className === en.className &&
          s.sectionName === en.sectionName &&
          s.periodId === en.periodId &&
          s.originalTeacherId === teacherId
      );
      if (subOut) return; // covered by substitute teacher

      const key = `${en.className}::${en.sectionName}::${en.periodId}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);

      const p = periodMap.get(en.periodId) || {};
      const startTime = en.startTime || p.startTime || "";
      const endTime = en.endTime || p.endTime || "";
      const sMin = toMins(startTime);
      const eMin = toMins(endTime);
      const plannedLesson = getLessonForSlot({
        scope,
        className: en.className,
        sectionName: en.sectionName,
        date: dateIso,
        periodId: en.periodId,
      });
      const diaryEntry = getDiaryEntryForSlot({
        scope,
        date: dateIso,
        className: en.className,
        sectionName: en.sectionName,
        periodId: en.periodId,
      });
      const attendance = getAttendanceSummaryForLecture({
        scope,
        dateIso,
        className: en.className,
        sectionName: en.sectionName,
        periodId: en.periodId,
      });

      lectures.push({
        key,
        date: dateIso,
        day: dayName,
        periodId: en.periodId,
        periodLabel: en.periodLabel || p.label || en.periodId,
        startTime,
        endTime,
        className: en.className,
        sectionName: en.sectionName,
        subjectId: en.subjectId,
        teacherId,
        originalTeacherId: teacherId,
        isSubstitution: false,
        isCurrent: isToday && sMin >= 0 && eMin >= 0 && nowMinutes >= sMin && nowMinutes <= eMin,
        plannedLesson,
        attendance,
        diaryEntry,
      });
    });

  // Substitution lectures assigned TO this teacher on dateIso
  subsForDate
    .filter((s) => s.substituteTeacherId === teacherId)
    .forEach((s) => {
      const key = `${s.className}::${s.sectionName}::${s.periodId}`;
      if (seenKeys.has(key)) return;
      seenKeys.add(key);

      const p = periodMap.get(s.periodId) || {};
      const startTime = s.startTime || p.startTime || "";
      const endTime = s.endTime || p.endTime || "";
      const sMin = toMins(startTime);
      const eMin = toMins(endTime);
      const plannedLesson = getLessonForSlot({
        scope,
        className: s.className,
        sectionName: s.sectionName,
        date: dateIso,
        periodId: s.periodId,
      });
      const diaryEntry = getDiaryEntryForSlot({
        scope,
        date: dateIso,
        className: s.className,
        sectionName: s.sectionName,
        periodId: s.periodId,
      });
      const attendance = getAttendanceSummaryForLecture({
        scope,
        dateIso,
        className: s.className,
        sectionName: s.sectionName,
        periodId: s.periodId,
      });

      lectures.push({
        key,
        date: dateIso,
        day: dayName,
        periodId: s.periodId,
        periodLabel: s.periodLabel || p.label || s.periodId,
        startTime,
        endTime,
        className: s.className,
        sectionName: s.sectionName,
        subjectId: s.subjectId,
        teacherId,
        originalTeacherId: s.originalTeacherId,
        isSubstitution: true,
        isCurrent: isToday && sMin >= 0 && eMin >= 0 && nowMinutes >= sMin && nowMinutes <= eMin,
        plannedLesson,
        attendance,
        diaryEntry,
      });
    });

  lectures.sort((a, b) => toMins(a.startTime) - toMins(b.startTime));
  return { isHoliday: false, holidayReason: "", lectures };
}

/**
 * Recalculates actual progress for linked Lesson Planning & Syllabus Planning
 * strictly from SUBMITTED diary entries (drafts never affect completion;
 * edits never double-count).
 */
function syncTeachingProgressForEntry(entry) {
  if (!entry || entry.diaryStatus !== "Submitted") return;

  // Lesson Planning sync
  if (entry.lessonId) {
    const lessonStatus =
      entry.lectureStatus === "Not Conducted"
        ? "Not Started"
        : entry.topicCompletion === "Completed"
        ? "Completed"
        : "In Progress";
    updateLessonTeachingStatus(entry.lessonId, lessonStatus, entry.id);
  }

  // Syllabus Planning sync — compute highest actual state from submitted entries
  if (entry.syllabusId && entry.unitId && entry.topicId) {
    const related = state.entries.filter(
      (e) =>
        e.diaryStatus === "Submitted" &&
        e.syllabusId === entry.syllabusId &&
        e.unitId === entry.unitId &&
        e.topicId === entry.topicId &&
        e.lectureStatus !== "Not Conducted"
    );
    let derived = "Not Started";
    if (related.some((e) => e.topicCompletion === "Completed")) derived = "Completed";
    else if (related.length > 0) derived = "In Progress";
    updateTopicProgress(entry.syllabusId, entry.unitId, entry.topicId, derived);
  }
}

export function saveDiaryEntry({ entry = {}, submit = false, createdBy = "School Admin" }) {
  const scope = {
    schoolId: String(entry.schoolId || "default-school"),
    branchId: String(entry.branchId || "main-campus"),
    academicYearId: String(entry.academicYearId || "ay-2026-27"),
  };
  if (!entry.date || !entry.className || !entry.sectionName || !entry.periodId || !entry.subjectId) {
    throw new Error("Lecture information is incomplete.");
  }

  const hol = getHolidayDetails(entry.date, scope, entry.className, entry.sectionName);
  if (hol.isHoliday) {
    throw new Error(`Cannot record diary entry on a holiday (${hol.reason || "Holiday"}).`);
  }

  if (submit) {
    if (entry.date > todayIso()) {
      throw new Error("Cannot submit a diary entry for a future lecture.");
    }
    if (entry.lectureStatus === "Not Conducted") {
      if (!String(entry.notConductedReason || "").trim()) {
        throw new Error("Select a reason for lectures that were not conducted.");
      }
    } else if (!String(entry.actualTopic || "").trim()) {
      throw new Error("Actual topic covered is required for conducted lectures.");
    }
  }

  // Prevent duplicate entries for the same class/section/date/period
  const existingSlot = getDiaryEntryForSlot({
    scope,
    date: entry.date,
    className: entry.className,
    sectionName: entry.sectionName,
    periodId: entry.periodId,
  });
  if (existingSlot && existingSlot.id !== entry.id) {
    throw new Error("A diary entry already exists for this scheduled lecture, date, and period.");
  }

  const now = new Date().toISOString();
  const prev = entry.id ? state.entries.find((e) => e.id === entry.id) : null;
  const saved = {
    ...prev,
    ...entry,
    id: entry.id || uid("wd"),
    schoolId: scope.schoolId,
    branchId: scope.branchId,
    academicYearId: scope.academicYearId,
    diaryStatus: submit ? "Submitted" : "Draft",
    topicCompletion:
      entry.lectureStatus === "Not Conducted"
        ? "Not Started"
        : entry.topicCompletion || "In Progress",
    updatedAt: now,
    createdAt: prev?.createdAt || now,
    createdBy: prev?.createdBy || createdBy,
    ...(submit ? { submittedAt: now, submittedBy: createdBy } : {}),
  };

  state = {
    entries: prev
      ? state.entries.map((e) => (e.id === saved.id ? saved : e))
      : [saved, ...state.entries],
  };
  persist();
  if (submit) syncTeachingProgressForEntry(saved);
  notify();
  return saved;
}

export function getDiaryHistory(scope = {}, filters = {}) {
  return [...state.entries]
    .filter((e) => matchesScope(e, scope))
    .filter((e) => (!filters.fromDate || e.date >= filters.fromDate))
    .filter((e) => (!filters.toDate || e.date <= filters.toDate))
    .filter((e) => (!filters.teacherId || filters.teacherId === "ALL" || e.teacherId === filters.teacherId))
    .filter((e) => (!filters.className || filters.className === "ALL" || e.className === filters.className))
    .filter((e) => (!filters.sectionName || filters.sectionName === "ALL" || e.sectionName === filters.sectionName))
    .filter((e) => (!filters.subjectId || filters.subjectId === "ALL" || e.subjectId === filters.subjectId))
    .filter((e) => (!filters.lectureStatus || filters.lectureStatus === "ALL" || e.lectureStatus === filters.lectureStatus))
    .filter((e) => (!filters.diaryStatus || filters.diaryStatus === "ALL" || e.diaryStatus === filters.diaryStatus))
    .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
}

/**
 * Provides conducted / cancelled period counts for Academic Planning & Academic Reports.
 */
export function getConductedPeriodStats(scope = {}) {
  const map = {};
  state.entries
    .filter((e) => matchesScope(e, scope) && e.diaryStatus === "Submitted")
    .forEach((e) => {
      const k = `${e.className}::${e.sectionName}::${e.subjectId}`;
      if (!map[k]) map[k] = { conducted: 0, partial: 0, notConducted: 0 };
      if (e.lectureStatus === "Conducted") map[k].conducted += 1;
      else if (e.lectureStatus === "Partially Conducted") map[k].partial += 1;
      else map[k].notConducted += 1;
    });
  return map;
}

export function getDiaryEntryDisplayMeta(entry) {
  return {
    subjectName: getSubjectById(entry.subjectId)?.name || entry.subjectId,
    teacherName: getTeacherById(entry.teacherId)?.name || "—",
    originalTeacherName: getTeacherById(entry.originalTeacherId)?.name || "—",
  };
}
