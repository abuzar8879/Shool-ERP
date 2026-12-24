import React from "react";

export function StickyActionBar({ left = null, right = null, children }) {
  return (
    <div className="ps-sticky-bar">
      <div>{left}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {children || right}
      </div>
    </div>
  );
}
