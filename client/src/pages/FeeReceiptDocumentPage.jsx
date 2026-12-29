import React, { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { useParams, useSearchParams } from "react-router-dom";
import { Button, StatusBadge } from "../components/ui/index.js";
import { money, request } from "../utils/api.js";

export default function FeeReceiptDocumentPage() {
  const { receiptId = "" } = useParams();
  const [search] = useSearchParams();
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    request(`/api/fee-receipts/${encodeURIComponent(receiptId)}`).then((row) => { if (active) setReceipt(row); }).catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [receiptId]);
  useEffect(() => {
    if (receipt && search.get("print") === "1") window.setTimeout(() => window.print(), 250);
  }, [receipt, search]);
  if (error) return <main style={{ maxWidth: 900, margin: "40px auto", padding: 20 }}><h1>Fee Receipt</h1><p role="alert" style={{ color: "#9f2d26" }}>{error}</p></main>;
  if (!receipt) return <main style={{ maxWidth: 900, margin: "40px auto", padding: 20 }}>Loading fee receipt…</main>;
  const displayDate = receipt.receiptDate ? new Date(`${receipt.receiptDate}T00:00:00`).toLocaleDateString("en-IN") : new Date(receipt.createdAt).toLocaleDateString("en-IN");
  return <main className="fee-receipt-screen" style={{ maxWidth: 900, margin: "30px auto", padding: "0 18px 35px" }}>
    <style>{`@media print { @page { size: A4; margin: 16mm; } body { background: #fff !important; } .fee-receipt-screen { max-width: none !important; margin: 0 !important; padding: 0 !important; } .receipt-toolbar { display: none !important; } .fee-receipt-paper { box-shadow: none !important; border: 1px solid #cbd5e1 !important; } }`}</style>
    <header className="receipt-toolbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}><strong>Saved Fee Receipt</strong><div style={{ display: "flex", gap: 8 }}><Button icon={<Printer size={15} />} onClick={() => window.print()}>Print</Button><a className="ps-btn ps-btn-primary ps-btn-md" href={`/api/fee-receipts/${encodeURIComponent(receipt.id)}/pdf`} download={`${receipt.receiptNumber}.pdf`}><Download size={15} />Download PDF</a></div></header>
    <article className="fee-receipt-paper" style={{ background: "#fff", border: "1px solid #cbd5e1", borderRadius: 12, padding: "34px 38px", boxShadow: "0 12px 32px rgba(15,23,42,.08)", color: "#172b4d" }}>
      <header style={{ display: "flex", alignItems: "center", gap: 15, borderBottom: "2px solid #1e4d8c", paddingBottom: 18 }}>
        {receipt.school.logoPath && <img src={receipt.school.logoPath} alt="School logo" style={{ width: 62, height: 62, objectFit: "contain" }} />}
        <div style={{ flex: 1 }}><h1 style={{ margin: 0, fontSize: 24 }}>{receipt.school.name || "School"}</h1><div style={{ color: "#64748b", marginTop: 5 }}>{receipt.school.address || "School address not configured"}</div><div style={{ color: "#64748b", marginTop: 3 }}>{receipt.school.contact || "School contact details not configured"}</div></div>
        <div style={{ textAlign: "right" }}><h2 style={{ margin: 0, fontSize: 19, letterSpacing: ".04em" }}>FEE RECEIPT</h2><div style={{ marginTop: 7 }}><StatusBadge tone={receipt.status === "SUCCESS" ? "paid" : receipt.status === "PENDING" ? "pending" : "rejected"}>{receipt.statusLabel}</StatusBadge></div></div>
      </header>
      {receipt.isDemo && <div style={{ marginTop: 17, padding: 11, textAlign: "center", fontWeight: 800, color: "#9a3412", background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 8 }}>DEMO PAYMENT – NOT A REAL BANK TRANSACTION</div>}
      {receipt.status !== "SUCCESS" && <div style={{ marginTop: 15, padding: 11, textAlign: "center", color: "#9a6700", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8 }}>This receipt records a {receipt.statusLabel.toLowerCase()} payment and is not proof of cleared funds.</div>}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "11px 28px", padding: "22px 0", borderBottom: "1px solid #dbe3ee" }}>
        {[ ["Receipt Number", receipt.receiptNumber], ["Payment Date", displayDate], ["Student Name", receipt.studentName], ["Admission Number", receipt.admissionNo], ["Academic Year", receipt.academicYear], ["Class", receipt.className], ["Payment Mode", receipt.paymentModeLabel], [receipt.referenceLabel, receipt.referenceValue || "—"] ].map(([label, value]) => <div key={label}><small style={{ display: "block", color: "#64748b", fontSize: 12 }}>{label}</small><strong style={{ display: "block", marginTop: 4 }}>{value}</strong></div>)}
      </section>
      <section style={{ padding: "20px 0" }}><h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Fee Head Breakdown</h3><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th style={{ textAlign: "left", background: "#f1f5f9", padding: 11 }}>Fee Head</th><th style={{ textAlign: "right", background: "#f1f5f9", padding: 11 }}>Amount</th></tr></thead><tbody>{receipt.details.map((detail) => <tr key={detail.id}><td style={{ padding: 11, borderBottom: "1px solid #e2e8f0" }}>{detail.feeHeadName}</td><td style={{ padding: 11, textAlign: "right", borderBottom: "1px solid #e2e8f0" }}>{money(detail.amount)}</td></tr>)}</tbody><tfoot><tr><th style={{ textAlign: "left", padding: 12 }}>Total Amount Paid</th><th style={{ textAlign: "right", padding: 12, fontSize: 19 }}>{money(receipt.amount)}</th></tr></tfoot></table></section>
      <div style={{ padding: 14, background: "#f8fafc", borderRadius: 8 }}><small style={{ color: "#64748b" }}>Amount in words</small><strong style={{ display: "block", marginTop: 5 }}>{receipt.amountInWords}</strong></div>
      <div style={{ marginTop: 18 }}><small style={{ color: "#64748b" }}>Remarks</small><div style={{ marginTop: 4 }}>{receipt.remarks || "—"}</div></div>
      <footer style={{ marginTop: 36, paddingTop: 16, borderTop: "1px solid #dbe3ee", display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 12 }}><span>Saved {new Date(receipt.createdAt).toLocaleString("en-IN")}</span><span>{receipt.status === "SUCCESS" ? "Payment recorded" : "Status may change after clearance"}</span></footer>
    </article>
  </main>;
}
