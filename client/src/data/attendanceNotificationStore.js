const STORAGE_KEY = "ps_attendance_notifications_v1";
const listeners = new Set();

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { records: [] };
    const parsed = JSON.parse(raw);
    return { records: Array.isArray(parsed?.records) ? parsed.records : [] };
  } catch {
    return { records: [] };
  }
}

let state = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeNotificationStore(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function maskMobile(mobile) {
  const digits = String(mobile || "").replace(/\D/g, "");
  if (digits.length < 6) return "—";
  return `${digits.slice(0, 2)}${"*".repeat(Math.max(2, digits.length - 4))}${digits.slice(-2)}`;
}

export function hasValidMobile(mobile) {
  const digits = String(mobile || "").replace(/\D/g, "");
  return digits.length >= 10;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return "—";
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function buildAbsenteeMessage({ studentName, className, section, date, schoolName }) {
  const classSec = section ? `${className} - ${section}` : className;
  return `Dear Parent,

Your child ${studentName} from ${classSec} has been marked absent on ${formatDisplayDate(date)}. Kindly contact the school if this information is incorrect.

${schoolName || "Greenwood Public School"}`;
}

function sameScope(rec, scope) {
  if (!scope) return true;
  if (scope.branchId && rec.branchId && String(rec.branchId) !== String(scope.branchId)) return false;
  if (scope.academicYearId && rec.academicYearId && String(rec.academicYearId) !== String(scope.academicYearId)) return false;
  return true;
}

export function getNotificationHistory(scope) {
  return state.records
    .filter((r) => sameScope(r, scope))
    .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
}

export function getLatestNotification(scope, studentId, attendanceDate) {
  const matching = state.records
    .filter(
      (r) =>
        sameScope(r, scope) &&
        String(r.studentId) === String(studentId) &&
        String(r.attendanceDate) === String(attendanceDate)
    )
    .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
  return matching[0] || null;
}

/**
 * Simulated send: prevents duplicate SENT notifications for the same student & date.
 */
export function sendSimulatedNotifications({ scope, items, sentBy = "School Admin" }) {
  const nowIso = new Date().toISOString();
  const created = [];
  const skipped = [];

  items.forEach((item) => {
    const existing = getLatestNotification(scope, item.studentId, item.attendanceDate);
    if (existing && existing.status === "SENT") {
      skipped.push(item.studentId);
      return;
    }
    created.push({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      schoolId: String(scope.schoolId || "default-school"),
      branchId: String(scope.branchId || "main-campus"),
      academicYearId: String(scope.academicYearId || "ay-2026-27"),
      studentId: String(item.studentId),
      studentName: item.studentName,
      admissionNo: item.admissionNo,
      className: item.className,
      section: item.section,
      parentName: item.parentName,
      mobile: item.mobile,
      attendanceDate: String(item.attendanceDate),
      message: item.message,
      status: "SENT",
      sentAt: nowIso,
      sentBy,
      retryHistory: [],
    });
  });

  if (created.length > 0) {
    state = { ...state, records: [...created, ...state.records] };
    persist();
    notify();
  }
  return { sentCount: created.length, skippedCount: skipped.length };
}

export function retryFailedNotification(notificationId, { isStillAbsent }) {
  const idx = state.records.findIndex((r) => r.id === notificationId);
  if (idx === -1) throw new Error("Notification record not found.");
  if (!isStillAbsent) {
    throw new Error("Attendance has been updated. This student is no longer marked Absent.");
  }
  const nowIso = new Date().toISOString();
  const next = state.records.map((r) =>
    r.id === notificationId
      ? {
          ...r,
          status: "SENT",
          sentAt: nowIso,
          retryHistory: [...(r.retryHistory || []), { attemptedAt: nowIso, status: "SENT", note: "Simulated retry succeeded" }],
        }
      : r
  );
  state = { ...state, records: next };
  persist();
  notify();
}
