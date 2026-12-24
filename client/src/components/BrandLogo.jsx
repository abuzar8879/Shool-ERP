import React, { useState } from "react";

/**
 * Reusable PowerStudent platform logo component.
 * Uses the original PS-LOGO-07-09-2020.webp asset (placed in client/public/PS-LOGO-07-09-2020.webp)
 * with aspect-ratio preservation and a clean fallback if the asset is not yet present.
 */
export function BrandLogo({
  variant = "light",
  compact = false,
  subtitle = "",
  showText = false,
  height = 34,
}) {
  const [imgError, setImgError] = useState(false);
  const isSidebar = variant === "sidebar";

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0, maxWidth: "100%" }}>
      {!imgError ? (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: isSidebar ? "#ffffff" : "transparent",
            borderRadius: isSidebar ? 8 : 0,
            padding: isSidebar ? (compact ? "4px" : "4px 8px") : 0,
            flexShrink: 0,
            boxShadow: isSidebar ? "0 1px 3px rgba(0, 0, 0, 0.14)" : "none",
          }}
        >
          <img
            src="/PS-LOGO-07-09-2020.webp"
            alt="PowerStudent"
            onError={() => setImgError(true)}
            style={{
              height: compact ? 28 : height,
              width: compact ? 28 : "auto",
              maxWidth: compact ? 28 : 165,
              objectFit: "contain",
              display: "block",
            }}
          />
        </div>
      ) : (
        <div
          style={{
            width: compact ? 36 : 36,
            height: compact ? 36 : 36,
            borderRadius: 9,
            background: isSidebar ? "#ffffff" : "var(--primary)",
            color: isSidebar ? "var(--sidebar-bg)" : "#ffffff",
            display: "grid",
            placeItems: "center",
            fontWeight: 800,
            fontSize: 14,
            letterSpacing: "-0.04em",
            flexShrink: 0,
            boxShadow: "0 2px 6px rgba(23, 54, 93, 0.2)",
          }}
        >
          PS
        </div>
      )}

      {!compact && (showText || imgError || subtitle) && (
        <div style={{ minWidth: 0 }}>
          {(showText || imgError) && (
            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: isSidebar ? "#ffffff" : "var(--heading)",
                lineHeight: 1.2,
                letterSpacing: "-0.01em",
              }}
            >
              PowerStudent
            </div>
          )}
          {subtitle && (
            <div
              style={{
                fontSize: 12,
                color: isSidebar ? "var(--sidebar-muted)" : "var(--text-secondary)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
