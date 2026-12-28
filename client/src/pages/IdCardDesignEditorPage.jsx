import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Image as ImageIcon,
  Italic,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Trash2,
  Type,
  Underline,
  Undo2,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  Circle,
  Square,
  PenLine,
  Stamp,
} from "lucide-react";
import { Button, Input, Select, ToastNotification } from "../components/ui/index.js";
import {
  DYNAMIC_FIELD_OPTIONS,
  ELEMENT_GROUPS,
  FONT_FAMILIES,
  createDefaultSideDesign,
  getDefaultActiveFormat,
  makeNewElementFromPalette,
  saveIdCardFormatDesign,
  useIdCardFormats,
} from "../data/idCardFormatStore.js";
import { getEnrolledStudents, subscribeStudentStore } from "../data/studentDirectoryStore.js";
import { IdCardCanvasFace } from "../components/idcard/IdCardRenderer.jsx";

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function paletteIcon(item) {
  if (item.type === "bgUpload" || item.type === "imageUpload" || item.type === "image") {
    if (item.key === "custom.signature") return <PenLine size={14} />;
    if (item.key === "custom.stamp") return <Stamp size={14} />;
    return <ImageIcon size={14} />;
  }
  if (item.type === "shape") {
    return item.shape === "circle" ? <Circle size={14} /> : <Square size={14} />;
  }
  if (item.type === "line") return <Minus size={14} />;
  return <Type size={14} />;
}

