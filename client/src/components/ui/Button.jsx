import React from "react";
import { LoaderCircle } from "lucide-react";

/**
 * Reusable PowerStudent button supporting royal blue primary, soft blue,
 * secondary, danger, and ghost variants.
 */
export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  icon = null,
  className = "",
  children,
  disabled,
  type = "button",
  ...rest
}) {
  const variantClass =
    variant === "primary"
      ? "ps-btn-primary"
      : variant === "soft"
      ? "ps-btn-soft"
      : variant === "danger"
      ? "ps-btn-danger"
      : variant === "ghost"
      ? "ps-btn-ghost"
      : "";

  const sizeClass =
    size === "sm" ? "ps-btn-sm" : size === "lg" ? "ps-btn-lg" : "ps-btn-md";

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`ps-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {loading ? <LoaderCircle size={15} className="spin" /> : icon}
      {children}
    </button>
  );
}
