/**
 * Shared frontend store for date-specific Teacher Substitutions.
 * Does NOT modify published weekly timetables; cancelling a substitution
 * restores the original teacher while preserving full history.
 */

import { getAllTeachers, getTeacherById } from "./teacherStore.js";
import { getAllocationsByTeacher } from "./subjectTeacherAllocationStore.js";
import { getTeacherTimetable, timeToMinutes } from "./timetableStore.js";

const STORAGE_KEY = "ps_substitutions_v1";
const listeners = new Set();

export const ABSENCE_REASONS = [
  "Sick Leave",
  "Casual Leave",
  "Official Duty",
  "Emergency",
  "Other",
];

function buildSeedSubstitutions() {
  const createdAt = "2026-12-27T10:00:00.000Z";
  const make = (overrides) => ({
    schoolId: "default-school",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
    createdBy: "School Admin",
    createdAt,
    updatedAt: createdAt,
    status: "Assigned",
    ...overrides,
  });

  // Conflict-free against seed Class 1-A and Class 2-A published timetables (Mon–Fri)
  return [
    make({
      id: "sub-seed-past-001",
      date: "2026-12-28",
      day: "Monday",
      periodId: "P3",
      periodName: "P3",
      startTime: "09:45",
      endTime: "10:30",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-sci",
      originalTeacherId: "tch-003",
      substituteTeacherId: "tch-001",
      reason: "Casual Leave",
      history: [{ action: "Assigned", by: "School Admin", at: "2026-12-27T10:00:00.000Z", substituteTeacherId: "tch-001" }],
    }),
    make({
      id: "sub-seed-up-001",
      date: "2027-01-05",
      day: "Tuesday",
      periodId: "P3",
      periodName: "P3",
      startTime: "09:45",
      endTime: "10:30",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-comp",
      originalTeacherId: "tch-006",
      substituteTeacherId: "tch-001",
      reason: "Official Duty",
      history: [{ action: "Assigned", by: "School Admin", at: "2026-12-30T11:30:00.000Z", substituteTeacherId: "tch-001" }],
    }),
    make({
      id: "sub-seed-reassigned-001",
      date: "2027-01-04",
      day: "Monday",
      periodId: "P1",
      periodName: "P1",
      startTime: "08:00",
      endTime: "08:45",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-eng",
      originalTeacherId: "tch-001",
      substituteTeacherId: "tch-004",
      reason: "Official Duty",
      history: [{ action: "Assigned", by: "School Admin", at: "2026-12-30T14:00:00.000Z", substituteTeacherId: "tch-004" }],
    }),
    make({
      id: "sub-seed-cancelled-001",
      date: "2027-01-06",
      day: "Wednesday",
      periodId: "P4",
      periodName: "P4",
      startTime: "10:30",
      endTime: "11:15",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-comp",
      originalTeacherId: "tch-006",
      substituteTeacherId: "tch-001",
      reason: "Casual Leave",
      status: "Cancelled",
      history: [
        { action: "Cancelled", by: "School Admin", at: "2026-12-31T09:15:00.000Z" },
        { action: "Assigned", by: "School Admin", at: "2026-12-30T08:00:00.000Z", substituteTeacherId: "tch-001" },
      ],
    }),
  ];
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = { records: buildSeedSubstitutions() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return { records: Array.isArray(parsed?.records) ? parsed.records : [] };
  } catch {
    return { records: buildSeedSubstitutions() };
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

export function subscribeSubstitutionStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function getSubstitutions(scope = {}, filters = {}) {
  return [...state.records]
    .filter((r) => matchesScope(r, scope))
    .filter((r) => (!filters.dateFrom || r.date >= filters.dateFrom))
    .filter((r) => (!filters.dateTo || r.date <= filters.dateTo))
    .filter((r) => (!filters.className || filters.className === "ALL" || r.className === filters.className))
    .filter((r) => (!filters.sectionName || filters.sectionName === "ALL" || r.sectionName === filters.sectionName))
    .filter((r) => (!filters.originalTeacherId || filters.originalTeacherId === "ALL" || r.originalTeacherId === filters.originalTeacherId))
    .filter((r) => (!filters.substituteTeacherId || filters.substituteTeacherId === "ALL" || r.substituteTeacherId === filters.substituteTeacherId))
    .filter((r) => (!filters.status || filters.status === "ALL" || r.status === filters.status))
    .sort((a, b) => String(b.updatedAt || b.createdAt).localeCompare(String(a.updatedAt || a.createdAt)));
}

export function getSubstitutionForSlot({ scope = {}, date, className, sectionName, periodId }) {
  if (!date || !className || !sectionName || !periodId) return null;
  return (
    state.records.find(
      (r) =>
        matchesScope(r, scope) &&
        r.status === "Assigned" &&
        r.date === date &&
        r.className === className &&
        r.sectionName === sectionName &&
        r.periodId === periodId
    ) || null
  );
}

export function getSubstitutionsForDate(date, scope = {}) {
  if (!date) return [];
  return state.records.filter((r) => matchesScope(r, scope) && r.date === date && r.status === "Assigned");
}

export function getSubstitutionsForTeacherDate(teacherId, date, scope = {}) {
  if (!teacherId || !date) return [];
  return state.records.filter(
    (r) =>
      matchesScope(r, scope) &&
      r.date === date &&
      r.status === "Assigned" &&
      (r.substituteTeacherId === teacherId || r.originalTeacherId === teacherId)
  );
}

/**
 * Finds genuinely available active substitute teachers for an exact date, day, and time window.
 * Prioritises teachers allocated to the same subject.
 */
export function getAvailableSubstituteTeachers({
  scope = {},
  date,
  day,
  startTime,
  endTime,
  absentTeacherId,
  subjectId,
  ignoreSubstitutionId = "",
}) {
  const s1 = timeToMinutes(startTime);
  const e1 = timeToMinutes(endTime);
  const activeTeachers = getAllTeachers({ branchId: scope.branchId, activeOnly: true });

  const dateSubs = state.records.filter(
    (r) =>
      matchesScope(r, scope) &&
      r.date === date &&
      r.status === "Assigned" &&
      r.id !== ignoreSubstitutionId
  );

  return activeTeachers
    .filter((t) => String(t.id) !== String(absentTeacherId))
    .filter((t) => {
      // Check published timetable overlap
      const lectures = getTeacherTimetable(t.id, scope);
      const hasLectureOverlap = lectures.some(
        (l) => l.day === day && timeToMinutes(l.startTime) < e1 && s1 < timeToMinutes(l.endTime)
      );
      if (hasLectureOverlap) return false;

      // Check existing substitution overlap on this exact date
      const hasSubOverlap = dateSubs.some(
        (sub) =>
          sub.substituteTeacherId === t.id &&
          timeToMinutes(sub.startTime) < e1 &&
          s1 < timeToMinutes(sub.endTime)
      );
      if (hasSubOverlap) return false;

      return true;
    })
    .map((t) => {
      const allocs = getAllocationsByTeacher(t.id, scope);
      const sameSubject = allocs.some((a) => a.subjectId === subjectId);
      return { ...t, sameSubject };
    })
    .sort((a, b) => Number(b.sameSubject) - Number(a.sameSubject) || a.name.localeCompare(b.name));
}

export function saveSubstitutionsBatch({
  scope = {},
  date,
  day,
  absentTeacherId,
  reason,
  items = [],
  createdBy = "School Admin",
}) {
  const now = new Date().toISOString();
  const created = [];

  for (const item of items) {
    if (!item.substituteTeacherId) continue;
    const subTch = getTeacherById(item.substituteTeacherId);
    if (!subTch || subTch.status !== "Active") {
      throw new Error(`Invalid substitute teacher selected for ${item.className}-${item.sectionName} (${item.periodName}).`);
    }

    // Re-validate no existing active substitution on same slot
    const existing = getSubstitutionForSlot({
      scope,
      date,
      className: item.className,
      sectionName: item.sectionName,
      periodId: item.periodId,
    });
    if (existing) {
      throw new Error(`Substitution already exists for ${item.className}-${item.sectionName} ${item.periodName} on ${date}.`);
    }

    const rec = {
      id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId: String(scope.schoolId || "default-school"),
      branchId: String(scope.branchId || "main-campus"),
      academicYearId: String(scope.academicYearId || "ay-2026-27"),
      date,
      day,
      periodId: item.periodId,
      periodName: item.periodName,
      startTime: item.startTime,
      endTime: item.endTime,
      className: item.className,
      sectionName: item.sectionName,
      subjectId: item.subjectId,
      originalTeacherId: absentTeacherId,
      substituteTeacherId: item.substituteTeacherId,
      reason: reason || "Casual Leave",
      status: "Assigned",
      history: [{ action: "Assigned", by: createdBy, at: now, substituteTeacherId: item.substituteTeacherId }],
      createdBy,
      createdAt: now,
      updatedAt: now,
    };
    created.push(rec);
  }

  if (created.length === 0) {
    throw new Error("Please select at least one substitute teacher to save.");
  }

  state = { records: [...created, ...state.records] };
  persist();
  notify();
  return created;
}

export function reassignSubstitution(id, newSubstituteTeacherId, by = "School Admin") {
  const target = state.records.find((r) => r.id === id);
  if (!target) throw new Error("Substitution record not found.");
  if (!newSubstituteTeacherId) throw new Error("Please select a replacement teacher.");
  const now = new Date().toISOString();
  state = {
    records: state.records.map((r) =>
      r.id === id
        ? {
            ...r,
            substituteTeacherId: newSubstituteTeacherId,
            updatedAt: now,
            history: [
              { action: "Reassigned", by, at: now, from: r.substituteTeacherId, to: newSubstituteTeacherId },
              ...(r.history || []),
            ],
          }
        : r
    ),
  };
  persist();
  notify();
  return state.records.find((r) => r.id === id);
}

export function cancelSubstitution(id, by = "School Admin") {
  const target = state.records.find((r) => r.id === id);
  if (!target) throw new Error("Substitution record not found.");
  const now = new Date().toISOString();
  state = {
    records: state.records.map((r) =>
      r.id === id
        ? {
            ...r,
            status: "Cancelled",
            updatedAt: now,
            history: [{ action: "Cancelled", by, at: now }, ...(r.history || [])],
          }
        : r
    ),
  };
  persist();
  notify();
  return true;
}
