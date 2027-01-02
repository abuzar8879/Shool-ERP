/**
 * Shared, explicit identity bridge for the frontend Teacher Portal demo.
 * Academic teacher IDs remain stable for allocations and timetables; HRMS owns
 * personal and employment profile details.
 */

import { MOCK_STAFF } from "./hrmsMockData.js";
import { getAllocationsByTeacher } from "./subjectTeacherAllocationStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";
import { DEFAULT_TEACHER_DEMO_ID, TEACHER_EMPLOYEE_LINKS } from "./teacherEmployeeLinks.js";
import { getTeacherTimetable } from "./timetableStore.js";

export const DEFAULT_TEACHER_SCOPE = Object.freeze({
  schoolId: "default-school",
  branchId: "main-campus",
  academicYearId: "ay-2026-27",
});
export const TEACHER_DEMO_SESSION_KEY = "ps_teacher_portal_demo_session_v1";

export { TEACHER_EMPLOYEE_LINKS } from "./teacherEmployeeLinks.js";

function getScopedAllocations(teacherId, scope) {
  return getAllocationsByTeacher(teacherId, scope).filter((record) =>
    !scope.schoolId || String(record.schoolId || "") === String(scope.schoolId)
  );
}

export function getTeacherIdentityContext(teacherId, requestedScope = {}) {
  const academicTeacher = getTeacherById(teacherId);
  if (!academicTeacher) return null;

  const link = TEACHER_EMPLOYEE_LINKS[String(academicTeacher.id)] || null;
  const scope = {
    schoolId: String(requestedScope.schoolId || link?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId),
    branchId: String(requestedScope.branchId || link?.branchId || academicTeacher.branchId || DEFAULT_TEACHER_SCOPE.branchId),
    academicYearId: String(requestedScope.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId),
  };
  const employee = link && link.schoolId === scope.schoolId && link.branchId === scope.branchId
    ? MOCK_STAFF.find((staff) => String(staff.id) === String(link.employeeRecordId) && staff.staffType === "Teaching") || null
    : null;
  const allocations = getScopedAllocations(academicTeacher.id, scope)
    .filter((record) => !record.branchId || String(record.branchId) === scope.branchId)
    .filter((record) => !record.academicYearId || String(record.academicYearId) === scope.academicYearId);
  const timetable = getTeacherTimetable(academicTeacher.id, scope);
  const assignedClasses = [...new Set(allocations.map((record) => record.className).filter(Boolean))];
  const assignedSections = [...new Set(allocations.map((record) => `${record.className} · ${record.sectionName}`).filter(Boolean))];
  const assignedSubjects = [...new Map(allocations.map((record) => {
    const subject = getSubjectById(record.subjectId);
    return [record.subjectId, {
      id: record.subjectId,
      name: subject?.name || record.subjectName || record.subjectId,
      code: subject?.code || "",
    }];
  })).values()];

  return {
    userId: employee?.id || null,
    teacherId: academicTeacher.id,
    employeeRecordId: employee?.id || null,
    employeeId: employee?.employeeId || null,
    schoolId: scope.schoolId,
    branchId: scope.branchId,
    academicYearId: scope.academicYearId,
    academicTeacher,
    employee,
    linked: Boolean(employee),
    displayName: employee?.name || academicTeacher.name,
    photoUrl: employee?.photoUrl || academicTeacher.photoUrl || "",
    initials: employee?.initials || academicTeacher.initials || "T",
    department: employee?.department || "",
    designation: employee?.designation || "",
    assignedClasses,
    assignedSections,
    assignedSubjects,
    allocations,
    timetable,
  };
}

export function getDemoTeacherContext(scope = DEFAULT_TEACHER_SCOPE) {
  const context = getTeacherIdentityContext(DEFAULT_TEACHER_DEMO_ID, scope);
  return context?.linked && context.allocations.length > 0 ? context : null;
}

