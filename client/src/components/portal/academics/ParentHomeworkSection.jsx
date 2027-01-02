import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock3,
  Eye,
  Info,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import {
  PHASE6_SUBJECTS,
  SUBJECT_BY_ID,
  formatPhase6Date,
  formatPhase6DateTime,
  getDemoHomeworkList,
  resolvePhase6Student,
  submitDemoHomework,
  subscribeStudentPhase6,
} from "../../../data/studentPhase6DemoStore.js";

function statusTone(status) {
  if (status === "Evaluated") return { bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" };
  if (status === "Submitted") return { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" };
  if (status === "Overdue") return { bg: "#fef2f2", border: "#fecaca", color: "#dc2626" };
  return { bg: "#fffbeb", border: "#fde68a", color: "#b45309" };
}

export default function ParentHomeworkSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(() => resolvePhase6Student(selectedApp, studentSession), [selectedApp, studentSession]);
  const [items, setItems] = useState(getDemoHomeworkList);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [detailId, setDetailId] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [files, setFiles] = useState([]);
  const fileRef = useRef(null);

  useEffect(() => subscribeStudentPhase6(() => setItems(getDemoHomeworkList())), []);

  const counts = useMemo(() => ({
    total: items.length,
    pending: items.filter((h) => h.status === "Pending").length,
    submitted: items.filter((h) => h.status === "Submitted").length,
    evaluated: items.filter((h) => h.status === "Evaluated").length,
    overdue: items.filter((h) => h.status === "Overdue").length,
  }), [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((h) => {
      const sub = SUBJECT_BY_ID[h.subjectId];
      if (subjectFilter !== "ALL" && h.subjectId !== subjectFilter) return false;
      if (statusFilter !== "ALL" && h.status !== statusFilter) return false;
      if (q && !`${h.title} ${h.description} ${sub?.name || ""} ${sub?.teacher || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, search, subjectFilter, statusFilter]);

  const detail = items.find((h) => h.id === detailId) || null;

  function openDetail(h) {
    setDetailId(h.id);
    setAnswerText(h.submission?.text || "");
    setFiles(h.submission?.files || []);
  }

  function handleFilePick(e) {
    const next = [...(e.target.files || [])].map((f) => ({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB` }));
    setFiles((prev) => [...prev, ...next]);
    e.target.value = "";
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!detail || (!answerText.trim() && files.length === 0)) {
      onToast?.("Enter a homework answer or attach a file.", "error");
      return;
    }
    submitDemoHomework(detail.id, answerText, files);
    onToast?.("Demo homework submitted locally.");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Academics / <strong style={{ color: "#17365d" }}>Homework</strong>
        </div>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Homework</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
          Daily homework tasks and demo submission status for {student.studentName} ({student.className}-{student.section}).
        </p>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span><strong>Demo homework submissions:</strong> Responses are stored locally in your browser; no files are uploaded to a server.</span>
      </div>

      {/* 5 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 11 }}>
        {[
          { key: "ALL", label: "Total Homework", value: counts.total, color: "#17365d", bg: "#f1f5f9", Icon: BookOpen },
          { key: "Pending", label: "Pending", value: counts.pending, color: "#b45309", bg: "#fffbeb", Icon: Clock3 },
          { key: "Submitted", label: "Submitted", value: counts.submitted, color: "#1d4ed8", bg: "#eff6ff", Icon: Send },
          { key: "Evaluated", label: "Evaluated", value: counts.evaluated, color: "#15803d", bg: "#f0fdf4", Icon: CheckCircle2 },
          { key: "Overdue", label: "Overdue", value: counts.overdue, color: "#dc2626", bg: "#fef2f2", Icon: AlertTriangle },
        ].map(({ key, label, value, color, bg, Icon }) => (
          <button
            key={label}
            type="button"
            onClick={() => setStatusFilter(key)}
            style={{ background: "#fff", border: `1px solid ${statusFilter === key ? color : "var(--border)"}`, borderRadius: 12, padding: "13px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}
          >
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 21, fontWeight: 800, color }}>{value}</div>
            </div>
            <div style={{ width: 34, height: 34, borderRadius: 9, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Icon size={16} />
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or subject..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="ALL">All Subjects</option>
          {PHASE6_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          {["Pending", "Submitted", "Evaluated", "Overdue"].map((st) => <option key={st} value={st}>{st}</option>)}
        </Select>
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setSubjectFilter("ALL"); setStatusFilter("ALL"); }}>
          Reset
        </Button>
      </div>

      {/* List Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                {["Homework Title", "Subject", "Teacher", "Assigned Date", "Due Date", "Status", "Action"].map((h) => (
                  <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((h) => {
                const sub = SUBJECT_BY_ID[h.subjectId];
                const tone = statusTone(h.status);
                return (
                  <tr key={h.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "11px 12px", fontWeight: 700, color: "#17365d" }}>
                      {h.title}
                      <div style={{ fontSize: 11.5, fontWeight: 400, color: "#64748b", marginTop: 2 }}>{h.description.slice(0, 68)}...</div>
                    </td>
                    <td style={{ padding: "11px 12px", color: sub?.color, fontWeight: 650, whiteSpace: "nowrap" }}>{sub?.name}</td>
                    <td style={{ padding: "11px 12px", color: "#475569", whiteSpace: "nowrap" }}>{sub?.teacher}</td>
                    <td style={{ padding: "11px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{formatPhase6Date(h.assignedDate)}</td>
                    <td style={{ padding: "11px 12px", color: h.status === "Overdue" ? "#dc2626" : "#475569", fontWeight: h.status === "Overdue" ? 700 : 400, whiteSpace: "nowrap" }}>{formatPhase6Date(h.dueDate)}</td>
                    <td style={{ padding: "11px 12px" }}>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: tone.bg, border: `1px solid ${tone.border}`, color: tone.color, whiteSpace: "nowrap" }}>
                        {h.status}
                      </span>
                    </td>
                    <td style={{ padding: "11px 12px" }}>
                      <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => openDetail(h)}>
                        {h.status === "Pending" || h.status === "Overdue" ? "View / Submit" : "View"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 30, textAlign: "center", color: "#64748b" }}>No homework matches your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div role="dialog" aria-modal="true" onClick={() => setDetailId("")} style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 580px)", maxHeight: "90vh", overflow: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.26)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: SUBJECT_BY_ID[detail.subjectId]?.color || "#2563eb" }}>
                  {SUBJECT_BY_ID[detail.subjectId]?.name} · {SUBJECT_BY_ID[detail.subjectId]?.teacher}
                </div>
                <h2 style={{ margin: "2px 0 0", fontSize: 19, color: "#17365d" }}>{detail.title}</h2>
              </div>
              <button type="button" onClick={() => setDetailId("")} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>

            <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 10 }}>
              Assigned: {formatPhase6Date(detail.assignedDate)} · Due: <strong>{formatPhase6Date(detail.dueDate)}</strong> · Status: <strong>{detail.status}</strong>
            </div>

            <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "#334155", lineHeight: 1.6, background: "#f8fafc", padding: 12, borderRadius: 9, border: "1px solid #e2e8f0" }}>
              {detail.description}
            </p>

            {detail.attachments?.length > 0 && (
              <div style={{ marginBottom: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Reference:</span>
                {detail.attachments.map((att, i) => (
                  <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, padding: "4px 9px", borderRadius: 8, background: "#eff6ff", color: "#1d4ed8", fontWeight: 600 }}>
                    <Paperclip size={12} /> {att.name} ({att.size})
                  </span>
                ))}
              </div>
            )}

            {detail.remarks && (
              <div style={{ marginBottom: 12, padding: 10, borderRadius: 9, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", fontSize: 12.5 }}>
                <strong>Teacher Remarks:</strong> {detail.remarks}
              </div>
            )}

            {detail.status !== "Evaluated" ? (
              <form onSubmit={handleSubmit} style={{ borderTop: "1px solid #edf2f7", paddingTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                <label style={{ fontSize: 12.5, fontWeight: 700, color: "#334155" }}>Your Demo Submission</label>
                <textarea
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write your homework answer or completion note..."
                  style={{ width: "100%", minHeight: 84, border: "1px solid #cbd5e1", borderRadius: 9, padding: "9px 12px", font: "inherit", fontSize: 13 }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <Button type="button" size="sm" variant="secondary" icon={<Paperclip size={12} />} onClick={() => fileRef.current?.click()}>Attach File</Button>
                    <input ref={fileRef} type="file" multiple hidden onChange={handleFilePick} />
                    {files.map((f, i) => <span key={i} style={{ fontSize: 11.5, color: "#475569" }}>{f.name}</span>)}
                  </div>
                  <Button type="submit" variant="primary" icon={<Send size={13} />}>
                    {detail.submission ? "Update Submission" : "Submit Homework"}
                  </Button>
                </div>
                {detail.submission?.submittedAt && (
                  <div style={{ fontSize: 11.5, color: "#64748b" }}>Last submitted: {formatPhase6DateTime(detail.submission.submittedAt)}</div>
                )}
              </form>
            ) : (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Button variant="primary" onClick={() => setDetailId("")}>Close</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
