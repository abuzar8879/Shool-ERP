import React from "react";

export function Checkbox({ label, checked, onChange, disabled = false, id }) {
  return (
    <label
      htmlFor={id}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        fontSize: 14,
        color: disabled ? "var(--text-muted)" : "var(--text-primary)",
        cursor: disabled ? "not-allowed" : "pointer",
      }}
    >
      <input
        id={id}
        type="checkbox"
        checked={Boolean(checked)}
        onChange={onChange}
        disabled={disabled}
        style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "inherit" }}
      />
      {label && <span>{label}</span>}
    </label>
  );
}

export function RadioGroup({ name, options = [], value, onChange, direction = "row" }) {
  return (
    <div
      role="radiogroup"
      style={{
        display: "flex",
        flexDirection: direction,
        flexWrap: "wrap",
        gap: 14,
      }}
    >
      {options.map((opt) => (
        <label
          key={opt.value}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            fontSize: 14,
            cursor: opt.disabled ? "not-allowed" : "pointer",
          }}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={String(value) === String(opt.value)}
            disabled={opt.disabled}
            onChange={() => onChange?.(opt.value)}
            style={{ width: 16, height: 16, accentColor: "var(--primary)" }}
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
}
