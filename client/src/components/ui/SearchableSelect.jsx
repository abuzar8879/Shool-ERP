import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

/**
 * Reusable single-input searchable dropdown component.
 * Supports keyboard navigation (ArrowUp/ArrowDown/Enter/Escape), outside click close,
 * auto upward flip when space below is tight, custom option rendering, and clear button.
 */
export function SearchableSelect({
  options = [],
  value = "",
  onChange,
  placeholder = "Search and select...",
  getOptionValue = (opt) => opt?.value ?? opt?.id ?? "",
  getOptionLabel = (opt) => opt?.label ?? opt?.name ?? "",
  getOptionSearchText = (opt) => `${getOptionLabel(opt)} ${opt?.subtitle || ""}`,
  renderOption,
  clearable = true,
  disabled = false,
  loading = false,
  required = false,
  emptyMessage = "No results found",
  ariaLabel,
  id,
}) {
  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [openUpward, setOpenUpward] = useState(false);

  const selectedOption = useMemo(
    () => options.find((opt) => String(getOptionValue(opt)) === String(value)) || null,
    [options, value, getOptionValue]
  );

  // Sync display text when closed
  const displayValue = open ? query : selectedOption ? String(getOptionLabel(selectedOption)) : "";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => String(getOptionSearchText(opt) || "").toLowerCase().includes(q));
  }, [options, query, getOptionSearchText]);

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const computeDirection = () => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setOpenUpward(spaceBelow < 260 && spaceAbove > spaceBelow);
  };

  const openMenu = () => {
    if (disabled) return;
    computeDirection();
    setOpen(true);
    setQuery("");
  };

  const selectItem = (opt) => {
    const nextVal = getOptionValue(opt);
    onChange?.(nextVal, opt);
    setOpen(false);
    setQuery("");
  };

  const clearSelection = (e) => {
    e.stopPropagation();
    onChange?.("", null);
    setQuery("");
    setOpen(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter")) {
      e.preventDefault();
      openMenu();
      return;
    }
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      setQuery("");
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIndex((idx) => (filtered.length ? (idx + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIndex((idx) => (filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[highlightIndex];
      if (target) selectItem(target);
    }
  };

  return (
    <div ref={wrapperRef} style={{ position: "relative", width: "100%" }}>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <Search
          size={15}
          style={{
            position: "absolute",
            left: 11,
            color: disabled ? "#94a3b8" : "#64748b",
            pointerEvents: "none",
          }}
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-label={ariaLabel || placeholder}
          required={required && !value}
          disabled={disabled}
          value={displayValue}
          placeholder={placeholder}
          onFocus={openMenu}
          onClick={() => {
            if (!open) openMenu();
          }}
          onChange={(e) => {
            if (!open) {
              computeDirection();
              setOpen(true);
            }
            setQuery(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          style={{
            width: "100%",
            padding: clearable && (value || query) ? "8px 54px 8px 34px" : "8px 32px 8px 34px",
            borderRadius: 8,
            border: open ? "1.5px solid #2879c7" : "1px solid #cbd5e1",
            boxShadow: open ? "0 0 0 3px rgba(40,121,199,0.12)" : "none",
            background: disabled ? "#f1f5f9" : "#fff",
            color: "#0f172a",
            fontSize: 13.5,
            lineHeight: 1.4,
            outline: "none",
            cursor: disabled ? "not-allowed" : "text",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: 8,
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}
        >
          {clearable && !disabled && (value || query) && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={clearSelection}
              style={{
                border: "none",
                background: "transparent",
                padding: 3,
                cursor: "pointer",
                color: "#64748b",
                display: "flex",
                alignItems: "center",
                borderRadius: 4,
              }}
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown
            size={15}
            style={{
              color: "#64748b",
              pointerEvents: "none",
              transform: open ? "rotate(180deg)" : "none",
              transition: "transform 0.15s ease",
            }}
          />
        </div>
      </div>

      {open && !disabled && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            [openUpward ? "bottom" : "top"]: "calc(100% + 4px)",
            background: "#fff",
            border: "1px solid #cbd5e1",
            borderRadius: 10,
            boxShadow: "0 12px 28px rgba(15,23,42,0.14)",
            maxHeight: 240,
            overflowY: "auto",
            overflowX: "hidden",
            zIndex: 80,
          }}
        >
          {loading ? (
            <div style={{ padding: 14, textAlign: "center", fontSize: 13, color: "#64748b" }}>
              Loading options...
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 14, textAlign: "center", fontSize: 13, color: "#64748b" }}>
              {emptyMessage}
            </div>
          ) : (
            filtered.map((opt, idx) => {
              const optVal = getOptionValue(opt);
              const isSelected = String(optVal) === String(value);
              const isHighlighted = idx === highlightIndex;
              return (
                <button
                  key={String(optVal)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectItem(opt);
                  }}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    border: "none",
                    borderBottom: "1px solid #f1f5f9",
                    padding: "9px 12px",
                    background: isSelected ? "#dbeafe" : isHighlighted ? "#eff6ff" : "#fff",
                    color: "#0f172a",
                    cursor: "pointer",
                    display: "block",
                  }}
                >
                  {renderOption ? (
                    renderOption(opt, { isSelected, isHighlighted })
                  ) : (
                    <span style={{ fontSize: 13.5, fontWeight: isSelected ? 600 : 500 }}>
                      {getOptionLabel(opt)}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default SearchableSelect;
