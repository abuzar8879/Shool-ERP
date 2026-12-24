import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "./Button.jsx";
import { FieldError, Textarea, Input } from "./Input.jsx";

export function PromptModal({
  open,
  title = "Enter Details",
  message = "",
  label = "",
  placeholder = "",
  defaultValue = "",
  required = true,
  multiline = false,
  confirmLabel = "Submit",
  cancelLabel = "Cancel",
  loading = false,
  onSubmit,
  onCancel,
}) {
  const [value, setValue] = useState(defaultValue || "");
  const [error, setError] = useState("");
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement;
      setValue(defaultValue || "");
      setError("");
    } else if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [open, defaultValue]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === "Escape" && !loading) onCancel?.();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (required && !trimmed) {
      setError("This field is required.");
      return;
    }
    onSubmit?.(trimmed);
  }

  return (
    <div className="ps-backdrop" role="dialog" aria-modal="true" aria-labelledby="ps-prompt-title">
      <div className="ps-modal">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
          <h2 id="ps-prompt-title" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>
            {title}
          </h2>
          <button type="button" className="ps-btn ps-btn-ghost ps-btn-sm" onClick={onCancel} disabled={loading} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {message && (
          <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.5 }}>
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="ps-field">
            {label && <label className="ps-field-label">{label}</label>}
            {multiline ? (
              <Textarea
                autoFocus
                rows={3}
                value={value}
                invalid={Boolean(error)}
                placeholder={placeholder}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError("");
                }}
              />
            ) : (
              <Input
                autoFocus
                value={value}
                invalid={Boolean(error)}
                placeholder={placeholder}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (error) setError("");
                }}
              />
            )}
            <FieldError error={error} />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <Button variant="secondary" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </Button>
            <Button type="submit" variant="primary" loading={loading}>
              {confirmLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
