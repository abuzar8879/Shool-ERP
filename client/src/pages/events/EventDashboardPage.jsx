import React, { useMemo } from "react";
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  FileEdit,
  Globe,
  LayoutDashboard,
  MapPin,
  Plus,
  UserRoundPlus,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, StatusBadge } from "../../components/ui/index.js";
import {
  CATEGORY_STYLES,
  EVENT_CATEGORIES,
  STATUS_STYLES,
  formatDisplayDate,
  formatTime12,
  getTodayIso,
  useEventsStore,
} from "../../data/eventCalendarStore.js";
import { useEventRegistrationsStore } from "../../data/eventPhase2Store.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function EventDashboardPage({ onAddEvent, onViewEvent, onNavigate }) {
  const events = useEventsStore();
  const registrations = useEventRegistrationsStore();
  const today = getTodayIso();

  const regCountByEvent = useMemo(() => {
    const map = new Map();
    for (const r of registrations) {
      if (r.status === "Cancelled") continue;
      map.set(r.eventId, (map.get(r.eventId) || 0) + 1);
    }
    return map;
  }, [registrations]);

  const stats = useMemo(() => {
    const total = events.length;
    const todays = events.filter((e) => e.date === today && e.status !== "Cancelled").length;
    const upcoming = events.filter((e) => e.date > today && e.status !== "Cancelled" && e.status !== "Completed").length;
    const completed = events.filter((e) => e.status === "Completed").length;
    const published = events.filter((e) => e.status === "Published").length;
    const draft = events.filter((e) => e.status === "Draft").length;
    return { total, todays, upcoming, completed, published, draft, totalRegistrations: registrations.length };
  }, [events, registrations, today]);

  const todaysList = useMemo(
    () =>
      events
        .filter((e) => e.date === today)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [events, today]
  );

  const upcomingList = useMemo(
    () =>
      events
        .filter((e) => e.date > today && e.status !== "Cancelled" && e.status !== "Completed")
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
        .slice(0, 5),
    [events, today]
  );

  const recentList = useMemo(
    () =>
      [...events]
        .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
        .slice(0, 5),
    [events]
  );

  const monthlyData = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      if (!ev.date) continue;
      const [y, m] = ev.date.split("-");
      const key = `${y}-${m}`;
      const label = `${MONTHS[Number(m) - 1] || m} ${y.slice(-2)}`;
      const entry = map.get(key) || { key, month: label, count: 0 };
      entry.count += 1;
      map.set(key, entry);
    }
    return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
  }, [events]);

  const categoryData = useMemo(() => {
    return EVENT_CATEGORIES.map((cat) => ({
      name: CATEGORY_STYLES[cat]?.short || cat,
      fullName: cat,
      value: events.filter((e) => e.category === cat).length,
      color: CATEGORY_STYLES[cat]?.color || "#2563EB",
    })).filter((c) => c.value > 0);
  }, [events]);

  const kpiCards = [
    { label: "Total Events", value: stats.total, color: "#2563EB", bg: "#EFF6FF", Icon: CalendarRange, target: "events" },
    { label: "Today's Events", value: stats.todays, color: "#0D9488", bg: "#F0FDFA", Icon: CalendarClock, target: "event-calendar" },
    { label: "Upcoming Events", value: stats.upcoming, color: "#7C3AED", bg: "#F5F3FF", Icon: CalendarDays, target: "event-calendar" },
    { label: "Completed Events", value: stats.completed, color: "#0284C7", bg: "#F0F9FF", Icon: CheckCircle2, target: "events" },
    { label: "Published Events", value: stats.published, color: "#16A34A", bg: "#F0FDF4", Icon: Globe, target: "events" },
    { label: "Draft Events", value: stats.draft, color: "#EA580C", bg: "#FFF7ED", Icon: FileEdit, target: "events" },
    { label: "Total Registrations", value: stats.totalRegistrations, color: "#4338CA", bg: "#EEF2FF", Icon: UserRoundPlus, target: "event-registration" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Header + Quick Actions */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <LayoutDashboard size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Event Dashboard
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Overview of school events, schedules, category breakdown, and upcoming highlights.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => onAddEvent?.("")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 9,
              border: 0,
              background: "#16A34A",
              color: "#fff",
              fontWeight: 600,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            <Plus size={16} /> Add Event
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.("event-calendar")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 9,
              border: 0,
              background: "#7C3AED",
              color: "#fff",
              fontWeight: 600,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            <CalendarDays size={15} /> View Calendar
          </button>
          <Button variant="primary" icon={<CalendarCheck size={15} />} onClick={() => onNavigate?.("events")}>
            View All Events
          </Button>
        </div>
      </div>

      {/* 6 KPI Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 13 }}>
        {kpiCards.map(({ label, value, color, bg, Icon, target }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate?.(target)}
            className="ps-card"
            style={{
              textAlign: "left",
              padding: 16,
              border: "1px solid var(--border)",
              borderTop: `3px solid ${color}`,
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{label}</span>
              <span style={{ width: 34, height: 34, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Icon size={17} />
              </span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: "var(--heading)", lineHeight: 1 }}>{value}</div>
          </button>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
        <section className="ps-card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Monthly Events
          </h2>
          {monthlyData.length === 0 ? (
            <div style={{ height: 240, display: "grid", placeItems: "center", color: "var(--text-muted)" }}>No events yet</div>
          ) : (
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                  <CartesianGrid stroke="#E8EEF5" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: "#475569", fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "#475569", fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Events" fill="#2563EB" radius={[7, 7, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="ps-card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Events by Category
          </h2>
          {categoryData.length === 0 ? (
            <div style={{ height: 240, display: "grid", placeItems: "center", color: "var(--text-muted)" }}>No events yet</div>
          ) : (
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={3}
                    stroke="#ffffff"
                    strokeWidth={2}
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Lists Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
        <EventListCard
          title="Today's Events"
          badgeText={formatDisplayDate(today)}
          events={todaysList}
          emptyText="No events scheduled for today."
          onViewEvent={onViewEvent}
        />
        <EventListCard
          title="Upcoming Events"
          badgeText={`${upcomingList.length} shown`}
          events={upcomingList}
          regCountByEvent={regCountByEvent}
          emptyText="No upcoming events."
          onViewEvent={onViewEvent}
        />
        <EventListCard
          title="Recently Added Events"
          badgeText="Latest 5"
          events={recentList}
          emptyText="No recently added events."
          onViewEvent={onViewEvent}
        />
      </div>
    </div>
  );
}

function EventListCard({ title, badgeText, events, regCountByEvent, emptyText, onViewEvent }) {
  return (
    <section className="ps-card" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>{title}</h2>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", background: "var(--surface-secondary)", padding: "3px 9px", borderRadius: 999 }}>
          {badgeText}
        </span>
      </div>

      <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        {events.length === 0 ? (
          <div style={{ padding: "20px 12px", textAlign: "center", fontSize: 13.5, color: "var(--text-muted)" }}>
            {emptyText}
          </div>
        ) : (
          events.map((ev) => {
            const cat = CATEGORY_STYLES[ev.category] || { color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE", text: "#1D4ED8" };
            const statusStyle = STATUS_STYLES[ev.status] || STATUS_STYLES.Draft;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => onViewEvent?.(ev.id)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  border: "1px solid var(--border)",
                  borderLeft: `4px solid ${cat.color}`,
                  borderRadius: 10,
                  background: "#ffffff",
                  padding: "10px 12px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 5,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <strong style={{ fontSize: 14, color: "var(--heading)" }}>{ev.name}</strong>
                  <StatusBadge tone={statusStyle.tone}>{ev.status}</StatusBadge>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12, color: "var(--text-secondary)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <CalendarDays size={12} /> {formatDisplayDate(ev.date)}
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Clock size={12} /> {formatTime12(ev.startTime)}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-muted)" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={12} /> {ev.venue}
                  </span>
                  {regCountByEvent && (
                    <span style={{ fontWeight: 700, color: "#4338CA", background: "#EEF2FF", padding: "2px 8px", borderRadius: 999, fontSize: 11 }}>
                      {regCountByEvent.get(ev.id) || 0} registered
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
