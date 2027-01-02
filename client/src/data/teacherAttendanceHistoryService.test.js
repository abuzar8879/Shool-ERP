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

const { getTeacherAccessContext } = await import("./teacherAccessService.js");
const { getTeacherDirectoryStudents } = await import("./teacherStudentDirectoryService.js");
const { saveDailyAttendance, savePeriodAttendance, ATTENDANCE_STATUS } = await import("./studentAttendanceStore.js");
const {
  getTeacherDailyHistory,
  getTeacherPeriodHistory,
  getTeacherStudentHistory,
  summarizeAttendanceSessions,
} = await import("./teacherAttendanceHistoryService.js");

saveDailyAttendance({ ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-28" }, { "sis-stu-001": ATTENDANCE_STATUS.PRESENT }, { markedBy: "Priya Shah" });
saveDailyAttendance({ ...scope, classId: "Class 1", sectionId: "B", date: "2026-12-28" }, { "sis-stu-002": ATTENDANCE_STATUS.ABSENT }, { markedBy: "Rakesh Kulkarni" });
savePeriodAttendance({ ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-28", periodId: "P1" }, { "sis-stu-001": ATTENDANCE_STATUS.LATE }, { subjectId: "sub-eng", subjectName: "English", teacherId: "tch-001", teacherName: "Priya Shah", markedBy: "Priya Shah" });
savePeriodAttendance({ ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-28", periodId: "P2" }, { "sis-stu-001": ATTENDANCE_STATUS.ABSENT }, { subjectId: "sub-math", subjectName: "Mathematics", teacherId: "tch-002", teacherName: "Rakesh Kulkarni", markedBy: "Rakesh Kulkarni" });

test("daily history is strictly restricted to explicit class teacher sections", () => {
  const priya = getTeacherAccessContext("tch-001", scope);
  const vikram = getTeacherAccessContext("tch-006", scope);
  const priyaDaily = getTeacherDailyHistory(priya, {});
  assert.equal(priyaDaily.length, 1);
  assert.equal(priyaDaily[0].className, "Class 1");
  assert.equal(priyaDaily[0].sectionName, "A");
  assert.equal(getTeacherDailyHistory(vikram, {}).length, 0);
});

test("period history isolates teachers and subjects without mixing daily records", () => {
  const priya = getTeacherAccessContext("tch-001", scope);
  const rakesh = getTeacherAccessContext("tch-002", scope);
  const priyaPeriod = getTeacherPeriodHistory(priya, {});
  const rakeshPeriod = getTeacherPeriodHistory(rakesh, {});
  assert.equal(priyaPeriod.length, 1);
  assert.equal(priyaPeriod[0].subjectId, "sub-eng");
  assert.equal(rakeshPeriod.length, 1);
  assert.equal(rakeshPeriod[0].subjectId, "sub-math");

  const emptySummary = summarizeAttendanceSessions([]);
  assert.equal(emptySummary.percentage, null);
});

test("student-wise history respects attendance type permissions", () => {
  const priya = getTeacherAccessContext("tch-001", scope);
  const aarav = getTeacherDirectoryStudents(priya).find((s) => s.id === "sis-stu-001");
  const dailyHist = getTeacherStudentHistory(priya, aarav, { attendanceType: "DAILY" });
  const periodHist = getTeacherStudentHistory(priya, aarav, { attendanceType: "PERIOD" });
  assert.equal(dailyHist.records.length, 1);
  assert.equal(dailyHist.records[0].status, "Present");
  assert.equal(periodHist.records.length, 1);
  assert.equal(periodHist.records[0].status, "Late");
});
