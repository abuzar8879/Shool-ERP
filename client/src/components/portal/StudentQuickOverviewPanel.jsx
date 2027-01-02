import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  Bell,
  BookOpen,
  Bus,
  FilePlus2,
  IndianRupee,
  MessageSquare,
  Navigation,
  Search,
  TicketCheck,
  TicketPlus,
} from "lucide-react";
import {
  STUDENT_TRANSPORT_ASSIGNMENT,
  getUnreadTransportNotificationCount,
  subscribeStudentTransport,
} from "../../data/studentTransportDemoStore.js";
import {
  DEMO_ISSUED_CERTIFICATES,
  formatPhase2DateTime,
  getDemoCertRequests,
  getDemoStudentNotifications,
  getTeacherMessages,
  subscribeStudentPhase2,
} from "../../data/studentPhase2DemoStore.js";
import {
  getStudentHelpdeskTickets,
  subscribeStudentPhase3,
} from "../../data/studentPhase3DemoStore.js";
import {
  computeFeeTotals,
  formatINR,
  loadFeeDemoState,
  subscribeFeeDemoState,
} from "../../data/studentPhase8DemoStore.js";

export default function StudentQuickOverviewPanel({ onNavigateTab }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const u1 = subscribeStudentTransport(() => setTick((v) => v + 1));
    const u2 = subscribeStudentPhase2(() => setTick((v) => v + 1));
    const u3 = subscribeStudentPhase3(() => setTick((v) => v + 1));
    const u4 = subscribeFeeDemoState(() => setTick((v) => v + 1));
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  const summary = useMemo(() => {
    const transportUnread = getUnreadTransportNotificationCount();
    const generalNotifs = getDemoStudentNotifications();
    const generalUnread = generalNotifs.filter((n) => n.isUnread).length;
    const msgUnread = getTeacherMessages().filter((m) => !m.read).length;
    const certPending = getDemoCertRequests().filter((r) => !String(r.status).toLowerCase().includes("issued")).length;
    const tickets = getStudentHelpdeskTickets();
    const openTickets = tickets.filter((t) => !["Resolved", "Closed"].includes(t.status)).length;
    const feeTotals = computeFeeTotals(loadFeeDemoState());

    return {
      transportUnread,
      generalUnread,
      msgUnread,
      totalUnread: transportUnread + generalUnread + msgUnread,
      issuedCerts: DEMO_ISSUED_CERTIFICATES.filter((c) => c.status === "Issued").length,
      certPending,
      openTickets,
      totalTickets: tickets.length,
      feeBalance: feeTotals.balanceFees,
      feePaid: feeTotals.paidFees,
      feeTotal: feeTotals.totalFees,
      recentNotifs: generalNotifs.slice(0, 3),
    };
  }, [tick]);

  const cards = [
    {
      tab: "transport-details",
      label: "My Transport",
      value: `${STUDENT_TRANSPORT_ASSIGNMENT.route.routeCode}`,
      hint: `${STUDENT_TRANSPORT_ASSIGNMENT.vehicle.regNo} · ${STUDENT_TRANSPORT_ASSIGNMENT.status}`,
      color: "#1d4ed8",
      bg: "#eff6ff",
      Icon: Bus,
    },
    {
      tab: "cert-my",
      label: "Certificates",
      value: `${summary.issuedCerts} Issued`,
      hint: `${summary.certPending} request${summary.certPending === 1 ? "" : "s"} pending`,
      color: "#6d28d9",
      bg: "#f5f3ff",
      Icon: Award,
    },
    {
      tab: "comm-notifications",
      label: "Unread Alerts",
      value: `${summary.totalUnread}`,
      hint: `${summary.generalUnread} general · ${summary.msgUnread} msg · ${summary.transportUnread} bus`,
      color: "#d97706",
      bg: "#fffbeb",
      Icon: Bell,
    },
    {
      tab: "helpdesk-my-tickets",
      label: "Helpdesk Tickets",
      value: `${summary.openTickets} Open`,
      hint: `${summary.totalTickets} total tickets`,
      color: "#0891b2",
      bg: "#ecfeff",
      Icon: TicketCheck,
    },
    {
      tab: "fees-details",
      label: "Fee Details",
      value: `${formatINR(summary.feeBalance)} Due`,
      hint: `Paid ${formatINR(summary.feePaid)} of ${formatINR(summary.feeTotal)}`,
      color: summary.feeBalance > 0 ? "#b45309" : "#15803d",
      bg: summary.feeBalance > 0 ? "#fffbeb" : "#f0fdf4",
      Icon: IndianRupee,
    },
  ];

  const shortcuts = [
    { tab: "transport-live-tracking", label: "Track My Bus", Icon: Navigation },
    { tab: "cert-request", label: "Request Certificate", Icon: FilePlus2 },
    { tab: "comm-teacher-messages", label: "Teacher Messages", Icon: MessageSquare },
    { tab: "helpdesk-raise-ticket", label: "Raise Ticket", Icon: TicketPlus },
    { tab: "library-book-search", label: "Book Search", Icon: Search },
    { tab: "fees-details", label: "Fee Details", Icon: IndianRupee },
  ];

  return (
    <section style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 14 }} aria-label="Portal overview">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading, #17365d)" }}>
          Student Portal Quick Overview
        </h2>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: "#1d4ed8", background: "#eff6ff", border: "1px solid #bfdbfe", padding: "3px 9px", borderRadius: 999 }}>
          Demo Summary
        </span>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 12 }}>
        {cards.map(({ tab, label, value, hint, color, bg, Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigateTab?.(tab)}
            style={{
              background: "#fff",
              border: "1px solid var(--border, #dce5ef)",
              borderRadius: 12,
              padding: "14px 15px",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 10,
              cursor: "pointer",
              textAlign: "left",
              transition: "border-color .14s, box-shadow .14s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = color; e.currentTarget.style.boxShadow = "0 4px 14px rgba(23,54,93,.07)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border, #dce5ef)"; e.currentTarget.style.boxShadow = "none"; }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 750, color: "#17365d", marginTop: 2 }}>{value}</div>
              <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 3 }}>{hint}</div>
            </div>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Icon size={17} />
            </div>
          </button>
        ))}
      </div>

      {/* Shortcuts & Recent Notifications */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 14 }}>
        <div style={{ background: "#fff", border: "1px solid var(--border, #dce5ef)", borderRadius: 12, padding: 15 }}>
          <h3 style={{ margin: "0 0 11px", fontSize: 14.5, color: "#17365d" }}>Quick Actions</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 8 }}>
            {shortcuts.map(({ tab, label, Icon }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigateTab?.(tab)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "9px 11px",
                  borderRadius: 9,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#17365d",
                  fontSize: 12.5,
                  fontWeight: 650,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <Icon size={15} color="#2563eb" style={{ flexShrink: 0 }} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ background: "#fff", border: "1px solid var(--border, #dce5ef)", borderRadius: 12, padding: 15 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 14.5, color: "#17365d" }}>Recent Notifications</h3>
            <button
              type="button"
              onClick={() => onNavigateTab?.("comm-notifications")}
              style={{ border: 0, background: "transparent", color: "#2563eb", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
            >
              View All
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {summary.recentNotifs.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigateTab?.("comm-notifications")}
                style={{
                  border: "1px solid #e2e8f0",
                  borderLeft: `3px solid ${n.isUnread ? "#2563eb" : "#cbd5e1"}`,
                  borderRadius: 8,
                  padding: "8px 10px",
                  background: n.isUnread ? "#f8fbff" : "#fff",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#17365d" }}>{n.subject}</div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  {n.category} · {formatPhase2DateTime(n.sentAt)}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
