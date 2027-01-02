import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  IndianRupee,
  Info,
  Printer,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button, Input } from "../../ui/index.js";
import { openStudentPrintReport } from "../../../utils/studentPrintUtil.js";
import {
  FINE_RATE_PER_DAY,
  formatPhase3Date,
  getLibraryFineRecords,
  getLibraryFineSummary,
  resolvePhase3Student,
} from "../../../data/studentPhase3DemoStore.js";

const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount || 0));

export default function ParentFineDetailsSection({ selectedApp = null, studentSession = null }) {
  const student = useMemo(
    () => resolvePhase3Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [filter, setFilter] = useState("ALL"); // ALL | Paid | Pending
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);

  const fineRecords = useMemo(() => getLibraryFineRecords(), []);
  const summary = useMemo(() => getLibraryFineSummary(), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fineRecords.filter((r) => {
      if (filter !== "ALL" && r.fineStatus !== filter) return false;
      if (q && !`${r.bookTitle} ${r.bookCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [fineRecords, filter, search]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Library / <strong style={{ color: "#17365d" }}>Fine Details</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Fine Details</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>Review overdue library fines and payment status.</p>
          </div>
          <Button
            variant="secondary"
            icon={<Printer size={14} />}
            onClick={() => openStudentPrintReport({
              title: "Library Fine Summary",
              subtitle: `Filter: ${filter}`,
              student,
              details: [
                ["Total Fine", formatINR(summary.totalFine)],
                ["Paid Fine", formatINR(summary.paidFine)],
                ["Pending Fine", formatINR(summary.pendingFine)],
                ["Demo Rate", `₹${FINE_RATE_PER_DAY} / overdue day`],
              ],
              columns: ["Book Title", "Book Code", "Issue Date", "Due Date", "Return Date", "Fine Amount", "Status"],
              rows: filtered.map((r) => [
                r.bookTitle,
                r.bookCode,
                formatPhase3Date(r.issueDate),
                formatPhase3Date(r.dueDate),
                r.returnDate ? formatPhase3Date(r.returnDate) : "Not returned",
                formatINR(r.fineAmount),
                r.fineStatus,
              ]),
              footerRow: ["Total", "", "", "", "", formatINR(filtered.reduce((s, r) => s + r.fineAmount, 0)), ""],
            })}
          >
            Print Summary
          </Button>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Demo fine records only:</strong> Sample rate is ₹{FINE_RATE_PER_DAY} per overdue day. Online payments and financial edits are disabled in this frontend demo.
        </span>
      </div>

      {/* 3 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Fine", value: formatINR(summary.totalFine), color: "#17365d", bg: "#f1f5f9", Icon: IndianRupee },
          { key: "Paid", label: "Paid Fine", value: formatINR(summary.paidFine), color: "#15803d", bg: "#f0fdf4", Icon: CheckCircle2 },
          { key: "Pending", label: "Pending Fine", value: formatINR(summary.pendingFine), color: "#dc2626", bg: "#fef2f2", Icon: AlertTriangle },
        ].map(({ key, label, value, color, bg, Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => setFilter(key)}
            style={{ background: "#fff", border: `1px solid ${filter === key ? color : "var(--border)"}`, borderRadius: 12, padding: "16px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}
          >
            <div>
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>{label}</div>
              <div style={{ fontSize: 24, fontWeight: 750, color }}>{value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 11, background: bg, color, display: "grid", placeItems: "center" }}>
              <Icon size={20} />
            </div>
          </button>
        ))}
      </div>

      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["ALL", "Paid", "Pending"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                style={{ padding: "6px 13px", borderRadius: 8, border: "1px solid #cbd5e1", background: filter === k ? "#2563eb" : "#fff", color: filter === k ? "#fff" : "#334155", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
              >
                {k === "ALL" ? "All" : k}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flex: 1, maxWidth: 340 }}>
            <div style={{ position: "relative", flex: 1 }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search book title or code..." style={{ paddingLeft: 32 }} />
            </div>
            {(search || filter !== "ALL") && (
              <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setFilter("ALL"); }}>Reset</Button>
            )}
          </div>
        </div>

        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 800, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {["Book Title", "Book Code", "Issue Date", "Due Date", "Return Date", "Fine Amount", "Payment Status", "Action"].map((h) => (
                  <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const paid = r.fineStatus === "Paid";
                return (
                  <tr key={r.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "11px 12px", fontWeight: 700, color: "#17365d" }}>{r.bookTitle}</td>
                    <td style={{ padding: "11px 12px", color: "#1d4ed8", fontWeight: 650, whiteSpace: "nowrap" }}>{r.bookCode}</td>
                    <td style={{ padding: "11px 12px", color: "#475569", whiteSpace: "nowrap" }}>{formatPhase3Date(r.issueDate)}</td>
                    <td style={{ padding: "11px 12px", color: "#475569", whiteSpace: "nowrap" }}>{formatPhase3Date(r.dueDate)}</td>
                    <td style={{ padding: "11px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{r.returnDate ? formatPhase3Date(r.returnDate) : "Not returned"}</td>
                    <td style={{ padding: "11px 12px", fontWeight: 750, color: "#17365d", whiteSpace: "nowrap" }}>{formatINR(r.fineAmount)}</td>
                    <td style={{ padding: "11px 12px" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: paid ? "#f0fdf4" : "#fef2f2", border: `1px solid ${paid ? "#bbf7d0" : "#fecaca"}`, color: paid ? "#15803d" : "#dc2626", whiteSpace: "nowrap" }}>
                        {r.fineStatus}
                      </span>
                    </td>
                    <td style={{ padding: "11px 12px" }}>
                      <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setDetail(r)}>View</Button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={8} style={{ padding: 30, textAlign: "center", color: "#64748b" }}>No fine records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDetail(null)}
          style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 480px)", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 12, color: "#1d4ed8", fontWeight: 700 }}>{detail.bookCode}</div>
                <h2 style={{ margin: "2px 0 0", fontSize: 18, color: "#17365d" }}>Fine Details</h2>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              {[
                ["Book Title", detail.bookTitle],
                ["Issue Date", formatPhase3Date(detail.issueDate)],
                ["Due Date", formatPhase3Date(detail.dueDate)],
                ["Return Date", detail.returnDate ? formatPhase3Date(detail.returnDate) : "Not returned yet"],
                ["Overdue Days", `${detail.overdueDays} day${detail.overdueDays === 1 ? "" : "s"}`],
                ["Demo Rate", `₹${FINE_RATE_PER_DAY} / day`],
                ["Fine Amount", formatINR(detail.fineAmount)],
                ["Payment Status", detail.fineStatus],
              ].map(([label, val]) => (
                <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "9px 11px" }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#17365d" }}>{val}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <Button variant="primary" onClick={() => setDetail(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
