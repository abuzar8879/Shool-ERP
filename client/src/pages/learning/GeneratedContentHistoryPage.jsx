import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  Archive,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  MoreVertical,
  Pencil,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllTeachers } from "../../data/teacherStore.js";
import { saveLearningContent } from "../../data/learningContentStore.js";
import { saveQuestion } from "../../data/questionBankStore.js";
import {
  AI_CONTENT_TYPES,
  AI_DIFFICULTIES,
  AI_LANGUAGES,
  AI_QUESTION_TYPES,
} from "../../services/aiContentService.js";
import {
  archiveAiContent,
  deleteAiContent,
  duplicateAiContent,
  getAiContents,
  markAiContentLinked,
  subscribeAiContentStore,
} from "../../data/aiContentStore.js";

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function statusPill(st) {
  if (st === "Published") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  if (st === "Generated") return { bg: "#dbeafe", color: "#1d4ed8", border: "#bfdbfe" };
  if (st === "Archived") return { bg: "#e2e8f0", color: "#334155", border: "#cbd5e1" };
  return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
}

function linkedSummary(rec) {
  const links = rec?.linkedDestinationIds || {};
  const parts = [];
  if (links.courseContentId) parts.push("Course Content");
  if (links.questionBankCount) parts.push(`Question Bank (${links.questionBankCount})`);
  if (links.assignmentId) parts.push("Assignment");
  if (links.quizId) parts.push("Quiz");
  return parts.join(", ");
}

