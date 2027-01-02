import React, { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  FileText,
  Info,
  Paperclip,
  Send,
  TicketPlus,
  Trash2,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import {
  HELPDESK_CATEGORIES,
  HELPDESK_DEPARTMENTS,
  HELPDESK_PRIORITIES,
  addStudentHelpdeskTicket,
  generateNextTicketNumber,
  resolvePhase3Student,
} from "../../../data/studentPhase3DemoStore.js";

export default function ParentRaiseTicketSection({
  selectedApp = null,
  studentSession = null,
  onNavigateTab,
  onToast,
}) {
  const student = useMemo(
    () => resolvePhase3Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [ticketNo, setTicketNo] = useState(() => generateNextTicketNumber());
  const [form, setForm] = useState({
    category: "",
    department: "",
    priority: "Medium",
    subject: "",
    description: "",
  });
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const fileRef = useRef(null);

  function handleFiles(e) {
    const picked = [...(e.target.files || [])].map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}`,
      name: file.name,
      size: `${(file.size / 1024).toFixed(1)} KB`,
      url: file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
    }));
    setAttachments((prev) => [...prev, ...picked]);
    e.target.value = "";
  }

  function removeFile(id) {
    setAttachments((prev) =>
      prev.filter((f) => {
        if (f.id === id && f.url) URL.revokeObjectURL(f.url);
        return f.id !== id;
      })
    );
  }

  function validate() {
    const next = {};
    if (!form.category) next.category = "Select a ticket category.";
    if (!form.department) next.department = "Select a department.";
    if (!form.subject.trim()) next.subject = "Subject is required.";
    if (!form.description.trim()) next.description = "Description is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setConfirmOpen(true);
  }

  function confirmSubmit() {
    const created = addStudentHelpdeskTicket({
      number: ticketNo,
      category: form.category,
      department: form.department,
      priority: form.priority,
      subject: form.subject,
      description: form.description,
      studentName: student.studentName,
      admissionNo: student.admissionNo,
      attachments: attachments.map(({ name, size }) => ({ name, size })),
    });
    setConfirmOpen(false);
    setForm({ category: "", department: "", priority: "Medium", subject: "", description: "" });
    setAttachments([]);
    setErrors({});
    setTicketNo(generateNextTicketNumber());
    onToast?.(`Demo ticket ${created.number} submitted! You can view it under My Tickets.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Helpdesk & Grievance / <strong style={{ color: "#17365d" }}>Raise Ticket</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Raise Ticket
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Report an issue or ask a question. Your ticket number is generated automatically.
            </p>
          </div>
          <Button variant="secondary" onClick={() => onNavigateTab?.("helpdesk-my-tickets")}>
            View My Tickets
          </Button>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Demo mode:</strong> Tickets submitted here are saved locally in your browser and do not create real backend tickets or notify school staff.
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 12, borderBottom: "1px solid #edf2f7" }}>
          <TicketPlus size={18} color="#2563eb" />
          <h2 style={{ margin: 0, fontSize: 16, color: "#17365d" }}>Ticket Details</h2>
        </div>

        {/* Read-only Student & Ticket Number */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
          {[
            ["Ticket Number (Auto)", ticketNo],
            ["Student Name", student.studentName],
            ["Admission Number", student.admissionNo],
            ["Class & Section", `Class ${student.className}-${student.section}`],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "10px 12px" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", marginBottom: 3 }}>{label}</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d" }}>{value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Ticket Category *</label>
            <Select
              value={form.category}
              onChange={(e) => { setForm({ ...form, category: e.target.value }); setErrors({ ...errors, category: "" }); }}
            >
              <option value="">Select category...</option>
              {HELPDESK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            {errors.category && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.category}</span>}
          </div>

          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Department *</label>
            <Select
              value={form.department}
              onChange={(e) => { setForm({ ...form, department: e.target.value }); setErrors({ ...errors, department: "" }); }}
            >
              <option value="">Select department...</option>
              {HELPDESK_DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
            {errors.department && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.department}</span>}
          </div>

          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Priority *</label>
            <Select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {HELPDESK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </Select>
          </div>
        </div>

        <div style={{ display: "grid", gap: 5 }}>
          <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Subject *</label>
          <Input
            value={form.subject}
            placeholder="Briefly summarize your issue or request"
            onChange={(e) => { setForm({ ...form, subject: e.target.value }); setErrors({ ...errors, subject: "" }); }}
          />
          {errors.subject && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.subject}</span>}
        </div>

        <div style={{ display: "grid", gap: 5 }}>
          <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Description *</label>
          <textarea
            value={form.description}
            onChange={(e) => { setForm({ ...form, description: e.target.value }); setErrors({ ...errors, description: "" }); }}
            placeholder="Provide details so the school team can help you quickly"
            style={{ width: "100%", minHeight: 110, border: "1px solid #cbd5e1", borderRadius: 9, padding: "9px 12px", font: "inherit", fontSize: 13, resize: "vertical", outline: "none" }}
          />
          {errors.description && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.description}</span>}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Attachment (Optional)</label>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <Button type="button" variant="secondary" icon={<Paperclip size={13} />} onClick={() => fileRef.current?.click()}>
              Choose Files
            </Button>
            <span style={{ fontSize: 12, color: "#64748b" }}>Local preview only; nothing is uploaded to a server.</span>
            <input ref={fileRef} type="file" multiple hidden onChange={handleFiles} />
          </div>
          {attachments.length > 0 && (
            <div style={{ display: "grid", gap: 7, marginTop: 4 }}>
              {attachments.map((f) => (
                <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 10, border: "1px solid #e2e8f0", borderRadius: 8, padding: 8, background: "#f8fafc" }}>
                  {f.url ? (
                    <img src={f.url} alt={f.name} style={{ width: 44, height: 38, objectFit: "cover", borderRadius: 5 }} />
                  ) : (
                    <FileText size={18} color="#64748b" />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: "#17365d", overflowWrap: "anywhere" }}>{f.name}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{f.size}</div>
                  </div>
                  <button type="button" onClick={() => removeFile(f.id)} aria-label="Remove file" style={{ border: 0, background: "transparent", color: "#dc2626", cursor: "pointer", padding: 4 }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 12, borderTop: "1px solid #edf2f7" }}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => { setForm({ category: "", department: "", priority: "Medium", subject: "", description: "" }); setAttachments([]); setErrors({}); }}
          >
            Reset
          </Button>
          <Button type="submit" variant="primary" icon={<Send size={14} />}>
            Submit Ticket
          </Button>
        </div>
      </form>

      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => { if (e.target === e.currentTarget) setConfirmOpen(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}
        >
          <div style={{ width: "min(100%, 460px)", background: "#fff", borderRadius: 14, padding: 22, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "#17365d" }}>Submit Demo Ticket?</h3>
              <button type="button" onClick={() => setConfirmOpen(false)} style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: 12, fontSize: 12.5, color: "#334155", display: "grid", gap: 4, marginBottom: 16 }}>
              <div><strong>Ticket Number:</strong> {ticketNo}</div>
              <div><strong>Category:</strong> {form.category}</div>
              <div><strong>Department:</strong> {form.department}</div>
              <div><strong>Priority:</strong> {form.priority}</div>
              <div><strong>Subject:</strong> {form.subject}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" icon={<CheckCircle2 size={14} />} onClick={confirmSubmit}>Confirm Submit</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
