import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  IdCard,
  LayoutGrid,
  Pencil,
  PenTool,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Star,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import {
  DEFAULT_DIMENSIONS,
  createIdCardFormat,
  toggleIdCardFormatActive,
  updateIdCardFormatMeta,
  useIdCardFormats,
} from "../data/idCardFormatStore.js";
import { IdCardCanvasFace } from "../components/idcard/IdCardRenderer.jsx";

const EMPTY_FORM = {
  name: "",
  orientation: "HORIZONTAL",
  widthMm: 85.6,
  heightMm: 54,
  sides: "DOUBLE",
  isDefault: false,
  active: true,
};

export default function IdFormatPage({ activeSchool, activeBranch, activeYear }) {
  const navigate = useNavigate();
  const formats = useIdCardFormats();

  const [filter, setFilter] = useState("ALL"); // ALL | ACTIVE | HORIZONTAL | VERTICAL
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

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

  const counts = useMemo(() => {
    const total = formats.length;
    const active = formats.filter((f) => f.active).length;
    const horizontal = formats.filter((f) => f.orientation === "HORIZONTAL").length;
    const vertical = formats.filter((f) => f.orientation === "VERTICAL").length;
    return { total, active, horizontal, vertical };
  }, [formats]);

  const filteredFormats = useMemo(() => {
    return formats.filter((f) => {
      if (filter === "ACTIVE") return f.active;
      if (filter === "HORIZONTAL") return f.orientation === "HORIZONTAL";
      if (filter === "VERTICAL") return f.orientation === "VERTICAL";
      return true;
    });
  }, [formats, filter]);

  function handleOrientationChange(nextOrientation) {
    const dims = DEFAULT_DIMENSIONS[nextOrientation] || DEFAULT_DIMENSIONS.HORIZONTAL;
    setForm((prev) => ({
      ...prev,
      orientation: nextOrientation,
      widthMm: dims.widthMm,
      heightMm: dims.heightMm,
    }));
  }

  function resetForm() {
    setForm({ ...EMPTY_FORM });
    setEditingId("");
    setError("");
  }

  function startEdit(fmt) {
    setEditingId(fmt.id);
    setForm({
      name: fmt.name,
      orientation: fmt.orientation,
      widthMm: fmt.widthMm,
      heightMm: fmt.heightMm,
      sides: fmt.sides,
      isDefault: Boolean(fmt.isDefault),
      active: Boolean(fmt.active),
    });
    setError("");
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        updateIdCardFormatMeta(editingId, form);
        setToast(`Updated "${form.name.trim()}". Existing design preserved.`);
      } else {
        const created = createIdCardFormat(form);
        setToast(`Created ID format "${created.name}".`);
      }
      resetForm();
      setFormOpen(false);
    } catch (err) {
      setError(err.message || "Could not save format.");
    }
  }

  function handleToggleActive(fmt) {
    setError("");
    try {
      const updated = toggleIdCardFormatActive(fmt.id);
      setToast(`${updated.name} is now ${updated.active ? "Active" : "Inactive"}.`);
    } catch (err) {
      setToast(err.message);
    }
  }

  function handleOpenDesigner(fmt) {
    navigate(`/workspace/students/id-cards/designer?formatId=${encodeURIComponent(fmt.id)}`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            ID Card Formats
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {schoolCtx.branchName} · Academic Year {schoolCtx.yearName}
          </p>
        </div>

        <Button
          variant="primary"
          icon={<Plus size={16} />}
          onClick={() => {
            if (editingId) resetForm();
            setFormOpen((v) => !v);
          }}
        >
          {formOpen && !editingId ? "Close Form" : "New Format"}
        </Button>
      </div>

      {/* 4 Dynamic Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
        {[
          { id: "ALL", label: "Total Formats", value: counts.total, bg: "var(--primary-soft)", color: "var(--primary)", border: "var(--primary)", Icon: LayoutGrid },
          { id: "ACTIVE", label: "Active Formats", value: counts.active, bg: "var(--success-bg)", color: "var(--success)", border: "var(--success)", Icon: CheckCircle2 },
          { id: "HORIZONTAL", label: "Horizontal", value: counts.horizontal, bg: "var(--indigo-bg)", color: "var(--indigo)", border: "var(--indigo)", Icon: RectangleHorizontal },
          { id: "VERTICAL", label: "Vertical", value: counts.vertical, bg: "var(--warning-bg)", color: "var(--warning)", border: "var(--warning)", Icon: RectangleVertical },
        ].map(({ id, label, value, bg, color, border, Icon }) => {
          const isSelected = filter === id;
          return (
            <button
              key={id}
              type="button"
              className="ps-kpi-card clickable"
              onClick={() => setFilter(id)}
              style={{
                cursor: "pointer",
                padding: "16px 18px",
                alignItems: "center",
                borderColor: isSelected ? border : "var(--border)",
                boxShadow: isSelected ? `0 0 0 2px ${bg}, var(--shadow-md)` : "var(--shadow-sm)",
                background: isSelected ? "#F8FBFF" : "#ffffff",
              }}
            >
              <div>
                <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
                <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                  {value}
                </div>
              </div>
              <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
                <Icon size={20} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Collapsible New / Edit Format Card */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => setFormOpen((v) => !v)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 18px",
            background: formOpen ? "#F8FBFF" : "#FFFFFF",
            border: 0,
            borderBottom: formOpen ? "1px solid var(--border)" : "none",
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>
            <Plus size={16} style={{ color: "var(--primary)" }} />
            {editingId ? "Edit ID Format" : "New Format"}
          </span>
          {formOpen ? <ChevronUp size={18} color="var(--text-secondary)" /> : <ChevronDown size={18} color="var(--text-secondary)" />}
        </button>

        {formOpen && (
          <form onSubmit={handleSubmit} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 5, gridColumn: "span 1" }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Format Name *</span>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Senior Wing ID"
                  required
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Orientation</span>
                <Select value={form.orientation} onChange={(e) => handleOrientationChange(e.target.value)}>
                  <option value="HORIZONTAL">Horizontal (85.6 × 54 mm)</option>
                  <option value="VERTICAL">Vertical (54 × 85.6 mm)</option>
                </Select>
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Width (mm) *</span>
                <Input
                  type="number"
                  step="0.1"
                  min="1"
                  value={form.widthMm}
                  onChange={(e) => setForm((p) => ({ ...p, widthMm: e.target.value }))}
                  required
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Height (mm) *</span>
                <Input
                  type="number"
                  step="0.1"
                  min="1"
                  value={form.heightMm}
                  onChange={(e) => setForm((p) => ({ ...p, heightMm: e.target.value }))}
                  required
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Sides</span>
                <Select value={form.sides} onChange={(e) => setForm((p) => ({ ...p, sides: e.target.value }))}>
                  <option value="DOUBLE">Double-sided</option>
                  <option value="SINGLE">Single-sided</option>
                </Select>
              </label>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, paddingTop: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 500, color: "var(--heading)", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={form.isDefault}
                    onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked, active: e.target.checked ? true : p.active }))}
                    style={{ width: 16, height: 16, accentColor: "var(--primary)" }}
                  />
                  Set as Default Format
                </label>

                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 500, color: "var(--heading)", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={form.active}
                    onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked, isDefault: !e.target.checked ? false : p.isDefault }))}
                    style={{ width: 16, height: 16, accentColor: "var(--primary)" }}
                  />
                  Active
                </label>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {editingId && (
                  <Button type="button" variant="ghost" onClick={() => { resetForm(); setFormOpen(false); }}>
                    Cancel
                  </Button>
                )}
                <Button type="button" variant="secondary" icon={<RotateCcw size={14} />} onClick={resetForm}>
                  Reset
                </Button>
                <Button type="submit" variant="primary" icon={<IdCard size={15} />}>
                  {editingId ? "Save Changes" : "Create Format"}
                </Button>
              </div>
            </div>

            {error && (
              <div style={{ padding: "9px 12px", borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 13, fontWeight: 500 }}>
                {error}
              </div>
            )}
          </form>
        )}
      </section>

      {/* Saved Formats Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>
            Saved Formats ({filteredFormats.length})
          </h2>
          {filter !== "ALL" && (
            <Button size="sm" variant="ghost" onClick={() => setFilter("ALL")}>
              Show All Formats
            </Button>
          )}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Preview</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Format Name</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Orientation</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Size (mm)</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Sides</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Status</th>
                <th style={{ textAlign: "right", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFormats.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No ID card formats match this filter.
                  </td>
                </tr>
              ) : (
                filteredFormats.map((fmt) => {
                  const thumbScale = fmt.orientation === "VERTICAL" ? 0.9 : 1.05;
                  return (
                    <tr key={fmt.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "12px 16px", width: 120 }}>
                        <div
                          onClick={() => handleOpenDesigner(fmt)}
                          title="Open in Design Editor"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 4,
                            borderRadius: 6,
                            background: "#F8FAFC",
                            border: "1px solid var(--border)",
                            cursor: "pointer",
                          }}
                        >
                          <IdCardCanvasFace
                            format={fmt}
                            side="front"
                            schoolCtx={schoolCtx}
                            scalePxPerMm={thumbScale}
                            showShadow={false}
                            borderRadiusMm={1.6}
                          />
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <strong style={{ color: "var(--heading)", fontSize: 14 }}>{fmt.name}</strong>
                          {fmt.isDefault && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                                padding: "2px 8px",
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 700,
                                background: "var(--primary-soft)",
                                color: "var(--primary)",
                                border: "1px solid var(--primary-light)",
                              }}
                            >
                              <Star size={11} fill="currentColor" /> Default
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", color: "var(--text-primary)" }}>
                        {fmt.orientation === "VERTICAL" ? "Vertical" : "Horizontal"}
                      </td>
                      <td style={{ padding: "12px 14px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                        {fmt.widthMm} × {fmt.heightMm}
                      </td>
                      <td style={{ padding: "12px 14px", color: "var(--text-primary)" }}>
                        {fmt.sides === "SINGLE" ? "Single" : "Double"}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(fmt)}
                          title="Click to toggle status"
                          style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}
                        >
                          <StatusBadge tone={fmt.active ? "success" : "neutral"}>
                            {fmt.active ? "Active" : "Inactive"}
                          </StatusBadge>
                        </button>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Button size="sm" variant="secondary" icon={<Pencil size={13} />} onClick={() => startEdit(fmt)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="primary" icon={<PenTool size={13} />} onClick={() => handleOpenDesigner(fmt)}>
                            Design
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
