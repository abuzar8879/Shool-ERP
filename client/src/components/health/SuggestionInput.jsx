import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { Input } from "../ui/index.js";

/**
 * Lightweight searchable type-ahead input with predefined demo suggestions.
 * Users can pick a suggestion OR enter any custom text.
 */
export default function SuggestionInput({
  value = "",
  onChange,
  suggestions = [],
  placeholder = "",
  icon = null,
  helperText = "",
  disabled = false,
  id,
  name,
  ariaLabel,
  suggestionLabel = "Demo suggestions",
  maxSuggestions = 6,
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const filtered = useMemo(() => {
    const q = String(value || "").trim().toLowerCase();
    const list = q
      ? suggestions.filter((item) => String(item).toLowerCase().includes(q))
      : suggestions;
    return list.slice(0, maxSuggestions);
  }, [value, suggestions, maxSuggestions]);

  useEffect(() => {
    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div ref={boxRef} style={{ position: "relative", display: "flex", flexDirection: "column", gap: 4 }}>
      <div style={{ position: "relative" }}>
        {icon && (
          <span
            style={{
              position: "absolute",
              left: 11,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
              pointerEvents: "none",
              display: "grid",
              placeItems: "center",
            }}
          >
            {icon}
          </span>
        )}
        <Input
          id={id}
          name={name}
          aria-label={ariaLabel}
          disabled={disabled}
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange?.(e.target.value);
            setOpen(true);
          }}
          style={{
            paddingLeft: icon ? 34 : 12,
            paddingRight: 30,
          }}
          autoComplete="off"
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle suggestions"
          style={{
            position: "absolute",
            right: 8,
            top: "50%",
            transform: "translateY(-50%)",
            border: 0,
            background: "transparent",
            color: "var(--text-muted)",
            cursor: disabled ? "not-allowed" : "pointer",
            display: "grid",
            placeItems: "center",
            padding: 2,
          }}
        >
          <ChevronDown size={15} />
        </button>

        {open && !disabled && filtered.length > 0 && (
          <div
            role="listbox"
            style={{
              position: "absolute",
              top: "calc(100% + 4px)",
              left: 0,
              right: 0,
              zIndex: 45,
              background: "#ffffff",
              border: "1px solid var(--border-strong)",
              borderRadius: 10,
              boxShadow: "0 10px 24px rgba(15, 23, 42, 0.13)",
              padding: 6,
              maxHeight: 220,
              overflowY: "auto",
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", padding: "3px 8px 5px", textTransform: "uppercase", letterSpacing: "0.04em", display: "flex", alignItems: "center", gap: 4 }}>
              <Sparkles size={11} /> {suggestionLabel}
            </div>
            {filtered.map((item) => (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={String(value).trim().toLowerCase() === String(item).toLowerCase()}
                onClick={() => {
                  onChange?.(item);
                  setOpen(false);
                }}
                style={{
                  width: "100%",
                  textAlign: "left",
                  border: 0,
                  background:
                    String(value).trim().toLowerCase() === String(item).toLowerCase()
                      ? "var(--primary-soft)"
                      : "transparent",
                  color: "var(--heading)",
                  padding: "7px 9px",
                  borderRadius: 7,
                  fontSize: 13.5,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background =
                    String(value).trim().toLowerCase() === String(item).toLowerCase()
                      ? "var(--primary-soft)"
                      : "transparent";
                }}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      {helperText && (
        <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{helperText}</span>
      )}
    </div>
  );
}
