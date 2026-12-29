import React, { useMemo, useState } from "react";
import { Eye, ExternalLink, Search, Wallet } from "lucide-react";
import { Button, DataTable, FormField, Input, Select, SideDrawer, StatusBadge, ToastNotification } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

const labelForStatus = (status) => ({ PAID: "Paid", PARTIALLY_PAID: "Partially Paid", UNPAID: "Unpaid", PENDING: "Payment Pending" }[status] || status);
const statusTone = (status) => status === "PAID" ? "paid" : ["PARTIALLY_PAID", "PENDING"].includes(status) ? "pending" : "neutral";

export default function StudentFeeCollectionPage({ years = [], classes: sourceClasses = [], activeYearId = "" }) {
  const [academicYearId, setAcademicYearId] = useState(activeYearId);
  const [classId, setClassId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [admissionNo, setAdmissionNo] = useState("");
  const [rows, setRows] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailMode, setDetailMode] = useState("view");
  const [paymentMode, setPaymentMode] = useState("CASH");
  const [installmentCount, setInstallmentCount] = useState("1");
  const [paymentForm, setPaymentForm] = useState({ receiptDate: new Date().toISOString().slice(0, 10), remarks: "", chequeNumber: "", chequeDate: "", ddNumber: "", ddDate: "", bankName: "", transactionDate: new Date().toISOString().slice(0, 10), demoReference: "" });
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const classes = useMemo(() => sourceClasses.filter((item) => !item.isArchived && (!academicYearId || !item.academicYearId || item.academicYearId === academicYearId)), [sourceClasses, academicYearId]);

  async function searchStudents(event) {
    event?.preventDefault();
    setError("");
    const name = studentName.trim();
    const admission = admissionNo.trim();
    if ((!academicYearId || !classId) && !name && !admission) {
      setError("Select an Academic Year and Class, or search by Student Name or Admission Number.");
      return;
    }
    setLoading(true);
    setHasSearched(true);
    try {
      const params = new URLSearchParams();
      if (academicYearId) params.set("academicYearId", academicYearId);
      if (classId) params.set("classId", classId);
      if (name) params.set("studentName", name);
      if (admission) params.set("admissionNo", admission);
      setRows(await request(`/api/student-fee-collections?${params.toString()}`));
    } catch (requestError) {
      setRows([]);
      setError(requestError.message);
    } finally { setLoading(false); }
  }

  async function viewStudent(row) {
    setError("");
    setDetailMode("view");
    setDetailLoading(true);
    try { setDetail(await request(`/api/student-fee-collections/${encodeURIComponent(row.id)}`)); }
    catch (requestError) { setError(requestError.message); }
    finally { setDetailLoading(false); }
  }

  async function startPayment(row) {
    window.open(`/fee-payment/${encodeURIComponent(row.id)}`, "_blank", "noopener,noreferrer");
  }

  async function refreshDetail() {
    if (!detail?.id) return;
    const fresh = await request(`/api/student-fee-collections/${encodeURIComponent(detail.id)}`);
    setDetail(fresh);
    await searchStudents();
  }

  async function submitPayment(event) {
    event.preventDefault();
    if (!detail) return;
    setPaymentSaving(true);
    setError("");
    try {
      const modeFields = paymentMode === "CASH"
        ? { receiptDate: paymentForm.receiptDate, remarks: paymentForm.remarks }
        : paymentMode === "CHEQUE"
        ? { chequeNumber: paymentForm.chequeNumber, chequeDate: paymentForm.chequeDate, bankName: paymentForm.bankName, remarks: paymentForm.remarks }
        : paymentMode === "DD"
        ? { ddNumber: paymentForm.ddNumber, ddDate: paymentForm.ddDate, bankName: paymentForm.bankName, remarks: paymentForm.remarks }
        : { transactionDate: paymentForm.transactionDate, demoReference: paymentForm.demoReference };
      const response = await request(`/api/student-fee-collections/${encodeURIComponent(detail.id)}/receipts`, {
        method: "POST",
        body: JSON.stringify({
          ...modeFields,
          paymentMode,
          ...(detail.paymentType === "Full Payment" ? {} : { installmentCount: Number(installmentCount) }),
          requestKey: globalThis.crypto?.randomUUID?.() || `fee-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        }),
      });
      setToastTone(response.status === "PENDING" ? "warning" : "success");
      setToast(`${response.status === "PENDING" ? "Payment pending" : "Payment saved"} · Receipt ${response.receiptNumber} · ${money(response.amount)}.`);
      await refreshDetail();
    } catch (requestError) { setError(requestError.message); }
    finally { setPaymentSaving(false); }
  }

  async function resolvePending(receiptId, decision) {
    setPaymentSaving(true);
    setError("");
    try {
      const response = await request(`/api/student-fee-collections/receipts/${encodeURIComponent(receiptId)}/resolve`, { method: "POST", body: JSON.stringify({ decision }) });
      setToastTone(decision === "CLEARED" ? "success" : "warning");
      setToast(`Receipt ${response.receiptNumber} marked ${decision === "CLEARED" ? "cleared" : "failed"}.`);
      await refreshDetail();
    } catch (requestError) { setError(requestError.message); }
    finally { setPaymentSaving(false); }
  }

  const availableInstallments = detail?.installments?.filter((item) => item.balance > 0 && item.pendingAmount === 0) || [];
  const payableAmount = detail?.paymentType === "Full Payment"
    ? Number(detail?.collectibleBalance || 0)
    : availableInstallments.slice(0, Number(installmentCount) || 0).reduce((sum, item) => sum + Number(item.balance), 0);
  const lateFeeQuote = Number(detail?.lateFeeQuote || 0);
  const totalPayable = payableAmount + lateFeeQuote;

  const columns = [
    { key: "admissionNo", label: "Admission Number", render: (row) => <strong>{row.admissionNo}</strong> },
    { key: "studentName", label: "Student Name", render: (row) => <strong>{row.studentName}</strong> },
    { key: "className", label: "Class" },
    { key: "academicYear", label: "Academic Year" },
    { key: "paymentType", label: "Payment Type" },
    { key: "totalAmount", label: "Total Fee", align: "right", render: (row) => money(row.totalAmount) },
    { key: "paidAmount", label: "Paid Amount", align: "right", render: (row) => money(row.paidAmount) },
    ...(rows.some((row) => Number(row.lateFeePaid || 0) > 0) ? [{ key: "lateFeePaid", label: "LATE FEES", align: "right", render: (row) => money(row.lateFeePaid) }] : []),
    { key: "balance", label: "Balance", align: "right", render: (row) => <strong>{money(row.balance)}</strong> },
    { key: "actions", label: "Action", align: "right", render: (row) => <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}><Button size="sm" variant="ghost" icon={<Eye size={14} />} onClick={() => viewStudent(row)}>View</Button>{row.balance > 0 && <Button size="sm" variant="soft" icon={<ExternalLink size={14} />} title={row.pendingAmount > 0 ? "Open the payment screen to resolve the pending cheque or DD." : undefined} onClick={() => startPayment(row)}>Pay</Button>}</div> },
  ];

  const detailColumns = [
    { key: "name", label: "Fee Head", render: (row) => <><strong>{row.name}</strong>{row.code && <small style={{ display: "block", color: "var(--text-muted)" }}>{row.code}</small>}</> },
    { key: "amount", label: "Assigned Amount", align: "right", render: (row) => money(row.amount) },
  ];
  const installmentColumns = [
    { key: "installmentNumber", label: "Installment" },
    { key: "dueAt", label: "Due Date", render: (row) => new Date(`${String(row.dueAt).slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN") },
    { key: "amount", label: "Amount", align: "right", render: (row) => money(row.amount) },
    { key: "paidAmount", label: "Paid", align: "right", render: (row) => money(row.paidAmount) },
    { key: "balance", label: "Balance", align: "right", render: (row) => money(row.balance) },
    { key: "status", label: "Status", render: (row) => <StatusBadge tone={statusTone(row.status)}>{labelForStatus(row.status)}</StatusBadge> },
  ];

  return <>
    <div className="page-heading" style={{ marginBottom: 20 }}>
      <div><h1>Student Fee Collection</h1><p>Find approved students, review assigned fees, and check outstanding balances.</p></div>
    </div>

    <form className="ps-card" onSubmit={searchStudents} style={{ padding: 18, marginBottom: 16 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, alignItems: "end" }}>
        <FormField label="Academic Year" required>
          <Select value={academicYearId} onChange={(event) => { setAcademicYearId(event.target.value); setClassId(""); }}>
            <option value="">Select Academic Year</option>{years.filter((year) => !year.isArchived).map((year) => <option value={year.id} key={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}
          </Select>
        </FormField>
        <FormField label="Class" required>
          <Select value={classId} disabled={!academicYearId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">Select Class</option>{classes.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
          </Select>
        </FormField>
        <FormField label="Student Name"><Input value={studentName} onChange={(event) => setStudentName(event.target.value)} placeholder="Search student name" /></FormField>
        <FormField label="Admission Number"><Input value={admissionNo} onChange={(event) => setAdmissionNo(event.target.value)} placeholder="Search admission number" /></FormField>
        <div style={{ display: "flex", gap: 8 }}><Button type="submit" variant="primary" icon={<Search size={15} />} loading={loading}>Search</Button><Button type="button" variant="secondary" onClick={() => { setAcademicYearId(""); setClassId(""); setStudentName(""); setAdmissionNo(""); setRows([]); setHasSearched(false); setError(""); }}>Reset</Button></div>
      </div>
      {error && <div role="alert" style={{ marginTop: 12, color: "#9f2d26", fontSize: 13 }}>{error}</div>}
    </form>

    {hasSearched && <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ padding: "16px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><h2 style={{ margin: 0, fontSize: 17 }}>Students with Fee Assignments</h2><p style={{ margin: "4px 0 0", color: "var(--text-muted)", fontSize: 13 }}>{rows.length} matching student{rows.length === 1 ? "" : "s"}</p></div></div>
      <DataTable columns={columns} rows={rows} loading={loading} emptyTitle="No fee assignments found" emptyDescription="Try another Academic Year, Class, Student Name, or Admission Number." />
    </section>}

    {!hasSearched && <section className="ps-card" style={{ padding: 24, color: "var(--text-muted)" }}>Choose an Academic Year and Class, or enter a Student Name or Admission Number, then select Search. Student records are loaded only after you search.</section>}

    <SideDrawer open={Boolean(detail) || detailLoading} title={detailMode === "pay" ? "Collect Student Fee" : "Student Fee Details"} subtitle={detail ? `${detail.student.name} · ${detail.admissionNo}` : "Loading student fee details…"} onClose={() => !detailLoading && !paymentSaving && setDetail(null)}>
      {detail && <div style={{ display: "grid", gap: 18 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10 }}>
          {[ ["Student", detail.student.name], ["Admission Number", detail.admissionNo], ["Academic Year", detail.academicYear], ["Class", detail.className], ["Payment Type", detail.paymentType] ].map(([label, value]) => <div key={label} style={{ padding: 12, background: "#f8fafc", border: "1px solid var(--border)", borderRadius: 9 }}><small style={{ color: "var(--text-muted)" }}>{label}</small><strong style={{ display: "block", marginTop: 4 }}>{value}</strong></div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
          {[["Total Assigned Fee", detail.totalAmount], ["Paid Amount", detail.paidAmount], ["Outstanding Balance", detail.balance]].map(([label, amount]) => <div key={label} style={{ padding: 13, border: "1px solid var(--border)", borderRadius: 9 }}><small style={{ color: "var(--text-muted)" }}>{label}</small><strong style={{ display: "block", marginTop: 5, fontSize: 17 }}>{money(amount)}</strong></div>)}
        </div>
        {Number(detail.lateFeePaid || 0) > 0 && <div style={{ padding: 12, border: "1px solid var(--border)", borderRadius: 9 }}><strong>LATE FEES paid: {money(detail.lateFeePaid)}</strong></div>}
        <div><h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Fee Head Breakdown</h3><DataTable columns={detailColumns} rows={detail.feeBreakdown || []} emptyTitle="No fee breakdown" /></div>
        {detail.installments?.length > 0 && <div><h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Installment Schedule</h3><DataTable columns={installmentColumns} rows={detail.installments} /></div>}
        {detail.receipts?.length > 0 && <div><h3 style={{ margin: "0 0 8px", fontSize: 15 }}>Fee Receipts</h3><div style={{ display: "grid", gap: 8 }}>{detail.receipts.map((receipt) => <div key={receipt.id} style={{ padding: 11, border: "1px solid var(--border)", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}><div><strong>{receipt.receiptNumber} · {money(receipt.amount)}</strong><small style={{ display: "block", marginTop: 3, color: "var(--text-muted)" }}>{receipt.paymentMode.replaceAll("_", " ")} · {new Date(receipt.createdAt).toLocaleString("en-IN")}</small></div><div style={{ display: "flex", alignItems: "center", gap: 8 }}><StatusBadge tone={statusTone(receipt.status)}>{labelForStatus(receipt.status)}</StatusBadge>{receipt.status === "SUCCESS" && <Button size="sm" variant="ghost" onClick={() => window.open(`/fee-receipts/${encodeURIComponent(receipt.id)}`, "_blank", "noopener,noreferrer")}>View / Print</Button>}</div></div>)}</div></div>}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}><span>Overall payment status</span><StatusBadge tone={statusTone(detail.paymentStatus)}>{labelForStatus(detail.paymentStatus)}</StatusBadge></div>
        {detailMode === "pay" && <section style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 15, display: "grid", gap: 14 }}>
          <div><h3 style={{ margin: "0 0 4px", fontSize: 16 }}>Record a Fee Payment</h3><p style={{ margin: 0, color: "var(--text-muted)", fontSize: 13 }}>The server calculates the amount from the outstanding fee balance.</p></div>
          {detail.pendingReceipts?.length > 0 ? <div style={{ display: "grid", gap: 10 }}>
            {error && <div role="alert" style={{ color: "#9f2d26", fontSize: 13 }}>{error}</div>}
            <p style={{ margin: 0, color: "#9a6700" }}>A cheque or DD is pending. Resolve it before recording another payment.</p>
            {detail.pendingReceipts.map((receipt) => <div key={receipt.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
              <strong>{receipt.receiptNumber} · {money(receipt.amount)}</strong><div style={{ marginTop: 4, color: "var(--text-muted)", fontSize: 12 }}>{receipt.paymentMode} · {new Date(receipt.createdAt).toLocaleString("en-IN")}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}><Button size="sm" variant="primary" disabled={paymentSaving} onClick={() => resolvePending(receipt.id, "CLEARED")}>Mark Cleared</Button><Button size="sm" variant="secondary" disabled={paymentSaving} onClick={() => resolvePending(receipt.id, "FAILED")}>Mark Failed</Button></div>
            </div>)}
          </div> : detail.collectibleBalance <= 0 ? <p style={{ margin: 0, color: "var(--text-muted)" }}>There is no amount available to collect.</p> : <form onSubmit={submitPayment} style={{ display: "grid", gap: 12 }}>
            {detail.paymentType !== "Full Payment" && <FormField label="Installments to pay" required hint="Installments are applied oldest first."><Select value={installmentCount} onChange={(event) => setInstallmentCount(event.target.value)}>{availableInstallments.map((item, index) => <option key={item.id} value={String(index + 1)}>{index + 1} installment{index ? "s" : ""} · through installment {item.installmentNumber}</option>)}</Select></FormField>}
            <div style={{ padding: 12, borderRadius: 8, background: "#f0f6ff", display: "grid", gap: 8 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><span>{detail.paymentType === "Full Payment" ? "Fee Amount" : "Installment Fee Amount"}</span><strong>{money(payableAmount)}</strong></div>{lateFeeQuote > 0 && <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><span>LATE FEES</span><strong>{money(lateFeeQuote)}</strong></div>}<div style={{ display: "flex", justifyContent: "space-between", gap: 10, borderTop: "1px solid #cbd5e1", paddingTop: 8 }}><strong>Total Payable</strong><strong>{money(totalPayable)}</strong></div></div>
            <FormField label="Payment Mode" required><Select value={paymentMode} onChange={(event) => setPaymentMode(event.target.value)}><option value="CASH">Cash</option><option value="CHEQUE">Cheque</option><option value="DD">DD</option><option value="ONLINE_QR_DEMO">Online QR (Demo)</option></Select></FormField>
            {paymentMode === "CASH" && <><FormField label="Receipt Date" required><Input type="date" required value={paymentForm.receiptDate} onChange={(event) => setPaymentForm((current) => ({ ...current, receiptDate: event.target.value }))} /></FormField><FormField label="Remarks"><Input value={paymentForm.remarks} onChange={(event) => setPaymentForm((current) => ({ ...current, remarks: event.target.value }))} /></FormField></>}
            {paymentMode === "CHEQUE" && <><FormField label="Cheque Number" required><Input required value={paymentForm.chequeNumber} onChange={(event) => setPaymentForm((current) => ({ ...current, chequeNumber: event.target.value }))} /></FormField><FormField label="Cheque Date" required><Input type="date" required value={paymentForm.chequeDate} onChange={(event) => setPaymentForm((current) => ({ ...current, chequeDate: event.target.value }))} /></FormField><FormField label="Bank Name" required><Input required value={paymentForm.bankName} onChange={(event) => setPaymentForm((current) => ({ ...current, bankName: event.target.value }))} /></FormField><FormField label="Remarks"><Input value={paymentForm.remarks} onChange={(event) => setPaymentForm((current) => ({ ...current, remarks: event.target.value }))} /></FormField></>}
            {paymentMode === "DD" && <><FormField label="DD Number" required><Input required value={paymentForm.ddNumber} onChange={(event) => setPaymentForm((current) => ({ ...current, ddNumber: event.target.value }))} /></FormField><FormField label="DD Date" required><Input type="date" required value={paymentForm.ddDate} onChange={(event) => setPaymentForm((current) => ({ ...current, ddDate: event.target.value }))} /></FormField><FormField label="Bank Name" required><Input required value={paymentForm.bankName} onChange={(event) => setPaymentForm((current) => ({ ...current, bankName: event.target.value }))} /></FormField><FormField label="Remarks"><Input value={paymentForm.remarks} onChange={(event) => setPaymentForm((current) => ({ ...current, remarks: event.target.value }))} /></FormField></>}
            {paymentMode === "ONLINE_QR_DEMO" && <><div style={{ display: "flex", justifyContent: "center", padding: 14, border: "1px dashed var(--border)", borderRadius: 10 }}><div style={{ width: 108, height: 108, display: "grid", gridTemplateColumns: "repeat(9, 1fr)", gap: 2, padding: 7, background: "white", border: "1px solid #cbd5e1" }} aria-label="Illustrative demo QR code">{Array.from({ length: 81 }, (_, index) => <span key={index} style={{ background: ((index * 13 + (index % 9) * 7) % 11) < 5 ? "#0f172a" : "#fff" }} />)}</div></div><strong style={{ textAlign: "center" }}>DEMO PAYMENT - NOT A REAL BANK TRANSACTION</strong><div style={{ textAlign: "center", color: "var(--text-muted)" }}>Demo QR amount: {money(totalPayable)}</div><FormField label="Transaction Date" required><Input type="date" required value={paymentForm.transactionDate} onChange={(event) => setPaymentForm((current) => ({ ...current, transactionDate: event.target.value }))} /></FormField><FormField label="Demo Reference" required><Input required value={paymentForm.demoReference} onChange={(event) => setPaymentForm((current) => ({ ...current, demoReference: event.target.value }))} /></FormField></>}
            {error && <div role="alert" style={{ color: "#9f2d26", fontSize: 13 }}>{error}</div>}
            <Button type="submit" variant="primary" loading={paymentSaving} disabled={payableAmount <= 0}>{paymentMode === "ONLINE_QR_DEMO" ? "Confirm demo payment" : "Confirm Payment"}</Button>
          </form>}
        </section>}
      </div>}
    </SideDrawer>

    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
  </>;
}
