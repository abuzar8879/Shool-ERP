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

function pdfSafe(value) {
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

function clip(text, maxChars) {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  if (s.length <= maxChars) return s;
  return `${s.slice(0, Math.max(1, maxChars - 3))}...`;
}

/**
 * Generates a valid multi-page A4 PDF (landscape for wide reports, portrait otherwise)
 * with school name + logo placeholder, title, Academic Year, filters, summary totals,
 * table, Grand Total row, page numbers, and footer.
 */
export function buildEventReportPdfBytes({
  schoolName = "PowerStudent School",
  title,
  academicYearLabel = "All Academic Years",
  filterSummary = "All records",
  generatedAt,
  summaryItems = [],
  headers = [],
  rows = [],
  grandTotalRow = null,
}) {
  const isWide = headers.length >= 6;
  const pageW = isWide ? 842 : 595;
  const pageH = isWide ? 595 : 842;
  const marginX = 28;
  const usableW = pageW - marginX * 2;
  const colCount = Math.max(1, headers.length);
  const colW = usableW / colCount;
  const maxChars = Math.max(8, Math.floor((colW - 7) / 4.1));
  const rowH = 19;
  const headerTop = pageH - 132;
  const bottomLimit = 44;
  const reserveGrandTotal = grandTotalRow ? rowH : 0;
  const rowsPerPage = Math.max(5, Math.floor((headerTop - bottomLimit - rowH - reserveGrandTotal) / rowH));

  const chunks = [];
  if (rows.length === 0) chunks.push([]);
  else {
    for (let i = 0; i < rows.length; i += rowsPerPage) {
      chunks.push(rows.slice(i, i + rowsPerPage));
    }
  }

  const summaryText = summaryItems.map((s) => `${s.label}: ${s.value}`).join("  |  ");

  const streams = chunks.map((pageRows, pageIdx) => {
    const c = [];
    // Top Header Banner
    c.push("0.118 0.251 0.686 rg");
    c.push(`${marginX} ${pageH - 76} ${usableW} 48 re f`);

    // School Logo Placeholder Square
    c.push("1 1 1 rg");
    c.push(`${marginX + 10} ${pageH - 66} 28 28 re f`);
    c.push("0.118 0.251 0.686 rg");
    c.push(`BT /F2 11 Tf ${marginX + 16} ${pageH - 48} Td (PS) Tj ET`);

    // School name & Report Title
    c.push("1 1 1 rg");
    c.push(`BT /F2 14 Tf ${marginX + 46} ${pageH - 48} Td (${pdfSafe(clip(title, 65))}) Tj ET`);
    c.push(`BT /F1 8.5 Tf ${marginX + 46} ${pageH - 63} Td (${pdfSafe(`${schoolName}  |  Generated: ${generatedAt}`)}) Tj ET`);

    // Academic Year + Applied Filters strip
    c.push("0.94 0.96 0.99 rg");
    c.push(`${marginX} ${pageH - 104} ${usableW} 22 re f`);
    c.push("0.78 0.84 0.92 RG 0.5 w");
    c.push(`${marginX} ${pageH - 104} ${usableW} 22 re S`);
    c.push("0.15 0.23 0.35 rg");
    c.push(`BT /F2 8 Tf ${marginX + 8} ${pageH - 96} Td (${pdfSafe(clip(`Academic Year: ${academicYearLabel}  |  Filters: ${filterSummary}`, isWide ? 148 : 95))}) Tj ET`);

    // Summary totals line
    if (summaryText) {
      c.push("0.08 0.16 0.28 rg");
      c.push(`BT /F2 8 Tf ${marginX} ${pageH - 120} Td (${pdfSafe(clip(summaryText, isWide ? 150 : 98))}) Tj ET`);
    }

    // Table Header
    c.push("0.88 0.92 0.97 rg");
    c.push(`${marginX} ${headerTop - rowH} ${usableW} ${rowH} re f`);
    c.push("0.55 0.63 0.73 RG 0.5 w");
    c.push(`${marginX} ${headerTop - rowH} ${usableW} ${rowH} re S`);
    c.push("0.07 0.16 0.30 rg");
    headers.forEach((h, i) => {
      c.push(`BT /F2 7.5 Tf ${(marginX + i * colW + 4).toFixed(1)} ${(headerTop - 13).toFixed(1)} Td (${pdfSafe(clip(h, maxChars))}) Tj ET`);
    });

    // Data Rows
    let y = headerTop - rowH;
    if (pageRows.length === 0) {
      c.push("0.98 0.99 1 rg");
      c.push(`${marginX} ${y - rowH} ${usableW} ${rowH} re f`);
      c.push("0.82 0.86 0.91 RG 0.4 w");
      c.push(`${marginX} ${y - rowH} ${usableW} ${rowH} re S`);
      c.push("0.40 0.45 0.53 rg");
      c.push(`BT /F1 8.5 Tf ${marginX + 10} ${(y - 13).toFixed(1)} Td (No data found for selected filters.) Tj ET`);
      y -= rowH;
    } else {
      pageRows.forEach((row, rIdx) => {
        if (rIdx % 2 === 1) {
          c.push("0.97 0.98 0.99 rg");
          c.push(`${marginX} ${y - rowH} ${usableW} ${rowH} re f`);
        }
        c.push("0.82 0.86 0.91 RG 0.4 w");
        c.push(`${marginX} ${y - rowH} ${usableW} ${rowH} re S`);
        c.push("0.12 0.16 0.22 rg");
        headers.forEach((_, cIdx) => {
          const v = row[cIdx] ?? "-";
          c.push(`BT /F1 7.3 Tf ${(marginX + cIdx * colW + 4).toFixed(1)} ${(y - 13).toFixed(1)} Td (${pdfSafe(clip(v, maxChars))}) Tj ET`);
        });
        y -= rowH;
      });
    }

    // Grand Total row on last page
    if (grandTotalRow && pageIdx === chunks.length - 1) {
      c.push("0.90 0.94 1 rg");
      c.push(`${marginX} ${y - rowH} ${usableW} ${rowH} re f`);
      c.push("0.37 0.50 0.78 RG 0.6 w");
      c.push(`${marginX} ${y - rowH} ${usableW} ${rowH} re S`);
      c.push("0.07 0.18 0.42 rg");
      headers.forEach((_, cIdx) => {
        const v = grandTotalRow[cIdx] ?? "";
        c.push(`BT /F2 7.5 Tf ${(marginX + cIdx * colW + 4).toFixed(1)} ${(y - 13).toFixed(1)} Td (${pdfSafe(clip(v, maxChars))}) Tj ET`);
      });
    }

    // Footer line + Page number
    c.push("0.78 0.83 0.89 RG 0.5 w");
    c.push(`${marginX} 34 m ${pageW - marginX} 34 l S`);
    c.push("0.40 0.46 0.54 rg");
    c.push(`BT /F1 7.5 Tf ${marginX} 22 Td (${pdfSafe(`${schoolName} - Event & Calendar Management Report (Demo Frontend Data)`)}) Tj ET`);
    c.push(`BT /F2 7.5 Tf ${pageW - marginX - 66} 22 Td (Page ${pageIdx + 1} of ${chunks.length}) Tj ET`);
    return c.join("\n");
  });

  const objects = [];
  const pageIds = streams.map((_, idx) => 5 + idx * 2);
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj");
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>\nendobj`);
  objects.push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj");

  streams.forEach((stream, idx) => {
    const pId = 5 + idx * 2;
    const cId = pId + 1;
    objects.push(`${pId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cId} 0 R >>\nendobj`);
    objects.push(`${cId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj`);
  });

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }
  const xrefAt = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}

export function exportEventReportExcel({
  title,
  academicYearLabel = "All Academic Years",
  filterSummary = "All records",
  generatedAt = new Date().toLocaleString("en-IN"),
  summaryItems = [],
  headers = [],
  rows = [],
  grandTotalRow = null,
  filename,
}) {
  const schoolName = (typeof window !== "undefined" && window.localStorage.getItem("ps-school-name")) || "PowerStudent School";
  const aoa = [
    [schoolName],
    [title],
    [`Academic Year: ${academicYearLabel}`],
    [`Applied Filters: ${filterSummary}`],
    [`Generated On: ${generatedAt}`],
    ...(summaryItems.length ? [summaryItems.map((s) => `${s.label}: ${s.value}`)] : []),
    [],
    headers,
    ...(rows.length ? rows : [["No data found"]]),
    ...(grandTotalRow ? [grandTotalRow] : []),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = headers.map((h, i) => {
    const maxData = rows.reduce((m, r) => Math.max(m, String(r[i] ?? "").length), String(h).length);
    return { wch: Math.max(14, Math.min(34, maxData + 4)) };
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Event Report");
  const outName = filename || `event-report-${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, outName);
  return { ok: true, filename: outName, rowCount: rows.length };
}

export function exportEventReportPdf({
  title,
  academicYearLabel = "All Academic Years",
  filterSummary = "All records",
  generatedAt = new Date().toLocaleString("en-IN"),
  summaryItems = [],
  headers = [],
  rows = [],
  grandTotalRow = null,
  filename,
}) {
  const schoolName = (typeof window !== "undefined" && window.localStorage.getItem("ps-school-name")) || "PowerStudent School";
  const bytes = buildEventReportPdfBytes({
    schoolName,
    title,
    academicYearLabel,
    filterSummary,
    generatedAt,
    summaryItems,
    headers,
    rows,
    grandTotalRow,
  });
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const outName = filename || `event-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  a.href = url;
  a.download = outName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { ok: true, filename: outName, byteLength: bytes.byteLength };
}

export function printEventReport({
  title,
  academicYearLabel = "All Academic Years",
  filterSummary = "All records",
  generatedAt = new Date().toLocaleString("en-IN"),
  summaryItems = [],
  headers = [],
  rows = [],
  grandTotalRow = null,
}) {
  const win = window.open("", "_blank");
  if (!win) return { ok: false, error: "Please allow pop-ups to print this report." };
  const schoolName = window.localStorage.getItem("ps-school-name") || "PowerStudent School";
  const bodyRows = rows.length
    ? rows.map((r) => `<tr>${headers.map((_, i) => `<td>${escapeHtml(r[i] ?? "—")}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${Math.max(1, headers.length)}" style="text-align:center;color:#64748b;padding:20px">No data found</td></tr>`;
  const totalHtml = grandTotalRow
    ? `<tfoot><tr>${headers.map((_, i) => `<th>${escapeHtml(grandTotalRow[i] ?? "")}</th>`).join("")}</tr></tfoot>`
    : "";
  const cardsHtml = summaryItems
    .map((s) => `<div class="kpi"><span>${escapeHtml(s.label)}</span><strong>${escapeHtml(s.value)}</strong></div>`)
    .join("");

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; font-size: 12px; }
    .hdr { display: flex; align-items: center; gap: 12px; border-bottom: 2px solid #1e40af; padding-bottom: 10px; margin-bottom: 12px; }
    .logo { width: 40px; height: 40px; border-radius: 8px; background: #1e40af; color: #fff; font-weight: 800; display: grid; place-items: center; font-size: 16px; }
    h1 { margin: 0; font-size: 19px; color: #1e3a8a; }
    .sub { color: #475569; font-size: 12px; margin-top: 2px; }
    .meta { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; font-size: 11.5px; }
    .kpis { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 12px; min-width: 110px; background: #f8fafc; }
    .kpi span { display: block; font-size: 10.5px; color: #64748b; }
    .kpi strong { font-size: 15px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 4px; }
    thead { display: table-header-group; }
    tfoot { display: table-row-group; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #e2e8f0; font-size: 11px; text-transform: uppercase; color: #0f172a; }
    tfoot th { background: #dbeafe; color: #1e3a8a; }
    tr:nth-child(even) td { background: #f8fafc; }
    .ftr { margin-top: 14px; border-top: 1px solid #cbd5e1; padding-top: 6px; font-size: 10.5px; color: #64748b; display: flex; justify-content: space-between; }
    @page { size: A4 ${headers.length >= 6 ? "landscape" : "portrait"}; margin: 12mm; }
  </style>
</head>
<body>
  <div class="hdr">
    <div class="logo">PS</div>
    <div>
      <h1>${escapeHtml(title)}</h1>
      <div class="sub">${escapeHtml(schoolName)} · Generated: ${escapeHtml(generatedAt)}</div>
    </div>
  </div>
  <div class="meta"><strong>Academic Year:</strong> ${escapeHtml(academicYearLabel)} &nbsp;|&nbsp; <strong>Filters:</strong> ${escapeHtml(filterSummary)}</div>
  ${cardsHtml ? `<div class="kpis">${cardsHtml}</div>` : ""}
  <table>
    <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
    <tbody>${bodyRows}</tbody>
    ${totalHtml}
  </table>
  <div class="ftr">
    <span>${escapeHtml(schoolName)} · Event &amp; Calendar Management Report (Demo Frontend Data)</span>
    <span>Printed ${escapeHtml(generatedAt)}</span>
  </div>
  <script>window.onload = () => window.print();</script>
</body>
</html>`);
  win.document.close();
  return { ok: true };
}
