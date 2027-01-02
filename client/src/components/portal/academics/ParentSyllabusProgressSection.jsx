import React, { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Info,
  Layers,
} from "lucide-react";
import {
  computeSyllabusStats,
  formatPhase6Date,
  resolvePhase6Student,
} from "../../../data/studentPhase6DemoStore.js";

function statusTone(status) {
  if (status === "Completed") return { bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" };
  if (status === "In Progress") return { bg: "#fffbeb", border: "#fde68a", color: "#b45309" };
  return { bg: "#f1f5f9", border: "#cbd5e1", color: "#475569" };
}

export default function ParentSyllabusProgressSection({
  selectedApp = null,
  studentSession = null,
}) {
  const student = useMemo(() => resolvePhase6Student(selectedApp, studentSession), [selectedApp, studentSession]);
  const stats = useMemo(() => computeSyllabusStats(), []);
  const [activeSubjectId, setActiveSubjectId] = useState(stats.bySubject[0]?.subjectId || "");

  const activeSubject = stats.bySubject.find((s) => s.subjectId === activeSubjectId) || stats.bySubject[0];

  const chartData = useMemo(
    () =>
      stats.bySubject.map((s) => ({
        subject: s.subjectName.length > 10 ? s.subjectName.slice(0, 10) : s.subjectName,
        Completed: s.completed,
        Pending: s.pending,
      })),
    [stats.bySubject]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Academics / <strong style={{ color: "#17365d" }}>Syllabus & Progress</strong>
        </div>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Syllabus & Progress</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
          Subject-wise syllabus completion for {student.studentName} · Class {student.className}-{student.section} ({student.academicYear}).
        </p>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span><strong>Read-only demo view:</strong> Chapter statuses follow Admin Syllabus Planning (<code>Not Started</code>, <code>In Progress</code>, <code>Completed</code>).</span>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Subjects", value: stats.totalSubjects, color: "#17365d", bg: "#f1f5f9", Icon: BookOpen },
          { label: "Total Chapters", value: stats.totalChapters, color: "#6d28d9", bg: "#f5f3ff", Icon: Layers },
          { label: "Completed Chapters", value: stats.completedChapters, color: "#15803d", bg: "#f0fdf4", Icon: CheckCircle2 },
          { label: "Pending Chapters", value: stats.pendingChapters, color: "#d97706", bg: "#fffbeb", Icon: Clock3 },
        ].map(({ label, value, color, bg, Icon }) => (
          <div key={label} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
            </div>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Icon size={18} />
            </div>
          </div>
        ))}
      </div>

      {/* Overall Progress Bar + Chart */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 14 }}>
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 16, color: "#17365d" }}>Overall Syllabus Completion</h2>
            <strong style={{ fontSize: 20, color: "#1d4ed8" }}>{stats.overallPct}%</strong>
          </div>
          <div style={{ width: "100%", height: 12, borderRadius: 999, background: "#e2e8f0", overflow: "hidden" }}>
            <div style={{ width: `${stats.overallPct}%`, height: "100%", background: "#2563eb", borderRadius: 999 }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 9, marginTop: 4 }}>
            {stats.bySubject.map((s) => (
              <div key={s.subjectId}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 650, color: "#334155", marginBottom: 4 }}>
                  <span>{s.subjectName}</span>
                  <span style={{ color: s.color }}>{s.pct}% ({s.completed}/{s.total})</span>
                </div>
                <div style={{ width: "100%", height: 7, borderRadius: 999, background: "#e2e8f0", overflow: "hidden" }}>
                  <div style={{ width: `${s.pct}%`, height: "100%", background: s.color, borderRadius: 999 }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16, color: "#17365d" }}>Completed vs Pending Chapters</h2>
          <div style={{ width: "100%", height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Completed" stackId="a" fill="#16a34a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Pending" stackId="a" fill="#f59e0b" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Subject Tabs + Chapters Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          {stats.bySubject.map((s) => {
            const active = s.subjectId === activeSubject?.subjectId;
            return (
              <button
                key={s.subjectId}
                type="button"
                onClick={() => setActiveSubjectId(s.subjectId)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 9,
                  border: `1px solid ${active ? s.color : "#cbd5e1"}`,
                  background: active ? s.bg : "#fff",
                  color: active ? s.color : "#334155",
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {s.subjectName} ({s.pct}%)
              </button>
            );
          })}
        </div>

        {activeSubject && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, color: "#17365d" }}>{activeSubject.subjectName}</h3>
                <div style={{ fontSize: 12.5, color: "#64748b" }}>
                  Teacher: {activeSubject.teacher} · {activeSubject.completed} of {activeSubject.total} chapters completed
                </div>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, padding: "4px 11px", borderRadius: 99, background: activeSubject.bg, color: activeSubject.color }}>
                {activeSubject.pct}% Complete
              </span>
            </div>

            <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
              <table style={{ width: "100%", minWidth: 680, borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                    {["Chapter #", "Chapter Name", "Topics", "Completion Status", "Completion Date"].map((h) => (
                      <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {activeSubject.chapters.map((ch) => {
                    const tone = statusTone(ch.status);
                    return (
                      <tr key={ch.no} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "10px 12px", fontWeight: 700, color: "#1d4ed8", whiteSpace: "nowrap" }}>Ch {ch.no}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 700, color: "#17365d" }}>{ch.name}</td>
                        <td style={{ padding: "10px 12px", color: "#475569" }}>{ch.topics}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: tone.bg, border: `1px solid ${tone.border}`, color: tone.color, whiteSpace: "nowrap" }}>
                            {ch.status}
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{ch.date ? formatPhase6Date(ch.date) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
