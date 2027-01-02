/**
 * Student Login – My Transport Phase 1 (FRONTEND UI ONLY demo store).
 * Field names and relationships mirror the Admin Login Transport Management modules:
 *  - transportStore.js (vehicles, drivers, attendants, routes, stops, allocations)
 *  - StudentTransportAllocationPage.jsx
 *  - GPSTrackingPage.jsx
 *
 * No backend, API, database, real GPS, or real notifications are used.
 */

const NOTIF_STORAGE_KEY = "ps_student_transport_notifs_v1";
const TRACKING_STORAGE_KEY = "ps_student_transport_tracking_v1";
const CHANGE_EVENT = "ps:student-transport-change";

export const STUDENT_TRANSPORT_ASSIGNMENT = Object.freeze({
  student: {
    studentName: "Rahul Sharma",
    admissionNo: "ADM-2026-005",
    academicYear: "2026–27",
    className: "5",
    section: "A",
  },
  transportType: "Both Pickup & Drop", // Matches Admin options: Both Pickup & Drop | Pickup Only | Drop Only
  status: "Active",
  allocatedDate: "2026-06-15",
  vehicle: {
    regNo: "MH12AB1234",
    vehicleType: "Bus",
    manufacturer: "Tata",
    model: "Starbus Ultra",
    seatingCapacity: 48,
    fuelType: "Diesel",
    colour: "Yellow",
    gpsInstalled: "Yes",
    status: "Active",
  },
  driver: {
    name: "Rajesh Patil",
    employeeId: "TRN-DRV-005",
    mobile: "+91 98111 23005",
    licenceNo: "MH12-DRV-2025-5105",
    experienceYears: 8,
  },
  attendant: {
    name: "Sunita More",
    employeeId: "TRN-ATT-001",
    mobile: "+91 98222 31001",
    dutyType: "Both",
  },
  route: {
    routeCode: "R-05",
    routeName: "City Centre to Greenwood School",
    startPoint: "City Centre",
    destination: "School Main Gate",
    distanceKm: 11.4,
    durationMinutes: 40,
    morningDeparture: "07:20",
    schoolArrival: "08:00",
    schoolDeparture: "14:00",
    afternoonFinalDrop: "14:40",
    workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    pickupPoint: "City Centre",
    dropPoint: "School Main Gate",
    morningPickupTime: "07:20",
    afternoonDropTime: "14:35",
    status: "Active",
  },
  stops: [
    {
      id: "r05-s01",
      stopCode: "R05-S01",
      sequence: 1,
      dropSequence: 5,
      stopName: "City Centre",
      landmark: "City Centre Main Square",
      stopType: "Pickup & Drop",
      pickupTime: "07:20",
      dropTime: "14:35",
      distanceKm: 0,
      isPickup: true,
      isDrop: false,
      x: 10,
      y: 72,
    },
    {
      id: "r05-s02",
      stopCode: "R05-S02",
      sequence: 2,
      dropSequence: 4,
      stopName: "Station Road",
      landmark: "Near Railway Overbridge",
      stopType: "Pickup & Drop",
      pickupTime: "07:30",
      dropTime: "14:26",
      distanceKm: 3.1,
      isPickup: false,
      isDrop: false,
      x: 31,
      y: 52,
    },
    {
      id: "r05-s03",
      stopCode: "R05-S03",
      sequence: 3,
      dropSequence: 3,
      stopName: "Civil Hospital Chowk",
      landmark: "Opposite Metro Gate 2",
      stopType: "Pickup & Drop",
      pickupTime: "07:40",
      dropTime: "14:18",
      distanceKm: 6.2,
      isPickup: false,
      isDrop: false,
      x: 52,
      y: 62,
    },
    {
      id: "r05-s04",
      stopCode: "R05-S04",
      sequence: 4,
      dropSequence: 2,
      stopName: "Central Park Corner",
      landmark: "East Park Signal",
      stopType: "Pickup & Drop",
      pickupTime: "07:50",
      dropTime: "14:09",
      distanceKm: 9.0,
      isPickup: false,
      isDrop: false,
      x: 72,
      y: 40,
    },
    {
      id: "r05-s05",
      stopCode: "R05-S05",
      sequence: 5,
      dropSequence: 1,
      stopName: "School Main Gate",
      landmark: "Greenwood Public School",
      stopType: "School",
      pickupTime: "08:00",
      dropTime: "14:00",
      distanceKm: 11.4,
      isPickup: false,
      isDrop: true,
      x: 90,
      y: 26,
    },
  ],
});

