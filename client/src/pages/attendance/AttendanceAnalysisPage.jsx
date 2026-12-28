import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowUpDown,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Percent,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  SideDrawer,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { getEnrolledStudents, subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import {
  ATTENDANCE_STATUS,
  DEFAULT_ATTENDANCE_THRESHOLD_PCT,
  getAllDailyAttendanceSessions,
  subscribeAttendanceStore,
} from "../../data/studentAttendanceStore.js";

const PAGE_SIZE = 10;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getMonthsForAcademicYear(yearObj) {
  const startStr = yearObj?.startDate || yearObj?.startsOn?.slice(0, 10) || "2026-04-01";
  const endStr = yearObj?.endDate || yearObj?.endsOn?.slice(0, 10) || "2027-03-31";
  const start = new Date(`${startStr}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  const out = [];
  const cur = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cur <= end && out.length < 18) {
    const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}`;
    out.push({ key, label: `${MONTH_NAMES[cur.getMonth()]} ${cur.getFullYear()}`, short: MONTH_NAMES[cur.getMonth()] });
    cur.setMonth(cur.getMonth() + 1);
  }
  return out;
}

function getWeekOfMonthLabel(isoDate) {
  const day = Number.parseInt(String(isoDate || "").slice(8, 10), 10) || 1;
  const week = Math.min(5, Math.ceil(day / 7));
  return `Week ${week}`;
}

export default function AttendanceAnalysisPage({
  activeSchool,
  activeBranch,
  activeYear,
  academicYears = [],
}) {
  const [stuTick, setStuTick] = useState(0);
  const [attTick, setAttTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStuTick((t) => t + 1)), []);
  useEffect(() => subscribeAttendanceStore(() => setAttTick((t) => t + 1)), []);

  const branchId = activeBranch?.id || "main-campus";
  const branchName = activeBranch?.name || "Main Campus";
  const defaultYearId = activeYear?.id || academicYears[0]?.id || "ay-2026-27";

  const students = useMemo(() => getEnrolledStudents().filter((s) => s.status === "Active"), [stuTick]);

  const classList = useMemo(() => {
    const cap = getClassCapacityData() || [];
    const map = new Map();
    cap.forEach((c) => c?.name && map.set(c.name, new Set((c.sections || []).map((s) => s.name).filter(Boolean))));
    students.forEach((s) => {
      if (!s.className) return;
      if (!map.has(s.className)) map.set(s.className, new Set());
      if (s.section) map.get(s.className).add(s.section);
    });
    return Array.from(map.entries()).map(([name, secs]) => ({ name, sections: Array.from(secs).sort() }));
  }, [students]);

  const [tab, setTab] = useState("MONTHLY"); // MONTHLY | YEARLY
  const [yearId, setYearId] = useState(defaultYearId);
  const selectedYearObj = academicYears.find((y) => y.id === yearId) || activeYear || null;
  const yearMonths = useMemo(() => getMonthsForAcademicYear(selectedYearObj), [selectedYearObj]);

  const todayMonthKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [monthKey, setMonthKey] = useState(() =>
    yearMonths.some((m) => m.key === todayMonthKey) ? todayMonthKey : yearMonths[0]?.key || todayMonthKey
  );
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");

  useEffect(() => {
    if (yearMonths.length > 0 && !yearMonths.some((m) => m.key === monthKey)) {
      setMonthKey(yearMonths.some((m) => m.key === todayMonthKey) ? todayMonthKey : yearMonths[0].key);
    }
  }, [yearMonths, monthKey, todayMonthKey]);

  const [hasLoaded, setHasLoaded] = useState(false);
  const [applied, setApplied] = useState(null);
  const [tableScope, setTableScope] = useState("ALL"); // ALL | LOW
  const [tableSearch, setTableSearch] = useState("");
  const [sortAsc, setSortAsc] = useState(false);
  const [barFilter, setBarFilter] = useState("");
  const [page, setPage] = useState(1);
  const [drawerStudent, setDrawerStudent] = useState(null);
  const [toast, setToast] = useState("");

  const availableSections = classList.find((c) => c.name === classFilter)?.sections || [];

  function handleReset() {
    setYearId(defaultYearId);
    setClassFilter("");
    setSectionFilter("");
    setTableScope("ALL");
    setTableSearch("");
    setBarFilter("");
    setPage(1);
    setHasLoaded(false);
    setApplied(null);
  }

  function handleTabChange(nextTab) {
    setTab(nextTab);
    setHasLoaded(false);
    setApplied(null);
    setBarFilter("");
    setTableScope("ALL");
    setPage(1);
  }

  function handleViewAnalysis(e) {
    e?.preventDefault();
    setApplied({
      tab,
      yearId,
      monthKey,
      classFilter,
      sectionFilter,
    });
    setHasLoaded(true);
    setBarFilter("");
    setPage(1);
  }

  const threshold = DEFAULT_ATTENDANCE_THRESHOLD_PCT;
  const todayIso = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;

  // Core dynamic computation from saved Daily Attendance records ONLY
  const analysis = useMemo(() => {
    if (!hasLoaded || !applied) return null;
    const f = applied;
    const sessions = getAllDailyAttendanceSessions().filter((s) => {
      if (s.branchId !== branchId) return false;
      if (f.yearId && s.academicYearId !== f.yearId) return false;
      if (s.date > todayIso) return false; // Never count future dates
      if (f.tab === "MONTHLY" && !s.date.startsWith(f.monthKey)) return false;
      if (f.classFilter && s.classId !== f.classFilter) return false;
      if (f.sectionFilter && s.sectionId !== f.sectionFilter) return false;
      return true;
    });

    const uniqueDates = Array.from(new Set(sessions.map((s) => s.date))).sort();
    const scopedStudents = students.filter((st) => {
      if (f.classFilter && st.className !== f.classFilter) return false;
      if (f.sectionFilter && st.section !== f.sectionFilter) return false;
      return true;
    });

    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLeave = 0;
    let totalLate = 0;

    // Student map aggregation
    const stuStats = new Map();
    scopedStudents.forEach((st) => {
      stuStats.set(String(st.id), {
        student: st,
        present: 0,
        absent: 0,
        leave: 0,
        late: 0,
        eligible: 0,
        trend: [],
      });
    });

    // Trend buckets
    const trendMap = new Map();
    if (f.tab === "MONTHLY") {
      ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"].forEach((w) =>
        trendMap.set(w, { label: w, present: 0, absent: 0, total: 0 })
      );
    } else {
      yearMonths.forEach((m) => {
        if (m.key <= todayMonthKey) {
          trendMap.set(m.key, { label: m.short, present: 0, absent: 0, total: 0 });
        }
      });
    }

    // Class / section bar map
    const barMap = new Map();

    sessions.forEach((sess) => {
      const bucketKey = f.tab === "MONTHLY" ? getWeekOfMonthLabel(sess.date) : sess.date.slice(0, 7);
      const bkt = trendMap.get(bucketKey);
      const groupName = f.classFilter ? `Sec ${sess.sectionId}` : sess.classId;
      if (!barMap.has(groupName)) barMap.set(groupName, { name: groupName, present: 0, total: 0 });
      const bg = barMap.get(groupName);

      Object.values(sess.records || {}).forEach((rec) => {
        const sid = String(rec.studentId);
        const stRow = stuStats.get(sid);
        if (!stRow) return;
        stRow.eligible += 1;
        bg.total += 1;
        if (bkt) bkt.total += 1;

        if (rec.status === ATTENDANCE_STATUS.PRESENT) {
          totalPresent += 1;
          stRow.present += 1;
          bg.present += 1;
          if (bkt) bkt.present += 1;
        } else if (rec.status === ATTENDANCE_STATUS.ABSENT) {
          totalAbsent += 1;
          stRow.absent += 1;
          if (bkt) bkt.absent += 1;
        } else if (rec.status === ATTENDANCE_STATUS.LEAVE) {
          totalLeave += 1;
          stRow.leave += 1;
        } else if (rec.status === ATTENDANCE_STATUS.LATE) {
          totalLate += 1;
          stRow.late += 1;
        }
        stRow.trend.push({ date: sess.date, status: rec.status });
      });
    });

    const totalDenom = totalPresent + totalAbsent + totalLeave + totalLate;
    const overallPct = totalDenom > 0 ? Math.round((totalPresent / totalDenom) * 100) : null;

    const studentRows = Array.from(stuStats.values()).map((r) => {
      const pct = r.eligible > 0 ? Math.round((r.present / r.eligible) * 100) : null;
      return {
        ...r,
        percentage: pct,
        isLow: pct !== null && pct < threshold,
      };
    });

    const lowCount = studentRows.filter((r) => r.isLow).length;

    const trendData = Array.from(trendMap.values()).map((b) => ({
      name: b.label,
      presentPct: b.total > 0 ? Math.round((b.present / b.total) * 100) : 0,
      absentPct: b.total > 0 ? Math.round((b.absent / b.total) * 100) : 0,
      presentCount: b.present,
      absentCount: b.absent,
      totalCount: b.total,
    }));

    const barData = Array.from(barMap.values()).map((b) => ({
      name: b.name,
      percentage: b.total > 0 ? Math.round((b.present / b.total) * 100) : 0,
      present: b.present,
      total: b.total,
    }));

    return {
      totalStudents: scopedStudents.length,
      workingDays: uniqueDates.length,
      overallPct,
      lowCount,
      hasData: sessions.length > 0,
      trendData,
      barData,
      studentRows,
    };
  }, [hasLoaded, applied, attTick, branchId, students, yearMonths, todayIso, todayMonthKey, threshold]);

  const filteredTableRows = useMemo(() => {
    if (!analysis) return [];
    const q = tableSearch.trim().toLowerCase();
    return analysis.studentRows
      .filter((r) => {
        if (tableScope === "LOW" && !r.isLow) return false;
        if (barFilter) {
          const match = applied?.classFilter ? `Sec ${r.student.section}` === barFilter : r.student.className === barFilter;
          if (!match) return false;
        }
        if (q) {
          const hay = `${r.student.name} ${r.student.admissionNo} ${r.student.rollNo || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const va = a.percentage ?? -1;
        const vb = b.percentage ?? -1;
        return sortAsc ? va - vb : vb - va;
      });
  }, [analysis, tableScope, tableSearch, barFilter, applied, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredTableRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredTableRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedYearName = academicYears.find((y) => y.id === yearId)?.name || activeYear?.name || "2026-2027";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Attendance Analysis
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {branchName} · Academic Year {selectedYearName} · Low-attendance threshold: {threshold}% (demo config)
        </p>
      </div>

      {/* 2 Internal Tabs */}
      <div style={{ display: "inline-flex", gap: 6, background: "#E2E8F0", padding: 4, borderRadius: 10, width: "fit-content" }}>
        {[
          { id: "MONTHLY", label: "Monthly Analysis" },
          { id: "YEARLY", label: "Yearly Analysis" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => handleTabChange(t.id)}
            style={{
              border: 0,
              borderRadius: 7,
              padding: "7px 16px",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer",
              background: tab === t.id ? "#FFFFFF" : "transparent",
              color: tab === t.id ? "var(--heading)" : "var(--text-secondary)",
              boxShadow: tab === t.id ? "0 1px 3px rgba(15,23,42,0.1)" : "none",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <section className="ps-card" style={{ padding: 14 }}>
        <form onSubmit={handleViewAnalysis} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, alignItems: "end" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Academic Year</span>
            <Select value={yearId} onChange={(e) => setYearId(e.target.value)}>
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>{y.name}{y.isArchived ? " (Archived)" : y.isActive ? " (Active)" : ""}</option>
              ))}
            </Select>
          </label>

          {tab === "MONTHLY" && (
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Month</span>
              <Select value={monthKey} onChange={(e) => setMonthKey(e.target.value)}>
                {yearMonths.map((m) => (
                  <option key={m.key} value={m.key}>{m.label}</option>
                ))}
              </Select>
            </label>
          )}

          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Class</span>
            <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter(""); }}>
              <option value="">All Classes</option>
              {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </Select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Section</span>
            <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} disabled={!classFilter}>
              <option value="">All Sections</option>
              {availableSections.map((s) => <option key={s} value={s}>Sec {s}</option>)}
            </Select>
          </label>

          <div style={{ display: "flex", gap: 8 }}>
            <Button type="submit" variant="primary" icon={<BarChart3 size={14} />}>View Analysis</Button>
            <Button type="button" variant="ghost" icon={<RotateCcw size={14} />} onClick={handleReset}>Reset</Button>
          </div>
        </form>
      </section>

      {!hasLoaded ? (
        <section className="ps-card" style={{ padding: "54px 20px", textAlign: "center", color: "var(--text-secondary)" }}>
          Select filters above and click <strong>View Analysis</strong> to generate attendance graphs and insights.
        </section>
      ) : (
        <>
          {/* 4 Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
            {[
              { label: "Total Students", value: analysis.totalStudents, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users, onClick: () => setTableScope("ALL") },
              { label: tab === "YEARLY" ? "Total Working Days" : "Working Days", value: analysis.workingDays, bg: "#DBEAFE", color: "#1D4ED8", Icon: CalendarDays },
              { label: tab === "YEARLY" ? "Annual Attendance %" : "Attendance Percentage", value: analysis.overallPct !== null ? `${analysis.overallPct}%` : "N/A", bg: "#DCFCE7", color: "#15803D", Icon: Percent },
              { label: "Low Attendance Students", value: analysis.lowCount, bg: "#FEE2E2", color: "#DC2626", Icon: AlertTriangle, onClick: () => setTableScope("LOW") },
            ].map(({ label, value, bg, color, Icon, onClick }) => (
              <button
                key={label}
                type="button"
                className={`ps-kpi-card ${onClick ? "clickable" : ""}`}
                onClick={onClick}
                style={{ cursor: onClick ? "pointer" : "default", padding: "16px 18px", alignItems: "center" }}
              >
                <div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                    {value}
                  </div>
                </div>
                <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
                  <Icon size={20} />
                </div>
              </button>
            ))}
          </div>

          {!analysis.hasData ? (
            <section className="ps-card" style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-secondary)" }}>
              No saved daily attendance records available for this selection. Save attendance in Daily Attendance first.
            </section>
          ) : (
            /* 2 Side-by-Side Interactive Graphs */
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 14 }}>
              <section className="ps-card">
                <h2 style={{ margin: "0 0 12px", fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>
                  {tab === "MONTHLY" ? "Present & Absent Trends" : "Monthly Attendance Trends"}
                </h2>
                <div style={{ width: "100%", height: 255 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analysis.trendData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748B" }} />
                      <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: "#64748B" }} />
                      <Tooltip
                        formatter={(value, name, props) => {
                          const p = props.payload;
                          const cnt = name === "Present" ? p.presentCount : p.absentCount;
                          return [`${value}% (${cnt}/${p.totalCount})`, name];
                        }}
                      />
                      <Legend />
                      <Line type="monotone" dataKey="presentPct" name="Present" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="absentPct" name="Absent" stroke="#EA580C" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className="ps-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>
                    {applied?.classFilter ? `Attendance by Section (${applied.classFilter})` : tab === "MONTHLY" ? "Attendance by Class" : "Annual Class-wise Comparison"}
                  </h2>
                  {barFilter && (
                    <Button size="sm" variant="ghost" onClick={() => setBarFilter("")}>Clear: {barFilter}</Button>
                  )}
                </div>
                <div style={{ width: "100%", height: 255 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analysis.barData} layout="vertical" margin={{ top: 4, right: 36, left: 10, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: "#64748B" }} />
                      <YAxis type="category" dataKey="name" width={72} tick={{ fontSize: 12, fill: "#1E293B" }} />
                      <Tooltip formatter={(v, _n, props) => [`${v}% (${props.payload.present}/${props.payload.total})`, "Attendance"]} />
                      <Bar dataKey="percentage" radius={[0, 6, 6, 0]} cursor="pointer" onClick={(d) => setBarFilter((prev) => (prev === d.name ? "" : d.name))}>
                        {analysis.barData.map((entry) => (
                          <Cell key={entry.name} fill={entry.percentage < threshold ? "#EA580C" : "#2563EB"} />
                        ))}
                        <LabelList dataKey="percentage" position="right" formatter={(v) => `${v}%`} style={{ fontSize: 12, fontWeight: 700, fill: "#142D4E" }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>
          )}

          {/* Student Attendance Table */}
          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", background: "var(--surface-secondary)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "inline-flex", gap: 6, background: "#E2E8F0", padding: 3, borderRadius: 8 }}>
                <button type="button" onClick={() => setTableScope("ALL")} style={{ border: 0, borderRadius: 6, padding: "5px 12px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: tableScope === "ALL" ? "#fff" : "transparent", color: tableScope === "ALL" ? "var(--heading)" : "var(--text-secondary)" }}>
                  All Students ({analysis.studentRows.length})
                </button>
                <button type="button" onClick={() => setTableScope("LOW")} style={{ border: 0, borderRadius: 6, padding: "5px 12px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: tableScope === "LOW" ? "#fff" : "transparent", color: tableScope === "LOW" ? "#DC2626" : "var(--text-secondary)" }}>
                  Low Attendance ({analysis.lowCount})
                </button>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <Input value={tableSearch} onChange={(e) => setTableSearch(e.target.value)} placeholder="Search name, adm, roll..." style={{ paddingLeft: 30, width: 210 }} />
                </div>
                <Button size="sm" variant="secondary" icon={<ArrowUpDown size={13} />} onClick={() => setSortAsc((v) => !v)}>
                  Sort % ({sortAsc ? "Asc" : "Desc"})
                </Button>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Student Name</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Admission No.</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Class &amp; Section</th>
                    <th style={{ textAlign: "center", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Present / Eligible</th>
                    <th style={{ textAlign: "right", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                        {tableScope === "LOW" ? "No students below the attendance threshold." : "No students found."}
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => {
                      const pctTone = row.percentage === null ? "neutral" : row.percentage < threshold ? "red" : row.percentage < 85 ? "amber" : "success";
                      return (
                        <tr key={row.student.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 16px" }}>
                            <button
                              type="button"
                              onClick={() => setDrawerStudent(row)}
                              style={{ display: "inline-flex", alignItems: "center", gap: 9, border: 0, background: "transparent", padding: 0, cursor: "pointer", textAlign: "left" }}
                            >
                              {row.student.photoUrl ? (
                                <img src={row.student.photoUrl} alt={row.student.name} style={{ width: 32, height: 32, borderRadius: "9999px", objectFit: "cover" }} />
                              ) : (
                                <span style={{ width: 32, height: 32, borderRadius: "9999px", background: row.student.avatarBg, color: row.student.avatarColor, display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 700 }}>
                                  {row.student.initials}
                                </span>
                              )}
                              <strong style={{ color: "var(--primary)", textDecoration: "underline", textDecorationColor: "transparent" }}>{row.student.name}</strong>
                            </button>
                          </td>
                          <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{row.student.admissionNo}</td>
                          <td style={{ padding: "10px 12px" }}>{row.student.className} - {row.student.section}</td>
                          <td style={{ padding: "10px 12px", textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{row.present} / {row.eligible}</td>
                          <td style={{ padding: "10px 16px", textAlign: "right" }}>
                            <StatusBadge tone={pctTone}>{row.percentage !== null ? `${row.percentage}%` : "N/A"}</StatusBadge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {filteredTableRows.length > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-secondary)" }}>
                <span>{filteredTableRows.length} student{filteredTableRows.length === 1 ? "" : "s"}</span>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <Button size="sm" variant="secondary" disabled={safePage <= 1} icon={<ChevronLeft size={13} />} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
                  <span>{safePage}/{totalPages}</span>
                  <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>Next <ChevronRight size={13} /></span>
                  </Button>
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* Individual Student Analysis Side Drawer */}
      <SideDrawer
        open={Boolean(drawerStudent)}
        onClose={() => setDrawerStudent(null)}
        title={drawerStudent?.student.name || "Student Analysis"}
      >
        {drawerStudent && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 48, height: 48, borderRadius: "9999px", background: drawerStudent.student.avatarBg, color: drawerStudent.student.avatarColor, display: "grid", placeItems: "center", fontSize: 16, fontWeight: 700 }}>
                {drawerStudent.student.initials}
              </span>
              <div>
                <strong style={{ display: "block", fontSize: 16, color: "var(--heading)" }}>{drawerStudent.student.name}</strong>
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                  {drawerStudent.student.admissionNo} · {drawerStudent.student.className}-{drawerStudent.student.section} · Roll {drawerStudent.student.rollNo || "—"}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[
                { label: "Working Days", value: drawerStudent.eligible },
                { label: "Present", value: drawerStudent.present },
                { label: "Absent", value: drawerStudent.absent },
                { label: "On Leave", value: drawerStudent.leave },
                { label: "Late", value: drawerStudent.late },
                { label: "Attendance %", value: drawerStudent.percentage !== null ? `${drawerStudent.percentage}%` : "N/A" },
              ].map((s) => (
                <div key={s.label} style={{ padding: "10px 12px", borderRadius: 8, background: "#F8FAFC", border: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{s.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>{s.value}</div>
                </div>
              ))}
            </div>

            {drawerStudent.trend.length > 0 && (
              <div>
                <h3 style={{ margin: "0 0 8px", fontSize: 13.5, fontWeight: 700, color: "var(--heading)" }}>Attendance Trend</h3>
                <div style={{ width: "100%", height: 180 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={drawerStudent.trend.map((t) => ({ date: t.date.slice(5), score: t.status === ATTENDANCE_STATUS.PRESENT ? 100 : t.status === ATTENDANCE_STATUS.ABSENT ? 0 : 50 }))}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tickFormatter={(v) => (v === 100 ? "P" : v === 0 ? "A" : "L")} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="stepAfter" dataKey="score" stroke="#2563EB" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
