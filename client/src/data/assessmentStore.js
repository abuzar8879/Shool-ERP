import { useEffect, useState } from "react";

export const ASSESSMENT_CLASSES = ["Nursery", "KG-1", "Class 1", "Class 2", "Class 3"];
export const ASSESSMENT_TYPES = ["Entrance Test", "Interview"];

const INITIAL_SLOTS = [
  {
    id: "S001",
    className: "Class 1",
    assessmentType: "Entrance Test",
    date: "2026-12-28",
    startTime: "10:00",
    endTime: "11:00",
    mode: "Offline",
    venue: "Room 101, Main Block",
    meetingLink: "",
    instructions: "Bring pencil, eraser, and application receipt.",
    maxStudents: 5,
    maxMarks: 100,
    status: "UPCOMING",
  },
  {
    id: "S002",
    className: "Class 1",
    assessmentType: "Interview",
    date: "2026-12-30",
    startTime: "11:00",
    endTime: "12:00",
    mode: "Online",
    venue: "",
    meetingLink: "https://meet.powerstudent.demo/s002",
    instructions: "Join 10 minutes early with parent/guardian.",
    maxStudents: 5,
    maxMarks: 50,
    status: "UPCOMING",
  },
  {
    id: "S003",
    className: "Class 2",
    assessmentType: "Entrance Test",
    date: "2026-12-22",
    startTime: "09:00",
    endTime: "10:00",
    mode: "Offline",
    venue: "Examination Hall A",
    meetingLink: "",
    instructions: "Reporting time 08:45 AM.",
    maxStudents: 5,
    maxMarks: 100,
    status: "COMPLETED",
  },
];

// 5 realistic verified demo students used across Assign Slot, Marks Entry & Reports
const INITIAL_STUDENTS = [
  {
    id: "stu-1",
    applicationNo: "APP-2026-001",
    name: "Aarav Sharma",
    initials: "AS",
    avatarBg: "#DBEAFE",
    avatarColor: "#1D4ED8",
    className: "Class 1",
    documentsVerified: true,
    applicationStatus: "UNDER_REVIEW",
    requiresEntranceTest: true,
    requiresInterview: true,
  },
  {
    id: "stu-2",
    applicationNo: "APP-2026-002",
    name: "Ananya Patel",
    initials: "AP",
    avatarBg: "#DCFCE7",
    avatarColor: "#15803D",
    className: "Class 1",
    documentsVerified: true,
    applicationStatus: "UNDER_REVIEW",
    requiresEntranceTest: true,
    requiresInterview: true,
  },
  {
    id: "stu-3",
    applicationNo: "APP-2026-003",
    name: "Rohan Verma",
    initials: "RV",
    avatarBg: "#FEF3C7",
    avatarColor: "#B45309",
    className: "Class 1",
    documentsVerified: true,
    applicationStatus: "UNDER_REVIEW",
    requiresEntranceTest: true,
    requiresInterview: true,
  },
  {
    id: "stu-4",
    applicationNo: "APP-2026-004",
    name: "Diya Nair",
    initials: "DN",
    avatarBg: "#F3E8FF",
    avatarColor: "#7E22CE",
    className: "Class 1",
    documentsVerified: true,
    applicationStatus: "UNDER_REVIEW",
    requiresEntranceTest: true,
    requiresInterview: true,
  },
  {
    id: "stu-5",
    applicationNo: "APP-2026-005",
    name: "Kabir Khan",
    initials: "KK",
    avatarBg: "#E0E7FF",
    avatarColor: "#4338CA",
    className: "Class 1",
    documentsVerified: true,
    applicationStatus: "UNDER_REVIEW",
    requiresEntranceTest: true,
    requiresInterview: true,
  },
];

