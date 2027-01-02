/**
 * Frontend-demo authorization and filtering for Teacher Portal data.
 * This service is deliberately deny-by-default. Production authorization must
 * be enforced by the backend before protected data is returned.
 */

import { getAcademicPlans } from "./academicPlanningStore.js";
import { getAssignments } from "./assignmentStore.js";
import { getCirculars, deriveCircularStatus } from "./circularStore.js";
import { getStaffInbox, getNotifications } from "./communicationStore.js";
import { MOCK_ATTENDANCE_ROWS, MOCK_EVALUATIONS, MOCK_LEAVE_APPLICATIONS, MOCK_LEAVE_BALANCES, MOCK_SALARY_SLIPS, MOCK_LOANS, MOCK_STAFF, MOCK_STAFF_EXITS } from "./hrmsMockData.js";
import { getAllLessons, getLessonPlans } from "./lessonPlanningStore.js";
import { deriveContentStatus, getLearningContents } from "./learningContentStore.js";
import { deriveNoticeStatus, getNotices } from "./noticeBoardStore.js";
import { getClassCapacityData } from "./classCapacityStore.js";
import { getClassTeachersForTeacher } from "./classTeacherStore.js";
import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getQuizzes } from "./quizStore.js";
import { getSubstitutionForSlot, getSubstitutions } from "./substitutionStore.js";
import { getSyllabusPlans } from "./syllabusPlanningStore.js";
import { getTeacherIdentityContext } from "./teacherIdentityService.js";
import { getDiaryHistory } from "./teacherWorkDiaryStore.js";
import { getDailyAttendance, getPeriodAttendance } from "./studentAttendanceStore.js";

const REQUIRED_SCOPE_KEYS = ["schoolId", "branchId", "academicYearId"];
const OPERATIONAL_STATUSES = new Set(["ACTIVE", "EMPLOYED"]);

const clean = (value) => String(value ?? "").trim();
const weekdayForDate = (isoDate) => isoDate
  ? new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" })
  : "";
const tupleKey = ({ className, sectionName, subjectId }) =>
  `${clean(className)}::${clean(sectionName)}::${clean(subjectId)}`;

function hasRequiredScope(scope) {
  return REQUIRED_SCOPE_KEYS.every((key) => clean(scope?.[key]));
}

function isScopedRecord(record, scope) {
  if (!record || !scope) return false;
  return REQUIRED_SCOPE_KEYS.every((key) => String(record[key] || "") === String(scope[key]));
}

function getExactAssignments(context) {
  if (!context?.operationalAllowed) return [];
  return context.allocations.map((allocation) => ({
    className: allocation.className,
    sectionName: allocation.sectionName,
    subjectId: allocation.subjectId,
  }));
}

function assignmentMatches(context, record) {
  if (!context?.operationalAllowed || !record) return false;
  return getExactAssignments(context).some((assignment) =>
    assignment.className === record.className &&
    assignment.sectionName === (record.sectionName || record.section) &&
    (!record.subjectId || assignment.subjectId === record.subjectId)
  );
}

function sectionsForRecord(context, record) {
  const sections = Array.isArray(record?.sectionNames)
    ? record.sectionNames
    : record?.sectionName || record?.section
      ? [record.sectionName || record.section]
      : [];
  const allowed = getExactAssignments(context)
    .filter((assignment) => assignment.className === record?.className && (!record?.subjectId || assignment.subjectId === record.subjectId))
    .map((assignment) => assignment.sectionName);
  return sections.filter((section) => allowed.includes(section));
}

function filterTeacherAcademicRows(context, rows = []) {
  if (!context?.operationalAllowed || !Array.isArray(rows)) return [];
  return rows
    .filter((row) => isScopedRecord(row, context) && String(row.teacherId || "") === String(context.teacherId))
    .map((row) => {
      if (Array.isArray(row.sectionNames)) {
        const sectionNames = sectionsForRecord(context, row);
        return sectionNames.length ? { ...row, sectionNames } : null;
      }
      return assignmentMatches(context, row) ? row : null;
    })
    .filter(Boolean);
}

