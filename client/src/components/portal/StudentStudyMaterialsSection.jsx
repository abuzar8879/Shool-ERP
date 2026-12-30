import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Grid2x2,
  Image as ImageIcon,
  Link2,
  List,
  Maximize2,
  Play,
  Presentation,
  RotateCcw,
  Search,
  Sparkles,
  Video,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button, Input, Select } from "../ui/index.js";
import { getEnrolledStudents } from "../../data/studentDirectoryStore.js";
import { getActiveSubjectsForClass, getSubjectById } from "../../data/subjectManagementStore.js";
import { getTeacherById } from "../../data/teacherStore.js";
import {
  CONTENT_TYPES,
  downloadLearningFile,
  getEligibleStudentContents,
  getLearningFileBlob,
  getStudentContentProgress,
  isStudentEligibleForContent,
  isValidHttpUrl,
  parseYouTubeEmbedUrl,
  recordStudentContentActivity,
  subscribeLearningContentStore,
} from "../../data/learningContentStore.js";

function formatBytes(b) {
  if (!b) return "";
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDuration(sec) {
  if (!sec || !Number.isFinite(sec)) return "";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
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

function progressBadgeStyle(status) {
  if (status === "Completed") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "In Progress") return { bg: "#FEF3C7", color: "#B45309", border: "#FDE68A" };
  if (status === "Viewed") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

/**
 * Student Portal -> My Learning -> Study Materials.
 * Reuses learningContentStore.js, IndexedDB file storage, and shared activity tracking.
 * Synchronizes live with Learning Management -> Manage Content.
 *
 * NOTE: Cross-device sync and secure server-side access enforcement require backend integration.
 */
export default function StudentStudyMaterialsSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
  initialOpenMaterialId = "",
  onConsumeInitialMaterial,
  onToast,
}) {
  const [tick, setTick] = useState(0);
  const allActiveStudents = useMemo(
    () => getEnrolledStudents().filter((s) => s.status === "Active"),
    [tick]
  );

  // Resolve logged-in student from session/selectedApp when available; never hardcode a fake ID.
  const resolvedSessionStudent = useMemo(() => {
    const adm = studentSession?.admissionNo || selectedApp?.admissionNo || "";
    const appId = studentSession?.applicationId || selectedApp?.id || "";
    const name = String(studentSession?.studentName || selectedApp?.studentName || presenter?.name || "").trim().toLowerCase();
    return (
      allActiveStudents.find(
        (s) =>
          (adm && s.admissionNo === adm) ||
          (appId && s.sourceApplicationId === appId) ||
          (name && s.fullName.toLowerCase() === name)
      ) || null
    );
  }, [allActiveStudents, studentSession, selectedApp, presenter]);

  const [pickedStudentId, setPickedStudentId] = useState("");
  const activeStudent = useMemo(() => {
    if (resolvedSessionStudent) return resolvedSessionStudent;
    return allActiveStudents.find((s) => s.id === pickedStudentId) || null;
  }, [resolvedSessionStudent, allActiveStudents, pickedStudentId]);

  // Filters & view state
  const [selectedSubjectId, setSelectedSubjectId] = useState("ALL");
  const [search, setSearch] = useState("");
  const [filterChapter, setFilterChapter] = useState("ALL");
  const [filterType, setFilterType] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [viewMode, setViewMode] = useState("grid"); // grid | list
  const [statusCardFilter, setStatusCardFilter] = useState("ALL");

  // Material Viewer state
  const [openMaterialId, setOpenMaterialId] = useState("");
  const [blobUrl, setBlobUrl] = useState("");
  const [blobLoading, setBlobLoading] = useState(false);
  const [blobError, setBlobError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [fitScreen, setFitScreen] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const viewerRef = useRef(null);
  const videoRef = useRef(null);
  const lastVideoSaveRef = useRef(0);

  useEffect(() => subscribeLearningContentStore(() => setTick((v) => v + 1)), []);

  // Open a specific material when navigated from My Progress
  useEffect(() => {
    if (!initialOpenMaterialId) return;
    setOpenMaterialId(initialOpenMaterialId);
    onConsumeInitialMaterial?.();
  }, [initialOpenMaterialId, onConsumeInitialMaterial]);

  // Access context (empty scope keys let single-tenant demo records match while enforcing when present)
  const accessCtx = useMemo(
    () => ({
      student: activeStudent,
      schoolId: activeStudent?.schoolId || "",
      branchId: activeStudent?.branchId || "",
      academicYearId: activeStudent?.academicYearId || "",
    }),
    [activeStudent]
  );

  // All eligible published materials for this student (sanitized for student copy)
  const eligibleItems = useMemo(
    () => (activeStudent ? getEligibleStudentContents(accessCtx) : []),
    [activeStudent, accessCtx, tick]
  );

  const itemsWithProgress = useMemo(
    () =>
      eligibleItems.map((item) => ({
        item,
        progress: getStudentContentProgress(item.id, activeStudent?.id),
        subjectName: getSubjectById(item.subjectId)?.name || item.subjectId || "General",
        teacherName: item.teacherId ? getTeacherById(item.teacherId)?.name || item.createdBy || "Teacher" : item.createdBy || "Teacher",
      })),
    [eligibleItems, activeStudent?.id, tick]
  );

  // Dynamic subject cards from student's class & section allocation (no hardcoded subjects)
  const subjectCards = useMemo(() => {
    if (!activeStudent) return [];
    const enrolled = getActiveSubjectsForClass(activeStudent.className, activeStudent.academicYearId);
    const list = enrolled.map((sub) => {
      const subItems = itemsWithProgress.filter((x) => x.item.subjectId === sub.id);
      const completed = subItems.filter((x) => x.progress.status === "Completed").length;
      return {
        id: sub.id,
        name: sub.name,
        total: subItems.length,
        completed,
        percent: subItems.length > 0 ? Math.round((completed / subItems.length) * 100) : 0,
      };
    });
    // Include any eligible material subject not in enrolled list just in case
    itemsWithProgress.forEach((x) => {
      if (x.item.subjectId && !list.some((s) => s.id === x.item.subjectId)) {
        const subItems = itemsWithProgress.filter((y) => y.item.subjectId === x.item.subjectId);
        const completed = subItems.filter((y) => y.progress.status === "Completed").length;
        list.push({
          id: x.item.subjectId,
          name: x.subjectName,
          total: subItems.length,
          completed,
          percent: subItems.length > 0 ? Math.round((completed / subItems.length) * 100) : 0,
        });
      }
    });
    return list;
  }, [activeStudent, itemsWithProgress]);

  // Summary counts
  const summary = useMemo(() => {
    const total = itemsWithProgress.length;
    const notViewed = itemsWithProgress.filter((x) => x.progress.status === "New").length;
    const inProgress = itemsWithProgress.filter((x) => x.progress.status === "In Progress").length;
    const completed = itemsWithProgress.filter((x) => x.progress.status === "Completed").length;
    return { total, notViewed, inProgress, completed };
  }, [itemsWithProgress]);

  const chapterOptions = useMemo(() => {
    const set = new Set();
    itemsWithProgress
      .filter((x) => selectedSubjectId === "ALL" || x.item.subjectId === selectedSubjectId)
      .forEach((x) => {
        if (x.item.chapterName) set.add(x.item.chapterName);
      });
    return Array.from(set).sort();
  }, [itemsWithProgress, selectedSubjectId]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return itemsWithProgress.filter(({ item, progress, subjectName, teacherName }) => {
      if (selectedSubjectId !== "ALL" && item.subjectId !== selectedSubjectId) return false;
      if (filterChapter !== "ALL" && (item.chapterName || "") !== filterChapter) return false;
      if (filterType !== "ALL" && item.contentType !== filterType) return false;
      if (filterStatus !== "ALL" && progress.status !== filterStatus) return false;
      if (statusCardFilter === "Not Viewed" && progress.status !== "New") return false;
      if (statusCardFilter === "In Progress" && progress.status !== "In Progress") return false;
      if (statusCardFilter === "Completed" && progress.status !== "Completed") return false;
      if (q) {
        const hay = `${item.title} ${item.description || ""} ${item.chapterName || ""} ${item.topicName || ""} ${subjectName} ${teacherName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [itemsWithProgress, selectedSubjectId, filterChapter, filterType, filterStatus, statusCardFilter, search]);

  // Open Material validation + blob loading
  const openEntry = useMemo(() => {
    if (!openMaterialId || !activeStudent) return null;
    if (!isStudentEligibleForContent(openMaterialId, accessCtx)) {
      return { unavailable: true };
    }
    return itemsWithProgress.find((x) => x.item.id === openMaterialId) || { unavailable: true };
  }, [openMaterialId, activeStudent, accessCtx, itemsWithProgress]);

  useEffect(() => {
    let active = true;
    let url = "";
    setBlobUrl("");
    setBlobError(false);
    setZoom(1);
    setFitScreen(true);

    if (!openEntry || openEntry.unavailable || !openEntry.item?.fileMeta?.fileId) {
      setBlobLoading(false);
      return;
    }

    setBlobLoading(true);
    getLearningFileBlob(openEntry.item.fileMeta.fileId)
      .then((res) => {
        if (!active) return;
        if (!res?.blob) {
          setBlobError(true);
          return;
        }
        url = URL.createObjectURL(res.blob);
        setBlobUrl(url);
      })
      .catch(() => {
        if (active) setBlobError(true);
      })
      .finally(() => {
        if (active) setBlobLoading(false);
      });

    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [openEntry?.item?.id, openEntry?.item?.fileMeta?.fileId, openEntry?.unavailable]);

  const handleOpenMaterial = (entry) => {
    if (!activeStudent) return;
    if (!isStudentEligibleForContent(entry.item.id, accessCtx)) {
      setOpenMaterialId(entry.item.id);
      return;
    }
    recordStudentContentActivity({
      contentId: entry.item.id,
      studentId: activeStudent.id,
      action: "VIEW",
    });
    setOpenMaterialId(entry.item.id);
  };

  const handleDownload = async (item) => {
    if (!item?.fileMeta?.fileId || item.allowDownload === false) return;
    const ok = await downloadLearningFile(item.fileMeta);
    if (ok && activeStudent) {
      recordStudentContentActivity({
        contentId: item.id,
        studentId: activeStudent.id,
        action: "DOWNLOAD",
      });
      onToast?.(`Downloaded "${item.fileMeta.name || item.title}".`, "success");
    } else if (!ok) {
      onToast?.("File could not be loaded.", "error");
    }
  };

  const handleToggleComplete = (entry) => {
    if (!activeStudent) return;
    const isDone = entry.progress.status === "Completed";
    recordStudentContentActivity({
      contentId: entry.item.id,
      studentId: activeStudent.id,
      action: isDone ? "UNCOMPLETE" : "COMPLETE",
    });
    onToast?.(isDone ? "Marked as incomplete." : "Marked as completed!", "success");
  };

  const handleVideoLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v || !openEntry || openEntry.unavailable) return;
    const savedPos = openEntry.progress?.videoPosition || 0;
    if (savedPos > 2 && savedPos < (v.duration || Infinity) - 2) {
      v.currentTime = savedPos;
    }
    v.playbackRate = playbackRate;
  };

  const handleVideoProgressEvent = (force = false) => {
    const v = videoRef.current;
    if (!v || !activeStudent || !openEntry || openEntry.unavailable) return;
    const now = Date.now();
    if (!force && now - lastVideoSaveRef.current < 3000) return;
    lastVideoSaveRef.current = now;
    const dur = Number.isFinite(v.duration) ? v.duration : 0;
    const pos = Number.isFinite(v.currentTime) ? v.currentTime : 0;
    recordStudentContentActivity({
      contentId: openEntry.item.id,
      studentId: activeStudent.id,
      action: "VIDEO_PROGRESS",
      videoPosition: pos,
      videoDuration: dur,
      videoPercent: dur > 0 ? (pos / dur) * 100 : 0,
    });
  };

  const handleFullscreen = () => {
    const el = viewerRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.();
  };

  const resetFilters = () => {
    setSelectedSubjectId("ALL");
    setSearch("");
    setFilterChapter("ALL");
    setFilterType("ALL");
    setFilterStatus("ALL");
    setStatusCardFilter("ALL");
  };

  // ---------- Material Viewer View ----------
  if (openMaterialId) {
    if (!openEntry || openEntry.unavailable) {
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Button variant="secondary" onClick={() => setOpenMaterialId("")} style={{ alignSelf: "flex-start" }}>
            <ArrowLeft size={14} /> Back to Study Materials
          </Button>
          <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
            <AlertTriangle size={34} color="#D97706" style={{ marginBottom: 8 }} />
            <h2 style={{ margin: "0 0 6px", fontSize: 18, color: "#17365D" }}>Material is no longer available</h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
              This material may have been unpublished, expired, or is not assigned to your class and section.
            </p>
          </div>
        </div>
      );
    }

    const { item, progress, subjectName, teacherName } = openEntry;
    const idx = itemsWithProgress.findIndex((x) => x.item.id === item.id);
    const prevEntry = idx > 0 ? itemsWithProgress[idx - 1] : null;
    const nextEntry = idx >= 0 && idx < itemsWithProgress.length - 1 ? itemsWithProgress[idx + 1] : null;
    const related = itemsWithProgress.filter(
      (x) =>
        x.item.id !== item.id &&
        x.item.subjectId === item.subjectId &&
        ((item.chapterName && x.item.chapterName === item.chapterName) || !item.chapterName)
    ).slice(0, 4);
    const stStyle = progressBadgeStyle(progress.status);
    const ytEmbed = item.contentType === "YouTube Video" ? parseYouTubeEmbedUrl(item.youtubeUrl) : "";

    return (
      <div className="sm-viewer" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Viewer Header */}
        <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <Button variant="secondary" onClick={() => setOpenMaterialId("")}>
              <ArrowLeft size={14} /> Back to Study Materials
            </Button>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#17365D" }}>{item.title}</h1>
              <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>
                {subjectName}
                {item.chapterName ? ` · ${item.chapterName}` : ""}
                {item.topicName ? ` · ${item.topicName}` : ""}
                {` · ${teacherName}`}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 600, padding: "4px 10px", borderRadius: 99, background: stStyle.bg, color: stStyle.color, border: `1px solid ${stStyle.border}` }}>
              {progress.status}
            </span>
            {item.fileMeta?.fileId && item.allowDownload !== false && (
              <Button variant="secondary" onClick={() => handleDownload(item)}>
                <Download size={14} /> Download
              </Button>
            )}
            <Button variant="secondary" onClick={handleFullscreen}>
              <Maximize2 size={14} /> Fullscreen
            </Button>
          </div>
        </div>

        {/* Main Content Viewer */}
        <div ref={viewerRef} style={{ ...cardStyle, padding: 18, background: "#fff" }}>
          {blobLoading && (
            <div style={{ textAlign: "center", padding: 48, color: "var(--muted)" }}>Loading material...</div>
          )}

          {!blobLoading && blobError && (
            <div style={{ textAlign: "center", padding: 48 }}>
              <AlertTriangle size={32} color="#DC2626" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, color: "#17365D", marginBottom: 4 }}>File could not be loaded</div>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>Please contact your teacher or try reloading the page.</div>
            </div>
          )}

          {!blobLoading && !blobError && item.contentType === "PDF Notes" && blobUrl && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6 }}>
                <Button variant="secondary" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}><ZoomOut size={14} /></Button>
                <span style={{ fontSize: 12.5, fontWeight: 600, minWidth: 46, textAlign: "center" }}>{Math.round(zoom * 100)}%</span>
                <Button variant="secondary" onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}><ZoomIn size={14} /></Button>
              </div>
              <div style={{ width: "100%", height: "72vh", overflow: "auto", border: "1px solid var(--border)", borderRadius: 8, background: "#F8FAFC" }}>
                <iframe
                  title={item.title}
                  src={blobUrl}
                  style={{ width: `${zoom * 100}%`, height: `${Math.max(100, zoom * 100)}%`, border: "none", display: "block" }}
                />
              </div>
            </div>
          )}

          {!blobLoading && !blobError && item.contentType === "Video Lecture" && blobUrl && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <video
                ref={videoRef}
                controls
                src={blobUrl}
                onLoadedMetadata={handleVideoLoadedMetadata}
                onPlay={() => handleVideoProgressEvent(true)}
                onPause={() => handleVideoProgressEvent(true)}
                onTimeUpdate={() => handleVideoProgressEvent(false)}
                onEnded={() => handleVideoProgressEvent(true)}
                style={{ width: "100%", maxHeight: "70vh", borderRadius: 10, background: "#0F172A" }}
              />
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, fontSize: 12.5, color: "var(--muted)" }}>
                <span>
                  {progress.videoPosition > 0
                    ? `Resumed from ${formatDuration(progress.videoPosition)} (${progress.videoPercent}% watched)`
                    : "Video progress is saved automatically."}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span>Speed:</span>
                  {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setPlaybackRate(r);
                        if (videoRef.current) videoRef.current.playbackRate = r;
                      }}
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 600,
                        border: "1px solid var(--border)",
                        background: playbackRate === r ? "#2563EB" : "#fff",
                        color: playbackRate === r ? "#fff" : "#334155",
                        cursor: "pointer",
                      }}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {!blobLoading && !blobError && item.contentType === "Image" && blobUrl && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 6 }}>
                <Button variant="secondary" onClick={() => { setFitScreen(false); setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2))); }}><ZoomOut size={14} /></Button>
                <span style={{ fontSize: 12.5, fontWeight: 600, minWidth: 46, textAlign: "center" }}>{fitScreen ? "Fit" : `${Math.round(zoom * 100)}%`}</span>
                <Button variant="secondary" onClick={() => { setFitScreen(false); setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2))); }}><ZoomIn size={14} /></Button>
                <Button variant="secondary" onClick={() => { setFitScreen(true); setZoom(1); }}>Fit to Screen</Button>
              </div>
              <div style={{ overflow: "auto", maxHeight: "74vh", textAlign: "center", background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                <img
                  src={blobUrl}
                  alt={item.title}
                  style={
                    fitScreen
                      ? { maxWidth: "100%", maxHeight: "68vh", height: "auto", width: "auto", objectFit: "contain", borderRadius: 6 }
                      : { width: `${zoom * 100}%`, maxWidth: "none", height: "auto", borderRadius: 6 }
                  }
                />
              </div>
            </div>
          )}

          {item.contentType === "YouTube Video" && (
            ytEmbed ? (
              <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 10, overflow: "hidden", background: "#0F172A" }}>
                <iframe
                  title={item.title}
                  src={ytEmbed}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
                />
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: 36, color: "var(--muted)" }}>Video link is unavailable.</div>
            )
          )}

          {item.contentType === "Text-based Lesson" && (
            <div
              lang={item.language === "Hindi" ? "hi" : item.language === "Marathi" ? "mr" : "en"}
              style={{
                maxWidth: 820,
                margin: "0 auto",
                fontSize: 15,
                lineHeight: 1.75,
                color: "#1E293B",
                fontFamily: "'Noto Sans', 'Noto Sans Devanagari', system-ui, sans-serif",
              }}
              dangerouslySetInnerHTML={{ __html: item.textContent || "<p>No lesson content available.</p>" }}
            />
          )}

          {(item.contentType === "Word Document" || item.contentType === "PowerPoint Presentation" || item.contentType === "Worksheet") && !blobLoading && !blobError && (
            <div style={{ textAlign: "center", padding: 36, background: "#F8FAFC", borderRadius: 10, border: "1px dashed var(--border)" }}>
              {item.fileMeta?.name?.toLowerCase().endsWith(".pdf") && blobUrl ? (
                <iframe title={item.title} src={blobUrl} style={{ width: "100%", height: "68vh", border: "none", borderRadius: 8 }} />
              ) : (
                <>
                  {(() => {
                    const vis = typeVisual(item.contentType);
                    return <vis.Icon size={38} color={vis.color} style={{ marginBottom: 10 }} />;
                  })()}
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#17365D" }}>{item.fileMeta?.name || item.title}</div>
                  <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 4, marginBottom: 14 }}>
                    {item.contentType}{item.fileMeta?.size ? ` · ${formatBytes(item.fileMeta.size)}` : ""} · Inline preview is not supported for this format.
                  </div>
                  {item.fileMeta?.fileId && item.allowDownload !== false ? (
                    <Button variant="primary" onClick={() => handleDownload(item)}>
                      <Download size={14} /> Download File
                    </Button>
                  ) : (
                    <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Downloading is disabled for this material.</div>
                  )}
                </>
              )}
            </div>
          )}

          {item.contentType === "External Resource Link" && (
            <div style={{ textAlign: "center", padding: 36, background: "#EFF6FF", borderRadius: 10, border: "1px solid #BFDBFE" }}>
              <Link2 size={34} color="#1D4ED8" style={{ marginBottom: 10 }} />
              <div style={{ fontSize: 17, fontWeight: 700, color: "#17365D" }}>{item.resourceTitle || item.title}</div>
              <div style={{ fontSize: 12.5, color: "#475569", margin: "6px 0 16px", wordBreak: "break-all" }}>
                {item.resourceUrl}
              </div>
              {isValidHttpUrl(item.resourceUrl) ? (
                <a
                  href={item.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "9px 18px",
                    borderRadius: 8,
                    background: "#2563EB",
                    color: "#fff",
                    fontSize: 13.5,
                    fontWeight: 600,
                    textDecoration: "none",
                  }}
                >
                  <ExternalLink size={14} /> Open External Resource
                </a>
              ) : (
                <div style={{ fontSize: 12.5, color: "#DC2626" }}>Resource URL is invalid.</div>
              )}
            </div>
          )}
        </div>

        {/* Below Material: Description, Completion & Navigation */}
        <div style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: 14 }}>
          {item.description && (
            <div>
              <h3 style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "#17365D" }}>Description & Instructions</h3>
              <p style={{ margin: 0, fontSize: 13.5, color: "#334155", lineHeight: 1.55 }}>{item.description}</p>
            </div>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
            <div style={{ display: "flex", gap: 8 }}>
              <Button variant="secondary" disabled={!prevEntry} onClick={() => prevEntry && handleOpenMaterial(prevEntry)}>
                <ChevronLeft size={14} /> Previous Material
              </Button>
              <Button variant="secondary" disabled={!nextEntry} onClick={() => nextEntry && handleOpenMaterial(nextEntry)}>
                Next Material <ChevronRight size={14} />
              </Button>
            </div>
            <Button
              variant={progress.status === "Completed" ? "secondary" : "primary"}
              onClick={() => handleToggleComplete(openEntry)}
            >
              <CheckCircle2 size={14} />
              {progress.status === "Completed" ? "Completed" : "Mark as Completed"}
            </Button>
          </div>
        </div>

        {/* Related Materials */}
        {related.length > 0 && (
          <div style={cardStyle}>
            <h3 style={{ margin: "0 0 10px", fontSize: 14.5, fontWeight: 700, color: "#17365D" }}>
              Related Materials {item.chapterName ? `— ${item.chapterName}` : ""}
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
              {related.map((r) => {
                const vis = typeVisual(r.item.contentType);
                return (
                  <button
                    key={r.item.id}
                    type="button"
                    onClick={() => handleOpenMaterial(r)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      padding: 10,
                      borderRadius: 10,
                      border: "1px solid var(--border)",
                      background: "#F8FAFC",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: vis.bg, color: vis.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <vis.Icon size={16} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {r.item.title}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{r.item.contentType}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- Main Listing View ----------
  return (
    <div className="sm-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .sm-page .sm-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .sm-page .sm-mat-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(265px, 1fr));
          gap: 14px;
        }
        @media (max-width: 900px) {
          .sm-page .sm-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 520px) {
          .sm-page .sm-kpi-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Header + Student Selector (shown only when no locked student session matches) */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Study Materials
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            {activeStudent
              ? `${activeStudent.fullName} · ${activeStudent.className}-${activeStudent.section} · ${activeStudent.admissionNo}`
              : "Select your student profile to view assigned published study materials."}
          </p>
        </div>

        {!resolvedSessionStudent && (
          <div style={{ minWidth: 260 }}>
            <label style={{ display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 }}>
              Student Profile (Demo Browser Session)
            </label>
            <Select
              value={pickedStudentId}
              onChange={(e) => {
                setPickedStudentId(e.target.value);
                resetFilters();
                setOpenMaterialId("");
              }}
            >
              <option value="">-- Select a student --</option>
              {allActiveStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.className}-{s.section} · {s.admissionNo})
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {/* Empty state if no student selected */}
      {!activeStudent ? (
        <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
          <BookOpen size={36} color="#2563EB" style={{ marginBottom: 10 }} />
          <h3 style={{ margin: "0 0 6px", color: "#17365D" }}>Select a student to view study materials</h3>
          <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
            Only published materials assigned to that student&apos;s school, branch, academic year, class, section, and subjects will appear.
          </p>
        </div>
      ) : (
        <>
          {/* 4 Dynamic Clickable Summary Cards */}
          <div className="sm-kpi-grid">
            {[
              { key: "ALL", label: "Total Materials", value: summary.total, Icon: BookOpen, bg: "#EFF6FF", color: "#1D4ED8" },
              { key: "Not Viewed", label: "Not Viewed", value: summary.notViewed, Icon: Clock, bg: "#F1F5F9", color: "#475569" },
              { key: "In Progress", label: "In Progress", value: summary.inProgress, Icon: Play, bg: "#FEF3C7", color: "#B45309" },
              { key: "Completed", label: "Completed", value: summary.completed, Icon: CheckCircle2, bg: "#DCFCE7", color: "#15803D" },
            ].map((c) => {
              const active = statusCardFilter === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setStatusCardFilter(active && c.key !== "ALL" ? "ALL" : c.key)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "14px 16px",
                    background: "#fff",
                    borderRadius: 12,
                    border: active ? "2px solid #2563EB" : "1px solid var(--border)",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{c.label}</div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{c.value}</div>
                  </div>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: c.bg, color: c.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <c.Icon size={18} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Dynamic Subject Cards */}
          {subjectCards.length > 0 && (
            <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
              <button
                type="button"
                onClick={() => { setSelectedSubjectId("ALL"); setFilterChapter("ALL"); }}
                style={{
                  minWidth: 160,
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: selectedSubjectId === "ALL" ? "2px solid #2563EB" : "1px solid var(--border)",
                  background: selectedSubjectId === "ALL" ? "#EFF6FF" : "#fff",
                  cursor: "pointer",
                  textAlign: "left",
                  flexShrink: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13.5, color: "#17365D" }}>
                  <BookOpen size={14} /> All Subjects
                </div>
                <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 6 }}>
                  {summary.completed}/{summary.total} completed
                </div>
                <div style={{ height: 5, background: "#E2E8F0", borderRadius: 99, marginTop: 6, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${summary.total ? Math.round((summary.completed / summary.total) * 100) : 0}%`, background: "#2563EB" }} />
                </div>
              </button>

              {subjectCards.map((sub) => {
                const active = selectedSubjectId === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => { setSelectedSubjectId(sub.id); setFilterChapter("ALL"); }}
                    style={{
                      minWidth: 165,
                      padding: "12px 14px",
                      borderRadius: 12,
                      border: active ? "2px solid #2563EB" : "1px solid var(--border)",
                      background: active ? "#EFF6FF" : "#fff",
                      cursor: "pointer",
                      textAlign: "left",
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13.5, color: "#17365D" }}>
                      <BookOpen size={14} color="#2563EB" /> {sub.name}
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 6 }}>
                      {sub.completed}/{sub.total} completed
                    </div>
                    <div style={{ height: 5, background: "#E2E8F0", borderRadius: 99, marginTop: 6, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${sub.percent}%`, background: sub.percent === 100 && sub.total > 0 ? "#16A34A" : "#2563EB" }} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Filters & View Toggle */}
          <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 200px" }}>
              <label style={labelStyle}>Search</label>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }} />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search materials..." style={{ paddingLeft: 32 }} />
              </div>
            </div>
            <div style={{ flex: "0 1 160px" }}>
              <label style={labelStyle}>Chapter</label>
              <Select value={filterChapter} onChange={(e) => setFilterChapter(e.target.value)}>
                <option value="ALL">All Chapters</option>
                {chapterOptions.map((ch) => <option key={ch} value={ch}>{ch}</option>)}
              </Select>
            </div>
            <div style={{ flex: "0 1 170px" }}>
              <label style={labelStyle}>Content Type</label>
              <Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
                <option value="ALL">All Types</option>
                {CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
            <div style={{ flex: "0 1 145px" }}>
              <label style={labelStyle}>Progress</label>
              <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="New">New</option>
                <option value="Viewed">Viewed</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={resetFilters}>
              <RotateCcw size={13} /> Reset
            </Button>
            <div style={{ display: "inline-flex", border: "1px solid var(--border)", borderRadius: 8, overflow: "hidden" }}>
              <button
                type="button"
                title="Grid View"
                onClick={() => setViewMode("grid")}
                style={{ padding: "8px 10px", background: viewMode === "grid" ? "#2563EB" : "#fff", color: viewMode === "grid" ? "#fff" : "#475569", border: "none", cursor: "pointer" }}
              >
                <Grid2x2 size={15} />
              </button>
              <button
                type="button"
                title="List View"
                onClick={() => setViewMode("list")}
                style={{ padding: "8px 10px", background: viewMode === "list" ? "#2563EB" : "#fff", color: viewMode === "list" ? "#fff" : "#475569", border: "none", cursor: "pointer" }}
              >
                <List size={15} />
              </button>
            </div>
          </div>

          {/* Empty States */}
          {itemsWithProgress.length === 0 ? (
            <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
              <BookOpen size={36} color="#94A3B8" style={{ marginBottom: 8 }} />
              <h3 style={{ margin: "0 0 6px", color: "#17365D" }}>No study materials published yet</h3>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
                When your teachers publish notes, videos, or worksheets for {activeStudent.className}-{activeStudent.section}, they will appear here.
              </p>
            </div>
          ) : filteredList.length === 0 ? (
            <div style={{ ...cardStyle, textAlign: "center", padding: 42 }}>
              <Search size={30} color="#94A3B8" style={{ marginBottom: 8 }} />
              <h3 style={{ margin: "0 0 6px", color: "#17365D" }}>
                {selectedSubjectId !== "ALL" && !search && filterType === "ALL" && filterStatus === "ALL" && filterChapter === "ALL"
                  ? "No materials available for this subject"
                  : "No matching materials found"}
              </h3>
              <Button variant="secondary" onClick={resetFilters} style={{ marginTop: 10 }}>Reset Filters</Button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="sm-mat-grid">
              {filteredList.map((entry) => {
                const { item, progress, subjectName, teacherName } = entry;
                const vis = typeVisual(item.contentType);
                const st = progressBadgeStyle(progress.status);
                const pubDate = (item.publishAt || item.publishedAt || item.createdAt || "").slice(0, 10);
                return (
                  <div key={item.id} style={{ ...cardStyle, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                        <div style={{ width: 42, height: 42, borderRadius: 10, background: vis.bg, color: vis.color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <vis.Icon size={20} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 99, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                          {progress.status}
                        </span>
                      </div>
                      <h3 style={{ margin: "10px 0 4px", fontSize: 15, fontWeight: 700, color: "#0F172A" }}>
                        {item.title}
                      </h3>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        {subjectName}{item.chapterName ? ` · ${item.chapterName}` : ""}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 6, fontSize: 11.5, color: "#64748B" }}>
                        <span>{teacherName}</span>
                        {pubDate && <span>· {pubDate}</span>}
                        {item.fileMeta?.size ? <span>· {formatBytes(item.fileMeta.size)}</span> : null}
                        {item.source === "AI_GENERATED" && (
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 3, background: "#EFF6FF", color: "#1D4ED8", padding: "1px 6px", borderRadius: 99, fontWeight: 600 }}>
                            <Sparkles size={10} /> AI Study Copy
                          </span>
                        )}
                      </div>
                      {progress.videoPercent > 0 && progress.status !== "Completed" && (
                        <div style={{ marginTop: 8 }}>
                          <div style={{ height: 4, background: "#E2E8F0", borderRadius: 99, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${progress.videoPercent}%`, background: "#D97706" }} />
                          </div>
                          <div style={{ fontSize: 11, color: "#B45309", marginTop: 2 }}>{progress.videoPercent}% watched</div>
                        </div>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Button variant="primary" style={{ flex: 1 }} onClick={() => handleOpenMaterial(entry)}>
                        <Eye size={13} />
                        {progress.status === "In Progress" ? "Continue Learning" : "View Material"}
                      </Button>
                      {item.fileMeta?.fileId && item.allowDownload !== false && (
                        <Button variant="secondary" title="Download" onClick={() => handleDownload(item)}>
                          <Download size={14} />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                    <th style={{ padding: "10px 14px" }}>Material</th>
                    <th style={{ padding: "10px 14px" }}>Subject</th>
                    <th style={{ padding: "10px 14px" }}>Teacher</th>
                    <th style={{ padding: "10px 14px" }}>Published</th>
                    <th style={{ padding: "10px 14px" }}>Status</th>
                    <th style={{ padding: "10px 14px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map((entry) => {
                    const { item, progress, subjectName, teacherName } = entry;
                    const vis = typeVisual(item.contentType);
                    const st = progressBadgeStyle(progress.status);
                    const pubDate = (item.publishAt || item.publishedAt || item.createdAt || "").slice(0, 10);
                    return (
                      <tr key={item.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 14px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 8, background: vis.bg, color: vis.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <vis.Icon size={15} />
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: "#0F172A" }}>{item.title}</div>
                              <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{item.chapterName || item.contentType}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "10px 14px" }}>{subjectName}</td>
                        <td style={{ padding: "10px 14px" }}>{teacherName}</td>
                        <td style={{ padding: "10px 14px", whiteSpace: "nowrap" }}>{pubDate || "—"}</td>
                        <td style={{ padding: "10px 14px" }}>
                          <span style={{ fontSize: 11.5, fontWeight: 600, padding: "3px 8px", borderRadius: 99, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                            {progress.status}
                          </span>
                        </td>
                        <td style={{ padding: "10px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <Button variant="primary" onClick={() => handleOpenMaterial(entry)}>
                              {progress.status === "In Progress" ? "Continue" : "View"}
                            </Button>
                            {item.fileMeta?.fileId && item.allowDownload !== false && (
                              <Button variant="secondary" onClick={() => handleDownload(item)}>
                                <Download size={13} />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const cardStyle = {
  background: "#fff",
  border: "1px solid var(--border)",
  borderRadius: 12,
  padding: 16,
};

const labelStyle = {
  display: "block",
  fontSize: 11.5,
  fontWeight: 600,
  color: "var(--muted)",
  marginBottom: 4,
};
