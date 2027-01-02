import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  KeyRound,
  ShieldAlert,
} from "lucide-react";
import { Button, Input } from "../../ui/index.js";

function evaluateStrength(password) {
  const rules = {
    length: password.length >= 8,
    letter: /[A-Za-z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(rules).filter(Boolean).length;
  const label = score <= 1 ? "Weak" : score <= 3 ? "Fair" : "Strong";
  const color = score <= 1 ? "#dc2626" : score <= 3 ? "#d97706" : "#15803d";
  return { rules, score, label, color, allPassed: score === 4 };
}

function PasswordInput({ label, value, onChange, shown, onToggle, placeholder }) {
  return (
    <label style={{ display: "grid", gap: 5, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
      {label}
      <div style={{ position: "relative" }}>
        <Input
          type={shown ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          style={{ paddingRight: 40 }}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={shown ? "Hide password" : "Show password"}
          style={{
            position: "absolute",
            right: 8,
            top: "50%",
            transform: "translateY(-50%)",
            border: 0,
            background: "transparent",
            color: "#64748b",
            cursor: "pointer",
            display: "grid",
            placeItems: "center",
            padding: 4,
          }}
        >
          {shown ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </label>
  );
}

export default function ParentChangePasswordSection({ onToast }) {
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  const strength = useMemo(() => evaluateStrength(newPw), [newPw]);
  const matches = Boolean(newPw) && newPw === confirmPw;

  function handleSubmit(e) {
    e.preventDefault();
    setDemoSubmitted(false);
    if (!currentPw) {
      setError("Current Password is required.");
      return;
    }
    if (!strength.allPassed) {
      setError("New Password must meet all 4 security rules below.");
      return;
    }
    if (!matches) {
      setError("New Password and Confirm Password do not match.");
      return;
    }
    // Demo only: never store, change, or log any password value
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setError("");
    setDemoSubmitted(true);
    onToast?.("Demo only — no password was changed or stored.");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Account / <strong style={{ color: "#17365d" }}>Change Password</strong>
        </div>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Change Password
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
          Preview password validation and strength rules (Demo mode only).
        </p>
      </div>

      <div
        role="alert"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "11px 15px",
          borderRadius: 10,
          background: "#fef3c7",
          border: "1px solid #fcd34d",
          color: "#92400e",
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <ShieldAlert size={18} style={{ flexShrink: 0 }} />
        <span>Demo only — passwords are never changed, stored, or logged.</span>
      </div>

      {demoSubmitted && (
        <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "12px 15px", borderRadius: 10, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", fontSize: 13.5, fontWeight: 650 }}>
          <CheckCircle2 size={18} />
          <span>Demo only: validation passed! No password was changed, stored, or logged.</span>
        </div>
      )}

      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 20, maxWidth: 540 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 16.5, color: "#17365d", display: "flex", alignItems: "center", gap: 8 }}>
          <KeyRound size={18} color="#2563eb" /> Update Password (Demo)
        </h2>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {error && (
            <div role="alert" style={{ padding: "9px 12px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: 13 }}>
              {error}
            </div>
          )}

          <PasswordInput
            label="Current Password *"
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            shown={showCurrent}
            onToggle={() => setShowCurrent((v) => !v)}
            placeholder="Enter current password"
          />

          <PasswordInput
            label="New Password *"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            shown={showNew}
            onToggle={() => setShowNew((v) => !v)}
            placeholder="Create a strong password"
          />

          {/* Strength Bar */}
          {newPw && (
            <div style={{ display: "grid", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700 }}>
                <span style={{ color: "#475569" }}>Password Strength</span>
                <span style={{ color: strength.color }}>{strength.label}</span>
              </div>
              <div style={{ height: 7, borderRadius: 99, background: "#e2e8f0", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${(strength.score / 4) * 100}%`,
                    height: "100%",
                    background: strength.color,
                    transition: "width 0.2s ease",
                  }}
                />
              </div>
            </div>
          )}

          <PasswordInput
            label="Confirm Password *"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            shown={showConfirm}
            onToggle={() => setShowConfirm((v) => !v)}
            placeholder="Re-enter new password"
          />

          {/* Live Rules Checklist */}
          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, display: "grid", gap: 6, fontSize: 12.5 }}>
            <strong style={{ color: "#17365d", fontSize: 12 }}>Password Rules</strong>
            {[
              [strength.rules.length, "At least 8 characters"],
              [strength.rules.letter, "Contains a letter (A–Z or a–z)"],
              [strength.rules.number, "Contains a number (0–9)"],
              [strength.rules.symbol, "Contains a symbol (!@#$%^&* etc.)"],
              [matches, "New Password and Confirm Password match"],
            ].map(([ok, text]) => (
              <div key={text} style={{ display: "flex", alignItems: "center", gap: 7, color: ok ? "#15803d" : "#64748b", fontWeight: ok ? 650 : 500 }}>
                {ok ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                <span>{text}</span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 4 }}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCurrentPw("");
                setNewPw("");
                setConfirmPw("");
                setError("");
                setDemoSubmitted(false);
              }}
            >
              Clear
            </Button>
            <Button type="submit" variant="primary" icon={<KeyRound size={14} />}>
              Validate Demo Change
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
