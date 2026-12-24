import React from "react";
import { Calendar } from "lucide-react";

/**
 * Consistent accessible date input with calendar icon.
 */
export function DatePicker({ invalid = false, className = "", ...props }) {
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", width: "100%" }}>
      <Calendar
        size={15}
        style={{
          position: "absolute",
          left: 11,
          color: "var(--text-muted)",
          pointerEvents: "none",
        }}
      />
      <input
        type="date"
        className={`ps-input ${invalid ? "ps-input-invalid" : ""} ${className}`.trim()}
        style={{ paddingLeft: 34 }}
        aria-invalid={invalid ? "true" : undefined}
        {...props}
      />
    </div>
  );
}
