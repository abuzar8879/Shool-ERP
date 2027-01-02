import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  QrCode,
  Receipt,
  ShieldAlert,
} from "lucide-react";
import { Button, Select, StatusBadge } from "../../ui/index.js";
import {
  ADMIN_LATE_FEE_RULE,
  computeFeeTotals,
  formatFeeDate,
  formatINR,
  loadFeeDemoState,
  recordDemoFeePayment,
  resolvePhase8Student,
  subscribeFeeDemoState,
} from "../../../data/studentPhase8DemoStore.js";

/** Clean SVG dummy QR matrix for frontend demo ("Scan and Pay"). */
function DummyQrGraphic() {
  const cells = [];
  const pattern = [
    "1111111010101111111",
    "1000001001001000001",
    "1011101011101011101",
    "1011101000101011101",
    "1011101010101011101",
    "1000001010001000001",
    "1111111010101111111",
    "0000000011000000000",
    "1101011101110101101",
    "0010100010011010010",
    "1011101101100110110",
    "0000000010101001010",
    "1111111011010101101",
    "1000001000111010010",
    "1011101010100111011",
    "1011101001110100100",
    "1011101011001110111",
    "1000001000100101001",
    "1111111011011010111",
  ];
  pattern.forEach((row, r) => {
    for (let c = 0; c < row.length; c += 1) {
      if (row[c] === "1") {
        cells.push(<rect key={`${r}-${c}`} x={c * 8 + 8} y={r * 8 + 8} width="8" height="8" rx="1" fill="#0f172a" />);
      }
    }
  });
  return (
    <svg width="168" height="168" viewBox="0 0 168 168" role="img" aria-label="Demo Scan and Pay QR code" style={{ background: "#fff", borderRadius: 10, border: "2px solid #cbd5e1" }}>
      {cells}
    </svg>
  );
}

