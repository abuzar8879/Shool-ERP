import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
} from "lucide-react";
import { Button, Checkbox, StatusBadge } from "../../components/ui/index.js";
import {
  CATEGORY_STYLES,
  EVENT_CATEGORIES,
  STATUS_STYLES,
  formatDisplayDate,
  formatTime12,
  getTodayIso,
  useEventsStore,
} from "../../data/eventCalendarStore.js";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIso(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIso(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function buildMonthGrid(anchorDate) {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startDay = firstOfMonth.getDay();
  const startDate = new Date(year, month, 1 - startDay);
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(startDate);
    dt.setDate(startDate.getDate() + i);
    cells.push({
      iso: toIso(dt),
      day: dt.getDate(),
      inMonth: dt.getMonth() === month,
    });
  }
  return cells;
}

function buildWeekDays(anchorDate) {
  const start = new Date(anchorDate);
  start.setDate(anchorDate.getDate() - anchorDate.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(start);
    dt.setDate(start.getDate() + i);
    return {
      iso: toIso(dt),
      dayName: DAY_NAMES[dt.getDay()],
      dayNum: dt.getDate(),
      monthShort: dt.toLocaleString("en-IN", { month: "short" }),
    };
  });
}

export default function SchoolCalendarPage({ onViewEvent, onAddEventOnDate }) {
  const events = useEventsStore();
  const todayIso = getTodayIso();
  const [view, setView] = useState("month"); // month | week | day | agenda
  const [anchorDate, setAnchorDate] = useState(() => parseIso(todayIso));
  const [enabledCategories, setEnabledCategories] = useState(() => new Set(EVENT_CATEGORIES));
  const [includeDraftCancelled, setIncludeDraftCancelled] = useState(false);

  const visibleEvents = useMemo(() => {
    return events
      .filter((ev) => {
        if (!enabledCategories.has(ev.category)) return false;
        if (!includeDraftCancelled && (ev.status === "Draft" || ev.status === "Cancelled")) return false;
        return true;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [events, enabledCategories, includeDraftCancelled]);

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const ev of visibleEvents) {
      if (!map.has(ev.date)) map.set(ev.date, []);
      map.get(ev.date).push(ev);
    }
    return map;
  }, [visibleEvents]);

  function toggleCategory(cat) {
    setEnabledCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }

  function stepDate(direction) {
    const next = new Date(anchorDate);
    if (view === "month" || view === "agenda") next.setMonth(next.getMonth() + direction);
    else if (view === "week") next.setDate(next.getDate() + 7 * direction);
    else next.setDate(next.getDate() + direction);
    setAnchorDate(next);
  }

  function goToday() {
    setAnchorDate(parseIso(todayIso));
  }

  const headerTitle = useMemo(() => {
    if (view === "day") {
      return anchorDate.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    if (view === "week") {
      const days = buildWeekDays(anchorDate);
      return `${days[0].dayNum} ${days[0].monthShort} – ${days[6].dayNum} ${days[6].monthShort} ${anchorDate.getFullYear()}`;
    }
    return anchorDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }, [view, anchorDate]);

  const monthCells = useMemo(() => buildMonthGrid(anchorDate), [anchorDate]);
  const weekDays = useMemo(() => buildWeekDays(anchorDate), [anchorDate]);
  const dayIso = toIso(anchorDate);
  const agendaMonthPrefix = `${anchorDate.getFullYear()}-${String(anchorDate.getMonth() + 1).padStart(2, "0")}`;
  const agendaEvents = useMemo(
    () => visibleEvents.filter((e) => e.date.startsWith(agendaMonthPrefix)),
    [visibleEvents, agendaMonthPrefix]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Page Heading */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#F5F3FF", color: "#7C3AED", border: "1px solid #DDD6FE", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <CalendarDays size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              School Calendar
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Click any event to open details, or click an empty date to add a new event.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAddEventOnDate?.(dayIso)}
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
      </div>

      {/* Category Filter Chips + Colour Legend */}
      <section className="ps-card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" }}>
            {EVENT_CATEGORIES.map((cat) => {
              const style = CATEGORY_STYLES[cat];
              const active = enabledCategories.has(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  aria-pressed={active}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "5px 11px",
                    borderRadius: 999,
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    border: `1.5px solid ${active ? style.color : "var(--border)"}`,
                    background: active ? style.bg : "#f8fafc",
                    color: active ? style.text : "var(--text-muted)",
                    opacity: active ? 1 : 0.65,
                  }}
                >
                  <span style={{ width: 9, height: 9, borderRadius: 999, background: style.color }} />
                  {cat}
                </button>
              );
            })}
          </div>

          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <Checkbox
              id="cal-show-drafts"
              checked={includeDraftCancelled}
              onChange={(e) => setIncludeDraftCancelled(e.target.checked)}
              label="Show Draft / Cancelled"
            />
            <Button size="sm" variant="ghost" onClick={() => setEnabledCategories(new Set(EVENT_CATEGORIES))}>
              Show All
            </Button>
          </div>
        </div>
      </section>

      {/* Toolbar: Prev / Next / Today + Views */}
      <section className="ps-card" style={{ padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Button size="sm" variant="secondary" icon={<ChevronLeft size={15} />} onClick={() => stepDate(-1)} aria-label="Previous" />
          <Button size="sm" variant="soft" onClick={goToday}>Today</Button>
          <Button size="sm" variant="secondary" icon={<ChevronRight size={15} />} onClick={() => stepDate(1)} aria-label="Next" />
          <h2 style={{ margin: "0 0 0 8px", fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
            {headerTitle}
          </h2>
        </div>

        <div style={{ display: "inline-flex", background: "var(--surface-secondary)", padding: 4, borderRadius: 10, border: "1px solid var(--border)", gap: 2 }}>
          {[
            { id: "month", label: "Month" },
            { id: "week", label: "Week" },
            { id: "day", label: "Day" },
            { id: "agenda", label: "Agenda" },
          ].map((v) => {
            const active = view === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                style={{
                  border: 0,
                  borderRadius: 7,
                  padding: "6px 12px",
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  background: active ? "#2563EB" : "transparent",
                  color: active ? "#ffffff" : "var(--text-secondary)",
                  cursor: "pointer",
                }}
              >
                {v.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* MONTH VIEW */}
      {view === "month" && (
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 700 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {DAY_NAMES.map((dn) => (
                  <div key={dn} style={{ padding: "10px 8px", textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--heading)" }}>
                    {dn.toUpperCase()}
                  </div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
                {monthCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.iso) || [];
                  const isToday = cell.iso === todayIso;
                  return (
                    <div
                      key={cell.iso}
                      onClick={(e) => {
                        if (e.target === e.currentTarget || e.target.dataset?.addSlot === "true") {
                          onAddEventOnDate?.(cell.iso);
                        }
                      }}
                      title={`Click to add an event on ${cell.iso}`}
                      style={{
                        minHeight: 108,
                        padding: 6,
                        borderRight: "1px solid var(--border)",
                        borderBottom: "1px solid var(--border)",
                        background: isToday ? "#EFF6FF" : cell.inMonth ? "#ffffff" : "#F8FAFC",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <div
                        data-add-slot="true"
                        style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                      >
                        <span
                          data-add-slot="true"
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: 999,
                            display: "grid",
                            placeItems: "center",
                            fontSize: 12,
                            fontWeight: isToday ? 800 : 600,
                            background: isToday ? "#2563EB" : "transparent",
                            color: isToday ? "#ffffff" : cell.inMonth ? "var(--heading)" : "var(--text-muted)",
                          }}
                        >
                          {cell.day}
                        </span>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                        {dayEvents.slice(0, 3).map((ev) => {
                          const cat = CATEGORY_STYLES[ev.category] || { color: "#2563EB", bg: "#EFF6FF", text: "#1D4ED8" };
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onViewEvent?.(ev.id);
                              }}
                              style={{
                                border: 0,
                                borderLeft: `3px solid ${cat.color}`,
                                background: cat.bg,
                                color: cat.text,
                                borderRadius: 5,
                                padding: "3px 6px",
                                fontSize: 11.5,
                                fontWeight: 700,
                                textAlign: "left",
                                cursor: "pointer",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                textDecoration: ev.status === "Cancelled" ? "line-through" : "none",
                                opacity: ev.status === "Draft" ? 0.78 : 1,
                              }}
                              title={`${ev.name} (${ev.category} · ${ev.status})`}
                            >
                              {ev.name}
                            </button>
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <span style={{ fontSize: 11, color: "var(--text-secondary)", fontWeight: 600, paddingLeft: 4 }}>
                            +{dayEvents.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* WEEK VIEW */}
      {view === "week" && (
        <section className="ps-card" style={{ padding: 14, overflowX: "auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(125px, 1fr))", gap: 10 }}>
            {weekDays.map((wd) => {
              const dayEvents = eventsByDate.get(wd.iso) || [];
              const isToday = wd.iso === todayIso;
              return (
                <div
                  key={wd.iso}
                  onClick={(e) => {
                    if (e.target === e.currentTarget) onAddEventOnDate?.(wd.iso);
                  }}
                  style={{
                    minHeight: 220,
                    padding: 10,
                    borderRadius: 10,
                    border: isToday ? "1.5px solid #2563EB" : "1px solid var(--border)",
                    background: isToday ? "#EFF6FF" : "#ffffff",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    cursor: "pointer",
                  }}
                >
                  <div style={{ borderBottom: "1px solid var(--border)", paddingBottom: 6 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: isToday ? "#2563EB" : "var(--text-muted)" }}>
                      {wd.dayName.toUpperCase()}
                    </div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "var(--heading)" }}>
                      {wd.dayNum} <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>{wd.monthShort}</span>
                    </div>
                  </div>
                  {dayEvents.length === 0 ? (
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Click to add</span>
                  ) : (
                    dayEvents.map((ev) => {
                      const cat = CATEGORY_STYLES[ev.category] || { color: "#2563EB", bg: "#EFF6FF", text: "#1D4ED8" };
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewEvent?.(ev.id);
                          }}
                          style={{
                            border: 0,
                            borderLeft: `3px solid ${cat.color}`,
                            background: cat.bg,
                            color: cat.text,
                            borderRadius: 7,
                            padding: "6px 8px",
                            textAlign: "left",
                            cursor: "pointer",
                            fontSize: 12,
                          }}
                        >
                          <div style={{ fontWeight: 700 }}>{ev.name}</div>
                          <div style={{ fontSize: 11, opacity: 0.85 }}>{formatTime12(ev.startTime)}</div>
                        </button>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* DAY VIEW */}
      {view === "day" && (
        <section className="ps-card" style={{ padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
              Events on {formatDisplayDate(dayIso)}
            </h3>
            <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => onAddEventOnDate?.(dayIso)}>
              Add Event on This Date
            </Button>
          </div>

          {(eventsByDate.get(dayIso) || []).length === 0 ? (
            <div style={{ padding: 36, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
              No events scheduled on this date.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(eventsByDate.get(dayIso) || []).map((ev) => (
                <AgendaRow key={ev.id} ev={ev} onViewEvent={onViewEvent} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* AGENDA / LIST VIEW */}
      {view === "agenda" && (
        <section className="ps-card" style={{ padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Agenda for {headerTitle} ({agendaEvents.length} event{agendaEvents.length === 1 ? "" : "s"})
          </h3>
          {agendaEvents.length === 0 ? (
            <div style={{ padding: 36, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
              No matching events in {headerTitle}.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {agendaEvents.map((ev) => (
                <AgendaRow key={ev.id} ev={ev} onViewEvent={onViewEvent} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function AgendaRow({ ev, onViewEvent }) {
  const cat = CATEGORY_STYLES[ev.category] || { color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE", text: "#1D4ED8" };
  const statusStyle = STATUS_STYLES[ev.status] || STATUS_STYLES.Draft;
  return (
    <button
      type="button"
      onClick={() => onViewEvent?.(ev.id)}
      style={{
        width: "100%",
        textAlign: "left",
        padding: 14,
        borderRadius: 11,
        border: "1px solid var(--border)",
        borderLeft: `5px solid ${cat.color}`,
        background: "#ffffff",
        cursor: "pointer",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <strong style={{ fontSize: 15, color: "var(--heading)" }}>{ev.name}</strong>
          <span style={{ fontSize: 11.5, fontWeight: 700, padding: "2px 9px", borderRadius: 999, background: cat.bg, color: cat.text, border: `1px solid ${cat.border}` }}>
            {ev.category}
          </span>
        </div>
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 12.5, color: "var(--text-secondary)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <CalendarDays size={13} /> {formatDisplayDate(ev.date)}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Clock size={13} /> {formatTime12(ev.startTime)} – {formatTime12(ev.endTime)}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <MapPin size={13} /> {ev.venue}
          </span>
        </div>
      </div>
      <StatusBadge tone={statusStyle.tone}>{ev.status}</StatusBadge>
    </button>
  );
}
