import * as XLSX from "xlsx";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[ch]));
}

function pdfSafeText(value) {
  return String(value ?? "")
    .replace(/[·•]/g, "-")
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function truncateText(text, maxChars) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 3))}...`;
}

/**
 * Generates and downloads a valid multi-page A4 Landscape PDF without external PDF libraries.
 */
export function buildHealthReportPdfBytes({
  title,
  schoolName = "PowerStudent School",
  filterSummary = "All records",
  generatedAt,
  headers = [],
  rows = [],
  totalsText = "",
}) {
  const pageW = 842; // A4 landscape width (pt)
  const pageH = 595; // A4 landscape height (pt)
  const marginX = 30;
  const tableW = pageW - marginX * 2;
  const colCount = Math.max(1, headers.length);
  const colW = tableW / colCount;
  const maxCharsPerCell = Math.max(10, Math.floor((colW - 8) / 4.2));
  const rowH = 20;
  const topY = pageH - 115;
  const bottomLimit = 46;
  const rowsPerPage = Math.max(5, Math.floor((topY - bottomLimit) / rowH));

  const chunks = [];
  if (rows.length === 0) {
    chunks.push([]);
  } else {
    for (let i = 0; i < rows.length; i += rowsPerPage) {
      chunks.push(rows.slice(i, i + rowsPerPage));
    }
  }

  const pageStreams = chunks.map((pageRows, pageIdx) => {
    const cmds = [];
    // Title banner
    cmds.push("0.145 0.388 0.922 rg");
    cmds.push(`${marginX} ${pageH - 76} ${tableW} 46 re f`);
    cmds.push("1 1 1 rg");
    cmds.push(`BT /F2 15 Tf ${marginX + 12} ${pageH - 52} Td (${pdfSafeText(title)}) Tj ET`);
    cmds.push(`BT /F1 9 Tf ${marginX + 12} ${pageH - 68} Td (${pdfSafeText(`${schoolName}  |  Exported: ${generatedAt}`)}) Tj ET`);

    // Filter summary line
    cmds.push("0.28 0.33 0.41 rg");
    cmds.push(`BT /F1 8.5 Tf ${marginX} ${pageH - 92} Td (${pdfSafeText(`Filters: ${truncateText(filterSummary, 145)}`)}) Tj ET`);
    if (totalsText) {
      cmds.push("0.06 0.09 0.16 rg");
      cmds.push(`BT /F2 8.5 Tf ${marginX} ${pageH - 104} Td (${pdfSafeText(truncateText(totalsText, 145))}) Tj ET`);
    }

    // Table header
    const headerTop = topY;
    cmds.push("0.91 0.94 0.98 rg");
    cmds.push(`${marginX} ${headerTop - rowH} ${tableW} ${rowH} re f`);
    cmds.push("0.58 0.64 0.72 RG 0.5 w");
    cmds.push(`${marginX} ${headerTop - rowH} ${tableW} ${rowH} re S`);

    cmds.push("0.09 0.20 0.32 rg");
    headers.forEach((h, i) => {
      const x = marginX + i * colW + 4;
      cmds.push(`BT /F2 8 Tf ${x.toFixed(1)} ${(headerTop - 13).toFixed(1)} Td (${pdfSafeText(truncateText(h, maxCharsPerCell))}) Tj ET`);
    });

    // Data rows
    let y = headerTop - rowH;
    if (pageRows.length === 0) {
      cmds.push("0.98 0.99 1 rg");
      cmds.push(`${marginX} ${y - rowH} ${tableW} ${rowH} re f`);
      cmds.push("0.8 0.85 0.9 RG 0.4 w");
      cmds.push(`${marginX} ${y - rowH} ${tableW} ${rowH} re S`);
      cmds.push("0.4 0.45 0.52 rg");
      cmds.push(`BT /F1 9 Tf ${marginX + 12} ${(y - 13).toFixed(1)} Td (No data found) Tj ET`);
    } else {
      pageRows.forEach((row, rIdx) => {
        if (rIdx % 2 === 1) {
          cmds.push("0.97 0.98 0.99 rg");
          cmds.push(`${marginX} ${y - rowH} ${tableW} ${rowH} re f`);
        }
        cmds.push("0.82 0.86 0.91 RG 0.4 w");
        cmds.push(`${marginX} ${y - rowH} ${tableW} ${rowH} re S`);
        cmds.push("0.12 0.16 0.22 rg");
        headers.forEach((_, cIdx) => {
          const x = marginX + cIdx * colW + 4;
          const cellVal = row[cIdx] ?? "-";
          cmds.push(`BT /F1 7.6 Tf ${x.toFixed(1)} ${(y - 13).toFixed(1)} Td (${pdfSafeText(truncateText(cellVal, maxCharsPerCell))}) Tj ET`);
        });
        y -= rowH;
      });
    }

    // Footer
    cmds.push("0.4 0.45 0.52 rg");
    cmds.push(`BT /F1 8 Tf ${marginX} 24 Td (Demo Health & Safety Report - PowerStudent ERP) Tj ET`);
    cmds.push(`BT /F1 8 Tf ${pageW - marginX - 65} 24 Td (Page ${pageIdx + 1} of ${chunks.length}) Tj ET`);
    return cmds.join("\n");
  });

  // Assemble PDF object graph
  // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold, then pairs of (Page, Content)
  const objects = [];
  const pageObjIds = [];
  pageStreams.forEach((_, idx) => pageObjIds.push(5 + idx * 2));

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj`);
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj");

  pageStreams.forEach((stream, idx) => {
    const pId = 5 + idx * 2;
    const cId = pId + 1;
    objects.push(
      `${pId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cId} 0 R >>\nendobj`
    );
    objects.push(
      `${cId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj`
    );
  });

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

