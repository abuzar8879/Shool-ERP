import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Info,
  Wallet,
} from "lucide-react";
import { Button, StatusBadge } from "../../ui/index.js";
import {
  ADMIN_FEE_HEADS,
  ADMIN_LATE_FEE_RULE,
  FEE_STATUS_LABELS,
  computeFeeTotals,
  formatFeeDate,
  formatINR,
  loadFeeDemoState,
  resolvePhase8Student,
  subscribeFeeDemoState,
  switchDemoPlanLayout,
} from "../../../data/studentPhase8DemoStore.js";

function statusTone(status) {
  if (status === "PAID") return "success";
  if (status === "PARTIALLY_PAID" || status === "PENDING") return "amber";
  return "neutral";
}

export default function ParentFeeDetailsSection({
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

  useEffect(() => subscribeFeeDemoState(setFeeState), []);

  const totals = useMemo(() => computeFeeTotals(feeState), [feeState]);

  function handlePlanSwitch(mode) {
    switchDemoPlanLayout(mode);
    onToast?.(
      mode === "FULL_PAYMENT"
        ? "Switched demo preview to Full Payment layout."
        : mode === "MONTHLY"
        ? "Switched demo preview to Monthly Installment layout."
        : "Switched demo preview to Quarterly Installment layout."
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Fees &amp; Payments / <strong style={{ color: "#17365d" }}>Fee Details</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Fee Details
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Assigned fee structure, balance summary, and payment schedule for {student.studentName}.
            </p>
          </div>
          {/* Demo Layout Switcher for Quarterly / Monthly / Full Payment */}
          <div style={{ display: "inline-flex", background: "#f1f5f9", borderRadius: 10, padding: 3, gap: 3, flexWrap: "wrap" }}>
            {[
              ["QUARTERLY", "Quarterly"],
              ["MONTHLY", "Monthly"],
              ["FULL_PAYMENT", "Full Payment"],
            ].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => handlePlanSwitch(mode)}
                style={{
                  border: 0,
                  background: feeState.planMode === mode ? "#fff" : "transparent",
                  color: feeState.planMode === mode ? "#1d4ed8" : "#475569",
                  padding: "6px 11px",
                  borderRadius: 7,
                  fontSize: 12,
                  fontWeight: 650,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Student & Plan Summary Card */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
          {[
            ["Username", student.username],
            ["Student Name", student.studentName],
            ["Academic Year", student.academicYear],
            ["Class", `Class ${student.className}-${student.section}`],
            ["Payment Type", feeState.paymentType],
            ["Frequency", feeState.frequency],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "9px 12px" }}>
              <div style={{ fontSize: 10.5, fontWeight: 650, color: "#64748b", textTransform: "uppercase" }}>{label}</div>
              <div style={{ fontSize: 14, fontWeight: 750, color: "#17365d", marginTop: 2 }}>{value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 12, padding: "16px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Total Fees</span>
            <Wallet size={18} color="#1d4ed8" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#1d4ed8", marginTop: 6 }}>{formatINR(totals.totalFees)}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>Academic Year {student.academicYear}</div>
        </div>

        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: "16px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Paid Fees</span>
            <CheckCircle2 size={18} color="#15803d" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#15803d", marginTop: 6 }}>{formatINR(totals.paidFees)}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>Status: {FEE_STATUS_LABELS[totals.overallStatus]}</div>
        </div>

        <div style={{ background: totals.balanceFees > 0 ? "#fffbeb" : "#f0fdf4", border: `1px solid ${totals.balanceFees > 0 ? "#fde68a" : "#bbf7d0"}`, borderRadius: 12, padding: "16px 18px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>Balance Fees</span>
            <IndianRupee size={18} color={totals.balanceFees > 0 ? "#b45309" : "#15803d"} />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: totals.balanceFees > 0 ? "#b45309" : "#15803d", marginTop: 6 }}>
            {formatINR(totals.balanceFees)}
          </div>
          <div style={{ fontSize: 12, color: "#64748b" }}>
            {totals.balanceFees === 0 ? "All fees cleared" : `${totals.unpaidInstallments.length} pending item${totals.unpaidInstallments.length === 1 ? "" : "s"}`}
          </div>
        </div>
      </div>

      {/* Separate Late Fee Alert (only when Admin Late Fee Setup rule applies) */}
      {totals.lateFeeApplies && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "12px 16px", borderRadius: 11, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <AlertTriangle size={18} style={{ flexShrink: 0 }} />
            <span>
              <strong>Late Fees Applicable ({ADMIN_LATE_FEE_RULE.code}):</strong> One-time late fee of{" "}
              <strong>{formatINR(totals.lateFeeAmount)}</strong> applies (rule effective from{" "}
              {formatFeeDate(ADMIN_LATE_FEE_RULE.applicableFrom)}). Shown separately from regular Fee Structure.
            </span>
          </div>
          <StatusBadge tone="red">Separate: {formatINR(totals.lateFeeAmount)}</StatusBadge>
        </div>
      )}

      {/* Fee Head Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, fontSize: 16.5, color: "#17365d" }}>Fee Head Breakdown</h2>
          <span style={{ fontSize: 12, color: "#64748b" }}>Matches Admin Fee Structure (Late Fees excluded)</span>
        </div>
        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 640, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                {["Sr. No.", "Fee Head Code", "Fee Head Name", "Description", "Amount", "Status"].map((h) => (
                  <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", textAlign: h === "Amount" ? "right" : "left" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ADMIN_FEE_HEADS.map((head, idx) => (
                <tr key={head.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 12px", color: "#64748b" }}>{idx + 1}</td>
                  <td style={{ padding: "10px 12px", fontFamily: "ui-monospace, monospace", fontWeight: 600 }}>{head.code}</td>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#17365d" }}>{head.name}</td>
                  <td style={{ padding: "10px 12px", color: "#475569" }}>{head.description}</td>
                  <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 700 }}>{formatINR(head.defaultAmount)}</td>
                  <td style={{ padding: "10px 12px" }}><StatusBadge tone="success">Active</StatusBadge></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: "#f8fafc", fontWeight: 800, color: "#17365d" }}>
                <td colSpan={4} style={{ padding: "10px 12px", borderTop: "1px solid #cbd5e1" }}>Total Fee Structure</td>
                <td style={{ padding: "10px 12px", textAlign: "right", borderTop: "1px solid #cbd5e1" }}>{formatINR(totals.totalFees)}</td>
                <td style={{ padding: "10px 12px", borderTop: "1px solid #cbd5e1" }} />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Installment Table OR Full Payment Card */}
      {feeState.paymentType === "Full Payment" ? (
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, color: "#17365d" }}>Full Payment Schedule</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              {totals.balanceFees === 0
                ? "Your full annual school fee has been paid."
                : `Remaining balance: ${formatINR(totals.balanceFees)}${totals.lateFeeApplies ? ` + Late Fees ${formatINR(totals.lateFeeAmount)}` : ""}`}
            </p>
          </div>
          {totals.balanceFees > 0 ? (
            <Button variant="primary" icon={<CreditCard size={15} />} onClick={() => onNavigateTab?.("fees-pay")}>
              Pay Fees ({formatINR(totals.balanceFees + totals.lateFeeAmount)})
            </Button>
          ) : (
            <StatusBadge tone="success">Fully Paid</StatusBadge>
          )}
        </section>
      ) : (
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <CalendarClock size={18} color="#1d4ed8" />
              <h2 style={{ margin: 0, fontSize: 16.5, color: "#17365d" }}>{feeState.frequency} Installment Schedule</h2>
            </div>
            <span style={{ fontSize: 12, color: "#64748b" }}>Unpaid installments must be paid oldest first</span>
          </div>
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 720, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                  {["Installment No.", "Due Date", "Amount", "Status", "Action"].map((h) => (
                    <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", textAlign: h === "Amount" ? "right" : h === "Action" ? "right" : "left" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {feeState.installments.map((inst) => {
                  const isOldestUnpaid = totals.oldestUnpaid?.id === inst.id;
                  const isPaid = inst.status === "PAID";
                  return (
                    <tr key={inst.id} style={{ borderBottom: "1px solid #f1f5f9", background: isOldestUnpaid ? "#eff6ff" : "#fff" }}>
                      <td style={{ padding: "10px 12px" }}>
                        <strong style={{ color: "#17365d" }}>#{inst.number} · {inst.label}</strong>
                      </td>
                      <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{formatFeeDate(inst.dueDate)}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 700 }}>{formatINR(inst.amount)}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <StatusBadge tone={statusTone(inst.status)}>{FEE_STATUS_LABELS[inst.status] || inst.status}</StatusBadge>
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                        {isPaid ? (
                          <span style={{ fontSize: 12, color: "#15803d", fontWeight: 650 }}>
                            Paid ({inst.receiptNumber})
                          </span>
                        ) : isOldestUnpaid ? (
                          <Button size="sm" variant="primary" icon={<CreditCard size={13} />} onClick={() => onNavigateTab?.("fees-pay")}>
                            Pay Fees
                          </Button>
                        ) : (
                          <span style={{ fontSize: 12, color: "#64748b" }}>Pay previous first</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Demo data only:</strong> Fee amounts and schedules are stored in frontend demo state. Use the switcher above to preview Quarterly, Monthly, and Full Payment layouts.
        </span>
      </div>
    </div>
  );
}
