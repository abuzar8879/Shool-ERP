import React from "react";
import { Inbox } from "lucide-react";

export function LoadingSkeleton({ rows = 3 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "12px 0" }} aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="ps-skeleton" style={{ height: 42, width: "100%" }} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = null, title = "Nothing here yet", description = "", action = null }) {
  return (
    <div
      style={{
        border: "1px dashed var(--border-strong)",
        borderRadius: "var(--radius-lg)",
        background: "#ffffff",
        padding: "32px 20px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: "var(--mint-50)",
          color: "var(--emerald-700)",
          display: "grid",
          placeItems: "center",
          marginBottom: 4,
        }}
      >
        {icon || <Inbox size={20} />}
      </div>
      <strong style={{ fontSize: 16, color: "var(--text-primary)" }}>{title}</strong>
      {description && <p style={{ margin: 0, fontSize: 14, color: "var(--text-muted)", maxWidth: 380 }}>{description}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}
