/**
 * Shared, explicit identity bridge for the frontend Teacher Portal demo.
 * Academic teacher IDs remain stable for allocations and timetables; HRMS owns
 * personal and employment profile details.
 */

import { MOCK_STAFF } from "./hrmsMockData.js";
import { getAllocationsByTeacher } from "./subjectTeacherAllocationStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getAllTeachers, getTeacherById } from "./teacherStore.js";
import { TEACHER_EMPLOYEE_LINKS } from "./teacherEmployeeLinks.js";
import { getTeacherTimetable } from "./timetableStore.js";

export const DEFAULT_TEACHER_SCOPE = Object.freeze({
  schoolId: "default-school",
  branchId: "main-campus",
  academicYearId: "ay-2026-27",
});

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
  const teachers = getAllTeachers({ branchId: scope.branchId || DEFAULT_TEACHER_SCOPE.branchId, activeOnly: true });
  return teachers
    .map((teacher) => getTeacherIdentityContext(teacher.id, scope))
    .find((context) => context?.linked && context.allocations.length > 0) || null;
}
