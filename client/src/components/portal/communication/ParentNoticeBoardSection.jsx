import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ClipboardList,
  Download,
  Eye,
  Paperclip,
  Pin,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import { getStudentLinkStatus } from "../../../data/learningContentStore.js";
import { getCommAttachmentBlob } from "../../../data/communicationStore.js";
import {
  NOTICE_CATEGORIES,
  getEligibleNoticesForStudent,
  recordNoticeView,
  subscribeNoticeBoardStore,
} from "../../../data/noticeBoardStore.js";

function priorityBadge(p) {
  if (p === "Urgent") return { bg: "#FEE2E2", color: "#B91C1C" };
  if (p === "Important") return { bg: "#FEF3C7", color: "#B45309" };
  return { bg: "#DBEAFE", color: "#1D4ED8" };
}

export default function ParentNoticeBoardSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
}) {
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("ALL"); // ALL | IMPORTANT
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [viewNotice, setViewNotice] = useState(null);
  const [attUrl, setAttUrl] = useState("");

  useEffect(() => subscribeNoticeBoardStore(() => setTick((v) => v + 1)), []);

  const linkInfo = useMemo(
    () => getStudentLinkStatus({ studentSession, selectedApp, presenter }),
    [studentSession, selectedApp, presenter, tick]
  );
  const activeStudent = linkInfo.student;

  const notices = useMemo(
    () => (activeStudent ? getEligibleNoticesForStudent(activeStudent) : []),
    [activeStudent, tick]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((n) => {
      if (tab === "IMPORTANT" && n.priority === "Normal") return false;
      if (category !== "ALL" && n.category !== category) return false;
      if (dateFilter && String(n.publishAt || n.createdAt).slice(0, 10) !== dateFilter) return false;
      if (q && !`${n.title} ${n.description || ""} ${n.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [notices, tab, category, dateFilter, search]);

  useEffect(() => {
    let alive = true;
    let url = "";
    setAttUrl("");
    const file = viewNotice?.attachments?.[0];
    if (file?.fileId) {
      getCommAttachmentBlob(file.fileId).then((res) => {
        if (!alive || !res?.blob) return;
        url = URL.createObjectURL(res.blob);
        setAttUrl(url);
      }).catch(() => {});
    }
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [viewNotice]);

  const handleOpen = (n) => {
    if (activeStudent) recordNoticeView(n.id, { userId: activeStudent.id, userRole: "PARENT_STUDENT" });
    setViewNotice(n);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Notice Board</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
          {activeStudent
            ? `${activeStudent.fullName} · ${activeStudent.className}-${activeStudent.section}`
            : linkInfo.state === "PENDING_ADMISSION"
            ? "Admission not yet confirmed."
            : "Student profile not linked."}
        </p>
      </div>

      {!activeStudent ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 40, textAlign: "center" }}>
          <AlertTriangle size={30} color="#D97706" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 700, color: "#17365D" }}>
            {linkInfo.state === "PENDING_ADMISSION" ? "Admission not yet confirmed" : "Student profile not linked."}
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            {[["ALL", "All Notices"], ["IMPORTANT", "Important Notices"]].map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setTab(k)} style={{ padding: "6px 14px", borderRadius: 99, fontSize: 12.5, fontWeight: 600, border: "1px solid var(--border)", background: tab === k ? "#2563EB" : "#fff", color: tab === k ? "#fff" : "#334155", cursor: "pointer" }}>{lbl}</button>
            ))}
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notices..." style={{ paddingLeft: 32 }} />
            </div>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="ALL">All Categories</option>
              {NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          </div>

          {filtered.length === 0 ? (
            <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 40, textAlign: "center", color: "var(--muted)" }}>
              <ClipboardList size={32} style={{ opacity: 0.45, marginBottom: 8 }} />
              <div>No notices available right now.</div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
              {filtered.map((n) => {
                const pb = priorityBadge(n.priority);
                return (
                  <div key={n.id} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                        {n.isPinned && <Pin size={13} color="#2563EB" />}
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#F1F5F9", color: "#334155" }}>{n.category}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: pb.bg, color: pb.color }}>{n.priority}</span>
                      </div>
                      <h3 style={{ margin: "0 0 6px", fontSize: 15.5, color: "#0F172A" }}>{n.title}</h3>
                      <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
                        {String(n.description || "").replace(/<[^>]+>/g, " ").slice(0, 140)}
                      </p>
                      <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8 }}>
                        Published: {(n.publishAt || n.createdAt || "").slice(0, 10)} · {n.createdBy || "School Admin"}
                        {n.attachments?.length ? ` · ${n.attachments.length} attachment` : ""}
                      </div>
                    </div>
                    <Button variant="primary" onClick={() => handleOpen(n)}><Eye size={13} /> View Notice</Button>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {viewNotice && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setViewNotice(null)}>
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, width: "100%", maxWidth: 680, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#1D4ED8" }}>{viewNotice.category} · {viewNotice.priority}</div>
                <h2 style={{ margin: 0, fontSize: 19, color: "#17365D" }}>{viewNotice.title}</h2>
              </div>
              <button type="button" onClick={() => setViewNotice(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.65, color: "#1E293B", marginBottom: 12 }} dangerouslySetInnerHTML={{ __html: viewNotice.description || "" }} />
            {attUrl && viewNotice.attachments?.[0]?.type?.startsWith("image/") && (
              <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 8, textAlign: "center", background: "#F8FAFC", marginBottom: 10 }}>
                <img src={attUrl} alt={viewNotice.attachments[0].name} style={{ maxWidth: "100%", height: "auto", objectFit: "contain", borderRadius: 6 }} />
              </div>
            )}
            {attUrl && viewNotice.attachments?.[0] && (
              <a href={attUrl} download={viewNotice.attachments[0].name} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "#2563EB", textDecoration: "none" }}>
                <Download size={14} /> <Paperclip size={13} /> Download {viewNotice.attachments[0].name}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
