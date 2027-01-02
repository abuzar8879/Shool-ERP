import test from "node:test";
import assert from "node:assert/strict";

const localValues = new Map();
globalThis.localStorage = {
  getItem: (key) => localValues.get(key) ?? null,
  setItem: (key, value) => localValues.set(key, String(value)),
  removeItem: (key) => localValues.delete(key),
};

const scope = {
  schoolId: "default-school",
  branchId: "main-campus",
  academicYearId: "ay-2026-27",
};

const ctStore = await import("./classTeacherStore.js");
const access = await import("./teacherAccessService.js");

test("demo mappings seed Class 1-A Priya, Class 1-B Rakesh, Class 2-A Meena", () => {
  assert.equal(ctStore.getClassTeacherMapping(scope, "Class 1", "A")?.teacherId, "tch-001");
  assert.equal(ctStore.getClassTeacherMapping(scope, "Class 1", "B")?.teacherId, "tch-002");
  assert.equal(ctStore.getClassTeacherMapping(scope, "Class 2", "A")?.teacherId, "tch-003");
  assert.equal(ctStore.getClassTeacherMapping(scope, "Class 2", "B"), null);

  // Branch & year isolation
  assert.equal(ctStore.getClassTeacherMapping({ ...scope, branchId: "north-campus" }, "Class 1", "A"), null);
  assert.equal(ctStore.getClassTeacherMapping({ ...scope, academicYearId: "ay-2025-26" }, "Class 1", "A"), null);
});

test("inactive teachers are excluded and rejected from class teacher assignment", () => {
  const eligible = ctStore.getEligibleClassTeachers(scope);
  assert.ok(!eligible.some((t) => t.id === "tch-008"));
  assert.throws(() => ctStore.assignClassTeacher({ scope, className: "Class 2", sectionName: "B", teacherId: "tch-008" }));
});

test("reassigning and removing class teacher immediately updates daily attendance permissions", () => {
  // Priya initially Class Teacher of Class 1-A only
  let priya = access.getTeacherAccessContext("tch-001", scope);
  let rakesh = access.getTeacherAccessContext("tch-002", scope);
  assert.equal(access.canMarkDailyAttendance(priya, "Class 1", "A"), true);
  assert.equal(access.canMarkDailyAttendance(priya, "Class 1", "B"), false);
  assert.equal(access.canMarkDailyAttendance(rakesh, "Class 1", "A"), false);

  // Reassign Class 1-A from Priya to Rakesh
  ctStore.assignClassTeacher({ scope, className: "Class 1", sectionName: "A", teacherId: "tch-002" });
  priya = access.getTeacherAccessContext("tch-001", scope);
  rakesh = access.getTeacherAccessContext("tch-002", scope);
  assert.equal(access.canMarkDailyAttendance(priya, "Class 1", "A"), false);
  assert.equal(access.canMarkDailyAttendance(rakesh, "Class 1", "A"), true);

  // Subject allocation remains untouched for Priya
  assert.ok(access.canAccessSubject(priya, "Class 1", "A", "sub-eng"));

  // Remove Class 1-A and verify history + persistence
  assert.equal(ctStore.removeClassTeacher({ scope, className: "Class 1", sectionName: "A" }), true);
  assert.equal(ctStore.getClassTeacherMapping(scope, "Class 1", "A"), null);
  const persisted = JSON.parse(localValues.get(ctStore.CLASS_TEACHER_STORAGE_KEY));
  assert.equal(persisted.seeded, true);
  assert.ok(persisted.records.some((r) => r.className === "Class 1" && r.sectionName === "A" && r.status === "Removed"));
  assert.ok(persisted.records.some((r) => r.className === "Class 1" && r.sectionName === "A" && r.status === "Reassigned"));
});
