import test from "node:test";
import assert from "node:assert/strict";

const localValues = new Map();
globalThis.localStorage = {
  getItem: (key) => localValues.get(key) ?? null,
  setItem: (key, value) => localValues.set(key, String(value)),
  removeItem: (key) => localValues.delete(key),
};

const { getTeacherAccessContext } = await import("./teacherAccessService.js");
const {
  toTeacherStudentView,
  getTeacherDirectoryStudents,
  filterTeacherStudents,
  getTeacherStudentSummary,
  getStudentAcademicOverviewForTeacher,
} = await import("./teacherStudentDirectoryService.js");

const scope = {
  schoolId: "default-school",
  branchId: "main-campus",
  academicYearId: "ay-2026-27",
};

test("teacher student projection strictly excludes sensitive fields", () => {
  const projected = toTeacherStudentView({
    id: "stu-1",
    admissionNo: "ADM-1",
    name: "Aarav Sharma",
    className: "Class 1",
    section: "A",
    rollNo: "01",
    gender: "Male",
    dob: "2019-05-14",
    mobile: "9876543210",
    email: "parent@example.com",
    address: "Kothrud, Pune",
    aadhaar: "1234-5678-9012",
    bankDetails: { account: "999999" },
    fees: { balance: 5000 },
    parentName: "Rajesh Sharma",
    status: "Active",
  });
  assert.equal("dob" in projected, false);
  assert.equal("mobile" in projected, false);
  assert.equal("email" in projected, false);
  assert.equal("address" in projected, false);
  assert.equal("aadhaar" in projected, false);
  assert.equal("bankDetails" in projected, false);
  assert.equal("fees" in projected, false);
  assert.equal("parentName" in projected, false);
});

test("teacher student directory isolates students by assigned class-section", () => {
  const priya = getTeacherAccessContext("tch-001", scope);
  const rakesh = getTeacherAccessContext("tch-002", scope);
  const sunita = getTeacherAccessContext("tch-004", scope);
  const vikram = getTeacherAccessContext("tch-006", scope);
  const anjali = getTeacherAccessContext("tch-005", scope);
  const amit = getTeacherAccessContext("tch-008", scope);

  const priyaStudents = getTeacherDirectoryStudents(priya);
  const sunitaStudents = getTeacherDirectoryStudents(sunita);
  const vikramStudents = getTeacherDirectoryStudents(vikram);
  const anjaliStudents = getTeacherDirectoryStudents(anjali);
  const amitStudents = getTeacherDirectoryStudents(amit);

  assert.ok(priyaStudents.every((s) => ["Class 1::A", "Class 1::B", "Class 2::A"].includes(`${s.className}::${s.section}`)));
  assert.ok(sunitaStudents.every((s) => ["Class 1::A", "Class 1::B"].includes(`${s.className}::${s.section}`)));
  assert.ok(vikramStudents.every((s) => `${s.className}::${s.section}` === "Class 1::A"));
  assert.equal(anjaliStudents.length, 0);
  assert.equal(amitStudents.length, 0);

  // Rakesh should see Mathematics only in academic overview; Priya sees English only
  const sampleStudent = priyaStudents[0];
  const priyaAcad = getStudentAcademicOverviewForTeacher(priya, sampleStudent);
  const rakeshAcad = getStudentAcademicOverviewForTeacher(rakesh, sampleStudent);
  assert.deepEqual(priyaAcad.subjects.map((s) => s.id), ["sub-eng"]);
  assert.deepEqual(rakeshAcad.subjects.map((s) => s.id), ["sub-math"]);
});

test("filterTeacherStudents supports search, class, section and gender", () => {
  const sample = [
    { id: "1", name: "Aarav Sharma", admissionNo: "ADM-001", grNumber: "GR-10", rollNo: "01", className: "Class 1", section: "A", gender: "Male" },
    { id: "2", name: "Ananya Patel", admissionNo: "ADM-002", grNumber: "GR-11", rollNo: "02", className: "Class 1", section: "B", gender: "Female" },
    { id: "3", name: "Rohan Verma", admissionNo: "ADM-003", grNumber: "GR-12", rollNo: "03", className: "Class 2", section: "A", gender: "Unspecified" },
  ];
  assert.equal(filterTeacherStudents(sample, { search: "gr-11" }).length, 1);
  assert.equal(filterTeacherStudents(sample, { search: "03" }).length, 1);
  assert.equal(filterTeacherStudents(sample, { className: "Class 1", section: "A" }).length, 1);
  assert.equal(filterTeacherStudents(sample, { gender: "Female" }).length, 1);
  assert.equal(filterTeacherStudents(sample, { gender: "Other" }).length, 1);

  const summary = getTeacherStudentSummary(sample, getTeacherAccessContext("tch-001", scope));
  assert.equal(summary.total, 3);
  assert.equal(summary.boys, 1);
  assert.equal(summary.girls, 1);
  assert.equal(summary.other, 1);
  assert.equal(summary.assignedClasses, 3);
});