export default function IdCardDesignEditorPage({ activeSchool, activeBranch, activeYear }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const formats = useIdCardFormats();

  const [studentTick, setStudentTick] = useState(0);
  useEffect(() => subscribeStudentStore(() => setStudentTick((t) => t + 1)), []);
  const students = useMemo(
    () => getEnrolledStudents().filter((s) => s.status === "Active"),
    [studentTick]
  );

  const requestedFormatId = searchParams.get("formatId") || "";
  const [formatId, setFormatId] = useState(() => {
    if (requestedFormatId) return requestedFormatId;
    return getDefaultActiveFormat()?.id || formats[0]?.id || "";
  });

  const activeFormat = useMemo(
    () => formats.find((f) => f.id === formatId) || getDefaultActiveFormat() || formats[0] || null,
    [formats, formatId]
  );

  // Ensure URL stays synced when default loads
  useEffect(() => {
    if (activeFormat && activeFormat.id !== formatId) {
      setFormatId(activeFormat.id);
    }
  }, [activeFormat, formatId]);

  const [side, setSide] = useState("front"); // front | back
  const [draft, setDraft] = useState(() => ({
    frontDesign: clone(activeFormat?.frontDesign || createDefaultSideDesign()),
    backDesign: clone(activeFormat?.backDesign || createDefaultSideDesign()),
  }));
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [zoom, setZoom] = useState(1.25); // 1.0 = 5 px/mm -> crisp editor view
  const [guides, setGuides] = useState([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSide, setPreviewSide] = useState("front");
  const [previewStudentId, setPreviewStudentId] = useState(() => students[0]?.id || "");
  const [toast, setToast] = useState("");

  const workspaceRef = useRef(null);
  const bgUploadRef = useRef(null);
  const imgUploadRef = useRef(null);
  const replaceImgRef = useRef(null);
  const pendingImageDropRef = useRef(null);

  const lastLoadedKeyRef = useRef("");

  // Load draft whenever activeFormat changes
  useEffect(() => {
    if (!activeFormat) return;
    const key = `${activeFormat.id}:${activeFormat.updatedAt}`;
    if (lastLoadedKeyRef.current === key && dirty) return;
    lastLoadedKeyRef.current = key;
    setDraft({
      frontDesign: clone(activeFormat.frontDesign || createDefaultSideDesign()),
      backDesign: clone(activeFormat.backDesign || createDefaultSideDesign()),
    });
    setHistory([]);
    setFuture([]);
    setDirty(false);
    setSelectedId(null);
    if (activeFormat.sides === "SINGLE") setSide("front");
  }, [activeFormat?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    function handleBeforeUnload(e) {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  const schoolCtx = useMemo(
    () => ({
      schoolName: activeSchool?.name || "Greenwood Public School",
      schoolLogoUrl: activeSchool?.logoUrl || activeSchool?.logoPath || "/PS-LOGO-07-09-2020.webp",
      branchName: activeBranch?.name || "Main Campus",
      yearName: activeYear?.name || "2026-2027",
      schoolAddress: "14, Paud Road, Kothrud, Pune - 411038",
      schoolContact: "+91 20 2543 8800",
    }),
    [activeSchool, activeBranch, activeYear]
  );

  const cardW = Number(activeFormat?.widthMm) || 85.6;
  const cardH = Number(activeFormat?.heightMm) || 54;
  const isDouble = activeFormat?.sides === "DOUBLE";
  const sideKey = side === "back" && isDouble ? "backDesign" : "frontDesign";
  const currentDesign = draft[sideKey] || createDefaultSideDesign();
  const selectedEl = useMemo(
    () => (currentDesign.elements || []).find((el) => el.id === selectedId) || null,
    [currentDesign.elements, selectedId]
  );

  // Base scale: 5px/mm gives ~428px wide horizontal card at 100%
  const scalePxPerMm = 5 * zoom;

  const commitDraft = useCallback((updater, pushUndo = true) => {
    setDraft((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (pushUndo) {
        setHistory((h) => [...h.slice(-39), clone(prev)]);
        setFuture([]);
      }
      return next;
    });
    setDirty(true);
  }, []);

  const updateCurrentDesign = useCallback(
    (designUpdater, pushUndo = true) => {
      commitDraft((prev) => ({
        ...prev,
        [sideKey]: typeof designUpdater === "function" ? designUpdater(prev[sideKey]) : designUpdater,
      }), pushUndo);
    },
    [commitDraft, sideKey]
  );

  const updateElement = useCallback(
    (elId, patch, pushUndo = true) => {
      updateCurrentDesign(
        (d) => ({
          ...d,
          elements: (d.elements || []).map((el) => (el.id === elId ? { ...el, ...patch } : el)),
        }),
        pushUndo
      );
    },
    [updateCurrentDesign]
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setFuture((f) => [clone(draft), ...f.slice(0, 39)]);
      setDraft(prev);
      setDirty(true);
      return h.slice(0, -1);
    });
  }, [draft]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (!f.length) return f;
      const next = f[0];
      setHistory((h) => [...h.slice(-39), clone(draft)]);
      setDraft(next);
      setDirty(true);
      return f.slice(1);
    });
  }, [draft]);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedId) return;
    updateCurrentDesign((d) => ({
      ...d,
      elements: (d.elements || []).filter((el) => el.id !== selectedId),
    }));
    setSelectedId(null);
  }, [selectedId, updateCurrentDesign]);

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedEl) return;
    const maxZ = Math.max(0, ...(currentDesign.elements || []).map((e) => e.zIndex || 0));
    const copy = {
      ...clone(selectedEl),
      id: `el-${Math.random().toString(36).slice(2, 9)}`,
      x: clamp(round1((selectedEl.x || 0) + 3), 0, Math.max(0, cardW - selectedEl.w)),
      y: clamp(round1((selectedEl.y || 0) + 3), 0, Math.max(0, cardH - selectedEl.h)),
      locked: false,
      zIndex: maxZ + 1,
    };
    updateCurrentDesign((d) => ({ ...d, elements: [...(d.elements || []), copy] }));
    setSelectedId(copy.id);
  }, [selectedEl, currentDesign.elements, cardW, cardH, updateCurrentDesign]);

  const handleLayerMove = useCallback(
    (direction) => {
      if (!selectedEl) return;
      const sorted = [...(currentDesign.elements || [])].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
      const idx = sorted.findIndex((e) => e.id === selectedEl.id);
      if (idx === -1) return;
      const targetIdx = direction === "up" ? Math.min(sorted.length - 1, idx + 1) : Math.max(0, idx - 1);
      if (targetIdx === idx) return;
      const reordered = [...sorted];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(targetIdx, 0, moved);
      const zMap = Object.fromEntries(reordered.map((e, i) => [e.id, i + 1]));
      updateCurrentDesign((d) => ({
        ...d,
        elements: (d.elements || []).map((el) => ({ ...el, zIndex: zMap[el.id] ?? el.zIndex })),
      }));
    },
    [selectedEl, currentDesign.elements, updateCurrentDesign]
  );

  // Keyboard shortcuts (Arrow nudge, Delete/Backspace, Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    function onKeyDown(e) {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (!selectedEl || selectedEl.locked) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        handleDeleteSelected();
        return;
      }

      const step = e.shiftKey ? 2 : 0.5;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        updateElement(selectedEl.id, { x: clamp(round1((selectedEl.x || 0) - step), 0, Math.max(0, cardW - selectedEl.w)) });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        updateElement(selectedEl.id, { x: clamp(round1((selectedEl.x || 0) + step), 0, Math.max(0, cardW - selectedEl.w)) });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        updateElement(selectedEl.id, { y: clamp(round1((selectedEl.y || 0) - step), 0, Math.max(0, cardH - selectedEl.h)) });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        updateElement(selectedEl.id, { y: clamp(round1((selectedEl.y || 0) + step), 0, Math.max(0, cardH - selectedEl.h)) });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEl, handleUndo, handleRedo, handleDeleteSelected, updateElement, cardW, cardH]);

  // Pointer drag / resize / rotate handlers
  function startDrag(e, el) {
    if (el.locked) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = el.x || 0;
    const origY = el.y || 0;
    const snapshot = clone(draft);
    let moved = false;

    function onMove(ev) {
      moved = true;
      const dxMm = (ev.clientX - startX) / scalePxPerMm;
      const dyMm = (ev.clientY - startY) / scalePxPerMm;
      let nx = clamp(origX + dxMm, 0, Math.max(0, cardW - el.w));
      let ny = clamp(origY + dyMm, 0, Math.max(0, cardH - el.h));

      // Snap alignment guides (center X/Y and card edges)
      const nextGuides = [];
      const snapTol = 0.9;
      if (Math.abs(nx + el.w / 2 - cardW / 2) < snapTol) {
        nx = cardW / 2 - el.w / 2;
        nextGuides.push({ axis: "x", pos: cardW / 2 });
      } else if (Math.abs(nx - 3) < snapTol) {
        nx = 3;
        nextGuides.push({ axis: "x", pos: 3 });
      } else if (Math.abs(nx + el.w - (cardW - 3)) < snapTol) {
        nx = cardW - 3 - el.w;
        nextGuides.push({ axis: "x", pos: cardW - 3 });
      }

      if (Math.abs(ny + el.h / 2 - cardH / 2) < snapTol) {
        ny = cardH / 2 - el.h / 2;
        nextGuides.push({ axis: "y", pos: cardH / 2 });
      } else if (Math.abs(ny - 3) < snapTol) {
        ny = 3;
        nextGuides.push({ axis: "y", pos: 3 });
      } else if (Math.abs(ny + el.h - (cardH - 3)) < snapTol) {
        ny = cardH - 3 - el.h;
        nextGuides.push({ axis: "y", pos: cardH - 3 });
      }

      setGuides(nextGuides);
      updateElement(el.id, { x: round1(nx), y: round1(ny) }, false);
    }

    function onUp() {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      setGuides([]);
      if (moved) {
        setHistory((h) => [...h.slice(-39), snapshot]);
        setFuture([]);
      }
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function startResize(e, el, handle) {
    if (el.locked) return;
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { x: el.x || 0, y: el.y || 0, w: el.w || 10, h: el.h || 5 };
    const ratio = orig.w / Math.max(0.5, orig.h);
    const snapshot = clone(draft);
    let moved = false;

    function onMove(ev) {
      moved = true;
      const dx = (ev.clientX - startX) / scalePxPerMm;
      const dy = (ev.clientY - startY) / scalePxPerMm;
      let { x, y, w, h } = orig;

      if (handle.includes("e")) w = Math.max(2, orig.w + dx);
      if (handle.includes("s")) h = Math.max(1.5, orig.h + dy);
      if (handle.includes("w")) {
        const nw = Math.max(2, orig.w - dx);
        x = orig.x + (orig.w - nw);
        w = nw;
      }
      if (handle.includes("n")) {
        const nh = Math.max(1.5, orig.h - dy);
        y = orig.y + (orig.h - nh);
        h = nh;
      }

      if (el.lockAspect && (handle.length === 2)) {
        if (Math.abs(dx) >= Math.abs(dy)) h = Math.max(1.5, w / ratio);
        else w = Math.max(2, h * ratio);
      }

      // Keep inside card bounds
      x = clamp(x, 0, cardW - 2);
      y = clamp(y, 0, cardH - 1.5);
      w = clamp(w, 2, cardW - x);
      h = clamp(h, 1.5, cardH - y);

      updateElement(el.id, { x: round1(x), y: round1(y), w: round1(w), h: round1(h) }, false);
    }

    function onUp() {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (moved) {
        setHistory((h) => [...h.slice(-39), snapshot]);
        setFuture([]);
      }
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function startRotate(e, el) {
    if (el.locked) return;
    const rect = e.currentTarget.parentElement.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const snapshot = clone(draft);
    let moved = false;

    function onMove(ev) {
      moved = true;
      const angle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90;
      const snapped = Math.abs(angle % 45) < 3 ? Math.round(angle / 45) * 45 : Math.round(angle);
      updateElement(el.id, { rotation: ((snapped % 360) + 360) % 360 }, false);
    }

    function onUp() {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      if (moved) {
        setHistory((h) => [...h.slice(-39), snapshot]);
        setFuture([]);
      }
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  function addPaletteItem(item, dropCoords = null) {
    if (item.type === "bgUpload") {
      bgUploadRef.current?.click();
      return;
    }
    if (item.type === "imageUpload") {
      pendingImageDropRef.current = dropCoords;
      imgUploadRef.current?.click();
      return;
    }
    const newEl = makeNewElementFromPalette(item, cardW, cardH, (currentDesign.elements || []).length);
    if (dropCoords) {
      newEl.x = clamp(round1(dropCoords.x - newEl.w / 2), 0, Math.max(0, cardW - newEl.w));
      newEl.y = clamp(round1(dropCoords.y - newEl.h / 2), 0, Math.max(0, cardH - newEl.h));
    }
    updateCurrentDesign((d) => ({ ...d, elements: [...(d.elements || []), newEl] }));
    setSelectedId(newEl.id);
  }

  async function handleBgUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      updateCurrentDesign((d) => ({ ...d, backgroundImage: dataUrl, backgroundFit: d.backgroundFit || "cover" }));
      setToast("Background image applied.");
    } catch (err) {
      setToast(err.message);
    }
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const drop = pendingImageDropRef.current;
      pendingImageDropRef.current = null;
      const newEl = makeNewElementFromPalette(
        { key: "custom.image", label: file.name || "Uploaded Image", type: "image", src: dataUrl, w: 20, h: 16, objectFit: "contain" },
        cardW,
        cardH,
        (currentDesign.elements || []).length
      );
      if (drop) {
        newEl.x = clamp(round1(drop.x - newEl.w / 2), 0, Math.max(0, cardW - newEl.w));
        newEl.y = clamp(round1(drop.y - newEl.h / 2), 0, Math.max(0, cardH - newEl.h));
      }
      updateCurrentDesign((d) => ({ ...d, elements: [...(d.elements || []), newEl] }));
      setSelectedId(newEl.id);
      setToast("Image added to card.");
    } catch (err) {
      setToast(err.message);
    }
  }

  async function handleReplaceSelectedImage(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !selectedEl) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      updateElement(selectedEl.id, { src: dataUrl });
      setToast("Image updated.");
    } catch (err) {
      setToast(err.message);
    }
  }

  function handleFormatChange(nextId) {
    if (nextId === formatId) return;
    if (dirty && !window.confirm("You have unsaved design changes. Switch format and discard them?")) {
      return;
    }
    setFormatId(nextId);
    setSearchParams({ formatId: nextId });
  }

  function handleSave() {
    if (!activeFormat) return;
    saveIdCardFormatDesign(activeFormat.id, draft);
    lastLoadedKeyRef.current = `${activeFormat.id}:${new Date().toISOString()}`;
    setDirty(false);
    setToast(`Saved design for "${activeFormat.name}".`);
  }

  function handleReset() {
    if (!activeFormat) return;
    if (!window.confirm("Reset canvas to the last saved design?")) return;
    setDraft({
      frontDesign: clone(activeFormat.frontDesign || createDefaultSideDesign()),
      backDesign: clone(activeFormat.backDesign || createDefaultSideDesign()),
    });
    setHistory([]);
    setFuture([]);
    setDirty(false);
    setSelectedId(null);
    setToast("Reverted to last saved design.");
  }

  function handleFitScreen() {
    if (!workspaceRef.current) return;
    const rect = workspaceRef.current.getBoundingClientRect();
    const availW = Math.max(240, rect.width - 90);
    const availH = Math.max(200, rect.height - 90);
    const fitZoom = Math.min(availW / (cardW * 5), availH / (cardH * 5), 2.2);
    setZoom(Math.max(0.5, round1(fitZoom)));
  }

  function handleCanvasDrop(e) {
    e.preventDefault();
    const raw = e.dataTransfer.getData("application/x-ps-element");
    if (!raw) return;
    try {
      const item = JSON.parse(raw);
      const rect = e.currentTarget.getBoundingClientRect();
      const xMm = (e.clientX - rect.left) / scalePxPerMm;
      const yMm = (e.clientY - rect.top) / scalePxPerMm;
      addPaletteItem(item, { x: xMm, y: yMm });
    } catch {
      // ignore invalid drop
    }
  }

  const previewIdx = Math.max(0, students.findIndex((s) => s.id === previewStudentId));
  const previewStudent = students[previewIdx] || students[0] || null;

  if (!activeFormat) {
    return (
      <div className="ps-card" style={{ padding: 32, textAlign: "center" }}>
        <p>No ID card formats found. Create one first in ID Format.</p>
        <Button onClick={() => navigate("/workspace/students/id-cards/formats")}>Go to ID Format</Button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: "calc(100vh - 110px)" }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />
      <input ref={bgUploadRef} type="file" accept="image/*" hidden onChange={handleBgUpload} />
      <input ref={imgUploadRef} type="file" accept="image/*" hidden onChange={handleImageUpload} />
      <input ref={replaceImgRef} type="file" accept="image/*" hidden onChange={handleReplaceSelectedImage} />

      {/* Editor Header */}
      <div
        className="ps-card"
        style={{
          padding: "10px 14px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: "var(--heading)" }}>Design Editor</h1>
          <div style={{ minWidth: 210 }}>
            <Select aria-label="Select ID Format" value={activeFormat.id} onChange={(e) => handleFormatChange(e.target.value)}>
              {formats.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.widthMm}×{f.heightMm} mm){f.isDefault ? " ★" : ""}
                </option>
              ))}
            </Select>
          </div>
          {dirty && (
            <span style={{ fontSize: 12, fontWeight: 600, color: "#D97706", background: "#FEF3C7", padding: "3px 8px", borderRadius: 999 }}>
              Unsaved changes
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <Button size="sm" variant="secondary" icon={<Undo2 size={14} />} disabled={history.length === 0} onClick={handleUndo}>
            Undo
          </Button>
          <Button size="sm" variant="secondary" icon={<Redo2 size={14} />} disabled={future.length === 0} onClick={handleRedo}>
            Redo
          </Button>
          <Button size="sm" variant="secondary" icon={<RotateCcw size={14} />} disabled={!dirty} onClick={handleReset}>
            Reset
          </Button>
          <Button size="sm" variant="secondary" icon={<Eye size={14} />} onClick={() => { setPreviewSide(side); setPreviewOpen(true); }}>
            Preview
          </Button>
          <Button size="sm" variant="primary" icon={<Save size={14} />} onClick={handleSave}>
            Save Design
          </Button>
        </div>
      </div>

      {/* 3-Panel Designer Layout (20% / 55% / 25%) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(195px, 20%) minmax(340px, 55%) minmax(235px, 25%)",
          gap: 12,
          flex: 1,
          alignItems: "stretch",
        }}
      >
        {/* LEFT PANEL — Elements */}
        <aside
          className="ps-card"
          style={{
            padding: 12,
            overflowY: "auto",
            maxHeight: "calc(100vh - 190px)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            Elements
          </div>
          {ELEMENT_GROUPS.map((group) => (
            <div key={group.id} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {group.label}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {group.items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    draggable={item.type !== "bgUpload"}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("application/x-ps-element", JSON.stringify(item));
                    }}
                    onClick={() => addPaletteItem(item)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "7px 9px",
                      borderRadius: 7,
                      border: "1px solid var(--border)",
                      background: "#FFFFFF",
                      color: "var(--text-primary)",
                      fontSize: 12.5,
                      fontWeight: 500,
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "border-color 0.12s, background 0.12s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = "var(--primary)";
                      e.currentTarget.style.background = "var(--primary-soft)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = "var(--border)";
                      e.currentTarget.style.background = "#FFFFFF";
                    }}
                  >
                    <span style={{ color: "var(--primary)", display: "inline-flex", flexShrink: 0 }}>
                      {paletteIcon(item)}
                    </span>
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </aside>

        {/* CENTRE PANEL — Interactive Card Canvas */}
        <main
          className="ps-card"
          style={{
            padding: 0,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            minHeight: 500,
          }}
        >
          {/* Canvas Top Bar: Front/Back + Selected Quick Actions */}
          <div
            style={{
              padding: "8px 12px",
              borderBottom: "1px solid var(--border)",
              background: "#F8FAFC",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#E2E8F0", padding: 3, borderRadius: 8 }}>
              <button
                type="button"
                onClick={() => { setSide("front"); setSelectedId(null); }}
                style={{
                  border: 0,
                  borderRadius: 6,
                  padding: "4px 12px",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  background: side === "front" ? "#FFFFFF" : "transparent",
                  color: side === "front" ? "var(--heading)" : "var(--text-secondary)",
                  boxShadow: side === "front" ? "0 1px 3px rgba(15,23,42,0.1)" : "none",
                }}
              >
                Front
              </button>
              {isDouble && (
                <button
                  type="button"
                  onClick={() => { setSide("back"); setSelectedId(null); }}
                  style={{
                    border: 0,
                    borderRadius: 6,
                    padding: "4px 12px",
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    background: side === "back" ? "#FFFFFF" : "transparent",
                    color: side === "back" ? "var(--heading)" : "var(--text-secondary)",
                    boxShadow: side === "back" ? "0 1px 3px rgba(15,23,42,0.1)" : "none",
                  }}
                >
                  Back
                </button>
              )}
            </div>

            {selectedEl ? (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Button size="sm" variant="ghost" title="Duplicate" icon={<Copy size={14} />} onClick={handleDuplicateSelected} />
                <Button size="sm" variant="ghost" title="Bring Forward" icon={<ArrowUp size={14} />} onClick={() => handleLayerMove("up")} />
                <Button size="sm" variant="ghost" title="Send Backward" icon={<ArrowDown size={14} />} onClick={() => handleLayerMove("down")} />
                <Button
                  size="sm"
                  variant="ghost"
                  title={selectedEl.locked ? "Unlock" : "Lock"}
                  icon={selectedEl.locked ? <Lock size={14} color="#D97706" /> : <Unlock size={14} />}
                  onClick={() => updateElement(selectedEl.id, { locked: !selectedEl.locked })}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  title="Delete"
                  disabled={selectedEl.locked}
                  icon={<Trash2 size={14} color="#DC2626" />}
                  onClick={handleDeleteSelected}
                />
              </div>
            ) : (
              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                Click or drag an element onto the card
              </span>
            )}
          </div>

          {/* Dotted Workspace Area */}
          <div
            ref={workspaceRef}
            onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedId(null); }}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "auto",
              padding: 40,
              backgroundColor: "#F1F5F9",
              backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <IdCardCanvasFace
              format={activeFormat}
              side={side}
              design={currentDesign}
              schoolCtx={schoolCtx}
              scalePxPerMm={scalePxPerMm}
              interactive
              selectedId={selectedId}
              guides={guides}
              onClickCanvas={() => setSelectedId(null)}
              onSelectElement={setSelectedId}
              onPointerDownElement={startDrag}
              onPointerDownResize={startResize}
              onPointerDownRotate={startRotate}
              onDragOverCanvas={(e) => e.preventDefault()}
              onDropCanvas={handleCanvasDrop}
            />
          </div>

          {/* Canvas Footer: Dimensions + Zoom Controls */}
          <div
            style={{
              padding: "8px 14px",
              borderTop: "1px solid var(--border)",
              background: "#FFFFFF",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              fontSize: 12.5,
              color: "var(--text-secondary)",
            }}
          >
            <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600, color: "var(--heading)" }}>
              {cardW} × {cardH} mm · {activeFormat.orientation === "VERTICAL" ? "Vertical" : "Horizontal"} · {side === "back" && isDouble ? "Back Side" : "Front Side"}
            </span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Button size="sm" variant="ghost" icon={<ZoomOut size={14} />} onClick={() => setZoom((z) => Math.max(0.5, round1(z - 0.15)))} />
              <span style={{ minWidth: 42, textAlign: "center", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {Math.round(zoom * 100)}%
              </span>
              <Button size="sm" variant="ghost" icon={<ZoomIn size={14} />} onClick={() => setZoom((z) => Math.min(2.5, round1(z + 0.15)))} />
              <Button size="sm" variant="secondary" icon={<Maximize2 size={13} />} onClick={handleFitScreen}>
                Fit
              </Button>
            </div>
          </div>
        </main>

        {/* RIGHT PANEL — Dynamic Properties */}
        <aside
          className="ps-card"
          style={{
            padding: 12,
            overflowY: "auto",
            maxHeight: "calc(100vh - 190px)",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
            {selectedEl ? `Properties · ${selectedEl.label}` : "Card Background"}
          </div>

          {!selectedEl ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--heading)" }}>Solid Background Colour ({side === "back" && isDouble ? "Back" : "Front"})</span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    type="color"
                    value={currentDesign.backgroundColor || "#FFFFFF"}
                    onChange={(e) => updateCurrentDesign((d) => ({ ...d, backgroundColor: e.target.value }))}
                    style={{ width: 38, height: 32, border: "1px solid var(--border)", borderRadius: 6, padding: 2, cursor: "pointer" }}
                  />
                  <Input
                    value={currentDesign.backgroundColor || "#FFFFFF"}
                    onChange={(e) => updateCurrentDesign((d) => ({ ...d, backgroundColor: e.target.value }))}
                  />
                </div>
              </label>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: "var(--heading)" }}>Background Image</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <Button size="sm" variant="secondary" icon={<Upload size={13} />} onClick={() => bgUploadRef.current?.click()}>
                    {currentDesign.backgroundImage ? "Replace" : "Upload Image"}
                  </Button>
                  {currentDesign.backgroundImage && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={13} color="#DC2626" />}
                      onClick={() => updateCurrentDesign((d) => ({ ...d, backgroundImage: "" }))}
                    >
                      Remove
                    </Button>
                  )}
                </div>
                {currentDesign.backgroundImage && (
                  <label style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Image Fit</span>
                    <Select
                      value={currentDesign.backgroundFit || "cover"}
                      onChange={(e) => updateCurrentDesign((d) => ({ ...d, backgroundFit: e.target.value }))}
                    >
                      <option value="cover">Cover</option>
                      <option value="contain">Contain</option>
                      <option value="fill">Stretch to Fill</option>
                    </Select>
                  </label>
                )}
              </div>

              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>
                  Layers ({(currentDesign.elements || []).length})
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: 3, maxHeight: 230, overflowY: "auto" }}>
                  {[...(currentDesign.elements || [])]
                    .sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0))
                    .map((el) => (
                      <button
                        key={el.id}
                        type="button"
                        onClick={() => setSelectedId(el.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "5px 8px",
                          borderRadius: 6,
                          border: "1px solid var(--border)",
                          background: "#FFFFFF",
                          fontSize: 12,
                          color: "var(--text-primary)",
                          cursor: "pointer",
                        }}
                      >
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{el.label}</span>
                        {el.locked && <Lock size={12} color="#D97706" />}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {/* TEXT PROPERTIES */}
              {selectedEl.type === "text" && (
                <>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Field Mapping</span>
                    <Select
                      value={selectedEl.fieldKey || "custom.text"}
                      onChange={(e) => {
                        const opt = DYNAMIC_FIELD_OPTIONS.find((o) => o.value === e.target.value);
                        updateElement(selectedEl.id, { fieldKey: e.target.value, label: opt?.label || selectedEl.label });
                      }}
                    >
                      {DYNAMIC_FIELD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </Select>
                  </label>

                  {selectedEl.fieldKey === "custom.text" ? (
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Custom Text</span>
                      <Input value={selectedEl.text || ""} onChange={(e) => updateElement(selectedEl.id, { text: e.target.value })} />
                    </label>
                  ) : (
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Label Prefix (optional)</span>
                      <Input value={selectedEl.prefix || ""} placeholder="e.g. Adm No: " onChange={(e) => updateElement(selectedEl.id, { prefix: e.target.value })} />
                    </label>
                  )}

                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Font Family</span>
                    <Select value={selectedEl.fontFamily || FONT_FAMILIES[0]} onChange={(e) => updateElement(selectedEl.id, { fontFamily: e.target.value })}>
                      {FONT_FAMILIES.map((ff) => (
                        <option key={ff} value={ff}>{ff.split(",")[0].replace(/'/g, "")}</option>
                      ))}
                    </Select>
                  </label>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Size (pt)</span>
                      <Input
                        type="number"
                        step="0.5"
                        min="4"
                        max="36"
                        value={selectedEl.fontSize ?? 7.5}
                        onChange={(e) => updateElement(selectedEl.id, { fontSize: Number(e.target.value) || 7.5 })}
                      />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Letter Spacing</span>
                      <Input
                        type="number"
                        step="0.1"
                        value={selectedEl.letterSpacing ?? 0}
                        onChange={(e) => updateElement(selectedEl.id, { letterSpacing: Number(e.target.value) || 0 })}
                      />
                    </label>
                  </div>

                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                    <Button
                      size="sm"
                      variant={selectedEl.fontWeight >= 700 ? "primary" : "secondary"}
                      icon={<Bold size={13} />}
                      onClick={() => updateElement(selectedEl.id, { fontWeight: selectedEl.fontWeight >= 700 ? 400 : 700 })}
                    />
                    <Button
                      size="sm"
                      variant={selectedEl.fontStyle === "italic" ? "primary" : "secondary"}
                      icon={<Italic size={13} />}
                      onClick={() => updateElement(selectedEl.id, { fontStyle: selectedEl.fontStyle === "italic" ? "normal" : "italic" })}
                    />
                    <Button
                      size="sm"
                      variant={selectedEl.textDecoration === "underline" ? "primary" : "secondary"}
                      icon={<Underline size={13} />}
                      onClick={() => updateElement(selectedEl.id, { textDecoration: selectedEl.textDecoration === "underline" ? "none" : "underline" })}
                    />
                    <div style={{ width: 1, background: "var(--border)", margin: "0 2px" }} />
                    <Button size="sm" variant={selectedEl.textAlign === "left" ? "primary" : "secondary"} icon={<AlignLeft size={13} />} onClick={() => updateElement(selectedEl.id, { textAlign: "left" })} />
                    <Button size="sm" variant={selectedEl.textAlign === "center" ? "primary" : "secondary"} icon={<AlignCenter size={13} />} onClick={() => updateElement(selectedEl.id, { textAlign: "center" })} />
                    <Button size="sm" variant={selectedEl.textAlign === "right" ? "primary" : "secondary"} icon={<AlignRight size={13} />} onClick={() => updateElement(selectedEl.id, { textAlign: "right" })} />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Text Colour</span>
                      <input type="color" value={selectedEl.color || "#1E293B"} onChange={(e) => updateElement(selectedEl.id, { color: e.target.value })} style={{ width: "100%", height: 32, border: "1px solid var(--border)", borderRadius: 6, padding: 2 }} />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Background</span>
                      <input
                        type="color"
                        value={selectedEl.backgroundColor && selectedEl.backgroundColor !== "transparent" ? selectedEl.backgroundColor : "#FFFFFF"}
                        onChange={(e) => updateElement(selectedEl.id, { backgroundColor: e.target.value })}
                        style={{ width: "100%", height: 32, border: "1px solid var(--border)", borderRadius: 6, padding: 2 }}
                      />
                    </label>
                  </div>
                </>
              )}

              {/* IMAGE PROPERTIES */}
              {selectedEl.type === "image" && (
                <>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <Button size="sm" variant="secondary" icon={<Upload size={13} />} onClick={() => replaceImgRef.current?.click()}>
                      Replace Image
                    </Button>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedEl.lockAspect)}
                        onChange={(e) => updateElement(selectedEl.id, { lockAspect: e.target.checked })}
                      />
                      Lock Ratio
                    </label>
                  </div>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Image Fit</span>
                    <Select value={selectedEl.objectFit || "cover"} onChange={(e) => updateElement(selectedEl.id, { objectFit: e.target.value })}>
                      <option value="cover">Cover</option>
                      <option value="contain">Contain</option>
                      <option value="fill">Fill</option>
                    </Select>
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Border Colour</span>
                      <input type="color" value={selectedEl.borderColor && selectedEl.borderColor !== "transparent" ? selectedEl.borderColor : "#2563EB"} onChange={(e) => updateElement(selectedEl.id, { borderColor: e.target.value })} style={{ width: "100%", height: 30, border: "1px solid var(--border)", borderRadius: 6 }} />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Border (mm)</span>
                      <Input type="number" step="0.1" min="0" max="5" value={selectedEl.borderWidth ?? 0} onChange={(e) => updateElement(selectedEl.id, { borderWidth: Math.max(0, Number(e.target.value) || 0) })} />
                    </label>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Radius (mm)</span>
                      <Input type="number" step="0.5" min="0" max="50" value={selectedEl.borderRadius ?? 0} onChange={(e) => updateElement(selectedEl.id, { borderRadius: Math.max(0, Number(e.target.value) || 0) })} />
                    </label>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Opacity</span>
                      <Input type="number" step="0.1" min="0.1" max="1" value={selectedEl.opacity ?? 1} onChange={(e) => updateElement(selectedEl.id, { opacity: clamp(Number(e.target.value) || 1, 0.1, 1) })} />
                    </label>
                  </div>
                </>
              )}

              {/* SHAPE / LINE PROPERTIES */}
              {(selectedEl.type === "shape" || selectedEl.type === "line") && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {selectedEl.type === "shape" && (
                      <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Fill Colour</span>
                        <input type="color" value={selectedEl.fillColor || "#DBEAFE"} onChange={(e) => updateElement(selectedEl.id, { fillColor: e.target.value })} style={{ width: "100%", height: 30, border: "1px solid var(--border)", borderRadius: 6 }} />
                      </label>
                    )}
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Border / Line Colour</span>
                      <input type="color" value={selectedEl.borderColor && selectedEl.borderColor !== "transparent" ? selectedEl.borderColor : "#2563EB"} onChange={(e) => updateElement(selectedEl.id, { borderColor: e.target.value })} style={{ width: "100%", height: 30, border: "1px solid var(--border)", borderRadius: 6 }} />
                    </label>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Thickness (mm)</span>
                      <Input type="number" step="0.1" min="0" max="6" value={selectedEl.borderWidth ?? 0.35} onChange={(e) => updateElement(selectedEl.id, { borderWidth: Math.max(0, Number(e.target.value) || 0) })} />
                    </label>
                    {selectedEl.type === "shape" && selectedEl.shape !== "circle" && (
                      <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Radius (mm)</span>
                        <Input type="number" step="0.5" min="0" max="30" value={selectedEl.borderRadius ?? 0} onChange={(e) => updateElement(selectedEl.id, { borderRadius: Math.max(0, Number(e.target.value) || 0) })} />
                      </label>
                    )}
                  </div>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-secondary)" }}>Opacity ({Math.round((selectedEl.opacity ?? 1) * 100)}%)</span>
                    <input type="range" min="0.1" max="1" step="0.05" value={selectedEl.opacity ?? 1} onChange={(e) => updateElement(selectedEl.id, { opacity: Number(e.target.value) })} />
                  </label>
                </>
              )}

              {/* POSITION & SIZE (mm) */}
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Position & Size (mm)</span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>X (mm)</span>
                    <Input type="number" step="0.5" value={selectedEl.x ?? 0} onChange={(e) => updateElement(selectedEl.id, { x: clamp(Number(e.target.value) || 0, 0, Math.max(0, cardW - selectedEl.w)) })} />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Y (mm)</span>
                    <Input type="number" step="0.5" value={selectedEl.y ?? 0} onChange={(e) => updateElement(selectedEl.id, { y: clamp(Number(e.target.value) || 0, 0, Math.max(0, cardH - selectedEl.h)) })} />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Width (mm)</span>
                    <Input type="number" step="0.5" min="2" value={selectedEl.w ?? 10} onChange={(e) => updateElement(selectedEl.id, { w: clamp(Number(e.target.value) || 2, 2, cardW - (selectedEl.x || 0)) })} />
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Height (mm)</span>
                    <Input type="number" step="0.5" min="1.5" value={selectedEl.h ?? 5} onChange={(e) => updateElement(selectedEl.id, { h: clamp(Number(e.target.value) || 1.5, 1.5, cardH - (selectedEl.y || 0)) })} />
                  </label>
                </div>
                <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                  <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Rotation (deg)</span>
                  <Input type="number" step="1" min="0" max="359" value={selectedEl.rotation ?? 0} onChange={(e) => updateElement(selectedEl.id, { rotation: ((Number(e.target.value) || 0) % 360 + 360) % 360 })} />
                </label>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setPreviewOpen(false); }}
        >
          <div className="ps-modal" style={{ maxWidth: 600, width: "94vw", display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>Live Student Preview</h2>
                <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "var(--text-secondary)" }}>
                  {activeFormat.name} · {cardW} × {cardH} mm
                </p>
              </div>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setPreviewOpen(false)} />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ minWidth: 230, flex: 1 }}>
                <Select
                  aria-label="Preview student"
                  value={previewStudent?.id || ""}
                  onChange={(e) => setPreviewStudentId(e.target.value)}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.admissionNo} · {s.className}{s.section ? `-${s.section}` : ""})
                    </option>
                  ))}
                </Select>
              </div>
              {isDouble && (
                <div style={{ display: "inline-flex", gap: 4, background: "#E2E8F0", padding: 3, borderRadius: 8 }}>
                  <button type="button" onClick={() => setPreviewSide("front")} style={{ border: 0, borderRadius: 6, padding: "5px 12px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: previewSide === "front" ? "#fff" : "transparent" }}>Front</button>
                  <button type="button" onClick={() => setPreviewSide("back")} style={{ border: 0, borderRadius: 6, padding: "5px 12px", fontSize: 12.5, fontWeight: 600, cursor: "pointer", background: previewSide === "back" ? "#fff" : "transparent" }}>Back</button>
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "center", padding: "24px 12px", background: "#F1F5F9", borderRadius: 12 }}>
              <IdCardCanvasFace
                format={activeFormat}
                side={previewSide}
                design={previewSide === "back" && isDouble ? draft.backDesign : draft.frontDesign}
                student={previewStudent}
                schoolCtx={schoolCtx}
                scalePxPerMm={activeFormat.orientation === "VERTICAL" ? 4.4 : 4.8}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Button
                size="sm"
                variant="secondary"
                icon={<ChevronLeft size={14} />}
                disabled={students.length <= 1}
                onClick={() => {
                  const idx = (previewIdx - 1 + students.length) % students.length;
                  setPreviewStudentId(students[idx].id);
                }}
              >
                Previous Student
              </Button>
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--heading)" }}>
                {students.length ? `${previewIdx + 1} of ${students.length}` : "0 of 0"}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={students.length <= 1}
                onClick={() => {
                  const idx = (previewIdx + 1) % students.length;
                  setPreviewStudentId(students[idx].id);
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>Next Student <ChevronRight size={14} /></span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
