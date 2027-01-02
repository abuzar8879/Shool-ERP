import React, { useMemo, useState } from "react";
import {
  Clock3,
  Coffee,
  Info,
  MapPin,
  UserRound,
} from "lucide-react";
import {
  SUBJECT_BY_ID,
  TIMETABLE_DAYS,
  TIMETABLE_PERIODS,
  TIMETABLE_SCHEDULE,
  formatTime12h,
  resolvePhase6Student,
} from "../../../data/studentPhase6DemoStore.js";

function getDemoTodayName() {
  const name = new Date().toLocaleDateString("en-US", { weekday: "long" });
  return TIMETABLE_DAYS.includes(name) ? name : "Monday";
}

export default function ParentClassTimetableSection({
  selectedApp = null,
  studentSession = null,
}) {
  const student = useMemo(() => resolvePhase6Student(selectedApp, studentSession), [selectedApp, studentSession]);
  const todayName = getDemoTodayName();
  const [viewMode, setViewMode] = useState("WEEKLY"); // WEEKLY | DAILY
  const [selectedDay, setSelectedDay] = useState(todayName);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Academics / <strong style={{ color: "#17365d" }}>Class Timetable</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Class Timetable</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              {student.studentName} · Class {student.className}-{student.section} · Academic Year {student.academicYear}
            </p>
          </div>
          <div style={{ display: "inline-flex", background: "#f1f5f9", borderRadius: 9, padding: 3, gap: 3 }}>
            {[
              ["WEEKLY", "Weekly View"],
              ["DAILY", "Daily View"],
            ].map(([k, lbl]) => (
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
        <span><strong>Read-only demo timetable:</strong> Period timings follow Admin Timetable Management (P1–P5 with Recess & Lunch). Official timetables are managed by the school office.</span>
      </div>

      {viewMode === "WEEKLY" ? (
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#f8fafc", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                  <th style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", textAlign: "left", whiteSpace: "nowrap" }}>Period / Time</th>
                  {TIMETABLE_DAYS.map((day) => (
                    <th
                      key={day}
                      style={{
                        padding: "11px 10px",
                        borderBottom: "1px solid #e2e8f0",
                        textAlign: "left",
                        background: day === todayName ? "#eff6ff" : "#f8fafc",
                        color: day === todayName ? "#1d4ed8" : "#475569",
                      }}
                    >
                      {day} {day === todayName && <span style={{ fontSize: 10, marginLeft: 4, padding: "1px 6px", borderRadius: 99, background: "#2563eb", color: "#fff" }}>Today</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TIMETABLE_PERIODS.map((p) => {
                  const isBreak = p.type !== "Lecture";
                  return (
                    <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9", background: isBreak ? "#f8fafc" : "#fff" }}>
                      <td style={{ padding: "10px 12px", whiteSpace: "nowrap", fontWeight: 700, color: "#17365d" }}>
                        <div>{p.name}</div>
                        <div style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>
                          {formatTime12h(p.startTime)} – {formatTime12h(p.endTime)}
                        </div>
                      </td>
                      {isBreak ? (
                        <td colSpan={TIMETABLE_DAYS.length} style={{ padding: "10px 12px", textAlign: "center", color: "#64748b", fontWeight: 650 }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <Coffee size={14} /> {p.name} ({p.type})
                          </span>
                        </td>
                      ) : (
                        TIMETABLE_DAYS.map((day) => {
                          const subId = TIMETABLE_SCHEDULE[day]?.[p.id];
                          const sub = SUBJECT_BY_ID[subId];
                          return (
                            <td key={day} style={{ padding: "8px 9px", background: day === todayName ? "#f8fbff" : undefined }}>
                              {sub ? (
                                <div style={{ background: sub.bg, border: `1px solid ${sub.color}30`, borderLeft: `3px solid ${sub.color}`, borderRadius: 8, padding: "7px 9px" }}>
                                  <div style={{ fontWeight: 750, color: sub.color, fontSize: 12.5 }}>{sub.name}</div>
                                  <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{sub.teacher}</div>
                                  <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 1 }}>{sub.room}</div>
                                </div>
                              ) : "—"}
                            </td>
                          );
                        })
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            {TIMETABLE_DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 9,
                  border: "1px solid #cbd5e1",
                  background: selectedDay === day ? "#2563eb" : "#fff",
                  color: selectedDay === day ? "#fff" : "#334155",
                  fontSize: 12.5,
                  fontWeight: 650,
                  cursor: "pointer",
                }}
              >
                {day}{day === todayName ? " (Today)" : ""}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {TIMETABLE_PERIODS.map((p, idx) => {
              const isBreak = p.type !== "Lecture";
              const sub = isBreak ? null : SUBJECT_BY_ID[TIMETABLE_SCHEDULE[selectedDay]?.[p.id]];
              const isNextDemo = selectedDay === todayName && p.id === "P2";
              return (
                <div
                  key={p.id}
                  style={{
                    background: isBreak ? "#f8fafc" : "#fff",
                    border: `1px solid ${isNextDemo ? "#2563eb" : "var(--border)"}`,
                    borderLeft: `4px solid ${isBreak ? "#94a3b8" : sub?.color || "#2563eb"}`,
                    borderRadius: 12,
                    padding: "13px 16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ minWidth: 96 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 750, color: "#17365d" }}>{p.name}</div>
                      <div style={{ fontSize: 11.5, color: "#64748b", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Clock3 size={11} /> {formatTime12h(p.startTime)} – {formatTime12h(p.endTime)}
                      </div>
                    </div>
                    <div>
                      {isBreak ? (
                        <div style={{ fontWeight: 650, color: "#64748b", display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Coffee size={15} /> {p.type}
                        </div>
                      ) : (
                        <>
                          <div style={{ fontSize: 15, fontWeight: 750, color: sub?.color || "#17365d" }}>{sub?.name}</div>
                          <div style={{ fontSize: 12, color: "#475569", display: "flex", gap: 12, flexWrap: "wrap", marginTop: 2 }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><UserRound size={12} /> {sub?.teacher}</span>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><MapPin size={12} /> {sub?.room}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {isNextDemo && (
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 99, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8" }}>
                      Demo Highlight · Period {idx + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
