import React from "react";
import { Search, X } from "lucide-react";

export function SearchFilterBar({
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  children,
  onClear,
  hasActiveFilters = false,
}) {
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
      {onSearchChange && (
        <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 360 }}>
          <Search
            size={15}
            style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", pointerEvents: "none" }}
          />
          <input
            type="search"
            className="ps-input"
            style={{ paddingLeft: 34 }}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
          />
        </div>
      )}
      {children}
      {hasActiveFilters && onClear && (
        <button type="button" className="ps-btn ps-btn-ghost ps-btn-sm" onClick={onClear}>
          <X size={14} /> Clear
        </button>
      )}
    </div>
  );
}
