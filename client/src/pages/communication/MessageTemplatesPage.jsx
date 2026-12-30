import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BellRing,
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  Select,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getAutomationRules } from "../../data/notificationAutomationStore.js";
import { getEnrolledStudents } from "../../data/studentDirectoryStore.js";
import { estimateSmsSegments, saveNotification } from "../../data/communicationStore.js";
import {
  TEMPLATE_LANGUAGES,
  TEMPLATE_MODULES,
  TEMPLATE_VARIABLE_GROUPS,
  deleteTemplate,
  duplicateTemplate,
  generateTemplateCode,
  getAllTemplates,
  getLinkedAutomationRules,
  resolveTemplateText,
  restoreDefaultTemplate,
  saveTemplate,
  setTemplateStatus,
  subscribeMessageTemplateStore,
} from "../../data/messageTemplateStore.js";

const CH_META = [
  { key: "SMS", label: "SMS", Icon: MessageSquare },
  { key: "WHATSAPP", label: "WhatsApp", Icon: MessageCircle },
  { key: "EMAIL", label: "Email", Icon: Mail },
  { key: "IN_APP", label: "In-app", Icon: BellRing },
];

function emptyDraft() {
  return {
    id: "",
    code: generateTemplateCode(),
    name: "",
    module: "General Communication",
    eventKey: "",
    language: "English",
    status: "Active",
    channels: {
      SMS: { enabled: true, body: "", dltTemplateId: "" },
      WHATSAPP: { enabled: false, templateName: "", header: "", body: "", footer: "", providerRef: "" },
      EMAIL: { enabled: false, subject: "", header: "", body: "", footer: "", signature: "{SchoolName}" },
      IN_APP: { enabled: true, title: "", body: "", priority: "Normal", destination: "" },
    },
  };
}

