/**
 * Temporary shared demo timetable dataset for Period-wise Attendance.
 * Prepared for future replacement by the Timetable module.
 */

import { getTeacherBySubject } from "./subjectTeacherAllocationStore.js";
import { getTimetableByDate, getPeriodSettings } from "./timetableStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";
import { getSubstitutionForSlot } from "./substitutionStore.js";

const PERIOD_TIMINGS = [
  { periodNo: 1, periodId: "P1", label: "Period 1", startTime: "09:00 AM", endTime: "09:45 AM" },
  { periodNo: 2, periodId: "P2", label: "Period 2", startTime: "09:45 AM", endTime: "10:30 AM" },
  { periodNo: 3, periodId: "P3", label: "Period 3", startTime: "10:45 AM", endTime: "11:30 AM" },
  { periodNo: 4, periodId: "P4", label: "Period 4", startTime: "11:30 AM", endTime: "12:15 PM" },
  { periodNo: 5, periodId: "P5", label: "Period 5", startTime: "12:45 PM", endTime: "01:30 PM" },
  { periodNo: 6, periodId: "P6", label: "Period 6", startTime: "01:30 PM", endTime: "02:15 PM" },
];

const SUBJECT_POOL = [
  { id: "sub-eng", name: "English", teacherId: "tch-001", teacherName: "Priya Shah" },
  { id: "sub-math", name: "Mathematics", teacherId: "tch-002", teacherName: "Rakesh Kulkarni" },
  { id: "sub-sci", name: "Science", teacherId: "tch-003", teacherName: "Meena Deshmukh" },
  { id: "sub-hin", name: "Hindi", teacherId: "tch-004", teacherName: "Sunita Joshi" },
  { id: "sub-evs", name: "EVS", teacherId: "tch-005", teacherName: "Anjali Patil" },
  { id: "sub-comp", name: "Computer", teacherId: "tch-006", teacherName: "Vikram Nair" },
  { id: "sub-sst", name: "Social Studies", teacherId: "tch-007", teacherName: "Deepa Menon" },
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function getDayNameFromDate(isoDate) {
  if (!isoDate) return "Monday";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "Monday";
  return DAYS[d.getDay()] || "Monday";
}

function stableHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) % 1000;
  }
  return h;
}

export function getAllSubjects() {
  return SUBJECT_POOL.map((s) => ({ ...s }));
}

export function getPeriodsForSchedule({ className = "Class 1", section = "A", date = "", scope = {} }) {
  const day = getDayNameFromDate(date);

  // Use published timetable when available!
  const published = getTimetableByDate({ className, sectionName: section, dateIso: date, scope });
  if (published && Array.isArray(published.entries)) {
    const cfg = getPeriodSettings(scope, className);
    const dayPeriods = cfg.periods
      .filter((p) => !["Short Break", "Lunch Break"].includes(p.type))
      .map((p, idx) => {
        const entry = published.entries.find((e) => e.day === day && e.periodId === p.id);
        if (!entry) return null;
        const sub = getSubjectById(entry.subjectId);
        const substitution = getSubstitutionForSlot({ scope, date, className, sectionName: section, periodId: p.id });
        const effectiveTeacherId = substitution ? substitution.substituteTeacherId : entry.teacherId;
        const tch = getTeacherById(effectiveTeacherId);
        return {
          className,
          section,
          day,
          periodNo: idx + 1,
          periodId: p.id,
          label: p.name,
          startTime: p.startTime,
          endTime: p.endTime,
          subjectId: entry.subjectId,
          subject: sub?.name || entry.subjectId,
          teacherId: effectiveTeacherId,
          teacherName: tch?.name || effectiveTeacherId,
          isSubstituted: Boolean(substitution),
          originalTeacherId: substitution ? entry.teacherId : "",
          source: "PUBLISHED_TIMETABLE",
        };
      })
      .filter(Boolean);
    if (dayPeriods.length > 0) return dayPeriods;
  }

  const offset = stableHash(`${className}-${section}-${day}`);
  return PERIOD_TIMINGS.map((slot, idx) => {
    const sub = SUBJECT_POOL[(idx + offset) % SUBJECT_POOL.length];
    const allocated = getTeacherBySubject(className, section, sub.id, scope)
      || getTeacherBySubject(className, section, sub.name, scope);
    return {
      className,
      section,
      day,
      periodNo: slot.periodNo,
      periodId: slot.periodId,
      label: slot.label,
      startTime: slot.startTime,
      endTime: slot.endTime,
      subjectId: sub.id,
      subject: sub.name,
      teacherId: allocated ? allocated.id : sub.teacherId,
      teacherName: allocated ? allocated.name : sub.teacherName,
    };
  });
}

export function getTimetableEntry({ className, section, date, periodId, scope = {} }) {
  const list = getPeriodsForSchedule({ className, section, date, scope });
  return list.find((item) => item.periodId === periodId) || null;
}
