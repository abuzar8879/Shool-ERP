import test from "node:test";
import assert from "node:assert/strict";
import XLSX from "xlsx";
import { DAILY_FEES_REPORT_COLUMNS, buildDailyFeesReportPrintHtml, buildDailyFeesReportWorkbook, getDailyFeesReportColumns } from "./dailyFeesReportExport.js";

const sampleRows = [{
  receiptNumber: "R-100",
  receiptDate: "2027-02-05",
  studentName: "Demo Student",
  admissionNo: "ADM-10",
  className: "Nursery",
  paymentModeLabel: "Online QR (Demo)",
  totalFees: 500,
  paymentAmount: 200,
}];

test("Excel export has the eight requested columns, filtered rows and payment-only total", () => {
  const workbook = buildDailyFeesReportWorkbook({ rows: sampleRows, yearName: "2026-2027", className: "Nursery", fromDate: "2027-02-01", toDate: "2027-02-28", totalPaymentAmount: 200 });
  const sheet = workbook.Sheets["Daily Fees Report"];
  const cells = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true });

  assert.deepEqual(cells[6], DAILY_FEES_REPORT_COLUMNS.map((column) => column.label));
  assert.equal(cells[7][0], "R-100");
  assert.equal(cells[7][5], "Online QR (Demo)");
  assert.equal(cells[7][6], 500);
  assert.equal(cells[7][7], 200);
  assert.equal(cells.at(-1)[6], "Total Payment Amount");
  assert.equal(cells.at(-1)[7], 200);
});

test("print/PDF view uses the same columns, filters and receipt rows", () => {
  const html = buildDailyFeesReportPrintHtml({ rows: sampleRows, yearName: "2026-2027", className: "Nursery", fromDate: "2027-02-01", toDate: "2027-02-28", totalPaymentAmount: "₹200" });

  assert.match(html, /<title>Daily Fees Report<\/title>/);
  for (const column of DAILY_FEES_REPORT_COLUMNS) assert.ok(html.includes(`<th>${column.label}</th>`));
  assert.match(html, /From Date: 2027-02-01 · To Date: 2027-02-28/);
  assert.match(html, /Online QR \(Demo\)/);
  assert.match(html, /Total Payment Amount: ₹200/);
  assert.equal((html.match(/<th>/g) || []).length, 8);
});

test("late fee is a separate optional report column while payment total includes it", () => {
  const rows = [{ ...sampleRows[0], lateFees: 20, paymentAmount: 220 }];
  const columns = getDailyFeesReportColumns(rows);
  assert.ok(columns.some((column) => column.key === "lateFees"));
  const workbook = buildDailyFeesReportWorkbook({ rows, yearName: "2026-2027", className: "Nursery", totalPaymentAmount: 220 });
  const values = XLSX.utils.sheet_to_json(workbook.Sheets["Daily Fees Report"], { header: 1, raw: true });
  assert.ok(values[6].includes("LATE FEES"));
  assert.equal(values[7][7], 20);
  assert.equal(values[7][8], 220);
  const html = buildDailyFeesReportPrintHtml({ rows, yearName: "2026-2027", className: "Nursery", totalPaymentAmount: "₹220" });
  assert.match(html, /<th>LATE FEES<\/th>/);
  assert.match(html, /₹20\.00/);
});
