const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const amount = (value) => Number(Number(value || 0).toFixed(2));
const currency = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount(value));
const numberText = (value) => amount(value).toFixed(2);
const numericCell = (value, excel = false, format = "currency") => {
  if (!excel) return `<td class="number">${escapeHtml(format === "percent" ? `${Number(value || 0).toFixed(2)}%` : format === "integer" ? value : currency(value))}</td>`;
  const number = format === "percent" ? Number(value || 0) / 100 : Number(value || 0);
  const formatRule = format === "percent" ? "0.00%" : format === "integer" ? "0" : "₹#,##0.00";
  const display = format === "percent" ? number.toFixed(4) : format === "integer" ? String(number) : numberText(number);
  return `<td class="number" x:num="${display}" style="mso-number-format:'${formatRule}';">${display}</td>`;
};

function tableRows(rows, columns, excel) {
  return (rows || []).map((row) => `<tr>${columns.map((column) => column.amount || column.percent || column.integer
    ? numericCell(row[column.key], excel, column.percent ? "percent" : column.integer ? "integer" : "currency")
    : `<td>${escapeHtml(row[column.key])}</td>`).join("")}</tr>`).join("");
}

function totalRow(columns, totals, excel) {
  return `<tr class="total">${columns.map((column, index) => index === 0
    ? `<td>Total</td>`
    : column.amount || column.percent || column.integer
      ? numericCell(totals?.[column.key] || 0, excel, column.percent ? "percent" : column.integer ? "integer" : "currency")
      : `<td></td>`).join("")}</tr>`;
}

function buildTable(title, columns, rows, totals, excel) {
  return `<div class="section">${escapeHtml(title)}</div><table class="report"><thead><tr>${columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("")}</tr></thead><tbody>${tableRows(rows, columns, excel)}${totalRow(columns, totals, excel)}</tbody></table>`;
}

