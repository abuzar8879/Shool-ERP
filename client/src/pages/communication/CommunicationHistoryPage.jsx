import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Mail,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Printer,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  Button,
  ConfirmModal,
  Input,
  Pagination,
  Select,
  SideDrawer,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  COMM_CATEGORIES,
  cancelScheduledNotification,
  duplicateNotificationAsDraft,
  getCommAttachmentBlob,
  getNotifications,
  rescheduleNotification,
  retryFailedDelivery,
  subscribeCommunicationStore,
} from "../../data/communicationStore.js";

function chIcon(id) {
  if (id === "SMS") return MessageSquare;
  if (id === "WHATSAPP") return MessageCircle;
  if (id === "EMAIL") return Mail;
  return BellRing;
}

function statusBadge(st) {
  if (st === "Delivered" || st === "Read") return { bg: "#DCFCE7", color: "#15803D" };
  if (st === "Failed") return { bg: "#FEE2E2", color: "#B91C1C" };
  if (st === "Scheduled" || st === "Sent") return { bg: "#DBEAFE", color: "#1D4ED8" };
  if (st === "Simulated") return { bg: "#FEF3C7", color: "#B45309" };
  if (st === "Partially Delivered") return { bg: "#FFEDD5", color: "#C2410C" };
  if (st === "Processing") return { bg: "#F3E8FF", color: "#7E22CE" };
  return { bg: "#F1F5F9", color: "#475569" };
}

function fmtDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return String(iso).slice(0, 16);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function maskContact(val) {
  const s = String(val || "").trim();
  if (!s) return "—";
  if (s.includes("@")) {
    const [u, d] = s.split("@");
    return `${u.slice(0, 2)}***@${d}`;
  }
  return s.length > 4 ? `******${s.slice(-4)}` : s;
}

function computeBatchStats(n) {
  const recs = n.deliveryRecords || [];
  const isDemo = n.deliveryMode !== "Live";
  const delivered = recs.filter((r) => r.status === "Delivered" || r.status === "Read").length;
  const read = recs.filter((r) => Boolean(r.readAt) || r.status === "Read").length;
  const failed = recs.filter((r) => r.status === "Failed").length;
  const pending = recs.filter((r) => r.status === "Scheduled" || r.status === "Pending").length;
  const simulated = recs.filter((r) => r.status === "Simulated" || (isDemo && r.status === "Sent")).length;
  let displayStatus = n.status || "Draft";
  if (n.status === "Sent" && failed > 0 && simulated === 0 && delivered === 0) displayStatus = "Failed";
  else if (n.status === "Sent" && failed > 0) displayStatus = "Partially Delivered";
  else if (n.status === "Sent" && isDemo) displayStatus = "Simulated";
  return { total: recs.length || n.recipientCount || 0, delivered, read, failed, pending, simulated, displayStatus };
}

