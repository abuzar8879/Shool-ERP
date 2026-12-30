/**
 * Shared frontend store for Subject Management.
 * Reused by Subject Management, Subject Teacher Allocation, Timetable,
 * Attendance, Academic Planning, Syllabus, Lesson Planning, Diary,
 * Assignments, Quizzes, Evaluation, and Academic Reports.
 */

import { getClassCapacityData } from "./classCapacityStore.js";

const STORAGE_KEY = "ps_subject_management_v1";
const ALLOC_STORAGE_KEY = "ps_class_subject_allocations_v1";
const listeners = new Set();

export const SUBJECT_TYPES = ["Theory", "Practical", "Theory & Practical", "Activity"];

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildDefaultSubjects() {
  const classes = getClassCapacityData() || [];
  const allClassNames = classes.map((c) => String(c.className || c.name || "").trim()).filter(Boolean);
  const primary = allClassNames.length ? allClassNames : ["Nursery", "LKG", "UKG", "Class 1", "Class 2"];

  return [
    { id: "sub-eng", code: "ENG", name: "English", shortName: "Eng", type: "Theory", status: "Active", academicYearId: "ALL", classNames: primary },
    { id: "sub-math", code: "MAT", name: "Mathematics", shortName: "Math", type: "Theory", status: "Active", academicYearId: "ALL", classNames: primary },
    { id: "sub-sci", code: "SCI", name: "Science", shortName: "Sci", type: "Theory & Practical", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => !["Nursery"].includes(n)) },
    { id: "sub-hin", code: "HIN", name: "Hindi", shortName: "Hin", type: "Theory", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => !["Nursery"].includes(n)) },
    { id: "sub-evs", code: "EVS", name: "EVS", shortName: "EVS", type: "Theory", status: "Active", academicYearId: "ALL", classNames: primary.slice(0, 4) },
    { id: "sub-comp", code: "COM", name: "Computer", shortName: "Comp", type: "Practical", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => n.startsWith("Class")) },
    { id: "sub-sst", code: "SST", name: "Social Studies", shortName: "SST", type: "Theory", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => n.startsWith("Class")) },
  ];
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultSubjects();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : buildDefaultSubjects();
  } catch {
    return buildDefaultSubjects();
  }
}

function buildDefaultClassAllocations(subjectList) {
  const classes = getClassCapacityData() || [];
  const out = [];
  const now = new Date().toISOString();
  (subjectList || []).forEach((sub) => {
    (sub.classNames || []).forEach((clsName) => {
      const clsObj = classes.find((c) => (c.className || c.name) === clsName);
      const secs = clsObj?.sections?.length ? clsObj.sections : [{ name: "A" }];
      secs.forEach((sec) => {
        const secName = sec.name || sec.sectionName || "A";
        out.push({
          id: `csa-${sub.id}-${clsName.replace(/\s+/g, "")}-${secName}`,
          schoolId: "default-school",
          branchId: "main-campus",
          academicYearId: "ay-2026-27",
          className: clsName,
          sectionName: secName,
          subjectId: sub.id,
          compulsory: true,
          status: sub.status === "Inactive" ? "Inactive" : "Active",
          createdAt: now,
          updatedAt: now,
        });
      });
    });
  });
  return out;
}

function readAllocStorage(subjectList) {
  try {
    const raw = localStorage.getItem(ALLOC_STORAGE_KEY);
    if (!raw) return buildDefaultClassAllocations(subjectList);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : buildDefaultClassAllocations(subjectList);
  } catch {
    return buildDefaultClassAllocations(subjectList);
  }
}

let subjects = readStorage();
let classAllocations = readAllocStorage(subjects);

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
    localStorage.setItem(ALLOC_STORAGE_KEY, JSON.stringify(classAllocations));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn({ subjects, classAllocations }));
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function subscribeSubjectStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getAllSubjects({ activeOnly = false, academicYearId = "" } = {}) {
  return subjects
    .filter((s) => (!activeOnly ? true : s.status === "Active"))
    .filter((s) => (!academicYearId || s.academicYearId === "ALL" || s.academicYearId === academicYearId))
    .map((s) => ({ ...s, classNames: [...(s.classNames || [])] }));
}

export function getActiveSubjectsForClass(className, academicYearId = "") {
  if (!className) return [];
  return getAllSubjects({ activeOnly: true, academicYearId }).filter((s) =>
    (s.classNames || []).includes(className)
  );
}

export function getSubjectById(id) {
  return subjects.find((s) => String(s.id) === String(id)) || null;
}

export function createSubject({
  name,
  code,
  shortName = "",
  type = "Theory",
  status = "Active",
  classNames = [],
  academicYearId = "ALL",
}) {
  const cleanName = String(name || "").trim();
  const cleanCode = String(code || "").trim().toUpperCase();
  if (!cleanName) throw new Error("Subject name is required.");
  if (!cleanCode) throw new Error("Subject code is required.");
  if (subjects.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error("A subject with this name already exists.");
  }
  if (subjects.some((s) => s.code.toLowerCase() === cleanCode.toLowerCase())) {
    throw new Error("A subject with this code already exists.");
  }
  const rec = {
    id: uid("sub"),
    name: cleanName,
    code: cleanCode,
    shortName: String(shortName || cleanCode).trim(),
    type,
    status: status === "Inactive" ? "Inactive" : "Active",
    academicYearId,
    classNames: [...classNames],
  };
  subjects = [...subjects, rec];
  persist();
  notify();
  return rec;
}

