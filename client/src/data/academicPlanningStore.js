/**
 * Shared frontend store for Academic Planning.
 * Reused by upcoming Syllabus Planning, Lesson Planning, and Teacher Work Diary.
 */

import { getEventsByDate, getHolidayDetails } from "./academicCalendarStore.js";
import { getClassTimetable } from "./timetableStore.js";
import { getAllocations, getAllocationsBySection } from "./subjectTeacherAllocationStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_academic_plans_v1";
const listeners = new Set();
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { plans: [] };
    const parsed = JSON.parse(raw);
    return { plans: Array.isArray(parsed?.plans) ? parsed.plans : [] };
  } catch {
    return { plans: [] };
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

export function subscribeAcademicPlanStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

/**
 * Calculates actual available teaching periods inside [startDate, endDate]
 * using Academic Calendar (excluding holidays without double-counting) and
 * published timetable (falling back to Subject Teacher Allocation weekly periods).
 */
export function calculateTeachingAvailability({
  scope = {},
  className,
  sectionName,
  subjectId,
  startDate,
  endDate,
}) {
  if (!startDate || !endDate || endDate < startDate) {
    return { workingDays: 0, holidays: 0, examDays: 0, weeklyPeriods: 0, availablePeriods: 0, source: "NONE" };
  }

  const published = className && sectionName ? getClassTimetable(className, sectionName, scope) : null;
  const allocs = className && sectionName ? getAllocationsBySection(className, sectionName, scope) : [];
  const subAlloc = allocs.find((a) => a.subjectId === subjectId);

  const countByDay = {};
  let weeklyPeriods = 0;
  let source = "ALLOCATION";

  if (published && Array.isArray(published.entries)) {
    const subEntries = published.entries.filter((e) => e.subjectId === subjectId);
    if (subEntries.length > 0) {
      subEntries.forEach((e) => {
        countByDay[e.day] = (countByDay[e.day] || 0) + 1;
      });
      weeklyPeriods = subEntries.length;
      source = "PUBLISHED_TIMETABLE";
    }
  }
  if (!weeklyPeriods && subAlloc) {
    weeklyPeriods = Number(subAlloc.periodsPerWeek) || 0;
  }

  let workingDays = 0;
  let holidays = 0;
  let examDays = 0;
  let scheduledPeriods = 0;

  const s = new Date(`${startDate}T00:00:00`);
  const e = new Date(`${endDate}T00:00:00`);
  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const hol = getHolidayDetails(iso, scope, className, sectionName);
    const dayEvs = getEventsByDate(iso, scope, className, sectionName);
    const isExam = dayEvs.some((ev) => ev.eventType === "Examination");
    if (isExam) examDays += 1;

    if (hol.isHoliday) {
      holidays += 1;
      continue;
    }
    workingDays += 1;
    if (source === "PUBLISHED_TIMETABLE") {
      scheduledPeriods += countByDay[DAY_NAMES[d.getDay()]] || 0;
    }
  }

  const availablePeriods =
    source === "PUBLISHED_TIMETABLE"
      ? scheduledPeriods
      : Math.round((workingDays / 5) * weeklyPeriods);

  return { workingDays, holidays, examDays, weeklyPeriods, availablePeriods, source };
}

