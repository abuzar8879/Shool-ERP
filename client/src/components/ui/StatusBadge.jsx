import React from "react";

const TONE_MAP = {
  mint: "ps-badge-success",
  success: "ps-badge-success",
  confirmed: "ps-badge-success",
  verified: "ps-badge-success",
  paid: "ps-badge-success",
  active: "ps-badge-success",
  indigo: "ps-badge-indigo",
  approved: "ps-badge-indigo",
  purple: "ps-badge-purple",
  amber: "ps-badge-amber",
  pending: "ps-badge-amber",
  waitlisted: "ps-badge-amber",
  returned: "ps-badge-amber",
  under_review: "ps-badge-amber",
  blue: "ps-badge-blue",
  registered: "ps-badge-blue",
  interested: "ps-badge-blue",
  red: "ps-badge-red",
  rejected: "ps-badge-red",
  cancelled: "ps-badge-red",
  failed: "ps-badge-red",
  neutral: "ps-badge-neutral",
  draft: "ps-badge-neutral",
};

export function StatusBadge({ tone = "neutral", label, children, className = "" }) {
  const normalized = String(tone || "neutral").toLowerCase();
  const toneClass = TONE_MAP[normalized] || "ps-badge-neutral";
  return <span className={`ps-badge ${toneClass} ${className}`.trim()}>{children || label}</span>;
}
