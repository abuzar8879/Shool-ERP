import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCheck,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  IndianRupee,
  Megaphone,
  Paperclip,
} from "lucide-react";
import {
  getRecipientInbox,
  getStaffInbox,
  markAdminAlertRead,
  markAllAdminAlertsRead,
  markAllRecipientNotificationsRead,
  markRecipientNotificationRead,
  subscribeCommunicationStore,
} from "../../data/communicationStore.js";
import {
  getCommunicationSettings,
  subscribeCommunicationSettings,
} from "../../data/communicationSettingsStore.js";

export function getCategoryMeta(category = "General") {
  const c = String(category || "").toLowerCase();
  if (c.includes("attendance")) return { Icon: Clock, bg: "#FEF3C7", color: "#B45309" };
  if (c.includes("fee")) return { Icon: IndianRupee, bg: "#DCFCE7", color: "#15803D" };
  if (c.includes("assignment")) return { Icon: ClipboardList, bg: "#DBEAFE", color: "#1D4ED8" };
  if (c.includes("quiz")) return { Icon: GraduationCap, bg: "#E0E7FF", color: "#4338CA" };
  if (c.includes("circular")) return { Icon: FileText, bg: "#EFF6FF", color: "#1D4ED8" };
  if (c.includes("notice")) return { Icon: Megaphone, bg: "#F3E8FF", color: "#7E22CE" };
  if (c.includes("exam")) return { Icon: GraduationCap, bg: "#FFE4E6", color: "#BE123C" };
  if (c.includes("learning") || c.includes("study")) return { Icon: BookOpen, bg: "#CCFBF1", color: "#0F766E" };
  if (c.includes("leave")) return { Icon: Calendar, bg: "#FFEDD5", color: "#C2410C" };
  if (c.includes("certificate")) return { Icon: Award, bg: "#FEF9C3", color: "#A16207" };
  if (c.includes("timetable")) return { Icon: Calendar, bg: "#E0F2FE", color: "#0369A1" };
  if (c.includes("emergency")) return { Icon: AlertTriangle, bg: "#FEE2E2", color: "#DC2626" };
  return { Icon: Bell, bg: "#EFF6FF", color: "#1D4ED8" };
}