export default function MessageTemplatesPage({ activeSchool = null, activeBranch = null, activeYear = null, user = null }) {
  const editorRef = useRef(null);
  const [tick, setTick] = useState(0);
  const [mode, setMode] = useState("list"); // list | edit

  // Filters
  const [search, setSearch] = useState("");
  const [fModule, setFModule] = useState("ALL");
  const [fChannel, setFChannel] = useState("ALL");
  const [fLang, setFLang] = useState("ALL");
  const [fStatus, setFStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Editor state
  const [draft, setDraft] = useState(() => emptyDraft());
  const [activeChTab, setActiveChTab] = useState("SMS");
  const [previewCh, setPreviewCh] = useState("SMS");
  const [formError, setFormError] = useState("");

  // Menus & Modals
  const [menuState, setMenuState] = useState(null);
  const [testModal, setTestModal] = useState(null);
  const [testCh, setTestCh] = useState("IN_APP");
  const [testStuId, setTestStuId] = useState("");
  const [viewModal, setViewModal] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeMessageTemplateStore(() => setTick((v) => v + 1)), []);
  useEffect(() => {
    const close = () => setMenuState(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("click", close); window.removeEventListener("scroll", close, true); };
  }, []);

  const templates = useMemo(() => getAllTemplates(), [tick]);
  const automationRules = useMemo(() => getAutomationRules(), [tick]);
  const students = useMemo(() => getEnrolledStudents().filter((s) => s.status === "Active"), [tick]);

  const summary = useMemo(() => ({
    total: templates.length,
    active: templates.filter((t) => t.status === "Active").length,
    inactive: templates.filter((t) => t.status !== "Active").length,
    linked: templates.filter((t) => getLinkedAutomationRules(t.id).length > 0).length,
  }), [templates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (fModule !== "ALL" && t.module !== fModule) return false;
      if (fLang !== "ALL" && t.language !== fLang) return false;
      if (fStatus === "LINKED") { if (getLinkedAutomationRules(t.id).length === 0) return false; }
      else if (fStatus !== "ALL" && t.status !== fStatus) return false;
      if (fChannel !== "ALL" && !t.channels?.[fChannel]?.enabled) return false;
      if (q && !`${t.name} ${t.code} ${t.module}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [templates, search, fModule, fChannel, fLang, fStatus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openEditor = (tpl = null) => {
    setFormError("");
    const next = tpl ? JSON.parse(JSON.stringify(tpl)) : emptyDraft();
    setDraft(next);
    const firstEnabled = CH_META.find((c) => next.channels?.[c.key]?.enabled)?.key || "SMS";
    setActiveChTab(firstEnabled);
    setPreviewCh(firstEnabled);
    setMode("edit");
  };

  const insertVarAtCursor = (token) => {
    const cur = draft.channels[activeChTab]?.body || "";
    const el = editorRef.current;
    const start = el?.selectionStart ?? cur.length;
    const end = el?.selectionEnd ?? cur.length;
    const nextBody = `${cur.slice(0, start)}${token}${cur.slice(end)}`;
    setDraft((d) => ({
      ...d,
      channels: { ...d.channels, [activeChTab]: { ...d.channels[activeChTab], body: nextBody } },
    }));
    setTimeout(() => { el?.focus(); el?.setSelectionRange(start + token.length, start + token.length); }, 0);
  };

  const copyFromChannel = (srcKey) => {
    const srcBody = draft.channels[srcKey]?.body || "";
    setDraft((d) => ({
      ...d,
      channels: { ...d.channels, [activeChTab]: { ...d.channels[activeChTab], body: srcBody } },
    }));
    setToast({ type: "success", message: `Copied body from ${srcKey}.` });
  };

  const handleSave = () => {
    setFormError("");
    try {
      saveTemplate(draft, user);
      setToast({ type: "success", message: `Template "${draft.name}" saved.` });
      setMode("list");
    } catch (e) {
      setFormError(e.message);
    }
  };

  const runTestDelivery = () => {
    const tpl = testModal;
    if (!tpl) return;
    const stu = students.find((s) => s.id === testStuId) || students[0];
    if (!stu) { setToast({ type: "error", message: "No active student available for testing." }); return; }
    const cfg = tpl.channels?.[testCh] || {};
    const vars = {
      "{StudentName}": stu.name,
      "{ParentName}": stu.parentName || "Parent",
      "{Class}": stu.className,
      "{Section}": stu.section,
      "{AdmissionNo}": stu.admissionNo,
      "{SchoolName}": activeSchool?.name || "Greenwood Public School",
    };
    saveNotification({
      data: {
        schoolId: activeSchool?.id || "default-school",
        branchId: activeBranch?.id || "main-campus",
        academicYearId: activeYear?.id || "ay-2026-27",
        sendTo: "Test Template",
        recipientType: "Parents",
        recipients: [{ id: `parent:${stu.id}`, baseId: stu.id, name: stu.parentName || stu.name, kind: "PARENT", smsEligible: true, whatsappEligible: true, emailEligible: Boolean(stu.email), inAppEligible: true }],
        channels: [testCh],
        category: tpl.module,
        priority: "Normal",
        subject: `[TEST] ${resolveTemplateText(cfg.subject || cfg.title || tpl.name, vars)}`,
        message: resolveTemplateText(cfg.body || "", vars),
        templateId: tpl.id,
      },
      mode: "SEND_NOW",
      sender: user,
    });
    setTestModal(null);
    setToast({ type: "success", message: `[Demo Test] Sent ${tpl.code} via ${testCh} to ${stu.name}.` });
  };

  // ---------- EDITOR VIEW (60% / 40%) ----------
  if (mode === "edit") {
    const enabledKeys = CH_META.filter((c) => draft.channels?.[c.key]?.enabled).map((c) => c.key);
    const activeCfg = draft.channels?.[activeChTab] || {};
    const previewCfg = draft.channels?.[previewCh] || {};
    const smsStats = estimateSmsSegments(activeCfg.body || "");

    return (
      <div className="mt-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <style>{`
          .mt-page .mt-grid { display: grid; grid-template-columns: minmax(0, 60fr) minmax(0, 40fr); gap: 16px; align-items: start; }
          @media (max-width: 1024px) { .mt-page .mt-grid { grid-template-columns: 1fr; } }
        `}</style>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>{draft.id ? "Edit Template" : "Create Template"}</h1>
          <Button variant="secondary" onClick={() => setMode("list")}>Back to Templates</Button>
        </div>

        {formError && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>{formError}</div>}

        <div className="mt-grid">
          {/* LEFT 60% */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={cardStyle}>
              <h3 style={secTitleStyle}>Template Information</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                <div><label style={labelStyle}>Template Name *</label><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
                <div><label style={labelStyle}>Template Code *</label><Input value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} /></div>
                <div><label style={labelStyle}>Module *</label><Select value={draft.module} onChange={(e) => setDraft({ ...draft, module: e.target.value })}>{TEMPLATE_MODULES.map((m) => <option key={m} value={m}>{m}</option>)}</Select></div>
                <div>
                  <label style={labelStyle}>Notification Event</label>
                  <Select value={draft.eventKey || ""} onChange={(e) => setDraft({ ...draft, eventKey: e.target.value })}>
                    <option value="">General / Manual</option>
                    {automationRules.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                  </Select>
                </div>
                <div><label style={labelStyle}>Language *</label><Select value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value })}>{TEMPLATE_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
                <div><label style={labelStyle}>Status</label><Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}><option>Active</option><option>Inactive</option></Select></div>
              </div>
            </div>

            <div style={cardStyle}>
              <h3 style={secTitleStyle}>Communication Channels</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 8, marginBottom: 14 }}>
                {CH_META.map(({ key, label, Icon }) => {
                  const on = Boolean(draft.channels?.[key]?.enabled);
                  return (
                    <label key={key} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 10px", borderRadius: 8, border: on ? "2px solid #2563EB" : "1px solid var(--border)", background: on ? "#EFF6FF" : "#fff", cursor: "pointer", fontSize: 12.5, fontWeight: 600 }}>
                      <input type="checkbox" checked={on} onChange={(e) => {
                        const checked = e.target.checked;
                        setDraft((d) => ({ ...d, channels: { ...d.channels, [key]: { ...d.channels[key], enabled: checked } } }));
                        if (checked) { setActiveChTab(key); setPreviewCh(key); }
                      }} />
                      <Icon size={14} /> {label}
                    </label>
                  );
                })}
              </div>

              {enabledKeys.length > 0 && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, borderBottom: "1px solid var(--border)", marginBottom: 10 }}>
                    <div style={{ display: "flex", gap: 4 }}>
                      {enabledKeys.map((k) => (
                        <button key={k} type="button" onClick={() => { setActiveChTab(k); setPreviewCh(k); }} style={{ padding: "7px 12px", fontSize: 12.5, fontWeight: activeChTab === k ? 700 : 500, color: activeChTab === k ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: activeChTab === k ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{k}</button>
                      ))}
                    </div>
                    {enabledKeys.length > 1 && (
                      <Select value="" onChange={(e) => { if (e.target.value) copyFromChannel(e.target.value); }} style={{ width: 175, minHeight: 32, fontSize: 11.5, marginBottom: 4 }}>
                        <option value="">Copy body from...</option>
                        {enabledKeys.filter((k) => k !== activeChTab).map((k) => <option key={k} value={k}>{k}</option>)}
                      </Select>
                    )}
                  </div>

                  {activeChTab === "EMAIL" && (
                    <div style={{ marginBottom: 8 }}><label style={labelStyle}>Email Subject *</label><Input value={activeCfg.subject || ""} onChange={(e) => setDraft((d) => ({ ...d, channels: { ...d.channels, EMAIL: { ...d.channels.EMAIL, subject: e.target.value } } }))} /></div>
                  )}
                  {activeChTab === "IN_APP" && (
                    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 8, marginBottom: 8 }}>
                      <div><label style={labelStyle}>Notification Title</label><Input value={activeCfg.title || ""} onChange={(e) => setDraft((d) => ({ ...d, channels: { ...d.channels, IN_APP: { ...d.channels.IN_APP, title: e.target.value } } }))} /></div>
                      <div><label style={labelStyle}>Priority</label><Select value={activeCfg.priority || "Normal"} onChange={(e) => setDraft((d) => ({ ...d, channels: { ...d.channels, IN_APP: { ...d.channels.IN_APP, priority: e.target.value } } }))}><option>Normal</option><option>Important</option><option>Urgent</option></Select></div>
                    </div>
                  )}
                  {activeChTab === "SMS" && (
                    <div style={{ marginBottom: 8 }}><label style={labelStyle}>DLT Template ID (Optional)</label><Input value={activeCfg.dltTemplateId || ""} onChange={(e) => setDraft((d) => ({ ...d, channels: { ...d.channels, SMS: { ...d.channels.SMS, dltTemplateId: e.target.value } } }))} placeholder="Demo optional" /></div>
                  )}

                  <div>
                    <label style={labelStyle}>Message Body * (English / Hindi / Marathi)</label>
                    <Textarea
                      ref={editorRef}
                      rows={5}
                      value={activeCfg.body || ""}
                      onChange={(e) => setDraft((d) => ({ ...d, channels: { ...d.channels, [activeChTab]: { ...d.channels[activeChTab], body: e.target.value } } }))}
                    />
                    {activeChTab === "SMS" && (
                      <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4 }}>
                        Chars: <strong>{smsStats.chars}</strong> · Encoding: <strong>{smsStats.encoding}</strong> · Segments: <strong>{smsStats.segments}</strong>
                      </div>
                    )}
                  </div>

                  {/* Clickable Dynamic Variable Chips */}
                  <div style={{ marginTop: 12 }}>
                    <label style={labelStyle}>Insert Dynamic Variable (click to insert at cursor)</label>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {Object.entries(TEMPLATE_VARIABLE_GROUPS).map(([grp, vars]) => (
                        <div key={grp} style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: "#475569", minWidth: 72 }}>{grp}:</span>
                          {vars.map((v) => (
                            <button key={v} type="button" onClick={() => insertVarAtCursor(v)} style={{ padding: "2px 7px", borderRadius: 6, fontSize: 11, fontWeight: 600, background: "#EFF6FF", color: "#1D4ED8", border: "1px solid #BFDBFE", cursor: "pointer" }}>{v}</button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* RIGHT 40%: Live Preview */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Live Message Preview (Sample Values)</h3>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
              {enabledKeys.map((k) => (
                <button key={k} type="button" onClick={() => setPreviewCh(k)} style={chipStyle(previewCh === k)}>{k}</button>
              ))}
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, background: previewCh === "WHATSAPP" ? "#F0FDF4" : "#F8FAFC", fontSize: 13 }}>
              <div style={{ fontWeight: 700, color: "#17365D", marginBottom: 6 }}>{activeSchool?.name || "Greenwood Public School"}</div>
              {(previewCh === "EMAIL" || previewCh === "IN_APP") && (
                <div style={{ fontWeight: 700, color: "#0F172A", marginBottom: 6 }}>
                  {resolveTemplateText(previewCfg.subject || previewCfg.title || draft.name)}
                </div>
              )}
              <div style={{ whiteSpace: "pre-wrap", color: "#334155", lineHeight: 1.55 }}>
                {resolveTemplateText(previewCfg.body || "Type your message to preview...")}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Bar */}
        <div style={{ position: "sticky", bottom: 0, zIndex: 20, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 18px", display: "flex", justifyContent: "flex-end", gap: 8, boxShadow: "0 -6px 20px rgba(15,23,42,0.06)" }}>
          <Button variant="secondary" onClick={() => setDraft(emptyDraft())}><RotateCcw size={13} /> Reset</Button>
          <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <Button variant="secondary" onClick={() => { setTestCh(enabledKeys[0] || "IN_APP"); setTestModal(draft); }}><Play size={13} /> Test Template</Button>
          <Button variant="primary" onClick={handleSave}><Save size={13} /> Save Template</Button>
        </div>

        {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
      </div>
    );
  }

  // ---------- LIST VIEW ----------
  return (
    <div className="mt-list" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .mt-list .mt-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 900px) { .mt-list .mt-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .mt-list .mt-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Message Templates</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>Manage reusable multi-channel templates with dynamic variables.</p>
        </div>
        <Button variant="primary" onClick={() => openEditor(null)}><Plus size={14} /> Create Template</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="mt-kpi-grid">
        {[
          { key: "ALL", label: "Total Templates", value: summary.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: FileText },
          { key: "Active", label: "Active Templates", value: summary.active, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2 },
          { key: "Inactive", label: "Inactive Templates", value: summary.inactive, bg: "#F1F5F9", color: "#475569", Icon: XCircle },
          { key: "LINKED", label: "Linked Automations", value: summary.linked, bg: "#E0E7FF", color: "#4338CA", Icon: Link2 },
        ].map((k) => (
          <button key={k.label} type="button" onClick={() => setFStatus(fStatus === k.key ? "ALL" : k.key)} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div><div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A" }}>{k.value}</div></div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center" }}><k.Icon size={18} /></div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ ...cardStyle, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
        <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or code..." /></div>
        <div><label style={labelStyle}>Module</label><Select value={fModule} onChange={(e) => setFModule(e.target.value)}><option value="ALL">All</option>{TEMPLATE_MODULES.map((m) => <option key={m} value={m}>{m}</option>)}</Select></div>
        <div><label style={labelStyle}>Channel</label><Select value={fChannel} onChange={(e) => setFChannel(e.target.value)}><option value="ALL">All</option>{CH_META.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</Select></div>
        <div><label style={labelStyle}>Language</label><Select value={fLang} onChange={(e) => setFLang(e.target.value)}><option value="ALL">All</option>{TEMPLATE_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
        <div><label style={labelStyle}>Status</label><Select value={fStatus} onChange={(e) => setFStatus(e.target.value)}><option value="ALL">All</option><option value="Active">Active</option><option value="Inactive">Inactive</option><option value="LINKED">Linked</option></Select></div>
        <Button variant="secondary" onClick={() => { setSearch(""); setFModule("ALL"); setFChannel("ALL"); setFLang("ALL"); setFStatus("ALL"); }}><RotateCcw size={13} /> Reset</Button>
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
              <th style={{ padding: "10px 12px" }}>Code</th>
              <th style={{ padding: "10px 12px" }}>Template Name</th>
              <th style={{ padding: "10px 12px" }}>Module</th>
              <th style={{ padding: "10px 12px" }}>Channels</th>
              <th style={{ padding: "10px 12px" }}>Language</th>
              <th style={{ padding: "10px 12px" }}>Status</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((t) => (
              <tr key={t.id} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "10px 12px", fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{t.code}</td>
                <td style={{ padding: "10px 12px", fontWeight: 600 }}>{t.name}</td>
                <td style={{ padding: "10px 12px" }}>{t.module}</td>
                <td style={{ padding: "10px 12px" }}>
                  <div style={{ display: "inline-flex", gap: 6 }}>
                    {CH_META.filter((c) => t.channels?.[c.key]?.enabled).map(({ key, Icon }) => (
                      <span key={key} title={key} style={{ color: "#17365D" }}><Icon size={14} /></span>
                    ))}
                  </div>
                </td>
                <td style={{ padding: "10px 12px" }}>{t.language}</td>
                <td style={{ padding: "10px 12px" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: t.status === "Active" ? "#DCFCE7" : "#F1F5F9", color: t.status === "Active" ? "#15803D" : "#475569" }}>{t.status}</span>
                </td>
                <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                  <div style={{ display: "inline-flex", gap: 4 }}>
                    <button type="button" title="View" onClick={() => setViewModal(t)} style={iconBtnStyle}><Eye size={13} /></button>
                    <button type="button" title="Edit" onClick={() => openEditor(t)} style={iconBtnStyle}><Pencil size={13} /></button>
                    <button type="button" title="More" onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenuState({ t, top: Math.min(window.innerHeight - 250, r.bottom + 4), left: Math.max(8, r.right - 180) }); }} style={iconBtnStyle}><MoreVertical size={13} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ padding: "12px 16px" }}>
          <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
        </div>
      </div>

      {/* Portal Menu */}
      {menuState && createPortal(
        <div onClick={(e) => e.stopPropagation()} style={{ position: "fixed", top: menuState.top, left: menuState.left, zIndex: 1200, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 6, width: 185, boxShadow: "0 14px 36px rgba(15,23,42,0.18)" }}>
          <button type="button" style={menuItemStyle} onClick={() => { duplicateTemplate(menuState.t.id); setMenuState(null); setToast({ type: "success", message: "Template duplicated." }); }}><Copy size={13} /> Duplicate</button>
          <button type="button" style={menuItemStyle} onClick={() => { setTestCh("IN_APP"); setTestModal(menuState.t); setMenuState(null); }}><Play size={13} /> Test Template</button>
          <button type="button" style={menuItemStyle} onClick={() => { setTemplateStatus(menuState.t.id, menuState.t.status === "Active" ? "Inactive" : "Active"); setMenuState(null); }}><CheckCircle2 size={13} /> {menuState.t.status === "Active" ? "Deactivate" : "Activate"}</button>
          {menuState.t.isSystemDefault && (
            <button type="button" style={menuItemStyle} onClick={() => { try { restoreDefaultTemplate(menuState.t.id); setToast({ type: "success", message: "Default restored." }); } catch (e) { setToast({ type: "error", message: e.message }); } setMenuState(null); }}><RotateCcw size={13} /> Restore Default</button>
          )}
          <button type="button" style={{ ...menuItemStyle, color: "#DC2626" }} onClick={() => { try { deleteTemplate(menuState.t.id); setToast({ type: "success", message: "Template deleted." }); } catch (e) { setToast({ type: "error", message: e.message }); } setMenuState(null); }}><Trash2 size={13} /> Delete</button>
        </div>,
        document.body
      )}

      {/* View Modal */}
      {viewModal && (
        <div style={modalOverlayStyle} onClick={() => setViewModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>{viewModal.code} — {viewModal.name}</h3>
              <button type="button" onClick={() => setViewModal(null)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap", background: "#F8FAFC", padding: 12, borderRadius: 8, border: "1px solid var(--border)" }}>
              {resolveTemplateText(viewModal.channels?.SMS?.body || viewModal.channels?.IN_APP?.body || "")}
            </div>
          </div>
        </div>
      )}

      {/* Test Template Modal */}
      {testModal && (
        <div style={modalOverlayStyle} onClick={() => setTestModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D" }}>Test Template (Demo)</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Channel</label><Select value={testCh} onChange={(e) => setTestCh(e.target.value)}>{CH_META.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</Select></div>
              <div><label style={labelStyle}>Test Student</label><Select value={testStuId} onChange={(e) => setTestStuId(e.target.value)}><option value="">Select student...</option>{students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.className}-{s.section})</option>)}</Select></div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" onClick={() => setTestModal(null)}>Cancel</Button>
                <Button variant="primary" onClick={runTestDelivery}>Send Test</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D" };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const menuItemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", fontSize: 12.5, background: "none", border: "none", borderRadius: 6, cursor: "pointer", textAlign: "left", color: "#1E293B" };
const chipStyle = (active) => ({ padding: "4px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600, border: active ? "1px solid #2563EB" : "1px solid var(--border)", background: active ? "#2563EB" : "#fff", color: active ? "#fff" : "#334155", cursor: "pointer" });
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
