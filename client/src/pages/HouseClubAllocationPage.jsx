import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  Sparkles,
  UserCheck,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  Textarea,
  ToastNotification,
} from "../components/ui/index.js";
import {
  getEnrolledStudents,
  subscribeStudentStore,
} from "../data/studentDirectoryStore.js";
import {
  createClub,
  createHouse,
  saveHouseClubAllocations,
  toggleClubStatus,
  toggleHouseStatus,
  updateClub,
  updateHouse,
  useHouseClubStore,
} from "../data/houseClubStore.js";

const PAGE_SIZE = 10;

export default function HouseClubAllocationPage({ activeBranch, activeYear }) {
  const { houses, clubs, allocations } = useHouseClubStore();
  const [studentTick, setStudentTick] = useState(0);
  useEffect(() => subscribeStudentStore(() => setStudentTick((t) => t + 1)), []);

  const students = useMemo(() => getEnrolledStudents(), [studentTick]);

  // Draft overrides keyed by studentId -> { houseId, clubIds }
  const [drafts, setDrafts] = useState({});
  const [selectedIds, setSelectedIds] = useState([]);

  // Filters & card filter
  const [cardFilter, setCardFilter] = useState("ALL"); // ALL | ASSIGNED | NO_HOUSE | IN_CLUB
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [houseFilter, setHouseFilter] = useState("");
  const [clubFilter, setClubFilter] = useState("");
  const [page, setPage] = useState(1);

  // Bulk toolbar state
  const [bulkHouseId, setBulkHouseId] = useState("");
  const [bulkClubIds, setBulkClubIds] = useState([]);
  const [bulkClubsOpen, setBulkClubsOpen] = useState(false);
  const bulkClubsRef = useRef(null);

  // Row "+" club picker
  const [addClubStudentId, setAddClubStudentId] = useState(null);
  const addClubRef = useRef(null);

  // Manage modals
  const [manageHousesOpen, setManageHousesOpen] = useState(false);
  const [houseFormOpen, setHouseFormOpen] = useState(false);
  const [editingHouseId, setEditingHouseId] = useState(null);
  const [houseForm, setHouseForm] = useState({ name: "", color: "#2563EB", description: "", status: "Active" });
  const [houseError, setHouseError] = useState("");

  const [manageClubsOpen, setManageClubsOpen] = useState(false);
  const [clubFormOpen, setClubFormOpen] = useState(false);
  const [editingClubId, setEditingClubId] = useState(null);
  const [clubForm, setClubForm] = useState({ name: "", description: "", status: "Active" });
  const [clubError, setClubError] = useState("");

  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  useEffect(() => {
    function onDocClick(e) {
      if (bulkClubsOpen && bulkClubsRef.current && !bulkClubsRef.current.contains(e.target)) {
        setBulkClubsOpen(false);
      }
      if (addClubStudentId && addClubRef.current && !addClubRef.current.contains(e.target)) {
        setAddClubStudentId(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [bulkClubsOpen, addClubStudentId]);

  const activeHouses = useMemo(() => houses.filter((h) => h.status === "Active"), [houses]);
  const activeClubs = useMemo(() => clubs.filter((c) => c.status === "Active"), [clubs]);
  const houseMap = useMemo(() => new Map(houses.map((h) => [h.id, h])), [houses]);
  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);

  // Merge students with saved allocations + unsaved drafts
  const mergedStudents = useMemo(() => {
    return students.map((stu) => {
      const saved = allocations[stu.id] || { houseId: "", clubIds: [] };
      const draft = drafts[stu.id];
      const houseId = draft ? draft.houseId : saved.houseId;
      const clubIds = draft ? draft.clubIds : saved.clubIds;
      const savedSorted = [...(saved.clubIds || [])].sort().join(",");
      const draftSorted = [...(clubIds || [])].sort().join(",");
      const isModified = Boolean(draft) && (houseId !== (saved.houseId || "") || draftSorted !== savedSorted);
      return {
        ...stu,
        houseId,
        clubIds,
        isModified,
      };
    });
  }, [students, allocations, drafts]);

  // Dynamic member counts for Manage modals
  const houseMemberCounts = useMemo(() => {
    const map = {};
    mergedStudents.forEach((s) => {
      if (s.houseId) map[s.houseId] = (map[s.houseId] || 0) + 1;
    });
    return map;
  }, [mergedStudents]);

  const clubMemberCounts = useMemo(() => {
    const map = {};
    mergedStudents.forEach((s) => {
      s.clubIds.forEach((cid) => {
        map[cid] = (map[cid] || 0) + 1;
      });
    });
    return map;
  }, [mergedStudents]);

  // Summary cards counts
  const summary = useMemo(() => {
    const total = mergedStudents.length;
    const houseAssigned = mergedStudents.filter((s) => Boolean(s.houseId)).length;
    const noHouse = total - houseAssigned;
    const inClub = mergedStudents.filter((s) => s.clubIds.length > 0).length;
    return { total, houseAssigned, noHouse, inClub };
  }, [mergedStudents]);

  const classOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.className).filter(Boolean))),
    [students]
  );

  const sectionOptions = useMemo(() => {
    const scoped = classFilter ? students.filter((s) => s.className === classFilter) : students;
    return Array.from(new Set(scoped.map((s) => s.section).filter(Boolean))).sort();
  }, [students, classFilter]);

  useEffect(() => {
    if (sectionFilter && !sectionOptions.includes(sectionFilter)) setSectionFilter("");
  }, [sectionOptions, sectionFilter]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedStudents.filter((s) => {
      if (cardFilter === "ASSIGNED" && !s.houseId) return false;
      if (cardFilter === "NO_HOUSE" && s.houseId) return false;
      if (cardFilter === "IN_CLUB" && s.clubIds.length === 0) return false;
      if (classFilter && s.className !== classFilter) return false;
      if (sectionFilter && s.section !== sectionFilter) return false;
      if (houseFilter && s.houseId !== houseFilter) return false;
      if (clubFilter && !s.clubIds.includes(clubFilter)) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.admissionNo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mergedStudents, cardFilter, classFilter, sectionFilter, houseFilter, clubFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredStudents.slice(startIdx, startIdx + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [cardFilter, classFilter, sectionFilter, houseFilter, clubFilter, search]);

  const unsavedCount = useMemo(
    () => mergedStudents.filter((s) => s.isModified).length,
    [mergedStudents]
  );

  const hasFilters = Boolean(cardFilter !== "ALL" || search || classFilter || sectionFilter || houseFilter || clubFilter);

  function resetFilters() {
    setCardFilter("ALL");
    setSearch("");
    setClassFilter("");
    setSectionFilter("");
    setHouseFilter("");
    setClubFilter("");
  }

  function updateStudentDraft(stu, patch) {
    setDrafts((prev) => {
      const current = prev[stu.id] || { houseId: stu.houseId, clubIds: [...stu.clubIds] };
      return {
        ...prev,
        [stu.id]: {
          houseId: patch.houseId !== undefined ? patch.houseId : current.houseId,
          clubIds: patch.clubIds !== undefined ? patch.clubIds : current.clubIds,
        },
      };
    });
  }

  function addClubToStudent(stu, clubId) {
    if (stu.clubIds.includes(clubId)) return;
    updateStudentDraft(stu, { clubIds: [...stu.clubIds, clubId] });
    setAddClubStudentId(null);
  }

  function removeClubFromStudent(stu, clubId) {
    updateStudentDraft(stu, { clubIds: stu.clubIds.filter((id) => id !== clubId) });
  }

  const allPageChecked = pageRows.length > 0 && pageRows.every((s) => selectedIds.includes(s.id));

  function toggleSelectAll() {
    if (allPageChecked) {
      setSelectedIds((prev) => prev.filter((id) => !pageRows.some((r) => r.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageRows.map((r) => r.id)])));
    }
  }

  function toggleSelect(id) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function handleApplyBulk() {
    if (!selectedIds.length) return;
    if (!bulkHouseId && bulkClubIds.length === 0) {
      showToast("Choose a house or at least one club to apply.", "warning");
      return;
    }
    setDrafts((prev) => {
      const next = { ...prev };
      selectedIds.forEach((id) => {
        const stu = mergedStudents.find((s) => s.id === id);
        if (!stu) return;
        const mergedClubs = Array.from(new Set([...stu.clubIds, ...bulkClubIds]));
        next[id] = {
          houseId: bulkHouseId || stu.houseId,
          clubIds: mergedClubs,
        };
      });
      return next;
    });
    showToast(`Applied updates to ${selectedIds.length} selected student(s).`);
    setBulkClubsOpen(false);
    setBulkClubIds([]);
    setBulkHouseId("");
  }

  function handleSaveAllocation() {
    const updates = {};
    mergedStudents.forEach((stu) => {
      if (stu.isModified) {
        updates[stu.id] = { houseId: stu.houseId, clubIds: stu.clubIds };
      }
    });
    const count = Object.keys(updates).length;
    if (count === 0) {
      showToast("No unsaved changes to save.", "info");
      return;
    }
    saveHouseClubAllocations(updates);
    setDrafts({});
    setSelectedIds([]);
    showToast(`Saved House & Club allocation for ${count} student${count === 1 ? "" : "s"}.`);
  }

  function handleResetDrafts() {
    setDrafts({});
    setSelectedIds([]);
    showToast("Unsaved allocation changes discarded.", "info");
  }

  // House modal handlers
  function openCreateHouse() {
    setEditingHouseId(null);
    setHouseForm({ name: "", color: "#2563EB", description: "", status: "Active" });
    setHouseError("");
    setHouseFormOpen(true);
  }

  function openEditHouse(house) {
    setEditingHouseId(house.id);
    setHouseForm({ name: house.name, color: house.color, description: house.description || "", status: house.status });
    setHouseError("");
    setHouseFormOpen(true);
  }

  function submitHouseForm(e) {
    e.preventDefault();
    setHouseError("");
    try {
      if (editingHouseId) {
        updateHouse(editingHouseId, houseForm);
        showToast(`House "${houseForm.name.trim()}" updated.`);
      } else {
        createHouse(houseForm);
        showToast(`House "${houseForm.name.trim()}" created.`);
      }
      setHouseFormOpen(false);
    } catch (err) {
      setHouseError(err.message);
    }
  }

  // Club modal handlers
  function openCreateClub() {
    setEditingClubId(null);
    setClubForm({ name: "", description: "", status: "Active" });
    setClubError("");
    setClubFormOpen(true);
  }

  function openEditClub(club) {
    setEditingClubId(club.id);
    setClubForm({ name: club.name, description: club.description || "", status: club.status });
    setClubError("");
    setClubFormOpen(true);
  }

  function submitClubForm(e) {
    e.preventDefault();
    setClubError("");
    try {
      if (editingClubId) {
        updateClub(editingClubId, clubForm);
        showToast(`Club "${clubForm.name.trim()}" updated.`);
      } else {
        createClub(clubForm);
        showToast(`Club "${clubForm.name.trim()}" created.`);
      }
      setClubFormOpen(false);
    } catch (err) {
      setClubError(err.message);
    }
  }

  const cards = [
    { id: "ALL", label: "Total Students", value: summary.total, bg: "var(--primary-soft)", color: "var(--primary)", border: "var(--primary)", Icon: Users },
    { id: "ASSIGNED", label: "House Assigned", value: summary.houseAssigned, bg: "var(--success-bg)", color: "var(--success)", border: "var(--success)", Icon: UserCheck },
    { id: "NO_HOUSE", label: "No House", value: summary.noHouse, bg: "var(--warning-bg)", color: "var(--warning)", border: "var(--warning)", Icon: UserMinus },
    { id: "IN_CLUB", label: "In a Club", value: summary.inClub, bg: "var(--indigo-bg)", color: "var(--indigo)", border: "var(--indigo)", Icon: Sparkles },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            House &amp; Club Allocation
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {activeBranch?.name || "Main Campus"} · Academic Year {activeYear?.name || "2026-2027"}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Button variant="secondary" icon={<Shield size={15} />} onClick={() => { setHouseFormOpen(false); setManageHousesOpen(true); }}>
            Manage Houses
          </Button>
          <Button variant="primary" icon={<Sparkles size={15} />} onClick={() => { setClubFormOpen(false); setManageClubsOpen(true); }}>
            Manage Clubs
          </Button>
        </div>
      </div>

      {/* 4 Clickable Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
        {cards.map(({ id, label, value, bg, color, border, Icon }) => {
          const isSelected = cardFilter === id;
          return (
            <button
              key={id}
              type="button"
              className="ps-kpi-card clickable"
              onClick={() => setCardFilter(id)}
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

      {/* Search & Filters */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or adm no..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select aria-label="Filter by class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>

          <Select aria-label="Filter by section" value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
            <option value="">All Sections</option>
            {sectionOptions.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
          </Select>

          <Select aria-label="Filter by house" value={houseFilter} onChange={(e) => setHouseFilter(e.target.value)}>
            <option value="">All Houses</option>
            {houses.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </Select>

          <Select aria-label="Filter by club" value={clubFilter} onChange={(e) => setClubFilter(e.target.value)}>
            <option value="">All Clubs</option>
            {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters}>
              Reset Filters
            </Button>
          )}
        </div>
      </section>

      {/* Bulk Toolbar + Student Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {/* Bulk Allocation Toolbar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "12px 16px", borderBottom: "1px solid var(--border)", background: "var(--surface-secondary)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
              {selectedIds.length} student{selectedIds.length === 1 ? "" : "s"} selected
            </span>

            <Select aria-label="Bulk choose house" value={bulkHouseId} onChange={(e) => setBulkHouseId(e.target.value)} style={{ width: 165 }}>
              <option value="">Choose House</option>
              {activeHouses.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </Select>

            <div ref={bulkClubsRef} style={{ position: "relative" }}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setBulkClubsOpen((o) => !o)}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  {bulkClubIds.length ? `Add Clubs (${bulkClubIds.length})` : "Add Clubs"}
                  <ChevronDown size={14} />
                </span>
              </Button>
              {bulkClubsOpen && (
                <div style={{ position: "absolute", left: 0, top: "calc(100% + 5px)", minWidth: 195, background: "#fff", border: "1px solid var(--border)", borderRadius: 9, boxShadow: "var(--shadow-lg)", padding: 6, zIndex: 35 }}>
                  {activeClubs.map((c) => {
                    const checked = bulkClubIds.includes(c.id);
                    return (
                      <label key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 9px", borderRadius: 6, cursor: "pointer", fontSize: 13 }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setBulkClubIds((prev) =>
                              checked ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                            )
                          }
                          style={{ accentColor: "var(--primary)" }}
                        />
                        <span style={{ width: 8, height: 8, borderRadius: "999px", background: c.color }} />
                        <span>{c.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <Button
              size="sm"
              variant="primary"
              disabled={selectedIds.length === 0}
              onClick={handleApplyBulk}
            >
              Apply to Selected
            </Button>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ width: 48, textAlign: "center", padding: "12px 10px" }}>
                  <input
                    type="checkbox"
                    aria-label="Select all students on page"
                    checked={allPageChecked}
                    disabled={pageRows.length === 0}
                    onChange={toggleSelectAll}
                    style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                  />
                </th>
                <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>Student Name</th>
                <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>Admission No.</th>
                <th style={{ textAlign: "center", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>Roll No.</th>
                <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 205 }}>House</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", minWidth: 240 }}>Clubs</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No students match the selected filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((stu) => {
                  const isChecked = selectedIds.includes(stu.id);
                  const currentHouse = houseMap.get(stu.houseId);
                  const selectableHouses =
                    currentHouse && currentHouse.status === "Inactive"
                      ? [currentHouse, ...activeHouses]
                      : activeHouses;
                  const addableClubs = activeClubs.filter((c) => !stu.clubIds.includes(c.id));
                  const pickerOpen = addClubStudentId === stu.id;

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
                          <div>
                            <strong style={{ color: "var(--heading)", display: "block" }}>{stu.name}</strong>
                            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{stu.className}{stu.section ? ` · Sec ${stu.section}` : ""}</span>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "11px 14px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{stu.admissionNo}</td>
                      <td style={{ padding: "11px 14px", textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{stu.rollNo || "—"}</td>
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span
                            aria-hidden="true"
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: "999px",
                              background: currentHouse?.color || "#CBD5E1",
                              flexShrink: 0,
                            }}
                          />
                          <Select
                            aria-label={`House for ${stu.name}`}
                            value={stu.houseId}
                            onChange={(e) => updateStudentDraft(stu, { houseId: e.target.value })}
                          >
                            <option value="">Select House</option>
                            {selectableHouses.map((h) => (
                              <option key={h.id} value={h.id}>
                                {h.name}{h.status === "Inactive" ? " (Inactive)" : ""}
                              </option>
                            ))}
                          </Select>
                        </div>
                      </td>
                      <td style={{ padding: "11px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", position: "relative" }}>
                          {stu.clubIds.map((cid) => {
                            const club = clubMap.get(cid);
                            if (!club) return null;
                            return (
                              <span
                                key={cid}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  padding: "3px 8px",
                                  borderRadius: 999,
                                  fontSize: 12,
                                  fontWeight: 600,
                                  background: `${club.color}18`,
                                  color: club.color,
                                  border: `1px solid ${club.color}33`,
                                }}
                              >
                                {club.name.replace(/\s+Club$/i, "")}
                                {club.status === "Inactive" ? " (Off)" : ""}
                                <button
                                  type="button"
                                  aria-label={`Remove ${club.name} from ${stu.name}`}
                                  onClick={() => removeClubFromStudent(stu, cid)}
                                  style={{ border: 0, background: "transparent", color: club.color, padding: 0, cursor: "pointer", display: "grid", placeItems: "center" }}
                                >
                                  <X size={12} />
                                </button>
                              </span>
                            );
                          })}
                          {addableClubs.length > 0 && (
                            <div ref={pickerOpen ? addClubRef : null} style={{ position: "relative" }}>
                              <button
                                type="button"
                                aria-label={`Add club for ${stu.name}`}
                                onClick={() => setAddClubStudentId(pickerOpen ? null : stu.id)}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 3,
                                  height: 24,
                                  padding: "0 8px",
                                  borderRadius: 999,
                                  border: "1px dashed var(--border)",
                                  background: "#ffffff",
                                  color: "var(--primary)",
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                <Plus size={12} />
                                {stu.clubIds.length === 0 ? "Add Club" : ""}
                              </button>
                              {pickerOpen && (
                                <div style={{ position: "absolute", left: 0, top: "calc(100% + 4px)", minWidth: 165, background: "#fff", border: "1px solid var(--border)", borderRadius: 8, boxShadow: "var(--shadow-lg)", padding: 4, zIndex: 35 }}>
                                  {addableClubs.map((c) => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => addClubToStudent(stu, c.id)}
                                      style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "6px 9px", border: 0, borderRadius: 6, background: "transparent", fontSize: 12.5, color: "var(--heading)", cursor: "pointer", textAlign: "left" }}
                                      onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                                      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                                    >
                                      <span style={{ width: 8, height: 8, borderRadius: "999px", background: c.color }} />
                                      {c.name}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "11px 16px", borderTop: "1px solid var(--border)", background: "var(--surface-secondary)", fontSize: 13, color: "var(--text-secondary)" }}>
          <span>
            {filteredStudents.length === 0
              ? "Showing 0 students"
              : `Showing ${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, filteredStudents.length)} of ${filteredStudents.length} students`}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            <Button size="sm" variant="secondary" disabled={safePage <= 1} icon={<ChevronLeft size={14} />} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>Next <ChevronRight size={14} /></span>
            </Button>
          </div>
        </div>
      </section>

      {/* Sticky Bottom Action Bar */}
      <StickyActionBar
        left={
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 size={16} style={{ color: unsavedCount > 0 ? "var(--warning)" : "var(--primary)" }} />
            {mergedStudents.length} students · {unsavedCount} unsaved change{unsavedCount === 1 ? "" : "s"}
          </span>
        }
      >
        <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleResetDrafts} disabled={unsavedCount === 0}>
          Reset
        </Button>
        <Button variant="primary" icon={<Save size={15} />} onClick={handleSaveAllocation}>
          Save Allocation
        </Button>
      </StickyActionBar>

      {/* Manage Houses Modal */}
      {manageHousesOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setManageHousesOpen(false); }}>
          <div className="ps-modal" style={{ maxWidth: 640, width: "92vw", maxHeight: "86vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>Manage Houses</h2>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={openCreateHouse}>Create House</Button>
                <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setManageHousesOpen(false)} />
              </div>
            </div>

            {houseFormOpen && (
              <form onSubmit={submitHouseForm} style={{ marginBottom: 16, padding: 14, borderRadius: 10, background: "var(--primary-soft)", border: "1px solid var(--primary-light)", display: "flex", flexDirection: "column", gap: 10 }}>
                {houseError && <div role="alert" style={{ color: "var(--danger)", fontSize: 13 }}>{houseError}</div>}
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto 130px", gap: 10, alignItems: "end" }}>
                  <FormField label="House Name" required>
                    <Input value={houseForm.name} onChange={(e) => setHouseForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Orange House" />
                  </FormField>
                  <FormField label="Colour">
                    <input type="color" value={houseForm.color} onChange={(e) => setHouseForm((p) => ({ ...p, color: e.target.value }))} style={{ width: 44, height: 38, border: "1px solid var(--border)", borderRadius: 8, background: "#fff", cursor: "pointer" }} />
                  </FormField>
                  <FormField label="Status">
                    <Select value={houseForm.status} onChange={(e) => setHouseForm((p) => ({ ...p, status: e.target.value }))}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </Select>
                  </FormField>
                </div>
                <FormField label="Description">
                  <Textarea rows={2} value={houseForm.description} onChange={(e) => setHouseForm((p) => ({ ...p, description: e.target.value }))} placeholder="Optional house motto or note" />
                </FormField>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  <Button size="sm" variant="secondary" onClick={() => setHouseFormOpen(false)}>Cancel</Button>
                  <Button size="sm" type="submit" variant="primary">Save House</Button>
                </div>
              </form>
            )}

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "10px 12px" }}>House Name</th>
                  <th style={{ textAlign: "center", padding: "10px 12px" }}>Colour</th>
                  <th style={{ textAlign: "right", padding: "10px 12px" }}>Members</th>
                  <th style={{ textAlign: "left", padding: "10px 12px" }}>Status</th>
                  <th style={{ textAlign: "right", padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {houses.map((h) => (
                  <tr key={h.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--heading)" }}>{h.name}</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: "999px", background: h.color }} />
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{houseMemberCounts[h.id] || 0}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <StatusBadge tone={h.status === "Active" ? "success" : "red"}>{h.status}</StatusBadge>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <Button size="sm" variant="ghost" icon={<Edit3 size={13} />} onClick={() => openEditHouse(h)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => { toggleHouseStatus(h.id); showToast(`${h.name} ${h.status === "Active" ? "deactivated" : "reactivated"}.`); }}>
                        {h.status === "Active" ? "Deactivate" : "Reactivate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manage Clubs Modal */}
      {manageClubsOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setManageClubsOpen(false); }}>
          <div className="ps-modal" style={{ maxWidth: 640, width: "92vw", maxHeight: "86vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>Manage Clubs</h2>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={openCreateClub}>Create Club</Button>
                <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setManageClubsOpen(false)} />
              </div>
            </div>

            {clubFormOpen && (
              <form onSubmit={submitClubForm} style={{ marginBottom: 16, padding: 14, borderRadius: 10, background: "var(--primary-soft)", border: "1px solid var(--primary-light)", display: "flex", flexDirection: "column", gap: 10 }}>
                {clubError && <div role="alert" style={{ color: "var(--danger)", fontSize: 13 }}>{clubError}</div>}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 140px", gap: 10, alignItems: "end" }}>
                  <FormField label="Club Name" required>
                    <Input value={clubForm.name} onChange={(e) => setClubForm((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. Robotics Club" />
                  </FormField>
                  <FormField label="Status">
                    <Select value={clubForm.status} onChange={(e) => setClubForm((p) => ({ ...p, status: e.target.value }))}>
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </Select>
                  </FormField>
                </div>
                <FormField label="Description">
                  <Textarea rows={2} value={clubForm.description} onChange={(e) => setClubForm((p) => ({ ...p, description: e.target.value }))} placeholder="Optional club description" />
                </FormField>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  <Button size="sm" variant="secondary" onClick={() => setClubFormOpen(false)}>Cancel</Button>
                  <Button size="sm" type="submit" variant="primary">Save Club</Button>
                </div>
              </form>
            )}

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "10px 12px" }}>Club Name</th>
                  <th style={{ textAlign: "right", padding: "10px 12px" }}>Members</th>
                  <th style={{ textAlign: "left", padding: "10px 12px" }}>Status</th>
                  <th style={{ textAlign: "right", padding: "10px 12px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clubs.map((c) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 600, color: "var(--heading)" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        <span style={{ width: 9, height: 9, borderRadius: "999px", background: c.color }} />
                        {c.name}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{clubMemberCounts[c.id] || 0}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <StatusBadge tone={c.status === "Active" ? "success" : "red"}>{c.status}</StatusBadge>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <Button size="sm" variant="ghost" icon={<Edit3 size={13} />} onClick={() => openEditClub(c)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => { toggleClubStatus(c.id); showToast(`${c.name} ${c.status === "Active" ? "deactivated" : "reactivated"}.`); }}>
                        {c.status === "Active" ? "Deactivate" : "Reactivate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
