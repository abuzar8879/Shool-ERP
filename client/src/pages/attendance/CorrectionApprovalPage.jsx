import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileEdit,
  Printer,
  RotateCcw,
  Search,
  X,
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
} from "../../components/ui/index.js";
import { ATTENDANCE_STATUS, subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import {
  approveCorrectionRequest,
  getAdminCorrectionRequests,
  getCurrentAttendanceStatus,
  rejectCorrectionRequest,
  REJECTION_REASONS,
  subscribeCorrectionStore,
} from "../../data/attendanceCorrectionStore.js";
import { getTeacherById } from "../../data/teacherStore.js";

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

function sanitizeCell(value) {
  const str = String(value ?? "");
  return /^[=+\-@]/.test(str) ? `'${str}` : str;
}

export default function CorrectionApprovalPage({ activeSchool, activeBranch, activeYear, user }) {
  const [storeVersion, setStoreVersion] = useState(0);
  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const u1 = subscribeCorrectionStore(bump);
    const u2 = subscribeAttendanceStore(bump);
    return () => { u1(); u2(); };
  }, []);

  const schoolId = activeSchool?.id || "default-school";
  const branchId = activeBranch?.id || "main-campus";
  const academicYearId = activeYear?.id || "ay-2026-27";
  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";
  const reviewerRole = user?.role || "SCHOOL_ADMIN";
  const reviewerId = user?.id || user?.username || "school-admin";
  const reviewerName = user?.displayName || user?.username || "School Admin";

  const scope = useMemo(() => ({ schoolId, branchId, academicYearId }), [schoolId, branchId, academicYearId]);

  const [activeTab, setActiveTab] = useState("Pending"); // Pending | Approved | Rejected | Withdrawn | ALL
  const [search, setSearch] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Drawers & modals
  const [reviewId, setReviewId] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveNote, setApproveNote] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState(REJECTION_REASONS[0]);
  const [rejectNote, setRejectNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");

  const allRequests = useMemo(() => {
    void storeVersion;
    return getAdminCorrectionRequests(scope);
  }, [scope, storeVersion]);

  const kpis = useMemo(() => ({
    total: allRequests.length,
    pending: allRequests.filter((r) => r.status === "Pending").length,
    approved: allRequests.filter((r) => r.status === "Approved").length,
    rejected: allRequests.filter((r) => r.status === "Rejected").length,
    withdrawn: allRequests.filter((r) => r.status === "Withdrawn").length,
  }), [allRequests]);

  const filteredRequests = useMemo(() => {
    void storeVersion;
    return getAdminCorrectionRequests(scope, {
      status: activeTab,
      search,
      teacherId: teacherFilter,
      attendanceType: typeFilter,
      className: classFilter,
      sectionName: sectionFilter,
      subjectId: subjectFilter,
      dateFrom,
      dateTo,
    });
  }, [scope, activeTab, search, teacherFilter, typeFilter, classFilter, sectionFilter, subjectFilter, dateFrom, dateTo, storeVersion]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRequests = filteredRequests.slice((safePage - 1) * pageSize, safePage * pageSize);

  const teacherOptions = useMemo(() => {
    const map = new Map();
    allRequests.forEach((r) => map.set(r.requestingTeacherId, r.requestingTeacherName));
    return [{ value: "ALL", label: "All Teachers" }, ...[...map.entries()].map(([value, label]) => ({ value, label }))];
  }, [allRequests]);

  const classOptions = useMemo(() => {
    const names = [...new Set(allRequests.map((r) => r.className))].sort();
    return [{ value: "ALL", label: "All Classes" }, ...names.map((c) => ({ value: c, label: c }))];
  }, [allRequests]);

  const sectionOptions = useMemo(() => {
    const names = [...new Set(allRequests.filter((r) => classFilter === "ALL" || r.className === classFilter).map((r) => r.sectionName))].sort();
    return [{ value: "ALL", label: "All Sections" }, ...names.map((s) => ({ value: s, label: `Section ${s}` }))];
  }, [allRequests, classFilter]);

  const subjectOptions = useMemo(() => {
    const map = new Map();
    allRequests.filter((r) => r.subjectId).forEach((r) => map.set(r.subjectId, r.subjectName || r.subjectId));
    return [{ value: "ALL", label: "All Subjects" }, ...[...map.entries()].map(([value, label]) => ({ value, label }))];
  }, [allRequests]);

  const reviewRecord = useMemo(
    () => allRequests.find((r) => r.id === reviewId) || null,
    [allRequests, reviewId]
  );

  const liveCurrentStatus = useMemo(() => {
    void storeVersion;
    return reviewRecord ? getCurrentAttendanceStatus(reviewRecord) : null;
  }, [reviewRecord, storeVersion]);

  const hasConflict = Boolean(
    reviewRecord &&
    reviewRecord.status === "Pending" &&
    liveCurrentStatus &&
    liveCurrentStatus !== reviewRecord.originalStatus
  );

  function handleConfirmApprove() {
    if (!approveTarget || busy) return;
    setBusy(true);
    try {
      approveCorrectionRequest(approveTarget.id, {
        reviewerId,
        reviewerName,
        reviewerRole,
        note: approveNote,
        ...scope,
      });
      setToast("Attendance correction approved successfully.");
      setApproveTarget(null);
      setApproveNote("");
      setReviewId(null);
    } catch (err) {
      setToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleConfirmReject() {
    if (!rejectTarget || busy) return;
    setBusy(true);
    try {
      rejectCorrectionRequest(rejectTarget.id, {
        reviewerId,
        reviewerName,
        reviewerRole,
        reason: rejectReason,
        note: rejectNote,
        ...scope,
      });
      setToast(`Correction request ${rejectTarget.referenceNo} rejected.`);
      setRejectTarget(null);
      setRejectNote("");
      setReviewId(null);
    } catch (err) {
      setToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleExportExcel() {
    if (!filteredRequests.length) {
      setToast("No correction requests available to export.");
      return;
    }
    const rows = filteredRequests.map((r) => ({
      "Request ID": sanitizeCell(r.referenceNo),
      "Attendance Date": sanitizeCell(r.attendanceDate),
      "Student Name": sanitizeCell(r.studentName),
      "Admission No.": sanitizeCell(r.admissionNo),
      "Class & Section": sanitizeCell(`${r.className} - ${r.sectionName}`),
      "Requested By": sanitizeCell(r.requestingTeacherName),
      Type: sanitizeCell(r.attendanceType === "DAILY" ? "Daily" : "Period-wise"),
      "Subject / Period": sanitizeCell(r.attendanceType === "DAILY" ? "Full Day" : `${r.subjectName} · ${r.periodId}`),
      "Original Status": sanitizeCell(STATUS_LABELS[r.originalStatus] || r.originalStatus),
      "Requested Status": sanitizeCell(STATUS_LABELS[r.requestedStatus] || r.requestedStatus),
      "Approval Status": sanitizeCell(r.status),
      "Reviewed By": sanitizeCell(r.reviewedBy || "—"),
      "Decision Date": sanitizeCell(r.reviewedAt ? formatDateTime(r.reviewedAt) : "—"),
      "Decision Reason": sanitizeCell(r.reviewReason || "—"),
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Correction Approvals");
    XLSX.writeFile(wb, `Attendance_Corrections_${yearName.replace(/[^a-zA-Z0-9-]/g, "_")}.xlsx`);
    setToast(`Exported ${filteredRequests.length} request${filteredRequests.length === 1 ? "" : "s"}.`);
  }

  return (
    <div className="aca-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div className="aca-header">
        <div>
          <h1>Attendance Correction Approval</h1>
          <p>Review and approve attendance correction requests submitted by teachers.</p>
        </div>
        <div className="aca-header-actions aca-no-print">
          <Button variant="secondary" onClick={() => window.print()} disabled={!filteredRequests.length}>
            <Printer size={15} /> Print
          </Button>
          <Button variant="secondary" onClick={handleExportExcel} disabled={!filteredRequests.length}>
            <Download size={15} /> Export Excel
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="aca-kpi-grid">
        {[
          { key: "ALL", label: "Total Requests", value: kpis.total, icon: FileEdit, bg: "#EFF6FF", color: "#1D4ED8" },
          { key: "Pending", label: "Pending Approval", value: kpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C" },
          { key: "Approved", label: "Approved Requests", value: kpis.approved, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857" },
          { key: "Rejected", label: "Rejected Requests", value: kpis.rejected, icon: XCircle, bg: "#FEE2E2", color: "#B91C1C" },
        ].map(({ key, label, value, icon: Icon, bg, color }) => (
          <div
            key={key}
            className={`aca-kpi-card ${activeTab === key && key !== "ALL" ? "active" : ""}`}
            onClick={() => { setActiveTab(key); setPage(1); }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveTab(key); setPage(1); } }}
          >
            <div>
              <div className="aca-kpi-label">{label}</div>
              <div className="aca-kpi-value">{value}</div>
            </div>
            <div className="aca-kpi-icon" style={{ background: bg, color }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {/* Royal Blue Underline Tabs */}
      <div className="aca-tabs aca-no-print" role="tablist">
        {[
          { id: "Pending", label: "Pending Approval", count: kpis.pending },
          { id: "Approved", label: "Approved", count: kpis.approved },
          { id: "Rejected", label: "Rejected", count: kpis.rejected },
          { id: "Withdrawn", label: "Withdrawn", count: kpis.withdrawn },
          { id: "ALL", label: "All Requests", count: kpis.total },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => { setActiveTab(tab.id); setPage(1); }}
          >
            {tab.label} <span className="aca-tab-count">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="aca-filter-card aca-no-print">
        <div className="aca-filter-grid">
          <div>
            <label>Search Request / Student</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="ACR-..., student or teacher..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div>
            <label>Teacher</label>
            <SearchableSelect ariaLabel="Teacher" options={teacherOptions} value={teacherFilter} onChange={(v) => { setTeacherFilter(v || "ALL"); setPage(1); }} />
          </div>
          <div>
            <label>Attendance Type</label>
            <SearchableSelect
              ariaLabel="Attendance Type"
              options={[
                { value: "ALL", label: "All Types" },
                { value: "DAILY", label: "Daily Attendance" },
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
          <div>
            <label>Subject</label>
            <SearchableSelect ariaLabel="Subject" options={subjectOptions} value={subjectFilter} onChange={(v) => { setSubjectFilter(v || "ALL"); setPage(1); }} />
          </div>
          <div>
            <label>Attendance Date From</label>
            <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
          </div>
          <div>
            <label>Attendance Date To</label>
            <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
          </div>
          <Button variant="secondary" style={{ height: 38 }} onClick={() => { setSearch(""); setTeacherFilter("ALL"); setTypeFilter("ALL"); setClassFilter("ALL"); setSectionFilter("ALL"); setSubjectFilter("ALL"); setDateFrom(""); setDateTo(""); setPage(1); }}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <section className="aca-card">
        <div className="aca-card-head">
          <strong>Attendance Correction Requests</strong>
          <span className="aca-muted">Matching records: {filteredRequests.length}</span>
        </div>
        {filteredRequests.length === 0 ? (
          <div className="aca-empty">No attendance correction requests found for the selected tab and filters.</div>
        ) : (
          <>
            <div className="aca-table-wrap">
              <table className="aca-table">
                <thead>
                  <tr>
                    <th>Request ID</th>
                    <th>Requested On</th>
                    <th>Attendance Date</th>
                    <th>Student Name</th>
                    <th>Class &amp; Section</th>
                    <th>Requested By</th>
                    <th>Type</th>
                    <th>Subject / Period</th>
                    <th>Original</th>
                    <th>Requested</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }} className="aca-no-print">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRequests.map((rec) => {
                    const tch = getTeacherById(rec.requestingTeacherId);
                    return (
                      <tr key={rec.id}>
                        <td className="aca-mono"><strong>{rec.referenceNo}</strong></td>
                        <td className="aca-nowrap">{formatDateTime(rec.requestedAt)}</td>
                        <td className="aca-nowrap">{rec.attendanceDate}</td>
                        <td>
                          <strong>{rec.studentName}</strong>
                          <div className="aca-sub">{rec.admissionNo}</div>
                        </td>
                        <td className="aca-nowrap">{rec.className} - {rec.sectionName}</td>
                        <td>
                          <strong>{rec.requestingTeacherName}</strong>
                          <div className="aca-sub">{tch?.employeeId || rec.requestingTeacherId}</div>
                        </td>
                        <td>{rec.attendanceType === "DAILY" ? "Daily" : "Period-wise"}</td>
                        <td>{rec.attendanceType === "DAILY" ? "Full Day" : `${rec.subjectName} · ${rec.periodId}`}</td>
                        <td><StatusBadge tone={attendanceTone(rec.originalStatus)}>{STATUS_LABELS[rec.originalStatus] || rec.originalStatus}</StatusBadge></td>
                        <td><StatusBadge tone={attendanceTone(rec.requestedStatus)}>{STATUS_LABELS[rec.requestedStatus] || rec.requestedStatus}</StatusBadge></td>
                        <td><StatusBadge tone={approvalTone(rec.status)}>{rec.status}</StatusBadge></td>
                        <td style={{ textAlign: "right" }} className="aca-no-print">
                          <div className="aca-actions">
                            <button type="button" className="aca-icon-btn" title="View Details" onClick={() => setReviewId(rec.id)}>
                              <Eye size={14} />
                            </button>
                            {rec.status === "Pending" && (
                              <>
                                <button type="button" className="aca-icon-btn aca-approve-btn" title="Approve Request" onClick={() => { setApproveTarget(rec); setApproveNote(""); }}>
                                  <Check size={14} />
                                </button>
                                <button type="button" className="aca-icon-btn aca-reject-btn" title="Reject Request" onClick={() => { setRejectTarget(rec); setRejectReason(REJECTION_REASONS[0]); setRejectNote(""); }}>
                                  <X size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="aca-pagination aca-no-print">
              <Pagination page={safePage} pageSize={pageSize} total={filteredRequests.length} onPageChange={setPage} />
            </div>
          </>
        )}
      </section>

      {/* Review Drawer */}
      <SideDrawer
        open={Boolean(reviewRecord)}
        onClose={() => setReviewId(null)}
        title={reviewRecord ? `Review ${reviewRecord.referenceNo}` : "Request Review"}
        subtitle={reviewRecord ? `${branchName} · Academic Year ${yearName}` : ""}
        width={560}
        footer={
          reviewRecord ? (
            <div style={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 8 }}>
              <Button variant="secondary" onClick={() => setReviewId(null)}>Close</Button>
              {reviewRecord.status === "Pending" && (
                <div style={{ display: "flex", gap: 8 }}>
                  <Button variant="secondary" style={{ color: "#B91C1C" }} onClick={() => { setRejectTarget(reviewRecord); setRejectReason(REJECTION_REASONS[0]); setRejectNote(""); }}>
                    Reject Request
                  </Button>
                  <Button disabled={hasConflict} onClick={() => { setApproveTarget(reviewRecord); setApproveNote(""); }}>
                    Approve Request
                  </Button>
                </div>
              )}
            </div>
          ) : null
        }
      >
        {reviewRecord && (
          <div className="aca-drawer-body">
            {hasConflict && (
              <div className="aca-conflict-banner">
                <AlertTriangle size={16} />
                <span>
                  This attendance record has changed since the correction request was submitted. Current status is{" "}
                  <strong>{STATUS_LABELS[liveCurrentStatus] || liveCurrentStatus}</strong>. Please review the latest record.
                </span>
              </div>
            )}

            <div className="aca-compare-box">
              <div>
                <span>Original Snapshot</span>
                <StatusBadge tone={attendanceTone(reviewRecord.originalStatus)}>{STATUS_LABELS[reviewRecord.originalStatus] || reviewRecord.originalStatus}</StatusBadge>
              </div>
              <ArrowRight size={18} color="#1D4ED8" />
              <div>
                <span>Requested Status</span>
                <StatusBadge tone={attendanceTone(reviewRecord.requestedStatus)}>{STATUS_LABELS[reviewRecord.requestedStatus] || reviewRecord.requestedStatus}</StatusBadge>
              </div>
              <div>
                <span>Live Current</span>
                <StatusBadge tone={attendanceTone(liveCurrentStatus)}>{liveCurrentStatus ? (STATUS_LABELS[liveCurrentStatus] || liveCurrentStatus) : "Missing"}</StatusBadge>
              </div>
            </div>

            <div className="aca-info-grid">
              <div><span>Request ID</span><strong>{reviewRecord.referenceNo}</strong></div>
              <div><span>Approval Status</span><div style={{ marginTop: 3 }}><StatusBadge tone={approvalTone(reviewRecord.status)}>{reviewRecord.status}</StatusBadge></div></div>
              <div><span>Student</span><strong>{reviewRecord.studentName} ({reviewRecord.admissionNo})</strong></div>
              <div><span>Class &amp; Section</span><strong>{reviewRecord.className} - {reviewRecord.sectionName}</strong></div>
              <div><span>Attendance Date</span><strong>{reviewRecord.attendanceDate}</strong></div>
              <div><span>Type</span><strong>{reviewRecord.attendanceType === "DAILY" ? "Daily Attendance" : `${reviewRecord.subjectName} · ${reviewRecord.periodId}`}</strong></div>
              <div><span>Requested By</span><strong>{reviewRecord.requestingTeacherName}</strong></div>
              <div><span>Requested On</span><strong>{formatDateTime(reviewRecord.requestedAt)}</strong></div>
            </div>

            <div className="aca-drawer-sec">
              <h3>Correction Reason &amp; Explanation</h3>
              <strong style={{ fontSize: 13 }}>{reviewRecord.reason}</strong>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "#475569" }}>{reviewRecord.explanation}</p>
            </div>

            {(reviewRecord.reviewedBy || reviewRecord.reviewReason) && (
              <div className="aca-drawer-sec">
                <h3>Decision Information</h3>
                <div className="aca-info-grid">
                  <div><span>Reviewed By</span><strong>{reviewRecord.reviewedBy || "—"}</strong></div>
                  <div><span>Reviewed On</span><strong>{formatDateTime(reviewRecord.reviewedAt)}</strong></div>
                  <div style={{ gridColumn: "1 / -1" }}><span>Decision Note / Reason</span><strong>{reviewRecord.reviewReason || "—"}</strong></div>
                </div>
              </div>
            )}

            <div className="aca-drawer-sec">
              <h3>Request Timeline</h3>
              <div className="aca-timeline">
                {(reviewRecord.timeline || []).map((ev, i) => (
                  <div key={i} className="aca-tl-item">
                    <span className="aca-tl-dot" />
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

      {/* Approve Modal */}
      {approveTarget && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" aria-label="Approve Attendance Correction">
          <div className="ps-modal" style={{ maxWidth: 480 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700 }}>Approve Attendance Correction</h2>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "#475569" }}>
              Approving this request will update the original attendance record.
            </p>
            <div className="aca-modal-summary">
              <div><strong>{approveTarget.referenceNo}</strong> · {approveTarget.studentName}</div>
              <div>{approveTarget.attendanceDate} · {approveTarget.className} - {approveTarget.sectionName}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                <StatusBadge tone={attendanceTone(approveTarget.originalStatus)}>{STATUS_LABELS[approveTarget.originalStatus] || approveTarget.originalStatus}</StatusBadge>
                <ArrowRight size={14} color="#1D4ED8" />
                <StatusBadge tone={attendanceTone(approveTarget.requestedStatus)}>{STATUS_LABELS[approveTarget.requestedStatus] || approveTarget.requestedStatus}</StatusBadge>
              </div>
            </div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, margin: "12px 0 4px" }}>Approval Note (Optional)</label>
            <Textarea rows={2} value={approveNote} onChange={(e) => setApproveNote(e.target.value)} placeholder="Optional approval note..." />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setApproveTarget(null)}>Cancel</Button>
              <Button disabled={busy} onClick={handleConfirmApprove}>Confirm Approval</Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" aria-label="Reject Attendance Correction">
          <div className="ps-modal" style={{ maxWidth: 480 }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700 }}>Reject Attendance Correction</h2>
            <div className="aca-modal-summary">
              <div><strong>{rejectTarget.referenceNo}</strong> · {rejectTarget.studentName}</div>
              <div>{rejectTarget.attendanceDate} · {rejectTarget.className} - {rejectTarget.sectionName}</div>
            </div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, margin: "12px 0 4px" }}>Rejection Reason *</label>
            <SearchableSelect
              ariaLabel="Rejection Reason"
              options={REJECTION_REASONS.map((r) => ({ value: r, label: r }))}
              value={rejectReason}
              onChange={(v) => setRejectReason(v || REJECTION_REASONS[0])}
            />
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, margin: "10px 0 4px" }}>Additional Explanation (Optional)</label>
            <Textarea rows={2} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Provide additional details..." />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button disabled={busy} onClick={handleConfirmReject} style={{ background: "#DC2626", borderColor: "#DC2626" }}>
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}

      <style>{styles}</style>
    </div>
  );
}

const styles = `
.aca-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:24px;color:var(--text-primary)}
.aca-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.aca-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.aca-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}
.aca-header-actions{display:flex;gap:8px;flex-wrap:wrap}

.aca-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.aca-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.aca-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.aca-kpi-card.active{border:1.5px solid #1D4ED8}
.aca-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.aca-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.aca-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.aca-tabs{display:flex;gap:18px;border-bottom:1px solid var(--border);overflow-x:auto}
.aca-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 10px;margin-bottom:-1px;font-size:13px;font-weight:600;color:#64748B;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
.aca-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}
.aca-tab-count{background:#F1F5F9;color:#475569;border-radius:999px;padding:1px 7px;font-size:11px}
.aca-tabs button.active .aca-tab-count{background:#EFF6FF;color:#1D4ED8}

.aca-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.aca-filter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;align-items:end}
.aca-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}

.aca-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.aca-card-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px}
.aca-card-head strong{font-size:14.5px;color:var(--heading)}
.aca-muted{color:#64748B;font-size:12.5px}
.aca-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#334155}
.aca-nowrap{white-space:nowrap}
.aca-sub{font-size:11.5px;color:#64748B;margin-top:2px}

.aca-table-wrap{overflow-x:auto}
.aca-table{width:100%;border-collapse:collapse;font-size:13px;min-width:1020px}
.aca-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.aca-table th{padding:10px 11px;font-size:12px;font-weight:600;white-space:nowrap}
.aca-table td{padding:10px 11px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.aca-table tbody tr:last-child td{border-bottom:0}
.aca-table tbody tr:hover td{background:#F8FAFC}
.aca-actions{display:inline-flex;gap:5px}
.aca-icon-btn{width:30px;height:30px;border-radius:7px;border:1px solid var(--border);background:#fff;color:#475569;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.aca-icon-btn:hover{border-color:#93C5FD;background:#EFF6FF;color:#1D4ED8}
.aca-approve-btn{color:#15803D}
.aca-approve-btn:hover{border-color:#86EFAC;background:#DCFCE7;color:#15803D}
.aca-reject-btn{color:#B91C1C}
.aca-reject-btn:hover{border-color:#FCA5A5;background:#FEE2E2;color:#B91C1C}
.aca-pagination{padding:10px 16px;border-top:1px solid var(--border);display:flex;justify-content:flex-end}
.aca-empty{padding:40px 20px;text-align:center;color:#64748B;font-size:13.5px}

.aca-drawer-body{display:flex;flex-direction:column;gap:14px}
.aca-conflict-banner{display:flex;gap:10px;align-items:flex-start;background:#FFF7ED;border:1px solid #FDBA74;color:#9A3412;border-radius:9px;padding:10px 12px;font-size:12.5px}
.aca-compare-box{display:flex;align-items:center;justify-content:space-around;gap:10px;background:#F8FAFC;border:1px solid var(--border);border-radius:10px;padding:12px;text-align:center}
.aca-compare-box span{display:block;font-size:11px;color:#64748B;margin-bottom:5px;font-weight:600}
.aca-info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.aca-info-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:8px 10px}
.aca-info-grid span{display:block;font-size:11px;color:#64748B}
.aca-info-grid strong{display:block;font-size:12.5px;color:var(--heading);margin-top:2px}
.aca-drawer-sec{background:#fff;border:1px solid var(--border);border-radius:10px;padding:14px}
.aca-drawer-sec h3{margin:0 0 8px;font-size:13.5px;font-weight:700;color:var(--heading)}
.aca-timeline{display:flex;flex-direction:column;gap:12px}
.aca-tl-item{display:flex;gap:10px;align-items:flex-start}
.aca-tl-dot{width:9px;height:9px;border-radius:50%;background:#1D4ED8;margin-top:5px;flex-shrink:0}
.aca-tl-item strong{display:block;font-size:13px;color:var(--heading)}
.aca-tl-item p{margin:2px 0;font-size:12px;color:#475569}
.aca-tl-item small{font-size:11px;color:#64748B}
.aca-modal-summary{background:#F8FAFC;border:1px solid var(--border);border-radius:9px;padding:10px 12px;font-size:13px;color:#334155}

@media(max-width:960px){
  .aca-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){
  .aca-info-grid{grid-template-columns:1fr}
  .aca-compare-box{flex-direction:column}
  .aca-kpi-grid{gap:10px}
}
@media(max-width:390px){
  .aca-kpi-grid{grid-template-columns:1fr}
}
@media print{
  .aca-no-print{display:none!important}
  .aca-card,.aca-kpi-card{box-shadow:none;border-color:#CBD5E1}
}
`;