function isTeacherEmployeeActive(employee) {
  return employee && OPERATIONAL_STATUSES.has(String(employee.status || "").toUpperCase());
}

export function getTeacherAccessContext(teacherId, scope = {}) {
  const requestedScope = {
    schoolId: clean(scope.schoolId),
    branchId: clean(scope.branchId),
    academicYearId: clean(scope.academicYearId),
  };
  const scopeValid = hasRequiredScope(requestedScope);
  const identity = scopeValid ? getTeacherIdentityContext(teacherId, requestedScope) : null;
  const employee = identity?.employee || null;
  const scopeMatchesLink = Boolean(identity &&
    identity.schoolId === requestedScope.schoolId &&
    identity.branchId === requestedScope.branchId &&
    identity.academicYearId === requestedScope.academicYearId);
  const teacherActive = String(identity?.academicTeacher?.status || "").toUpperCase() === "ACTIVE";
  const employeeActive = isTeacherEmployeeActive(employee);
  const linked = Boolean(identity?.linked && employee);
  const operationalAllowed = Boolean(scopeValid && scopeMatchesLink && linked && teacherActive && employeeActive);
  const reasons = [];
  if (!teacherId || !identity) reasons.push("Unknown teacher identity.");
  if (!scopeValid) reasons.push("School, branch, and academic year are required.");
  if (identity && !scopeMatchesLink) reasons.push("Teacher is not linked to the requested school and branch.");
  if (identity && !linked) reasons.push("No linked HRMS employee record.");
  if (identity && !teacherActive) reasons.push("Teacher is inactive.");
  if (employee && !employeeActive) reasons.push("Linked employment is inactive.");

  const allocations = operationalAllowed
    ? (identity?.allocations || []).filter((record) => isScopedRecord(record, requestedScope))
    : [];
  const allowedTupleKeys = new Set(allocations.map((record) => tupleKey(record)));
  const timetable = operationalAllowed
    ? (identity?.timetable || []).filter((record) => allowedTupleKeys.has(tupleKey(record)))
    : [];
  const context = {
    ...(identity || {}),
    teacherId: identity?.teacherId || clean(teacherId),
    schoolId: requestedScope.schoolId,
    branchId: requestedScope.branchId,
    academicYearId: requestedScope.academicYearId,
    employee,
    employeeRecordId: employee?.id || null,
    employeeId: employee?.employeeId || null,
    linked,
    scopeValid,
    operationalAllowed,
    deniedReasons: reasons,
    allocations,
    timetable,
  };

  context.substitutionDuties = operationalAllowed
    ? getSubstitutions(requestedScope, { substituteTeacherId: context.teacherId, status: "Assigned" })
        .filter((duty) => isScopedRecord(duty, requestedScope) && duty.substituteTeacherId === context.teacherId)
    : [];
  context.classTeacherResponsibilities = operationalAllowed ? getTeacherClassTeacherResponsibilities(context) : [];
  return context;
}

/** Reads explicit class teacher mappings from classTeacherStore and optional classTeacherId fields. */
export function getTeacherClassTeacherResponsibilities(context) {
  if (!context?.operationalAllowed) return [];
  const seen = new Set();
  const result = [];
  const add = (className, sectionName) => {
    const key = `${clean(className)}::${clean(sectionName)}`;
    if (!className || !sectionName || seen.has(key)) return;
    seen.add(key);
    result.push({ className, sectionName });
  };

  getClassTeachersForTeacher(context.teacherId, context).forEach((rec) => {
    add(rec.className, rec.sectionName);
  });

  getClassCapacityData().forEach((classRecord) => {
    if (classRecord.branchId && classRecord.branchId !== context.branchId) return;
    if (classRecord.academicYearId && classRecord.academicYearId !== context.academicYearId) return;
    const classTeacherId = classRecord.classTeacherId || classRecord.classTeacher?.teacherId || "";
    if (String(classTeacherId) === String(context.teacherId)) {
      (classRecord.sections || []).forEach((section) => add(
        classRecord.className || classRecord.name,
        section.sectionName || section.name
      ));
    }
    (classRecord.sections || []).forEach((section) => {
      const sectionTeacherId = section.classTeacherId || section.classTeacher?.teacherId || "";
      if (String(sectionTeacherId) === String(context.teacherId)) add(
        classRecord.className || classRecord.name,
        section.sectionName || section.name
      );
    });
  });
  return result;
}

