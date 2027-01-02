import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  Clock3,
  Download,
  Eye,
  Info,
  Mail,
  MailOpen,
  Paperclip,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Pagination, Select } from "../../ui/index.js";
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
  formatPhase2DateTime,
  getDemoStudentNotifications,
  markAllDemoStudentNotifsRead,
  resolvePhase2Student,
  setDemoStudentNotifRead,
  subscribeStudentPhase2,
} from "../../../data/studentPhase2DemoStore.js";

function priorityBadge(p) {
  if (p === "Urgent") return { bg: "#FEE2E2", color: "#B91C1C" };
  if (p === "Important") return { bg: "#FEF3C7", color: "#B45309" };
  return { bg: "#EFF6FF", color: "#1D4ED8" };
}

const cardStyle = {
  background: "#fff",
  border: "1px solid var(--border, #dce5ef)",
  borderRadius: 12,
  padding: 16,
};

export default function ParentNotificationsSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
  onToast,
}) {
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("ALL"); // ALL | UNREAD | READ
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [priority, setPriority] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(8);
  const [detail, setDetail] = useState(null);

  useEffect(() => subscribeCommunicationStore(() => setTick((v) => v + 1)), []);
  useEffect(() => subscribeCommunicationSettings(() => setTick((v) => v + 1)), []);
  useEffect(() => subscribeStudentPhase2(() => setTick((v) => v + 1)), []);

  const linkInfo = useMemo(
    () => getStudentLinkStatus({ studentSession, selectedApp, presenter }),
    [studentSession, selectedApp, presenter, tick]
  );
  const activeStudent = linkInfo.student;
  const fallbackStudent = useMemo(
    () => resolvePhase2Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );

  const settingsScope = useMemo(
    () => ({
      schoolId: activeStudent?.schoolId || selectedApp?.schoolId || presenter?.schoolId || "",
      branchId: activeStudent?.branchId || selectedApp?.branchId || presenter?.branchId || "",
    }),
    [activeStudent?.schoolId, activeStudent?.branchId, selectedApp?.schoolId, selectedApp?.branchId, presenter?.schoolId, presenter?.branchId]
  );
  const settings = useMemo(() => getCommunicationSettings(settingsScope), [settingsScope, tick]);
  const inAppEnabled = settings.inApp?.enabled !== false;
  const allowMarkAll = settings.inApp?.allowMarkAllRead !== false;

  const liveInbox = useMemo(
    () => (activeStudent?.id ? getRecipientInbox(activeStudent.id) : []),
    [activeStudent?.id, tick]
  );
  const demoInbox = useMemo(() => getDemoStudentNotifications(), [tick]);
  const isDemoMode = !activeStudent || liveInbox.length === 0;
  const inbox = isDemoMode ? demoInbox : liveInbox;

  const counts = useMemo(
    () => ({
      total: inbox.length,
      unread: inbox.filter((n) => n.isUnread).length,
      read: inbox.filter((n) => !n.isUnread).length,
      important: inbox.filter((n) => n.priority === "Important" || n.priority === "Urgent").length,
    }),
    [inbox]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inbox.filter((n) => {
      if (tab === "UNREAD" && !n.isUnread) return false;
      if (tab === "READ" && n.isUnread) return false;
      if (category !== "ALL" && n.category !== category) return false;
      if (priority !== "ALL" && n.priority !== priority) return false;
      if (q && !`${n.subject} ${n.message} ${n.senderName || ""} ${n.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [inbox, tab, category, priority, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleMarkRead = (n, read) => {
    if (n.isDemo || isDemoMode) {
      setDemoStudentNotifRead(n.id, read);
    } else if (activeStudent?.id) {
      if (read) markRecipientNotificationRead(n.id, activeStudent.id);
      else markRecipientNotificationUnread(n.id, activeStudent.id);
    }
    if (detail?.id === n.id) setDetail({ ...n, isUnread: !read });
    onToast?.(read ? "Notification marked as read." : "Notification marked as unread.", "success");
  };

  const handleOpen = (n) => {
    if (n.isUnread) handleMarkRead(n, true);
    setDetail({ ...n, isUnread: false });
  };

  const handleMarkAll = () => {
    if (isDemoMode) {
      markAllDemoStudentNotifsRead();
    } else if (activeStudent?.id) {
      markAllRecipientNotificationsRead(activeStudent.id);
    }
    onToast?.("All notifications marked as read.", "success");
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

  if (activeStudent && !inAppEnabled) {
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Communication / <strong style={{ color: "#17365d" }}>Notifications</strong>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Notifications</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
              Updates for {activeStudent ? `${activeStudent.name} (${activeStudent.className}-${activeStudent.section})` : `${fallbackStudent.studentName} (${fallbackStudent.className}-${fallbackStudent.section})`}
            </p>
          </div>
          {(allowMarkAll || isDemoMode) && counts.unread > 0 && (
            <Button variant="primary" onClick={handleMarkAll} icon={<CheckCheck size={14} />}>
              Mark All as Read ({counts.unread})
            </Button>
          )}
        </div>
      </div>

      {isDemoMode && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span><strong>Demo notifications:</strong> Showing sample student notifications. No real SMS, Email, or WhatsApp messages were sent.</span>
        </div>
      )}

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

      {/* Tabs + Search + Category Filter */}
      <div style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              ["ALL", `All (${counts.total})`],
              ["UNREAD", `Unread (${counts.unread})`],
              ["READ", `Read (${counts.read})`],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => { setTab(k); setPage(1); }}
                style={{ padding: "6px 13px", borderRadius: 8, fontSize: 12.5, fontWeight: 650, border: "1px solid #cbd5e1", background: tab === k ? "#2563EB" : "#fff", color: tab === k ? "#fff" : "#334155", cursor: "pointer" }}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", flex: 1, justifyContent: "flex-end" }}>
            <div style={{ position: "relative", minWidth: 200, maxWidth: 300, flex: 1 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search notifications..." style={{ paddingLeft: 32 }} />
            </div>
            <div style={{ minWidth: 150 }}>
              <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                <option value="ALL">All Categories</option>
                {COMM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            {(search || category !== "ALL" || priority !== "ALL" || tab !== "ALL") && (
              <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setCategory("ALL"); setPriority("ALL"); setTab("ALL"); setPage(1); }}>
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* List */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {paged.map((n) => {
            const pb = priorityBadge(n.priority);
            return (
              <article
                key={n.id}
                style={{
                  border: "1px solid #dce5ef",
                  borderLeft: `4px solid ${n.isUnread ? "#2563EB" : "#CBD5E1"}`,
                  background: n.isUnread ? "#F8FBFF" : "#fff",
                  borderRadius: 12,
                  padding: 14,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", gap: 12, flex: 1, minWidth: 220 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 9, background: n.isUnread ? "#EFF6FF" : "#F1F5F9", color: n.isUnread ? "#1D4ED8" : "#64748B", display: "grid", placeItems: "center", flexShrink: 0 }}>
                    {n.isUnread ? <Mail size={16} /> : <MailOpen size={16} />}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                      <strong style={{ fontSize: 14, color: "#17365D" }}>{n.subject}</strong>
                      <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: n.isUnread ? "#DBEAFE" : "#DCFCE7", color: n.isUnread ? "#1D4ED8" : "#15803D" }}>
                        {n.isUnread ? "Unread" : "Read"}
                      </span>
                      <span style={{ fontSize: 10.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: "#F1F5F9", color: "#475569" }}>
                        {n.category}
                      </span>
                      {n.priority && n.priority !== "Normal" && (
                        <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: pb.bg, color: pb.color }}>
                          {n.priority}
                        </span>
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.45 }}>{n.message}</p>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 11.5, color: "#64748B", flexWrap: "wrap" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <Clock3 size={12} /> {formatPhase2DateTime(n.sentAt || n.createdAt)}
                      </span>
                      {n.senderName && <span>· From: {n.senderName}</span>}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => handleOpen(n)}>View</Button>
                  <Button size="sm" variant="secondary" onClick={() => handleMarkRead(n, Boolean(n.isUnread))}>
                    {n.isUnread ? "Mark as Read" : "Mark Unread"}
                  </Button>
                </div>
              </article>
            );
          })}
          {paged.length === 0 && (
            <div style={{ textAlign: "center", padding: 36, color: "#64748B", fontSize: 13.5 }}>
              No notifications match your current search or filter.
            </div>
          )}
        </div>

        {filtered.length > pageSize && (
          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
        )}
      </div>

      {/* Details Modal */}
      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDetail(null)}
          style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 540px)", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 650, color: "#1D4ED8", marginBottom: 2 }}>{detail.category}</div>
                <h2 style={{ margin: 0, fontSize: 18, color: "#17365D" }}>{detail.subject}</h2>
                <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>{formatPhase2DateTime(detail.sentAt || detail.createdAt)}</div>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" style={{ border: 0, background: "#F1F5F9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "#334155", lineHeight: 1.6 }}>{detail.message}</p>
            {Array.isArray(detail.attachments) && detail.attachments.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16 }}>
                {detail.attachments.map((att, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleDownloadAttachment(att)}
                    style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 10px", border: "1px solid #cbd5e1", borderRadius: 8, background: "#f8fafc", color: "#1d4ed8", fontSize: 12.5, cursor: "pointer", width: "fit-content" }}
                  >
                    <Paperclip size={13} /> {att.name} <Download size={13} />
                  </button>
                ))}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid #edf2f7", paddingTop: 12 }}>
              <Button variant="secondary" onClick={() => handleMarkRead(detail, Boolean(detail.isUnread))}>
                {detail.isUnread ? "Mark as Read" : "Mark Unread"}
              </Button>
              <Button variant="primary" onClick={() => setDetail(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
