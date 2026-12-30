import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Eye,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Save,
  Send,
  Settings2,
  Shield,
  ShieldAlert,
} from "lucide-react";
import { Button, ConfirmModal, Input, Select, Textarea, ToastNotification } from "../../components/ui/index.js";
import { getAutomationRules } from "../../data/notificationAutomationStore.js";
import {
  EMAIL_PROVIDERS,
  LANGUAGES,
  PERMISSION_ROLES,
  PERMISSION_ROWS,
  SMS_PROVIDERS,
  TIMEZONES,
  WHATSAPP_PROVIDERS,
  getCommunicationSettings,
  saveCommunicationSettings,
  validateCommunicationSettings,
} from "../../data/communicationSettingsStore.js";

const TABS = [
  { id: "general", label: "General Settings" },
  { id: "sms", label: "SMS Configuration" },
  { id: "whatsapp", label: "WhatsApp Configuration" },
  { id: "email", label: "Email Configuration" },
  { id: "inApp", label: "In-app Notifications" },
  { id: "permissions", label: "Communication Permissions" },
];

export default function CommunicationSettingsPage({
  activeSchool = null,
  activeBranch = null,
  user = null,
}) {
  const navigate = useNavigate();
  const isBlocked = user?.role === "PARENT_STUDENT";
  const isTeacher = user?.role === "TEACHER";
  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchName = activeBranch?.name || "Main Campus";

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
    }),
    [activeSchool?.id, activeBranch?.id]
  );

  const [tab, setTab] = useState("general");
  const [form, setForm] = useState(() => getCommunicationSettings(scope, schoolName, branchName));
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState([]);
  const [toast, setToast] = useState(null);
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [disableWarn, setDisableWarn] = useState(null); // { channelKey, label, count, onConfirm }

  // Reload settings when school or branch changes
  useEffect(() => {
    setForm(getCommunicationSettings(scope, schoolName, branchName));
    setDirty(false);
    setErrors([]);
  }, [scope.schoolId, scope.branchId, schoolName, branchName]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const updateSection = (section, patch) => {
    setForm((prev) => ({ ...prev, [section]: { ...prev[section], ...patch } }));
    setDirty(true);
  };

  const countAutomationRulesUsing = (channelId) => {
    try {
      return getAutomationRules().filter((r) => r.enabled && r.channels?.[channelId]).length;
    } catch {
      return 0;
    }
  };

  const handleToggleChannel = (section, channelId, label, nextVal) => {
    if (!nextVal) {
      const usedCount = countAutomationRulesUsing(channelId);
      if (usedCount > 0) {
        setDisableWarn({
          label,
          count: usedCount,
          onConfirm: () => {
            setForm((prev) => ({
              ...prev,
              [section]: { ...prev[section], enabled: false },
              general: {
                ...prev.general,
                defaultChannels: (prev.general.defaultChannels || []).filter((c) => c !== channelId),
              },
            }));
            setDirty(true);
            setDisableWarn(null);
          },
        });
        return;
      }
      setForm((prev) => ({
        ...prev,
        [section]: { ...prev[section], enabled: false },
        general: {
          ...prev.general,
          defaultChannels: (prev.general.defaultChannels || []).filter((c) => c !== channelId),
        },
      }));
      setDirty(true);
      return;
    }
    updateSection(section, { enabled: true });
  };

  const toggleDefaultChannel = (chId) => {
    const isEnabled =
      chId === "SMS" ? form.sms.enabled : chId === "WHATSAPP" ? form.whatsapp.enabled : chId === "EMAIL" ? form.email.enabled : form.inApp.enabled;
    if (!isEnabled) {
      setToast({ type: "error", message: `Enable ${chId.replace("_", "-")} first before making it a default channel.` });
      return;
    }
    const cur = form.general.defaultChannels || [];
    const next = cur.includes(chId) ? cur.filter((x) => x !== chId) : [...cur, chId];
    updateSection("general", { defaultChannels: next });
  };

  const handleSave = () => {
    const errs = validateCommunicationSettings(form);
    setErrors(errs);
    if (errs.length) {
      setToast({ type: "error", message: errs[0] });
      return;
    }
    try {
      const saved = saveCommunicationSettings(scope, form, user);
      setForm(saved);
      setDirty(false);
      setToast({ type: "success", message: "Communication settings saved (non-sensitive preferences only)." });
    } catch (e) {
      setToast({ type: "error", message: e.message });
    }
  };

  const simulateTest = (label, isSend = false) => {
    setToast({
      type: "success",
      message: isSend
        ? `[Demo Simulation] Sample ${label} test queued — no real message was sent.`
        : `[Demo Simulation] ${label} configuration format checked locally. Live provider verification requires backend integration.`,
    });
  };

  if (isBlocked) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", padding: 56 }}>
        <ShieldAlert size={36} color="#DC2626" style={{ marginBottom: 10 }} />
        <h2 style={{ margin: "0 0 6px", color: "#17365D" }}>Access Restricted</h2>
        <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
          Communication Settings are available only to authorised school administrators.
        </p>
      </div>
    );
  }

  const channelCards = [
    { id: "sms", label: "SMS", Icon: MessageSquare, enabled: form.sms.enabled, provider: form.sms.provider, status: form.sms.enabled ? "Demo Simulation" : "Not Connected" },
    { id: "whatsapp", label: "WhatsApp", Icon: MessageCircle, enabled: form.whatsapp.enabled, provider: form.whatsapp.provider, status: form.whatsapp.enabled ? "Demo Simulation" : "Not Connected" },
    { id: "email", label: "Email", Icon: Mail, enabled: form.email.enabled, provider: form.email.provider, status: form.email.enabled ? "Demo Simulation" : "Not Connected" },
    { id: "inApp", label: "In-app Notifications", Icon: BellRing, enabled: form.inApp.enabled, provider: "Browser-local", status: form.inApp.enabled ? "Active (Local)" : "Disabled" },
  ];

  return (
    <div className="cs-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .cs-page .cs-card-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .cs-page .cs-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 960px) { .cs-page .cs-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 640px) { .cs-page .cs-card-grid, .cs-page .cs-form-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Communication Settings
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Configure channels, defaults, quiet hours, and role permissions for {schoolName} ({branchName}).
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {dirty && <span style={{ fontSize: 12, fontWeight: 600, color: "#B45309", background: "#FEF3C7", padding: "4px 10px", borderRadius: 99 }}>Unsaved changes</span>}
          <Button variant="primary" onClick={handleSave}><Save size={14} /> Save Changes</Button>
        </div>
      </div>

      {/* Security Banner */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E3A8A", fontSize: 12.5 }}>
        <Lock size={15} style={{ flexShrink: 0 }} />
        <span>
          <strong>Frontend Demo Phase:</strong> External SMS, WhatsApp, and Email providers are simulated. Sensitive credentials (API keys, tokens, SMTP passwords) are disabled and never stored in browser storage.
        </span>
      </div>

      {/* 4 Clickable Channel Status Cards */}
      <div className="cs-card-grid">
        {channelCards.map((c) => {
          const active = tab === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setTab(c.id)}
              style={{
                ...cardStyle,
                textAlign: "left",
                cursor: "pointer",
                border: active ? "2px solid #2563EB" : "1px solid var(--border)",
                background: active ? "#F8FAFF" : "#fff",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ width: 36, height: 36, borderRadius: 9, background: c.enabled ? "#DBEAFE" : "#F1F5F9", color: c.enabled ? "#1D4ED8" : "#64748B", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <c.Icon size={17} />
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: c.enabled ? "#DCFCE7" : "#F1F5F9", color: c.enabled ? "#15803D" : "#475569" }}>
                  {c.enabled ? "Enabled" : "Disabled"}
                </span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{c.label}</div>
              <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>{c.provider} · {c.status}</div>
            </button>
          );
        })}
      </div>

      {errors.length > 0 && (
        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 12.5 }}>
          <div style={{ fontWeight: 700, marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}><AlertTriangle size={14} /> Please fix the following:</div>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "1px solid var(--border)" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            style={{
              padding: "9px 14px",
              fontSize: 13,
              fontWeight: tab === t.id ? 700 : 500,
              color: tab === t.id ? "#2563EB" : "var(--muted)",
              background: "none",
              border: "none",
              borderBottom: tab === t.id ? "2.5px solid #2563EB" : "2.5px solid transparent",
              cursor: "pointer",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL */}
      {tab === "general" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={cardStyle}>
            <h3 style={secTitleStyle}><Settings2 size={15} /> School Information</h3>
            <div className="cs-form-grid">
              <div><label style={labelStyle}>School Name</label><Input value={schoolName} readOnly disabled /></div>
              <div><label style={labelStyle}>Branch</label><Input value={branchName} readOnly disabled /></div>
              <div><label style={labelStyle}>School Short Name</label><Input value={form.general.shortName} onChange={(e) => updateSection("general", { shortName: e.target.value })} /></div>
              <div><label style={labelStyle}>Default Sender Name</label><Input value={form.general.senderName} onChange={(e) => updateSection("general", { senderName: e.target.value })} /></div>
              <div><label style={labelStyle}>Default Language</label><Select value={form.general.language} onChange={(e) => updateSection("general", { language: e.target.value })}>{LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
              <div><label style={labelStyle}>School Timezone</label><Select value={form.general.timezone} onChange={(e) => updateSection("general", { timezone: e.target.value })}>{TIMEZONES.map((z) => <option key={z} value={z}>{z}</option>)}</Select></div>
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Default Communication Channels</h3>
            <p style={{ margin: "-4px 0 10px", fontSize: 12, color: "var(--muted)" }}>Preselected automatically in Send Notification (only enabled channels can be selected).</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {[["SMS", form.sms.enabled], ["WHATSAPP", form.whatsapp.enabled], ["EMAIL", form.email.enabled], ["IN_APP", form.inApp.enabled]].map(([ch, en]) => {
                const checked = (form.general.defaultChannels || []).includes(ch);
                return (
                  <label key={ch} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 9, border: checked ? "1.5px solid #2563EB" : "1px solid var(--border)", background: checked ? "#EFF6FF" : en ? "#fff" : "#F8FAFC", opacity: en ? 1 : 0.6, cursor: en ? "pointer" : "not-allowed", fontSize: 13, fontWeight: 600 }}>
                    <input type="checkbox" checked={checked} disabled={!en} onChange={() => toggleDefaultChannel(ch)} />
                    {ch === "IN_APP" ? "In-app Notification" : ch}
                  </label>
                );
              })}
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Delivery Preferences</h3>
            <div className="cs-form-grid">
              {[
                ["enableScheduled", "Enable Scheduled Notifications"],
                ["enableAutomated", "Enable Automated Notifications"],
                ["enableDeliveryTracking", "Enable Delivery Tracking"],
                ["enableReadTracking", "Enable Read Tracking"],
                ["enableRetry", "Enable Failed Message Retry"],
              ].map(([k, lbl]) => (
                <ToggleRow key={k} label={lbl} checked={Boolean(form.general[k])} onChange={(v) => updateSection("general", { [k]: v })} />
              ))}
              <div><label style={labelStyle}>Maximum Retry Attempts (0–10)</label><Input type="number" min={0} max={10} value={form.general.maxRetryAttempts} onChange={(e) => updateSection("general", { maxRetryAttempts: Number(e.target.value) })} /></div>
              <div><label style={labelStyle}>Retry Interval (minutes)</label><Input type="number" min={1} max={1440} value={form.general.retryIntervalMinutes} onChange={(e) => updateSection("general", { retryIntervalMinutes: Number(e.target.value) })} /></div>
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Quiet Hours</h3>
            <div className="cs-form-grid">
              <ToggleRow label="Enable Quiet Hours (supports overnight windows)" checked={form.general.quietHoursEnabled} onChange={(v) => updateSection("general", { quietHoursEnabled: v })} />
              <ToggleRow label="Allow Emergency Notifications During Quiet Hours" checked={form.general.allowEmergencyInQuietHours} onChange={(v) => updateSection("general", { allowEmergencyInQuietHours: v })} />
              <div><label style={labelStyle}>Start Time</label><Input type="time" value={form.general.quietStart} disabled={!form.general.quietHoursEnabled} onChange={(e) => updateSection("general", { quietStart: e.target.value })} /></div>
              <div><label style={labelStyle}>End Time</label><Input type="time" value={form.general.quietEnd} disabled={!form.general.quietHoursEnabled} onChange={(e) => updateSection("general", { quietEnd: e.target.value })} /></div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SMS */}
      {tab === "sms" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h3 style={{ ...secTitleStyle, margin: 0 }}>SMS Configuration</h3>
              <span style={demoBadgeStyle}>Demo Mode</span>
            </div>
            <ToggleRow label="Enable SMS" checked={form.sms.enabled} onChange={(v) => handleToggleChannel("sms", "SMS", "SMS", v)} compact />
          </div>
          <div className="cs-form-grid">
            <div><label style={labelStyle}>Provider</label><Select value={form.sms.provider} onChange={(e) => updateSection("sms", { provider: e.target.value })}>{SMS_PROVIDERS.map((p) => <option key={p} value={p}>{p}</option>)}</Select></div>
            {form.sms.provider === "Custom Provider" && (
              <div><label style={labelStyle}>Provider Name</label><Input value={form.sms.providerName} onChange={(e) => updateSection("sms", { providerName: e.target.value })} placeholder="e.g. Local SMS Gateway" /></div>
            )}
            <div><label style={labelStyle}>API Endpoint</label><Input value={form.sms.apiEndpoint} onChange={(e) => updateSection("sms", { apiEndpoint: e.target.value })} placeholder="https://api.example.com/sms" /></div>
            <div><label style={labelStyle}>API Key (Backend Managed)</label><Input disabled value="" placeholder="Configured securely on backend" /></div>
            <div><label style={labelStyle}>Sender ID</label><Input value={form.sms.senderId} onChange={(e) => updateSection("sms", { senderId: e.target.value.toUpperCase() })} placeholder="e.g. GRNWOD" maxLength={11} /></div>
            <div><label style={labelStyle}>Default Country Code</label><Input value={form.sms.countryCode} onChange={(e) => updateSection("sms", { countryCode: e.target.value })} placeholder="+91" /></div>
            <div><label style={labelStyle}>DLT Entity ID</label><Input value={form.sms.dltEntityId} onChange={(e) => updateSection("sms", { dltEntityId: e.target.value })} placeholder="India DLT PE ID" /></div>
            <div><label style={labelStyle}>Default DLT Template ID</label><Input value={form.sms.defaultTemplateId} onChange={(e) => updateSection("sms", { defaultTemplateId: e.target.value })} placeholder="Optional" /></div>
            <ToggleRow label="Unicode Support (Hindi / Marathi)" checked={form.sms.unicodeSupport} onChange={(v) => updateSection("sms", { unicodeSupport: v })} />
          </div>
          <div style={actionRowStyle}>
            <Button variant="secondary" onClick={() => simulateTest("SMS", false)}><CheckCircle2 size={14} /> Test Configuration</Button>
            <Button variant="secondary" onClick={() => simulateTest("SMS", true)}><Send size={14} /> Send Test SMS (Demo)</Button>
            <Button variant="primary" onClick={handleSave}><Save size={14} /> Save Settings</Button>
          </div>
        </div>
      )}

      {/* TAB 3: WHATSAPP */}
      {tab === "whatsapp" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h3 style={{ ...secTitleStyle, margin: 0 }}>WhatsApp Configuration</h3>
              <span style={demoBadgeStyle}>Demo Mode</span>
            </div>
            <ToggleRow label="Enable WhatsApp" checked={form.whatsapp.enabled} onChange={(v) => handleToggleChannel("whatsapp", "WHATSAPP", "WhatsApp", v)} compact />
          </div>
          <div className="cs-form-grid">
            <div><label style={labelStyle}>Provider</label><Select value={form.whatsapp.provider} onChange={(e) => updateSection("whatsapp", { provider: e.target.value })}>{WHATSAPP_PROVIDERS.map((p) => <option key={p} value={p}>{p}</option>)}</Select></div>
            <div><label style={labelStyle}>Business Account ID</label><Input value={form.whatsapp.businessAccountId} onChange={(e) => updateSection("whatsapp", { businessAccountId: e.target.value })} placeholder="WABA ID" /></div>
            <div><label style={labelStyle}>Phone Number ID</label><Input value={form.whatsapp.phoneNumberId} onChange={(e) => updateSection("whatsapp", { phoneNumberId: e.target.value })} placeholder="Meta Phone Number ID" /></div>
            <div><label style={labelStyle}>Registered Business Number</label><Input value={form.whatsapp.businessNumber} onChange={(e) => updateSection("whatsapp", { businessNumber: e.target.value })} placeholder="+91XXXXXXXXXX" /></div>
            <div><label style={labelStyle}>Access Token (Backend Managed)</label><Input disabled value="" placeholder="Configured securely on backend" /></div>
            <div><label style={labelStyle}>API Endpoint</label><Input value={form.whatsapp.apiEndpoint} onChange={(e) => updateSection("whatsapp", { apiEndpoint: e.target.value })} placeholder="https://graph.facebook.com/v19.0" /></div>
            <div><label style={labelStyle}>Webhook URL</label><Input value={form.whatsapp.webhookUrl} onChange={(e) => updateSection("whatsapp", { webhookUrl: e.target.value })} placeholder="https://yourdomain/api/webhooks/whatsapp" /></div>
            <div><label style={labelStyle}>Webhook Verification Token (Backend Managed)</label><Input disabled value="" placeholder="Configured securely on backend" /></div>
            <div><label style={labelStyle}>Default Template Language</label><Select value={form.whatsapp.defaultTemplateLanguage} onChange={(e) => updateSection("whatsapp", { defaultTemplateLanguage: e.target.value })}><option value="en">English (en)</option><option value="hi">Hindi (hi)</option><option value="mr">Marathi (mr)</option></Select></div>
          </div>
          <div style={actionRowStyle}>
            <Button variant="secondary" onClick={() => navigate("/workspace/communication/templates")}>View Configured Templates</Button>
            <Button variant="secondary" onClick={() => simulateTest("WhatsApp", false)}><CheckCircle2 size={14} /> Test Configuration</Button>
            <Button variant="secondary" onClick={() => simulateTest("WhatsApp", true)}><Send size={14} /> Send Test Message (Demo)</Button>
            <Button variant="primary" onClick={handleSave}><Save size={14} /> Save Settings</Button>
          </div>
        </div>
      )}

      {/* TAB 4: EMAIL */}
      {tab === "email" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h3 style={{ ...secTitleStyle, margin: 0 }}>Email Configuration</h3>
              <span style={demoBadgeStyle}>Demo Mode</span>
            </div>
            <ToggleRow label="Enable Email" checked={form.email.enabled} onChange={(v) => handleToggleChannel("email", "EMAIL", "Email", v)} compact />
          </div>
          <div className="cs-form-grid">
            <div><label style={labelStyle}>Provider</label><Select value={form.email.provider} onChange={(e) => updateSection("email", { provider: e.target.value })}>{EMAIL_PROVIDERS.map((p) => <option key={p} value={p}>{p}</option>)}</Select></div>
            <div><label style={labelStyle}>Encryption</label><Select value={form.email.encryption} onChange={(e) => updateSection("email", { encryption: e.target.value })}><option value="STARTTLS">STARTTLS</option><option value="TLS">TLS / SSL</option></Select></div>
            <div><label style={labelStyle}>SMTP Host</label><Input value={form.email.smtpHost} onChange={(e) => updateSection("email", { smtpHost: e.target.value })} placeholder="smtp.example.com" /></div>
            <div><label style={labelStyle}>SMTP Port</label><Input type="number" min={1} max={65535} value={form.email.smtpPort} onChange={(e) => updateSection("email", { smtpPort: e.target.value })} placeholder="587" /></div>
            <div><label style={labelStyle}>SMTP Username</label><Input value={form.email.smtpUsername} onChange={(e) => updateSection("email", { smtpUsername: e.target.value })} placeholder="noreply@school.edu" /></div>
            <div><label style={labelStyle}>SMTP Password (Backend Managed)</label><Input disabled value="" placeholder="Configured securely on backend" /></div>
            <div><label style={labelStyle}>Sender Name</label><Input value={form.email.senderName} onChange={(e) => updateSection("email", { senderName: e.target.value })} /></div>
            <div><label style={labelStyle}>Sender Email</label><Input type="email" value={form.email.senderEmail} onChange={(e) => updateSection("email", { senderEmail: e.target.value })} placeholder="noreply@school.edu" /></div>
            <div><label style={labelStyle}>Reply-To Email</label><Input type="email" value={form.email.replyToEmail} onChange={(e) => updateSection("email", { replyToEmail: e.target.value })} placeholder="office@school.edu" /></div>
            <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Default Email Signature</label><Textarea rows={3} value={form.email.signature} onChange={(e) => updateSection("email", { signature: e.target.value })} /></div>
          </div>
          <div style={actionRowStyle}>
            <Button variant="secondary" onClick={() => setEmailPreviewOpen(true)}><Eye size={14} /> Preview Email</Button>
            <Button variant="secondary" onClick={() => simulateTest("Email", false)}><CheckCircle2 size={14} /> Test Configuration</Button>
            <Button variant="secondary" onClick={() => simulateTest("Email", true)}><Send size={14} /> Send Test Email (Demo)</Button>
            <Button variant="primary" onClick={handleSave}><Save size={14} /> Save Settings</Button>
          </div>
        </div>
      )}

      {/* TAB 5: IN-APP */}
      {tab === "inApp" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <h3 style={{ ...secTitleStyle, margin: 0 }}>In-app Notification Settings</h3>
            <ToggleRow label="Enable In-app Notifications" checked={form.inApp.enabled} onChange={(v) => handleToggleChannel("inApp", "IN_APP", "In-app Notifications", v)} compact />
          </div>
          <div className="cs-form-grid">
            {[
              ["showBell", "Show Notification Bell"],
              ["showUnreadCount", "Show Unread Count Badge"],
              ["showDashboard", "Show Dashboard Notifications"],
              ["enableSound", "Enable Notification Sound"],
              ["enablePopup", "Enable Popup Notifications"],
              ["markReadOnOpen", "Mark as Read on Opening"],
              ["allowMarkAllRead", "Allow Mark All as Read"],
            ].map(([k, lbl]) => (
              <ToggleRow key={k} label={lbl} checked={Boolean(form.inApp[k])} onChange={(v) => updateSection("inApp", { [k]: v })} />
            ))}
          </div>
          <h4 style={{ margin: "18px 0 8px", fontSize: 13.5, color: "#17365D" }}>Recipient Groups</h4>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {[["ADMIN", "Administrators"], ["TEACHER", "Teachers"], ["PARENT", "Parents"], ["STUDENT", "Students"]].map(([k, lbl]) => (
              <label key={k} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "8px 14px", borderRadius: 9, border: "1px solid var(--border)", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <input type="checkbox" checked={Boolean(form.inApp.recipients?.[k])} onChange={(e) => updateSection("inApp", { recipients: { ...form.inApp.recipients, [k]: e.target.checked } })} />
                {lbl}
              </label>
            ))}
          </div>
          <div style={actionRowStyle}>
            <Button variant="primary" onClick={handleSave}><Save size={14} /> Save Settings</Button>
          </div>
        </div>
      )}

      {/* TAB 6: PERMISSIONS */}
      {tab === "permissions" && (
        <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
          <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <div>
              <h3 style={{ ...secTitleStyle, margin: 0 }}><Shield size={15} /> Communication Permissions Matrix</h3>
              <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--muted)" }}>Teachers remain restricted to their allocated classes and subjects. Server-side enforcement requires backend integration.</p>
            </div>
            <Button variant="primary" disabled={isTeacher} onClick={handleSave}><Save size={14} /> Save Matrix</Button>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 12 }}>
                <th style={{ padding: "10px 16px" }}>Permission</th>
                {PERMISSION_ROLES.map((r) => (
                  <th key={r.key} style={{ padding: "10px 16px", textAlign: "center" }}>{r.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_ROWS.map((row) => (
                <tr key={row.key} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "10px 16px", fontWeight: 500, color: "#0F172A" }}>{row.label}</td>
                  {PERMISSION_ROLES.map((role) => {
                    const checked = Boolean(form.permissions?.[role.key]?.[row.key]);
                    const locked = role.key === "SCHOOL_ADMIN" || isTeacher;
                    return (
                      <td key={role.key} style={{ padding: "10px 16px", textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={locked}
                          onChange={(e) => {
                            setForm((prev) => ({
                              ...prev,
                              permissions: {
                                ...prev.permissions,
                                [role.key]: {
                                  ...prev.permissions?.[role.key],
                                  [row.key]: e.target.checked,
                                },
                              },
                            }));
                            setDirty(true);
                          }}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Email Preview Modal */}
      {emailPreviewOpen && (
        <div style={modalOverlayStyle} onClick={() => setEmailPreviewOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D" }}>Default Email Preview</h3>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ background: "#17365D", color: "#fff", padding: "14px 18px" }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{form.email.senderName || schoolName}</div>
                <div style={{ fontSize: 11.5, opacity: 0.85 }}>{branchName} · {form.email.senderEmail || "noreply@school.edu"}</div>
              </div>
              <div style={{ padding: 18, fontSize: 13, color: "#1E293B", lineHeight: 1.6 }}>
                <p style={{ marginTop: 0 }}>Dear Parent,</p>
                <p>This is a sample email preview using your configured school sender information and signature.</p>
                <div style={{ marginTop: 14, paddingTop: 10, borderTop: "1px solid var(--border)", whiteSpace: "pre-line", color: "#475569", fontSize: 12 }}>
                  {form.email.signature}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setEmailPreviewOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {/* Disable Warning Modal */}
      <ConfirmModal
        open={Boolean(disableWarn)}
        title="Channel Used by Automation Rules"
        message={disableWarn ? `Disabling ${disableWarn.label} will affect ${disableWarn.count} active automated notification rule(s). Disable anyway?` : ""}
        confirmLabel="Disable Channel"
        onConfirm={() => disableWarn?.onConfirm()}
        onCancel={() => setDisableWarn(null)}
      />

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function ToggleRow({ label, checked, onChange, compact = false }) {
  return (
    <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: compact ? "4px 0" : "10px 12px", borderRadius: 9, border: compact ? "none" : "1px solid var(--border)", background: compact ? "transparent" : "#F8FAFC", cursor: "pointer", fontSize: 13, fontWeight: 500, color: "#0F172A" }}>
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ width: 16, height: 16, accentColor: "#2563EB" }} />
    </label>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D", display: "flex", alignItems: "center", gap: 8 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const demoBadgeStyle = { fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#FEF3C7", color: "#B45309" };
const actionRowStyle = { display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", marginTop: 16, paddingTop: 14, borderTop: "1px solid var(--border)" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
