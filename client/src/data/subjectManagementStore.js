/**
 * Shared frontend store for Subject Management.
 * Reused by Subject Management, Subject Teacher Allocation, Timetable, and Attendance.
 * Seeded from the same core subjects used in demoTimetableStore.js.
 */

import { getClassCapacityData } from "./classCapacityStore.js";

const STORAGE_KEY = "ps_subject_management_v1";
const listeners = new Set();

function buildDefaultSubjects() {
  const classes = getClassCapacityData() || [];
  const allClassNames = classes.map((c) => String(c.className || c.name || "").trim()).filter(Boolean);
  const primary = allClassNames.length ? allClassNames : ["Nursery", "LKG", "UKG", "Class 1", "Class 2"];

  return [
    { id: "sub-eng", code: "ENG", name: "English", type: "Core", status: "Active", academicYearId: "ALL", classNames: primary },
    { id: "sub-math", code: "MAT", name: "Mathematics", type: "Core", status: "Active", academicYearId: "ALL", classNames: primary },
    { id: "sub-sci", code: "SCI", name: "Science", type: "Core", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => !["Nursery"].includes(n)) },
    { id: "sub-hin", code: "HIN", name: "Hindi", type: "Language", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => !["Nursery"].includes(n)) },
    { id: "sub-evs", code: "EVS", name: "EVS", type: "Core", status: "Active", academicYearId: "ALL", classNames: primary.slice(0, 4) },
    { id: "sub-comp", code: "COM", name: "Computer", type: "Practical", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => n.startsWith("Class")) },
    { id: "sub-sst", code: "SST", name: "Social Studies", type: "Core", status: "Active", academicYearId: "ALL", classNames: primary.filter((n) => n.startsWith("Class")) },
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

let subjects = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(subjects));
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

export function createSubject({ name, code, type = "Core", classNames = [], academicYearId = "ALL" }) {
  const cleanName = String(name || "").trim();
  const cleanCode = String(code || "").trim().toUpperCase();
  if (!cleanName) throw new Error("Subject name is required.");
  if (!cleanCode) throw new Error("Subject code is required.");
  if (subjects.some((s) => s.name.toLowerCase() === cleanName.toLowerCase() || s.code.toLowerCase() === cleanCode.toLowerCase())) {
    throw new Error("A subject with this name or code already exists.");
  }
  const rec = {
    id: `sub-${Date.now().toString(36)}`,
    name: cleanName,
    code: cleanCode,
    type,
    status: "Active",
    academicYearId,
    classNames: [...classNames],
  };
  subjects = [...subjects, rec];
  persist();
  notify();
  return rec;
}
