import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  Copy,
  Eye,
  Maximize2,
  MoreVertical,
  PenTool,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import CertificateTemplatePreview from "../../components/certificates/CertificateTemplatePreview.jsx";
import {
  CERTIFICATE_TYPES,
  CERTIFICATE_TYPE_LABELS,
  ORIENTATIONS,
  PAPER_SIZES,
  archiveCertificateTemplate,
  createCertificateTemplate,
  duplicateCertificateTemplate,
  getCertificateTemplates,
  getTemplateDimensions,
  renameCertificateTemplate,
  restoreCertificateTemplate,
  setDefaultCertificateTemplate,
  subscribeTemplateStore,
} from "../../data/certificateTemplateStore.js";

const EMPTY_CREATE = {
  name: "",
  certificateType: "BONAFIDE",
  paperSize: "A4",
  orientation: "Portrait",
  startFrom: "BLANK",
  sourceTemplateId: "",
  isDefault: false,
};

export default function CertificateTemplatesPage({ activeSchool = null, activeBranch = null, user = null }) {
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [openMenuId, setOpenMenuId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ ...EMPTY_CREATE });
  const [createError, setCreateError] = useState("");

  const [previewTemplate, setPreviewTemplate] = useState(null);
  const [previewZoom, setPreviewZoom] = useState(0.66);
  const previewWrapRef = useRef(null);

  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameError, setRenameError] = useState("");

  const [dupTarget, setDupTarget] = useState(null);
  const [dupValue, setDupValue] = useState("");
  const [dupError, setDupError] = useState("");

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeTemplateStore(() => setVersion((v) => v + 1)), []);

  useEffect(() => {
    const closeMenu = () => setOpenMenuId("");
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  const schoolId = activeSchool?.id || "";

  const filteredTemplates = useMemo(() => {
    return getCertificateTemplates({
      schoolId,
      type: typeFilter,
      status: statusFilter,
      search,
    });
  }, [version, schoolId, typeFilter, statusFilter, search]);

  const compatibleExistingTemplates = useMemo(() => {
    return getCertificateTemplates({
      schoolId,
      type: createForm.certificateType,
      status: "Active",
    });
  }, [version, schoolId, createForm.certificateType]);

  const handleResetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
  };

  const handleEditDesign = (tpl) => {
    navigate(`/workspace/certificates/design-editor?templateId=${encodeURIComponent(tpl.id)}`);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    setCreateError("");
    if (!createForm.name.trim()) {
      setCreateError("Template name is required.");
      return;
    }
    if (!createForm.certificateType) {
      setCreateError("Certificate type is required.");
      return;
    }
    if (createForm.startFrom === "EXISTING" && !createForm.sourceTemplateId) {
      setCreateError("Please select an existing template to copy from.");
      return;
    }
    try {
      const created = createCertificateTemplate({
        ...createForm,
        schoolId: activeSchool?.id || "ALL",
        branchId: activeBranch?.id || "ALL",
        createdBy: user?.name || user?.username || "School Admin",
      });
      setCreateOpen(false);
      setCreateForm({ ...EMPTY_CREATE });
      setToast({ type: "success", message: `Template "${created.name}" created.` });
      navigate(`/workspace/certificates/design-editor?templateId=${encodeURIComponent(created.id)}`);
    } catch (err) {
      setCreateError(err.message || "Could not create template.");
    }
  };

  const handleRenameSubmit = (e) => {
    e.preventDefault();
    if (!renameTarget) return;
    setRenameError("");
    try {
      const updated = renameCertificateTemplate(renameTarget.id, renameValue);
      setRenameTarget(null);
      setToast({ type: "success", message: `Renamed to "${updated.name}".` });
    } catch (err) {
      setRenameError(err.message || "Could not rename template.");
    }
  };

  const handleDupSubmit = (e) => {
    e.preventDefault();
    if (!dupTarget) return;
    setDupError("");
    try {
      const copy = duplicateCertificateTemplate(dupTarget.id, dupValue);
      setDupTarget(null);
      setToast({ type: "success", message: `Duplicated as "${copy.name}".` });
    } catch (err) {
      setDupError(err.message || "Could not duplicate template.");
    }
  };

  const handleSetDefault = (tpl) => {
    try {
      setDefaultCertificateTemplate(tpl.id);
      setToast({
        type: "success",
        message: `"${tpl.name}" is now the default ${CERTIFICATE_TYPE_LABELS[tpl.certificateType] || "certificate"} template.`,
      });
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  };

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    try {
      archiveCertificateTemplate(archiveTarget.id);
      setToast({ type: "success", message: `"${archiveTarget.name}" archived.` });
      setArchiveTarget(null);
    } catch (err) {
      setArchiveTarget(null);
      setToast({ type: "error", message: err.message });
    }
  };

  const handleRestore = (tpl) => {
    try {
      restoreCertificateTemplate(tpl.id);
      setToast({ type: "success", message: `"${tpl.name}" restored to Active.` });
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  };

  const handleFitPreview = () => {
    if (!previewTemplate || !previewWrapRef.current) {
      setPreviewZoom(0.62);
      return;
    }
    const dims = getTemplateDimensions(previewTemplate.paperSize, previewTemplate.orientation);
    const availW = Math.max(previewWrapRef.current.clientWidth - 48, 280);
    const availH = Math.max(previewWrapRef.current.clientHeight - 48, 280);
    const fit = Math.min(availW / dims.width, availH / dims.height, 1.0);
    setPreviewZoom(Number(Math.max(fit, 0.35).toFixed(2)));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Page Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Template Formats
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Manage reusable certificate templates across Bonafide, Leaving, Transfer, Character, and Custom certificates.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setCreateForm({ ...EMPTY_CREATE });
            setCreateError("");
            setCreateOpen(true);
          }}
        >
          <Plus size={15} /> Create Template
        </Button>
      </div>

      {/* Horizontal Filter Panel */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: 14,
          boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
        }}
      >
        <div
          className="tpl-filter-row"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(200px, 1.5fr) minmax(180px, 1fr) minmax(160px, 0.8fr) auto",
            gap: 10,
            alignItems: "center",
          }}
        >
          <div style={{ position: "relative" }}>
            <Search
              size={15}
              style={{
                position: "absolute",
                left: 11,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#64748b",
                pointerEvents: "none",
              }}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="ALL">All Certificate Types</option>
            {CERTIFICATE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Select>

          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Archived">Archived</option>
          </Select>

          <Button variant="secondary" onClick={handleResetFilters}>
            <RotateCcw size={14} /> Reset
          </Button>
        </div>
        <div style={{ marginTop: 10, fontSize: 12.5, color: "#64748b", fontWeight: 500 }}>
          Showing <strong style={{ color: "#17365d" }}>{filteredTemplates.length}</strong>{" "}
          {filteredTemplates.length === 1 ? "template" : "templates"}
        </div>
      </div>

      {/* Responsive Template Gallery Grid */}
      {filteredTemplates.length === 0 ? (
        <div
          style={{
            background: "#fff",
            border: "1px dashed #cbd5e1",
            borderRadius: 12,
            padding: 48,
            textAlign: "center",
            color: "#64748b",
          }}
        >
          No templates match your current filters. Try resetting filters or create a new template.
        </div>
      ) : (
        <div
          className="tpl-gallery-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
            gap: 16,
          }}
        >
          {filteredTemplates.map((tpl) => {
            const dims = getTemplateDimensions(tpl.paperSize, tpl.orientation);
            const thumbScale = tpl.orientation === "Landscape" ? 210 / dims.width : 196 / dims.width;
            const isArchived = tpl.status === "Archived";

            return (
              <article
                key={tpl.id}
                style={{
                  background: "#fff",
                  border: tpl.isDefault ? "1.5px solid #2879c7" : "1px solid #e2e8f0",
                  borderRadius: 12,
                  display: "flex",
                  flexDirection: "column",
                  overflow: "visible",
                  boxShadow: "0 1px 3px rgba(15,23,42,0.05)",
                  opacity: isArchived ? 0.78 : 1,
                  position: "relative",
                }}
              >
                {/* Miniature Actual Certificate Preview */}
                <div
                  onClick={() => {
                    setPreviewTemplate(tpl);
                    setPreviewZoom(0.64);
                  }}
                  style={{
                    background: "#f1f5f9",
                    borderBottom: "1px solid #e2e8f0",
                    borderTopLeftRadius: 11,
                    borderTopRightRadius: 11,
                    padding: "14px 10px",
                    height: 292,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div style={{ boxShadow: "0 6px 18px rgba(15,23,42,0.12)", background: "#fff" }}>
                    <CertificateTemplatePreview
                      template={tpl}
                      school={activeSchool}
                      branch={activeBranch}
                      scale={thumbScale}
                      showSampleWatermark={false}
                    />
                  </div>
                  {tpl.isDefault && (
                    <span
                      style={{
                        position: "absolute",
                        top: 10,
                        left: 10,
                        background: "#17365d",
                        color: "#fff",
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 999,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Star size={10} fill="currentColor" /> Default
                    </span>
                  )}
                  {isArchived && (
                    <span
                      style={{
                        position: "absolute",
                        top: 10,
                        right: 10,
                        background: "#f1f5f9",
                        color: "#475569",
                        border: "1px solid #cbd5e1",
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 999,
                      }}
                    >
                      Archived
                    </span>
                  )}
                </div>

                {/* Card Meta */}
                <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 6 }}>
                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: 14,
                          fontWeight: 700,
                          color: "#17365d",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                        title={tpl.name}
                      >
                        {tpl.name}
                      </h3>
                      <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                        {CERTIFICATE_TYPE_LABELS[tpl.certificateType] || tpl.certificateType}
                      </div>
                    </div>

                    {/* Three-dot action menu */}
                    <div style={{ position: "relative" }} onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label={`Actions for ${tpl.name}`}
                        onClick={() => setOpenMenuId((cur) => (cur === tpl.id ? "" : tpl.id))}
                        style={{
                          background: "transparent",
                          border: "1px solid transparent",
                          borderRadius: 6,
                          padding: 4,
                          cursor: "pointer",
                          color: "#475569",
                          display: "flex",
                          alignItems: "center",
                        }}
                      >
                        <MoreVertical size={16} />
                      </button>

                      {openMenuId === tpl.id && (
                        <div
                          style={{
                            position: "absolute",
                            right: 0,
                            top: "100%",
                            marginTop: 4,
                            background: "#fff",
                            border: "1px solid #e2e8f0",
                            borderRadius: 10,
                            boxShadow: "0 12px 28px rgba(15,23,42,0.14)",
                            minWidth: 168,
                            zIndex: 40,
                            padding: 4,
                            display: "flex",
                            flexDirection: "column",
                          }}
                        >
                          <button
                            type="button"
                            className="tpl-menu-item"
                            onClick={() => {
                              setOpenMenuId("");
                              setRenameTarget(tpl);
                              setRenameValue(tpl.name);
                              setRenameError("");
                            }}
                          >
                            <Pencil size={13} /> Rename
                          </button>
                          <button
                            type="button"
                            className="tpl-menu-item"
                            onClick={() => {
                              setOpenMenuId("");
                              setDupTarget(tpl);
                              setDupValue(`${tpl.name} (Copy)`);
                              setDupError("");
                            }}
                          >
                            <Copy size={13} /> Duplicate
                          </button>
                          {!isArchived && !tpl.isDefault && (
                            <button
                              type="button"
                              className="tpl-menu-item"
                              onClick={() => {
                                setOpenMenuId("");
                                handleSetDefault(tpl);
                              }}
                            >
                              <Star size={13} /> Set as Default
                            </button>
                          )}
                          {!isArchived ? (
                            <button
                              type="button"
                              className="tpl-menu-item"
                              style={{ color: tpl.isDefault ? "#94a3b8" : "#b91c1c" }}
                              disabled={tpl.isDefault}
                              title={tpl.isDefault ? "Set another default template before archiving." : "Archive template"}
                              onClick={() => {
                                setOpenMenuId("");
                                if (tpl.isDefault) {
                                  setToast({ type: "error", message: "Cannot archive the current default template. Set another template as default first." });
                                  return;
                                }
                                setArchiveTarget(tpl);
                              }}
                            >
                              <Archive size={13} /> Archive
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="tpl-menu-item"
                              style={{ color: "#15803d" }}
                              onClick={() => {
                                setOpenMenuId("");
                                handleRestore(tpl);
                              }}
                            >
                              <RotateCcw size={13} /> Restore
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Specs */}
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontSize: 11.5, color: "#475569" }}>
                    <span style={{ background: "#f1f5f9", padding: "2px 7px", borderRadius: 6, fontWeight: 600 }}>
                      {tpl.paperSize}
                    </span>
                    <span style={{ background: "#f1f5f9", padding: "2px 7px", borderRadius: 6, fontWeight: 600 }}>
                      {tpl.orientation}
                    </span>
                    <span style={{ marginLeft: "auto", color: "#94a3b8" }}>v{tpl.version || 1}</span>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: "auto", paddingTop: 4 }}>
                    <Button
                      variant="secondary"
                      style={{ justifyContent: "center", fontSize: 12.5, padding: "7px 8px" }}
                      onClick={() => {
                        setPreviewTemplate(tpl);
                        setPreviewZoom(0.64);
                      }}
                    >
                      <Eye size={14} /> Preview
                    </Button>
                    <Button
                      variant="primary"
                      style={{ justifyContent: "center", fontSize: 12.5, padding: "7px 8px" }}
                      onClick={() => handleEditDesign(tpl)}
                    >
                      <PenTool size={14} /> Edit Design
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* CREATE TEMPLATE MODAL */}
      {createOpen && (
        <div className="tpl-modal-backdrop">
          <div className="tpl-modal" style={{ maxWidth: 480 }}>
            <div className="tpl-modal-head">
              <h3>Create Certificate Template</h3>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="tpl-label">Template Name <span style={{ color: "#dc2626" }}>*</span></label>
                <Input
                  value={createForm.name}
                  onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Bonafide Modern Navy"
                />
              </div>
              <div>
                <label className="tpl-label">Certificate Type <span style={{ color: "#dc2626" }}>*</span></label>
                <Select
                  value={createForm.certificateType}
                  onChange={(e) =>
                    setCreateForm((f) => ({
                      ...f,
                      certificateType: e.target.value,
                      sourceTemplateId: "",
                    }))
                  }
                >
                  {CERTIFICATE_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </Select>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label className="tpl-label">Paper Size</label>
                  <Select
                    value={createForm.paperSize}
                    onChange={(e) => setCreateForm((f) => ({ ...f, paperSize: e.target.value }))}
                  >
                    {PAPER_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="tpl-label">Orientation</label>
                  <Select
                    value={createForm.orientation}
                    onChange={(e) => setCreateForm((f) => ({ ...f, orientation: e.target.value }))}
                  >
                    {ORIENTATIONS.map((o) => <option key={o} value={o}>{o}</option>)}
                  </Select>
                </div>
              </div>
              <div>
                <label className="tpl-label">Start From</label>
                <Select
                  value={createForm.startFrom}
                  onChange={(e) =>
                    setCreateForm((f) => ({
                      ...f,
                      startFrom: e.target.value,
                      sourceTemplateId: e.target.value === "EXISTING" ? compatibleExistingTemplates[0]?.id || "" : "",
                    }))
                  }
                >
                  <option value="BLANK">Blank Template</option>
                  <option value="EXISTING">Existing Template</option>
                </Select>
              </div>
              {createForm.startFrom === "EXISTING" && (
                <div>
                  <label className="tpl-label">Select Existing Template</label>
                  <Select
                    value={createForm.sourceTemplateId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, sourceTemplateId: e.target.value }))}
                  >
                    <option value="">Choose template</option>
                    {compatibleExistingTemplates.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </Select>
                </div>
              )}
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#334155", cursor: "pointer", marginTop: 2 }}>
                <input
                  type="checkbox"
                  checked={createForm.isDefault}
                  onChange={(e) => setCreateForm((f) => ({ ...f, isDefault: e.target.checked }))}
                />
                Set as Default template for {CERTIFICATE_TYPE_LABELS[createForm.certificateType] || "this type"}
              </label>

              {createError && (
                <div style={{ padding: "8px 10px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: 12.5 }}>
                  {createError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 6 }}>
                <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit">Create Template</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL */}
      {previewTemplate && (
        <div className="tpl-modal-backdrop" onClick={() => setPreviewTemplate(null)}>
          <div
            className="tpl-modal"
            style={{ maxWidth: 940, width: "95vw", height: "90vh", display: "flex", flexDirection: "column" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tpl-modal-head">
              <div>
                <h3 style={{ margin: 0 }}>{previewTemplate.name}</h3>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  {CERTIFICATE_TYPE_LABELS[previewTemplate.certificateType]} · {previewTemplate.paperSize} · {previewTemplate.orientation}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button type="button" className="tpl-icon-btn" title="Zoom Out" onClick={() => setPreviewZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}>
                  <ZoomOut size={15} />
                </button>
                <span style={{ fontSize: 12, fontWeight: 600, color: "#475569", minWidth: 40, textAlign: "center" }}>
                  {Math.round(previewZoom * 100)}%
                </span>
                <button type="button" className="tpl-icon-btn" title="Zoom In" onClick={() => setPreviewZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}>
                  <ZoomIn size={15} />
                </button>
                <button type="button" className="tpl-icon-btn" title="Fit to Screen" onClick={handleFitPreview}>
                  <Maximize2 size={14} /> Fit
                </button>
                <Button variant="primary" style={{ padding: "6px 10px", fontSize: 12.5 }} onClick={() => handleEditDesign(previewTemplate)}>
                  <PenTool size={13} /> Edit Design
                </Button>
                <Button variant="secondary" style={{ padding: "6px 10px", fontSize: 12.5 }} onClick={() => setPreviewTemplate(null)}>
                  Close
                </Button>
              </div>
            </div>
            <div
              ref={previewWrapRef}
              style={{
                flex: 1,
                overflow: "auto",
                background: "#e2e8f0",
                padding: 24,
                display: "flex",
                justifyContent: "center",
                alignItems: "flex-start",
              }}
            >
              <div style={{ boxShadow: "0 14px 36px rgba(15,23,42,0.2)", background: "#fff" }}>
                <CertificateTemplatePreview
                  template={previewTemplate}
                  school={activeSchool}
                  branch={activeBranch}
                  scale={previewZoom}
                  showSampleWatermark={true}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RENAME MODAL */}
      {renameTarget && (
        <div className="tpl-modal-backdrop">
          <div className="tpl-modal" style={{ maxWidth: 400 }}>
            <div className="tpl-modal-head">
              <h3>Rename Template</h3>
              <button type="button" onClick={() => setRenameTarget(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleRenameSubmit} style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="tpl-label">New Template Name</label>
                <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} autoFocus />
              </div>
              {renameError && <div style={{ color: "#b91c1c", fontSize: 12.5 }}>{renameError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" type="button" onClick={() => setRenameTarget(null)}>Cancel</Button>
                <Button variant="primary" type="submit">Save Name</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DUPLICATE MODAL */}
      {dupTarget && (
        <div className="tpl-modal-backdrop">
          <div className="tpl-modal" style={{ maxWidth: 400 }}>
            <div className="tpl-modal-head">
              <h3>Duplicate Template</h3>
              <button type="button" onClick={() => setDupTarget(null)}><X size={18} /></button>
            </div>
            <form onSubmit={handleDupSubmit} style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="tpl-label">Name for Duplicate</label>
                <Input value={dupValue} onChange={(e) => setDupValue(e.target.value)} autoFocus />
              </div>
              {dupError && <div style={{ color: "#b91c1c", fontSize: 12.5 }}>{dupError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" type="button" onClick={() => setDupTarget(null)}>Cancel</Button>
                <Button variant="primary" type="submit">Duplicate</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ARCHIVE CONFIRMATION MODAL */}
      {archiveTarget && (
        <div className="tpl-modal-backdrop">
          <div className="tpl-modal" style={{ maxWidth: 420 }}>
            <div className="tpl-modal-head">
              <h3>Archive Template</h3>
              <button type="button" onClick={() => setArchiveTarget(null)}><X size={18} /></button>
            </div>
            <div style={{ padding: "16px 20px", fontSize: 13.5, color: "#334155" }}>
              Archive <strong>{archiveTarget.name}</strong>? It will be hidden from certificate generation dropdowns but never permanently deleted. You can restore it anytime.
            </div>
            <div style={{ padding: "12px 20px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8, background: "#f8fafc" }}>
              <Button variant="secondary" onClick={() => setArchiveTarget(null)}>Cancel</Button>
              <Button variant="primary" style={{ background: "#b91c1c" }} onClick={handleConfirmArchive}>Archive Template</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .tpl-menu-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border: none;
          background: transparent;
          border-radius: 6px;
          font-size: 13px;
          color: #1e293b;
          cursor: pointer;
          text-align: left;
          width: 100%;
        }
        .tpl-menu-item:hover { background: #f1f5f9; }
        .tpl-modal-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 16px;
        }
        .tpl-modal {
          background: #fff;
          border-radius: 14px;
          width: 100%;
          box-shadow: 0 20px 50px rgba(15,23,42,0.22);
          overflow: hidden;
        }
        .tpl-modal-head {
          padding: 14px 20px;
          border-bottom: 1px solid #e2e8f0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .tpl-modal-head h3 { margin: 0; font-size: 16px; font-weight: 700; color: #17365d; }
        .tpl-modal-head > button { background: transparent; border: none; cursor: pointer; color: #64748b; }
        .tpl-label { display: block; font-size: 12.5px; font-weight: 600; color: #334155; margin-bottom: 5px; }
        .tpl-icon-btn {
          border: 1px solid #cbd5e1;
          background: #fff;
          border-radius: 6px;
          padding: 5px 8px;
          cursor: pointer;
          color: #334155;
          font-size: 12px;
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        @media (max-width: 1280px) {
          .tpl-gallery-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
        }
        @media (max-width: 720px) {
          .tpl-gallery-grid { grid-template-columns: 1fr !important; }
          .tpl-filter-row { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}
