import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  CalendarCheck,
  CalendarOff,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  UserX,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  SideDrawer,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS } from "../../data/mockDemoData.js";
import { subscribeClassTeacherStore } from "../../data/classTeacherStore.js";
import { getEnrolledStudents, subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import {
  calculateTotalDays,
  getLeaveApplications,
  subscribeLeaveStore,
} from "../../data/studentLeaveStore.js";
import { getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";

function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function statusTone(status) {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "red";
  if (status === "PENDING") return "amber";
  return "neutral";
}

function statusLabel(status) {
  if (status === "APPROVED") return "Approved";
  if (status === "REJECTED") return "Rejected";
  if (status === "CANCELLED") return "Cancelled";
  if (status === "WITHDRAWN") return "Withdrawn";
  return "Pending";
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

export default function TeacherStudentLeavePage({ teacher, accessContext = null }) {
  const [storeVersion, setStoreVersion] = useState(0);
  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeLeaveStore(bump),
      subscribeStudentStore(bump),
      subscribeClassTeacherStore(bump),
    ];
    return () => unsubs.forEach((fn) => fn && fn());
  }, []);

  const [yearFilter, setYearFilter] = useState(
    accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId
  );
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | PENDING | TODAY | HISTORY
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [detailsId, setDetailsId] = useState(null);
  const [toast, setToast] = useState("");

  const today = getTodayIso();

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

  const ctSections = context?.classTeacherResponsibilities || [];
  const ctSectionKeys = useMemo(
    () => new Set(ctSections.map((r) => `${r.className}::${r.sectionName}`)),
    [ctSections]
  );

  const studentMap = useMemo(() => {
    void storeVersion;
    const map = new Map();
    (getEnrolledStudents() || []).forEach((s) => map.set(String(s.id), s));
    return map;
  }, [storeVersion]);

  // Strictly authorized student leave applications for this Class Teacher's sections
  const authorizedApps = useMemo(() => {
    void storeVersion;
    if (!context?.operationalAllowed || ctSectionKeys.size === 0) return [];
    return getLeaveApplications(scope)
      .filter((app) => {
        if (app.schoolId && app.schoolId !== scope.schoolId) return false;
        if (app.branchId && app.branchId !== scope.branchId) return false;
        if (app.academicYearId && app.academicYearId !== scope.academicYearId) return false;
        return ctSectionKeys.has(`${app.className}::${app.section}`);
      })
      .map((app) => {
        const stu = studentMap.get(String(app.studentId));
        return {
          ...app,
          rollNo: stu?.rollNo || "—",
          initials: stu?.initials || "S",
          avatarBg: stu?.avatarBg || "#DBEAFE",
          avatarColor: stu?.avatarColor || "#1D4ED8",
          photoUrl: stu?.photoUrl || "",
          remainingDays:
            app.status === "APPROVED" && today >= app.fromDate && today <= app.toDate
              ? calculateTotalDays(today, app.toDate)
              : 0,
        };
      });
  }, [context, ctSectionKeys, scope, studentMap, today, storeVersion]);

  const onLeaveTodayRows = useMemo(() => {
    return authorizedApps.filter(
      (app) => app.status === "APPROVED" && today >= app.fromDate && today <= app.toDate
    );
  }, [authorizedApps, today]);

  const kpis = useMemo(() => {
    const uniqueOnLeave = new Set(onLeaveTodayRows.map((a) => String(a.studentId)));
    return {
      total: authorizedApps.length,
      pending: authorizedApps.filter((a) => a.status === "PENDING").length,
      approved: authorizedApps.filter((a) => a.status === "APPROVED").length,
      onLeaveToday: uniqueOnLeave.size,
      history: authorizedApps.filter((a) => a.status !== "PENDING").length,
    };
  }, [authorizedApps, onLeaveTodayRows]);

  const classOptions = useMemo(() => {
    const names = [...new Set(ctSections.map((r) => r.className))].sort();
    return [{ value: "ALL", label: "All Classes" }, ...names.map((c) => ({ value: c, label: c }))];
  }, [ctSections]);

  const sectionOptions = useMemo(() => {
    const src = classFilter === "ALL" ? ctSections : ctSections.filter((r) => r.className === classFilter);
    const names = [...new Set(src.map((r) => r.sectionName))].sort();
    return [{ value: "ALL", label: "All Sections" }, ...names.map((s) => ({ value: s, label: `Section ${s}` }))];
  }, [ctSections, classFilter]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base =
      activeTab === "PENDING"
        ? authorizedApps.filter((a) => a.status === "PENDING")
        : activeTab === "TODAY"
          ? onLeaveTodayRows
          : activeTab === "HISTORY"
            ? authorizedApps.filter((a) => a.status !== "PENDING")
            : authorizedApps;

    return base.filter((app) => {
      if (classFilter !== "ALL" && app.className !== classFilter) return false;
      if (sectionFilter !== "ALL" && app.section !== sectionFilter) return false;
      if (statusFilter !== "ALL" && app.status !== statusFilter) return false;
      if (dateFrom && app.toDate < dateFrom) return false;
      if (dateTo && app.fromDate > dateTo) return false;
      if (q) {
        const hay = `${app.applicationNo} ${app.studentName} ${app.admissionNo} ${app.rollNo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [authorizedApps, onLeaveTodayRows, activeTab, classFilter, sectionFilter, statusFilter, dateFrom, dateTo, search]);

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedApps = filteredApps.slice((safePage - 1) * pageSize, safePage * pageSize);

  const detailsApp = useMemo(
    () => authorizedApps.find((a) => a.id === detailsId) || null,
    [authorizedApps, detailsId]
  );

  function handleExportExcel() {
    if (!filteredApps.length) {
      setToast("No leave applications available to export.");
      return;
    }
    const rows = filteredApps.map((a) => ({
      "Application ID": sanitizeCell(a.applicationNo),
      "Student Name": sanitizeCell(a.studentName),
      "Admission No.": sanitizeCell(a.admissionNo),
      "Class & Section": sanitizeCell(`${a.className} - ${a.section}`),
      "Roll No.": sanitizeCell(a.rollNo),
      "From Date": sanitizeCell(a.fromDate),
      "To Date": sanitizeCell(a.toDate),
      "Total Days": a.totalDays,
      Status: sanitizeCell(statusLabel(a.status)),
      "Decision By": sanitizeCell(a.decisionBy || "—"),
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Student Leave");
    XLSX.writeFile(wb, `Student_Leave_${yearName.replace(/[^a-zA-Z0-9-]/g, "_")}.xlsx`);
    setToast(`Exported ${filteredApps.length} application${filteredApps.length === 1 ? "" : "s"}.`);
  }

  if (!context?.operationalAllowed) {
    return (
      <div className="tsl-page">
        <div className="tsl-state-card" role="alert">
          <div className="tsl-state-icon tsl-danger"><ShieldAlert size={22} /></div>
          <div>
            <h1>Student Leave Applications unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  if (ctSections.length === 0) {
    return (
      <div className="tsl-page">
        <div className="tsl-state-card" role="status">
          <div className="tsl-state-icon tsl-info"><UserX size={22} /></div>
          <div>
            <h1>Student Leave Applications</h1>
            <p>You are not currently assigned as a Class Teacher.</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  return (
    <div className="tsl-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div className="tsl-header">
        <div>
          <h1>Student Leave Applications</h1>
          <p>Review and track leave applications submitted for your assigned students.</p>
        </div>
        <div className="tsl-header-actions tsl-no-print">
          <Button variant="secondary" onClick={() => window.print()} disabled={!filteredApps.length}>
            <Printer size={15} /> Print
          </Button>
          <Button variant="secondary" onClick={handleExportExcel} disabled={!filteredApps.length}>
            <Download size={15} /> Export Excel
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="tsl-kpi-grid">
        {[
          { key: "ALL", label: "Total Applications", value: kpis.total, icon: CalendarOff, bg: "#EFF6FF", color: "#1D4ED8" },
          { key: "PENDING", label: "Pending Approval", value: kpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C" },
          { key: "HISTORY", label: "Approved Applications", value: kpis.approved, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857" },
          { key: "TODAY", label: "On Leave Today", value: kpis.onLeaveToday, icon: CalendarCheck, bg: "#F3E8FF", color: "#6D28D9" },
        ].map(({ key, label, value, icon: Icon, bg, color }) => (
          <div
            key={key}
            className={`tsl-kpi-card ${activeTab === key && key !== "ALL" ? "active" : ""}`}
            onClick={() => { setActiveTab(key); setPage(1); }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveTab(key); setPage(1); } }}
          >
            <div>
              <div className="tsl-kpi-label">{label}</div>
              <div className="tsl-kpi-value">{value}</div>
            </div>
            <div className="tsl-kpi-icon" style={{ background: bg, color }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {/* Royal Blue Underline Tabs */}
      <div className="tsl-tabs tsl-no-print" role="tablist">
        {[
          { id: "ALL", label: "All Applications", count: kpis.total },
          { id: "PENDING", label: "Pending Approval", count: kpis.pending },
          { id: "TODAY", label: "On Leave Today", count: kpis.onLeaveToday },
          { id: "HISTORY", label: "Leave History", count: kpis.history },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "active" : ""}
            onClick={() => { setActiveTab(tab.id); setPage(1); }}
          >
            {tab.label} <span className="tsl-tab-count">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="tsl-filter-card tsl-no-print">
        <div className="tsl-filter-grid">
          <div>
            <label>Search Student</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name, adm no., roll or LV-..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div>
            <label>Academic Year</label>
            <SearchableSelect ariaLabel="Academic Year" options={authorizedYears} value={yearFilter} onChange={(v) => setYearFilter(v || authorizedYears[0]?.value || "")} />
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
            <label>Application Status</label>
            <SearchableSelect
              ariaLabel="Status"
              options={[
                { value: "ALL", label: "All Statuses" },
                { value: "PENDING", label: "Pending" },
                { value: "APPROVED", label: "Approved" },
                { value: "REJECTED", label: "Rejected" },
              ]}
              value={statusFilter}
              onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }}
            />
          </div>
          <div>
            <label>Date From</label>
            <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
          </div>
          <div>
            <label>Date To</label>
            <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
          </div>
          <Button variant="secondary" style={{ height: 38 }} onClick={() => { setSearch(""); setClassFilter("ALL"); setSectionFilter("ALL"); setStatusFilter("ALL"); setDateFrom(""); setDateTo(""); setPage(1); }}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Table Card */}
      <section className="tsl-card">
        <div className="tsl-card-head">
          <strong>{activeTab === "TODAY" ? "On Leave Today" : "Student Leave Applications"}</strong>
          <span className="tsl-muted">Matching records: {filteredApps.length}</span>
        </div>

        {filteredApps.length === 0 ? (
          <div className="tsl-empty">
            {activeTab === "PENDING"
              ? "No leave applications are awaiting approval."
              : activeTab === "TODAY"
                ? "No students are on approved leave today."
                : authorizedApps.length === 0
                  ? "No leave applications found."
                  : "No applications match your filters."}
          </div>
        ) : (
          <>
            <div className="tsl-table-wrap">
              <table className="tsl-table">
                <thead>
                  {activeTab === "TODAY" ? (
                    <tr>
                      <th>Student Name</th>
                      <th>Admission No.</th>
                      <th>Class &amp; Section</th>
                      <th>Roll No.</th>
                      <th>Leave From</th>
                      <th>Leave Until</th>
                      <th style={{ textAlign: "right" }}>Remaining Days</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }} className="tsl-no-print">Actions</th>
                    </tr>
                  ) : (
                    <tr>
                      <th>Application ID</th>
                      <th>Student Name</th>
                      <th>Class &amp; Section</th>
                      <th>Roll No.</th>
                      <th>From Date</th>
                      <th>To Date</th>
                      <th style={{ textAlign: "right" }}>Days</th>
                      <th>Applied On</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }} className="tsl-no-print">Actions</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {pagedApps.map((app) => (
                    <tr key={app.id}>
                      {activeTab !== "TODAY" && <td className="tsl-mono"><strong>{app.applicationNo}</strong></td>}
                      <td>
                        <div className="tsl-stu-cell">
                          <span className="tsl-avatar" style={{ background: app.avatarBg, color: app.avatarColor }}>{app.initials}</span>
                          <div>
                            <strong>{app.studentName}</strong>
                            {activeTab !== "TODAY" && <div className="tsl-sub">{app.admissionNo}</div>}
                          </div>
                        </div>
                      </td>
                      {activeTab === "TODAY" && <td className="tsl-mono">{app.admissionNo}</td>}
                      <td className="tsl-nowrap">{app.className} - {app.section}</td>
                      <td>{app.rollNo}</td>
                      <td className="tsl-nowrap">{app.fromDate}</td>
                      <td className="tsl-nowrap">{app.toDate}</td>
                      <td style={{ textAlign: "right", fontWeight: 600 }}>
                        {activeTab === "TODAY" ? app.remainingDays : app.totalDays}
                      </td>
                      {activeTab !== "TODAY" && <td className="tsl-nowrap">{formatDateTime(app.appliedAt)}</td>}
                      <td>
                        <StatusBadge tone={activeTab === "TODAY" ? "purple" : statusTone(app.status)}>
                          {activeTab === "TODAY" ? "On Leave" : statusLabel(app.status)}
                        </StatusBadge>
                      </td>
                      <td style={{ textAlign: "right" }} className="tsl-no-print">
                        <button type="button" className="tsl-icon-btn" title="View Details" onClick={() => setDetailsId(app.id)}>
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tsl-pagination tsl-no-print">
              <Pagination page={safePage} pageSize={pageSize} total={filteredApps.length} onPageChange={setPage} />
            </div>
          </>
        )}
      </section>

      {/* Read-Only Application Details Drawer */}
      <SideDrawer
        open={Boolean(detailsApp)}
        onClose={() => setDetailsId(null)}
        title={detailsApp ? detailsApp.applicationNo : "Leave Details"}
        subtitle={detailsApp ? `${detailsApp.studentName} · ${detailsApp.className} - ${detailsApp.section}` : ""}
        width={520}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", width: "100%" }}>
            <Button variant="secondary" onClick={() => setDetailsId(null)}>Close</Button>
          </div>
        }
      >
        {detailsApp && (
          <div className="tsl-drawer-body">
            <div className="tsl-info-grid">
              <div><span>Application ID</span><strong>{detailsApp.applicationNo}</strong></div>
              <div><span>Status</span><div style={{ marginTop: 3 }}><StatusBadge tone={statusTone(detailsApp.status)}>{statusLabel(detailsApp.status)}</StatusBadge></div></div>
              <div><span>Student</span><strong>{detailsApp.studentName} ({detailsApp.admissionNo})</strong></div>
              <div><span>Class &amp; Section</span><strong>{detailsApp.className} - {detailsApp.section} · Roll {detailsApp.rollNo}</strong></div>
              <div><span>From Date</span><strong>{detailsApp.fromDate}</strong></div>
              <div><span>To Date</span><strong>{detailsApp.toDate}</strong></div>
              <div><span>Total Days</span><strong>{detailsApp.totalDays}</strong></div>
              <div><span>Submitted By</span><strong>{detailsApp.parentName || "Parent / Guardian"}</strong></div>
              <div><span>Applied On</span><strong>{formatDateTime(detailsApp.appliedAt)}</strong></div>
              <div><span>Academic Year</span><strong>{yearName}</strong></div>
            </div>

            <div className="tsl-drawer-sec">
              <h3>Reason for Leave</h3>
              <p style={{ margin: 0, fontSize: 13, color: "#334155", lineHeight: 1.5 }}>{detailsApp.reason}</p>
            </div>

            {detailsApp.decisionBy && (
              <div className="tsl-drawer-sec">
                <h3>Approval Information</h3>
                <div className="tsl-info-grid">
                  <div><span>Reviewed By</span><strong>{detailsApp.decisionBy}</strong></div>
                  <div><span>Reviewed On</span><strong>{formatDateTime(detailsApp.decisionAt)}</strong></div>
                  <div style={{ gridColumn: "1 / -1" }}><span>Decision Note</span><strong>{detailsApp.decisionNote || "—"}</strong></div>
                </div>
              </div>
            )}

            <div className="tsl-drawer-sec">
              <h3>Application Timeline</h3>
              <div className="tsl-timeline">
                <div className="tsl-tl-item">
                  <span className="tsl-tl-dot" />
                  <div>
                    <strong>Application Submitted</strong>
                    <small>{detailsApp.parentName || "Parent"} · {formatDateTime(detailsApp.appliedAt)}</small>
                  </div>
                </div>
                {detailsApp.status === "PENDING" ? (
                  <div className="tsl-tl-item">
                    <span className="tsl-tl-dot" style={{ background: "#D97706" }} />
                    <div>
                      <strong>Pending Review</strong>
                      <small>Awaiting school administrator decision.</small>
                    </div>
                  </div>
                ) : (
                  <div className="tsl-tl-item">
                    <span className="tsl-tl-dot" style={{ background: detailsApp.status === "APPROVED" ? "#16A34A" : "#DC2626" }} />
                    <div>
                      <strong>{statusLabel(detailsApp.status)}</strong>
                      <small>{detailsApp.decisionBy || "School Admin"} · {formatDateTime(detailsApp.decisionAt)}</small>
                    </div>
                  </div>
                )}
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
.tsl-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:24px;color:var(--text-primary)}
.tsl-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.tsl-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.tsl-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}
.tsl-header-actions{display:flex;gap:8px;flex-wrap:wrap}

.tsl-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tsl-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tsl-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tsl-kpi-card.active{border:1.5px solid #1D4ED8}
.tsl-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.tsl-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.tsl-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.tsl-tabs{display:flex;gap:18px;border-bottom:1px solid var(--border);overflow-x:auto}
.tsl-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 10px;margin-bottom:-1px;font-size:13px;font-weight:600;color:#64748B;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
.tsl-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}
.tsl-tab-count{background:#F1F5F9;color:#475569;border-radius:999px;padding:1px 7px;font-size:11px}
.tsl-tabs button.active .tsl-tab-count{background:#EFF6FF;color:#1D4ED8}

.tsl-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.tsl-filter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;align-items:end}
.tsl-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}

.tsl-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.tsl-card-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px}
.tsl-card-head strong{font-size:14.5px;color:var(--heading)}
.tsl-muted{color:#64748B;font-size:12.5px}
.tsl-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#334155}
.tsl-nowrap{white-space:nowrap}
.tsl-stu-cell{display:flex;align-items:center;gap:9px}
.tsl-avatar{width:30px;height:30px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;flex-shrink:0}
.tsl-sub{font-size:11.5px;color:#64748B;margin-top:1px}

.tsl-table-wrap{overflow-x:auto}
.tsl-table{width:100%;border-collapse:collapse;font-size:13px;min-width:860px}
.tsl-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.tsl-table th{padding:10px 11px;font-size:12px;font-weight:600;white-space:nowrap}
.tsl-table td{padding:10px 11px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.tsl-table tbody tr:last-child td{border-bottom:0}
.tsl-table tbody tr:hover td{background:#F8FAFC}
.tsl-icon-btn{width:30px;height:30px;border-radius:7px;border:1px solid var(--border);background:#fff;color:#1D4ED8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.tsl-icon-btn:hover{border-color:#93C5FD;background:#EFF6FF}
.tsl-pagination{padding:10px 16px;border-top:1px solid var(--border);display:flex;justify-content:flex-end}
.tsl-empty{padding:40px 20px;text-align:center;color:#64748B;font-size:13.5px}

.tsl-drawer-body{display:flex;flex-direction:column;gap:14px}
.tsl-info-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tsl-info-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:8px 10px}
.tsl-info-grid span{display:block;font-size:11px;color:#64748B}
.tsl-info-grid strong{display:block;font-size:12.5px;color:var(--heading);margin-top:2px}
.tsl-drawer-sec{background:#fff;border:1px solid var(--border);border-radius:10px;padding:14px}
.tsl-drawer-sec h3{margin:0 0 8px;font-size:13.5px;font-weight:700;color:var(--heading)}
.tsl-timeline{display:flex;flex-direction:column;gap:12px}
.tsl-tl-item{display:flex;gap:10px;align-items:flex-start}
.tsl-tl-dot{width:9px;height:9px;border-radius:50%;background:#1D4ED8;margin-top:4px;flex-shrink:0}
.tsl-tl-item strong{display:block;font-size:13px;color:var(--heading)}
.tsl-tl-item small{font-size:11.5px;color:#64748B}

.tsl-state-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tsl-state-icon{width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tsl-danger{background:#FEE2E2;color:#B91C1C}
.tsl-info{background:#EFF6FF;color:#1D4ED8}
.tsl-state-card h1{margin:0;font-size:20px;font-weight:700;color:var(--heading)}
.tsl-state-card p{margin:4px 0 0;font-size:13.5px;color:#475569}

@media(max-width:960px){
  .tsl-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){
  .tsl-info-grid{grid-template-columns:1fr}
  .tsl-kpi-grid{gap:10px}
}
@media(max-width:390px){
  .tsl-kpi-grid{grid-template-columns:1fr}
}
@media print{
  .tsl-no-print{display:none!important}
  .tsl-card,.tsl-kpi-card{box-shadow:none;border-color:#CBD5E1}
}
`;
