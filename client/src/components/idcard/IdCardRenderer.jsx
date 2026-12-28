import React from "react";
import { resolveFieldValue } from "../../data/idCardFormatStore.js";

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

/**
 * Shared mm-accurate ID Card renderer used across:
 * 1. ID Format thumbnails
 * 2. Design Editor live canvas (interactive overlays rendered by editor)
 * 3. Live Preview modal
 * 4. Generate ID Cards live preview
 */
export function IdCardCanvasFace({
  format,
  side = "front",
  design: designProp,
  student = null,
  schoolCtx = {},
  scalePxPerMm = 3.7795, // ~96 DPI
  showShadow = true,
  borderRadiusMm = 2.2,
  interactive = false,
  selectedId = null,
  onSelectElement,
  onPointerDownElement,
  onPointerDownResize,
  onPointerDownRotate,
  guides = [],
  onClickCanvas,
  onDragOverCanvas,
  onDropCanvas,
  className = "",
  style = {},
}) {
  const widthMm = Number(format?.widthMm) || 85.6;
  const heightMm = Number(format?.heightMm) || 54;
  const design =
    designProp || (side === "back" ? format?.backDesign : format?.frontDesign) || {
      backgroundColor: "#FFFFFF",
      backgroundImage: "",
      backgroundFit: "cover",
      elements: [],
    };

  const widthPx = widthMm * scalePxPerMm;
  const heightPx = heightMm * scalePxPerMm;
  const sorted = [...(design.elements || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));

  const schoolLogoUrl = schoolCtx.schoolLogoUrl || "/PS-LOGO-07-09-2020.webp";

  return (
    <div
      className={className}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClickCanvas?.(e);
      }}
      onDragOver={onDragOverCanvas}
      onDrop={onDropCanvas}
      style={{
        position: "relative",
        width: widthPx,
        height: heightPx,
        backgroundColor: design.backgroundColor || "#FFFFFF",
        backgroundImage: design.backgroundImage ? `url(${design.backgroundImage})` : "none",
        backgroundSize: design.backgroundFit === "contain" ? "contain" : design.backgroundFit === "fill" ? "100% 100%" : "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        borderRadius: borderRadiusMm * scalePxPerMm,
        overflow: interactive ? "visible" : "hidden",
        boxShadow: showShadow ? "0 10px 28px rgba(15, 23, 42, 0.16)" : "none",
        border: "1px solid #CBD5E1",
        userSelect: "none",
        flexShrink: 0,
        ...style,
      }}
    >
      {/* Inner clipping wrapper for card content */}
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClickCanvas?.(e);
        }}
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: borderRadiusMm * scalePxPerMm,
          overflow: "hidden",
        }}
      >
        {sorted.map((el) => {
          const isSelected = interactive && selectedId === el.id;
          const leftPx = (el.x || 0) * scalePxPerMm;
          const topPx = (el.y || 0) * scalePxPerMm;
          const wPx = (el.w || 10) * scalePxPerMm;
          const hPx = (el.h || 5) * scalePxPerMm;

          const baseStyle = {
            position: "absolute",
            left: leftPx,
            top: topPx,
            width: wPx,
            height: hPx,
            transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
            transformOrigin: "center center",
            opacity: el.opacity ?? 1,
            zIndex: el.zIndex || 1,
            cursor: interactive ? (el.locked ? "not-allowed" : "move") : "default",
            boxSizing: "border-box",
          };

          if (el.type === "shape") {
            return (
              <div
                key={el.id}
                onMouseDown={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectElement?.(el.id);
                  if (!el.locked) onPointerDownElement?.(e, el);
                }}
                style={{
                  ...baseStyle,
                  backgroundColor: el.fillColor || "#DBEAFE",
                  border:
                    el.borderWidth > 0
                      ? `${Math.max(0.5, el.borderWidth * scalePxPerMm)}px solid ${el.borderColor || "#2563EB"}`
                      : "none",
                  borderRadius: el.shape === "circle" ? "9999px" : `${(el.borderRadius || 0) * scalePxPerMm}px`,
                }}
              />
            );
          }

          if (el.type === "line") {
            const strokePx = Math.max(1, (el.borderWidth || 0.35) * scalePxPerMm);
            return (
              <div
                key={el.id}
                onMouseDown={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectElement?.(el.id);
                  if (!el.locked) onPointerDownElement?.(e, el);
                }}
                style={{
                  ...baseStyle,
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: strokePx,
                    backgroundColor: el.borderColor || el.fillColor || "#CBD5E1",
                    borderRadius: 99,
                  }}
                />
              </div>
            );
          }

          if (el.type === "image") {
            let imgSrc = el.src || "";
            if (el.fieldKey === "school.logo") {
              imgSrc = el.src || schoolLogoUrl;
            } else if (el.fieldKey === "student.photo") {
              imgSrc = student?.photoUrl || el.src || "";
            }
            const isPhotoPlaceholder = el.fieldKey === "student.photo" && !imgSrc;
            const isSigPlaceholder = el.fieldKey === "custom.signature" && !imgSrc;
            const isStampPlaceholder = el.fieldKey === "custom.stamp" && !imgSrc;
            const isGenericPlaceholder = !imgSrc && !isPhotoPlaceholder && !isSigPlaceholder && !isStampPlaceholder;

            return (
              <div
                key={el.id}
                onMouseDown={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  onSelectElement?.(el.id);
                  if (!el.locked) onPointerDownElement?.(e, el);
                }}
                style={{
                  ...baseStyle,
                  backgroundColor: el.backgroundColor || "transparent",
                  border:
                    el.borderWidth > 0
                      ? `${Math.max(0.6, el.borderWidth * scalePxPerMm)}px solid ${el.borderColor || "#2563EB"}`
                      : "none",
                  borderRadius: `${(el.borderRadius || 0) * scalePxPerMm}px`,
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={el.label || "Card image"}
                    draggable={false}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: el.objectFit === "contain" ? "contain" : el.objectFit === "fill" ? "fill" : "cover",
                      padding: el.fieldKey === "school.logo" ? Math.max(1, 0.5 * scalePxPerMm) : 0,
                      display: "block",
                    }}
                  />
                ) : isPhotoPlaceholder ? (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      background: "#DBEAFE",
                      color: "#17365D",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "Inter, Arial, sans-serif",
                    }}
                  >
                    <span style={{ fontSize: Math.max(7, wPx * 0.28), fontWeight: 800, lineHeight: 1 }}>
                      {student?.initials || "ST"}
                    </span>
                    <span style={{ fontSize: Math.max(4, wPx * 0.08), fontWeight: 700, color: "#2563EB", marginTop: 2 }}>
                      {student ? "NO PHOTO" : "PHOTO"}
                    </span>
                  </div>
                ) : isSigPlaceholder ? (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      borderBottom: "1px dashed #64748B",
                      display: "flex",
                      alignItems: "flex-end",
                      justifyContent: "center",
                      fontSize: Math.max(5, hPx * 0.28),
                      fontStyle: "italic",
                      color: "#64748B",
                      paddingBottom: 2,
                    }}
                  >
                    Signature
                  </div>
                ) : isStampPlaceholder ? (
                  <div
                    style={{
                      width: "92%",
                      height: "92%",
                      borderRadius: "9999px",
                      border: "1.5px dashed #2563EB",
                      color: "#2563EB",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: Math.max(5, wPx * 0.12),
                      fontWeight: 700,
                      textTransform: "uppercase",
                      opacity: 0.75,
                    }}
                  >
                    Stamp
                  </div>
                ) : (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      background: "#F1F5F9",
                      color: "#64748B",
                      border: "1px dashed #94A3B8",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: Math.max(5, Math.min(wPx, hPx) * 0.18),
                      fontWeight: 600,
                    }}
                  >
                    {isGenericPlaceholder ? "Image" : ""}
                  </div>
                )}
              </div>
            );
          }

          // Text element
          const resolved = resolveFieldValue(el.fieldKey, student, schoolCtx, el.text);
          const displayText = `${el.prefix || ""}${resolved}`;
          // Convert pt to px accurately scaled to mm (1pt = 0.352778mm)
          const fontSizePx = (el.fontSize || 7.5) * 0.352778 * scalePxPerMm;
          return (
            <div
              key={el.id}
              onMouseDown={(e) => {
                if (!interactive) return;
                e.stopPropagation();
                onSelectElement?.(el.id);
                if (!el.locked) onPointerDownElement?.(e, el);
              }}
              style={{
                ...baseStyle,
                display: "flex",
                alignItems: "center",
                justifyContent:
                  el.textAlign === "center" ? "center" : el.textAlign === "right" ? "flex-end" : "flex-start",
                fontFamily: el.fontFamily || "Inter, Arial, sans-serif",
                fontSize: fontSizePx,
                fontWeight: el.fontWeight || 400,
                fontStyle: el.fontStyle || "normal",
                textDecoration: el.textDecoration || "none",
                textAlign: el.textAlign || "left",
                color: el.color || "#1E293B",
                backgroundColor: el.backgroundColor || "transparent",
                letterSpacing: el.letterSpacing ? `${el.letterSpacing * (scalePxPerMm / 3.78)}px` : undefined,
                lineHeight: 1.2,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                overflow: "hidden",
                padding: `${0.3 * scalePxPerMm}px ${0.4 * scalePxPerMm}px`,
                outline: isSelected ? "none" : undefined,
              }}
            >
              {displayText}
            </div>
          );
        })}

        {/* Alignment snap guides */}
        {interactive &&
          guides.map((g, i) => (
            <div
              key={`${g.axis}-${g.pos}-${i}`}
              style={{
                position: "absolute",
                pointerEvents: "none",
                zIndex: 999,
                ...(g.axis === "x"
                  ? {
                      left: g.pos * scalePxPerMm,
                      top: 0,
                      bottom: 0,
                      width: 1,
                      background: "#2563EB",
                      opacity: 0.75,
                    }
                  : {
                      top: g.pos * scalePxPerMm,
                      left: 0,
                      right: 0,
                      height: 1,
                      background: "#2563EB",
                      opacity: 0.75,
                    }),
              }}
            />
          ))}
      </div>

      {/* Interactive selection border + resize & rotate handles outside clip */}
      {interactive &&
        sorted
          .filter((el) => el.id === selectedId)
          .map((el) => {
            const leftPx = (el.x || 0) * scalePxPerMm;
            const topPx = (el.y || 0) * scalePxPerMm;
            const wPx = (el.w || 10) * scalePxPerMm;
            const hPx = (el.h || 5) * scalePxPerMm;
            const handles = [
              { id: "nw", style: { left: -4, top: -4, cursor: "nwse-resize" } },
              { id: "n", style: { left: "50%", top: -4, transform: "translateX(-50%)", cursor: "ns-resize" } },
              { id: "ne", style: { right: -4, top: -4, cursor: "nesw-resize" } },
              { id: "e", style: { right: -4, top: "50%", transform: "translateY(-50%)", cursor: "ew-resize" } },
              { id: "se", style: { right: -4, bottom: -4, cursor: "nwse-resize" } },
              { id: "s", style: { left: "50%", bottom: -4, transform: "translateX(-50%)", cursor: "ns-resize" } },
              { id: "sw", style: { left: -4, bottom: -4, cursor: "nesw-resize" } },
              { id: "w", style: { left: -4, top: "50%", transform: "translateY(-50%)", cursor: "ew-resize" } },
            ];
            return (
              <div
                key={`sel-${el.id}`}
                style={{
                  position: "absolute",
                  left: leftPx,
                  top: topPx,
                  width: wPx,
                  height: hPx,
                  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                  transformOrigin: "center center",
                  border: el.locked ? "1.5px dashed #F59E0B" : "1.5px solid #2563EB",
                  pointerEvents: "none",
                  zIndex: 1000,
                }}
              >
                {!el.locked && (
                  <>
                    {/* Rotate stem + handle */}
                    <div
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -18,
                        width: 1,
                        height: 18,
                        background: "#2563EB",
                        transform: "translateX(-50%)",
                      }}
                    />
                    <div
                      title="Rotate"
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        onPointerDownRotate?.(e, el);
                      }}
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: -24,
                        width: 10,
                        height: 10,
                        borderRadius: "9999px",
                        background: "#FFFFFF",
                        border: "2px solid #2563EB",
                        transform: "translateX(-50%)",
                        pointerEvents: "auto",
                        cursor: "grab",
                      }}
                    />
                    {handles.map((hd) => (
                      <div
                        key={hd.id}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          onPointerDownResize?.(e, el, hd.id);
                        }}
                        style={{
                          position: "absolute",
                          width: 8,
                          height: 8,
                          borderRadius: 2,
                          background: "#FFFFFF",
                          border: "1.5px solid #2563EB",
                          pointerEvents: "auto",
                          ...hd.style,
                        }}
                      />
                    ))}
                  </>
                )}
              </div>
            );
          })}
    </div>
  );
}

