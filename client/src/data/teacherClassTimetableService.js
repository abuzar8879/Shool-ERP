/**
 * Authorized class timetable resolver for the Teacher Portal.
 * Reuses existing published timetable, substitution, academic calendar,
 * class teacher, subject, teacher, student directory, and period attendance stores.
 * Zero duplicate timetable storage.
 */

import { getHolidayDetails } from "./academicCalendarStore.js";
import { getClassTeacherMapping } from "./classTeacherStore.js";
import { getPeriodAttendance } from "./studentAttendanceStore.js";
import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getSubstitutionForSlot } from "./substitutionStore.js";
import { canMarkPeriodAttendance } from "./teacherAccessService.js";
import { getMondayIso, getWeekDates, toIso } from "./teacherMyTimetableService.js";
import { getTeacherById } from "./teacherStore.js";
import {
  getPeriodSettings,
  getTimetableByDate,
  timeToMinutes,
} from "./timetableStore.js";

const BREAK_TYPES = new Set(["Short Break", "Lunch Break"]);

export function canViewFullClassTimetable(context, className, sectionName) {
  if (!context?.operationalAllowed || !className || !sectionName) return false;
  // Explicit class-wide viewing permission is currently granted only to the assigned Class Teacher.
  // Subject-only teachers see their authorized teaching periods and substitution duties only.
  return (context.classTeacherResponsibilities || []).some(
    (r) => r.className === className && r.sectionName === sectionName
  );
}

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
    getPeriodSettings,
    getTimetableByDate,
    getSubstitutionForSlot,
    getHolidayDetails,
    getClassTeacherMapping,
    getSubjectById,
    getTeacherById,
    getPeriodAttendance,
    getEnrolledStudents,
    canMarkPeriodAttendance,
    canViewFullClassTimetable,
  };
}

