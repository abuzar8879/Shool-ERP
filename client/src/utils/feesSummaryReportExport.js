const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const amount = (value) => Number(Number(value || 0).toFixed(2));
const currency = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount(value));
const numberText = (value) => amount(value).toFixed(2);

function amountCell(value, excel) {
  if (excel) return `<td class="amount" x:num="${numberText(value)}">${numberText(value)}</td>`;
  return `<td class="amount">${escapeHtml(currency(value))}</td>`;
}

export function buildFeesSummaryReportHtml({ report, schoolName, yearName, className, generatedAt, generatedBy, excel = false }) {
  const feeRows = (report.feeHeadRows || []).map((row) => `<tr><td>${row.srNo}</td><td>${escapeHtml(row.feeType)}</td>${amountCell(row.amount, excel)}<td class="amount">${row.students}</td>${amountCell(row.total, excel)}</tr>`).join("");
  const modes = (report.paymentModeRows || []).filter((row) => row.mode !== "Total").map((row) => `<tr><td>${escapeHtml(row.mode)}</td><td class="amount">${row.receiptCount}</td>${amountCell(row.amount, excel)}</tr>`).join("");
  const totalCell = amountCell(report.grandTotal, excel);
  const receivedCell = amountCell(report.totalReceived, excel);
  const balanceCell = amountCell(report.totalBalance, excel);
  const lateFeesSummaryRow = Number(report.lateFeesCollected || 0) > 0 ? `<tr><td>LATE FEES (included above)</td>${amountCell(report.lateFeesCollected, excel)}</tr>` : "";
  const modeReceived = amountCell(report.totalReceived, excel);
  const receiptNumbers = (report.receiptNumbers || []).length
    ? (report.receiptNumbers || []).map((number) => `<span class="receipt-number">${escapeHtml(number)}</span>`).join("")
    : '<span class="receipt-number">No successful receipts</span>';
  const title = "Student Admission Fees Summary";
  const amountFormat = `mso-number-format:'â‚¹#,##0.00';`;
  return `<!doctype html><html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"><title>${title}</title><style>body{font:12px Arial,sans-serif;color:#111;background:#fff;margin:20px}.heading{text-align:center;border:1px solid #111;padding:12px;margin-bottom:14px}.heading h1{font-size:19px;margin:0 0 5px}.heading h2{font-size:16px;margin:0 0 9px}.meta{margin:3px 0}table{border-collapse:collapse;width:100%;table-layout:fixed}th,td{border:1px solid #111;padding:6px 7px;vertical-align:top}th{font-weight:700;background:#eee;text-align:left}.amount{text-align:right;${excel ? amountFormat : ""}}.main{margin:0 0 14px}.panel{border:0;padding:0;vertical-align:top}.summary td:first-child{font-weight:700}.total-row{font-weight:700;background:#eee}.section-title{font-weight:700;margin:14px 0 6px}.receipt-numbers{border:1px solid #111;padding:7px;line-height:1.7;overflow-wrap:anywhere}.receipt-number{display:inline-block;margin-right:12px}.note{border:1px solid #111;padding:8px;margin-top:12px;font-weight:700}.footer{margin-top:22px}.signatures{width:100%;margin-top:28px}.signature{border-top:1px solid #111;padding:5px;text-align:center}@page{size:A4 landscape;margin:10mm}thead{display:table-header-group}tr{page-break-inside:avoid}@media print{body{margin:0}.heading{margin-bottom:10px}}</style></head><body><header class="heading"><h1>${escapeHtml(schoolName)}</h1><h2>${title}</h2><div class="meta">Academic Year: ${escapeHtml(yearName)} &nbsp;&nbsp; Class: ${escapeHtml(className)}</div></header><table class="main"><colgroup><col style="width:67%"><col style="width:33%"></colgroup><tbody><tr><td class="panel"><table class="fee-table"><colgroup><col style="width:8%"><col style="width:36%"><col style="width:17%"><col style="width:15%"><col style="width:24%"></colgroup><thead><tr><th>Sr No</th><th>Fee Type</th><th>Amount</th><th>Students</th><th>Total</th></tr></thead><tbody>${feeRows}</tbody><tfoot><tr class="total-row"><td colspan="4">Grand Total</td>${totalCell}</tr></tfoot></table></td><td class="panel"><table class="summary"><colgroup><col style="width:68%"><col style="width:32%"></colgroup><thead><tr><th colspan="2">Fees Summary</th></tr></thead><tbody><tr><td>Total Amount Fees Received</td>${receivedCell}</tr>${lateFeesSummaryRow}<tr><td>Total Balance Amount</td>${balanceCell}</tr><tr><td>Total Students (unique)</td><td class="amount">${report.totalStudents}</td></tr></tbody></table></td></tr></tbody></table><div class="section-title">Mode of Payment</div><table class="payment-modes"><colgroup><col style="width:56%"><col style="width:22%"><col style="width:22%"></colgroup><thead><tr><th>Mode</th><th>No. of Receipts</th><th>Amount</th></tr></thead><tbody>${modes}</tbody><tfoot><tr class="total-row"><td>Total</td><td class="amount">${(report.paymentModeRows || []).at(-1)?.receiptCount ?? 0}</td>${modeReceived}</tr></tfoot></table><div class="section-title">Receipt Numbers</div><div class="receipt-numbers">${receiptNumbers}</div><div class="note">Pending Cheque/DD (not included): ${excel ? `<span class="amount" x:num="${numberText(report.pendingChequeDd)}">${numberText(report.pendingChequeDd)}</span>` : escapeHtml(currency(report.pendingChequeDd))}</div><table class="footer"><colgroup><col style="width:42%"><col style="width:58%"></colgroup><tbody><tr><td class="panel">Generated: ${escapeHtml(generatedAt)}<br/>Generated By: ${escapeHtml(generatedBy)}</td><td class="panel"><table class="signatures"><tbody><tr><td class="signature">Prepared By</td><td class="signature">Accountant</td><td class="signature">Principal</td></tr></tbody></table></td></tr></tbody></table></body></html>`;
}

export function downloadFeesSummaryExcel(options) {
  const html = buildFeesSummaryReportHtml({ ...options, excel: true });
  const blob = new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fees_summary_${String(options.yearName || "year").replace(/[^a-z0-9]+/gi, "_")}_${String(options.className || "class").replace(/[^a-z0-9]+/gi, "_")}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return html;
}