/**
 * Generates exact mm-scaled HTML for A4 PDF export & bulk printing.
 * Mirrors back-side columns horizontally per row for accurate duplex alignment.
 */
export function buildIdCardPrintHtml({ format, cards, schoolCtx = {}, docTitle = "Student_ID_Cards" }) {
  const widthMm = Number(format?.widthMm) || 85.6;
  const heightMm = Number(format?.heightMm) || 54;
  const isDouble = format?.sides === "DOUBLE";

  // A4 printable area: 190mm x 277mm (10mm margins)
  const gapMm = 5;
  const padMm = 1.5; // cutting guide frame padding
  const cellW = widthMm + padMm * 2;
  const cellH = heightMm + padMm * 2;
  const cols = Math.max(1, Math.floor((190 + gapMm) / (cellW + gapMm)));
  const rows = Math.max(1, Math.floor((277 + gapMm) / (cellH + gapMm)));
  const perPage = cols * rows;

  const schoolLogoUrl = schoolCtx.schoolLogoUrl || "/PS-LOGO-07-09-2020.webp";

  function renderFaceHtml(design, student) {
    const sorted = [...(design?.elements || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    const bgImg = design?.backgroundImage ? `url('${String(design.backgroundImage).replace(/'/g, "\\'")}')` : "none";
    const bgSize = design?.backgroundFit === "contain" ? "contain" : design?.backgroundFit === "fill" ? "100% 100%" : "cover";

    const inner = sorted
      .map((el) => {
        const rot = el.rotation ? `transform:rotate(${el.rotation}deg);transform-origin:center center;` : "";
        const base = `position:absolute;left:${el.x || 0}mm;top:${el.y || 0}mm;width:${el.w || 10}mm;height:${el.h || 5}mm;opacity:${el.opacity ?? 1};z-index:${el.zIndex || 1};box-sizing:border-box;${rot}`;

        if (el.type === "shape") {
          const b = el.borderWidth > 0 ? `border:${el.borderWidth}mm solid ${escapeHtml(el.borderColor || "#2563EB")};` : "";
          const br = el.shape === "circle" ? "border-radius:9999px;" : `border-radius:${el.borderRadius || 0}mm;`;
          return `<div style="${base}background:${escapeHtml(el.fillColor || "#DBEAFE")};${b}${br}"></div>`;
        }
        if (el.type === "line") {
          const h = Math.max(0.25, el.borderWidth || 0.35);
          return `<div style="${base}display:flex;align-items:center;"><div style="width:100%;height:${h}mm;background:${escapeHtml(el.borderColor || el.fillColor || "#CBD5E1")};border-radius:99px;"></div></div>`;
        }
        if (el.type === "image") {
          let src = el.src || "";
          if (el.fieldKey === "school.logo") src = el.src || schoolLogoUrl;
          else if (el.fieldKey === "student.photo") src = student?.photoUrl || el.src || "";
          const b = el.borderWidth > 0 ? `border:${el.borderWidth}mm solid ${escapeHtml(el.borderColor || "#2563EB")};` : "";
          const br = `border-radius:${el.borderRadius || 0}mm;`;
          const bg = el.backgroundColor && el.backgroundColor !== "transparent" ? `background:${escapeHtml(el.backgroundColor)};` : "";
          if (src) {
            const fit = el.objectFit === "contain" ? "contain" : el.objectFit === "fill" ? "fill" : "cover";
            const pad = el.fieldKey === "school.logo" ? "padding:0.5mm;" : "";
            return `<div style="${base}${b}${br}${bg}overflow:hidden;"><img src="${escapeHtml(src)}" style="width:100%;height:100%;object-fit:${fit};${pad}display:block;" /></div>`;
          }
          if (el.fieldKey === "student.photo") {
            return `<div style="${base}${b}${br}overflow:hidden;background:#DBEAFE;color:#17365D;display:flex;flex-direction:column;align-items:center;justify-content:center;"><span style="font-size:${Math.max(8, (el.w || 20) * 0.6)}pt;font-weight:800;line-height:1;">${escapeHtml(student?.initials || "ST")}</span><span style="font-size:4.5pt;font-weight:700;color:#2563EB;margin-top:0.5mm;">NO PHOTO</span></div>`;
          }
          return "";
        }
        const resolved = resolveFieldValue(el.fieldKey, student, schoolCtx, el.text);
        const text = `${el.prefix || ""}${resolved}`;
        const jc = el.textAlign === "center" ? "center" : el.textAlign === "right" ? "flex-end" : "flex-start";
        const ls = el.letterSpacing ? `letter-spacing:${el.letterSpacing}px;` : "";
        return `<div style="${base}display:flex;align-items:center;justify-content:${jc};font-family:${escapeHtml(el.fontFamily || "Inter, Arial, sans-serif")};font-size:${el.fontSize || 7.5}pt;font-weight:${el.fontWeight || 400};font-style:${el.fontStyle || "normal"};text-decoration:${el.textDecoration || "none"};text-align:${el.textAlign || "left"};color:${escapeHtml(el.color || "#1E293B")};background:${escapeHtml(el.backgroundColor || "transparent")};${ls}line-height:1.2;white-space:pre-wrap;word-break:break-word;overflow:hidden;padding:0.3mm 0.4mm;">${escapeHtml(text)}</div>`;
      })
      .join("");

    return `<div class="cut-wrap"><div class="id-card" style="background-color:${escapeHtml(design?.backgroundColor || "#FFFFFF")};background-image:${bgImg};background-size:${bgSize};background-position:center;background-repeat:no-repeat;">${inner}</div></div>`;
  }

  const pages = [];
  for (let i = 0; i < cards.length; i += perPage) {
    const chunk = cards.slice(i, i + perPage);
    const frontCells = chunk.map((stu) => renderFaceHtml(format.frontDesign, stu)).join("");
    pages.push(`<div class="page"><div class="sheet">${frontCells}</div></div>`);

    if (isDouble) {
      // Mirror each row horizontally for duplex alignment
      const backCells = [];
      for (let r = 0; r < rows; r++) {
        const rowSlice = chunk.slice(r * cols, (r + 1) * cols);
        if (!rowSlice.length) break;
        const padded = [...rowSlice];
        while (padded.length < cols) padded.push(null);
        padded.reverse();
        padded.forEach((stu) => {
          if (stu) backCells.push(renderFaceHtml(format.backDesign, stu));
          else backCells.push(`<div class="cut-wrap empty"></div>`);
        });
      }
      pages.push(`<div class="page"><div class="sheet">${backCells.join("")}</div></div>`);
    }
  }

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; font-family: Inter, Arial, sans-serif; background: #fff; color: #1e293b; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { page-break-after: always; break-after: page; display: flex; justify-content: center; align-items: flex-start; min-height: 277mm; }
  .page:last-child { page-break-after: auto; break-after: auto; }
  .sheet {
    display: grid;
    grid-template-columns: repeat(${cols}, ${cellW}mm);
    gap: ${gapMm}mm;
    justify-content: center;
  }
  .cut-wrap {
    width: ${cellW}mm;
    height: ${cellH}mm;
    padding: ${padMm}mm;
    border: 0.3mm dashed #94a3b8;
    border-radius: 2mm;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .cut-wrap.empty { border-color: transparent; }
  .id-card {
    position: relative;
    width: ${widthMm}mm;
    height: ${heightMm}mm;
    border-radius: 2mm;
    overflow: hidden;
    border: 0.25mm solid #cbd5e1;
  }
</style>
</head>
<body>
  ${pages.join("")}
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
}
