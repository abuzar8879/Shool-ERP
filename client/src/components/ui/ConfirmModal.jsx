import React, { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "./Button.jsx";

export function ConfirmModal({
  open,
  title = "Confirm Action",
  message = "",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "primary",
  loading = false,
  onConfirm,
  onCancel,
}) {
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement;
    } else if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape" && !loading) onCancel?.();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="ps-backdrop" role="dialog" aria-modal="true" aria-labelledby="ps-confirm-title">
      <div className="ps-modal">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {tone === "danger" && (
              <span style={{ width: 34, height: 34, borderRadius: 9, background: "var(--red-50)", color: "var(--red-700)", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <AlertTriangle size={18} />
              </span>
            )}
            <h2 id="ps-confirm-title" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>
              {title}
            </h2>
          </div>
          <button type="button" className="ps-btn ps-btn-ghost ps-btn-sm" onClick={onCancel} disabled={loading} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: "0 0 20px", fontSize: 14.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
          {message}
        </p>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} loading={loading} onClick={onConfirm} autoFocus>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
