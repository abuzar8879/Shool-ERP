import test from "node:test";
import assert from "node:assert/strict";

const localValues = new Map();
const sessionValues = new Map();
globalThis.localStorage = {
  getItem: (key) => localValues.get(key) ?? null,
  setItem: (key, value) => localValues.set(key, String(value)),
  removeItem: (key) => localValues.delete(key),
};
globalThis.sessionStorage = {
  getItem: (key) => sessionValues.get(key) ?? null,
  setItem: (key, value) => sessionValues.set(key, String(value)),
  removeItem: (key) => sessionValues.delete(key),
};

const legacyTeachers = [{ id: "legacy-teacher-001", name: "Old Demo Teacher", branchId: "main-campus", status: "Active" }];
const legacyAllocations = [{
  id: "alloc-legacy-001",
  schoolId: "legacy-school",
  branchId: "main-campus",
  academicYearId: "ay-2026-27",
  className: "Class 1",
  sectionName: "A",
  subjectId: "sub-eng",
  teacherId: "legacy-teacher-001",
  periodsPerWeek: 5,
  status: "Active",
}];
localValues.set("ps_demo_teachers_v1", JSON.stringify(legacyTeachers));
localValues.set("ps_subject_teacher_allocations_v1", JSON.stringify(legacyAllocations));
sessionValues.set("app-auth-session", JSON.stringify({ role: "ADMIN", id: "admin-1" }));
sessionValues.set("ps_teacher_portal_demo_session_v1", JSON.stringify({ id: "legacy-teacher-001" }));

const identityService = await import("./teacherIdentityService.js");
const accessService = await import("./teacherAccessService.js");
const portalSession = await import("./teacherPortalSession.js");
const { isDevelopmentTeacherPortalPath } = await import("./teacherPortalRoute.js");

test("legacy development demo resolves the stable linked teacher and persists that identity", () => {
  const context = identityService.getDevelopmentTeacherContext();
  assert.ok(context);
  assert.equal(context.teacherId, "tch-001");
  assert.equal(context.displayName, "Priya Shah");
  assert.equal(context.employeeRecordId, "stf-109");
  assert.equal(context.employeeId, "EMP-2026-009");
  assert.deepEqual(context.allocations.map(({ className, sectionName, subjectId }) => `${className}-${sectionName}-${subjectId}`), [
    "Class 1-A-sub-eng",
    "Class 1-B-sub-eng",
    "Class 2-A-sub-eng",
  ]);
  assert.deepEqual(JSON.parse(localValues.get("ps_demo_teachers_v1")), legacyTeachers);
  assert.deepEqual(JSON.parse(localValues.get("ps_subject_teacher_allocations_v1")), legacyAllocations);
  assert.equal(JSON.parse(sessionValues.get("app-auth-session")).role, "ADMIN");
  assert.deepEqual(JSON.parse(sessionValues.get(identityService.TEACHER_DEMO_SESSION_KEY)), {
    version: 1,
    teacherId: "tch-001",
    schoolId: "default-school",
    branchId: "main-campus",
    academicYearId: "ay-2026-27",
  });
});

test("a persisted valid demo identity survives resolver refresh", () => {
  const refreshed = identityService.getDevelopmentTeacherContext();
  assert.equal(refreshed?.teacherId, "tch-001");
  assert.equal(refreshed?.displayName, "Priya Shah");
});

test("a fresh development demo session initializes the expected linked teacher", () => {
  sessionValues.delete(identityService.TEACHER_DEMO_SESSION_KEY);
  const context = identityService.getDevelopmentTeacherContext();
  assert.equal(context?.teacherId, "tch-001");
  assert.equal(context?.employeeRecordId, "stf-109");
  assert.equal(context?.employeeId, "EMP-2026-009");
  assert.equal(context?.schoolId, "default-school");
  assert.equal(context?.branchId, "main-campus");
  assert.equal(context?.academicYearId, "ay-2026-27");
});

test("direct development dashboard route initializes the portal identity flow", () => {
  const pathname = "/teacher-portal/dashboard";
  assert.equal(isDevelopmentTeacherPortalPath(pathname, true), true);
  const teacher = portalSession.resolveTeacherPortalIdentity({
    pathname,
    isDevelopment: true,
    demoMode: true,
    teacherIdentity: null,
    scope: identityService.DEFAULT_TEACHER_SCOPE,
  });
  assert.equal(teacher?.teacherId, "tch-001");
  assert.equal(teacher?.employeeRecordId, "stf-109");
  assert.equal(teacher?.employeeId, "EMP-2026-009");
  assert.equal(portalSession.resolveTeacherPortalIdentity({
    pathname,
    isDevelopment: false,
    demoMode: true,
    teacherIdentity: null,
    scope: identityService.DEFAULT_TEACHER_SCOPE,
  }), null);
});

test("resolved demo context exposes only Priya's connected assignments", () => {
  const context = identityService.getDevelopmentTeacherContext();
  const access = accessService.getTeacherAccessContext(context.teacherId, context);
  assert.equal(access.operationalAllowed, true);
  assert.deepEqual(access.allocations.map(({ className, sectionName, subjectId }) => `${className}-${sectionName}-${subjectId}`), [
    "Class 1-A-sub-eng",
    "Class 1-B-sub-eng",
    "Class 2-A-sub-eng",
  ]);
  const assignments = accessService.getAccessibleAssignments(access);
  assert.equal(assignments.length, 2);
  assert.ok(assignments.every((assignment) => assignment.teacherId === context.teacherId && assignment.subjectId === "sub-eng"));
});

test("unknown authenticated teacher IDs remain denied and never fall back to the demo teacher", () => {
  const identity = identityService.getTeacherIdentityContext("unknown-authenticated-teacher", identityService.DEFAULT_TEACHER_SCOPE);
  const access = accessService.getTeacherAccessContext("unknown-authenticated-teacher", identityService.DEFAULT_TEACHER_SCOPE);
  assert.equal(identity, null);
  assert.equal(access.operationalAllowed, false);
  assert.equal(access.teacherId, "unknown-authenticated-teacher");
});
