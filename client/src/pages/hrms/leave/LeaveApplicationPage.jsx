import React, { useMemo, useState } from "react";
import {
  CalendarOff,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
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
import { MOCK_DEPARTMENTS, MOCK_LEAVE_APPLICATIONS, MOCK_STAFF } from "../../../data/hrmsMockData.js";

const LEAVE_TYPE_OPTIONS = [
  "Casual Leave (CL)",
  "Sick Leave (SL)",
  "Earned Leave (EL)",
  "Maternity / Paternity Leave",
  "Leave Without Pay (LWP)",
];

const EMPTY_APP = {
  id: "",
  appNo: "",
  employeeId: "",
  leaveType: "",
  duration: "Full Day", // Full Day | Half Day
  fromDate: "",
  toDate: "",
  halfDayDate: "",
  halfDaySlot: "First Half",
  reason: "",
  docName: "",
  docUrl: "",
  docType: "",
};

function calcDisplayDays(f) {
  if (f.duration === "Half Day") return f.halfDayDate ? 0.5 : 0;
  if (!f.fromDate || !f.toDate) return 0;
  const a = new Date(`${f.fromDate}T00:00:00`);
  const b = new Date(`${f.toDate}T00:00:00`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || b < a) return 0;
  return Math.floor((b - a) / 86_400_000) + 1;
}

function statusColors(st) {
  if (st === "Approved") return { bg: "#DCFCE7", color: "#15803D" };
  if (st === "Rejected") return { bg: "#FEE2E2", color: "#B91C1C" };
  if (st === "Cancelled") return { bg: "#F1F5F9", color: "#475569" };
  return { bg: "#FFEDD5", color: "#C2410C" };
}

export default function LeaveApplicationPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void activeBranch; void activeYear; void academicYears; void user; void permissions;

  // Temporary React state pre-seeded with demo mock data for UI preview
  const [applications, setApplications] = useState(() => MOCK_LEAVE_APPLICATIONS);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromFilter, setFromFilter] = useState("");
  const [toFilter, setToFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawers & modals
  const [drawer, setDrawer] = useState({ open: false, mode: "add", form: EMPTY_APP });
  const [submitConfirm, setSubmitConfirm] = useState(false);
  const [viewApp, setViewApp] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const empOptions = useMemo(() => MOCK_STAFF.map((s) => ({ value: s.id, label: s.name, subtitle: `${s.employeeId} · ${s.department}` })), []);
  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const selectedEmp = useMemo(() => MOCK_STAFF.find((s) => s.id === drawer.form.employeeId) || null, [drawer.form.employeeId]);

  const counts = useMemo(() => ({
    total: applications.length,
    pending: applications.filter((a) => a.status === "Pending").length,
    approved: applications.filter((a) => a.status === "Approved").length,
    rejected: applications.filter((a) => a.status === "Rejected").length,
  }), [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (deptFilter && a.department !== deptFilter) return false;
      if (typeFilter !== "ALL" && a.leaveType !== typeFilter) return false;
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (fromFilter && a.fromDate < fromFilter) return false;
      if (toFilter && a.toDate > toFilter) return false;
      if (q && !`${a.appNo} ${a.empName} ${a.empCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [applications, deptFilter, typeFilter, statusFilter, fromFilter, toFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openApply = () => {
    setFormError("");
    setDrawer({ open: true, mode: "add", form: { ...EMPTY_APP } });
  };

  const openEdit = (app) => {
    setFormError("");
    setDrawer({ open: true, mode: "edit", form: { ...app } });
  };

  const handleRequestSubmit = () => {
    const f = drawer.form;
    const days = calcDisplayDays(f);
    if (!f.employeeId || !f.leaveType || days <= 0 || !f.reason.trim()) {
      setFormError("Please fill employee, leave type, valid date(s), and reason.");
      return;
    }
    setFormError("");
    setSubmitConfirm(true);
  };

  const confirmSubmitUI = () => {
    const f = drawer.form;
    const emp = MOCK_STAFF.find((s) => s.id === f.employeeId);
    const days = calcDisplayDays(f);
    const fromDate = f.duration === "Half Day" ? f.halfDayDate : f.fromDate;
    const toDate = f.duration === "Half Day" ? f.halfDayDate : f.toDate;
    const isEdit = drawer.mode === "edit";
    const record = {
      ...f,
      id: f.id || `la-${Date.now().toString(36)}`,
      appNo: f.appNo || `LV-2026-${String(applications.length + 1).padStart(4, "0")}`,
      empName: emp?.name || "—",
      empCode: emp?.employeeId || "—",
      initials: emp?.initials || "ST",
      avatarBg: emp?.avatarBg || "#DBEAFE",
      avatarColor: emp?.avatarColor || "#1D4ED8",
      department: emp?.department || "—",
      fromDate,
      toDate,
      totalDays: days,
      appliedOn: f.appliedOn || new Date().toISOString().slice(0, 10),
      status: f.status || "Pending",
    };
    setApplications((prev) => (isEdit ? prev.map((x) => (x.id === record.id ? record : x)) : [record, ...prev]));
    setSubmitConfirm(false);
    setDrawer({ open: false, mode: "add", form: EMPTY_APP });
    setToast({ type: "success", message: `Application ${isEdit ? "updated" : "recorded"} in temporary UI state (pending backend).` });
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    setApplications((prev) => prev.map((x) => (x.id === cancelTarget.id ? { ...x, status: "Cancelled" } : x)));
    setToast({ type: "success", message: `${cancelTarget.appNo} marked Cancelled (UI session state).` });
    setCancelTarget(null);
  };

  const reqDays = calcDisplayDays(drawer.form);

  return (
    <div className="la-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .la-page .la-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .la-page .la-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .la-page .la-filter-card input, .la-page .la-filter-card select { height: 38px; box-sizing: border-box; }
        @media (max-width: 960px) { .la-page .la-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .la-page .la-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Leave Application
        </h1>
        <Button variant="primary" onClick={openApply}><Plus size={14} /> Apply Leave</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="la-kpi-grid">
        {[
          { k: "ALL", label: "Total Applications", val: counts.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: CalendarOff },
          { k: "Pending", label: "Pending Approval", val: counts.pending, bg: "#FFEDD5", color: "#EA580C", Icon: Clock },
          { k: "Approved", label: "Approved", val: counts.approved, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2 },
          { k: "Rejected", label: "Rejected", val: counts.rejected, bg: "#FEE2E2", color: "#DC2626", Icon: XCircle },
        ].map((c) => (
          <button key={c.label} type="button" onClick={() => { setStatusFilter(c.k); setPage(1); }} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left", height: "100%", border: c.k !== "ALL" && statusFilter === c.k ? "2px solid #2563EB" : "1px solid var(--border)" }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{c.label}</div><div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{c.val}</div></div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: c.bg, color: c.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><c.Icon size={19} /></div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="la-filter-card" style={cardStyle}>
        <div className="la-filter-grid">
          <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name or employee ID..." /></div>
          <div><label style={labelStyle}>Department</label><SearchableSelect options={deptOptions} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" /></div>
          <div><label style={labelStyle}>Leave Type</label><Select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}><option value="ALL">All Types</option>{LEAVE_TYPE_OPTIONS.map((t) => <option key={t}>{t}</option>)}</Select></div>
          <div><label style={labelStyle}>Application Status</label><Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}><option value="ALL">All</option><option>Pending</option><option>Approved</option><option>Rejected</option><option>Cancelled</option></Select></div>
          <div><label style={labelStyle}>From Date</label><Input type="date" value={fromFilter} onChange={(e) => { setFromFilter(e.target.value); setPage(1); }} /></div>
          <div><label style={labelStyle}>To Date</label><Input type="date" value={toFilter} onChange={(e) => { setToFilter(e.target.value); setPage(1); }} /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
          <Button variant="secondary" onClick={() => { setSearch(""); setDeptFilter(""); setTypeFilter("ALL"); setStatusFilter("ALL"); setFromFilter(""); setToFilter(""); setPage(1); }}><RotateCcw size={13} /> Reset Filters</Button>
        </div>
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
              <th style={thStyle}>Application No.</th><th style={thStyle}>Employee Name</th><th style={thStyle}>Department</th><th style={thStyle}>Leave Type</th><th style={thStyle}>From Date</th><th style={thStyle}>To Date</th><th style={thStyle}>Total Days</th><th style={thStyle}>Applied On</th><th style={thStyle}>Status</th><th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ padding: 52, textAlign: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    <CalendarOff size={36} color="#94A3B8" />
                    <div style={{ fontSize: 15, fontWeight: 700, color: "#17365D" }}>No leave applications found.</div>
                    <Button variant="primary" onClick={openApply}><Plus size={14} /> Apply Leave</Button>
                  </div>
                </td>
              </tr>
            ) : paged.map((a) => {
              const sc = statusColors(a.status);
              return (
                <tr key={a.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{a.appNo}</td>
                  <td style={tdStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ width: 32, height: 32, borderRadius: "50%", background: a.avatarBg, color: a.avatarColor, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700, flexShrink: 0 }}>{a.initials}</span>
                      <div><div style={{ fontWeight: 600, color: "#0F172A" }}>{a.empName}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{a.empCode}</div></div>
                    </div>
                  </td>
                  <td style={tdStyle}>{a.department}</td>
                  <td style={tdStyle}>{a.leaveType}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{a.fromDate}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{a.toDate}</td>
                  <td style={tdStyle}>{a.totalDays}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{a.appliedOn}</td>
                  <td style={tdStyle}><span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: sc.bg, color: sc.color }}>{a.status}</span></td>
                  <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button type="button" title="View" style={iconBtnStyle} onClick={() => setViewApp(a)}><Eye size={13} /></button>
                      {a.status === "Pending" && (
                        <>
                          <button type="button" title="Edit" style={iconBtnStyle} onClick={() => openEdit(a)}><Pencil size={13} /></button>
                          <button type="button" title="Cancel Application" style={iconBtnStyle} onClick={() => setCancelTarget(a)}><Trash2 size={13} color="#DC2626" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div style={{ padding: "12px 16px" }}>
            <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
          </div>
        )}
      </div>

      {/* Apply / Edit Leave Drawer */}
      <SideDrawer open={drawer.open} onClose={() => setDrawer({ open: false, mode: "add", form: EMPTY_APP })} title={drawer.mode === "edit" ? "Edit Leave Application" : "Apply Leave"}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {formError && <div style={errorBoxStyle}>{formError}</div>}

          <div style={subBoxStyle}>
            <div style={subTitleStyle}>Section A — Employee Details</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Select Employee <Req /></label>
                <SearchableSelect options={empOptions} value={drawer.form.employeeId} onChange={(v) => setDrawer((s) => ({ ...s, form: { ...s.form, employeeId: v } }))} placeholder="Search employee..." />
              </div>
              <div><label style={labelStyle}>Employee ID</label><Input readOnly disabled value={selectedEmp?.employeeId || "—"} /></div>
              <div><label style={labelStyle}>Department</label><Input readOnly disabled value={selectedEmp?.department || "—"} /></div>
              <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Designation</label><Input readOnly disabled value={selectedEmp?.designation || "—"} /></div>
            </div>
          </div>

          <div style={subBoxStyle}>
            <div style={subTitleStyle}>Section B — Leave Details</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Leave Type <Req /></label>
                <Select value={drawer.form.leaveType} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, leaveType: e.target.value } }))}>
                  <option value="">Select leave type</option>
                  {LEAVE_TYPE_OPTIONS.map((t) => <option key={t}>{t}</option>)}
                </Select>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Leave Duration <Req /></label>
                <Select value={drawer.form.duration} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, duration: e.target.value } }))}>
                  <option>Full Day</option>
                  <option>Half Day</option>
                </Select>
              </div>
              {drawer.form.duration === "Half Day" ? (
                <>
                  <div><label style={labelStyle}>Leave Date <Req /></label><Input type="date" value={drawer.form.halfDayDate} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, halfDayDate: e.target.value } }))} /></div>
                  <div><label style={labelStyle}>Session</label><Select value={drawer.form.halfDaySlot} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, halfDaySlot: e.target.value } }))}><option>First Half</option><option>Second Half</option></Select></div>
                </>
              ) : (
                <>
                  <div><label style={labelStyle}>From Date <Req /></label><Input type="date" value={drawer.form.fromDate} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, fromDate: e.target.value } }))} /></div>
                  <div><label style={labelStyle}>To Date <Req /></label><Input type="date" value={drawer.form.toDate} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, toDate: e.target.value } }))} /></div>
                </>
              )}
              <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Total Days</label><Input readOnly disabled value={reqDays || "—"} /></div>
              <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Reason for Leave <Req /></label><Textarea rows={3} value={drawer.form.reason} onChange={(e) => setDrawer((s) => ({ ...s, form: { ...s.form, reason: e.target.value } }))} placeholder="Enter reason..." /></div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Supporting Document (Optional)</label>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 8, border: "1px solid var(--border)", background: "#fff", fontSize: 12.5, fontWeight: 600, color: "#1D4ED8", cursor: "pointer" }}>
                    <Upload size={13} /> Upload Document
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{ display: "none" }} onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setDrawer((s) => ({ ...s, form: { ...s.form, docName: file.name, docUrl: URL.createObjectURL(file), docType: file.type } }));
                    }} />
                  </label>
                  {drawer.form.docName && (
                    <>
                      <span style={{ fontSize: 12, color: "#475569" }}>{drawer.form.docName}</span>
                      <button type="button" style={iconBtnStyle} title="Preview" onClick={() => setPreviewFile({ name: drawer.form.docName, url: drawer.form.docUrl, type: drawer.form.docType })}><Eye size={13} /></button>
                      <button type="button" style={iconBtnStyle} title="Remove" onClick={() => setDrawer((s) => ({ ...s, form: { ...s.form, docName: "", docUrl: "", docType: "" } }))}><Trash2 size={13} color="#DC2626" /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {drawer.form.leaveType && (
            <div style={{ ...subBoxStyle, background: "#EFF6FF", borderColor: "#BFDBFE" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#1E3A8A", marginBottom: 6 }}>Leave Balance Preview</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, fontSize: 11.5 }}>
                <div><div style={{ color: "#475569" }}>Allocated</div><strong style={{ fontSize: 14 }}>—</strong></div>
                <div><div style={{ color: "#475569" }}>Used</div><strong style={{ fontSize: 14 }}>—</strong></div>
                <div><div style={{ color: "#475569" }}>Available</div><strong style={{ fontSize: 14 }}>—</strong></div>
                <div><div style={{ color: "#475569" }}>Requested</div><strong style={{ fontSize: 14, color: "#1D4ED8" }}>{reqDays || 0}</strong></div>
              </div>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 8, borderTop: "1px solid var(--border)" }}>
            <Button variant="secondary" onClick={() => setDrawer({ open: false, mode: "add", form: EMPTY_APP })}>Cancel</Button>
            <Button variant="primary" onClick={handleRequestSubmit}>{drawer.mode === "edit" ? "Update Application" : "Submit Application"}</Button>
          </div>
        </div>
      </SideDrawer>

      {/* View Application Drawer */}
      <SideDrawer open={Boolean(viewApp)} onClose={() => setViewApp(null)} title={viewApp ? `Application ${viewApp.appNo}` : "Application Details"}>
        {viewApp && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
            <div style={{ ...subBoxStyle, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div><strong>Employee:</strong> {viewApp.empName}</div>
              <div><strong>Employee ID:</strong> {viewApp.empCode}</div>
              <div><strong>Department:</strong> {viewApp.department}</div>
              <div><strong>Leave Type:</strong> {viewApp.leaveType}</div>
              <div><strong>From:</strong> {viewApp.fromDate}</div>
              <div><strong>To:</strong> {viewApp.toDate}</div>
              <div><strong>Total Days:</strong> {viewApp.totalDays}</div>
              <div><strong>Status:</strong> {viewApp.status}</div>
              <div style={{ gridColumn: "1 / -1" }}><strong>Reason:</strong> {viewApp.reason}</div>
              {viewApp.docName && <div style={{ gridColumn: "1 / -1" }}><strong>Document:</strong> {viewApp.docName}</div>}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="secondary" onClick={() => setViewApp(null)}>Close</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Submit Confirmation Modal */}
      {submitConfirm && (
        <div style={modalOverlayStyle} onClick={() => setSubmitConfirm(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D" }}>Confirm Leave Application (UI Preview)</h3>
            <div style={{ ...subBoxStyle, fontSize: 12.5, display: "grid", gap: 4 }}>
              <div><strong>Employee:</strong> {selectedEmp?.name || "—"}</div>
              <div><strong>Leave Type:</strong> {drawer.form.leaveType}</div>
              <div><strong>Duration:</strong> {drawer.form.duration}</div>
              <div><strong>Dates:</strong> {drawer.form.duration === "Half Day" ? `${drawer.form.halfDayDate} (${drawer.form.halfDaySlot})` : `${drawer.form.fromDate} to ${drawer.form.toDate}`}</div>
              <div><strong>Requested Days:</strong> {reqDays}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setSubmitConfirm(false)}>Back</Button>
              <Button variant="primary" onClick={confirmSubmitUI}>Confirm (UI Only)</Button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div style={modalOverlayStyle} onClick={() => setCancelTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Cancel Leave Application</h3>
            <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>Are you sure you want to cancel this leave application?</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setCancelTarget(null)}>Go Back</Button>
              <Button variant="primary" onClick={confirmCancel}>Confirm Cancellation</Button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewFile && (
        <div style={modalOverlayStyle} onClick={() => setPreviewFile(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: "#17365D", fontSize: 16 }}>{previewFile.name}</h3>
              <button type="button" style={iconBtnStyle} onClick={() => setPreviewFile(null)}><X size={14} /></button>
            </div>
            {String(previewFile.type || "").startsWith("image/") ? (
              <img src={previewFile.url} alt={previewFile.name} style={{ width: "100%", maxHeight: 460, objectFit: "contain", borderRadius: 8 }} />
            ) : String(previewFile.type || "") === "application/pdf" ? (
              <iframe title={previewFile.name} src={previewFile.url} style={{ width: "100%", height: 460, border: "1px solid var(--border)", borderRadius: 8 }} />
            ) : (
              <div style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}><FileText size={30} /><p>Preview unavailable.</p></div>
            )}
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function Req() { return <span style={{ color: "#DC2626" }}>*</span>; }

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const subBoxStyle = { background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12 };
const subTitleStyle = { fontSize: 12.5, fontWeight: 700, color: "#17365D", marginBottom: 8 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const errorBoxStyle = { background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 8, padding: "8px 10px", fontSize: 12.5 };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
