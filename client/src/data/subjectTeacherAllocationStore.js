/**
 * Shared frontend store for Subject Teacher Allocation.
 * Preserves full history on reassignment and removal (never silently deletes history).
 */

import { getClassCapacityData } from "./classCapacityStore.js";
import { getActiveSubjectsForClass, getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_subject_teacher_allocations_v1";
const listeners = new Set();

function buildSeedAllocations() {
  const now = "2026-04-01T09:00:00.000Z";
  const base = (id, className, sectionName, subjectId, teacherId, periodsPerWeek) => ({
    id,
    schoolId: "default-school",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
    classId: className,
    className,
    sectionId: sectionName,
    sectionName,
    subjectId,
    teacherId,
    periodsPerWeek,
    effectiveFrom: "2026-04-01",
    effectiveTo: "",
    status: "Active",
    createdAt: now,
    updatedAt: now,
  });

  return [
    // Class 1 - Section A (total 25 periods/week)
    base("alloc-seed-c1a-eng", "Class 1", "A", "sub-eng", "tch-001", 6),
    base("alloc-seed-c1a-mat", "Class 1", "A", "sub-math", "tch-002", 6),
    base("alloc-seed-c1a-sci", "Class 1", "A", "sub-sci", "tch-003", 5),
    base("alloc-seed-c1a-hin", "Class 1", "A", "sub-hin", "tch-004", 4),
    base("alloc-seed-c1a-com", "Class 1", "A", "sub-comp", "tch-006", 4),
    // Class 1 - Section B (total 20 periods/week)
    base("alloc-seed-c1b-eng", "Class 1", "B", "sub-eng", "tch-001", 5),
    base("alloc-seed-c1b-mat", "Class 1", "B", "sub-math", "tch-002", 5),
    base("alloc-seed-c1b-sci", "Class 1", "B", "sub-sci", "tch-003", 5),
    base("alloc-seed-c1b-hin", "Class 1", "B", "sub-hin", "tch-004", 5),
    // Class 2 - Section A (total 20 periods/week)
    base("alloc-seed-c2a-eng", "Class 2", "A", "sub-eng", "tch-001", 5),
    base("alloc-seed-c2a-mat", "Class 2", "A", "sub-math", "tch-002", 5),
    base("alloc-seed-c2a-sci", "Class 2", "A", "sub-sci", "tch-003", 5),
    base("alloc-seed-c2a-sst", "Class 2", "A", "sub-sst", "tch-007", 5),
  ];
}

function ensureCanonicalDemoAllocations(records) {
  const seeds = buildSeedAllocations();
  const seedById = new Map(seeds.map((s) => [s.id, s]));
  const normalized = records.map((r) => {
    if (r && !r.schoolId && seedById.has(r.id)) {
      return { ...r, schoolId: seedById.get(r.id).schoolId };
    }
    return r;
  });
  const hasDefaultTeacherScope = normalized.some(
    (r) =>
      r &&
      String(r.teacherId) === "tch-001" &&
      String(r.schoolId || "") === "default-school" &&
      String(r.branchId || "") === "main-campus" &&
      String(r.academicYearId || "") === "ay-2026-27"
  );
  if (hasDefaultTeacherScope) return normalized;

  const existingIds = new Set(normalized.map((r) => r?.id).filter(Boolean));
  const missingSeeds = seeds.filter((s) => s.teacherId === "tch-001" && !existingIds.has(s.id));
  return missingSeeds.length ? [...normalized, ...missingSeeds] : normalized;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedAllocations();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return buildSeedAllocations();
    return ensureCanonicalDemoAllocations(parsed);
  } catch {
    return buildSeedAllocations();
  }
}

let allocations = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allocations));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(allocations));
}

export function subscribeAllocationStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function getAllocations(scope = {}, { includeInactive = false } = {}) {
  return allocations
    .filter((r) => matchesScope(r, scope))
    .filter((r) => (includeInactive ? true : r.status === "Active"));
}

export function getAllocationsByClass(className, scope = {}) {
  return getAllocations(scope).filter((r) => r.className === className);
}

export function getAllocationsBySection(className, sectionName, scope = {}) {
  return getAllocations(scope).filter((r) => r.className === className && r.sectionName === sectionName);
}

export function getAllocationsByTeacher(teacherId, scope = {}) {
  return getAllocations(scope).filter((r) => String(r.teacherId) === String(teacherId));
}

export function getTeacherBySubject(className, sectionName, subjectIdOrName, scope = {}) {
  const norm = String(subjectIdOrName || "").trim().toLowerCase();
  const match = getAllocations(scope).find((r) => {
    if (r.className !== className || r.sectionName !== sectionName) return false;
    if (String(r.subjectId).toLowerCase() === norm) return true;
    const sub = getSubjectById(r.subjectId);
    return sub && sub.name.toLowerCase() === norm;
  });
  return match ? getTeacherById(match.teacherId) : null;
}

export function getTeacherWorkload(teacherId, scope = {}) {
  const list = getAllocationsByTeacher(teacherId, scope);
  const classSet = new Set(list.map((r) => `${r.className}-${r.sectionName}`));
  const subjectSet = new Set(list.map((r) => r.subjectId));
  const weeklyPeriods = list.reduce((sum, r) => sum + (Number(r.periodsPerWeek) || 0), 0);
  return {
    assignedClasses: classSet.size,
    assignedSubjects: subjectSet.size,
    weeklyPeriods,
    allocations: list,
  };
}

