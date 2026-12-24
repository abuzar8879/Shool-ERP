import React from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export function ToastNotification({ message, tone = "success", onClose }) {
  if (!message) return null;
  const isError = tone === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        right: 22,
        bottom: 22,
        zIndex: 80,
        background: isError ? "#991B1B" : "var(--sidebar-bg)",
        color: "#ffffff",
        padding: "12px 16px",
        borderRadius: "var(--radius-md)",
        boxShadow: "0 10px 25px rgba(0, 0, 0, 0.18)",
        display: "flex",
        alignItems: "center",
        gap: 10,
        fontSize: 14,
        maxWidth: 420,
      }}
    >
      {isError ? <AlertCircle size={17} /> : <CheckCircle2 size={17} style={{ color: "#93C5FD" }} />}
      <span style={{ flex: 1 }}>{message}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          style={{ border: 0, background: "transparent", color: "#DBEAFE", cursor: "pointer", display: "grid", placeItems: "center" }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
