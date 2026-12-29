import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Button, DataTable, FormField, Input, Select, StatusBadge } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

const statusLabel = (status) => ({ PAID: "Paid", PARTIALLY_PAID: "Partially Paid", UNPAID: "Unpaid", PENDING: "Payment Pending" }[status] || status);
const statusTone = (status) => status === "PAID" ? "paid" : ["PARTIALLY_PAID", "PENDING"].includes(status) ? "pending" : "neutral";
const today = () => new Date().toISOString().slice(0, 10);

export default function StudentFeePaymentPage() {
  const { assignmentId = "" } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [paymentMode, setPaymentMode] = useState("CASH");
  const [installmentCount, setInstallmentCount] = useState("1");
  const [form, setForm] = useState({ receiptDate: today(), remarks: "", chequeNumber: "", chequeDate: "", ddNumber: "", ddDate: "", bankName: "", transactionDate: today(), demoReference: "" });

  async function load() {
    setLoading(true);
    setError("");
    try { setDetail(await request(`/api/student-fee-collections/${encodeURIComponent(assignmentId)}`)); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [assignmentId]);

  const openInstallments = detail?.installments?.filter((item) => item.balance > 0 && item.pendingAmount === 0) || [];
  const payableAmount = useMemo(() => detail?.paymentType === "Full Payment"
    ? Number(detail?.collectibleBalance || 0)
    : openInstallments.slice(0, Number(installmentCount) || 0).reduce((sum, item) => sum + Number(item.balance), 0), [detail, installmentCount]);
  const lateFeeAmount = Number(detail?.lateFeeQuote || 0);
  const totalPayable = payableAmount + lateFeeAmount;
  const installmentColumns = [
    { key: "installmentNumber", label: "Installment" },
    { key: "dueAt", label: "Due Date", render: (row) => new Date(`${String(row.dueAt).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN") },
    { key: "amount", label: "Amount", align: "right", render: (row) => money(row.amount) },
    { key: "paidAmount", label: "Paid", align: "right", render: (row) => money(row.paidAmount) },
    { key: "balance", label: "Balance", align: "right", render: (row) => money(row.balance) },
    { key: "status", label: "Status", render: (row) => <StatusBadge tone={statusTone(row.status)}>{statusLabel(row.status)}</StatusBadge> },
  ];

  async function submit(event) {
    event.preventDefault();
    if (saving || !detail) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const modeFields = paymentMode === "CASH"
        ? { receiptDate: form.receiptDate, remarks: form.remarks }
        : paymentMode === "CHEQUE"
        ? { chequeNumber: form.chequeNumber, chequeDate: form.chequeDate, bankName: form.bankName, remarks: form.remarks }
        : paymentMode === "DD"
        ? { ddNumber: form.ddNumber, ddDate: form.ddDate, bankName: form.bankName, remarks: form.remarks }
        : { transactionDate: form.transactionDate, demoReference: form.demoReference };
      const saved = await request(`/api/student-fee-collections/${encodeURIComponent(detail.id)}/receipts`, {
        method: "POST",
        body: JSON.stringify({ ...modeFields, paymentMode, ...(detail.paymentType === "Full Payment" ? {} : { installmentCount: Number(installmentCount) }), requestKey: globalThis.crypto?.randomUUID?.() || `fee-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }),
      });
      setNotice(`${saved.status === "PENDING" ? "Payment is pending" : "Payment saved"}. Receipt ${saved.receiptNumber}.`);
      const updated = await request(`/api/student-fee-collections/${encodeURIComponent(detail.id)}`);
      setDetail(updated);
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  async function resolve(receiptId, decision) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const receipt = await request(`/api/student-fee-collections/receipts/${encodeURIComponent(receiptId)}/resolve`, { method: "POST", body: JSON.stringify({ decision }) });
      setNotice(`Receipt ${receipt.receiptNumber} marked ${decision === "CLEARED" ? "cleared" : "failed"}.`);
      setDetail(await request(`/api/student-fee-collections/${encodeURIComponent(detail.id)}`));
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  if (loading) return <main style={{ maxWidth: 1020, margin: "40px auto", padding: 20 }}>Loading student fee details…</main>;
  if (error && !detail) return <main style={{ maxWidth: 900, margin: "40px auto", padding: 20 }}><h1>Student Fee Payment</h1><div role="alert" style={{ color: "#9f2d26" }}>{error}</div></main>;
  if (!detail) return null;

  return <main style={{ maxWidth: 1020, margin: "28px auto", padding: "0 18px 36px", color: "var(--text-primary)" }}>
    <header style={{ marginBottom: 18 }}><span style={{ color: "var(--text-muted)", fontSize: 13 }}>PowerStudent · Fee Management</span><h1 style={{ margin: "5px 0", fontSize: 27, color: "var(--heading)" }}>Student Fee Payment</h1><p style={{ margin: 0, color: "var(--text-muted)" }}>Payment details for this student only.</p></header>
    <section className="ps-card" style={{ padding: 18, display: "grid", gap: 17 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
        {[["Student Name", detail.student.name], ["Admission Number", detail.admissionNo], ["Academic Year", detail.academicYear], ["Class", detail.className], ["Payment Type", detail.paymentType], ["Total Fee", money(detail.totalAmount)], ["Paid Amount", money(detail.paidAmount)], ["Outstanding Balance", money(detail.balance)]].map(([label, value]) => <div key={label} style={{ padding: 12, border: "1px solid var(--border)", borderRadius: 9, background: "#fff" }}><small style={{ color: "var(--text-muted)" }}>{label}</small><strong style={{ display: "block", marginTop: 4 }}>{value}</strong></div>)}
      </div>
      {detail.installments?.length > 0 && <div><h2 style={{ fontSize: 17 }}>Installments</h2><DataTable columns={installmentColumns} rows={detail.installments} /></div>}
      <div><h2 style={{ fontSize: 17 }}>Receipts</h2>{detail.receipts?.length ? <div style={{ display: "grid", gap: 8 }}>{detail.receipts.map((receipt) => <div key={receipt.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: 11, border: "1px solid var(--border)", borderRadius: 8, flexWrap: "wrap" }}><span><strong>{receipt.receiptNumber}</strong> · {money(receipt.amount)} · {receipt.paymentMode.replaceAll("_", " ")}{Number(receipt.lateFeeAmount) > 0 && <small style={{ display: "block", color: "var(--text-muted)" }}>LATE FEES: {money(receipt.lateFeeAmount)}</small>}</span><div style={{ display: "flex", alignItems: "center", gap: 8 }}><StatusBadge tone={statusTone(receipt.status)}>{statusLabel(receipt.status)}</StatusBadge>{receipt.status === "SUCCESS" && <Button size="sm" onClick={() => window.open(`/fee-receipts/${encodeURIComponent(receipt.id)}`, "_blank", "noopener,noreferrer")}>View / Print Fee Receipt</Button>}</div></div>)}</div> : <p style={{ color: "var(--text-muted)" }}>No payments recorded.</p>}</div>
      {detail.pendingReceipts?.length > 0 ? <section style={{ padding: 14, border: "1px solid var(--border)", borderRadius: 9 }}><h2 style={{ fontSize: 16 }}>Pending Cheque / DD</h2><p>Pending amounts cannot be collected again. Resolve the payment below.</p>{detail.pendingReceipts.map((receipt) => <div key={receipt.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, borderTop: "1px solid var(--border)", paddingTop: 10, marginTop: 10, flexWrap: "wrap" }}><span>{receipt.receiptNumber} · {money(receipt.amount)}</span><div style={{ display: "flex", gap: 8 }}><Button disabled={saving} onClick={() => resolve(receipt.id, "CLEARED")}>Mark Cleared</Button><Button variant="secondary" disabled={saving} onClick={() => resolve(receipt.id, "FAILED")}>Mark Failed</Button></div></div>)}</section> : detail.collectibleBalance > 0 && <form onSubmit={submit} style={{ padding: 16, border: "1px solid var(--border)", borderRadius: 10, display: "grid", gap: 13 }}>
        <h2 style={{ fontSize: 18, margin: 0 }}>Collect Payment</h2>
        {detail.paymentType !== "Full Payment" && <FormField label="Installments to pay" required hint="Select one or more consecutive installments, oldest first."><Select value={installmentCount} onChange={(event) => setInstallmentCount(event.target.value)}>{openInstallments.map((row, index) => <option value={String(index + 1)} key={row.id}>{index + 1} installment{index ? "s" : ""} · through installment {row.installmentNumber}</option>)}</Select></FormField>}
        <div style={{ padding: 12, background: "#f0f6ff", borderRadius: 8, display: "grid", gap: 8 }}><div style={{ display: "flex", justifyContent: "space-between" }}><span>{detail.paymentType === "Full Payment" ? "Fee Amount" : "Installment Fee Amount"}</span><strong>{money(payableAmount)}</strong></div>{lateFeeAmount > 0 && <div style={{ display: "flex", justifyContent: "space-between" }}><span>LATE FEES</span><strong>{money(lateFeeAmount)}</strong></div>}<div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #cbd5e1", paddingTop: 8 }}><strong>Total Payable</strong><strong>{money(totalPayable)}</strong></div></div>
        <FormField label="Payment Mode" required><Select value={paymentMode} onChange={(event) => setPaymentMode(event.target.value)}><option value="CASH">Cash</option><option value="CHEQUE">Cheque</option><option value="DD">DD</option><option value="ONLINE_QR_DEMO">Online QR (Demo)</option></Select></FormField>
        {paymentMode === "CASH" && <><FormField label="Receipt Date" required><Input required type="date" value={form.receiptDate} onChange={(event) => setForm((prev) => ({ ...prev, receiptDate: event.target.value }))} /></FormField><FormField label="Remarks"><Input value={form.remarks} onChange={(event) => setForm((prev) => ({ ...prev, remarks: event.target.value }))} /></FormField></>}
        {paymentMode === "CHEQUE" && <><FormField label="Cheque Number" required><Input required value={form.chequeNumber} onChange={(event) => setForm((prev) => ({ ...prev, chequeNumber: event.target.value }))} /></FormField><FormField label="Cheque Date" required><Input required type="date" value={form.chequeDate} onChange={(event) => setForm((prev) => ({ ...prev, chequeDate: event.target.value }))} /></FormField><FormField label="Bank Name" required><Input required value={form.bankName} onChange={(event) => setForm((prev) => ({ ...prev, bankName: event.target.value }))} /></FormField><FormField label="Remarks"><Input value={form.remarks} onChange={(event) => setForm((prev) => ({ ...prev, remarks: event.target.value }))} /></FormField></>}
        {paymentMode === "DD" && <><FormField label="DD Number" required><Input required value={form.ddNumber} onChange={(event) => setForm((prev) => ({ ...prev, ddNumber: event.target.value }))} /></FormField><FormField label="DD Date" required><Input required type="date" value={form.ddDate} onChange={(event) => setForm((prev) => ({ ...prev, ddDate: event.target.value }))} /></FormField><FormField label="Bank Name" required><Input required value={form.bankName} onChange={(event) => setForm((prev) => ({ ...prev, bankName: event.target.value }))} /></FormField><FormField label="Remarks"><Input value={form.remarks} onChange={(event) => setForm((prev) => ({ ...prev, remarks: event.target.value }))} /></FormField></>}
        {paymentMode === "ONLINE_QR_DEMO" && <><div style={{ padding: 16, display: "grid", placeItems: "center", border: "1px dashed var(--border)", borderRadius: 9 }}><div style={{ width: 104, height: 104, display: "grid", gridTemplateColumns: "repeat(9,1fr)", gap: 2, padding: 6, border: "1px solid var(--border)" }}>{Array.from({ length: 81 }, (_, i) => <span key={i} style={{ background: ((i * 11 + i % 7) % 9) < 4 ? "#111827" : "white" }} />)}</div><strong style={{ marginTop: 10 }}>DEMO PAYMENT - NOT A REAL BANK TRANSACTION</strong><span>Demo QR amount: {money(payableAmount)}</span></div><FormField label="Transaction Date" required><Input required type="date" value={form.transactionDate} onChange={(event) => setForm((prev) => ({ ...prev, transactionDate: event.target.value }))} /></FormField><FormField label="Demo Reference" required><Input required value={form.demoReference} onChange={(event) => setForm((prev) => ({ ...prev, demoReference: event.target.value }))} /></FormField></>}
        {error && <div role="alert" style={{ color: "#9f2d26" }}>{error}</div>}{notice && <div role="status" style={{ color: "#166534" }}>{notice}</div>}
        <Button type="submit" variant="primary" loading={saving} disabled={payableAmount <= 0}>{paymentMode === "ONLINE_QR_DEMO" ? "Confirm demo payment" : "Confirm Payment"}</Button>
      </form>}
    </section>
  </main>;
}
