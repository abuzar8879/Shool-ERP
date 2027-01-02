import React, { useEffect, useState } from "react";
import {
  BellRing,
  Bus,
  CheckCircle2,
  MapPin,
  Navigation,
  Route as RouteIcon,
  UserRound,
} from "lucide-react";
import {
  STUDENT_TRANSPORT_ASSIGNMENT,
  getUnreadTransportNotificationCount,
  subscribeStudentTransport,
} from "../../../data/studentTransportDemoStore.js";

const OVERVIEW_STYLES = `
.st-wrap{display:flex;flex-direction:column;gap:16px;min-width:0;color:var(--text-primary,#1e293b)}
.st-wrap *{box-sizing:border-box}
.st-crumb{display:flex;align-items:center;gap:6px;font-size:12.5px;color:#64748b;margin-bottom:4px}
.st-crumb strong{color:#17365d;font-weight:650}
.st-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap}
.st-head h1{margin:0;font-size:25px;font-weight:750;letter-spacing:-.02em;color:var(--heading,#17365d)}
.st-head p{margin:4px 0 0;font-size:13.5px;color:#64748b}
.st-demo-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;font-size:11.5px;font-weight:700;white-space:nowrap}
.st-demo-dot{width:7px;height:7px;border-radius:50%;background:#2563eb}
.st-kpi-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:11px}
.st-kpi{background:#fff;border:1px solid var(--border,#dce5ef);border-radius:12px;padding:13px 14px;display:flex;align-items:flex-start;gap:10px;min-width:0;box-shadow:0 2px 10px rgba(23,54,93,.04)}
.st-kpi-icon{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;flex:0 0 34px}
.st-kpi-label{font-size:11px;font-weight:600;color:#64748b;margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-kpi-val{font-size:14.5px;font-weight:750;color:#17365d;line-height:1.2;word-break:break-word}
.st-quick-nav{display:flex;gap:8px;flex-wrap:wrap}
.st-nav-btn{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:9px;border:1px solid #cbd5e1;background:#fff;color:#17365d;font-size:13px;font-weight:650;cursor:pointer;transition:background .14s,border-color .14s,color .14s}
.st-nav-btn:hover{background:#eff6ff;border-color:#93c5fd;color:#1d4ed8}
.st-nav-btn.active{background:#2563eb;border-color:#2563eb;color:#fff}
.st-nav-badge{min-width:19px;height:19px;padding:0 5px;border-radius:999px;background:#dc2626;color:#fff;font-size:10.5px;font-weight:750;display:inline-grid;place-items:center}
.st-nav-btn.active .st-nav-badge{background:#fff;color:#2563eb}
.st-card{background:#fff;border:1px solid var(--border,#dce5ef);border-radius:14px;padding:18px;box-shadow:0 3px 12px rgba(23,54,93,.045)}
.st-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px;padding-bottom:11px;border-bottom:1px solid #edf2f7}
.st-card-title{display:flex;align-items:center;gap:9px;font-size:15.5px;font-weight:700;color:#17365d;margin:0}
.st-info-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.st-info-item{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:11px 13px;min-width:0}
.st-info-label{font-size:11.5px;font-weight:600;color:#64748b;margin-bottom:4px}
.st-info-value{font-size:14px;font-weight:700;color:#17365d;word-break:break-word}
.st-notice{display:flex;align-items:flex-start;gap:9px;padding:11px 14px;border-radius:10px;font-size:12.5px;line-height:1.45}
.st-notice.blue{background:#eff6ff;border:1px solid #bfdbfe;color:#1e40af}
.st-notice.amber{background:#fffbeb;border:1px solid #fde68a;color:#92400e}
.st-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;border:1px solid transparent;white-space:nowrap}
@media(max-width:1280px){.st-kpi-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:768px){.st-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.st-info-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:520px){.st-kpi-grid,.st-info-grid{grid-template-columns:1fr}.st-head h1{font-size:21px}}
`;

export default function TransportOverviewHeader({
  activeTab,
  title,
  subtitle,
  onNavigateTab,
}) {
  const [unreadCount, setUnreadCount] = useState(getUnreadTransportNotificationCount);
  useEffect(() => subscribeStudentTransport(() => setUnreadCount(getUnreadTransportNotificationCount())), []);

  const { vehicle, route, driver, status } = STUDENT_TRANSPORT_ASSIGNMENT;

  const cards = [
    { label: "Assigned Vehicle", value: vehicle.regNo, Icon: Bus, color: "#1d4ed8", bg: "#eff6ff" },
    { label: "Route Number", value: route.routeCode, Icon: RouteIcon, color: "#6d28d9", bg: "#f5f3ff" },
    { label: "Pickup Point", value: route.pickupPoint, Icon: MapPin, color: "#d97706", bg: "#fffbeb" },
    { label: "Drop Point", value: route.dropPoint, Icon: MapPin, color: "#059669", bg: "#ecfdf5" },
    { label: "Driver Name", value: driver.name, Icon: UserRound, color: "#0891b2", bg: "#ecfeff" },
    { label: "Transport Status", value: status, Icon: CheckCircle2, color: "#15803d", bg: "#f0fdf4" },
  ];

  const navItems = [
    { id: "transport-details", label: "View Transport Details", Icon: Bus },
    { id: "transport-live-tracking", label: "Track My Bus", Icon: Navigation },
    { id: "transport-notifications", label: "View Notifications", Icon: BellRing, count: unreadCount },
  ];

  return (
    <>
      <style>{OVERVIEW_STYLES}</style>
      <div>
        <div className="st-crumb">
          <span>My Transport</span>
          <span>/</span>
          <strong>{title}</strong>
        </div>
        <div className="st-head">
          <div>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <span className="st-demo-pill">
            <span className="st-demo-dot" />
            Demo Data Only
          </span>
        </div>
      </div>

      {/* Summary Cards aligned with Admin Login terminology */}
      <div className="st-kpi-grid" aria-label="Transport summary">
        {cards.map(({ label, value, Icon, color, bg }) => (
          <div className="st-kpi" key={label}>
            <div className="st-kpi-icon" style={{ background: bg, color }}>
              <Icon size={17} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="st-kpi-label">{label}</div>
              <div className="st-kpi-val">{value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Navigation */}
      <div className="st-quick-nav" role="navigation" aria-label="My Transport quick links">
        {navItems.map(({ id, label, Icon, count }) => (
          <button
            key={id}
            type="button"
            className={`st-nav-btn${activeTab === id ? " active" : ""}`}
            onClick={() => onNavigateTab?.(id)}
          >
            <Icon size={15} />
            <span>{label}</span>
            {count > 0 && <span className="st-nav-badge">{count}</span>}
          </button>
        ))}
      </div>
    </>
  );
}