export default function GeneratedContentHistoryPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [moreOpen, setMoreOpen] = useState(false);
  const [filterChapter, setFilterChapter] = useState("");
  const [filterType, setFilterType] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterLang, setFilterLang] = useState("ALL");
  const [filterDiff, setFilterDiff] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [onlyToday, setOnlyToday] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Menu & Modal
  const [menuState, setMenuState] = useState(null);
  const [viewRecord, setViewRecord] = useState(null);
  const [showKey, setShowKey] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeAiContentStore(() => setTick((v) => v + 1)), []);
  useEffect(() => { if (activeYear?.id) setFilterYear(activeYear.id); }, [activeYear?.id]);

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

  const today = new Date().toISOString().slice(0, 10);
  const allRecords = useMemo(() => getAiContents(scope), [scope, tick]);

  const filteredRecords = useMemo(() => {
    const ch = filterChapter.trim().toLowerCase();
    return getAiContents(scope, {
      search,
      className: filterClass,
      subjectId: filterSubject,
      contentType: filterType,
      language: filterLang,
      difficulty: filterDiff,
      status: filterStatus,
    })
      .filter((r) => filterTeacher === "ALL" || r.teacherId === filterTeacher)
      .filter((r) => !ch || String(r.chapterName || "").toLowerCase().includes(ch))
      .filter((r) => (!onlyToday ? true : (r.createdAt || "").slice(0, 10) === today))
      .filter((r) => (!fromDate || (r.createdAt || "").slice(0, 10) >= fromDate))
      .filter((r) => (!toDate || (r.createdAt || "").slice(0, 10) <= toDate));
  }, [scope, search, filterClass, filterSubject, filterType, filterLang, filterDiff, filterStatus, filterTeacher, filterChapter, onlyToday, today, fromDate, toDate, tick]);

  const pagedRecords = useMemo(
    () => filteredRecords.slice((page - 1) * pageSize, page * pageSize),
    [filteredRecords, page, pageSize]
  );

  const summary = useMemo(
    () => ({
      total: allRecords.length,
      drafts: allRecords.filter((r) => r.status === "Draft").length,
      published: allRecords.filter((r) => r.status === "Published").length,
      today: allRecords.filter((r) => (r.createdAt || "").slice(0, 10) === today).length,
    }),
    [allRecords, today]
  );

  const resetFilters = () => {
    setSearch("");
    setFilterClass("ALL");
    setFilterSubject("ALL");
    setFilterChapter("");
    setFilterType("ALL");
    setFilterTeacher("ALL");
    setFilterLang("ALL");
    setFilterDiff("ALL");
    setFilterStatus("ALL");
    setOnlyToday(false);
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const handleDownloadPdf = (rec, includeKey = false) => {
    const content = rec.editedContent || rec.generatedContent || {};
    const subName = getSubjectById(rec.subjectId)?.name || rec.subjectId;
    const qHtml = (content.questions || [])
      .map(
        (q, i) => `<div style="margin-bottom:12px;"><strong>Q${i + 1}.</strong> ${escapeHtml(q.text)} (${q.marks}m)${q.options?.length ? `<div style="margin-left:18px;font-size:12px;">${q.options.map((o, oi) => `<div>(${String.fromCharCode(65 + oi)}) ${escapeHtml(o)}</div>`).join("")}</div>` : ""}</div>`
      )
      .join("");
    const keyHtml =
      includeKey && (content.questions || []).length
        ? `<div style="page-break-before:always;"><h3>Answer Key — ${escapeHtml(rec.title)}</h3>${content.questions.map((q, i) => `<div style="font-size:12px;margin-bottom:5px;"><strong>Q${i + 1}:</strong> ${escapeHtml(q.correctAnswer || "—")}</div>`).join("")}</div>`
        : "";
    const html = `<!doctype html><html><head><title>${escapeHtml(rec.title)}</title><style>body{font-family:Arial,sans-serif;margin:24px;color:#0f172a;font-size:13px;line-height:1.5}</style></head><body><h2 style="margin:0;color:#17365D">${escapeHtml(activeSchool?.name || "PowerStudent School")}</h2><div style="font-size:12px;color:#475569;margin-bottom:12px">${escapeHtml(rec.className)} · ${escapeHtml(subName)} · ${escapeHtml(rec.language)} · ${escapeHtml(rec.difficulty)}</div><h3>${escapeHtml(rec.title)}</h3>${content.htmlBody || qHtml}${keyHtml}</body></html>`;
    const win = window.open("", "_blank", "width=950,height=780");
    if (!win) { setToast({ type: "error", message: "Please allow pop-ups to download PDF." }); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
  };

  const handlePublishCourseContent = (rec) => {
    const content = rec.editedContent || rec.generatedContent || {};
    const html = content.htmlBody || (content.questions || []).map((q, i) => `<p><strong>Q${i + 1}.</strong> ${escapeHtml(q.text)}</p>`).join("");
    const cc = saveLearningContent({
      data: {
        schoolId: rec.schoolId,
        branchId: rec.branchId,
        academicYearId: rec.academicYearId,
        className: rec.className,
        sectionNames: [],
        subjectId: rec.subjectId,
        unitId: rec.unitId || "",
        chapterName: rec.chapterName || "",
        topicId: rec.topicId || "",
        topicName: rec.topicName || "",
        title: rec.title,
        contentType: "Text-based Lesson",
        description: `From AI Content History (${rec.generationMode || "Demo"}).`,
        language: rec.language,
        textContent: html,
        source: "AI_GENERATED",
      },
      publishMode: "DRAFT",
      createdBy: user?.name || "School Admin",
    });
    markAiContentLinked(rec.id, "courseContentId", cc.id);
    navigate(`/workspace/learning/content/add?editId=${encodeURIComponent(cc.id)}`, {
      state: { prefillContent: cc },
    });
  };

  const handleSaveToQuestionBank = (rec) => {
    const content = rec.editedContent || rec.generatedContent || {};
    let added = 0;
    (content.questions || []).forEach((q) => {
      try {
        saveQuestion(
          {
            className: rec.className,
            subjectId: rec.subjectId,
            chapter: rec.chapterName || "",
            topic: rec.topicName || "",
            questionType: q.type,
            text: q.text,
            options: q.options || [],
            correctAnswer: q.correctAnswer || "",
            marks: q.marks || 1,
            explanation: q.explanation || "",
            difficulty: rec.difficulty === "Mixed" ? "Medium" : rec.difficulty,
          },
          scope
        );
        added += 1;
      } catch {
        // skip
      }
    });
    markAiContentLinked(rec.id, "questionBankCount", added);
    setToast({ type: "success", message: `Saved ${added} question(s) to Question Bank.` });
  };

  const handleExportExcel = () => {
    if (!filteredRecords.length) return;
    const rows = filteredRecords.map((r) => ({
      "Content Title": r.title,
      "Academic Year": selectedYearName,
      Class: r.className,
      Subject: getSubjectById(r.subjectId)?.name || r.subjectId,
      Chapter: r.chapterName || "",
      Topic: r.topicName || "",
      "Content Type": r.contentType,
      Language: r.language,
      Difficulty: r.difficulty,
      "Generated By": r.teacherName || "School Admin",
      "Generated Date": (r.createdAt || "").slice(0, 10),
      "Generation Mode": r.generationMode || "Demo",
      Status: r.status,
      "Published Destination": linkedSummary(r) || "—",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "AI Content History");
    XLSX.writeFile(wb, `AI_Content_History_${selectedYearName}.xlsx`);
    setToast({ type: "success", message: `Exported ${rows.length} record(s) to Excel.` });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Generated Content History</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Browse, preview, edit, regenerate, and reuse your saved AI-generated drafts and published materials.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!filteredRecords.length} onClick={handleExportExcel}>
            <FileSpreadsheet size={14} /> Export Excel ({filteredRecords.length})
          </Button>
          <Button variant="primary" onClick={() => navigate("/workspace/learning/ai/generate")}>
            <Sparkles size={14} /> Generate Content
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Generated", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: Sparkles },
          { key: "Draft", label: "Drafts", value: summary.drafts, color: "#B45309", bg: "#FEF3C7", icon: FileText },
          { key: "Published", label: "Published", value: summary.published, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { key: "TODAY", label: "Generated Today", value: summary.today, color: "#7C3AED", bg: "#F3E8FF", icon: Calendar },
        ].map((card) => {
          const Icon = card.icon;
          const active = card.key === "TODAY" ? onlyToday : !onlyToday && filterStatus === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                if (card.key === "TODAY") {
                  setOnlyToday(true);
                  setFilterStatus("ALL");
                } else {
                  setOnlyToday(false);
                  setFilterStatus(card.key);
                }
                setPage(1);
              }}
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
          <div><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Title, chapter, topic..." /></div>
          <div><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
          <div><label style={labelStyle}>Class</label><Select value={filterClass} onChange={(e) => setFilterClass(e.target.value)}><option value="ALL">All Classes</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
          <div><label style={labelStyle}>Subject</label><Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}><option value="ALL">All Subjects</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
          <div style={{ display: "flex", gap: 6 }}>
            <Button variant="secondary" onClick={() => setMoreOpen((v) => !v)}>{moreOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />} More Filters</Button>
            <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset</Button>
          </div>
        </div>
        {moreOpen && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            <div><label style={labelStyle}>Chapter</label><Input value={filterChapter} onChange={(e) => setFilterChapter(e.target.value)} /></div>
            <div><label style={labelStyle}>Content Type</label><Select value={filterType} onChange={(e) => setFilterType(e.target.value)}><option value="ALL">All</option>{AI_CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
            <div><label style={labelStyle}>Teacher</label><Select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}><option value="ALL">All</option>{allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Language</label><Select value={filterLang} onChange={(e) => setFilterLang(e.target.value)}><option value="ALL">All</option>{AI_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
            <div><label style={labelStyle}>Difficulty</label><Select value={filterDiff} onChange={(e) => setFilterDiff(e.target.value)}><option value="ALL">All</option>{AI_DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}</Select></div>
            <div><label style={labelStyle}>Status</label><Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}><option value="ALL">All</option>{["Generated", "Draft", "Published", "Archived"].map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
            <div><label style={labelStyle}>From Date</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
            <div><label style={labelStyle}>To Date</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
          </div>
        )}
      </div>

      {/* Table */}
      <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                <th style={{ padding: "11px 12px" }}>Content Title</th>
                <th style={{ padding: "11px 12px" }}>Class</th>
                <th style={{ padding: "11px 12px" }}>Subject</th>
                <th style={{ padding: "11px 12px" }}>Content Type</th>
                <th style={{ padding: "11px 12px" }}>Generated By</th>
                <th style={{ padding: "11px 12px" }}>Generated Date</th>
                <th style={{ padding: "11px 12px" }}>Status</th>
                <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: 36, textAlign: "center", color: "var(--muted)" }}>
                    <div style={{ fontWeight: 600, color: "var(--heading)", marginBottom: 6 }}>No generated content yet</div>
                    <Button variant="primary" onClick={() => navigate("/workspace/learning/ai/generate")}><Sparkles size={14} /> Generate Content</Button>
                  </td>
                </tr>
              ) : pagedRecords.map((rec) => {
                const pill = statusPill(rec.status);
                const linked = linkedSummary(rec);
                return (
                  <tr key={rec.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <strong style={{ color: "var(--heading)" }}>{rec.title}</strong>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 99, background: "#FEF3C7", color: "#B45309", border: "1px solid #FDE68A" }}>{rec.generationMode || "Demo"} AI</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>
                        {rec.chapterName || "General"}{rec.topicName ? ` · ${rec.topicName}` : ""}{linked ? ` · Linked: ${linked}` : ""}
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px" }}>{rec.className}</td>
                    <td style={{ padding: "10px 12px" }}>{getSubjectById(rec.subjectId)?.name || rec.subjectId}</td>
                    <td style={{ padding: "10px 12px" }}>{rec.contentType}</td>
                    <td style={{ padding: "10px 12px" }}>{rec.teacherName || "School Admin"}</td>
                    <td style={{ padding: "10px 12px", fontSize: 12 }}>{(rec.createdAt || "").slice(0, 10)}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{rec.status}</span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <button type="button" title="View" onClick={() => { setShowKey(true); setViewRecord(rec); }} style={iconBtnStyle}><Eye size={13} /></button>
                        <button type="button" title="Edit" onClick={() => navigate(`/workspace/learning/ai/generate?draftId=${rec.id}`)} style={iconBtnStyle}><Pencil size={13} /></button>
                        <button
                          type="button"
                          title="More"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (menuState?.id === rec.id) { setMenuState(null); return; }
                            const rect = e.currentTarget.getBoundingClientRect();
                            const menuW = 205;
                            const estH = 250;
                            const flipUp = window.innerHeight - rect.bottom < estH && rect.top > estH;
                            setMenuState({
                              id: rec.id,
                              rec,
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
        {filteredRecords.length > 0 && (
          <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
            <Pagination page={page} pageSize={pageSize} total={filteredRecords.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
          </div>
        )}
      </div>

      {/* View Modal */}
      {viewRecord && (() => {
        const content = viewRecord.editedContent || viewRecord.generatedContent || {};
        const isQ = AI_QUESTION_TYPES.has(viewRecord.contentType);
        return (
          <div style={modalOverlayStyle} onClick={() => setViewRecord(null)}>
            <div style={{ ...modalCardStyle, maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, color: "#17365D" }}>{viewRecord.title}</h2>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{viewRecord.className} · {getSubjectById(viewRecord.subjectId)?.name} · {viewRecord.language} · {viewRecord.difficulty}</div>
                </div>
                <button type="button" onClick={() => setViewRecord(null)} style={iconBtnStyle}><X size={16} /></button>
              </div>
              {content.htmlBody ? (
                <div style={{ fontSize: 13.5, lineHeight: 1.6 }} dangerouslySetInnerHTML={{ __html: content.htmlBody }} />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {(content.questions || []).map((q, i) => (
                    <div key={q.id || i} style={{ fontSize: 13 }}>
                      <strong>Q{i + 1}. {q.text}</strong> <span style={{ color: "var(--muted)" }}>({q.marks}m)</span>
                      {q.options?.length > 0 && <div style={{ marginLeft: 16, fontSize: 12.5 }}>{q.options.map((o, oi) => <div key={oi}>({String.fromCharCode(65 + oi)}) {o}</div>)}</div>}
                      {showKey && q.correctAnswer && <div style={{ marginLeft: 16, fontSize: 12, color: "#15803D" }}><strong>Answer:</strong> {q.correctAnswer}</div>}
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                <div>{isQ && <Button variant="secondary" onClick={() => setShowKey((v) => !v)}>{showKey ? "Hide Answer Key" : "Show Answer Key"}</Button>}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button variant="secondary" onClick={() => handleDownloadPdf(viewRecord, showKey)}><Download size={13} /> Download PDF</Button>
                  <Button variant="secondary" onClick={() => navigate(`/workspace/learning/ai/generate?draftId=${viewRecord.id}`)}><Pencil size={13} /> Edit</Button>
                  <Button variant="primary" onClick={() => handlePublishCourseContent(viewRecord)}><BookOpen size={13} /> Publish Material</Button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Portal Three-Dot Menu */}
      {menuState &&
        createPortal(
          <div onClick={(e) => e.stopPropagation()} style={{ position: "fixed", top: menuState.top, left: menuState.left, zIndex: 1200, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 6, width: 205, boxShadow: "0 14px 36px rgba(15,23,42,0.18)", textAlign: "left" }}>
            <button type="button" style={menuItemStyle} onClick={() => { handleDownloadPdf(menuState.rec, true); setMenuState(null); }}><Download size={13} /> Download PDF</button>
            <button type="button" style={menuItemStyle} onClick={() => { duplicateAiContent(menuState.rec.id); setMenuState(null); setToast({ type: "success", message: "Duplicated as draft." }); }}><Copy size={13} /> Duplicate</button>
            <button type="button" style={menuItemStyle} onClick={() => { const id = menuState.rec.id; setMenuState(null); navigate(`/workspace/learning/ai/generate?draftId=${id}`); }}><RefreshCw size={13} /> Regenerate</button>
            <button type="button" style={menuItemStyle} onClick={() => { const r = menuState.rec; setMenuState(null); handlePublishCourseContent(r); }}><BookOpen size={13} /> Publish Material</button>
            {AI_QUESTION_TYPES.has(menuState.rec.contentType) && (
              <>
                <button type="button" style={menuItemStyle} onClick={() => { const r = menuState.rec; setMenuState(null); handleSaveToQuestionBank(r); }}><Database size={13} /> Save to Question Bank</button>
                <button type="button" style={menuItemStyle} onClick={() => {
                  const r = menuState.rec;
                  setMenuState(null);
                  const text = ((r.editedContent || r.generatedContent)?.questions || []).map((q, i) => `Q${i + 1}. ${q.text}`).join("\n");
                  navigate(`/workspace/academics/assignments?${new URLSearchParams({ fromDiary: `ai-${r.id}`, class: r.className, subject: r.subjectId, topic: r.title, homework: text }).toString()}`);
                }}><ClipboardCheck size={13} /> Create Assignment</button>
              </>
            )}
            {menuState.rec.status !== "Archived" && <button type="button" style={menuItemStyle} onClick={() => { archiveAiContent(menuState.rec.id); setMenuState(null); setToast({ type: "success", message: "Record archived." }); }}><Archive size={13} /> Archive</button>}
            {(menuState.rec.status === "Draft" || menuState.rec.status === "Generated") && (
              <button type="button" style={{ ...menuItemStyle, color: "#DC2626" }} onClick={() => { try { deleteAiContent(menuState.rec.id); setMenuState(null); setToast({ type: "success", message: "Record deleted." }); } catch (e) { setMenuState(null); setToast({ type: "error", message: e.message }); } }}>
                <Trash2 size={13} /> Delete Draft
              </button>
            )}
          </div>,
          document.body
        )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const menuItemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", fontSize: 12.5, background: "transparent", border: 0, borderRadius: 6, cursor: "pointer", color: "#1E293B" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
