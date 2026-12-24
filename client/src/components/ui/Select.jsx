import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

export function Select({ invalid = false, className = "", children, ...props }) {
  return (
    <select
      className={`ps-select ${invalid ? "ps-input-invalid" : ""} ${className}`.trim()}
      aria-invalid={invalid ? "true" : undefined}
      {...props}
    >
      {children}
    </select>
  );
}

/**
 * Keyboard-accessible searchable dropdown for classes, sections, schools, or guardians.
 */
export function SearchableSelect({
  options = [],
  value = "",
  onChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Type to filter...",
  disabled = false,
  invalid = false,
  clearable = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  const selected = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)) || null,
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => String(opt.label).toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    function handleOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  return (
    <div ref={containerRef} style={{ position: "relative", width: "100%" }}>
      <button
        type="button"
        disabled={disabled}
        className={`ps-input ${invalid ? "ps-input-invalid" : ""}`.trim()}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          textAlign: "left",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <span style={{ color: selected ? "var(--text-primary)" : "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {selected ? selected.label : placeholder}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          {clearable && selected && !disabled && (
            <X
              size={14}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.("");
              }}
            />
          )}
          <ChevronDown size={15} style={{ color: "var(--text-muted)" }} />
        </span>
      </button>

      {open && !disabled && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            background: "#fff",
            border: "1px solid var(--border-strong)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-md)",
            zIndex: 45,
            padding: 6,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 8px", borderBottom: "1px solid var(--border)", marginBottom: 4 }}>
            <Search size={14} style={{ color: "var(--text-muted)" }} />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              style={{ border: 0, outline: 0, width: "100%", fontSize: 13.5, background: "transparent" }}
            />
          </div>
          <div style={{ maxHeight: 220, overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <div style={{ padding: "10px 8px", fontSize: 13, color: "var(--text-muted)", textAlign: "center" }}>
                No matching options
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange?.(opt.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      padding: "8px 10px",
                      border: 0,
                      borderRadius: 7,
                      background: isSelected ? "var(--primary-soft)" : "transparent",
                      color: isSelected ? "var(--primary-active)" : "var(--text-primary)",
                      fontWeight: isSelected ? 600 : 400,
                      fontSize: 13.5,
                      cursor: "pointer",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
