/**
 * Shared A4 print helper for Student Login portal summaries (FRONTEND DEMO ONLY).
 * Renders a clean printable HTML preview in a new window with school header,
 * student info, generation timestamp, optional key-value details, and table.
 */

function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

export function openStudentPrintReport({
  title = "Student Summary",
  subtitle = "",
  schoolName = "Greenwood Public School",
  student = null,
  details = [],
  columns = [],
  rows = [],
  footerRow = [],
  note = "DEMO SUMMARY — Frontend preview only. Not an official school-issued document.",
}) {
  const generated = new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const studentHtml = student
    ? `<div class="meta-grid">
        <div><span>Student Name</span><strong>${esc(student.studentName)}</strong></div>
        <div><span>Admission No.</span><strong>${esc(student.admissionNo)}</strong></div>
        <div><span>Academic Year</span><strong>${esc(student.academicYear)}</strong></div>
        <div><span>Class / Section</span><strong>Class ${esc(student.className)}-${esc(student.section)}</strong></div>
      </div>`
    : "";

  const detailsHtml = details.length
    ? `<div class="meta-grid">${details
        .map(([k, v]) => `<div><span>${esc(k)}</span><strong>${esc(v ?? "—")}</strong></div>`)
        .join("")}</div>`
    : "";

  const tableHtml = columns.length
    ? `<table>
        <thead><tr>${columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${rows
          .map((row) => `<tr>${row.map((cell) => `<td>${esc(cell ?? "—")}</td>`).join("")}</tr>`)
          .join("")}</tbody>
        ${footerRow.length ? `<tfoot><tr>${footerRow.map((cell) => `<td><strong>${esc(cell)}</strong></td>`).join("")}</tr></tfoot>` : ""}
      </table>`
    : "";

  const html = `<!doctype html><html><head><meta charset="utf-8" />
    <title>${esc(title)}</title>
    <style>
      @page { size: A4 portrait; margin: 14mm; }
      * { box-sizing: border-box; }
      body { font-family: Arial, Helvetica, sans-serif; color: #1e293b; margin: 0; font-size: 12px; }
      .demo-banner { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; padding: 6px 10px; font-size: 11px; font-weight: 700; text-align: center; margin-bottom: 14px; }
      .header { border-bottom: 2px solid #17365d; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }
      .header h1 { margin: 0; font-size: 19px; color: #17365d; }
      .header p { margin: 3px 0 0; font-size: 11.5px; color: #475569; }
      .title-block { margin-bottom: 14px; }
      .title-block h2 { margin: 0; font-size: 16px; color: #0f172a; }
      .title-block small { color: #64748b; }
      .meta-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-bottom: 14px; }
      .meta-grid div { border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 10px; background: #f8fafc; }
      .meta-grid span { display: block; font-size: 10px; color: #64748b; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 2px; }
      .meta-grid strong { font-size: 12.5px; color: #17365d; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th, td { border: 1px solid #cbd5e1; padding: 7px 8px; text-align: left; }
      th { background: #eff6ff; color: #17365d; font-size: 11px; text-transform: uppercase; letter-spacing: .03em; }
      tfoot td { background: #f1f5f9; }
      .footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #cbd5e1; font-size: 10.5px; color: #64748b; display: flex; justify-content: space-between; }
      @media print { thead { display: table-header-group; } tr { page-break-inside: avoid; } }
    </style>
  </head><body>
    <div class="demo-banner">${esc(note)}</div>
    <div class="header">
      <div><h1>${esc(schoolName)}</h1><p>Student Portal Summary</p></div>
      <p>Generated: ${esc(generated)}</p>
    </div>
    <div class="title-block">
      <h2>${esc(title)}</h2>
      ${subtitle ? `<small>${esc(subtitle)}</small>` : ""}
    </div>
    ${studentHtml}
    ${detailsHtml}
    ${tableHtml}
    <div class="footer"><span>${esc(schoolName)}</span><span>Page 1 · Demo Preview</span></div>
    <script>window.onload = function(){ window.print(); };</script>
  </body></html>`;

  const win = window.open("", "_blank", "width=900,height=780");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
