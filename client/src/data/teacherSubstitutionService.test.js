import test from "node:test";
import assert from "node:assert/strict";
import { buildTeacherSubstitutionsView } from "./teacherSubstitutionService.js";

function makeDeps({
  subs = [],
  holidays = {},
  attendanceByKey = {},
  subjects = {},
  teachers = {},
  students = [],
  canMarkAttendanceFn = () => true,
} = {}) {
  return {
    getSubstitutions: () => subs,
    getHolidayDetails: (date) => holidays[date] || { isHoliday: false },
    getPeriodAttendance: ({ classId, sectionId, date, periodId }) =>
      attendanceByKey[`${date}::${classId}::${sectionId}::${periodId}`] || null,
    getEnrolledStudents: () => students,
    getSubjectById: (id) => subjects[id] || { id, name: id },
    getTeacherById: (id) => teachers[id] || { id, name: id, initials: "T" },
    canMarkPeriodAttendance: canMarkAttendanceFn,
  };
}

test("buildTeacherSubstitutionsView separates assigned, reassigned, history, cancelled, and hides private reason", () => {
  const subs = [
    {
      id: "sub-today",
      date: "2027-01-05",
      periodId: "P1",
      startTime: "08:00",
      endTime: "08:45",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-comp",
      originalTeacherId: "tch-006",
      substituteTeacherId: "tch-001",
      reason: "Medical Emergency",
      status: "Assigned",
      history: [{ action: "Assigned", by: "Admin", at: "2027-01-04T09:00:00Z" }],
    },
    {
      id: "sub-upcoming",
      date: "2027-01-07",
      periodId: "P3",
      startTime: "09:45",
      endTime: "10:30",
      className: "Class 2",
      sectionName: "A",
      subjectId: "sub-sci",
      originalTeacherId: "tch-003",
      substituteTeacherId: "tch-001",
      reason: "Sick Leave",
      status: "Assigned",
    },
    {
      id: "sub-past",
      date: "2026-12-28",
      periodId: "P2",
      startTime: "08:45",
      endTime: "09:30",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-math",
      originalTeacherId: "tch-002",
      substituteTeacherId: "tch-001",
      status: "Assigned",
    },
    {
      id: "sub-reassigned",
      date: "2027-01-06",
      periodId: "P1",
      startTime: "08:00",
      endTime: "08:45",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-eng",
      originalTeacherId: "tch-001",
      substituteTeacherId: "tch-004",
      reason: "Confidential HR Reason",
      status: "Assigned",
    },
    {
      id: "sub-cancelled",
      date: "2027-01-08",
      periodId: "P4",
      startTime: "10:30",
      endTime: "11:15",
      className: "Class 1",
      sectionName: "A",
      subjectId: "sub-hin",
      originalTeacherId: "tch-004",
      substituteTeacherId: "tch-001",
      status: "Cancelled",
    },
    {
      id: "sub-unrelated",
      date: "2027-01-05",
      periodId: "P5",
      startTime: "11:45",
      endTime: "12:30",
      className: "Class 2",
      sectionName: "A",
      subjectId: "sub-sst",
      originalTeacherId: "tch-007",
      substituteTeacherId: "tch-002",
      status: "Assigned",
    },
  ];

  const context = { operationalAllowed: true, teacherId: "tch-001" };
  const res = buildTeacherSubstitutionsView({
    context,
    scope: { branchId: "main-campus", academicYearId: "ay-2026-27" },
    todayIso: "2027-01-05",
    nowMins: 8 * 60 + 15,
    deps: makeDeps({
      subs,
      attendanceByKey: {
        "2026-12-28::Class 1::A::P2": { records: { s1: "PRESENT" } },
      },
      students: [{ id: "s1", status: "Active", className: "Class 1", section: "A", branchId: "main-campus", academicYearId: "ay-2026-27" }],
    }),
  });

  // Unrelated duty MUST be excluded
  assert.equal(res.history.length, 5);
  assert.equal(res.history.some((r) => r.id === "sub-unrelated"), false);

  // Summary counts exclude cancelled & reassigned-from-me from assigned counts
  assert.equal(res.summary.todayDuties, 1);
  assert.equal(res.summary.upcomingDuties, 1);
  assert.equal(res.summary.reassignedLectures, 1);
  assert.equal(res.summary.pastDuties, 1);

  // Assigned to me sorted today-first
  assert.equal(res.assignedToMe[0].id, "sub-today");
  assert.equal(res.assignedToMe[0].dutyStatus, "Ongoing");
  assert.equal(res.assignedToMe[0].reason, undefined);

  // Reassigned lecture does NOT expose attendance access
  assert.equal(res.reassignedFromMe[0].id, "sub-reassigned");
  assert.equal(res.reassignedFromMe[0].canViewAttendance, false);
  assert.equal(res.reassignedFromMe[0].attendanceStatus, "Locked");

  // Cancelled preserved in history without attendance access
  const cancelled = res.history.find((r) => r.id === "sub-cancelled");
  assert.equal(cancelled.dutyStatus, "Cancelled");
  assert.equal(cancelled.canViewAttendance, false);
});

test("inactive teacher receives empty substitution view", () => {
  const res = buildTeacherSubstitutionsView({
    context: { operationalAllowed: false, teacherId: "tch-008" },
    scope: {},
    deps: makeDeps({ subs: [{ id: "x", substituteTeacherId: "tch-008", status: "Assigned", date: "2027-01-05" }] }),
  });
  assert.equal(res.history.length, 0);
  assert.equal(res.summary.todayDuties, 0);
});