// Initial slot assignments & results:
// - S001 (Class 1 Entrance Test, 2/5): Diya Nair & Kabir Khan assigned (Unassigned: Aarav, Ananya, Rohan)
// - S002 (Class 1 Interview, 0/5): none assigned
// - S003 (Class 2 Entrance Test, 5/5): 5 demo results matching Marks Entry & Reports tables
const INITIAL_ASSIGNMENTS = [
  // S001 assignments
  { id: "asg-s1-4", slotId: "S001", studentId: "stu-4", attendance: "Present", marks: "", remarks: "", resultStatus: "Pending" },
  { id: "asg-s1-5", slotId: "S001", studentId: "stu-5", attendance: "Present", marks: "", remarks: "", resultStatus: "Pending" },
  // S003 completed slot assignments & results
  { id: "asg-s3-1", slotId: "S003", studentId: "stu-1", attendance: "Present", marks: "85", remarks: "Good", resultStatus: "Completed" },
  { id: "asg-s3-2", slotId: "S003", studentId: "stu-2", attendance: "Present", marks: "90", remarks: "Excellent", resultStatus: "Completed" },
  { id: "asg-s3-3", slotId: "S003", studentId: "stu-3", attendance: "Absent", marks: "", remarks: "", resultStatus: "Absent" },
  { id: "asg-s3-4", slotId: "S003", studentId: "stu-4", attendance: "Present", marks: "88", remarks: "Good", resultStatus: "Completed" },
  { id: "asg-s3-5", slotId: "S003", studentId: "stu-5", attendance: "Present", marks: "", remarks: "", resultStatus: "Pending" },
];

let state = {
  slots: INITIAL_SLOTS.map((s) => ({ ...s })),
  students: INITIAL_STUDENTS.map((s) => ({ ...s })),
  assignments: INITIAL_ASSIGNMENTS.map((a) => ({ ...a })),
};

const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function getAssessmentState() {
  return state;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return "";
  const [hh, mm] = String(timeStr).split(":").map(Number);
  if (!Number.isFinite(hh)) return timeStr;
  const period = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 || 12;
  return mm ? `${h12}:${String(mm).padStart(2, "0")} ${period}` : `${h12} ${period}`;
}

export function formatDateShort(dateStr) {
  if (!dateStr) return "";
  const [y, m, d] = String(dateStr).split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!y || !m || !d) return dateStr;
  return `${d} ${months[m - 1]} ${y}`;
}

export function getNextSlotId() {
  const nums = state.slots
    .map((s) => Number(String(s.id).replace(/\D/g, "")))
    .filter((n) => Number.isFinite(n));
  const next = nums.length ? Math.max(...nums) + 1 : 1;
  return `S${String(next).padStart(3, "0")}`;
}

export function getSlotAssignedCount(slotId) {
  return state.assignments.filter((a) => a.slotId === slotId).length;
}

export function createAssessmentSlot(payload) {
  const id = getNextSlotId();
  const newSlot = {
    id,
    className: payload.className,
    assessmentType: payload.assessmentType,
    date: payload.date,
    startTime: payload.startTime,
    endTime: payload.endTime,
    mode: payload.mode,
    venue: payload.mode === "Offline" ? payload.venue.trim() : "",
    meetingLink: payload.mode === "Online" ? payload.meetingLink.trim() : "",
    instructions: (payload.instructions || "").trim(),
    maxStudents: Number(payload.maxStudents),
    maxMarks: payload.assessmentType === "Interview" ? 50 : 100,
    status: "UPCOMING",
  };
  state = { ...state, slots: [newSlot, ...state.slots] };
  notify();
  return newSlot;
}

export function updateAssessmentSlot(slotId, payload) {
  const assignedCount = getSlotAssignedCount(slotId);
  if (Number(payload.maxStudents) < assignedCount) {
    throw new Error(`Maximum students cannot be less than currently assigned (${assignedCount}).`);
  }
  state = {
    ...state,
    slots: state.slots.map((s) =>
      s.id === slotId
        ? {
            ...s,
            className: payload.className,
            assessmentType: payload.assessmentType,
            date: payload.date,
            startTime: payload.startTime,
            endTime: payload.endTime,
            mode: payload.mode,
            venue: payload.mode === "Offline" ? payload.venue.trim() : "",
            meetingLink: payload.mode === "Online" ? payload.meetingLink.trim() : "",
            instructions: (payload.instructions || "").trim(),
            maxStudents: Number(payload.maxStudents),
            maxMarks: payload.assessmentType === "Interview" ? 50 : 100,
          }
        : s
    ),
  };
  notify();
}