export function getAccessibleClassSections(context) {
  if (!context?.operationalAllowed) return [];
  const unique = new Map();
  context.allocations.forEach((allocation) => {
    const item = {
      className: allocation.className,
      sectionName: allocation.sectionName,
      subjectId: allocation.subjectId,
    };
    unique.set(`${item.className}::${item.sectionName}`, {
      ...(unique.get(`${item.className}::${item.sectionName}`) || item),
      subjectIds: [...new Set([...(unique.get(`${item.className}::${item.sectionName}`)?.subjectIds || []), item.subjectId])],
    });
  });
  return [...unique.values()].map(({ subjectId, ...item }) => item);
}

export function getAccessibleClasses(context) {
  return [...new Set(getAccessibleClassSections(context).map((item) => item.className))];
}

export function getAccessibleSections(context, className) {
  if (!className) return [];
  return [...new Set(getAccessibleClassSections(context)
    .filter((item) => item.className === className)
    .map((item) => item.sectionName))];
}

export function getAccessibleSubjects(context, { className, sectionName } = {}) {
  if (!className || !sectionName || !context?.operationalAllowed) return [];
  return [...new Set(context.allocations
    .filter((item) => item.className === className && item.sectionName === sectionName)
    .map((item) => item.subjectId))];
}

export function getAccessibleStudents(context) {
  if (!context?.operationalAllowed) return [];
  const assignments = new Set(getExactAssignments(context).map((assignment) => `${assignment.className}::${assignment.sectionName}`));
  return getEnrolledStudents().filter((student) =>
    student.status === "Active" &&
    (!student.schoolId || String(student.schoolId) === context.schoolId) &&
    String(student.branchId || "") === context.branchId &&
    String(student.academicYearId || "") === context.academicYearId &&
    assignments.has(`${student.className}::${student.section}`)
  );
}

export function getAccessiblePeriods(context, { date = "" } = {}) {
  if (!context?.operationalAllowed) return [];
  const weekday = weekdayForDate(date);
  const scheduled = context.timetable
    .filter((period) => !date || period.day === weekday)
    .map((period) => ({ ...period, accessType: "SUBJECT_ASSIGNMENT" }));
  const substitutions = context.substitutionDuties
    .filter((duty) => !date || duty.date === date)
    .map((duty) => ({
      ...duty,
      teacherId: context.teacherId,
      accessType: "SUBSTITUTION",
      subjectId: duty.subjectId || "",
    }));
  return [...scheduled, ...substitutions];
}

export function getTeacherSubstitutionDuties(context, { date = "" } = {}) {
  if (!context?.operationalAllowed) return [];
  return context.substitutionDuties.filter((duty) => !date || duty.date === date);
}

export function canAccessClass(context, className, sectionName) {
  return Boolean(context?.operationalAllowed && className && sectionName &&
    getExactAssignments(context).some((item) => item.className === className && item.sectionName === sectionName));
}

export function canAccessSubject(context, className, sectionName, subjectId) {
  return Boolean(context?.operationalAllowed && className && sectionName && subjectId &&
    getExactAssignments(context).some((item) => tupleKey(item) === tupleKey({ className, sectionName, subjectId })));
}

export function canAccessStudent(context, studentOrId) {
  if (!context?.operationalAllowed || !studentOrId) return false;
  const student = typeof studentOrId === "object"
    ? studentOrId
    : getEnrolledStudents().find((item) => String(item.id) === String(studentOrId));
  if (!student || student.status !== "Active") return false;
  if ((student.schoolId && String(student.schoolId) !== context.schoolId) ||
      (student.branchId && String(student.branchId) !== context.branchId) ||
      (student.academicYearId && String(student.academicYearId) !== context.academicYearId)) return false;
  return canAccessClass(context, student.className, student.section);
}

