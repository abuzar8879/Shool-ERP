import test from "node:test";
import assert from "node:assert/strict";

const scope = {
  schoolId: "default-school",
  branchId: "main-campus",
  academicYearId: "ay-2026-27",
};

// Model pre-existing browser records before importing stores. The service must
// read the assigned substitution only and must not mutate any stored records.
const storedValues = new Map([
  ["ps_substitutions_v1", JSON.stringify({ records: [
    { id: "sub-mine", schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, date: "2027-01-05", className: "Class 2", sectionName: "A", periodId: "P4", subjectId: "sub-sst", originalTeacherId: "tch-007", substituteTeacherId: "tch-001", status: "Assigned" },
    { id: "sub-other-teacher", schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, date: "2027-01-05", className: "Class 2", sectionName: "A", periodId: "P4", subjectId: "sub-sst", originalTeacherId: "tch-007", substituteTeacherId: "tch-002", status: "Assigned" },
    { id: "sub-other-branch", schoolId: scope.schoolId, branchId: "north-campus", academicYearId: scope.academicYearId, date: "2027-01-05", className: "Class 2", sectionName: "A", periodId: "P4", subjectId: "sub-sst", originalTeacherId: "tch-007", substituteTeacherId: "tch-001", status: "Assigned" },
  ] })],
  ["ps_circulars_v1", JSON.stringify({ circulars: [
    { id: "circular-mine", schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, recipientType: "Teachers", audienceScope: "Selected Sections", sectionKeys: ["Class 1::A"] },
    { id: "circular-other-section", schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, recipientType: "Teachers", audienceScope: "Selected Sections", sectionKeys: ["Class 3::A"] },
  ] })],
  ["ps_notice_board_v1", JSON.stringify({ notices: [
    { id: "notice-mine", schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, audience: "Teachers Only", recipientType: "All Applicable Recipients", audienceScope: "Selected Sections", sectionKeys: ["Class 1::B"] },
    { id: "notice-other-branch", schoolId: scope.schoolId, branchId: "north-campus", academicYearId: scope.academicYearId, audience: "Teachers Only", recipientType: "All Applicable Recipients" },
  ] })],
  ["ps_communication_v1", JSON.stringify({ notifications: [
    { id: "notification-mine", schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, subject: "For Priya", status: "Sent", channels: ["IN_APP"], deliveryRecords: [{ kind: "TEACHER", baseId: "tch-001", channel: "IN_APP" }] },
    { id: "notification-other-teacher", schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, subject: "For Rakesh", status: "Sent", channels: ["IN_APP"], deliveryRecords: [{ kind: "TEACHER", baseId: "tch-002", channel: "IN_APP" }] },
  ] })],
  ["ps_student_attendance_v1", JSON.stringify({ daily: { preserved: true }, periodWise: {}, leaves: [] })],
]);
globalThis.localStorage = {
  getItem: (key) => storedValues.has(key) ? storedValues.get(key) : null,
  setItem: (key, value) => storedValues.set(key, String(value)),
  removeItem: (key) => storedValues.delete(key),
};

const access = await import("./teacherAccessService.js");
const storageBeforeQueries = new Map(storedValues);

test("teacher allocation scope preserves exact class-section-subject combinations", () => {
  const priya = access.getTeacherAccessContext("tch-001", scope);
  const rakesh = access.getTeacherAccessContext("tch-002", scope);
  const sunita = access.getTeacherAccessContext("tch-004", scope);
  const vikram = access.getTeacherAccessContext("tch-006", scope);

  assert.deepEqual(access.getAccessibleSections(priya, "Class 1").sort(), ["A", "B"]);
  assert.deepEqual(access.getAccessibleSections(priya, "Class 2"), ["A"]);
  assert.ok(access.canAccessSubject(priya, "Class 1", "A", "sub-eng"));
  assert.ok(!access.canAccessSubject(priya, "Class 1", "A", "sub-math"));
  assert.ok(access.canAccessSubject(rakesh, "Class 1", "A", "sub-math"));
  assert.ok(!access.canAccessSubject(rakesh, "Class 1", "A", "sub-eng"));
  assert.deepEqual(access.getAccessibleSections(sunita, "Class 1").sort(), ["A", "B"]);
  assert.deepEqual(access.getAccessibleSections(sunita, "Class 2"), []);
  assert.deepEqual(access.getAccessibleSections(vikram, "Class 1"), ["A"]);
  assert.ok(!access.canAccessClass(vikram, "Class 1", "B"));
});

test("unassigned, inactive, unknown and unscoped identities are denied safely", () => {
  const anjali = access.getTeacherAccessContext("tch-005", scope);
  const amit = access.getTeacherAccessContext("tch-008", scope);
  const unknown = access.getTeacherAccessContext("unknown-teacher", scope);
  const missingScope = access.getTeacherAccessContext("tch-001", {});

  assert.equal(anjali.operationalAllowed, true);
  assert.deepEqual(access.getAccessibleStudents(anjali), []);
  assert.deepEqual(access.getAccessiblePeriods(anjali), []);
  assert.ok(access.canAccessEmployeeRecord(anjali, anjali.employeeRecordId));
  assert.equal(access.getAccessibleEmployeeRecord(anjali)?.name, "Anjali Patil");
  assert.equal(amit.operationalAllowed, false);
  assert.deepEqual(access.getAccessibleStudents(amit), []);
  assert.equal(unknown.operationalAllowed, false);
  assert.equal(missingScope.operationalAllowed, false);
  assert.deepEqual(access.getAccessibleStudents(missingScope), []);
});

