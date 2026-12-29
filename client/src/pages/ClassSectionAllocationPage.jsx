import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Armchair,
  CheckCircle2,
  Hash,
  RotateCcw,
  Save,
  Search,
  UserCheck,
  UserMinus,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
} from "../components/ui/index.js";
import { getClassCapacityData } from "../data/classCapacityStore.js";
import {
  getEnrolledStudents,
  saveStudentAllocations,
  subscribeStudentStore,
} from "../data/studentDirectoryStore.js";

function normalizeClassKey(name) {
  return String(name || "").trim().toLowerCase();
}

export default function ClassSectionAllocationPage({ activeBranch, activeYear }) {
  const [storeTick, setStoreTick] = useState(0);
  const [selectedClassName, setSelectedClassName] = useState("Class 1");
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | UNASSIGNED | ASSIGNED
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkSection, setBulkSection] = useState("");
  const [drafts, setDrafts] = useState({}); // { [studentId]: { section, rollNo } }
  const [inlineError, setInlineError] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  useEffect(() => subscribeStudentStore(() => setStoreTick((t) => t + 1)), []);

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const capacityClasses = useMemo(() => getClassCapacityData(), []);
  const allStudents = useMemo(() => getEnrolledStudents(), [storeTick]);

  const classOptions = useMemo(() => {
    const names = new Set();
    capacityClasses.forEach((c) => names.add(c.className || c.name));
    allStudents.forEach((s) => names.add(s.className));
    return Array.from(names).filter(Boolean);
  }, [capacityClasses, allStudents]);

  // Sections configured for selected class (reused from Academics)
  const configuredSections = useMemo(() => {
    const match = capacityClasses.find(
      (c) => normalizeClassKey(c.className || c.name) === normalizeClassKey(selectedClassName)
    );
    if (match && Array.isArray(match.sections) && match.sections.length > 0) {
      return match.sections.map((sec) => ({
        name: String(sec.sectionName || sec.name || "").trim(),
        capacity: Number(sec.seatLimit ?? sec.capacity ?? 45),
      })).filter((s) => s.name);
    }
    return [
      { name: "A", capacity: 45 },
      { name: "B", capacity: 45 },
      { name: "C", capacity: 45 },
    ];
  }, [capacityClasses, selectedClassName]);

  useEffect(() => {
    setBulkSection(configuredSections[0]?.name || "");
    setSelectedIds([]);
    setDrafts({});
    setInlineError("");
  }, [selectedClassName, configuredSections]);

  const classStudents = useMemo(
    () =>
      allStudents.filter(
        (s) => normalizeClassKey(s.className) === normalizeClassKey(selectedClassName)
      ),
    [allStudents, selectedClassName]
  );

  // Merge saved values with unsaved drafts
  const mergedStudents = useMemo(() => {
    return classStudents.map((stu) => {
      const draft = drafts[stu.id];
      const nextSection = draft ? draft.section : stu.section || "";
      const nextRollNo = draft ? draft.rollNo : stu.rollNo || "";
      const isModified =
        Boolean(draft) &&
        (draft.section !== (stu.section || "") || draft.rollNo !== (stu.rollNo || ""));
      return {
        ...stu,
        currentSection: stu.section || "",
        assignedSection: nextSection,
        assignedRollNo: nextRollNo,
        isModified,
      };
    });
  }, [classStudents, drafts]);

  // Detect duplicate roll numbers inside the same class + section
  const duplicateRollIds = useMemo(() => {
    const map = new Map();
    const dupIds = new Set();
    mergedStudents.forEach((stu) => {
      if (!stu.assignedSection || !stu.assignedRollNo) return;
      const key = `${stu.assignedSection}::${Number(stu.assignedRollNo)}`;
      if (map.has(key)) {
        dupIds.add(stu.id);
        dupIds.add(map.get(key));
      } else {
        map.set(key, stu.id);
      }
    });
    return dupIds;
  }, [mergedStudents]);

  // Live section capacity breakdown
  const sectionStats = useMemo(() => {
    return configuredSections.map((sec) => {
      const occupied = mergedStudents.filter((s) => s.assignedSection === sec.name).length;
      const available = Math.max(0, sec.capacity - occupied);
      const pct = sec.capacity > 0 ? Math.min(100, Math.round((occupied / sec.capacity) * 100)) : 0;
      return { ...sec, occupied, available, pct, isFull: occupied >= sec.capacity };
    });
  }, [configuredSections, mergedStudents]);

  const summary = useMemo(() => {
    const total = mergedStudents.length;
    const assigned = mergedStudents.filter((s) => Boolean(s.assignedSection)).length;
    const unassigned = total - assigned;
    const availableSeats = sectionStats.reduce((sum, s) => sum + s.available, 0);
    return { total, assigned, unassigned, availableSeats };
  }, [mergedStudents, sectionStats]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedStudents.filter((stu) => {
      if (activeTab === "UNASSIGNED" && Boolean(stu.assignedSection)) return false;
      if (activeTab === "ASSIGNED" && !stu.assignedSection) return false;
      if (q && !stu.name.toLowerCase().includes(q) && !stu.admissionNo.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [mergedStudents, activeTab, search]);

  const unsavedCount = useMemo(
    () => mergedStudents.filter((s) => s.isModified).length,
    [mergedStudents]
  );

  const allFilteredChecked =
    filteredStudents.length > 0 && filteredStudents.every((s) => selectedIds.includes(s.id));

  function updateDraft(stu, patch) {
    setInlineError("");
    setDrafts((prev) => {
      const current = prev[stu.id] || {
        section: stu.section || "",
        rollNo: stu.rollNo || "",
      };
      return { ...prev, [stu.id]: { ...current, ...patch } };
    });
  }

  function handleSectionChange(stu, nextSection) {
    if (nextSection && nextSection !== stu.assignedSection) {
      const secStat = sectionStats.find((s) => s.name === nextSection);
      if (secStat && secStat.available <= 0) {
        setInlineError(`Section ${nextSection} is full (${secStat.occupied}/${secStat.capacity}).`);
        return;
      }
    }
    updateDraft(stu, { section: nextSection });
  }

  function handleRollChange(stu, rawValue) {
    const clean = rawValue.replace(/[^\d]/g, "");
    if (clean !== "" && Number(clean) <= 0) {
      setInlineError("Roll number must be a positive integer.");
      return;
    }
    updateDraft(stu, { rollNo: clean });
  }

  function toggleSelectAll() {
    if (allFilteredChecked) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredStudents.map((s) => s.id));
    }
  }

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleApplyBulkSection() {
    setInlineError("");
    if (!selectedIds.length || !bulkSection) return;
    const secStat = sectionStats.find((s) => s.name === bulkSection);
    if (!secStat) return;

    const movingInto = selectedIds.filter((id) => {
      const stu = mergedStudents.find((s) => s.id === id);
      return stu && stu.assignedSection !== bulkSection;
    });

    if (movingInto.length > secStat.available) {
      setInlineError(
        `Cannot assign ${movingInto.length} student(s) to Section ${bulkSection}. Only ${secStat.available} seat(s) available.`
      );
      return;
    }

    setDrafts((prev) => {
      const next = { ...prev };
      selectedIds.forEach((id) => {
        const stu = mergedStudents.find((s) => s.id === id);
        if (!stu) return;
        next[id] = {
          section: bulkSection,
          rollNo: prev[id]?.rollNo ?? stu.rollNo ?? "",
        };
      });
      return next;
    });
    showToast(`Applied Section ${bulkSection} to ${selectedIds.length} selected student(s).`);
  }

  function handleAutoFillRolls() {
    setInlineError("");
    const targetStudents = selectedIds.length
      ? mergedStudents.filter((s) => selectedIds.includes(s.id))
      : mergedStudents;

    const assignedTarget = targetStudents.filter((s) => Boolean(s.assignedSection));
    if (!assignedTarget.length) {
      setInlineError("Assign a section before auto-filling roll numbers.");
      return;
    }

    // Track used positive integer roll numbers per section
    const usedBySection = new Map();
    mergedStudents.forEach((s) => {
      if (!s.assignedSection || !s.assignedRollNo) return;
      if (!usedBySection.has(s.assignedSection)) usedBySection.set(s.assignedSection, new Set());
      usedBySection.get(s.assignedSection).add(Number(s.assignedRollNo));
    });

    let filledCount = 0;
    const nextDrafts = { ...drafts };

    assignedTarget.forEach((stu) => {
      if (stu.assignedRollNo) return; // preserve existing roll numbers
      if (!usedBySection.has(stu.assignedSection)) usedBySection.set(stu.assignedSection, new Set());
      const used = usedBySection.get(stu.assignedSection);
      let candidate = 1;
      while (used.has(candidate)) candidate += 1;
      used.add(candidate);
      nextDrafts[stu.id] = {
        section: stu.assignedSection,
        rollNo: String(candidate).padStart(2, "0"),
      };
      filledCount += 1;
    });

    if (filledCount === 0) {
      showToast("All selected students already have roll numbers.", "info");
      return;
    }

    setDrafts(nextDrafts);
    showToast(`Auto-filled ${filledCount} sequential roll number(s).`);
  }

  function handleReset() {
    setDrafts({});
    setSelectedIds([]);
    setInlineError("");
    showToast("Unsaved allocation changes discarded.", "info");
  }

  function handleSaveAllocation() {
    setInlineError("");
    if (duplicateRollIds.size > 0) {
      setInlineError("Fix duplicate roll numbers within the same section before saving.");
      return;
    }

    for (const sec of sectionStats) {
      if (sec.occupied > sec.capacity) {
        setInlineError(`Section ${sec.name} exceeds capacity (${sec.occupied}/${sec.capacity}).`);
        return;
      }
    }

    const updates = mergedStudents
      .filter((s) => s.isModified)
      .map((s) => ({
        id: s.id,
        section: s.assignedSection,
        rollNo: s.assignedRollNo,
      }));

    if (updates.length === 0) {
      showToast("No unsaved changes to save.", "info");
      return;
    }

    saveStudentAllocations(updates);
    setDrafts({});
    setSelectedIds([]);
    showToast(`Saved allocation for ${updates.length} student${updates.length === 1 ? "" : "s"}. Student Directory updated.`);
  }

  const cards = [
    { id: "ALL", label: "Total Students", value: summary.total, bg: "var(--primary-soft)", color: "var(--primary)", border: "var(--primary)", Icon: Users },
    { id: "ASSIGNED", label: "Section Assigned", value: summary.assigned, bg: "var(--success-bg)", color: "var(--success)", border: "var(--success)", Icon: UserCheck },
    { id: "UNASSIGNED", label: "Unassigned", value: summary.unassigned, bg: "var(--warning-bg)", color: "var(--warning)", border: "var(--warning)", Icon: UserMinus },
    { id: "SEATS", label: "Available Seats", value: summary.availableSeats, bg: "var(--indigo-bg)", color: "var(--indigo)", border: "var(--indigo)", Icon: Armchair },
  ];

  const tabs = [
    { id: "ALL", label: "All Students", count: summary.total },
    { id: "UNASSIGNED", label: "Unassigned", count: summary.unassigned },
    { id: "ASSIGNED", label: "Assigned", count: summary.assigned },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Class &amp; Section Allocation
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {activeBranch?.name || "Main Campus"} · Academic Year {activeYear?.name || "2026-2027"}
          </p>
        </div>

        <div style={{ minWidth: 165 }}>
          <Select aria-label="Select class" value={selectedClassName} onChange={(e) => setSelectedClassName(e.target.value)}>
            {classOptions.map((cls) => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </Select>
        </div>
      </div>

      {/* 4 Clickable Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
        {cards.map(({ id, label, value, bg, color, border, Icon }) => {
          const isFilterable = id !== "SEATS";
          const isSelected = isFilterable && activeTab === id;
          return (
            <button
              key={id}
              type="button"
              className={`ps-kpi-card ${isFilterable ? "clickable" : ""}`}
              onClick={() => { if (isFilterable) setActiveTab(id); }}
              style={{
                cursor: isFilterable ? "pointer" : "default",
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

      {/* Section Capacity Bars */}
      <section className="ps-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Section Capacity — {selectedClassName}
          </h2>
          <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            {sectionStats.length} section{sectionStats.length === 1 ? "" : "s"} configured
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {sectionStats.map((sec) => (
            <div key={sec.name} style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--surface-secondary)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <strong style={{ fontSize: 14, color: "var(--heading)" }}>Section {sec.name}</strong>
                {sec.isFull ? (
                  <StatusBadge tone="red">Full</StatusBadge>
                ) : (
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--success)" }}>
                    {sec.available} available
                  </span>
                )}
              </div>
              <div style={{ width: "100%", height: 8, borderRadius: 999, background: "#E2E8F0", overflow: "hidden", marginBottom: 6 }}>
                <div
                  style={{
                    width: `${sec.pct}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: sec.isFull ? "var(--danger)" : "var(--primary)",
                    transition: "width 0.2s ease",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-secondary)" }}>
                <span>Occupied: <strong style={{ color: "var(--heading)" }}>{sec.occupied}</strong></span>
                <span>Capacity: <strong style={{ color: "var(--heading)" }}>{sec.capacity}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {inlineError && (
        <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 10, background: "var(--danger-bg)", border: "1px solid #FECACA", color: "var(--danger)", fontSize: 13.5, fontWeight: 500 }}>
          <AlertCircle size={16} />
          {inlineError}
        </div>
      )}

      {/* Tabs + Bulk Toolbar + Student Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {/* Internal Tabs */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "var(--surface-secondary)" }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }} role="tablist">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 7,
                    padding: "6px 12px", borderRadius: 8,
                    border: active ? "1px solid var(--primary-light)" : "1px solid transparent",
                    background: active ? "var(--primary-soft)" : "transparent",
                    color: active ? "var(--primary)" : "var(--text-secondary)",
                    fontSize: 13.5, fontWeight: active ? 600 : 500, cursor: "pointer",
                  }}
                >
                  <span>{tab.label}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 700, padding: "1px 7px", borderRadius: 999, background: active ? "var(--primary)" : "var(--border)", color: active ? "#ffffff" : "var(--text-secondary)" }}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div style={{ position: "relative", minWidth: 230, flex: "0 1 290px" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or admission no..."
              style={{ paddingLeft: 34 }}
            />
          </div>
        </div>

        {/* Bulk Allocation Toolbar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "12px 16px", borderBottom: "1px solid var(--border)", background: "#ffffff" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--heading)" }}>
              {selectedIds.length} selected
            </span>
            <Select aria-label="Bulk target section" value={bulkSection} onChange={(e) => setBulkSection(e.target.value)} style={{ width: 140 }}>
              {configuredSections.map((sec) => (
                <option key={sec.name} value={sec.name}>Section {sec.name}</option>
              ))}
            </Select>
            <Button
              size="sm"
              variant="primary"
              disabled={selectedIds.length === 0 || !bulkSection}
              onClick={handleApplyBulkSection}
            >
              Apply to Selected
            </Button>
          </div>

          <Button
            size="sm"
            variant="secondary"
            icon={<Hash size={14} />}
            onClick={handleAutoFillRolls}
            disabled={mergedStudents.length === 0}
          >
            Auto-fill Roll Numbers
          </Button>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ width: 48, textAlign: "center", padding: "12px 10px" }}>
                  <input
                    type="checkbox"
                    aria-label="Select all filtered students"
                    checked={allFilteredChecked}
                    disabled={filteredStudents.length === 0}
                    onChange={toggleSelectAll}
                    style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                  />
                </th>
                <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>Student Name</th>
                <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>Admission No.</th>
                <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>Current Section</th>
                <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 165 }}>Assign Section</th>
                <th style={{ textAlign: "right", padding: "12px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 130 }}>Roll No.</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No students match the selected filter in {selectedClassName}.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((stu) => {
                  const isChecked = selectedIds.includes(stu.id);
                  const isDupRoll = duplicateRollIds.has(stu.id);
                  return (
                    <tr key={stu.id} style={{ borderBottom: "1px solid var(--border)", background: isChecked ? "#F8FBFF" : stu.isModified ? "#FFFDF5" : "transparent" }}>
                      <td style={{ textAlign: "center", padding: "11px 10px" }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          aria-label={`Select ${stu.name}`}
                          onChange={() => toggleSelect(stu.id)}
                          style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                        />
                      </td>
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {stu.photoUrl ? (
                            <img src={stu.photoUrl} alt={stu.name} style={{ width: 34, height: 34, borderRadius: "999px", objectFit: "cover", border: "1px solid var(--border)" }} />
                          ) : (
                            <span style={{ width: 34, height: 34, borderRadius: "999px", background: stu.avatarBg, color: stu.avatarColor, display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 700, flexShrink: 0 }}>
                              {stu.initials}
                            </span>
                          )}
                          <strong style={{ color: "var(--heading)" }}>{stu.name}</strong>
                        </div>
                      </td>
                      <td style={{ padding: "11px 14px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                        {stu.admissionNo}
                      </td>
                      <td style={{ padding: "11px 14px" }}>
                        {stu.currentSection ? (
                          <StatusBadge tone="blue">Section {stu.currentSection}</StatusBadge>
                        ) : (
                          <span style={{ color: "var(--text-muted)" }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: "11px 14px" }}>
                        <Select
                          aria-label={`Assign section for ${stu.name}`}
                          value={stu.assignedSection}
                          onChange={(e) => handleSectionChange(stu, e.target.value)}
                        >
                          <option value="">Select</option>
                          {configuredSections.map((sec) => (
                            <option key={sec.name} value={sec.name}>Section {sec.name}</option>
                          ))}
                        </Select>
                      </td>
                      <td style={{ padding: "11px 16px", textAlign: "right" }}>
                        <Input
                          aria-label={`Roll number for ${stu.name}`}
                          invalid={isDupRoll}
                          value={stu.assignedRollNo}
                          placeholder="—"
                          onChange={(e) => handleRollChange(stu, e.target.value)}
                          style={{ width: 84, marginLeft: "auto", textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}
                        />
                        {isDupRoll && (
                          <div style={{ fontSize: 11, color: "var(--danger)", marginTop: 3 }}>Duplicate roll</div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sticky Bottom Action Bar (Save always visible) */}
      <StickyActionBar
        left={
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 size={16} style={{ color: unsavedCount > 0 ? "var(--warning)" : "var(--primary)" }} />
            {unsavedCount} unsaved change{unsavedCount === 1 ? "" : "s"}
            {duplicateRollIds.size > 0 && (
              <span style={{ fontSize: 12, color: "var(--danger)", fontWeight: 600 }}>
                · Duplicate roll numbers detected
              </span>
            )}
          </span>
        }
      >
        <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleReset} disabled={unsavedCount === 0}>
          Reset
        </Button>
        <Button variant="primary" icon={<Save size={15} />} onClick={handleSaveAllocation}>
          Save Allocation
        </Button>
      </StickyActionBar>
    </div>
  );
}