function readDemoSession() {
  try {
    const raw = globalThis.sessionStorage?.getItem(TEACHER_DEMO_SESSION_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      const nested = parsed?.teacherIdentity || parsed?.teacher || parsed;
      const teacherId = typeof nested === "string"
        ? nested
        : nested?.teacherId || nested?.teacher_id || nested?.academicTeacherId || nested?.id || "";
      return teacherId ? { teacherId: String(teacherId), scope: nested?.scope || nested } : null;
    } catch {
      // Older demo sessions stored the teacher ID as a plain string.
      return { teacherId: raw.trim(), scope: {} };
    }
  } catch {
    return null;
  }
}

function persistDemoSession(context) {
  try {
    globalThis.sessionStorage?.setItem(TEACHER_DEMO_SESSION_KEY, JSON.stringify({
      version: 1,
      teacherId: context.teacherId,
      schoolId: context.schoolId,
      branchId: context.branchId,
      academicYearId: context.academicYearId,
    }));
  } catch {
    // Identity still resolves for this page if browser storage is unavailable.
  }
}

/** Resolves only the development-only Teacher Portal demo session. */
export function getDevelopmentTeacherContext(defaultScope = DEFAULT_TEACHER_SCOPE) {
  const saved = readDemoSession();
  if (saved?.teacherId) {
    const savedScope = {
      schoolId: String(saved.scope?.schoolId || defaultScope.schoolId),
      branchId: String(saved.scope?.branchId || defaultScope.branchId),
      academicYearId: String(saved.scope?.academicYearId || defaultScope.academicYearId),
    };
    const restored = getTeacherIdentityContext(saved.teacherId, savedScope);
    if (restored?.linked && restored.allocations.length > 0) {
      persistDemoSession(restored);
      return restored;
    }
  }

  // This explicit reset applies only to the unauthenticated development demo.
  // Unknown authenticated IDs continue through getTeacherIdentityContext and
  // teacherAccessService unchanged, where they remain denied.
  const context = getDemoTeacherContext(defaultScope);
  if (!context) return null;
  persistDemoSession(context);
  return context;
}

/** Minimal, development-only diagnostics for a failed default demo resolution. */
export function getTeacherDemoResolutionDiagnostics(scope = DEFAULT_TEACHER_SCOPE) {
  const mappedTeacher = getTeacherById(DEFAULT_TEACHER_DEMO_ID);
  const link = TEACHER_EMPLOYEE_LINKS[DEFAULT_TEACHER_DEMO_ID];
  const employee = link
    ? MOCK_STAFF.find((staff) => String(staff.id) === String(link.employeeRecordId) && staff.staffType === "Teaching")
    : null;
  const allocations = getAllocationsByTeacher(DEFAULT_TEACHER_DEMO_ID, scope).filter((record) =>
    String(record.schoolId || "") === String(scope.schoolId || "") &&
    String(record.branchId || "") === String(scope.branchId || "") &&
    String(record.academicYearId || "") === String(scope.academicYearId || "")
  );
  const session = readDemoSession();
  let failure = "The linked demo identity resolved successfully.";
  if (!mappedTeacher) failure = "The canonical mapped teacher record is unavailable from the teacher store.";
  else if (!link) failure = "The stable academic teacher has no teacher-to-HRMS link.";
  else if (!employee) failure = "The mapped HRMS Teaching employee record is missing.";
  else if (!new Set(["ACTIVE", "EMPLOYED"]).has(String(employee.status || "").toUpperCase())) failure = "The mapped HRMS employee is not active.";
  else if (!allocations.length) failure = "No allocations match this teacher, school, branch, and academic year.";
  const sessionState = !session ? "no recognized namespaced demo session" : session.teacherId === DEFAULT_TEACHER_DEMO_ID ? "default demo identity present" : "another teacher identity present";
  return {
    demoSession: sessionState,
    teacherRecord: mappedTeacher ? "available" : "missing",
    employeeLink: employee ? "available and active" : "missing or inactive",
    allocationCount: allocations.length,
    scope: {
      schoolId: String(scope.schoolId || ""),
      branchId: String(scope.branchId || ""),
      academicYearId: String(scope.academicYearId || ""),
    },
    result: failure,
  };
}
