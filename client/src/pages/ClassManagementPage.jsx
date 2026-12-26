import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Copy,
  Layers,
  Pencil,
  Plus,
  Save,
  Search,
  X,
} from "lucide-react";
import {
  Button,
  EmptyState,
  FieldError,
  FormField,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import {
  MOCK_ACADEMIC_YEARS,
  MOCK_BRANCHES,
} from "../data/mockDemoData.js";
import { getClassCapacityData, saveClassCapacityData } from "../data/classCapacityStore.js";

function generateRows(count, defaultCap, existing = []) {
  const safeCount = Math.max(1, Math.min(26, Number(count) || 1));
  const safeCap = Math.max(1, Number(defaultCap) || 60);
  const rows = [];
  for (let i = 0; i < safeCount; i += 1) {
    if (existing[i]) {
      rows.push(existing[i]);
    } else {
      rows.push({
        id: null,
        name: String.fromCharCode(65 + i),
        capacity: safeCap,
        customCapacity: false,
        enrolled: 0,
      });
    }
  }
  return rows;
}

export default function ClassManagementPage({ years = [], activeYearId = "", branches: propBranches = [], activeBranchId = "" }) {
  const availableYears = years.length ? years : MOCK_ACADEMIC_YEARS;
  const defaultYearId = useMemo(
    () => activeYearId || availableYears.find((y) => y.isActive)?.id || availableYears[0]?.id || "",
    [activeYearId, availableYears]
  );

  const branches = propBranches.length ? propBranches : MOCK_BRANCHES.filter((b) => b.status !== "ARCHIVED");
  const [branchId, setBranchId] = useState(activeBranchId || branches[0]?.id || "main-campus");
  const [yearId, setYearId] = useState(defaultYearId);

  useEffect(() => {
    if (activeBranchId) setBranchId(activeBranchId);
  }, [activeBranchId]);

  useEffect(() => {
    if (defaultYearId) setYearId(defaultYearId);
  }, [defaultYearId]);

  // Collapsible form state (collapsed by default)
  const [formOpen, setFormOpen] = useState(false);

  const [existingClasses, setExistingClasses] = useState(() =>
    getClassCapacityData()
  );
  useEffect(() => {
    saveClassCapacityData(existingClasses);
  }, [existingClasses]);

  // Form fields (2 default sections A & B, 60 seats each = 120 total)
  const [editingClassId, setEditingClassId] = useState(null);
  const [className, setClassName] = useState("");
  const [sectionCount, setSectionCount] = useState(2);
  const [defaultSeats, setDefaultSeats] = useState(60);
  const [sections, setSections] = useState(() => generateRows(2, 60));

  const [touched, setTouched] = useState(false);
  const [toast, setToast] = useState("");

  // Table search & filter
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");

  // Modals
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copySourceId, setCopySourceId] = useState("");

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkNamesText, setBulkNamesText] = useState("");
  const [bulkSectionCount, setBulkSectionCount] = useState(2);
  const [bulkDefaultSeats, setBulkDefaultSeats] = useState(60);

  const totalCapacity = useMemo(
    () => sections.reduce((sum, s) => sum + Math.max(0, Number(s.capacity) || 0), 0),
    [sections]
  );

  const validation = useMemo(() => {
    const errors = { className: "", sections: "", capacity: "" };
    if (!className.trim()) {
      errors.className = "Class name is required.";
    } else {
      const dupClass = existingClasses.some(
        (c) =>
          c.id !== editingClassId &&
          (c.className || "").trim().toLowerCase() === className.trim().toLowerCase()
      );
      if (dupClass) {
        errors.className = `Class "${className.trim()}" already exists.`;
      }
    }
    const seen = new Set();
    for (const s of sections) {
      const key = s.name.trim().toUpperCase();
      if (!key) {
        errors.sections = "Every section must have a name.";
        break;
      }
      if (seen.has(key)) {
        errors.sections = `Duplicate section name "${s.name.trim()}" is not allowed.`;
        break;
      }
      seen.add(key);
      const cap = Number(s.capacity);
      if (!Number.isInteger(cap) || cap < 1) {
        errors.capacity = "Each section capacity must be at least 1 seat.";
        break;
      }
      if (cap < (s.enrolled || 0)) {
        errors.capacity = `Section "${s.name}" cannot be reduced below ${s.enrolled} enrolled students.`;
        break;
      }
    }
    const isValid = !errors.className && !errors.sections && !errors.capacity;
    return { errors, isValid };
  }, [className, sections, existingClasses, editingClassId]);

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return existingClasses.filter((item) => {
      if (classFilter && item.className !== classFilter) return false;
      if (q) {
        const yearName = availableYears.find((y) => y.id === item.academicYearId)?.name || "";
        const branchName = branches.find((b) => b.id === item.branchId)?.name || "";
        const secNames = (item.sections || []).map((s) => s.sectionName).join(" ");
        const hay = `${item.className} ${yearName} ${branchName} ${secNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [existingClasses, classFilter, searchQuery, availableYears, branches]);

  function handleSectionCountChange(nextVal) {
    const count = Math.max(1, Math.min(26, Number(nextVal) || 1));
    setSectionCount(count);
    setSections((prev) => generateRows(count, defaultSeats, prev));
  }

  function handleDefaultSeatsChange(nextVal) {
    const cap = Math.max(1, Number(nextVal) || 1);
    setDefaultSeats(cap);
    setSections((prev) =>
      prev.map((row) => (row.customCapacity ? row : { ...row, capacity: cap }))
    );
  }

  function updateSectionName(index, value) {
    setSections((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, name: value } : row))
    );
  }

  function updateSectionCapacity(index, value) {
    const cap = value === "" ? "" : Math.max(0, Number(value));
    setSections((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, capacity: cap, customCapacity: true } : row
      )
    );
  }

  function addSectionRow() {
    setSections((prev) => {
      const next = [
        ...prev,
        {
          id: null,
          name: String.fromCharCode(65 + Math.min(25, prev.length)),
          capacity: Math.max(1, Number(defaultSeats) || 60),
          customCapacity: false,
          enrolled: 0,
        },
      ];
      setSectionCount(next.length);
      return next;
    });
  }

  function removeSectionRow(index) {
    setSections((prev) => {
      if (prev.length <= 1) return prev;
      if ((prev[index]?.enrolled || 0) > 0) return prev;
      const next = prev.filter((_, idx) => idx !== index);
      setSectionCount(next.length);
      return next;
    });
  }

  function resetToDefaultTwoSections() {
    setEditingClassId(null);
    setClassName("");
    setSectionCount(2);
    setDefaultSeats(60);
    setSections(generateRows(2, 60));
    setTouched(false);
  }

  function handleCancel() {
    if (editingClassId) {
      resetToDefaultTwoSections();
    }
    setFormOpen(false);
  }

  function loadClassForEdit(item) {
    setEditingClassId(item.id);
    if (item.academicYearId) setYearId(item.academicYearId);
    if (item.branchId) setBranchId(item.branchId);
    setClassName(item.className || item.name || "");
    const mapped = (item.sections || []).map((s) => ({
      id: s.id || null,
      name: s.sectionName || s.name || "",
      capacity: Number(s.seatLimit ?? s.capacity ?? 60),
      customCapacity: true,
      enrolled: Number(s.enrolledCount ?? s.enrolled ?? 0),
    }));
    setSections(mapped.length ? mapped : generateRows(2, 60));
    setSectionCount(mapped.length || 2);
    setTouched(false);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSave(createNext) {
    setTouched(true);
    if (!validation.isValid) return;

    const savedClass = {
      id: editingClassId || `cls-${Date.now()}`,
      branchId,
      academicYearId: yearId,
      className: className.trim(),
      sections: sections.map((s, idx) => ({
        id: s.id || `sec-${Date.now()}-${idx}`,
        sectionName: s.name.trim(),
        seatLimit: Number(s.capacity),
        enrolledCount: Number(s.enrolled || 0),
      })),
    };

    if (editingClassId) {
      setExistingClasses((prev) => prev.map((c) => (c.id === editingClassId ? savedClass : c)));
      setToast(`${savedClass.className} updated.`);
    } else {
      setExistingClasses((prev) => [...prev, savedClass]);
      setToast(`${savedClass.className} saved.`);
    }

    if (createNext) {
      // Keep open, clear class name, retain year & branch, reset to 2 default sections
      resetToDefaultTwoSections();
      setFormOpen(true);
    } else {
      resetToDefaultTwoSections();
      setFormOpen(false);
    }
  }

  function handleApplyCopyStructure() {
    const src = existingClasses.find((c) => c.id === copySourceId);
    if (!src) return;
    const copied = (src.sections || []).map((s) => ({
      id: null,
      name: s.sectionName || s.name || "",
      capacity: Number(s.seatLimit ?? s.capacity ?? 60),
      customCapacity: true,
      enrolled: 0,
    }));
    if (copied.length) {
      setSections(copied);
      setSectionCount(copied.length);
      setFormOpen(true);
      setToast(`Copied ${copied.length} sections from ${src.className}.`);
    }
    setCopyModalOpen(false);
  }

  function handleBulkSubmit(e) {
    e.preventDefault();
    const names = bulkNamesText
      .split(/\r?\n|,/)
      .map((n) => n.trim())
      .filter(Boolean);
    if (!names.length) return;

    const created = names.map((name, idx) => ({
      id: `cls-bulk-${Date.now()}-${idx}`,
      branchId,
      academicYearId: yearId,
      className: name,
      sections: generateRows(bulkSectionCount, bulkDefaultSeats).map((s, sIdx) => ({
        id: `sec-bulk-${Date.now()}-${idx}-${sIdx}`,
        sectionName: s.name,
        seatLimit: Number(s.capacity),
        enrolledCount: 0,
      })),
    }));

    setExistingClasses((prev) => [...prev, ...created]);
    setBulkModalOpen(false);
    setBulkNamesText("");
    setToast(`Added ${created.length} classes.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* TOP — Collapsible Create / Edit Class Form */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {/* Collapsible Header */}
        <div
          style={{
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            background: formOpen ? "var(--primary-soft)" : "#ffffff",
            borderBottom: formOpen ? "1px solid var(--primary-light)" : "none",
            transition: "background-color 0.18s ease",
          }}
        >
          <button
            type="button"
            onClick={() => setFormOpen((v) => !v)}
            aria-expanded={formOpen}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              border: 0,
              background: "transparent",
              padding: 0,
              cursor: "pointer",
              color: "var(--heading)",
              fontSize: 16,
              fontWeight: 700,
            }}
          >
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: "var(--primary)",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <Plus size={16} />
            </span>
            <span>{editingClassId ? `Edit Class — ${className || "Class"}` : "Create Class"}</span>
            <ChevronDown
              size={18}
              style={{
                color: "var(--primary)",
                transform: formOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.2s ease",
              }}
            />
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <StatusBadge tone="blue">Total Capacity: {totalCapacity} seats</StatusBadge>
            <Button
              variant="soft"
              size="sm"
              icon={<Copy size={14} />}
              onClick={() => {
                setCopySourceId(existingClasses[0]?.id || "");
                setCopyModalOpen(true);
              }}
            >
              Copy Class Structure
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Layers size={14} />}
              onClick={() => setBulkModalOpen(true)}
            >
              Bulk Create Classes
            </Button>
          </div>
        </div>

        {/* Collapsible Body (smooth grid-template-rows animation, preserves values when collapsed) */}
        <div
          style={{
            display: "grid",
            gridTemplateRows: formOpen ? "1fr" : "0fr",
            transition: "grid-template-rows 0.22s ease",
          }}
        >
          <div style={{ overflow: "hidden" }}>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Horizontal Form Fields on Desktop */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                  gap: 12,
                }}
              >
                <FormField label="Academic Year" htmlFor="cm-year">
                  <Select id="cm-year" value={yearId} onChange={(e) => setYearId(e.target.value)}>
                    {availableYears.map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name}{y.isActive ? " (Active)" : ""}
                      </option>
                    ))}
                  </Select>
                </FormField>

                <FormField label="Branch" htmlFor="cm-branch">
                  <Select id="cm-branch" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </Select>
                </FormField>

                <FormField
                  label="Class Name"
                  required
                  htmlFor="cm-class-name"
                  error={touched ? validation.errors.className : ""}
                >
                  <Input
                    id="cm-class-name"
                    value={className}
                    invalid={touched && Boolean(validation.errors.className)}
                    placeholder="e.g., Class 3"
                    onChange={(e) => setClassName(e.target.value)}
                  />
                </FormField>

                <FormField label="Number of Sections" htmlFor="cm-sec-count">
                  <Input
                    id="cm-sec-count"
                    type="number"
                    min={1}
                    max={26}
                    value={sectionCount}
                    onChange={(e) => handleSectionCountChange(e.target.value)}
                  />
                </FormField>

                <FormField label="Default Seats / Section" htmlFor="cm-default-seats">
                  <Input
                    id="cm-default-seats"
                    type="number"
                    min={1}
                    value={defaultSeats}
                    onChange={(e) => handleDefaultSeatsChange(e.target.value)}
                  />
                </FormField>
              </div>

              {/* Horizontal Blue Section Containers */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 10, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <strong style={{ fontSize: 14, color: "var(--text-primary)" }}>
                      Sections ({sections.length})
                    </strong>
                    <StatusBadge tone="blue">Total Capacity: {totalCapacity} seats</StatusBadge>
                  </div>
                  <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={addSectionRow}>
                    Add Section
                  </Button>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                  {sections.map((sec, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 10px",
                        borderRadius: 10,
                        background: "var(--primary-soft)",
                        border: "1px solid var(--primary-light)",
                      }}
                    >
                      <Input
                        aria-label={`Section ${idx + 1} name`}
                        value={sec.name}
                        onChange={(e) => updateSectionName(idx, e.target.value)}
                        style={{ width: 64, padding: "6px 8px", textAlign: "center", fontWeight: 600 }}
                      />
                      <span style={{ color: "var(--primary)", fontWeight: 600 }}>—</span>
                      <Input
                        aria-label={`Section ${sec.name || idx + 1} capacity`}
                        type="number"
                        min={Math.max(1, sec.enrolled || 0)}
                        value={sec.capacity}
                        onChange={(e) => updateSectionCapacity(idx, e.target.value)}
                        style={{ width: 78, padding: "6px 8px" }}
                      />
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>seats</span>
                      {(sec.enrolled || 0) > 0 && (
                        <StatusBadge tone="amber">{sec.enrolled} enrolled</StatusBadge>
                      )}
                      <button
                        type="button"
                        disabled={sections.length <= 1 || (sec.enrolled || 0) > 0}
                        onClick={() => removeSectionRow(idx)}
                        aria-label={`Remove section ${sec.name}`}
                        title={(sec.enrolled || 0) > 0 ? "Cannot remove section with enrolled students" : "Remove section"}
                        style={{
                          border: 0,
                          background: "transparent",
                          color: sections.length <= 1 || (sec.enrolled || 0) > 0 ? "#9ca3af" : "var(--red-700)",
                          cursor: sections.length <= 1 || (sec.enrolled || 0) > 0 ? "not-allowed" : "pointer",
                          display: "grid",
                          placeItems: "center",
                          padding: 4,
                        }}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>

                {validation.errors.sections && (
                  <div style={{ marginTop: 8 }}>
                    <FieldError error={validation.errors.sections} />
                  </div>
                )}
                {validation.errors.capacity && (
                  <div style={{ marginTop: 8 }}>
                    <FieldError error={validation.errors.capacity} />
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                  borderTop: "1px solid var(--border)",
                  paddingTop: 14,
                }}
              >
                <Button variant="ghost" onClick={handleCancel}>
                  Cancel
                </Button>
                <Button variant="secondary" onClick={() => handleSave(false)} icon={<Save size={14} />}>
                  Save Class
                </Button>
                <Button variant="primary" onClick={() => handleSave(true)}>
                  Save &amp; Create Next
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM — Full-Width Existing Classes Table */}
      <section className="ps-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>
              Existing Classes
            </h2>
            <StatusBadge tone="neutral">{filteredClasses.length} classes</StatusBadge>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <div style={{ position: "relative", minWidth: 220 }}>
              <Search
                size={15}
                style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search class or section..."
                style={{ paddingLeft: 32 }}
              />
            </div>
            <Select
              aria-label="Filter by class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              style={{ width: 160 }}
            >
              <option value="">All Classes</option>
              {existingClasses.map((c) => (
                <option key={c.id} value={c.className}>{c.className}</option>
              ))}
            </Select>
          </div>
        </div>

        {filteredClasses.length === 0 ? (
          <EmptyState
            title="No matching classes"
            description="Adjust your search or filter, or expand Create Class above."
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ background: "#f9fbfa", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>SR. NO.</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>CLASS</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>ACADEMIC YEAR</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>BRANCH</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>SECTIONS (SEATS)</th>
                  <th style={{ textAlign: "right", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>TOTAL CAPACITY</th>
                  <th style={{ textAlign: "right", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>ENROLLED</th>
                  <th style={{ textAlign: "right", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>AVAILABLE</th>
                  <th style={{ textAlign: "right", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>EDIT</th>
                </tr>
              </thead>
              <tbody>
                {filteredClasses.map((item, idx) => {
                  const secList = item.sections || [];
                  const cap = secList.reduce((sum, s) => sum + Number(s.seatLimit ?? s.capacity ?? 0), 0);
                  const enr = secList.reduce((sum, s) => sum + Number(s.enrolledCount ?? s.enrolled ?? 0), 0);
                  const avail = Math.max(0, cap - enr);
                  const yrName = availableYears.find((y) => y.id === item.academicYearId)?.name || "2026-2027";
                  const brName = branches.find((b) => b.id === item.branchId)?.name || "Main Campus";

                  return (
                    <tr
                      key={item.id}
                      style={{ borderBottom: "1px solid #eff4f1", transition: "background-color 0.12s ease" }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fbf9")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <td style={{ padding: "12px", color: "var(--text-muted)" }}>{idx + 1}</td>
                      <td style={{ padding: "12px", fontWeight: 600 }}>{item.className}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{yrName}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{brName}</td>
                      <td style={{ padding: "12px", color: "var(--text-secondary)" }}>
                        {secList.map((s) => `${s.sectionName}(${s.seatLimit ?? s.capacity})`).join(", ")}
                      </td>
                      <td style={{ padding: "12px", textAlign: "right", fontWeight: 600 }}>{cap}</td>
                      <td style={{ padding: "12px", textAlign: "right" }}>{enr}</td>
                      <td style={{ padding: "12px", textAlign: "right" }}>
                        <StatusBadge tone="blue">{avail}</StatusBadge>
                      </td>
                      <td style={{ padding: "12px", textAlign: "right" }}>
                        <Button
                          size="sm"
                          variant="soft"
                          icon={<Pencil size={13} />}
                          onClick={() => loadClassForEdit(item)}
                        >
                          Edit
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Copy Class Structure Modal */}
      {copyModalOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Copy Class Structure</h2>
              <Button size="sm" variant="ghost" onClick={() => setCopyModalOpen(false)}><X size={16} /></Button>
            </div>
            <FormField label="Source Class" htmlFor="copy-src">
              <Select id="copy-src" value={copySourceId} onChange={(e) => setCopySourceId(e.target.value)}>
                {existingClasses.map((c) => (
                  <option key={c.id} value={c.id}>{c.className}</option>
                ))}
              </Select>
            </FormField>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
              <Button variant="secondary" onClick={() => setCopyModalOpen(false)}>Close</Button>
              <Button variant="primary" onClick={handleApplyCopyStructure}>Copy Sections</Button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Create Classes Modal */}
      {bulkModalOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Bulk Create Classes</h2>
              <Button size="sm" variant="ghost" onClick={() => setBulkModalOpen(false)}><X size={16} /></Button>
            </div>
            <form onSubmit={handleBulkSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FormField label="Class Names" hint="Comma or line separated (e.g., Class 3, Class 4, Class 5)" required>
                <textarea
                  className="ps-textarea"
                  rows={3}
                  value={bulkNamesText}
                  onChange={(e) => setBulkNamesText(e.target.value)}
                  placeholder="Class 3, Class 4, Class 5"
                  required
                />
              </FormField>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <FormField label="Sections per Class">
                  <Input type="number" min={1} max={26} value={bulkSectionCount} onChange={(e) => setBulkSectionCount(Number(e.target.value || 1))} />
                </FormField>
                <FormField label="Seats per Section">
                  <Input type="number" min={1} value={bulkDefaultSeats} onChange={(e) => setBulkDefaultSeats(Number(e.target.value || 60))} />
                </FormField>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <Button variant="secondary" onClick={() => setBulkModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create Classes</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