export function getUnassignedSubjects(scope = {}) {
  const classes = getClassCapacityData() || [];
  const activeAllocs = getAllocations(scope);
  const allocatedKeys = new Set(
    activeAllocs.map((a) => `${a.className}::${a.sectionName}::${a.subjectId}`)
  );

  const result = [];
  classes.forEach((cls) => {
    const classSubjects = getActiveSubjectsForClass(cls.name, scope.academicYearId);
    (cls.sections || []).forEach((sec) => {
      classSubjects.forEach((sub) => {
        const key = `${cls.name}::${sec.name}::${sub.id}`;
        if (!allocatedKeys.has(key)) {
          result.push({
            classId: cls.id || cls.name,
            className: cls.name,
            sectionId: sec.id || sec.name,
            sectionName: sec.name,
            subjectId: sub.id,
            subjectName: sub.name,
            subjectCode: sub.code,
          });
        }
      });
    });
  });
  return result;
}

export function createTeacherAllocation({
  scope = {},
  className,
  sectionNames = [],
  subjectId,
  teacherId,
  periodsPerWeek,
  effectiveFrom = "",
}) {
  if (!className) throw new Error("Class is required.");
  if (!Array.isArray(sectionNames) || sectionNames.length === 0) throw new Error("Select at least one section.");
  if (!subjectId) throw new Error("Subject is required.");
  if (!teacherId) throw new Error("Teacher is required.");
  const periods = Number(periodsPerWeek);
  if (!Number.isInteger(periods) || periods <= 0) throw new Error("Periods per week must be a positive whole number.");

  const teacher = getTeacherById(teacherId);
  if (!teacher || teacher.status !== "Active") throw new Error("Cannot assign an inactive teacher.");

  const subject = getSubjectById(subjectId);
  if (!subject || subject.status !== "Active") throw new Error("Cannot assign an archived or unknown subject.");
  if (!(subject.classNames || []).includes(className)) {
    throw new Error(`"${subject.name}" is not assigned to ${className}.`);
  }

  // Validate ALL sections before saving any
  const conflicts = sectionNames.filter((sec) =>
    allocations.some(
      (a) =>
        a.status === "Active" &&
        matchesScope(a, scope) &&
        a.className === className &&
        a.sectionName === sec &&
        a.subjectId === subjectId
    )
  );
  if (conflicts.length > 0) {
    throw new Error(
      `Duplicate allocation blocked: ${subject.name} already has a teacher assigned for ${className} Section ${conflicts.join(", ")}.`
    );
  }

  const now = new Date().toISOString();
  const created = sectionNames.map((sec) => ({
    id: `alloc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    classId: className,
    className,
    sectionId: sec,
    sectionName: sec,
    subjectId,
    teacherId,
    periodsPerWeek: periods,
    effectiveFrom: effectiveFrom || now.slice(0, 10),
    effectiveTo: "",
    status: "Active",
    createdAt: now,
    updatedAt: now,
  }));

  allocations = [...created, ...allocations];
  persist();
  notify();
  return created;
}

export function updateTeacherAllocation(id, { teacherId, periodsPerWeek }) {
  const target = allocations.find((a) => a.id === id);
  if (!target) throw new Error("Allocation not found.");
  const teacher = getTeacherById(teacherId);
  if (!teacher || teacher.status !== "Active") throw new Error("Cannot assign an inactive teacher.");
  const periods = Number(periodsPerWeek);
  if (!Number.isInteger(periods) || periods <= 0) throw new Error("Periods per week must be a positive whole number.");

  const now = new Date().toISOString();
  allocations = allocations.map((a) =>
    a.id === id ? { ...a, teacherId, periodsPerWeek: periods, updatedAt: now } : a
  );
  persist();
  notify();
  return allocations.find((a) => a.id === id);
}

export function reassignTeacher({ allocationId, newTeacherId, effectiveDate = "" }) {
  const prev = allocations.find((a) => a.id === allocationId);
  if (!prev) throw new Error("Allocation not found.");
  const nextTeacher = getTeacherById(newTeacherId);
  if (!nextTeacher || nextTeacher.status !== "Active") throw new Error("Select an active replacement teacher.");
  if (String(prev.teacherId) === String(newTeacherId)) throw new Error("Select a different teacher to reassign.");

  const now = new Date().toISOString();
  const eff = effectiveDate || now.slice(0, 10);

  const replacement = {
    ...prev,
    id: `alloc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    teacherId: newTeacherId,
    effectiveFrom: eff,
    effectiveTo: "",
    reassignedFromId: prev.id,
    status: "Active",
    needsTimetableReview: true,
    createdAt: now,
    updatedAt: now,
  };

  allocations = [
    replacement,
    ...allocations.map((a) =>
      a.id === allocationId ? { ...a, status: "Reassigned", effectiveTo: eff, updatedAt: now } : a
    ),
  ];
  persist();
  notify();
  return replacement;
}

export function removeTeacherAllocation(allocationId) {
  const target = allocations.find((a) => a.id === allocationId);
  if (!target) throw new Error("Allocation not found.");
  const now = new Date().toISOString();
  allocations = allocations.map((a) =>
    a.id === allocationId ? { ...a, status: "Removed", effectiveTo: now.slice(0, 10), updatedAt: now } : a
  );
  persist();
  notify();
  return true;
}