export function getAcademicPlans(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.plans]
    .filter((p) => matchesScope(p, scope))
    .filter((p) => (!filters.className || filters.className === "ALL" || p.className === filters.className))
    .filter((p) => (!filters.sectionName || filters.sectionName === "ALL" || p.sectionName === filters.sectionName))
    .filter((p) => (!filters.subjectId || filters.subjectId === "ALL" || p.subjectId === filters.subjectId))
    .filter((p) => (!filters.teacherId || filters.teacherId === "ALL" || p.teacherId === filters.teacherId))
    .filter((p) => (!filters.status || filters.status === "ALL" || p.status === filters.status))
    .filter((p) => {
      if (!q) return true;
      const sub = getSubjectById(p.subjectId);
      const tch = getTeacherById(p.teacherId);
      const hay = `${p.title} ${p.className} ${p.sectionName} ${sub?.name || ""} ${tch?.name || ""}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getSubjectsWithoutPlans(scope = {}) {
  const allocs = getAllocations(scope);
  const existingKeys = new Set(
    state.plans
      .filter((p) => matchesScope(p, scope))
      .map((p) => `${p.className}::${p.sectionName}::${p.subjectId}`)
  );
  return allocs.filter((a) => !existingKeys.has(`${a.className}::${a.sectionName}::${a.subjectId}`));
}

export function getPublishedPlans(scope = {}) {
  return getAcademicPlans(scope, { status: "Published" });
}

export function saveAcademicPlan({
  id = "",
  scope = {},
  className,
  sectionNames = [],
  subjectId,
  title,
  startDate,
  endDate,
  rows = [],
  revisionPeriods = 0,
  assessmentPeriods = 0,
  bufferPeriods = 0,
  status = "Draft",
  createdBy = "School Admin",
}) {
  if (!className) throw new Error("Class is required.");
  if (!sectionNames.length) throw new Error("Select at least one section.");
  if (!subjectId) throw new Error("Subject is required.");
  if (!startDate || !endDate || endDate < startDate) throw new Error("Valid start and end dates are required.");

  const rowTotal = rows.reduce((s, r) => s + Math.max(0, Number(r.plannedPeriods) || 0), 0);
  const extraTotal = Math.max(0, Number(revisionPeriods) || 0) + Math.max(0, Number(assessmentPeriods) || 0) + Math.max(0, Number(bufferPeriods) || 0);
  const totalPlanned = rowTotal + extraTotal;

  const now = new Date().toISOString();

  // Editing existing plan
  if (id) {
    const target = state.plans.find((p) => p.id === id);
    if (!target) throw new Error("Academic plan not found.");
    const avail = calculateTeachingAvailability({
      scope,
      className,
      sectionName: sectionNames[0],
      subjectId,
      startDate,
      endDate,
    });
    if (status === "Published") {
      if (!rows.length || !rows.some((r) => String(r.unit || "").trim())) {
        throw new Error("Add at least one unit/chapter before publishing.");
      }
      if (avail.availablePeriods > 0 && totalPlanned > avail.availablePeriods) {
        throw new Error(`Planned periods (${totalPlanned}) exceed available teaching periods (${avail.availablePeriods}).`);
      }
    }
    const updated = {
      ...target,
      title: String(title || `${className}-${sectionNames[0]} Plan`).trim(),
      startDate,
      endDate,
      rows: JSON.parse(JSON.stringify(rows)),
      revisionPeriods: Number(revisionPeriods) || 0,
      assessmentPeriods: Number(assessmentPeriods) || 0,
      bufferPeriods: Number(bufferPeriods) || 0,
      totalPlanned,
      availablePeriods: avail.availablePeriods,
      status,
      ...(status === "Published" ? { publishedAt: now, publishedBy: createdBy } : {}),
      updatedAt: now,
    };
    state = { plans: state.plans.map((p) => (p.id === id ? updated : p)) };
    persist();
    notify();
    return [updated];
  }

  // Create one connected plan per selected section
  const conflicts = sectionNames.filter((sec) =>
    state.plans.some(
      (p) =>
        matchesScope(p, scope) &&
        p.className === className &&
        p.sectionName === sec &&
        p.subjectId === subjectId
    )
  );
  if (conflicts.length > 0) {
    throw new Error(`An academic plan already exists for ${className} Section ${conflicts.join(", ")} and this subject.`);
  }

  const created = sectionNames.map((sec) => {
    const alloc = getAllocationsBySection(className, sec, scope).find((a) => a.subjectId === subjectId);
    const avail = calculateTeachingAvailability({ scope, className, sectionName: sec, subjectId, startDate, endDate });
    if (status === "Published") {
      if (!rows.length || !rows.some((r) => String(r.unit || "").trim())) {
        throw new Error("Add at least one unit/chapter before publishing.");
      }
      if (avail.availablePeriods > 0 && totalPlanned > avail.availablePeriods) {
        throw new Error(`Planned periods (${totalPlanned}) exceed available teaching periods (${avail.availablePeriods}) for Section ${sec}.`);
      }
    }
    return {
      id: `ap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId: String(scope.schoolId || "default-school"),
      branchId: String(scope.branchId || "main-campus"),
      academicYearId: String(scope.academicYearId || "ay-2026-27"),
      className,
      sectionName: sec,
      subjectId,
      teacherId: alloc?.teacherId || "",
      title: String(title || `${className}-${sec} Annual Plan`).trim(),
      startDate,
      endDate,
      rows: JSON.parse(JSON.stringify(rows.map((r, i) => ({ ...r, id: r.id || `u-${Date.now().toString(36)}-${i}` })))),
      revisionPeriods: Number(revisionPeriods) || 0,
      assessmentPeriods: Number(assessmentPeriods) || 0,
      bufferPeriods: Number(bufferPeriods) || 0,
      totalPlanned,
      availablePeriods: avail.availablePeriods,
      status,
      createdBy,
      createdAt: now,
      updatedAt: now,
      ...(status === "Published" ? { publishedAt: now, publishedBy: createdBy } : {}),
    };
  });

  state = { plans: [...created, ...state.plans] };
  persist();
  notify();
  return created;
}

export function publishPlanById(id, publishedBy = "School Admin") {
  const target = state.plans.find((p) => p.id === id);
  if (!target) throw new Error("Plan not found.");
  return saveAcademicPlan({
    ...target,
    scope: { schoolId: target.schoolId, branchId: target.branchId, academicYearId: target.academicYearId },
    sectionNames: [target.sectionName],
    status: "Published",
    createdBy: publishedBy,
  })[0];
}
