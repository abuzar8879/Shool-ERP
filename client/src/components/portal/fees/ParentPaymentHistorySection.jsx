import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  Eye,
  FileSpreadsheet,
  Info,
  Printer,
  RotateCcw,
  School,
  X,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Button, Input, Select, StatusBadge } from "../../ui/index.js";
import {
  formatFeeDate,
  formatINR,
  loadFeeDemoState,
  openFeeListPrint,
  openFeeReceiptPrint,
  resolvePhase8Student,
  subscribeFeeDemoState,
} from "../../../data/studentPhase8DemoStore.js";

function toneForStatus(status) {
  if (status === "SUCCESS") return "success";
  if (status === "PENDING") return "amber";
  return "red";
}

export default function ParentPaymentHistorySection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(
    () => resolvePhase8Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [feeState, setFeeState] = useState(loadFeeDemoState);
  const [yearFilter, setYearFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [viewReceipt, setViewReceipt] = useState(null);

  useEffect(() => subscribeFeeDemoState(setFeeState), []);

  const filtered = useMemo(
    () =>
      feeState.receipts.filter((r) => {
        if (yearFilter !== "ALL" && r.academicYear !== yearFilter) return false;
        if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
        if (fromDate && r.receiptDate < fromDate) return false;
        if (toDate && r.receiptDate > toDate) return false;
        return true;
      }),
    [feeState.receipts, yearFilter, statusFilter, fromDate, toDate]
  );

  const filteredTotal = useMemo(
    () => filtered.reduce((s, r) => s + Number(r.amount || 0), 0),
    [filtered]
  );

  function resetFilters() {
    setYearFilter("ALL");
    setStatusFilter("ALL");
    setFromDate("");
    setToDate("");
  }

  function handleExportExcel() {
    const rows = [
      [`${student.schoolName} — Payment History & Receipts (DEMO)`],
      [`Student: ${student.studentName}`, `Admission No: ${student.admissionNo}`, `Class: ${student.className}-${student.section}`],
      [`Generated: ${new Date().toLocaleString("en-IN")}`],
      [],
      ["Receipt No", "Date", "Academic Year", "Installment", "Amount (₹)", "Payment Mode", "Status"],
      ...filtered.map((r) => [
        r.receiptNumber,
        formatFeeDate(r.receiptDate),
        r.academicYear,
        r.installmentLabel,
        r.amount,
        r.paymentModeLabel,
        r.statusLabel,
      ]),
      ["Total", "", "", "", filteredTotal, "", `${filtered.length} receipt(s)`],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 18 }, { wch: 14 }, { wch: 14 }, { wch: 24 }, { wch: 14 }, { wch: 16 }, { wch: 12 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Payment History");
    XLSX.writeFile(wb, `${student.admissionNo}_Payment_History_Demo.xlsx`);
    onToast?.("Exported Payment History to Excel.");
  }

  function handleListPdfOrPrint() {
    const summary = [
      yearFilter === "ALL" ? "All Years" : yearFilter,
      statusFilter === "ALL" ? "All Statuses" : statusFilter,
      fromDate ? `From ${fromDate}` : "",
      toDate ? `To ${toDate}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const ok = openFeeListPrint(student, filtered, summary);
    if (!ok) onToast?.("Please allow pop-ups to download PDF or print.", "error");
  }

  function handleReceiptPrint(receipt) {
    const ok = openFeeReceiptPrint(student, receipt);
    if (!ok) onToast?.("Please allow pop-ups to download PDF or print.", "error");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Fees &amp; Payments / <strong style={{ color: "#17365d" }}>Payment History &amp; Receipts</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Payment History &amp; Receipts
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              View, print, and download fee receipts for {student.studentName} ({student.admissionNo}).
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleExportExcel}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#15803d", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
            >
              <FileSpreadsheet size={14} /> Export Excel
            </button>
            <button
              type="button"
              onClick={handleListPdfOrPrint}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#dc2626", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
            >
              <Download size={14} /> Download PDF
            </button>
            <button
              type="button"
              onClick={handleListPdfOrPrint}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 12px", borderRadius: 8, border: 0, background: "#2563eb", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
            >
              <Printer size={14} /> Print
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Academic Year
          <Select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="ALL">All Years</option>
            <option value="2026–27">2026–27</option>
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Status
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="SUCCESS">Success</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          From Date
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          To Date
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={resetFilters}>Reset</Button>
        </div>
      </div>

      {/* Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
          <strong style={{ fontSize: 15, color: "#17365d" }}>{filtered.length} receipt{filtered.length === 1 ? "" : "s"}</strong>
          <span style={{ fontSize: 13.5, color: "#15803d", fontWeight: 800 }}>Total Paid: {formatINR(filteredTotal)}</span>
        </div>
        {filtered.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center", color: "#64748b" }}>No data found</div>
        ) : (
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                  {["Receipt No", "Date", "Academic Year", "Installment", "Amount", "Payment Mode", "Status", "Action"].map((h) => (
                    <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", textAlign: h === "Amount" || h === "Action" ? "right" : "left", whiteSpace: "nowrap" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "ui-monospace, monospace", fontWeight: 700, color: "#17365d" }}>{r.receiptNumber}</td>
                    <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{formatFeeDate(r.receiptDate)}</td>
                    <td style={{ padding: "10px 12px" }}>{r.academicYear}</td>
                    <td style={{ padding: "10px 12px" }}>{r.installmentLabel}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, color: "#15803d" }}>{formatINR(r.amount)}</td>
                    <td style={{ padding: "10px 12px" }}>{r.paymentModeLabel}</td>
                    <td style={{ padding: "10px 12px" }}><StatusBadge tone={toneForStatus(r.status)}>{r.statusLabel}</StatusBadge></td>
                    <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => setViewReceipt(r)}>View</Button>
                        <button
                          type="button"
                          onClick={() => handleReceiptPrint(r)}
                          title="Download PDF"
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "5px 9px", borderRadius: 7, border: 0, background: "#dc2626", color: "#fff", fontSize: 12, fontWeight: 650, cursor: "pointer" }}
                        >
                          <Download size={13} /> PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReceiptPrint(r)}
                          title="Print Receipt"
                          style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "5px 9px", borderRadius: 7, border: 0, background: "#2563eb", color: "#fff", fontSize: 12, fontWeight: 650, cursor: "pointer" }}
                        >
                          <Printer size={13} /> Print
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Note:</strong> This page shows tuition/school fee receipts. Registration form fee receipts remain under the existing Fee Receipts page.
        </span>
      </div>

      {/* Receipt Preview Modal */}
      {viewReceipt && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setViewReceipt(null)}
        >
          <div className="ps-modal" style={{ width: "min(100%, 640px)", maxHeight: "92vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "#17365d" }}>Fee Receipt — {viewReceipt.receiptNumber}</h3>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setViewReceipt(null)} />
            </div>

            <div style={{ border: "2px solid #17365d", borderRadius: 10, padding: 18, background: "#fff" }}>
              <div style={{ textAlign: "center", background: "#fef3c7", color: "#92400e", border: "1px solid #fcd34d", borderRadius: 6, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 14 }}>
                DEMO RECEIPT – NOT A REAL BANK TRANSACTION
              </div>
              <div style={{ textAlign: "center", borderBottom: "2px solid #17365d", paddingBottom: 10, marginBottom: 14 }}>
                <div style={{ display: "inline-grid", placeItems: "center", width: 38, height: 38, borderRadius: "50%", background: "#eff6ff", color: "#17365d", marginBottom: 4 }}>
                  <School size={20} />
                </div>
                <h2 style={{ margin: 0, fontSize: 20, color: "#17365d" }}>{student.schoolName}</h2>
                <div style={{ fontSize: 12, color: "#64748b" }}>{student.branchName} · Academic Year {viewReceipt.academicYear}</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 8, marginBottom: 14, fontSize: 12.5 }}>
                {[
                  ["Receipt No", viewReceipt.receiptNumber],
                  ["Date", formatFeeDate(viewReceipt.receiptDate)],
                  ["Student Name", student.studentName],
                  ["Admission No", student.admissionNo],
                  ["Class", `Class ${student.className}-${student.section}`],
                  ["Payment Mode", viewReceipt.paymentModeLabel],
                  ["Transaction Ref", viewReceipt.transactionRef],
                  ["Status", viewReceipt.statusLabel],
                ].map(([k, v]) => (
                  <div key={k} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 6, padding: "6px 9px" }}>
                    <div style={{ fontSize: 10, color: "#64748b", textTransform: "uppercase" }}>{k}</div>
                    <strong style={{ color: "#17365d" }}>{v}</strong>
                  </div>
                ))}
              </div>
              <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, overflow: "hidden", fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", borderBottom: "1px solid #e2e8f0" }}>
                  <span>School Fee — {viewReceipt.installmentLabel}</span>
                  <strong>{formatINR(viewReceipt.feeAmount)}</strong>
                </div>
                {viewReceipt.lateFeeAmount > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "9px 12px", borderBottom: "1px solid #e2e8f0", color: "#991b1b" }}>
                    <span>Late Fees (One-time Rule)</span>
                    <strong>{formatINR(viewReceipt.lateFeeAmount)}</strong>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", background: "#eff6ff", fontWeight: 800, color: "#17365d", fontSize: 15 }}>
                  <span>Total Amount Paid</span>
                  <span style={{ color: "#15803d" }}>{formatINR(viewReceipt.amount)}</span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setViewReceipt(null)}>Close</Button>
              <button
                type="button"
                onClick={() => handleReceiptPrint(viewReceipt)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 8, border: 0, background: "#dc2626", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
              >
                <Download size={14} /> Download PDF
              </button>
              <button
                type="button"
                onClick={() => handleReceiptPrint(viewReceipt)}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 13px", borderRadius: 8, border: 0, background: "#2563eb", color: "#fff", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
              >
                <Printer size={14} /> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
