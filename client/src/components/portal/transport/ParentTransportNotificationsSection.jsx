import React, { useEffect, useMemo, useState } from "react";
import {
  BellRing,
  Bus,
  CheckCheck,
  CheckCircle2,
  Clock3,
  Eye,
  Mail,
  MailOpen,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import TransportOverviewHeader from "./TransportOverviewHeader.jsx";
import {
  formatTransportDateTime,
  getTransportNotifications,
  markAllTransportNotificationsRead,
  markTransportNotificationRead,
  subscribeStudentTransport,
} from "../../../data/studentTransportDemoStore.js";

const NOTIF_STYLES = `
.stn-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.stn-stat{background:#fff;border:1px solid #dce5ef;border-radius:12px;padding:12px 15px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;text-align:left;transition:border-color .14s,background .14s}
.stn-stat:hover{border-color:#93c5fd;background:#f8fafc}
.stn-stat.active{border-color:#2563eb;background:#eff6ff}
.stn-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.stn-search{position:relative;flex:1;min-width:210px;max-width:340px}
.stn-search svg{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:#94a3b8}
.stn-search input{width:100%;border:1px solid #cbd5e1;border-radius:9px;padding:8px 12px 8px 34px;font:inherit;font-size:13px;outline:none;background:#fff}
.stn-search input:focus{border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.stn-filters{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.stn-tab{border:1px solid #cbd5e1;background:#fff;color:#475569;font-size:12.5px;font-weight:650;padding:7px 12px;border-radius:8px;cursor:pointer}
.stn-tab.active{background:#2563eb;border-color:#2563eb;color:#fff}
.stn-list{display:flex;flex-direction:column;gap:10px}
.stn-item{background:#fff;border:1px solid #dce5ef;border-left:4px solid #cbd5e1;border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:flex-start;gap:14px;transition:box-shadow .14s}
.stn-item.unread{border-left-color:#2563eb;background:#f8fbff}
.stn-item:hover{box-shadow:0 4px 14px rgba(23,54,93,.06)}
.stn-icon{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex:0 0 38px}
.stn-btn{display:inline-flex;align-items:center;gap:5px;border:1px solid #cbd5e1;background:#fff;color:#17365d;font-size:12px;font-weight:650;padding:6px 10px;border-radius:7px;cursor:pointer;white-space:nowrap}
.stn-btn:hover{background:#eff6ff;border-color:#93c5fd;color:#1d4ed8}
.stn-btn.primary{background:#2563eb;border-color:#2563eb;color:#fff}
.stn-empty{text-align:center;padding:34px 16px;color:#64748b;font-size:13.5px}
.stn-backdrop{position:fixed;inset:0;z-index:1200;background:rgba(15,23,42,.45);display:grid;place-items:center;padding:16px}
.stn-modal{width:min(100%,520px);background:#fff;border-radius:14px;padding:20px;box-shadow:0 24px 60px rgba(15,23,42,.25)}
@media(max-width:640px){.stn-stats{grid-template-columns:1fr}.stn-item{flex-direction:column}.stn-actions{width:100%;justify-content:flex-start}}
`;

export default function ParentTransportNotificationsSection({ onNavigateTab, onToast }) {
  const [items, setItems] = useState(getTransportNotifications);
  const [filter, setFilter] = useState("ALL"); // ALL | UNREAD | READ
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => subscribeStudentTransport(() => setItems(getTransportNotifications())), []);

  const counts = useMemo(
    () => ({
      all: items.length,
      unread: items.filter((n) => !n.read).length,
      read: items.filter((n) => n.read).length,
    }),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((n) => {
      if (filter === "UNREAD" && n.read) return false;
      if (filter === "READ" && !n.read) return false;
      if (q && !`${n.title} ${n.message} ${n.vehicleNo} ${n.routeCode} ${n.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, filter, search]);

  function handleView(notif) {
    setSelected(notif);
    if (!notif.read) {
      markTransportNotificationRead(notif.id, true);
      onToast?.("Notification marked as read.");
    }
  }

  function handleToggleRead(notif) {
    const nextRead = !notif.read;
    markTransportNotificationRead(notif.id, nextRead);
    if (selected?.id === notif.id) setSelected({ ...notif, read: nextRead });
    onToast?.(nextRead ? "Notification marked as read." : "Notification marked as unread.");
  }

  function handleMarkAllRead() {
    markAllTransportNotificationsRead();
    onToast?.("All transport notifications marked as read.");
  }

  return (
    <div className="st-wrap">
      <style>{NOTIF_STYLES}</style>

      <TransportOverviewHeader
        activeTab="transport-notifications"
        title="Transport Notifications"
        subtitle="Stay updated on bus arrivals, route timings, trips, and transport holidays."
        onNavigateTab={onNavigateTab}
      />

      <div className="st-notice blue">
        <BellRing size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Demo notifications only:</strong> These are frontend demo alerts — no real SMS, Email, or WhatsApp messages were sent.
        </span>
      </div>

      {/* Summary filter cards */}
      <div className="stn-stats">
        {[
          { key: "ALL", label: "All Notifications", count: counts.all, color: "#17365d" },
          { key: "UNREAD", label: "Unread", count: counts.unread, color: "#1d4ed8" },
          { key: "READ", label: "Read", count: counts.read, color: "#15803d" },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            className={`stn-stat${filter === card.key ? " active" : ""}`}
            onClick={() => setFilter(card.key)}
          >
            <span style={{ fontSize: 13, fontWeight: 650, color: "#475569" }}>{card.label}</span>
            <strong style={{ fontSize: 21, color: card.color }}>{card.count}</strong>
          </button>
        ))}
      </div>

      {/* Search + Filter Toolbar */}
      <section className="st-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="stn-toolbar">
          <div className="stn-search">
            <Search size={15} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, message, bus or route..."
              aria-label="Search transport notifications"
            />
          </div>

          <div className="stn-filters">
            {["ALL", "UNREAD", "READ"].map((key) => (
              <button
                key={key}
                type="button"
                className={`stn-tab${filter === key ? " active" : ""}`}
                onClick={() => setFilter(key)}
              >
                {key === "ALL" ? "All" : key === "UNREAD" ? "Unread" : "Read"}
              </button>
            ))}
            {(search || filter !== "ALL") && (
              <button
                type="button"
                className="stn-btn"
                onClick={() => { setSearch(""); setFilter("ALL"); }}
              >
                <RotateCcw size={13} /> Reset
              </button>
            )}
            <button
              type="button"
              className="stn-btn primary"
              disabled={counts.unread === 0}
              style={{ opacity: counts.unread === 0 ? 0.55 : 1, cursor: counts.unread === 0 ? "not-allowed" : "pointer" }}
              onClick={handleMarkAllRead}
            >
              <CheckCheck size={14} /> Mark All as Read
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="stn-list">
          {filtered.map((n) => (
            <article className={`stn-item${n.read ? "" : " unread"}`} key={n.id}>
              <div style={{ display: "flex", gap: 12, minWidth: 0, flex: 1 }}>
                <div
                  className="stn-icon"
                  style={{
                    background: n.read ? "#f1f5f9" : "#eff6ff",
                    color: n.read ? "#64748b" : "#1d4ed8",
                  }}
                >
                  {n.read ? <MailOpen size={18} /> : <Mail size={18} />}
                </div>
                <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 5 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 14, color: "#17365d" }}>{n.title}</strong>
                    <span
                      className="st-badge"
                      style={
                        n.read
                          ? { background: "#f0fdf4", borderColor: "#bbf7d0", color: "#15803d" }
                          : { background: "#eff6ff", borderColor: "#bfdbfe", color: "#1d4ed8" }
                      }
                    >
                      {n.read ? "Read" : "Unread"}
                    </span>
                    <span
                      className="st-badge"
                      style={{ background: "#f8fafc", borderColor: "#e2e8f0", color: "#475569" }}
                    >
                      {n.category}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.45 }}>{n.message}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 11.5, color: "#64748b" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Clock3 size={12} /> {formatTransportDateTime(n.dateTime)}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Bus size={12} /> {n.vehicleNo} · Route {n.routeCode}
                    </span>
                  </div>
                </div>
              </div>

              <div className="stn-actions" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                <button type="button" className="stn-btn" onClick={() => handleView(n)}>
                  <Eye size={13} /> View Details
                </button>
                <button type="button" className="stn-btn" onClick={() => handleToggleRead(n)}>
                  <CheckCircle2 size={13} /> {n.read ? "Mark Unread" : "Mark as Read"}
                </button>
              </div>
            </article>
          ))}
          {filtered.length === 0 && (
            <div className="stn-empty">No transport notifications match your current search or filter.</div>
          )}
        </div>
      </section>

      {/* Notification Details Modal */}
      {selected && (
        <div
          className="stn-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Notification details"
          onClick={(e) => { if (e.target === e.currentTarget) setSelected(null); }}
        >
          <div className="stn-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, color: "#17365d" }}>{selected.title}</h3>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                  {formatTransportDateTime(selected.dateTime)}
                </div>
              </div>
              <button type="button" className="stn-btn" aria-label="Close" onClick={() => setSelected(null)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 14 }}>
              <span className="st-badge" style={{ background: "#f8fafc", borderColor: "#e2e8f0", color: "#334155" }}>
                <Bus size={11} /> {selected.vehicleNo} · Route {selected.routeCode}
              </span>
              <span
                className="st-badge"
                style={
                  selected.read
                    ? { background: "#f0fdf4", borderColor: "#bbf7d0", color: "#15803d" }
                    : { background: "#eff6ff", borderColor: "#bfdbfe", color: "#1d4ed8" }
                }
              >
                {selected.read ? "Read" : "Unread"}
              </span>
              <span className="st-badge" style={{ background: "#f5f3ff", borderColor: "#ddd6fe", color: "#6d28d9" }}>
                {selected.category}
              </span>
            </div>
            <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "#334155", lineHeight: 1.6 }}>
              {selected.message}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 12, borderTop: "1px solid #e2e8f0" }}>
              <button type="button" className="stn-btn" onClick={() => handleToggleRead(selected)}>
                {selected.read ? "Mark as Unread" : "Mark as Read"}
              </button>
              <button type="button" className="stn-btn primary" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