export const SIMULATED_TRACKING_STATES = Object.freeze([
  {
    id: "not-started",
    label: "Bus Not Started",
    tone: "slate",
    color: "#475569",
    bg: "#f1f5f9",
    border: "#cbd5e1",
    progressPercent: 0,
    stopIndex: 0,
    currentLocation: "At Transport Depot (Simulated)",
    etaText: "Scheduled 07:20 AM (Demo)",
    lastUpdated: "Today, 07:05 AM",
    summary: "The trip has not started yet. Bus is scheduled to depart from City Centre at 07:20 AM.",
  },
  {
    id: "on-the-way",
    label: "On the Way",
    tone: "blue",
    color: "#1d4ed8",
    bg: "#eff6ff",
    border: "#bfdbfe",
    progressPercent: 45,
    stopIndex: 1,
    currentLocation: "Approaching Civil Hospital Chowk (Simulated)",
    etaText: "Approx. 10 mins (Demo)",
    lastUpdated: "Today, 07:34 AM",
    summary: "Bus MH12AB1234 is running smoothly on Route R-05 (simulated progress).",
  },
  {
    id: "near-pickup",
    label: "Near Your Pickup Point",
    tone: "amber",
    color: "#b45309",
    bg: "#fffbeb",
    border: "#fde68a",
    progressPercent: 18,
    stopIndex: 0.4,
    currentLocation: "200 m from City Centre (Simulated)",
    etaText: "Approx. 3 mins (Demo)",
    lastUpdated: "Today, 07:17 AM",
    summary: "Please be ready at City Centre. Simulated bus marker is approaching your pickup point.",
  },
  {
    id: "reached-school",
    label: "Reached School",
    tone: "green",
    color: "#15803d",
    bg: "#f0fdf4",
    border: "#bbf7d0",
    progressPercent: 100,
    stopIndex: 4,
    currentLocation: "School Main Gate (Simulated)",
    etaText: "Arrived (Demo)",
    lastUpdated: "Today, 07:58 AM",
    summary: "Morning trip reached Greenwood Public School Main Gate (simulated).",
  },
  {
    id: "trip-completed",
    label: "Trip Completed",
    tone: "indigo",
    color: "#4338ca",
    bg: "#eef2ff",
    border: "#c7d2fe",
    progressPercent: 100,
    stopIndex: 4,
    currentLocation: "Completed & Parked (Simulated)",
    etaText: "Trip Ended (Demo)",
    lastUpdated: "Today, 02:42 PM",
    summary: "Today's scheduled trip on Route R-05 has been completed (simulated).",
  },
]);

