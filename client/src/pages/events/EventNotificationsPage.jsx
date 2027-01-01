import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Eye,
  Info,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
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
import { formatDisplayDate, useEventsStore } from "../../data/eventCalendarStore.js";
import {
  EVENT_NOTIFICATION_TEMPLATES,
  NOTIFICATION_STATUSES,
  NOTIFICATION_STATUS_STYLES,
  RECIPIENT_TYPES,
  notificationActions,
  useEventNotificationsStore,
} from "../../data/eventPhase2Store.js";

const DEMO_BANNER_TEXT = "DEMO ONLY – No real SMS, Email or WhatsApp message was sent.";

export default function EventNotificationsPage({ initialEventFilter = "" }) {
  const events = useEventsStore();
  const notifications = useEventNotificationsStore();

  const [mode, setMode] = useState("list"); // list | add | view
  const [activeId, setActiveId] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [formError, setFormError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState(initialEventFilter);
  const [statusFilter, setStatusFilter] = useState("");

  // Form
  const [eventId, setEventId] = useState(initialEventFilter || "");
  const [title, setTitle] = useState("");
  const [recipientType, setRecipientType] = useState("All School");
  const [templateUsed, setTemplateUsed] = useState("");
  const [message, setMessage] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");

  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const selectedEvent = eventId ? eventById.get(eventId) : null;
  const activeRecord = notifications.find((n) => n.id === activeId) || null;

  const stats = useMemo(
    () => ({
      total: notifications.length,
      draft: notifications.filter((n) => n.status === "Draft").length,
      ready: notifications.filter((n) => n.status === "Ready to Send").length,
      sent: notifications.filter((n) => n.status === "Demo Sent").length,
    }),
    [notifications]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notifications]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((n) => {
        if (eventFilter && n.eventId !== eventFilter) return false;
        if (statusFilter && n.status !== statusFilter) return false;
        if (q) {
          const ev = eventById.get(n.eventId);
          const hay = `${n.id} ${n.title} ${ev?.name || ""} ${n.recipientType} ${n.message}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [notifications, search, eventFilter, statusFilter, eventById]);

  function openNew() {
    setEventId(eventFilter || "");
    setTitle("");
    setRecipientType("All School");
    setTemplateUsed("");
    setMessage("");
    setScheduledAt("");
    setFormError("");
    setPreviewOpen(false);
    setMode("add");
  }

  function applyTemplate(tpl) {
    const ev = eventById.get(eventId);
    const evName = ev?.name || "School Event";
    const evDate = ev ? formatDisplayDate(ev.date) : "scheduled date";
    const evVenue = ev?.venue || "school campus";
    setTemplateUsed(tpl.label);
    setTitle(tpl.title.replaceAll("{eventName}", evName));
    setMessage(
      tpl.body
        .replaceAll("{eventName}", evName)
        .replaceAll("{eventDate}", evDate)
        .replaceAll("{venue}", evVenue)
    );
    setFormError("");
  }

  function validateForm() {
    if (!eventId) {
      setFormError("Please select an Event.");
      return false;
    }
    if (!title.trim() || !message.trim()) {
      setFormError("Notification Title and Message Content are required.");
      return false;
    }
    setFormError("");
    return true;
  }

  function saveDraft() {
    if (!validateForm()) return;
    const res = notificationActions.addNotification({
      eventId,
      title,
      recipientType,
      recipientDetail: recipientType,
      templateUsed: templateUsed || "Custom Message",
      message,
      scheduledAt,
      status: "Draft",
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setToast(`Notification saved as Draft (${res.record.id}).`);
    setMode("list");
  }

  function handleConfirmDemoSend() {
    if (!validateForm()) return;
    const res = notificationActions.addNotification({
      eventId,
      title,
      recipientType,
      recipientDetail: recipientType,
      templateUsed: templateUsed || "Custom Message",
      message,
      scheduledAt,
      status: "Demo Sent",
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setPreviewOpen(false);
    setMode("list");
    setToast(DEMO_BANNER_TEXT);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#FFF7ED", color: "#EA580C", border: "1px solid #FED7AA", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <BellRing size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Event Notifications
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Draft event announcements, preview templates, and review demo sending history.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <button
            type="button"
            onClick={openNew}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
          >
            <Plus size={16} /> New Notification
          </button>
        ) : (
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={() => setMode("list")}>
            Back to History
          </Button>
        )}
      </div>

      {/* Prominent Demo Banner */}
      <div role="note" style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E3A8A", fontSize: 13.5 }}>
        <Info size={18} style={{ flexShrink: 0 }} />
        <span><strong>{DEMO_BANNER_TEXT}</strong></span>
      </div>

      {/* LIST MODE */}
      {mode === "list" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
            {[
              { label: "Total Notifications", value: stats.total, color: "#2563EB" },
              { label: "Draft Notifications", value: stats.draft, color: "#D97706" },
              { label: "Ready to Send", value: stats.ready, color: "#7C3AED" },
              { label: "Demo Sent", value: stats.sent, color: "#16A34A" },
            ].map((c) => (
              <div key={c.label} className="ps-card" style={{ padding: "14px 16px", borderTop: `3px solid ${c.color}` }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>{c.label}</div>
                <div style={{ fontSize: 26, fontWeight: 800, color: "var(--heading)", marginTop: 4 }}>{c.value}</div>
              </div>
            ))}
          </div>

          <section className="ps-card" style={{ padding: 14 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 300 }}>
                <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ID, title, or event..." style={{ paddingLeft: 34 }} />
              </div>
              <Select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} style={{ width: 200 }}>
                <option value="">All Events</option>
                {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 160 }}>
                <option value="">All Statuses</option>
                {NOTIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setEventFilter(""); setStatusFilter(""); }}>
                Reset
              </Button>
            </div>
          </section>

          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 880 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ID</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>EVENT NAME</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>TITLE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>RECIPIENT TYPE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>DATE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STATUS</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>No notifications found.</td></tr>
                  ) : (
                    filtered.map((n) => {
                      const ev = eventById.get(n.eventId);
                      const st = NOTIFICATION_STATUS_STYLES[n.status] || { tone: "neutral" };
                      return (
                        <tr key={n.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap", fontSize: 12.5, fontWeight: 700, color: "var(--text-secondary)" }}>{n.id}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}><strong style={{ color: "var(--heading)" }}>{ev?.name || n.eventId}</strong></td>
                          <td style={{ padding: "12px 14px", maxWidth: 260 }}>{n.title}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{n.recipientType}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{formatDisplayDate(n.date)}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}><StatusBadge tone={st.tone}>{n.status}</StatusBadge></td>
                          <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => { setActiveId(n.id); setMode("view"); }}>
                              View
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* CREATE NOTIFICATION */}
      {mode === "add" && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.3fr) minmax(280px, 0.85fr)", gap: 16, alignItems: "start" }} className="ps-evntf-grid">
          <style>{`@media (max-width: 960px) { .ps-evntf-grid { grid-template-columns: 1fr !important; } }`}</style>

          <section className="ps-card" style={{ padding: 20, display: "grid", gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>Create Notification</h2>

            {formError && (
              <div role="alert" style={{ padding: "10px 12px", borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
                {formError}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <FormField label="Select Event" required>
                <Select value={eventId} onChange={(e) => setEventId(e.target.value)}>
                  <option value="">Choose an event...</option>
                  {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name} ({formatDisplayDate(ev.date)})</option>)}
                </Select>
              </FormField>
              <FormField label="Recipient Type" required>
                <Select value={recipientType} onChange={(e) => setRecipientType(e.target.value)}>
                  {RECIPIENT_TYPES.map((rt) => <option key={rt} value={rt}>{rt}</option>)}
                </Select>
              </FormField>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>Message Template</span>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {EVENT_NOTIFICATION_TEMPLATES.map((tpl) => {
                  const active = templateUsed === tpl.label;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      style={{
                        padding: "6px 11px",
                        borderRadius: 999,
                        border: active ? "1.5px solid #2563EB" : "1px solid var(--border-strong)",
                        background: active ? "#EFF6FF" : "var(--surface-secondary)",
                        color: active ? "#1D4ED8" : "var(--heading)",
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

            <FormField label="Notification Title" required>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Reminder: Annual Day Celebration" />
            </FormField>

            <FormField label="Message Content" required>
              <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Enter message content or choose a template above..." />
            </FormField>

            <FormField label="Scheduled Date & Time (Optional)">
              <Input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} style={{ maxWidth: 260 }} />
            </FormField>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14, flexWrap: "wrap" }}>
              <Button variant="secondary" icon={<Save size={14} />} onClick={saveDraft}>Save Draft</Button>
              <button
                type="button"
                onClick={() => { if (validateForm()) setPreviewOpen(true); }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: 0, background: "#7C3AED", color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}
              >
                <Eye size={15} /> Preview
              </button>
              <button
                type="button"
                onClick={() => { if (validateForm()) setPreviewOpen(true); }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}
              >
                <Send size={15} /> Confirm Demo Send
              </button>
            </div>
          </section>

          {/* Live Preview */}
          <section className="ps-card" style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Live Message Preview</h3>
              <StatusBadge tone="amber">Demo Only</StatusBadge>
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 8, fontSize: 13.5 }}>
              <div><strong>Event:</strong> {selectedEvent?.name || "—"}</div>
              <div><strong>Recipient:</strong> {recipientType}</div>
              <div><strong>Title:</strong> {title || "—"}</div>
              {scheduledAt && <div><strong>Scheduled:</strong> {scheduledAt.replace("T", " ")}</div>}
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 8, whiteSpace: "pre-wrap", minHeight: 80 }}>
                {message || "Message preview appears here as you type..."}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* VIEW HISTORY DETAIL */}
      {mode === "view" && activeRecord && (
        <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--text-secondary)" }}>{activeRecord.id}</div>
              <h2 style={{ margin: "2px 0 0", fontSize: 21, fontWeight: 700, color: "var(--heading)" }}>{activeRecord.title}</h2>
            </div>
            <StatusBadge tone={NOTIFICATION_STATUS_STYLES[activeRecord.status]?.tone || "neutral"}>{activeRecord.status}</StatusBadge>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            <ReadBox label="Event" value={eventById.get(activeRecord.eventId)?.name || activeRecord.eventId} />
            <ReadBox label="Recipient Type" value={activeRecord.recipientType} />
            <ReadBox label="Template Used" value={activeRecord.templateUsed || "Custom"} />
            <ReadBox label="Date" value={formatDisplayDate(activeRecord.date)} />
          </div>
          <ReadBox label="Message Content" value={activeRecord.message} />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            {(activeRecord.status === "Draft" || activeRecord.status === "Ready to Send") && (
              <>
                <Button
                  variant="danger"
                  onClick={() => {
                    notificationActions.updateStatus(activeRecord.id, "Cancelled");
                    setToast("Notification cancelled.");
                  }}
                >
                  Cancel Notification
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    notificationActions.updateStatus(activeRecord.id, "Demo Sent");
                    setToast(DEMO_BANNER_TEXT);
                  }}
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 15px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}
                >
                  <CheckCircle2 size={15} /> Confirm Demo Send
                </button>
              </>
            )}
            <Button variant="secondary" onClick={() => setMode("list")}>Back to History</Button>
          </div>
        </section>
      )}

      {/* Confirm Demo Send Modal */}
      {previewOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setPreviewOpen(false)}>
          <div className="ps-modal" style={{ width: "min(100%, 540px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--heading)" }}>Preview &amp; Confirm Demo Send</h3>
              <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={() => setPreviewOpen(false)} />
            </div>
            <div style={{ padding: "10px 12px", borderRadius: 8, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E3A8A", fontSize: 13, marginBottom: 12 }}>
              <strong>{DEMO_BANNER_TEXT}</strong>
            </div>
            <div style={{ display: "grid", gap: 8, padding: 12, borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)", fontSize: 13.5 }}>
              <div><strong>Event:</strong> {selectedEvent?.name || "—"}</div>
              <div><strong>Recipient:</strong> {recipientType}</div>
              <div><strong>Title:</strong> {title}</div>
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 8, whiteSpace: "pre-wrap" }}>{message}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setPreviewOpen(false)}>Back</Button>
              <button
                type="button"
                onClick={handleConfirmDemoSend}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 15px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 13.5, cursor: "pointer" }}
              >
                <CheckCircle2 size={15} /> Confirm Demo Send
              </button>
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
      <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--heading)", marginTop: 3, whiteSpace: "pre-wrap" }}>{value}</div>
    </div>
  );
}
