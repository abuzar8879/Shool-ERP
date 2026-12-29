import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, X } from "lucide-react";

/**
 * Reusable single-input searchable dropdown component.
 * Renders the dropdown list in a fixed document.body portal so it is NEVER
 * clipped by parent containers with overflow: auto / hidden (tables, cards, modals).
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
  const menuRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 240, maxHeight: 240 });

  const selectedOption = useMemo(
    () => options.find((opt) => String(getOptionValue(opt)) === String(value)) || null,
    [options, value, getOptionValue]
  );

  const displayValue = open ? query : selectedOption ? String(getOptionLabel(selectedOption)) : "";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => String(getOptionSearchText(opt) || "").toLowerCase().includes(q));
  }, [options, query, getOptionSearchText]);

  const updateCoords = () => {
    if (!wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const flip = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(240, flip ? spaceAbove : spaceBelow));
    setCoords({
      left: rect.left,
      width: rect.width,
      top: flip ? undefined : rect.bottom + 4,
      bottom: flip ? window.innerHeight - rect.top + 4 : undefined,
      maxHeight,
    });
  };

  useEffect(() => {
    setHighlightIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    updateCoords();
    const handleOutside = (e) => {
      if (wrapperRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
      setQuery("");
    };
    const handleReposition = () => updateCoords();
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open]);

  const openMenu = () => {
    if (disabled) return;
    updateCoords();
    setOpen(true);
    setQuery("");
  };

  const selectItem = (opt) => {
    onChange?.(getOptionValue(opt), opt);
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
              updateCoords();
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

      {open && !disabled && typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
              background: "#fff",
              border: "1px solid #cbd5e1",
              borderRadius: 10,
              boxShadow: "0 14px 32px rgba(15,23,42,0.18)",
              maxHeight: coords.maxHeight,
              overflowY: "auto",
              overflowX: "hidden",
              zIndex: 9999,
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
          </div>,
          document.body
        )}
    </div>
  );
}

export default SearchableSelect;
