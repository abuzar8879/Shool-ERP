import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Eye,
  Info,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Pagination, Select } from "../../ui/index.js";
import { LIBRARY_BOOKS, LIBRARY_CATEGORIES } from "../../../data/studentPhase3DemoStore.js";

function statusTone(status) {
  if (status === "Available") return { bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" };
  if (status === "Limited") return { bg: "#fffbeb", border: "#fde68a", color: "#b45309" };
  return { bg: "#fef2f2", border: "#fecaca", color: "#dc2626" };
}

export default function ParentBookSearchSection() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [availability, setAvailability] = useState("ALL");
  const [viewMode, setViewMode] = useState("cards"); // cards | table
  const [page, setPage] = useState(1);
  const [pageSize] = useState(6);
  const [detail, setDetail] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LIBRARY_BOOKS.filter((b) => {
      if (category !== "ALL" && b.category !== category) return false;
      if (availability !== "ALL" && b.status !== availability) return false;
      if (q && !`${b.title} ${b.author} ${b.bookCode} ${b.isbn} ${b.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, category, availability]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Library / <strong style={{ color: "#17365d" }}>Book Search</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Book Search</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>Browse the school library catalogue and check book availability.</p>
          </div>
          <div style={{ display: "inline-flex", background: "#f1f5f9", borderRadius: 9, padding: 3, gap: 3 }}>
            <button type="button" onClick={() => setViewMode("cards")} style={{ border: 0, background: viewMode === "cards" ? "#fff" : "transparent", color: viewMode === "cards" ? "#1d4ed8" : "#475569", padding: "6px 10px", borderRadius: 7, display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
              <LayoutGrid size={14} /> Cards
            </button>
            <button type="button" onClick={() => setViewMode("table")} style={{ border: 0, background: viewMode === "table" ? "#fff" : "transparent", color: viewMode === "table" ? "#1d4ed8" : "#475569", padding: "6px 10px", borderRadius: 7, display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, fontWeight: 650, cursor: "pointer" }}>
              <List size={14} /> Table
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span><strong>Demo catalogue:</strong> Browse books and availability only. Issue, renewal, and editing are handled by the school librarian.</span>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search title, author, book code, or ISBN..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="ALL">All Categories</option>
          {LIBRARY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select value={availability} onChange={(e) => { setAvailability(e.target.value); setPage(1); }}>
          <option value="ALL">All Availability</option>
          <option value="Available">Available</option>
          <option value="Limited">Limited</option>
          <option value="Out of Stock">Out of Stock</option>
        </Select>
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setCategory("ALL"); setAvailability("ALL"); setPage(1); }}>
          Reset
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 40, textAlign: "center", color: "#64748b" }}>
          <BookOpen size={32} style={{ opacity: 0.4, marginBottom: 8 }} />
          <div>No books match your search or filters.</div>
        </div>
      ) : viewMode === "cards" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 14 }}>
          {paged.map((b) => {
            const tone = statusTone(b.status);
            return (
              <article key={b.id} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ background: `linear-gradient(135deg, ${b.coverColor}, #17365d)`, padding: "18px 16px", color: "#fff", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.85, letterSpacing: "0.05em" }}>{b.bookCode}</div>
                    <h3 style={{ margin: "4px 0 2px", fontSize: 16, lineHeight: 1.25 }}>{b.title}</h3>
                    <div style={{ fontSize: 12, opacity: 0.9 }}>{b.author}</div>
                  </div>
                  <BookOpen size={24} style={{ opacity: 0.8, flexShrink: 0 }} />
                </div>
                <div style={{ padding: 15, display: "flex", flexDirection: "column", gap: 9, flex: 1 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ fontSize: 11, fontWeight: 650, padding: "2px 8px", borderRadius: 99, background: "#f1f5f9", color: "#334155" }}>{b.category}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: tone.bg, border: `1px solid ${tone.border}`, color: tone.color }}>{b.status}</span>
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", display: "grid", gap: 3 }}>
                    <div><strong>ISBN:</strong> {b.isbn}</div>
                    <div><strong>Publisher:</strong> {b.publisher} ({b.edition})</div>
                    <div><strong>Available Copies:</strong> {b.availableCopies} of {b.totalCopies} · {b.rackNo}</div>
                  </div>
                  <div style={{ marginTop: "auto", paddingTop: 6 }}>
                    <Button variant="secondary" icon={<Eye size={13} />} onClick={() => setDetail(b)} style={{ width: "100%", justifyContent: "center" }}>
                      View Book Details
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 880, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  {["Book Title", "Author", "Book Code", "ISBN", "Category", "Publisher", "Available Copies", "Status", "Action"].map((h) => (
                    <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.map((b) => {
                  const tone = statusTone(b.status);
                  return (
                    <tr key={b.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "11px 12px", fontWeight: 700, color: "#17365d" }}>{b.title}</td>
                      <td style={{ padding: "11px 12px", color: "#334155" }}>{b.author}</td>
                      <td style={{ padding: "11px 12px", color: "#1d4ed8", fontWeight: 650, whiteSpace: "nowrap" }}>{b.bookCode}</td>
                      <td style={{ padding: "11px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{b.isbn}</td>
                      <td style={{ padding: "11px 12px", color: "#475569" }}>{b.category}</td>
                      <td style={{ padding: "11px 12px", color: "#475569" }}>{b.publisher}</td>
                      <td style={{ padding: "11px 12px", color: "#334155" }}>{b.availableCopies} / {b.totalCopies}</td>
                      <td style={{ padding: "11px 12px" }}>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: tone.bg, border: `1px solid ${tone.border}`, color: tone.color, whiteSpace: "nowrap" }}>{b.status}</span>
                      </td>
                      <td style={{ padding: "11px 12px" }}>
                        <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setDetail(b)}>View</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {filtered.length > pageSize && (
        <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
      )}

      {detail && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setDetail(null)}
          style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.48)", display: "grid", placeItems: "center", padding: 16 }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 540px)", background: "#fff", borderRadius: 14, overflow: "hidden", boxShadow: "0 24px 60px rgba(15,23,42,.26)" }}>
            <div style={{ background: `linear-gradient(135deg, ${detail.coverColor}, #17365d)`, padding: "20px 22px", color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <div>
                <div style={{ fontSize: 11.5, opacity: 0.85, fontWeight: 700 }}>{detail.bookCode} · {detail.category}</div>
                <h2 style={{ margin: "4px 0 2px", fontSize: 20 }}>{detail.title}</h2>
                <div style={{ fontSize: 13, opacity: 0.9 }}>by {detail.author}</div>
              </div>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" style={{ border: 0, background: "rgba(255,255,255,.18)", color: "#fff", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <p style={{ margin: 0, fontSize: 13.5, color: "#334155", lineHeight: 1.6 }}>{detail.description}</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                {[
                  ["ISBN", detail.isbn],
                  ["Publisher", detail.publisher],
                  ["Edition", detail.edition],
                  ["Rack Location", detail.rackNo],
                  ["Available Copies", `${detail.availableCopies} of ${detail.totalCopies}`],
                  ["Availability Status", detail.status],
                ].map(([label, val]) => (
                  <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "9px 11px" }}>
                    <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{label}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#17365d" }}>{val}</div>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button variant="primary" onClick={() => setDetail(null)}>Close</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
