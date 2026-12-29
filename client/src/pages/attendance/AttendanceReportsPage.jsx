import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  CalendarCheck,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Layers,
  Printer,
  RotateCcw,
  Search,
  UserRound,
  UserX,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { getEnrolledStudents, subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getAllSubjects, getDayNameFromDate, getPeriodsForSchedule } from "../../data/demoTimetableStore.js";
import {
  ATTENDANCE_STATUS,
  getAllDailyAttendanceSessions,
  getAllPeriodAttendanceSessions,
  subscribeAttendanceStore,
} from "../../data/studentAttendanceStore.js";
import {
  getLatestNotification,
  maskMobile,
  subscribeNotificationStore,
} from "../../data/attendanceNotificationStore.js";
import {
  getLeaveApplications,
  subscribeLeaveStore,
} from "../../data/studentLeaveStore.js";
import { sanitizeExcelText } from "../../utils/enquiryUtils.js";

const PAGE_SIZE = 10;

const REPORT_CARDS = [
  { id: "DAILY", label: "Daily", desc: "Date-wise status", Icon: CalendarCheck },
  { id: "STUDENT", label: "Student-wise", desc: "Individual history", Icon: UserRound },
  { id: "CLASS_SECTION", label: "Class & Section", desc: "Summary totals", Icon: Layers },
  { id: "SUBJECT_PERIOD", label: "Subject & Period", desc: "Lecture records", Icon: Clock },
  { id: "ABSENTEE", label: "Absentee", desc: "Absent & alerts", Icon: UserX },
  { id: "LEAVE", label: "Leave", desc: "Requests & status", Icon: CalendarOff },
];

function getTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function statusLabel(st) {
  if (st === ATTENDANCE_STATUS.PRESENT || st === "PRESENT") return "Present";
  if (st === ATTENDANCE_STATUS.ABSENT || st === "ABSENT") return "Absent";
  if (st === ATTENDANCE_STATUS.LEAVE || st === "LEAVE" || st === "ON_LEAVE") return "On Leave";
  if (st === ATTENDANCE_STATUS.LATE || st === "LATE") return "Late";
  if (st === "HALF_DAY") return "Half Day";
  if (st === "APPROVED") return "Approved";
  if (st === "REJECTED") return "Rejected";
  if (st === "PENDING") return "Pending";
  if (st === "SENT") return "Sent";
  if (st === "FAILED") return "Failed";
  return st || "—";
}

function statusTone(st) {
  const up = String(st || "").toUpperCase();
  if (up === "PRESENT" || up === "APPROVED" || up === "SENT") return "success";
  if (up === "ABSENT" || up === "REJECTED" || up === "FAILED") return "red";
  if (up === "LATE" || up === "PENDING" || up === "HALF_DAY") return "amber";
  if (up === "LEAVE" || up === "ON_LEAVE") return "blue";
  return "neutral";
}