export const INITIAL_TRANSPORT_NOTIFICATIONS = [
  {
    id: "trn-notif-1",
    title: "Bus arriving at pickup point shortly",
    message: "Your bus will arrive at the pickup point shortly. Please reach City Centre 5 minutes early with your school ID card.",
    dateTime: "2027-01-02T07:16:00",
    vehicleNo: "MH12AB1234",
    routeCode: "R-05",
    category: "Arrival Alert",
    read: false,
  },
  {
    id: "trn-notif-2",
    title: "Bus route timing has changed",
    message: "Bus route timing has changed. Morning pickup at City Centre is now scheduled for 07:20 AM instead of 07:25 AM starting Monday.",
    dateTime: "2027-01-01T16:40:00",
    vehicleNo: "MH12AB1234",
    routeCode: "R-05",
    category: "Schedule Update",
    read: false,
  },
  {
    id: "trn-notif-3",
    title: "Bus has started today's trip",
    message: "Your bus has started today's trip from the depot on Route R-05. Simulated status can be viewed on the Live Bus Tracking page.",
    dateTime: "2027-01-02T07:05:00",
    vehicleNo: "MH12AB1234",
    routeCode: "R-05",
    category: "Trip Update",
    read: true,
  },
  {
    id: "trn-notif-4",
    title: "Transport holiday notice",
    message: "Transport service will not operate on the school holiday. Regular pickup and drop schedules resume on the next working day.",
    dateTime: "2026-12-30T11:20:00",
    vehicleNo: "MH12AB1234",
    routeCode: "R-05",
    category: "Holiday Notice",
    read: true,
  },
  {
    id: "trn-notif-5",
    title: "Bus has reached the school",
    message: "Your bus has reached the school at School Main Gate safely. Morning trip for Route R-05 is complete.",
    dateTime: "2027-01-02T07:58:00",
    vehicleNo: "MH12AB1234",
    routeCode: "R-05",
    category: "Trip Update",
    read: false,
  },
];

export function formatTransportTime(value) {
  if (!value) return "—";
  const [hour, minute] = String(value).split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${hour >= 12 ? "PM" : "AM"}`;
}

export function formatTransportDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(iso);
  }
}

/**
 * Resolves the Student Information block using logged-in student context when available,
 * cleanly falling back to the Phase 1 Rahul Sharma demo record.
 */
export function resolveStudentTransportInfo(selectedApp = null, studentSession = null) {
  const base = STUDENT_TRANSPORT_ASSIGNMENT.student;
  const studentName = selectedApp?.applicantName || studentSession?.fullName || base.studentName;
  const admissionNo = selectedApp?.applicationNo || selectedApp?.admissionNo || base.admissionNo;
  const academicYear = selectedApp?.academicYear || base.academicYear;
  const className = selectedApp?.className || base.className;
  const section = selectedApp?.section || base.section;
  return {
    studentName,
    admissionNo,
    academicYear,
    className,
    section,
    isFallbackDemo: !(selectedApp?.applicantName || studentSession?.fullName),
  };
}

function emitChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  }
}

export function subscribeStudentTransport(callback) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

export function getTransportNotifications() {
  if (typeof window === "undefined") return INITIAL_TRANSPORT_NOTIFICATIONS;
  try {
    const raw = window.localStorage.getItem(NOTIF_STORAGE_KEY);
    if (!raw) return INITIAL_TRANSPORT_NOTIFICATIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : INITIAL_TRANSPORT_NOTIFICATIONS;
  } catch {
    return INITIAL_TRANSPORT_NOTIFICATIONS;
  }
}

function saveTransportNotifications(list) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  }
  emitChange();
  return list;
}

export function markTransportNotificationRead(id, read = true) {
  const next = getTransportNotifications().map((n) => (n.id === id ? { ...n, read } : n));
  return saveTransportNotifications(next);
}

export function markAllTransportNotificationsRead() {
  const next = getTransportNotifications().map((n) => ({ ...n, read: true }));
  return saveTransportNotifications(next);
}

export function getUnreadTransportNotificationCount() {
  return getTransportNotifications().filter((n) => !n.read).length;
}

export function getSimulatedTrackingStateId() {
  if (typeof window === "undefined") return "near-pickup";
  try {
    const saved = window.localStorage.getItem(TRACKING_STORAGE_KEY);
    if (saved && SIMULATED_TRACKING_STATES.some((s) => s.id === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return "near-pickup";
}

export function setSimulatedTrackingStateId(stateId) {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(TRACKING_STORAGE_KEY, stateId);
    } catch {
      // ignore storage errors
    }
  }
  emitChange();
}