export function updateSubject(id, { name, code, shortName = "", type, status }) {
  const target = subjects.find((s) => s.id === id);
  if (!target) throw new Error("Subject not found.");
  const cleanName = String(name || "").trim();
  const cleanCode = String(code || "").trim().toUpperCase();
  if (!cleanName) throw new Error("Subject name is required.");
  if (!cleanCode) throw new Error("Subject code is required.");
  if (subjects.some((s) => s.id !== id && s.name.toLowerCase() === cleanName.toLowerCase())) {
    throw new Error("Another subject already uses this name.");
  }
  if (subjects.some((s) => s.id !== id && s.code.toLowerCase() === cleanCode.toLowerCase())) {
    throw new Error("Another subject already uses this code.");
  }
  const updated = {
    ...target,
    name: cleanName,
    code: cleanCode,
    shortName: String(shortName || target.shortName || cleanCode).trim(),
    type: type || target.type,
    status: status || target.status,
  };
  subjects = subjects.map((s) => (s.id === id ? updated : s));
  persist();
  notify();
  return updated;
}

export function toggleSubjectStatus(id) {
  const target = subjects.find((s) => s.id === id);
  if (!target) return null;
  const nextStatus = target.status === "Active" ? "Inactive" : "Active";
  subjects = subjects.map((s) => (s.id === id ? { ...s, status: nextStatus } : s));
  persist();
  notify();
  return nextStatus;
}

// ---------- Class-wise Subject Allocations ----------
export function getClassSubjectAllocations(scope = {}, filters = {}) {
  return classAllocations
    .filter((a) => matchesScope(a, scope))
    .filter((a) => (!filters.className || filters.className === "ALL" || a.className === filters.className))
    .filter((a) => (!filters.sectionName || filters.sectionName === "ALL" || a.sectionName === filters.sectionName))
    .filter((a) => (!filters.subjectId || filters.subjectId === "ALL" || a.subjectId === filters.subjectId))
    .filter((a) => (!filters.status || filters.status === "ALL" || a.status === filters.status));
}

export function assignSubjectsToClassSections({
  scope = {},
  className,
  sectionNames = [],
  items = [], // [{ subjectId, compulsory }]
}) {
  if (!className) throw new Error("Select a class.");
  if (!sectionNames.length) throw new Error("Select at least one section.");
  if (!items.length) throw new Error("Select at least one subject.");

  const now = new Date().toISOString();
  let addedCount = 0;
  let skippedCount = 0;
  const nextAllocs = [...classAllocations];
  const touchedSubjects = new Set();

  sectionNames.forEach((secName) => {
    items.forEach(({ subjectId, compulsory = true }) => {
      const exists = nextAllocs.some(
        (a) =>
          matchesScope(a, scope) &&
          a.className === className &&
          a.sectionName === secName &&
          a.subjectId === subjectId
      );
      if (exists) {
        skippedCount += 1;
        return;
      }
      nextAllocs.unshift({
        id: uid("csa"),
        schoolId: String(scope.schoolId || "default-school"),
        branchId: String(scope.branchId || "main-campus"),
        academicYearId: String(scope.academicYearId || "ay-2026-27"),
        className,
        sectionName: secName,
        subjectId,
        compulsory: Boolean(compulsory),
        status: "Active",
        createdAt: now,
        updatedAt: now,
      });
      touchedSubjects.add(subjectId);
      addedCount += 1;
    });
  });

  if (addedCount === 0) {
    throw new Error("All selected subjects are already assigned to the chosen class & section(s).");
  }

  // Keep each subject's classNames in sync so Teacher Allocation & Timetable see it immediately
  subjects = subjects.map((s) => {
    if (!touchedSubjects.has(s.id)) return s;
    const set = new Set(s.classNames || []);
    set.add(className);
    return { ...s, classNames: Array.from(set) };
  });
  classAllocations = nextAllocs;
  persist();
  notify();
  return { addedCount, skippedCount };
}

export function updateClassSubjectAllocation(id, { compulsory, status }) {
  const target = classAllocations.find((a) => a.id === id);
  if (!target) throw new Error("Allocation not found.");
  classAllocations = classAllocations.map((a) =>
    a.id === id
      ? {
          ...a,
          compulsory: compulsory !== undefined ? Boolean(compulsory) : a.compulsory,
          status: status || a.status,
          updatedAt: new Date().toISOString(),
        }
      : a
  );
  persist();
  notify();
}

export function removeClassSubjectAllocation(id, hasTeacherAllocation = false) {
  if (hasTeacherAllocation) {
    throw new Error("Cannot remove this subject allocation while an active teacher is assigned. Remove or reassign the teacher first.");
  }
  classAllocations = classAllocations.filter((a) => a.id !== id);
  persist();
  notify();
}
