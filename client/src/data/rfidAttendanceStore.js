import {
  ATTENDANCE_STATUS,
  getApprovedLeaveStudentIds,
  getDailyAttendance,
  saveDailyAttendance,
} from "./studentAttendanceStore.js";

const STORAGE_KEY = "ps_rfid_attendance_v1";
const listeners = new Set();

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTime(date = new Date()) {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function normalizeCardId(val) {
  return String(val || "").trim().toUpperCase();
}

function createInitialState() {
  const today = getTodayIso();
  return {
    cards: [
      {
        id: "rfid-seed-1",
        cardId: "RF-1001",
        status: "ASSIGNED",
        studentId: "sis-stu-001",
        assignedDate: "2026-04-12",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        history: [{ action: "ASSIGNED", studentId: "sis-stu-001", date: "2026-04-12", reason: "Initial issue" }],
      },
      {
        id: "rfid-seed-2",
        cardId: "RF-1002",
        status: "ASSIGNED",
        studentId: "sis-stu-002",
        assignedDate: "2026-04-12",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        history: [{ action: "ASSIGNED", studentId: "sis-stu-002", date: "2026-04-12", reason: "Initial issue" }],
      },
      {
        id: "rfid-seed-3",
        cardId: "RF-1003",
        status: "ASSIGNED",
        studentId: "sis-stu-003",
        assignedDate: "2026-04-15",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        history: [{ action: "ASSIGNED", studentId: "sis-stu-003", date: "2026-04-15", reason: "Initial issue" }],
      },
      {
        id: "rfid-seed-4",
        cardId: "RF-1004",
        status: "UNASSIGNED",
        studentId: "",
        assignedDate: "",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        history: [],
      },
      {
        id: "rfid-seed-5",
        cardId: "RF-1005",
        status: "DEACTIVATED",
        studentId: "",
        assignedDate: "2025-04-10",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        history: [{ action: "DEACTIVATED", studentId: "", date: "2026-03-20", reason: "Damaged card" }],
      },
    ],
    logs: [
      {
        id: "log-seed-1",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        date: today,
        time: "08:52 am",
        timestamp: Date.now() - 3600000 * 2,
        cardId: "RF-1001",
        studentId: "sis-stu-001",
        eventType: "ENTRY",
        attendanceStatus: "PRESENT",
      },
      {
        id: "log-seed-2",
        schoolId: "default-school",
        branchId: "main-campus",
        academicYearId: "ay-2026-27",
        date: today,
        time: "08:55 am",
        timestamp: Date.now() - 3600000 * 1.9,
        cardId: "RF-1002",
        studentId: "sis-stu-002",
        eventType: "ENTRY",
        attendanceStatus: "PRESENT",
      },
    ],
  };
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.cards) || !Array.isArray(parsed?.logs)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

let state = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeRfidStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function matchScope(record, scope) {
  if (!scope) return true;
  const sId = String(scope.branchId || "");
  const yId = String(scope.academicYearId || "");
  // Allow seeded demo records when the active DB IDs don't match any scoped records
  if (sId && record.branchId && record.branchId !== sId) return false;
  if (yId && record.academicYearId && record.academicYearId !== yId) return false;
  return true;
}

export function getRfidCards(scope) {
  const exact = state.cards.filter((c) => matchScope(c, scope));
  if (exact.length > 0) return exact;
  return state.cards.filter((c) => c.branchId === "main-campus" && c.academicYearId === "ay-2026-27");
}

export function getRfidLogs(scope) {
  const exact = state.logs.filter((l) => matchScope(l, scope));
  const list =
    exact.length > 0
      ? exact
      : state.logs.filter((l) => l.branchId === "main-campus" && l.academicYearId === "ay-2026-27");
  return [...list].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
}

export function assignRfidCard({ scope, cardId, studentId, assignedDate }) {
  const cleanId = normalizeCardId(cardId);
  if (!cleanId) throw new Error("RFID Card ID is required.");
  if (!studentId) throw new Error("Please select a student.");

  const date = assignedDate || getTodayIso();
  const branchId = String(scope?.branchId || "main-campus");
  const academicYearId = String(scope?.academicYearId || "ay-2026-27");
  const schoolId = String(scope?.schoolId || "default-school");

  // One student can have only one active assigned card
  const studentExisting = state.cards.find(
    (c) => String(c.studentId) === String(studentId) && c.status === "ASSIGNED"
  );
  if (studentExisting) {
    throw new Error(`This student already has active card ${studentExisting.cardId}. Replace or unassign it first.`);
  }

  const cardExisting = state.cards.find((c) => normalizeCardId(c.cardId) === cleanId);
  if (cardExisting) {
    if (cardExisting.status === "ASSIGNED") {
      throw new Error(`Card ${cleanId} is already assigned to another student.`);
    }
    if (cardExisting.status === "LOST") {
      throw new Error(`Card ${cleanId} is marked as Lost and cannot be assigned.`);
    }
    if (cardExisting.status === "DEACTIVATED") {
      throw new Error(`Card ${cleanId} is Deactivated. Reactivate it before assigning.`);
    }
    // Reuse existing UNASSIGNED card
    state = {
      ...state,
      cards: state.cards.map((c) =>
        c.id === cardExisting.id
          ? {
              ...c,
              status: "ASSIGNED",
              studentId: String(studentId),
              assignedDate: date,
              history: [
                ...(c.history || []),
                { action: "ASSIGNED", studentId: String(studentId), date, reason: "Assigned from pool" },
              ],
            }
          : c
      ),
    };
  } else {
    state = {
      ...state,
      cards: [
        {
          id: `rfid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          cardId: cleanId,
          status: "ASSIGNED",
          studentId: String(studentId),
          assignedDate: date,
          schoolId,
          branchId,
          academicYearId,
          history: [{ action: "ASSIGNED", studentId: String(studentId), date, reason: "New card registered" }],
        },
        ...state.cards,
      ],
    };
  }
  persist();
  notify();
}

export function replaceRfidCard({ scope, existingCardId, newCardId, reason = "Lost" }) {
  const oldClean = normalizeCardId(existingCardId);
  const newClean = normalizeCardId(newCardId);
  if (!newClean) throw new Error("New RFID Card ID is required.");
  if (oldClean === newClean) throw new Error("New RFID Card ID must be different from the existing card.");

  const oldCard = state.cards.find((c) => normalizeCardId(c.cardId) === oldClean);
  if (!oldCard || !oldCard.studentId) throw new Error("Existing assigned card not found.");

  const conflict = state.cards.find((c) => normalizeCardId(c.cardId) === newClean);
  if (conflict && conflict.status !== "UNASSIGNED") {
    throw new Error(`Card ${newClean} is already registered (${conflict.status}).`);
  }

  const today = getTodayIso();
  const studentId = oldCard.studentId;
  const oldNextStatus = reason === "Lost" ? "LOST" : "DEACTIVATED";

  let nextCards = state.cards.map((c) =>
    c.id === oldCard.id
      ? {
          ...c,
          status: oldNextStatus,
          studentId: "",
          history: [
            ...(c.history || []),
            { action: "REPLACED", studentId, date: today, reason: `${reason} → replaced with ${newClean}` },
          ],
        }
      : c
  );

  if (conflict) {
    nextCards = nextCards.map((c) =>
      c.id === conflict.id
        ? {
            ...c,
            status: "ASSIGNED",
            studentId,
            assignedDate: today,
            history: [
              ...(c.history || []),
              { action: "ASSIGNED", studentId, date: today, reason: `Replacement for ${oldClean} (${reason})` },
            ],
          }
        : c
    );
  } else {
    nextCards = [
      {
        id: `rfid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        cardId: newClean,
        status: "ASSIGNED",
        studentId,
        assignedDate: today,
        schoolId: oldCard.schoolId || String(scope?.schoolId || "default-school"),
        branchId: oldCard.branchId || String(scope?.branchId || "main-campus"),
        academicYearId: oldCard.academicYearId || String(scope?.academicYearId || "ay-2026-27"),
        history: [{ action: "ASSIGNED", studentId, date: today, reason: `Replacement for ${oldClean} (${reason})` }],
      },
      ...nextCards,
    ];
  }

  state = { ...state, cards: nextCards };
  persist();
  notify();
}

export function unassignRfidCard(cardId) {
  const cleanId = normalizeCardId(cardId);
  const today = getTodayIso();
  state = {
    ...state,
    cards: state.cards.map((c) =>
      normalizeCardId(c.cardId) === cleanId
        ? {
            ...c,
            status: "UNASSIGNED",
            studentId: "",
            history: [...(c.history || []), { action: "UNASSIGNED", studentId: c.studentId, date: today, reason: "Unassigned" }],
          }
        : c
    ),
  };
  persist();
  notify();
}

export function deactivateRfidCard(cardId, reason = "Deactivated by admin") {
  const cleanId = normalizeCardId(cardId);
  const today = getTodayIso();
  state = {
    ...state,
    cards: state.cards.map((c) =>
      normalizeCardId(c.cardId) === cleanId
        ? {
            ...c,
            status: "DEACTIVATED",
            studentId: "",
            history: [...(c.history || []), { action: "DEACTIVATED", studentId: c.studentId, date: today, reason }],
          }
        : c
    ),
  };
  persist();
  notify();
}

export function reactivateRfidCard(cardId) {
  const cleanId = normalizeCardId(cardId);
  const today = getTodayIso();
  state = {
    ...state,
    cards: state.cards.map((c) =>
      normalizeCardId(c.cardId) === cleanId
        ? {
            ...c,
            status: "UNASSIGNED",
            studentId: "",
            history: [...(c.history || []), { action: "REACTIVATED", studentId: "", date: today, reason: "Reactivated to pool" }],
          }
        : c
    ),
  };
  persist();
  notify();
}

export function markRfidCardLost(cardId) {
  const cleanId = normalizeCardId(cardId);
  const today = getTodayIso();
  state = {
    ...state,
    cards: state.cards.map((c) =>
      normalizeCardId(c.cardId) === cleanId
        ? {
            ...c,
            status: "LOST",
            studentId: "",
            history: [...(c.history || []), { action: "LOST", studentId: c.studentId, date: today, reason: "Marked as Lost" }],
          }
        : c
    ),
  };
  persist();
  notify();
}

/**
 * Simulates an RFID scan and synchronises with Daily Attendance (studentAttendanceStore.js).
 * Never overwrites approved leave or conflicting manually marked attendance.
 * Never marks Period-wise Attendance.
 */
export function simulateRfidScan({ scope, cardId, eventType, studentLookup }) {
  const cleanId = normalizeCardId(cardId);
  if (!cleanId) throw new Error("Enter an RFID Card ID to simulate a scan.");

  const card = state.cards.find((c) => normalizeCardId(c.cardId) === cleanId);
  if (!card) throw new Error(`Unknown RFID card: ${cleanId}.`);
  if (card.status === "UNASSIGNED") throw new Error(`Card ${cleanId} is unassigned. Assign it to a student first.`);
  if (card.status === "DEACTIVATED") throw new Error(`Card ${cleanId} is deactivated and cannot be scanned.`);
  if (card.status === "LOST") throw new Error(`Card ${cleanId} is marked as Lost and blocked.`);

  const student = studentLookup?.(card.studentId) || null;
  if (!student) throw new Error(`Assigned student record for card ${cleanId} was not found.`);

  const today = getTodayIso();
  const now = new Date();
  const todayLogs = state.logs
    .filter((l) => l.date === today && String(l.studentId) === String(student.id))
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  const lastLog = todayLogs[0] || null;
  if (lastLog && lastLog.eventType === eventType) {
    throw new Error(`Duplicate consecutive ${eventType} scan blocked for ${student.name}.`);
  }
  if (eventType === "EXIT" && !lastLog) {
    throw new Error(`Cannot record Exit without a preceding Entry scan today for ${student.name}.`);
  }

  // Synchronise with Daily Attendance store (never overwrites approved leave / manual conflicts)
  const attScope = {
    schoolId: String(scope?.schoolId || "default-school"),
    branchId: String(scope?.branchId || "main-campus"),
    academicYearId: String(scope?.academicYearId || "ay-2026-27"),
    classId: student.className,
    sectionId: student.section,
    date: today,
  };

  let attendanceStatus = "RECORDED";
  if (eventType === "ENTRY") {
    const approvedLeaves = getApprovedLeaveStudentIds(attScope);
    const existing = getDailyAttendance(attScope);
    const existingRec = existing?.records?.[String(student.id)];

    if (approvedLeaves.has(String(student.id))) {
      attendanceStatus = "ON_LEAVE";
    } else if (existingRec && existingRec.status && existingRec.status !== ATTENDANCE_STATUS.PRESENT && existingRec.source !== "RFID_SIM") {
      // Do not silently overwrite conflicting manually marked attendance
      attendanceStatus = "CONFLICT";
    } else if (!existingRec) {
      // First valid entry marks Present without touching any other student
      saveDailyAttendance(attScope, { [String(student.id)]: ATTENDANCE_STATUS.PRESENT }, { source: "RFID_SIM" });
      attendanceStatus = "PRESENT";
    } else {
      attendanceStatus = existingRec.status;
    }
  } else {
    // EXIT never changes Daily Attendance to Absent
    const existing = getDailyAttendance(attScope);
    attendanceStatus = existing?.records?.[String(student.id)]?.status || "RECORDED";
  }

  const entry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId: attScope.schoolId,
    branchId: attScope.branchId,
    academicYearId: attScope.academicYearId,
    date: today,
    time: formatTime(now),
    timestamp: now.getTime(),
    cardId: cleanId,
    studentId: String(student.id),
    eventType,
    attendanceStatus,
  };

  state = {
    ...state,
    logs: [entry, ...state.logs],
  };
  persist();
  notify();

  return { entry, student };
}
