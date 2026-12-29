import * as XLSX from "xlsx";

export const STUDENT_FEES_REPORT_COLUMNS = [
  { key: "studentName", label: "Student Name", type: "text" },
  { key: "admissionNumber", label: "Admission Number", type: "text" },
  { key: "className", label: "Class", type: "text" },
  { key: "totalFees", label: "Total Fees", type: "amount" },
  { key: "paidFees", label: "Paid Fees", type: "amount" },
  { key: "pendingFees", label: "Pending Fees", type: "amount" },
];

export function getStudentFeesReportColumns(rows = []) {
  return rows.some((row) => Number(row.lateFees || 0) > 0)
    ? [...STUDENT_FEES_REPORT_COLUMNS.slice(0, 5), { key: "lateFees", label: "LATE FEES", type: "amount" }, STUDENT_FEES_REPORT_COLUMNS[5]]
    : STUDENT_FEES_REPORT_COLUMNS;
}

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const amount = (value) => Number(Number(value || 0).toFixed(2));
const currency = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount(value));
const filePart = (value) => String(value || "all").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

export function getStudentFeesReportTotals(rows = []) {
  const sumCents = (key) => rows.reduce((sum, row) => sum + Math.round(Number(row[key] || 0) * 100), 0);
  return {
    totalFees: sumCents("totalFees") / 100,
    paidFees: sumCents("paidFees") / 100,
    pendingFees: sumCents("pendingFees") / 100,
    lateFees: sumCents("lateFees") / 100,
  };
}

export function buildStudentFeesReportWorkbook({ rows, yearName, className, generationDate }) {
  const totals = getStudentFeesReportTotals(rows);
  const columns = getStudentFeesReportColumns(rows);
  const data = [
    ["Student Fees Report"],
    [`Academic Year: ${yearName}`],
    [`Class: ${className}`],
    [`Generation Date: ${generationDate}`],
    [],
    columns.map((column) => column.label),
    ...rows.map((row) => columns.map((column) => column.type === "amount" ? amount(row[column.key]) : row[column.key] ?? "")),
    columns.map((column, index) => index === 0 ? "Total" : column.type === "amount" ? totals[column.key] : ""),
  ];
  const sheet = XLSX.utils.aoa_to_sheet(data);
  sheet["!cols"] = columns.map((column) => ({ wch: column.key === "studentName" ? 26 : column.key === "admissionNumber" ? 20 : column.type === "amount" ? 16 : 18 }));
  for (let row = 7; row <= 7 + rows.length; row += 1) for (let column = 0; column < columns.length; column += 1) {
    const cell = XLSX.utils.encode_cell({ r: row - 1, c: column });
    if (sheet[cell]) sheet[cell].z = '[$₹-en-IN]#,##0.00';
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Student Fees Report");
  return workbook;
}

export function downloadStudentFeesReportExcel(options) {
  const workbook = buildStudentFeesReportWorkbook(options);
  const filename = `student_fees_report_${filePart(options.yearName)}_${filePart(options.className)}.xlsx`;
  XLSX.writeFile(workbook, filename);
  return filename;
}

export function buildStudentFeesReportPrintHtml({ rows, yearName, className, generationDate }) {
  const columns = getStudentFeesReportColumns(rows);
  const headers = columns.map((column) => `<th>${escapeHtml(column.label)}</th>`).join("");
  const body = rows.map((row) => `<tr>${columns.map((column) => `<td${column.type === "amount" ? ' class="amount"' : ""}>${escapeHtml(column.type === "amount" ? currency(row[column.key]) : row[column.key])}</td>`).join("")}</tr>`).join("");
  const totals = getStudentFeesReportTotals(rows);
  const footer = columns.map((column, index) => `<td${column.type === "amount" ? ' class="amount"' : ""}>${escapeHtml(index === 0 ? "Total" : column.type === "amount" ? currency(totals[column.key]) : "")}</td>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Student Fees Report</title><style>body{font:13px Arial,sans-serif;color:#172b4d;margin:24px}h1{font-size:22px;margin:0 0 16px}.meta{margin:5px 0;color:#52647c}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #cbd5e1;padding:9px 8px;text-align:left}th{background:#edf2f7}.amount{text-align:right;white-space:nowrap}tfoot{font-weight:700;background:#edf2f7}@page{size:A4 landscape;margin:12mm}</style></head><body><h1>Student Fees Report</h1><div class="meta">Academic Year: ${escapeHtml(yearName)}</div><div class="meta">Class: ${escapeHtml(className)}</div><div class="meta">Generation Date: ${escapeHtml(generationDate)}</div><table><thead><tr>${headers}</tr></thead><tbody>${body}</tbody><tfoot><tr>${footer}</tr></tfoot></table><script>window.onload=function(){window.print();};</script></body></html>`;
}
