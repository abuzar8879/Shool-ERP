/**
 * Read-only Teacher Portal substitution service.
 * Strictly reuses shared substitutionStore, academicCalendarStore,
 * studentAttendanceStore, subjectManagementStore, teacherStore,
 * studentDirectoryStore, and teacherAccessService.
 * Never exposes private absence reasons or unrelated teachers' duties.
 */

import { getHolidayDetails } from "./academicCalendarStore.js";
import { getPeriodAttendance } from "./studentAttendanceStore.js";
import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getSubstitutions } from "./substitutionStore.js";
import { canMarkPeriodAttendance } from "./teacherAccessService.js";
import { getTeacherById } from "./teacherStore.js";
import { timeToMinutes } from "./timetableStore.js";
import { toIso } from "./teacherMyTimetableService.js";

function summarizeAttendance(attRecord) {
  if (!attRecord || !attRecord.records) {
    return { marked: false, total: 0, present: 0, absent: 0, leave: 0, late: 0 };
  }
  const vals = Object.values(attRecord.records).map((r) =>
    typeof r === "string" ? r : r?.status || ""
  );
  return {
    marked: true,
    total: vals.length,
    present: vals.filter((v) => v === "PRESENT").length,
    absent: vals.filter((v) => v === "ABSENT").length,
    leave: vals.filter((v) => v === "LEAVE" || v === "ON_LEAVE").length,
    late: vals.filter((v) => v === "LATE").length,
  };
}

function defaultDeps() {
  return {
    getSubstitutions,
    getHolidayDetails,
    getPeriodAttendance,
    getEnrolledStudents,
    getSubjectById,
    getTeacherById,
    canMarkPeriodAttendance,
  };
}

