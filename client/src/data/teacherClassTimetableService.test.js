import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAuthorizedClassTimetable,
  canViewFullClassTimetable,
} from "./teacherClassTimetableService.js";

function makeDeps({
  timetablesByDate = {},
  subsBySlot = {},
  holidaysByDate = {},
  attendanceByKey = {},
  classTeacher = null,
  subjects = {},
  teachers = {},
  students = [],
  canMarkAttendanceFn = () => false,
} = {}) {
  return {
    getPeriodSettings: () => ({
      workingDays: ["Monday", "Tuesday"],
      periods: [
        { id: "P1", name: "P1", type: "Lecture", startTime: "08:00", endTime: "08:45", duration: 45 },
        { id: "B1", name: "Recess", type: "Short Break", startTime: "08:45", endTime: "09:00", duration: 15 },
        { id: "P2", name: "P2", type: "Lecture", startTime: "09:00", endTime: "09:45", duration: 45 },
      ],
    }),
    getTimetableByDate: ({ dateIso }) => timetablesByDate[dateIso] || null,
    getSubstitutionForSlot: ({ date, periodId }) => subsBySlot[`${date}::${periodId}`] || null,
    getHolidayDetails: (date) => holidaysByDate[date] || { isHoliday: false },
    getClassTeacherMapping: () => classTeacher,
    getSubjectById: (id) => subjects[id] || { id, name: id },
    getTeacherById: (id) => teachers[id] || { id, name: id },
    getPeriodAttendance: ({ classId, sectionId, date, periodId }) =>
      attendanceByKey[`${date}::${classId}::${sectionId}::${periodId}`] || null,
    getEnrolledStudents: () => students,
    canMarkPeriodAttendance: canMarkAttendanceFn,
  };
}

test("canViewFullClassTimetable grants full view only to explicit Class Teacher", () => {
  const ctContext = {
    operationalAllowed: true,
    teacherId: "tch-001",
    classTeacherResponsibilities: [{ className: "Class 1", sectionName: "A" }],
  };
  assert.equal(canViewFullClassTimetable(ctContext, "Class 1", "A"), true);
  assert.equal(canViewFullClassTimetable(ctContext, "Class 2", "A"), false);
});

test("Class Teacher sees full published timetable, substitutions, holidays, and scoped attendance only", () => {
  const tt = {
    id: "tt-v1",
    version: 1,
    effectiveFrom: "2026-04-01",
    status: "Published",
    entries: [
      { day: "Monday", periodId: "P1", subjectId: "sub-eng", teacherId: "tch-001" },
      { day: "Monday", periodId: "P2", subjectId: "sub-math", teacherId: "tch-002" },
    ],
  };

  const context = {
    operationalAllowed: true,
    teacherId: "tch-001",
    classTeacherResponsibilities: [{ className: "Class 1", sectionName: "A" }],
  };

  const deps = makeDeps({
    timetablesByDate: { "2027-01-04": tt, "2027-01-05": tt },
    subsBySlot: {
      "2027-01-04::P2": {
        id: "sub-1",
        substituteTeacherId: "tch-003",
        reason: "Casual Leave",
      },
    },
    holidaysByDate: {
      "2027-01-05": { isHoliday: true, label: "Winter Break" },
    },
    attendanceByKey: {
      "2027-01-04::Class 1::A::P1": { records: { s1: "PRESENT", s2: "ABSENT" } },
      "2027-01-04::Class 1::A::P2": { records: { s1: "PRESENT", s2: "PRESENT" } },
    },
    classTeacher: { teacherId: "tch-001", teacherName: "Priya Shah" },
    subjects: {
      "sub-eng": { id: "sub-eng", name: "English", code: "ENG" },
      "sub-math": { id: "sub-math", name: "Mathematics", code: "MAT" },
    },
    teachers: {
      "tch-001": { id: "tch-001", name: "Priya Shah" },
      "tch-002": { id: "tch-002", name: "Rakesh Kulkarni" },
      "tch-003": { id: "tch-003", name: "Anita Rao" },
    },
    students: [
      { id: "s1", status: "Active", className: "Class 1", section: "A", branchId: "main-campus", academicYearId: "ay-2026-27" },
      { id: "s2", status: "Active", className: "Class 1", section: "A", branchId: "main-campus", academicYearId: "ay-2026-27" },
    ],
    canMarkAttendanceFn: (_ctx, { subjectId }) => subjectId === "sub-eng",
  });

  const res = buildAuthorizedClassTimetable({
    context,
    scope: { branchId: "main-campus", academicYearId: "ay-2026-27" },
    className: "Class 1",
    sectionName: "A",
    weekStartIso: "2027-01-04",
    todayIso: "2027-01-04",
    nowMins: 8 * 60 + 20,
    deps,
  });

  assert.equal(res.fullViewAllowed, true);
  assert.equal(res.summary.weeklyLectures, 2);
  assert.equal(res.summary.uniqueSubjects, 2);
  assert.equal(res.summary.myLectures, 1);
  assert.equal(res.summary.substitutions, 1);

  const monP1 = res.rows[0].cells[0];
  assert.equal(monP1.state, "MY_LECTURE");
  assert.equal(monP1.entry.canViewAttendance, true);
  assert.equal(monP1.entry.attendance.present, 1);

  const monP2 = res.rows[2].cells[0];
  assert.equal(monP2.state, "SUBSTITUTION");
  assert.equal(monP2.entry.teacherName, "Anita Rao");
  assert.equal(monP2.entry.originalTeacherName, "Rakesh Kulkarni");
  assert.equal(monP2.entry.canViewAttendance, false);
  assert.equal(monP2.entry.attendance, null);

  assert.equal(res.rows[0].cells[1].state, "HOLIDAY");
});

