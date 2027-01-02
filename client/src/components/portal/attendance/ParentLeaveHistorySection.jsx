import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Eye,
  RotateCcw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import {
  getLeaveApplicationsForParent,
  subscribeLeaveStore,
} from "../../../data/studentLeaveStore.js";
import {
  DEMO_LEAVE_HISTORY,
  formatPhase5Date,
  formatPhase5DateTime,
  resolvePhase5Student,
} from "../../../data/studentPhase5DemoStore.js";

function statusMeta(status) {
  const s = String(status || "").toUpperCase();
  if (s === "APPROVED") return { label: "Approved", bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" };
  if (s === "REJECTED") return { label: "Rejected", bg: "#fef2f2", border: "#fecaca", color: "#dc2626" };
  return { label: "Pending", bg: "#fffbeb", border: "#fde68a", color: "#b45309" };
}

export default function ParentLeaveHistorySection({
  selectedApp = null,
  studentSession = null,
  childrenApps = [],
  parentId = "",
  onNavigateTab,
}) {
  const [tick, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [detail, setDetail] = useState(null);

  useEffect(() => subscribeLeaveStore(() => setTick((v) => v + 1)), []);

  const student = useMemo(() => resolvePhase5Student(selectedApp, studentSession), [selectedApp, studentSession]);

  const liveLeaves = useMemo(() => {
    try {
      return getLeaveApplicationsForParent({
        parentId,
        studentIds: childrenApps.map((c) => c.id),
      }).map((a) => ({
        ...a,
        leaveType: a.leaveType || "General Leave",
        academicYear: student.academicYear,
      }));
    } catch {
      return [];
    }
  }, [parentId, childrenApps, student.academicYear, tick]);

  const records = useMemo(() => {
    const merged = [...liveLeaves, ...DEMO_LEAVE_HISTORY];
    const seen = new Set();
    return merged.filter((r) => {
      const k = r.applicationNo || r.id;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [liveLeaves]);

  const typeOptions = useMemo(() => [...new Set(records.map((r) => r.leaveType || "General Leave"))], [records]);

  const counts = useMemo(() => ({
    total: records.length,
    pending: records.filter((r) => String(r.status).toUpperCase() === "PENDING").length,
    approved: records.filter((r) => String(r.status).toUpperCase() === "APPROVED").length,
    rejected: records.filter((r) => String(r.status).toUpperCase() === "REJECTED").length,
  }), [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== "ALL" && String(r.status).toUpperCase() !== statusFilter) return false;
      if (typeFilter !== "ALL" && (r.leaveType || "General Leave") !== typeFilter) return false;
      if (fromDate && r.fromDate < fromDate) return false;
      if (toDate && r.toDate > toDate) return false;
      if (q && !`${r.applicationNo} ${r.reason} ${r.leaveType || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, search, statusFilter, typeFilter, fromDate, toDate]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Attendance & Leave / <strong style={{ color: "#17365d" }}>Leave History</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Leave History</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Review submitted leave applications and approval status for {student.studentName} ({student.className}-{student.section}).
            </p>
          </div>
          <Button variant="primary" icon={<CalendarPlus size={14} />} onClick={() => onNavigateTab?.("leave")}>
            Apply Leave
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Leave Applications", value: counts.total, color: "#17365d", bg: "#f1f5f9", Icon: ClipboardList },
          { key: "PENDING", label: "Pending Applications", value: counts.pending, color: "#b45309", bg: "#fffbeb", Icon: Clock3 },
          { key: "APPROVED", label: "Approved Applications", value: counts.approved, color: "#15803d", bg: "#f0fdf4", Icon: CheckCircle2 },
          { key: "REJECTED", label: "Rejected Applications", value: counts.rejected, color: "#dc2626", bg: "#fef2f2", Icon: XCircle },
        ].map(({ key, label, value, color, bg, Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => setStatusFilter(key)}
            style={{ background: "#fff", border: `1px solid ${statusFilter === key ? color : "var(--border)"}`, borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}
          >
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 750, color }}>{value}</div>
            </div>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Icon size={18} />
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search app no or reason..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="ALL">All Leave Types</option>
          {typeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </Select>
        <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label="From Date" />
        <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label="To Date" />
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setStatusFilter("ALL"); setTypeFilter("ALL"); setFromDate(""); setToDate(""); }}>
          Reset
        </Button>
      </div>

      {/* Read-only Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 880, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {["Application No", "Leave Type", "From Date", "To Date", "Total Days", "Reason", "Application Date", "Approval Status", "Remarks", "Action"].map((h) => (
                  <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const sm = statusMeta(r.status);
                return (
                  <tr key={r.id || r.applicationNo} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "#1d4ed8", whiteSpace: "nowrap" }}>{r.applicationNo}</td>
                    <td style={{ padding: "10px 12px", color: "#334155", whiteSpace: "nowrap" }}>{r.leaveType || "General Leave"}</td>
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{formatPhase5Date(r.fromDate)}</td>
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{formatPhase5Date(r.toDate)}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 700, textAlign: "center" }}>{r.totalDays}</td>
                    <td style={{ padding: "10px 12px", color: "#475569", maxWidth: 200 }}>{r.reason}</td>
                    <td style={{ padding: "10px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{formatPhase5Date(r.appliedAt)}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: sm.bg, border: `1px solid ${sm.border}`, color: sm.color, whiteSpace: "nowrap" }}>
                        {sm.label}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", color: "#64748b", maxWidth: 180 }}>{r.decisionNote || "—"}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setDetail(r)}>View</Button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={10} style={{ padding: 30, textAlign: "center", color: "#64748b" }}>No leave applications match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div role="dialog" aria-modal="true" onClick={() => setDetail(null)} style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 520px)", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 12, color: "#1d4ed8", fontWeight: 700 }}>{detail.applicationNo}</div>
                <h2 style={{ margin: "2px 0 0", fontSize: 18, color: "#17365d" }}>Leave Application Details</h2>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginBottom: 12 }}>
              {[
                ["Leave Type", detail.leaveType || "General Leave"],
                ["Approval Status", statusMeta(detail.status).label],
                ["From Date", formatPhase5Date(detail.fromDate)],
                ["To Date", formatPhase5Date(detail.toDate)],
                ["Total Days", `${detail.totalDays} day${detail.totalDays === 1 ? "" : "s"}`],
                ["Applied On", formatPhase5DateTime(detail.appliedAt)],
                ["Reviewed By", detail.decisionBy || "Pending review"],
                ["Decision Date", detail.decisionAt ? formatPhase5DateTime(detail.decisionAt) : "—"],
              ].map(([label, val]) => (
                <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "9px 11px" }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#17365d" }}>{val}</div>
                </div>
              ))}
            </div>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "10px 12px", fontSize: 13, color: "#334155", marginBottom: 10 }}>
              <strong>Reason:</strong> {detail.reason}
            </div>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "10px 12px", fontSize: 13, color: "#334155", marginBottom: 16 }}>
              <strong>Admin Remarks:</strong> {detail.decisionNote || "—"}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="primary" onClick={() => setDetail(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
