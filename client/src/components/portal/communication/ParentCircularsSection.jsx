import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  X,
} from "lucide-react";
import { Button } from "../../ui/index.js";
import { getStudentLinkStatus } from "../../../data/learningContentStore.js";
import {
  acknowledgeCircular,
  buildCircularA4Html,
  getEligibleCircularsForParent,
  getParentKey,
  markCircularRead,
  subscribeCircularStore,
} from "../../../data/circularStore.js";

export default function ParentCircularsSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
  school = null,
  onToast,
}) {
  const [tick, setTick] = useState(0);
  const [viewCircular, setViewCircular] = useState(null);
  const [ackChecked, setAckChecked] = useState(false);

  useEffect(() => subscribeCircularStore(() => setTick((v) => v + 1)), []);

  const linkInfo = useMemo(
    () => getStudentLinkStatus({ studentSession, selectedApp, presenter }),
    [studentSession, selectedApp, presenter, tick]
  );
  const activeStudent = linkInfo.student;
  const pk = activeStudent ? getParentKey(activeStudent) : "";

  const circulars = useMemo(
    () => (activeStudent ? getEligibleCircularsForParent(activeStudent) : []),
    [activeStudent, tick]
  );

  const handleOpen = (c) => {
    markCircularRead(c.id, activeStudent);
    setAckChecked(Boolean(c.ackRecords?.[pk]));
    setViewCircular(c);
  };

  const handleConfirmAck = () => {
    if (!viewCircular || !ackChecked || !activeStudent) return;
    acknowledgeCircular(viewCircular.id, activeStudent);
    setViewCircular((prev) => (prev ? { ...prev, ackRecords: { ...(prev.ackRecords || {}), [pk]: new Date().toISOString() } } : null));
    onToast?.("Circular acknowledged.", "success");
  };

  const handlePdf = (c) => {
    const html = buildCircularA4Html(c, school || { name: "Greenwood Public School" }, {});
    const win = window.open("", "_blank", "width=920,height=780");
    if (!win) { onToast?.("Please allow pop-ups to download PDF.", "error"); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Circulars
        </h1>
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
      ) : circulars.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 40, textAlign: "center", color: "var(--muted)" }}>
          <FileText size={32} style={{ opacity: 0.45, marginBottom: 8 }} />
          <div>No circulars published for your class yet.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {circulars.map((c) => {
            const isRead = Boolean(c.readRecords?.[pk]);
            const isAck = Boolean(c.ackRecords?.[pk]);
            return (
              <div key={c.id} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: "#1D4ED8", background: "#EFF6FF", padding: "2px 8px", borderRadius: 99 }}>{c.circularNo}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: "#475569", background: "#F1F5F9", padding: "2px 8px", borderRadius: 99 }}>{c.category}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: isRead ? "#15803D" : "#B45309", background: isRead ? "#DCFCE7" : "#FEF3C7", padding: "2px 8px", borderRadius: 99 }}>
                      {isRead ? "Read" : "Unread"}
                    </span>
                    {c.requireAcknowledgement && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: isAck ? "#15803D" : "#DC2626", background: isAck ? "#DCFCE7" : "#FEE2E2", padding: "2px 8px", borderRadius: 99 }}>
                        {isAck ? "Acknowledged" : "Acknowledgement Required"}
                      </span>
                    )}
                  </div>
                  <h3 style={{ margin: "6px 0 2px", fontSize: 16, color: "#0F172A" }}>{c.title}</h3>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    Published: {(c.publishAt || c.createdAt || "").slice(0, 10)}
                    {c.attachments?.length ? ` · ${c.attachments.length} attachment(s)` : ""}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Button variant="primary" onClick={() => handleOpen(c)}><Eye size={13} /> View Circular</Button>
                  <Button variant="secondary" onClick={() => handlePdf(c)}><Download size={13} /> Download PDF</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewCircular && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setViewCircular(null)}>
          <div style={{ background: "#fff", borderRadius: 14, padding: 20, width: "100%", maxWidth: 760, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 12, color: "#1D4ED8", fontWeight: 700 }}>{viewCircular.circularNo} · {viewCircular.category}</div>
                <h2 style={{ margin: 0, fontSize: 19, color: "#17365D" }}>{viewCircular.title}</h2>
              </div>
              <button type="button" onClick={() => setViewCircular(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 16, lineHeight: 1.65, color: "#1E293B" }} dangerouslySetInnerHTML={{ __html: viewCircular.contentHtml || "" }} />
            {viewCircular.requireAcknowledgement && (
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
          </div>
        </div>
      )}
    </div>
  );
}
