import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Plus, Search, UserCheck, X } from "lucide-react";
import { Button, Input, StatusBadge } from "../ui/index.js";
import { formatStudentName, hasAllergies, useHealthSafetyStore } from "../../data/healthSafetyStore.js";

/**
 * Reusable student autocomplete input for Health Check-ups, Incidents & First Aid,
 * and Medication Records. Never uses a <select> dropdown.
 */
export default function StudentPicker({
  value = "",
  onChange,
  onAddNewStudent,
  required = true,
  label = "Student",
  error = "",
}) {
  const { students } = useHealthSafetyStore();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const selected = useMemo(
    () => students.find((s) => s.id === value) || null,
    [students, value]
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const hay = `${formatStudentName(s)} ${s.className} ${s.division}`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, query]);

  useEffect(() => {
    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function pick(student) {
    onChange?.(student.id, student);
    setQuery("");
    setOpen(false);
  }

  function clearSelection() {
    onChange?.("", null);
    setQuery("");
    setOpen(true);
  }

  return (
    <div ref={boxRef} style={{ display: "flex", flexDirection: "column", gap: 6, position: "relative" }}>
      <label style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
        {label} {required && <span style={{ color: "#DC2626" }}>*</span>}
      </label>

      {selected ? (
        <div
          style={{
            border: hasAllergies(selected) ? "1.5px solid #EF4444" : "1px solid var(--primary-light)",
            background: hasAllergies(selected) ? "#FEF2F2" : "var(--primary-soft)",
            borderRadius: 10,
            padding: "11px 14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <UserCheck size={16} style={{ color: hasAllergies(selected) ? "#DC2626" : "var(--primary)" }} />
              <strong style={{ fontSize: 15, color: "var(--heading)" }}>{formatStudentName(selected)}</strong>
              <StatusBadge tone="blue">
                {selected.className}{selected.division ? ` · Div ${selected.division}` : ""}
              </StatusBadge>
            </div>

            {hasAllergies(selected) ? (
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#991B1B", fontWeight: 600 }}>
                <AlertTriangle size={14} style={{ color: "#DC2626", flexShrink: 0 }} />
                <span>Allergy Alert: {selected.allergies}</span>
              </div>
            ) : (
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                Allergies: None recorded
              </span>
            )}
          </div>

          <Button size="sm" variant="secondary" icon={<X size={13} />} onClick={clearSelection}>
            Change
          </Button>
        </div>
      ) : (
        <div style={{ position: "relative" }}>
          <Search
            size={15}
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text-muted)",
              pointerEvents: "none",
            }}
          />
          <Input
            value={query}
            placeholder="Type student name"
            aria-label="Type student name"
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            style={{ paddingLeft: 36 }}
          />

          {open && (
            <div
              role="listbox"
              style={{
                position: "absolute",
                top: "calc(100% + 4px)",
                left: 0,
                right: 0,
                zIndex: 40,
                background: "#ffffff",
                border: "1px solid var(--border-strong)",
                borderRadius: 10,
                boxShadow: "0 12px 28px rgba(15, 23, 42, 0.14)",
                maxHeight: 260,
                overflowY: "auto",
                padding: 6,
              }}
            >
              {matches.length > 0 ? (
                matches.map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    role="option"
                    aria-selected={false}
                    onClick={() => pick(stu)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      border: 0,
                      background: "transparent",
                      borderRadius: 8,
                      padding: "9px 10px",
                      cursor: "pointer",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                  >
                    <div>
                      <strong style={{ display: "block", fontSize: 14, color: "var(--heading)" }}>
                        {formatStudentName(stu)}
                      </strong>
                      <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                        {stu.className}{stu.division ? ` · Div ${stu.division}` : ""}
                      </span>
                    </div>
                    {hasAllergies(stu) ? (
                      <StatusBadge tone="red">Allergy</StatusBadge>
                    ) : (
                      <StatusBadge tone="success">No Allergy</StatusBadge>
                    )}
                  </button>
                ))
              ) : (
                <div style={{ padding: 14, textAlign: "center", display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
                  <span style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                    No student found for <strong>&ldquo;{query.trim()}&rdquo;</strong>
                  </span>
                  {onAddNewStudent && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Plus size={14} />}
                      onClick={() => {
                        setOpen(false);
                        onAddNewStudent(query.trim());
                      }}
                    >
                      Add new student
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {error && (
        <span style={{ fontSize: 12.5, color: "#DC2626", fontWeight: 500 }}>{error}</span>
      )}
    </div>
  );
}
