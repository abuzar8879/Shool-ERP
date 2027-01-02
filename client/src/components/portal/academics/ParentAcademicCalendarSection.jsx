import React, { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Info,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import {
  EVENT_COLOR_MAP,
  EVENT_TYPES,
} from "../../../data/academicCalendarStore.js";
import {
  DEMO_CALENDAR_EVENTS,
  formatPhase6Date,
} from "../../../data/studentPhase6DemoStore.js";

const MONTHS = [
  { year: 2027, month: 0, label: "January 2027" },
  { year: 2027, month: 1, label: "February 2027" },
];

export default function ParentAcademicCalendarSection() {
  const [monthIdx, setMonthIdx] = useState(0);
  const [viewMode, setViewMode] = useState("MONTH"); // MONTH | AGENDA
  const [category, setCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  const activeMonth = MONTHS[monthIdx];
  const monthPrefix = `${activeMonth.year}-${String(activeMonth.month + 1).padStart(2, "0")}`;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEMO_CALENDAR_EVENTS.filter((e) => {
      if (category !== "ALL" && e.type !== category) return false;
      if (q && !`${e.title} ${e.type} ${e.description}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [category, search]);

  const monthEvents = useMemo(
    () => filtered.filter((e) => e.date.startsWith(monthPrefix)),
    [filtered, monthPrefix]
  );

  const daysInMonth = new Date(activeMonth.year, activeMonth.month + 1, 0).getDate();
  const firstDow = new Date(activeMonth.year, activeMonth.month, 1).getDay(); // 0=Sun
  const todayIso = "2027-01-02";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Academics / <strong style={{ color: "#17365d" }}>Academic Calendar</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Academic Calendar</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>Holidays, examinations, school events, and academic activities.</p>
          </div>
          <div style={{ display: "inline-flex", background: "#f1f5f9", borderRadius: 9, padding: 3, gap: 3 }}>
            {[["MONTH", "Month View"], ["AGENDA", "Agenda / List"]].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setViewMode(k)}
                style={{ border: 0, background: viewMode === k ? "#fff" : "transparent", color: viewMode === k ? "#1d4ed8" : "#475569", padding: "6px 13px", borderRadius: 7, fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span><strong>Demo calendar:</strong> Categories reuse Admin Academic Calendar event types. Read-only view for students.</span>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search events..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="ALL">All Categories</option>
          {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
        {(search || category !== "ALL") && (
          <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setCategory("ALL"); }}>Reset</Button>
        )}
      </div>

      {viewMode === "MONTH" ? (
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14 }}>
            <Button size="sm" variant="secondary" icon={<ChevronLeft size={14} />} disabled={monthIdx === 0} onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}>Prev</Button>
            <strong style={{ fontSize: 17, color: "#17365d" }}>{activeMonth.label}</strong>
            <Button size="sm" variant="secondary" disabled={monthIdx === MONTHS.length - 1} onClick={() => setMonthIdx((i) => Math.min(MONTHS.length - 1, i + 1))}>
              Next <ChevronRight size={14} />
            </Button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 620 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 5, marginBottom: 5 }}>
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} style={{ textAlign: "center", fontSize: 11.5, fontWeight: 700, color: "#64748b", padding: "4px 0" }}>{d}</div>
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 5 }}>
                {Array.from({ length: firstDow }).map((_, i) => <div key={`pad-${i}`} style={{ minHeight: 74, background: "#f8fafc", borderRadius: 8 }} />)}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const day = idx + 1;
                  const iso = `${activeMonth.year}-${String(activeMonth.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                  const dayEvents = monthEvents.filter((e) => e.date === iso);
                  const isToday = iso === todayIso;
                  return (
                    <div
                      key={iso}
                      style={{
                        minHeight: 78,
                        border: `1.5px solid ${isToday ? "#2563eb" : "#e2e8f0"}`,
                        background: isToday ? "#eff6ff" : "#fff",
                        borderRadius: 8,
                        padding: 6,
                        display: "flex",
                        flexDirection: "column",
                        gap: 3,
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: isToday ? 800 : 650, color: isToday ? "#1d4ed8" : "#334155" }}>{day}</span>
                      {dayEvents.map((ev) => {
                        const c = EVENT_COLOR_MAP[ev.type] || EVENT_COLOR_MAP.Other;
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            style={{
                              border: `1px solid ${c.border}`,
                              background: c.bg,
                              color: c.color,
                              fontSize: 10,
                              fontWeight: 700,
                              borderRadius: 5,
                              padding: "2px 4px",
                              textAlign: "left",
                              cursor: "pointer",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {ev.title}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {filtered.map((ev) => {
            const c = EVENT_COLOR_MAP[ev.type] || EVENT_COLOR_MAP.Other;
            return (
              <div
                key={ev.id}
                onClick={() => setSelectedEvent(ev)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter") setSelectedEvent(ev); }}
                style={{
                  background: "#fff",
                  border: "1px solid var(--border)",
                  borderLeft: `4px solid ${c.color}`,
                  borderRadius: 12,
                  padding: 14,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  cursor: "pointer",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 14.5, color: "#17365d" }}>{ev.title}</strong>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: c.bg, border: `1px solid ${c.border}`, color: c.color }}>{ev.type}</span>
                  </div>
                  <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 4 }}>{ev.description}</div>
                </div>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 650, color: "#17365d", whiteSpace: "nowrap" }}>
                  <CalendarDays size={14} color="#2563eb" />
                  {formatPhase6Date(ev.date)}{ev.endDate && ev.endDate !== ev.date ? ` – ${formatPhase6Date(ev.endDate)}` : ""}
                </span>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 36, textAlign: "center", color: "#64748b" }}>
              No calendar events match your filters.
            </div>
          )}
        </section>
      )}

      {selectedEvent && (
        <div role="dialog" aria-modal="true" onClick={() => setSelectedEvent(null)} style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 460px)", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: (EVENT_COLOR_MAP[selectedEvent.type] || EVENT_COLOR_MAP.Other).bg, color: (EVENT_COLOR_MAP[selectedEvent.type] || EVENT_COLOR_MAP.Other).color }}>
                  {selectedEvent.type}
                </span>
                <h2 style={{ margin: "6px 0 0", fontSize: 18, color: "#17365d" }}>{selectedEvent.title}</h2>
              </div>
              <button type="button" onClick={() => setSelectedEvent(null)} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ fontSize: 13, color: "#475569", marginBottom: 8 }}>
              <strong>Date:</strong> {formatPhase6Date(selectedEvent.date)}{selectedEvent.endDate && selectedEvent.endDate !== selectedEvent.date ? ` to ${formatPhase6Date(selectedEvent.endDate)}` : ""}
            </div>
            <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "#334155", lineHeight: 1.6 }}>{selectedEvent.description}</p>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="primary" onClick={() => setSelectedEvent(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
