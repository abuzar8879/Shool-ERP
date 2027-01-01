import React, { useMemo, useState } from "react";
import {
  Ban,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  FileBarChart,
  FileDown,
  FileSpreadsheet,
  Globe,
  Printer,
  RotateCcw,
  Search,
  UserCheck,
  UserRoundPlus,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, FormField, Input, Select, ToastNotification } from "../../components/ui/index.js";
import {
  CATEGORY_STYLES,
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  STATUS_STYLES,
  formatDisplayDate,
  getTodayIso,
  useEventsStore,
} from "../../data/eventCalendarStore.js";
import {
  useEventGalleryStore,
  useEventNotificationsStore,
  useEventRegistrationsStore,
} from "../../data/eventPhase2Store.js";
import {
  exportEventReportExcel,
  exportEventReportPdf,
  printEventReport,
} from "../../utils/eventReportExport.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const REPORT_TABS = [
  { id: "summary", label: "Event Summary" },
  { id: "registration", label: "Event Registration" },
  { id: "attendance", label: "Event Attendance" },
  { id: "participation", label: "Event Participation" },
  { id: "category", label: "Event Category" },
  { id: "notification", label: "Event Notification" },
  { id: "gallery", label: "Event Photo Gallery" },
];

const EMPTY_FILTERS = {
  academicYearId: "",
  category: "",
  eventId: "",
  status: "",
  fromDate: "",
  toDate: "",
  classId: "",
  sectionId: "",
  search: "",
};

const STATUS_COLORS = {
  Draft: "#EA580C",
  Published: "#16A34A",
  Completed: "#2563EB",
  Cancelled: "#DC2626",
};

function inRange(dateStr, from, to) {
  if (!dateStr) return !from && !to;
  if (from && dateStr < from) return false;
  if (to && dateStr > to) return false;
  return true;
}

function monthKey(dateStr = "") {
  if (!dateStr) return "";
  const [y, m] = String(dateStr).split("-");
  if (!y || !m) return "";
  return `${y}-${m}`;
}

function monthLabel(key) {
  if (!key) return "—";
  const [y, m] = key.split("-");
  return `${MONTHS[Number(m) - 1] || m} ${y.slice(-2)}`;
}

