import React, { useState } from "react";
import { Award, Lock } from "lucide-react";
import { renderCertificateTemplate } from "../../data/certificateStore.js";
import { SAMPLE_PREVIEW_DATA } from "../../data/certificateTemplateStore.js";
import { MM_TO_PX, getPaperSizeMm } from "../../data/certificateDesignSchema.js";

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

/**
 * Shared WYSIWYG renderer for Certificate Design Editor, Gallery Thumbnails,
 * Live Preview, and Certificate Generation.
 */
export default function CertificateDesignRenderer({
  design,
  data = SAMPLE_PREVIEW_DATA,
  zoom = 1,
  mode = "preview", // "edit" | "preview"
  showGuides = false,
  showSampleWatermark = false,
  selectedId = "",
  onSelectElement,
  onStartDrag,
  onStartResize,
  onDoubleClickText,
  editingTextId = "",
  onChangeInlineText,
  onFinishInlineText,
  snapCenterX = false,
}) {
  const [brokenImages, setBrokenImages] = useState({});

  const page = design?.pageSettings || {};
  const elements = Array.isArray(design?.elements) ? design.elements : [];
  const paper = getPaperSizeMm(page.paperSize || "A4", page.orientation || "Portrait");
  const wPx = paper.width * MM_TO_PX;
  const hPx = paper.height * MM_TO_PX;

  const resolveText = (txt) => {
    if (mode === "edit") return String(txt ?? "");
    return renderCertificateTemplate(txt || "", data).rendered;
  };

  const resolveImg = (src) => {
    if (!src) return "";
    if (src === "{{school_logo}}") return data.school_logo || "/PS-LOGO-07-09-2020.webp";
    if (src === "{{student_photo}}") return data.student_photo || "";
    if (src === "{{signature}}") return data.signature || "";
    if (src === "{{school_stamp}}") return data.school_stamp || "";
    return src;
  };

  const isVisibleByToggle = (el) => {
    if (el.type === "logo" && page.showLogo === false) return false;
    if (el.type === "stamp" && page.showStamp === false) return false;
    if (el.type === "signature" && page.showSignature === false) return false;
    if (el.type === "text" && el.text?.includes("{{certificate_number}}") && page.showCertNo === false) return false;
    if (el.type === "text" && el.text?.includes("{{issue_date}}") && page.showIssueDate === false) return false;
    return true;
  };

  const borderCss =
    page.borderStyle === "none"
      ? "none"
      : `${page.borderWidth || 2}px ${page.borderStyle === "double" ? "double" : page.borderStyle === "dashed" ? "dashed" : "solid"} ${page.borderColor || "#17365d"}`;

  return (
    <div
      style={{
        width: wPx * zoom,
        height: hPx * zoom,
        position: "relative",
        flexShrink: 0,
      }}
    >
      <div
        onMouseDown={(e) => {
          if (mode === "edit" && e.target === e.currentTarget && onSelectElement) {
            onSelectElement("");
          }
        }}
        style={{
          width: wPx,
          height: hPx,
          transform: `scale(${zoom})`,
          transformOrigin: "top left",
          backgroundColor: page.backgroundColor || "#ffffff",
          backgroundImage: page.backgroundImage ? `url(${page.backgroundImage})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
          position: "relative",
          boxShadow: "0 12px 32px rgba(15,23,42,0.16)",
          overflow: "hidden",
          userSelect: mode === "edit" ? "none" : "auto",
        }}
      >
        {/* Page Border */}
        {page.borderStyle !== "none" && (
          <div
            style={{
              position: "absolute",
              inset: `${(page.borderSpacing || 4) * MM_TO_PX}px`,
              border: borderCss,
              pointerEvents: "none",
              zIndex: 1,
            }}
          />
        )}

        {/* Margin Guides (Edit mode only) */}
        {mode === "edit" && showGuides && (
          <div
            style={{
              position: "absolute",
              top: `${(page.marginTop || 10) * MM_TO_PX}px`,
              bottom: `${(page.marginBottom || 10) * MM_TO_PX}px`,
              left: `${(page.marginLeft || 10) * MM_TO_PX}px`,
              right: `${(page.marginRight || 10) * MM_TO_PX}px`,
              border: "1px dashed rgba(40,121,199,0.45)",
              pointerEvents: "none",
              zIndex: 50,
            }}
          />
        )}

        {/* Snap-to-center vertical guide */}
        {mode === "edit" && snapCenterX && (
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: "50%",
              width: 1,
              background: "#ef4444",
              pointerEvents: "none",
              zIndex: 60,
            }}
          />
        )}

        {/* Watermark (configured or SAMPLE preview) */}
        {(showSampleWatermark || page.watermarkText) && (
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `translate(-50%, -50%) rotate(${page.watermarkRotation ?? -32}deg)`,
              fontSize: 88,
              fontWeight: 800,
              color: `rgba(23, 54, 93, ${page.watermarkOpacity ?? 0.07})`,
              letterSpacing: "0.14em",
              pointerEvents: "none",
              fontFamily: '"Segoe UI", Arial, sans-serif',
              whiteSpace: "nowrap",
              zIndex: 2,
            }}
          >
            {page.watermarkText || "SAMPLE"}
          </div>
        )}

        {/* Elements */}
        {elements.map((el, index) => {
          if (!isVisibleByToggle(el)) return null;
          const isSelected = mode === "edit" && selectedId === el.id;
          const isInlineEditing = mode === "edit" && editingTextId === el.id;
          const left = (el.x || 0) * MM_TO_PX;
          const top = (el.y || 0) * MM_TO_PX;
          const width = (el.w || 40) * MM_TO_PX;
          const height = (el.h || 12) * MM_TO_PX;

          const baseStyle = {
            position: "absolute",
            left,
            top,
            width,
            height,
            transform: el.rotation ? `rotate(${el.rotation}deg)` : "none",
            opacity: el.opacity ?? 1,
            zIndex: 5 + index,
            cursor: mode === "edit" ? (el.locked ? "not-allowed" : "move") : "default",
            boxSizing: "border-box",
            outline: isSelected ? "2px solid #2879c7" : "none",
            outlineOffset: 1,
          };

          const handleMouseDown = (e) => {
            if (mode !== "edit") return;
            e.stopPropagation();
            onSelectElement?.(el.id);
            if (!el.locked && !isInlineEditing) {
              onStartDrag?.(e, el);
            }
          };

          let inner = null;
          if (el.type === "text" || el.type === "heading" || el.type === "paragraph") {
            const textStyle = {
              width: "100%",
              height: "100%",
              fontFamily: el.fontFamily || 'Georgia, "Times New Roman", serif',
              fontSize: `${(el.fontSize || 12) * 1.333}px`,
              fontWeight: el.fontWeight || "normal",
              fontStyle: el.fontStyle || "normal",
              textDecoration: el.textDecoration || "none",
              textAlign: el.textAlign || "left",
              color: el.color || "#0f172a",
              backgroundColor: el.backgroundColor || "transparent",
              lineHeight: el.lineHeight || 1.4,
              letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : "normal",
              textTransform: el.textTransform || "none",
              border: el.borderWidth ? `${el.borderWidth}px ${el.borderStyle || "solid"} ${el.borderColor || "#17365d"}` : "none",
              padding: el.borderWidth ? "6px 10px" : "2px 4px",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              overflow: "hidden",
              display: el.type === "heading" ? "flex" : "block",
              alignItems: el.type === "heading" ? "center" : undefined,
              justifyContent:
                el.type === "heading"
                  ? el.textAlign === "left"
                    ? "flex-start"
                    : el.textAlign === "right"
                    ? "flex-end"
                    : "center"
                  : undefined,
            };
            inner = isInlineEditing ? (
              <textarea
                autoFocus
                value={el.text || ""}
                onChange={(e) => onChangeInlineText?.(el.id, e.target.value)}
                onBlur={() => onFinishInlineText?.()}
                onMouseDown={(e) => e.stopPropagation()}
                style={{ ...textStyle, resize: "none", outline: "none", border: "1px dashed #2879c7", background: "rgba(255,255,255,0.95)" }}
              />
            ) : (
              <div
                style={textStyle}
                onDoubleClick={(e) => {
                  if (mode === "edit" && !el.locked) {
                    e.stopPropagation();
                    onDoubleClickText?.(el.id);
                  }
                }}
              >
                {resolveText(el.text)}
              </div>
            );
          } else if (el.type === "logo" || el.type === "image") {
            const src = resolveImg(el.src);
            const broken = !src || brokenImages[`${el.id}:${src}`];
            inner = broken ? (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  background: "#eff6ff",
                  border: "1px dashed #93c5fd",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#17365d",
                  fontSize: 11,
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                <Award size={20} />
                <span>{el.type === "logo" ? "Logo" : "Image"}</span>
              </div>
            ) : (
              <img
                src={src}
                alt={el.type}
                onError={() => setBrokenImages((b) => ({ ...b, [`${el.id}:${src}`]: true }))}
                style={{ width: "100%", height: "100%", objectFit: el.fit || "contain", pointerEvents: "none" }}
              />
            );
          } else if (el.type === "hline") {
            inner = (
              <div
                style={{
                  width: "100%",
                  borderTop: `${el.borderWidth || 1.5}px ${el.borderStyle || "solid"} ${el.borderColor || "#17365d"}`,
                  marginTop: Math.max(0, height / 2 - 1),
                }}
              />
            );
          } else if (el.type === "vline") {
            inner = (
              <div
                style={{
                  height: "100%",
                  borderLeft: `${el.borderWidth || 1.5}px ${el.borderStyle || "solid"} ${el.borderColor || "#17365d"}`,
                  marginLeft: Math.max(0, width / 2 - 1),
                }}
              />
            );
          } else if (el.type === "rect" || el.type === "border") {
            inner = (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  backgroundColor: el.backgroundColor || "transparent",
                  border: `${el.borderWidth || 1.5}px ${el.borderStyle || "solid"} ${el.borderColor || "#17365d"}`,
                }}
              />
            );
          } else if (el.type === "stamp") {
            const stampSrc = resolveImg(el.src);
            inner = stampSrc && !brokenImages[`${el.id}:${stampSrc}`] ? (
              <img
                src={stampSrc}
                alt={el.label || "School Stamp"}
                onError={() => setBrokenImages((b) => ({ ...b, [`${el.id}:${stampSrc}`]: true }))}
                style={{ width: "100%", height: "100%", objectFit: el.fit || "contain", pointerEvents: "none" }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  border: `1.5px dashed ${el.color || "#64748b"}`,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  fontWeight: 600,
                  color: el.color || "#64748b",
                  fontFamily: '"Segoe UI", Arial, sans-serif',
                  textTransform: "uppercase",
                  textAlign: "center",
                }}
              >
                {el.label || "School Stamp"}
              </div>
            );
          } else if (el.type === "signature") {
            const sigSrc = resolveImg(el.src);
            inner = (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  textAlign: "center",
                  fontFamily: '"Segoe UI", Arial, sans-serif',
                }}
              >
                {sigSrc && !brokenImages[`${el.id}:${sigSrc}`] && (
                  <img
                    src={sigSrc}
                    alt={el.label || "Signature"}
                    onError={() => setBrokenImages((b) => ({ ...b, [`${el.id}:${sigSrc}`]: true }))}
                    style={{ maxHeight: "65%", maxWidth: "100%", objectFit: "contain", margin: "0 auto 2px", pointerEvents: "none" }}
                  />
                )}
                <div style={{ borderTop: `1.5px solid ${el.color || "#17365d"}`, paddingTop: 4, fontSize: 13, fontWeight: 700, color: el.color || "#17365d" }}>
                  {resolveText(el.label || "Principal")}
                </div>
                {el.designation && (
                  <div style={{ fontSize: 11, color: "#475569" }}>{resolveText(el.designation)}</div>
                )}
              </div>
            );
          } else if (el.type === "table") {
            const rows = Array.isArray(el.rows) ? el.rows : [];
            const colWidths = Array.isArray(el.colWidths) ? el.colWidths : [];
            const cellAlign = Array.isArray(el.cellAlign) ? el.cellAlign : [];
            inner = (
              <table
                style={{
                  width: "100%",
                  height: "100%",
                  borderCollapse: "collapse",
                  fontFamily: el.fontFamily || '"Segoe UI", Arial, sans-serif',
                  fontSize: `${(el.fontSize || 10) * 1.333}px`,
                }}
              >
                <tbody>
                  {rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          style={{
                            border: `${el.borderWidth || 1}px solid ${el.borderColor || "#cbd5e1"}`,
                            padding: "5px 9px",
                            width: colWidths[cIdx] ? `${colWidths[cIdx]}%` : undefined,
                            background: cIdx === 0 ? "#f8fafc" : "#ffffff",
                            fontWeight: cIdx === 0 ? 600 : 400,
                            textAlign: cellAlign[cIdx] || "left",
                            color: "#0f172a",
                          }}
                        >
                          {resolveText(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            );
          } else if (el.type === "watermark") {
            inner = (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: `${(el.fontSize || 42) * 1.333}px`,
                  fontWeight: 800,
                  color: el.color || "rgba(23,54,93,0.08)",
                  letterSpacing: "0.12em",
                  pointerEvents: "none",
                }}
              >
                {el.text || "SAMPLE"}
              </div>
            );
          }

          return (
            <div key={el.id} style={baseStyle} onMouseDown={handleMouseDown}>
              {inner}
              {isSelected && el.locked && (
                <span
                  style={{
                    position: "absolute",
                    top: -18,
                    right: 0,
                    background: "#17365d",
                    color: "#fff",
                    fontSize: 10,
                    padding: "1px 5px",
                    borderRadius: 4,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 3,
                  }}
                >
                  <Lock size={9} /> Locked
                </span>
              )}
              {isSelected && !el.locked && (
                <div
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    onStartResize?.(e, el);
                  }}
                  style={{
                    position: "absolute",
                    right: -6,
                    bottom: -6,
                    width: 12,
                    height: 12,
                    borderRadius: 3,
                    background: "#2879c7",
                    border: "2px solid #fff",
                    cursor: "nwse-resize",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.25)",
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Generates standalone A4/Letter/Legal print HTML matching the saved design 1:1.
 */
export function buildDesignPrintHtml({ design, data = SAMPLE_PREVIEW_DATA, docTitle = "Certificate" }) {
  const page = design?.pageSettings || {};
  const elements = Array.isArray(design?.elements) ? design.elements : [];
  const paper = getPaperSizeMm(page.paperSize || "A4", page.orientation || "Portrait");
  const orient = String(page.orientation || "Portrait").toLowerCase();

  const resolve = (t) => escapeHtml(renderCertificateTemplate(t || "", data).rendered);

  const elHtml = elements
    .map((el, i) => {
      const style = `position:absolute;left:${el.x || 0}mm;top:${el.y || 0}mm;width:${el.w || 40}mm;height:${el.h || 12}mm;opacity:${el.opacity ?? 1};z-index:${5 + i};box-sizing:border-box;${el.rotation ? `transform:rotate(${el.rotation}deg);` : ""}`;
      if (el.type === "text" || el.type === "heading" || el.type === "paragraph") {
        return `<div style="${style}font-family:${escapeHtml(el.fontFamily || "Georgia, serif")};font-size:${el.fontSize || 12}pt;font-weight:${el.fontWeight || "normal"};font-style:${el.fontStyle || "normal"};text-decoration:${el.textDecoration || "none"};text-align:${el.textAlign || "left"};color:${escapeHtml(el.color || "#0f172a")};background:${escapeHtml(el.backgroundColor || "transparent")};line-height:${el.lineHeight || 1.4};text-transform:${el.textTransform || "none"};white-space:pre-wrap;${el.borderWidth ? `border:${el.borderWidth}px ${el.borderStyle || "solid"} ${el.borderColor || "#17365d"};padding:4px 8px;` : ""}">${resolve(el.text)}</div>`;
      }
      if (el.type === "logo" || el.type === "image") {
        const src =
          el.src === "{{school_logo}}"
            ? data.school_logo || "/PS-LOGO-07-09-2020.webp"
            : el.src;
        if (!src) return "";
        return `<img src="${escapeHtml(src)}" style="${style}object-fit:${el.fit || "contain"};" />`;
      }
      if (el.type === "hline") {
        return `<div style="${style}border-top:${el.borderWidth || 1.5}px ${el.borderStyle || "solid"} ${el.borderColor || "#17365d"};"></div>`;
      }
      if (el.type === "table") {
        const rows = (el.rows || [])
          .map(
            (r) =>
              `<tr>${r.map((c, ci) => `<td style="border:${el.borderWidth || 1}px solid ${el.borderColor || "#cbd5e1"};padding:5px 8px;${ci === 0 ? "background:#f8fafc;font-weight:600;" : ""}">${resolve(c)}</td>`).join("")}</tr>`
          )
          .join("");
        return `<table style="${style}border-collapse:collapse;font-family:${escapeHtml(el.fontFamily || "Arial, sans-serif")};font-size:${el.fontSize || 10}pt;">${rows}</table>`;
      }
      if (el.type === "stamp") {
        if (el.src) {
          return `<img src="${escapeHtml(el.src)}" style="${style}object-fit:${el.fit || "contain"};" />`;
        }
        return `<div style="${style}border:1.5px dashed ${el.color || "#64748b"};border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:8.5pt;color:${el.color || "#64748b"};font-family:Arial,sans-serif;text-transform:uppercase;">${escapeHtml(el.label || "School Stamp")}</div>`;
      }
      if (el.type === "signature") {
        const sigImg = el.src
          ? `<img src="${escapeHtml(el.src)}" style="max-height:65%;max-width:100%;object-fit:contain;margin:0 auto 2px;" />`
          : "";
        return `<div style="${style}display:flex;flex-direction:column;justify-content:flex-end;text-align:center;font-family:Arial,sans-serif;">${sigImg}<div style="border-top:1.5px solid ${el.color || "#17365d"};padding-top:4px;font-size:10pt;font-weight:700;color:${el.color || "#17365d"};">${resolve(el.label || "Principal")}</div><div style="font-size:8.5pt;color:#475569;">${resolve(el.designation || "")}</div></div>`;
      }
      return "";
    })
    .join("\n");

  const border =
    page.borderStyle === "none"
      ? ""
      : `<div style="position:absolute;inset:${page.borderSpacing || 4}mm;border:${page.borderWidth || 3}px ${page.borderStyle || "double"} ${page.borderColor || "#17365d"};pointer-events:none;"></div>`;

  return `<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: ${paper.width}mm ${paper.height}mm; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { position: relative; width: ${paper.width}mm; height: ${paper.height}mm; background: ${escapeHtml(page.backgroundColor || "#fff")}; overflow: hidden; }
</style></head><body><div class="page">${border}${elHtml}</div></body></html>`;
}
