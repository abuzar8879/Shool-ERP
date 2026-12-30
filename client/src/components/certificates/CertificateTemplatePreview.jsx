import React, { useState } from "react";
import { Award } from "lucide-react";
import {
  CERTIFICATE_TYPE_HEADINGS,
  SAMPLE_PREVIEW_DATA,
  getTemplateDimensions,
  renderTemplateBodyWithSample,
} from "../../data/certificateTemplateStore.js";
import CertificateDesignRenderer from "./CertificateDesignRenderer.jsx";

/**
 * Shared live certificate template renderer used for:
 * - Miniature gallery thumbnails
 * - Full-size template preview modal
 * - Future Design Editor canvas
 */
export default function CertificateTemplatePreview({
  template,
  school = null,
  branch = null,
  scale = 0.25,
  showSampleWatermark = true,
  customData = null,
}) {
  const [logoError, setLogoError] = useState(false);

  const dims = getTemplateDimensions(template?.paperSize || "A4", template?.orientation || "Portrait");
  const isLandscape = template?.orientation === "Landscape";

  const schoolName = school?.name || SAMPLE_PREVIEW_DATA.school_name;
  const branchName = branch?.name || SAMPLE_PREVIEW_DATA.branch_name;
  const schoolAddress = branch?.address || school?.address || SAMPLE_PREVIEW_DATA.school_address;
  const schoolLogo = school?.logoUrl || school?.logoPath || SAMPLE_PREVIEW_DATA.school_logo;
  const schoolCode = school?.code || SAMPLE_PREVIEW_DATA.school_code;
  const udiseCode = school?.udiseCode || SAMPLE_PREVIEW_DATA.udise_code;
  const phone = branch?.phone || school?.phone || "";
  const email = branch?.email || school?.email || "";

  const overrides = customData || {
    school_name: schoolName,
    branch_name: branchName,
    school_address: schoolAddress,
    school_logo: schoolLogo,
    school_code: schoolCode,
    udise_code: udiseCode,
  };

  if (template?.design?.elements && Array.isArray(template.design.elements)) {
    return (
      <CertificateDesignRenderer
        design={template.design}
        data={{ ...SAMPLE_PREVIEW_DATA, ...overrides }}
        zoom={scale}
        mode="preview"
        showSampleWatermark={showSampleWatermark}
      />
    );
  }

  const heading =
    CERTIFICATE_TYPE_HEADINGS[template?.certificateType] ||
    String(template?.name || "CERTIFICATE").toUpperCase();

  const rendered = renderTemplateBodyWithSample(template, overrides).rendered;
  const paragraphs = rendered
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const borderColor = template?.borderConfig?.color || "#17365d";
  const innerAccent = template?.borderConfig?.innerAccent || "#93c5fd";
  const fontFamily = template?.fontConfig?.family || 'Georgia, "Times New Roman", serif';
  const showDetailTable =
    template?.certificateType === "LEAVING" ||
    template?.certificateType === "TRANSFER" ||
    template?.certificateType === "CHARACTER";

  const certNoSample =
    template?.certificateType === "BONAFIDE"
      ? "BC-2026-0001"
      : template?.certificateType === "LEAVING"
      ? "LC-2026-001"
      : template?.certificateType === "TRANSFER"
      ? "TC-2026-001"
      : template?.certificateType === "CHARACTER"
      ? "CC-2026-001"
      : "CERT-2026-001";

  return (
    <div
      style={{
        width: dims.width * scale,
        height: dims.height * scale,
        position: "relative",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: dims.width,
          height: dims.height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          background: "#fff",
          padding: isLandscape ? 32 : 40,
          fontFamily,
          color: "#0f172a",
          position: "relative",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            border: `4px double ${borderColor}`,
            padding: isLandscape ? "28px 36px" : "42px 44px",
            position: "relative",
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 5,
              border: `1px solid ${innerAccent}`,
              pointerEvents: "none",
            }}
          />

          {showSampleWatermark && (
            <div
              style={{
                position: "absolute",
                top: "48%",
                left: "50%",
                transform: "translate(-50%, -50%) rotate(-32deg)",
                fontSize: isLandscape ? 82 : 96,
                fontWeight: 800,
                color: "rgba(23, 54, 93, 0.07)",
                letterSpacing: "0.14em",
                pointerEvents: "none",
                fontFamily: '"Segoe UI", Arial, sans-serif',
                zIndex: 0,
              }}
            >
              SAMPLE
            </div>
          )}

          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              borderBottom: `2px solid ${borderColor}`,
              paddingBottom: 14,
              marginBottom: 14,
              position: "relative",
              zIndex: 1,
            }}
          >
            <div
              style={{
                width: template?.logoConfig?.size || 64,
                height: template?.logoConfig?.size || 64,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                borderRadius: 8,
                background: logoError ? "#eff6ff" : "transparent",
                border: logoError ? "1px solid #bfdbfe" : "none",
                color: "#17365d",
              }}
            >
              {logoError ? (
                <Award size={32} />
              ) : (
                <img
                  src={schoolLogo}
                  alt="Logo"
                  onError={() => setLogoError(true)}
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              )}
            </div>
            <div style={{ flex: 1, textAlign: "center", paddingRight: template?.logoConfig?.size || 64 }}>
              <div style={{ fontSize: isLandscape ? 23 : 25, fontWeight: 700, color: borderColor }}>
                {schoolName}
              </div>
              {template?.headerConfig?.showBranch !== false && branchName && (
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#2879c7", marginTop: 2 }}>
                  {branchName}
                </div>
              )}
              {template?.headerConfig?.showAddress !== false && schoolAddress && (
                <div style={{ fontSize: 11.5, color: "#475569", marginTop: 2 }}>
                  {schoolAddress}
                </div>
              )}
              {template?.headerConfig?.showContact !== false && (phone || email) && (
                <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                  {[phone, email].filter(Boolean).join(" | ")}
                </div>
              )}
              {template?.headerConfig?.showCodes !== false && (
                <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 2 }}>
                  {[schoolCode ? `School Code: ${schoolCode}` : "", udiseCode ? `UDISE+: ${udiseCode}` : ""]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              )}
            </div>
          </div>

          {/* Meta row */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12.5,
              fontWeight: 600,
              color: "#1e293b",
              fontFamily: '"Segoe UI", Arial, sans-serif',
              marginBottom: isLandscape ? 18 : 28,
              position: "relative",
              zIndex: 1,
            }}
          >
            <span>Certificate No.: {overrides.certificate_number || certNoSample}</span>
            <span>Date: {overrides.issue_date || SAMPLE_PREVIEW_DATA.issue_date}</span>
          </div>

          {/* Title */}
          <div style={{ textAlign: "center", marginBottom: isLandscape ? 18 : 28, position: "relative", zIndex: 1 }}>
            <span
              style={{
                display: "inline-block",
                fontSize: template?.fontConfig?.titleSize || 22,
                fontWeight: 700,
                letterSpacing: "0.1em",
                color: borderColor,
                borderTop: `2px solid ${borderColor}`,
                borderBottom: `2px solid ${borderColor}`,
                padding: "8px 28px",
                background: "#f8fbff",
              }}
            >
              {heading}
            </span>
          </div>

          {/* Compact Details Table for Leaving/Transfer/Character */}
          {showDetailTable && (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 12.5,
                marginBottom: 22,
                fontFamily: '"Segoe UI", Arial, sans-serif',
                position: "relative",
                zIndex: 1,
              }}
            >
              <tbody>
                <tr>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px", background: "#f8fafc", fontWeight: 600, width: "26%" }}>Student Name</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px", width: "24%" }}>{overrides.student_name || SAMPLE_PREVIEW_DATA.student_name}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px", background: "#f8fafc", fontWeight: 600, width: "26%" }}>Admission No.</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px", width: "24%" }}>{overrides.admission_number || SAMPLE_PREVIEW_DATA.admission_number}</td>
                </tr>
                <tr>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px", background: "#f8fafc", fontWeight: 600 }}>Class &amp; Section</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px" }}>{overrides.class || SAMPLE_PREVIEW_DATA.class} - {overrides.section || SAMPLE_PREVIEW_DATA.section}</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px", background: "#f8fafc", fontWeight: 600 }}>Academic Year</td>
                  <td style={{ border: "1px solid #cbd5e1", padding: "6px 10px" }}>{overrides.academic_year || SAMPLE_PREVIEW_DATA.academic_year}</td>
                </tr>
              </tbody>
            </table>
          )}

          {/* Body Content */}
          <div style={{ position: "relative", zIndex: 1 }}>
            {paragraphs.map((para, i) => (
              <p
                key={i}
                style={{
                  fontSize: template?.fontConfig?.bodySize || 16,
                  lineHeight: 1.85,
                  textAlign: "justify",
                  textIndent: 24,
                  margin: "0 0 18px",
                  color: "#0f172a",
                }}
              >
                {para}
              </p>
            ))}
          </div>

          {/* Footer: Stamp & Signature */}
          <div
            style={{
              marginTop: "auto",
              paddingTop: isLandscape ? 32 : 80,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              position: "relative",
              zIndex: 1,
            }}
          >
            {template?.footerConfig?.showStamp !== false && (
              <div style={{ width: 170, textAlign: "center" }}>
                <div
                  style={{
                    width: 96,
                    height: 96,
                    border: "1.5px dashed #94a3b8",
                    borderRadius: "50%",
                    margin: "0 auto 8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10.5,
                    color: "#64748b",
                    fontFamily: '"Segoe UI", Arial, sans-serif',
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {template?.stampConfig?.label || "School Stamp"}
                </div>
                <div
                  style={{
                    borderTop: `1.5px solid ${borderColor}`,
                    paddingTop: 5,
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: borderColor,
                    fontFamily: '"Segoe UI", Arial, sans-serif',
                  }}
                >
                  {template?.stampConfig?.label || "School Stamp"}
                </div>
              </div>
            )}

            {template?.footerConfig?.showSignature !== false && (
              <div style={{ width: 220, textAlign: "center", marginLeft: "auto" }}>
                <div style={{ height: 48 }} />
                <div
                  style={{
                    borderTop: `1.5px solid ${borderColor}`,
                    paddingTop: 5,
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: borderColor,
                    fontFamily: '"Segoe UI", Arial, sans-serif',
                  }}
                >
                  {template?.signatureConfig?.label || "Principal"}
                </div>
                <div
                  style={{
                    fontSize: 11.5,
                    color: "#475569",
                    fontFamily: '"Segoe UI", Arial, sans-serif',
                    marginTop: 2,
                  }}
                >
                  {template?.signatureConfig?.designation || "Authorised Signatory"}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
