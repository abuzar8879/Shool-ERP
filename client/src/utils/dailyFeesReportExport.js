import * as XLSX from "xlsx";

export const DAILY_FEES_REPORT_COLUMNS = [
  { key: "receiptNumber", label: "Receipt Number" },
  { key: "receiptDate", label: "Receipt / Transaction Date", value: (row) => row.receiptDate ? new Date(`${row.receiptDate}T00:00:00`).toLocaleDateString("en-IN") : "" },
  { key: "studentName", label: "Student Name" },
  { key: "admissionNo", label: "Admission Number" },
  { key: "className", label: "Class" },
  { key: "paymentModeLabel", label: "Payment Mode" },
  { key: "totalFees", label: "Total Fees", value: (row) => Number(row.totalFees || 0) },
  { key: "paymentAmount", label: "Payment Amount", value: (row) => Number(row.paymentAmount || 0) },
];

export function getDailyFeesReportColumns(rows = []) {
  return rows.some((row) => Number(row.lateFees || 0) > 0)
    ? [...DAILY_FEES_REPORT_COLUMNS.slice(0, -1), { key: "lateFees", label: "LATE FEES", value: (row) => Number(row.lateFees || 0) }, DAILY_FEES_REPORT_COLUMNS.at(-1)]
    : DAILY_FEES_REPORT_COLUMNS;
}

const safePart = (value) => String(value || "all").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const dateRangePart = ({ fromDate, toDate }) => fromDate || toDate ? `${fromDate || "all"}_to_${toDate || "all"}` : "all_dates";
const valueFor = (row, column) => column.value ? column.value(row) : row[column.key] ?? "";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

export function buildDailyFeesReportWorkbook({ rows, yearName, className, fromDate = "", toDate = "", totalPaymentAmount }) {
  const columns = getDailyFeesReportColumns(rows);
  const data = [
    ["Daily Fees Report"],
    [`Academic Year: ${yearName}`],
    [`Class: ${className}`],
    [`From Date: ${fromDate || "All"}`],
    [`To Date: ${toDate || "All"}`],
    [],
    columns.map((column) => column.label),
    ...rows.map((row) => columns.map((column) => valueFor(row, column))),
    [],
    ["", "", "", "", "", "", "Total Payment Amount", Number(totalPaymentAmount || 0)],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(data);
  sheet["!cols"] = columns.map((column) => ({ wch: column.key === "studentName" ? 25 : column.key === "receiptDate" ? 25 : column.key === "paymentModeLabel" ? 23 : column.key === "lateFees" ? 16 : 20 }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Daily Fees Report");
  return workbook;
}

export function downloadDailyFeesReportExcel(options) {
  const workbook = buildDailyFeesReportWorkbook(options);
  const filename = `daily_fees_report_${safePart(options.yearName)}_${safePart(options.className)}_${safePart(dateRangePart(options))}.xlsx`;
  XLSX.writeFile(workbook, filename);
  return filename;
}

export function buildDailyFeesReportPrintHtml({ rows, yearName, className, fromDate = "", toDate = "", totalPaymentAmount }) {
  const columns = getDailyFeesReportColumns(rows);
  const headers = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("");
  const body = rows.map((row) => `<tr>${columns.map((column) => `<td>${escapeHtml(column.key === "lateFees" || column.key === "paymentAmount" || column.key === "totalFees" ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(valueFor(row, column) || 0)) : valueFor(row, column))}</td>`).join("")}</tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Daily Fees Report</title><style>body{font:12px Arial,sans-serif;color:#172b4d;margin:24px}h1{font-size:22px;margin:0 0 12px}.meta{margin:4px 0;color:#52647c}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #cbd5e1;padding:7px 6px;text-align:left;font-size:10px}th{background:#edf2f7}.total{font-weight:bold;text-align:right;margin-top:12px}@page{size:A4 landscape;margin:12mm}@media print{body{margin:0}}</style></head><body><h1>Daily Fees Report</h1><div class="meta">Academic Year: ${escapeHtml(yearName)}</div><div class="meta">Class: ${escapeHtml(className)}</div><div class="meta">From Date: ${escapeHtml(fromDate || "All")} · To Date: ${escapeHtml(toDate || "All")}</div><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table><div class="total">Total Payment Amount: ${escapeHtml(totalPaymentAmount)}</div><script>window.onload=function(){window.print();};</script></body></html>`;
}
