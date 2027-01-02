import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Undo2,
  XCircle,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  SideDrawer,
  StatusBadge,
  Textarea,
  ToastNotification,
  useDialog,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES } from "../../data/mockDemoData.js";
import { ATTENDANCE_STATUS, subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import { getTeacherDailyHistory, getTeacherPeriodHistory } from "../../data/teacherAttendanceHistoryService.js";
import {
  CORRECTION_REASONS,
  getTeacherCorrectionRequests,
  submitCorrectionRequest,
  subscribeCorrectionStore,
  withdrawCorrectionRequest,
} from "../../data/attendanceCorrectionStore.js";
import { subscribeClassTeacherStore } from "../../data/classTeacherStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";

const STATUS_LABELS = {
  [ATTENDANCE_STATUS.PRESENT]: "Present",
  [ATTENDANCE_STATUS.ABSENT]: "Absent",
  [ATTENDANCE_STATUS.LATE]: "Late",
  [ATTENDANCE_STATUS.LEAVE]: "On Leave",
};

function attendanceTone(status) {
  const s = String(status || "").toUpperCase();
  if (s === "PRESENT") return "success";
  if (s === "ABSENT") return "red";
  if (s === "LATE") return "amber";
  if (s === "LEAVE" || s === "ON LEAVE") return "purple";
  return "neutral";
}

function approvalTone(status) {
  if (status === "Approved") return "success";
  if (status === "Rejected") return "red";
  if (status === "Pending") return "amber";
  return "neutral";
}

function formatDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

export default function TeacherCorrectionRequestsPage({ teacher, accessContext = null }) {
  const location = useLocation();
  const dialog = useDialog();
  const [storeVersion, setStoreVersion] = useState(0);

  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeCorrectionStore(bump),
      subscribeAttendanceStore(bump),
      subscribeClassTeacherStore(bump),
    ];
    return () => unsubs.forEach((fn) => fn && fn());
  }, []);

  const [yearFilter, setYearFilter] = useState(
    accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId
  );
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | Pending | Approved | Rejected | Withdrawn
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  // Drawers
  const [newOpen, setNewOpen] = useState(false);
  const [detailsRecId, setDetailsRecId] = useState(null);
  const [toast, setToast] = useState("");

  // New / Resubmit form state
  const [formType, setFormType] = useState("PERIOD"); // DAILY | PERIOD
  const [formSessionId, setFormSessionId] = useState("");
  const [formStudentId, setFormStudentId] = useState("");
  const [formRequestedStatus, setFormRequestedStatus] = useState(ATTENDANCE_STATUS.PRESENT);
  const [formReason, setFormReason] = useState(CORRECTION_REASONS[0]);
  const [formExplanation, setFormExplanation] = useState("");
  const [formPreviousId, setFormPreviousId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const scope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: yearFilter || DEFAULT_TEACHER_SCOPE.academicYearId,
    }),
    [accessContext?.schoolId, accessContext?.branchId, teacher?.schoolId, teacher?.branchId, yearFilter]
  );

  const context = useMemo(() => {
    void storeVersion;
    const tid = teacher?.teacherId || accessContext?.teacherId || "";
    if (!tid) return null;
    return getTeacherAccessContext(tid, scope);
  }, [teacher?.teacherId, accessContext?.teacherId, scope, storeVersion]);

  const authorizedYears = useMemo(() => {
    const activeId = accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId;
    const yearObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === activeId);
    return yearObj
      ? [{ value: yearObj.id, label: `${yearObj.name}${yearObj.isActive ? " · Active" : ""}` }]
      : [{ value: activeId, label: activeId }];
  }, [accessContext?.academicYearId, teacher?.academicYearId]);

  const yearName = useMemo(
    () => MOCK_ACADEMIC_YEARS.find((y) => y.id === scope.academicYearId)?.name || scope.academicYearId,
    [scope.academicYearId]
  );
  const branchName = useMemo(
    () => MOCK_BRANCHES.find((b) => b.id === scope.branchId)?.name || scope.branchId,
    [scope.branchId]
  );

  const hasDailyAccess = (context?.classTeacherResponsibilities || []).length > 0;

  // All requests owned by this teacher (unfiltered by tab for tab counts & KPIs)
  const allRequests = useMemo(() => {
    void storeVersion;
    return getTeacherCorrectionRequests(context);
  }, [context, storeVersion]);

  const kpis = useMemo(() => ({
    total: allRequests.length,
    pending: allRequests.filter((r) => r.status === "Pending").length,
    approved: allRequests.filter((r) => r.status === "Approved").length,
    rejected: allRequests.filter((r) => r.status === "Rejected").length,
    withdrawn: allRequests.filter((r) => r.status === "Withdrawn").length,
  }), [allRequests]);

  const filteredRequests = useMemo(() => {
    void storeVersion;
    return getTeacherCorrectionRequests(context, {
      status: activeTab,
      search,
      attendanceType: typeFilter,
      className: classFilter,
      sectionName: sectionFilter,
      subjectId: subjectFilter,
      dateFrom,
      dateTo,
    });
  }, [context, activeTab, search, typeFilter, classFilter, sectionFilter, subjectFilter, dateFrom, dateTo, storeVersion]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRequests = filteredRequests.slice((safePage - 1) * pageSize, safePage * pageSize);

  // Authorized recorded sessions available for correction requests
  const dailySessions = useMemo(() => {
    void storeVersion;
    return getTeacherDailyHistory(context);
  }, [context, storeVersion]);

  const periodSessions = useMemo(() => {
    void storeVersion;
    return getTeacherPeriodHistory(context);
  }, [context, storeVersion]);

  const availableSessions = formType === "DAILY" ? dailySessions : periodSessions;
  const selectedSession = useMemo(
    () => availableSessions.find((s) => s.id === formSessionId) || null,
    [availableSessions, formSessionId]
  );

  const sessionStudents = selectedSession?.rows || [];
  const selectedStudent = useMemo(
    () => sessionStudents.find((r) => r.studentId === formStudentId) || null,
    [sessionStudents, formStudentId]
  );

  // Handle incoming ?type=&date=&class=&section=&period= from Attendance History
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reqType = params.get("type");
    if (!reqType) return;
    const isDaily = reqType.toUpperCase() === "DAILY" && hasDailyAccess;
    const nextType = isDaily ? "DAILY" : "PERIOD";
    setFormType(nextType);
    const pool = isDaily ? dailySessions : periodSessions;
    const reqDate = params.get("date");
    const reqClass = params.get("class");
    const reqSec = params.get("section");
    const reqPeriod = params.get("period");
    const match = pool.find(
      (s) =>
        s.date === reqDate &&
        s.className === reqClass &&
        s.sectionName === reqSec &&
        (!reqPeriod || s.periodId === reqPeriod)
    );
    if (match) {
      setFormSessionId(match.id);
      setNewOpen(true);
    }
  }, [location.search, hasDailyAccess, dailySessions, periodSessions]);

  const detailsRecord = useMemo(
    () => allRequests.find((r) => r.id === detailsRecId) || null,
    [allRequests, detailsRecId]
  );

  const classOptions = useMemo(() => {
    const names = [...new Set([...allRequests.map((r) => r.className), ...(context?.allocations || []).map((a) => a.className)])];
    return [{ value: "ALL", label: "All Classes" }, ...names.sort().map((c) => ({ value: c, label: c }))];
  }, [allRequests, context]);

  const sectionOptions = useMemo(() => {
    const names = [...new Set((context?.allocations || []).filter((a) => classFilter === "ALL" || a.className === classFilter).map((a) => a.sectionName))];
    return [{ value: "ALL", label: "All Sections" }, ...names.sort().map((s) => ({ value: s, label: `Section ${s}` }))];
  }, [context, classFilter]);

  const subjectOptions = useMemo(() => {
    const map = new Map();
    (context?.allocations || []).forEach((a) => map.set(a.subjectId, getSubjectById(a.subjectId)?.name || a.subjectId));
    return [{ value: "ALL", label: "All Subjects" }, ...[...map.entries()].map(([value, label]) => ({ value, label }))];
  }, [context]);

  function openNewDrawer() {
    setFormPreviousId("");
    setFormType(hasDailyAccess ? "DAILY" : "PERIOD");
    setFormSessionId("");
    setFormStudentId("");
    setFormRequestedStatus(ATTENDANCE_STATUS.PRESENT);
    setFormReason(CORRECTION_REASONS[0]);
    setFormExplanation("");
    setNewOpen(true);
  }

  function handleResubmit(rec) {
    const isDaily = rec.attendanceType === "DAILY";
    const pool = isDaily ? dailySessions : periodSessions;
    const match = pool.find(
      (s) =>
        s.date === rec.attendanceDate &&
        s.className === rec.className &&
        s.sectionName === rec.sectionName &&
        (!rec.periodId || s.periodId === rec.periodId)
    );
    setFormType(rec.attendanceType);
    setFormSessionId(match?.id || "");
    setFormStudentId(rec.studentId);
    setFormRequestedStatus(rec.requestedStatus);
    setFormReason(rec.reason || CORRECTION_REASONS[0]);
    setFormExplanation(rec.explanation || "");
    setFormPreviousId(rec.id);
    setNewOpen(true);
  }

  async function handleWithdraw(rec) {
    const ok = await dialog.confirm({
      title: "Withdraw Correction Request",
      message: "Are you sure you want to withdraw this correction request?",
      confirmLabel: "Withdraw",
      tone: "danger",
    });
    if (!ok) return;
    try {
      withdrawCorrectionRequest(rec.id, context);
      setToast(`Correction request ${rec.referenceNo} withdrawn.`);
    } catch (err) {
      setToast(err.message);
    }
  }

  function handleSubmit() {
    if (submitting || !selectedSession || !selectedStudent) {
      setToast("Select a recorded attendance session and student.");
      return;
    }
    setSubmitting(true);
    try {
      const created = submitCorrectionRequest({
        context,
        attendanceType: formType,
        attendanceDate: selectedSession.date,
        className: selectedSession.className,
        sectionName: selectedSession.sectionName,
        periodId: selectedSession.periodId || "",
        subjectId: selectedSession.subjectId || "",
        subjectName: selectedSession.subjectName || "",
        studentId: selectedStudent.studentId,
        studentName: selectedStudent.name,
        admissionNo: selectedStudent.admissionNo,
        rollNo: selectedStudent.rollNo,
        requestedStatus: formRequestedStatus,
        reason: formReason,
        explanation: formExplanation,
        previousRequestId: formPreviousId,
      });
      setToast(`Correction request ${created.referenceNo} submitted for approval.`);
      setNewOpen(false);
    } catch (err) {
      setToast(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (!context?.operationalAllowed) {
    return (
      <div className="tcr-page">
        <div className="tcr-denied-card" role="alert">
          <div className="tcr-denied-icon"><ShieldAlert size={22} /></div>
          <div>
            <h1>Correction Requests unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="tcr-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div className="tcr-header">
        <div>
          <h1>Correction Requests</h1>
          <p>Request and track corrections to previously submitted student attendance.</p>
        </div>
        <Button icon={<Plus size={15} />} onClick={openNewDrawer}>
          New Correction Request
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="tcr-kpi-grid">
        {[
          { key: "ALL", label: "Total Requests", value: kpis.total, icon: FileEdit, bg: "#EFF6FF", color: "#1D4ED8" },
          { key: "Pending", label: "Pending Requests", value: kpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C" },
          { key: "Approved", label: "Approved Requests", value: kpis.approved, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857" },
          { key: "Rejected", label: "Rejected Requests", value: kpis.rejected, icon: XCircle, bg: "#FEE2E2", color: "#B91C1C" },
        ].map(({ key, label, value, icon: Icon, bg, color }) => (
          <div
            key={key}
            className={`tcr-kpi-card ${activeTab === key && key !== "ALL" ? "active" : ""}`}
            onClick={() => { setActiveTab(key); setPage(1); }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveTab(key); setPage(1); } }}
          >
            <div>
              <div className="tcr-kpi-label">{label}</div>
              <div className="tcr-kpi-value">{value}</div>
            </div>
            <div className="tcr-kpi-icon" style={{ background: bg, color }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {/* Underline Tabs */}
      <div className="tcr-tabs" role="tablist">
        {[
          { id: "ALL", label: "All Requests", count: kpis.total },
          { id: "Pending", label: "Pending", count: kpis.pending },
          { id: "Approved", label: "Approved", count: kpis.approved },
          { id: "Rejected", label: "Rejected", count: kpis.rejected },
          { id: "Withdrawn", label: "Withdrawn", count: kpis.withdrawn },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => { setActiveTab(tab.id); setPage(1); }}
          >
            {tab.label} <span className="tcr-tab-count">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="tcr-filter-card">
        <div className="tcr-filter-grid">
          <div>
            <label>Search Request ID or Student</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="ACR-..., name, adm or roll..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div>
            <label>Academic Year</label>
            <SearchableSelect ariaLabel="Academic Year" options={authorizedYears} value={yearFilter} onChange={(v) => setYearFilter(v || authorizedYears[0]?.value || "")} />
          </div>
          <div>
            <label>Attendance Type</label>
            <SearchableSelect
              ariaLabel="Attendance Type"
              options={[
                { value: "ALL", label: "All Types" },
                ...(hasDailyAccess ? [{ value: "DAILY", label: "Daily Attendance" }] : []),
                { value: "PERIOD", label: "Period-wise Attendance" },
              ]}
              value={typeFilter}
              onChange={(v) => { setTypeFilter(v || "ALL"); setPage(1); }}
            />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect ariaLabel="Class" options={classOptions} value={classFilter} onChange={(v) => { setClassFilter(v || "ALL"); setSectionFilter("ALL"); setPage(1); }} />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect ariaLabel="Section" options={sectionOptions} value={sectionFilter} onChange={(v) => { setSectionFilter(v || "ALL"); setPage(1); }} />
          </div>
          {typeFilter !== "DAILY" && (
            <div>
              <label>Subject</label>
              <SearchableSelect ariaLabel="Subject" options={subjectOptions} value={subjectFilter} onChange={(v) => { setSubjectFilter(v || "ALL"); setPage(1); }} />
            </div>
          )}
          <div>
            <label>Attendance Date From</label>
            <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
          </div>
          <div>
            <label>Attendance Date To</label>
            <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
          </div>
          <Button variant="secondary" style={{ height: 38 }} onClick={() => { setSearch(""); setTypeFilter("ALL"); setClassFilter("ALL"); setSectionFilter("ALL"); setSubjectFilter("ALL"); setDateFrom(""); setDateTo(""); setPage(1); }}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <section className="tcr-card">
        <div className="tcr-card-head">
          <strong>My Correction Requests</strong>
          <span className="tcr-muted">Matching records: {filteredRequests.length}</span>
        </div>
        {filteredRequests.length === 0 ? (
          <div className="tcr-empty">
            No correction requests found. Click <strong>+ New Correction Request</strong> to submit one for a recorded attendance session.
          </div>
        ) : (
          <>
            <div className="tcr-table-wrap">
              <table className="tcr-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Attendance Date</th>
                    <th>Student Name</th>
                    <th>Class &amp; Section</th>
                    <th>Type</th>
                    <th>Subject / Period</th>
                    <th>Original</th>
                    <th>Requested</th>
                    <th>Requested On</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRequests.map((rec) => (
                    <tr key={rec.id}>
                      <td className="tcr-mono"><strong>{rec.referenceNo}</strong></td>
                      <td className="tcr-nowrap">{rec.attendanceDate}</td>
                      <td><strong>{rec.studentName}</strong></td>
                      <td className="tcr-nowrap">{rec.className} - {rec.sectionName}</td>
                      <td>{rec.attendanceType === "DAILY" ? "Daily" : "Period-wise"}</td>
                      <td>{rec.attendanceType === "DAILY" ? "Full Day" : `${rec.subjectName} · ${rec.periodId}`}</td>
                      <td><StatusBadge tone={attendanceTone(rec.originalStatus)}>{STATUS_LABELS[rec.originalStatus] || rec.originalStatus}</StatusBadge></td>
                      <td><StatusBadge tone={attendanceTone(rec.requestedStatus)}>{STATUS_LABELS[rec.requestedStatus] || rec.requestedStatus}</StatusBadge></td>
                      <td className="tcr-nowrap">{formatDateTime(rec.requestedAt)}</td>
                      <td><StatusBadge tone={approvalTone(rec.status)}>{rec.status}</StatusBadge></td>
                      <td style={{ textAlign: "right" }}>
                        <div className="tcr-actions">
                          <button type="button" className="tcr-icon-btn" title="View Details" onClick={() => setDetailsRecId(rec.id)}>
                            <Eye size={14} />
                          </button>
                          {rec.status === "Pending" && (
                            <button type="button" className="tcr-icon-btn tcr-danger-btn" title="Withdraw Request" onClick={() => handleWithdraw(rec)}>
                              <Undo2 size={14} />
                            </button>
                          )}
                          {(rec.status === "Rejected" || rec.status === "Withdrawn") && (
                            <button type="button" className="tcr-icon-btn" title="Resubmit Request" onClick={() => handleResubmit(rec)}>
                              <RotateCcw size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tcr-pagination">
              <Pagination page={safePage} pageSize={pageSize} total={filteredRequests.length} onPageChange={setPage} />
            </div>
          </>
        )}
      </section>

      {/* New / Resubmit Correction Request Drawer */}
      <SideDrawer
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title={formPreviousId ? "Resubmit Correction Request" : "New Correction Request"}
        subtitle={`${branchName} · Academic Year ${yearName}`}
        width={560}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, width: "100%" }}>
            <Button variant="secondary" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button variant="secondary" onClick={openNewDrawer}>Reset</Button>
            <Button onClick={handleSubmit} disabled={submitting || !selectedSession || !selectedStudent || !formExplanation.trim()}>
              Submit Request
            </Button>
          </div>
        }
      >
        <div className="tcr-drawer-body">
          <div className="tcr-drawer-sec">
            <h3>Section A — Attendance Information</h3>
            <div className="tcr-form-grid">
              <div>
                <label>Attendance Type *</label>
                <SearchableSelect
                  ariaLabel="Attendance Type"
                  options={[
                    ...(hasDailyAccess ? [{ value: "DAILY", label: "Daily Attendance" }] : []),
                    { value: "PERIOD", label: "Period-wise Attendance" },
                  ]}
                  value={formType}
                  onChange={(v) => { setFormType(v || "PERIOD"); setFormSessionId(""); setFormStudentId(""); }}
                />
              </div>
              <div>
                <label>Recorded Attendance Session *</label>
                <SearchableSelect
                  ariaLabel="Recorded Session"
                  options={availableSessions.map((s) => ({
                    value: s.id,
                    label: s.type === "Daily"
                      ? `${s.date} · ${s.className}-${s.sectionName} (Daily)`
                      : `${s.date} · ${s.className}-${s.sectionName} · ${s.periodId} · ${s.subjectName}`,
                  }))}
                  value={formSessionId}
                  onChange={(v) => { setFormSessionId(v || ""); setFormStudentId(""); }}
                  placeholder={availableSessions.length ? "Select recorded session..." : "No recorded sessions available"}
                />
              </div>
            </div>
          </div>

          <div className="tcr-drawer-sec">
            <h3>Section B — Student Selection</h3>
            <SearchableSelect
              ariaLabel="Select Student"
              options={sessionStudents.map((r) => ({
                value: r.studentId,
                label: `${r.name} (${r.admissionNo} · Roll ${r.rollNo}) — ${r.status}`,
              }))}
              value={formStudentId}
              onChange={setFormStudentId}
              placeholder={selectedSession ? "Search student..." : "Select a recorded session first"}
            />
          </div>

          <div className="tcr-drawer-sec">
            <h3>Section C — Attendance Correction</h3>
            <div className="tcr-form-grid">
              <div>
                <label>Existing Status</label>
                <div style={{ paddingTop: 6 }}>
                  {selectedStudent ? (
                    <StatusBadge tone={attendanceTone(selectedStudent.status)}>{selectedStudent.status}</StatusBadge>
                  ) : (
                    <span className="tcr-muted">Select a student</span>
                  )}
                </div>
              </div>
              <div>
                <label>Requested Status *</label>
                <SearchableSelect
                  ariaLabel="Requested Status"
                  options={[
                    { value: ATTENDANCE_STATUS.PRESENT, label: "Present" },
                    { value: ATTENDANCE_STATUS.ABSENT, label: "Absent" },
                    { value: ATTENDANCE_STATUS.LATE, label: "Late" },
                    { value: ATTENDANCE_STATUS.LEAVE, label: "On Leave" },
                  ]}
                  value={formRequestedStatus}
                  onChange={(v) => setFormRequestedStatus(v || ATTENDANCE_STATUS.PRESENT)}
                />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label>Correction Reason *</label>
                <SearchableSelect
                  ariaLabel="Correction Reason"
                  options={CORRECTION_REASONS.map((r) => ({ value: r, label: r }))}
                  value={formReason}
                  onChange={(v) => setFormReason(v || CORRECTION_REASONS[0])}
                />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label>Explanation *</label>
                <Textarea
                  rows={3}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  placeholder="Describe why this attendance record should be corrected..."
                />
              </div>
            </div>
          </div>

          {selectedSession && selectedStudent && (
            <div className="tcr-preview">
              <h3>Section D — Correction Preview</h3>
              <div className="tcr-preview-compare">
                <StatusBadge tone={attendanceTone(selectedStudent.status)}>{selectedStudent.status}</StatusBadge>
                <ArrowRight size={16} color="#1D4ED8" />
                <StatusBadge tone={attendanceTone(formRequestedStatus)}>{STATUS_LABELS[formRequestedStatus]}</StatusBadge>
              </div>
              <p>
                <strong>{selectedStudent.name}</strong> · {selectedSession.date} · {selectedSession.className}-{selectedSession.sectionName}
                {selectedSession.periodId ? ` · ${selectedSession.periodId} (${selectedSession.subjectName})` : " (Daily)"}
              </p>
            </div>
          )}
        </div>
      </SideDrawer>

      {/* Read-Only Request Details Drawer */}
      <SideDrawer
        open={Boolean(detailsRecord)}
        onClose={() => setDetailsRecId(null)}
        title={detailsRecord ? detailsRecord.referenceNo : "Request Details"}
        subtitle={detailsRecord ? `Requested on ${formatDateTime(detailsRecord.requestedAt)}` : ""}
        width={540}
        footer={
          <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
            <Button variant="secondary" onClick={() => setDetailsRecId(null)}>Close</Button>
            {detailsRecord?.status === "Pending" && (
              <Button variant="secondary" style={{ color: "#B91C1C" }} onClick={() => handleWithdraw(detailsRecord)}>
                Withdraw Request
              </Button>
            )}
          </div>
        }
      >
        {detailsRecord && (
          <div className="tcr-drawer-body">
            <div className="tcr-info-grid">
              <div><span>Request ID</span><strong>{detailsRecord.referenceNo}</strong></div>
              <div><span>Status</span><div style={{ marginTop: 3 }}><StatusBadge tone={approvalTone(detailsRecord.status)}>{detailsRecord.status}</StatusBadge></div></div>
              <div><span>Student</span><strong>{detailsRecord.studentName}</strong></div>
              <div><span>Admission / Roll</span><strong>{detailsRecord.admissionNo} · {detailsRecord.rollNo}</strong></div>
              <div><span>Attendance Date</span><strong>{detailsRecord.attendanceDate}</strong></div>
              <div><span>Class &amp; Section</span><strong>{detailsRecord.className} - {detailsRecord.sectionName}</strong></div>
              <div><span>Type</span><strong>{detailsRecord.attendanceType === "DAILY" ? "Daily Attendance" : `${detailsRecord.subjectName} · ${detailsRecord.periodId}`}</strong></div>
              <div><span>Requested By</span><strong>{detailsRecord.requestingTeacherName}</strong></div>
              <div><span>Original Status</span><div style={{ marginTop: 3 }}><StatusBadge tone={attendanceTone(detailsRecord.originalStatus)}>{STATUS_LABELS[detailsRecord.originalStatus] || detailsRecord.originalStatus}</StatusBadge></div></div>
              <div><span>Requested Status</span><div style={{ marginTop: 3 }}><StatusBadge tone={attendanceTone(detailsRecord.requestedStatus)}>{STATUS_LABELS[detailsRecord.requestedStatus] || detailsRecord.requestedStatus}</StatusBadge></div></div>
            </div>

            <div className="tcr-drawer-sec">
              <h3>Reason &amp; Explanation</h3>
              <strong style={{ fontSize: 13 }}>{detailsRecord.reason}</strong>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "#475569", lineHeight: 1.45 }}>{detailsRecord.explanation}</p>
            </div>

            <div className="tcr-drawer-sec">
              <h3>Request Timeline</h3>
              <div className="tcr-timeline">
                {(detailsRecord.timeline || []).map((ev, idx) => (
                  <div key={idx} className="tcr-tl-item">
                    <span className="tcr-tl-dot" />
                    <div>
                      <strong>{ev.event}</strong>
                      <p>{ev.note}</p>
                      <small>{ev.by}{ev.at ? ` · ${formatDateTime(ev.at)}` : ""}</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </SideDrawer>

      <style>{styles}</style>
    </div>
  );
}

const styles = `
.tcr-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:24px;color:var(--text-primary)}
.tcr-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.tcr-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.tcr-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}

.tcr-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tcr-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tcr-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tcr-kpi-card.active{border:1.5px solid #1D4ED8}
.tcr-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.tcr-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.tcr-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.tcr-tabs{display:flex;gap:18px;border-bottom:1px solid var(--border);overflow-x:auto}
.tcr-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 10px;margin-bottom:-1px;font-size:13px;font-weight:600;color:#64748B;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
.tcr-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}
.tcr-tab-count{background:#F1F5F9;color:#475569;border-radius:999px;padding:1px 7px;font-size:11px}
.tcr-tabs button.active .tcr-tab-count{background:#EFF6FF;color:#1D4ED8}

.tcr-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.tcr-filter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:10px;align-items:end}
.tcr-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}

.tcr-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.tcr-card-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px}
.tcr-card-head strong{font-size:14.5px;color:var(--heading)}
.tcr-muted{color:#64748B;font-size:12.5px}
.tcr-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#334155}
.tcr-nowrap{white-space:nowrap}

.tcr-table-wrap{overflow-x:auto}
.tcr-table{width:100%;border-collapse:collapse;font-size:13px;min-width:960px}
.tcr-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.tcr-table th{padding:10px 11px;font-size:12px;font-weight:600;white-space:nowrap}
.tcr-table td{padding:10px 11px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.tcr-table tbody tr:last-child td{border-bottom:0}
.tcr-table tbody tr:hover td{background:#F8FAFC}
.tcr-actions{display:inline-flex;gap:6px}
.tcr-icon-btn{width:30px;height:30px;border-radius:7px;border:1px solid var(--border);background:#fff;color:#1D4ED8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.tcr-icon-btn:hover{border-color:#93C5FD;background:#EFF6FF}
.tcr-danger-btn{color:#B91C1C}
.tcr-pagination{padding:10px 16px;border-top:1px solid var(--border);display:flex;justify-content:flex-end}
.tcr-empty{padding:40px 20px;text-align:center;color:#64748B;font-size:13.5px}

.tcr-drawer-body{display:flex;flex-direction:column;gap:14px}
.tcr-drawer-sec{background:#fff;border:1px solid var(--border);border-radius:10px;padding:14px}
.tcr-drawer-sec h3,.tcr-preview h3{margin:0 0 10px;font-size:13.5px;font-weight:700;color:var(--heading)}
.tcr-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tcr-form-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}
.tcr-preview{background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;padding:14px}
.tcr-preview-compare{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.tcr-preview p{margin:0;font-size:12.5px;color:#334155}
.tcr-info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tcr-info-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:8px 10px}
.tcr-info-grid span{display:block;font-size:11px;color:#64748B}
.tcr-info-grid strong{display:block;font-size:12.5px;color:var(--heading);margin-top:2px}
.tcr-timeline{display:flex;flex-direction:column;gap:12px}
.tcr-tl-item{display:flex;gap:10px;align-items:flex-start}
.tcr-tl-dot{width:9px;height:9px;border-radius:50%;background:#1D4ED8;margin-top:5px;flex-shrink:0}
.tcr-tl-item strong{display:block;font-size:13px;color:var(--heading)}
.tcr-tl-item p{margin:2px 0;font-size:12px;color:#475569}
.tcr-tl-item small{font-size:11px;color:#64748B}

.tcr-denied-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tcr-denied-icon{width:44px;height:44px;border-radius:10px;background:#FEE2E2;color:#B91C1C;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tcr-denied-card h1{margin:0;font-size:19px;color:var(--heading)}
.tcr-denied-card p{margin:4px 0 0;font-size:13px;color:#475569}

@media(max-width:960px){
  .tcr-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){
  .tcr-form-grid,.tcr-info-grid{grid-template-columns:1fr}
  .tcr-kpi-grid{gap:10px}
}
@media(max-width:390px){
  .tcr-kpi-grid{grid-template-columns:1fr}
}
`;
