import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ClipboardList,
  FileCheck2,
  FileSliders,
  GripVertical,
  IndianRupee,
  Info,
  Layers,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
  useDialog,
} from "../components/ui/index.js";
import {
  STANDARD_FIVE_DOCUMENTS,
  getAdmissionSettings,
  saveAdmissionSettings,
} from "../data/admissionSettingsStore.js";
import {
  resolveApplicableActiveYear,
  resolveViewedYear,
} from "../utils/academicScope.js";

const FIELD_TYPES = ["Text", "Number", "Date", "Dropdown"];
const DOC_FORMATS = ["PDF", "JPG", "JPEG", "PNG"];

function BlueToggle({ checked, onChange, disabled = false, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`toggle ${checked ? "toggle-on" : ""}`}
      style={{
        opacity: disabled ? 0.45 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
        flexShrink: 0,
      }}
    >
      <span />
    </button>
  );
}

function CollapsibleCard({ title, icon, open, onToggle, badge, headerRight, children }) {
  return (
    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          padding: "14px 18px",
          background: open ? "var(--surface-secondary)" : "#ffffff",
          borderBottom: open ? "1px solid var(--border)" : "none",
        }}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            border: 0,
            background: "transparent",
            padding: 0,
            cursor: "pointer",
            textAlign: "left",
            flex: 1,
            minWidth: 0,
          }}
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "var(--primary-soft)",
              color: "var(--primary)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {icon}
          </span>
          <span style={{ fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>{title}</span>
          {badge}
          <ChevronDown
            size={16}
            style={{
              color: "var(--text-secondary)",
              marginLeft: 4,
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.15s ease",
            }}
          />
        </button>
        {headerRight}
      </div>
      {open && <div style={{ padding: 18 }}>{children}</div>}
    </section>
  );
}

