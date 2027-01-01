import { useEffect, useState } from "react";

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayIso() {
  return toIsoDate(new Date());
}

function offsetDaysIso(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toIsoDate(d);
}

function makeDemoBanner(title, subtitle, primary, secondary) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="300" viewBox="0 0 960 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${primary}"/><stop offset="100%" stop-color="${secondary}"/></linearGradient></defs><rect width="960" height="300" fill="url(#g)"/><circle cx="860" cy="40" r="140" fill="#ffffff" opacity="0.10"/><circle cx="110" cy="270" r="110" fill="#ffffff" opacity="0.08"/><text x="56" y="138" font-family="Arial,sans-serif" font-size="38" font-weight="700" fill="#ffffff">${title}</text><text x="56" y="182" font-family="Arial,sans-serif" font-size="20" fill="#ffffff" opacity="0.9">${subtitle}</text><text x="56" y="238" font-family="Arial,sans-serif" font-size="14" fill="#ffffff" opacity="0.72">PowerStudent ERP · Demo Event Banner</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const EVENT_CATEGORIES = [
  "Academic Events",
  "Holidays",
  "Examinations",
  "Cultural Events",
  "Sports Events",
  "Meetings / PTM",
];

export const CATEGORY_STYLES = {
  "Academic Events": {
    color: "#2563EB",
    bg: "#EFF6FF",
    border: "#BFDBFE",
    text: "#1D4ED8",
    short: "Academic",
  },
  Holidays: {
    color: "#16A34A",
    bg: "#F0FDF4",
    border: "#BBF7D0",
    text: "#15803D",
    short: "Holiday",
  },
  Examinations: {
    color: "#DC2626",
    bg: "#FEF2F2",
    border: "#FECACA",
    text: "#B91C1C",
    short: "Examination",
  },
  "Cultural Events": {
    color: "#7C3AED",
    bg: "#F5F3FF",
    border: "#DDD6FE",
    text: "#6D28D9",
    short: "Cultural",
  },
  "Sports Events": {
    color: "#EA580C",
    bg: "#FFF7ED",
    border: "#FED7AA",
    text: "#C2410C",
    short: "Sports",
  },
  "Meetings / PTM": {
    color: "#0D9488",
    bg: "#F0FDFA",
    border: "#99F6E4",
    text: "#0F766E",
    short: "Meeting / PTM",
  },
};

export const EVENT_STATUSES = ["Draft", "Published", "Completed", "Cancelled"];

export const STATUS_STYLES = {
  Draft: { tone: "amber", bg: "#FFFBEB", border: "#FDE68A", text: "#B45309" },
  Published: { tone: "success", bg: "#F0FDF4", border: "#BBF7D0", text: "#15803D" },
  Completed: { tone: "blue", bg: "#EFF6FF", border: "#BFDBFE", text: "#1D4ED8" },
  Cancelled: { tone: "red", bg: "#FEF2F2", border: "#FECACA", text: "#B91C1C" },
};

export const TARGET_AUDIENCES = [
  "All School",
  "Selected Classes",
  "Selected Students",
  "Staff",
];

const TODAY = getTodayIso();

