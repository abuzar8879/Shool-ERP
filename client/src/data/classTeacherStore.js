/**
 * Shared frontend demo mapping for Class Teacher Allocation.
 * Keyed strictly by (schoolId, branchId, academicYearId, className, sectionName).
 * Preserves history on reassignment/removal and never recreates removed demo mappings.
 */

import { MOCK_STAFF } from "./hrmsMockData.js";
import { TEACHER_EMPLOYEE_LINKS } from "./teacherEmployeeLinks.js";
import { getAllTeachers, getTeacherById } from "./teacherStore.js";

export const CLASS_TEACHER_STORAGE_KEY = "ps_class_teacher_allocations_v1";
const listeners = new Set();

function buildSeedRecords() {
  const now = "2026-04-01T09:00:00.000Z";
  const make = (id, className, sectionName, teacherId) => {
    const link = TEACHER_EMPLOYEE_LINKS[teacherId];
    const emp = link ? MOCK_STAFF.find((s) => String(s.id) === String(link.employeeRecordId)) : null;
    return {
      id,
      schoolId: "default-school",
      branchId: "main-campus",
      academicYearId: "ay-2026-27",
      classId: className,
      className,
      sectionId: `${className}-${sectionName}`,
      sectionName,
      teacherId,
      employeeRecordId: emp?.id || link?.employeeRecordId || null,
      employeeId: emp?.employeeId || null,
      status: "Active",
      assignedAt: now,
      endedAt: "",
      updatedAt: now,
    };
  };
  return [
    make("ct-seed-c1a", "Class 1", "A", "tch-001"),
    make("ct-seed-c1b", "Class 1", "B", "tch-002"),
    make("ct-seed-c2a", "Class 2", "A", "tch-003"),
  ];
}

function readStorage() {
  try {
    const raw = localStorage.getItem(CLASS_TEACHER_STORAGE_KEY);
    if (!raw) {
      return { seeded: true, records: buildSeedRecords() };
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && Array.isArray(parsed.records)) {
      return { seeded: Boolean(parsed.seeded), records: parsed.records };
    }
  } catch {
    // Fall back to in-memory seed if storage is unavailable.
  }
  return { seeded: true, records: buildSeedRecords() };
}

let state = readStorage();

// Persist starter seed only once when the key has never existed.
// Removed assignments stay removed across refreshes.
try {
  if (!localStorage.getItem(CLASS_TEACHER_STORAGE_KEY)) {
    localStorage.setItem(CLASS_TEACHER_STORAGE_KEY, JSON.stringify(state));
  }
} catch {
  // Ignore storage errors.
}