test("scope and teacher identity isolate students and employee records", () => {
  const priya = access.getTeacherAccessContext("tch-001", scope);
  const otherBranch = access.getTeacherAccessContext("tch-001", { ...scope, branchId: "north-campus" });
  const otherSchool = access.getTeacherAccessContext("tch-001", { ...scope, schoolId: "other-school" });
  const otherYear = access.getTeacherAccessContext("tch-001", { ...scope, academicYearId: "ay-2027-28" });
  const student = access.getAccessibleStudents(priya)[0];

  assert.ok(student && access.canAccessStudent(priya, student));
  assert.ok(!access.canAccessStudent(priya, { ...student, branchId: "north-campus" }));
  assert.ok(!access.canAccessStudent(priya, { ...student, academicYearId: "ay-2027-28" }));
  assert.equal(otherBranch.operationalAllowed, false);
  assert.equal(otherSchool.operationalAllowed, false);
  assert.deepEqual(access.getAccessibleStudents(otherYear), []);
  assert.deepEqual(access.getAccessiblePeriods(otherYear), []);
  assert.ok(!access.canAccessEmployeeRecord(priya, "stf-110"));
});

test("period attendance requires the exact scheduled subject and weekday", () => {
  const priya = access.getTeacherAccessContext("tch-001", scope);
  assert.ok(access.canMarkPeriodAttendance(priya, {
    date: "2027-01-05", className: "Class 1", sectionName: "A", subjectId: "sub-eng", periodId: "P2",
  }));
  assert.ok(!access.canMarkPeriodAttendance(priya, {
    date: "2027-01-05", className: "Class 1", sectionName: "A", subjectId: "sub-math", periodId: "P2",
  }));
  assert.ok(!access.canMarkPeriodAttendance(priya, {
    date: "2027-01-07", className: "Class 1", sectionName: "A", subjectId: "sub-eng", periodId: "P2",
  }));
  assert.equal(access.canMarkDailyAttendance(priya, "Class 1", "A"), true);
  assert.equal(access.canMarkDailyAttendance(priya, "Class 1", "B"), false);
  assert.equal(access.canMarkDailyAttendance(priya, "Class 2", "A"), false);
});

test("substitution duties are limited to this teacher, branch, date and period", () => {
  const priya = access.getTeacherAccessContext("tch-001", scope);
  assert.deepEqual(access.getTeacherSubstitutionDuties(priya, { date: "2027-01-05" }).map((duty) => duty.id), ["sub-mine"]);
  assert.ok(access.canMarkPeriodAttendance(priya, {
    date: "2027-01-05", className: "Class 2", sectionName: "A", subjectId: "sub-sst", periodId: "P4",
  }));
  assert.ok(!access.canMarkPeriodAttendance(priya, {
    date: "2027-01-05", className: "Class 2", sectionName: "A", subjectId: "sub-math", periodId: "P4",
  }));
});

test("personal HR and helpdesk helpers require linked employee or teacher IDs", () => {
  const anjali = access.getTeacherAccessContext("tch-005", scope);
  const rows = [
    { id: "own", employeeId: anjali.employeeRecordId },
    { id: "other", employeeId: "stf-109" },
  ];
  assert.deepEqual(access.filterPersonalHrRecords(anjali, rows).map((row) => row.id), ["own"]);
  assert.deepEqual(access.getOwnHelpdeskTickets(anjali, [
    { id: "own-ticket", requesterEmployeeId: anjali.employeeRecordId },
    { id: "name-only", requester: "Anjali Patil" },
  ]).map((row) => row.id), ["own-ticket"]);
  assert.deepEqual(access.getAssignedHelpdeskTickets(anjali, [
    { id: "assigned", assignedTeacherId: anjali.teacherId },
    { id: "name-only", assignedTo: "Anjali Patil" },
  ]).map((row) => row.id), ["assigned"]);
});

test("communications filters require explicit teacher audience or delivery identity", () => {
  const priya = access.getTeacherAccessContext("tch-001", scope);
  assert.deepEqual(access.getTeacherNotifications(priya).map((row) => row.id), ["notification-mine"]);
  assert.deepEqual(access.getOwnCommunicationHistory(priya).map((row) => row.id), ["notification-mine"]);
  assert.deepEqual(access.getApplicableCirculars(priya).map((row) => row.id), ["circular-mine"]);
  assert.deepEqual(access.getApplicableNotices(priya).map((row) => row.id), ["notice-mine"]);
});

test("access checks do not rewrite attendance or substitution localStorage", () => {
  for (const [key, value] of storageBeforeQueries) assert.equal(storedValues.get(key), value);
});
