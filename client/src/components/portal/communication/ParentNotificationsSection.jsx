import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  Mail,
  MailOpen,
  Paperclip,
  RotateCcw,
} from "lucide-react";
import { Button, Input, Pagination, Select, SideDrawer } from "../../ui/index.js";
import { getStudentLinkStatus } from "../../../data/learningContentStore.js";
import {
  COMM_CATEGORIES,
  getCommAttachmentBlob,
  getRecipientInbox,
  markAllRecipientNotificationsRead,
  markRecipientNotificationRead,
  markRecipientNotificationUnread,
  subscribeCommunicationStore,
} from "../../../data/communicationStore.js";
import {
  getCommunicationSettings,
  subscribeCommunicationSettings,
} from "../../../data/communicationSettingsStore.js";
import {
  formatRelativeTime,
  getCategoryMeta,
  resolveRelatedTarget,
} from "../../communication/NotificationBell.jsx";

function fmtDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(iso).slice(0, 16);
  }
}

export default function ParentNotificationsSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
  onNavigateTab,
  onToast,
}) {
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("ALL"); // ALL | UNREAD | READ
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [priority, setPriority] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [detail, setDetail] = useState(null);

  useEffect(() => subscribeCommunicationStore(() => setTick((v) => v + 1)), []);
  useEffect(() => subscribeCommunicationSettings(() => setTick((v) => v + 1)), []);

  const linkInfo = useMemo(
    () => getStudentLinkStatus({ studentSession, selectedApp, presenter }),
    [studentSession, selectedApp, presenter, tick]
  );
  const activeStudent = linkInfo.student;

  const settingsScope = useMemo(
    () => ({
      schoolId: activeStudent?.schoolId || selectedApp?.schoolId || presenter?.schoolId || "",
      branchId: activeStudent?.branchId || selectedApp?.branchId || presenter?.branchId || "",
    }),
    [activeStudent?.schoolId, activeStudent?.branchId, selectedApp?.schoolId, selectedApp?.branchId, presenter?.schoolId, presenter?.branchId]
  );

  const settings = useMemo(() => getCommunicationSettings(settingsScope), [settingsScope, tick]);
  const inAppEnabled = settings.inApp?.enabled !== false;
  const markOnOpen = settings.inApp?.markReadOnOpen !== false;
  const allowMarkAll = settings.inApp?.allowMarkAllRead !== false;

  const inbox = useMemo(
    () => (activeStudent?.id ? getRecipientInbox(activeStudent.id) : []),
    [activeStudent?.id, tick]
  );

  const counts = useMemo(() => ({
    total: inbox.length,
    unread: inbox.filter((n) => n.isUnread).length,
    read: inbox.filter((n) => !n.isUnread).length,
    important: inbox.filter((n) => n.priority === "Important" || n.priority === "Urgent").length,
  }), [inbox]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inbox.filter((n) => {
      if (tab === "UNREAD" && !n.isUnread) return false;
      if (tab === "READ" && n.isUnread) return false;
      if (category !== "ALL" && n.category !== category) return false;
      if (priority !== "ALL" && n.priority !== priority) return false;
      const d = String(n.sentAt || n.createdAt || "").slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      if (q && !`${n.subject} ${n.message} ${n.senderName || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [inbox, tab, category, priority, fromDate, toDate, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleOpen = (n) => {
    if (markOnOpen && n.isUnread && activeStudent?.id) {
      markRecipientNotificationRead(n.id, activeStudent.id);
    }
    setDetail(n);
  };

  const handleDownloadAttachment = async (att) => {
    try {
      const rec = await getCommAttachmentBlob(att.fileId);
      if (!rec?.blob) {
        onToast?.("Attachment file is unavailable in this browser.", "error");
        return;
      }
      const url = URL.createObjectURL(rec.blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = rec.name || att.name || "attachment";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch {
      onToast?.("Could not download attachment.", "error");
    }
  };

  if (!activeStudent) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
        <AlertTriangle size={34} color="#D97706" style={{ marginBottom: 8 }} />
        <h2 style={{ margin: "0 0 6px", color: "#17365D", fontSize: 18 }}>
          {linkInfo.status === "PENDING_ADMISSION" ? "Admission Confirmation Pending" : "Account profile not linked."}
        </h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
          {linkInfo.reason || "No verified student record is linked to this login account."}
        </p>
      </div>
    );
  }

  if (!inAppEnabled) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
        <BellOff size={34} color="#64748B" style={{ marginBottom: 8 }} />
        <h2 style={{ margin: "0 0 6px", color: "#17365D", fontSize: 18 }}>Notifications are disabled.</h2>
        <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
          In-app notifications have been disabled by the school administrator in Communication Settings.
        </p>
      </div>
    );
  }

  const liveDetail = detail ? inbox.find((x) => x.id === detail.id) || detail : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Notifications</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Updates for {activeStudent.name} ({activeStudent.className}-{activeStudent.section})
          </p>
        </div>
        {allowMarkAll && counts.unread > 0 && (
          <Button variant="secondary" onClick={() => { markAllRecipientNotificationsRead(activeStudent.id); onToast?.("All notifications marked as read.", "success"); }}>
            <CheckCheck size={14} /> Mark All as Read
          </Button>
        )}
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
        {[
          { id: "ALL", label: "Total Notifications", value: counts.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: Bell },
          { id: "UNREAD", label: "Unread", value: counts.unread, bg: "#FEE2E2", color: "#DC2626", Icon: Mail },
          { id: "READ", label: "Read", value: counts.read, bg: "#DCFCE7", color: "#15803D", Icon: MailOpen },
          { id: "IMPORTANT", label: "Important", value: counts.important, bg: "#FEF3C7", color: "#B45309", Icon: AlertTriangle },
        ].map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => {
              if (k.id === "IMPORTANT") { setTab("ALL"); setPriority("Important"); }
              else { setTab(k.id); setPriority("ALL"); }
              setPage(1);
            }}
            style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "#0F172A" }}>{k.value}</div>
            </div>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <k.Icon size={17} />
            </div>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", borderBottom: "1px solid var(--border)" }}>
        {[["ALL", `All Notifications (${counts.total})`], ["UNREAD", `Unread (${counts.unread})`], ["READ", `Read (${counts.read})`]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setPage(1); }} style={{ padding: "9px 14px", fontSize: 13, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>
            {lbl}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
        <div style={{ flex: "1 1 200px" }}><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Title, message, sender..." /></div>
        <div style={{ minWidth: 130 }}><label style={labelStyle}>Category</label><Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="ALL">All</option>{COMM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
        <div style={{ minWidth: 120 }}><label style={labelStyle}>Priority</label><Select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }}><option value="ALL">All</option><option value="Normal">Normal</option><option value="Important">Important</option><option value="Urgent">Urgent</option></Select></div>
        <div><label style={labelStyle}>From</label><Input type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} /></div>
        <div><label style={labelStyle}>To</label><Input type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} /></div>
        <Button variant="secondary" onClick={() => { setSearch(""); setCategory("ALL"); setPriority("ALL"); setFromDate(""); setToDate(""); setTab("ALL"); setPage(1); }}><RotateCcw size={13} /> Reset</Button>
      </div>

      {/* Card List */}
      {paged.length === 0 ? (
        <div style={{ ...cardStyle, textAlign: "center", padding: 44, color: "var(--muted)", fontSize: 13.5 }}>
          {inbox.length === 0 ? "No notifications yet." : tab === "UNREAD" ? "You're all caught up." : "No matching notifications found."}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {paged.map((n) => {
            const meta = getCategoryMeta(n.category);
            const target = resolveRelatedTarget(n, true);
            return (
              <div key={n.id} style={{ ...cardStyle, borderLeft: n.isUnread ? "4px solid #2563EB" : "1px solid var(--border)", background: n.isUnread ? "#F8FAFF" : "#fff", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0, flex: 1 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: meta.bg, color: meta.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <meta.Icon size={17} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 14.5, fontWeight: 700, color: "#0F172A" }}>{n.subject}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 99, background: n.isUnread ? "#DBEAFE" : "#F1F5F9", color: n.isUnread ? "#1D4ED8" : "#475569" }}>
                          {n.isUnread ? "Unread" : "Read"}
                        </span>
                        {(n.priority === "Urgent" || n.priority === "Important") && (
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 99, background: n.priority === "Urgent" ? "#FEE2E2" : "#FEF3C7", color: n.priority === "Urgent" ? "#DC2626" : "#B45309" }}>{n.priority}</span>
                        )}
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: 13, color: "#334155", whiteSpace: "pre-wrap" }}>{n.message}</p>
                      <div style={{ marginTop: 6, fontSize: 11.5, color: "#64748B", display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                        <span><strong>Category:</strong> {n.category || "General"}</span>
                        <span><strong>From:</strong> {n.senderName || "School Admin"}</span>
                        <span>{formatRelativeTime(n.sentAt || n.createdAt)} · {fmtDateTime(n.sentAt || n.createdAt)}</span>
                        {Array.isArray(n.attachments) && n.attachments.length > 0 && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "#1D4ED8", fontWeight: 600 }}><Paperclip size={11} /> {n.attachments.length} attachment(s)</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end", paddingTop: 6, borderTop: "1px solid #F1F5F9" }}>
                  <Button variant="secondary" onClick={() => handleOpen(n)}><Eye size={13} /> View Details</Button>
                  {n.isUnread ? (
                    <Button variant="secondary" onClick={() => markRecipientNotificationRead(n.id, activeStudent.id)}><CheckCircle2 size={13} /> Mark as Read</Button>
                  ) : (
                    <Button variant="secondary" onClick={() => markRecipientNotificationUnread(n.id, activeStudent.id)}><Mail size={13} /> Mark as Unread</Button>
                  )}
                  {target.type === "tab" && target.value !== "comm-notifications" && onNavigateTab && (
                    <Button variant="primary" onClick={() => { if (n.isUnread && markOnOpen) markRecipientNotificationRead(n.id, activeStudent.id); onNavigateTab(target.value); }}>
                      <ExternalLink size={13} /> View Related Record
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
          <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
        </div>
      )}

      {/* Details Drawer */}
      <SideDrawer open={Boolean(liveDetail)} onClose={() => setDetail(null)} title={liveDetail?.subject || "Notification Details"}>
        {liveDetail && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12, background: "#F8FAFC", padding: 12, borderRadius: 10 }}>
              <div><strong>For:</strong> {activeStudent.name}</div>
              <div><strong>Sender:</strong> {liveDetail.senderName || "School Admin"}</div>
              <div><strong>Category:</strong> {liveDetail.category || "General"}</div>
              <div><strong>Priority:</strong> {liveDetail.priority || "Normal"}</div>
              <div><strong>Received:</strong> {fmtDateTime(liveDetail.sentAt || liveDetail.createdAt)}</div>
              <div><strong>Status:</strong> {liveDetail.isUnread ? "Unread" : "Read"}</div>
              {liveDetail.firstReadAt && <div style={{ gridColumn: "1 / -1" }}><strong>First Read:</strong> {fmtDateTime(liveDetail.firstReadAt)}</div>}
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap", color: "#1E293B" }}>
              {liveDetail.message}
            </div>
            {Array.isArray(liveDetail.attachments) && liveDetail.attachments.length > 0 && (
              <div>
                <h4 style={{ margin: "0 0 8px", fontSize: 13, color: "#17365D" }}>Attachments</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {liveDetail.attachments.map((att) => (
                    <div key={att.fileId} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12.5 }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Paperclip size={13} /> {att.name}</span>
                      <Button variant="secondary" onClick={() => handleDownloadAttachment(att)}><Download size={12} /> Download</Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              {liveDetail.isUnread ? (
                <Button variant="secondary" onClick={() => markRecipientNotificationRead(liveDetail.id, activeStudent.id)}>Mark as Read</Button>
              ) : (
                <Button variant="secondary" onClick={() => markRecipientNotificationUnread(liveDetail.id, activeStudent.id)}>Mark as Unread</Button>
              )}
              {(() => {
                const target = resolveRelatedTarget(liveDetail, true);
                if (target.type === "tab" && target.value !== "comm-notifications" && onNavigateTab) {
                  return <Button variant="primary" onClick={() => { setDetail(null); onNavigateTab(target.value); }}><ExternalLink size={13} /> Open Related Record</Button>;
                }
                return null;
              })()}
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
