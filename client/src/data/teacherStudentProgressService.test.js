import test from "node:test";
import assert from "node:assert/strict";

const localValues = new Map();
globalThis.localStorage = {
  getItem: (key) => localValues.get(key) ?? null,
  setItem: (key, value) => localValues.set(key, String(value)),
  removeItem: (key) => localValues.delete(key),
};

const { getTeacherAccessContext } = await import("./teacherAccessService.js");
const { getTeacherDirectoryStudents } = await import("./teacherStudentDirectoryService.js");
const {
  computeStudentProgressMetrics,
  computeClassProgressSummary,
  computeProgressTrends,
} = await import("./teacherStudentProgressService.js");

const scope = {
  schoolId: "default-school",
  branchId: "main-campus",
  academicYearId: "ay-2026-27",
};

test("progress metrics scope strictly to teacher's authorized subject", () => {
  const priya = getTeacherAccessContext("tch-001", scope);
  const rakesh = getTeacherAccessContext("tch-002", scope);
  const priyaStudents = getTeacherDirectoryStudents(priya);
  const aarav = priyaStudents.find((s) => s.className === "Class 1" && s.section === "A");
  assert.ok(aarav);

  const priyaMetrics = computeStudentProgressMetrics(priya, aarav, { subjectId: "sub-eng" });
  const rakeshMetrics = computeStudentProgressMetrics(rakesh, aarav, { subjectId: "sub-math" });

  // Starter demo has English assignment for Class 1-A/B owned by tch-001
  assert.equal(priyaMetrics.assignments.total, 1);
  assert.equal(priyaMetrics.assignments.submitted, 1);
  assert.equal(priyaMetrics.assignments.completionPercent, 100);

  // Rakesh must NOT see Priya's English assignment
  assert.equal(rakeshMetrics.assignments.total, 0);
  assert.equal(rakeshMetrics.assignments.completionPercent, null);
});

test("class summary returns null for missing metrics instead of fake zeros", () => {
  const summary = computeClassProgressSummary([
    {
      attendance: { percentage: null },
      assignments: { completionPercent: 100 },
      quizzes: { averagePercent: null },
      learning: { completionPercent: null },
    },
    {
      attendance: { percentage: null },
      assignments: { completionPercent: 50 },
      quizzes: { averagePercent: null },
      learning: { completionPercent: null },
    },
  ]);
  assert.equal(summary.totalStudents, 2);
  assert.equal(summary.avgAttendance, null);
  assert.equal(summary.avgAssignmentCompletion, 75);
  assert.equal(summary.avgQuizScore, null);
  assert.equal(summary.avgLearningProgress, null);
  assert.deepEqual(computeProgressTrends([]), []);
});

test("unassigned and inactive teachers receive zero progress records", () => {
  const anjali = getTeacherAccessContext("tch-005", scope);
  const amit = getTeacherAccessContext("tch-008", scope);
  assert.equal(getTeacherDirectoryStudents(anjali).length, 0);
  assert.equal(getTeacherDirectoryStudents(amit).length, 0);
});
