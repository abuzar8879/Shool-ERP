import test from "node:test";
import assert from "node:assert/strict";
import * as XLSX from "xlsx";
import { STUDENT_FEES_REPORT_COLUMNS, buildStudentFeesReportPrintHtml, buildStudentFeesReportWorkbook, getStudentFeesReportColumns, getStudentFeesReportTotals } from "./studentFeesReportExport.js";

const rows = [
  { studentName: "Amy Student", admissionNumber: "ADM-101", className: "Nursery", totalFees: 500, paidFees: 200, pendingFees: 300 },
  { studentName: "Zara Student", admissionNumber: "ADM-102", className: "Nursery", totalFees: 500, paidFees: 0, pendingFees: 500 },
];

test("Student Fees Excel export contains the six columns and every student once", () => {
  const workbook = buildStudentFeesReportWorkbook({ rows, yearName: "2026-2027", className: "Nursery", generationDate: "28 Dec 2026" });
  const data = XLSX.utils.sheet_to_json(workbook.Sheets["Student Fees Report"], { header: 1, raw: true });
  assert.equal(data[0][0], "Student Fees Report");
  assert.equal(data[1][0], "Academic Year: 2026-2027");
  assert.equal(data[2][0], "Class: Nursery");
  assert.equal(data[3][0], "Generation Date: 28 Dec 2026");
  assert.deepEqual(data[5], STUDENT_FEES_REPORT_COLUMNS.map((column) => column.label));
  assert.deepEqual(data.slice(6, -1), rows.map((row) => STUDENT_FEES_REPORT_COLUMNS.map((column) => row[column.key])));
  assert.deepEqual(data.at(-1), ["Total", "", "", 1000, 200, 800]);
  const totals = getStudentFeesReportTotals(rows);
  assert.equal(totals.totalFees - totals.paidFees, totals.pendingFees);
});

test("Student Fees PDF/print view has the same six columns and renders INR amounts", () => {
  const html = buildStudentFeesReportPrintHtml({ rows, yearName: "2026-2027", className: "Nursery", generationDate: "28 Dec 2026" });
  assert.match(html, /<title>Student Fees Report<\/title>/);
  assert.match(html, /charset="utf-8"/);
  assert.match(html, /Academic Year: 2026-2027/);
  assert.match(html, /Generation Date: 28 Dec 2026/);
  for (const column of STUDENT_FEES_REPORT_COLUMNS) assert.ok(html.includes(`<th>${column.label}</th>`));
  assert.ok(html.includes(`${String.fromCharCode(0x20b9)}500.00`));
  assert.ok(html.includes(`${String.fromCharCode(0x20b9)}200.00`));
  assert.match(html, /<tfoot>[\s\S]*Total[\s\S]*1,000\.00[\s\S]*200\.00[\s\S]*800\.00[\s\S]*<\/tfoot>/);
  assert.equal((html.match(/<tr>/g) || []).length, 4);
});

test("empty Student Fees Report totals remain zero", () => {
  assert.deepEqual(getStudentFeesReportTotals([]), { totalFees: 0, paidFees: 0, pendingFees: 0, lateFees: 0 });
});

test("late fee appears as a separate optional column in table and exports", () => {
  const lateRows = [{ ...rows[0], lateFees: 20 }];
  const columns = getStudentFeesReportColumns(lateRows);
  assert.ok(columns.some((column) => column.key === "lateFees"));
  assert.equal(getStudentFeesReportTotals(lateRows).paidFees, 200);
  assert.equal(getStudentFeesReportTotals(lateRows).lateFees, 20);
  const workbook = buildStudentFeesReportWorkbook({ rows: lateRows, yearName: "2026-2027", className: "Nursery", generationDate: "28 Dec 2026" });
  const data = XLSX.utils.sheet_to_json(workbook.Sheets["Student Fees Report"], { header: 1, raw: true });
  assert.ok(data[5].includes("LATE FEES"));
  assert.equal(data[6][5], 20);
  const html = buildStudentFeesReportPrintHtml({ rows: lateRows, yearName: "2026-2027", className: "Nursery", generationDate: "28 Dec 2026" });
  assert.match(html, /<th>LATE FEES<\/th>/);
  assert.match(html, /₹20\.00/);
});
