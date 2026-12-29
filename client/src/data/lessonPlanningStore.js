/**
 * Shared frontend store for Lesson Planning.
 * Unit-wise Planning and Week-wise Planning share the exact same lesson records
 * so edits in either view stay synchronized with zero duplicates.
 */

import { getEventsByDate, getHolidayDetails } from "./academicCalendarStore.js";
import { getPeriodSettings, getTimetableByDate } from "./timetableStore.js";
import { getSubstitutionForSlot } from "./substitutionStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_lesson_plans_v1";
const listeners = new Set();
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const PLANNING_TYPES = ["Unit-wise", "Week-wise"];
export const TEACHING_STATUSES = ["Not Started", "In Progress", "Completed"];

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { plans: [], lessons: [] };
    const parsed = JSON.parse(raw);
    return {
      plans: Array.isArray(parsed?.plans) ? parsed.plans : [],
      lessons: Array.isArray(parsed?.lessons) ? parsed.lessons : [],
    };
  } catch {
    return { plans: [], lessons: [] };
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

export function subscribeLessonPlanStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function formatIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function getMondayOfWeek(dateIso) {
  const d = dateIso ? new Date(`${dateIso}T00:00:00`) : new Date();
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatIso(d);
}

export function getWeekDates(weekStartIso) {
  const start = new Date(`${weekStartIso}T00:00:00`);
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { iso: formatIso(d), day: DAY_NAMES[d.getDay()] };
  });
}

/**
 * Fetches actual available teaching lecture slots from published timetables
 * within [startDate, endDate], excluding holidays, breaks, and examination days,
 * and applying effective teacher substitutions.
 */
