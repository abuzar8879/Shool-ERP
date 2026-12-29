import * as XLSX from "xlsx";

export const BALANCE_FEES_REPORT_COLUMNS = [
  { key: "studentName", label: "Student Name", type: "text" },
  { key: "admissionNumber", label: "Admission Number", type: "text" },
  { key: "className", label: "Class", type: "text" },
  { key: "totalFees", label: "Total Fees", type: "amount" },
  { key: "paidFees", label: "Paid Fees", type: "amount" },
  { key: "balanceFees", label: "Balance / Pending Fees", type: "amount" },
];

const value = (amount) => Number(Number(amount || 0).toFixed(2));
const currency = (amount) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value(amount));
const safe = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const filePart = (text) => String(text || "all").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function getBalanceFeesReportTotals(rows = []) {
  const sum = (key) => rows.reduce((total, row) => total + Math.round(value(row[key]) * 100), 0) / 100;
  return { totalFees: sum("totalFees"), paidFees: sum("paidFees"), balanceFees: sum("balanceFees") };
}

export function buildBalanceFeesReportWorkbook({ rows, totals = getBalanceFeesReportTotals(rows), yearName, className, generationDate }) {
  const grid = [
    ["Balance Fees Report"],
    [`Academic Year: ${yearName}`],
    [`Class: ${className}`],
    [`Generation Date: ${generationDate}`],
    [],
    BALANCE_FEES_REPORT_COLUMNS.map((column) => column.label),
    ...rows.map((row) => BALANCE_FEES_REPORT_COLUMNS.map((column) => column.type === "amount" ? value(row[column.key]) : row[column.key] ?? "")),
    BALANCE_FEES_REPORT_COLUMNS.map((column, index) => index === 0 ? "Grand Total" : column.type === "amount" ? value(totals[column.key]) : ""),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(grid);
  sheet["!cols"] = BALANCE_FEES_REPORT_COLUMNS.map((column) => ({ wch: column.key === "studentName" ? 26 : column.key === "admissionNumber" ? 20 : column.type === "amount" ? 22 : 18 }));
  for (let row = 7; row <= 7 + rows.length; row += 1) for (let column = 3; column < BALANCE_FEES_REPORT_COLUMNS.length; column += 1) {
    const cell = sheet[XLSX.utils.encode_cell({ r: row - 1, c: column })];
    if (cell) cell.z = '[$₹-en-IN]#,##0.00';
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Balance Fees Report");
  return workbook;
}

export function downloadBalanceFeesReportExcel(options) {
  const filename = `balance_fees_report_${filePart(options.yearName)}_${filePart(options.className)}.xlsx`;
  XLSX.writeFile(buildBalanceFeesReportWorkbook(options), filename);
  return filename;
}

export function buildBalanceFeesReportPrintHtml({ rows, totals = getBalanceFeesReportTotals(rows), yearName, className, generationDate }) {
  const headings = BALANCE_FEES_REPORT_COLUMNS.map((column) => `<th>${safe(column.label)}</th>`).join("");
  const body = rows.map((row) => `<tr>${BALANCE_FEES_REPORT_COLUMNS.map((column) => `<td${column.type === "amount" ? ' class="amount"' : ""}>${safe(column.type === "amount" ? currency(row[column.key]) : row[column.key])}</td>`).join("")}</tr>`).join("");
  const footer = BALANCE_FEES_REPORT_COLUMNS.map((column, index) => `<td${column.type === "amount" ? ' class="amount"' : ""}>${safe(index === 0 ? "Grand Total" : column.type === "amount" ? currency(totals[column.key]) : "")}</td>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Balance Fees Report</title><style>body{font:13px Arial,sans-serif;color:#172b4d;margin:24px}h1{font-size:22px;margin:0 0 16px}.meta{margin:5px 0;color:#52647c}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #cbd5e1;padding:9px 8px;text-align:left}th{background:#edf2f7}.amount{text-align:right;white-space:nowrap}tfoot{font-weight:700;background:#edf2f7}@page{size:A4 landscape;margin:12mm}</style></head><body><h1>Balance Fees Report</h1><div class="meta">Academic Year: ${safe(yearName)}</div><div class="meta">Class: ${safe(className)}</div><div class="meta">Generation Date: ${safe(generationDate)}</div><table><thead><tr>${headings}</tr></thead><tbody>${body}</tbody><tfoot><tr>${footer}</tr></tfoot></table><script>window.onload=function(){window.print();};</script></body></html>`;
}