export function buildTeacherSubstitutionsView({
  context,
  scope = {},
  todayIso = toIso(),
  nowMins = new Date().getHours() * 60 + new Date().getMinutes(),
  deps = null,
}) {
  const d = { ...defaultDeps(), ...(deps || {}) };

  if (!context?.operationalAllowed || !context?.teacherId) {
    return {
      assignedToMe: [],
      reassignedFromMe: [],
      history: [],
      summary: {
        todayDuties: 0,
        upcomingDuties: 0,
        reassignedLectures: 0,
        pastDuties: 0,
      },
      filterOptions: { classes: [], sections: [], subjects: [] },
    };
  }

  const teacherId = String(context.teacherId);
  const allScoped = d.getSubstitutions(scope) || [];
  const activeStudents = (d.getEnrolledStudents() || []).filter(
    (s) =>
      s.status === "Active" &&
      (!s.branchId || s.branchId === scope.branchId) &&
      (!s.academicYearId || s.academicYearId === scope.academicYearId)
  );

  // Strictly keep ONLY records where this teacher is explicitly the substitute or original teacher
  const relevant = allScoped.filter(
    (rec) =>
      String(rec.substituteTeacherId) === teacherId ||
      String(rec.originalTeacherId) === teacherId
  );

  const classSet = new Set();
  const sectionSet = new Set();
  const subjectMap = new Map();

  const enrich = (rec) => {
    const isAssignedToMe = String(rec.substituteTeacherId) === teacherId;
    const isReassignedFromMe = String(rec.originalTeacherId) === teacherId;
    const isCancelled = String(rec.status || "") === "Cancelled";
    const holiday = d.getHolidayDetails(rec.date, scope, rec.className, rec.sectionName);
    const isInvalidHoliday = Boolean(holiday?.isHoliday);

    const subObj = d.getSubjectById(rec.subjectId);
    const origTch = d.getTeacherById(rec.originalTeacherId);
    const subTch = d.getTeacherById(rec.substituteTeacherId);

    const pS = timeToMinutes(rec.startTime);
    const pE = timeToMinutes(rec.endTime);
    const isToday = rec.date === todayIso;
    const isFuture = rec.date > todayIso;
    const isPast = rec.date < todayIso;
    const isOngoing = !isCancelled && !isInvalidHoliday && isToday && pE > pS && nowMins >= pS && nowMins < pE;
    const isEndedToday = isToday && pE > pS && nowMins >= pE;

    const dutyStatus = isCancelled
      ? "Cancelled"
      : isInvalidHoliday
      ? "Holiday"
      : isOngoing
      ? "Ongoing"
      : isPast || isEndedToday
      ? "Ended"
      : "Upcoming";

    const canViewAttendance =
      isAssignedToMe &&
      !isCancelled &&
      !isInvalidHoliday &&
      Boolean(
        d.canMarkPeriodAttendance(context, {
          date: rec.date,
          className: rec.className,
          sectionName: rec.sectionName,
          subjectId: rec.subjectId,
          periodId: rec.periodId,
        })
      );

    const attendance = canViewAttendance
      ? summarizeAttendance(
          d.getPeriodAttendance({
            ...scope,
            classId: rec.className,
            sectionId: rec.sectionName,
            date: rec.date,
            periodId: rec.periodId,
          })
        )
      : null;

    const attendanceStatus = !canViewAttendance
      ? "Locked"
      : attendance?.marked
      ? "Marked"
      : isFuture || (isToday && nowMins < pS)
      ? "Upcoming"
      : "Pending";

    const studentCount = canViewAttendance
      ? activeStudents.filter(
          (s) => s.className === rec.className && s.section === rec.sectionName
        ).length
      : null;

    if (rec.className) classSet.add(rec.className);
    if (rec.sectionName) sectionSet.add(rec.sectionName);
    if (rec.subjectId) subjectMap.set(rec.subjectId, subObj?.name || rec.subjectId);

    // Explicitly strip private HRMS leave / absence reasons from teacher-facing payload
    const safeHistory = Array.isArray(rec.history)
      ? rec.history.map((h) => ({
          action: h.action,
          at: h.at,
          by: h.by || "",
        }))
      : [];

    return {
      id: rec.id,
      date: rec.date,
      day: rec.day || new Date(`${rec.date}T00:00:00`).toLocaleDateString("en-US", { weekday: "long" }),
      periodId: rec.periodId,
      periodName: rec.periodName || rec.periodId,
      startTime: rec.startTime || "",
      endTime: rec.endTime || "",
      duration: Math.max(0, pE - pS) || 45,
      className: rec.className,
      sectionName: rec.sectionName,
      subjectId: rec.subjectId,
      subjectName: subObj?.name || rec.subjectId,
      subjectCode: subObj?.code || "",
      room: rec.room || rec.roomNo || "",
      originalTeacherId: rec.originalTeacherId,
      originalTeacherName: origTch?.name || rec.originalTeacherId,
      originalTeacherInitials: origTch?.initials || "T",
      originalTeacherAvatarBg: origTch?.avatarBg || "#DBEAFE",
      originalTeacherAvatarColor: origTch?.avatarColor || "#1D4ED8",
      substituteTeacherId: rec.substituteTeacherId,
      substituteTeacherName: subTch?.name || rec.substituteTeacherId,
      substituteTeacherInitials: subTch?.initials || "T",
      substituteTeacherAvatarBg: subTch?.avatarBg || "#F3E8FF",
      substituteTeacherAvatarColor: subTch?.avatarColor || "#6D28D9",
      status: rec.status, // Assigned | Cancelled
      dutyStatus, // Upcoming | Ongoing | Ended | Cancelled | Holiday
      dutyType: isAssignedToMe ? "Assigned to Me" : "My Reassigned Lectures",
      isAssignedToMe,
      isReassignedFromMe,
      isCancelled,
      isHoliday: isInvalidHoliday,
      isToday,
      isFuture,
      isPast,
      isOngoing,
      canViewAttendance,
      attendance,
      attendanceStatus,
      studentCount,
      assignedAt: rec.createdAt || "",
      assignedBy: rec.createdBy || "",
      timeline: safeHistory,
    };
  };

  const enriched = relevant.map(enrich);

  const assignedToMe = enriched
    .filter((r) => r.isAssignedToMe && !r.isCancelled && !r.isHoliday && !r.isPast)
    .sort((a, b) => {
      if (a.isToday !== b.isToday) return a.isToday ? -1 : 1;
      const cmp = String(a.date).localeCompare(String(b.date));
      return cmp !== 0 ? cmp : timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });

  const reassignedFromMe = enriched
    .filter((r) => r.isReassignedFromMe && !r.isCancelled && !r.isHoliday)
    .sort((a, b) => {
      const cmp = String(b.date).localeCompare(String(a.date));
      return cmp !== 0 ? cmp : timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });

  const history = [...enriched].sort((a, b) => {
    const cmp = String(b.date).localeCompare(String(a.date));
    return cmp !== 0 ? cmp : timeToMinutes(b.startTime) - timeToMinutes(a.startTime);
  });

  const summary = {
    todayDuties: enriched.filter((r) => r.isAssignedToMe && !r.isCancelled && !r.isHoliday && r.isToday).length,
    upcomingDuties: enriched.filter((r) => r.isAssignedToMe && !r.isCancelled && !r.isHoliday && r.isFuture).length,
    reassignedLectures: reassignedFromMe.length,
    pastDuties: enriched.filter((r) => r.isAssignedToMe && !r.isCancelled && !r.isHoliday && r.isPast).length,
  };

  return {
    assignedToMe,
    reassignedFromMe,
    history,
    summary,
    filterOptions: {
      classes: [...classSet].sort(),
      sections: [...sectionSet].sort(),
      subjects: [...subjectMap.entries()]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    },
  };
}
