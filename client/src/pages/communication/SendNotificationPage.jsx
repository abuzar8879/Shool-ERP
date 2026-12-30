import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Eye,
  History,
  Mail,
  MessageCircle,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getEnrolledStudents } from "../../data/studentDirectoryStore.js";
import { getAllTeachers } from "../../data/teacherStore.js";
import {
  COMM_CATEGORIES,
  COMM_CHANNELS,
  COMM_PRIORITIES,
  MESSAGE_VARIABLES,
  SEND_TO_OPTIONS,
  deleteCommAttachment,
  estimateSmsSegments,
  findUnsupportedVariables,
  getNotificationSummary,
  getTemplates,
  resolveMessageVariables,
  resolveRecipients,
  saveCommAttachment,
  saveNotification,
  subscribeCommunicationStore,
} from "../../data/communicationStore.js";
import {
  getChannelEnabledMap,
  getDefaultEnabledChannels,
  subscribeCommunicationSettings,
} from "../../data/communicationSettingsStore.js";

function formatBytes(b) {
  if (!b) return "0 KB";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function channelIcon(id) {
  if (id === "SMS") return MessageSquare;
  if (id === "WHATSAPP") return MessageCircle;
  if (id === "EMAIL") return Mail;
  return BellRing;
}

export default function SendNotificationPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const messageRef = useRef(null);
  const [tick, setTick] = useState(0);
  const isTeacher = user?.role === "TEACHER";

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, activeYear?.id]
  );

  // Recipient Selection state
  const [sendTo, setSendTo] = useState("All Parents");
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [selectedSections, setSelectedSections] = useState([]); // "Class::Section"
  const [recipientType, setRecipientType] = useState("Parents");
  const [selectedRowIds, setSelectedRowIds] = useState([]);
  const [pickerSearch, setPickerSearch] = useState("");

  // Channels (preselect configured defaults)
  const [channels, setChannels] = useState(() => getDefaultEnabledChannels(scope));
  const [previewChannel, setPreviewChannel] = useState(() => getDefaultEnabledChannels(scope)[0] || "IN_APP");

  // Message details
  const [category, setCategory] = useState("General");
  const [templateId, setTemplateId] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState("Normal");
  const [attachments, setAttachments] = useState([]);

  // Delivery
  const [deliveryMode, setDeliveryMode] = useState("SEND_NOW"); // SEND_NOW | SCHEDULED
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("09:00");

  // UI state
  const [formError, setFormError] = useState("");
  const [recipientsDrawerOpen, setRecipientsDrawerOpen] = useState(false);
  const [drawerSearch, setDrawerSearch] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previewRecipientId, setPreviewRecipientId] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeCommunicationStore(() => setTick((v) => v + 1)), []);
  useEffect(() => subscribeCommunicationSettings(() => setTick((v) => v + 1)), []);

  const enabledChannelMap = useMemo(() => getChannelEnabledMap(scope), [scope, tick]);

  const summary = useMemo(() => getNotificationSummary(scope), [scope, tick]);
  const templates = useMemo(() => getTemplates(scope), [scope, tick]);
  const classList = useMemo(() => getClassCapacityData() || [], []);
  const allStudents = useMemo(() => getEnrolledStudents().filter((s) => s.status === "Active"), [tick]);
  const allTeachers = useMemo(() => getAllTeachers({ activeOnly: true }), [tick]);

  const yearLabel = useMemo(
    () => activeYear?.name || academicYears[0]?.name || "2026-2027",
    [activeYear, academicYears]
  );

  // Live recipient resolution + deduplication
  const resolved = useMemo(
    () =>
      resolveRecipients({
        sendTo,
        classNames: selectedClasses,
        sectionNames: selectedSections,
        recipientType,
        selectedIds: selectedRowIds,
        scope,
        isTeacher,
        teacherId: user?.id || "",
      }),
    [sendTo, selectedClasses, selectedSections, recipientType, selectedRowIds, scope, isTeacher, user?.id, tick]
  );

  useEffect(() => {
    if (channels.length && !channels.includes(previewChannel)) {
      setPreviewChannel(channels[0]);
    }
  }, [channels, previewChannel]);

  const smsStats = useMemo(() => estimateSmsSegments(message), [message]);
  const badVars = useMemo(() => findUnsupportedVariables(`${subject} ${message}`), [subject, message]);

  const previewRecipient = useMemo(
    () => resolved.recipients.find((r) => r.id === previewRecipientId) || resolved.recipients[0] || {},
    [resolved.recipients, previewRecipientId]
  );

  const previewMeta = useMemo(
    () => ({
      schoolName: activeSchool?.name || "Greenwood Public School",
      branchName: activeBranch?.name || "Main Campus",
      academicYear: yearLabel,
      date: new Date().toLocaleDateString("en-IN"),
    }),
    [activeSchool?.name, activeBranch?.name, yearLabel]
  );

  // Individual picker rows
  const pickerRows = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (sendTo === "Selected Teachers") {
      return allTeachers
        .map((t) => ({
          id: t.id,
          name: t.name,
          code: t.employeeId || t.code || t.id,
          classSection: "Staff",
          parentName: "—",
          mobile: t.mobile || t.phone || "—",
          email: t.email || "—",
        }))
        .filter((r) => !q || `${r.name} ${r.code} ${r.mobile} ${r.email}`.toLowerCase().includes(q));
    }
    return allStudents
      .map((s) => ({
        id: s.id,
        name: s.name,
        code: s.admissionNo,
        classSection: `${s.className}-${s.section}`,
        parentName: s.parentName || "—",
        mobile: s.mobile || "—",
        email: s.email || "—",
      }))
      .filter((r) => !q || `${r.name} ${r.code} ${r.classSection} ${r.parentName} ${r.mobile}`.toLowerCase().includes(q));
  }, [sendTo, allStudents, allTeachers, pickerSearch]);

  const toggleChannel = (id) => {
    setChannels((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const toggleClass = (clsName) => {
    setSelectedClasses((prev) => (prev.includes(clsName) ? prev.filter((c) => c !== clsName) : [...prev, clsName]));
  };

  const toggleSection = (key) => {
    setSelectedSections((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const insertVariable = (token) => {
    if (!token) return;
    setMessage((prev) => `${prev}${prev && !prev.endsWith(" ") && !prev.endsWith("\n") ? " " : ""}${token}`);
    messageRef.current?.focus();
  };

  const handleTemplateSelect = (id) => {
    setTemplateId(id);
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) return;
    if (tpl.subject) setSubject(tpl.subject);
    if (tpl.message) setMessage(tpl.message);
    if (tpl.category) setCategory(tpl.category);
  };

  const handleUploadAttachment = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (!picked.length) return;
    setFormError("");
    try {
      const saved = [];
      for (const f of picked) saved.push(await saveCommAttachment(f));
      setAttachments((prev) => [...prev, ...saved]);
      setToast({ type: "success", message: `Added ${saved.length} attachment(s).` });
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleRemoveAttachment = async (fileId) => {
    await deleteCommAttachment(fileId);
    setAttachments((prev) => prev.filter((a) => a.fileId !== fileId));
  };

  const resetForm = () => {
    setSendTo("All Parents");
    setSelectedClasses([]);
    setSelectedSections([]);
    setRecipientType("Parents");
    setSelectedRowIds([]);
    setPickerSearch("");
    setChannels(["IN_APP"]);
    setCategory("General");
    setTemplateId("");
    setSubject("");
    setMessage("");
    setPriority("Normal");
    setAttachments([]);
    setDeliveryMode("SEND_NOW");
    setScheduleDate("");
    setScheduleTime("09:00");
    setFormError("");
  };

  const validateForSend = () => {
    if (!resolved.recipients.length) return "Select at least one eligible recipient.";
    if (!channels.length) return "Select at least one communication channel.";
    if (!subject.trim()) return "Subject / Title is required.";
    if (!message.trim()) return "Message body is required.";
    if (badVars.length) return `Unsupported variable(s): ${badVars.join(", ")}`;
    if (deliveryMode === "SCHEDULED") {
      if (!scheduleDate) return "Select a future schedule date.";
      const schedMs = new Date(`${scheduleDate}T${scheduleTime || "09:00"}`).getTime();
      if (!schedMs || schedMs <= Date.now()) return "Scheduled date and time must be in the future.";
    }
    return "";
  };

  const executeSave = (mode) => {
    setFormError("");
    if (mode !== "DRAFT") {
      const err = validateForSend();
      if (err) {
        setConfirmOpen(false);
        setFormError(err);
        return;
      }
    }
    try {
      const scheduledAt = mode === "SCHEDULED" && scheduleDate ? `${scheduleDate}T${scheduleTime || "09:00"}` : "";
      saveNotification({
        data: {
          schoolId: scope.schoolId,
          branchId: scope.branchId,
          academicYearId: scope.academicYearId,
          sendTo,
          recipientType,
          recipients: resolved.recipients,
          channels,
          category,
          priority,
          subject,
          message,
          attachments,
          scheduledAt,
        },
        mode,
        sender: user,
      });
      setConfirmOpen(false);
      setToast({
        type: "success",
        message:
          mode === "DRAFT"
            ? "Notification saved as draft."
            : mode === "SCHEDULED"
            ? `Notification scheduled (Demo) for ${resolved.recipients.length} recipient(s).`
            : `Notification sent (Demo) to ${resolved.recipients.length} recipient(s).`,
      });
      if (mode !== "DRAFT") resetForm();
    } catch (e) {
      setConfirmOpen(false);
      setFormError(e.message);
    }
  };

  const showClassPicker = sendTo === "Class-wise" || sendTo === "Section-wise";
  const showTablePicker = ["Selected Students", "Selected Parents", "Selected Teachers"].includes(sendTo);
  const availableSections = useMemo(() => {
    const out = [];
    selectedClasses.forEach((cn) => {
      const c = classList.find((x) => x.name === cn);
      (c?.sections || []).forEach((s) => out.push({ key: `${cn}::${s.name}`, label: `${cn} - Section ${s.name}` }));
    });
    return out;
  }, [selectedClasses, classList]);

  const filteredDrawerRecipients = useMemo(() => {
    const q = drawerSearch.trim().toLowerCase();
    return resolved.recipients.filter(
      (r) => !q || `${r.name} ${r.admissionNo} ${r.className} ${r.section} ${r.mobile} ${r.email}`.toLowerCase().includes(q)
    );
  }, [resolved.recipients, drawerSearch]);

  return (
    <div className="sn-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 16 }}>
      <style>{`
        .sn-page .sn-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .sn-page .sn-main-grid { display: grid; grid-template-columns: minmax(0, 65fr) minmax(0, 35fr); gap: 16px; align-items: start; }
        .sn-page .sn-ch-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        @media (max-width: 1024px) {
          .sn-page .sn-main-grid { grid-template-columns: 1fr; }
          .sn-page .sn-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 560px) {
          .sn-page .sn-kpi-grid, .sn-page .sn-ch-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Send Notification
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Send targeted announcements via SMS, WhatsApp, Email (Demo simulated), and In-app Notifications.
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/workspace/communication/history")}>
          <History size={14} /> Communication History
        </Button>
      </div>

      {/* 4 Dynamic Summary Cards */}
      <div className="sn-kpi-grid">
        {[
          { label: "Total Recipients", value: summary.totalRecipients, Icon: Users, bg: "#EFF6FF", color: "#1D4ED8" },
          { label: "Sent Today", value: summary.sentToday, Icon: CheckCircle2, bg: "#DCFCE7", color: "#15803D" },
          { label: "Scheduled", value: summary.scheduled, Icon: CalendarClock, bg: "#FEF3C7", color: "#B45309" },
          { label: "Failed", value: summary.failed, Icon: AlertTriangle, bg: "#FEE2E2", color: "#DC2626" },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => navigate("/workspace/communication/history")}
            style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{c.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{c.value}</div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, color: c.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <c.Icon size={18} />
            </div>
          </button>
        ))}
      </div>

      {formError && (
        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <AlertTriangle size={16} /> <span>{formError}</span>
        </div>
      )}

      {/* Two-panel 65% / 35% Layout */}
      <div className="sn-main-grid">
        {/* LEFT PANEL */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* 1. Recipient Selection */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Recipient Selection</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
              <div><label style={labelStyle}>Academic Year</label><Input value={yearLabel} readOnly disabled /></div>
              <div><label style={labelStyle}>Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly disabled /></div>
              <div>
                <label style={labelStyle}>Send To *</label>
                <Select value={sendTo} onChange={(e) => { setSendTo(e.target.value); setSelectedRowIds([]); setSelectedClasses([]); setSelectedSections([]); }}>
                  {SEND_TO_OPTIONS.filter((o) => (!isTeacher || !o.includes("Teacher"))).map((o) => <option key={o} value={o}>{o}</option>)}
                </Select>
              </div>
              {showClassPicker && (
                <div>
                  <label style={labelStyle}>Recipient Type</label>
                  <Select value={recipientType} onChange={(e) => setRecipientType(e.target.value)}>
                    <option value="Parents">Parents</option>
                    <option value="Students">Students</option>
                    <option value="Both">Both</option>
                  </Select>
                </div>
              )}
            </div>

            {showClassPicker && (
              <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 10 }}>
                <div>
                  <label style={labelStyle}>Classes</label>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {classList.map((c) => {
                      const active = selectedClasses.includes(c.name);
                      return (
                        <button key={c.name} type="button" onClick={() => toggleClass(c.name)} style={chipStyle(active)}>
                          {c.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {sendTo === "Section-wise" && availableSections.length > 0 && (
                  <div>
                    <label style={labelStyle}>Sections</label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {availableSections.map((s) => (
                        <button key={s.key} type="button" onClick={() => toggleSection(s.key)} style={chipStyle(selectedSections.includes(s.key))}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {showTablePicker && (
              <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ position: "relative", flex: "1 1 220px" }}>
                    <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                    <Input value={pickerSearch} onChange={(e) => setPickerSearch(e.target.value)} placeholder="Search recipients..." style={{ paddingLeft: 32 }} />
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#1D4ED8" }}>{selectedRowIds.length} selected</span>
                    <Button variant="secondary" onClick={() => setSelectedRowIds(pickerRows.map((r) => r.id))}>Select All</Button>
                    <Button variant="secondary" onClick={() => setSelectedRowIds([])}>Clear</Button>
                  </div>
                </div>
                <div style={{ maxHeight: 240, overflowY: "auto", overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: "#F8FAFC", textAlign: "left" }}>
                        <th style={{ padding: 7, width: 32 }}></th>
                        <th style={{ padding: 7 }}>Name</th>
                        <th style={{ padding: 7 }}>ID</th>
                        <th style={{ padding: 7 }}>Class</th>
                        <th style={{ padding: 7 }}>Mobile</th>
                        <th style={{ padding: 7 }}>Email</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pickerRows.map((r) => {
                        const checked = selectedRowIds.includes(r.id);
                        return (
                          <tr key={r.id} style={{ borderTop: "1px solid var(--border)", background: checked ? "#EFF6FF" : "#fff" }}>
                            <td style={{ padding: 7 }}>
                              <input type="checkbox" checked={checked} onChange={() => setSelectedRowIds((p) => checked ? p.filter((x) => x !== r.id) : [...p, r.id])} />
                            </td>
                            <td style={{ padding: 7 }}><strong>{r.name}</strong>{r.parentName !== "—" && <div style={{ fontSize: 11, color: "var(--muted)" }}>Parent: {r.parentName}</div>}</td>
                            <td style={{ padding: 7 }}>{r.code}</td>
                            <td style={{ padding: 7 }}>{r.classSection}</td>
                            <td style={{ padding: 7 }}>{r.mobile}</td>
                            <td style={{ padding: 7 }}>{r.email}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* 2. Communication Channels */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Communication Channels</h3>
            <div className="sn-ch-grid">
              {COMM_CHANNELS.map((ch) => {
                const Icon = channelIcon(ch.id);
                const enabled = Boolean(enabledChannelMap[ch.id]);
                const checked = enabled && channels.includes(ch.id);
                const elig = resolved.counts[ch.id] || 0;
                return (
                  <label
                    key={ch.id}
                    title={enabled ? undefined : "Disabled in Communication Settings"}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: 12,
                      borderRadius: 10,
                      border: checked ? "2px solid #2563EB" : "1px solid var(--border)",
                      background: checked ? "#EFF6FF" : enabled ? "#fff" : "#F8FAFC",
                      opacity: enabled ? 1 : 0.62,
                      cursor: enabled ? "pointer" : "not-allowed",
                    }}
                  >
                    <input type="checkbox" checked={checked} disabled={!enabled} onChange={() => enabled && toggleChannel(ch.id)} />
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: checked ? "#2563EB" : "#F1F5F9", color: checked ? "#fff" : "#17365D", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Icon size={16} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0F172A" }}>{ch.label}</div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                        {enabled ? `${elig} eligible · ${ch.status}` : "Disabled in Communication Settings"}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Message Details */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Message Details</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, marginBottom: 10 }}>
              <div>
                <label style={labelStyle}>Category</label>
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {COMM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
              <div>
                <label style={labelStyle}>Template (Optional)</label>
                <Select value={templateId} onChange={(e) => handleTemplateSelect(e.target.value)}>
                  <option value="">None</option>
                  {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              </div>
              <div>
                <label style={labelStyle}>Priority</label>
                <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                  {COMM_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </Select>
              </div>
            </div>

            <div style={{ marginBottom: 10 }}>
              <label style={labelStyle}>Subject / Title *</label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g., Annual Sports Day Circular" />
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <label style={{ ...labelStyle, margin: 0 }}>Message Body * (English / Hindi / Marathi supported)</label>
                <Select value="" onChange={(e) => insertVariable(e.target.value)} style={{ width: 195, minHeight: 36, fontSize: 12.5 }}>
                  <option value="">+ Insert Variable</option>
                  {MESSAGE_VARIABLES.map((v) => <option key={v} value={v}>{v}</option>)}
                </Select>
              </div>
              <Textarea ref={messageRef} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Dear {ParentName}, ..." />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "var(--muted)", marginTop: 4 }}>
                <span>Characters: <strong>{message.length}</strong></span>
                {channels.includes("SMS") && (
                  <span>SMS: <strong>{smsStats.encoding}</strong> · <strong>{smsStats.segments}</strong> segment(s)</span>
                )}
              </div>
              {badVars.length > 0 && (
                <div style={{ fontSize: 11.5, color: "#DC2626", marginTop: 4 }}>Unknown variable(s): {badVars.join(", ")}</div>
              )}
            </div>

            {/* Attachments */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <label style={{ ...labelStyle, margin: 0 }}>Attachments (PDF, JPG, PNG, DOCX, XLSX)</label>
                <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload size={13} /> Upload Attachment</Button>
                <input ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx" onChange={handleUploadAttachment} style={{ display: "none" }} />
              </div>
              {channels.includes("SMS") && attachments.length > 0 && (
                <div style={{ fontSize: 11.5, color: "#B45309", marginBottom: 6 }}>Note: Attachments are excluded for SMS delivery.</div>
              )}
              {attachments.map((a) => (
                <div key={a.fileId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, marginTop: 6 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Paperclip size={13} /> {a.name} ({formatBytes(a.size)})</span>
                  <button type="button" onClick={() => handleRemoveAttachment(a.fileId)} style={{ background: "none", border: "none", color: "#DC2626", cursor: "pointer" }}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Delivery Settings */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Delivery Settings</h3>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 10 }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>
                <input type="radio" checked={deliveryMode === "SEND_NOW"} onChange={() => setDeliveryMode("SEND_NOW")} /> Send Now (Demo)
              </label>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>
                <input type="radio" checked={deliveryMode === "SCHEDULED"} onChange={() => setDeliveryMode("SCHEDULED")} /> Schedule for Later (Demo)
              </label>
            </div>
            {deliveryMode === "SCHEDULED" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div><label style={labelStyle}>Schedule Date *</label><Input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} /></div>
                <div><label style={labelStyle}>Schedule Time *</label><Input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} /></div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL (35%) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Recipient Summary */}
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ ...secTitleStyle, margin: 0 }}>Recipient Summary</h3>
              <Button variant="secondary" onClick={() => setRecipientsDrawerOpen(true)}><Eye size={13} /> View Recipients</Button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
              {[
                ["Total Selected", resolved.counts.total, "#0F172A"],
                ["SMS Eligible", resolved.counts.SMS, "#1D4ED8"],
                ["WhatsApp Eligible", resolved.counts.WHATSAPP, "#15803D"],
                ["Email Eligible", resolved.counts.EMAIL, "#4338CA"],
                ["In-app Eligible", resolved.counts.IN_APP, "#0369A1"],
                ["Missing Contact Details", resolved.missingContactCount, "#B45309"],
                ["Duplicates Removed", resolved.duplicatesRemoved, "#64748B"],
              ].map(([l, v, c]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px dashed var(--border)" }}>
                  <span style={{ color: "var(--muted)" }}>{l}</span>
                  <strong style={{ color: c }}>{v}</strong>
                </div>
              ))}
            </div>
          </div>

          {/* Live Message Preview */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Live Message Preview</h3>
            {resolved.recipients.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <label style={labelStyle}>Preview As</label>
                <Select value={previewRecipient?.id || ""} onChange={(e) => setPreviewRecipientId(e.target.value)}>
                  {resolved.recipients.slice(0, 30).map((r) => (
                    <option key={r.id} value={r.id}>{r.name} {r.className ? `(${r.className}-${r.section})` : ""}</option>
                  ))}
                </Select>
              </div>
            )}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
              {channels.map((id) => {
                const label = COMM_CHANNELS.find((c) => c.id === id)?.label || id;
                return (
                  <button key={id} type="button" onClick={() => setPreviewChannel(id)} style={chipStyle(previewChannel === id)}>
                    {label}
                  </button>
                );
              })}
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, background: previewChannel === "WHATSAPP" ? "#F0FDF4" : "#F8FAFC", fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <strong style={{ color: "#17365D" }}>{previewMeta.schoolName}</strong>
                <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 6px", borderRadius: 99, background: priority === "Urgent" ? "#FEE2E2" : priority === "Important" ? "#FEF3C7" : "#DBEAFE", color: priority === "Urgent" ? "#B91C1C" : priority === "Important" ? "#B45309" : "#1D4ED8" }}>
                  {priority}
                </span>
              </div>
              <div style={{ fontWeight: 700, color: "#0F172A", marginBottom: 6 }}>
                {resolveMessageVariables(subject || "Subject preview...", previewRecipient, previewMeta)}
              </div>
              <div style={{ whiteSpace: "pre-wrap", color: "#334155", lineHeight: 1.55 }}>
                {resolveMessageVariables(message || "Type your message to preview personalised output.", previewRecipient, previewMeta)}
              </div>
              {attachments.length > 0 && previewChannel !== "SMS" && (
                <div style={{ marginTop: 8, fontSize: 11.5, color: "#475569" }}>
                  Attachments: {attachments.map((a) => a.name).join(", ")}
                </div>
              )}
              {deliveryMode === "SCHEDULED" && scheduleDate && (
                <div style={{ marginTop: 8, fontSize: 11, color: "#B45309" }}>Scheduled: {scheduleDate} {scheduleTime}</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div style={{ position: "sticky", bottom: 0, zIndex: 20, marginTop: 4, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 18px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, boxShadow: "0 -6px 20px rgba(15,23,42,0.06)" }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
          Recipients: <strong style={{ color: "#17365D" }}>{resolved.counts.total}</strong> · Channels: <strong style={{ color: "#17365D" }}>{channels.length}</strong> · <span style={{ color: "#B45309" }}>Demo Mode</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={resetForm}><RotateCcw size={14} /> Reset</Button>
          <Button variant="secondary" onClick={() => executeSave("DRAFT")}><Save size={14} /> Save Draft</Button>
          <Button variant="secondary" onClick={() => setRecipientsDrawerOpen(true)}><Eye size={14} /> Preview</Button>
          <Button
            variant="primary"
            onClick={() => {
              const err = validateForSend();
              if (err) { setFormError(err); return; }
              setConfirmOpen(true);
            }}
          >
            <Send size={14} /> {deliveryMode === "SCHEDULED" ? "Schedule Notification" : "Send Notification"}
          </Button>
        </div>
      </div>

      {/* Recipients Drawer */}
      <SideDrawer open={recipientsDrawerOpen} onClose={() => setRecipientsDrawerOpen(false)} title={`Final Recipients (${resolved.counts.total})`}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Input value={drawerSearch} onChange={(e) => setDrawerSearch(e.target.value)} placeholder="Search recipients..." />
          <div style={{ maxHeight: 460, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead><tr style={{ background: "#F8FAFC", textAlign: "left" }}><th style={{ padding: 7 }}>Recipient</th><th style={{ padding: 7 }}>SMS/WA</th><th style={{ padding: 7 }}>Email</th></tr></thead>
              <tbody>
                {filteredDrawerRecipients.map((r) => (
                  <tr key={r.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ padding: 7 }}><strong>{r.name}</strong><div style={{ fontSize: 11, color: "var(--muted)" }}>{r.kind} {r.className ? `· ${r.className}-${r.section}` : ""}</div></td>
                    <td style={{ padding: 7, color: r.smsEligible ? "#15803D" : "#DC2626" }}>{r.smsEligible ? "Ready" : "Missing"}</td>
                    <td style={{ padding: 7, color: r.emailEligible ? "#15803D" : "#DC2626" }}>{r.emailEligible ? "Ready" : "Missing"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </SideDrawer>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div style={modalOverlayStyle} onClick={() => setConfirmOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>Confirm {deliveryMode === "SCHEDULED" ? "Schedule" : "Send"}</h3>
              <button type="button" onClick={() => setConfirmOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>
            <p style={{ fontSize: 13.5, color: "#334155", lineHeight: 1.55 }}>
              You are {deliveryMode === "SCHEDULED" ? "scheduling" : "sending"} a notification to <strong>{resolved.counts.total}</strong> recipient(s) through <strong>{channels.map((id) => COMM_CHANNELS.find((c) => c.id === id)?.label || id).join(", ")}</strong>.
            </p>
            <div style={{ fontSize: 12, color: "#B45309", background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "8px 10px", marginBottom: 14 }}>
              Demo Mode: SMS, WhatsApp, and Email are simulated locally. In-app notifications are persisted in browser storage.
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => executeSave(deliveryMode)}>Confirm</Button>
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
const chipStyle = (active) => ({
  padding: "5px 11px",
  borderRadius: 99,
  fontSize: 12,
  fontWeight: 600,
  border: active ? "1px solid #2563EB" : "1px solid var(--border)",
  background: active ? "#2563EB" : "#fff",
  color: active ? "#fff" : "#334155",
  cursor: "pointer",
});
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
