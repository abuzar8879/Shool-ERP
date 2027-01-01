import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, Search, X } from "lucide-react";
import { Input } from "../ui/index.js";

export const ALLERGY_SUGGESTIONS = [
  "Dust Allergy",
  "Pollen Allergy",
  "Peanut Allergy",
  "Milk Allergy",
  "Egg Allergy",
  "Other Food Allergy",
  "Medicine Allergy",
  "Insect Sting Allergy",
  "No Known Allergies",
];

const NONE_LABEL = "No Known Allergies";

export function parseAllergyString(value = "") {
  return String(value || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function serializeAllergies(tags = []) {
  return tags.map((s) => String(s || "").trim()).filter(Boolean).join(", ");
}

/**
 * Multi-tag searchable allergy input with custom entry and mutually exclusive
 * "No Known Allergies" option.
 */
export default function AllergyTagInput({ value = "", onChange }) {
  const tags = useMemo(() => parseAllergyString(value), [value]);
  const hasNoKnown = tags.some((t) => t.toLowerCase() === NONE_LABEL.toLowerCase());
  const actualAllergies = tags.filter((t) => t.toLowerCase() !== NONE_LABEL.toLowerCase());

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [localMsg, setLocalMsg] = useState("");
  const boxRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filteredSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALLERGY_SUGGESTIONS.filter((opt) => {
      if (tags.some((t) => t.toLowerCase() === opt.toLowerCase())) return false;
      if (hasNoKnown && opt !== NONE_LABEL) return false;
      if (!q) return true;
      return opt.toLowerCase().includes(q);
    });
  }, [query, tags, hasNoKnown]);

  function addTag(raw) {
    const label = String(raw || "").trim();
    if (!label) return;
    setLocalMsg("");

    if (label.toLowerCase() === NONE_LABEL.toLowerCase()) {
      onChange?.(NONE_LABEL);
      setQuery("");
      setOpen(false);
      return;
    }

    if (hasNoKnown) {
      setLocalMsg('Remove "No Known Allergies" first before adding an allergy.');
      return;
    }

    if (tags.some((t) => t.toLowerCase() === label.toLowerCase())) {
      setQuery("");
      return;
    }

    onChange?.(serializeAllergies([...tags, label]));
    setQuery("");
  }

  function removeTag(target) {
    setLocalMsg("");
    onChange?.(serializeAllergies(tags.filter((t) => t !== target)));
  }

  const trimmedQuery = query.trim();
  const canAddCustom =
    trimmedQuery.length > 0 &&
    !hasNoKnown &&
    !tags.some((t) => t.toLowerCase() === trimmedQuery.toLowerCase()) &&
    !ALLERGY_SUGGESTIONS.some((s) => s.toLowerCase() === trimmedQuery.toLowerCase());

  return (
    <div ref={boxRef} style={{ display: "flex", flexDirection: "column", gap: 8, position: "relative" }}>
      <label style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
        Allergies
      </label>

      {/* Selected Tags */}
      {tags.length > 0 && (
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          {tags.map((tag) => {
            const isNone = tag.toLowerCase() === NONE_LABEL.toLowerCase();
            return (
              <span
                key={tag}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "5px 10px",
                  borderRadius: 999,
                  fontSize: 13,
                  fontWeight: 600,
                  background: isNone ? "#F0FDF4" : "#FEF2F2",
                  border: `1px solid ${isNone ? "#BBF7D0" : "#FCA5A5"}`,
                  color: isNone ? "#166534" : "#991B1B",
                }}
              >
                {isNone ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove ${tag}`}
                  style={{ border: 0, background: "transparent", color: "inherit", cursor: "pointer", padding: 0, display: "grid", placeItems: "center" }}
                >
                  <X size={13} />
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Search & Custom Input */}
      <div style={{ position: "relative" }}>
        <Search
          size={15}
          style={{
            position: "absolute",
            left: 11,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-muted)",
            pointerEvents: "none",
          }}
        />
        <Input
          value={query}
          disabled={hasNoKnown}
          placeholder={
            hasNoKnown
              ? 'Remove "No Known Allergies" to add another allergy'
              : "Search allergy suggestions or type custom allergy..."
          }
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setLocalMsg("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && trimmedQuery) {
              e.preventDefault();
              addTag(trimmedQuery);
            }
          }}
          style={{ paddingLeft: 34, paddingRight: trimmedQuery && !hasNoKnown ? 76 : 12 }}
          autoComplete="off"
        />
        {trimmedQuery && !hasNoKnown && (
          <button
            type="button"
            onClick={() => addTag(trimmedQuery)}
            style={{
              position: "absolute",
              right: 6,
              top: "50%",
              transform: "translateY(-50%)",
              border: 0,
              borderRadius: 6,
              padding: "4px 9px",
              background: "#2563EB",
              color: "#fff",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
            }}
          >
            <Plus size={12} /> Add
          </button>
        )}

        {open && !hasNoKnown && (filteredSuggestions.length > 0 || canAddCustom) && (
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
              maxHeight: 230,
              overflowY: "auto",
            }}
          >
            {filteredSuggestions.map((item) => {
              const isNone = item === NONE_LABEL;
              return (
                <button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => addTag(item)}
                  style={{
                    width: "100%",
                    textAlign: "left",
                    border: 0,
                    background: "transparent",
                    color: isNone ? "#166534" : "var(--heading)",
                    padding: "8px 10px",
                    borderRadius: 7,
                    fontSize: 13.5,
                    fontWeight: isNone ? 700 : 500,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = isNone ? "#F0FDF4" : "var(--primary-soft)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <span>{item}</span>
                  {isNone && <span style={{ fontSize: 11, color: "#15803D" }}>Clears others</span>}
                </button>
              );
            })}
            {canAddCustom && (
              <button
                type="button"
                onClick={() => addTag(trimmedQuery)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  border: "1px dashed #2563EB",
                  background: "#EFF6FF",
                  color: "#1D4ED8",
                  padding: "8px 10px",
                  borderRadius: 7,
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  marginTop: filteredSuggestions.length > 0 ? 4 : 0,
                }}
              >
                + Add custom allergy &ldquo;{trimmedQuery}&rdquo;
              </button>
            )}
          </div>
        )}
      </div>

      <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
        Select known allergies or type another allergy.
      </span>

      {localMsg && (
        <span style={{ fontSize: 12.5, color: "#DC2626", fontWeight: 600 }}>{localMsg}</span>
      )}

      {/* Clear Allergy Warning Section */}
      {actualAllergies.length > 0 && (
        <div
          role="alert"
          style={{
            background: "#FFF7ED",
            border: "1.5px solid #EA580C",
            borderRadius: 10,
            padding: "10px 13px",
            color: "#9A3412",
            display: "flex",
            alignItems: "center",
            gap: 9,
            fontSize: 13.5,
          }}
        >
          <AlertTriangle size={18} style={{ color: "#EA580C", flexShrink: 0 }} />
          <span>
            <strong>Allergy Warning:</strong> {actualAllergies.join(", ")}
          </span>
        </div>
      )}
    </div>
  );
}