export function assignStudentsToSlot(slotId, studentIds) {
  const slot = state.slots.find((s) => s.id === slotId);
  if (!slot) throw new Error("Selected slot not found.");

  const uniqueIds = [...new Set(studentIds)];
  const currentInSlot = state.assignments.filter((a) => a.slotId === slotId);
  const currentStudentSet = new Set(currentInSlot.map((a) => a.studentId));
  const newlyAdded = uniqueIds.filter((id) => !currentStudentSet.has(id));

  if (currentInSlot.length + newlyAdded.length > slot.maxStudents) {
    throw new Error(
      `Only ${Math.max(0, slot.maxStudents - currentInSlot.length)} place(s) remaining in ${slot.id}.`
    );
  }

  // Prevent duplicate assignment to another slot of the SAME assessment type
  const sameTypeSlotIds = new Set(
    state.slots
      .filter((s) => s.assessmentType === slot.assessmentType && s.id !== slot.id)
      .map((s) => s.id)
  );
  const filteredAssignments = state.assignments.filter(
    (a) => !(sameTypeSlotIds.has(a.slotId) && newlyAdded.includes(a.studentId))
  );

  const additions = newlyAdded.map((studentId) => ({
    id: `asg-${slotId}-${studentId}-${Date.now()}`,
    slotId,
    studentId,
    attendance: "Present",
    marks: "",
    remarks: "",
    resultStatus: "Pending",
  }));

  state = { ...state, assignments: [...filteredAssignments, ...additions] };
  notify();
  return newlyAdded.length;
}

export function reassignStudentSlot(studentId, fromSlotId, toSlotId) {
  const targetSlot = state.slots.find((s) => s.id === toSlotId);
  if (!targetSlot) throw new Error("Target slot not found.");
  const targetCount = getSlotAssignedCount(toSlotId);
  if (targetCount >= targetSlot.maxStudents) {
    throw new Error(`Slot ${targetSlot.id} is already full (${targetCount}/${targetSlot.maxStudents}).`);
  }
  state = {
    ...state,
    assignments: state.assignments.map((a) =>
      a.studentId === studentId && a.slotId === fromSlotId
        ? { ...a, slotId: toSlotId }
        : a
    ),
  };
  notify();
}

export function saveSlotResults(slotId, updates) {
  const updateByStudent = new Map(updates.map((u) => [u.studentId, u]));
  const nextAssignments = state.assignments.map((a) => {
    if (a.slotId !== slotId) return a;
    const u = updateByStudent.get(a.studentId);
    if (!u) return a;
    const attendance = u.attendance === "Absent" ? "Absent" : "Present";
    const marks = attendance === "Absent" ? "" : String(u.marks ?? "").trim();
    const remarks = attendance === "Absent" ? "" : String(u.remarks ?? "").trim();
    const resultStatus =
      attendance === "Absent"
        ? "Absent"
        : marks !== ""
        ? "Completed"
        : "Pending";
    return { ...a, attendance, marks, remarks, resultStatus };
  });

  const slotAssignments = nextAssignments.filter((a) => a.slotId === slotId);
  const allResolved =
    slotAssignments.length > 0 &&
    slotAssignments.every((a) => a.resultStatus === "Completed" || a.resultStatus === "Absent");

  state = {
    ...state,
    assignments: nextAssignments,
    slots: state.slots.map((s) =>
      s.id === slotId && allResolved ? { ...s, status: "COMPLETED" } : s
    ),
  };
  notify();
}

export function useAssessmentStore() {
  const [snapshot, setSnapshot] = useState(state);
  useEffect(() => {
    listeners.add(setSnapshot);
    return () => listeners.delete(setSnapshot);
  }, []);
  return snapshot;
}
