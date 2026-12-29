import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { BALANCE_FEES_REPORT_COLUMNS, buildBalanceFeesReportPrintHtml, buildBalanceFeesReportWorkbook, getBalanceFeesReportTotals } from "./balanceFeesReportExport.js";

const rows = [
  { studentName: "Amy Student", admissionNumber: "ADM-101", className: "Nursery", totalFees: 500, paidFees: 200, balanceFees: 300 },
  { studentName: "Zara Student", admissionNumber: "ADM-102", className: "Nursery", totalFees: 500, paidFees: 0, balanceFees: 500 },
];

test("Balance Fees exports include all balance rows and the complete grand total", () => {
  const totals = getBalanceFeesReportTotals(rows);
  assert.deepEqual(totals, { totalFees: 1000, paidFees: 200, balanceFees: 800 });
  assert.equal(totals.totalFees - totals.paidFees, totals.balanceFees);
  const workbook = buildBalanceFeesReportWorkbook({ rows, yearName: "2026-2027", className: "Nursery", generationDate: "29 Dec 2026" });
  const data = XLSX.utils.sheet_to_json(workbook.Sheets["Balance Fees Report"], { header: 1, raw: true });
  assert.equal(data[0][0], "Balance Fees Report");
  assert.deepEqual(data[5], BALANCE_FEES_REPORT_COLUMNS.map((column) => column.label));
  assert.deepEqual(data.at(-1), ["Grand Total", "", "", 1000, 200, 800]);
  const html = buildBalanceFeesReportPrintHtml({ rows, yearName: "2026-2027", className: "Nursery", generationDate: "29 Dec 2026" });
  for (const column of BALANCE_FEES_REPORT_COLUMNS) assert.ok(html.includes(`<th>${column.label}</th>`));
  assert.ok(html.includes("₹300.00"));
  assert.match(html, /Grand Total[\s\S]*₹1,000\.00[\s\S]*₹200\.00[\s\S]*₹800\.00/);
});
