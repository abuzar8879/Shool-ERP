import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  BellRing,
  Bold,
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Italic,
  List,
  MoreVertical,
  Paperclip,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Underline,
  Upload,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  Select,
  SideDrawer,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import {
  COMM_CHANNELS,
  deleteCommAttachment,
  resolveRecipients,
  saveCommAttachment,
} from "../../data/communicationStore.js";
import {
  CIRCULAR_CATEGORIES,
  buildCircularA4Html,
  deleteDraftCircular,
  deriveCircularStatus,
  duplicateCircular,
  generateCircularNumber,
  getCircularTrackingStats,
  getCirculars,
  saveCircular,
  sendCircularReminders,
  subscribeCircularStore,
  updateCircularFlags,
} from "../../data/circularStore.js";

function statusStyle(st) {
  if (st === "Published") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (st === "Scheduled") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (st === "Expired") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (st === "Unpublished") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  if (st === "Archived") return { bg: "#E2E8F0", color: "#334155", border: "#CBD5E1" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function fmtBytes(b) {
  if (!b) return "0 KB";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export default function CircularManagementPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const editorRef = useRef(null);
  const fileRef = useRef(null);
  const [tick, setTick] = useState(0);
  const [mode, setMode] = useState("list"); // list | create

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Create / Edit Form state
  const [editingId, setEditingId] = useState("");
  const [circularNo, setCircularNo] = useState("");
  const [circularDate, setCircularDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [contentHtml, setContentHtml] = useState("");
  const [signatoryName, setSignatoryName] = useState("Principal");
  const [signatoryDesignation, setSignatoryDesignation] = useState("Authorised Signatory");
  const [audienceScope, setAudienceScope] = useState("Entire School");
  const [recipientType, setRecipientType] = useState("All Applicable Recipients");
  const [classNames, setClassNames] = useState([]);
  const [sectionKeys, setSectionKeys] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [pubMode, setPubMode] = useState("IMMEDIATE"); // IMMEDIATE | SCHEDULED
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [expiryDate, setExpiryDate] = useState("");
  const [requireAck, setRequireAck] = useState(false);
  const [ackDeadline, setAckDeadline] = useState("");
  const [channels, setChannels] = useState(["IN_APP"]);
  const [formError, setFormError] = useState("");

  // Menus, Drawers & Modals
  const [menuState, setMenuState] = useState(null);
  const [previewCircular, setPreviewCircular] = useState(null);
  const [ackDrawer, setAckDrawer] = useState(null);
  const [ackTab, setAckTab] = useState("ALL");
  const [ackSearch, setAckSearch] = useState("");
  const [reminderModal, setReminderModal] = useState(null);
  const [reminderChannels, setReminderChannels] = useState(["IN_APP"]);
  const [reminderMessage, setReminderMessage] = useState("");
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeCircularStore(() => setTick((v) => v + 1)), []);
  useEffect(() => {
    const close = () => setMenuState(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("click", close); window.removeEventListener("scroll", close, true); };
  }, []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: filterYear || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, filterYear]
  );

  const yearLabel = useMemo(
    () => academicYears.find((y) => y.id === filterYear)?.name || activeYear?.name || "2026-2027",
    [academicYears, filterYear, activeYear?.name]
  );

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const allCirculars = useMemo(() => getCirculars(scope), [scope, tick]);

  const enriched = useMemo(
    () => allCirculars.map((c) => ({ c, status: deriveCircularStatus(c), stats: getCircularTrackingStats(c) })),
    [allCirculars]
  );

  const summary = useMemo(() => ({
    total: enriched.length,
    published: enriched.filter((x) => x.status === "Published").length,
    scheduled: enriched.filter((x) => x.status === "Scheduled").length,
    pendingAck: enriched.reduce((a, x) => a + (x.status === "Published" ? x.stats.pendingCount : 0), 0),
  }), [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter(({ c, status }) => {
      if (filterCategory !== "ALL" && c.category !== filterCategory) return false;
      if (filterStatus !== "ALL" && status !== filterStatus) return false;
      if (filterClass !== "ALL" && c.audienceScope !== "Entire School" && !(c.classNames || []).includes(filterClass)) return false;
      if (filterSection !== "ALL" && c.audienceScope === "Selected Sections" && !(c.sectionKeys || []).includes(`${filterClass}::${filterSection}`)) return false;
      const d = String(c.publishAt || c.createdAt).slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      if (q && !`${c.circularNo} ${c.title} ${c.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [enriched, filterCategory, filterStatus, filterClass, filterSection, fromDate, toDate, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const includesParents = recipientType === "Parents" || recipientType === "All Applicable Recipients";
  const draftResolved = useMemo(
    () =>
      resolveRecipients({
        sendTo:
          audienceScope === "Entire School"
            ? recipientType === "Teachers" ? "All Teachers" : recipientType === "Students" ? "All Students" : "All Parents"
            : audienceScope === "Selected Sections" ? "Section-wise" : "Class-wise",
        classNames,
        sectionNames: sectionKeys,
        recipientType: recipientType === "Students" ? "Students" : recipientType === "Parents" ? "Parents" : "Both",
        scope,
      }),
    [audienceScope, recipientType, classNames, sectionKeys, scope, tick]
  );

  const openCreate = (existing = null) => {
    setFormError("");
    if (existing) {
      setEditingId(existing.id);
      setCircularNo(existing.circularNo);
      setCircularDate(existing.circularDate || new Date().toISOString().slice(0, 10));
      setTitle(existing.title || "");
      setCategory(existing.category || "General");
      setContentHtml(existing.contentHtml || "");
      setSignatoryName(existing.signatoryName || "Principal");
      setSignatoryDesignation(existing.signatoryDesignation || "Authorised Signatory");
      setAudienceScope(existing.audienceScope || "Entire School");
      setRecipientType(existing.recipientType || "All Applicable Recipients");
      setClassNames(existing.classNames || []);
      setSectionKeys(existing.sectionKeys || []);
      setAttachments(existing.attachments || []);
      setExpiryDate(existing.expiryDate || "");
      setRequireAck(Boolean(existing.requireAcknowledgement));
      setAckDeadline(existing.ackDeadline || "");
      setChannels(existing.channels || ["IN_APP"]);
    } else {
      setEditingId("");
      setCircularNo(generateCircularNumber(scope.schoolId, scope.academicYearId, yearLabel));
      setCircularDate(new Date().toISOString().slice(0, 10));
      setTitle("");
      setCategory("General");
      setContentHtml("");
      setSignatoryName("Principal");
      setSignatoryDesignation("Authorised Signatory");
      setAudienceScope("Entire School");
      setRecipientType("All Applicable Recipients");
      setClassNames([]);
      setSectionKeys([]);
      setAttachments([]);
      setPubMode("IMMEDIATE");
      setScheduleDate("");
      setScheduleTime("09:00");
      setExpiryDate("");
      setRequireAck(false);
      setAckDeadline("");
      setChannels(["IN_APP"]);
    }
    setMode("create");
    setTimeout(() => { if (editorRef.current) editorRef.current.innerHTML = existing?.contentHtml || ""; }, 0);
  };

  const handleSave = (saveMode) => {
    setFormError("");
    try {
      const publishAt = saveMode === "SCHEDULED" && scheduleDate ? `${scheduleDate}T${scheduleTime || "09:00"}` : "";
      saveCircular({
        data: {
          id: editingId || undefined,
          circularNo,
          schoolId: scope.schoolId,
          branchId: scope.branchId,
          academicYearId: scope.academicYearId,
          circularDate,
          title,
          category,
          contentHtml,
          signatoryName,
          signatoryDesignation,
          audienceScope,
          recipientType,
          classNames,
          sectionKeys,
          attachments,
          publishAt,
          expiryDate,
          requireAcknowledgement: includesParents && requireAck,
          ackDeadline,
          channels,
        },
        mode: saveMode,
        user,
        academicYearLabel: yearLabel,
      });
      setConfirmPublishOpen(false);
      setToast({
        type: "success",
        message: saveMode === "DRAFT" ? "Circular saved as draft." : saveMode === "SCHEDULED" ? "Circular scheduled." : "Circular published.",
      });
      setMode("list");
    } catch (e) {
      setConfirmPublishOpen(false);
      setFormError(e.message);
    }
  };

  const handlePrintPdf = (c) => {
    const html = buildCircularA4Html(c, activeSchool || { name: "Greenwood Public School" }, activeBranch || { name: "Main Campus" });
    const win = window.open("", "_blank", "width=920,height=780");
    if (!win) { setToast({ type: "error", message: "Please allow pop-ups to print/PDF." }); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
  };

  const handleExportExcel = () => {
    if (!filtered.length) return;
    const rows = filtered.map(({ c, status, stats }) => ({
      "Circular No": c.circularNo,
      Title: c.title,
      Category: c.category,
      Audience: c.audienceScope,
      "Published Date": (c.publishAt || c.createdAt || "").slice(0, 10),
      "Expiry Date": c.expiryDate || "—",
      "Published By": c.createdBy || "School Admin",
      Read: `${stats.readCount}/${stats.totalParents}`,
      Acknowledged: c.requireAcknowledgement ? `${stats.ackCount}/${stats.totalParents}` : "N/A",
      Status: status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Circulars");
    XLSX.writeFile(wb, `PowerStudent-Circulars-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const meta = await saveCommAttachment(file);
      setAttachments((prev) => [...prev, meta]);
    } catch (err) {
      setFormError(err.message);
    }
  };

  // ---------- CREATE / EDIT VIEW ----------
  if (mode === "create") {
    const draftObj = { circularNo, circularDate, title, category, contentHtml, signatoryName, signatoryDesignation };
    const availableSecs = [];
    classNames.forEach((cn) => {
      const cls = classList.find((x) => x.name === cn);
      (cls?.sections || []).forEach((s) => availableSecs.push({ key: `${cn}::${s.name}`, label: `${cn} - ${s.name}` }));
    });
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back</Button>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>{editingId ? "Edit Circular" : "Create Circular"}</h1>
          </div>
          <Button variant="secondary" onClick={() => setPreviewCircular(draftObj)}><Eye size={14} /> Preview A4</Button>
        </div>

        {formError && (
          <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 13 }}>
            <AlertTriangle size={14} style={{ marginRight: 6, verticalAlign: "middle" }} /> {formError}
          </div>
        )}

        {/* Section A */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section A — Circular Information</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginBottom: 12 }}>
            <div><label style={labelStyle}>Academic Year</label><Input value={yearLabel} readOnly disabled /></div>
            <div><label style={labelStyle}>Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly disabled /></div>
            <div><label style={labelStyle}>Circular Number</label><Input value={circularNo} readOnly disabled /></div>
            <div><label style={labelStyle}>Circular Date</label><Input type="date" value={circularDate} onChange={(e) => setCircularDate(e.target.value)} /></div>
            <div><label style={labelStyle}>Category *</label><Select value={category} onChange={(e) => setCategory(e.target.value)}>{CIRCULAR_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
            <div><label style={labelStyle}>Authorised Signatory</label><Input value={signatoryName} onChange={(e) => setSignatoryName(e.target.value)} /></div>
            <div><label style={labelStyle}>Designation</label><Input value={signatoryDesignation} onChange={(e) => setSignatoryDesignation(e.target.value)} /></div>
          </div>
          <div style={{ marginBottom: 12 }}><label style={labelStyle}>Circular Title *</label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Annual Day Celebration Notice" /></div>
          <div>
            <label style={labelStyle}>Circular Description / Content *</label>
            <div style={{ display: "flex", gap: 4, padding: 6, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: "8px 8px 0 0" }}>
              {[["bold", Bold], ["italic", Italic], ["underline", Underline], ["insertUnorderedList", List]].map(([cmd, Icon]) => (
                <button key={cmd} type="button" onClick={() => { editorRef.current?.focus(); document.execCommand(cmd, false, null); setContentHtml(editorRef.current?.innerHTML || ""); }} style={toolBtnStyle}><Icon size={14} /></button>
              ))}
            </div>
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => setContentHtml(e.currentTarget.innerHTML)}
              style={{ minHeight: 150, padding: 12, border: "1px solid var(--border)", borderTop: "none", borderRadius: "0 0 8px 8px", fontSize: 13.5, lineHeight: 1.6, outline: "none" }}
            />
          </div>
        </div>

        {/* Section B */}
        <div style={cardStyle}>
          <h3 style={secTitleStyle}>Section B — Audience Selection</h3>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 10 }}>
            {["Entire School", "Selected Classes", "Selected Sections"].map((sc) => (
              <label key={sc} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <input type="radio" checked={audienceScope === sc} onChange={() => setAudienceScope(sc)} /> {sc}
              </label>
            ))}
          </div>
          <div style={{ maxWidth: 260, marginBottom: 10 }}>
            <label style={labelStyle}>Recipient Type</label>
            <Select value={recipientType} onChange={(e) => setRecipientType(e.target.value)}>
              <option value="Parents">Parents</option>
              <option value="Students">Students</option>
              <option value="Teachers">Teachers</option>
              <option value="All Applicable Recipients">All Applicable Recipients</option>
            </Select>
          </div>
          {(audienceScope === "Selected Classes" || audienceScope === "Selected Sections") && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {classList.map((c) => {
                const active = classNames.includes(c.name);
                return <button key={c.name} type="button" onClick={() => setClassNames((p) => active ? p.filter((x) => x !== c.name) : [...p, c.name])} style={chipStyle(active)}>{c.name}</button>;
              })}
            </div>
          )}
          {audienceScope === "Selected Sections" && availableSecs.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {availableSecs.map((s) => {
                const active = sectionKeys.includes(s.key);
                return <button key={s.key} type="button" onClick={() => setSectionKeys((p) => active ? p.filter((x) => x !== s.key) : [...p, s.key])} style={chipStyle(active)}>{s.label}</button>;
              })}
            </div>
          )}
          <div style={{ fontSize: 12.5, color: "#1D4ED8", fontWeight: 600 }}>Eligible Recipients: {draftResolved.counts.total}</div>
        </div>

        {/* Section C */}
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <h3 style={{ ...secTitleStyle, margin: 0 }}>Section C — Attachments</h3>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload size={13} /> Upload Attachment</Button>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileUpload} style={{ display: "none" }} />
          </div>
          {attachments.length === 0 ? (
            <div style={{ fontSize: 12.5, color: "var(--muted)" }}>No attachments uploaded (PDF, JPG, PNG allowed).</div>
          ) : attachments.map((a) => (
            <div key={a.fileId} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, marginTop: 6 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Paperclip size={13} /> {a.name} ({fmtBytes(a.size)})</span>
              <button type="button" onClick={async () => { await deleteCommAttachment(a.fileId); setAttachments((p) => p.filter((x) => x.fileId !== a.fileId)); }} style={{ background: "none", border: "none", color: "#DC2626", cursor: "pointer" }}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        {/* Section D & E */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Section D — Publication Settings</h3>
            <div style={{ display: "flex", gap: 14, marginBottom: 10 }}>
              <label style={{ fontSize: 13, fontWeight: 600, cursor: "pointer" }}><input type="radio" checked={pubMode === "IMMEDIATE"} onChange={() => setPubMode("IMMEDIATE")} /> Publish Immediately</label>
              <label style={{ fontSize: 13, fontWeight: 600, cursor: "pointer" }}><input type="radio" checked={pubMode === "SCHEDULED"} onChange={() => setPubMode("SCHEDULED")} /> Schedule</label>
            </div>
            {pubMode === "SCHEDULED" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                <div><label style={labelStyle}>Date</label><Input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} /></div>
                <div><label style={labelStyle}>Time</label><Input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} /></div>
              </div>
            )}
            <div style={{ marginBottom: 10 }}><label style={labelStyle}>Expiry Date (Optional)</label><Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} /></div>
            {includesParents && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 600, cursor: "pointer" }}><input type="checkbox" checked={requireAck} onChange={(e) => setRequireAck(e.target.checked)} /> Require Parent Acknowledgement</label>
                {requireAck && <div><label style={labelStyle}>Acknowledgement Deadline (Optional)</label><Input type="date" value={ackDeadline} onChange={(e) => setAckDeadline(e.target.value)} /></div>}
              </div>
            )}
          </div>
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Section E — Notification Channels</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {COMM_CHANNELS.map((ch) => (
                <label key={ch.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
                  <input type="checkbox" checked={channels.includes(ch.id)} onChange={() => setChannels((p) => p.includes(ch.id) ? p.filter((x) => x !== ch.id) : [...p, ch.id])} />
                  <strong>{ch.label}</strong> <span style={{ fontSize: 11.5, color: "var(--muted)" }}>({ch.status})</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Sticky Action Bar */}
        <div style={{ position: "sticky", bottom: 0, zIndex: 20, marginTop: 4, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 18px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, boxShadow: "0 -6px 20px rgba(15,23,42,0.06)" }}>
          <span style={{ fontSize: 13, color: "#334155" }}>Audience: <strong>{audienceScope}</strong> · Eligible: <strong>{draftResolved.counts.total}</strong></span>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={() => openCreate(null)}><RotateCcw size={13} /> Reset</Button>
            <Button variant="secondary" onClick={() => handleSave("DRAFT")}><Save size={13} /> Save Draft</Button>
            <Button variant="secondary" onClick={() => setPreviewCircular(draftObj)}><Eye size={13} /> Preview</Button>
            <Button variant="primary" onClick={() => setConfirmPublishOpen(true)}><Send size={13} /> {pubMode === "SCHEDULED" ? "Schedule Circular" : "Publish Circular"}</Button>
          </div>
        </div>

        {confirmPublishOpen && (
          <div style={modalOverlayStyle} onClick={() => setConfirmPublishOpen(false)}>
            <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
              <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Confirm {pubMode === "SCHEDULED" ? "Schedule" : "Publish"}</h3>
              <p style={{ fontSize: 13, color: "#334155" }}>
                {pubMode === "SCHEDULED" ? "Schedule" : "Publish"} <strong>{title || circularNo}</strong> to <strong>{draftResolved.counts.total}</strong> eligible recipient(s) ({audienceScope})?
              </p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
                <Button variant="secondary" onClick={() => setConfirmPublishOpen(false)}>Cancel</Button>
                <Button variant="primary" onClick={() => handleSave(pubMode)}>Confirm</Button>
              </div>
            </div>
          </div>
        )}

        {previewCircular && (
          <div style={modalOverlayStyle} onClick={() => setPreviewCircular(null)}>
            <div style={{ ...modalCardStyle, maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ margin: 0, color: "#17365D" }}>A4 Circular Preview</h3>
                <button type="button" onClick={() => setPreviewCircular(null)} style={iconBtnStyle}><X size={16} /></button>
              </div>
              <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 24, background: "#fff", fontFamily: "Georgia, serif" }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#17365D" }}>{activeSchool?.name || "Greenwood Public School"}</div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>{activeBranch?.name || "Main Campus"}</div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontFamily: "Arial, sans-serif", marginBottom: 14 }}>
                  <span><strong>Circular No.:</strong> {previewCircular.circularNo}</span>
                  <span><strong>Date:</strong> {previewCircular.circularDate}</span>
                </div>
                <h2 style={{ textAlign: "center", fontSize: 17, color: "#17365D" }}>{previewCircular.title || "Untitled Circular"}</h2>
                <div style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: previewCircular.contentHtml || "" }} />
                <div style={{ textAlign: "right", marginTop: 32, fontFamily: "Arial, sans-serif", fontSize: 12.5 }}>
                  <strong>{previewCircular.signatoryName}</strong><div>{previewCircular.signatoryDesignation}</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
                <Button variant="secondary" onClick={() => handlePrintPdf(previewCircular)}><Printer size={13} /> Print / PDF</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- LIST VIEW ----------
  return (
    <div className="cm-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .cm-page .cm-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 900px) { .cm-page .cm-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .cm-page .cm-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Circular Management</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>Create, publish, print, and track parent acknowledgements for school circulars.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" disabled={!filtered.length} onClick={handleExportExcel}><FileSpreadsheet size={14} /> Export Excel ({filtered.length})</Button>
          <Button variant="primary" onClick={() => openCreate(null)}><Plus size={14} /> Create Circular</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="cm-kpi-grid">
        {[
          { key: "ALL", label: "Total Circulars", value: summary.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: FileText },
          { key: "Published", label: "Published Circulars", value: summary.published, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2 },
          { key: "Scheduled", label: "Scheduled Circulars", value: summary.scheduled, bg: "#DBEAFE", color: "#1E40AF", Icon: CalendarClock },
          { key: "ALL", label: "Pending Acknowledgements", value: summary.pendingAck, bg: "#FEF3C7", color: "#B45309", Icon: BellRing },
        ].map((k) => (
          <button key={k.label} type="button" onClick={() => setFilterStatus(k.key)} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left" }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div><div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A" }}>{k.value}</div></div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center" }}><k.Icon size={18} /></div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div style={{ ...cardStyle, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
        <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="No. or title..." /></div>
        <div><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{(academicYears.length ? academicYears : [{ id: activeYear?.id || "ay-2026-27", name: activeYear?.name || "2026-2027" }]).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
        <div><label style={labelStyle}>Class</label><Select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setFilterSection("ALL"); }}><option value="ALL">All</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
        <div><label style={labelStyle}>Category</label><Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}><option value="ALL">All</option>{CIRCULAR_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
        <div><label style={labelStyle}>Status</label><Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="ALL">All</option>{["Draft", "Scheduled", "Published", "Expired", "Unpublished", "Archived"].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
        <div><label style={labelStyle}>From</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
        <div><label style={labelStyle}>To</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
        <Button variant="secondary" onClick={() => { setSearch(""); setFilterClass("ALL"); setFilterSection("ALL"); setFilterCategory("ALL"); setFilterStatus("ALL"); setFromDate(""); setToDate(""); }}><RotateCcw size={13} /> Reset</Button>
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead>
            <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
              <th style={{ padding: "10px 12px" }}>Circular No.</th>
              <th style={{ padding: "10px 12px" }}>Title</th>
              <th style={{ padding: "10px 12px" }}>Category</th>
              <th style={{ padding: "10px 12px" }}>Audience</th>
              <th style={{ padding: "10px 12px" }}>Published</th>
              <th style={{ padding: "10px 12px" }}>Read / Ack</th>
              <th style={{ padding: "10px 12px" }}>Status</th>
              <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr><td colSpan={8} style={{ padding: 40, textAlign: "center", color: "var(--muted)" }}>No circulars found. Click <strong>Create Circular</strong> to publish one.</td></tr>
            ) : paged.map(({ c, status, stats }) => {
              const st = statusStyle(status);
              return (
                <tr key={c.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{c.circularNo}</td>
                  <td style={{ padding: "10px 12px", fontWeight: 600 }}>{c.title}</td>
                  <td style={{ padding: "10px 12px" }}>{c.category}</td>
                  <td style={{ padding: "10px 12px" }}>{c.audienceScope}</td>
                  <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>{status === "Draft" ? "—" : (c.publishAt || c.createdAt).slice(0, 10)}</td>
                  <td style={{ padding: "10px 12px", whiteSpace: "nowrap" }}>
                    <div>Read: <strong>{stats.readCount}/{stats.totalParents}</strong></div>
                    {c.requireAcknowledgement && <div style={{ fontSize: 11, color: "#475569" }}>Ack: <strong>{stats.ackCount}/{stats.totalParents}</strong></div>}
                  </td>
                  <td style={{ padding: "10px 12px" }}><span style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 99, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>{status}</span></td>
                  <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button type="button" title="View" onClick={() => setPreviewCircular(c)} style={iconBtnStyle}><Eye size={13} /></button>
                      <button type="button" title="Edit" onClick={() => openCreate(c)} style={iconBtnStyle}><Pencil size={13} /></button>
                      <button type="button" title="More" onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenuState({ c, status, top: Math.min(window.innerHeight - 280, r.bottom + 4), left: Math.max(8, r.right - 190) }); }} style={iconBtnStyle}><MoreVertical size={13} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div style={{ padding: "12px 16px" }}>
            <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
          </div>
        )}
      </div>

      {/* Portal Three-Dot Menu */}
      {menuState && createPortal(
        <div onClick={(e) => e.stopPropagation()} style={{ position: "fixed", top: menuState.top, left: menuState.left, zIndex: 1200, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 6, width: 195, boxShadow: "0 14px 36px rgba(15,23,42,0.18)" }}>
          <button type="button" style={menuItemStyle} onClick={() => { duplicateCircular(menuState.c.id, yearLabel); setMenuState(null); setToast({ type: "success", message: "Circular duplicated as draft." }); }}><Copy size={13} /> Duplicate</button>
          <button type="button" style={menuItemStyle} onClick={() => { handlePrintPdf(menuState.c); setMenuState(null); }}><Download size={13} /> Download PDF</button>
          <button type="button" style={menuItemStyle} onClick={() => { handlePrintPdf(menuState.c); setMenuState(null); }}><Printer size={13} /> Print</button>
          <button type="button" style={menuItemStyle} onClick={() => { setAckTab("ALL"); setAckDrawer(menuState.c); setMenuState(null); }}><Eye size={13} /> View Acknowledgements</button>
          {menuState.c.requireAcknowledgement && menuState.status === "Published" && (
            <button type="button" style={menuItemStyle} onClick={() => { setReminderMessage(`Reminder: Please read and acknowledge ${menuState.c.circularNo} (${menuState.c.title}).`); setReminderModal(menuState.c); setMenuState(null); }}><BellRing size={13} /> Send Reminder</button>
          )}
          {menuState.status === "Published" && (
            <button type="button" style={menuItemStyle} onClick={() => { updateCircularFlags(menuState.c.id, { isUnpublished: true }); setMenuState(null); setToast({ type: "success", message: "Circular unpublished." }); }}><X size={13} /> Unpublish</button>
          )}
          {menuState.status === "Draft" && (
            <button type="button" style={menuItemStyle} onClick={() => { updateCircularFlags(menuState.c.id, { isDraft: false, isUnpublished: false, publishAt: new Date().toISOString() }); setMenuState(null); setToast({ type: "success", message: "Circular published." }); }}><Send size={13} /> Publish</button>
          )}
          {!menuState.c.isArchived && (
            <button type="button" style={menuItemStyle} onClick={() => { updateCircularFlags(menuState.c.id, { isArchived: true }); setMenuState(null); }}><Archive size={13} /> Archive</button>
          )}
          {menuState.status === "Draft" && (
            <button type="button" style={{ ...menuItemStyle, color: "#DC2626" }} onClick={() => { try { deleteDraftCircular(menuState.c.id); setToast({ type: "success", message: "Draft deleted." }); } catch (err) { setToast({ type: "error", message: err.message }); } setMenuState(null); }}><Trash2 size={13} /> Delete Draft</button>
          )}
        </div>,
        document.body
      )}

      {/* Acknowledgement Drawer */}
      <SideDrawer open={Boolean(ackDrawer)} onClose={() => setAckDrawer(null)} title={ackDrawer ? `Acknowledgements — ${ackDrawer.circularNo}` : "Acknowledgements"}>
        {ackDrawer && (() => {
          const stats = getCircularTrackingStats(ackDrawer);
          const q = ackSearch.trim().toLowerCase();
          const list = stats.parents.filter((p) => {
            if (ackTab === "Not Read" && p.readAt) return false;
            if (ackTab === "Read" && !p.readAt) return false;
            if (ackTab === "Acknowledged" && !p.ackAt) return false;
            if (ackTab === "Pending" && p.ackAt) return false;
            if (q && !`${p.studentName} ${p.parentName} ${p.admissionNo}`.toLowerCase().includes(q)) return false;
            return true;
          });
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                {[["Total Parents", stats.totalParents], ["Read", stats.readCount], ["Acknowledged", stats.ackCount], ["Pending", stats.pendingCount]].map(([l, v]) => (
                  <div key={l} style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 10px" }}><div style={{ fontSize: 11, color: "var(--muted)" }}>{l}</div><div style={{ fontSize: 18, fontWeight: 700, color: "#17365D" }}>{v}</div></div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                {["ALL", "Not Read", "Read", "Acknowledged", "Pending"].map((t) => (
                  <button key={t} type="button" onClick={() => setAckTab(t)} style={chipStyle(ackTab === t)}>{t}</button>
                ))}
              </div>
              <Input value={ackSearch} onChange={(e) => setAckSearch(e.target.value)} placeholder="Search student or parent..." />
              <div style={{ maxHeight: 340, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead><tr style={{ background: "#F8FAFC", textAlign: "left" }}><th style={{ padding: 7 }}>Parent / Student</th><th style={{ padding: 7 }}>Status</th><th style={{ padding: 7 }}>Ack Date</th></tr></thead>
                  <tbody>
                    {list.map((p) => (
                      <tr key={p.parentKey} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: 7 }}><strong>{p.parentName}</strong><div style={{ fontSize: 11, color: "var(--muted)" }}>{p.studentName} · {p.className}-{p.section}</div></td>
                        <td style={{ padding: 7 }}>{p.status}</td>
                        <td style={{ padding: 7 }}>{p.ackAt ? p.ackAt.slice(0, 10) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </SideDrawer>

      {/* Reminder Modal */}
      {reminderModal && (
        <div style={modalOverlayStyle} onClick={() => setReminderModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Send Acknowledgement Reminder</h3>
            <p style={{ fontSize: 12.5, color: "var(--muted)" }}>Pending parents: <strong>{getCircularTrackingStats(reminderModal).pendingCount}</strong></p>
            <Input value={reminderMessage} onChange={(e) => setReminderMessage(e.target.value)} style={{ marginBottom: 10 }} />
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
              {COMM_CHANNELS.map((ch) => (
                <label key={ch.id} style={{ fontSize: 12.5, cursor: "pointer" }}>
                  <input type="checkbox" checked={reminderChannels.includes(ch.id)} onChange={() => setReminderChannels((p) => p.includes(ch.id) ? p.filter((x) => x !== ch.id) : [...p, ch.id])} /> {ch.label}
                </label>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setReminderModal(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => { try { const r = sendCircularReminders({ circularId: reminderModal.id, channels: reminderChannels, message: reminderMessage, user }); setReminderModal(null); setToast({ type: "success", message: `Reminder sent (Demo) to ${r.count} pending parent(s).` }); } catch (e) { setToast({ type: "error", message: e.message }); } }}>Send Reminder</Button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewCircular && (
        <div style={modalOverlayStyle} onClick={() => setPreviewCircular(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>{previewCircular.circularNo} — {previewCircular.title}</h3>
              <button type="button" onClick={() => setPreviewCircular(null)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 20, lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: previewCircular.contentHtml || "" }} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <Button variant="secondary" onClick={() => handlePrintPdf(previewCircular)}><Printer size={13} /> Print / PDF</Button>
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
const toolBtnStyle = { width: 30, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const menuItemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", fontSize: 12.5, background: "none", border: "none", borderRadius: 6, cursor: "pointer", textAlign: "left", color: "#1E293B" };
const chipStyle = (active) => ({ padding: "4px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600, border: active ? "1px solid #2563EB" : "1px solid var(--border)", background: active ? "#2563EB" : "#fff", color: active ? "#fff" : "#334155", cursor: "pointer" });
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
