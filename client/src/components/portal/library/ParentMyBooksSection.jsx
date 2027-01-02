import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookCheck,
  BookMarked,
  BookOpen,
  Eye,
  Printer,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Pagination, Select } from "../../ui/index.js";
import { openStudentPrintReport } from "../../../utils/studentPrintUtil.js";
import {
  FINE_RATE_PER_DAY,
  MY_LIBRARY_RECORDS,
  formatPhase3Date,
  resolvePhase3Student,
} from "../../../data/studentPhase3DemoStore.js";

function statusTone(status) {
  if (status === "Returned") return { bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" };
  if (status === "Overdue") return { bg: "#fef2f2", border: "#fecaca", color: "#dc2626" };
  return { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" };
}

export default function ParentMyBooksSection({ selectedApp = null, studentSession = null }) {
  const student = useMemo(
    () => resolvePhase3Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [tab, setTab] = useState("ALL"); // ALL | Currently Issued | Returned | Overdue
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);

  const counts = useMemo(() => ({
    total: MY_LIBRARY_RECORDS.length,
    issued: MY_LIBRARY_RECORDS.filter((b) => b.status === "Currently Issued").length,
    returned: MY_LIBRARY_RECORDS.filter((b) => b.status === "Returned").length,
    overdue: MY_LIBRARY_RECORDS.filter((b) => b.status === "Overdue").length,
  }), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MY_LIBRARY_RECORDS.filter((b) => {
      if (tab !== "ALL" && b.status !== tab) return false;
      if (q && !`${b.bookTitle} ${b.bookCode} ${b.author}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tab, search]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Library / <strong style={{ color: "#17365d" }}>My Books</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>My Books</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Issued, returned, and overdue library books for {student.studentName} ({student.className}-{student.section}).
            </p>
          </div>
          <Button
            variant="secondary"
            icon={<Printer size={14} />}
            onClick={() => openStudentPrintReport({
              title: "Student Library Book Record",
              subtitle: `Filter: ${tab === "ALL" ? "All Books" : tab}`,
              student,
              columns: ["Book Title", "Book Code", "Issue Date", "Due Date", "Return Date", "Status", "Fine"],
              rows: filtered.map((b) => [
                b.bookTitle,
                b.bookCode,
                formatPhase3Date(b.issueDate),
                formatPhase3Date(b.dueDate),
                b.returnDate ? formatPhase3Date(b.returnDate) : "—",
                b.status,
                b.fineAmount > 0 ? `₹${b.fineAmount} (${b.fineStatus})` : "—",
              ]),
            })}
          >
            Print Record
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Books Issued", value: counts.total, color: "#17365d", bg: "#f1f5f9", Icon: BookOpen },
          { key: "Currently Issued", label: "Currently Issued", value: counts.issued, color: "#1d4ed8", bg: "#eff6ff", Icon: BookMarked },
          { key: "Returned", label: "Returned Books", value: counts.returned, color: "#15803d", bg: "#f0fdf4", Icon: BookCheck },
          { key: "Overdue", label: "Overdue Books", value: counts.overdue, color: "#dc2626", bg: "#fef2f2", Icon: AlertTriangle },
        ].map(({ key, label, value, color, bg, Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => setTab(key)}
            style={{ background: "#fff", border: `1px solid ${tab === key ? color : "var(--border)"}`, borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}
          >
            <div>
              <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>{label}</div>
              <div style={{ fontSize: 22, fontWeight: 750, color: "#17365d" }}>{value}</div>
            </div>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center" }}>
              <Icon size={18} />
            </div>
          </button>
        ))}
      </div>

      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["ALL", "Currently Issued", "Returned", "Overdue"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                style={{ padding: "6px 13px", borderRadius: 8, border: "1px solid #cbd5e1", background: tab === k ? "#2563eb" : "#fff", color: tab === k ? "#fff" : "#334155", fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}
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
            {(search || tab !== "ALL") && (
              <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setTab("ALL"); }}>Reset</Button>
            )}
          </div>
        </div>

        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 780, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {["Book Title", "Book Code", "Issue Date", "Due Date", "Return Date", "Current Status", "Action"].map((h) => (
                  <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const tone = statusTone(b.status);
                return (
                  <tr key={b.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "11px 12px", fontWeight: 700, color: "#17365d" }}>{b.bookTitle}</td>
                    <td style={{ padding: "11px 12px", color: "#1d4ed8", fontWeight: 650, whiteSpace: "nowrap" }}>{b.bookCode}</td>
                    <td style={{ padding: "11px 12px", color: "#475569", whiteSpace: "nowrap" }}>{formatPhase3Date(b.issueDate)}</td>
                    <td style={{ padding: "11px 12px", color: b.status === "Overdue" ? "#dc2626" : "#475569", fontWeight: b.status === "Overdue" ? 700 : 400, whiteSpace: "nowrap" }}>{formatPhase3Date(b.dueDate)}</td>
                    <td style={{ padding: "11px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{b.returnDate ? formatPhase3Date(b.returnDate) : "—"}</td>
                    <td style={{ padding: "11px 12px" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: tone.bg, border: `1px solid ${tone.border}`, color: tone.color, whiteSpace: "nowrap" }}>
                        {b.status}
                      </span>
                    </td>
                    <td style={{ padding: "11px 12px" }}>
                      <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setDetail(b)}>View</Button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 30, textAlign: "center", color: "#64748b" }}>No library books match this filter.</td></tr>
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
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 500px)", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 12, color: "#1d4ed8", fontWeight: 700 }}>{detail.bookCode} · {detail.category}</div>
                <h2 style={{ margin: "2px 0 0", fontSize: 18, color: "#17365d" }}>{detail.bookTitle}</h2>
                <div style={{ fontSize: 12.5, color: "#64748b" }}>{detail.author}</div>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              {[
                ["Issue Date", formatPhase3Date(detail.issueDate)],
                ["Due Date", formatPhase3Date(detail.dueDate)],
                ["Return Date", detail.returnDate ? formatPhase3Date(detail.returnDate) : "Not returned yet"],
                ["Issue Status", detail.status],
                ["Overdue Days", detail.overdueDays > 0 ? `${detail.overdueDays} day${detail.overdueDays === 1 ? "" : "s"}` : "0"],
                ["Fine Information", detail.fineAmount > 0 ? `₹${detail.fineAmount} (${detail.fineStatus} · Demo ₹${FINE_RATE_PER_DAY}/day)` : "No fine"],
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