export function getAvailableTeachingSlots({
  scope = {},
  className,
  sectionName,
  subjectId,
  startDate,
  endDate,
}) {
  if (!className || !sectionName || !startDate || !endDate || endDate < startDate) {
    return [];
  }
  const periodCfg = getPeriodSettings(scope, className);
  const lecturePeriods = (periodCfg.periods || []).filter((p) => p.type === "Lecture");
  const slots = [];

  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${endDate}T00:00:00`);
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    const iso = formatIso(d);
    const day = DAY_NAMES[d.getDay()];
    const hol = getHolidayDetails(iso, scope, className, sectionName);
    if (hol.isHoliday) continue;
    const evs = getEventsByDate(iso, scope, className, sectionName);
    if (evs.some((ev) => ev.eventType === "Examination")) continue;

    const tt = getTimetableByDate({ className, sectionName, dateIso: iso, scope });
    if (!tt || !Array.isArray(tt.entries)) continue;

    lecturePeriods.forEach((p) => {
      const entry = tt.entries.find((en) => en.day === day && en.periodId === p.id);
      if (!entry) return;
      if (subjectId && entry.subjectId !== subjectId) return;

      const sub = getSubstitutionForSlot({ scope, date: iso, className, sectionName, periodId: p.id });
      const effectiveTeacherId = sub?.substituteTeacherId || entry.teacherId || "";
      slots.push({
        date: iso,
        day,
        periodId: p.id,
        periodLabel: p.label || p.name || p.id,
        startTime: p.startTime,
        endTime: p.endTime,
        subjectId: entry.subjectId,
        originalTeacherId: entry.teacherId || "",
        effectiveTeacherId,
        isSubstituted: Boolean(sub?.substituteTeacherId),
      });
    });
  }
  return slots;
}

/**
 * Distributes lessons into available subject periods in order,
 * preserving already-scheduled slots and reporting unscheduled lessons.
 */
export function autoScheduleLessons({
  scope = {},
  className,
  sectionName,
  subjectId,
  startDate,
  endDate,
  lessons = [],
  existingPlanId = "",
}) {
  const slots = getAvailableTeachingSlots({ scope, className, sectionName, subjectId, startDate, endDate });
  const occupiedKeys = new Set();

  // Respect existing lessons from other plans in the same class-section
  state.lessons.forEach((l) => {
    if (!matchesScope(l, scope)) return;
    if (l.className === className && l.sectionName === sectionName && l.scheduledDate && l.periodId) {
      if (existingPlanId && l.planId === existingPlanId) return;
      occupiedKeys.add(`${l.scheduledDate}::${l.periodId}`);
    }
  });

  // Also respect lessons already assigned inside this draft
  lessons.forEach((l) => {
    if (l.scheduledDate && l.periodId) {
      occupiedKeys.add(`${l.scheduledDate}::${l.periodId}`);
    }
  });

  const freeSlots = slots.filter((sl) => !occupiedKeys.has(`${sl.date}::${sl.periodId}`));
  let cursor = 0;
  const unscheduled = [];

  const updated = lessons.map((l) => {
    if (l.scheduledDate && l.periodId) return l;
    if (cursor >= freeSlots.length) {
      unscheduled.push(l.title || l.topicName || "Untitled Lesson");
      return l;
    }
    const sl = freeSlots[cursor];
    cursor += 1;
    occupiedKeys.add(`${sl.date}::${sl.periodId}`);
    return {
      ...l,
      scheduledDate: sl.date,
      day: sl.day,
      periodId: sl.periodId,
      periodLabel: sl.periodLabel,
      startTime: sl.startTime,
      endTime: sl.endTime,
      effectiveTeacherId: sl.effectiveTeacherId,
      isSubstituted: sl.isSubstituted,
    };
  });

  return { lessons: updated, unscheduled, availableSlotCount: slots.length };
}

export function getLessonPlans(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.plans]
    .filter((p) => matchesScope(p, scope))
    .filter((p) => (!filters.className || filters.className === "ALL" || p.className === filters.className))
    .filter((p) => (!filters.sectionName || filters.sectionName === "ALL" || p.sectionName === filters.sectionName))
    .filter((p) => (!filters.subjectId || filters.subjectId === "ALL" || p.subjectId === filters.subjectId))
    .filter((p) => (!filters.teacherId || filters.teacherId === "ALL" || p.teacherId === filters.teacherId))
    .filter((p) => (!filters.planningType || filters.planningType === "ALL" || p.planningType === filters.planningType))
    .filter((p) => (!filters.status || filters.status === "ALL" || p.status === filters.status))
    .filter((p) => (!filters.fromDate || (p.endDate || p.startDate) >= filters.fromDate))
    .filter((p) => (!filters.toDate || (p.startDate || p.endDate) <= filters.toDate))
    .filter((p) => {
      if (!q) return true;
      const sub = getSubjectById(p.subjectId);
      const tch = getTeacherById(p.teacherId);
      const hay = `${p.title} ${p.unitName} ${p.className} ${p.sectionName} ${sub?.name || ""} ${tch?.name || ""}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getLessonsByPlanId(planId) {
  return state.lessons.filter((l) => l.planId === planId);
}

export function getAllLessons(scope = {}) {
  return state.lessons.filter((l) => matchesScope(l, scope));
}

export function getLessonForSlot({ scope = {}, className, sectionName, date, periodId }) {
  return (
    state.lessons.find(
      (l) =>
        matchesScope(l, scope) &&
        l.className === className &&
        l.sectionName === sectionName &&
        l.scheduledDate === date &&
        l.periodId === periodId
    ) || null
  );
}

export function computePlanProgress(planId) {
  const list = state.lessons.filter((l) => l.planId === planId);
  const totalLessons = list.length;
  const totalPeriods = list.reduce((s, l) => s + Math.max(0, Number(l.requiredPeriods) || 0), 0);
  const scheduledLessons = list.filter((l) => l.scheduledDate && l.periodId).length;
  const completedLessons = list.filter((l) => l.teachingStatus === "Completed").length;
  const completionPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
  return { totalLessons, totalPeriods, scheduledLessons, completedLessons, completionPercent };
}

/**
 * Builds Mon–Sat timetable-style weekly planning grid reusing published timetables,
 * calendar holidays, exam overlays, substitutions, and shared lesson records.
 */
export function getWeekScheduleGrid({ scope = {}, className, sectionName, weekStartIso, subjectFilter = "ALL", teacherFilter = "ALL" }) {
  const weekDates = getWeekDates(weekStartIso);
  const periodCfg = getPeriodSettings(scope, className);
  const periods = periodCfg.periods || [];

  const rows = periods.map((p) => {
    const isBreak = p.type !== "Lecture";
    const cells = weekDates.map(({ iso, day }) => {
      if (isBreak) {
        return { iso, day, kind: "BREAK", label: p.label || p.type, period: p };
      }
      const hol = getHolidayDetails(iso, scope, className, sectionName);
      if (hol.isHoliday) {
        return { iso, day, kind: "HOLIDAY", label: hol.reason || "Holiday", period: p };
      }
      const evs = getEventsByDate(iso, scope, className, sectionName);
      const exam = evs.find((ev) => ev.eventType === "Examination");
      const tt = getTimetableByDate({ className, sectionName, dateIso: iso, scope });
      const entry = tt?.entries?.find((en) => en.day === day && en.periodId === p.id) || null;
      if (!entry) {
        return { iso, day, kind: exam ? "EXAM" : "EMPTY", label: exam?.name || "No Lecture", period: p };
      }
      if (subjectFilter !== "ALL" && entry.subjectId !== subjectFilter) {
        return { iso, day, kind: "FILTERED", label: "", period: p };
      }
      const sub = getSubstitutionForSlot({ scope, date: iso, className, sectionName, periodId: p.id });
      const effectiveTeacherId = sub?.substituteTeacherId || entry.teacherId || "";
      if (teacherFilter !== "ALL" && effectiveTeacherId !== teacherFilter) {
        return { iso, day, kind: "FILTERED", label: "", period: p };
      }
      const lesson = getLessonForSlot({ scope, className, sectionName, date: iso, periodId: p.id });
      return {
        iso,
        day,
        kind: lesson
          ? lesson.teachingStatus === "Completed"
            ? "COMPLETED"
            : "PLANNED"
          : sub
          ? "SUBSTITUTED"
          : "UNPLANNED",
        period: p,
        subjectId: entry.subjectId,
        originalTeacherId: entry.teacherId || "",
        effectiveTeacherId,
        isSubstituted: Boolean(sub?.substituteTeacherId),
        examName: exam?.name || "",
        lesson,
      };
    });
    return { period: p, isBreak, cells };
  });

  return { weekDates, rows };
}

export function saveLessonPlanBundle({
  plan = {},
  lessons = [],
  status = "Draft",
  yearRange = null,
  createdBy = "School Admin",
}) {
  const scope = {
    schoolId: String(plan.schoolId || "default-school"),
    branchId: String(plan.branchId || "main-campus"),
    academicYearId: String(plan.academicYearId || "ay-2026-27"),
  };

  if (!plan.className || !plan.sectionName || !plan.subjectId) {
    throw new Error("Class, section, and subject are required.");
  }

  if (yearRange?.startDate && yearRange?.endDate) {
    if (plan.startDate && (plan.startDate < yearRange.startDate || plan.startDate > yearRange.endDate)) {
      throw new Error("Start date must be within the selected academic year.");
    }
    if (plan.endDate && (plan.endDate < yearRange.startDate || plan.endDate > yearRange.endDate)) {
      throw new Error("End date must be within the selected academic year.");
    }
  }

  if (status === "Published") {
    if (!lessons.length) throw new Error("Add at least one lesson before publishing.");
    for (let i = 0; i < lessons.length; i += 1) {
      const l = lessons[i];
      if (!String(l.title || l.topicName || "").trim()) {
        throw new Error(`Lesson ${i + 1} requires a title or topic.`);
      }
      if (Number(l.requiredPeriods) <= 0) {
        throw new Error(`Lesson "${l.title || l.topicName}" must have required periods > 0.`);
      }
    }
  }

  // Prevent duplicate scheduled slots within this bundle
  const seenSlots = new Set();
  for (const l of lessons) {
    if (l.scheduledDate && l.periodId) {
      const key = `${l.scheduledDate}::${l.periodId}`;
      if (seenSlots.has(key)) {
        throw new Error(`Duplicate lesson scheduled on ${l.scheduledDate} (${l.periodLabel || l.periodId}).`);
      }
      seenSlots.add(key);
    }
  }

  const now = new Date().toISOString();
  const planId = plan.id || uid("lp");
  const existingPlan = state.plans.find((p) => p.id === planId);

  // Prevent overlapping published lessons across OTHER plans for the same class/section/date/period
  for (const l of lessons) {
    if (!l.scheduledDate || !l.periodId) continue;
    const conflict = state.lessons.find(
      (other) =>
        other.planId !== planId &&
        matchesScope(other, scope) &&
        other.className === plan.className &&
        other.sectionName === plan.sectionName &&
        other.scheduledDate === l.scheduledDate &&
        other.periodId === l.periodId
    );
    if (conflict) {
      throw new Error(`Slot ${l.scheduledDate} (${l.periodLabel || l.periodId}) is already assigned to "${conflict.title || conflict.topicName}".`);
    }
  }

  // Preserve completed teaching status
  const existingById = new Map(state.lessons.map((l) => [l.id, l]));
  const normalizedLessons = lessons.map((l) => {
    const prev = l.id ? existingById.get(l.id) : null;
    return {
      ...l,
      id: l.id || uid("les"),
      planId,
      schoolId: scope.schoolId,
      branchId: scope.branchId,
      academicYearId: scope.academicYearId,
      className: plan.className,
      sectionName: plan.sectionName,
      subjectId: plan.subjectId,
      teacherId: plan.teacherId || prev?.teacherId || "",
      unitId: l.unitId || plan.unitId || "",
      unitName: l.unitName || plan.unitName || "",
      planningStatus: status,
      teachingStatus: prev?.teachingStatus === "Completed" ? "Completed" : l.teachingStatus || prev?.teachingStatus || "Not Started",
      updatedAt: now,
    };
  });

  const prevHistory = Array.isArray(existingPlan?.history) ? existingPlan.history : [];
  const nextHistory =
    existingPlan?.status === "Published" && status === "Published"
      ? [
          { version: existingPlan.version || 1, publishedAt: existingPlan.publishedAt || existingPlan.updatedAt, publishedBy: existingPlan.publishedBy || createdBy },
          ...prevHistory,
        ].slice(0, 15)
      : prevHistory;

  const savedPlan = {
    id: planId,
    schoolId: scope.schoolId,
    branchId: scope.branchId,
    academicYearId: scope.academicYearId,
    className: plan.className,
    sectionName: plan.sectionName,
    subjectId: plan.subjectId,
    teacherId: plan.teacherId || "",
    syllabusId: plan.syllabusId || existingPlan?.syllabusId || "",
    unitId: plan.unitId || existingPlan?.unitId || "",
    unitName: plan.unitName || existingPlan?.unitName || "",
    title: String(plan.title || `${plan.className}-${plan.sectionName} ${plan.unitName || "Lesson Plan"}`).trim(),
    planningType: plan.planningType || existingPlan?.planningType || "Unit-wise",
    startDate: plan.startDate || "",
    endDate: plan.endDate || "",
    status,
    version: status === "Published" ? (existingPlan?.version || 0) + 1 : existingPlan?.version || 0,
    history: nextHistory,
    createdBy: existingPlan?.createdBy || createdBy,
    createdAt: existingPlan?.createdAt || now,
    updatedAt: now,
    ...(status === "Published" ? { publishedAt: now, publishedBy: createdBy } : {}),
  };

  state = {
    plans: existingPlan
      ? state.plans.map((p) => (p.id === planId ? savedPlan : p))
      : [savedPlan, ...state.plans],
    lessons: [
      ...state.lessons.filter((l) => l.planId !== planId),
      ...normalizedLessons,
    ],
  };
  persist();
  notify();
  return { plan: savedPlan, lessons: normalizedLessons };
}

/**
 * Edits or creates a single lesson directly from the Week-wise Planning drawer.
 * Automatically keeps Unit-wise Planning synchronized with zero duplicates.
 */
export function upsertLessonFromWeekDrawer({
  scope = {},
  className,
  sectionName,
  subjectId,
  teacherId = "",
  syllabusId = "",
  date,
  day,
  periodId,
  periodLabel,
  startTime,
  endTime,
  lessonData = {},
  createdBy = "School Admin",
}) {
  const existing = getLessonForSlot({ scope, className, sectionName, date, periodId });
  if (existing && existing.teachingStatus === "Completed") {
    throw new Error("Completed teaching records cannot be overwritten.");
  }

  const now = new Date().toISOString();
  if (existing) {
    const updatedLesson = {
      ...existing,
      ...lessonData,
      id: existing.id,
      planId: existing.planId,
      teachingStatus: existing.teachingStatus || "Not Started",
      updatedAt: now,
    };
    state = {
      ...state,
      lessons: state.lessons.map((l) => (l.id === existing.id ? updatedLesson : l)),
    };
    persist();
    notify();
    return updatedLesson;
  }

  // Reuse an existing plan for this class/section/subject/unit if available
  const matchingPlan = state.plans.find(
    (p) =>
      matchesScope(p, scope) &&
      p.className === className &&
      p.sectionName === sectionName &&
      p.subjectId === subjectId &&
      (!lessonData.unitId || p.unitId === lessonData.unitId)
  );

  const planId = matchingPlan?.id || uid("lp");
  const newLesson = {
    id: uid("les"),
    planId,
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    className,
    sectionName,
    subjectId,
    teacherId,
    unitId: lessonData.unitId || "",
    unitName: lessonData.unitName || "",
    topicId: lessonData.topicId || "",
    topicName: lessonData.topicName || "",
    title: lessonData.title || lessonData.topicName || "Scheduled Lesson",
    learningObjectives: lessonData.learningObjectives || "",
    teachingMethod: lessonData.teachingMethod || "Classroom Teaching",
    resources: lessonData.resources || "",
    activities: lessonData.activities || "",
    assessment: lessonData.assessment || "",
    homework: lessonData.homework || "",
    expectedOutcomes: lessonData.expectedOutcomes || "",
    requiredPeriods: 1,
    scheduledDate: date,
    day,
    periodId,
    periodLabel,
    startTime,
    endTime,
    effectiveTeacherId: teacherId,
    planningStatus: matchingPlan?.status || "Draft",
    teachingStatus: "Not Started",
    updatedAt: now,
  };

  const nextPlans = matchingPlan
    ? state.plans.map((p) => (p.id === planId ? { ...p, updatedAt: now } : p))
    : [
        {
          id: planId,
          schoolId: newLesson.schoolId,
          branchId: newLesson.branchId,
          academicYearId: newLesson.academicYearId,
          className,
          sectionName,
          subjectId,
          teacherId,
          syllabusId,
          unitId: lessonData.unitId || "",
          unitName: lessonData.unitName || "Weekly Plan",
          title: `${className}-${sectionName} ${lessonData.unitName || "Week-wise Plan"}`,
          planningType: "Week-wise",
          startDate: date,
          endDate: date,
          status: "Draft",
          version: 0,
          history: [],
          createdBy,
          createdAt: now,
          updatedAt: now,
        },
        ...state.plans,
      ];

  state = { plans: nextPlans, lessons: [...state.lessons, newLesson] };
  persist();
  notify();
  return newLesson;
}

export function publishLessonPlanById(id, yearRange = null, publishedBy = "School Admin") {
  const plan = state.plans.find((p) => p.id === id);
  if (!plan) throw new Error("Lesson plan not found.");
  const lessons = state.lessons.filter((l) => l.planId === id);
  return saveLessonPlanBundle({ plan, lessons, status: "Published", yearRange, createdBy: publishedBy });
}

export function duplicateLessonPlan(id, createdBy = "School Admin") {
  const plan = state.plans.find((p) => p.id === id);
  if (!plan) throw new Error("Lesson plan not found.");
  const lessons = state.lessons
    .filter((l) => l.planId === id)
    .map((l) => ({
      ...l,
      id: uid("les"),
      scheduledDate: "",
      day: "",
      periodId: "",
      periodLabel: "",
      startTime: "",
      endTime: "",
      planningStatus: "Draft",
      teachingStatus: "Not Started",
    }));
  return saveLessonPlanBundle({
    plan: {
      ...plan,
      id: "",
      title: `${plan.title} (Copy)`,
      status: "Draft",
    },
    lessons,
    status: "Draft",
    createdBy,
  });
}

/** Future Teacher Work Diary hook */
export function updateLessonTeachingStatus(lessonId, teachingStatus, diaryRef = "") {
  if (!TEACHING_STATUSES.includes(teachingStatus)) return null;
  const now = new Date().toISOString();
  state = {
    ...state,
    lessons: state.lessons.map((l) =>
      l.id === lessonId ? { ...l, teachingStatus, diaryRef: diaryRef || l.diaryRef || "", updatedAt: now } : l
    ),
  };
  persist();
  notify();
  return state.lessons.find((l) => l.id === lessonId) || null;
}

/** Future integration selectors */
export function getLessonsForWorkDiary(scope = {}, filters = {}) {
  return state.lessons.filter(
    (l) =>
      matchesScope(l, scope) &&
      l.planningStatus === "Published" &&
      (!filters.className || l.className === filters.className) &&
      (!filters.sectionName || l.sectionName === filters.sectionName) &&
      (!filters.date || l.scheduledDate === filters.date)
  );
}

export function getLessonRefsForAssignments(scope = {}) {
  return state.lessons
    .filter((l) => matchesScope(l, scope) && l.planningStatus === "Published")
    .map((l) => ({
      id: l.id,
      title: l.title,
      className: l.className,
      sectionName: l.sectionName,
      subjectId: l.subjectId,
      unitId: l.unitId,
      topicId: l.topicId,
    }));
}

export function getLessonReportData(scope = {}) {
  return getLessonPlans(scope).map((p) => ({
    ...p,
    ...computePlanProgress(p.id),
  }));
}
