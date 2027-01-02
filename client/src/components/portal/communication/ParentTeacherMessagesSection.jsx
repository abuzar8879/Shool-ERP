import React, { useEffect, useMemo, useState } from "react";
import {
  Info,
  Mail,
  MailOpen,
  MessageSquare,
  Search,
  Send,
  UserRound,
} from "lucide-react";
import { Button, Input } from "../../ui/index.js";
import {
  formatPhase2DateTime,
  getTeacherMessages,
  markTeacherMessageRead,
  resolvePhase2Student,
  sendDemoTeacherReply,
  subscribeStudentPhase2,
} from "../../../data/studentPhase2DemoStore.js";

const MSG_STYLES = `
.tm-layout{display:grid;grid-template-columns:minmax(270px,360px) minmax(0,1fr);gap:14px;align-items:stretch}
.tm-card{background:#fff;border:1px solid var(--border,#dce5ef);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.tm-list{display:flex;flex-direction:column;max-height:540px;overflow-y:auto}
.tm-row{border:0;border-bottom:1px solid #edf2f7;border-left:4px solid transparent;background:#fff;padding:13px 14px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:4px;transition:background .12s}
.tm-row:hover{background:#f8fafc}
.tm-row.unread{border-left-color:#2563eb;background:#f8fbff}
.tm-row.selected{background:#eff6ff;border-left-color:#1d4ed8}
.tm-thread{flex:1;padding:16px;display:flex;flex-direction:column;gap:11px;background:#f8fafc;max-height:380px;overflow-y:auto}
.tm-bubble{max-width:82%;padding:11px 14px;border-radius:12px;font-size:13.5px;line-height:1.5}
.tm-bubble.teacher{align-self:flex-start;background:#fff;border:1px solid #e2e8f0;color:#1e293b}
.tm-bubble.student{align-self:flex-end;background:#2563eb;color:#fff}
@media(max-width:900px){.tm-layout{grid-template-columns:1fr}}
`;

export default function ParentTeacherMessagesSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(
    () => resolvePhase2Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [threads, setThreads] = useState(getTeacherMessages);
  const [filter, setFilter] = useState("ALL"); // ALL | UNREAD | READ
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(() => getTeacherMessages()[0]?.id || "");
  const [replyText, setReplyText] = useState("");

  useEffect(() => subscribeStudentPhase2(() => setThreads(getTeacherMessages())), []);

  const counts = useMemo(
    () => ({
      all: threads.length,
      unread: threads.filter((t) => !t.read).length,
      read: threads.filter((t) => t.read).length,
    }),
    [threads]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (filter === "UNREAD" && t.read) return false;
      if (filter === "READ" && !t.read) return false;
      const latest = t.messages?.[t.messages.length - 1]?.text || "";
      if (q && !`${t.teacherName} ${t.department} ${t.subject} ${latest}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [threads, filter, search]);

  const activeThread = useMemo(
    () => filtered.find((t) => t.id === selectedId) || threads.find((t) => t.id === selectedId) || filtered[0] || null,
    [filtered, threads, selectedId]
  );

  function handleSelectThread(t) {
    setSelectedId(t.id);
    if (!t.read) markTeacherMessageRead(t.id, true);
  }

  function handleReply(e) {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    sendDemoTeacherReply(activeThread.id, replyText, student.studentName);
    setReplyText("");
    onToast?.("Demo reply added to conversation (frontend only).");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{MSG_STYLES}</style>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Communication / <strong style={{ color: "#17365d" }}>Teacher Messages</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Teacher Messages
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Read messages from teachers and send demo replies.
            </p>
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 11px", borderRadius: 999, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8", fontSize: 11.5, fontWeight: 700 }}>
            Demo Inbox Only
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Demo messaging only:</strong> Replies are stored in your browser for demonstration. No real-time chat, Email, SMS, or WhatsApp messages are sent.
        </span>
      </div>

      <section className="tm-layout">
        {/* Inbox */}
        <div className="tm-card">
          <div style={{ padding: 12, borderBottom: "1px solid #edf2f7", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search teacher or subject..." style={{ paddingLeft: 32 }} />
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {[
                ["ALL", `All (${counts.all})`],
                ["UNREAD", `Unread (${counts.unread})`],
                ["READ", `Read (${counts.read})`],
              ].map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  style={{ flex: 1, border: "1px solid #cbd5e1", background: filter === k ? "#2563eb" : "#fff", color: filter === k ? "#fff" : "#475569", borderRadius: 8, padding: "5px 6px", fontSize: 11.5, fontWeight: 650, cursor: "pointer" }}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="tm-list">
            {filtered.map((t) => {
              const latest = t.messages?.[t.messages.length - 1];
              const isSelected = activeThread?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`tm-row${t.read ? "" : " unread"}${isSelected ? " selected" : ""}`}
                  onClick={() => handleSelectThread(t)}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13.5, color: "#17365d" }}>
                      {t.read ? <MailOpen size={13} color="#64748b" /> : <Mail size={13} color="#2563eb" />}
                      {t.teacherName}
                    </span>
                    <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: t.read ? "#f1f5f9" : "#dbeafe", color: t.read ? "#475569" : "#1d4ed8" }}>
                      {t.read ? "Read" : "Unread"}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: "#6d28d9", fontWeight: 600 }}>{t.department}</div>
                  <div style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>{t.subject}</div>
                  <div style={{ fontSize: 12, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {latest?.text || ""}
                  </div>
                  <div style={{ fontSize: 10.5, color: "#94a3b8" }}>{formatPhase2DateTime(t.dateTime)}</div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div style={{ padding: 28, textAlign: "center", fontSize: 13, color: "#64748b" }}>No messages found.</div>
            )}
          </div>
        </div>

        {/* Conversation View */}
        <div className="tm-card">
          {activeThread ? (
            <>
              <div style={{ padding: "14px 18px", borderBottom: "1px solid #edf2f7", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#eff6ff", color: "#1d4ed8", display: "grid", placeItems: "center" }}>
                    <UserRound size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 750, fontSize: 15, color: "#17365d" }}>{activeThread.teacherName}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{activeThread.department} · {activeThread.subject}</div>
                  </div>
                </div>
                <span style={{ fontSize: 11.5, color: "#64748b" }}>{formatPhase2DateTime(activeThread.dateTime)}</span>
              </div>

              <div className="tm-thread">
                {(activeThread.messages || []).map((m) => (
                  <div key={m.id} className={`tm-bubble ${m.role}`}>
                    <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.8, marginBottom: 4 }}>
                      {m.sender} · {formatPhase2DateTime(m.time)}
                    </div>
                    <div>{m.text}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReply} style={{ padding: 14, borderTop: "1px solid #edf2f7", display: "flex", gap: 9, alignItems: "center" }}>
                <Input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a demo reply to this teacher..."
                  aria-label="Reply message"
                />
                <Button type="submit" variant="primary" icon={<Send size={14} />} disabled={!replyText.trim()}>
                  Send Reply
                </Button>
              </form>
            </>
          ) : (
            <div style={{ padding: 48, textAlign: "center", color: "#64748b" }}>
              <MessageSquare size={32} style={{ opacity: 0.4, marginBottom: 8 }} />
              <div>Select a message from the inbox to view the conversation.</div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