export default function AttendanceReportsPage({
  activeSchool,
  activeBranch,
  activeYear,
  academicYears = [],
}) {
  const [stuTick, setStuTick] = useState(0);
  const [attTick, setAttTick] = useState(0);
  const [notifTick, setNotifTick] = useState(0);
  const [leaveTick, setLeaveTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStuTick((t) => t + 1)), []);
  useEffect(() => subscribeAttendanceStore(() => setAttTick((t) => t + 1)), []);
  useEffect(() => subscribeNotificationStore(() => setNotifTick((t) => t + 1)), []);
  useEffect(() => subscribeLeaveStore(() => setLeaveTick((t) => t + 1)), []);

  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchName = activeBranch?.name || "Main Campus";
  const branchId = activeBranch?.id || "main-campus";
  const defaultYearId = activeYear?.id || academicYears[0]?.id || "ay-2026-27";

  const students = useMemo(() => getEnrolledStudents(), [stuTick]);
  const studentMap = useMemo(() => new Map(students.map((s) => [String(s.id), s])), [students]);
  const subjects = useMemo(() => getAllSubjects(), []);
  const periods = useMemo(() => getPeriodsForSchedule({ className: "Class 1", section: "A", date: getTodayIso() }), []);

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

  const [reportType, setReportType] = useState("DAILY");
  const [yearId, setYearId] = useState(defaultYearId);
  const [singleDate, setSingleDate] = useState(getTodayIso);
  const [fromDate, setFromDate] = useState(getTodayIso);
  const [toDate, setToDate] = useState(getTodayIso);
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [studentFilter, setStudentFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [hasLoaded, setHasLoaded] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");

  const availableSections = useMemo(
    () => classList.find((c) => c.name === classFilter)?.sections || [],
    [classList, classFilter]
  );

  const studentOptions = useMemo(() => {
    return students.filter((s) => {
      if (classFilter && s.className !== classFilter) return false;
      if (sectionFilter && s.section !== sectionFilter) return false;
      return true;
    });
  }, [students, classFilter, sectionFilter]);

  function resetAllFilters(clearResults = true) {
    setYearId(defaultYearId);
    setSingleDate(getTodayIso());
    setFromDate(getTodayIso());
    setToDate(getTodayIso());
    setClassFilter("");
    setSectionFilter("");
    setStudentFilter("");
    setSubjectFilter("");
    setPeriodFilter("");
    setStatusFilter("ALL");
    setSearch("");
    setPage(1);
    if (clearResults) {
      setHasLoaded(false);
      setAppliedFilters(null);
    }
  }

  function handleSelectReport(id) {
    setReportType(id);
    resetAllFilters(true);
  }

  function handleViewReport(e) {
    e?.preventDefault();
    if (reportType !== "DAILY" && fromDate && toDate && fromDate > toDate) {
      setToast("From Date cannot be later than To Date.");
      return;
    }
    if (reportType === "STUDENT" && !studentFilter) {
      setToast("Please select a student for the Student-wise report.");
      return;
    }
    setAppliedFilters({
      reportType,
      yearId,
      singleDate,
      fromDate,
      toDate,
      classFilter,
      sectionFilter,
      studentFilter,
      subjectFilter,
      periodFilter,
      statusFilter,
    });
    setHasLoaded(true);
    setPage(1);
  }

  const selectedYearName =
    academicYears.find((y) => y.id === (appliedFilters?.yearId || yearId))?.name ||
    activeYear?.name ||
    "2026-2027";

  // Build rows & columns dynamically for the active applied report
  const reportData = useMemo(() => {
    if (!hasLoaded || !appliedFilters) return { columns: [], rows: [], summary: [] };
    const f = appliedFilters;
    const dailySessions = getAllDailyAttendanceSessions().filter(
      (s) => s.branchId === branchId && (!f.yearId || s.academicYearId === f.yearId)
    );
    const periodSessions = getAllPeriodAttendanceSessions().filter(
      (s) => s.branchId === branchId && (!f.yearId || s.academicYearId === f.yearId)
    );
    const leaveApps = getLeaveApplications({ branchId, academicYearId: f.yearId });
    const q = search.trim().toLowerCase();

    if (f.reportType === "DAILY") {
      const columns = [
        { key: "rollNo", label: "Roll No." },
        { key: "studentName", label: "Student Name" },
        { key: "admissionNo", label: "Admission No." },
        { key: "className", label: "Class" },
        { key: "section", label: "Section" },
        { key: "status", label: "Attendance Status", isStatus: true },
      ];
      let rows = [];
      const seen = new Set();
      dailySessions
        .filter((s) => s.date === f.singleDate)
        .filter((s) => !f.classFilter || s.classId === f.classFilter)
        .filter((s) => !f.sectionFilter || s.sectionId === f.sectionFilter)
        .forEach((s) => {
          Object.values(s.records || {}).forEach((rec) => {
            if (seen.has(rec.studentId)) return;
            seen.add(rec.studentId);
            const stu = studentMap.get(String(rec.studentId));
            if (!stu) return;
            if (f.statusFilter !== "ALL" && rec.status !== f.statusFilter) return;
            rows.push({
              id: `${s.date}-${rec.studentId}`,
              rollNo: stu.rollNo || "—",
              studentName: stu.name,
              admissionNo: stu.admissionNo,
              className: s.classId,
              section: s.sectionId,
              status: rec.status,
            });
          });
        });
      if (q) {
        rows = rows.filter((r) => `${r.studentName} ${r.admissionNo} ${r.rollNo}`.toLowerCase().includes(q));
      }
      const cnt = (st) => rows.filter((r) => r.status === st).length;
      return {
        columns,
        rows,
        summary: [
          { label: "Present", value: cnt(ATTENDANCE_STATUS.PRESENT) },
          { label: "Absent", value: cnt(ATTENDANCE_STATUS.ABSENT) },
          { label: "On Leave", value: cnt(ATTENDANCE_STATUS.LEAVE) },
          { label: "Late", value: cnt(ATTENDANCE_STATUS.LATE) },
          { label: "Half Day", value: 0 },
        ],
      };
    }

    if (f.reportType === "STUDENT") {
      const columns = [
        { key: "date", label: "Date" },
        { key: "day", label: "Day" },
        { key: "status", label: "Attendance Status", isStatus: true },
        { key: "source", label: "Attendance Source" },
      ];
      const rows = [];
      dailySessions
        .filter((s) => (!f.fromDate || s.date >= f.fromDate) && (!f.toDate || s.date <= f.toDate))
        .sort((a, b) => a.date.localeCompare(b.date))
        .forEach((s) => {
          const rec = s.records?.[f.studentFilter];
          if (!rec) return;
          rows.push({
            id: `${s.date}-${f.studentFilter}`,
            date: s.date,
            day: getDayNameFromDate(s.date),
            status: rec.status,
            source: rec.source === "RFID_SIM" ? "RFID" : "Manual",
          });
        });
      const working = rows.length;
      const present = rows.filter((r) => r.status === ATTENDANCE_STATUS.PRESENT).length;
      const absent = rows.filter((r) => r.status === ATTENDANCE_STATUS.ABSENT).length;
      const leave = rows.filter((r) => r.status === ATTENDANCE_STATUS.LEAVE).length;
      const late = rows.filter((r) => r.status === ATTENDANCE_STATUS.LATE).length;
      const pct = working > 0 ? `${Math.round((present / working) * 100)}%` : "N/A";
      return {
        columns,
        rows,
        summary: [
          { label: "Working Days", value: working },
          { label: "Present", value: present },
          { label: "Absent", value: absent },
          { label: "On Leave", value: leave },
          { label: "Late", value: late },
          { label: "Attendance %", value: pct },
        ],
      };
    }

    if (f.reportType === "CLASS_SECTION") {
      const columns = [
        { key: "className", label: "Class" },
        { key: "section", label: "Section" },
        { key: "totalStudents", label: "Total Students" },
        { key: "workingDays", label: "Working Days" },
        { key: "present", label: "Present" },
        { key: "absent", label: "Absent" },
        { key: "leave", label: "Leave" },
        { key: "late", label: "Late" },
        { key: "percentage", label: "Attendance %" },
      ];
      const map = new Map();
      dailySessions
        .filter((s) => (!f.fromDate || s.date >= f.fromDate) && (!f.toDate || s.date <= f.toDate))
        .filter((s) => !f.classFilter || s.classId === f.classFilter)
        .filter((s) => !f.sectionFilter || s.sectionId === f.sectionFilter)
        .forEach((s) => {
          const k = `${s.classId}::${s.sectionId}`;
          if (!map.has(k)) {
            const totalStu = students.filter((st) => st.className === s.classId && st.section === s.sectionId && st.status === "Active").length;
            map.set(k, { className: s.classId, section: s.sectionId, totalStudents: totalStu, dates: new Set(), present: 0, absent: 0, leave: 0, late: 0 });
          }
          const g = map.get(k);
          g.dates.add(s.date);
          Object.values(s.records || {}).forEach((rec) => {
            if (rec.status === ATTENDANCE_STATUS.PRESENT) g.present += 1;
            else if (rec.status === ATTENDANCE_STATUS.ABSENT) g.absent += 1;
            else if (rec.status === ATTENDANCE_STATUS.LEAVE) g.leave += 1;
            else if (rec.status === ATTENDANCE_STATUS.LATE) g.late += 1;
          });
        });
      const rows = Array.from(map.values()).map((g) => {
        const denom = g.present + g.absent + g.leave + g.late;
        return {
          id: `${g.className}-${g.section}`,
          className: g.className,
          section: g.section,
          totalStudents: g.totalStudents,
          workingDays: g.dates.size,
          present: g.present,
          absent: g.absent,
          leave: g.leave,
          late: g.late,
          percentage: denom > 0 ? `${Math.round((g.present / denom) * 100)}%` : "N/A",
        };
      });
      return { columns, rows, summary: [] };
    }

    if (f.reportType === "SUBJECT_PERIOD") {
      const columns = [
        { key: "date", label: "Date" },
        { key: "studentName", label: "Student Name" },
        { key: "rollNo", label: "Roll No." },
        { key: "classSec", label: "Class & Sec" },
        { key: "subjectName", label: "Subject" },
        { key: "periodId", label: "Period" },
        { key: "teacherName", label: "Teacher" },
        { key: "timing", label: "Timing" },
        { key: "status", label: "Status", isStatus: true },
      ];
      let rows = [];
      periodSessions
        .filter((s) => (!f.fromDate || s.date >= f.fromDate) && (!f.toDate || s.date <= f.toDate))
        .filter((s) => !f.classFilter || s.classId === f.classFilter)
        .filter((s) => !f.sectionFilter || s.sectionId === f.sectionFilter)
        .filter((s) => !f.subjectFilter || s.subjectId === f.subjectFilter)
        .filter((s) => !f.periodFilter || s.periodId === f.periodFilter)
        .forEach((s) => {
          Object.values(s.records || {}).forEach((rec) => {
            if (f.studentFilter && rec.studentId !== f.studentFilter) return;
            const stu = studentMap.get(String(rec.studentId));
            if (!stu) return;
            rows.push({
              id: `${s.date}-${s.periodId}-${rec.studentId}`,
              date: s.date,
              studentName: stu.name,
              rollNo: stu.rollNo || "—",
              classSec: `${s.classId} - ${s.sectionId}`,
              subjectName: s.subjectName || "—",
              periodId: s.periodId,
              teacherName: s.teacherName || "—",
              timing: s.startTime && s.endTime ? `${s.startTime} – ${s.endTime}` : "—",
              status: rec.status,
            });
          });
        });
      if (q) rows = rows.filter((r) => `${r.studentName} ${r.subjectName} ${r.teacherName}`.toLowerCase().includes(q));
      const present = rows.filter((r) => r.status === ATTENDANCE_STATUS.PRESENT).length;
      const pct = rows.length > 0 ? `${Math.round((present / rows.length) * 100)}%` : "N/A";
      return {
        columns,
        rows,
        summary: [
          { label: "Total Records", value: rows.length },
          { label: "Present", value: present },
          { label: "Attendance %", value: pct },
        ],
      };
    }

    if (f.reportType === "ABSENTEE") {
      const columns = [
        { key: "date", label: "Date" },
        { key: "studentName", label: "Student Name" },
        { key: "admissionNo", label: "Admission No." },
        { key: "rollNo", label: "Roll No." },
        { key: "classSec", label: "Class & Sec" },
        { key: "parentName", label: "Parent Name" },
        { key: "mobile", label: "Parent Mobile" },
        { key: "notifStatus", label: "Notification Status", isStatus: true },
      ];
      let rows = [];
      dailySessions
        .filter((s) => (!f.fromDate || s.date >= f.fromDate) && (!f.toDate || s.date <= f.toDate))
        .filter((s) => !f.classFilter || s.classId === f.classFilter)
        .filter((s) => !f.sectionFilter || s.sectionId === f.sectionFilter)
        .forEach((s) => {
          Object.values(s.records || {}).forEach((rec) => {
            if (rec.status !== ATTENDANCE_STATUS.ABSENT) return;
            const stu = studentMap.get(String(rec.studentId));
            if (!stu) return;
            const latest = getLatestNotification({ branchId, academicYearId: f.yearId }, stu.id, s.date);
            const notifStatus = latest?.status || "PENDING";
            if (f.statusFilter !== "ALL" && notifStatus !== f.statusFilter) return;
            rows.push({
              id: `${s.date}-${stu.id}`,
              date: s.date,
              studentName: stu.name,
              admissionNo: stu.admissionNo,
              rollNo: stu.rollNo || "—",
              classSec: `${s.classId} - ${s.sectionId}`,
              parentName: stu.parentName || "—",
              mobile: maskMobile(stu.mobile),
              notifStatus,
            });
          });
        });
      if (q) rows = rows.filter((r) => `${r.studentName} ${r.admissionNo}`.toLowerCase().includes(q));
      return { columns, rows, summary: [] };
    }

    // LEAVE report
    const columns = [
      { key: "applicationNo", label: "Application No." },
      { key: "studentName", label: "Student Name" },
      { key: "admissionNo", label: "Admission No." },
      { key: "classSec", label: "Class & Sec" },
      { key: "fromDate", label: "Leave From" },
      { key: "toDate", label: "Leave To" },
      { key: "totalDays", label: "Days" },
      { key: "reason", label: "Reason" },
      { key: "status", label: "Status", isStatus: true },
      { key: "decisionBy", label: "Decision By" },
      { key: "decisionDate", label: "Decision Date" },
    ];
    let rows = leaveApps
      .filter((a) => !f.classFilter || a.className === f.classFilter)
      .filter((a) => !f.sectionFilter || a.section === f.sectionFilter)
      .filter((a) => !f.studentFilter || a.studentId === f.studentFilter)
      .filter((a) => !f.fromDate || a.toDate >= f.fromDate)
      .filter((a) => !f.toDate || a.fromDate <= f.toDate)
      .filter((a) => f.statusFilter === "ALL" || a.status === f.statusFilter)
      .map((a) => ({
        id: a.id,
        applicationNo: a.applicationNo,
        studentName: a.studentName,
        admissionNo: a.admissionNo,
        classSec: `${a.className} - ${a.section}`,
        fromDate: a.fromDate,
        toDate: a.toDate,
        totalDays: a.totalDays,
        reason: a.reason,
        status: a.status,
        decisionBy: a.decisionBy || "—",
        decisionDate: a.decisionAt ? a.decisionAt.slice(0, 10) : "—",
      }));
    if (q) rows = rows.filter((r) => `${r.studentName} ${r.admissionNo} ${r.applicationNo}`.toLowerCase().includes(q));
    return {
      columns,
      rows,
      summary: [
        { label: "Total Applications", value: rows.length },
        { label: "Pending", value: rows.filter((r) => r.status === "PENDING").length },
        { label: "Approved", value: rows.filter((r) => r.status === "APPROVED").length },
        { label: "Rejected", value: rows.filter((r) => r.status === "REJECTED").length },
      ],
    };
  }, [hasLoaded, appliedFilters, attTick, notifTick, leaveTick, branchId, studentMap, students, search]);

  const totalPages = Math.max(1, Math.ceil(reportData.rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = reportData.rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleExportExcel() {
    if (!reportData.rows.length) return;
    const card = REPORT_CARDS.find((c) => c.id === reportType);
    const metaRows = [
      ["School", sanitizeExcelText(schoolName)],
      ["Branch", sanitizeExcelText(branchName)],
      ["Academic Year", sanitizeExcelText(selectedYearName)],
      ["Report", sanitizeExcelText(`${card?.label || reportType} Attendance Report`)],
      ["Date / Range", sanitizeExcelText(reportType === "DAILY" ? singleDate : `${fromDate} to ${toDate}`)],
      [],
    ];
    const headerRow = reportData.columns.map((c) => sanitizeExcelText(c.label));
    const bodyRows = reportData.rows.map((r) =>
      reportData.columns.map((c) => sanitizeExcelText(c.isStatus ? statusLabel(r[c.key]) : r[c.key] ?? "—"))
    );
    const ws = XLSX.utils.aoa_to_sheet([...metaRows, headerRow, ...bodyRows]);
    ws["!cols"] = reportData.columns.map((c) => ({ wch: Math.max(14, c.label.length + 4) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, (card?.label || "Report").slice(0, 31));
    const filename = `${card?.label.replace(/\s+/g, "_") || "Attendance"}_Report_${selectedYearName.replace(/\s+/g, "-")}.xlsx`;
    XLSX.writeFile(wb, filename);
    setToast(`Exported ${reportData.rows.length} record${reportData.rows.length === 1 ? "" : "s"} to ${filename}.`);
  }

  function handlePrint() {
    if (!reportData.rows.length) return;
    const card = REPORT_CARDS.find((c) => c.id === reportType);
    const orientation = reportData.columns.length > 7 ? "landscape" : "portrait";
    const ths = reportData.columns.map((c) => `<th>${escapeHtml(c.label)}</th>`).join("");
    const trs = reportData.rows
      .map((r) => `<tr>${reportData.columns.map((c) => `<td>${escapeHtml(c.isStatus ? statusLabel(r[c.key]) : r[c.key] ?? "—")}</td>`).join("")}</tr>`)
      .join("");
    const win = window.open("", "_blank", "width=1024,height=740");
    if (!win) {
      setToast("Pop-up blocked. Please allow pop-ups to print.");
      return;
    }
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(card?.label)} Attendance Report</title><style>
      @page { size: A4 ${orientation}; margin: 10mm; }
      body { font: 11px/1.4 Arial, sans-serif; color: #1e293b; margin: 0; }
      .head { display: flex; align-items: center; gap: 12px; border-bottom: 2px solid #17365d; padding-bottom: 10px; margin-bottom: 12px; }
      .head img { width: 38px; height: 38px; object-fit: contain; }
      h1 { margin: 0; font-size: 16px; color: #142d4e; }
      .meta { font-size: 10.5px; color: #64748b; }
      table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 7px; text-align: left; }
      th { background: #f1f5f9; color: #142d4e; font-weight: 700; }
    </style></head><body>
      <div class="head"><img src="/PS-LOGO-07-09-2020.webp" alt="Logo" /><div><h1>${escapeHtml(schoolName)} — ${escapeHtml(card?.label)} Attendance Report</h1><div class="meta">${escapeHtml(branchName)} · Academic Year ${escapeHtml(selectedYearName)} · Records: ${reportData.rows.length} · Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</div></div></div>
      <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    win.document.close();
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Attendance Reports
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {branchName} · Academic Year {selectedYearName}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" icon={<Printer size={15} />} disabled={reportData.rows.length === 0} onClick={handlePrint}>
            Print
          </Button>
          <Button variant="primary" icon={<Download size={15} />} disabled={reportData.rows.length === 0} onClick={handleExportExcel}>
            Export Excel ({reportData.rows.length})
          </Button>
        </div>
      </div>

      {/* 6 Clickable Report Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
        {REPORT_CARDS.map(({ id, label, desc, Icon }) => {
          const active = reportType === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectReport(id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "13px 14px",
                borderRadius: 11,
                border: `1.5px solid ${active ? "var(--primary)" : "var(--border)"}`,
                background: active ? "var(--primary-soft)" : "#FFFFFF",
                boxShadow: active ? "0 0 0 2px #DBEAFE, var(--shadow-sm)" : "var(--shadow-sm)",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span style={{ width: 36, height: 36, borderRadius: 9, background: active ? "var(--primary)" : "var(--table-header)", color: active ? "#FFFFFF" : "var(--primary)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Icon size={17} />
              </span>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 13.5, color: "var(--heading)" }}>{label}</strong>
                <span style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{desc}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <section className="ps-card" style={{ padding: 14 }}>
        <form onSubmit={handleViewReport} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Academic Year</span>
            <Select value={yearId} onChange={(e) => setYearId(e.target.value)}>
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>{y.name}{y.isArchived ? " (Archived)" : y.isActive ? " (Active)" : ""}</option>
              ))}
            </Select>
          </label>

          {reportType === "DAILY" ? (
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Date</span>
              <Input type="date" value={singleDate} onChange={(e) => setSingleDate(e.target.value)} />
            </label>
          ) : (
            <>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>From Date</span>
                <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>To Date</span>
                <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
              </label>
            </>
          )}

          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Class</span>
            <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter(""); setStudentFilter(""); }}>
              <option value="">All Classes</option>
              {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </Select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Section</span>
            <Select value={sectionFilter} onChange={(e) => { setSectionFilter(e.target.value); setStudentFilter(""); }} disabled={!classFilter}>
              <option value="">All Sections</option>
              {availableSections.map((s) => <option key={s} value={s}>Sec {s}</option>)}
            </Select>
          </label>

          {(reportType === "STUDENT" || reportType === "SUBJECT_PERIOD" || reportType === "LEAVE") && (
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Student{reportType === "STUDENT" ? " *" : ""}</span>
              <Select value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)}>
                <option value="">{reportType === "STUDENT" ? "Select Student" : "All Students"}</option>
                {studentOptions.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.admissionNo})</option>
                ))}
              </Select>
            </label>
          )}

          {reportType === "SUBJECT_PERIOD" && (
            <>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Subject</span>
                <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
                  <option value="">All Subjects</option>
                  {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                </Select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Period</span>
                <Select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value)}>
                  <option value="">All Periods</option>
                  {periods.map((p) => <option key={p.periodId} value={p.periodId}>{p.label}</option>)}
                </Select>
              </label>
            </>
          )}

          {(reportType === "DAILY" || reportType === "ABSENTEE" || reportType === "LEAVE") && (
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Status</span>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                {reportType === "DAILY" && (
                  <>
                    <option value={ATTENDANCE_STATUS.PRESENT}>Present</option>
                    <option value={ATTENDANCE_STATUS.ABSENT}>Absent</option>
                    <option value={ATTENDANCE_STATUS.LEAVE}>On Leave</option>
                    <option value={ATTENDANCE_STATUS.LATE}>Late</option>
                  </>
                )}
                {reportType === "ABSENTEE" && (
                  <>
                    <option value="PENDING">Pending</option>
                    <option value="SENT">Sent</option>
                    <option value="FAILED">Failed</option>
                  </>
                )}
                {reportType === "LEAVE" && (
                  <>
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </>
                )}
              </Select>
            </label>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            <Button type="submit" variant="primary" icon={<Search size={14} />}>View Report</Button>
            <Button type="button" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => resetAllFilters(true)}>Reset</Button>
          </div>
        </form>
      </section>

      {/* Summary strip when loaded */}
      {hasLoaded && reportData.summary.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 10 }}>
          {reportData.summary.map((s) => (
            <div key={s.label} className="ps-card" style={{ padding: "12px 16px" }}>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 500 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--heading)", marginTop: 2 }}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Results Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {!hasLoaded ? (
          <div style={{ padding: "48px 20px", textAlign: "center", color: "var(--text-secondary)" }}>
            Select filters above and click <strong>View Report</strong> to load records.
          </div>
        ) : (
          <>
            <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", background: "var(--surface-secondary)" }}>
              <strong style={{ fontSize: 14, color: "var(--heading)" }}>{reportData.rows.length} record{reportData.rows.length === 1 ? "" : "s"} found</strong>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search table..." style={{ maxWidth: 220 }} />
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    {reportData.columns.map((c) => (
                      <th key={c.key} style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr>
                      <td colSpan={reportData.columns.length} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                        No records found for the selected filters.
                      </td>
                    </tr>
                  ) : (
                    pageRows.map((row) => (
                      <tr key={row.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        {reportData.columns.map((c) => (
                          <td key={c.key} style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>
                            {c.isStatus ? (
                              <StatusBadge tone={statusTone(row[c.key])}>{statusLabel(row[c.key])}</StatusBadge>
                            ) : (
                              row[c.key] ?? "—"
                            )}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {reportData.rows.length > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-secondary)" }}>
                <span>Page {safePage} of {totalPages}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <Button size="sm" variant="secondary" disabled={safePage <= 1} icon={<ChevronLeft size={13} />} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
                  <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>Next <ChevronRight size={13} /></span>
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
