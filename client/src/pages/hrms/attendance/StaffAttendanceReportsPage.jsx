import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns3,
  Download,
  FileBarChart,
  FileSpreadsheet,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
} from "../../../components/ui/index.js";
import { MOCK_ATTENDANCE_ROWS, MOCK_DEPARTMENTS, MOCK_DESIGNATIONS, MOCK_STAFF } from "../../../data/hrmsMockData.js";

const REPORTS = [
  { id: "daily", title: "Daily Attendance", desc: "Day-wise check-in, check-out, and staff status snapshot.", Icon: CalendarCheck },
  { id: "monthly", title: "Monthly Attendance Register", desc: "Traditional day-by-day grid register with status legend.", Icon: CalendarDays },
  { id: "yearly", title: "Yearly Attendance Summary", desc: "Academic year totals and month-wise attendance trend.", Icon: BarChart3 },
  { id: "employee", title: "Employee-wise Attendance", desc: "Individual calendar and list attendance history view.", Icon: UserCheck },
  { id: "late_early", title: "Late & Early Departure", desc: "Track late arrivals and early check-out durations.", Icon: Clock },
  { id: "absentee", title: "Absentee Report", desc: "Absent, on-leave, and unmarked staff breakdown.", Icon: UserX },
];

const LEGEND = [
  { code: "P", label: "Present", bg: "#DCFCE7", color: "#15803D" },
  { code: "A", label: "Absent", bg: "#FEE2E2", color: "#B91C1C" },
  { code: "L", label: "Late", bg: "#FFEDD5", color: "#C2410C" },
  { code: "HD", label: "Half Day", bg: "#F3E8FF", color: "#7E22CE" },
  { code: "OL", label: "On Leave", bg: "#FEF9C3", color: "#A16207" },
  { code: "H", label: "Holiday", bg: "#DBEAFE", color: "#1D4ED8" },
  { code: "WO", label: "Weekly Off", bg: "#E2E8F0", color: "#475569" },
  { code: "—", label: "Unmarked", bg: "#F8FAFC", color: "#64748B" },
];

const MONTHS = [
  { value: "2026-04", label: "April 2026" },
  { value: "2026-05", label: "May 2026" },
  { value: "2026-06", label: "June 2026" },
  { value: "2026-07", label: "July 2026" },
  { value: "2026-08", label: "August 2026" },
  { value: "2026-09", label: "September 2026" },
  { value: "2026-10", label: "October 2026" },
  { value: "2026-11", label: "November 2026" },
  { value: "2026-12", label: "December 2026" },
  { value: "2027-01", label: "January 2027" },
  { value: "2027-02", label: "February 2027" },
  { value: "2027-03", label: "March 2027" },
];

const REPORT_COLUMNS = {
  daily: ["Employee ID", "Staff Name", "Department", "Designation", "Work Shift", "Check-in", "Check-out", "Working Hours", "Attendance Status"],
  yearly: ["Employee ID", "Staff Name", "Department", "Apr–Mar %", "Total Present", "Total Absent", "Total Leave", "Overall %"],
  employee: ["Date", "Day", "Shift Timing", "Check-in", "Check-out", "Working Hours", "Attendance Status"],
  late_early: ["Date", "Employee ID", "Staff Name", "Department", "Scheduled In", "Actual In", "Late By", "Scheduled Out", "Actual Out", "Early By"],
  absentee: ["Employee ID", "Staff Name", "Department", "Designation", "Mobile Number", "Absence Date", "Attendance Status", "Leave Status"],
};

function getMonthDays(ym) {
  const [y, m] = String(ym || "2026-12").split("-").map(Number);
  const total = new Date(y, m, 0).getDate();
  const wk = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return Array.from({ length: total }, (_, i) => {
    const dt = new Date(y, m - 1, i + 1);
    return { day: i + 1, weekday: wk[dt.getDay()], isSun: dt.getDay() === 0 };
  });
}