export function buildFinancialMisReportHtml({ report, schoolName, yearName, className, generatedAt, generatedBy, excel = false }) {
  const hasLateFees = Number(report.totalLateFees || 0) > 0;
  const cards = [
    ["Total Expected", report.totalExpected],
    ["Total Collected", report.totalCollected],
    ...(hasLateFees ? [["LATE FEES", report.totalLateFees]] : []),
    ["Outstanding", report.totalOutstanding],
    ["Overdue", report.totalOverdue],
    ["Collection %", `${Number(report.collectionPercent || 0).toFixed(2)}%`],
  ];
  const cardHtml = cards.map(([label, value]) => `<td><strong>${escapeHtml(label)}</strong>${label === "Collection %" ? `<span>${escapeHtml(value)}</span>` : `<span${excel ? ` x:num="${numberText(value)}" style="mso-number-format:'₹#,##0.00';"` : ""}>${excel ? numberText(value) : escapeHtml(currency(value))}</span>`}</td>`).join("");
  const classColumns = [
    { key: "className", label: "Class" },
    { key: "students", label: "Students", integer: true },
    { key: "expected", label: "Expected", amount: true },
    { key: "collected", label: "Collected", amount: true },
    ...(hasLateFees ? [{ key: "lateFees", label: "LATE FEES", amount: true }] : []),
    { key: "outstanding", label: "Outstanding", amount: true },
    { key: "collectionPercent", label: "Collection %", percent: true },
  ];
  const classTotals = { students: report.totalStudents || 0, expected: report.totalExpected, collected: report.totalCollected, lateFees: report.totalLateFees, outstanding: report.totalOutstanding, collectionPercent: report.collectionPercent };
  const headColumns = [{ key: "feeHeadName", label: "Fee Head" }, { key: "expected", label: "Expected", amount: true }, { key: "collected", label: "Collected", amount: true }, { key: "outstanding", label: "Outstanding", amount: true }];
  const statusColumns = [{ key: "status", label: "Status" }, { key: "count", label: "Students", integer: true }, { key: "outstanding", label: "Outstanding", amount: true }];
  const headTotals = { expected: report.totalExpected, collected: report.totalCollected, outstanding: report.totalOutstanding };
  const statusTotals = { count: report.totalStudents || 0, outstanding: report.totalOutstanding };
  const chartRows = (report.classes || []).map((row) => {
    const expected = Number(row.expected || 0);
    const collectedWidth = expected ? Math.max(0, Math.min(100, Number(row.collected) * 100 / expected)) : 0;
    const outstandingWidth = expected ? Math.max(0, Math.min(100 - collectedWidth, Number(row.outstanding) * 100 / expected)) : 0;
    return `<tr><td>${escapeHtml(row.className)}</td><td><div class="bar"><span class="collected" style="width:${collectedWidth}%"></span><span class="outstanding" style="width:${outstandingWidth}%"></span></div></td></tr>`;
  }).join("");
  const dateMissingNote = `<p class="note">Full Payment overdue due dates are not stored; ${excel ? `<span x:num="${numberText(report.fullPaymentMissingDueDateBalance)}" style="mso-number-format:'₹#,##0.00';">${numberText(report.fullPaymentMissingDueDateBalance)}</span>` : escapeHtml(currency(report.fullPaymentMissingDueDateBalance))} in outstanding Full Payment balance cannot be classified as overdue.</p>`;
  const demoNote = `Demo payments included in Collected: ${excel ? `<span x:num="${numberText(report.demoCollected)}" style="mso-number-format:'₹#,##0.00';">${numberText(report.demoCollected)}</span>` : escapeHtml(currency(report.demoCollected))}`;
  const title = "Financial MIS Reports";
  return `<!doctype html><html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>${title}</title><style>body{font:12px Arial,sans-serif;color:#111;background:#fff;margin:20px}.heading{text-align:center;border:1px solid #111;padding:12px;margin-bottom:12px}.heading h1{font-size:19px;margin:0 0 5px}.heading h2{font-size:16px;margin:0 0 8px}.meta{margin:3px 0}.summary{width:100%;border-collapse:collapse;table-layout:fixed;margin-bottom:12px}.summary td{border:1px solid #111;padding:7px;text-align:center}.summary strong{display:block;font-size:11px;margin-bottom:4px}.summary span{font-size:16px;font-weight:700}table.report{width:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 12px}th,td{border:1px solid #111;padding:6px 7px;text-align:left;vertical-align:top}th{font-weight:700;background:#eee}.number{text-align:right;white-space:nowrap}.total{font-weight:700;background:#eee}.section{font-weight:700;margin:12px 0 5px}.chart{width:100%;border-collapse:collapse;margin:0 0 10px}.chart td{border:0;padding:3px 6px}.bar{height:14px;width:100%;display:flex;border:1px solid #111;background:#eee}.collected{background:#555}.outstanding{background:#bbb}.note{border:1px solid #111;padding:7px;font-weight:700;margin:8px 0}.foot{margin-top:14px}.foot-sign{display:flex;justify-content:space-between;gap:18px;margin-top:30px}.signature{width:31%;border-top:1px solid #111;padding-top:5px;text-align:center}@page{size:A4 landscape;margin:10mm}thead{display:table-header-group}tr{page-break-inside:avoid}@media print{body{margin:0}}</style></head><body><header class="heading"><h1>${escapeHtml(schoolName)}</h1><h2>${title}</h2><div class="meta">Academic Year: ${escapeHtml(yearName)} &nbsp;&nbsp; Class: ${escapeHtml(className)}</div></header><table class="summary"><tbody><tr>${cardHtml}</tr></tbody></table>${buildTable("Class-wise", classColumns, report.classes, classTotals, excel)}<table class="chart"><tbody>${chartRows}</tbody></table>${buildTable("Fee Head-wise", headColumns, report.feeHeads, headTotals, excel)}${buildTable("Student Status", statusColumns, (report.studentStatuses || []).filter((row) => row.status !== "Total"), statusTotals, excel)}<div class="note">${demoNote}</div>${dateMissingNote}<footer class="foot">Generated: ${escapeHtml(generatedAt)}<br/>Generated By: ${escapeHtml(generatedBy)}<div class="foot-sign"><div class="signature">Prepared By</div><div class="signature">Accountant</div><div class="signature">Principal</div></div></footer></body></html>`;
}

export function downloadFinancialMisExcel(options) {
  const html = buildFinancialMisReportHtml({ ...options, excel: true });
  const blob = new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `financial_mis_${String(options.yearName || "year").replace(/[^a-z0-9]+/gi, "_")}_${String(options.className || "all_classes").replace(/[^a-z0-9]+/gi, "_")}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return html;
}
