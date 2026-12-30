import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Image as ImageIcon,
  Link2,
  Play,
  Presentation,
  RotateCcw,
  Search,
  Video,
} from "lucide-react";
import { Button, Input, Pagination, Select } from "../ui/index.js";
import { getEnrolledStudents } from "../../data/studentDirectoryStore.js";
import { getActiveSubjectsForClass, getSubjectById } from "../../data/subjectManagementStore.js";
import {
  CONTENT_TYPES,
  getEligibleStudentContents,
  getStudentContentProgress,
  getStudentLearningProgressSummary,
  subscribeLearningContentStore,
} from "../../data/learningContentStore.js";

function typeVisual(type) {
  if (type === "PDF Notes" || type === "Worksheet") return { Icon: FileText, color: "#DC2626", bg: "#FEE2E2" };
  if (type === "Video Lecture" || type === "YouTube Video") return { Icon: Video, color: "#7C3AED", bg: "#F3E8FF" };
  if (type === "Word Document") return { Icon: FileText, color: "#2563EB", bg: "#DBEAFE" };
  if (type === "PowerPoint Presentation") return { Icon: Presentation, color: "#EA580C", bg: "#FFEDD5" };
  if (type === "Image") return { Icon: ImageIcon, color: "#15803D", bg: "#DCFCE7" };
  if (type === "External Resource Link") return { Icon: Link2, color: "#1D4ED8", bg: "#EFF6FF" };
  return { Icon: BookOpen, color: "#334155", bg: "#F1F5F9" };
}

function statusBadge(displayStatus) {
  if (displayStatus === "Completed") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (displayStatus === "In Progress") return { bg: "#FEF3C7", color: "#B45309", border: "#FDE68A" };
  if (displayStatus === "Viewed") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function fmtDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return String(iso).slice(0, 10);
  }
}

function dateKey(iso) {
  return iso ? String(iso).slice(0, 10) : "";
}

/**
 * Student Portal -> My Learning -> My Progress.
 * Purely derived from learningContentStore.js + shared ps_learning_activity_v1 records.
 * No duplicated progress store, no fake historical activity, no arbitrary reading percentages.
 */
