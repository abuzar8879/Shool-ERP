/**
 * Pure personal timetable resolver for the Teacher Portal.
 * Reuses existing published timetable, substitution, academic calendar,
 * period-wise attendance, subject, teacher, and student directory stores.
 * Zero duplicate timetable storage.
 */

import { getHolidayDetails } from "./academicCalendarStore.js";
import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getPeriodAttendance } from "./studentAttendanceStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getSubstitutionsForDate } from "./substitutionStore.js";
import { getTeacherById } from "./teacherStore.js";
import {
  getPeriodSettings,
  getTeacherTimetable,
  timeToMinutes,
} from "./timetableStore.js";

const DAY_INDEX = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const BREAK_TYPES = new Set(["Short Break", "Lunch Break"]);

export function toIso(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function getMondayIso(iso) {
  const d = new Date(`${iso || toIso()}T00:00:00`);
  if (Number.isNaN(d.getTime())) return toIso();
  const diff = d.getDay() === 0 ? -6 : 1 - d.getDay();
  d.setDate(d.getDate() + diff);
  return toIso(d);
}

export function shiftDaysIso(iso, deltaDays) {
  const d = new Date(`${iso || toIso()}T00:00:00`);
  if (Number.isNaN(d.getTime())) return toIso();
  d.setDate(d.getDate() + deltaDays);
  return toIso(d);
}

export function getWeekDates(weekStartIso, workingDays = []) {
  const monIso = getMondayIso(weekStartIso);
  const monDate = new Date(`${monIso}T00:00:00`);
  const days = Array.isArray(workingDays) && workingDays.length
    ? workingDays
    : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return days.map((dayName) => {
    const dow = DAY_INDEX[dayName] ?? 1;
    const d = new Date(monDate);
    d.setDate(monDate.getDate() + (dow === 0 ? 6 : dow - 1));
    return {
      dayName,
      iso: toIso(d),
      date: d,
      shortDate: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
    };
  });
}

function summarizeAttendanceRecord(attRecord) {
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

function overlapsPeriod(slotStart, slotEnd, periodStart, periodEnd) {
  return (
    timeToMinutes(slotStart) < timeToMinutes(periodEnd) &&
    timeToMinutes(periodStart) < timeToMinutes(slotEnd)
  );
}

function defaultDeps() {
  return {
    getPeriodSettings,
    getTeacherTimetable,
    getSubstitutionsForDate,
    getHolidayDetails,
    getPeriodAttendance,
    getSubjectById,
    getTeacherById,
    getEnrolledStudents,
  };
}

export function buildPersonalWeeklyTimetable({
  teacherId,
  scope = {},
  weekStartIso = "",
  todayIso = toIso(),
  nowMins = new Date().getHours() * 60 + new Date().getMinutes(),
  classFilter = "ALL",
  subjectFilter = "ALL",
  deps = null,
}) {
  const d = { ...defaultDeps(), ...(deps || {}) };
  const periodConfig = d.getPeriodSettings(scope);
  const periods = Array.isArray(periodConfig?.periods) ? periodConfig.periods : [];
  const weekDates = getWeekDates(weekStartIso || todayIso, periodConfig?.workingDays);

  if (!teacherId) {
    return {
      periodConfig,
      weekDates,
      rows: [],
      dailyLecturesByIso: {},
      summary: {
        todayLectures: 0,
        weeklyLectures: 0,
        freePeriods: 0,
        substitutionDuties: 0,
      },
      filterOptions: { classes: [], subjects: [] },
      hasAnyLectures: false,
    };
  }

  const regularLectures = d.getTeacherTimetable(teacherId, scope) || [];
  const activeStudents = (d.getEnrolledStudents() || []).filter(
    (s) =>
      s.status === "Active" &&
      (!s.branchId || s.branchId === scope.branchId) &&
      (!s.academicYearId || s.academicYearId === scope.academicYearId)
  );

  const countStudents = (className, sectionName) =>
    activeStudents.filter(
      (s) => s.className === className && s.section === sectionName
    ).length;

  const holidayByIso = {};
  const subsByIso = {};
  weekDates.forEach((wd) => {
    holidayByIso[wd.iso] = d.getHolidayDetails(wd.iso, scope) || { isHoliday: false };
    subsByIso[wd.iso] = d.getSubstitutionsForDate(wd.iso, scope) || [];
  });

  const classSet = new Set();
  const subjectMap = new Map();
  const dailyLecturesByIso = {};
  weekDates.forEach((wd) => {
    dailyLecturesByIso[wd.iso] = [];
  });

  let weeklyLectures = 0;
  let freePeriods = 0;
  let substitutionDuties = 0;
  let hasAnyLectures = false;

  const buildLectureEntry = ({
    kind,
    wd,
    period,
    lecture,
    subRecord = null,
  }) => {
    const subObj = d.getSubjectById(lecture.subjectId);
    const subjectName = subObj?.name || lecture.subjectId || "Subject";
    const subjectCode = subObj?.code || "";
    const className = lecture.className || "";
    const sectionName = lecture.sectionName || "";
    const periodId = lecture.periodId || period.id;
    const startTime = lecture.startTime || period.startTime || "";
    const endTime = lecture.endTime || period.endTime || "";
    const origTeacherObj = subRecord?.originalTeacherId
      ? d.getTeacherById(subRecord.originalTeacherId)
      : d.getTeacherById(teacherId);
    const subTeacherObj = subRecord?.substituteTeacherId
      ? d.getTeacherById(subRecord.substituteTeacherId)
      : null;

    classSet.add(className);
    if (lecture.subjectId) subjectMap.set(lecture.subjectId, subjectName);

    const pS = timeToMinutes(startTime);
    const pE = timeToMinutes(endTime);
    const isOngoing =
      wd.iso === todayIso && pE > pS && nowMins >= pS && nowMins < pE;
    const isFuture = wd.iso > todayIso;
    const isUpcoming = isFuture || (wd.iso === todayIso && nowMins < pS);

    const attRecord =
      kind === "REGULAR" || kind === "SUBSTITUTION"
        ? d.getPeriodAttendance({
            ...scope,
            classId: className,
            sectionId: sectionName,
            date: wd.iso,
            periodId,
          })
        : null;
    const attendance = summarizeAttendanceRecord(attRecord);
    const attendanceStatus =
      kind === "REASSIGNED" || kind === "CANCELLED"
        ? "Not Applicable"
        : attendance.marked
        ? "Marked"
        : isUpcoming
        ? "Upcoming"
        : "Pending";

    const matchesFilter =
      (classFilter === "ALL" || className === classFilter) &&
      (subjectFilter === "ALL" || lecture.subjectId === subjectFilter);

    return {
      key: `${wd.iso}::${periodId}::${className}::${sectionName}::${kind}`,
      kind, // REGULAR | SUBSTITUTION | REASSIGNED | CANCELLED
      date: wd.iso,
      dayName: wd.dayName,
      periodId,
      periodName: period.name || periodId,
      startTime,
      endTime,
      duration: Math.max(0, pE - pS) || period.duration || 45,
      className,
      sectionName,
      subjectId: lecture.subjectId || "",
      subjectName,
      subjectCode,
      room: lecture.room || lecture.roomNo || "",
      isSubstitution: kind === "SUBSTITUTION",
      isReassigned: kind === "REASSIGNED",
      isCancelled: kind === "CANCELLED",
      isOngoing,
      isFuture,
      isUpcoming,
      originalTeacherId: subRecord?.originalTeacherId || teacherId,
      originalTeacherName: origTeacherObj?.name || subRecord?.originalTeacherId || "",
      substituteTeacherId: subRecord?.substituteTeacherId || "",
      substituteTeacherName: subTeacherObj?.name || subRecord?.substituteTeacherId || "",
      reason: subRecord?.reason || lecture.cancelReason || "",
      studentCount: countStudents(className, sectionName),
      attendance,
      attendanceStatus,
      matchesFilter,
    };
  };

  const rows = periods.map((period) => {
    const isBreak = BREAK_TYPES.has(period.type);
    if (isBreak) {
      return { period, isBreak: true, cells: [] };
    }

    const cells = weekDates.map((wd) => {
      const hol = holidayByIso[wd.iso];
      if (hol?.isHoliday) {
        return {
          iso: wd.iso,
          dayName: wd.dayName,
          state: "HOLIDAY",
          holidayLabel: hol.label || hol.reason || "Holiday",
          entries: [],
        };
      }

      const daySubs = subsByIso[wd.iso] || [];
      const regMatches = regularLectures.filter(
        (l) =>
          l.day === wd.dayName &&
          overlapsPeriod(l.startTime || period.startTime, l.endTime || period.endTime, period.startTime, period.endTime)
      );
      const subInMatches = daySubs.filter(
        (s) =>
          String(s.substituteTeacherId) === String(teacherId) &&
          overlapsPeriod(s.startTime || period.startTime, s.endTime || period.endTime, period.startTime, period.endTime)
      );

      const entries = [];

      // Incoming substitution duties assigned TO this teacher
      subInMatches.forEach((s) => {
        const entry = buildLectureEntry({
          kind: "SUBSTITUTION",
          wd,
          period,
          lecture: {
            className: s.className,
            sectionName: s.sectionName,
            periodId: s.periodId,
            subjectId: s.subjectId,
            startTime: s.startTime || period.startTime,
            endTime: s.endTime || period.endTime,
          },
          subRecord: s,
        });
        entries.push(entry);
        dailyLecturesByIso[wd.iso].push(entry);
        substitutionDuties += 1;
        weeklyLectures += 1;
        hasAnyLectures = true;
      });

      // Regular lectures for this teacher (check if reassigned out or cancelled)
      regMatches.forEach((l) => {
        const subOut = daySubs.find(
          (s) =>
            String(s.originalTeacherId) === String(teacherId) &&
            s.className === l.className &&
            s.sectionName === l.sectionName &&
            s.periodId === l.periodId
        );
        const kind = subOut
          ? "REASSIGNED"
          : l.cancelled || l.status === "Cancelled"
          ? "CANCELLED"
          : "REGULAR";

        const entry = buildLectureEntry({
          kind,
          wd,
          period,
          lecture: l,
          subRecord: subOut || null,
        });
        entries.push(entry);
        dailyLecturesByIso[wd.iso].push(entry);
        if (kind === "REGULAR") {
          weeklyLectures += 1;
          hasAnyLectures = true;
        }
      });

      if (entries.length === 0) {
        freePeriods += 1;
        return {
          iso: wd.iso,
          dayName: wd.dayName,
          state: "FREE",
          entries: [],
        };
      }

      const primaryState = entries.some((e) => e.kind === "SUBSTITUTION")
        ? "SUBSTITUTION"
        : entries.some((e) => e.kind === "REGULAR")
        ? "REGULAR"
        : entries.some((e) => e.kind === "REASSIGNED")
        ? "REASSIGNED"
        : "CANCELLED";

      return {
        iso: wd.iso,
        dayName: wd.dayName,
        state: primaryState,
        entries,
      };
    });

    return { period, isBreak: false, cells };
  });

  // Sort daily lectures chronologically
  Object.keys(dailyLecturesByIso).forEach((iso) => {
    dailyLecturesByIso[iso].sort(
      (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
    );
  });

  // Calculate today's lectures (even if today is outside the currently navigated week)
  let todayLectures = 0;
  if (dailyLecturesByIso[todayIso]) {
    todayLectures = dailyLecturesByIso[todayIso].filter(
      (e) => e.kind === "REGULAR" || e.kind === "SUBSTITUTION"
    ).length;
  } else {
    const holToday = d.getHolidayDetails(todayIso, scope);
    if (!holToday?.isHoliday) {
      const todayDateObj = new Date(`${todayIso}T00:00:00`);
      const todayName = todayDateObj.toLocaleDateString("en-US", { weekday: "long" });
      const todaySubs = d.getSubstitutionsForDate(todayIso, scope) || [];
      const regToday = regularLectures.filter((l) => l.day === todayName && !l.cancelled && l.status !== "Cancelled");
      const activeReg = regToday.filter(
        (l) =>
          !todaySubs.some(
            (s) =>
              String(s.originalTeacherId) === String(teacherId) &&
              s.className === l.className &&
              s.sectionName === l.sectionName &&
              s.periodId === l.periodId
          )
      );
      const subInToday = todaySubs.filter((s) => String(s.substituteTeacherId) === String(teacherId));
      todayLectures = activeReg.length + subInToday.length;
    }
  }

  return {
    periodConfig,
    weekDates,
    rows,
    dailyLecturesByIso,
    summary: {
      todayLectures,
      weeklyLectures,
      freePeriods,
      substitutionDuties,
    },
    filterOptions: {
      classes: [...classSet].sort(),
      subjects: [...subjectMap.entries()]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    },
    hasAnyLectures,
  };
}
