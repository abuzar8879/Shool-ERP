import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Bold,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Plus,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Underline,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getActiveSubjectsForClass, getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllocationsBySection } from "../../data/subjectTeacherAllocationStore.js";
import { getTeacherById } from "../../data/teacherStore.js";
import { getPublishedSyllabusForLessonPlanning } from "../../data/syllabusPlanningStore.js";
import { getLessonPlans } from "../../data/lessonPlanningStore.js";
import { getStudentInitials } from "../../data/studentDirectoryStore.js";
import {
  ALLOWED_EXTENSIONS_BY_TYPE,
  CONTENT_LANGUAGES,
  CONTENT_TYPES,
  FILE_BASED_TYPES,
  deleteLearningFile,
  downloadLearningFile,
  getEligibleStudentsForSections,
  getLearningContentById,
  getLearningFileBlob,
  isValidHttpUrl,
  parseYouTubeEmbedUrl,
  saveLearningContent,
  saveLearningFile,
} from "../../data/learningContentStore.js";

function formatBytes(b) {
  if (!b) return "0 KB";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AddContentPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const loadedKeyRef = useRef("");
  const [editorSyncTick, setEditorSyncTick] = useState(0);
  const [editingId, setEditingId] = useState("");

  // Academic Information
  const [cls, setCls] = useState("");
  const [sections, setSections] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [lessonPlanId, setLessonPlanId] = useState("");

  // Content Details
  const [title, setTitle] = useState("");
  const [contentType, setContentType] = useState("PDF Notes");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("English");

  // Material
  const [fileMeta, setFileMeta] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [resourceTitle, setResourceTitle] = useState("");
  const [textContent, setTextContent] = useState("");

  // Publishing Settings
  const [publishMode, setPublishMode] = useState("IMMEDIATE"); // IMMEDIATE | SCHEDULED
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [allowDownload, setAllowDownload] = useState(true);
  const [expiryDate, setExpiryDate] = useState("");
  const [notifyStudents, setNotifyStudents] = useState(true);

  // UI state
  const [formError, setFormError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [expandPreview, setExpandPreview] = useState(false);
  const [studentsModalOpen, setStudentsModalOpen] = useState(false);
  const [stuSearch, setStuSearch] = useState("");
  const [publishedInfo, setPublishedInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, activeYear?.id]
  );

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearLabel = useMemo(
    () => activeYear?.name || academicYears[0]?.name || "2026-2027",
    [activeYear, academicYears]
  );

  const sectionOptions = useMemo(
    () => (classList.find((c) => c.name === cls)?.sections || []).map((s) => s.name),
    [classList, cls]
  );

  const subjectOptions = useMemo(() => {
    const list = cls ? getActiveSubjectsForClass(cls, scope.academicYearId) : getAllSubjects({ activeOnly: true });
    return list.map((s) => ({ value: s.id, label: `${s.name} (${s.code || "SUB"})` }));
  }, [cls, scope.academicYearId]);

  const autoTeacher = useMemo(() => {
    if (!cls || !subjectId) return null;
    const sec = sections[0] || sectionOptions[0] || "";
    if (!sec) return null;
    const alloc = getAllocationsBySection(cls, sec, scope).find((a) => a.subjectId === subjectId);
    return alloc ? getTeacherById(alloc.teacherId) : null;
  }, [cls, sections, sectionOptions, subjectId, scope]);

  const syllabus = useMemo(
    () => (cls && (sections[0] || sectionOptions[0]) && subjectId ? getPublishedSyllabusForLessonPlanning(scope, cls, sections[0] || sectionOptions[0], subjectId) : null),
    [scope, cls, sections, sectionOptions, subjectId]
  );
  const units = syllabus?.units || [];
  const activeUnit = useMemo(() => units.find((u) => u.id === unitId) || null, [units, unitId]);
  const topics = activeUnit?.topics || [];
  const activeTopic = useMemo(() => topics.find((t) => t.id === topicId) || null, [topics, topicId]);

  const lessonPlans = useMemo(
    () => (cls && subjectId ? getLessonPlans(scope, { className: cls, subjectId }) : []),
    [scope, cls, subjectId]
  );

  const eligibleStudents = useMemo(
    () => getEligibleStudentsForSections(cls, sections),
    [cls, sections]
  );

  const perSectionCounts = useMemo(
    () =>
      sections.map((sec) => ({
        section: sec,
        count: eligibleStudents.filter((s) => s.section === sec).length,
      })),
    [sections, eligibleStudents]
  );

  const youtubeEmbed = useMemo(() => parseYouTubeEmbedUrl(youtubeUrl), [youtubeUrl]);

  // Revoke object URL on unmount / file change
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const loadBlobPreview = async (meta) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (!meta?.fileId) {
      setPreviewUrl("");
      return;
    }
    try {
      const res = await getLearningFileBlob(meta.fileId);
      if (res?.blob) setPreviewUrl(URL.createObjectURL(res.blob));
    } catch {
      setPreviewUrl("");
    }
  };

  // Load existing content when opened via ?editId=... or ?duplicateId=... (or router state)
  useEffect(() => {
    const editId = searchParams.get("editId");
    const duplicateId = searchParams.get("duplicateId");
    const targetId = editId || duplicateId;
    const prefillFromState = location.state?.prefillContent || null;
    const loadKey = targetId ? `${editId ? "edit" : "dup"}:${targetId}` : prefillFromState?.id ? `state:${prefillFromState.id}` : "";
    if (!loadKey || loadedKeyRef.current === loadKey) return;

    const item = (targetId ? getLearningContentById(targetId) : null) || prefillFromState;
    if (!item) return;

    loadedKeyRef.current = loadKey;
    setEditingId(editId || prefillFromState?.id ? item.id : "");
    setCls(item.className || "");
    setSections(Array.isArray(item.sectionNames) ? item.sectionNames : []);
    setSubjectId(item.subjectId || "");
    setUnitId(item.unitId || "");
    setTopicId(item.topicId || "");
    setLessonPlanId(item.lessonPlanId || "");
    setTitle(duplicateId ? `${item.title || ""} (Copy)` : item.title || "");
    setContentType(item.contentType || "PDF Notes");
    setDescription(item.description || "");
    setLanguage(item.language || "English");
    setYoutubeUrl(item.youtubeUrl || "");
    setResourceUrl(item.resourceUrl || "");
    setResourceTitle(item.resourceTitle || "");
    setTextContent(item.textContent || "");
    setEditorSyncTick((t) => t + 1);
    setAllowDownload(item.allowDownload !== false);
    setExpiryDate(item.expiryDate || "");
    setNotifyStudents(item.notifyStudents !== false);
    if (item.fileMeta) {
      setFileMeta(item.fileMeta);
      loadBlobPreview(item.fileMeta);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, location.state]);

  // Keep contentEditable editor HTML in sync when switching into Text-based Lesson on prefill/load
  useEffect(() => {
    if (contentType === "Text-based Lesson" && editorRef.current) {
      if (editorRef.current.innerHTML !== (textContent || "")) {
        editorRef.current.innerHTML = textContent || "";
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentType, editorSyncTick]);

  const handleFilePick = async (file) => {
    if (!file) return;
    setUploading(true);
    setFormError("");
    try {
      if (fileMeta?.fileId) await deleteLearningFile(fileMeta.fileId);
      const meta = await saveLearningFile(file, contentType);
      setFileMeta(meta);
      await loadBlobPreview(meta);
      setToast({ type: "success", message: `Uploaded "${meta.name}" to browser IndexedDB.` });
    } catch (e) {
      setFormError(e.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = async () => {
    if (fileMeta?.fileId) await deleteLearningFile(fileMeta.fileId);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFileMeta(null);
    setPreviewUrl("");
  };

  const handleClassChange = (val) => {
    setCls(val);
    setSections([]);
    setSubjectId("");
    setUnitId("");
    setTopicId("");
    setLessonPlanId("");
  };

  const execEditor = (cmd, value = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(cmd, false, value);
    setTextContent(editorRef.current.innerHTML);
  };

  const resetForm = () => {
    loadedKeyRef.current = "";
    if (searchParams.get("editId") || searchParams.get("duplicateId")) {
      setSearchParams({}, { replace: true });
    }
    setEditingId("");
    setCls("");
    setSections([]);
    setSubjectId("");
    setUnitId("");
    setTopicId("");
    setLessonPlanId("");
    setTitle("");
    setContentType("PDF Notes");
    setDescription("");
    setLanguage("English");
    handleRemoveFile();
    setYoutubeUrl("");
    setResourceUrl("");
    setResourceTitle("");
    setTextContent("");
    if (editorRef.current) editorRef.current.innerHTML = "";
    setPublishMode("IMMEDIATE");
    setScheduleDate("");
    setScheduleTime("09:00");
    setAllowDownload(true);
    setExpiryDate("");
    setNotifyStudents(true);
    setFormError("");
    setPublishedInfo(null);
  };

  const handleSave = (mode) => {
    if (submitting) return;
    setFormError("");
    setSubmitting(true);
    try {
      const publishAt = mode === "SCHEDULED" && scheduleDate ? `${scheduleDate}T${scheduleTime || "09:00"}` : "";
      const saved = saveLearningContent({
        data: {
          id: editingId || undefined,
          schoolId: scope.schoolId,
          branchId: scope.branchId,
          academicYearId: scope.academicYearId,
          className: cls,
          sectionNames: sections,
          subjectId,
          teacherId: autoTeacher?.id || "",
          unitId,
          chapterName: activeUnit?.unitName || "",
          topicId,
          topicName: activeTopic?.name || "",
          lessonPlanId,
          title,
          contentType,
          description,
          language,
          fileMeta,
          youtubeUrl,
          resourceUrl,
          resourceTitle,
          textContent,
          allowDownload,
          expiryDate,
          notifyStudents,
          publishAt,
        },
        publishMode: mode,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setConfirmOpen(false);
      if (mode === "DRAFT") {
        setToast({ type: "success", message: "Content saved as draft." });
      } else {
        setPublishedInfo({
          title: saved.title,
          mode,
          count: eligibleStudents.length,
        });
        setToast({
          type: "success",
          message: mode === "SCHEDULED" ? "Content scheduled successfully." : "Content published successfully.",
        });
      }
    } catch (e) {
      setConfirmOpen(false);
      setFormError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const acceptExt = (ALLOWED_EXTENSIONS_BY_TYPE[contentType] || []).join(",");
  const subName = getSubjectById(subjectId)?.name || "";
  const isFileType = FILE_BASED_TYPES.has(contentType);

  const renderMaterialPreview = (large = false) => {
    const h = large ? 460 : 220;
    if (isFileType && !fileMeta) {
      return <div style={{ ...previewEmptyStyle, height: h }}>Upload a file to preview it here.</div>;
    }
    if (contentType === "PDF Notes" && previewUrl) {
      return <iframe title="PDF Preview" src={previewUrl} style={{ width: "100%", height: h, border: "1px solid var(--border)", borderRadius: 8 }} />;
    }
    if (contentType === "Video Lecture" && previewUrl) {
      return <video controls src={previewUrl} style={{ width: "100%", maxHeight: h, borderRadius: 8, background: "#000" }} />;
    }
    if (contentType === "Image" && previewUrl) {
      return <img src={previewUrl} alt={title || "Preview"} style={{ width: "100%", maxHeight: h, objectFit: "contain", borderRadius: 8, background: "#F8FAFC" }} />;
    }
    if (contentType === "YouTube Video") {
      if (!youtubeEmbed) return <div style={{ ...previewEmptyStyle, height: 150 }}>Paste a valid YouTube URL to preview.</div>;
      return <iframe title="YouTube Preview" src={youtubeEmbed} allowFullScreen style={{ width: "100%", height: h, border: 0, borderRadius: 8 }} />;
    }
    if (contentType === "External Resource Link") {
      if (!isValidHttpUrl(resourceUrl)) return <div style={{ ...previewEmptyStyle, height: 120 }}>Enter a valid URL to preview link.</div>;
      return (
        <div style={{ padding: 14, borderRadius: 8, background: "#EFF6FF", border: "1px solid #BFDBFE", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, color: "#1D4ED8", fontSize: 13 }}>{resourceTitle || "External Resource"}</div>
            <div style={{ fontSize: 12, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{resourceUrl}</div>
          </div>
          <a href={resourceUrl} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, color: "#1D4ED8" }}>
            Open <ExternalLink size={12} />
          </a>
        </div>
      );
    }
    if (contentType === "Text-based Lesson") {
      if (!String(textContent || "").replace(/<[^>]+>/g, "").trim()) {
        return <div style={{ ...previewEmptyStyle, height: 140 }}>Start typing lesson content to preview.</div>;
      }
      return (
        <div
          style={{ padding: 14, borderRadius: 8, background: "#F8FAFC", border: "1px solid var(--border)", fontSize: 13, lineHeight: 1.55, maxHeight: h, overflowY: "auto" }}
          dangerouslySetInnerHTML={{ __html: textContent }}
        />
      );
    }
    // Office documents (PPT, DOC, XLS, etc.)
    return (
      <div style={{ padding: 14, borderRadius: 8, background: "#F8FAFC", border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
          <FileText size={20} color="#2563EB" />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fileMeta?.name}</div>
            <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{formatBytes(fileMeta?.size)} · Preview unavailable</div>
          </div>
        </div>
        {allowDownload && fileMeta && (
          <Button variant="secondary" onClick={() => downloadLearningFile(fileMeta)}>
            <Download size={13} /> Download
          </Button>
        )}
      </div>
    );
  };

  const confirmText = `You are ${publishMode === "SCHEDULED" ? "scheduling" : "publishing"} "${title || "this content"}" to ${eligibleStudents.length} student(s) across ${sections.map((s) => `${cls}-${s}`).join(", ")}.`;

  return (
    <div className="ac-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 92 }}>
      <style>{`
        .ac-page .ac-grid {
          display: grid;
          grid-template-columns: minmax(0, 65fr) minmax(0, 35fr);
          gap: 16px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .ac-page .ac-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Header */}
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          {editingId ? "Edit Content" : "Add Content"}
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
          Upload notes, presentations, videos, links, or text lessons for eligible students.
        </p>
      </div>

      {/* Post-publish banner */}
      {publishedInfo && (
        <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 12, padding: 14, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#15803D", fontSize: 13.5, fontWeight: 600 }}>
            <CheckCircle2 size={18} />
            <span>
              "{publishedInfo.title}" {publishedInfo.mode === "SCHEDULED" ? "scheduled" : "published"} for {publishedInfo.count} student(s).
            </span>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={resetForm}><Plus size={14} /> Add Another Content</Button>
            <Button variant="primary" onClick={() => navigate("/workspace/learning/content/manage")}>View in Manage Content</Button>
          </div>
        </div>
      )}

      {formError && (
        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <AlertTriangle size={16} /> <span>{formError}</span>
        </div>
      )}

      {/* Two-panel 65% / 35% layout */}
      <div className="ac-grid">
        {/* LEFT PANEL (65%) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Academic Information */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Academic Information</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
              <div><label style={labelStyle}>Academic Year</label><Input value={yearLabel} readOnly disabled /></div>
              <div><label style={labelStyle}>Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly disabled /></div>
              <div>
                <label style={labelStyle}>Class *</label>
                <SearchableSelect
                  options={classList.map((c) => ({ value: c.name, label: c.name }))}
                  value={cls}
                  onChange={handleClassChange}
                  placeholder="Select class..."
                />
              </div>
              <div>
                <label style={labelStyle}>Subject *</label>
                <SearchableSelect
                  options={subjectOptions}
                  value={subjectId}
                  onChange={(v) => { setSubjectId(v); setUnitId(""); setTopicId(""); setLessonPlanId(""); }}
                  placeholder="Select subject..."
                  disabled={!cls}
                />
              </div>
              <div><label style={labelStyle}>Teacher (Auto-filled)</label><Input value={autoTeacher?.name || ""} readOnly disabled placeholder="From allocation" /></div>
              <div>
                <label style={labelStyle}>Unit / Chapter (Optional)</label>
                <Select value={unitId} onChange={(e) => { setUnitId(e.target.value); setTopicId(""); }} disabled={!syllabus}>
                  <option value="">{syllabus ? "General (All Chapters)" : "No published syllabus"}</option>
                  {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unitNumber}: {u.unitName}</option>)}
                </Select>
              </div>
              <div>
                <label style={labelStyle}>Topic (Optional)</label>
                <Select value={topicId} onChange={(e) => setTopicId(e.target.value)} disabled={!activeUnit}>
                  <option value="">All topics in unit</option>
                  {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              </div>
              <div>
                <label style={labelStyle}>Linked Lesson Plan (Optional)</label>
                <Select value={lessonPlanId} onChange={(e) => setLessonPlanId(e.target.value)} disabled={!lessonPlans.length}>
                  <option value="">None</option>
                  {lessonPlans.map((lp) => <option key={lp.id} value={lp.id}>{lp.title}</option>)}
                </Select>
              </div>
            </div>

            {cls && (
              <div style={{ marginTop: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <label style={{ ...labelStyle, marginBottom: 0 }}>Section(s) *</label>
                  <button type="button" onClick={() => setSections(sectionOptions)} style={{ fontSize: 12, color: "#2563EB", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>
                    Select All Sections
                  </button>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {sectionOptions.map((sec) => {
                    const on = sections.includes(sec);
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSections((p) => on ? p.filter((x) => x !== sec) : [...p, sec])}
                        style={{ padding: "5px 12px", borderRadius: 99, fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: on ? "#2563EB" : "#F1F5F9", color: on ? "#fff" : "#334155", border: "none" }}
                      >
                        Section {sec}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Content Details */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Content Details</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Content Title *</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Fractions Study Notes" />
              </div>
              <div>
                <label style={labelStyle}>Content Type *</label>
                <Select value={contentType} onChange={(e) => { setContentType(e.target.value); setFormError(""); }}>
                  {CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>
              <div>
                <label style={labelStyle}>Content Language (Optional)</label>
                <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
                  {CONTENT_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                </Select>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Description / Instructions</label>
                <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Briefly describe what students should read, watch, or complete..." />
              </div>
            </div>
          </div>

          {/* Upload Material */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Upload Material</h3>

            {isFileType && (
              <>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleFilePick(e.dataTransfer.files?.[0]);
                  }}
                  style={{
                    border: `2px dashed ${dragOver ? "#2563EB" : "#CBD5E1"}`,
                    background: dragOver ? "#EFF6FF" : "#F8FAFC",
                    borderRadius: 12,
                    padding: "24px 16px",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Upload size={24} color="#2563EB" />
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                    {uploading ? "Saving file to IndexedDB..." : "Drag & drop your file here"}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    Allowed: {acceptExt} · Max {contentType === "Video Lecture" ? "25 MB" : "10 MB"} (browser IndexedDB)
                  </div>
                  <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                    Browse Files
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    hidden
                    accept={acceptExt}
                    onChange={(e) => { handleFilePick(e.target.files?.[0]); e.target.value = ""; }}
                  />
                </div>

                {fileMeta && (
                  <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 8, background: "#F8FAFC", border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <div style={{ fontSize: 12.5 }}>
                      <strong>{fileMeta.name}</strong> · {formatBytes(fileMeta.size)} · <span style={{ color: "var(--muted)" }}>{fileMeta.type}</span>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>Replace</Button>
                      <Button variant="secondary" onClick={handleRemoveFile} style={{ color: "#DC2626" }}><Trash2 size={13} /> Remove</Button>
                    </div>
                  </div>
                )}
              </>
            )}

            {contentType === "YouTube Video" && (
              <div>
                <label style={labelStyle}>YouTube URL *</label>
                <Input value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
                {youtubeUrl && !youtubeEmbed && (
                  <div style={{ fontSize: 12, color: "#B91C1C", marginTop: 4 }}>Invalid YouTube URL. Supported: youtube.com/watch, youtu.be, shorts, embed.</div>
                )}
              </div>
            )}

            {contentType === "External Resource Link" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={labelStyle}>Resource URL *</label>
                  <Input value={resourceUrl} onChange={(e) => setResourceUrl(e.target.value)} placeholder="https://..." />
                </div>
                <div>
                  <label style={labelStyle}>Link Title</label>
                  <Input value={resourceTitle} onChange={(e) => setResourceTitle(e.target.value)} placeholder="e.g., NCERT Interactive Lab" />
                </div>
              </div>
            )}

            {contentType === "Text-based Lesson" && (
              <div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 6, padding: 6, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: "8px 8px 0 0" }}>
                  <button type="button" title="Bold" onClick={() => execEditor("bold")} style={toolBtnStyle}><Bold size={14} /></button>
                  <button type="button" title="Italic" onClick={() => execEditor("italic")} style={toolBtnStyle}><Italic size={14} /></button>
                  <button type="button" title="Underline" onClick={() => execEditor("underline")} style={toolBtnStyle}><Underline size={14} /></button>
                  <button type="button" title="Heading" onClick={() => execEditor("formatBlock", "H3")} style={toolBtnStyle}><Heading2 size={14} /></button>
                  <button type="button" title="Bullet List" onClick={() => execEditor("insertUnorderedList")} style={toolBtnStyle}><List size={14} /></button>
                  <button type="button" title="Numbered List" onClick={() => execEditor("insertOrderedList")} style={toolBtnStyle}><ListOrdered size={14} /></button>
                </div>
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={(e) => setTextContent(e.currentTarget.innerHTML)}
                  style={{ minHeight: 160, padding: 12, border: "1px solid var(--border)", borderTop: "none", borderRadius: "0 0 8px 8px", fontSize: 13.5, lineHeight: 1.55, outline: "none", background: "#fff" }}
                />
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL (35%) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Live Content Preview */}
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>Live Content Preview</h3>
              <button type="button" onClick={() => setExpandPreview(true)} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}>
                <Maximize2 size={13} /> Expand
              </button>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>{title || "Untitled Content"}</div>
            <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2, marginBottom: 10 }}>
              {subName || "Subject"} · {cls ? `${cls} (${sections.join(", ") || "No section"})` : "Class"} {autoTeacher ? `· ${autoTeacher.name}` : ""}
            </div>
            {description && <p style={{ fontSize: 12.5, color: "#334155", margin: "0 0 10px" }}>{description}</p>}
            {renderMaterialPreview(false)}
          </div>

          {/* Publishing Settings */}
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Publishing Settings</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
              <label style={radioStyle}><input type="radio" name="pubMode" checked={publishMode === "IMMEDIATE"} onChange={() => setPublishMode("IMMEDIATE")} /> Publish Immediately</label>
              <label style={radioStyle}><input type="radio" name="pubMode" checked={publishMode === "SCHEDULED"} onChange={() => setPublishMode("SCHEDULED")} /> Schedule Publication</label>
              {publishMode === "SCHEDULED" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div><label style={labelStyle}>Publish Date</label><Input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} /></div>
                  <div><label style={labelStyle}>Publish Time</label><Input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} /></div>
                </div>
              )}
              <div><label style={labelStyle}>Expiry Date (Optional)</label><Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} /></div>
              <label style={radioStyle}><input type="checkbox" checked={allowDownload} onChange={(e) => setAllowDownload(e.target.checked)} /> Allow Download</label>
              <label style={radioStyle}><input type="checkbox" checked={notifyStudents} onChange={(e) => setNotifyStudents(e.target.checked)} /> Notify Students (simulated)</label>
            </div>
          </div>

          {/* Recipient Summary */}
          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>Recipient Summary</h3>
              <Button variant="secondary" disabled={!eligibleStudents.length} onClick={() => { setStuSearch(""); setStudentsModalOpen(true); }}>
                <Users size={13} /> View Students
              </Button>
            </div>
            {!cls || !sections.length ? (
              <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Select class and section(s) to calculate eligible enrolled students.</div>
            ) : (
              <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ fontWeight: 700, color: "#17365D" }}>{cls}</div>
                {perSectionCounts.map((r) => (
                  <div key={r.section} style={{ display: "flex", justifyContent: "space-between", color: "#334155" }}>
                    <span>Section {r.section}</span>
                    <strong>{r.count} Student(s)</strong>
                  </div>
                ))}
                <div style={{ borderTop: "1px solid var(--border)", marginTop: 4, paddingTop: 6, display: "flex", justifyContent: "space-between", color: "#2563EB", fontWeight: 700 }}>
                  <span>Total Eligible</span>
                  <span>{eligibleStudents.length} Student(s)</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div style={{ position: "sticky", bottom: 0, zIndex: 20, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
        <span style={{ fontSize: 13 }}>
          Eligible Students: <strong>{eligibleStudents.length}</strong> · Browser storage: <code>localStorage</code> + <code>IndexedDB</code>
        </span>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={resetForm}><RotateCcw size={14} /> Reset</Button>
          <Button variant="secondary" onClick={() => handleSave("DRAFT")} disabled={submitting}><Save size={14} /> Save Draft</Button>
          <Button variant="secondary" onClick={() => setExpandPreview(true)}><Eye size={14} /> Preview</Button>
          <Button variant="primary" onClick={() => setConfirmOpen(true)} disabled={submitting}>
            <Send size={14} /> {publishMode === "SCHEDULED" ? "Schedule Content" : "Publish Content"}
          </Button>
        </div>
      </div>

      {/* Expand Preview Modal */}
      {expandPreview && (
        <div style={modalOverlayStyle} onClick={() => setExpandPreview(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 860 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>{title || "Content Preview"}</h3>
              <button type="button" onClick={() => setExpandPreview(false)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            {description && <p style={{ fontSize: 13, color: "#334155", marginTop: 0 }}>{description}</p>}
            {renderMaterialPreview(true)}
          </div>
        </div>
      )}

      {/* View Students Modal */}
      {studentsModalOpen && (
        <div style={modalOverlayStyle} onClick={() => setStudentsModalOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>Eligible Students ({eligibleStudents.length})</h3>
              <button type="button" onClick={() => setStudentsModalOpen(false)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            <Input value={stuSearch} onChange={(e) => setStuSearch(e.target.value)} placeholder="Search student name or admission no..." style={{ marginBottom: 10 }} />
            <div style={{ maxHeight: 340, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead><tr style={{ background: "#F8FAFC", textAlign: "left" }}><th style={{ padding: 8 }}>Student</th><th style={{ padding: 8 }}>Adm No.</th><th style={{ padding: 8 }}>Section</th></tr></thead>
                <tbody>
                  {eligibleStudents
                    .filter((s) => `${s.fullName} ${s.admissionNo}`.toLowerCase().includes(stuSearch.trim().toLowerCase()))
                    .map((s) => (
                      <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: 8, display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ width: 24, height: 24, borderRadius: "50%", background: "#DBEAFE", color: "#1D4ED8", display: "inline-grid", placeItems: "center", fontSize: 10, fontWeight: 700 }}>{getStudentInitials(s.fullName)}</span>
                          {s.fullName}
                        </td>
                        <td style={{ padding: 8 }}>{s.admissionNo}</td>
                        <td style={{ padding: 8 }}>{s.className}-{s.section}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Publish Confirmation Modal */}
      {confirmOpen && (
        <div style={modalOverlayStyle} onClick={() => setConfirmOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>
              {publishMode === "SCHEDULED" ? "Schedule Content?" : "Publish Content?"}
            </h3>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 16px" }}>{confirmText}</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => handleSave(publishMode)}>
                Confirm {publishMode === "SCHEDULED" ? "Schedule" : "Publish"}
              </Button>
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
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const radioStyle = { display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" };
const toolBtnStyle = { width: 30, height: 30, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const previewEmptyStyle = { display: "grid", placeItems: "center", background: "#F8FAFC", border: "1px dashed #CBD5E1", borderRadius: 8, fontSize: 12.5, color: "var(--muted)", textAlign: "center", padding: 12 };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