export function canMarkDailyAttendance(context, className, sectionName) {
  return Boolean(context?.operationalAllowed && className && sectionName &&
    context.classTeacherResponsibilities.some((item) => item.className === className && item.sectionName === sectionName));
}

export function canMarkPeriodAttendance(context, { date, className, sectionName, subjectId, periodId } = {}) {
  if (!context?.operationalAllowed || !date || !className || !sectionName || !subjectId || !periodId) return false;
  const substitution = context.substitutionDuties.find((duty) =>
    duty.date === date && duty.className === className && duty.sectionName === sectionName && duty.periodId === periodId
  );
  if (substitution) return Boolean(substitution.subjectId && substitution.subjectId === subjectId);
  // If another substitute teacher has been actively assigned to this exact slot,
  // revoke conflicting attendance access from the original teacher.
  const slotSub = getSubstitutionForSlot({
    scope: {
      schoolId: context.schoolId,
      branchId: context.branchId,
      academicYearId: context.academicYearId,
    },
    date,
    className,
    sectionName,
    periodId,
  });
  if (slotSub && String(slotSub.substituteTeacherId) !== String(context.teacherId)) {
    return false;
  }
  const weekday = weekdayForDate(date);
  return context.timetable.some((period) =>
    period.className === className && period.sectionName === sectionName &&
    period.subjectId === subjectId && period.periodId === periodId && period.day === weekday
  );
}

export function getAccessibleDailyAttendance(context, date) {
  if (!context?.operationalAllowed || !date) return [];
  return context.classTeacherResponsibilities
    .filter(({ className, sectionName }) => canMarkDailyAttendance(context, className, sectionName))
    .map(({ className, sectionName }) => getDailyAttendance({
      schoolId: context.schoolId,
      branchId: context.branchId,
      academicYearId: context.academicYearId,
      classId: className,
      sectionId: sectionName,
      date,
    }))
    .filter(Boolean);
}

export function getAccessiblePeriodAttendance(context, { date, className, sectionName, subjectId, periodId } = {}) {
  if (!canMarkPeriodAttendance(context, { date, className, sectionName, subjectId, periodId })) return null;
  return getPeriodAttendance({
    schoolId: context.schoolId,
    branchId: context.branchId,
    academicYearId: context.academicYearId,
    classId: className,
    sectionId: sectionName,
    date,
    periodId,
  });
}

export function canAccessEmployeeRecord(context, recordOrId = null) {
  if (!context?.scopeValid || !context.linked || !context.employeeRecordId) return false;
  if (recordOrId == null) return true;
  const candidate = typeof recordOrId === "object"
    ? recordOrId.id || recordOrId.employeeRecordId || recordOrId.employeeId || recordOrId.empCode || recordOrId.employeeCode
    : recordOrId;
  return [context.employeeRecordId, context.employeeId].some((id) => String(id) === String(candidate));
}

function isOwnEmployeeRow(context, row) {
  if (!row || typeof row !== "object") return false;
  return [row.employeeRecordId, row.staffId, row.employeeId, row.empCode, row.employeeCode]
    .some((id) => id && [context.employeeRecordId, context.employeeId].includes(String(id)));
}

export function getAccessibleEmployeeRecord(context) {
  if (!canAccessEmployeeRecord(context)) return null;
  return MOCK_STAFF.find((employee) => String(employee.id) === String(context.employeeRecordId)) || null;
}

export function filterPersonalHrRecords(context, records = []) {
  if (!canAccessEmployeeRecord(context) || !Array.isArray(records)) return [];
  return records.filter((record) => isOwnEmployeeRow(context, record));
}

