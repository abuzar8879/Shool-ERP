import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Link2,
  MoreVertical,
  Pencil,
  Plus,
  Presentation,
  RotateCcw,
  Send,
  Trash2,
  Users,
  Video,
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
import { getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllTeachers, getTeacherById } from "../../data/teacherStore.js";
import {
  CONTENT_TYPES,
  deleteDraftContent,
  deriveContentStatus,
  downloadLearningFile,
  getContentActivity,
  getContentActivitySummary,
  getEligibleStudentsForSections,
  getLearningContents,
  getLearningFileBlob,
  isValidHttpUrl,
  parseYouTubeEmbedUrl,
  publishContentNow,
  rescheduleContent,
  subscribeLearningContentStore,
  toggleContentPublishState,
} from "../../data/learningContentStore.js";

function formatBytes(b) {
  if (!b) return "";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function typeVisual(type) {
  if (type === "PDF Notes" || type === "Worksheet") return { Icon: FileText, color: "#DC2626", bg: "#FEE2E2" };
  if (type === "Video Lecture" || type === "YouTube Video") return { Icon: Video, color: "#7C3AED", bg: "#F3E8FF" };
  if (type === "Word Document") return { Icon: FileText, color: "#2563EB", bg: "#DBEAFE" };
  if (type === "PowerPoint Presentation") return { Icon: Presentation, color: "#EA580C", bg: "#FFEDD5" };
  if (type === "Image") return { Icon: ImageIcon, color: "#15803D", bg: "#DCFCE7" };
  if (type === "External Resource Link") return { Icon: Link2, color: "#1D4ED8", bg: "#EFF6FF" };
  return { Icon: BookOpen, color: "#334155", bg: "#F1F5F9" };
}

function statusBadge(st) {
  if (st === "Published") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  if (st === "Scheduled") return { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe" };
  if (st === "Expired") return { bg: "#ffedd5", color: "#c2410c", border: "#fed7aa" };
  if (st === "Unpublished") return { bg: "#fee2e2", color: "#b91c1c", border: "#fecaca" };
  return { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" };
}

export default function ManageContentPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [moreOpen, setMoreOpen] = useState(false);
  const [filterChapter, setFilterChapter] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Row selection & menus
  const [selectedIds, setSelectedIds] = useState([]);
  const [menuState, setMenuState] = useState(null); // { id, item, status, top, left }

  // Modals / Drawers
  const [viewItem, setViewItem] = useState(null);
  const [viewBlobUrl, setViewBlobUrl] = useState("");
  const [activityItem, setActivityItem] = useState(null);
  const [activityFilter, setActivityFilter] = useState("ALL");
  const [rescheduleItem, setRescheduleItem] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("09:00");
  const [bulkConfirm, setBulkConfirm] = useState(null); // "publish" | "unpublish"
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeLearningContentStore(() => setTick((v) => v + 1)), []);
  useEffect(() => { if (activeYear?.id) setFilterYear(activeYear.id); }, [activeYear?.id]);

  // Close row dropdown menu on outside click, resize, or scroll
  useEffect(() => {
    if (!menuState) return undefined;
    const onClose = () => setMenuState(null);
    window.addEventListener("click", onClose);
    window.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("click", onClose);
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
    };
  }, [menuState]);

  // Load IndexedDB blob preview for View modal
  useEffect(() => {
    let activeUrl = "";
    if (!viewItem?.fileMeta?.fileId) {
      setViewBlobUrl("");
      return undefined;
    }
    getLearningFileBlob(viewItem.fileMeta.fileId)
      .then((res) => {
        if (res?.blob) {
          activeUrl = URL.createObjectURL(res.blob);
          setViewBlobUrl(activeUrl);
        }
      })
      .catch(() => setViewBlobUrl(""));
    return () => {
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [viewItem?.id, viewItem?.fileMeta?.fileId]);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const allSubjects = useMemo(() => getAllSubjects(), [tick]);
  const allTeachers = useMemo(() => getAllTeachers(), [tick]);
  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }]),
    [academicYears, activeYear]
  );
  const selectedYearName = yearOptions.find((y) => y.id === filterYear)?.name || activeYear?.name || "2026-2027";
  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: filterYear || activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, filterYear, activeYear?.id]
  );

  const allItems = useMemo(() => getLearningContents(scope), [scope, tick]);

  const filteredItems = useMemo(() => {
    const ch = filterChapter.trim().toLowerCase();
    return getLearningContents(scope, {
      search,
      className: filterClass,
      sectionName: filterSection,
      subjectId: filterSubject,
      contentType: filterType,
      status: filterStatus,
    })
      .filter((i) => filterTeacher === "ALL" || i.teacherId === filterTeacher)
      .filter((i) => !ch || String(i.chapterName || "").toLowerCase().includes(ch))
      .filter((i) => !fromDate || (i.publishAt || i.createdAt || "").slice(0, 10) >= fromDate)
      .filter((i) => !toDate || (i.publishAt || i.createdAt || "").slice(0, 10) <= toDate);
  }, [scope, search, filterClass, filterSection, filterSubject, filterType, filterStatus, filterTeacher, filterChapter, fromDate, toDate, tick]);

  const pagedItems = useMemo(
    () => filteredItems.slice((page - 1) * pageSize, page * pageSize),
    [filteredItems, page, pageSize]
  );

  const summary = useMemo(() => {
    const sts = allItems.map((i) => deriveContentStatus(i));
    return {
      total: allItems.length,
      published: sts.filter((s) => s === "Published").length,
      draft: sts.filter((s) => s === "Draft").length,
      scheduled: sts.filter((s) => s === "Scheduled").length,
    };
  }, [allItems]);

  const resetFilters = () => {
    setSearch("");
    setFilterClass("ALL");
    setFilterSection("ALL");
    setFilterSubject("ALL");
    setFilterChapter("");
    setFilterType("ALL");
    setFilterTeacher("ALL");
    setFilterStatus("ALL");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleBulkAction = (mode) => {
    let count = 0;
    selectedIds.forEach((id) => {
      try {
        if (mode === "publish") publishContentNow(id);
        else toggleContentPublishState(id, true);
        count += 1;
      } catch {
        // skip invalid
      }
    });
    setSelectedIds([]);
    setBulkConfirm(null);
    setToast({ type: "success", message: `${count} item(s) ${mode === "publish" ? "published" : "unpublished"}.` });
  };

  const handleExportExcel = () => {
    if (!filteredItems.length) return;
    const rows = filteredItems.map((i) => {
      const act = getContentActivitySummary(i);
      return {
        "Content Title": i.title,
        "Academic Year": selectedYearName,
        Class: i.className,
        Section: (i.sectionNames || []).join(", "),
        Subject: getSubjectById(i.subjectId)?.name || i.subjectId,
        Chapter: i.chapterName || "",
        Topic: i.topicName || "",
        Teacher: getTeacherById(i.teacherId)?.name || i.createdBy || "",
        "Content Type": i.contentType,
        "Published Date": (i.publishedAt || i.publishAt || "").slice(0, 10),
        "Expiry Date": i.expiryDate || "",
        "Eligible Students": act.eligibleCount,
        "Viewed Students": act.viewedCount,
        "Completed Students": act.completedCount,
        Status: deriveContentStatus(i),
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Course Content");
    XLSX.writeFile(wb, `Course_Content_${selectedYearName}.xlsx`);
    setToast({ type: "success", message: `Exported ${rows.length} record(s) to Excel.` });
  };

  const renderViewPreview = (item) => {
    if (!item) return null;
    if (item.contentType === "PDF Notes" && viewBlobUrl) {
      return <iframe title="PDF Preview" src={viewBlobUrl} style={{ width: "100%", height: 420, border: "1px solid var(--border)", borderRadius: 8 }} />;
    }
    if (item.contentType === "Video Lecture" && viewBlobUrl) {
      return <video controls src={viewBlobUrl} style={{ width: "100%", maxHeight: 420, borderRadius: 8, background: "#000" }} />;
    }
    if (item.contentType === "Image" && viewBlobUrl) {
      return <img src={viewBlobUrl} alt={item.title} style={{ width: "100%", maxHeight: 420, objectFit: "contain", borderRadius: 8, background: "#F8FAFC" }} />;
    }
    if (item.contentType === "YouTube Video") {
      const embed = parseYouTubeEmbedUrl(item.youtubeUrl);
      if (embed) return <iframe title="YouTube" src={embed} allowFullScreen style={{ width: "100%", height: 380, border: 0, borderRadius: 8 }} />;
    }
    if (item.contentType === "External Resource Link" && isValidHttpUrl(item.resourceUrl)) {
      return (
        <a href={item.resourceUrl} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#1D4ED8", fontWeight: 600 }}>
          {item.resourceTitle || item.resourceUrl} <ExternalLink size={14} />
        </a>
      );
    }
    if (item.contentType === "Text-based Lesson") {
      return (
        <div
          style={{ padding: 14, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, fontSize: 13.5, lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: item.textContent || "" }}
        />
      );
    }
    if (item.fileMeta) {
      return (
        <div style={{ padding: 14, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 13 }}><strong>{item.fileMeta.name}</strong> ({formatBytes(item.fileMeta.size)})</span>
          <Button variant="secondary" onClick={() => downloadLearningFile(item.fileMeta)}><Download size={13} /> Download</Button>
        </div>
      );
    }
    return <div style={{ fontSize: 13, color: "var(--muted)" }}>No material attached.</div>;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: selectedIds.length ? 88 : 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Manage Content</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Review, preview, edit, schedule, publish, and track student engagement for course materials.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!filteredItems.length} onClick={handleExportExcel}>
            <FileSpreadsheet size={14} /> Export Excel ({filteredItems.length})
          </Button>
          <Button variant="primary" onClick={() => navigate("/workspace/learning/content/add")}>
            <Plus size={14} /> Add Content
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Content", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: BookOpen },
          { key: "Published", label: "Published", value: summary.published, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { key: "Draft", label: "Draft", value: summary.draft, color: "#475569", bg: "#F1F5F9", icon: FileText },
          { key: "Scheduled", label: "Scheduled", value: summary.scheduled, color: "#0369A1", bg: "#E0F2FE", icon: CalendarClock },
        ].map((card) => {
          const Icon = card.icon;
          const active = filterStatus === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => { setFilterStatus(card.key); setPage(1); }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 16px",
                borderRadius: 12,
                background: "#fff",
                border: active ? `1.5px solid ${card.color}` : "1px solid var(--border)",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{card.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{card.value}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: card.bg, color: card.color, display: "grid", placeItems: "center" }}><Icon size={20} /></div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div style={cardStyle}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
          <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Title, topic..." /></div>
          <div><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
          <div><label style={labelStyle}>Class</label><Select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setFilterSection("ALL"); }}><option value="ALL">All Classes</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
          <div><label style={labelStyle}>Section</label><Select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} disabled={filterClass === "ALL"}><option value="ALL">All Sections</option>{(classList.find((c) => c.name === filterClass)?.sections || []).map((s) => <option key={s.name} value={s.name}>Section {s.name}</option>)}</Select></div>
          <div><label style={labelStyle}>Subject</label><Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}><option value="ALL">All Subjects</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
          <div style={{ display: "flex", gap: 6 }}>
            <Button variant="secondary" onClick={() => setMoreOpen((v) => !v)}>{moreOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />} More Filters</Button>
            <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset</Button>
          </div>
        </div>
        {moreOpen && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            <div><label style={labelStyle}>Chapter</label><Input value={filterChapter} onChange={(e) => setFilterChapter(e.target.value)} placeholder="Filter chapter..." /></div>
            <div><label style={labelStyle}>Content Type</label><Select value={filterType} onChange={(e) => setFilterType(e.target.value)}><option value="ALL">All Types</option>{CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
            <div><label style={labelStyle}>Teacher</label><Select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}><option value="ALL">All Teachers</option>{allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Status</label><Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="ALL">All</option>{["Published", "Draft", "Scheduled", "Expired", "Unpublished"].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
            <div><label style={labelStyle}>From Date</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
            <div><label style={labelStyle}>To Date</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
          </div>
        )}
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflow: "visible" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                <th style={{ padding: "11px 12px", width: 38 }}>
                  <input type="checkbox" checked={pagedItems.length > 0 && pagedItems.every((i) => selectedIds.includes(i.id))} onChange={(e) => setSelectedIds(e.target.checked ? pagedItems.map((i) => i.id) : [])} />
                </th>
                <th style={{ padding: "11px 12px" }}>Content Title</th>
                <th style={{ padding: "11px 12px" }}>Class & Section</th>
                <th style={{ padding: "11px 12px" }}>Subject</th>
                <th style={{ padding: "11px 12px" }}>Chapter / Topic</th>
                <th style={{ padding: "11px 12px" }}>Uploaded By</th>
                <th style={{ padding: "11px 12px" }}>Published Date</th>
                <th style={{ padding: "11px 12px", minWidth: 145 }}>Student Views</th>
                <th style={{ padding: "11px 12px" }}>Status</th>
                <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ padding: 36, textAlign: "center", color: "var(--muted)" }}>
                    <div style={{ fontWeight: 600, color: "var(--heading)", marginBottom: 4 }}>No course content found</div>
                    <Button variant="primary" onClick={() => navigate("/workspace/learning/content/add")}><Plus size={14} /> Add Content</Button>
                  </td>
                </tr>
              ) : pagedItems.map((item) => {
                const st = deriveContentStatus(item);
                const pill = statusBadge(st);
                const vis = typeVisual(item.contentType);
                const VIcon = vis.Icon;
                const act = getContentActivitySummary(item);
                return (
                  <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={() => setSelectedIds((p) => p.includes(item.id) ? p.filter((x) => x !== item.id) : [...p, item.id])} />
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: vis.bg, color: vis.color, display: "grid", placeItems: "center", flexShrink: 0 }}><VIcon size={16} /></div>
                        <div>
                          <div style={{ fontWeight: 600, color: "var(--heading)" }}>{item.title}</div>
                          <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{item.contentType}{item.fileMeta?.size ? ` · ${formatBytes(item.fileMeta.size)}` : ""}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px" }}>{item.className} ({(item.sectionNames || []).join(", ")})</td>
                    <td style={{ padding: "10px 12px" }}>{getSubjectById(item.subjectId)?.name || item.subjectId}</td>
                    <td style={{ padding: "10px 12px", fontSize: 12 }}>{item.chapterName || "General"}{item.topicName ? ` · ${item.topicName}` : ""}</td>
                    <td style={{ padding: "10px 12px" }}>{getTeacherById(item.teacherId)?.name || item.createdBy || "—"}</td>
                    <td style={{ padding: "10px 12px", fontSize: 12 }}>{(item.publishedAt || item.publishAt || "").slice(0, 10) || "—"}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ fontSize: 11.5, fontWeight: 600, marginBottom: 3 }}>{act.viewedCount} / {act.eligibleCount} Students</div>
                      <div style={{ height: 6, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                        <div style={{ width: `${act.percent}%`, height: "100%", background: "#2563EB" }} />
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{st}</span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button type="button" title="View" onClick={() => setViewItem(item)} style={iconBtnStyle}><Eye size={13} /></button>
                        <button type="button" title="Edit" onClick={() => navigate(`/workspace/learning/content/add?editId=${item.id}`)} style={iconBtnStyle}><Pencil size={13} /></button>
                        <button
                          type="button"
                          title="More"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (menuState?.id === item.id) {
                              setMenuState(null);
                              return;
                            }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const menuW = 190;
                            const estH = 210;
                            const flipUp = window.innerHeight - rect.bottom < estH && rect.top > estH;
                            setMenuState({
                              id: item.id,
                              item,
                              status: st,
                              top: flipUp ? rect.top - estH - 6 : rect.bottom + 6,
                              left: Math.max(12, Math.min(window.innerWidth - menuW - 12, rect.right - menuW)),
                            });
                          }}
                          style={iconBtnStyle}
                        >
                          <MoreVertical size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredItems.length > 0 && (
          <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
            <Pagination page={page} pageSize={pageSize} total={filteredItems.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
          </div>
        )}
      </div>

      {/* Bulk Action Sticky Bar */}
      {selectedIds.length > 0 && (
        <div style={{ position: "sticky", bottom: 0, zIndex: 20, background: "#17365D", color: "#fff", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ fontSize: 13.5, fontWeight: 600 }}>{selectedIds.length} item(s) selected</span>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={() => setBulkConfirm("publish")}>Publish Selected</Button>
            <Button variant="secondary" onClick={() => setBulkConfirm("unpublish")}>Unpublish Selected</Button>
            <Button variant="secondary" onClick={() => setSelectedIds([])}>Clear</Button>
          </div>
        </div>
      )}

      {/* View Content Modal */}
      {viewItem && (
        <div style={modalOverlayStyle} onClick={() => setViewItem(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 840 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 18, color: "#17365D" }}>{viewItem.title}</h2>
                <div style={{ fontSize: 12.5, color: "var(--muted)" }}>{viewItem.className} ({(viewItem.sectionNames || []).join(", ")}) · {getSubjectById(viewItem.subjectId)?.name} · {deriveContentStatus(viewItem)}</div>
              </div>
              <button type="button" onClick={() => setViewItem(null)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            {viewItem.description && <p style={{ fontSize: 13, color: "#334155" }}>{viewItem.description}</p>}
            {renderViewPreview(viewItem)}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              {viewItem.fileMeta?.fileId && <Button variant="secondary" onClick={() => downloadLearningFile(viewItem.fileMeta)}><Download size={14} /> Download</Button>}
              <Button variant="primary" onClick={() => navigate(`/workspace/learning/content/add?editId=${viewItem.id}`)}><Pencil size={14} /> Edit Content</Button>
            </div>
          </div>
        </div>
      )}

      {/* Student Activity Drawer */}
      <SideDrawer open={Boolean(activityItem)} onClose={() => setActivityItem(null)} title={activityItem ? `Student Activity — ${activityItem.title}` : "Student Activity"}>
        {activityItem && (() => {
          const eligible = getEligibleStudentsForSections(activityItem.className, activityItem.sectionNames || []);
          const actMap = getContentActivity(activityItem.id);
          const rows = eligible.map((s) => ({ student: s, act: actMap[s.id] || {} }));
          const viewedCount = rows.filter((r) => Boolean(r.act.firstViewedAt)).length;
          const inProgressCount = rows.filter((r) => !r.act.completedAt && (r.act.inProgress || (r.act.videoPercent > 0 && r.act.videoPercent < 100))).length;
          const completedCount = rows.filter((r) => Boolean(r.act.completedAt)).length;
          const shown = rows.filter((r) => {
            if (activityFilter === "Viewed") return Boolean(r.act.firstViewedAt);
            if (activityFilter === "Not Viewed") return !r.act.firstViewedAt;
            if (activityFilter === "In Progress") return !r.act.completedAt && (r.act.inProgress || (r.act.videoPercent > 0 && r.act.videoPercent < 100));
            if (activityFilter === "Completed") return Boolean(r.act.completedAt);
            return true;
          });
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 8 }}>
                {[["Eligible", eligible.length, "#EFF6FF", "#1D4ED8"], ["Viewed", viewedCount, "#DBEAFE", "#1E40AF"], ["In Progress", inProgressCount, "#FEF3C7", "#B45309"], ["Completed", completedCount, "#DCFCE7", "#15803D"]].map(([l, v, bg, c]) => (
                  <div key={l} style={{ background: bg, borderRadius: 8, padding: "10px 12px" }}><div style={{ fontSize: 11.5, color: "var(--muted)" }}>{l}</div><div style={{ fontSize: 20, fontWeight: 700, color: c }}>{v}</div></div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {["ALL", "Viewed", "Not Viewed", "In Progress", "Completed"].map((f) => (
                  <button key={f} type="button" onClick={() => setActivityFilter(f)} style={{ padding: "4px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: activityFilter === f ? "#2563EB" : "#F1F5F9", color: activityFilter === f ? "#fff" : "#334155", border: "none", cursor: "pointer" }}>{f}</button>
                ))}
              </div>
              <div style={{ maxHeight: 420, overflowY: "auto", overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", textAlign: "left" }}>
                      <th style={{ padding: 7 }}>Student</th>
                      <th style={{ padding: 7 }}>Last Viewed</th>
                      <th style={{ padding: 7 }}>Views</th>
                      <th style={{ padding: 7 }}>Download</th>
                      <th style={{ padding: 7 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map(({ student: s, act }) => {
                      const statusText = act.completedAt
                        ? "Completed"
                        : act.inProgress || (act.videoPercent > 0 && act.videoPercent < 100)
                        ? `In Progress${act.videoPercent ? ` (${act.videoPercent}%)` : ""}`
                        : act.firstViewedAt
                        ? "Viewed"
                        : "Not Viewed";
                      return (
                        <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                          <td style={{ padding: 7 }}>
                            <strong>{s.fullName}</strong>
                            <div style={{ fontSize: 11, color: "var(--muted)" }}>{s.admissionNo} · {s.className}-{s.section}</div>
                          </td>
                          <td style={{ padding: 7, whiteSpace: "nowrap" }}>
                            {act.lastViewedAt ? new Date(act.lastViewedAt).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" }) : "—"}
                          </td>
                          <td style={{ padding: 7 }}>{act.viewCount || (act.firstViewedAt ? 1 : 0)}</td>
                          <td style={{ padding: 7 }}>{act.downloadedAt ? "Downloaded" : "—"}</td>
                          <td style={{ padding: 7, fontWeight: 600, color: act.completedAt ? "#15803D" : act.firstViewedAt ? "#1D4ED8" : "#64748B" }}>
                            {statusText}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </SideDrawer>

      {/* Reschedule Modal */}
      {rescheduleItem && (
        <div style={modalOverlayStyle} onClick={() => setRescheduleItem(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D" }}>Reschedule Content</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div><label style={labelStyle}>Date</label><Input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} /></div>
              <div><label style={labelStyle}>Time</label><Input type="time" value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)} /></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setRescheduleItem(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                try {
                  rescheduleContent(rescheduleItem.id, `${rescheduleDate}T${rescheduleTime}`);
                  setRescheduleItem(null);
                  setToast({ type: "success", message: "Content rescheduled." });
                } catch (e) { setToast({ type: "error", message: e.message }); }
              }}>Save Schedule</Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Confirmation */}
      {bulkConfirm && (
        <div style={modalOverlayStyle} onClick={() => setBulkConfirm(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>{bulkConfirm === "publish" ? "Publish Selected?" : "Unpublish Selected?"}</h3>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>Apply this action to {selectedIds.length} selected item(s)?</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setBulkConfirm(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => handleBulkAction(bulkConfirm)}>Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      {/* Portal row action menu so it is never clipped inside the table scroll container */}
      {menuState &&
        createPortal(
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: menuState.top,
              left: menuState.left,
              zIndex: 1200,
              background: "#fff",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: 6,
              width: 190,
              boxShadow: "0 14px 36px rgba(15,23,42,0.18)",
              textAlign: "left",
            }}
          >
            {(menuState.status === "Draft" || menuState.status === "Unpublished") && (
              <button type="button" style={menuItemStyle} onClick={() => { publishContentNow(menuState.item.id); setMenuState(null); setToast({ type: "success", message: "Content published." }); }}>
                <Send size={13} /> Publish
              </button>
            )}
            {menuState.status === "Published" && (
              <button type="button" style={menuItemStyle} onClick={() => { toggleContentPublishState(menuState.item.id, true); setMenuState(null); setToast({ type: "success", message: "Content unpublished." }); }}>
                <X size={13} /> Unpublish
              </button>
            )}
            <button type="button" style={menuItemStyle} onClick={() => { setRescheduleItem(menuState.item); setRescheduleDate(""); setMenuState(null); }}>
              <CalendarClock size={13} /> Reschedule
            </button>
            <button type="button" style={menuItemStyle} onClick={() => { const id = menuState.item.id; setMenuState(null); navigate(`/workspace/learning/content/add?duplicateId=${id}`); }}>
              <Copy size={13} /> Duplicate
            </button>
            {menuState.item.fileMeta?.fileId && (
              <button type="button" style={menuItemStyle} onClick={() => { downloadLearningFile(menuState.item.fileMeta); setMenuState(null); }}>
                <Download size={13} /> Download
              </button>
            )}
            <button type="button" style={menuItemStyle} onClick={() => { setActivityItem(menuState.item); setActivityFilter("ALL"); setMenuState(null); }}>
              <Users size={13} /> View Student Activity
            </button>
            {menuState.status === "Draft" && (
              <button type="button" style={{ ...menuItemStyle, color: "#DC2626" }} onClick={() => { try { deleteDraftContent(menuState.item.id); setMenuState(null); setToast({ type: "success", message: "Draft deleted." }); } catch (err) { setToast({ type: "error", message: err.message }); } }}>
                <Trash2 size={13} /> Delete Draft
              </button>
            )}
          </div>,
          document.body
        )}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const menuItemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", fontSize: 12.5, background: "transparent", border: 0, borderRadius: 6, cursor: "pointer", color: "#1E293B" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