export default function StudentMyProgressSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
  onOpenMaterial,
  onViewStudyMaterials,
}) {
  const [tick, setTick] = useState(0);
  const allActiveStudents = useMemo(
    () => getEnrolledStudents().filter((s) => s.status === "Active"),
    [tick]
  );

  const resolvedSessionStudent = useMemo(() => {
    const adm = studentSession?.admissionNo || selectedApp?.admissionNo || "";
    const appId = studentSession?.applicationId || selectedApp?.id || "";
    const name = String(studentSession?.studentName || selectedApp?.studentName || presenter?.name || "").trim().toLowerCase();
    return (
      allActiveStudents.find(
        (s) =>
          (adm && s.admissionNo === adm) ||
          (appId && s.sourceApplicationId === appId) ||
          (name && s.fullName.toLowerCase() === name)
      ) || null
    );
  }, [allActiveStudents, studentSession, selectedApp, presenter]);

  const [pickedStudentId, setPickedStudentId] = useState("");
  const activeStudent = useMemo(
    () => resolvedSessionStudent || allActiveStudents.find((s) => s.id === pickedStudentId) || null,
    [resolvedSessionStudent, allActiveStudents, pickedStudentId]
  );

  // Filters
  const [summaryFilter, setSummaryFilter] = useState("ALL"); // ALL | Completed | In Progress | Not Started
  const [filterYear, setFilterYear] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterChapter, setFilterChapter] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [chartPeriod, setChartPeriod] = useState("7D"); // 7D | 30D | YEAR
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => subscribeLearningContentStore(() => setTick((v) => v + 1)), []);

  const accessCtx = useMemo(
    () => ({
      student: activeStudent,
      schoolId: activeStudent?.schoolId || "",
      branchId: activeStudent?.branchId || "",
      academicYearId: filterYear !== "ALL" ? filterYear : activeStudent?.academicYearId || "",
    }),
    [activeStudent, filterYear]
  );

  // Eligible published materials + shared progress calculation
  const items = useMemo(
    () => (activeStudent ? getEligibleStudentContents(accessCtx) : []),
    [activeStudent, accessCtx, tick]
  );

  const progressSummary = useMemo(
    () => (activeStudent ? getStudentLearningProgressSummary(accessCtx) : null),
    [activeStudent, accessCtx, tick]
  );

  const rows = useMemo(() => {
    if (!activeStudent) return [];
    return items.map((item) => {
      const p = getStudentContentProgress(item.id, activeStudent.id);
      const displayStatus = p.status === "New" ? "Not Started" : p.status;
      return {
        item,
        progress: p,
        displayStatus,
        subjectName: getSubjectById(item.subjectId)?.name || item.subjectId || "General",
      };
    });
  }, [items, activeStudent, tick]);

  // Strictly non-overlapping summary counts
  const counts = useMemo(() => {
    const total = rows.length;
    const completed = rows.filter((r) => r.displayStatus === "Completed").length;
    const inProgress = rows.filter((r) => r.displayStatus === "Viewed" || r.displayStatus === "In Progress").length;
    const notStarted = rows.filter((r) => r.displayStatus === "Not Started").length;
    const remaining = total - completed;
    const overallPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, notStarted, remaining, overallPercent };
  }, [rows]);

  // Dynamic subject-wise progress from actual enrolled subjects
  const subjectProgress = useMemo(() => {
    if (!activeStudent) return [];
    const enrolled = getActiveSubjectsForClass(activeStudent.className, activeStudent.academicYearId);
    const list = enrolled.map((sub) => {
      const subRows = rows.filter((r) => r.item.subjectId === sub.id);
      const completed = subRows.filter((r) => r.displayStatus === "Completed").length;
      return {
        id: sub.id,
        name: sub.name,
        total: subRows.length,
        completed,
        percent: subRows.length > 0 ? Math.round((completed / subRows.length) * 100) : 0,
      };
    });
    // Include any eligible material subject not in enrolled list
    rows.forEach((r) => {
      if (r.item.subjectId && !list.some((s) => s.id === r.item.subjectId)) {
        const subRows = rows.filter((x) => x.item.subjectId === r.item.subjectId);
        const completed = subRows.filter((x) => x.displayStatus === "Completed").length;
        list.push({
          id: r.item.subjectId,
          name: r.subjectName,
          total: subRows.length,
          completed,
          percent: subRows.length > 0 ? Math.round((completed / subRows.length) * 100) : 0,
        });
      }
    });
    return list;
  }, [activeStudent, rows]);

  // Continue Learning: up to 4 recently accessed incomplete materials
  const continueLearning = useMemo(
    () =>
      rows
        .filter((r) => r.displayStatus !== "Completed" && Boolean(r.progress.lastViewedAt))
        .sort((a, b) => new Date(b.progress.lastViewedAt).getTime() - new Date(a.progress.lastViewedAt).getTime())
        .slice(0, 4),
    [rows]
  );

  // Actual dated activity chart (no fabricated historical entries)
  const activityChartData = useMemo(() => {
    const daysBack = chartPeriod === "7D" ? 7 : chartPeriod === "30D" ? 30 : 365;
    const cutoff = Date.now() - daysBack * 24 * 60 * 60 * 1000;
    const buckets = new Map();

    rows.forEach(({ progress }) => {
      if (progress.lastViewedAt) {
        const ms = new Date(progress.lastViewedAt).getTime();
        if (ms >= cutoff) {
          const k = dateKey(progress.lastViewedAt);
          const cur = buckets.get(k) || { date: k, accessed: 0, completed: 0 };
          cur.accessed += 1;
          buckets.set(k, cur);
        }
      }
      if (progress.completedAt) {
        const ms = new Date(progress.completedAt).getTime();
        if (ms >= cutoff) {
          const k = dateKey(progress.completedAt);
          const cur = buckets.get(k) || { date: k, accessed: 0, completed: 0 };
          cur.completed += 1;
          buckets.set(k, cur);
        }
      }
    });

    return Array.from(buckets.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({ ...d, label: fmtDate(d.date).slice(0, 6) }));
  }, [rows, chartPeriod]);

  const chapterOptions = useMemo(() => {
    const set = new Set();
    rows
      .filter((r) => filterSubject === "ALL" || r.item.subjectId === filterSubject)
      .forEach((r) => {
        if (r.item.chapterName) set.add(r.item.chapterName);
      });
    return Array.from(set).sort();
  }, [rows, filterSubject]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (summaryFilter === "Completed" && r.displayStatus !== "Completed") return false;
      if (summaryFilter === "In Progress" && r.displayStatus !== "Viewed" && r.displayStatus !== "In Progress") return false;
      if (summaryFilter === "Not Started" && r.displayStatus !== "Not Started") return false;
      if (filterSubject !== "ALL" && r.item.subjectId !== filterSubject) return false;
      if (filterChapter !== "ALL" && (r.item.chapterName || "") !== filterChapter) return false;
      if (filterType !== "ALL" && r.item.contentType !== filterType) return false;
      if (filterStatus !== "ALL" && r.displayStatus !== filterStatus) return false;
      if (q) {
        const hay = `${r.item.title} ${r.subjectName} ${r.item.chapterName || ""} ${r.item.contentType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, summaryFilter, filterSubject, filterChapter, filterType, filterStatus, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage, pageSize]
  );

  const resetFilters = () => {
    setSummaryFilter("ALL");
    setFilterYear("ALL");
    setFilterSubject("ALL");
    setFilterChapter("ALL");
    setFilterType("ALL");
    setFilterStatus("ALL");
    setSearch("");
    setPage(1);
  };

  const donutData = [
    { name: "Completed", value: counts.completed, color: "#16A34A" },
    { name: "Remaining", value: Math.max(0, counts.remaining), color: "#E2E8F0" },
  ];

  const anyActivity = rows.some((r) => Boolean(r.progress.firstViewedAt));
  const allCompleted = counts.total > 0 && counts.completed === counts.total;

  return (
    <div className="mp-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .mp-page .mp-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .mp-page .mp-two-col {
          display: grid;
          grid-template-columns: minmax(0, 42fr) minmax(0, 58fr);
          gap: 16px;
        }
        .mp-page .mp-cont-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 12px;
        }
        @media (max-width: 960px) {
          .mp-page .mp-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .mp-page .mp-two-col {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 520px) {
          .mp-page .mp-kpi-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            My Progress
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            {activeStudent
              ? `${activeStudent.fullName} · ${activeStudent.className}-${activeStudent.section} · ${activeStudent.admissionNo}`
              : "Select your student profile to view your learning progress."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap" }}>
          {!resolvedSessionStudent && (
            <div style={{ minWidth: 240 }}>
              <label style={labelStyle}>Student Profile (Demo Session)</label>
              <Select
                value={pickedStudentId}
                onChange={(e) => { setPickedStudentId(e.target.value); resetFilters(); }}
              >
                <option value="">-- Select a student --</option>
                {allActiveStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.className}-{s.section} · {s.admissionNo})
                  </option>
                ))}
              </Select>
            </div>
          )}
          <Button variant="secondary" onClick={() => onViewStudyMaterials?.()}>
            <BookOpen size={14} /> Open Study Materials
          </Button>
        </div>
      </div>

      {!activeStudent ? (
        <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
          <BookOpen size={36} color="#2563EB" style={{ marginBottom: 10 }} />
          <h3 style={{ margin: "0 0 6px", color: "#17365D" }}>Select a student to view progress</h3>
          <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
            Progress is calculated strictly from your eligible published study materials and activity records.
          </p>
        </div>
      ) : (
        <>
          {/* 4 Dynamic Clickable Summary Cards (non-overlapping) */}
          <div className="mp-kpi-grid">
            {[
              { key: "ALL", label: "Total Materials", value: counts.total, Icon: BookOpen, bg: "#EFF6FF", color: "#1D4ED8" },
              { key: "Completed", label: "Completed", value: counts.completed, Icon: CheckCircle2, bg: "#DCFCE7", color: "#15803D" },
              { key: "In Progress", label: "In Progress", value: counts.inProgress, Icon: Play, bg: "#FEF3C7", color: "#B45309" },
              { key: "Not Started", label: "Not Started", value: counts.notStarted, Icon: Clock, bg: "#F1F5F9", color: "#475569" },
            ].map((c) => {
              const active = summaryFilter === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => { setSummaryFilter(active && c.key !== "ALL" ? "ALL" : c.key); setPage(1); }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "14px 16px",
                    background: "#fff",
                    borderRadius: 12,
                    border: active ? "2px solid #2563EB" : "1px solid var(--border)",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{c.label}</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{c.value}</div>
                  </div>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, color: c.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <c.Icon size={18} />
                  </div>
                </button>
              );
            })}
          </div>

          {counts.total === 0 ? (
            <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
              <BookOpen size={36} color="#94A3B8" style={{ marginBottom: 8 }} />
              <h3 style={{ margin: "0 0 6px", color: "#17365D" }}>No study materials available yet</h3>
              <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--muted)" }}>
                Once your teachers publish materials for {activeStudent.className}-{activeStudent.section}, your progress will appear here.
              </p>
              <Button variant="primary" onClick={() => onViewStudyMaterials?.()}>Open Study Materials</Button>
            </div>
          ) : (
            <>
              {/* Status banner when not started or all completed */}
              {allCompleted && (
                <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#15803D", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600, fontSize: 13.5 }}>
                    <CheckCircle2 size={18} /> All available materials completed! Great job!
                  </div>
                  <Button variant="secondary" onClick={() => onViewStudyMaterials?.()}>Review Materials</Button>
                </div>
              )}
              {!anyActivity && counts.total > 0 && (
                <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E40AF", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>You haven&apos;t started learning yet.</span>
                  <Button variant="primary" onClick={() => onViewStudyMaterials?.()}>Open Study Materials</Button>
                </div>
              )}

              {/* Overall Progress & Subject-wise Progress */}
              <div className="mp-two-col">
                {/* LEFT: Circular Overall Progress */}
                <div style={{ ...cardStyle, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <h3 style={secTitleStyle}>Overall Progress</h3>
                  <div style={{ position: "relative", height: 210, width: "100%" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={counts.total > 0 ? donutData : [{ name: "Empty", value: 1, color: "#E2E8F0" }]}
                          dataKey="value"
                          innerRadius={66}
                          outerRadius={88}
                          startAngle={90}
                          endAngle={-270}
                          stroke="none"
                        >
                          {donutData.map((d) => <Cell key={d.name} fill={d.color} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                      <div style={{ fontSize: 30, fontWeight: 800, color: "#17365D" }}>{counts.overallPercent}%</div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)" }}>Completed</div>
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 8, textAlign: "center", paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                    <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Total</div><div style={{ fontSize: 16, fontWeight: 700 }}>{counts.total}</div></div>
                    <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Completed</div><div style={{ fontSize: 16, fontWeight: 700, color: "#15803D" }}>{counts.completed}</div></div>
                    <div><div style={{ fontSize: 11, color: "var(--muted)" }}>Remaining</div><div style={{ fontSize: 16, fontWeight: 700, color: "#D97706" }}>{counts.remaining}</div></div>
                  </div>
                </div>

                {/* RIGHT: Subject-wise Progress */}
                <div style={cardStyle}>
                  <h3 style={secTitleStyle}>Subject-wise Progress</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {subjectProgress.length === 0 ? (
                      <div style={{ fontSize: 13, color: "var(--muted)", padding: 12 }}>No enrolled subjects found.</div>
                    ) : (
                      subjectProgress.map((sub) => {
                        const isSel = filterSubject === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => { setFilterSubject(isSel ? "ALL" : sub.id); setFilterChapter("ALL"); setPage(1); }}
                            style={{
                              background: isSel ? "#EFF6FF" : "transparent",
                              border: isSel ? "1px solid #BFDBFE" : "1px solid transparent",
                              borderRadius: 8,
                              padding: "6px 8px",
                              cursor: "pointer",
                              textAlign: "left",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 }}>
                              <strong style={{ color: "#0F172A" }}>{sub.name}</strong>
                              <span style={{ color: "var(--muted)", fontSize: 12 }}>
                                {sub.completed}/{sub.total} · <strong style={{ color: "#17365D" }}>{sub.percent}%</strong>
                              </span>
                            </div>
                            <div style={{ height: 8, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                              <div style={{ height: "100%", width: `${sub.percent}%`, background: sub.percent === 100 && sub.total > 0 ? "#16A34A" : "#2563EB", transition: "width 0.25s ease" }} />
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Continue Learning (hidden when no incomplete accessed items exist) */}
              {continueLearning.length > 0 && (
                <div style={cardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <h3 style={{ ...secTitleStyle, margin: 0 }}>Continue Learning</h3>
                    <button
                      type="button"
                      onClick={() => onViewStudyMaterials?.()}
                      style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "none", border: "none", color: "#2563EB", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}
                    >
                      View All <ArrowRight size={13} />
                    </button>
                  </div>
                  <div className="mp-cont-grid">
                    {continueLearning.map(({ item, progress, subjectName }) => {
                      const vis = typeVisual(item.contentType);
                      return (
                        <div key={item.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10, background: "#F8FAFC" }}>
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ width: 34, height: 34, borderRadius: 8, background: vis.bg, color: vis.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                                <vis.Icon size={16} />
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  {item.title}
                                </div>
                                <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{subjectName}{item.chapterName ? ` · ${item.chapterName}` : ""}</div>
                              </div>
                            </div>
                            <div style={{ fontSize: 11.5, color: "#64748B", marginTop: 8 }}>
                              Last accessed: {fmtDate(progress.lastViewedAt)}
                            </div>
                            {item.contentType === "Video Lecture" && progress.videoPercent > 0 ? (
                              <div style={{ marginTop: 6 }}>
                                <div style={{ height: 4, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                                  <div style={{ height: "100%", width: `${progress.videoPercent}%`, background: "#D97706" }} />
                                </div>
                                <div style={{ fontSize: 11, color: "#B45309", marginTop: 2 }}>{progress.videoPercent}% watched</div>
                              </div>
                            ) : (
                              <div style={{ fontSize: 11.5, color: "#1D4ED8", fontWeight: 600, marginTop: 4 }}>Viewed</div>
                            )}
                          </div>
                          <Button variant="primary" onClick={() => onOpenMaterial?.(item.id)}>
                            <Play size={13} /> Continue Learning
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Learning Activity Chart (real dated records only) */}
              <div style={cardStyle}>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <h3 style={{ ...secTitleStyle, margin: 0 }}>Learning Activity</h3>
                  <div style={{ display: "inline-flex", gap: 6 }}>
                    {[
                      ["7D", "Last 7 Days"],
                      ["30D", "Last 30 Days"],
                      ["YEAR", "Academic Year"],
                    ].map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setChartPeriod(k)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 8,
                          fontSize: 12,
                          fontWeight: 600,
                          border: "1px solid var(--border)",
                          background: chartPeriod === k ? "#2563EB" : "#fff",
                          color: chartPeriod === k ? "#fff" : "#334155",
                          cursor: "pointer",
                        }}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                {activityChartData.length === 0 ? (
                  <div style={{ textAlign: "center", padding: 32, color: "var(--muted)", fontSize: 13 }}>
                    No dated learning activity recorded in this period yet.
                  </div>
                ) : (
                  <div style={{ height: 220, width: "100%" }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activityChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11.5 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11.5 }} />
                        <Tooltip />
                        <Bar dataKey="accessed" name="Accessed" fill="#2563EB" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="completed" name="Completed" fill="#16A34A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Detailed Learning Progress Table */}
              <div style={cardStyle}>
                <h3 style={secTitleStyle}>Detailed Learning Progress</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end", marginBottom: 14 }}>
                  <div style={{ flex: "1 1 190px" }}>
                    <label style={labelStyle}>Search</label>
                    <div style={{ position: "relative" }}>
                      <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                      <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search materials..." style={{ paddingLeft: 32 }} />
                    </div>
                  </div>
                  <div style={{ flex: "0 1 140px" }}>
                    <label style={labelStyle}>Academic Year</label>
                    <Select value={filterYear} onChange={(e) => { setFilterYear(e.target.value); setPage(1); }}>
                      <option value="ALL">Current Year</option>
                      {activeStudent.academicYearId && <option value={activeStudent.academicYearId}>{activeStudent.academicYearId}</option>}
                    </Select>
                  </div>
                  <div style={{ flex: "0 1 150px" }}>
                    <label style={labelStyle}>Subject</label>
                    <Select value={filterSubject} onChange={(e) => { setFilterSubject(e.target.value); setFilterChapter("ALL"); setPage(1); }}>
                      <option value="ALL">All Subjects</option>
                      {subjectProgress.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </Select>
                  </div>
                  <div style={{ flex: "0 1 145px" }}>
                    <label style={labelStyle}>Chapter</label>
                    <Select value={filterChapter} onChange={(e) => { setFilterChapter(e.target.value); setPage(1); }}>
                      <option value="ALL">All Chapters</option>
                      {chapterOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                    </Select>
                  </div>
                  <div style={{ flex: "0 1 155px" }}>
                    <label style={labelStyle}>Content Type</label>
                    <Select value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }}>
                      <option value="ALL">All Types</option>
                      {CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </Select>
                  </div>
                  <div style={{ flex: "0 1 140px" }}>
                    <label style={labelStyle}>Status</label>
                    <Select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}>
                      <option value="ALL">All Statuses</option>
                      <option value="Not Started">Not Started</option>
                      <option value="Viewed">Viewed</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </Select>
                  </div>
                  <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset</Button>
                </div>

                {filteredRows.length === 0 ? (
                  <div style={{ textAlign: "center", padding: 36, color: "var(--muted)" }}>
                    <Search size={26} style={{ marginBottom: 6 }} />
                    <div style={{ fontWeight: 600, color: "#17365D", marginBottom: 6 }}>No materials match your filters</div>
                    <Button variant="secondary" onClick={resetFilters}>Reset Filters</Button>
                  </div>
                ) : (
                  <>
                    <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 10 }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                        <thead>
                          <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                            <th style={{ padding: "10px 12px" }}>Material Title</th>
                            <th style={{ padding: "10px 12px" }}>Subject</th>
                            <th style={{ padding: "10px 12px" }}>Chapter</th>
                            <th style={{ padding: "10px 12px" }}>Type</th>
                            <th style={{ padding: "10px 12px" }}>First Viewed</th>
                            <th style={{ padding: "10px 12px" }}>Last Accessed</th>
                            <th style={{ padding: "10px 12px" }}>Progress</th>
                            <th style={{ padding: "10px 12px" }}>Status</th>
                            <th style={{ padding: "10px 12px", textAlign: "right" }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagedRows.map(({ item, progress, displayStatus, subjectName }) => {
                            const st = statusBadge(displayStatus);
                            const actionLabel =
                              displayStatus === "Completed"
                                ? "View Again"
                                : displayStatus === "Not Started"
                                ? "Start Learning"
                                : "Continue";
                            const progressText =
                              item.contentType === "Video Lecture" && progress.videoDuration > 0
                                ? `${progress.videoPercent}% watched`
                                : displayStatus === "Completed"
                                ? "Completed"
                                : displayStatus === "Not Started"
                                ? "Not Started"
                                : "Viewed";
                            return (
                              <tr key={item.id} style={{ borderTop: "1px solid var(--border)" }}>
                                <td style={{ padding: "10px 12px", fontWeight: 600, color: "#0F172A" }}>{item.title}</td>
                                <td style={{ padding: "10px 12px" }}>{subjectName}</td>
                                <td style={{ padding: "10px 12px" }}>{item.chapterName || "General"}</td>
                                <td style={{ padding: "10px 12px" }}>{item.contentType}</td>
                                <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{fmtDate(progress.firstViewedAt)}</td>
                                <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{fmtDate(progress.lastViewedAt)}</td>
                                <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{progressText}</td>
                                <td style={{ padding: "10px 12px" }}>
                                  <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 99, background: st.bg, color: st.color, border: `1px solid ${st.border}`, whiteSpace: "nowrap" }}>
                                    {displayStatus}
                                  </span>
                                </td>
                                <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                                  <Button
                                    variant={displayStatus === "Completed" ? "secondary" : "primary"}
                                    onClick={() => onOpenMaterial?.(item.id)}
                                  >
                                    <Eye size={12} /> {actionLabel}
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div style={{ marginTop: 12 }}>
                      <Pagination
                        page={safePage}
                        totalPages={totalPages}
                        totalItems={filteredRows.length}
                        pageSize={pageSize}
                        onPageChange={setPage}
                        onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
                      />
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

const cardStyle = {
  background: "#fff",
  border: "1px solid var(--border)",
  borderRadius: 12,
  padding: 16,
};

const secTitleStyle = {
  margin: "0 0 12px",
  fontSize: 15,
  fontWeight: 700,
  color: "#17365D",
};

const labelStyle = {
  display: "block",
  fontSize: 11.5,
  fontWeight: 600,
  color: "var(--muted)",
  marginBottom: 4,
};
