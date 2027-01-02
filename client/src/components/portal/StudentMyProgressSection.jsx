import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Clock3,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, StatusBadge } from "../ui/index.js";
import {
  computeLearningProgress,
  formatLearningDate,
  loadLearningDemoState,
  resolveLearningStudent,
  subscribeLearningDemoState,
} from "../../data/studentLearningDemoStore.js";

export default function StudentMyProgressSection({
  studentSession = null,
  selectedApp = null,
  onViewStudyMaterials,
}) {
  const student = useMemo(
    () => resolveLearningStudent(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [state, setState] = useState(loadLearningDemoState);

  useEffect(() => subscribeLearningDemoState(setState), []);

  const progress = useMemo(() => computeLearningProgress(state), [state]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          My Learning / <strong style={{ color: "#17365d" }}>Learning Progress</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)", display: "flex", alignItems: "center", gap: 9 }}>
              <TrendingUp size={24} color="#15803d" /> Learning Progress
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Live completion overview for {student.studentName} · Class {student.className}-{student.section} (updates from Study Materials, Assignments &amp; Quizzes).
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 11px", borderRadius: 99, background: "#fef3c7", border: "1px solid #fcd34d", color: "#92400e" }}>
              Demo data
            </span>
            {onViewStudyMaterials && (
              <Button size="sm" variant="primary" icon={<BookOpen size={13} />} onClick={onViewStudyMaterials}>
                Open Study Materials
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 12, padding: "15px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Overall Progress</span>
            <TrendingUp size={17} color="#1d4ed8" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#1d4ed8", marginTop: 5 }}>{progress.overallPct}%</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>{progress.completedWork} of {progress.totalWork} activities done</div>
        </div>

        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: "15px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Completed Work</span>
            <CheckCircle2 size={17} color="#15803d" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#15803d", marginTop: 5 }}>{progress.completedWork}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>Materials {progress.matDone}/{progress.matTotal} · Assign {progress.asgDone}/{progress.asgTotal} · Quiz {progress.qzDone}/{progress.qzTotal}</div>
        </div>

        <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 12, padding: "15px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Pending Work</span>
            <Clock3 size={17} color="#b45309" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#b45309", marginTop: 5 }}>{progress.pendingWork}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>Remaining materials, assignments &amp; quizzes</div>
        </div>

        <div style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: 12, padding: "15px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Study Materials</span>
            <BookOpen size={17} color="#6d28d9" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#6d28d9", marginTop: 5 }}>{progress.matDone}/{progress.matTotal}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>Viewed out of assigned items</div>
        </div>
      </div>

      {/* Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 14 }}>
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 16, color: "#17365d" }}>Subject-wise Progress (%)</h2>
          <p style={{ margin: "0 0 12px", fontSize: 12, color: "#64748b" }}>Combined materials, assignments &amp; quizzes per subject</p>
          <div style={{ width: "100%", height: 265 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progress.subjectStats} margin={{ top: 8, right: 10, left: -14, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 11, fill: "#475569" }} interval={0} angle={-18} textAnchor="end" height={48} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip formatter={(v, _n, item) => [`${v}% (${item.payload.completed}/${item.payload.total})`, "Completed"]} />
                <Bar dataKey="percentage" radius={[6, 6, 0, 0]}>
                  {progress.subjectStats.map((entry) => (
                    <Cell key={entry.subjectId} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 16, color: "#17365d" }}>Weekly Completion Trend</h2>
          <p style={{ margin: "0 0 12px", fontSize: 12, color: "#64748b" }}>Cumulative completed learning tasks</p>
          <div style={{ width: "100%", height: 265 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={progress.weeklyTrend} margin={{ top: 8, right: 18, left: -14, bottom: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" tick={{ fontSize: 11.5, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="completed"
                  name="Completed Tasks"
                  stroke="#15803d"
                  strokeWidth={3}
                  dot={{ r: 6, fill: "#15803d", stroke: "#fff", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Subject-wise Breakdown Table + Recent Activity */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 14 }}>
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16, color: "#17365d" }}>Subject Breakdown</h2>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #e2e8f0" }}>Subject</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #e2e8f0" }}>Done</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #e2e8f0" }}>Pending</th>
                  <th style={{ padding: "8px 10px", borderBottom: "1px solid #e2e8f0", textAlign: "right" }}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {progress.subjectStats.map((s) => (
                  <tr key={s.subjectId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "9px 10px", fontWeight: 700, color: "#17365d" }}>{s.subject}</td>
                    <td style={{ padding: "9px 10px", color: "#15803d", fontWeight: 700 }}>{s.completed}</td>
                    <td style={{ padding: "9px 10px", color: "#b45309", fontWeight: 700 }}>{s.pending}</td>
                    <td style={{ padding: "9px 10px", textAlign: "right", fontWeight: 800, color: s.color }}>{s.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <h2 style={{ margin: "0 0 10px", fontSize: 16, color: "#17365d", display: "flex", alignItems: "center", gap: 7 }}>
            <Activity size={17} color="#2563eb" /> Recent Activity
          </h2>
          {progress.recentActivity.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: "#64748b" }}>No data found</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {progress.recentActivity.map((act) => (
                <div key={act.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, padding: "9px 11px", borderRadius: 9, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#17365d" }}>{act.title}</div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>{act.subject} · {formatLearningDate(act.date)}</div>
                  </div>
                  <StatusBadge tone={act.kind === "Quiz" ? "success" : act.kind === "Assignment" ? "blue" : "neutral"}>
                    {act.kind}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