export function getAccessiblePersonalHrData(context) {
  return {
    employee: getAccessibleEmployeeRecord(context),
    attendance: filterPersonalHrRecords(context, MOCK_ATTENDANCE_ROWS),
    leaveApplications: filterPersonalHrRecords(context, MOCK_LEAVE_APPLICATIONS),
    leaveHistory: filterPersonalHrRecords(context, MOCK_LEAVE_APPLICATIONS),
    leaveBalances: filterPersonalHrRecords(context, MOCK_LEAVE_BALANCES),
    salarySlips: filterPersonalHrRecords(context, MOCK_SALARY_SLIPS),
    loans: filterPersonalHrRecords(context, MOCK_LOANS),
    performanceEvaluations: filterPersonalHrRecords(context, MOCK_EVALUATIONS),
    documents: getAccessibleEmployeeRecord(context)?.documents || [],
    resignationRecords: filterPersonalHrRecords(context, MOCK_STAFF_EXITS),
  };
}

export function getAccessibleAcademicPlans(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  return filterTeacherAcademicRows(context, getAcademicPlans(context, { ...filters, teacherId: context.teacherId }));
}

export function getAccessibleSyllabusPlans(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  return filterTeacherAcademicRows(context, getSyllabusPlans(context, { ...filters, teacherId: context.teacherId }));
}

export function getAccessibleLessonPlans(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  return filterTeacherAcademicRows(context, getLessonPlans(context, { ...filters, teacherId: context.teacherId }));
}

export function getAccessibleLessons(context) {
  if (!context?.operationalAllowed) return [];
  return filterTeacherAcademicRows(context, getAllLessons(context));
}

export function getAccessibleWorkDiaryEntries(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  return filterTeacherAcademicRows(context, getDiaryHistory(context, { ...filters, teacherId: context.teacherId }));
}

function restrictMultiSectionRecord(context, record) {
  const sections = sectionsForRecord(context, record);
  if (!sections.length) return null;
  const studentIds = new Set(getAccessibleStudents(context).map((student) => String(student.id)));
  const next = { ...record, sectionNames: sections };
  if (Array.isArray(record.studentIds)) next.studentIds = record.studentIds.filter((id) => studentIds.has(String(id)));
  if (Array.isArray(record.eligibleStudentIds)) next.eligibleStudentIds = record.eligibleStudentIds.filter((id) => studentIds.has(String(id)));
  return next;
}

export function getAccessibleAssignments(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  return getAssignments(context, { ...filters, teacherId: context.teacherId })
    .filter((record) => isScopedRecord(record, context) && String(record.teacherId || "") === String(context.teacherId))
    .map((record) => restrictMultiSectionRecord(context, record))
    .filter(Boolean);
}

export function getAccessibleQuizzes(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  return getQuizzes(context, { ...filters, teacherId: context.teacherId })
    .filter((record) => isScopedRecord(record, context) && String(record.teacherId || "") === String(context.teacherId))
    .map((record) => restrictMultiSectionRecord(context, record))
    .filter(Boolean);
}

export function getAccessibleLearningMaterials(context, filters = {}) {
  if (!context?.operationalAllowed) return [];
  return getLearningContents(context, filters)
    .filter((record) => isScopedRecord(record, context) && deriveContentStatus(record) === "Published")
    .map((record) => restrictMultiSectionRecord(context, record))
    .filter(Boolean);
}

export function filterAccessibleAcademicRecords(context, records = []) {
  return filterTeacherAcademicRows(context, records);
}

function matchesTeacherAudience(record, context) {
  if (!context?.operationalAllowed || !isScopedRecord(record, context)) return false;
  const explicitIds = [record.teacherId, record.teacherIds, record.recipientTeacherIds]
    .flatMap((value) => Array.isArray(value) ? value : [value])
    .filter(Boolean)
    .map(String);
  if (explicitIds.includes(String(context.teacherId))) return true;
  const audience = String(record.audience || record.audienceScope || "").toLowerCase();
  const recipientType = String(record.recipientType || "").toLowerCase();
  const teacherTargeted = audience === "teachers only" || recipientType === "teachers" || recipientType === "teacher";
  if (!teacherTargeted) return false;
  if (audience.includes("selected class") && Array.isArray(record.classNames)) {
    return getAccessibleClasses(context).some((className) => record.classNames.includes(className));
  }
  if ((audience.includes("selected section") || record.sectionKeys?.length) && Array.isArray(record.sectionKeys)) {
    return getAccessibleClassSections(context).some((item) => record.sectionKeys.includes(`${item.className}::${item.sectionName}`));
  }
  return true;
}

