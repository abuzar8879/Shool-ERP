import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  Grid,
  Heading1,
  Image as ImageIcon,
  Italic,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Square,
  Stamp,
  Table as TableIcon,
  Trash2,
  Type,
  Underline,
  Undo2,
  Unlock,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  PenTool,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import CertificateDesignRenderer from "../../components/certificates/CertificateDesignRenderer.jsx";
import {
  CERTIFICATE_TYPE_LABELS,
  ORIENTATIONS,
  PAPER_SIZES,
  SAMPLE_PREVIEW_DATA,
  duplicateCertificateTemplate,
  getCertificateTemplates,
  getTemplateById,
  subscribeTemplateStore,
  updateCertificateTemplateDesign,
} from "../../data/certificateTemplateStore.js";
import {
  DYNAMIC_FIELD_GROUPS,
  FONT_OPTIONS,
  MM_TO_PX,
  buildDefaultElementsForTemplate,
  buildDefaultPageSettings,
  createElementId,
  ensureTemplateDesign,
  getPaperSizeMm,
} from "../../data/certificateDesignSchema.js";

const ADD_ELEMENTS = [
  { type: "heading", label: "Heading", Icon: Heading1 },
  { type: "text", label: "Text Box", Icon: Type },
  { type: "paragraph", label: "Paragraph", Icon: AlignLeft },
  { type: "logo", label: "School Logo", Icon: ImageIcon },
  { type: "image", label: "Image", Icon: Upload },
  { type: "hline", label: "Horizontal Line", Icon: Minus },
  { type: "vline", label: "Vertical Line", Icon: Minus },
  { type: "rect", label: "Rectangle", Icon: Square },
  { type: "border", label: "Border Box", Icon: Square },
  { type: "table", label: "Table", Icon: TableIcon },
  { type: "signature", label: "Signature", Icon: PenTool },
  { type: "stamp", label: "School Stamp", Icon: Stamp },
  { type: "watermark", label: "Watermark", Icon: Eye },
];

function cloneDesign(d) {
  return JSON.parse(JSON.stringify(d));
}

