import test from "node:test";
import assert from "node:assert/strict";
import { buildPersonalWeeklyTimetable, getMondayIso, getWeekDates } from "./teacherMyTimetableService.js";

function makeDeps({
  regularByTeacher = {},
  subsByDate = {},
  holidaysByDate = {},
  attendanceByKey = {},
  subjects = {},
  teachers = {},
  students = [],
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
    getTeacherTimetable: (tid) => regularByTeacher[tid] || [],
    getSubstitutionsForDate: (date) => subsByDate[date] || [],
    getHolidayDetails: (date) => holidaysByDate[date] || { isHoliday: false },
    getPeriodAttendance: ({ classId, sectionId, date, periodId }) =>
      attendanceByKey[`${date}::${classId}::${sectionId}::${periodId}`] || null,
    getSubjectById: (id) => subjects[id] || { id, name: id },
    getTeacherById: (id) => teachers[id] || { id, name: id },
    getEnrolledStudents: () => students,
  };
}

test("getMondayIso and getWeekDates align dates to Monday-based week", () => {
  assert.equal(getMondayIso("2027-01-06"), "2027-01-04");
  const dates = getWeekDates("2027-01-06", ["Monday", "Tuesday", "Wednesday"]);
  assert.deepEqual(
    dates.map((d) => d.iso),
    ["2027-01-04", "2027-01-05", "2027-01-06"]
  );
});

test("buildPersonalWeeklyTimetable merges regular, substitution duty, reassigned, break, and free slots", () => {
  const deps = makeDeps({
    regularByTeacher: {
      "tch-001": [
        { id: "l1", day: "Monday", periodId: "P1", subjectId: "sub-eng", className: "Class 1", sectionName: "A", startTime: "08:00", endTime: "08:45" },
        { id: "l2", day: "Monday", periodId: "P2", subjectId: "sub-eng", className: "Class 2", sectionName: "A", startTime: "09:00", endTime: "09:45" },
      ],
      "tch-002": [
        { id: "l3", day: "Tuesday", periodId: "P1", subjectId: "sub-math", className: "Class 1", sectionName: "A", startTime: "08:00", endTime: "08:45" },
      ],
    },
    subsByDate: {
      "2027-01-04": [
        {
          id: "sub-out-1",
          date: "2027-01-04",
          periodId: "P2",
          className: "Class 2",
          sectionName: "A",
          subjectId: "sub-eng",
          originalTeacherId: "tch-001",
          substituteTeacherId: "tch-003",
          reason: "Official Duty",
          startTime: "09:00",
          endTime: "09:45",
        },
      ],
      "2027-01-05": [
        {
          id: "sub-in-1",
          date: "2027-01-05",
          periodId: "P1",
          className: "Class 1",
          sectionName: "A",
          subjectId: "sub-math",
          originalTeacherId: "tch-002",
          substituteTeacherId: "tch-001",
          reason: "Sick Leave",
          startTime: "08:00",
          endTime: "08:45",
        },
      ],
    },
    attendanceByKey: {
      "2027-01-04::Class 1::A::P1": { records: { s1: "PRESENT", s2: "ABSENT" } },
    },
    subjects: {
      "sub-eng": { id: "sub-eng", name: "English", code: "ENG" },
      "sub-math": { id: "sub-math", name: "Mathematics", code: "MAT" },
    },
    teachers: {
      "tch-001": { id: "tch-001", name: "Priya Shah" },
      "tch-002": { id: "tch-002", name: "Rahul Verma" },
      "tch-003": { id: "tch-003", name: "Anita Rao" },
    },
    students: [
      { id: "s1", status: "Active", branchId: "main-campus", academicYearId: "ay-2026-27", className: "Class 1", section: "A" },
      { id: "s2", status: "Active", branchId: "main-campus", academicYearId: "ay-2026-27", className: "Class 1", section: "A" },
    ],
  });

  const res = buildPersonalWeeklyTimetable({
    teacherId: "tch-001",
    scope: { schoolId: "default-school", branchId: "main-campus", academicYearId: "ay-2026-27" },
    weekStartIso: "2027-01-04",
    todayIso: "2027-01-04",
    nowMins: 8 * 60 + 15, // Ongoing during P1
    deps,
  });

  // Summary: Mon P1 Regular (1) + Tue P1 Sub Duty (1) = 2 weekly lectures; Mon P2 is reassigned out; Tue P2 is free
  assert.equal(res.summary.weeklyLectures, 2);
  assert.equal(res.summary.substitutionDuties, 1);
  assert.equal(res.summary.freePeriods, 1);
  assert.equal(res.summary.todayLectures, 1);

  const monP1 = res.rows[0].cells[0];
  assert.equal(monP1.state, "REGULAR");
  assert.equal(monP1.entries[0].isOngoing, true);
  assert.equal(monP1.entries[0].attendanceStatus, "Marked");
  assert.equal(monP1.entries[0].attendance.present, 1);
  assert.equal(monP1.entries[0].studentCount, 2);

  assert.equal(res.rows[1].isBreak, true);

  const monP2 = res.rows[2].cells[0];
  assert.equal(monP2.state, "REASSIGNED");
  assert.equal(monP2.entries[0].substituteTeacherName, "Anita Rao");

  const tueP1 = res.rows[0].cells[1];
  assert.equal(tueP1.state, "SUBSTITUTION");
  assert.equal(tueP1.entries[0].originalTeacherName, "Rahul Verma");

  const tueP2 = res.rows[2].cells[1];
  assert.equal(tueP2.state, "FREE");
});

test("buildPersonalWeeklyTimetable respects holidays and isolates other teachers", () => {
  const deps = makeDeps({
    regularByTeacher: {
      "tch-001": [
        { id: "l1", day: "Monday", periodId: "P1", subjectId: "sub-eng", className: "Class 1", sectionName: "A", startTime: "08:00", endTime: "08:45" },
      ],
      "tch-002": [
        { id: "l2", day: "Tuesday", periodId: "P1", subjectId: "sub-math", className: "Class 2", sectionName: "A", startTime: "08:00", endTime: "08:45" },
      ],
    },
    holidaysByDate: {
      "2027-01-04": { isHoliday: true, label: "Republic Day" },
    },
  });

  const res = buildPersonalWeeklyTimetable({
    teacherId: "tch-001",
    scope: { branchId: "main-campus", academicYearId: "ay-2026-27" },
    weekStartIso: "2027-01-04",
    todayIso: "2027-01-04",
    deps,
  });

  assert.equal(res.rows[0].cells[0].state, "HOLIDAY");
  assert.equal(res.rows[0].cells[0].holidayLabel, "Republic Day");
  assert.equal(res.summary.weeklyLectures, 0);
  assert.equal(res.summary.todayLectures, 0);
  assert.equal(res.summary.freePeriods, 2);
});
