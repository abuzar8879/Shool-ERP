import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarOff,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import { getEnrolledStudents, subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import {
  approveLeaveApplication,
  getLeaveApplications,
  rejectLeaveApplication,
  subscribeLeaveStore,
} from "../../data/studentLeaveStore.js";

function statusTone(status) {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "red";
  return "amber";
}

function statusLabel(status) {
  if (status === "APPROVED") return "Approved";
  if (status === "REJECTED") return "Rejected";
  return "Pending";
}

export default function LeaveManagementPage({ activeSchool, activeBranch, activeYear, user }) {
  const [stuTick, setStuTick] = useState(0);
  const [leaveTick, setLeaveTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStuTick((t) => t + 1)), []);
  useEffect(() => subscribeLeaveStore(() => setLeaveTick((t) => t + 1)), []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool, activeBranch, activeYear]
  );

  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";
  const actorName = user?.username || "School Admin";

  const students = useMemo(() => getEnrolledStudents(), [stuTick]);
  const studentMap = useMemo(() => new Map(students.map((s) => [String(s.id), s])), [students]);

  const applications = useMemo(() => getLeaveApplications(scope), [scope, leaveTick]);

  const [tab, setTab] = useState("ALL"); // ALL | PENDING | HISTORY
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedPendingId, setSelectedPendingId] = useState("");
  const [decisionNote, setDecisionNote] = useState("");
  const [confirmAction, setConfirmAction] = useState(null); // { type: "APPROVE" | "REJECT", app }
  const [viewModalApp, setViewModalApp] = useState(null);
  const [toast, setToast] = useState("");

  const counts = useMemo(() => {
    const total = applications.length;
    const pending = applications.filter((a) => a.status === "PENDING").length;
    const approved = applications.filter((a) => a.status === "APPROVED").length;
    const rejected = applications.filter((a) => a.status === "REJECTED").length;
    return { total, pending, approved, rejected };
  }, [applications]);

  const classOptions = useMemo(() => {
    const s = new Set(applications.map((a) => a.className).filter(Boolean));
    students.forEach((st) => st.className && s.add(st.className));
    return Array.from(s);
  }, [applications, students]);

  const sectionOptions = useMemo(() => {
    const list = classFilter ? students.filter((st) => st.className === classFilter) : students;
    return Array.from(new Set(list.map((st) => st.section).filter(Boolean))).sort();
  }, [students, classFilter]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (tab === "HISTORY" && a.status === "PENDING") return false;
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (classFilter && a.className !== classFilter) return false;
      if (sectionFilter && a.section !== sectionFilter) return false;
      if (fromDate && a.toDate < fromDate) return false;
      if (toDate && a.fromDate > toDate) return false;
      if (q && !a.studentName.toLowerCase().includes(q) && !a.admissionNo.toLowerCase().includes(q) && !a.applicationNo.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [applications, tab, statusFilter, classFilter, sectionFilter, fromDate, toDate, search]);

  const pendingQueue = useMemo(() => applications.filter((a) => a.status === "PENDING"), [applications]);
  const selectedPending = pendingQueue.find((a) => a.id === selectedPendingId) || pendingQueue[0] || null;

  useEffect(() => {
    if (selectedPending && selectedPending.id !== selectedPendingId) {
      setSelectedPendingId(selectedPending.id);
      setDecisionNote("");
    }
  }, [selectedPending, selectedPendingId]);

  function resetFilters() {
    setSearch("");
    setClassFilter("");
    setSectionFilter("");
    setFromDate("");
    setToDate("");
    setStatusFilter("ALL");
  }

  function handleConfirmDecision() {
    if (!confirmAction) return;
    const { type, app } = confirmAction;
    try {
      if (type === "APPROVE") {
        approveLeaveApplication(app.id, { decisionBy: actorName, decisionNote });
        setToast(`Approved leave ${app.applicationNo} for ${app.studentName}. Attendance updated.`);
      } else {
        rejectLeaveApplication(app.id, { decisionBy: actorName, decisionNote });
        setToast(`Rejected leave ${app.applicationNo} for ${app.studentName}.`);
      }
      setConfirmAction(null);
      setDecisionNote("");
      setSelectedPendingId("");
    } catch (err) {
      setToast(err.message);
      setConfirmAction(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Leave Management
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {branchName} · Academic Year {yearName}
        </p>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Applications", value: counts.total, bg: "var(--primary-soft)", color: "var(--primary)", Icon: CalendarOff, onClick: () => { setTab("ALL"); setStatusFilter("ALL"); } },
          { label: "Pending Approval", value: counts.pending, bg: "var(--warning-bg)", color: "var(--warning)", Icon: Clock, onClick: () => setTab("PENDING") },
          { label: "Approved", value: counts.approved, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2, onClick: () => { setTab("HISTORY"); setStatusFilter("APPROVED"); } },
          { label: "Rejected", value: counts.rejected, bg: "#FEE2E2", color: "#DC2626", Icon: XCircle, onClick: () => { setTab("HISTORY"); setStatusFilter("REJECTED"); } },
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

      {/* 3 Internal Tabs */}
      <div style={{ display: "inline-flex", gap: 6, background: "#E2E8F0", padding: 4, borderRadius: 10, width: "fit-content", flexWrap: "wrap" }}>
        {[
          { id: "ALL", label: "Leave Applications" },
          { id: "PENDING", label: `Pending Approval (${counts.pending})` },
          { id: "HISTORY", label: "Leave History" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setStatusFilter("ALL");
            }}
            style={{
              border: 0,
              borderRadius: 7,
              padding: "7px 15px",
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

      {tab === "PENDING" ? (
        /* TAB 2 — Two-column Pending Approval */
        pendingQueue.length === 0 ? (
          <section className="ps-card" style={{ padding: 44, textAlign: "center", color: "var(--text-secondary)" }}>
            No pending leave applications to review.
          </section>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(260px, 38%) 1fr", gap: 14, alignItems: "start" }}>
            {/* Left queue */}
            <section className="ps-card" style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ padding: "4px 6px", fontSize: 12, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                Pending Queue ({pendingQueue.length})
              </div>
              {pendingQueue.map((app) => {
                const active = selectedPending?.id === app.id;
                const stu = studentMap.get(String(app.studentId));
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => { setSelectedPendingId(app.id); setDecisionNote(""); }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: 12,
                      borderRadius: 10,
                      border: `1.5px solid ${active ? "var(--primary)" : "var(--border)"}`,
                      background: active ? "var(--primary-soft)" : "#FFFFFF",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ width: 36, height: 36, borderRadius: "9999px", background: stu?.avatarBg || "#DBEAFE", color: stu?.avatarColor || "#1D4ED8", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
                      {stu?.initials || app.studentName.slice(0, 2).toUpperCase()}
                    </span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <strong style={{ display: "block", fontSize: 13.5, color: "var(--heading)" }}>{app.studentName}</strong>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                        {app.admissionNo} · {app.className}-{app.section}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--primary)", fontWeight: 600, marginTop: 2 }}>
                        {app.fromDate === app.toDate ? app.fromDate : `${app.fromDate} → ${app.toDate}`} ({app.totalDays} day{app.totalDays === 1 ? "" : "s"})
                      </div>
                    </div>
                  </button>
                );
              })}
            </section>

            {/* Right review panel */}
            {selectedPending && (
              <section className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", paddingBottom: 12, borderBottom: "1px solid var(--border)" }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>{selectedPending.studentName}</h2>
                    <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                      {selectedPending.applicationNo} · {selectedPending.admissionNo} · {selectedPending.className} - {selectedPending.section}
                    </span>
                  </div>
                  <StatusBadge tone="amber">Pending</StatusBadge>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, fontSize: 13 }}>
                  <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Parent / Guardian</span><strong>{selectedPending.parentName}</strong></div>
                  <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Leave From</span><strong>{selectedPending.fromDate}</strong></div>
                  <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Leave To</span><strong>{selectedPending.toDate}</strong></div>
                  <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Total Days</span><strong>{selectedPending.totalDays} day{selectedPending.totalDays === 1 ? "" : "s"}</strong></div>
                </div>

                <div style={{ padding: 12, borderRadius: 8, background: "#F8FAFC", border: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", marginBottom: 4 }}>Reason for Leave</div>
                  <div style={{ fontSize: 13.5, color: "var(--text-primary)", lineHeight: 1.5 }}>{selectedPending.reason}</div>
                </div>

                <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Decision Note (required when rejecting)</span>
                  <textarea
                    rows={3}
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Add an approval remark or mandatory rejection reason..."
                    style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontFamily: "inherit", fontSize: 13.5, resize: "vertical" }}
                  />
                </label>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <Button
                    variant="secondary"
                    icon={<XCircle size={15} color="#DC2626" />}
                    onClick={() => {
                      if (!decisionNote.trim()) {
                        setToast("Please enter a rejection reason in the Decision Note field first.");
                        return;
                      }
                      setConfirmAction({ type: "REJECT", app: selectedPending });
                    }}
                  >
                    Reject
                  </Button>
                  <Button
                    variant="primary"
                    icon={<CheckCircle2 size={15} />}
                    onClick={() => setConfirmAction({ type: "APPROVE", app: selectedPending })}
                  >
                    Approve Leave
                  </Button>
                </div>
              </section>
            )}
          </div>
        )
      ) : (
        /* TAB 1 & TAB 3 — Applications / History Table */
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: 12, borderBottom: "1px solid var(--border)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8, alignItems: "center" }}>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student or adm no..." style={{ paddingLeft: 30 }} />
            </div>
            <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter(""); }}>
              <option value="">All Classes</option>
              {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} disabled={!classFilter}>
              <option value="">All Sections</option>
              {sectionOptions.map((s) => <option key={s} value={s}>Sec {s}</option>)}
            </Select>
            <Input type="date" aria-label="From date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            <Input type="date" aria-label="To date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Statuses</option>
              {tab === "ALL" && <option value="PENDING">Pending</option>}
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </Select>
            <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={resetFilters}>Reset Filters</Button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Application No.</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Student Name</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Class &amp; Sec</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Leave Dates</th>
                  <th style={{ textAlign: "center", padding: "11px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Days</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Status</th>
                  {tab === "HISTORY" && (
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Decision By</th>
                  )}
                  <th style={{ textAlign: "right", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApps.length === 0 ? (
                  <tr>
                    <td colSpan={tab === "HISTORY" ? 8 : 7} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                      No leave applications match the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredApps.map((app) => (
                    <tr key={app.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 16px", fontFamily: "monospace", fontWeight: 600 }}>{app.applicationNo}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <strong style={{ color: "var(--heading)", display: "block" }}>{app.studentName}</strong>
                        <span style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{app.admissionNo}</span>
                      </td>
                      <td style={{ padding: "10px 12px" }}>{app.className} - {app.section}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>
                        {app.fromDate === app.toDate ? app.fromDate : `${app.fromDate} → ${app.toDate}`}
                      </td>
                      <td style={{ padding: "10px 10px", textAlign: "center", fontWeight: 600 }}>{app.totalDays}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <StatusBadge tone={statusTone(app.status)}>{statusLabel(app.status)}</StatusBadge>
                      </td>
                      {tab === "HISTORY" && (
                        <td style={{ padding: "10px 12px", fontSize: 12.5, color: "var(--text-secondary)" }}>
                          {app.decisionBy || "—"}
                        </td>
                      )}
                      <td style={{ padding: "10px 16px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setViewModalApp(app)}>
                            View
                          </Button>
                          {app.status === "PENDING" && tab === "ALL" && (
                            <Button size="sm" variant="primary" onClick={() => { setSelectedPendingId(app.id); setTab("PENDING"); }}>
                              Review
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

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmAction(null); }}>
          <div className="ps-modal" style={{ maxWidth: 440, width: "92vw", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
                {confirmAction.type === "APPROVE" ? "Confirm Leave Approval" : "Confirm Leave Rejection"}
              </h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setConfirmAction(null)} />
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {confirmAction.type === "APPROVE" ? "Approve" : "Reject"} leave application <strong>{confirmAction.app.applicationNo}</strong> for <strong>{confirmAction.app.studentName}</strong> ({confirmAction.app.fromDate} to {confirmAction.app.toDate})?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleConfirmDecision}>
                {confirmAction.type === "APPROVE" ? "Confirm Approve" : "Confirm Reject"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewModalApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewModalApp(null); }}>
          <div className="ps-modal" style={{ maxWidth: 480, width: "92vw", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>{viewModalApp.applicationNo}</h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setViewModalApp(null)} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
              <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Student</span><strong>{viewModalApp.studentName}</strong></div>
              <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Class &amp; Section</span><strong>{viewModalApp.className}-{viewModalApp.section}</strong></div>
              <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Dates</span><strong>{viewModalApp.fromDate} → {viewModalApp.toDate} ({viewModalApp.totalDays}d)</strong></div>
              <div><span style={{ color: "var(--text-secondary)", display: "block", fontSize: 11.5 }}>Status</span><StatusBadge tone={statusTone(viewModalApp.status)}>{statusLabel(viewModalApp.status)}</StatusBadge></div>
            </div>
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontSize: 13 }}>
              <strong style={{ display: "block", marginBottom: 4, fontSize: 11.5, color: "var(--text-secondary)", textTransform: "uppercase" }}>Reason</strong>
              {viewModalApp.reason}
            </div>
            {viewModalApp.decisionBy && (
              <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                Decision by <strong>{viewModalApp.decisionBy}</strong> on {new Date(viewModalApp.decisionAt).toLocaleString("en-IN")}
                {viewModalApp.decisionNote && <div style={{ marginTop: 4, color: "var(--text-primary)" }}>Note: {viewModalApp.decisionNote}</div>}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="primary" onClick={() => setViewModalApp(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