export function getApplicableCirculars(context) {
  if (!context?.operationalAllowed) return [];
  return getCirculars(context).filter((record) =>
    deriveCircularStatus(record) === "Published" && matchesTeacherAudience(record, context)
  );
}

export function getApplicableNotices(context) {
  if (!context?.operationalAllowed) return [];
  return getNotices(context).filter((record) =>
    deriveNoticeStatus(record) === "Active" && matchesTeacherAudience(record, context)
  );
}

export function getTeacherNotifications(context) {
  if (!context?.operationalAllowed) return [];
  return getStaffInbox({ role: "TEACHER", userId: context.teacherId, scope: context });
}

export function getOwnCommunicationHistory(context) {
  if (!context?.operationalAllowed) return [];
  return getNotifications(context).filter((record) =>
    String(record.senderId || "") === String(context.teacherId) ||
    String(record.senderId || "") === String(context.employeeRecordId) ||
    (record.deliveryRecords || []).some((delivery) =>
      delivery.kind === "TEACHER" && String(delivery.baseId || "") === String(context.teacherId)
    )
  );
}

export function getOwnHelpdeskTickets(context, records = []) {
  if (!context?.operationalAllowed || !Array.isArray(records)) return [];
  return records.filter((record) =>
    [record.requesterTeacherId, record.requesterEmployeeId, record.requesterEmployeeRecordId]
      .some((id) => id && [context.teacherId, context.employeeRecordId, context.employeeId].includes(String(id)))
  );
}

export function getAssignedHelpdeskTickets(context, records = []) {
  if (!context?.operationalAllowed || !Array.isArray(records)) return [];
  return records.filter((record) =>
    [record.assignedTeacherId, record.assigneeTeacherId, record.assignedEmployeeId, record.assigneeEmployeeId]
      .some((id) => id && [context.teacherId, context.employeeRecordId, context.employeeId].includes(String(id)))
  );
}

export function canAccessTeacherAction(context, action, details = {}) {
  if (!context || !hasRequiredScope(context)) return false;
  switch (String(action || "").toLowerCase()) {
    case "view-own-hr":
    case "view-own-profile":
    case "view-own-attendance":
    case "apply-for-own-leave":
    case "view-own-salary":
    case "view-own-loans":
    case "view-own-performance":
    case "view-own-documents":
    case "resign":
      return canAccessEmployeeRecord(context, details.employeeRecordId || details.employeeId || context.employeeRecordId);
    case "view-class":
      return canAccessClass(context, details.className, details.sectionName);
    case "view-subject":
      return canAccessSubject(context, details.className, details.sectionName, details.subjectId);
    case "view-student":
      return canAccessStudent(context, details.student || details.studentId);
    case "mark-daily-attendance":
      return canMarkDailyAttendance(context, details.className, details.sectionName);
    case "mark-period-attendance":
      return canMarkPeriodAttendance(context, details);
    case "view-substitution-duty":
      return getTeacherSubstitutionDuties(context, { date: details.date }).some((duty) =>
        duty.className === details.className && duty.sectionName === details.sectionName && duty.periodId === details.periodId
      );
    case "view-notifications":
      return getTeacherNotifications(context).some((record) => record.id === details.recordId);
    case "view-circular":
      return getApplicableCirculars(context).some((record) => record.id === details.recordId);
    case "view-notice":
      return getApplicableNotices(context).some((record) => record.id === details.recordId);
    case "view-communication-history":
      return getOwnCommunicationHistory(context).some((record) => record.id === details.recordId);
    case "view-own-helpdesk-ticket":
      return getOwnHelpdeskTickets(context, [details.record]).length > 0;
    case "view-assigned-helpdesk-ticket":
      return getAssignedHelpdeskTickets(context, [details.record]).length > 0;
    default:
      return false;
  }
}