export function buildAuthorizedClassTimetable({
  context,
  scope = {},
  className,
  sectionName,
  weekStartIso = "",
  selectedDateIso = "",
  todayIso = toIso(),
  nowMins = new Date().getHours() * 60 + new Date().getMinutes(),
  deps = null,
}) {
  const d = { ...defaultDeps(), ...(deps || {}) };
  const periodConfig = d.getPeriodSettings(scope, className);
  const periods = Array.isArray(periodConfig?.periods) ? periodConfig.periods : [];
  const baseDate = weekStartIso || selectedDateIso || todayIso;
  const weekDates = getWeekDates(getMondayIso(baseDate), periodConfig?.workingDays);

  if (!context?.operationalAllowed || !className || !sectionName) {
    return {
      periodConfig,
      weekDates,
      activeTimetable: null,
      classTeacher: null,
      fullViewAllowed: false,
      rows: [],
      dailyRowsByIso: {},
      summary: { weeklyLectures: 0, uniqueSubjects: 0, myLectures: 0, substitutions: 0 },
      hasRestrictedPeriods: false,
    };
  }

  const fullViewAllowed = Boolean(d.canViewFullClassTimetable(context, className, sectionName));
  const classTeacher = d.getClassTeacherMapping(scope, className, sectionName);

  // Resolve published timetable per date in the visible week
  const timetableByDate = {};
  const holidayByDate = {};
  weekDates.forEach((wd) => {
    timetableByDate[wd.iso] = d.getTimetableByDate({
      className,
      sectionName,
      dateIso: wd.iso,
      scope,
    });
    holidayByDate[wd.iso] = d.getHolidayDetails(wd.iso, scope, className, sectionName) || { isHoliday: false };
  });

  const forSelectedDate = selectedDateIso
    ? d.getTimetableByDate({ className, sectionName, dateIso: selectedDateIso, scope })
    : null;
  const inWeekLatest = [...weekDates]
    .reverse()
    .map((wd) => timetableByDate[wd.iso])
    .find(Boolean);
  const activeTimetable = inWeekLatest || forSelectedDate || null;

  const activeStudents = (d.getEnrolledStudents() || []).filter(
    (s) =>
      s.status === "Active" &&
      s.className === className &&
      s.section === sectionName &&
      (!s.branchId || s.branchId === scope.branchId) &&
      (!s.academicYearId || s.academicYearId === scope.academicYearId)
  );

  const uniqueSubjects = new Set();
  let weeklyLectures = 0;
  let myLectures = 0;
  let substitutions = 0;
  let hasRestrictedPeriods = false;
  const dailyRowsByIso = {};
  weekDates.forEach((wd) => {
    dailyRowsByIso[wd.iso] = [];
  });

  const rows = periods.map((period) => {
    const isBreak = BREAK_TYPES.has(period.type);
    if (isBreak) {
      weekDates.forEach((wd) => {
        dailyRowsByIso[wd.iso].push({
          key: `${wd.iso}::${period.id}::BREAK`,
          state: "BREAK",
          date: wd.iso,
          dayName: wd.dayName,
          periodId: period.id,
          periodName: period.name,
          startTime: period.startTime,
          endTime: period.endTime,
          duration: period.duration || 0,
        });
      });
      return { period, isBreak: true, cells: [] };
    }

    const pS = timeToMinutes(period.startTime);
    const pE = timeToMinutes(period.endTime);

    const cells = weekDates.map((wd) => {
      const hol = holidayByDate[wd.iso];
      if (hol?.isHoliday) {
        return {
          iso: wd.iso,
          dayName: wd.dayName,
          state: "HOLIDAY",
          holidayLabel: hol.label || hol.reason || "Holiday",
          entry: null,
        };
      }

      const dayTimetable = timetableByDate[wd.iso];
      if (!dayTimetable) {
        return { iso: wd.iso, dayName: wd.dayName, state: "UNPUBLISHED", entry: null };
      }

      const rawEntry = (dayTimetable.entries || []).find(
        (e) => e.day === wd.dayName && e.periodId === period.id
      );

      if (!rawEntry) {
        dailyRowsByIso[wd.iso].push({
          key: `${wd.iso}::${period.id}::FREE`,
          state: "FREE",
          date: wd.iso,
          dayName: wd.dayName,
          periodId: period.id,
          periodName: period.name,
          startTime: period.startTime,
          endTime: period.endTime,
          duration: period.duration || 45,
        });
        return { iso: wd.iso, dayName: wd.dayName, state: "FREE", entry: null };
      }

      const subRecord = d.getSubstitutionForSlot({
        scope,
        date: wd.iso,
        className,
        sectionName,
        periodId: period.id,
      });

      const effectiveTeacherId = subRecord ? subRecord.substituteTeacherId : rawEntry.teacherId;
      const isMine = String(effectiveTeacherId) === String(context.teacherId);
      const isOriginalMine = String(rawEntry.teacherId) === String(context.teacherId);
      const isCancelled = Boolean(rawEntry.cancelled || rawEntry.status === "Cancelled");

      const canViewSlot = fullViewAllowed || isMine || isOriginalMine;
      if (!canViewSlot) {
        hasRestrictedPeriods = true;
        dailyRowsByIso[wd.iso].push({
          key: `${wd.iso}::${period.id}::RESTRICTED`,
          state: "RESTRICTED",
          date: wd.iso,
          dayName: wd.dayName,
          periodId: period.id,
          periodName: period.name,
          startTime: period.startTime,
          endTime: period.endTime,
          duration: period.duration || 45,
        });
        return { iso: wd.iso, dayName: wd.dayName, state: "RESTRICTED", entry: null };
      }

      const subObj = d.getSubjectById(rawEntry.subjectId);
      const effectiveTeacherObj = d.getTeacherById(effectiveTeacherId);
      const origTeacherObj = d.getTeacherById(rawEntry.teacherId);
      const isOngoing = wd.iso === todayIso && pE > pS && nowMins >= pS && nowMins < pE;
      const isFuture = wd.iso > todayIso;
      const isEnded = wd.iso < todayIso || (wd.iso === todayIso && nowMins >= pE);

      const canViewAttendance =
        !isCancelled &&
        Boolean(
          d.canMarkPeriodAttendance(context, {
            date: wd.iso,
            className,
            sectionName,
            subjectId: rawEntry.subjectId,
            periodId: period.id,
          })
        );

      const attendance = canViewAttendance
        ? summarizeAttendance(
            d.getPeriodAttendance({
              ...scope,
              classId: className,
              sectionId: sectionName,
              date: wd.iso,
              periodId: period.id,
            })
          )
        : null;

      if (!isCancelled) {
        weeklyLectures += 1;
        uniqueSubjects.add(rawEntry.subjectId);
        if (isMine) myLectures += 1;
        if (subRecord) substitutions += 1;
      }

      const state = isCancelled
        ? "CANCELLED"
        : subRecord
        ? "SUBSTITUTION"
        : isMine
        ? "MY_LECTURE"
        : "REGULAR";

      const statusLabel = isCancelled
        ? "Cancelled"
        : subRecord && isOriginalMine && !isMine
        ? "Reassigned"
        : isOngoing
        ? "Ongoing"
        : isEnded
        ? "Ended"
        : "Upcoming";

      const entry = {
        key: `${wd.iso}::${period.id}::${rawEntry.subjectId}`,
        state,
        statusLabel,
        date: wd.iso,
        dayName: wd.dayName,
        periodId: period.id,
        periodName: period.name,
        startTime: period.startTime,
        endTime: period.endTime,
        duration: Math.max(0, pE - pS) || period.duration || 45,
        className,
        sectionName,
        subjectId: rawEntry.subjectId,
        subjectName: subObj?.name || rawEntry.subjectId,
        subjectCode: subObj?.code || "",
        room: rawEntry.room || rawEntry.roomNo || "",
        teacherId: effectiveTeacherId,
        teacherName: effectiveTeacherObj?.name || effectiveTeacherId,
        originalTeacherId: rawEntry.teacherId,
        originalTeacherName: origTeacherObj?.name || rawEntry.teacherId,
        isSubstitution: Boolean(subRecord),
        substitutionReason: subRecord?.reason || "",
        isMine,
        isOriginalMine,
        isCancelled,
        isOngoing,
        isFuture,
        isEnded,
        canViewAttendance,
        attendance,
        studentCount: canViewAttendance ? activeStudents.length : null,
      };

      dailyRowsByIso[wd.iso].push(entry);
      return { iso: wd.iso, dayName: wd.dayName, state, entry };
    });

    return { period, isBreak: false, cells };
  });

  Object.keys(dailyRowsByIso).forEach((iso) => {
    dailyRowsByIso[iso].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  });

  return {
    periodConfig,
    weekDates,
    activeTimetable,
    classTeacher,
    fullViewAllowed,
    rows,
    dailyRowsByIso,
    summary: {
      weeklyLectures,
      uniqueSubjects: uniqueSubjects.size,
      myLectures,
      substitutions,
    },
    hasRestrictedPeriods,
  };
}
