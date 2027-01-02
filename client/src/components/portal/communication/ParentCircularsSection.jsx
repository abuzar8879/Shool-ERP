import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Info,
  Paperclip,
  RotateCcw,
  Search,
  Users,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import { getStudentLinkStatus } from "../../../data/learningContentStore.js";
import {
  CIRCULAR_CATEGORIES,
  acknowledgeCircular,
  buildCircularA4Html,
  getEligibleCircularsForParent,
  getParentKey,
  markCircularRead,
  subscribeCircularStore,
} from "../../../data/circularStore.js";
import {
  DEMO_CIRCULARS,
  formatPhase2Date,
  getDemoCircularReadMap,
  markDemoCircularRead,
  resolvePhase2Student,
  subscribeStudentPhase2,
} from "../../../data/studentPhase2DemoStore.js";

function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function buildDemoCircularPrintHtml(c, schoolName) {
  return `<!doctype html><html><head><meta charset="utf-8"/><title>${escapeHtml(c.title)}</title>
  <style>@page{size:A4 portrait;margin:14mm}body{font-family:Arial,sans-serif;color:#1e293b;margin:0}h1{color:#17365d;margin:0 0 6px}small{color:#64748b}.box{border:1px solid #cbd5e1;padding:18px;border-radius:8px;margin-top:16px;line-height:1.65;white-space:pre-line}</style>
  </head><body><div style="background:#fef3c7;color:#92400e;padding:6px 10px;font-size:11px;font-weight:700;margin-bottom:14px">DEMO CIRCULAR PREVIEW — Frontend sample only</div>
  <h1>${escapeHtml(schoolName)}</h1><small>${escapeHtml(c.circularNo)} · ${escapeHtml(c.category)} · ${escapeHtml(formatPhase2Date(c.publishAt))}</small>
  <h2 style="margin-top:18px;color:#0f172a">${escapeHtml(c.title)}</h2><div class="box">${escapeHtml(c.description)}</div>
  <script>window.onload=function(){window.print();};</script></body></html>`;
}

