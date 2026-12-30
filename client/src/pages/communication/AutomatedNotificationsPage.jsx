import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  History,
  Play,
  RotateCcw,
  Save,
  Search,
  Settings,
  XCircle,
  Zap,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getEnrolledStudents } from "../../data/studentDirectoryStore.js";
import {
  AUTOMATION_MODULES,
  getAutomationRules,
  getAutomationSummary,
  setAllAutomationsEnabled,
  subscribeAutomationStore,
  updateAutomationRule,
} from "../../data/notificationAutomationStore.js";
import { triggerAutomationEvent } from "../../services/notificationAutomationService.js";

const CHANNELS = [
  ["SMS", "SMS"],
  ["WHATSAPP", "WhatsApp"],
  ["EMAIL", "Email"],
  ["IN_APP", "In-app"],
];

export default function AutomatedNotificationsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  user = null,
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const [expanded, setExpanded] = useState(() =>
    Object.fromEntries(AUTOMATION_MODULES.map((m) => [m.id, m.id === "ATTENDANCE" || m.id === "COMMUNICATION"]))
  );

  // Filters
  const [search, setSearch] = useState("");
  const [filterModule, setFilterModule] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");

  // Drawer
  const [editingRule, setEditingRule] = useState(null);
  const [testStudentId, setTestStudentId] = useState("");
  const [testResult, setTestResult] = useState(null);
  const [bulkConfirm, setBulkConfirm] = useState(null); // true | false
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeAutomationStore(() => setTick((v) => v + 1)), []);

  const rules = useMemo(() => getAutomationRules(), [tick]);
  const summary = useMemo(() => getAutomationSummary(), [tick]);
  const students = useMemo(() => getEnrolledStudents().filter((s) => s.status === "Active"), [tick]);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, activeYear?.id]
  );

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AUTOMATION_MODULES.filter((m) => filterModule === "ALL" || m.id === filterModule)
      .map((m) => {
        const list = rules.filter((r) => {
          if (r.module !== m.id) return false;
          if (filterStatus === "ACTIVE" && (!r.enabled || !r.integrationReady)) return false;
          if (filterStatus === "DISABLED" && (r.enabled || !r.integrationReady)) return false;
          if (filterStatus === "PENDING" && r.integrationReady) return false;
          if (q && !`${r.label} ${m.label}`.toLowerCase().includes(q)) return false;
          return true;
        });
        return { ...m, rules: list, enabledCount: list.filter((r) => r.enabled && r.integrationReady).length };
      })
      .filter((m) => m.rules.length > 0);
  }, [rules, search, filterModule, filterStatus]);

  const handleToggleChannel = (rule, chKey) => {
    if (!rule.integrationReady) return;
    updateAutomationRule(rule.key, {
      channels: { ...rule.channels, [chKey]: !rule.channels[chKey] },
    });
  };

  const handleSaveDrawer = () => {
    if (!editingRule) return;
    updateAutomationRule(editingRule.key, editingRule);
    setToast({ type: "success", message: `Saved rule "${editingRule.label}".` });
    setEditingRule(null);
  };

  const handleTestNotification = () => {
    if (!editingRule) return;
    const stu = students.find((s) => s.id === testStudentId) || students[0];
    if (!stu) {
      setTestResult({ ok: false, message: "No active enrolled students found for test." });
      return;
    }
    const chs = Object.entries(editingRule.channels || {}).filter(([, v]) => v).map(([k]) => k);
    if (!chs.length) {
      setTestResult({ ok: false, message: "Enable at least one channel before testing." });
      return;
    }
    const res = triggerAutomationEvent({
      eventKey: editingRule.key,
      sourceRecordId: `test-${Date.now()}`,
      recipients: [
        {
          id: `parent:${stu.id}`,
          baseId: stu.id,
          name: stu.parentName || `Parent of ${stu.name}`,
          kind: "PARENT",
          smsEligible: Boolean(stu.mobile && stu.mobile !== "—"),
          whatsappEligible: Boolean(stu.mobile && stu.mobile !== "—"),
          emailEligible: Boolean(stu.email),
          inAppEligible: true,
        },
      ],
      variables: {
        "{StudentName}": stu.name,
        "{ParentName}": stu.parentName || "Parent",
        "{Class}": stu.className,
        "{Section}": stu.section,
        "{AdmissionNo}": stu.admissionNo,
        "{SchoolName}": activeSchool?.name || "Greenwood Public School",
        "{Date}": new Date().toLocaleDateString("en-IN"),
        "{Time}": new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      },
      scope,
      sender: user || { name: "School Admin", role: "SCHOOL_ADMIN" },
      isTest: true,
      overrideChannels: chs,
    });
    setTestResult({
      ok: res.triggered,
      message: res.triggered
        ? `[Demo Test] Sent to ${stu.parentName || stu.name} via ${chs.join(", ")}.`
        : res.reason,
    });
  };

  return (
    <div className="an-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .an-page .an-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 900px) { .an-page .an-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .an-page .an-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Automated Notifications</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>Configure event-based notification rules across ERP modules (Demo simulation mode).</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => navigate("/workspace/communication/history")}><History size={14} /> View History</Button>
          <Button variant="primary" onClick={() => setToast({ type: "success", message: "Automation settings saved locally." })}><Save size={14} /> Save Changes</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="an-kpi-grid">
        {[
          { key: "ALL", label: "Total Automation Rules", value: summary.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: Zap },
          { key: "ACTIVE", label: "Active Rules", value: summary.active, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2 },
          { key: "DISABLED", label: "Disabled Rules", value: summary.disabled, bg: "#F1F5F9", color: "#475569", Icon: XCircle },
          { key: "ALL", label: "Triggered Today", value: summary.triggeredToday, bg: "#FEF3C7", color: "#B45309", Icon: BellRing },
        ].map((k) => (
          <button key={k.label} type="button" onClick={() => setFilterStatus(k.key)} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div><div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A" }}>{k.value}</div></div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center" }}><k.Icon size={18} /></div>
          </button>
        ))}
      </div>

      {/* Global Toolbar */}
      <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, flex: 1 }}>
          <div style={{ flex: "1 1 200px", position: "relative" }}>
            <label style={labelStyle}>Search Events</label>
            <Search size={14} style={{ position: "absolute", left: 10, bottom: 10, color: "var(--muted)" }} />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notification events..." style={{ paddingLeft: 32 }} />
          </div>
          <div style={{ minWidth: 170 }}>
            <label style={labelStyle}>Module</label>
            <Select value={filterModule} onChange={(e) => setFilterModule(e.target.value)}>
              <option value="ALL">All Modules</option>
              {AUTOMATION_MODULES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </Select>
          </div>
          <div style={{ minWidth: 140 }}>
            <label style={labelStyle}>Status</label>
            <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="ALL">All</option>
              <option value="ACTIVE">Active</option>
              <option value="DISABLED">Disabled</option>
              <option value="PENDING">Integration Pending</option>
            </Select>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <Button variant="secondary" onClick={() => { setSearch(""); setFilterModule("ALL"); setFilterStatus("ALL"); }}><RotateCcw size={13} /> Reset</Button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => setExpanded(Object.fromEntries(AUTOMATION_MODULES.map((m) => [m.id, true])))}>Expand All</Button>
          <Button variant="secondary" onClick={() => setExpanded({})}>Collapse All</Button>
          <Button variant="secondary" onClick={() => setBulkConfirm(true)}>Enable All</Button>
          <Button variant="secondary" onClick={() => setBulkConfirm(false)}>Disable All</Button>
        </div>
      </div>

      {/* Expandable Module Sections */}
      {grouped.map((mod) => {
        const isOpen = Boolean(expanded[mod.id]);
        return (
          <div key={mod.id} style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
            <button
              type="button"
              onClick={() => setExpanded((p) => ({ ...p, [mod.id]: !p[mod.id] }))}
              style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", background: "#F8FAFC", border: "none", cursor: "pointer", textAlign: "left" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {isOpen ? <ChevronDown size={16} color="#17365D" /> : <ChevronRight size={16} color="#17365D" />}
                <strong style={{ fontSize: 15, color: "#17365D" }}>{mod.label}</strong>
                <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: "#EFF6FF", color: "#1D4ED8" }}>
                  {mod.enabledCount}/{mod.rules.length} enabled
                </span>
              </div>
            </button>
            {isOpen && (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ borderTop: "1px solid var(--border)", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                      <th style={{ padding: "9px 14px" }}>Notification Event</th>
                      <th style={{ padding: "9px 10px" }}>Recipient</th>
                      {CHANNELS.map(([k, lbl]) => <th key={k} style={{ padding: "9px 8px", textAlign: "center" }}>{lbl}</th>)}
                      <th style={{ padding: "9px 12px" }}>Status</th>
                      <th style={{ padding: "9px 14px", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mod.rules.map((rule) => (
                      <tr key={rule.key} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 14px", fontWeight: 600, color: "#0F172A" }}>{rule.label}</td>
                        <td style={{ padding: "10px 10px", color: "#475569" }}>{(rule.selectedRecipients || []).join(", ") || "—"}</td>
                        {CHANNELS.map(([k]) => (
                          <td key={k} style={{ padding: "10px 8px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              disabled={!rule.integrationReady}
                              checked={Boolean(rule.channels?.[k])}
                              onChange={() => handleToggleChannel(rule, k)}
                            />
                          </td>
                        ))}
                        <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                          {!rule.integrationReady ? (
                            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#FEF3C7", color: "#B45309" }}>Integration Pending</span>
                          ) : (
                            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12, fontWeight: 600, color: rule.enabled ? "#15803D" : "#64748B" }}>
                              <input
                                type="checkbox"
                                checked={rule.enabled}
                                onChange={(e) => updateAutomationRule(rule.key, { enabled: e.target.checked })}
                              />
                              {rule.enabled ? "Enabled" : "Disabled"}
                            </label>
                          )}
                        </td>
                        <td style={{ padding: "10px 14px", textAlign: "right" }}>
                          <button
                            type="button"
                            disabled={!rule.integrationReady}
                            title="Configure"
                            onClick={() => { setTestResult(null); setEditingRule(JSON.parse(JSON.stringify(rule))); }}
                            style={{ ...iconBtnStyle, opacity: rule.integrationReady ? 1 : 0.4 }}
                          >
                            <Settings size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}

      {/* Rule Configuration Drawer */}
      <SideDrawer open={Boolean(editingRule)} onClose={() => setEditingRule(null)} title={editingRule ? `Configure — ${editingRule.label}` : "Configure Rule"}>
        {editingRule && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div><label style={labelStyle}>Module</label><Input value={AUTOMATION_MODULES.find((m) => m.id === editingRule.module)?.label || editingRule.module} readOnly disabled /></div>
              <div><label style={labelStyle}>Priority</label><Select value={editingRule.priority} onChange={(e) => setEditingRule({ ...editingRule, priority: e.target.value })}><option>Normal</option><option>Important</option><option>Urgent</option></Select></div>
            </div>

            <label style={{ fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <input type="checkbox" checked={editingRule.enabled} onChange={(e) => setEditingRule({ ...editingRule, enabled: e.target.checked })} /> Enable Automation Rule
            </label>

            <div>
              <label style={labelStyle}>Recipients</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {editingRule.allowedRecipients.map((r) => (
                  <label key={r} style={{ fontSize: 12.5, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={(editingRule.selectedRecipients || []).includes(r)}
                      onChange={() => {
                        const cur = editingRule.selectedRecipients || [];
                        setEditingRule({ ...editingRule, selectedRecipients: cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r] });
                      }}
                    /> {r}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label style={labelStyle}>Channels</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {CHANNELS.map(([k, lbl]) => (
                  <label key={k} style={{ fontSize: 12.5, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(editingRule.channels?.[k])}
                      onChange={() => setEditingRule({ ...editingRule, channels: { ...editingRule.channels, [k]: !editingRule.channels?.[k] } })}
                    /> {lbl}
                  </label>
                ))}
              </div>
            </div>

            <div><label style={labelStyle}>Notification Subject</label><Input value={editingRule.subject} onChange={(e) => setEditingRule({ ...editingRule, subject: e.target.value })} /></div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <label style={{ ...labelStyle, margin: 0 }}>Message Body</label>
                <Select value="" onChange={(e) => { if (e.target.value) setEditingRule({ ...editingRule, message: `${editingRule.message} ${e.target.value}` }); }} style={{ width: 165, minHeight: 32, fontSize: 11.5 }}>
                  <option value="">+ Insert Variable</option>
                  {(editingRule.supportedVariables || []).map((v) => <option key={v} value={v}>{v}</option>)}
                </Select>
              </div>
              <Textarea rows={4} value={editingRule.message} onChange={(e) => setEditingRule({ ...editingRule, message: e.target.value })} />
            </div>

            {editingRule.hasThreshold && (
              <div><label style={labelStyle}>Attendance Threshold (%)</label><Input type="number" min={1} max={100} value={editingRule.thresholdPercent ?? 75} onChange={(e) => setEditingRule({ ...editingRule, thresholdPercent: Number(e.target.value) })} /></div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div>
                <label style={labelStyle}>Trigger Timing</label>
                <Select value={editingRule.triggerType} onChange={(e) => setEditingRule({ ...editingRule, triggerType: e.target.value })}>
                  <option>Immediately</option>
                  <option>Before Event</option>
                  <option>After Event</option>
                  <option>Specific Time</option>
                  <option>Recurring Reminder</option>
                </Select>
              </div>
              {(editingRule.triggerType === "Before Event" || editingRule.triggerType === "After Event") && (
                <div><label style={labelStyle}>Days</label><Input type="number" min={0} value={editingRule.triggerDays ?? 0} onChange={(e) => setEditingRule({ ...editingRule, triggerDays: Number(e.target.value) })} /></div>
              )}
              {editingRule.triggerType === "Specific Time" && (
                <div><label style={labelStyle}>Time</label><Input type="time" value={editingRule.triggerTime || "09:00"} onChange={(e) => setEditingRule({ ...editingRule, triggerTime: e.target.value })} /></div>
              )}
            </div>

            {/* Test Notification */}
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, color: "#17365D", marginBottom: 6 }}>Test Notification (Demo)</div>
              <div style={{ display: "flex", gap: 8 }}>
                <Select value={testStudentId} onChange={(e) => setTestStudentId(e.target.value)} style={{ flex: 1 }}>
                  <option value="">Select test student...</option>
                  {students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.className}-{s.section})</option>)}
                </Select>
                <Button variant="secondary" onClick={handleTestNotification}><Play size={13} /> Test</Button>
              </div>
              {testResult && (
                <div style={{ marginTop: 8, fontSize: 12, padding: "6px 10px", borderRadius: 6, background: testResult.ok ? "#F0FDF4" : "#FEF2F2", color: testResult.ok ? "#15803D" : "#B91C1C" }}>
                  {testResult.message}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" onClick={() => setEditingRule(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveDrawer}>Save Rule</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Bulk Enable / Disable Modal */}
      {bulkConfirm !== null && (
        <div style={modalOverlayStyle} onClick={() => setBulkConfirm(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>{bulkConfirm ? "Enable All Automations?" : "Disable All Automations?"}</h3>
            <p style={{ fontSize: 13, color: "#475569" }}>
              {bulkConfirm ? "This enables all integration-ready rules." : "This pauses all active automation rules."} Rules marked Integration Pending remain disabled.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setBulkConfirm(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => { setAllAutomationsEnabled(bulkConfirm); setBulkConfirm(null); setToast({ type: "success", message: bulkConfirm ? "All ready rules enabled." : "All rules disabled." }); }}>Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
