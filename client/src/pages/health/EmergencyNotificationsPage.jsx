import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Info,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Send,
  Siren,
  X,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import StudentPicker from "../../components/health/StudentPicker.jsx";
import {
  HEALTH_CLASSES,
  NOTIFICATION_TARGET_TYPES,
  NOTIFICATION_TEMPLATES,
  STAFF_GROUPS,
  formatStudentName,
  healthActions,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";

const EMPTY_FORM = {
  targetType: "Student's Parent",
  studentId: "",
  classTarget: "Class 5",
  staffTarget: "All Staff",
  templateTitle: "",
  subject: "",
  message: "",
  sentBy: "Admin Desk",
};

const TARGET_TONE = {
  "Student's Parent": "blue",
  Class: "indigo",
  Staff: "purple",
};

export default function EmergencyNotificationsPage({ autoOpenAdd = false, onAddNewStudent }) {
  const { students, notifications } = useHealthSafetyStore();
  const [mode, setMode] = useState(autoOpenAdd ? "add" : "list"); // list | add | view
  const [activeId, setActiveId] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [targetFilter, setTargetFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const selectedStudent = form.studentId ? studentById.get(form.studentId) : null;

  const targetLabel = useMemo(() => {
    if (form.targetType === "Student's Parent") {
      if (!selectedStudent) return "";
      return `${formatStudentName(selectedStudent)} (${selectedStudent.className}${selectedStudent.division ? ` · Div ${selectedStudent.division}` : ""})`;
    }
    if (form.targetType === "Class") return form.classTarget.trim();
    return form.staffTarget.trim();
  }, [form.targetType, form.classTarget, form.staffTarget, selectedStudent]);

  const activeRecord = useMemo(
    () => notifications.find((n) => n.id === activeId) || null,
    [notifications, activeId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notifications]
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
      .filter((item) => {
        if (targetFilter && item.targetType !== targetFilter) return false;
        if (dateFilter && item.date !== dateFilter) return false;
        if (q) {
          const hay = `${item.targetLabel} ${item.targetType} ${item.subject} ${item.message} ${item.sentBy}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [notifications, search, targetFilter, dateFilter]);

  function openComposer() {
    setForm({ ...EMPTY_FORM });
    setConfirmOpen(false);
    setError("");
    setMode("add");
  }

  function openView(item) {
    setActiveId(item.id);
    setError("");
    setMode("view");
  }

  function backToList() {
    setConfirmOpen(false);
    setError("");
    setMode("list");
  }

  function applyTemplate(tpl) {
    const label = targetLabel || (form.targetType === "Student's Parent" ? "the student" : form.targetType === "Class" ? "your class" : "all staff");
    setForm((prev) => ({
      ...prev,
      templateTitle: tpl.label,
      subject: tpl.subject,
      message: tpl.body.replace("{target}", label),
    }));
    setError("");
  }

  function handleOpenConfirm(e) {
    e.preventDefault();
    setError("");
    if (form.targetType === "Student's Parent" && !form.studentId) {
      setError("Please search and select a student.");
      return;
    }
    if (form.targetType === "Class" && !form.classTarget.trim()) {
      setError("Please enter a class name.");
      return;
    }
    if (form.targetType === "Staff" && !form.staffTarget.trim()) {
      setError("Please enter a staff group or name.");
      return;
    }
    if (!form.subject.trim() || !form.message.trim()) {
      setError("Subject and message are required.");
      return;
    }
    setConfirmOpen(true);
  }

  function handleConfirmSend() {
    healthActions.addNotification({
      targetType: form.targetType,
      studentId: form.targetType === "Student's Parent" ? form.studentId : "",
      targetLabel,
      templateTitle: form.templateTitle || "Custom Alert",
      subject: form.subject.trim(),
      message: form.message.trim(),
      sentBy: form.sentBy.trim() || "Admin Desk",
    });
    setConfirmOpen(false);
    setMode("list");
    setToast("Notification saved to history. Demo only - no message was sent.");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#FFF7ED", color: "#EA580C", border: "1px solid #FED7AA", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <Siren size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Emergency Notifications
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Prepare alerts using ready templates, preview recipients, and review sent history.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={openComposer}>
            New Notification
          </Button>
        ) : (
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={backToList}>
            Back to History
          </Button>
        )}
      </div>

      {/* Prominent Demo Banner */}
      <div
        role="note"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "11px 14px",
          borderRadius: 10,
          background: "#EFF6FF",
          border: "1px solid #BFDBFE",
          color: "#1E3A8A",
          fontSize: 13.5,
        }}
      >
        <Info size={18} style={{ flexShrink: 0 }} />
        <span>
          <strong>Demo only - no message was sent.</strong> Notifications are logged in browser demo history only (no SMS or email is dispatched). Sent history cannot be edited.
        </span>
      </div>

      {/* HISTORY LIST */}
      {mode === "list" && (
        <>
          <section className="ps-card" style={{ padding: 14 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 320 }}>
                <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search recipient, subject, or message..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select value={targetFilter} onChange={(e) => setTargetFilter(e.target.value)} style={{ width: 175 }}>
                <option value="">All Recipients</option>
                {NOTIFICATION_TARGET_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} style={{ width: 160 }} />
              <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setTargetFilter(""); setDateFilter(""); }}>
                Reset
              </Button>
            </div>
          </section>

          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 860 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>SENT AT</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>SEND TO</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>RECIPIENT</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>SUBJECT</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STATUS</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>No data found</td></tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{item.sentAt}</td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone={TARGET_TONE[item.targetType] || "blue"}>{item.targetType}</StatusBadge>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <strong style={{ color: "var(--heading)" }}>{item.targetLabel}</strong>
                        </td>
                        <td style={{ padding: "12px 14px", maxWidth: 260 }}>{item.subject}</td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone="amber">{item.status}</StatusBadge>
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => openView(item)}>
                            View
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* COMPOSER MODE */}
      {mode === "add" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.35fr) minmax(280px, 0.85fr)", gap: 16, alignItems: "start" }} className="ps-notify-grid">
          <style>{`@media (max-width: 980px) { .ps-notify-grid { grid-template-columns: 1fr !important; } }`}</style>

          <section className="ps-card" style={{ padding: 20 }}>
            <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
              New Notification (Demo)
            </h2>

            {error && (
              <div role="alert" style={{ padding: "10px 12px", marginBottom: 14, borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
                {error}
              </div>
            )}

            <form onSubmit={handleOpenConfirm} style={{ display: "grid", gap: 14 }}>
              {/* Send To Type Selector */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                  Send To <span style={{ color: "#DC2626" }}>*</span>
                </span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {NOTIFICATION_TARGET_TYPES.map((t) => {
                    const active = form.targetType === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setForm({ ...form, targetType: t, studentId: "" })}
                        style={{
                          padding: "8px 14px",
                          borderRadius: 9,
                          border: active ? "1.5px solid var(--primary)" : "1px solid var(--border-strong)",
                          background: active ? "var(--primary-soft)" : "#ffffff",
                          color: active ? "var(--primary)" : "var(--text-primary)",
                          fontWeight: active ? 700 : 500,
                          fontSize: 13.5,
                          cursor: "pointer",
                        }}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recipient Field */}
              {form.targetType === "Student's Parent" && (
                <StudentPicker
                  label="Student (for parent notification)"
                  value={form.studentId}
                  onChange={(studentId) => setForm({ ...form, studentId })}
                  onAddNewStudent={(name) => onAddNewStudent?.(name)}
                />
              )}

              {form.targetType === "Class" && (
                <FormField label="Class" required>
                  <Input
                    list="hs-notify-classes"
                    value={form.classTarget}
                    onChange={(e) => setForm({ ...form, classTarget: e.target.value })}
                    placeholder="e.g. Class 5"
                  />
                  <datalist id="hs-notify-classes">
                    <option value="All Classes" />
                    {HEALTH_CLASSES.map((c) => <option key={c} value={c} />)}
                  </datalist>
                </FormField>
              )}

              {form.targetType === "Staff" && (
                <FormField label="Staff Group / Name" required>
                  <Input
                    list="hs-notify-staff"
                    value={form.staffTarget}
                    onChange={(e) => setForm({ ...form, staffTarget: e.target.value })}
                    placeholder="e.g. All Staff, Teachers, Bus Drivers"
                  />
                  <datalist id="hs-notify-staff">
                    {STAFF_GROUPS.map((g) => <option key={g} value={g} />)}
                  </datalist>
                </FormField>
              )}

              {/* Ready Message Templates */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                  Ready Message Templates
                </span>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {NOTIFICATION_TEMPLATES.map((tpl) => {
                    const selected = form.templateTitle === tpl.label;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        style={{
                          padding: "6px 11px",
                          borderRadius: 999,
                          border: selected ? "1px solid var(--primary)" : "1px solid var(--border-strong)",
                          background: selected ? "var(--primary-soft)" : "var(--surface-secondary)",
                          color: selected ? "var(--primary)" : "var(--heading)",
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {tpl.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <FormField label="Subject" required>
                <Input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Enter notification subject"
                />
              </FormField>

              <FormField label="Message" required>
                <Textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Write your message or pick a template above..."
                />
              </FormField>

              <FormField label="Prepared By">
                <Input
                  value={form.sentBy}
                  onChange={(e) => setForm({ ...form, sentBy: e.target.value })}
                  placeholder="e.g. Admin Desk"
                />
              </FormField>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                <Button variant="secondary" onClick={backToList}>Cancel</Button>
                <Button type="submit" variant="primary" icon={<Send size={15} />}>
                  Preview &amp; Confirm
                </Button>
              </div>
            </form>
          </section>

          {/* Live Preview Card */}
          <section className="ps-card" style={{ padding: 18, position: "sticky", top: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Live Preview</h3>
              <StatusBadge tone="amber">Demo only</StatusBadge>
            </div>
            <div style={{ padding: 14, borderRadius: 10, border: "1px solid var(--border)", background: "var(--surface-secondary)", display: "flex", flexDirection: "column", gap: 8, fontSize: 13.5 }}>
              <div><strong style={{ color: "var(--text-secondary)" }}>Send To:</strong> {form.targetType}</div>
              <div><strong style={{ color: "var(--text-secondary)" }}>Recipient:</strong> {targetLabel || "—"}</div>
              <div><strong style={{ color: "var(--text-secondary)" }}>Subject:</strong> {form.subject || "—"}</div>
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 8, whiteSpace: "pre-wrap", color: "var(--heading)", minHeight: 80 }}>
                {form.message || "Your message preview will appear here."}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-muted)", borderTop: "1px solid var(--border)", paddingTop: 8 }}>
                Prepared by: {form.sentBy || "Admin Desk"}
              </div>
            </div>
            <div style={{ marginTop: 12, fontSize: 12.5, color: "#1E3A8A", background: "#EFF6FF", padding: "9px 11px", borderRadius: 8, border: "1px solid #BFDBFE" }}>
              Demo only - no message was sent.
            </div>
          </section>
        </div>
      )}

      {/* VIEW (READ-ONLY — CANNOT BE EDITED) */}
      {mode === "view" && activeRecord && (
        <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--heading)" }}>
                {activeRecord.subject}
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                Logged on {activeRecord.sentAt} by <strong>{activeRecord.sentBy}</strong>
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <StatusBadge tone={TARGET_TONE[activeRecord.targetType] || "blue"}>{activeRecord.targetType}</StatusBadge>
              <StatusBadge tone="amber">{activeRecord.status}</StatusBadge>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderRadius: 9, background: "#FEF3C7", border: "1px solid #FDE68A", color: "#92400E", fontSize: 13 }}>
            <Lock size={15} />
            <span>Sent history is read-only and cannot be edited. <strong>Demo only - no message was sent.</strong></span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <ReadBox label="Send To" value={activeRecord.targetType} />
            <ReadBox label="Recipient" value={activeRecord.targetLabel} />
            <ReadBox label="Template Used" value={activeRecord.templateTitle || "Custom Alert"} />
            <ReadBox label="Logged Time" value={activeRecord.sentAt} />
          </div>

          <ReadBox label="Message Body" value={activeRecord.message} />

          <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <Button variant="secondary" onClick={backToList}>Back to History</Button>
          </div>
        </section>
      )}

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setConfirmOpen(false)}
        >
          <div className="ps-modal" style={{ width: "min(100%, 540px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--heading)" }}>Confirm Notification</h3>
              <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={() => setConfirmOpen(false)} />
            </div>
            <div style={{ padding: "10px 12px", borderRadius: 8, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E3A8A", fontSize: 13, marginBottom: 12 }}>
              <strong>Demo only - no message was sent.</strong> This entry will be saved as a read-only demo log.
            </div>
            <div style={{ display: "grid", gap: 8, fontSize: 13.5, padding: 12, borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
              <div><strong>Send To:</strong> {form.targetType}</div>
              <div><strong>Recipient:</strong> {targetLabel}</div>
              <div><strong>Subject:</strong> {form.subject}</div>
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 8, whiteSpace: "pre-wrap" }}>{form.message}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Back to Edit</Button>
              <Button variant="primary" icon={<CheckCircle2 size={15} />} onClick={handleConfirmSend}>
                Confirm (Demo)
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReadBox({ label, value }) {
  return (
    <div style={{ padding: "11px 13px", borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
      <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
        {label}
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--heading)", marginTop: 3, whiteSpace: "pre-wrap" }}>
        {value}
      </div>
    </div>
  );
}
