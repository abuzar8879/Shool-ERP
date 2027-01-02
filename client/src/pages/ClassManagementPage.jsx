import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  Copy,
  Layers,
  Pencil,
  Plus,
  Save,
  Search,
  Download,
  Upload,
  X,
} from "lucide-react";
import {
  Button,
  EmptyState,
  FieldError,
  FormField,
  Input,
  SearchableSelect,
  Select,
  StatusBadge,
  ToastNotification,
  useDialog,
} from "../components/ui/index.js";
import {
  MOCK_ACADEMIC_YEARS,
  MOCK_BRANCHES,
} from "../data/mockDemoData.js";
import { getClassCapacityData, saveClassCapacityData } from "../data/classCapacityStore.js";
import {
  assignClassTeacher,
  getClassTeacherMapping,
  getEligibleClassTeachers,
  removeClassTeacher,
  subscribeClassTeacherStore,
} from "../data/classTeacherStore.js";
import { request } from "../utils/api.js";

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
        classTeacherId: "",
      });
    }
  }
  return rows;
}

function toClassEditorRecords(records = [], branchId = "ALL") {
  return records.map((item) => ({ ...item, id: item.mappingId || item.id, schoolClassId: item.schoolClassId || item.id, branchId }));
}

export default function ClassManagementPage({ years = [], allAcademicYears = years, activeYearId = "", branches: propBranches = [], activeBranchId = "", databaseClasses = [], onMasterDataImported }) {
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

  const [existingClasses, setExistingClasses] = useState(() => databaseClasses.length ? toClassEditorRecords(databaseClasses, activeBranchId || "ALL") : getClassCapacityData());
  const [syncingMasters, setSyncingMasters] = useState(false);
  useEffect(() => {
    if (databaseClasses.length) setExistingClasses(toClassEditorRecords(databaseClasses, activeBranchId || "ALL"));
  }, [databaseClasses, activeBranchId]);
  useEffect(() => {
    if (!databaseClasses.length) saveClassCapacityData(existingClasses);
  }, [existingClasses, databaseClasses.length]);

  // Form fields (2 default sections A & B, 60 seats each = 120 total)
  const [editingClassId, setEditingClassId] = useState(null);
  const [className, setClassName] = useState("");
  const [sectionCount, setSectionCount] = useState(2);
  const [defaultSeats, setDefaultSeats] = useState(60);
  const [sections, setSections] = useState(() => generateRows(2, 60));

  const dialog = useDialog();
  const [ctTick, setCtTick] = useState(0);
  const [ctModal, setCtModal] = useState(null); // { className, sectionName, sectionId, branchId, academicYearId, currentTeacherId, currentTeacherName }
  const [ctSelection, setCtSelection] = useState("");
  useEffect(() => subscribeClassTeacherStore(() => setCtTick((t) => t + 1)), []);

  const currentScope = useMemo(() => ({
    schoolId: "default-school",
    branchId: branchId || "main-campus",
    academicYearId: yearId || "ay-2026-27",
  }), [branchId, yearId]);

  const eligibleTeachers = useMemo(() => {
    void ctTick;
    return getEligibleClassTeachers(currentScope);
  }, [currentScope, ctTick]);

  const teacherSelectOptions = useMemo(() => [
    { value: "", label: "Unassigned" },
    ...eligibleTeachers.map((t) => ({ value: t.id, label: t.displayLabel })),
  ], [eligibleTeachers]);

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
          c.academicYearId === yearId &&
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
      if (item.academicYearId && item.academicYearId !== yearId) return false;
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
  }, [existingClasses, classFilter, searchQuery, availableYears, branches, yearId]);

  function handleSectionCountChange(nextVal) {
    const count = Math.max(1, Math.min(26, Number(nextVal) || 1));
    setSectionCount(count);
    setSections((prev) => generateRows(count, defaultSeats, prev));
  }

  async function importCurrentMasters() {
    setSyncingMasters(true);
    try {
      const localClasses = databaseClasses.length ? getClassCapacityData() : existingClasses;
      const classesToMerge = databaseClasses.length ? [...existingClasses, ...localClasses] : localClasses;
      const yearSources = [...allAcademicYears, ...MOCK_ACADEMIC_YEARS];
      const payload = {
        years: allAcademicYears.map((year) => ({ name: year.name, startDate: year.startDate || year.startsOn?.slice(0, 10), endDate: year.endDate || year.endsOn?.slice(0, 10), isActive: Boolean(year.isActive), isArchived: Boolean(year.isArchived) })),
        classes: classesToMerge.map((item) => ({ academicYearName: yearSources.find((year) => year.id === item.academicYearId)?.name || item.academicYearName, className: item.className || item.name, sections: (item.sections || []).map((section) => ({ sectionName: section.sectionName || section.name, seatLimit: Number(section.seatLimit ?? section.capacity ?? 0), enrolledCount: Number(section.enrolledCount ?? section.enrolled ?? 0) })) })),
      };
      if (payload.years.some((year) => !year.startDate || !year.endDate) || payload.classes.some((item) => !item.academicYearName)) throw new Error("The current master data is missing an academic year or date and was not imported.");
      const summary = await request("/api/master-data/import", { method: "POST", body: JSON.stringify(payload) });
      const school = await request("/api/my-school");
      const canonical = toClassEditorRecords(school.classRecords || [], activeBranchId || "ALL");
      setExistingClasses(canonical);
      await onMasterDataImported?.(school);
      const warnings = summary.conflicts?.length ? ` ${summary.conflicts.length} item(s) need review; existing database values were preserved.` : "";
      setToast(`Master data saved: ${summary.yearsCreated} academic years, ${summary.classesCreated} classes, ${summary.sectionsCreated} sections added.${warnings}`);
      return school;
    } catch (error) {
      setToast(error.message);
      throw error;
    } finally { setSyncingMasters(false); }
  }

  async function downloadMasterBackup() {
    try {
      const data = await request("/api/master-data/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = url; link.download = "powerstudent-school-master-data.json"; link.click();
      URL.revokeObjectURL(url);
    } catch (error) { setToast(error.message); }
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

  function updateSectionClassTeacher(index, teacherId) {
    setSections((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, classTeacherId: teacherId || "" } : row
      )
    );
  }

  function openClassTeacherModal(clsItem, sec) {
    const scope = {
      schoolId: "default-school",
      branchId: clsItem.branchId || branchId || "main-campus",
      academicYearId: clsItem.academicYearId || yearId || "ay-2026-27",
    };
    const secName = sec.sectionName || sec.name || "";
    const existing = getClassTeacherMapping(scope, clsItem.className, secName);
    setCtModal({
      scope,
      className: clsItem.className,
      sectionName: secName,
      sectionId: sec.id || "",
      currentTeacherId: existing?.teacherId || "",
      currentTeacherName: existing?.teacherName || "",
    });
    setCtSelection(existing?.teacherId || "");
  }

  async function saveClassTeacherModal() {
    if (!ctModal) return;
    try {
      if (!ctSelection) {
        if (ctModal.currentTeacherId) {
          const ok = await dialog.confirm({
            title: "Remove Class Teacher",
            message: `Remove ${ctModal.currentTeacherName} as Class Teacher for ${ctModal.className} - ${ctModal.sectionName}?`,
            confirmLabel: "Remove",
            tone: "danger",
          });
          if (!ok) return;
          removeClassTeacher({ scope: ctModal.scope, className: ctModal.className, sectionName: ctModal.sectionName });
          setToast(`Class Teacher removed for ${ctModal.className} - ${ctModal.sectionName}.`);
        }
        setCtModal(null);
        return;
      }
      if (ctModal.currentTeacherId && ctModal.currentTeacherId !== ctSelection) {
        const nextName = eligibleTeachers.find((t) => t.id === ctSelection)?.name || "the selected teacher";
        const ok = await dialog.confirm({
          title: "Change Class Teacher",
          message: `Replace ${ctModal.currentTeacherName} with ${nextName} as Class Teacher for ${ctModal.className} - ${ctModal.sectionName}?`,
          confirmLabel: "Change Class Teacher",
        });
        if (!ok) return;
      }
      assignClassTeacher({
        scope: ctModal.scope,
        className: ctModal.className,
        sectionName: ctModal.sectionName,
        sectionId: ctModal.sectionId,
        teacherId: ctSelection,
      });
      setToast(`Class Teacher updated for ${ctModal.className} - ${ctModal.sectionName}.`);
      setCtModal(null);
    } catch (err) {
      setToast(err.message);
    }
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
          classTeacherId: "",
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
    const nextYear = item.academicYearId || yearId || "ay-2026-27";
    const nextBranch = item.branchId || branchId || "main-campus";
    if (item.academicYearId) setYearId(item.academicYearId);
    if (item.branchId) setBranchId(item.branchId);
    setClassName(item.className || item.name || "");
    const mapped = (item.sections || []).map((s) => {
      const secName = s.sectionName || s.name || "";
      const ct = getClassTeacherMapping(
        { schoolId: "default-school", branchId: nextBranch, academicYearId: nextYear },
        item.className || item.name || "",
        secName
      );
      return {
        id: s.id || null,
        name: secName,
        capacity: Number(s.seatLimit ?? s.capacity ?? 60),
        customCapacity: true,
        enrolled: Number(s.enrolledCount ?? s.enrolled ?? 0),
        classTeacherId: ct?.teacherId || "",
      };
    });
    setSections(mapped.length ? mapped : generateRows(2, 60));
    setSectionCount(mapped.length || 2);
    setTouched(false);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave(createNext) {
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

    try {
      const academicYearName = availableYears.find((year) => year.id === yearId)?.name;
      if (!academicYearName) throw new Error("Select an Academic Year before saving this class.");
      let mappingId = editingClassId;
      let mappedExisting = databaseClasses.some((item) => (item.mappingId || item.id) === editingClassId);
      if (editingClassId && !mappedExisting) {
        const legacyClassName = existingClasses.find((item) => item.id === editingClassId)?.className || savedClass.className;
        const school = await importCurrentMasters();
        if (!school) throw new Error("Could not save the existing master records.");
        mappingId = (school?.classRecords || []).find((item) => item.className.toLowerCase() === legacyClassName.toLowerCase() && item.academicYearId === school.years.find((year) => year.name === academicYearName)?.id)?.mappingId;
        mappedExisting = Boolean(mappingId);
      }
      if (mappingId && mappedExisting) {
        await request(`/api/academic-year-classes/${mappingId}`, { method: "PUT", body: JSON.stringify({ className: savedClass.className, sections: savedClass.sections.map((section) => ({ name: section.sectionName, seatLimit: section.seatLimit, enrolledCount: section.enrolledCount })) }) });
      } else {
        await request("/api/master-data/import", { method: "POST", body: JSON.stringify({ classes: [{ academicYearName, className: savedClass.className, sections: savedClass.sections.map((section) => ({ sectionName: section.sectionName, seatLimit: section.seatLimit, enrolledCount: section.enrolledCount })) }] }) });
      }
      const school = await request("/api/my-school");
      setExistingClasses(toClassEditorRecords(school.classRecords || [], activeBranchId || "ALL"));
      await onMasterDataImported?.(school);
      // Persist optional Class Teacher assignments to the shared frontend mapping store
      const ctScope = { schoolId: "default-school", branchId: branchId || "main-campus", academicYearId: yearId || "ay-2026-27" };
      sections.forEach((sec) => {
        const secName = sec.name.trim();
        if (!secName) return;
        if (sec.classTeacherId) {
          assignClassTeacher({ scope: ctScope, className: savedClass.className, sectionName: secName, sectionId: sec.id || "", teacherId: sec.classTeacherId });
        } else {
          removeClassTeacher({ scope: ctScope, className: savedClass.className, sectionName: secName });
        }
      });
      setToast(`${savedClass.className} ${editingClassId ? "updated" : "saved"}.`);
    } catch (error) { setToast(error.message); return; }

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

  async function handleBulkSubmit(e) {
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

    try {
      await request("/api/master-data/import", { method: "POST", body: JSON.stringify({ classes: created.map((item) => ({ academicYearName: availableYears.find((year) => year.id === item.academicYearId)?.name, className: item.className, sections: item.sections.map((section) => ({ sectionName: section.sectionName, seatLimit: section.seatLimit, enrolledCount: section.enrolledCount })) })) }) });
      const school = await request("/api/my-school");
      setExistingClasses(toClassEditorRecords(school.classRecords || [], activeBranchId || "ALL"));
      await onMasterDataImported?.(school);
    } catch (error) { setToast(error.message); return; }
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
            <Button variant="soft" size="sm" icon={<Upload size={14} />} onClick={() => { importCurrentMasters().catch(() => {}); }} disabled={syncingMasters}>
              {syncingMasters ? "Saving master data…" : "Save existing master data"}
            </Button>
            <Button variant="secondary" size="sm" icon={<Download size={14} />} onClick={downloadMasterBackup}>
              Export database backup
            </Button>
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
                      <div style={{ minWidth: 195 }}>
                        <SearchableSelect
                          ariaLabel={`Class Teacher for section ${sec.name || idx + 1}`}
                          options={teacherSelectOptions}
                          value={sec.classTeacherId || ""}
                          onChange={(val) => updateSectionClassTeacher(idx, val)}
                          placeholder="Class Teacher (Optional)"
                        />
                      </div>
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
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>CLASS TEACHER</th>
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
                      <td style={{ padding: "10px 12px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                          {secList.map((s) => {
                            const secName = s.sectionName || s.name || "";
                            const ct = getClassTeacherMapping(
                              { schoolId: "default-school", branchId: item.branchId || "main-campus", academicYearId: item.academicYearId || "ay-2026-27" },
                              item.className,
                              secName
                            );
                            return (
                              <button
                                key={secName}
                                type="button"
                                onClick={() => openClassTeacherModal(item, s)}
                                title={ct ? `Change or remove Class Teacher for ${item.className} - ${secName}` : `Assign Class Teacher for ${item.className} - ${secName}`}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 6,
                                  border: "1px solid var(--border)",
                                  background: "#fff",
                                  borderRadius: 7,
                                  padding: "3px 8px",
                                  cursor: "pointer",
                                  fontSize: 12,
                                  textAlign: "left",
                                  width: "fit-content",
                                }}
                              >
                                <span style={{ fontWeight: 700, color: "var(--heading)" }}>{secName}:</span>
                                {ct ? (
                                  <>
                                    <span style={{ width: 20, height: 20, borderRadius: "50%", background: ct.avatarBg, color: ct.avatarColor, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 9.5, fontWeight: 700, flexShrink: 0 }}>
                                      {ct.initials}
                                    </span>
                                    <span style={{ fontWeight: 500, color: "#1E293B", whiteSpace: "nowrap" }}>
                                      {ct.teacherName}{ct.employeeId ? ` · ${ct.employeeId}` : ""}
                                    </span>
                                  </>
                                ) : (
                                  <StatusBadge tone="neutral">Unassigned</StatusBadge>
                                )}
                              </button>
                            );
                          })}
                        </div>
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

      {/* Class Teacher Assignment Modal */}
      {ctModal && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" aria-label="Assign Class Teacher">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                Class Teacher — {ctModal.className} {ctModal.sectionName}
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setCtModal(null)}><X size={16} /></Button>
            </div>
            <FormField label="Class Teacher (Optional)" htmlFor="cm-ct-select">
              <SearchableSelect
                ariaLabel="Select Class Teacher"
                options={teacherSelectOptions}
                value={ctSelection}
                onChange={setCtSelection}
                placeholder="Search teacher name or employee ID..."
              />
            </FormField>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}>
              <Button variant="secondary" onClick={() => setCtModal(null)}>Cancel</Button>
              {ctModal.currentTeacherId && (
                <Button
                  variant="ghost"
                  onClick={() => setCtSelection("")}
                  style={{ color: "var(--red-700)" }}
                >
                  Clear Assignment
                </Button>
              )}
              <Button variant="primary" onClick={saveClassTeacherModal}>Save</Button>
            </div>
          </div>
        </div>
      )}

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