export default function CertificateDesignEditorPage({ activeSchool = null, activeBranch = null }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tplTick, setTplTick] = useState(0);

  const allTemplates = useMemo(
    () => getCertificateTemplates({ schoolId: activeSchool?.id || "" }),
    [tplTick, activeSchool?.id]
  );

  const urlTemplateId = searchParams.get("templateId") || "";
  const [activeTemplateId, setActiveTemplateId] = useState(() => {
    if (urlTemplateId && getTemplateById(urlTemplateId)) return urlTemplateId;
    return allTemplates[0]?.id || "tpl-bonafide-std";
  });

  const activeTemplate = useMemo(
    () => getTemplateById(activeTemplateId) || allTemplates[0] || null,
    [activeTemplateId, tplTick, allTemplates]
  );

  const [design, setDesign] = useState(() =>
    activeTemplate ? ensureTemplateDesign(activeTemplate) : { pageSettings: {}, elements: [] }
  );
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [dirty, setDirty] = useState(false);

  const [leftTab, setLeftTab] = useState("elements"); // elements | fields | page
  const [fieldSearch, setFieldSearch] = useState("");
  const [openGroups, setOpenGroups] = useState({ student: true, parent: false, school: false, academic: false, certificate: true });

  const [selectedId, setSelectedId] = useState("");
  const [editingTextId, setEditingTextId] = useState("");
  const [mode, setMode] = useState("edit"); // edit | preview
  const [showGuides, setShowGuides] = useState(true);
  const [zoom, setZoom] = useState(0.68);
  const [snapCenterX, setSnapCenterX] = useState(false);

  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState("");
  const [saveAsError, setSaveAsError] = useState("");
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const canvasWrapRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => subscribeTemplateStore(() => setTplTick((v) => v + 1)), []);

  // Load when URL templateId changes
  useEffect(() => {
    if (urlTemplateId && urlTemplateId !== activeTemplateId && getTemplateById(urlTemplateId)) {
      const tpl = getTemplateById(urlTemplateId);
      setActiveTemplateId(tpl.id);
      setDesign(ensureTemplateDesign(tpl));
      setPast([]);
      setFuture([]);
      setDirty(false);
      setSelectedId("");
    }
  }, [urlTemplateId]);

  // Warn on browser refresh/close if unsaved
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  // Keyboard shortcuts: Delete, Arrow nudging
  useEffect(() => {
    const onKey = (e) => {
      if (editingTextId || mode !== "edit" || !selectedId) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const el = design.elements.find((item) => item.id === selectedId);
      if (!el || el.locked) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteElement(selectedId);
      } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        updateElement(selectedId, {
          x: Number((el.x + dx).toFixed(1)),
          y: Number((el.y + dy).toFixed(1)),
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, editingTextId, mode, design.elements]);

  const commitDesign = (nextDesign) => {
    setPast((p) => [...p.slice(-24), cloneDesign(design)]);
    setFuture([]);
    setDesign(nextDesign);
    setDirty(true);
  };

  const handleUndo = () => {
    if (!past.length) return;
    const prev = past[past.length - 1];
    setFuture((f) => [cloneDesign(design), ...f.slice(0, 24)]);
    setPast((p) => p.slice(0, -1));
    setDesign(prev);
    setDirty(true);
  };

  const handleRedo = () => {
    if (!future.length) return;
    const next = future[0];
    setPast((p) => [...p.slice(-24), cloneDesign(design)]);
    setFuture((f) => f.slice(1));
    setDesign(next);
    setDirty(true);
  };

  const selectedElement = useMemo(
    () => design.elements.find((el) => el.id === selectedId) || null,
    [design.elements, selectedId]
  );

  const previewData = useMemo(
    () => ({
      ...SAMPLE_PREVIEW_DATA,
      school_name: activeSchool?.name || SAMPLE_PREVIEW_DATA.school_name,
      school_logo: activeSchool?.logoUrl || activeSchool?.logoPath || SAMPLE_PREVIEW_DATA.school_logo,
      branch_name: activeBranch?.name || SAMPLE_PREVIEW_DATA.branch_name,
      school_address: activeBranch?.address || activeSchool?.address || SAMPLE_PREVIEW_DATA.school_address,
    }),
    [activeSchool, activeBranch]
  );

  const validationWarnings = useMemo(() => {
    const warnings = [];
    const paper = getPaperSizeMm(design.pageSettings?.paperSize, design.pageSettings?.orientation);
    design.elements.forEach((el) => {
      if ((el.x || 0) < 0 || (el.y || 0) < 0 || (el.x || 0) + (el.w || 0) > paper.width + 2 || (el.y || 0) + (el.h || 0) > paper.height + 2) {
        warnings.push(`Element "${el.type}" extends outside page boundary.`);
      }
      if (el.type === "image" && !el.src) {
        warnings.push("An image element is missing its image source.");
      }
    });
    return warnings;
  }, [design]);

  const handleSwitchTemplate = (nextId) => {
    if (nextId === activeTemplateId) return;
    if (dirty && !window.confirm("You have unsaved changes. Switch template and discard unsaved changes?")) {
      return;
    }
    const tpl = getTemplateById(nextId);
    if (!tpl) return;
    setActiveTemplateId(tpl.id);
    setSearchParams({ templateId: tpl.id });
    setDesign(ensureTemplateDesign(tpl));
    setPast([]);
    setFuture([]);
    setDirty(false);
    setSelectedId("");
  };

  const updateElement = (id, patch, recordHistory = true) => {
    const next = {
      ...design,
      elements: design.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
    };
    if (recordHistory) commitDesign(next);
    else {
      setDesign(next);
      setDirty(true);
    }
  };

  const updatePageSettings = (patch) => {
    commitDesign({
      ...design,
      pageSettings: { ...design.pageSettings, ...patch },
    });
  };

  const addElement = (type) => {
    const paper = getPaperSizeMm(design.pageSettings?.paperSize, design.pageSettings?.orientation);
    const id = createElementId(type);
    const base = { id, type, x: 24, y: 80, w: 60, h: 12, rotation: 0, opacity: 1, locked: false };
    let el = base;
    if (type === "heading") {
      el = { ...base, w: paper.width - 48, h: 13, text: "CERTIFICATE HEADING", fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 16, fontWeight: "bold", textAlign: "center", color: "#17365d", backgroundColor: "#f8fbff", borderColor: "#17365d", borderWidth: 1.5, borderStyle: "solid", letterSpacing: 1.5, textTransform: "uppercase" };
    } else if (type === "text") {
      el = { ...base, w: 80, h: 10, text: "Editable Text", fontFamily: '"Segoe UI", Arial, sans-serif', fontSize: 11, color: "#0f172a", textAlign: "left" };
    } else if (type === "paragraph") {
      el = { ...base, w: paper.width - 48, h: 32, text: "Enter certificate paragraph text with {{student_name}} and {{school_name}}.", fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 12, lineHeight: 1.7, textAlign: "justify", color: "#0f172a" };
    } else if (type === "logo") {
      el = { ...base, w: 22, h: 22, src: "{{school_logo}}", fit: "contain" };
    } else if (type === "image") {
      el = { ...base, w: 32, h: 32, src: "", fit: "contain" };
    } else if (type === "hline") {
      el = { ...base, w: paper.width - 48, h: 2, borderColor: "#17365d", borderWidth: 1.5, borderStyle: "solid" };
    } else if (type === "vline") {
      el = { ...base, w: 2, h: 48, borderColor: "#17365d", borderWidth: 1.5, borderStyle: "solid" };
    } else if (type === "rect" || type === "border") {
      el = { ...base, w: 60, h: 36, backgroundColor: "transparent", borderColor: "#17365d", borderWidth: type === "border" ? 2 : 1, borderStyle: type === "border" ? "double" : "solid" };
    } else if (type === "table") {
      el = {
        ...base,
        w: paper.width - 48,
        h: 44,
        borderColor: "#cbd5e1",
        borderWidth: 1,
        fontSize: 10,
        fontFamily: '"Segoe UI", Arial, sans-serif',
        colWidths: [40, 60],
        rows: [
          ["Student Name", "{{student_name}}"],
          ["Father's Name", "{{father_name}}"],
          ["Date of Birth", "{{date_of_birth}}"],
        ],
        cellAlign: ["left", "left"],
      };
    } else if (type === "signature") {
      el = { ...base, w: 54, h: 22, label: "Principal", designation: "Authorised Signatory", color: "#17365d" };
    } else if (type === "stamp") {
      el = { ...base, w: 34, h: 34, label: "School Stamp", color: "#64748b" };
    } else if (type === "watermark") {
      el = { ...base, x: 40, y: 110, w: 130, h: 36, text: "SAMPLE", fontSize: 44, color: "rgba(23,54,93,0.08)", rotation: -30 };
    }
    commitDesign({ ...design, elements: [...design.elements, el] });
    setSelectedId(id);
  };

  const insertDynamicField = (token) => {
    if (selectedElement && ["text", "heading", "paragraph"].includes(selectedElement.type) && !selectedElement.locked) {
      updateElement(selectedElement.id, {
        text: `${selectedElement.text || ""}${selectedElement.text ? " " : ""}${token}`,
      });
      setToast({ type: "success", message: `Inserted ${token}` });
      return;
    }
    const id = createElementId("field");
    commitDesign({
      ...design,
      elements: [
        ...design.elements,
        {
          id,
          type: "text",
          x: 24,
          y: 100,
          w: 75,
          h: 9,
          rotation: 0,
          opacity: 1,
          locked: false,
          text: token,
          fontFamily: '"Segoe UI", Arial, sans-serif',
          fontSize: 11,
          color: "#0f172a",
          textAlign: "left",
        },
      ],
    });
    setSelectedId(id);
  };

  const deleteElement = (id) => {
    commitDesign({ ...design, elements: design.elements.filter((el) => el.id !== id) });
    if (selectedId === id) setSelectedId("");
  };

  const duplicateElement = (id) => {
    const src = design.elements.find((el) => el.id === id);
    if (!src) return;
    const copy = { ...JSON.parse(JSON.stringify(src)), id: createElementId(src.type), x: (src.x || 0) + 5, y: (src.y || 0) + 5, locked: false };
    commitDesign({ ...design, elements: [...design.elements, copy] });
    setSelectedId(copy.id);
  };

  const moveLayer = (id, dir) => {
    const idx = design.elements.findIndex((el) => el.id === id);
    if (idx < 0) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= design.elements.length) return;
    const arr = [...design.elements];
    const [item] = arr.splice(idx, 1);
    arr.splice(nextIdx, 0, item);
    commitDesign({ ...design, elements: arr });
  };

  // Drag to move on canvas
  const handleStartDrag = (e, el) => {
    const paper = getPaperSizeMm(design.pageSettings?.paperSize, design.pageSettings?.orientation);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = el.x || 0;
    const origY = el.y || 0;
    setPast((p) => [...p.slice(-24), cloneDesign(design)]);
    setFuture([]);
    dragRef.current = { type: "move" };

    const onMove = (ev) => {
      const dxMm = (ev.clientX - startX) / (MM_TO_PX * zoom);
      const dyMm = (ev.clientY - startY) / (MM_TO_PX * zoom);
      let nx = origX + dxMm;
      const ny = origY + dyMm;
      const centerDiff = Math.abs(nx + (el.w || 0) / 2 - paper.width / 2);
      if (centerDiff < 2.2) {
        nx = paper.width / 2 - (el.w || 0) / 2;
        setSnapCenterX(true);
      } else {
        setSnapCenterX(false);
      }
      setDesign((cur) => ({
        ...cur,
        elements: cur.elements.map((item) =>
          item.id === el.id ? { ...item, x: Number(nx.toFixed(1)), y: Number(ny.toFixed(1)) } : item
        ),
      }));
      setDirty(true);
    };

    const onUp = () => {
      setSnapCenterX(false);
      dragRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Resize handle drag
  const handleStartResize = (e, el) => {
    const startX = e.clientX;
    const startY = e.clientY;
    const origW = el.w || 40;
    const origH = el.h || 12;
    setPast((p) => [...p.slice(-24), cloneDesign(design)]);
    setFuture([]);

    const onMove = (ev) => {
      const dwMm = (ev.clientX - startX) / (MM_TO_PX * zoom);
      const dhMm = (ev.clientY - startY) / (MM_TO_PX * zoom);
      setDesign((cur) => ({
        ...cur,
        elements: cur.elements.map((item) =>
          item.id === el.id
            ? { ...item, w: Number(Math.max(8, origW + dwMm).toFixed(1)), h: Number(Math.max(2, origH + dhMm).toFixed(1)) }
            : item
        ),
      }));
      setDirty(true);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const handleSaveChanges = () => {
    if (!activeTemplate) return;
    updateCertificateTemplateDesign(activeTemplate.id, {
      paperSize: design.pageSettings.paperSize,
      orientation: design.pageSettings.orientation,
      design: cloneDesign(design),
    });
    setDirty(false);
    setToast({ type: "success", message: `Saved changes to "${activeTemplate.name}".` });
  };

  const handleSaveAsSubmit = (e) => {
    e.preventDefault();
    if (!activeTemplate) return;
    setSaveAsError("");
    try {
      const copy = duplicateCertificateTemplate(activeTemplate.id, saveAsName);
      updateCertificateTemplateDesign(copy.id, {
        paperSize: design.pageSettings.paperSize,
        orientation: design.pageSettings.orientation,
        design: cloneDesign(design),
      });
      setSaveAsOpen(false);
      setActiveTemplateId(copy.id);
      setSearchParams({ templateId: copy.id });
      setDirty(false);
      setToast({ type: "success", message: `Saved new template "${copy.name}".` });
    } catch (err) {
      setSaveAsError(err.message || "Could not save copy.");
    }
  };

  const handleResetToDefault = () => {
    if (!activeTemplate) return;
    if (!window.confirm("Reset this template canvas to the default layout?")) return;
    const fresh = {
      pageSettings: buildDefaultPageSettings(activeTemplate),
      elements: buildDefaultElementsForTemplate(activeTemplate),
    };
    commitDesign(fresh);
    setSelectedId("");
  };

  const handleFitCanvas = () => {
    if (!canvasWrapRef.current) return;
    const paper = getPaperSizeMm(design.pageSettings?.paperSize, design.pageSettings?.orientation);
    const availW = Math.max(canvasWrapRef.current.clientWidth - 64, 300);
    const availH = Math.max(canvasWrapRef.current.clientHeight - 64, 300);
    const fit = Math.min(availW / (paper.width * MM_TO_PX), availH / (paper.height * MM_TO_PX), 1.0);
    setZoom(Number(Math.max(fit, 0.35).toFixed(2)));
  };

  const handleUploadImage = (e, targetType = "element") => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast({ type: "error", message: "Please select a valid image file (PNG, JPG, WebP, or SVG)." });
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setToast({ type: "error", message: "Image must be smaller than 3 MB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (targetType === "pageBg") {
        updatePageSettings({ backgroundImage: dataUrl });
        setToast({ type: "success", message: "Background image updated." });
      } else if (selectedElement) {
        updateElement(selectedElement.id, { src: dataUrl });
        setToast({ type: "success", message: `${selectedElement.type.charAt(0).toUpperCase() + selectedElement.type.slice(1)} image uploaded.` });
      }
    };
    reader.readAsDataURL(file);
  };

  // Filtered dynamic fields
  const filteredGroups = useMemo(() => {
    const q = fieldSearch.trim().toLowerCase();
    if (!q) return DYNAMIC_FIELD_GROUPS;
    return DYNAMIC_FIELD_GROUPS.map((g) => ({
      ...g,
      fields: g.fields.filter((f) => f.label.toLowerCase().includes(q) || f.token.toLowerCase().includes(q)),
    })).filter((g) => g.fields.length > 0);
  }, [fieldSearch]);

  if (!activeTemplate) {
    return <div style={{ padding: 24, color: "#64748b" }}>No certificate templates found. Create one in Template Formats first.</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, height: "calc(100vh - 96px)", minHeight: 620 }}>
      {/* Top Toolbar */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          padding: "8px 14px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#17365d" }}>Design Editor</h1>
          <Select
            value={activeTemplate.id}
            onChange={(e) => handleSwitchTemplate(e.target.value)}
            style={{ minWidth: 210, fontSize: 13 }}
          >
            {allTemplates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({CERTIFICATE_TYPE_LABELS[t.certificateType] || t.certificateType})
              </option>
            ))}
          </Select>
          <span style={{ fontSize: 11.5, color: "#64748b", background: "#f1f5f9", padding: "3px 8px", borderRadius: 6, fontWeight: 600 }}>
            {design.pageSettings.paperSize} · {design.pageSettings.orientation}
          </span>
          {dirty && (
            <span style={{ fontSize: 11.5, fontWeight: 600, color: "#b45309", background: "#fef3c7", padding: "2px 8px", borderRadius: 999 }}>
              Unsaved changes
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!past.length} onClick={handleUndo} title="Undo" style={{ padding: "6px 9px" }}>
            <Undo2 size={14} />
          </Button>
          <Button variant="secondary" disabled={!future.length} onClick={handleRedo} title="Redo" style={{ padding: "6px 9px" }}>
            <Redo2 size={14} />
          </Button>
          <Button variant="secondary" onClick={handleResetToDefault} style={{ padding: "6px 10px", fontSize: 12.5 }}>
            <RotateCcw size={13} /> Reset
          </Button>
          <Button variant="secondary" onClick={() => setFullPreviewOpen(true)} style={{ padding: "6px 10px", fontSize: 12.5 }}>
            <Eye size={13} /> Preview
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setSaveAsName(`${activeTemplate.name} (Copy)`);
              setSaveAsError("");
              setSaveAsOpen(true);
            }}
            style={{ padding: "6px 10px", fontSize: 12.5 }}
          >
            <FilePlus2 size={13} /> Save As
          </Button>
          <Button variant="primary" onClick={handleSaveChanges} style={{ padding: "6px 12px", fontSize: 12.5 }}>
            <Save size={13} /> Save Changes
          </Button>
        </div>
      </div>

      {/* 3-Panel Editor */}
      <div style={{ display: "grid", gridTemplateColumns: "250px minmax(0, 1fr) 275px", gap: 10, flex: 1, minHeight: 0 }}>
        {/* LEFT PANEL */}
        <aside style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", borderBottom: "1px solid #e2e8f0" }}>
            {[
              ["elements", "Elements"],
              ["fields", "Fields"],
              ["page", "Page"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setLeftTab(id)}
                style={{
                  padding: "9px 4px",
                  border: "none",
                  borderBottom: leftTab === id ? "2px solid #2879c7" : "2px solid transparent",
                  background: leftTab === id ? "#eff6ff" : "#fff",
                  color: leftTab === id ? "#17365d" : "#64748b",
                  fontWeight: 600,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 10 }}>
            {leftTab === "elements" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                {ADD_ELEMENTS.map(({ type, label, Icon }) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addElement(type)}
                    style={{
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      borderRadius: 8,
                      padding: "9px 6px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 5,
                      cursor: "pointer",
                      fontSize: 11.5,
                      fontWeight: 600,
                      color: "#334155",
                    }}
                  >
                    <Icon size={16} color="#17365d" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}

            {leftTab === "fields" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ position: "relative" }}>
                  <Search size={13} style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                  <Input
                    value={fieldSearch}
                    onChange={(e) => setFieldSearch(e.target.value)}
                    placeholder="Search dynamic fields..."
                    style={{ paddingLeft: 28, fontSize: 12 }}
                  />
                </div>
                {filteredGroups.map((g) => (
                  <div key={g.id} style={{ border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
                    <button
                      type="button"
                      onClick={() => setOpenGroups((o) => ({ ...o, [g.id]: !o[g.id] }))}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "7px 9px",
                        background: "#f8fafc",
                        border: "none",
                        cursor: "pointer",
                        fontSize: 12,
                        fontWeight: 700,
                        color: "#17365d",
                      }}
                    >
                      <span>{g.title}</span>
                      {openGroups[g.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    {(openGroups[g.id] || fieldSearch.trim()) && (
                      <div style={{ padding: 5, display: "flex", flexDirection: "column", gap: 3 }}>
                        {g.fields.map((f) => (
                          <button
                            key={f.token}
                            type="button"
                            onClick={() => insertDynamicField(f.token)}
                            style={{
                              textAlign: "left",
                              border: "none",
                              background: "#fff",
                              padding: "5px 7px",
                              borderRadius: 6,
                              cursor: "pointer",
                              fontSize: 11.5,
                              color: "#334155",
                            }}
                            title={`Click to insert ${f.token}`}
                          >
                            <div style={{ fontWeight: 600 }}>{f.label}</div>
                            <div style={{ fontSize: 10.5, color: "#2879c7" }}>{f.token}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {leftTab === "page" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 12 }}>
                <div>
                  <label className="de-label">Paper Size</label>
                  <Select value={design.pageSettings.paperSize} onChange={(e) => updatePageSettings({ paperSize: e.target.value })}>
                    {PAPER_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="de-label">Orientation</label>
                  <Select value={design.pageSettings.orientation} onChange={(e) => updatePageSettings({ orientation: e.target.value })}>
                    {ORIENTATIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </Select>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {[["marginTop", "Top mm"], ["marginBottom", "Bottom mm"], ["marginLeft", "Left mm"], ["marginRight", "Right mm"]].map(([k, lbl]) => (
                    <div key={k}>
                      <label className="de-label">{lbl}</label>
                      <Input type="number" min={0} value={design.pageSettings[k] ?? 10} onChange={(e) => updatePageSettings({ [k]: Number(e.target.value) })} />
                    </div>
                  ))}
                </div>
                <div>
                  <label className="de-label">Background Color</label>
                  <input type="color" value={design.pageSettings.backgroundColor || "#ffffff"} onChange={(e) => updatePageSettings({ backgroundColor: e.target.value })} style={{ width: "100%", height: 30, border: "1px solid #cbd5e1", borderRadius: 6 }} />
                </div>
                <div>
                  <label className="de-label">Background Image</label>
                  <input type="file" accept="image/*" onChange={(e) => handleUploadImage(e, "pageBg")} style={{ fontSize: 11, width: "100%" }} />
                  {design.pageSettings.backgroundImage && (
                    <button type="button" onClick={() => updatePageSettings({ backgroundImage: "" })} style={{ marginTop: 4, fontSize: 11, color: "#b91c1c", background: "none", border: "none", cursor: "pointer" }}>
                      Remove background image
                    </button>
                  )}
                </div>
                <div>
                  <label className="de-label">Page Border Style</label>
                  <Select value={design.pageSettings.borderStyle || "double"} onChange={(e) => updatePageSettings({ borderStyle: e.target.value })}>
                    <option value="double">Double Border</option>
                    <option value="solid">Single Solid</option>
                    <option value="dashed">Dashed</option>
                    <option value="none">No Border</option>
                  </Select>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  <div>
                    <label className="de-label">Border Color</label>
                    <input type="color" value={design.pageSettings.borderColor || "#17365d"} onChange={(e) => updatePageSettings({ borderColor: e.target.value })} style={{ width: "100%", height: 30 }} />
                  </div>
                  <div>
                    <label className="de-label">Spacing mm</label>
                    <Input type="number" min={0} max={20} value={design.pageSettings.borderSpacing ?? 4} onChange={(e) => updatePageSettings({ borderSpacing: Number(e.target.value) })} />
                  </div>
                </div>
                <div>
                  <label className="de-label">Watermark Text</label>
                  <Input value={design.pageSettings.watermarkText || ""} onChange={(e) => updatePageSettings({ watermarkText: e.target.value })} placeholder="Optional watermark" />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
                  <div style={{ fontWeight: 700, color: "#17365d" }}>Visibility Toggles</div>
                  {[
                    ["showLogo", "School Logo"],
                    ["showCertNo", "Certificate Number"],
                    ["showIssueDate", "Issue Date"],
                    ["showStamp", "School Stamp"],
                    ["showSignature", "Authorised Signature"],
                  ].map(([k, lbl]) => (
                    <label key={k} style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer" }}>
                      <input type="checkbox" checked={design.pageSettings[k] !== false} onChange={(e) => updatePageSettings({ [k]: e.target.checked })} />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTRE PANEL — Canvas */}
        <section style={{ background: "#e2e8f0", border: "1px solid #cbd5e1", borderRadius: 10, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ background: "#fff", borderBottom: "1px solid #e2e8f0", padding: "6px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <button type="button" className="de-mode-btn" style={{ background: mode === "edit" ? "#17365d" : "#f1f5f9", color: mode === "edit" ? "#fff" : "#334155" }} onClick={() => setMode("edit")}>
                Edit Mode
              </button>
              <button type="button" className="de-mode-btn" style={{ background: mode === "preview" ? "#2879c7" : "#f1f5f9", color: mode === "preview" ? "#fff" : "#334155" }} onClick={() => setMode("preview")}>
                Sample Preview
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <button type="button" className="de-tool-btn" onClick={() => setShowGuides((g) => !g)} title="Toggle margin guides">
                {showGuides ? <Grid size={13} /> : <EyeOff size={13} />} Guides
              </button>
              <button type="button" className="de-tool-btn" onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}><ZoomOut size={13} /></button>
              <span style={{ fontSize: 12, fontWeight: 600, minWidth: 38, textAlign: "center" }}>{Math.round(zoom * 100)}%</span>
              <button type="button" className="de-tool-btn" onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}><ZoomIn size={13} /></button>
              <button type="button" className="de-tool-btn" onClick={handleFitCanvas}><Maximize2 size={13} /> Fit</button>
              <button type="button" className="de-tool-btn" onClick={() => setZoom(1)}>100%</button>
            </div>
          </div>

          <div ref={canvasWrapRef} style={{ flex: 1, overflow: "auto", padding: 24, display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
            <CertificateDesignRenderer
              design={design}
              data={previewData}
              zoom={zoom}
              mode={mode}
              showGuides={showGuides}
              showSampleWatermark={mode === "preview"}
              selectedId={selectedId}
              onSelectElement={(id) => {
                setSelectedId(id);
                if (id !== editingTextId) setEditingTextId("");
              }}
              onStartDrag={handleStartDrag}
              onStartResize={handleStartResize}
              onDoubleClickText={(id) => setEditingTextId(id)}
              editingTextId={editingTextId}
              onChangeInlineText={(id, val) => updateElement(id, { text: val }, false)}
              onFinishInlineText={() => setEditingTextId("")}
              snapCenterX={snapCenterX}
            />
          </div>
        </section>

        {/* RIGHT PANEL — Selected Element Properties */}
        <aside style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", fontSize: 12.5, fontWeight: 700, color: "#17365d" }}>
            {selectedElement ? `Properties · ${selectedElement.type.toUpperCase()}` : "Element Properties"}
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: 12, fontSize: 12 }}>
            {!selectedElement ? (
              <div style={{ color: "#64748b", textAlign: "center", padding: "36px 10px" }}>
                Click any element on the canvas to edit its text, font, colors, position, or table rows.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                {/* Quick Toolbar */}
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  <button type="button" className="de-tool-btn" onClick={() => duplicateElement(selectedElement.id)} title="Duplicate"><Copy size={13} /></button>
                  <button type="button" className="de-tool-btn" onClick={() => updateElement(selectedElement.id, { locked: !selectedElement.locked })} title={selectedElement.locked ? "Unlock" : "Lock"}>
                    {selectedElement.locked ? <Unlock size={13} /> : <Lock size={13} />}
                  </button>
                  <button type="button" className="de-tool-btn" onClick={() => moveLayer(selectedElement.id, 1)} title="Bring Forward"><ArrowUp size={13} /></button>
                  <button type="button" className="de-tool-btn" onClick={() => moveLayer(selectedElement.id, -1)} title="Send Backward"><ArrowDown size={13} /></button>
                  <button type="button" className="de-tool-btn" style={{ color: "#b91c1c", marginLeft: "auto" }} onClick={() => deleteElement(selectedElement.id)} title="Delete"><Trash2 size={13} /></button>
                </div>

                {/* Position & Size (mm) */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {[["x", "X (mm)"], ["y", "Y (mm)"], ["w", "Width (mm)"], ["h", "Height (mm)"]].map(([k, lbl]) => (
                    <div key={k}>
                      <label className="de-label">{lbl}</label>
                      <Input type="number" step="0.5" value={selectedElement[k] ?? 0} onChange={(e) => updateElement(selectedElement.id, { [k]: Number(e.target.value) })} />
                    </div>
                  ))}
                  <div>
                    <label className="de-label">Rotate (°)</label>
                    <Input type="number" value={selectedElement.rotation ?? 0} onChange={(e) => updateElement(selectedElement.id, { rotation: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="de-label">Opacity</label>
                    <Input type="number" step="0.1" min="0" max="1" value={selectedElement.opacity ?? 1} onChange={(e) => updateElement(selectedElement.id, { opacity: Number(e.target.value) })} />
                  </div>
                </div>

                {/* Text Properties */}
                {["text", "heading", "paragraph", "watermark"].includes(selectedElement.type) && (
                  <>
                    <div>
                      <label className="de-label">Content</label>
                      <textarea
                        rows={selectedElement.type === "paragraph" ? 5 : 2}
                        value={selectedElement.text || ""}
                        onChange={(e) => updateElement(selectedElement.id, { text: e.target.value })}
                        style={{ width: "100%", border: "1px solid #cbd5e1", borderRadius: 6, padding: 6, fontSize: 12, fontFamily: "inherit" }}
                      />
                    </div>
                    <div>
                      <label className="de-label">Font Family</label>
                      <Select value={selectedElement.fontFamily || FONT_OPTIONS[0].value} onChange={(e) => updateElement(selectedElement.id, { fontFamily: e.target.value })}>
                        {FONT_OPTIONS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                      </Select>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                      <div>
                        <label className="de-label">Size (pt)</label>
                        <Input type="number" min={6} max={72} value={selectedElement.fontSize || 12} onChange={(e) => updateElement(selectedElement.id, { fontSize: Number(e.target.value) })} />
                      </div>
                      <div>
                        <label className="de-label">Color</label>
                        <input type="color" value={selectedElement.color?.startsWith("#") ? selectedElement.color : "#0f172a"} onChange={(e) => updateElement(selectedElement.id, { color: e.target.value })} style={{ width: "100%", height: 30 }} />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button type="button" className="de-tool-btn" style={{ background: selectedElement.fontWeight === "bold" ? "#dbeafe" : "#fff" }} onClick={() => updateElement(selectedElement.id, { fontWeight: selectedElement.fontWeight === "bold" ? "normal" : "bold" })}><Bold size={13} /></button>
                      <button type="button" className="de-tool-btn" style={{ background: selectedElement.fontStyle === "italic" ? "#dbeafe" : "#fff" }} onClick={() => updateElement(selectedElement.id, { fontStyle: selectedElement.fontStyle === "italic" ? "normal" : "italic" })}><Italic size={13} /></button>
                      <button type="button" className="de-tool-btn" style={{ background: selectedElement.textDecoration === "underline" ? "#dbeafe" : "#fff" }} onClick={() => updateElement(selectedElement.id, { textDecoration: selectedElement.textDecoration === "underline" ? "none" : "underline" })}><Underline size={13} /></button>
                      <button type="button" className="de-tool-btn" onClick={() => updateElement(selectedElement.id, { textAlign: "left" })}><AlignLeft size={13} /></button>
                      <button type="button" className="de-tool-btn" onClick={() => updateElement(selectedElement.id, { textAlign: "center" })}><AlignCenter size={13} /></button>
                      <button type="button" className="de-tool-btn" onClick={() => updateElement(selectedElement.id, { textAlign: "right" })}><AlignRight size={13} /></button>
                      <button type="button" className="de-tool-btn" onClick={() => updateElement(selectedElement.id, { textAlign: "justify" })}><AlignJustify size={13} /></button>
                    </div>
                  </>
                )}

                {/* Image / Logo / Stamp / Signature Image Upload */}
                {["image", "logo", "stamp", "signature"].includes(selectedElement.type) && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 10, background: "#f8fafc", border: "1px solid var(--border)", borderRadius: 8 }}>
                    <label className="de-label" style={{ margin: 0 }}>
                      {selectedElement.type === "logo"
                        ? "School Logo Image"
                        : selectedElement.type === "stamp"
                        ? "Stamp Image (PNG with transparent bg recommended)"
                        : selectedElement.type === "signature"
                        ? "Signature Image (PNG with transparent bg recommended)"
                        : "Image Source"}
                    </label>

                    {selectedElement.src && (
                      <div style={{ border: "1px solid var(--border)", borderRadius: 6, background: "#fff", padding: 6, textAlign: "center" }}>
                        <img
                          src={selectedElement.src === "{{school_logo}}" ? previewData.school_logo : selectedElement.src}
                          alt="Preview"
                          style={{ maxHeight: 72, maxWidth: "100%", objectFit: "contain" }}
                        />
                      </div>
                    )}

                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 7,
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid #1d4ed8",
                        background: "#2563eb",
                        color: "#ffffff",
                        fontSize: 12.5,
                        fontWeight: 700,
                        cursor: "pointer",
                        boxShadow: "0 2px 6px rgba(37, 99, 235, 0.25)",
                      }}
                    >
                      <Upload size={15} />
                      <span>{selectedElement.src ? "Replace Image" : "Upload Image"}</span>
                      <input type="file" accept="image/*" onChange={(e) => handleUploadImage(e, "element")} style={{ display: "none" }} />
                    </label>

                    <div style={{ fontSize: 10.5, color: "var(--muted)" }}>PNG, JPG, WebP, or SVG · Max 3 MB</div>

                    <div>
                      <label className="de-label">Or Paste Image URL</label>
                      <Input
                        value={selectedElement.src?.startsWith("data:") ? "" : selectedElement.src || ""}
                        placeholder={selectedElement.type === "logo" ? "{{school_logo}} or https://..." : "https://example.com/image.png"}
                        onChange={(e) => updateElement(selectedElement.id, { src: e.target.value })}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                      <div>
                        <label className="de-label">Image Fit</label>
                        <Select value={selectedElement.fit || "contain"} onChange={(e) => updateElement(selectedElement.id, { fit: e.target.value })}>
                          <option value="contain">Contain</option>
                          <option value="cover">Cover</option>
                          <option value="fill">Stretch</option>
                        </Select>
                      </div>
                      {selectedElement.type === "logo" && (
                        <div style={{ display: "flex", alignItems: "flex-end" }}>
                          <Button variant="secondary" style={{ width: "100%", fontSize: 11 }} onClick={() => updateElement(selectedElement.id, { src: "{{school_logo}}" })}>
                            Use School Logo
                          </Button>
                        </div>
                      )}
                    </div>

                    {selectedElement.src && (
                      <button type="button" onClick={() => updateElement(selectedElement.id, { src: "" })} style={{ fontSize: 11.5, fontWeight: 600, color: "#b91c1c", background: "none", border: "none", cursor: "pointer", textAlign: "left", padding: 0 }}>
                        Remove Image
                      </button>
                    )}
                  </div>
                )}

                {/* Stamp / Signature Text Labels */}
                {["stamp", "signature"].includes(selectedElement.type) && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <label className="de-label">Label</label>
                    <Input value={selectedElement.label || ""} onChange={(e) => updateElement(selectedElement.id, { label: e.target.value })} />
                    {selectedElement.type === "signature" && (
                      <>
                        <label className="de-label">Designation</label>
                        <Input value={selectedElement.designation || ""} onChange={(e) => updateElement(selectedElement.id, { designation: e.target.value })} />
                      </>
                    )}
                  </div>
                )}

                {/* Border / Shape / Line */}
                {["hline", "vline", "rect", "border", "heading", "table"].includes(selectedElement.type) && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    <div>
                      <label className="de-label">Border Color</label>
                      <input type="color" value={selectedElement.borderColor || "#17365d"} onChange={(e) => updateElement(selectedElement.id, { borderColor: e.target.value })} style={{ width: "100%", height: 28 }} />
                    </div>
                    <div>
                      <label className="de-label">Thickness</label>
                      <Input type="number" min={0} max={10} step="0.5" value={selectedElement.borderWidth ?? 1} onChange={(e) => updateElement(selectedElement.id, { borderWidth: Number(e.target.value) })} />
                    </div>
                  </div>
                )}

                {/* TABLE EDITOR */}
                {selectedElement.type === "table" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, borderTop: "1px solid #e2e8f0", paddingTop: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ color: "#17365d" }}>Table Rows</strong>
                      <button
                        type="button"
                        className="de-tool-btn"
                        onClick={() =>
                          updateElement(selectedElement.id, {
                            rows: [...(selectedElement.rows || []), (selectedElement.rows?.[0] || ["", ""]).map((_, i) => (i === 0 ? "Label" : "{{student_name}}"))],
                          })
                        }
                      >
                        <Plus size={12} /> Row
                      </button>
                    </div>
                    {(selectedElement.rows || []).map((row, rIdx) => (
                      <div key={rIdx} style={{ border: "1px solid #e2e8f0", borderRadius: 6, padding: 6, display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: "#64748b" }}>Row {rIdx + 1}</span>
                          <button type="button" style={{ marginLeft: "auto", border: "none", background: "none", cursor: "pointer", color: "#b91c1c" }} onClick={() => updateElement(selectedElement.id, { rows: selectedElement.rows.filter((_, i) => i !== rIdx) })}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                        {row.map((cell, cIdx) => (
                          <Input
                            key={cIdx}
                            value={cell}
                            onChange={(e) => {
                              const nextRows = selectedElement.rows.map((r, ri) =>
                                ri === rIdx ? r.map((c, ci) => (ci === cIdx ? e.target.value : c)) : r
                              );
                              updateElement(selectedElement.id, { rows: nextRows });
                            }}
                            style={{ fontSize: 11.5, padding: "4px 6px" }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* FULL PREVIEW MODAL */}
      {fullPreviewOpen && (
        <div className="de-modal-backdrop" onClick={() => setFullPreviewOpen(false)}>
          <div className="de-modal" style={{ maxWidth: 960, width: "95vw", height: "90vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "12px 18px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15.5, color: "#17365d" }}>Preview · {activeTemplate.name}</h3>
                {validationWarnings.length > 0 && (
                  <div style={{ fontSize: 11.5, color: "#b45309", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                    <AlertTriangle size={12} /> {validationWarnings.join(" · ")}
                  </div>
                )}
              </div>
              <Button variant="secondary" onClick={() => setFullPreviewOpen(false)}>Close</Button>
            </div>
            <div style={{ flex: 1, overflow: "auto", background: "#cbd5e1", padding: 24, display: "flex", justifyContent: "center" }}>
              <CertificateDesignRenderer design={design} data={previewData} zoom={0.78} mode="preview" showSampleWatermark={true} />
            </div>
          </div>
        </div>
      )}

      {/* SAVE AS MODAL */}
      {saveAsOpen && (
        <div className="de-modal-backdrop">
          <div className="de-modal" style={{ maxWidth: 400 }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 15.5, color: "#17365d" }}>Save Template As</h3>
              <button type="button" onClick={() => setSaveAsOpen(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveAsSubmit} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
              <label className="de-label">New Template Name</label>
              <Input value={saveAsName} onChange={(e) => setSaveAsName(e.target.value)} autoFocus />
              {saveAsError && <div style={{ color: "#b91c1c", fontSize: 12 }}>{saveAsError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
                <Button variant="secondary" type="button" onClick={() => setSaveAsOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit">Save Copy</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .de-label { display: block; font-size: 11px; font-weight: 600; color: #475569; margin-bottom: 3px; }
        .de-tool-btn {
          border: 1px solid #cbd5e1;
          background: #fff;
          border-radius: 6px;
          padding: 4px 7px;
          font-size: 11.5px;
          font-weight: 500;
          color: #334155;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .de-mode-btn {
          border: none;
          border-radius: 6px;
          padding: 5px 10px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .de-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 16px;
        }
        .de-modal {
          background: #fff;
          border-radius: 12px;
          width: 100%;
          box-shadow: 0 20px 50px rgba(15,23,42,0.22);
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}
