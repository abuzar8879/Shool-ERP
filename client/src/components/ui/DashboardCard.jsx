import React from "react";
import { IndianRupee } from "lucide-react";

/**
 * Clickable KPI card with Lucide icon (defaults to IndianRupee for financial cards).
 */
export function DashboardCard({
  title,
  value,
  subtitle = "",
  icon = null,
  isCurrency = false,
  onClick,
  loading = false,
}) {
  const Tag = onClick ? "button" : "div";
  const resolvedIcon = icon || (isCurrency ? <IndianRupee size={20} /> : null);

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`ps-kpi-card ${onClick ? "clickable" : ""}`.trim()}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13.5, color: "var(--text-muted)", fontWeight: 500 }}>{title}</div>
        {loading ? (
          <div className="ps-skeleton" style={{ width: 64, height: 30, margin: "6px 0" }} />
        ) : (
          <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", letterSpacing: "-0.02em", color: "var(--text-primary)" }}>
            {value}
          </div>
        )}
        {subtitle && (
          <div style={{ fontSize: 12.5, color: "var(--emerald-700)", fontWeight: 500 }}>{subtitle}</div>
        )}
      </div>
      {resolvedIcon && <div className="ps-kpi-icon">{resolvedIcon}</div>}
    </Tag>
  );
}
