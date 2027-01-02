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
const { saveDailyAttendance, getDailyAttendance, ATTENDANCE_STATUS } = await import("./studentAttendanceStore.js");
const corr = await import("./attendanceCorrectionStore.js");

saveDailyAttendance(
  { ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-28" },
  { "sis-stu-001": ATTENDANCE_STATUS.ABSENT },
  { markedBy: "Priya Shah" }
);

test("submitting correction keeps original attendance unchanged and blocks duplicates/same-status", () => {
  const priya = getTeacherAccessContext("tch-001", scope);
  const rakesh = getTeacherAccessContext("tch-002", scope);

  // Same status rejected
  assert.throws(() => corr.submitCorrectionRequest({
    context: priya,
    attendanceType: "DAILY",
    attendanceDate: "2026-12-28",
    className: "Class 1",
    sectionName: "A",
    studentId: "sis-stu-001",
    requestedStatus: ATTENDANCE_STATUS.ABSENT,
    reason: "Incorrect Attendance Marking",
    explanation: "Should fail because status is identical.",
  }));

  const created = corr.submitCorrectionRequest({
    context: priya,
    attendanceType: "DAILY",
    attendanceDate: "2026-12-28",
    className: "Class 1",
    sectionName: "A",
    studentId: "sis-stu-001",
    studentName: "Aarav Sharma",
    admissionNo: "ADM-001",
    rollNo: "01",
    requestedStatus: ATTENDANCE_STATUS.PRESENT,
    reason: "Incorrect Attendance Marking",
    explanation: "Student was present in class.",
  });
  assert.match(created.referenceNo, /^ACR-\d{4}-0001$/);
  assert.equal(created.status, "Pending");

  // Original attendance must remain ABSENT!
  const original = getDailyAttendance({ ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-28" });
  assert.equal(original.records["sis-stu-001"].status, "ABSENT");

  // Duplicate pending request blocked
  assert.throws(() => corr.submitCorrectionRequest({
    context: priya,
    attendanceType: "DAILY",
    attendanceDate: "2026-12-28",
    className: "Class 1",
    sectionName: "A",
    studentId: "sis-stu-001",
    requestedStatus: ATTENDANCE_STATUS.LATE,
    reason: "Student Arrived Late",
    explanation: "Duplicate pending should fail.",
  }));

  // Cross-teacher isolation
  assert.equal(corr.getTeacherCorrectionRequests(rakesh).length, 0);
  assert.throws(() => corr.withdrawCorrectionRequest(created.id, rakesh));

  // Withdraw preserves record and enables linked resubmission
  const withdrawn = corr.withdrawCorrectionRequest(created.id, priya);
  assert.equal(withdrawn.status, "Withdrawn");
  assert.ok(withdrawn.withdrawnAt);

  const resubmitted = corr.submitCorrectionRequest({
    context: priya,
    attendanceType: "DAILY",
    attendanceDate: "2026-12-28",
    className: "Class 1",
    sectionName: "A",
    studentId: "sis-stu-001",
    studentName: "Aarav Sharma",
    requestedStatus: ATTENDANCE_STATUS.LATE,
    reason: "Student Arrived Late",
    explanation: "Resubmitting with corrected reason.",
    previousRequestId: created.id,
  });
  assert.match(resubmitted.referenceNo, /^ACR-\d{4}-0002$/);
  assert.equal(resubmitted.previousRequestId, created.id);
});

test("admin approval updates original attendance, handles conflicts, rejection, withdrawal and permissions", async () => {
  const { savePeriodAttendance, getPeriodAttendance } = await import("./studentAttendanceStore.js");
  const priya = getTeacherAccessContext("tch-001", scope);
  const adminMeta = {
    reviewerId: "admin-1",
    reviewerName: "Principal Admin",
    reviewerRole: "SCHOOL_ADMIN",
    ...scope,
  };

  // Seed a period-wise session with 2 students
  savePeriodAttendance(
    { ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-29", periodId: "P1" },
    { "sis-stu-001": ATTENDANCE_STATUS.ABSENT, "sis-stu-002": ATTENDANCE_STATUS.PRESENT },
    { subjectId: "sub-eng", subjectName: "English", teacherId: "tch-001", teacherName: "Priya Shah", markedBy: "Priya Shah" }
  );

  // Submit period correction
  const pReq = corr.submitCorrectionRequest({
    context: priya,
    attendanceType: "PERIOD",
    attendanceDate: "2026-12-29",
    className: "Class 1",
    sectionName: "A",
    periodId: "P1",
    subjectId: "sub-eng",
    subjectName: "English",
    studentId: "sis-stu-001",
    studentName: "Aarav Sharma",
    requestedStatus: ATTENDANCE_STATUS.PRESENT,
    reason: "Incorrect Attendance Marking",
    explanation: "Present during English lecture.",
  });

  // Non-admin and self-approval denied
  assert.throws(() => corr.approveCorrectionRequest(pReq.id, { ...adminMeta, reviewerRole: "TEACHER" }));
  assert.throws(() => corr.approveCorrectionRequest(pReq.id, { ...adminMeta, reviewerId: "tch-001" }));
  assert.throws(() => corr.approveCorrectionRequest(pReq.id, { ...adminMeta, branchId: "north-campus" }));

  // Approve updates ONLY sis-stu-001 in that period, leaves sis-stu-002 untouched
  const approved = corr.approveCorrectionRequest(pReq.id, { ...adminMeta, note: "Verified with register." });
  assert.equal(approved.status, "Approved");
  const updatedPeriod = getPeriodAttendance({ ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-29", periodId: "P1" });
  assert.equal(updatedPeriod.records["sis-stu-001"].status, "PRESENT");
  assert.equal(updatedPeriod.records["sis-stu-002"].status, "PRESENT");
  assert.equal(updatedPeriod.markedBy, "Priya Shah");

  // Repeat approval blocked
  assert.throws(() => corr.approveCorrectionRequest(pReq.id, adminMeta));

  // Conflict detection: change original attendance before approving
  saveDailyAttendance(
    { ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-30" },
    { "sis-stu-001": ATTENDANCE_STATUS.ABSENT },
    { markedBy: "Priya Shah" }
  );
  const conflictReq = corr.submitCorrectionRequest({
    context: priya,
    attendanceType: "DAILY",
    attendanceDate: "2026-12-30",
    className: "Class 1",
    sectionName: "A",
    studentId: "sis-stu-001",
    studentName: "Aarav Sharma",
    requestedStatus: ATTENDANCE_STATUS.PRESENT,
    reason: "Incorrect Attendance Marking",
    explanation: "Marked absent by mistake.",
  });
  // Modify underlying record to LATE
  saveDailyAttendance(
    { ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-30" },
    { "sis-stu-001": ATTENDANCE_STATUS.LATE },
    { markedBy: "School Admin" }
  );
  assert.throws(() => corr.approveCorrectionRequest(conflictReq.id, adminMeta), /changed since/);
  assert.equal(getDailyAttendance({ ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-30" }).records["sis-stu-001"].status, "LATE");

  // Reject keeps original attendance unchanged
  const rejected = corr.rejectCorrectionRequest(conflictReq.id, { ...adminMeta, reason: "Conflicting Attendance Records" });
  assert.equal(rejected.status, "Rejected");
  assert.equal(getDailyAttendance({ ...scope, classId: "Class 1", sectionId: "A", date: "2026-12-30" }).records["sis-stu-001"].status, "LATE");
});