function persist() {
  try {
    localStorage.setItem(CLASS_TEACHER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors.
  }
}

function notify() {
  listeners.forEach((fn) => fn(state.records));
}

export function subscribeClassTeacherStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function normalizeScope(scope = {}) {
  return {
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
  };
}

function matchesScope(rec, scope) {
  if (!rec) return false;
  return (
    String(rec.schoolId || "") === scope.schoolId &&
    String(rec.branchId || "") === scope.branchId &&
    String(rec.academicYearId || "") === scope.academicYearId
  );
}

function matchesSection(rec, className, sectionName) {
  return (
    String(rec.className || "").trim().toLowerCase() === String(className || "").trim().toLowerCase() &&
    String(rec.sectionName || "").trim().toLowerCase() === String(sectionName || "").trim().toLowerCase()
  );
}

/** Returns only active, HRMS-linked teaching staff eligible for Class Teacher assignment. */
export function getEligibleClassTeachers(scope = {}) {
  const s = normalizeScope(scope);
  return getAllTeachers({ branchId: s.branchId, activeOnly: true })
    .filter((t) => {
      const link = TEACHER_EMPLOYEE_LINKS[String(t.id)];
      if (!link || link.schoolId !== s.schoolId || link.branchId !== s.branchId) return false;
      const emp = MOCK_STAFF.find(
        (staff) => String(staff.id) === String(link.employeeRecordId) && staff.staffType === "Teaching"
      );
      if (!emp) return false;
      return ["ACTIVE", "EMPLOYED"].includes(String(emp.status || "").toUpperCase());
    })
    .map((t) => ({
      ...t,
      displayLabel: `${t.name}${t.employeeId ? ` · ${t.employeeId}` : ""}`,
    }));
}

export function getAllClassTeacherMappings(scope = {}) {
  const s = normalizeScope(scope);
  return state.records.filter((r) => matchesScope(r, s) && r.status === "Active");
}

export function getClassTeacherMapping(scope = {}, className, sectionName) {
  const s = normalizeScope(scope);
  const rec = state.records.find(
    (r) => matchesScope(r, s) && matchesSection(r, className, sectionName) && r.status === "Active"
  );
  if (!rec) return null;
  const teacher = getTeacherById(rec.teacherId);
  return {
    ...rec,
    teacherName: teacher?.name || rec.teacherId,
    initials: teacher?.initials || "T",
    photoUrl: teacher?.photoUrl || "",
    avatarBg: teacher?.avatarBg || "#DBEAFE",
    avatarColor: teacher?.avatarColor || "#1D4ED8",
    employeeId: teacher?.employeeId || rec.employeeId || "",
  };
}

export function getClassTeachersForTeacher(teacherId, scope = {}) {
  if (!teacherId) return [];
  const s = normalizeScope(scope);
  return state.records
    .filter(
      (r) =>
        matchesScope(r, s) &&
        r.status === "Active" &&
        String(r.teacherId) === String(teacherId)
    )
    .map((r) => ({ ...r }));
}

export function getClassTeacherHistory(scope = {}, className, sectionName) {
  const s = normalizeScope(scope);
  return state.records
    .filter((r) => matchesScope(r, s) && matchesSection(r, className, sectionName))
    .sort((a, b) => String(b.updatedAt || b.assignedAt || "").localeCompare(String(a.updatedAt || a.assignedAt || "")));
}

export function assignClassTeacher({ scope = {}, className, sectionName, sectionId = "", teacherId }) {
  if (!className || !sectionName) throw new Error("Class and section are required.");
  if (!teacherId) throw new Error("Select a teacher to assign.");
  const s = normalizeScope(scope);
  const eligible = getEligibleClassTeachers(s).find((t) => String(t.id) === String(teacherId));
  if (!eligible) {
    throw new Error("Only active linked teaching staff can be assigned as Class Teacher.");
  }

  const now = new Date().toISOString();
  const current = state.records.find(
    (r) => matchesScope(r, s) && matchesSection(r, className, sectionName) && r.status === "Active"
  );
  if (current && String(current.teacherId) === String(teacherId)) {
    return current;
  }

  const nextRecord = {
    id: `ct-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId: s.schoolId,
    branchId: s.branchId,
    academicYearId: s.academicYearId,
    classId: className,
    className,
    sectionId: sectionId || `${className}-${sectionName}`,
    sectionName,
    teacherId: String(eligible.id),
    employeeRecordId: eligible.employeeRecordId || null,
    employeeId: eligible.employeeId || null,
    status: "Active",
    assignedAt: now,
    endedAt: "",
    updatedAt: now,
  };

  state = {
    seeded: true,
    records: [
      nextRecord,
      ...state.records.map((r) =>
        current && r.id === current.id ? { ...r, status: "Reassigned", endedAt: now, updatedAt: now } : r
      ),
    ],
  };
  persist();
  notify();
  return nextRecord;
}

export function removeClassTeacher({ scope = {}, className, sectionName }) {
  const s = normalizeScope(scope);
  const now = new Date().toISOString();
  let changed = false;
  state = {
    seeded: true,
    records: state.records.map((r) => {
      if (matchesScope(r, s) && matchesSection(r, className, sectionName) && r.status === "Active") {
        changed = true;
        return { ...r, status: "Removed", endedAt: now, updatedAt: now };
      }
      return r;
    }),
  };
  if (changed) {
    persist();
    notify();
  }
  return changed;
}
