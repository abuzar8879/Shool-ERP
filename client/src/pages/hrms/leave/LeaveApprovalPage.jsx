import React, { useMemo, useState } from "react";
import {
  CalendarOff,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  X,
  XCircle,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import { MOCK_DEPARTMENTS, MOCK_DESIGNATIONS, MOCK_LEAVE_APPLICATIONS } from "../../../data/hrmsMockData.js";

const LEAVE_TYPES = [
  "Casual Leave (CL)",
  "Sick Leave (SL)",
  "Earned Leave (EL)",
  "Maternity / Paternity Leave",
  "Leave Without Pay (LWP)",
];

function statusStyle(st) {
  if (st === "Approved") return { bg: "#DCFCE7", color: "#15803D" };
  if (st === "Rejected") return { bg: "#FEE2E2", color: "#B91C1C" };
  return { bg: "#FFEDD5", color: "#C2410C" };
}

export default function LeaveApprovalPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool;
  void academicYears;
  void permissions;

  const branchLabel = activeBranch?.name || "Main Campus";
  const yearLabel = activeYear?.name || "2026-2027";

  // Temporary React state pre-seeded with demo mock data for UI preview
  const [applications, setApplications] = useState(() => MOCK_LEAVE_APPLICATIONS);
  const [tab, setTab] = useState("Pending"); // Pending | Approved | Rejected | ALL
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [fromFilter, setFromFilter] = useState("");
  const [toFilter, setToFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawers & modals
  const [viewApp, setViewApp] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveRemarks, setApproveRemarks] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);

  const counts = useMemo(() => ({
    total: applications.length,
    pending: applications.filter((a) => a.status === "Pending").length,
    approved: applications.filter((a) => a.status === "Approved").length,
    rejected: applications.filter((a) => a.status === "Rejected").length,
  }), [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (tab !== "ALL" && a.status !== tab) return false;
      if (deptFilter && a.department !== deptFilter) return false;
      if (desigFilter && a.designation !== desigFilter) return false;
      if (typeFilter !== "ALL" && a.leaveType !== typeFilter) return false;
      if (fromFilter && a.fromDate < fromFilter) return false;
      if (toFilter && a.toDate > toFilter) return false;
      if (q && !`${a.appNo} ${a.empName} ${a.empCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [applications, tab, deptFilter, desigFilter, typeFilter, fromFilter, toFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const emptyMessage =
    tab === "Pending"
      ? "No leave applications pending approval."
      : tab === "Approved"
      ? "No approved leave applications found."
      : tab === "Rejected"
      ? "No rejected leave applications found."
      : "No leave applications found.";

  const confirmApprove = () => {
    if (!approveTarget) return;
    const now = new Date().toISOString().slice(0, 10);
    setApplications((prev) =>
      prev.map((a) =>
        a.id === approveTarget.id
          ? { ...a, status: "Approved", decidedBy: user?.name || "School Admin", decidedOn: now, remarks: approveRemarks.trim() }
          : a
      )
    );
    setToast({ type: "success", message: `Approved ${approveTarget.appNo} (temporary UI state only).` });
    setApproveTarget(null);
    setApproveRemarks("");
    setViewApp(null);
  };

  const confirmReject = () => {
    if (!rejectReason.trim()) {
      setRejectError("Reason for Rejection is required.");
      return;
    }
    const now = new Date().toISOString().slice(0, 10);
    setApplications((prev) =>
      prev.map((a) =>
        a.id === rejectTarget.id
          ? { ...a, status: "Rejected", decidedBy: user?.name || "School Admin", decidedOn: now, remarks: rejectReason.trim() }
          : a
      )
    );
    setToast({ type: "success", message: `Rejected ${rejectTarget.appNo} (temporary UI state only).` });
    setRejectTarget(null);
    setRejectReason("");
    setRejectError("");
    setViewApp(null);
  };

  return (
    <div className="lap-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .lap-page .lap-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .lap-page .lap-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .lap-page .lap-filter-card input, .lap-page .lap-filter-card select { height: 38px; box-sizing: border-box; }
        @media (max-width: 960px) { .lap-page .lap-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .lap-page .lap-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Leave Approval
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            {branchLabel} · Academic Year {yearLabel}
          </p>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="lap-kpi-grid">
        {[
          { k: "ALL", label: "Total Applications", val: counts.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: CalendarOff },
          { k: "Pending", label: "Pending Approval", val: counts.pending, bg: "#FFEDD5", color: "#EA580C", Icon: Clock },
          { k: "Approved", label: "Approved", val: counts.approved, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2 },
          { k: "Rejected", label: "Rejected", val: counts.rejected, bg: "#FEE2E2", color: "#DC2626", Icon: XCircle },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => { setTab(c.k); setPage(1); }}
            style={{
              ...cardStyle,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
              textAlign: "left",
              height: "100%",
              border: tab === c.k && c.k !== "ALL" ? "2px solid #2563EB" : "1px solid var(--border)",
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{c.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{c.val}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: c.bg, color: c.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <c.Icon size={19} />
            </div>
          </button>
        ))}
      </div>

      {/* 4 Internal Tabs */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "1px solid var(--border)" }}>
        {[
          ["Pending", `Pending Approval (${counts.pending})`],
          ["Approved", `Approved (${counts.approved})`],
          ["Rejected", `Rejected (${counts.rejected})`],
          ["ALL", `All Applications (${counts.total})`],
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => { setTab(id); setPage(1); }}
            style={{
              padding: "9px 15px",
              fontSize: 13,
              fontWeight: tab === id ? 700 : 500,
              color: tab === id ? "#2563EB" : "var(--muted)",
              background: "none",
              border: "none",
              borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="lap-filter-card" style={cardStyle}>
        <div className="lap-filter-grid">
          <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name, ID or app no..." /></div>
          <div><label style={labelStyle}>Department</label><SearchableSelect options={deptOptions} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" /></div>
          <div><label style={labelStyle}>Designation</label><SearchableSelect options={desigOptions} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} placeholder="All Designations" /></div>
          <div><label style={labelStyle}>Leave Type</label><Select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}><option value="ALL">All Types</option>{LEAVE_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></div>
          <div><label style={labelStyle}>From Date</label><Input type="date" value={fromFilter} onChange={(e) => { setFromFilter(e.target.value); setPage(1); }} /></div>
          <div><label style={labelStyle}>To Date</label><Input type="date" value={toFilter} onChange={(e) => { setToFilter(e.target.value); setPage(1); }} /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
          <Button variant="secondary" onClick={() => { setSearch(""); setDeptFilter(""); setDesigFilter(""); setTypeFilter("ALL"); setFromFilter(""); setToFilter(""); setPage(1); }}>Reset Filters</Button>
        </div>
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
              <th style={thStyle}>Application No.</th>
              <th style={thStyle}>Employee Name</th>
              <th style={thStyle}>Department</th>
              <th style={thStyle}>Leave Type</th>
              <th style={thStyle}>From Date</th>
              <th style={thStyle}>To Date</th>
              <th style={thStyle}>Total Days</th>
              <th style={thStyle}>Available Balance</th>
              <th style={thStyle}>Applied On</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={11} style={{ padding: 52, textAlign: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                    <CalendarOff size={36} color="#94A3B8" />
                    <div style={{ fontSize: 14.5, fontWeight: 700, color: "#17365D" }}>{emptyMessage}</div>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((a) => {
                const st = statusStyle(a.status);
                return (
                  <tr key={a.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{a.appNo}</td>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ width: 32, height: 32, borderRadius: "50%", background: a.avatarBg || "#DBEAFE", color: a.avatarColor || "#1D4ED8", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700 }}>{a.initials || "ST"}</span>
                        <div><div style={{ fontWeight: 600 }}>{a.empName}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{a.empCode}</div></div>
                      </div>
                    </td>
                    <td style={tdStyle}>{a.department}</td>
                    <td style={tdStyle}>{a.leaveType}</td>
                    <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{a.fromDate}</td>
                    <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{a.toDate}</td>
                    <td style={tdStyle}>{a.totalDays}</td>
                    <td style={tdStyle}>{a.availableBalance ?? "—"}</td>
                    <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{a.appliedOn}</td>
                    <td style={tdStyle}><span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: st.bg, color: st.color }}>{a.status}</span></td>
                    <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                      {a.status === "Pending" ? (
                        <div style={{ display: "inline-flex", gap: 4 }}>
                          <button type="button" title="View" style={iconBtnStyle} onClick={() => setViewApp(a)}><Eye size={13} /></button>
                          <button type="button" title="Approve" style={{ ...iconBtnStyle, background: "#DCFCE7", borderColor: "#86EFAC", color: "#15803D" }} onClick={() => { setApproveTarget(a); setApproveRemarks(""); }}><Check size={13} /></button>
                          <button type="button" title="Reject" style={{ ...iconBtnStyle, background: "#FEE2E2", borderColor: "#FCA5A5", color: "#B91C1C" }} onClick={() => { setRejectTarget(a); setRejectReason(""); setRejectError(""); }}><X size={13} /></button>
                        </div>
                      ) : (
                        <Button variant="secondary" onClick={() => setViewApp(a)}><Eye size={12} /> View Details</Button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div style={{ padding: "12px 16px" }}>
            <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
          </div>
        )}
      </div>

      {/* View Details Drawer */}
      <SideDrawer open={Boolean(viewApp)} onClose={() => setViewApp(null)} title={viewApp ? `Leave Request — ${viewApp.appNo}` : "Leave Details"}>
        {viewApp && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 12.5 }}>
            <div style={subBoxStyle}>
              <div style={subTitleStyle}>Section A — Employee Information</div>
              <div style={grid2Style}>
                <div><strong>Name:</strong> {viewApp.empName}</div>
                <div><strong>Employee ID:</strong> {viewApp.empCode}</div>
                <div><strong>Department:</strong> {viewApp.department}</div>
                <div><strong>Designation:</strong> {viewApp.designation || "—"}</div>
                <div><strong>Staff Type:</strong> {viewApp.staffType || "—"}</div>
              </div>
            </div>
            <div style={subBoxStyle}>
              <div style={subTitleStyle}>Section B — Leave Information</div>
              <div style={grid2Style}>
                <div><strong>Application No:</strong> {viewApp.appNo}</div>
                <div><strong>Applied Date:</strong> {viewApp.appliedOn}</div>
                <div><strong>Leave Type:</strong> {viewApp.leaveType}</div>
                <div><strong>Duration:</strong> {viewApp.duration || "Full Day"}</div>
                <div><strong>From Date:</strong> {viewApp.fromDate}</div>
                <div><strong>To Date:</strong> {viewApp.toDate}</div>
                <div><strong>Requested Days:</strong> {viewApp.totalDays}</div>
                {viewApp.duration === "Half Day" && <div><strong>Session:</strong> {viewApp.halfDaySlot || "—"}</div>}
                <div style={{ gridColumn: "1 / -1" }}><strong>Reason:</strong> {viewApp.reason || "—"}</div>
              </div>
            </div>
            <div style={{ ...subBoxStyle, background: "#EFF6FF", borderColor: "#BFDBFE" }}>
              <div style={subTitleStyle}>Section C — Leave Balance Summary</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                {[["Allocated", "—"], ["Used", "—"], ["Available", viewApp.availableBalance ?? "—"], ["Requested", viewApp.totalDays]].map(([k, v]) => (
                  <div key={k}><div style={{ fontSize: 11, color: "#475569" }}>{k}</div><strong style={{ fontSize: 14 }}>{v}</strong></div>
                ))}
              </div>
            </div>
            <div style={subBoxStyle}>
              <div style={subTitleStyle}>Section D — Supporting Documents</div>
              <div style={{ color: "var(--muted)" }}>{viewApp.docName || "No supporting document attached."}</div>
            </div>
            {viewApp.status !== "Pending" && (
              <div style={subBoxStyle}>
                <div style={subTitleStyle}>Section E — Approval Details</div>
                <div style={grid2Style}>
                  <div><strong>Status:</strong> {viewApp.status}</div>
                  <div><strong>By:</strong> {viewApp.decidedBy || "—"}</div>
                  <div><strong>Date:</strong> {viewApp.decidedOn || "—"}</div>
                  <div style={{ gridColumn: "1 / -1" }}><strong>Remarks:</strong> {viewApp.remarks || "—"}</div>
                </div>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" onClick={() => setViewApp(null)}>Close</Button>
              {viewApp.status === "Pending" && (
                <>
                  <button type="button" onClick={() => { setRejectTarget(viewApp); setRejectReason(""); setRejectError(""); }} style={redBtnStyle}>Reject</button>
                  <button type="button" onClick={() => { setApproveTarget(viewApp); setApproveRemarks(""); }} style={greenBtnStyle}>Approve</button>
                </>
              )}
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Approve Modal */}
      {approveTarget && (
        <div style={modalOverlayStyle} onClick={() => setApproveTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 430 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#15803D", fontSize: 17 }}>Approve Leave Application</h3>
            <p style={{ margin: "0 0 10px", fontSize: 13, color: "#475569" }}>Are you sure you want to approve this leave application?</p>
            <div style={{ ...subBoxStyle, fontSize: 12.5, marginBottom: 10 }}>
              <div><strong>Employee:</strong> {approveTarget.empName}</div>
              <div><strong>Leave Type:</strong> {approveTarget.leaveType}</div>
              <div><strong>Dates:</strong> {approveTarget.fromDate} to {approveTarget.toDate} ({approveTarget.totalDays} day(s))</div>
              <div><strong>Available Balance:</strong> {approveTarget.availableBalance ?? "—"}</div>
            </div>
            <div><label style={labelStyle}>Remarks (Optional)</label><Textarea rows={2} value={approveRemarks} onChange={(e) => setApproveRemarks(e.target.value)} /></div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setApproveTarget(null)}>Cancel</Button>
              <button type="button" onClick={confirmApprove} style={greenBtnStyle}>Confirm Approval</button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div style={modalOverlayStyle} onClick={() => setRejectTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 430 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#B91C1C", fontSize: 17 }}>Reject Leave Application</h3>
            <div style={{ ...subBoxStyle, fontSize: 12.5, marginBottom: 10 }}>
              <div><strong>Employee:</strong> {rejectTarget.empName}</div>
              <div><strong>Leave Type:</strong> {rejectTarget.leaveType}</div>
              <div><strong>Dates:</strong> {rejectTarget.fromDate} to {rejectTarget.toDate} ({rejectTarget.totalDays} day(s))</div>
            </div>
            {rejectError && <div style={{ ...errorBoxStyle, marginBottom: 8 }}>{rejectError}</div>}
            <div><label style={labelStyle}>Reason for Rejection <span style={{ color: "#DC2626" }}>*</span></label><Textarea rows={3} value={rejectReason} onChange={(e) => { setRejectReason(e.target.value); setRejectError(""); }} placeholder="Enter reason for rejection..." /></div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <button type="button" onClick={confirmReject} style={redBtnStyle}>Confirm Rejection</button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const subBoxStyle = { background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12 };
const subTitleStyle = { fontSize: 12.5, fontWeight: 700, color: "#17365D", marginBottom: 8 };
const grid2Style = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const greenBtnStyle = { padding: "8px 14px", borderRadius: 8, border: "none", background: "#16A34A", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" };
const redBtnStyle = { padding: "8px 14px", borderRadius: 8, border: "none", background: "#DC2626", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer" };
const errorBoxStyle = { background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 8, padding: "8px 10px", fontSize: 12.5 };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