export default function CommunicationHistoryPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const isStudent = user?.role === "PARENT_STUDENT";

  // Tabs & Filters
  const [tab, setTab] = useState("ALL"); // ALL | MANUAL | AUTOMATED | SCHEDULED | FAILED | DRAFTS
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [search, setSearch] = useState("");
  const [filterChannel, setFilterChannel] = useState("ALL");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [filterRecipientType, setFilterRecipientType] = useState("ALL");
  const [moreOpen, setMoreOpen] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawers & Modals
  const [detailBatch, setDetailBatch] = useState(null);
  const [recTab, setRecTab] = useState("ALL");
  const [recSearch, setRecSearch] = useState("");
  const [recChannelFilter, setRecChannelFilter] = useState("ALL");
  const [menuState, setMenuState] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("09:00");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeCommunicationStore(() => setTick((v) => v + 1)), []);
  useEffect(() => {
    const close = () => setMenuState(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("click", close); window.removeEventListener("scroll", close, true); };
  }, []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: filterYear || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, filterYear]
  );

  const allBatches = useMemo(() => {
    return getNotifications(scope).map((n) => ({
      n,
      refNo: n.refNo || n.id,
      stats: computeBatchStats(n),
      sourceType: n.sourceType || "Manual",
    }));
  }, [scope, tick]);

  const tabCounts = useMemo(() => ({
    ALL: allBatches.length,
    MANUAL: allBatches.filter((x) => x.sourceType === "Manual").length,
    AUTOMATED: allBatches.filter((x) => x.sourceType === "Automated" || x.sourceType === "Test").length,
    SCHEDULED: allBatches.filter((x) => x.n.status === "Scheduled").length,
    FAILED: allBatches.filter((x) => x.stats.failed > 0).length,
    DRAFTS: allBatches.filter((x) => x.n.status === "Draft").length,
  }), [allBatches]);

  const kpi = useMemo(() => ({
    total: allBatches.reduce((a, x) => a + x.stats.total, 0),
    delivered: allBatches.reduce((a, x) => a + x.stats.delivered, 0),
    simulated: allBatches.reduce((a, x) => a + x.stats.simulated, 0),
    failed: allBatches.reduce((a, x) => a + x.stats.failed, 0),
    scheduled: tabCounts.SCHEDULED,
  }), [allBatches, tabCounts.SCHEDULED]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allBatches.filter(({ n, refNo, stats, sourceType }) => {
      if (tab === "MANUAL" && sourceType !== "Manual") return false;
      if (tab === "AUTOMATED" && sourceType !== "Automated" && sourceType !== "Test") return false;
      if (tab === "SCHEDULED" && n.status !== "Scheduled") return false;
      if (tab === "FAILED" && stats.failed === 0) return false;
      if (tab === "DRAFTS" && n.status !== "Draft") return false;
      if (filterChannel !== "ALL" && !(n.channels || []).includes(filterChannel)) return false;
      if (filterCategory !== "ALL" && n.category !== filterCategory) return false;
      if (filterStatus !== "ALL" && stats.displayStatus !== filterStatus) return false;
      if (filterRecipientType !== "ALL" && String(n.recipientType || "").toLowerCase() !== filterRecipientType.toLowerCase()) return false;
      const d = String(n.createdAt || "").slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      if (q) {
        const recText = (n.deliveryRecords || [])
          .map((r) => `${r.recipientName || ""} ${r.admissionNo || ""} ${r.employeeId || ""} ${r.contact || ""}`)
          .join(" ");
        if (!`${refNo} ${n.subject} ${n.message} ${n.senderName || ""} ${recText}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [allBatches, tab, filterChannel, filterCategory, filterStatus, filterRecipientType, fromDate, toDate, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const exportBatchExcel = () => {
    if (!filtered.length) return;
    const rows = filtered.map(({ n, refNo, stats, sourceType }) => ({
      "Reference No": refNo,
      "Date & Time": fmtDateTime(n.sentAt || n.createdAt),
      Type: sourceType,
      Module: n.category || "General",
      Subject: n.subject,
      Channels: (n.channels || []).join(", "),
      Recipients: n.recipientCount || 0,
      Delivered: stats.delivered,
      Simulated: stats.simulated,
      Failed: stats.failed,
      "Sent By": n.senderName || "School Admin",
      "Delivery Mode": n.deliveryMode || "Demo",
      Status: stats.displayStatus,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "History");
    XLSX.writeFile(wb, `PowerStudent-Comm-History-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportRecipientsExcel = (batch) => {
    const recs = batch?.deliveryRecords || [];
    if (!recs.length) return;
    const rows = recs.map((r) => ({
      "Recipient Name": r.recipientName,
      Type: r.kind,
      Channel: r.channel,
      Status: r.status,
      "Read Time": r.readAt ? fmtDateTime(r.readAt) : "—",
      "Failure Reason": r.reason || "—",
      "Retry Count": r.retryCount || 0,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Recipients");
    XLSX.writeFile(wb, `Recipients-${batch.id}.xlsx`);
  };

  const handlePrint = () => {
    if (!filtered.length) return;
    const win = window.open("", "_blank", "width=1100,height=760");
    if (!win) return;
    win.document.open();
    win.document.write(`<!doctype html><html><head><title>Communication History</title><style>body{font-family:Arial,sans-serif;font-size:11px;margin:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:6px;text-align:left}th{background:#f1f5f9}@page{size:landscape}</style></head><body><h2>${escapeHtml(activeSchool?.name || "Greenwood Public School")} — Communication History</h2><table><thead><tr><th>Ref</th><th>Date</th><th>Subject</th><th>Type</th><th>Channels</th><th>Recipients</th><th>Status</th></tr></thead><tbody>${filtered.map((x) => `<tr><td>${escapeHtml(x.refNo)}</td><td>${escapeHtml(fmtDateTime(x.n.createdAt))}</td><td>${escapeHtml(x.n.subject)}</td><td>${escapeHtml(x.sourceType)}</td><td>${escapeHtml((x.n.channels || []).join(", "))}</td><td>${escapeHtml(x.n.recipientCount || 0)}</td><td>${escapeHtml(x.stats.displayStatus)}</td></tr>`).join("")}</tbody></table></body></html>`);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
  };

  if (isStudent) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", padding: 56 }}>
        <ShieldAlert size={36} color="#DC2626" style={{ marginBottom: 10 }} />
        <h2 style={{ margin: "0 0 6px", color: "#17365D" }}>Access Restricted</h2>
        <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
          Communication History is available only to authorised school administrators.
        </p>
      </div>
    );
  }

  return (
    <div className="ch-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .ch-page .ch-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 900px) { .ch-page .ch-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .ch-page .ch-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Communication History</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>Track all manual, automated, scheduled, and failed delivery records across channels.</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!filtered.length} onClick={handlePrint}><Printer size={14} /> Print</Button>
          <Button variant="secondary" disabled={!filtered.length} onClick={exportBatchExcel}><FileSpreadsheet size={14} /> Export Excel ({filtered.length})</Button>
          <Button variant="primary" onClick={() => navigate("/workspace/communication/send")}><Send size={14} /> Send Notification</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="ch-kpi-grid">
        {[
          { tab: "ALL", label: "Total Messages", value: kpi.total, sub: `${allBatches.length} batches`, bg: "#EFF6FF", color: "#1D4ED8", Icon: MessageSquare },
          { tab: "ALL", label: "Delivered (Live)", value: kpi.delivered, sub: `${kpi.simulated} simulated`, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2 },
          { tab: "FAILED", label: "Failed", value: kpi.failed, sub: "Retry eligible", bg: "#FEE2E2", color: "#DC2626", Icon: AlertTriangle },
          { tab: "SCHEDULED", label: "Scheduled", value: kpi.scheduled, sub: "Upcoming", bg: "#DBEAFE", color: "#1E40AF", Icon: CalendarClock },
        ].map((k) => {
          const isActive = k.tab !== "ALL" && tab === k.tab;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => { setTab(k.tab); setPage(1); }}
              style={{
                ...cardStyle,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                height: "100%",
                cursor: "pointer",
                textAlign: "left",
                border: isActive ? "2px solid #2563EB" : "1px solid var(--border)",
                background: isActive ? "#F8FAFF" : "#fff",
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", lineHeight: 1.25 }}>{k.value}</div>
                <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{k.sub}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><k.Icon size={19} /></div>
            </button>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "1px solid var(--border)" }}>
        {[
          ["ALL", "All Communications", tabCounts.ALL],
          ["MANUAL", "Manual", tabCounts.MANUAL],
          ["AUTOMATED", "Automated", tabCounts.AUTOMATED],
          ["SCHEDULED", "Scheduled", tabCounts.SCHEDULED],
          ["FAILED", "Failed", tabCounts.FAILED],
          ["DRAFTS", "Drafts", tabCounts.DRAFTS],
        ].map(([id, lbl, cnt]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setPage(1); }} style={{ padding: "9px 14px", fontSize: 13, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer", whiteSpace: "nowrap" }}>
            {lbl} ({cnt})
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={cardStyle}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 220px" }}><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Ref no., subject, recipient, adm no..." /></div>
          <div style={{ minWidth: 140 }}><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => { setFilterYear(e.target.value); setPage(1); }}>{(academicYears.length ? academicYears : [{ id: activeYear?.id || "ay-2026-27", name: activeYear?.name || "2026-2027" }]).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
          <div style={{ minWidth: 130 }}><label style={labelStyle}>Channel</label><Select value={filterChannel} onChange={(e) => { setFilterChannel(e.target.value); setPage(1); }}><option value="ALL">All</option><option value="SMS">SMS</option><option value="WHATSAPP">WhatsApp</option><option value="EMAIL">Email</option><option value="IN_APP">In-app</option></Select></div>
          <div style={{ minWidth: 135 }}><label style={labelStyle}>Category</label><Select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }}><option value="ALL">All</option>{COMM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <Button variant="secondary" onClick={() => setMoreOpen((o) => !o)}>{moreOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />} More Filters</Button>
          <Button variant="secondary" onClick={() => { setSearch(""); setFilterChannel("ALL"); setFilterCategory("ALL"); setFilterStatus("ALL"); setFilterRecipientType("ALL"); setFromDate(""); setToDate(""); setPage(1); }}><RotateCcw size={13} /> Reset</Button>
        </div>
        {moreOpen && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10, marginTop: 10, paddingTop: 10, borderTop: "1px dashed var(--border)" }}>
            <div><label style={labelStyle}>Recipient Type</label><Select value={filterRecipientType} onChange={(e) => { setFilterRecipientType(e.target.value); setPage(1); }}><option value="ALL">All</option><option value="Parents">Parents</option><option value="Students">Students</option><option value="Both">Both</option><option value="Teachers">Teachers</option></Select></div>
            <div><label style={labelStyle}>Delivery Status</label><Select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}><option value="ALL">All</option>{["Draft", "Scheduled", "Sent", "Delivered", "Partially Delivered", "Failed", "Cancelled", "Simulated"].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
            <div><label style={labelStyle}>From Date</label><Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} /></div>
            <div><label style={labelStyle}>To Date</label><Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} /></div>
          </div>
        )}
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
              <th style={{ padding: "10px 12px" }}>Ref No.</th>
              <th style={{ padding: "10px 12px" }}>Date & Time</th>
              <th style={{ padding: "10px 12px" }}>Subject / Preview</th>
              <th style={{ padding: "10px 12px" }}>Type</th>
              <th style={{ padding: "10px 12px" }}>Channels</th>
              <th style={{ padding: "10px 12px" }}>Recipients</th>
              <th style={{ padding: "10px 12px" }}>Failed</th>
              <th style={{ padding: "10px 12px" }}>Status</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={9} style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>No communication records found yet.</td></tr>
            ) : paged.map(({ n, refNo, stats, sourceType }) => {
              const st = statusBadge(stats.displayStatus);
              return (
                <tr key={n.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{refNo}</td>
                  <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{fmtDateTime(n.sentAt || n.createdAt)}</td>
                  <td style={{ padding: "10px 12px", maxWidth: 260 }}>
                    <div style={{ fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.subject}</div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{n.message}</div>
                  </td>
                  <td style={{ padding: "10px 12px" }}><span style={{ fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 99, background: sourceType === "Automated" ? "#E0E7FF" : "#F1F5F9", color: sourceType === "Automated" ? "#4338CA" : "#334155" }}>{sourceType}</span></td>
                  <td style={{ padding: "10px 12px" }}><div style={{ display: "inline-flex", gap: 5 }}>{(n.channels || []).map((c) => { const I = chIcon(c); return <span key={c} title={c}><I size={14} color="#17365D" /></span>; })}</div></td>
                  <td style={{ padding: "10px 12px" }}>{n.recipientCount || 0}</td>
                  <td style={{ padding: "10px 12px", color: stats.failed > 0 ? "#DC2626" : "#64748B", fontWeight: stats.failed > 0 ? 700 : 400 }}>{stats.failed}</td>
                  <td style={{ padding: "10px 12px" }}><span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: st.bg, color: st.color, whiteSpace: "nowrap" }}>{stats.displayStatus}</span></td>
                  <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button type="button" title="View Details" onClick={() => { setRecTab("ALL"); setDetailBatch({ n, refNo, stats, sourceType }); }} style={iconBtnStyle}><Eye size={13} /></button>
                      <button type="button" title="More" onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenuState({ n, stats, top: Math.min(window.innerHeight - 230, r.bottom + 4), left: Math.max(8, r.right - 185) }); }} style={iconBtnStyle}><MoreVertical size={13} /></button>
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

      {/* Portal Menu */}
      {menuState && createPortal(
        <div onClick={(e) => e.stopPropagation()} style={{ position: "fixed", top: menuState.top, left: menuState.left, zIndex: 1200, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 6, width: 190, boxShadow: "0 14px 36px rgba(15,23,42,0.18)" }}>
          <button type="button" style={menuItemStyle} onClick={() => { duplicateNotificationAsDraft(menuState.n.id, user); setMenuState(null); setToast({ type: "success", message: "Duplicated as draft." }); }}><Copy size={13} /> Duplicate Message</button>
          {menuState.stats.failed > 0 && (
            <button type="button" style={menuItemStyle} onClick={() => { const c = retryFailedDelivery({ notificationId: menuState.n.id, user }); setMenuState(null); setToast({ type: "success", message: `Retried ${c} failed record(s) (Simulated).` }); }}><RefreshCw size={13} /> Retry Failed</button>
          )}
          {menuState.n.status === "Scheduled" && (
            <>
              <button type="button" style={menuItemStyle} onClick={() => {
                const raw = String(menuState.n.scheduledAt || "");
                setRescheduleDate(raw.slice(0, 10) || new Date().toISOString().slice(0, 10));
                setRescheduleTime(raw.slice(11, 16) || "09:00");
                setRescheduleTarget(menuState.n);
                setMenuState(null);
              }}><CalendarClock size={13} /> Reschedule</button>
              <button type="button" style={{ ...menuItemStyle, color: "#DC2626" }} onClick={() => { setCancelTarget(menuState.n); setMenuState(null); }}><X size={13} /> Cancel Schedule</button>
            </>
          )}
          <button type="button" style={menuItemStyle} onClick={() => { exportRecipientsExcel(menuState.n); setMenuState(null); }}><FileSpreadsheet size={13} /> Export Recipients</button>
        </div>,
        document.body
      )}

      {/* Details Drawer */}
      <SideDrawer open={Boolean(detailBatch)} onClose={() => setDetailBatch(null)} title={detailBatch ? `${detailBatch.refNo} — ${detailBatch.n.subject}` : "Details"}>
        {detailBatch && (() => {
          const live = allBatches.find((x) => x.n.id === detailBatch.n.id) || detailBatch;
          const recs = (live.n.deliveryRecords || []).filter((r) => {
            if (recTab === "Failed" && r.status !== "Failed") return false;
            if (recTab === "Read" && !r.readAt && r.status !== "Read") return false;
            if (recTab === "Simulated" && r.status !== "Simulated" && r.status !== "Sent") return false;
            if (recChannelFilter !== "ALL" && r.channel !== recChannelFilter) return false;
            if (recSearch.trim() && !`${r.recipientName} ${r.admissionNo || ""} ${r.employeeId || ""} ${r.channel} ${r.contact || ""}`.toLowerCase().includes(recSearch.trim().toLowerCase())) return false;
            return true;
          });
          const timelineEvents = [
            { label: "Created", time: live.n.createdAt, color: "#2563EB", detail: `By ${live.n.senderName || "School Admin"}` },
            live.n.scheduledAt ? { label: "Scheduled", time: live.n.scheduledAt, color: "#1D4ED8", detail: "Queued for delivery" } : null,
            live.n.sentAt ? { label: live.n.deliveryMode === "Live" ? "Sent" : "Dispatched (Demo)", time: live.n.sentAt, color: "#15803D", detail: `${live.stats.total} recipient record(s)` } : null,
            live.stats.failed > 0 ? { label: "Failures Detected", time: live.n.updatedAt || live.n.sentAt, color: "#DC2626", detail: `${live.stats.failed} failed record(s)` } : null,
            live.stats.read > 0 ? { label: "Read Activity", time: "", color: "#0F766E", detail: `${live.stats.read} recipient(s) opened` } : null,
            live.n.cancelledAt ? { label: "Cancelled", time: live.n.cancelledAt, color: "#64748B", detail: `By ${live.n.cancelledBy || "School Admin"}` } : null,
          ].filter(Boolean);
          const previewAttachment = async (att) => {
            try {
              const file = await getCommAttachmentBlob(att.fileId);
              if (!file?.blob) { setToast({ type: "error", message: "Attachment blob unavailable in this browser." }); return; }
              const url = URL.createObjectURL(file.blob);
              window.open(url, "_blank", "noopener,noreferrer");
              setTimeout(() => URL.revokeObjectURL(url), 10000);
            } catch {
              setToast({ type: "error", message: "Could not preview attachment." });
            }
          };
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12, background: "#F8FAFC", padding: 12, borderRadius: 10, border: "1px solid #E2E8F0" }}>
                <div><strong>Ref No:</strong> {live.refNo}</div>
                <div><strong>Type:</strong> {live.sourceType}</div>
                <div><strong>Mode:</strong> {live.n.deliveryMode || "Demo"}</div>
                <div><strong>Sent By:</strong> {live.n.senderName || "School Admin"}</div>
                <div><strong>Category:</strong> {live.n.category || "General"}</div>
                <div><strong>Date:</strong> {fmtDateTime(live.n.createdAt)}</div>
              </div>
              <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, fontSize: 13, lineHeight: 1.55, whiteSpace: "pre-wrap", color: "#1E293B" }}>{live.n.message}</div>

              {/* Attachment Preview UI */}
              {Array.isArray(live.n.attachments) && live.n.attachments.length > 0 && (
                <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, background: "#F8FAFC" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#17365D", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                    <Paperclip size={13} /> Attachments ({live.n.attachments.length})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {live.n.attachments.map((att) => (
                      <div key={att.fileId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: "#fff", border: "1px solid var(--border)", borderRadius: 8, padding: "7px 10px", fontSize: 12 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          <FileText size={13} color="#2563EB" /> {att.name}
                        </span>
                        <Button variant="secondary" onClick={() => previewAttachment(att)}><Download size={12} /> Preview</Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Delivery Timeline UI */}
              <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#17365D", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                  <Clock size={13} /> Delivery Timeline
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, borderLeft: "2px solid #DBEAFE", paddingLeft: 12, marginLeft: 4 }}>
                  {timelineEvents.map((ev) => (
                    <div key={ev.label} style={{ position: "relative" }}>
                      <span style={{ position: "absolute", left: -17, top: 3, width: 8, height: 8, borderRadius: 99, background: ev.color }} />
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#0F172A" }}>{ev.label}</div>
                      <div style={{ fontSize: 11, color: "#64748B" }}>{ev.detail}{ev.time ? ` · ${fmtDateTime(ev.time)}` : ""}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                  {["ALL", "Simulated", "Read", "Failed"].map((t) => (
                    <button key={t} type="button" onClick={() => setRecTab(t)} style={{ padding: "4px 9px", borderRadius: 99, fontSize: 11.5, fontWeight: 600, background: recTab === t ? "#2563EB" : "#F1F5F9", color: recTab === t ? "#fff" : "#334155", border: "none", cursor: "pointer" }}>{t}</button>
                  ))}
                </div>
                <Button variant="secondary" onClick={() => exportRecipientsExcel(live.n)}><FileSpreadsheet size={12} /> Export</Button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 8 }}>
                <Input value={recSearch} onChange={(e) => setRecSearch(e.target.value)} placeholder="Search recipient, adm no., contact..." />
                <Select value={recChannelFilter} onChange={(e) => setRecChannelFilter(e.target.value)}>
                  <option value="ALL">All Ch.</option>
                  <option value="SMS">SMS</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="EMAIL">Email</option>
                  <option value="IN_APP">In-app</option>
                </Select>
              </div>
              <div style={{ maxHeight: 320, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead><tr style={{ background: "#F8FAFC", textAlign: "left" }}><th style={{ padding: 7 }}>Recipient</th><th style={{ padding: 7 }}>Channel</th><th style={{ padding: 7 }}>Status</th><th style={{ padding: 7 }}>Action</th></tr></thead>
                  <tbody>
                    {recs.map((r, i) => (
                      <tr key={`${r.recipientId}-${r.channel}-${i}`} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: 7 }}>
                          <strong>{r.recipientName}</strong>
                          <div style={{ fontSize: 10.5, color: "var(--muted)" }}>
                            {[r.admissionNo || r.employeeId, r.className ? `${r.className}${r.section ? `-${r.section}` : ""}` : "", maskContact(r.contact || "")].filter(Boolean).join(" · ")}
                          </div>
                        </td>
                        <td style={{ padding: 7 }}>{r.channel}</td>
                        <td style={{ padding: 7 }}>{r.status}{r.reason ? ` (${r.reason})` : ""}</td>
                        <td style={{ padding: 7 }}>
                          {r.status === "Failed" && (
                            <Button variant="secondary" onClick={() => { retryFailedDelivery({ notificationId: live.n.id, recipientId: r.recipientId, channel: r.channel, user }); setToast({ type: "success", message: "Retry triggered (Simulated)." }); }}>Retry</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </SideDrawer>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div style={modalOverlayStyle} onClick={() => setRescheduleTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <CalendarClock size={18} color="#2563EB" />
              <h3 style={{ margin: 0, color: "#17365D", fontSize: 17 }}>Reschedule Message</h3>
            </div>
            <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "var(--muted)" }}>
              <strong>{rescheduleTarget.refNo || rescheduleTarget.id}</strong> — {rescheduleTarget.subject}
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><label style={labelStyle}>New Date</label><Input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} /></div>
              <div><label style={labelStyle}>New Time</label><Input type="time" value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)} /></div>
            </div>
            <div style={{ fontSize: 11.5, color: "#64748B", marginTop: 10, background: "#F8FAFC", padding: "7px 10px", borderRadius: 7 }}>
              Choose a future date and time. Currently scheduled: {fmtDateTime(rescheduleTarget.scheduledAt)}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setRescheduleTarget(null)}>Cancel</Button>
              <Button variant="primary" disabled={!rescheduleDate || !rescheduleTime} onClick={() => { try { rescheduleNotification(rescheduleTarget.id, `${rescheduleDate}T${rescheduleTime}`); setRescheduleTarget(null); setToast({ type: "success", message: "Rescheduled." }); } catch (e) { setToast({ type: "error", message: e.message }); } }}>Save Schedule</Button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel Scheduled Message"
        message={cancelTarget ? `Cancel scheduled notification "${cancelTarget.subject}"? Recipients will not receive it.` : ""}
        confirmLabel="Cancel Schedule"
        onConfirm={() => {
          if (cancelTarget) {
            cancelScheduledNotification(cancelTarget.id, user);
            setToast({ type: "success", message: "Schedule cancelled." });
          }
          setCancelTarget(null);
        }}
        onCancel={() => setCancelTarget(null)}
      />

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const menuItemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", fontSize: 12.5, background: "none", border: "none", borderRadius: 6, cursor: "pointer", textAlign: "left", color: "#1E293B" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