export default function ParentPayFeesSection({
  selectedApp = null,
  studentSession = null,
  onNavigateTab,
  onToast,
}) {
  const student = useMemo(
    () => resolvePhase8Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [feeState, setFeeState] = useState(loadFeeDemoState);
  const [installmentCount, setInstallmentCount] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);
  const lockRef = useRef(false);

  useEffect(() => subscribeFeeDemoState(setFeeState), []);

  const totals = useMemo(() => computeFeeTotals(feeState), [feeState]);
  const isFull = feeState.paymentType === "Full Payment";
  const maxCount = Math.max(1, totals.unpaidInstallments.length);
  const clampedCount = Math.min(maxCount, Math.max(1, Number(installmentCount) || 1));

  const selectedInstallments = isFull
    ? totals.unpaidInstallments
    : totals.unpaidInstallments.slice(0, clampedCount);

  const feeAmount = selectedInstallments.reduce(
    (sum, i) => sum + (Number(i.amount) - Number(i.paidAmount || 0)),
    0
  );
  const lateFeeAmount = totals.lateFeeApplies ? totals.lateFeeAmount : 0;
  const totalPayable = feeAmount + lateFeeAmount;

  function handleConfirmDemoPayment() {
    if (lockRef.current || submitting || totals.balanceFees <= 0) return;
    lockRef.current = true;
    setSubmitting(true);

    const requestKey = `demo-pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    window.setTimeout(() => {
      try {
        const res = recordDemoFeePayment({
          count: clampedCount,
          requestKey,
        });
        if (res.receipt) {
          setLastReceipt(res.receipt);
          setInstallmentCount("1");
          onToast?.(`Demo payment confirmed! Receipt ${res.receipt.receiptNumber} generated for ${formatINR(res.receipt.amount)}.`);
        }
      } finally {
        setSubmitting(false);
        lockRef.current = false;
      }
    }, 300);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Fees &amp; Payments / <strong style={{ color: "#17365d" }}>Pay Fees</strong>
        </div>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Pay Fees
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
          Demo fee payment screen for {student.studentName} · Class {student.className}-{student.section} ({student.academicYear}).
        </p>
      </div>

      {/* Prominent Demo Banner */}
      <div
        role="alert"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "12px 16px",
          borderRadius: 10,
          background: "#fef3c7",
          border: "1.5px solid #f59e0b",
          color: "#92400e",
          fontWeight: 800,
          fontSize: 13.5,
          letterSpacing: "0.02em",
        }}
      >
        <ShieldAlert size={20} style={{ flexShrink: 0 }} />
        <span>DEMO PAYMENT – NOT A REAL BANK TRANSACTION</span>
      </div>

      {/* Success Banner after Confirm Demo Payment */}
      {lastReceipt && (
        <section
          style={{
            background: "#f0fdf4",
            border: "1.5px solid #86efac",
            borderRadius: 14,
            padding: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <CheckCircle2 size={24} color="#15803d" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <h2 style={{ margin: 0, fontSize: 17, color: "#14532d" }}>Demo Payment Recorded!</h2>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#166534" }}>
                Receipt <strong>{lastReceipt.receiptNumber}</strong> · Amount <strong>{formatINR(lastReceipt.amount)}</strong> ({lastReceipt.installmentLabel}).
                Balance and Payment History have been updated.
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="secondary" onClick={() => onNavigateTab?.("fees-details")}>View Fee Details</Button>
            <Button variant="primary" icon={<Receipt size={14} />} onClick={() => onNavigateTab?.("fees-history")}>
              Payment History &amp; Receipts
            </Button>
          </div>
        </section>
      )}

      {totals.balanceFees === 0 ? (
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 44, textAlign: "center" }}>
          <CheckCircle2 size={38} color="#15803d" style={{ marginBottom: 10 }} />
          <h2 style={{ margin: "0 0 6px", fontSize: 20, color: "#17365d" }}>All Fees Paid</h2>
          <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "#64748b" }}>
            There is no pending balance for Academic Year {student.academicYear}.
          </p>
          <Button variant="primary" icon={<Receipt size={14} />} onClick={() => onNavigateTab?.("fees-history")}>
            View Payment History &amp; Receipts
          </Button>
        </section>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, alignItems: "start" }}>
          {/* Payment Selection & Breakdown */}
          <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 17, color: "#17365d" }}>Payment Summary</h2>
              <StatusBadge tone="blue">{feeState.paymentType} · {feeState.frequency}</StatusBadge>
            </div>

            {!isFull && (
              <label style={{ display: "grid", gap: 5, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                Select Number of Installments (Oldest Unpaid First)
                <Select
                  value={String(clampedCount)}
                  onChange={(e) => setInstallmentCount(e.target.value)}
                >
                  {totals.unpaidInstallments.map((inst, idx) => {
                    const count = idx + 1;
                    const sum = totals.unpaidInstallments
                      .slice(0, count)
                      .reduce((s, x) => s + Number(x.amount), 0);
                    return (
                      <option key={inst.id} value={String(count)}>
                        Pay {count} installment{count === 1 ? "" : "s"} (up to {inst.label}) — {formatINR(sum)}
                      </option>
                    );
                  })}
                </Select>
              </label>
            )}

            <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ background: "#f8fafc", padding: "9px 12px", fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase", borderBottom: "1px solid #e2e8f0" }}>
                Selected Installments
              </div>
              {selectedInstallments.map((inst) => (
                <div key={inst.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", borderBottom: "1px solid #f1f5f9", fontSize: 13 }}>
                  <div>
                    <strong style={{ color: "#17365d" }}>#{inst.number} · {inst.label}</strong>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>Due: {formatFeeDate(inst.dueDate)}</div>
                  </div>
                  <strong style={{ color: "#0f172a" }}>{formatINR(inst.amount)}</strong>
                </div>
              ))}
              {lateFeeAmount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 12px", borderBottom: "1px solid #fecaca", background: "#fef2f2", fontSize: 13, color: "#991b1b" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <AlertTriangle size={14} />
                    <strong>Late Fees ({ADMIN_LATE_FEE_RULE.code})</strong>
                  </div>
                  <strong>{formatINR(lateFeeAmount)}</strong>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 12px", background: "#eff6ff", fontSize: 16, fontWeight: 800, color: "#17365d" }}>
                <span>Total Payable</span>
                <span style={{ color: "#1d4ed8" }}>{formatINR(totalPayable)}</span>
              </div>
            </div>

            <div style={{ fontSize: 12.5, color: "#64748b" }}>
              Remaining balance after this payment:{" "}
              <strong style={{ color: "#15803d" }}>{formatINR(Math.max(0, totals.balanceFees - feeAmount))}</strong>
            </div>
          </section>

          {/* Dummy QR & Confirm Demo Payment */}
          <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 20, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 12 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#1d4ed8", fontWeight: 800, fontSize: 16 }}>
              <QrCode size={18} /> Scan and Pay
            </div>
            <DummyQrGraphic />
            <div style={{ fontSize: 22, fontWeight: 800, color: "#17365d" }}>{formatINR(totalPayable)}</div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: "#92400e", background: "#fef3c7", border: "1px solid #fcd34d", padding: "5px 10px", borderRadius: 99 }}>
              DEMO PAYMENT – NOT A REAL BANK TRANSACTION
            </div>
            <Button
              variant="primary"
              loading={submitting}
              disabled={submitting || totals.balanceFees <= 0}
              icon={<CreditCard size={15} />}
              style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
              onClick={handleConfirmDemoPayment}
            >
              {submitting ? "Processing Demo Payment..." : "Confirm Demo Payment"}
            </Button>
            <Button
              variant="secondary"
              disabled={submitting}
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => onNavigateTab?.("fees-details")}
            >
              Cancel &amp; Back to Fee Details
            </Button>
          </section>
        </div>
      )}
    </div>
  );
}