function shiftMonth(ym, delta) {
  const [y, m] = String(ym || "2026-12").split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function StaffAttendanceReportsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool;
  void user;
  void permissions;

  const todayIso = new Date().toISOString().slice(0, 10);
  const [reportType, setReportType] = useState("daily");
  const [generated, setGenerated] = useState(false);

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || academicYears[0]?.id || "ay-2026-27");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [empId, setEmpId] = useState("");
  const [shiftFilter, setShiftFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [lateEarlyType, setLateEarlyType] = useState("Both");
  const [attDate, setAttDate] = useState(todayIso);
  const [month, setMonth] = useState(todayIso.slice(0, 7));
  const [fromDate, setFromDate] = useState(todayIso.slice(0, 8) + "01");
  const [toDate, setToDate] = useState(todayIso);

  // Report UI controls
  const [empView, setEmpView] = useState("calendar"); // calendar | list
  const [fullscreen, setFullscreen] = useState(false);
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [hiddenCols, setHiddenCols] = useState({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);
  const empOptions = useMemo(() => MOCK_STAFF.map((s) => ({ value: s.id, label: s.name, subtitle: `${s.employeeId} · ${s.department}` })), []);
  const selectedEmp = useMemo(() => MOCK_STAFF.find((s) => s.id === empId) || null, [empId]);
  const monthDays = useMemo(() => getMonthDays(month), [month]);

  const currentCols = REPORT_COLUMNS[reportType] || [];
  const activeCols = currentCols.filter((c) => !hiddenCols[`${reportType}:${c}`]);

  const selectReport = (id) => {
    setReportType(id);
    setGenerated(false);
    setFullscreen(false);
    setColMenuOpen(false);
    setPage(1);
  };

  const resetFilters = () => {
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setEmpId("");
    setShiftFilter("ALL");
    setStatusFilter("ALL");
    setLateEarlyType("Both");
    setAttDate(todayIso);
    setMonth(todayIso.slice(0, 7));
    setGenerated(false);
    setPage(1);
  };

  const toggleCol = (col) => {
    const k = `${reportType}:${col}`;
    setHiddenCols((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const summaryCards = useMemo(() => {
    const p = MOCK_ATTENDANCE_ROWS.filter((r) => r.status === "Present").length;
    const a = MOCK_ATTENDANCE_ROWS.filter((r) => r.status === "Absent").length;
    const l = MOCK_ATTENDANCE_ROWS.filter((r) => r.status === "Late").length;
    const hd = MOCK_ATTENDANCE_ROWS.filter((r) => r.status === "Half Day").length;
    const ol = MOCK_ATTENDANCE_ROWS.filter((r) => r.status === "On Leave").length;
    if (reportType === "daily") return [["Total Staff", MOCK_ATTENDANCE_ROWS.length], ["Present", p], ["Absent", a], ["Late", l], ["Half Day", hd], ["On Leave", ol]];
    if (reportType === "yearly") return [["Total Employees", MOCK_STAFF.length], ["Total Working Days", 242], ["Average Attendance", "92.4%"], ["Total Absences", 18]];
    if (reportType === "employee") return [["Working Days", 26], ["Present", 22], ["Absent", 1], ["Late", 2], ["Half Day", 1], ["On Leave", 0]];
    if (reportType === "late_early") return [["Late Arrivals", l], ["Early Departures", 1], ["Employees Affected", 2], ["Total Delay Duration", "50m"]];
    if (reportType === "absentee") return [["Total Employees", MOCK_ATTENDANCE_ROWS.length], ["Absent Employees", a], ["Employees On Leave", ol], ["Unmarked Attendance", 0]];
    return [];
  }, [reportType]);

  const showDate = reportType === "daily" || reportType === "absentee";
  const showMonth = reportType === "monthly" || reportType === "employee";
  const showRange = reportType === "late_early";
  const showEmp = reportType === "monthly" || reportType === "employee" || reportType === "absentee";

  const firstDayWeekday = useMemo(() => {
    const [y, m] = String(month || "2026-12").split("-").map(Number);
    return new Date(y, m - 1, 1).getDay();
  }, [month]);

  return (
    <div className="sar-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .sar-page .sar-report-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .sar-page .sar-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
        .sar-page .sar-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 12px; align-items: end; }
        .sar-page .sar-filter-card input,
        .sar-page .sar-filter-card select { height: 38px; box-sizing: border-box; }
        .sar-page .sar-sticky-id { position: sticky; left: 0; z-index: 2; background: #fff; min-width: 112px; }
        .sar-page .sar-sticky-name { position: sticky; left: 112px; z-index: 2; background: #fff; min-width: 165px; box-shadow: 2px 0 6px rgba(15,23,42,0.06); }
        .sar-page .sar-fullscreen { position: fixed; inset: 12px; z-index: 1200; background: #fff; border-radius: 14px; padding: 18px; overflow: auto; box-shadow: 0 24px 64px rgba(15,23,42,0.3); border: 1px solid var(--border); }
        @media (max-width: 1024px) { .sar-page .sar-report-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 600px) {
          .sar-page .sar-report-grid { grid-template-columns: 1fr; }
          .sar-page .sar-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Staff Attendance Reports
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled title="Pending backend report data"><Printer size={14} /> Print</Button>
          <Button variant="secondary" disabled title="Pending backend report data"><Download size={14} /> Download PDF</Button>
          <Button variant="secondary" disabled title="Pending backend report data"><FileSpreadsheet size={14} /> Export Excel</Button>
        </div>
      </div>

      {/* 3 × 2 Report Selection Cards */}
      <div className="sar-report-grid">
        {REPORTS.map((r) => {
          const active = reportType === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => selectReport(r.id)}
              style={{
                ...cardStyle,
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                textAlign: "left",
                height: "100%",
                cursor: "pointer",
                border: active ? "2px solid #2563EB" : "1px solid var(--border)",
                background: active ? "#EFF6FF" : "#fff",
              }}
            >
              <div style={{ width: 38, height: 38, borderRadius: 10, background: active ? "#2563EB" : "#F1F5F9", color: active ? "#fff" : "#17365D", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <r.Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: active ? "#1D4ED8" : "#0F172A" }}>{r.title}</div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 3, lineHeight: 1.4 }}>{r.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Common Filter Section */}
      <div className="sar-filter-card" style={cardStyle}>
        <div className="sar-filter-grid">
          <div>
            <label style={labelStyle}>Academic Year</label>
            <Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
              {(academicYears.length ? academicYears : [{ id: "ay-2026-27", name: activeYear?.name || "2026-2027" }]).map((y) => (
                <option key={y.id} value={y.id}>{y.name}</option>
              ))}
            </Select>
          </div>
          <div><label style={labelStyle}>Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly disabled /></div>
          {reportType !== "employee" && (
            <div><label style={labelStyle}>Department</label><SearchableSelect options={deptOptions} value={deptFilter} onChange={setDeptFilter} placeholder="All Departments" /></div>
          )}
          {(reportType === "daily" || reportType === "absentee") && (
            <div><label style={labelStyle}>Designation</label><SearchableSelect options={desigOptions} value={desigFilter} onChange={setDesigFilter} placeholder="All Designations" /></div>
          )}
          {reportType !== "employee" && (
            <div><label style={labelStyle}>Staff Type</label><Select value={staffTypeFilter} onChange={(e) => setStaffTypeFilter(e.target.value)}><option value="ALL">All Staff</option><option value="Teaching">Teaching</option><option value="Non-Teaching">Non-Teaching</option></Select></div>
          )}
          {showEmp && (
            <div><label style={labelStyle}>Employee</label><SearchableSelect options={empOptions} value={empId} onChange={setEmpId} placeholder="Select employee..." /></div>
          )}
          {reportType === "daily" && (
            <div><label style={labelStyle}>Work Shift</label><Select value={shiftFilter} onChange={(e) => setShiftFilter(e.target.value)}><option value="ALL">All Shifts</option><option value="Morning">Morning</option><option value="Afternoon">Afternoon</option><option value="General">General</option></Select></div>
          )}
          {reportType === "daily" && (
            <div><label style={labelStyle}>Attendance Status</label><Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="ALL">All</option><option value="Present">Present</option><option value="Absent">Absent</option><option value="Late">Late</option><option value="Half Day">Half Day</option><option value="On Leave">On Leave</option></Select></div>
          )}
          {reportType === "late_early" && (
            <div><label style={labelStyle}>Exception Type</label><Select value={lateEarlyType} onChange={(e) => setLateEarlyType(e.target.value)}><option value="Both">Both</option><option value="Late Arrival">Late Arrival</option><option value="Early Departure">Early Departure</option></Select></div>
          )}
          {showDate && <div><label style={labelStyle}>Attendance Date</label><Input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} /></div>}
          {showMonth && (
            <div>
              <label style={labelStyle}>Month</label>
              <Select value={month} onChange={(e) => setMonth(e.target.value)}>
                {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </Select>
            </div>
          )}
          {showRange && (
            <>
              <div><label style={labelStyle}>From Date</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
              <div><label style={labelStyle}>To Date</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
            </>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", marginTop: 12, paddingTop: 12, borderTop: "1px solid #F1F5F9" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset Filters</Button>
          <Button variant="primary" onClick={() => { setGenerated(true); setPage(1); }}>Generate Report</Button>
        </div>
      </div>

      {/* Empty State Before Generate */}
      {!generated ? (
        <div style={{ ...cardStyle, textAlign: "center", padding: 56 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <FileBarChart size={40} color="#94A3B8" />
            <div style={{ fontSize: 15, fontWeight: 700, color: "#17365D" }}>
              Select filters and click Generate Report.
            </div>
          </div>
        </div>
      ) : (
        <div className={fullscreen ? "sar-fullscreen" : ""} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Summary Cards */}
          {summaryCards.length > 0 && (
            <div className="sar-kpi-grid">
              {summaryCards.map(([lbl, val]) => (
                <div key={lbl} style={cardStyle}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{lbl}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{val}</div>
                </div>
              ))}
            </div>
          )}

          {/* Employee Profile Card (for Employee-wise report) */}
          {reportType === "employee" && selectedEmp && (
            <div style={{ ...cardStyle, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", background: "#F8FAFF", borderColor: "#BFDBFE" }}>
              <div style={{ width: 54, height: 54, borderRadius: "50%", background: selectedEmp.avatarBg, color: selectedEmp.avatarColor, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 18 }}>{selectedEmp.initials}</div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#17365D" }}>{selectedEmp.name}</div>
                <div style={{ fontSize: 12.5, color: "#475569" }}>{selectedEmp.employeeId} · {selectedEmp.department} · {selectedEmp.designation} · {selectedEmp.staffType} · {selectedEmp.workShift} Shift</div>
              </div>
            </div>
          )}

          {/* Toolbar */}
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#475569" }}>
              Matching records: {MOCK_ATTENDANCE_ROWS.length} (Demo preview)
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", position: "relative" }}>
              {reportType === "employee" && (
                <div style={{ display: "inline-flex", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
                  {[["calendar", "Calendar View"], ["list", "List View"]].map(([id, lbl]) => (
                    <button key={id} type="button" onClick={() => setEmpView(id)} style={{ padding: "6px 12px", fontSize: 12, fontWeight: 600, border: "none", cursor: "pointer", background: empView === id ? "#2563EB" : "#fff", color: empView === id ? "#fff" : "#334155" }}>{lbl}</button>
                  ))}
                </div>
              )}
              {currentCols.length > 0 && !(reportType === "employee" && empView === "calendar") && (
                <div style={{ position: "relative" }}>
                  <Button variant="secondary" onClick={() => setColMenuOpen((o) => !o)}><Columns3 size={13} /> Columns ({activeCols.length})</Button>
                  {colMenuOpen && (
                    <div style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", width: 220, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 10, boxShadow: "0 14px 36px rgba(15,23,42,0.16)", zIndex: 40 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 11 }}>
                        <button type="button" style={linkBtnStyle} onClick={() => setHiddenCols({})}>Select All</button>
                        <button type="button" style={linkBtnStyle} onClick={() => { const n = {}; currentCols.forEach((c) => { n[`${reportType}:${c}`] = true; }); setHiddenCols((p) => ({ ...p, ...n })); }}>Clear</button>
                        <button type="button" style={linkBtnStyle} onClick={() => setHiddenCols({})}>Restore</button>
                      </div>
                      <div style={{ maxHeight: 200, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
                        {currentCols.map((c) => (
                          <label key={c} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, cursor: "pointer" }}>
                            <input type="checkbox" checked={!hiddenCols[`${reportType}:${c}`]} onChange={() => toggleCol(c)} />
                            {c}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {(reportType === "monthly" || fullscreen) && (
                <Button variant="secondary" onClick={() => setFullscreen((f) => !f)}>
                  {fullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />} {fullscreen ? "Exit Fullscreen" : "Fullscreen"}
                </Button>
              )}
            </div>
          </div>

          {/* MONTHLY REGISTER */}
          {reportType === "monthly" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 8, padding: "10px 14px" }}>
                {LEGEND.map((l) => (
                  <span key={l.code} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 600 }}>
                    <span style={{ padding: "1px 6px", borderRadius: 5, background: l.bg, color: l.color, fontWeight: 700 }}>{l.code}</span>
                    {l.label}
                  </span>
                ))}
              </div>
              <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5 }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", color: "#475569" }}>
                      <th style={{ ...thStyle, width: 52 }}>Sr.</th>
                      <th className="sar-sticky-id" style={{ ...thStyle, background: "#F8FAFC" }}>Employee ID</th>
                      <th className="sar-sticky-name" style={{ ...thStyle, background: "#F8FAFC" }}>Staff Name</th>
                      {monthDays.map((d) => (
                        <th key={d.day} style={{ padding: "6px 4px", textAlign: "center", minWidth: 34, background: d.isSun ? "#EFF6FF" : "#F8FAFC", color: d.isSun ? "#1D4ED8" : "#475569", borderLeft: "1px solid #E2E8F0" }}>
                          <div>{d.day}</div>
                          <div style={{ fontSize: 9.5, fontWeight: 500 }}>{d.weekday}</div>
                        </th>
                      ))}
                      {["P", "A", "L", "HD", "OL", "%"].map((t) => (
                        <th key={t} style={{ padding: "6px 8px", textAlign: "center", borderLeft: "1px solid #E2E8F0" }}>{t}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {MOCK_ATTENDANCE_ROWS.map((r, idx) => (
                      <tr key={r.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: "7px 8px" }}>{idx + 1}</td>
                        <td className="sar-sticky-id" style={{ padding: "7px 8px", fontWeight: 700, color: "#1D4ED8" }}>{r.empCode}</td>
                        <td className="sar-sticky-name" style={{ padding: "7px 8px", fontWeight: 600 }}>{r.name}</td>
                        {monthDays.map((d) => {
                          const code = d.isSun ? "WO" : (d.day + idx) % 13 === 0 ? "A" : (d.day + idx) % 9 === 0 ? "L" : "P";
                          const clr = code === "WO" ? "#64748B" : code === "A" ? "#B91C1C" : code === "L" ? "#C2410C" : "#15803D";
                          return <td key={d.day} style={{ padding: "5px 3px", textAlign: "center", fontWeight: 700, color: clr, background: d.isSun ? "#EFF6FF" : "#fff", borderLeft: "1px solid #F1F5F9" }}>{code}</td>;
                        })}
                        <td style={{ padding: "5px 6px", textAlign: "center", fontWeight: 700, color: "#15803D", borderLeft: "1px solid #E2E8F0" }}>22</td>
                        <td style={{ padding: "5px 6px", textAlign: "center", fontWeight: 700, color: "#B91C1C", borderLeft: "1px solid #E2E8F0" }}>2</td>
                        <td style={{ padding: "5px 6px", textAlign: "center", fontWeight: 700, color: "#C2410C", borderLeft: "1px solid #E2E8F0" }}>2</td>
                        <td style={{ padding: "5px 6px", textAlign: "center", fontWeight: 700, color: "#7E22CE", borderLeft: "1px solid #E2E8F0" }}>0</td>
                        <td style={{ padding: "5px 6px", textAlign: "center", fontWeight: 700, color: "#A16207", borderLeft: "1px solid #E2E8F0" }}>0</td>
                        <td style={{ padding: "5px 6px", textAlign: "center", fontWeight: 700, color: "#1D4ED8", borderLeft: "1px solid #E2E8F0" }}>92%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* YEARLY TREND CHART AREA */}
          {reportType === "yearly" && (
            <div style={{ ...cardStyle, textAlign: "center", padding: 36, background: "#F8FAFC", borderStyle: "dashed" }}>
              <BarChart3 size={30} color="#94A3B8" style={{ marginBottom: 6 }} />
              <div style={{ fontSize: 13, fontWeight: 600, color: "#475569" }}>Monthly Attendance Trend Chart</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>Trend visualisation will populate once attendance records are available.</div>
            </div>
          )}

          {/* EMPLOYEE CALENDAR VIEW */}
          {reportType === "employee" && empView === "calendar" && (
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#17365D", display: "flex", alignItems: "center", gap: 6 }}>
                  <Calendar size={16} /> {month}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" style={iconBtnStyle} onClick={() => setMonth((m) => shiftMonth(m, -1))}><ChevronLeft size={14} /></button>
                  <Button variant="secondary" onClick={() => setMonth(todayIso.slice(0, 7))}>Today</Button>
                  <button type="button" style={iconBtnStyle} onClick={() => setMonth((m) => shiftMonth(m, 1))}><ChevronRight size={14} /></button>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6, textAlign: "center", fontSize: 11.5, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d}>{d}</div>)}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6 }}>
                {Array.from({ length: firstDayWeekday }).map((_, i) => <div key={`b-${i}`} />)}
                {monthDays.map((d) => (
                  <div key={d.day} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: "8px 6px", minHeight: 54, background: d.isSun ? "#EFF6FF" : "#fff" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: d.isSun ? "#1D4ED8" : "#0F172A" }}>{d.day}</div>
                    <div style={{ fontSize: 10.5, color: "#94A3B8", marginTop: 4 }}>{d.isSun ? "WO" : "—"}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STANDARD REPORT TABLE */}
          {reportType !== "monthly" && !(reportType === "employee" && empView === "calendar") && (
            <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                    {activeCols.map((c) => <th key={c} style={thStyle}>{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {MOCK_ATTENDANCE_ROWS.map((r) => {
                    const rowMap = {
                      daily: [r.empCode, r.name, r.department, r.designation, r.shift, r.checkIn, r.checkOut, r.hours, r.status],
                      yearly: [r.empCode, r.name, r.department, "92% avg", "222", "11", "9", "91.7%"],
                      employee: [r.date, "Thu", r.shift, r.checkIn, r.checkOut, r.hours, r.status],
                      late_early: [r.date, r.empCode, r.name, r.department, r.schedIn, r.checkIn, r.lateBy, r.schedOut, r.checkOut, r.earlyBy],
                      absentee: [r.empCode, r.name, r.department, r.designation, r.mobile, r.date, r.status, r.leaveStatus],
                    }[reportType] || [];
                    const fullCols = REPORT_COLUMNS[reportType] || [];
                    return (
                      <tr key={r.id} style={{ borderTop: "1px solid var(--border)" }}>
                        {fullCols.map((col, ci) =>
                          hiddenCols[`${reportType}:${col}`] ? null : (
                            <td key={col} style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{rowMap[ci] ?? "—"}</td>
                          )
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div style={{ padding: "12px 16px" }}>
                <Pagination page={page} totalPages={1} totalItems={0} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const linkBtnStyle = { background: "none", border: "none", color: "#2563EB", fontWeight: 700, cursor: "pointer", padding: 0 };
