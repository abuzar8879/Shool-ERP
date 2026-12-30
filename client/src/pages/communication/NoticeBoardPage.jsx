import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  Archive,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Copy,
  Eye,
  FileSpreadsheet,
  Grid2x2,
  List,
  MoreVertical,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import {
  COMM_CHANNELS,
  deleteCommAttachment,
  getCommAttachmentBlob,
  resolveRecipients,
  saveCommAttachment,
} from "../../data/communicationStore.js";
import {
  NOTICE_AUDIENCES,
  NOTICE_CATEGORIES,
  NOTICE_PRIORITIES,
  deleteDraftNotice,
  deriveNoticeStatus,
  duplicateNotice,
  getNoticeViewStats,
  getNotices,
  saveNotice,
  subscribeNoticeBoardStore,
  updateNoticeFlags,
} from "../../data/noticeBoardStore.js";

function statusStyle(st) {
  if (st === "Active") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (st === "Scheduled") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (st === "Expired") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (st === "Unpublished") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  if (st === "Archived") return { bg: "#E2E8F0", color: "#334155", border: "#CBD5E1" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function priorityStyle(p) {
  if (p === "Urgent") return { bg: "#FEE2E2", color: "#B91C1C" };
  if (p === "Important") return { bg: "#FEF3C7", color: "#B45309" };
  return { bg: "#DBEAFE", color: "#1D4ED8" };
}

function fmtBytes(b) {
  if (!b) return "0 KB";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export default function NoticeBoardPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const fileRef = useRef(null);
  const [tick, setTick] = useState(0);
  const [viewMode, setViewMode] = useState("card"); // card | list

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [filterPriority, setFilterPriority] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);

  // Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [priority, setPriority] = useState("Normal");
  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [audience, setAudience] = useState("Entire School");
  const [recipientType, setRecipientType] = useState("All Applicable Recipients");
  const [classNames, setClassNames] = useState([]);
  const [sectionKeys, setSectionKeys] = useState([]);
  const [pubMode, setPubMode] = useState("IMMEDIATE");
  const [pubDate, setPubDate] = useState("");
  const [pubTime, setPubTime] = useState("09:00");
  const [expiryDate, setExpiryDate] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [showOnDashboard, setShowOnDashboard] = useState(true);
  const [sendNotification, setSendNotification] = useState(false);
  const [channels, setChannels] = useState(["IN_APP"]);
  const [formError, setFormError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  // View / menu
  const [menuState, setMenuState] = useState(null);
  const [viewNotice, setViewNotice] = useState(null);
  const [viewAttUrl, setViewAttUrl] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeNoticeBoardStore(() => setTick((v) => v + 1)), []);
  useEffect(() => {
    const close = () => setMenuState(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => { window.removeEventListener("click", close); window.removeEventListener("scroll", close, true); };
  }, []);

  useEffect(() => {
    let alive = true;
    let url = "";
    setViewAttUrl("");
    const file = viewNotice?.attachments?.[0];
    if (file?.fileId) {
      getCommAttachmentBlob(file.fileId).then((res) => {
        if (!alive || !res?.blob) return;
        url = URL.createObjectURL(res.blob);
        setViewAttUrl(url);
      }).catch(() => {});
    }
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [viewNotice]);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: filterYear || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, filterYear]
  );

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const allNotices = useMemo(() => getNotices(scope), [scope, tick]);
  const enriched = useMemo(
    () => allNotices.map((n) => ({ n, status: deriveNoticeStatus(n), stats: getNoticeViewStats(n) })),
    [allNotices]
  );

  const summary = useMemo(() => ({
    active: enriched.filter((x) => x.status === "Active").length,
    scheduled: enriched.filter((x) => x.status === "Scheduled").length,
    pinned: enriched.filter((x) => x.n.isPinned && x.status === "Active").length,
    expired: enriched.filter((x) => x.status === "Expired").length,
  }), [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter(({ n, status }) => {
      if (filterCategory !== "ALL" && n.category !== filterCategory) return false;
      if (filterPriority !== "ALL" && n.priority !== filterPriority) return false;
      if (filterStatus === "PINNED") { if (!n.isPinned) return false; }
      else if (filterStatus !== "ALL" && status !== filterStatus) return false;
      if (filterClass !== "ALL" && n.audience !== "Entire School" && !(n.classNames || []).includes(filterClass)) return false;
      const d = String(n.publishAt || n.createdAt).slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      if (q && !`${n.title} ${n.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [enriched, filterCategory, filterPriority, filterStatus, filterClass, fromDate, toDate, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const eligiblePreview = useMemo(
    () =>
      resolveRecipients({
        sendTo:
          audience === "Teachers Only" ? "All Teachers"
            : audience === "Parents Only" ? "All Parents"
            : audience === "Students Only" ? "All Students"
            : audience === "Selected Sections" ? "Section-wise"
            : audience === "Selected Classes" ? "Class-wise" : "All Parents",
        classNames,
        sectionNames: sectionKeys,
        recipientType: recipientType === "Students" ? "Students" : recipientType === "Parents" ? "Parents" : "Both",
        scope,
      }),
    [audience, classNames, sectionKeys, recipientType, scope, tick]
  );

  const openDrawer = (existing = null) => {
    setFormError("");
    if (existing) {
      setEditingId(existing.id);
      setTitle(existing.title || "");
      setCategory(existing.category || "General");
      setPriority(existing.priority || "Normal");
      setDescription(existing.description || "");
      setAttachments(existing.attachments || []);
      setAudience(existing.audience || "Entire School");
      setRecipientType(existing.recipientType || "All Applicable Recipients");
      setClassNames(existing.classNames || []);
      setSectionKeys(existing.sectionKeys || []);
      setExpiryDate(existing.expiryDate || "");
      setIsPinned(Boolean(existing.isPinned));
      setShowOnDashboard(existing.showOnDashboard !== false);
      setSendNotification(Boolean(existing.sendNotification));
      setChannels(existing.channels || ["IN_APP"]);
    } else {
      setEditingId("");
      setTitle("");
      setCategory("General");
      setPriority("Normal");
      setDescription("");
      setAttachments([]);
      setAudience("Entire School");
      setRecipientType("All Applicable Recipients");
      setClassNames([]);
      setSectionKeys([]);
      setPubMode("IMMEDIATE");
      setPubDate("");
      setPubTime("09:00");
      setExpiryDate("");
      setIsPinned(false);
      setShowOnDashboard(true);
      setSendNotification(false);
      setChannels(["IN_APP"]);
    }
    setDrawerOpen(true);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const meta = await saveCommAttachment(file);
      setAttachments((p) => [...p, meta]);
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleSave = (saveMode) => {
    setFormError("");
    try {
      const publishAt = saveMode === "SCHEDULED" && pubDate ? `${pubDate}T${pubTime || "09:00"}` : "";
      saveNotice({
        data: {
          id: editingId || undefined,
          schoolId: scope.schoolId,
          branchId: scope.branchId,
          academicYearId: scope.academicYearId,
          title,
          category,
          priority,
          description,
          attachments,
          audience,
          recipientType,
          classNames,
          sectionKeys,
          publishAt,
          expiryDate,
          isPinned,
          showOnDashboard,
          sendNotification,
          channels,
        },
        mode: saveMode,
        user,
      });
      setConfirmOpen(false);
      setDrawerOpen(false);
      setToast({
        type: "success",
        message: saveMode === "DRAFT" ? "Notice saved as draft." : saveMode === "SCHEDULED" ? "Notice scheduled." : "Notice published.",
      });
    } catch (e) {
      setConfirmOpen(false);
      setFormError(e.message);
    }
  };

  const handleExportExcel = () => {
    if (!filtered.length) return;
    const rows = filtered.map(({ n, status, stats }) => ({
      Title: n.title,
      Category: n.category,
      Priority: n.priority,
      Audience: n.audience,
      Pinned: n.isPinned ? "Yes" : "No",
      Published: status === "Draft" ? "—" : (n.publishAt || n.createdAt).slice(0, 10),
      Expiry: n.expiryDate || "—",
      "Unique Views": stats.uniqueViewers,
      "Total Views": stats.totalViews,
      Status: status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Notice Board");
    XLSX.writeFile(wb, `PowerStudent-Notices-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="nb-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .nb-page .nb-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .nb-page .nb-card-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
        @media (max-width: 1024px) { .nb-page .nb-card-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .nb-page .nb-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 600px) { .nb-page .nb-card-grid, .nb-page .nb-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Notice Board</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>Publish pinned announcements, images, and alerts to dashboards and portals.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" disabled={!filtered.length} onClick={handleExportExcel}><FileSpreadsheet size={14} /> Export Excel ({filtered.length})</Button>
          <Button variant="primary" onClick={() => openDrawer(null)}><Plus size={14} /> Create Notice</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="nb-kpi-grid">
        {[
          { key: "Active", label: "Active Notices", value: summary.active, bg: "#DCFCE7", color: "#15803D", Icon: CheckCircle2 },
          { key: "Scheduled", label: "Scheduled Notices", value: summary.scheduled, bg: "#DBEAFE", color: "#1D4ED8", Icon: BellRing },
          { key: "PINNED", label: "Pinned Notices", value: summary.pinned, bg: "#EFF6FF", color: "#1E40AF", Icon: Pin },
          { key: "Expired", label: "Expired Notices", value: summary.expired, bg: "#FFEDD5", color: "#C2410C", Icon: ClipboardList },
        ].map((k) => (
          <button key={k.label} type="button" onClick={() => setFilterStatus(filterStatus === k.key ? "ALL" : k.key)} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", textAlign: "left", border: filterStatus === k.key ? "2px solid #2563EB" : "1px solid var(--border)" }}>
            <div><div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div><div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A" }}>{k.value}</div></div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center" }}><k.Icon size={18} /></div>
          </button>
        ))}
      </div>

      {/* Filters & View Toggle */}
      <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
        <div style={{ flex: "1 1 170px" }}><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Notice title..." /></div>
        <div style={{ flex: "0 1 140px" }}><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{(academicYears.length ? academicYears : [{ id: activeYear?.id || "ay-2026-27", name: activeYear?.name || "2026-2027" }]).map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
        <div style={{ flex: "0 1 130px" }}><label style={labelStyle}>Category</label><Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}><option value="ALL">All</option>{NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
        <div style={{ flex: "0 1 120px" }}><label style={labelStyle}>Priority</label><Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}><option value="ALL">All</option>{NOTICE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</Select></div>
        <div style={{ flex: "0 1 125px" }}><label style={labelStyle}>Status</label><Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="ALL">All</option>{["Draft", "Scheduled", "Active", "Expired", "Unpublished", "Archived"].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
        <div style={{ flex: "0 1 135px" }}><label style={labelStyle}>From</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
        <div style={{ flex: "0 1 135px" }}><label style={labelStyle}>To</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
        <Button variant="secondary" onClick={() => { setSearch(""); setFilterClass("ALL"); setFilterCategory("ALL"); setFilterPriority("ALL"); setFilterStatus("ALL"); setFromDate(""); setToDate(""); }}><RotateCcw size={13} /> Reset</Button>
        <div style={{ display: "inline-flex", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
          <button type="button" onClick={() => setViewMode("card")} style={{ padding: "8px 10px", background: viewMode === "card" ? "#2563EB" : "#fff", color: viewMode === "card" ? "#fff" : "#475569", border: "none", cursor: "pointer" }}><Grid2x2 size={15} /></button>
          <button type="button" onClick={() => setViewMode("list")} style={{ padding: "8px 10px", background: viewMode === "list" ? "#2563EB" : "#fff", color: viewMode === "list" ? "#fff" : "#475569", border: "none", cursor: "pointer" }}><List size={15} /></button>
        </div>
      </div>

      {/* Listing */}
      {paged.length === 0 ? (
        <div style={{ ...cardStyle, textAlign: "center", padding: 48, color: "var(--muted)" }}>
          <ClipboardList size={34} style={{ opacity: 0.4, marginBottom: 8 }} />
          <div>No notices found. Click <strong>Create Notice</strong> to publish one.</div>
        </div>
      ) : viewMode === "card" ? (
        <div className="nb-card-grid">
          {paged.map(({ n, status, stats }) => {
            const st = statusStyle(status);
            const ps = priorityStyle(n.priority);
            return (
              <div key={n.id} style={{ ...cardStyle, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 10 }}>
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6, marginBottom: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      {n.isPinned && <Pin size={14} color="#2563EB" />}
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 99, background: "#F1F5F9", color: "#334155" }}>{n.category}</span>
                      <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 99, background: ps.bg, color: ps.color }}>{n.priority}</span>
                    </div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenuState({ n, status, top: Math.min(window.innerHeight - 250, r.bottom + 4), left: Math.max(8, r.right - 175) }); }} style={iconBtnStyle}><MoreVertical size={13} /></button>
                  </div>
                  <h3 style={{ margin: "0 0 6px", fontSize: 15.5, color: "#0F172A" }}>{n.title}</h3>
                  <p style={{ margin: 0, fontSize: 12.5, color: "#475569", lineHeight: 1.5 }}>{String(n.description || "").slice(0, 120)}</p>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, paddingTop: 8, borderTop: "1px solid var(--border)", fontSize: 11.5, color: "var(--muted)" }}>
                  <span>{n.audience} · {stats.uniqueViewers} views</span>
                  <span style={{ fontWeight: 700, padding: "2px 7px", borderRadius: 99, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>{status}</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead><tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}><th style={{ padding: "10px 12px" }}>Title</th><th style={{ padding: "10px 12px" }}>Category</th><th style={{ padding: "10px 12px" }}>Audience</th><th style={{ padding: "10px 12px" }}>Priority</th><th style={{ padding: "10px 12px" }}>Published</th><th style={{ padding: "10px 12px" }}>Views</th><th style={{ padding: "10px 12px" }}>Status</th><th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th></tr></thead>
            <tbody>
              {paged.map(({ n, status, stats }) => {
                const st = statusStyle(status);
                return (
                  <tr key={n.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 600 }}>{n.isPinned && <Pin size={12} color="#2563EB" style={{ marginRight: 5 }} />}{n.title}</td>
                    <td style={{ padding: "10px 12px" }}>{n.category}</td>
                    <td style={{ padding: "10px 12px" }}>{n.audience}</td>
                    <td style={{ padding: "10px 12px" }}>{n.priority}</td>
                    <td style={{ padding: "10px 12px" }}>{status === "Draft" ? "—" : (n.publishAt || n.createdAt).slice(0, 10)}</td>
                    <td style={{ padding: "10px 12px" }}>{stats.uniqueViewers}</td>
                    <td style={{ padding: "10px 12px" }}><span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: st.bg, color: st.color }}>{status}</span></td>
                    <td style={{ padding: "10px 12px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button type="button" onClick={() => setViewNotice(n)} style={iconBtnStyle}><Eye size={13} /></button>
                        <button type="button" onClick={() => openDrawer(n)} style={iconBtnStyle}><Pencil size={13} /></button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenuState({ n, status, top: Math.min(window.innerHeight - 250, r.bottom + 4), left: Math.max(8, r.right - 175) }); }} style={iconBtnStyle}><MoreVertical size={13} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > 0 && (
        <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
      )}

      {/* Portal Three-dot Menu */}
      {menuState && createPortal(
        <div onClick={(e) => e.stopPropagation()} style={{ position: "fixed", top: menuState.top, left: menuState.left, zIndex: 1200, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 6, width: 175, boxShadow: "0 14px 36px rgba(15,23,42,0.18)" }}>
          <button type="button" style={menuItemStyle} onClick={() => { setViewNotice(menuState.n); setMenuState(null); }}><Eye size={13} /> View</button>
          <button type="button" style={menuItemStyle} onClick={() => { openDrawer(menuState.n); setMenuState(null); }}><Pencil size={13} /> Edit</button>
          <button type="button" style={menuItemStyle} onClick={() => { updateNoticeFlags(menuState.n.id, { isPinned: !menuState.n.isPinned }); setMenuState(null); }}><Pin size={13} /> {menuState.n.isPinned ? "Unpin" : "Pin to Top"}</button>
          <button type="button" style={menuItemStyle} onClick={() => { duplicateNotice(menuState.n.id); setMenuState(null); setToast({ type: "success", message: "Notice duplicated as draft." }); }}><Copy size={13} /> Duplicate</button>
          {menuState.status === "Draft" && <button type="button" style={menuItemStyle} onClick={() => { updateNoticeFlags(menuState.n.id, { isDraft: false, isUnpublished: false, publishAt: new Date().toISOString() }); setMenuState(null); }}><Send size={13} /> Publish</button>}
          {menuState.status === "Active" && <button type="button" style={menuItemStyle} onClick={() => { updateNoticeFlags(menuState.n.id, { isUnpublished: true }); setMenuState(null); }}><X size={13} /> Unpublish</button>}
          {!menuState.n.isArchived && <button type="button" style={menuItemStyle} onClick={() => { updateNoticeFlags(menuState.n.id, { isArchived: true }); setMenuState(null); }}><Archive size={13} /> Archive</button>}
          {menuState.status === "Draft" && <button type="button" style={{ ...menuItemStyle, color: "#DC2626" }} onClick={() => { try { deleteDraftNotice(menuState.n.id); } catch (e) { setToast({ type: "error", message: e.message }); } setMenuState(null); }}><Trash2 size={13} /> Delete Draft</button>}
        </div>,
        document.body
      )}

      {/* Create / Edit Right Drawer */}
      <SideDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? "Edit Notice" : "Create Notice"}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {formError && <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 8, padding: "8px 10px", fontSize: 12.5 }}>{formError}</div>}
          <div><label style={labelStyle}>Notice Title *</label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Sports Day Schedule" /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div><label style={labelStyle}>Category *</label><Select value={category} onChange={(e) => setCategory(e.target.value)}>{NOTICE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
            <div><label style={labelStyle}>Priority *</label><Select value={priority} onChange={(e) => setPriority(e.target.value)}>{NOTICE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</Select></div>
          </div>
          <div><label style={labelStyle}>Description *</label><Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Write notice details..." /></div>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <label style={{ ...labelStyle, margin: 0 }}>Attachment (PDF/Image)</label>
              <Button variant="secondary" onClick={() => fileRef.current?.click()}><Upload size={13} /> Upload</Button>
              <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleUpload} style={{ display: "none" }} />
            </div>
            {attachments.map((a) => (
              <div key={a.fileId} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "5px 8px", background: "#F8FAFC", borderRadius: 6, marginTop: 4 }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Paperclip size={12} /> {a.name} ({fmtBytes(a.size)})</span>
                <button type="button" onClick={async () => { await deleteCommAttachment(a.fileId); setAttachments((p) => p.filter((x) => x.fileId !== a.fileId)); }} style={{ background: "none", border: "none", color: "#DC2626", cursor: "pointer" }}><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
          <div><label style={labelStyle}>Target Audience</label><Select value={audience} onChange={(e) => setAudience(e.target.value)}>{NOTICE_AUDIENCES.map((a) => <option key={a} value={a}>{a}</option>)}</Select></div>
          {(audience === "Selected Classes" || audience === "Selected Sections") && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {classList.map((c) => {
                const act = classNames.includes(c.name);
                return <button key={c.name} type="button" onClick={() => setClassNames((p) => act ? p.filter((x) => x !== c.name) : [...p, c.name])} style={chipStyle(act)}>{c.name}</button>;
              })}
            </div>
          )}
          <div style={{ fontSize: 12, color: "#1D4ED8", fontWeight: 600 }}>Eligible Recipients: {eligiblePreview.counts.total}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <label style={{ fontSize: 12.5, cursor: "pointer" }}><input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} /> Pin to Top</label>
            <label style={{ fontSize: 12.5, cursor: "pointer" }}><input type="checkbox" checked={showOnDashboard} onChange={(e) => setShowOnDashboard(e.target.checked)} /> Show on Dashboard</label>
          </div>
          <div><label style={labelStyle}>Expiry Date (Optional)</label><Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} /></div>
          <label style={{ fontSize: 12.5, cursor: "pointer" }}><input type="checkbox" checked={sendNotification} onChange={(e) => setSendNotification(e.target.checked)} /> Send Notification</label>
          {sendNotification && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {COMM_CHANNELS.map((ch) => (
                <label key={ch.id} style={{ fontSize: 12, cursor: "pointer" }}>
                  <input type="checkbox" checked={channels.includes(ch.id)} onChange={() => setChannels((p) => p.includes(ch.id) ? p.filter((x) => x !== ch.id) : [...p, ch.id])} /> {ch.label}
                </label>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", paddingTop: 10, borderTop: "1px solid var(--border)" }}>
            <Button variant="secondary" onClick={() => handleSave("DRAFT")}><Save size={13} /> Save Draft</Button>
            <Button variant="primary" onClick={() => setConfirmOpen(true)}><Send size={13} /> {pubMode === "SCHEDULED" ? "Schedule Notice" : "Publish Notice"}</Button>
          </div>
        </div>
      </SideDrawer>

      {/* Confirm Publish */}
      {confirmOpen && (
        <div style={modalOverlayStyle} onClick={() => setConfirmOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Publish Notice?</h3>
            <p style={{ fontSize: 13, color: "#334155" }}>Publish <strong>{title || "this notice"}</strong> to <strong>{audience}</strong> ({eligiblePreview.counts.total} eligible recipients)?</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => handleSave(pubMode)}>Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {/* View Notice Modal */}
      {viewNotice && (() => {
        const stats = getNoticeViewStats(viewNotice);
        return (
          <div style={modalOverlayStyle} onClick={() => setViewNotice(null)}>
            <div style={{ ...modalCardStyle, maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <h3 style={{ margin: 0, color: "#17365D" }}>{viewNotice.title}</h3>
                <button type="button" onClick={() => setViewNotice(null)} style={iconBtnStyle}><X size={16} /></button>
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "#1E293B", whiteSpace: "pre-wrap" }}>{viewNotice.description}</p>
              {viewAttUrl && viewNotice.attachments?.[0]?.type?.startsWith("image/") && (
                <div style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 8, background: "#F8FAFC", textAlign: "center", marginBottom: 12 }}>
                  <img src={viewAttUrl} alt={viewNotice.attachments[0].name} style={{ maxWidth: "100%", height: "auto", objectFit: "contain" }} />
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)", textAlign: "center" }}>
                {[["Eligible", stats.eligibleCount], ["Unique Viewers", stats.uniqueViewers], ["Not Viewed", stats.notViewed], ["Total Views", stats.totalViews]].map(([l, v]) => (
                  <div key={l} style={{ background: "#F8FAFC", borderRadius: 8, padding: 8 }}><div style={{ fontSize: 11, color: "var(--muted)" }}>{l}</div><div style={{ fontSize: 18, fontWeight: 700, color: "#17365D" }}>{v}</div></div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const menuItemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", fontSize: 12.5, background: "none", border: "none", borderRadius: 6, cursor: "pointer", textAlign: "left", color: "#1E293B" };
const chipStyle = (active) => ({ padding: "4px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600, border: active ? "1px solid #2563EB" : "1px solid var(--border)", background: active ? "#2563EB" : "#fff", color: active ? "#fff" : "#334155", cursor: "pointer" });
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", maxHeight: "88vh", overflowY: "auto", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