export const INITIAL_EVENTS = [
  {
    id: "EVT-2027-001",
    name: "Annual Day Celebration",
    category: "Cultural Events",
    description:
      "Grand school cultural showcase featuring dance, music, drama, and annual achiever awards across all wings.",
    date: offsetDaysIso(12),
    startTime: "16:30",
    endTime: "20:00",
    venue: "Main School Auditorium",
    targetAudience: "All School",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Mrs. Kavita Deshmukh",
    contactDetails: "9822001122 · events@greenwoodpublic.edu.in",
    instructions: "Participants should report by 15:00 in full costume. Families are welcome with entry passes.",
    bannerUrl: makeDemoBanner("Annual Day Celebration", "Cultural Evening & Award Ceremony", "#6D28D9", "#9333EA"),
    bannerName: "annual-day-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-18)}T10:15:00`,
  },
  {
    id: "EVT-2027-002",
    name: "Independence Day Celebration",
    category: "Academic Events",
    description:
      "Flag hoisting ceremony followed by patriotic parade, student speeches, and essay award distribution.",
    date: offsetDaysIso(3),
    startTime: "08:00",
    endTime: "10:30",
    venue: "Central Assembly Ground",
    targetAudience: "All School",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Mr. Rajesh Kulkarni",
    contactDetails: "9822003344 · principal.office@greenwoodpublic.edu.in",
    instructions: "Students must arrive in crisp white uniform by 07:45 AM. Refreshments will be distributed after assembly.",
    bannerUrl: makeDemoBanner("Independence Day Celebration", "Flag Hoisting & Patriotic Assembly", "#1D4ED8", "#2563EB"),
    bannerName: "independence-day-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-15)}T09:30:00`,
  },
  {
    id: "EVT-2027-003",
    name: "First Term Examination",
    category: "Examinations",
    description:
      "Scheduled First Term written assessments for core subjects across primary and middle school sections.",
    date: offsetDaysIso(18),
    startTime: "09:00",
    endTime: "12:00",
    venue: "Designated Examination Halls",
    targetAudience: "Selected Classes",
    registrationRequired: false,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "Class 1 – Class 8",
    coordinator: "Ms. Sunita Joshi",
    contactDetails: "9822005566 · exams@greenwoodpublic.edu.in",
    instructions: "Students must bring admit cards and clear pencil pouches. No electronic gadgets permitted.",
    bannerUrl: makeDemoBanner("First Term Examination", "Core Subject Written Assessments", "#B91C1C", "#DC2626"),
    bannerName: "term-exam-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-12)}T11:45:00`,
  },
  {
    id: "EVT-2027-004",
    name: "Sports Day",
    category: "Sports Events",
    description:
      "Annual track and field meet including 100m sprints, relay races, long jump, and inter-house march past.",
    date: offsetDaysIso(24),
    startTime: "08:30",
    endTime: "15:00",
    venue: "School Athletics Stadium",
    targetAudience: "All School",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Coach Vikram Rathore",
    contactDetails: "9822007788 · sports@greenwoodpublic.edu.in",
    instructions: "Draft schedule under review with PE department. Final house list pending approval.",
    bannerUrl: makeDemoBanner("Annual Sports Day", "Track, Field & Inter-House Championships", "#C2410C", "#EA580C"),
    bannerName: "sports-day-banner.svg",
    status: "Draft",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-9)}T14:20:00`,
  },
  {
    id: "EVT-2027-005",
    name: "Parent Teacher Meeting",
    category: "Meetings / PTM",
    description:
      "One-on-one academic progress discussion between guardians and class teachers for Term 1 review.",
    date: TODAY,
    startTime: "09:30",
    endTime: "13:30",
    venue: "Respective Classrooms (Block A & B)",
    targetAudience: "Selected Classes",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "Class 1",
    coordinator: "Mrs. Priya Nair",
    contactDetails: "9822009900 · coordinator@greenwoodpublic.edu.in",
    instructions: "Please follow your assigned 15-minute slot to keep waiting times short.",
    bannerUrl: makeDemoBanner("Parent Teacher Meeting", "Term 1 Progress & Learning Review", "#0F766E", "#0D9488"),
    bannerName: "ptm-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-7)}T16:10:00`,
  },
  {
    id: "EVT-2027-006",
    name: "Diwali Vacation",
    category: "Holidays",
    description:
      "Festival break for all students and teaching staff. Regular classes resume as per the academic calendar.",
    date: offsetDaysIso(6),
    startTime: "00:00",
    endTime: "23:59",
    venue: "Campus Closed (Holiday)",
    targetAudience: "All School",
    registrationRequired: false,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Administration Office",
    contactDetails: "020-25438800 · admin@greenwoodpublic.edu.in",
    instructions: "Essential security and maintenance roster will operate as notified separately.",
    bannerUrl: makeDemoBanner("Diwali Vacation", "Festival Holiday — Campus Closed", "#15803D", "#16A34A"),
    bannerName: "diwali-holiday-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-5)}T12:00:00`,
  },
  {
    id: "EVT-2027-007",
    name: "Science Exhibition",
    category: "Academic Events",
    description:
      "Student innovation fair showcasing working models in robotics, renewable energy, biology, and environment.",
    date: offsetDaysIso(15),
    startTime: "10:00",
    endTime: "14:30",
    venue: "Innovation Hall & Science Labs",
    targetAudience: "Selected Classes",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "Class 4",
    coordinator: "Dr. Meena Iyer",
    contactDetails: "9822112233 · science@greenwoodpublic.edu.in",
    instructions: "Project setup starts a day prior at 14:00. Judging panel list will be finalized before publishing.",
    bannerUrl: "",
    bannerName: "",
    status: "Draft",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-3)}T15:30:00`,
  },
  {
    id: "EVT-2027-008",
    name: "Inter-School Football Competition",
    category: "Sports Events",
    description:
      "District-level knockout football tournament hosted with 8 visiting schools at our turf ground.",
    date: offsetDaysIso(-4),
    startTime: "08:30",
    endTime: "17:00",
    venue: "Main Football Turf Ground",
    targetAudience: "Selected Students",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Coach Vikram Rathore",
    contactDetails: "9822007788 · sports@greenwoodpublic.edu.in",
    instructions: "Tournament completed successfully. Greenwood U-14 team secured runners-up trophy.",
    bannerUrl: makeDemoBanner("Inter-School Football Competition", "Completed · Runners-up Trophy", "#C2410C", "#F97316"),
    bannerName: "football-cup-banner.svg",
    status: "Completed",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-22)}T10:00:00`,
  },
  // Staff & audience-specific demo events
  {
    id: "EVT-2027-009",
    name: "Annual Examination Planning Meeting",
    category: "Meetings / PTM",
    description: "Department heads and exam coordinators meet to finalize paper setting, invigilation roster, and grading timelines.",
    date: offsetDaysIso(4),
    startTime: "14:00",
    endTime: "16:00",
    venue: "Conference Room A",
    targetAudience: "Staff",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Ms. Sunita Joshi",
    contactDetails: "9822005566 · exams@greenwoodpublic.edu.in",
    instructions: "Individual staff registration required to reserve seating and printed agenda packets.",
    bannerUrl: makeDemoBanner("Annual Examination Planning Meeting", "Staff Coordination & Exam Schedule", "#0F766E", "#14B8A6"),
    bannerName: "exam-planning-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-4)}T09:15:00`,
  },
  {
    id: "EVT-2027-010",
    name: "Staff Training Programme",
    category: "Academic Events",
    description: "Full-day professional development workshop on digital classroom tools, assessment rubrics, and child safety.",
    date: offsetDaysIso(9),
    startTime: "09:30",
    endTime: "16:30",
    venue: "Seminar Hall — Academic Block",
    targetAudience: "Staff",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Mrs. Kavita Deshmukh",
    contactDetails: "9822001122 · hr@greenwoodpublic.edu.in",
    instructions: "Mandatory for all teaching and support staff. Register via All Staff option.",
    bannerUrl: makeDemoBanner("Staff Training Programme", "All Staff Professional Development", "#1D4ED8", "#3B82F6"),
    bannerName: "staff-training-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-2)}T11:30:00`,
  },
  {
    id: "EVT-2027-011",
    name: "Drawing Competition",
    category: "Cultural Events",
    description: "Inter-class art & sketching contest open to nominated students across primary and middle sections.",
    date: offsetDaysIso(14),
    startTime: "10:00",
    endTime: "12:00",
    venue: "Art & Craft Studio",
    targetAudience: "Selected Students",
    registrationRequired: true,
    academicYearId: "",
    academicYearName: "2026-2027",
    classId: "",
    className: "",
    coordinator: "Ms. Neha Joshi",
    contactDetails: "9822008899 · arts@greenwoodpublic.edu.in",
    instructions: "Drawing sheets will be provided. Students should bring their own colours and brushes.",
    bannerUrl: makeDemoBanner("Drawing Competition", "Selected Student Art Contest", "#6D28D9", "#A855F7"),
    bannerName: "drawing-competition-banner.svg",
    status: "Published",
    cancelReason: "",
    createdAt: `${offsetDaysIso(-1)}T13:00:00`,
  },
];