export function exportHealthReportExcel({
  title,
  filterSummary = "All records",
  generatedAt = new Date().toLocaleString("en-IN"),
  headers = [],
  rows = [],
  totalsText = "",
  filename,
}) {
  const schoolName = (typeof window !== "undefined" && window.localStorage.getItem("ps-school-name")) || "PowerStudent School";
  const sheetData = [
    [schoolName],
    [title],
    [`Filters: ${filterSummary}`],
    [`Export Date: ${generatedAt}`],
    ...(totalsText ? [[totalsText]] : []),
    [],
    headers,
    ...(rows.length ? rows : [["No data found"]]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  ws["!cols"] = headers.map((h) => ({ wch: Math.max(15, Math.min(34, String(h).length + 6)) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Health Report");
  const outName = filename || `health-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, outName);
  return { ok: true, filename: outName, rowCount: rows.length };
}

export function exportHealthReportPdf({
  title,
  filterSummary = "All records",
  generatedAt = new Date().toLocaleString("en-IN"),
  headers = [],
  rows = [],
  totalsText = "",
  filename,
}) {
  const schoolName = (typeof window !== "undefined" && window.localStorage.getItem("ps-school-name")) || "PowerStudent School";
  const bytes = buildHealthReportPdfBytes({ title, schoolName, filterSummary, generatedAt, headers, rows, totalsText });
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const outName = filename || `health-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  link.href = url;
  link.download = outName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, filename: outName, byteLength: bytes.byteLength };
}

export function printHealthReport({
  title,
  filterSummary = "All records",
  generatedAt = new Date().toLocaleString("en-IN"),
  headers = [],
  rows = [],
  totalsText = "",
}) {
  const win = window.open("", "_blank");
  if (!win) return { ok: false, error: "Please allow pop-ups to print this report." };
  const schoolName = window.localStorage.getItem("ps-school-name") || "PowerStudent School";
  const bodyRows = rows.length
    ? rows
        .map(
          (row) =>
            `<tr>${headers.map((_, i) => `<td>${escapeHtml(row[i] ?? "—")}</td>`).join("")}</tr>`
        )
        .join("")
    : `<tr><td colspan="${Math.max(1, headers.length)}" style="text-align:center;color:#64748b;padding:18px">No data found</td></tr>`;

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 12px; color: #0f172a; padding: 24px; }
    h1 { margin: 0 0 4px; font-size: 20px; color: #1e3a8a; }
    .meta { margin: 2px 0; color: #475569; font-size: 12px; }
    .totals { margin: 10px 0 14px; padding: 8px 12px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; font-weight: 700; color: #1e3a8a; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; vertical-align: top; }
    th { background: #e8eef7; color: #0f172a; font-size: 11px; text-transform: uppercase; }
    tr:nth-child(even) td { background: #f8fafc; }
    @page { size: A4 landscape; margin: 12mm; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="meta"><strong>${escapeHtml(schoolName)}</strong></div>
  <div class="meta">Filters: ${escapeHtml(filterSummary)}</div>
  <div class="meta">Export Date: ${escapeHtml(generatedAt)}</div>
  ${totalsText ? `<div class="totals">${escapeHtml(totalsText)}</div>` : ""}
  <table>
    <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table>
  <script>window.onload = () => window.print();</script>
</body>
</html>`);
  win.document.close();
  return { ok: true };
}