export default function EventReportsPage({ academicYears = [], classes = [] }) {
  const events = useEventsStore();
  const registrations = useEventRegistrationsStore();
  const notifications = useEventNotificationsStore();
  const albums = useEventGalleryStore();

  const [activeTab, setActiveTab] = useState("summary");
  const [draft, setDraft] = useState({ ...EMPTY_FILTERS });
  const [applied, setApplied] = useState({ ...EMPTY_FILTERS });
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const today = getTodayIso();

  // Master dropdowns from existing Academic Year, Class, and Section Masters (NO hardcoded values)
  const yearOptions = useMemo(
    () =>
      (academicYears || [])
        .filter((y) => y && !y.isArchived)
        .map((y) => ({ id: y.id, name: y.name, isActive: Boolean(y.isActive) })),
    [academicYears]
  );

  const allMasterClasses = useMemo(() => {
    const active = (classes || []).filter((c) => c && !c.isArchived);
    return [
      ...new Map(
        active.map((c) => [
          c.id,
          {
            id: c.id,
            name: c.name || c.className || "",
            academicYearId: c.academicYearId || "",
            sections: (c.sections || []).map((s) => ({
              id: s.sectionId || s.id,
              name: s.name || s.sectionName || "",
            })),
          },
        ])
      ).values(),
    ].filter((c) => c.name);
  }, [classes]);

  const classOptions = useMemo(() => {
    if (draft.academicYearId) {
      return allMasterClasses.filter((c) => c.academicYearId === draft.academicYearId);
    }
    return allMasterClasses;
  }, [allMasterClasses, draft.academicYearId]);

  const sectionOptions = useMemo(() => {
    const selected = allMasterClasses.find((c) => c.id === draft.classId);
    if (!selected) return [];
    return selected.sections.filter((s) => s.name);
  }, [allMasterClasses, draft.classId]);

  const selectedYearObj = applied.academicYearId
    ? yearOptions.find((y) => y.id === applied.academicYearId) || null
    : null;
  const selectedClassObj = applied.classId
    ? allMasterClasses.find((c) => c.id === applied.classId) || null
    : null;
  const selectedSectionObj = applied.sectionId
    ? (selectedClassObj?.sections || []).find((s) => s.id === applied.sectionId) || null
    : null;

  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  // 1. Filtered Events (shared across cards, charts, and tabs)
  const filteredEvents = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedYearObj) {
        const yearOk = ev.academicYearId
          ? ev.academicYearId === selectedYearObj.id
          : String(ev.academicYearName || "") === selectedYearObj.name;
        if (!yearOk) return false;
      }
      if (applied.category && ev.category !== applied.category) return false;
      if (applied.eventId && ev.id !== applied.eventId) return false;
      if (applied.status && ev.status !== applied.status) return false;
      if (!inRange(ev.date, applied.fromDate, applied.toDate)) return false;
      if (q) {
        const hay = `${ev.id} ${ev.name} ${ev.venue} ${ev.category} ${ev.coordinator || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, applied, selectedYearObj]);

  const filteredEventIds = useMemo(() => new Set(filteredEvents.map((e) => e.id)), [filteredEvents]);

  // 2. Filtered Registrations
  const filteredRegistrations = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return registrations.filter((r) => {
      const ev = eventById.get(r.eventId);
      if (applied.eventId && r.eventId !== applied.eventId) return false;
      if (applied.category && ev?.category !== applied.category) return false;
      if (applied.status && ev?.status !== applied.status) return false;
      if (!inRange(ev?.date || r.registrationDate, applied.fromDate, applied.toDate)) return false;
      if (selectedYearObj) {
        const yearOk = r.academicYearId
          ? r.academicYearId === selectedYearObj.id
          : String(r.academicYearName || "") === selectedYearObj.name;
        if (!yearOk) return false;
      }
      if (selectedClassObj) {
        if (String(r.className || "").toLowerCase() !== String(selectedClassObj.name || "").toLowerCase()) return false;
      }
      if (selectedSectionObj) {
        if (String(r.section || "").toLowerCase() !== String(selectedSectionObj.name || "").toLowerCase()) return false;
      }
      if (q) {
        const hay = `${r.id} ${ev?.name || ""} ${r.personName || r.studentName} ${r.personType || "Student"} ${r.identifier || r.admissionNo || r.employeeId} ${r.className || ""} ${r.department || ""} ${r.participationType} ${r.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, eventById, applied, selectedYearObj, selectedClassObj, selectedSectionObj]);

  // 3. Filtered Notifications
  const filteredNotifications = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return notifications.filter((n) => {
      if (!filteredEventIds.has(n.eventId)) return false;
      if (q) {
        const ev = eventById.get(n.eventId);
        const hay = `${n.id} ${n.title} ${ev?.name || ""} ${n.recipientType} ${n.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notifications, filteredEventIds, applied.search, eventById]);

  // 4. Filtered Albums (metadata & consent only — no actual student photos exposed)
  const filteredAlbums = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return albums.filter((a) => {
      if (!filteredEventIds.has(a.eventId)) return false;
      if (q) {
        const ev = eventById.get(a.eventId);
        const hay = `${a.name} ${ev?.name || ""} ${a.description || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [albums, filteredEventIds, applied.search, eventById]);

  // 8 Dynamic Summary Cards
  const kpiCards = useMemo(() => {
    const totalEvents = filteredEvents.length;
    const published = filteredEvents.filter((e) => e.status === "Published").length;
    const completed = filteredEvents.filter((e) => e.status === "Completed").length;
    const cancelled = filteredEvents.filter((e) => e.status === "Cancelled").length;
    const upcoming = filteredEvents.filter(
      (e) => e.date > today && e.status !== "Cancelled" && e.status !== "Completed"
    ).length;
    const totalRegs = filteredRegistrations.length;
    const totalAttendance = filteredRegistrations.filter((r) => r.status === "Attended").length;
    const totalParticipants = filteredRegistrations.filter((r) => r.participationType === "Participant").length;

    return [
      { label: "Total Events", value: totalEvents, color: "#2563EB", bg: "#EFF6FF", Icon: CalendarRange },
      { label: "Published Events", value: published, color: "#16A34A", bg: "#F0FDF4", Icon: Globe },
      { label: "Completed Events", value: completed, color: "#0284C7", bg: "#F0F9FF", Icon: CheckCircle2 },
      { label: "Cancelled Events", value: cancelled, color: "#DC2626", bg: "#FEF2F2", Icon: Ban },
      { label: "Total Registrations", value: totalRegs, color: "#4338CA", bg: "#EEF2FF", Icon: UserRoundPlus },
      { label: "Total Attendance", value: totalAttendance, color: "#0D9488", bg: "#F0FDFA", Icon: UserCheck },
      { label: "Total Participants", value: totalParticipants, color: "#7C3AED", bg: "#F5F3FF", Icon: Users },
      { label: "Upcoming Events", value: upcoming, color: "#EA580C", bg: "#FFF7ED", Icon: CalendarClock },
    ];
  }, [filteredEvents, filteredRegistrations, today]);

  // 6 Analytics Charts
  const charts = useMemo(() => {
    // 1. Monthly Event Trend
    const monthEvMap = new Map();
    filteredEvents.forEach((ev) => {
      const k = monthKey(ev.date);
      if (k) monthEvMap.set(k, (monthEvMap.get(k) || 0) + 1);
    });
    const monthlyEvents = [...monthEvMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, count]) => ({ month: monthLabel(k), count }));

    // 2. Event Category Distribution
    const categoryDist = EVENT_CATEGORIES.map((cat) => ({
      name: CATEGORY_STYLES[cat]?.short || cat,
      value: filteredEvents.filter((e) => e.category === cat).length,
      color: CATEGORY_STYLES[cat]?.color || "#2563EB",
    })).filter((c) => c.value > 0);

    // 3. Event Status Distribution
    const statusDist = EVENT_STATUSES.map((st) => ({
      name: st,
      value: filteredEvents.filter((e) => e.status === st).length,
      color: STATUS_COLORS[st] || "#64748B",
    })).filter((s) => s.value > 0);

    // 4. Registration vs Attendance per Event
    const regVsAtt = filteredEvents.map((ev) => {
      const regs = filteredRegistrations.filter((r) => r.eventId === ev.id);
      return {
        event: ev.name.length > 14 ? `${ev.name.slice(0, 12)}…` : ev.name,
        Registered: regs.length,
        Attended: regs.filter((r) => r.status === "Attended").length,
      };
    }).filter((r) => r.Registered > 0 || r.Attended > 0);

    // 5. Class / Department Participation
    const clsMap = new Map();
    filteredRegistrations.forEach((r) => {
      const key = (r.personType || "Student") === "Staff" ? `Staff: ${r.department || "General"}` : r.className || "Other";
      clsMap.set(key, (clsMap.get(key) || 0) + 1);
    });
    const classParticipation = [...clsMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([className, count]) => ({ className, count }));

    // 6. Monthly Participation Trend
    const mpMap = new Map();
    filteredRegistrations.forEach((r) => {
      const ev = eventById.get(r.eventId);
      const k = monthKey(r.registrationDate || ev?.date);
      if (k) mpMap.set(k, (mpMap.get(k) || 0) + 1);
    });
    const monthlyParticipation = [...mpMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, count]) => ({ month: monthLabel(k), count }));

    return { monthlyEvents, categoryDist, statusDist, regVsAtt, classParticipation, monthlyParticipation };
  }, [filteredEvents, filteredRegistrations, eventById]);

  // Active Tab Dataset (Table + Summary + Grand Total Row + Exports)
  const reportData = useMemo(() => {
    if (activeTab === "summary") {
      return {
        title: "Event Summary Report",
        headers: ["Event ID", "Event Name", "Category", "Event Date", "Venue", "Target Audience", "Status"],
        rows: filteredEvents.map((e) => [
          e.id,
          e.name,
          e.category,
          formatDisplayDate(e.date),
          e.venue,
          e.targetAudience,
          e.status,
        ]),
        summaryItems: [
          { label: "Total Events", value: filteredEvents.length },
          { label: "Published", value: filteredEvents.filter((e) => e.status === "Published").length },
          { label: "Completed", value: filteredEvents.filter((e) => e.status === "Completed").length },
          { label: "Cancelled", value: filteredEvents.filter((e) => e.status === "Cancelled").length },
        ],
        grandTotalRow: ["Grand Total", `${filteredEvents.length} Event(s)`, "", "", "", "", ""],
      };
    }

    if (activeTab === "registration") {
      return {
        title: "Event Registration Report",
        headers: ["Registration ID", "Event Name", "Person Name", "Person Type", "Adm / Emp ID", "Academic Year", "Class / Dept", "Participation", "Status"],
        rows: filteredRegistrations.map((r) => {
          const pType = r.personType || "Student";
          const idCode = pType === "Staff" ? r.employeeId || r.identifier : r.admissionNo || r.identifier;
          const groupLabel = pType === "Staff" ? r.department || "—" : `${r.className || "—"}${r.section ? ` · ${r.section}` : ""}`;
          return [
            r.id,
            eventById.get(r.eventId)?.name || r.eventId,
            r.personName || r.studentName,
            pType,
            idCode || "—",
            r.academicYearName || "—",
            groupLabel,
            r.participationType,
            r.status,
          ];
        }),
        summaryItems: [
          { label: "Total Registrations", value: filteredRegistrations.length },
          { label: "Students", value: filteredRegistrations.filter((r) => (r.personType || "Student") === "Student").length },
          { label: "Staff", value: filteredRegistrations.filter((r) => r.personType === "Staff").length },
          { label: "Confirmed", value: filteredRegistrations.filter((r) => r.status === "Confirmed").length },
          { label: "Attended", value: filteredRegistrations.filter((r) => r.status === "Attended").length },
          { label: "Absent", value: filteredRegistrations.filter((r) => r.status === "Absent").length },
        ],
        grandTotalRow: ["Grand Total", `${filteredRegistrations.length} Record(s)`, "", "", "", "", "", "", ""],
      };
    }

    if (activeTab === "attendance") {
      const rows = filteredEvents.map((ev) => {
        const regs = filteredRegistrations.filter((r) => r.eventId === ev.id);
        const total = regs.length;
        const attended = regs.filter((r) => r.status === "Attended").length;
        const absent = regs.filter((r) => r.status === "Absent").length;
        const pct = total > 0 ? `${((attended / total) * 100).toFixed(1)}%` : "0.0%";
        return { name: ev.name, date: formatDisplayDate(ev.date), total, attended, absent, pct };
      });
      const sumTotal = rows.reduce((s, r) => s + r.total, 0);
      const sumAtt = rows.reduce((s, r) => s + r.attended, 0);
      const sumAbs = rows.reduce((s, r) => s + r.absent, 0);
      const overallPct = sumTotal > 0 ? `${((sumAtt / sumTotal) * 100).toFixed(1)}%` : "0.0%";
      return {
        title: "Event Attendance Report",
        headers: ["Event Name", "Event Date", "Total Registered", "Attended", "Absent", "Attendance %"],
        rows: rows.map((r) => [r.name, r.date, r.total, r.attended, r.absent, r.pct]),
        summaryItems: [
          { label: "Total Registered", value: sumTotal },
          { label: "Attended", value: sumAtt },
          { label: "Absent", value: sumAbs },
          { label: "Overall Attendance %", value: overallPct },
        ],
        grandTotalRow: ["Grand Total", "", sumTotal, sumAtt, sumAbs, overallPct],
      };
    }

    if (activeTab === "participation") {
      const participants = filteredRegistrations.filter((r) => r.participationType === "Participant").length;
      const volunteers = filteredRegistrations.filter((r) => r.participationType === "Volunteer").length;
      const audience = filteredRegistrations.filter((r) => r.participationType === "Audience").length;
      return {
        title: "Event Participation Report",
        headers: ["Event Name", "Person Name", "Person Type", "Class / Dept", "Participation Type", "Registration Status"],
        rows: filteredRegistrations.map((r) => {
          const pType = r.personType || "Student";
          const groupLabel = pType === "Staff" ? r.department || "—" : `${r.className || "—"}${r.section ? ` · ${r.section}` : ""}`;
          return [
            eventById.get(r.eventId)?.name || r.eventId,
            r.personName || r.studentName,
            pType,
            groupLabel,
            r.participationType,
            r.status,
          ];
        }),
        summaryItems: [
          { label: "Total Records", value: filteredRegistrations.length },
          { label: "Participants", value: participants },
          { label: "Volunteers", value: volunteers },
          { label: "Audience", value: audience },
          { label: "Staff", value: filteredRegistrations.filter((r) => r.personType === "Staff").length },
        ],
        grandTotalRow: ["Grand Total", `${filteredRegistrations.length} Entries`, "", "", `${participants}P / ${volunteers}V / ${audience}A`, ""],
      };
    }

    if (activeTab === "category") {
      const rows = EVENT_CATEGORIES.map((cat) => {
        const list = filteredEvents.filter((e) => e.category === cat);
        return [
          CATEGORY_STYLES[cat]?.short || cat,
          cat,
          list.length,
          list.filter((e) => e.status === "Published").length,
          list.filter((e) => e.status === "Completed").length,
          list.filter((e) => e.status === "Draft").length,
          list.filter((e) => e.status === "Cancelled").length,
        ];
      });
      return {
        title: "Event Category Report",
        headers: ["Category Key", "Category Name", "Total Events", "Published", "Completed", "Draft", "Cancelled"],
        rows,
        summaryItems: [
          { label: "Total Categories", value: EVENT_CATEGORIES.length },
          { label: "Total Events", value: filteredEvents.length },
        ],
        grandTotalRow: [
          "Grand Total",
          "",
          filteredEvents.length,
          filteredEvents.filter((e) => e.status === "Published").length,
          filteredEvents.filter((e) => e.status === "Completed").length,
          filteredEvents.filter((e) => e.status === "Draft").length,
          filteredEvents.filter((e) => e.status === "Cancelled").length,
        ],
      };
    }

    if (activeTab === "notification") {
      return {
        title: "Event Notification Report (Demo Only)",
        headers: ["Notification ID", "Event Name", "Notification Title", "Recipient Type", "Created Date", "Status"],
        rows: filteredNotifications.map((n) => [
          n.id,
          eventById.get(n.eventId)?.name || n.eventId,
          n.title,
          n.recipientType,
          formatDisplayDate(n.date),
          `${n.status} (DEMO)`,
        ]),
        summaryItems: [
          { label: "Total Demo Notifications", value: filteredNotifications.length },
          { label: "Demo Sent", value: filteredNotifications.filter((n) => n.status === "Demo Sent").length },
          { label: "Draft / Ready", value: filteredNotifications.filter((n) => n.status === "Draft" || n.status === "Ready to Send").length },
        ],
        grandTotalRow: ["Grand Total", `${filteredNotifications.length} Notification(s)`, "", "", "", "DEMO ONLY"],
      };
    }

    // Photo Gallery Report — metadata & consent summary only (never exposes actual student photos)
    const rows = filteredAlbums.map((alb) => {
      const ev = eventById.get(alb.eventId);
      const total = alb.photos.length;
      const received = alb.photos.filter((p) => p.consentStatus === "Consent Received").length;
      const pending = alb.photos.filter((p) => p.consentStatus === "Consent Pending").length;
      const consentSummary = total === 0 ? "No Photos" : pending > 0 ? `Pending (${pending}/${total})` : `Received (${received}/${total})`;
      const albumStatus = ev?.status === "Cancelled" ? "Event Cancelled" : total > 0 ? "Active (Local Demo)" : "Empty Album";
      return [
        alb.name,
        ev?.name || alb.eventId,
        ev ? formatDisplayDate(ev.date) : formatDisplayDate(alb.createdAt),
        total,
        consentSummary,
        albumStatus,
      ];
    });
    const totalPhotos = filteredAlbums.reduce((sum, a) => sum + a.photos.length, 0);
    return {
      title: "Event Photo Gallery Report (Metadata Only)",
      headers: ["Album Name", "Event Name", "Event Date", "Number of Photos", "Consent Status", "Album Status"],
      rows,
      summaryItems: [
        { label: "Total Albums", value: filteredAlbums.length },
        { label: "Total Photos", value: totalPhotos },
      ],
      grandTotalRow: ["Grand Total", `${filteredAlbums.length} Album(s)`, "", totalPhotos, "", "No Photos Published"],
    };
  }, [activeTab, filteredEvents, filteredRegistrations, filteredNotifications, filteredAlbums, eventById]);

  const filterSummary = useMemo(() => {
    const parts = [];
    if (selectedYearObj) parts.push(`Year: ${selectedYearObj.name}`);
    if (applied.category) parts.push(`Category: ${applied.category}`);
    if (applied.eventId) parts.push(`Event: ${eventById.get(applied.eventId)?.name || applied.eventId}`);
    if (applied.status) parts.push(`Status: ${applied.status}`);
    if (applied.fromDate) parts.push(`From: ${applied.fromDate}`);
    if (applied.toDate) parts.push(`To: ${applied.toDate}`);
    if (selectedClassObj) parts.push(`Class: ${selectedClassObj.name}`);
    if (selectedSectionObj) parts.push(`Section: ${selectedSectionObj.name}`);
    if (applied.search.trim()) parts.push(`Search: "${applied.search.trim()}"`);
    return parts.length ? parts.join(" · ") : "All records";
  }, [applied, selectedYearObj, selectedClassObj, selectedSectionObj, eventById]);

  const academicYearLabel = selectedYearObj?.name || "All Academic Years";

  function applyFilters() {
    setApplied({ ...draft });
  }

  function resetFilters() {
    setDraft({ ...EMPTY_FILTERS });
    setApplied({ ...EMPTY_FILTERS });
  }

  function notify(msg, tone = "success") {
    setToastTone(tone);
    setToast(msg);
  }

  function handleExportExcel() {
    const slug = new Date().toISOString().slice(0, 10);
    const res = exportEventReportExcel({
      title: reportData.title,
      academicYearLabel,
      filterSummary,
      generatedAt: new Date().toLocaleString("en-IN"),
      summaryItems: reportData.summaryItems,
      headers: reportData.headers,
      rows: reportData.rows,
      grandTotalRow: reportData.grandTotalRow,
      filename: `event-${activeTab}-report-${slug}.xlsx`,
    });
    if (res.ok) notify(`Excel exported (${res.rowCount} filtered row(s)).`);
  }

  function handleExportPdf() {
    const slug = new Date().toISOString().slice(0, 10);
    const res = exportEventReportPdf({
      title: reportData.title,
      academicYearLabel,
      filterSummary,
      generatedAt: new Date().toLocaleString("en-IN"),
      summaryItems: reportData.summaryItems,
      headers: reportData.headers,
      rows: reportData.rows,
      grandTotalRow: reportData.grandTotalRow,
      filename: `event-${activeTab}-report-${slug}.pdf`,
    });
    if (res.ok) notify(`PDF downloaded (${reportData.rows.length} filtered row(s)).`);
  }

  function handlePrint() {
    const res = printEventReport({
      title: reportData.title,
      academicYearLabel,
      filterSummary,
      generatedAt: new Date().toLocaleString("en-IN"),
      summaryItems: reportData.summaryItems,
      headers: reportData.headers,
      rows: reportData.rows,
      grandTotalRow: reportData.grandTotalRow,
    });
    if (!res.ok) notify(res.error || "Could not open print preview.", "error");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Header & Exports */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <FileBarChart size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Event Reports
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Filter events, registrations, attendance, participation, notifications, and gallery metadata.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" onClick={handleExportExcel} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}>
            <FileSpreadsheet size={16} /> Export Excel
          </button>
          <button type="button" onClick={handleExportPdf} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: 0, background: "#DC2626", color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}>
            <FileDown size={16} /> Download PDF
          </button>
          <button type="button" onClick={handlePrint} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: 0, background: "#2563EB", color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}>
            <Printer size={16} /> Print
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <section className="ps-card" style={{ padding: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 10, alignItems: "end" }}>
          <FormField label="Academic Year">
            <Select
              value={draft.academicYearId}
              onChange={(e) => setDraft({ ...draft, academicYearId: e.target.value, classId: "", sectionId: "" })}
            >
              <option value="">All Academic Years</option>
              {yearOptions.map((y) => (
                <option key={y.id} value={y.id}>{y.name}{y.isActive ? " · Active" : ""}</option>
              ))}
            </Select>
          </FormField>

          <FormField label="Event Category">
            <Select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </FormField>

          <FormField label="Event Name">
            <Select value={draft.eventId} onChange={(e) => setDraft({ ...draft, eventId: e.target.value })}>
              <option value="">All Events</option>
              {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
            </Select>
          </FormField>

          <FormField label="Event Status">
            <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
              <option value="">All Statuses</option>
              {EVENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </FormField>

          <FormField label="From Date">
            <Input type="date" value={draft.fromDate} onChange={(e) => setDraft({ ...draft, fromDate: e.target.value })} />
          </FormField>

          <FormField label="To Date">
            <Input type="date" value={draft.toDate} onChange={(e) => setDraft({ ...draft, toDate: e.target.value })} />
          </FormField>

          <FormField label="Class">
            <Select value={draft.classId} onChange={(e) => setDraft({ ...draft, classId: e.target.value, sectionId: "" })}>
              <option value="">All Classes</option>
              {classOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </FormField>

          <FormField label="Section">
            <Select value={draft.sectionId} disabled={!draft.classId} onChange={(e) => setDraft({ ...draft, sectionId: e.target.value })}>
              <option value="">All Sections</option>
              {sectionOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </FormField>

          <FormField label="Search">
            <Input
              value={draft.search}
              onChange={(e) => setDraft({ ...draft, search: e.target.value })}
              placeholder="Keyword..."
            />
          </FormField>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            Applied Filters: <strong>{filterSummary}</strong>
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <Button size="sm" variant="primary" icon={<Search size={13} />} onClick={applyFilters}>
              Apply Filters
            </Button>
            <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={resetFilters}>
              Reset Filters
            </Button>
          </div>
        </div>
      </section>

      {/* 8 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: 12 }}>
        {kpiCards.map(({ label, value, color, bg, Icon }) => (
          <div key={label} className="ps-card" style={{ padding: "14px 15px", borderTop: `3px solid ${color}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>{label}</span>
              <span style={{ width: 28, height: 28, borderRadius: 8, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Icon size={15} />
              </span>
            </div>
            <div style={{ fontSize: 25, fontWeight: 800, color: "var(--heading)", marginTop: 6 }}>{value}</div>
          </div>
        ))}
      </div>

      {/* 6 Charts Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
        <ChartCard title="Monthly Event Trend" empty={charts.monthlyEvents.length === 0}>
          <BarChart data={charts.monthlyEvents} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
            <CartesianGrid stroke="#E8EEF5" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11.5 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11.5 }} />
            <Tooltip />
            <Bar dataKey="count" name="Events" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={42} />
          </BarChart>
        </ChartCard>

        <ChartCard title="Event Category Distribution" empty={charts.categoryDist.length === 0}>
          <PieChart>
            <Pie data={charts.categoryDist} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3}>
              {charts.categoryDist.map((e) => <Cell key={e.name} fill={e.color} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ChartCard>

        <ChartCard title="Event Status Distribution" empty={charts.statusDist.length === 0}>
          <PieChart>
            <Pie data={charts.statusDist} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3}>
              {charts.statusDist.map((e) => <Cell key={e.name} fill={e.color} />)}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ChartCard>

        <ChartCard title="Registration vs Attendance" empty={charts.regVsAtt.length === 0}>
          <BarChart data={charts.regVsAtt} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
            <CartesianGrid stroke="#E8EEF5" vertical={false} />
            <XAxis dataKey="event" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11.5 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="Registered" fill="#4338CA" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Attended" fill="#16A34A" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartCard>

        <ChartCard title="Class-wise Participation" empty={charts.classParticipation.length === 0}>
          <BarChart data={charts.classParticipation} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
            <CartesianGrid stroke="#E8EEF5" vertical={false} />
            <XAxis dataKey="className" tick={{ fontSize: 11.5 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11.5 }} />
            <Tooltip />
            <Bar dataKey="count" name="Participants" fill="#7C3AED" radius={[6, 6, 0, 0]} maxBarSize={42} />
          </BarChart>
        </ChartCard>

        <ChartCard title="Monthly Participation Trend" empty={charts.monthlyParticipation.length === 0}>
          <LineChart data={charts.monthlyParticipation} margin={{ top: 8, right: 12, left: -14, bottom: 4 }}>
            <CartesianGrid stroke="#E8EEF5" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 11.5 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11.5 }} />
            <Tooltip />
            <Line type="monotone" dataKey="count" name="Registrations" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 4 }} />
          </LineChart>
        </ChartCard>
      </div>

      {/* Report Tabs */}
      <div className="ps-card" style={{ padding: "8px 10px", display: "flex", gap: 6, flexWrap: "wrap" }} role="tablist">
        {REPORT_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              style={{
                border: active ? "1px solid var(--primary-light)" : "1px solid transparent",
                background: active ? "var(--primary-soft)" : "transparent",
                color: active ? "var(--primary)" : "var(--text-secondary)",
                borderRadius: 8,
                padding: "7px 13px",
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Report Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div>
            <strong style={{ fontSize: 16, color: "var(--heading)" }}>{reportData.title}</strong>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 4, fontSize: 12.5, color: "var(--text-secondary)" }}>
              {reportData.summaryItems.map((s) => (
                <span key={s.label}><strong>{s.label}:</strong> {s.value}</span>
              ))}
            </div>
          </div>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>
            {reportData.rows.length} row(s)
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 780 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {reportData.headers.map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "11px 13px", fontSize: 12, color: "var(--heading)", whiteSpace: "nowrap" }}>
                    {h.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.headers.length} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>
                    No data found for the selected filters.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid var(--border)" }}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} style={{ padding: "11px 13px", verticalAlign: "top" }}>{cell}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
            {reportData.grandTotalRow && reportData.rows.length > 0 && (
              <tfoot>
                <tr style={{ background: "#EFF6FF", borderTop: "2px solid #BFDBFE" }}>
                  {reportData.grandTotalRow.map((cell, idx) => (
                    <th key={idx} style={{ textAlign: "left", padding: "10px 13px", fontSize: 13, color: "#1E3A8A" }}>
                      {cell}
                    </th>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </div>
  );
}

function ChartCard({ title, empty, children }) {
  return (
    <section className="ps-card" style={{ padding: 16 }}>
      <h2 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>{title}</h2>
      {empty ? (
        <div style={{ height: 210, display: "grid", placeItems: "center", color: "var(--text-muted)", fontSize: 13.5 }}>
          No data found
        </div>
      ) : (
        <div style={{ height: 210 }}>
          <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
