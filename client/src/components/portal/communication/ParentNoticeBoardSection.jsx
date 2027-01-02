import React, { useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  Download,
  Eye,
  Info,
  Paperclip,
  Pin,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import { getStudentLinkStatus } from "../../../data/learningContentStore.js";
import { getCommAttachmentBlob } from "../../../data/communicationStore.js";
import {
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  getEligibleNoticesForStudent,
  recordNoticeView,
  subscribeNoticeBoardStore,
} from "../../../data/noticeBoardStore.js";
import {
  DEMO_NOTICES,
  formatPhase2Date,
  resolvePhase2Student,
} from "../../../data/studentPhase2DemoStore.js";

function priorityBadge(p) {
  if (p === "Urgent") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  if (p === "Important") return { bg: "#FEF3C7", color: "#B45309", border: "#FDE68A" };
  return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
}

export default function ParentNoticeBoardSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
}) {
  const [tick, setTick] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [priority, setPriority] = useState("ALL");
  const [viewNotice, setViewNotice] = useState(null);
  const [attUrl, setAttUrl] = useState("");

  useEffect(() => subscribeNoticeBoardStore(() => setTick((v) => v + 1)), []);

  const linkInfo = useMemo(
    () => getStudentLinkStatus({ studentSession, selectedApp, presenter }),
    [studentSession, selectedApp, presenter, tick]
  );
  const activeStudent = linkInfo.student;
  const fallbackStudent = useMemo(
    () => resolvePhase2Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );

  const liveNotices = useMemo(
    () => (activeStudent ? getEligibleNoticesForStudent(activeStudent) : []),
    [activeStudent, tick]
  );
  const isDemoMode = !activeStudent || liveNotices.length === 0;
  const notices = isDemoMode ? DEMO_NOTICES : liveNotices;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((n) => {
      if (category !== "ALL" && n.category !== category) return false;
      if (priority !== "ALL" && n.priority !== priority) return false;
      if (q && !`${n.title} ${n.description || ""} ${n.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [notices, category, priority, search]);

  const pinnedNotices = filtered.filter((n) => n.isPinned || n.pinned);
  const regularNotices = filtered.filter((n) => !(n.isPinned || n.pinned));

  useEffect(() => {
    let alive = true;
    let url = "";
    setAttUrl("");
    const file = viewNotice?.attachments?.[0];
    if (file?.fileId) {
      getCommAttachmentBlob(file.fileId)
        .then((res) => {
          if (!alive || !res?.blob) return;
          url = URL.createObjectURL(res.blob);
          setAttUrl(url);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [viewNotice]);

  const handleOpen = (n) => {
    if (activeStudent && !n.isDemo) {
      recordNoticeView(n.id, { userId: activeStudent.id, userRole: "PARENT_STUDENT" });
    }
    setViewNotice(n);
  };

  const renderCard = (n) => {
    const pb = priorityBadge(n.priority);
    const pinned = Boolean(n.isPinned || n.pinned);
    return (
      <div
        key={n.id}
        style={{
          background: "#fff",
          border: `1px solid ${pinned ? pb.border : "var(--border)"}`,
          borderTop: `3px solid ${pb.color}`,
          borderRadius: 12,
          padding: 16,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 7 }}>
            {pinned && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#FEF3C7", color: "#92400E" }}>
                <Pin size={11} /> Pinned
              </span>
            )}
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#F1F5F9", color: "#334155" }}>{n.category}</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: pb.bg, color: pb.color }}>{n.priority}</span>
          </div>
          <h3 style={{ margin: "0 0 6px", fontSize: 15.5, color: "#0F172A" }}>{n.title}</h3>
          <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
            {String(n.description || "").replace(/<[^>]+>/g, " ").slice(0, 150)}
          </p>
          <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 9, display: "flex", flexWrap: "wrap", gap: 8 }}>
            <span>Published: {formatPhase2Date(n.publishAt || n.createdAt)}</span>
            {n.validUntil && <span>· Valid until: {formatPhase2Date(n.validUntil)}</span>}
            {n.attachments?.length > 0 && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: "#1d4ed8", fontWeight: 600 }}>
                · <Paperclip size={11} /> {n.attachments.length} attachment
              </span>
            )}
          </div>
        </div>
        <Button variant="primary" onClick={() => handleOpen(n)} icon={<Eye size={13} />}>View Notice</Button>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Communication / <strong style={{ color: "#17365d" }}>Notice Board</strong>
        </div>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Notice Board</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
          School announcements for {activeStudent ? `${activeStudent.fullName} · ${activeStudent.className}-${activeStudent.section}` : `${fallbackStudent.studentName} · Class ${fallbackStudent.className}-${fallbackStudent.section}`}
        </p>
      </div>

      {isDemoMode && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span><strong>Demo notice board:</strong> Showing sample school notices and pinned announcements.</span>
        </div>
      )}

      {/* Search & Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notices..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="ALL">All Categories</option>
          {NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="ALL">All Priorities</option>
          {NOTICE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </Select>
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setCategory("ALL"); setPriority("ALL"); }}>
          Reset
        </Button>
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 40, textAlign: "center", color: "var(--muted)" }}>
          <ClipboardList size={32} style={{ opacity: 0.45, marginBottom: 8 }} />
          <div>No notices match your current filters.</div>
        </div>
      ) : (
        <>
          {pinnedNotices.length > 0 && (
            <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#92400e", display: "flex", alignItems: "center", gap: 6 }}>
                <Pin size={15} /> Pinned / Important Notices
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
                {pinnedNotices.map(renderCard)}
              </div>
            </section>
          )}

          {regularNotices.length > 0 && (
            <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {pinnedNotices.length > 0 && (
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365d" }}>All Notices</h2>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
                {regularNotices.map(renderCard)}
              </div>
            </section>
          )}
        </>
      )}

      {/* View Modal */}
      {viewNotice && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setViewNotice(null)}>
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, width: "100%", maxWidth: 680, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 650, color: "#1D4ED8" }}>{viewNotice.category} · {viewNotice.priority}</div>
                <h2 style={{ margin: "2px 0 0", fontSize: 19, color: "#17365D" }}>{viewNotice.title}</h2>
                <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>
                  Published: {formatPhase2Date(viewNotice.publishAt || viewNotice.createdAt)}
                  {viewNotice.validUntil && ` · Valid until: ${formatPhase2Date(viewNotice.validUntil)}`}
                </div>
              </div>
              <button type="button" onClick={() => setViewNotice(null)} style={{ background: "#f1f5f9", border: 0, borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={17} /></button>
            </div>
            {viewNotice.isDemo ? (
              <p style={{ fontSize: 14, lineHeight: 1.65, color: "#1E293B", margin: "12px 0" }}>{viewNotice.description}</p>
            ) : (
              <div style={{ fontSize: 13.5, lineHeight: 1.65, color: "#1E293B", marginBottom: 12 }} dangerouslySetInnerHTML={{ __html: viewNotice.description || "" }} />
            )}

            {viewNotice.attachments?.length > 0 && (
              <div style={{ marginTop: 12, padding: 12, borderRadius: 9, background: "#f8fafc", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Attachment</div>
                {attUrl && viewNotice.attachments?.[0]?.type?.startsWith("image/") && (
                  <div style={{ textAlign: "center", marginBottom: 8 }}>
                    <img src={attUrl} alt={viewNotice.attachments[0].name} style={{ maxWidth: "100%", borderRadius: 6 }} />
                  </div>
                )}
                {attUrl ? (
                  <a href={attUrl} download={viewNotice.attachments[0].name} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#2563EB", textDecoration: "none" }}>
                    <Download size={14} /> <Paperclip size={13} /> Download {viewNotice.attachments[0].name}
                  </a>
                ) : (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#17365d" }}>
                    <Paperclip size={13} color="#2563eb" /> {viewNotice.attachments[0].name} <span style={{ color: "#64748b", fontWeight: 400 }}>({viewNotice.attachments[0].size || "Demo Preview"})</span>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <Button variant="primary" onClick={() => setViewNotice(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