export default function ParentCircularsSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
  school = null,
  onToast,
}) {
  const [tick, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [academicYear, setAcademicYear] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [viewCircular, setViewCircular] = useState(null);
  const [ackChecked, setAckChecked] = useState(false);

  useEffect(() => subscribeCircularStore(() => setTick((v) => v + 1)), []);
  useEffect(() => subscribeStudentPhase2(() => setTick((v) => v + 1)), []);

  const linkInfo = useMemo(
    () => getStudentLinkStatus({ studentSession, selectedApp, presenter }),
    [studentSession, selectedApp, presenter, tick]
  );
  const activeStudent = linkInfo.student;
  const fallbackStudent = useMemo(
    () => resolvePhase2Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const pk = activeStudent ? getParentKey(activeStudent) : "";

  const liveCirculars = useMemo(
    () => (activeStudent ? getEligibleCircularsForParent(activeStudent) : []),
    [activeStudent, tick]
  );
  const demoReadMap = useMemo(() => getDemoCircularReadMap(), [tick]);
  const isDemoMode = !activeStudent || liveCirculars.length === 0;
  const circulars = isDemoMode ? DEMO_CIRCULARS : liveCirculars;

  const yearOptions = useMemo(() => {
    const set = new Set(circulars.map((c) => c.academicYear || "2026–27").filter(Boolean));
    return [...set];
  }, [circulars]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return circulars.filter((c) => {
      if (category !== "ALL" && c.category !== category) return false;
      if (academicYear !== "ALL" && (c.academicYear || "2026–27") !== academicYear) return false;
      if (dateFilter && String(c.publishAt || c.createdAt || "").slice(0, 10) !== dateFilter) return false;
      if (q && !`${c.title} ${c.circularNo || ""} ${c.category} ${c.targetAudience || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [circulars, search, category, academicYear, dateFilter]);

  const handleOpen = (c) => {
    if (c.isDemo || isDemoMode) {
      markDemoCircularRead(c.id);
    } else if (activeStudent) {
      markCircularRead(c.id, activeStudent);
    }
    setAckChecked(Boolean(c.ackRecords?.[pk]));
    setViewCircular(c);
  };

  const handleConfirmAck = () => {
    if (!viewCircular || !ackChecked || !activeStudent || viewCircular.isDemo) return;
    acknowledgeCircular(viewCircular.id, activeStudent);
    setViewCircular((prev) => (prev ? { ...prev, ackRecords: { ...(prev.ackRecords || {}), [pk]: new Date().toISOString() } } : null));
    onToast?.("Circular acknowledged.", "success");
  };

  const handlePdf = (c) => {
    const html = c.isDemo || isDemoMode
      ? buildDemoCircularPrintHtml(c, school?.name || "Greenwood Public School")
      : buildCircularA4Html(c, school || { name: "Greenwood Public School" }, {});
    const win = window.open("", "_blank", "width=920,height=780");
    if (!win) { onToast?.("Please allow pop-ups to download PDF.", "error"); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    if (!c.isDemo && !isDemoMode) {
      win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Communication / <strong style={{ color: "#17365d" }}>Circulars</strong>
        </div>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Circulars
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
          Official circulars for {activeStudent ? `${activeStudent.fullName} · ${activeStudent.className}-${activeStudent.section}` : `${fallbackStudent.studentName} · Class ${fallbackStudent.className}-${fallbackStudent.section}`}
        </p>
      </div>

      {isDemoMode && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span><strong>Demo circulars:</strong> Showing sample school circulars with demo attachment previews. No files are stored on a server.</span>
        </div>
      )}

      {/* Search & Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or circular no..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="ALL">All Categories</option>
          {CIRCULAR_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
        </Select>
        <Select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}>
          <option value="ALL">All Academic Years</option>
          {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
        <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setCategory("ALL"); setAcademicYear("ALL"); setDateFilter(""); }}>
          Reset
        </Button>
      </div>

      {/* Circular List */}
      {filtered.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 40, textAlign: "center", color: "var(--muted)" }}>
          <FileText size={32} style={{ opacity: 0.45, marginBottom: 8 }} />
          <div>No circulars match your current search or filters.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.map((c) => {
            const isRead = c.isDemo ? Boolean(demoReadMap[c.id]) : Boolean(c.readRecords?.[pk]);
            const isAck = Boolean(c.ackRecords?.[pk]);
            return (
              <div key={c.id} style={{ background: "#fff", border: "1px solid var(--border)", borderLeft: `4px solid ${isRead ? "#cbd5e1" : "#2563eb"}`, borderRadius: 12, padding: 16, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "#1D4ED8", background: "#EFF6FF", padding: "2px 8px", borderRadius: 99 }}>{c.circularNo}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: "#475569", background: "#F1F5F9", padding: "2px 8px", borderRadius: 99 }}>{c.category}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: isRead ? "#15803D" : "#B45309", background: isRead ? "#DCFCE7" : "#FEF3C7", padding: "2px 8px", borderRadius: 99 }}>
                      {isRead ? "Read" : "Unread"}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: "#15803D", background: "#F0FDF4", padding: "2px 8px", borderRadius: 99 }}>
                      {c.status || "Published"}
                    </span>
                    {c.requireAcknowledgement && !c.isDemo && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: isAck ? "#15803D" : "#DC2626", background: isAck ? "#DCFCE7" : "#FEE2E2", padding: "2px 8px", borderRadius: 99 }}>
                        {isAck ? "Acknowledged" : "Acknowledgement Required"}
                      </span>
                    )}
                  </div>
                  <h3 style={{ margin: "7px 0 4px", fontSize: 16, color: "#0F172A" }}>{c.title}</h3>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 12, color: "var(--muted)" }}>
                    <span>Published: {formatPhase2Date(c.publishAt || c.createdAt)}</span>
                    <span>· Year: {c.academicYear || "2026–27"}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      · <Users size={12} /> {c.targetAudience || "Entire School"}
                    </span>
                    {c.attachments?.length > 0 && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "#1d4ed8", fontWeight: 600 }}>
                        · <Paperclip size={12} /> {c.attachments.length} attachment(s)
                      </span>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Button variant="primary" onClick={() => handleOpen(c)} icon={<Eye size={13} />}>View Circular</Button>
                  <Button variant="secondary" onClick={() => handlePdf(c)} icon={<Download size={13} />}>Print / PDF</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* View Modal */}
      {viewCircular && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setViewCircular(null)}>
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, width: "100%", maxWidth: 740, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: "#1D4ED8", fontWeight: 700 }}>{viewCircular.circularNo} · {viewCircular.category} · {viewCircular.academicYear || "2026–27"}</div>
                <h2 style={{ margin: "2px 0 0", fontSize: 19, color: "#17365D" }}>{viewCircular.title}</h2>
                <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>
                  Published: {formatPhase2Date(viewCircular.publishAt || viewCircular.createdAt)} · Audience: {viewCircular.targetAudience || "Entire School"}
                </div>
              </div>
              <button type="button" onClick={() => setViewCircular(null)} style={{ background: "#f1f5f9", border: 0, borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={17} /></button>
            </div>

            {viewCircular.contentHtml ? (
              <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 16, lineHeight: 1.65, color: "#1E293B" }} dangerouslySetInnerHTML={{ __html: viewCircular.contentHtml }} />
            ) : (
              <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 16, lineHeight: 1.7, color: "#1E293B", whiteSpace: "pre-line", fontSize: 14 }}>
                {viewCircular.description}
              </div>
            )}

            {viewCircular.attachments?.length > 0 && (
              <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 7 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#334155" }}>Attachments</div>
                {viewCircular.attachments.map((att, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 9, border: "1px solid #e2e8f0", background: "#f8fafc", flexWrap: "wrap" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 600, color: "#17365d" }}>
                      <Paperclip size={14} color="#2563eb" /> {att.name} <span style={{ color: "#64748b", fontWeight: 400 }}>({att.size || "Demo"})</span>
                    </span>
                    <Button size="sm" variant="secondary" icon={<Download size={12} />} onClick={() => handlePdf(viewCircular)}>
                      Preview / Print Demo
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {viewCircular.requireAcknowledgement && !viewCircular.isDemo && (
              <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: viewCircular.ackRecords?.[pk] ? "#F0FDF4" : "#EFF6FF", border: `1px solid ${viewCircular.ackRecords?.[pk] ? "#BBF7D0" : "#BFDBFE"}` }}>
                {viewCircular.ackRecords?.[pk] ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#15803D", fontWeight: 600, fontSize: 13 }}>
                    <CheckCircle2 size={16} /> Acknowledged on {new Date(viewCircular.ackRecords[pk]).toLocaleString("en-IN")}
                  </div>
                ) : (
                  <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, color: "#1E293B", cursor: "pointer" }}>
                      <input type="checkbox" checked={ackChecked} onChange={(e) => setAckChecked(e.target.checked)} />
                      I have read and understood this circular.
                    </label>
                    <Button variant="primary" disabled={!ackChecked} onClick={handleConfirmAck}>Confirm Acknowledgement</Button>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" icon={<Download size={13} />} onClick={() => handlePdf(viewCircular)}>Print / PDF</Button>
              <Button variant="primary" onClick={() => setViewCircular(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