test("Subject-only teacher sees own periods and Restricted (not Free) for other teachers' lectures", () => {
  const tt = {
    id: "tt-v1",
    version: 1,
    effectiveFrom: "2026-04-01",
    status: "Published",
    entries: [
      { day: "Monday", periodId: "P1", subjectId: "sub-eng", teacherId: "tch-001" },
      { day: "Monday", periodId: "P2", subjectId: "sub-math", teacherId: "tch-002" },
    ],
  };

  const context = {
    operationalAllowed: true,
    teacherId: "tch-001",
    classTeacherResponsibilities: [],
  };

  const res = buildAuthorizedClassTimetable({
    context,
    scope: { branchId: "main-campus", academicYearId: "ay-2026-27" },
    className: "Class 2",
    sectionName: "A",
    weekStartIso: "2027-01-04",
    todayIso: "2027-01-04",
    deps: makeDeps({ timetablesByDate: { "2027-01-04": tt, "2027-01-05": tt } }),
  });

  assert.equal(res.fullViewAllowed, false);
  assert.equal(res.hasRestrictedPeriods, true);
  assert.equal(res.rows[0].cells[0].state, "MY_LECTURE");
  assert.equal(res.rows[2].cells[0].state, "RESTRICTED");
  assert.equal(res.rows[2].cells[0].entry, null);
  assert.equal(res.summary.weeklyLectures, 1);
  assert.equal(res.summary.uniqueSubjects, 1);
});

test("Historical date resolves exact effective published timetable version", () => {
  const ttV1 = { id: "v1", version: 1, effectiveFrom: "2026-04-01", status: "Published", entries: [{ day: "Monday", periodId: "P1", subjectId: "sub-eng", teacherId: "tch-001" }] };
  const ttV2 = { id: "v2", version: 2, effectiveFrom: "2027-01-04", status: "Published", entries: [{ day: "Monday", periodId: "P1", subjectId: "sub-sci", teacherId: "tch-001" }] };

  const context = {
    operationalAllowed: true,
    teacherId: "tch-001",
    classTeacherResponsibilities: [{ className: "Class 1", sectionName: "A" }],
  };

  const deps = makeDeps({
    timetablesByDate: {
      "2026-12-28": ttV1,
      "2027-01-04": ttV2,
    },
    subjects: {
      "sub-eng": { id: "sub-eng", name: "English" },
      "sub-sci": { id: "sub-sci", name: "Science" },
    },
  });

  const decRes = buildAuthorizedClassTimetable({
    context,
    scope: {},
    className: "Class 1",
    sectionName: "A",
    weekStartIso: "2026-12-28",
    selectedDateIso: "2026-12-28",
    deps,
  });
  assert.equal(decRes.activeTimetable.version, 1);
  assert.equal(decRes.rows[0].cells[0].entry.subjectName, "English");

  const janRes = buildAuthorizedClassTimetable({
    context,
    scope: {},
    className: "Class 1",
    sectionName: "A",
    weekStartIso: "2027-01-04",
    selectedDateIso: "2027-01-04",
    deps,
  });
  assert.equal(janRes.activeTimetable.version, 2);
  assert.equal(janRes.rows[0].cells[0].entry.subjectName, "Science");
});