export function formatRelativeTime(iso) {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 60_000) return "Just now";
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  if (hrs < 48) return "Yesterday";
  try {
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

export function resolveRelatedTarget(n, isPortal = false) {
  const cat = String(n?.category || "").toLowerCase();
  const subj = String(n?.subject || "").toLowerCase();
  if (n?.targetPath && !isPortal) return { type: "route", value: n.targetPath };
  if (isPortal) {
    if (subj.startsWith("cir/") || cat.includes("circular")) return { type: "tab", value: "comm-circulars" };
    if (subj.startsWith("notice:") || cat.includes("notice")) return { type: "tab", value: "comm-notice-board" };
    if (cat.includes("assignment")) return { type: "tab", value: "assignments" };
    if (cat.includes("quiz")) return { type: "tab", value: "quizzes" };
    if (cat.includes("learning") || cat.includes("study")) return { type: "tab", value: "study-materials" };
    if (cat.includes("fee")) return { type: "tab", value: "fees" };
    if (cat.includes("leave")) return { type: "tab", value: "leave" };
    return { type: "tab", value: "comm-notifications" };
  }
  if (cat.includes("circular")) return { type: "route", value: "/workspace/communication/circulars" };
  if (cat.includes("notice")) return { type: "route", value: "/workspace/communication/notice-board" };
  if (cat.includes("assignment")) return { type: "route", value: "/workspace/academics/assignments" };
  if (cat.includes("quiz")) return { type: "route", value: "/workspace/academics/quizzes" };
  if (cat.includes("timetable")) return { type: "route", value: "/workspace/academics/timetable/teacher" };
  return { type: "route", value: "/workspace/communication/history" };
}

export function NotificationBell({
  mode = "STAFF", // "STAFF" | "PORTAL"
  recipientId = "", // studentId for Parent/Student portal, teacherId for Teacher
  user = null,
  scope = {},
  onOpenAll,
  onSelectNotification,
}) {
  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState("ALL"); // ALL | UNREAD
  const [tick, setTick] = useState(0);
  const wrapRef = useRef(null);

  useEffect(() => subscribeCommunicationStore(() => setTick((v) => v + 1)), []);
  useEffect(() => subscribeCommunicationSettings(() => setTick((v) => v + 1)), []);

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const settings = useMemo(() => getCommunicationSettings(scope), [scope, tick]);
  const inAppCfg = settings.inApp || {};
  const showBell = inAppCfg.enabled !== false && inAppCfg.showBell !== false;
  const showBadge = inAppCfg.showUnreadCount !== false;
  const allowMarkAll = inAppCfg.allowMarkAllRead !== false;
  const markOnOpen = inAppCfg.markReadOnOpen !== false;

  const items = useMemo(() => {
    if (mode === "PORTAL") return recipientId ? getRecipientInbox(recipientId) : [];
    return getStaffInbox({ role: user?.role || "", userId: recipientId || user?.id || "", scope });
  }, [mode, recipientId, user?.role, user?.id, scope, tick]);

  if (!showBell) return null;

  const unreadCount = items.filter((n) => n.isUnread).length;
  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);
  const visible = (filterTab === "UNREAD" ? items.filter((n) => n.isUnread) : items).slice(0, 10);

  const handleMarkAll = () => {
    if (mode === "PORTAL" && recipientId) {
      markAllRecipientNotificationsRead(recipientId);
    } else if (user?.role === "TEACHER" && (recipientId || user?.id)) {
      markAllRecipientNotificationsRead(recipientId || user?.id);
    } else {
      markAllAdminAlertsRead({
        notificationIds: items.map((it) => it.notificationId).filter(Boolean),
        schoolId: scope.schoolId,
        branchId: scope.branchId,
        userId: user?.id || user?.username || "",
      });
    }
  };

  const handleClickItem = (n) => {
    if (markOnOpen && n.isUnread) {
      if (mode === "PORTAL" && recipientId) markRecipientNotificationRead(n.id, recipientId);
      else if (user?.role === "TEACHER" && n.targetBaseId) markRecipientNotificationRead(n.id, n.targetBaseId);
      else if (n.notificationId) {
        markAdminAlertRead({
          notificationId: n.notificationId,
          schoolId: n.schoolId || scope.schoolId,
          branchId: n.branchId || scope.branchId,
          userId: user?.id || user?.username || "",
        });
      }
    }
    setOpen(false);
    if (onSelectNotification) onSelectNotification(n);
  };

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        type="button"
        className="ps-btn ps-btn-sm"
        style={{ width: 36, height: 36, padding: 0, position: "relative" }}
        aria-label="Notifications"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={16} />
        {showBadge && unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: -3,
              right: -3,
              minWidth: 17,
              height: 17,
              padding: "0 4px",
              borderRadius: 999,
              background: "#EF4444",
              color: "#fff",
              fontSize: 10,
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid #fff",
              lineHeight: 1,
            }}
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 8px)",
            width: 340,
            maxWidth: "92vw",
            background: "#fff",
            border: "1px solid var(--border)",
            borderRadius: 12,
            boxShadow: "0 18px 44px rgba(15,23,42,0.18)",
            zIndex: 100,
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#17365D" }}>Notifications</span>
              {unreadCount > 0 && (
                <span style={{ fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 99, background: "#FEE2E2", color: "#DC2626" }}>
                  {unreadCount} unread
                </span>
              )}
            </div>
            {allowMarkAll && unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5, fontWeight: 600, color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>

          {/* Internal Tabs */}
          <div style={{ display: "flex", borderBottom: "1px solid var(--border)", padding: "0 12px", gap: 10 }}>
            {[["ALL", `All (${items.length})`], ["UNREAD", `Unread (${unreadCount})`]].map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilterTab(id)}
                style={{
                  padding: "8px 4px",
                  fontSize: 12,
                  fontWeight: filterTab === id ? 700 : 500,
                  color: filterTab === id ? "#2563EB" : "var(--muted)",
                  background: "none",
                  border: "none",
                  borderBottom: filterTab === id ? "2px solid #2563EB" : "2px solid transparent",
                  cursor: "pointer",
                }}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Items */}
          <div style={{ maxHeight: 340, overflowY: "auto" }}>
            {visible.length === 0 ? (
              <div style={{ padding: "28px 16px", textAlign: "center", fontSize: 12.5, color: "var(--muted)" }}>
                {filterTab === "UNREAD" ? "You're all caught up." : "No notifications yet."}
              </div>
            ) : (
              visible.map((n) => {
                const meta = getCategoryMeta(n.category);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleClickItem(n)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      padding: "10px 14px",
                      border: "none",
                      borderBottom: "1px solid #F1F5F9",
                      background: n.isUnread ? "#F8FAFF" : "#fff",
                      textAlign: "left",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: meta.bg, color: meta.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                      <meta.Icon size={15} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
                        <span style={{ fontSize: 12.5, fontWeight: n.isUnread ? 700 : 600, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {n.subject}
                        </span>
                        {n.isUnread && <span style={{ width: 7, height: 7, borderRadius: 99, background: "#2563EB", flexShrink: 0 }} />}
                      </div>
                      <div style={{ fontSize: 11.5, color: "#475569", marginTop: 2, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {n.message}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, fontSize: 10.5, color: "#64748B" }}>
                        <span>{formatRelativeTime(n.sentAt || n.createdAt)}</span>
                        {(n.priority === "Urgent" || n.priority === "Important") && (
                          <span style={{ padding: "1px 5px", borderRadius: 99, fontWeight: 700, background: n.priority === "Urgent" ? "#FEE2E2" : "#FEF3C7", color: n.priority === "Urgent" ? "#DC2626" : "#B45309" }}>
                            {n.priority}
                          </span>
                        )}
                        {Array.isArray(n.attachments) && n.attachments.length > 0 && <Paperclip size={10} />}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div style={{ padding: "9px 14px", borderTop: "1px solid var(--border)", textAlign: "center", background: "#F8FAFC" }}>
            <button
              type="button"
              onClick={() => { setOpen(false); onOpenAll?.(); }}
              style={{ fontSize: 12.5, fontWeight: 700, color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}
            >
              View All Notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