let eventsState = INITIAL_EVENTS;
let seq = INITIAL_EVENTS.length + 1;
const listeners = new Set();

function emit() {
  for (const listener of listeners) listener(eventsState);
}

function updateEvents(updater) {
  eventsState = updater(eventsState);
  emit();
}

function nextEventId(dateStr) {
  const year = (dateStr || getTodayIso()).slice(0, 4);
  const num = String(seq++).padStart(3, "0");
  return `EVT-${year}-${num}`;
}

export function formatTime12(timeStr = "") {
  if (!timeStr) return "—";
  const [hRaw, mRaw] = String(timeStr).split(":");
  const h = Number(hRaw);
  const m = mRaw ?? "00";
  if (!Number.isFinite(h)) return timeStr;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${m} ${suffix}`;
}

export function formatDisplayDate(dateStr = "") {
  if (!dateStr) return "—";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return dateStr;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export const eventActions = {
  addEvent(data) {
    const start = String(data.startTime || "").trim();
    const end = String(data.endTime || "").trim();
    if (!String(data.name || "").trim() || !data.category || !String(data.description || "").trim() || !data.date || !start || !end || !String(data.venue || "").trim() || !data.targetAudience) {
      return { ok: false, error: "Please fill in all required fields." };
    }
    if (end <= start) {
      return { ok: false, error: "End time must be later than start time." };
    }
    const status = data.status === "Published" ? "Published" : "Draft";
    const record = {
      id: nextEventId(data.date),
      name: String(data.name).trim(),
      category: data.category,
      description: String(data.description).trim(),
      date: data.date,
      startTime: start,
      endTime: end,
      venue: String(data.venue).trim(),
      targetAudience: data.targetAudience,
      registrationRequired: Boolean(data.registrationRequired),
      academicYearId: String(data.academicYearId || ""),
      academicYearName: String(data.academicYearName || ""),
      classId: data.targetAudience === "Selected Classes" ? String(data.classId || "") : "",
      className: data.targetAudience === "Selected Classes" ? String(data.className || "") : "",
      coordinator: String(data.coordinator || "").trim(),
      contactDetails: String(data.contactDetails || "").trim(),
      instructions: String(data.instructions || "").trim(),
      bannerUrl: String(data.bannerUrl || ""),
      bannerName: String(data.bannerName || ""),
      status,
      cancelReason: "",
      createdAt: new Date().toISOString(),
    };
    updateEvents((prev) => [record, ...prev]);
    return { ok: true, record };
  },

  updateEvent(id, patch) {
    const existing = eventsState.find((e) => e.id === id);
    if (!existing) return { ok: false, error: "Event not found." };
    if (existing.status === "Cancelled") {
      return { ok: false, error: "Cancelled events cannot be edited." };
    }
    const start = String(patch.startTime ?? existing.startTime).trim();
    const end = String(patch.endTime ?? existing.endTime).trim();
    if (end <= start) {
      return { ok: false, error: "End time must be later than start time." };
    }
    const audience = patch.targetAudience ?? existing.targetAudience;
    let updated = null;
    updateEvents((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e;
        updated = {
          ...e,
          name: String(patch.name ?? e.name).trim(),
          category: patch.category ?? e.category,
          description: String(patch.description ?? e.description).trim(),
          date: patch.date ?? e.date,
          startTime: start,
          endTime: end,
          venue: String(patch.venue ?? e.venue).trim(),
          targetAudience: audience,
          registrationRequired:
            patch.registrationRequired !== undefined
              ? Boolean(patch.registrationRequired)
              : Boolean(e.registrationRequired),
          academicYearId: String(patch.academicYearId ?? e.academicYearId ?? ""),
          academicYearName: String(patch.academicYearName ?? e.academicYearName ?? ""),
          classId: audience === "Selected Classes" ? String(patch.classId ?? e.classId ?? "") : "",
          className: audience === "Selected Classes" ? String(patch.className ?? e.className ?? "") : "",
          coordinator: String(patch.coordinator ?? e.coordinator).trim(),
          contactDetails: String(patch.contactDetails ?? e.contactDetails).trim(),
          instructions: String(patch.instructions ?? e.instructions).trim(),
          bannerUrl: patch.bannerUrl !== undefined ? String(patch.bannerUrl) : e.bannerUrl,
          bannerName: patch.bannerName !== undefined ? String(patch.bannerName) : e.bannerName,
          status: patch.status === "Draft" || patch.status === "Published" || patch.status === "Completed" ? patch.status : e.status,
        };
        return updated;
      })
    );
    return { ok: true, record: updated };
  },

  publishEvent(id) {
    let updated = null;
    updateEvents((prev) =>
      prev.map((e) => {
        if (e.id !== id || e.status === "Cancelled" || e.status === "Completed") return e;
        updated = { ...e, status: "Published" };
        return updated;
      })
    );
    return { ok: Boolean(updated), record: updated };
  },

  unpublishEvent(id) {
    let updated = null;
    updateEvents((prev) =>
      prev.map((e) => {
        if (e.id !== id || e.status !== "Published") return e;
        updated = { ...e, status: "Draft" };
        return updated;
      })
    );
    return { ok: Boolean(updated), record: updated };
  },

  markCompleted(id) {
    let updated = null;
    updateEvents((prev) =>
      prev.map((e) => {
        if (e.id !== id || e.status === "Cancelled") return e;
        updated = { ...e, status: "Completed" };
        return updated;
      })
    );
    return { ok: Boolean(updated), record: updated };
  },

  cancelEvent(id, reason = "") {
    let updated = null;
    updateEvents((prev) =>
      prev.map((e) => {
        if (e.id !== id) return e;
        updated = { ...e, status: "Cancelled", cancelReason: String(reason || "").trim() };
        return updated;
      })
    );
    return { ok: Boolean(updated), record: updated };
  },
};

export function useEventsStore() {
  const [snapshot, setSnapshot] = useState(eventsState);
  useEffect(() => {
    const listener = (next) => setSnapshot(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return snapshot;
}
