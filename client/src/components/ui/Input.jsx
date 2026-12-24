import React from "react";
import { AlertCircle } from "lucide-react";

export function FieldError({ error }) {
  if (!error) return null;
  return (
    <span className="ps-field-error" role="alert">
      <AlertCircle size={13} />
      {error}
    </span>
  );
}

export function FormField({ label, required = false, hint = "", error = "", htmlFor, children, className = "" }) {
  return (
    <div className={`ps-field ${className}`.trim()}>
      {label && (
        <label className="ps-field-label" htmlFor={htmlFor}>
          {label} {required && <span style={{ color: "var(--red-700)" }}>*</span>}
        </label>
      )}
      {children}
      {error ? <FieldError error={error} /> : hint ? <span className="ps-field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ invalid = false, className = "", ...props }) {
  return (
    <input
      className={`ps-input ${invalid ? "ps-input-invalid" : ""} ${className}`.trim()}
      aria-invalid={invalid ? "true" : undefined}
      {...props}
    />
  );
}

export function Textarea({ invalid = false, rows = 3, className = "", ...props }) {
  return (
    <textarea
      rows={rows}
      className={`ps-textarea ${invalid ? "ps-input-invalid" : ""} ${className}`.trim()}
      aria-invalid={invalid ? "true" : undefined}
      {...props}
    />
  );
}