export default function AdmissionSettingsPage({
  activeSchool,
  activeBranch,
  academicYears = [],
  selectedYear,
  classes = [],
}) {
  const navigate = useNavigate();
  const { confirm } = useDialog();

  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const branchId = activeBranch?.id || "main-campus";
  const schoolId = activeSchool?.id || "school-greenwood";

  const applicableActiveYear = useMemo(
    () => resolveApplicableActiveYear(academicYears, branchId),
    [academicYears, branchId]
  );
  const viewedYear = useMemo(
    () => resolveViewedYear(academicYears, selectedYear?.id, branchId),
    [academicYears, selectedYear?.id, branchId]
  );

  const classNames = useMemo(() => {
    const names = classes.map((c) => c.className || c.name).filter(Boolean);
    return names.length ? names : ["Nursery", "LKG", "UKG", "Class 1", "Class 2"];
  }, [classes]);

  const [selectedClass, setSelectedClass] = useState(() => classNames[0] || "Class 1");

  const scope = useMemo(
    () => ({
      schoolId,
      branchId,
      academicYearId: viewedYear?.id || "ay-2026-27",
      className: selectedClass,
    }),
    [schoolId, branchId, viewedYear?.id, selectedClass]
  );

  const [savedSnapshot, setSavedSnapshot] = useState(() => getAdmissionSettings(scope));
  const [draft, setDraft] = useState(() => getAdmissionSettings(scope));
  const [isDirty, setIsDirty] = useState(false);

  // Sync draft when scope changes (school/branch/year/class)
  useEffect(() => {
    const loaded = getAdmissionSettings(scope);
    setSavedSnapshot(loaded);
    setDraft(loaded);
    setIsDirty(false);
    setAddingField(false);
    setEditingFieldId(null);
    setAddingDoc(false);
  }, [scope.schoolId, scope.branchId, scope.academicYearId, scope.className]);

  // All 5 sections expanded by default, independently collapsible
  const [openSections, setOpenSections] = useState({
    fields: true,
    documents: true,
    exams: true,
    approvals: true,
    fees: true,
  });

  // Inline Add / Edit Custom Field state
  const [addingField, setAddingField] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState(null);
  const [fieldDraft, setFieldDraft] = useState({ name: "", type: "Text", options: "", required: false });
  const [fieldError, setFieldError] = useState("");
  const [dragFieldIndex, setDragFieldIndex] = useState(null);

  // Inline Add Document state
  const [addingDoc, setAddingDoc] = useState(false);
  const [docDraft, setDocDraft] = useState({ name: "", formats: ["PDF", "JPG"], required: true });
  const [docError, setDocError] = useState("");
  const [dragDocIndex, setDragDocIndex] = useState(null);

  // Validation errors for exam marks / fees
  const [examMarksError, setExamMarksError] = useState("");
  const [feeErrors, setFeeErrors] = useState({ formFee: "", admissionFee: "" });

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const updateDraft = (updater) => {
    setDraft((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      return next;
    });
    setIsDirty(true);
  };

  if (!applicableActiveYear) {
    return (
      <div className="ps-card" style={{ textAlign: "center", padding: "48px 24px" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: "var(--primary-soft)",
            color: "var(--primary)",
            display: "grid",
            placeItems: "center",
            margin: "0 auto 14px",
          }}
        >
          <ClipboardList size={22} />
        </div>
        <h2 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 700, color: "var(--heading)" }}>
          Add an academic year
        </h2>
        <p style={{ margin: "0 auto 18px", maxWidth: 420, fontSize: 14, color: "var(--text-secondary)" }}>
          Create and activate an academic year for {activeBranch?.name || "this branch"} before configuring admission settings.
        </p>
        <Button variant="primary" icon={<ArrowRight size={15} />} onClick={() => navigate("/workspace/academic-years")}>
          Go to Academic Years
        </Button>
      </div>
    );
  }

  async function handleClassChange(nextClass) {
    if (nextClass === selectedClass) return;
    if (isDirty) {
      const ok = await confirm({
        title: "Discard unsaved changes?",
        message: `You have unsaved changes for ${selectedClass}. Switching to ${nextClass} will discard them.`,
        confirmLabel: "Discard & Switch",
        tone: "danger",
      });
      if (!ok) return;
    }
    setSelectedClass(nextClass);
  }

  // --- Custom Field Handlers ---
  function startAddField() {
    setEditingFieldId(null);
    setFieldDraft({ name: "", type: "Text", options: "", required: false });
    setFieldError("");
    setAddingField(true);
  }

  function startEditField(f) {
    setAddingField(false);
    setEditingFieldId(f.id);
    setFieldDraft({ name: f.name, type: f.type, options: f.options || "", required: Boolean(f.required) });
    setFieldError("");
  }

  function saveFieldRow() {
    const cleanName = fieldDraft.name.trim();
    if (!cleanName) {
      setFieldError("Field name is required.");
      return;
    }
    const duplicate = draft.customFields.find(
      (f) => f.name.trim().toLowerCase() === cleanName.toLowerCase() && f.id !== editingFieldId
    );
    if (duplicate) {
      setFieldError(`"${cleanName}" already exists for this class.`);
      return;
    }
    if (fieldDraft.type === "Dropdown" && !fieldDraft.options.trim()) {
      setFieldError("Enter comma-separated dropdown options.");
      return;
    }

    if (editingFieldId) {
      updateDraft((prev) => ({
        ...prev,
        customFields: prev.customFields.map((f) =>
          f.id === editingFieldId
            ? { ...f, name: cleanName, type: fieldDraft.type, options: fieldDraft.options.trim(), required: fieldDraft.required }
            : f
        ),
      }));
      setEditingFieldId(null);
    } else {
      updateDraft((prev) => ({
        ...prev,
        customFields: [
          ...prev.customFields,
          {
            id: `cf-${Date.now()}`,
            name: cleanName,
            type: fieldDraft.type,
            options: fieldDraft.options.trim(),
            required: fieldDraft.required,
          },
        ],
      }));
      setAddingField(false);
    }
    setFieldError("");
  }

  function handleFieldDrop(targetIdx) {
    if (dragFieldIndex === null || dragFieldIndex === targetIdx) return;
    updateDraft((prev) => {
      const next = [...prev.customFields];
      const [moved] = next.splice(dragFieldIndex, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, customFields: next };
    });
    setDragFieldIndex(null);
  }

  // --- Document Requirements Handlers ---
  function startAddDoc() {
    setDocDraft({ name: "", formats: ["PDF", "JPG"], required: true });
    setDocError("");
    setAddingDoc(true);
  }

  function toggleDraftDocFormat(fmt) {
    setDocDraft((prev) => {
      const exists = prev.formats.includes(fmt);
      const next = exists ? prev.formats.filter((x) => x !== fmt) : [...prev.formats, fmt];
      return { ...prev, formats: next };
    });
  }

  function saveNewDocument() {
    const cleanName = docDraft.name.trim();
    if (!cleanName) {
      setDocError("Document name is required.");
      return;
    }
    if (docDraft.formats.length === 0) {
      setDocError("Select at least one allowed format.");
      return;
    }
    const duplicate = draft.documents.find((d) => d.name.trim().toLowerCase() === cleanName.toLowerCase());
    if (duplicate) {
      setDocError(`"${cleanName}" is already in the document list.`);
      return;
    }
    updateDraft((prev) => ({
      ...prev,
      documents: [
        ...prev.documents,
        {
          id: `doc-${Date.now()}`,
          name: cleanName,
          formats: [...docDraft.formats],
          required: Boolean(docDraft.required),
        },
      ],
    }));
    setAddingDoc(false);
    setDocError("");
  }

  function toggleExistingDocFormat(docId, fmt) {
    updateDraft((prev) => ({
      ...prev,
      documents: prev.documents.map((d) => {
        if (d.id !== docId) return d;
        const exists = d.formats.includes(fmt);
        if (exists && d.formats.length === 1) return d; // keep at least 1 format
        return {
          ...d,
          formats: exists ? d.formats.filter((x) => x !== fmt) : [...d.formats, fmt],
        };
      }),
    }));
  }

  function loadStandardFiveDocuments() {
    updateDraft((prev) => ({
      ...prev,
      documents: STANDARD_FIVE_DOCUMENTS.map((d) => ({ ...d, formats: [...d.formats] })),
    }));
    showToast("Standard 5 documents loaded.");
  }

  function handleDocDrop(targetIdx) {
    if (dragDocIndex === null || dragDocIndex === targetIdx) return;
    updateDraft((prev) => {
      const next = [...prev.documents];
      const [moved] = next.splice(dragDocIndex, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, documents: next };
    });
    setDragDocIndex(null);
  }

  // --- Save & Cancel ---
  function handleSaveSettings() {
    let valid = true;
    if (draft.entranceExamEnabled && (!Number.isFinite(Number(draft.examMaximumScore)) || Number(draft.examMaximumScore) <= 0)) {
      setExamMarksError("Maximum marks must be a positive number.");
      valid = false;
    } else {
      setExamMarksError("");
    }

    const fErr = { formFee: "", admissionFee: "" };
    if (Number(draft.formFee) < 0 || !Number.isFinite(Number(draft.formFee))) {
      fErr.formFee = "Registration fee cannot be negative.";
      valid = false;
    }
    if (Number(draft.admissionFee) < 0 || !Number.isFinite(Number(draft.admissionFee))) {
      fErr.admissionFee = "Admission fee cannot be negative.";
      valid = false;
    }
    setFeeErrors(fErr);
    if (!valid) return;

    const saved = saveAdmissionSettings(scope, draft);
    setSavedSnapshot(saved);
    setDraft(saved);
    setIsDirty(false);
    showToast(`Admission settings saved for ${selectedClass}.`);
  }

  function handleCancel() {
    setDraft(savedSnapshot);
    setIsDirty(false);
    setAddingField(false);
    setEditingFieldId(null);
    setAddingDoc(false);
    setExamMarksError("");
    setFeeErrors({ formFee: "", admissionFee: "" });
    showToast("Reverted to last saved settings.");
  }

  const yearStatusLabel = viewedYear?.isActive ? "Active" : viewedYear?.startDate > new Date().toISOString().slice(0, 10) ? "Upcoming" : "Inactive";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Admission Settings
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, fontSize: 13.5, color: "var(--text-secondary)", flexWrap: "wrap" }}>
            <span>{activeBranch?.name || "Main Campus"}</span>
            <span>/</span>
            <span>{viewedYear?.name || "2026-2027"}</span>
            <span>/</span>
            <StatusBadge tone={viewedYear?.isActive ? "blue" : "amber"}>{yearStatusLabel}</StatusBadge>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: "var(--heading)" }} htmlFor="settings-class-select">
            Class
          </label>
          <Select
            id="settings-class-select"
            value={selectedClass}
            onChange={(e) => handleClassChange(e.target.value)}
            style={{ minWidth: 160 }}
          >
            {classNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </Select>
        </div>
      </div>

      {/* Two-Column Layout (55% Left / 45% Right) */}
      <div className="ps-settings-grid">
        {/* LEFT COLUMN (55%) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          {/* 3. APPLICATION FORM FIELDS */}
          <CollapsibleCard
            title="Application Form Fields"
            icon={<FileSliders size={17} />}
            open={openSections.fields}
            onToggle={() => setOpenSections((p) => ({ ...p, fields: !p.fields }))}
            badge={<StatusBadge tone="blue">{draft.customFields.length}</StatusBadge>}
            headerRight={
              <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={startAddField}>
                Add Field
              </Button>
            }
          >
            <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 10 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ width: 34, padding: "9px 8px" }} />
                    <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Field Name</th>
                    <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Type</th>
                    <th style={{ textAlign: "center", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Required</th>
                    <th style={{ textAlign: "right", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.customFields.map((field, index) => {
                    const isEditing = editingFieldId === field.id;
                    if (isEditing) {
                      return (
                        <tr key={field.id} style={{ background: "var(--primary-soft)", borderBottom: "1px solid var(--border)" }}>
                          <td colSpan={5} style={{ padding: 12 }}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8, alignItems: "end" }}>
                              <FormField label="Field Name">
                                <Input
                                  value={fieldDraft.name}
                                  onChange={(e) => setFieldDraft((p) => ({ ...p, name: e.target.value }))}
                                />
                              </FormField>
                              <FormField label="Field Type">
                                <Select
                                  value={fieldDraft.type}
                                  onChange={(e) => setFieldDraft((p) => ({ ...p, type: e.target.value }))}
                                >
                                  {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                </Select>
                              </FormField>
                              {fieldDraft.type === "Dropdown" && (
                                <FormField label="Dropdown Options">
                                  <Input
                                    value={fieldDraft.options}
                                    onChange={(e) => setFieldDraft((p) => ({ ...p, options: e.target.value }))}
                                    placeholder="Option 1, Option 2"
                                  />
                                </FormField>
                              )}
                              <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 6 }}>
                                <BlueToggle
                                  checked={fieldDraft.required}
                                  onChange={(v) => setFieldDraft((p) => ({ ...p, required: v }))}
                                  label="Required field"
                                />
                                <span style={{ fontSize: 13, fontWeight: 600 }}>Required</span>
                              </div>
                            </div>
                            {fieldError && <div className="ps-field-error" style={{ marginTop: 6 }}>{fieldError}</div>}
                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 10 }}>
                              <Button size="sm" variant="ghost" onClick={() => setEditingFieldId(null)}>Cancel</Button>
                              <Button size="sm" variant="primary" onClick={saveFieldRow}>Save</Button>
                            </div>
                          </td>
                        </tr>
                      );
                    }
                    return (
                      <tr
                        key={field.id}
                        draggable
                        onDragStart={() => setDragFieldIndex(index)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleFieldDrop(index)}
                        style={{ borderBottom: "1px solid var(--border)", background: "#ffffff" }}
                      >
                        <td style={{ padding: "10px 8px", color: "var(--text-muted)", cursor: "grab" }}>
                          <GripVertical size={15} />
                        </td>
                        <td style={{ padding: "10px" }}>
                          <strong style={{ color: "var(--heading)" }}>{field.name}</strong>
                          {field.type === "Dropdown" && field.options && (
                            <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{field.options}</div>
                          )}
                        </td>
                        <td style={{ padding: "10px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone="neutral">{field.type}</StatusBadge>
                        </td>
                        <td style={{ padding: "10px", textAlign: "center" }}>
                          <BlueToggle
                            checked={field.required}
                            label={`Require ${field.name}`}
                            onChange={(val) =>
                              updateDraft((prev) => ({
                                ...prev,
                                customFields: prev.customFields.map((f) =>
                                  f.id === field.id ? { ...f, required: val } : f
                                ),
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: "10px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 4 }}>
                            <Button size="sm" variant="ghost" aria-label={`Edit ${field.name}`} icon={<Pencil size={13} />} onClick={() => startEditField(field)} />
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Remove ${field.name}`}
                              icon={<Trash2 size={13} />}
                              style={{ color: "var(--danger)" }}
                              onClick={() =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  customFields: prev.customFields.filter((f) => f.id !== field.id),
                                }))
                              }
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {addingField && (
                    <tr style={{ background: "var(--primary-soft)", borderBottom: "1px solid var(--border)" }}>
                      <td colSpan={5} style={{ padding: 12 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 8, alignItems: "end" }}>
                          <FormField label="Field Name">
                            <Input
                              value={fieldDraft.name}
                              onChange={(e) => setFieldDraft((p) => ({ ...p, name: e.target.value }))}
                              placeholder="e.g. Blood Group Note"
                            />
                          </FormField>
                          <FormField label="Field Type">
                            <Select
                              value={fieldDraft.type}
                              onChange={(e) => setFieldDraft((p) => ({ ...p, type: e.target.value }))}
                            >
                              {FIELD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                            </Select>
                          </FormField>
                          {fieldDraft.type === "Dropdown" && (
                            <FormField label="Dropdown Options">
                              <Input
                                value={fieldDraft.options}
                                onChange={(e) => setFieldDraft((p) => ({ ...p, options: e.target.value }))}
                                placeholder="Option A, Option B"
                              />
                            </FormField>
                          )}
                          <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 6 }}>
                            <BlueToggle
                              checked={fieldDraft.required}
                              onChange={(v) => setFieldDraft((p) => ({ ...p, required: v }))}
                              label="Required new field"
                            />
                            <span style={{ fontSize: 13, fontWeight: 600 }}>Required</span>
                          </div>
                        </div>
                        {fieldError && <div className="ps-field-error" style={{ marginTop: 6 }}>{fieldError}</div>}
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 10 }}>
                          <Button size="sm" variant="ghost" onClick={() => setAddingField(false)}>Cancel</Button>
                          <Button size="sm" variant="primary" onClick={saveFieldRow}>Save Field</Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CollapsibleCard>

          {/* 4. DOCUMENT REQUIREMENTS */}
          <CollapsibleCard
            title="Document Requirements"
            icon={<FileCheck2 size={17} />}
            open={openSections.documents}
            onToggle={() => setOpenSections((p) => ({ ...p, documents: !p.documents }))}
            badge={<StatusBadge tone="blue">{draft.documents.length}</StatusBadge>}
            headerRight={
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={loadStandardFiveDocuments}>
                  Load Standard 5 Documents
                </Button>
                <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={startAddDoc}>
                  Add Document
                </Button>
              </div>
            }
          >
            <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 10 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ width: 34, padding: "9px 8px" }} />
                    <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Document Name</th>
                    <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Allowed Formats</th>
                    <th style={{ textAlign: "center", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Required</th>
                    <th style={{ textAlign: "right", padding: "9px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.documents.map((doc, index) => (
                    <tr
                      key={doc.id}
                      draggable
                      onDragStart={() => setDragDocIndex(index)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleDocDrop(index)}
                      style={{ borderBottom: "1px solid var(--border)", background: "#ffffff" }}
                    >
                      <td style={{ padding: "10px 8px", color: "var(--text-muted)", cursor: "grab" }}>
                        <GripVertical size={15} />
                      </td>
                      <td style={{ padding: "8px 10px", minWidth: 165 }}>
                        <Input
                          value={doc.name}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              documents: prev.documents.map((d) =>
                                d.id === doc.id ? { ...d, name: e.target.value } : d
                              ),
                            }))
                          }
                          style={{ padding: "6px 9px", fontSize: 13.5, fontWeight: 600 }}
                        />
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                          {DOC_FORMATS.map((fmt) => {
                            const selected = doc.formats.includes(fmt);
                            return (
                              <button
                                key={fmt}
                                type="button"
                                onClick={() => toggleExistingDocFormat(doc.id, fmt)}
                                style={{
                                  padding: "3px 7px",
                                  borderRadius: 6,
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  border: selected ? "1px solid var(--primary)" : "1px solid var(--border)",
                                  background: selected ? "var(--primary-soft)" : "#ffffff",
                                  color: selected ? "var(--primary)" : "var(--text-secondary)",
                                }}
                              >
                                {fmt}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td style={{ padding: "10px", textAlign: "center" }}>
                        <BlueToggle
                          checked={doc.required}
                          label={`Require ${doc.name}`}
                          onChange={(val) =>
                            updateDraft((prev) => ({
                              ...prev,
                              documents: prev.documents.map((d) =>
                                d.id === doc.id ? { ...d, required: val } : d
                              ),
                            }))
                          }
                        />
                      </td>
                      <td style={{ padding: "10px", textAlign: "right" }}>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${doc.name}`}
                          icon={<Trash2 size={14} />}
                          style={{ color: "var(--danger)" }}
                          onClick={() =>
                            updateDraft((prev) => ({
                              ...prev,
                              documents: prev.documents.filter((d) => d.id !== doc.id),
                            }))
                          }
                        />
                      </td>
                    </tr>
                  ))}

                  {addingDoc && (
                    <tr style={{ background: "var(--primary-soft)", borderBottom: "1px solid var(--border)" }}>
                      <td colSpan={5} style={{ padding: 12 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "end" }}>
                          <FormField label="Document Name">
                            <Input
                              value={docDraft.name}
                              onChange={(e) => setDocDraft((p) => ({ ...p, name: e.target.value }))}
                              placeholder="e.g. Transfer Certificate"
                            />
                          </FormField>
                          <div>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)", marginBottom: 6 }}>
                              Allowed Formats
                            </div>
                            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                              {DOC_FORMATS.map((fmt) => {
                                const selected = docDraft.formats.includes(fmt);
                                return (
                                  <button
                                    key={fmt}
                                    type="button"
                                    onClick={() => toggleDraftDocFormat(fmt)}
                                    style={{
                                      padding: "4px 9px",
                                      borderRadius: 6,
                                      fontSize: 12,
                                      fontWeight: 600,
                                      cursor: "pointer",
                                      border: selected ? "1px solid var(--primary)" : "1px solid var(--border-strong)",
                                      background: selected ? "var(--primary)" : "#ffffff",
                                      color: selected ? "#ffffff" : "var(--text-secondary)",
                                    }}
                                  >
                                    {fmt}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 6 }}>
                            <BlueToggle
                              checked={docDraft.required}
                              onChange={(v) => setDocDraft((p) => ({ ...p, required: v }))}
                              label="Required document"
                            />
                            <span style={{ fontSize: 13, fontWeight: 600 }}>Required</span>
                          </div>
                        </div>
                        {docError && <div className="ps-field-error" style={{ marginTop: 6 }}>{docError}</div>}
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 6, marginTop: 10 }}>
                          <Button size="sm" variant="ghost" onClick={() => setAddingDoc(false)}>Cancel</Button>
                          <Button size="sm" variant="primary" onClick={saveNewDocument}>Save Document</Button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CollapsibleCard>
        </div>

        {/* RIGHT COLUMN (45%) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
          {/* 5. EXAMS & INTERVIEWS */}
          <CollapsibleCard
            title="Exams & Interviews"
            icon={<ClipboardList size={17} />}
            open={openSections.exams}
            onToggle={() => setOpenSections((p) => ({ ...p, exams: !p.exams }))}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: "var(--heading)" }}>Entrance Examination</span>
                <BlueToggle
                  checked={draft.entranceExamEnabled}
                  label="Entrance Examination"
                  onChange={(val) => {
                    updateDraft((p) => ({ ...p, entranceExamEnabled: val }));
                    if (!val) setExamMarksError("");
                  }}
                />
              </div>

              {draft.entranceExamEnabled && (
                <FormField label="Maximum Marks" error={examMarksError}>
                  <Input
                    type="number"
                    min={1}
                    value={draft.examMaximumScore}
                    invalid={Boolean(examMarksError)}
                    onChange={(e) => {
                      updateDraft((p) => ({ ...p, examMaximumScore: e.target.value }));
                      setExamMarksError("");
                    }}
                  />
                </FormField>
              )}

              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: "var(--heading)" }}>Interview</span>
                <BlueToggle
                  checked={draft.interviewEnabled}
                  label="Interview"
                  onChange={(val) =>
                    updateDraft((p) => ({
                      ...p,
                      interviewEnabled: val,
                      interviewRequired: val ? p.interviewRequired : false,
                    }))
                  }
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 14, fontWeight: 500, color: draft.interviewEnabled ? "var(--text-primary)" : "var(--text-muted)" }}>
                  Interview Required
                </span>
                <BlueToggle
                  checked={draft.interviewRequired}
                  disabled={!draft.interviewEnabled}
                  label="Interview Required"
                  onChange={(val) => updateDraft((p) => ({ ...p, interviewRequired: val }))}
                />
              </div>
            </div>
          </CollapsibleCard>

          {/* 6. APPROVAL LEVELS */}
          <CollapsibleCard
            title="Approval Levels"
            icon={<Layers size={17} />}
            open={openSections.approvals}
            onToggle={() => setOpenSections((p) => ({ ...p, approvals: !p.approvals }))}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 600, color: "var(--heading)" }}>Number of Levels</span>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label="Decrease approval levels"
                  disabled={draft.approvalLevels <= 1}
                  icon={<Minus size={14} />}
                  onClick={() =>
                    updateDraft((p) => ({ ...p, approvalLevels: Math.max(1, Number(p.approvalLevels) - 1) }))
                  }
                />
                <strong style={{ minWidth: 24, textAlign: "center", fontSize: 16, color: "var(--heading)" }}>
                  {draft.approvalLevels}
                </strong>
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label="Increase approval levels"
                  icon={<Plus size={14} />}
                  onClick={() =>
                    updateDraft((p) => ({ ...p, approvalLevels: Math.min(5, Number(p.approvalLevels) + 1) }))
                  }
                />
              </div>
            </div>
          </CollapsibleCard>

          {/* 7. FEE SETTINGS */}
          <CollapsibleCard
            title="Fee Settings"
            icon={<IndianRupee size={17} />}
            open={openSections.fees}
            onToggle={() => setOpenSections((p) => ({ ...p, fees: !p.fees }))}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <FormField label="Registration Form Fee" hint="Non-refundable" error={feeErrors.formFee}>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <span style={{ position: "absolute", left: 11, fontWeight: 600, color: "var(--text-secondary)" }}>₹</span>
                  <Input
                    type="number"
                    min={0}
                    value={draft.formFee}
                    invalid={Boolean(feeErrors.formFee)}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Math.max(0, Number(e.target.value));
                      updateDraft((p) => ({ ...p, formFee: val }));
                      setFeeErrors((fe) => ({ ...fe, formFee: "" }));
                    }}
                    style={{ paddingLeft: 26 }}
                  />
                </div>
              </FormField>

              <FormField label="Admission Fee" hint="After approval" error={feeErrors.admissionFee}>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <span style={{ position: "absolute", left: 11, fontWeight: 600, color: "var(--text-secondary)" }}>₹</span>
                  <Input
                    type="number"
                    min={0}
                    value={draft.admissionFee}
                    invalid={Boolean(feeErrors.admissionFee)}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Math.max(0, Number(e.target.value));
                      updateDraft((p) => ({ ...p, admissionFee: val }));
                      setFeeErrors((fe) => ({ ...fe, admissionFee: "" }));
                    }}
                    style={{ paddingLeft: 26 }}
                  />
                </div>
              </FormField>
            </div>
          </CollapsibleCard>
        </div>
      </div>

      {/* 9. STICKY ACTION BAR */}
      <StickyActionBar
        left={
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 13.5, color: "var(--text-secondary)" }}>
            <Info size={16} style={{ color: "var(--primary)", flexShrink: 0 }} />
            <span>Changes apply to new applications only.</span>
          </span>
        }
      >
        <Button variant="secondary" onClick={handleCancel}>
          Cancel
        </Button>
        <Button variant="primary" icon={<Check size={15} />} onClick={handleSaveSettings}>
          Save Settings
        </Button>
      </StickyActionBar>
    </div>
  );
}
