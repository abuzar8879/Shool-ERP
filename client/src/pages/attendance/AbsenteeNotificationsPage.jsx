import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  getEnrolledStudents,
  subscribeStudentStore,
} from "../../data/studentDirectoryStore.js";
import {
  ATTENDANCE_STATUS,
  getAllDailyAttendanceSessions,
  subscribeAttendanceStore,
} from "../../data/studentAttendanceStore.js";
import {
  buildAbsenteeMessage,
  getLatestNotification,
  getNotificationHistory,
  hasValidMobile,
  maskMobile,
  retryFailedNotification,
  sendSimulatedNotifications,
  subscribeNotificationStore,
} from "../../data/attendanceNotificationStore.js";

const PAGE_SIZE = 8;

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AbsenteeNotificationsPage({ activeSchool, activeBranch, activeYear }) {
  const [stuTick, setStuTick] = useState(0);
  const [attTick, setAttTick] = useState(0);
  const [notifTick, setNotifTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStuTick((t) => t + 1)), []);
  useEffect(() => subscribeAttendanceStore(() => setAttTick((t) => t + 1)), []);
  useEffect(() => subscribeNotificationStore(() => setNotifTick((t) => t + 1)), []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool, activeBranch, activeYear]
  );

  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";

  const students = useMemo(() => getEnrolledStudents(), [stuTick]);
  const studentMap = useMemo(() => new Map(students.map((s) => [String(s.id), s])), [students]);

  const [tab, setTab] = useState("ABSENT"); // ABSENT | HISTORY
  const [dateFilter, setDateFilter] = useState(getTodayIso);
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState("");

  // History tab filters & modal
  const [histFrom, setHistFrom] = useState("");
  const [histTo, setHistTo] = useState("");
  const [histClass, setHistClass] = useState("");
  const [histSection, setHistSection] = useState("");
  const [histStatus, setHistStatus] = useState("ALL");
  const [histSearch, setHistSearch] = useState("");
  const [viewMsgRecord, setViewMsgRecord] = useState(null);

  // Pull ONLY saved Daily Attendance sessions matching scope & selected date
  const sessionsForDate = useMemo(() => {
    const all = getAllDailyAttendanceSessions();
    return all.filter(
      (s) =>
        s.date === dateFilter &&
        s.branchId === scope.branchId &&
        s.academicYearId === scope.academicYearId
    );
  }, [attTick, dateFilter, scope.branchId, scope.academicYearId]);

  const absentRows = useMemo(() => {
    const rows = [];
    const seen = new Set();
    sessionsForDate.forEach((session) => {
      Object.values(session.records || {}).forEach((rec) => {
        if (rec.status !== ATTENDANCE_STATUS.ABSENT) return;
        const stuId = String(rec.studentId);
        if (seen.has(stuId)) return;
        seen.add(stuId);
        const stu = studentMap.get(stuId);
        if (!stu) return;

        const latest = getLatestNotification(scope, stuId, dateFilter);
        const validPhone = hasValidMobile(stu.mobile);
        let notifStatus = "PENDING";
        if (latest?.status === "SENT") notifStatus = "SENT";
        else if (latest?.status === "FAILED") notifStatus = "FAILED";
        else if (!validPhone) notifStatus = "MISSING_CONTACT";

        const message = buildAbsenteeMessage({
          studentName: stu.name,
          className: stu.className,
          section: stu.section,
          date: dateFilter,
          schoolName,
        });

        rows.push({
          studentId: stuId,
          studentName: stu.name,
          admissionNo: stu.admissionNo,
          photoUrl: stu.photoUrl,
          initials: stu.initials,
          avatarBg: stu.avatarBg,
          avatarColor: stu.avatarColor,
          className: stu.className,
          section: stu.section,
          parentName: stu.parentName || "Parent / Guardian",
          mobile: stu.mobile || "",
          maskedMobile: maskMobile(stu.mobile),
          notifStatus,
          eligible: notifStatus === "PENDING" || notifStatus === "FAILED",
          message,
        });
      });
    });
    return rows;
  }, [sessionsForDate, studentMap, scope, dateFilter, schoolName, notifTick]);

  // Clear selections if attendance changes and removes a student from eligible list
  useEffect(() => {
    setSelectedIds((prev) => prev.filter((id) => absentRows.some((r) => r.studentId === id && r.eligible)));
  }, [absentRows]);

  const classOptions = useMemo(() => {
    const set = new Set(absentRows.map((r) => r.className).filter(Boolean));
    students.forEach((s) => s.className && set.add(s.className));
    return Array.from(set);
  }, [absentRows, students]);

  const sectionOptions = useMemo(() => {
    const list = classFilter ? students.filter((s) => s.className === classFilter) : students;
    return Array.from(new Set(list.map((s) => s.section).filter(Boolean))).sort();
  }, [students, classFilter]);

  const filteredAbsent = useMemo(() => {
    const q = search.trim().toLowerCase();
    return absentRows.filter((r) => {
      if (classFilter && r.className !== classFilter) return false;
      if (sectionFilter && r.section !== sectionFilter) return false;
      if (statusFilter !== "ALL" && r.notifStatus !== statusFilter) return false;
      if (q && !r.studentName.toLowerCase().includes(q) && !r.admissionNo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [absentRows, classFilter, sectionFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredAbsent.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredAbsent.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [dateFilter, classFilter, sectionFilter, statusFilter, search]);

  const summary = useMemo(() => {
    const total = absentRows.length;
    const pending = absentRows.filter((r) => r.notifStatus === "PENDING").length;
    const sent = absentRows.filter((r) => r.notifStatus === "SENT").length;
    return { total, pending, sent, selected: selectedIds.length };
  }, [absentRows, selectedIds]);

  const selectedRows = useMemo(
    () => absentRows.filter((r) => selectedIds.includes(r.studentId)),
    [absentRows, selectedIds]
  );

  const safePreviewIdx = selectedRows.length > 0 ? Math.min(previewIndex, selectedRows.length - 1) : 0;
  const previewRow = selectedRows[safePreviewIdx] || null;

  const eligibleFiltered = filteredAbsent.filter((r) => r.eligible);
  const allEligibleSelected =
    eligibleFiltered.length > 0 && eligibleFiltered.every((r) => selectedIds.includes(r.studentId));

  function toggleSelectAll() {
    if (allEligibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !eligibleFiltered.some((r) => r.studentId === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...eligibleFiltered.map((r) => r.studentId)])));
    }
  }

  function toggleSelect(studentId) {
    setSelectedIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  }

  function handleConfirmSend() {
    const items = selectedRows.map((r) => ({
      studentId: r.studentId,
      studentName: r.studentName,
      admissionNo: r.admissionNo,
      className: r.className,
      section: r.section,
      parentName: r.parentName,
      mobile: r.mobile,
      attendanceDate: dateFilter,
      message: r.message,
    }));
    const { sentCount, skippedCount } = sendSimulatedNotifications({
      scope,
      items,
      sentBy: "School Admin",
    });
    setConfirmOpen(false);
    setSelectedIds([]);
    setPreviewIndex(0);
    setToast(
      `Simulated sending complete: ${sentCount} notification${sentCount === 1 ? "" : "s"} marked Sent${
        skippedCount ? ` (${skippedCount} skipped as already sent)` : ""
      }.`
    );
  }

  // Notification History
  const historyRecords = useMemo(() => getNotificationHistory(scope), [scope, notifTick]);
  const filteredHistory = useMemo(() => {
    const q = histSearch.trim().toLowerCase();
    return historyRecords.filter((r) => {
      if (histFrom && r.attendanceDate < histFrom) return false;
      if (histTo && r.attendanceDate > histTo) return false;
      if (histClass && r.className !== histClass) return false;
      if (histSection && r.section !== histSection) return false;
      if (histStatus !== "ALL" && r.status !== histStatus) return false;
      if (q && !r.studentName.toLowerCase().includes(q) && !(r.admissionNo || "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [historyRecords, histFrom, histTo, histClass, histSection, histStatus, histSearch]);

  function handleRetry(record) {
    const sessions = getAllDailyAttendanceSessions();
    const stillAbsent = sessions.some(
      (s) =>
        s.date === record.attendanceDate &&
        s.branchId === record.branchId &&
        s.academicYearId === record.academicYearId &&
        s.records?.[record.studentId]?.status === ATTENDANCE_STATUS.ABSENT
    );
    try {
      retryFailedNotification(record.id, { isStillAbsent: stillAbsent });
      setToast(`Retried notification for ${record.studentName}. Status updated to Sent.`);
    } catch (err) {
      setToast(err.message);
    }
  }

  const badgeMeta = (status) => {
    if (status === "SENT") return { tone: "success", label: "Sent" };
    if (status === "FAILED") return { tone: "red", label: "Failed" };
    if (status === "MISSING_CONTACT") return { tone: "neutral", label: "Missing Contact" };
    return { tone: "amber", label: "Pending" };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Heading */}
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Absentee Notifications
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {branchName} · Academic Year {yearName}
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {[
          { label: "Absent Students", value: summary.total, bg: "#FEE2E2", color: "#DC2626", Icon: UserX, onClick: () => { setTab("ABSENT"); setStatusFilter("ALL"); } },
          { label: "Pending", value: summary.pending, bg: "var(--warning-bg)", color: "var(--warning)", Icon: Clock, onClick: () => { setTab("ABSENT"); setStatusFilter("PENDING"); } },
          { label: "Sent", value: summary.sent, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2, onClick: () => { setTab("ABSENT"); setStatusFilter("SENT"); } },
          { label: "Selected", value: summary.selected, bg: "var(--primary-soft)", color: "var(--primary)", Icon: UserCheck, onClick: () => setTab("ABSENT") },
        ].map(({ label, value, bg, color, Icon, onClick }) => (
          <button
            key={label}
            type="button"
            className="ps-kpi-card clickable"
            onClick={onClick}
            style={{ cursor: "pointer", padding: "16px 18px", alignItems: "center" }}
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

      {/* Internal Tabs */}
      <div style={{ display: "inline-flex", gap: 6, background: "#E2E8F0", padding: 4, borderRadius: 10, width: "fit-content" }}>
        {[
          { id: "ABSENT", label: "Absent Students" },
          { id: "HISTORY", label: "Notification History" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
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

      {tab === "ABSENT" ? (
        <>
          {/* Filters */}
          <section className="ps-card" style={{ padding: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, alignItems: "center" }}>
              <Input type="date" aria-label="Attendance date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
              <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter(""); }}>
                <option value="">All Classes</option>
                {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} disabled={!classFilter}>
                <option value="">All Sections</option>
                {sectionOptions.map((s) => <option key={s} value={s}>Sec {s}</option>)}
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="SENT">Sent</option>
                <option value="FAILED">Failed</option>
                <option value="MISSING_CONTACT">Missing Contact</option>
              </Select>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or adm no..." style={{ paddingLeft: 30 }} />
              </div>
              <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => { setDateFilter(getTodayIso()); setClassFilter(""); setSectionFilter(""); setStatusFilter("ALL"); setSearch(""); }}>
                Reset Filters
              </Button>
            </div>
          </section>

          {/* Left Table + Right Message Preview Split */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14, alignItems: "start" }}>
            <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", background: "var(--surface-secondary)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                <strong style={{ color: "var(--heading)" }}>Absent List ({filteredAbsent.length})</strong>
                {selectedIds.length > 0 && (
                  <button type="button" onClick={() => setSelectedIds([])} style={{ border: 0, background: "transparent", color: "var(--primary)", fontWeight: 600, fontSize: 12.5, cursor: "pointer" }}>
                    Clear selection ({selectedIds.length})
                  </button>
                )}
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                  <thead>
                    <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                      <th style={{ width: 42, textAlign: "center", padding: "10px 6px" }}>
                        <input
                          type="checkbox"
                          aria-label="Select all eligible"
                          checked={allEligibleSelected}
                          disabled={eligibleFiltered.length === 0}
                          onChange={toggleSelectAll}
                          style={{ width: 15, height: 15, accentColor: "var(--primary)" }}
                        />
                      </th>
                      <th style={{ textAlign: "left", padding: "10px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Student Name</th>
                      <th style={{ textAlign: "left", padding: "10px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Class &amp; Sec</th>
                      <th style={{ textAlign: "left", padding: "10px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Parent &amp; Mobile</th>
                      <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessionsForDate.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                          No attendance recorded for the selected date. Save Daily Attendance first.
                        </td>
                      </tr>
                    ) : absentRows.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                          No absent students found for {dateFilter}.
                        </td>
                      </tr>
                    ) : filteredAbsent.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                          No absent students match the current filters.
                        </td>
                      </tr>
                    ) : (
                      pageRows.map((row) => {
                        const checked = selectedIds.includes(row.studentId);
                        const meta = badgeMeta(row.notifStatus);
                        return (
                          <tr key={row.studentId} style={{ borderBottom: "1px solid var(--border)", background: checked ? "var(--primary-soft)" : "transparent" }}>
                            <td style={{ textAlign: "center", padding: "10px 6px" }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!row.eligible}
                                onChange={() => toggleSelect(row.studentId)}
                                style={{ width: 15, height: 15, accentColor: "var(--primary)", cursor: row.eligible ? "pointer" : "not-allowed" }}
                              />
                            </td>
                            <td style={{ padding: "10px 10px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                {row.photoUrl ? (
                                  <img src={row.photoUrl} alt={row.studentName} style={{ width: 30, height: 30, borderRadius: "9999px", objectFit: "cover" }} />
                                ) : (
                                  <span style={{ width: 30, height: 30, borderRadius: "9999px", background: row.avatarBg, color: row.avatarColor, display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                                    {row.initials}
                                  </span>
                                )}
                                <div>
                                  <strong style={{ display: "block", color: "var(--heading)" }}>{row.studentName}</strong>
                                  <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>{row.admissionNo}</span>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: "10px 10px" }}>{row.className} - {row.section}</td>
                            <td style={{ padding: "10px 10px" }}>
                              <div style={{ fontSize: 12.5, color: "var(--heading)" }}>{row.parentName}</div>
                              <div style={{ fontSize: 11.5, color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{row.maskedMobile}</div>
                            </td>
                            <td style={{ padding: "10px 12px" }}>
                              <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {filteredAbsent.length > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-secondary)" }}>
                  <span>{filteredAbsent.length} record{filteredAbsent.length === 1 ? "" : "s"}</span>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <Button size="sm" variant="secondary" disabled={safePage <= 1} icon={<ChevronLeft size={13} />} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
                    <span>{safePage}/{totalPages}</span>
                    <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
                  </div>
                </div>
              )}
            </section>

            {/* Message Preview Panel */}
            <section className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Bell size={18} style={{ color: "var(--primary)" }} />
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Message Preview</h2>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#DBEAFE", color: "#1D4ED8" }}>
                  Demo
                </span>
              </div>

              <div style={{ fontSize: 12.5, color: "#1D4ED8", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: "7px 10px" }}>
                Demo only. No messages will be sent.
              </div>

              {previewRow ? (
                <>
                  <div style={{ display: "grid", gap: 4, fontSize: 13 }}>
                    <div>Parent: <strong style={{ color: "var(--heading)" }}>{previewRow.parentName}</strong> ({previewRow.maskedMobile})</div>
                    <div>Student: <strong style={{ color: "var(--heading)" }}>{previewRow.studentName}</strong> · {previewRow.className} - {previewRow.section}</div>
                  </div>

                  <pre
                    style={{
                      margin: 0,
                      padding: 14,
                      borderRadius: 10,
                      background: "#F8FAFC",
                      border: "1px solid var(--border)",
                      fontFamily: "Inter, Arial, sans-serif",
                      fontSize: 13.5,
                      lineHeight: 1.55,
                      whiteSpace: "pre-wrap",
                      color: "var(--text-primary)",
                    }}
                  >
                    {previewRow.message}
                  </pre>

                  {selectedRows.length > 1 && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Button size="sm" variant="secondary" icon={<ChevronLeft size={13} />} onClick={() => setPreviewIndex((i) => (i - 1 + selectedRows.length) % selectedRows.length)}>Previous</Button>
                      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{safePreviewIdx + 1} of {selectedRows.length}</span>
                      <Button size="sm" variant="secondary" onClick={() => setPreviewIndex((i) => (i + 1) % selectedRows.length)}>Next</Button>
                    </div>
                  )}
                </>
              ) : (
                <div style={{ padding: "32px 12px", textAlign: "center", color: "var(--text-secondary)", fontSize: 13.5, background: "#F8FAFC", borderRadius: 10, border: "1px dashed #CBD5E1" }}>
                  {absentRows.length > 0 && summary.pending === 0
                    ? "All eligible parents have been notified."
                    : "Select students to preview messages."}
                </div>
              )}

              <Button
                variant="primary"
                icon={<Send size={15} />}
                disabled={selectedRows.length === 0}
                onClick={() => setConfirmOpen(true)}
                style={{ width: "100%" }}
              >
                Simulate Send ({selectedRows.length})
              </Button>
            </section>
          </div>
        </>
      ) : (
        /* Notification History Tab */
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: 12, borderBottom: "1px solid var(--border)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8, alignItems: "center" }}>
            <Input type="date" aria-label="From date" value={histFrom} onChange={(e) => setHistFrom(e.target.value)} />
            <Input type="date" aria-label="To date" value={histTo} onChange={(e) => setHistTo(e.target.value)} />
            <Select value={histClass} onChange={(e) => { setHistClass(e.target.value); setHistSection(""); }}>
              <option value="">All Classes</option>
              {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={histSection} onChange={(e) => setHistSection(e.target.value)} disabled={!histClass}>
              <option value="">All Sections</option>
              {Array.from(new Set(students.filter((s) => !histClass || s.className === histClass).map((s) => s.section).filter(Boolean))).sort().map((s) => <option key={s} value={s}>Sec {s}</option>)}
            </Select>
            <Select value={histStatus} onChange={(e) => setHistStatus(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="SENT">Sent</option>
              <option value="FAILED">Failed</option>
            </Select>
            <Input value={histSearch} onChange={(e) => setHistSearch(e.target.value)} placeholder="Search student..." />
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Student Name</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Class &amp; Sec</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Parent Name</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Mobile</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Attendance Date</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Sent At</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Status</th>
                  <th style={{ textAlign: "right", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                      No notification history available.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((rec) => (
                    <tr key={rec.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 16px", fontWeight: 600, color: "var(--heading)" }}>{rec.studentName}</td>
                      <td style={{ padding: "10px 12px" }}>{rec.className} - {rec.section}</td>
                      <td style={{ padding: "10px 12px" }}>{rec.parentName}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{maskMobile(rec.mobile)}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{rec.attendanceDate}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)", fontSize: 12.5 }}>
                        {new Date(rec.sentAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <StatusBadge tone={rec.status === "SENT" ? "success" : "red"}>
                          {rec.status === "SENT" ? "Sent" : "Failed"}
                        </StatusBadge>
                      </td>
                      <td style={{ padding: "10px 16px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setViewMsgRecord(rec)}>
                            View Message
                          </Button>
                          {rec.status === "FAILED" && (
                            <Button size="sm" variant="primary" icon={<RefreshCw size={13} />} onClick={() => handleRetry(rec)}>
                              Retry
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Confirm Simulate Send Modal */}
      {confirmOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmOpen(false); }}>
          <div className="ps-modal" style={{ maxWidth: 440, width: "92vw", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>Confirm Simulated Send</h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setConfirmOpen(false)} />
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Simulate sending absentee notifications for <strong>{selectedRows.length}</strong> selected student{selectedRows.length === 1 ? "" : "s"}? No actual SMS, WhatsApp, or email messages will be sent.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" icon={<Send size={14} />} onClick={handleConfirmSend}>Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {/* View Full Message Modal */}
      {viewMsgRecord && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewMsgRecord(null); }}>
          <div className="ps-modal" style={{ maxWidth: 480, width: "92vw", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>Sent Notification</h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setViewMsgRecord(null)} />
            </div>
            <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
              {viewMsgRecord.studentName} ({viewMsgRecord.className}-{viewMsgRecord.section}) · {viewMsgRecord.parentName} ({maskMobile(viewMsgRecord.mobile)})
            </div>
            <pre style={{ margin: 0, padding: 14, borderRadius: 10, background: "#F8FAFC", border: "1px solid var(--border)", fontFamily: "Inter, Arial, sans-serif", fontSize: 13.5, lineHeight: 1.55, whiteSpace: "pre-wrap" }}>
              {viewMsgRecord.message}
            </pre>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="primary" onClick={() => setViewMsgRecord(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
