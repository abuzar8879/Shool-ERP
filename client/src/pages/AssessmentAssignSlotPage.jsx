import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  MapPin,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Video,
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
} from "../components/ui/index.js";
import {
  ASSESSMENT_CLASSES,
  ASSESSMENT_TYPES,
  assignStudentsToSlot,
  formatDateShort,
  formatTime12h,
  reassignStudentSlot,
  useAssessmentStore,
} from "../data/assessmentStore.js";

export default function AssessmentAssignSlotPage() {
  const [searchParams] = useSearchParams();
  const { slots, students, assignments } = useAssessmentStore();

  const initialSlotId = searchParams.get("slotId") || "";
  const initialSlot = slots.find((s) => s.id === initialSlotId) || slots[0];

  const [className, setClassName] = useState(initialSlot?.className || "Class 1");
  const [assessmentType, setAssessmentType] = useState(initialSlot?.assessmentType || "Entrance Test");
  const [slotId, setSlotId] = useState(initialSlot?.id || "");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [reassignSlotId, setReassignSlotId] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  // Sync slot dropdown when arriving from Create Slot -> Assign Students
  useEffect(() => {
    const qSlotId = searchParams.get("slotId");
    if (!qSlotId) return;
    const match = slots.find((s) => s.id === qSlotId);
    if (match) {
      setClassName(match.className);
      setAssessmentType(match.assessmentType);
      setSlotId(match.id);
      setSelectedIds([]);
    }
  }, [searchParams, slots]);

  const matchingSlots = useMemo(
    () => slots.filter((s) => s.className === className && s.assessmentType === assessmentType),
    [slots, className, assessmentType]
  );

  useEffect(() => {
    if (!matchingSlots.some((s) => s.id === slotId)) {
      setSlotId(matchingSlots[0]?.id || "");
      setSelectedIds([]);
    }
  }, [matchingSlots, slotId]);

  const activeSlot = slots.find((s) => s.id === slotId) || null;

  // Map student -> assigned slot for the selected assessment type
  const assignedSlotByStudent = useMemo(() => {
    const sameTypeIds = new Set(
      slots.filter((s) => s.assessmentType === assessmentType).map((s) => s.id)
    );
    const map = {};
    assignments.forEach((a) => {
      if (sameTypeIds.has(a.slotId)) {
        map[a.studentId] = a.slotId;
      }
    });
    return map;
  }, [slots, assignments, assessmentType]);

  const eligibleStudents = useMemo(() => {
    return students.filter((st) => {
      if (!st.documentsVerified) return false;
      if (["REJECTED", "CONFIRMED"].includes(st.applicationStatus)) return false;
      if (st.className !== className) return false;
      if (assessmentType === "Entrance Test" && !st.requiresEntranceTest) return false;
      if (assessmentType === "Interview" && !st.requiresInterview) return false;
      return true;
    });
  }, [students, className, assessmentType]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return eligibleStudents;
    return eligibleStudents.filter(
      (s) => s.name.toLowerCase().includes(q) || s.applicationNo.toLowerCase().includes(q)
    );
  }, [eligibleStudents, search]);

  const assignedCount = useMemo(
    () => eligibleStudents.filter((s) => Boolean(assignedSlotByStudent[s.id])).length,
    [eligibleStudents, assignedSlotByStudent]
  );
  const unassignedCount = Math.max(0, eligibleStudents.length - assignedCount);

  const slotAssignedTotal = activeSlot
    ? assignments.filter((a) => a.slotId === activeSlot.id).length
    : 0;
  const remainingPlaces = activeSlot ? Math.max(0, activeSlot.maxStudents - slotAssignedTotal) : 0;
  const capacityPct = activeSlot && activeSlot.maxStudents > 0
    ? Math.min(100, Math.round((slotAssignedTotal / activeSlot.maxStudents) * 100))
    : 0;

  const unassignedVisible = filteredStudents.filter((s) => !assignedSlotByStudent[s.id]);
  const allSelectableChecked =
    unassignedVisible.length > 0 &&
    unassignedVisible.slice(0, remainingPlaces).every((s) => selectedIds.includes(s.id));

  function toggleStudent(id) {
    if (!activeSlot) return;
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= remainingPlaces) {
        showToast(`Slot ${activeSlot.id} has only ${remainingPlaces} place(s) remaining.`, "warning");
        return prev;
      }
      return [...prev, id];
    });
  }

  function toggleSelectAll() {
    if (!activeSlot) return;
    if (allSelectableChecked) {
      setSelectedIds([]);
      return;
    }
    const allowed = unassignedVisible.slice(0, remainingPlaces).map((s) => s.id);
    setSelectedIds(allowed);
    if (unassignedVisible.length > remainingPlaces) {
      showToast(`Selected first ${allowed.length} student(s) within remaining capacity.`, "info");
    }
  }

  function handleAssign() {
    if (!activeSlot || selectedIds.length === 0) return;
    try {
      const count = assignStudentsToSlot(activeSlot.id, selectedIds);
      setSelectedIds([]);
      showToast(`Assigned ${count} student${count === 1 ? "" : "s"} to slot ${activeSlot.id}.`);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  function handleReassignSubmit(e) {
    e.preventDefault();
    if (!reassignTarget || !reassignSlotId) return;
    try {
      reassignStudentSlot(reassignTarget.student.id, reassignTarget.fromSlotId, reassignSlotId);
      showToast(`Reassigned ${reassignTarget.student.name} to ${reassignSlotId}.`);
      setReassignTarget(null);
    } catch (err) {
      showToast(err.message, "error");
    }
  }

  const alternateSlots = reassignTarget
    ? slots.filter(
        (s) =>
          s.assessmentType === assessmentType &&
          s.id !== reassignTarget.fromSlotId &&
          s.status !== "COMPLETED"
      )
    : [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Header */}
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Assign Slot to Students
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
          Only verified applicants requiring the selected assessment are listed.
        </p>
      </div>

      {/* 3 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { label: "Eligible Students", value: eligibleStudents.length, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users },
          { label: "Assigned", value: assignedCount, bg: "var(--success-bg)", color: "var(--success)", Icon: UserCheck },
          { label: "Unassigned", value: unassignedCount, bg: "var(--warning-bg)", color: "var(--warning)", Icon: UserMinus },
        ].map(({ label, value, bg, color, Icon }) => (
          <div key={label} className="ps-kpi-card" style={{ cursor: "default", padding: "16px 18px", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                {value}
              </div>
            </div>
            <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Selection Controls & Slot Capacity Card */}
      <section className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
          <FormField label="Class">
            <Select value={className} onChange={(e) => { setClassName(e.target.value); setSelectedIds([]); }}>
              {ASSESSMENT_CLASSES.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </Select>
          </FormField>

          <FormField label="Assessment Type">
            <Select value={assessmentType} onChange={(e) => { setAssessmentType(e.target.value); setSelectedIds([]); }}>
              {ASSESSMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </Select>
          </FormField>

          <FormField label="Slot">
            <Select value={slotId} onChange={(e) => { setSlotId(e.target.value); setSelectedIds([]); }}>
              {matchingSlots.length === 0 ? (
                <option value="">No slots available</option>
              ) : (
                matchingSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {formatDateShort(s.date)}, {formatTime12h(s.startTime)}
                  </option>
                ))
              )}
            </Select>
          </FormField>
        </div>

        {activeSlot && (
          <div style={{ padding: "14px 16px", borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, color: "var(--heading)" }}>
                {activeSlot.mode === "Online" ? (
                  <Video size={16} style={{ color: "var(--primary)" }} />
                ) : (
                  <MapPin size={16} style={{ color: "var(--primary)" }} />
                )}
                <strong>{activeSlot.id}</strong>
                <span>·</span>
                <span>{activeSlot.mode === "Online" ? activeSlot.meetingLink : activeSlot.venue}</span>
              </div>
              <div style={{ display: "flex", gap: 16, fontSize: 13, color: "var(--text-secondary)", flexWrap: "wrap" }}>
                <span>Assigned: <strong style={{ color: "var(--heading)" }}>{slotAssignedTotal}</strong></span>
                <span>Max Capacity: <strong style={{ color: "var(--heading)" }}>{activeSlot.maxStudents}</strong></span>
                <span>Remaining: <strong style={{ color: remainingPlaces > 0 ? "var(--success)" : "var(--danger)" }}>{remainingPlaces}</strong></span>
                <span><strong style={{ color: "var(--primary)" }}>{capacityPct}%</strong> full</span>
              </div>
            </div>

            <div style={{ width: "100%", height: 8, borderRadius: 999, background: "#E2E8F0", overflow: "hidden" }}>
              <div
                style={{
                  width: `${capacityPct}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: capacityPct >= 100 ? "var(--danger)" : "var(--primary)",
                  transition: "width 0.2s ease",
                }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Search & Student Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 380 }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or application number..."
              style={{ paddingLeft: 34 }}
            />
          </div>
          <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            {filteredStudents.length} eligible student{filteredStudents.length === 1 ? "" : "s"}
          </span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ width: 52, textAlign: "center", padding: "12px 10px" }}>
                  <input
                    type="checkbox"
                    aria-label="Select all eligible students within capacity"
                    checked={allSelectableChecked}
                    disabled={!activeSlot || remainingPlaces === 0 || unassignedVisible.length === 0}
                    onChange={toggleSelectAll}
                    style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                  />
                </th>
                {["Student", "Application No.", "Class", "Slot", "Status"].map((label) => (
                  <th key={label} style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No eligible students found for {className} · {assessmentType}.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st) => {
                  const assignedSlotId = assignedSlotByStudent[st.id] || "";
                  const isAssigned = Boolean(assignedSlotId);
                  const isChecked = selectedIds.includes(st.id);
                  return (
                    <tr key={st.id} style={{ borderBottom: "1px solid var(--border)", background: isChecked ? "#F8FBFF" : "transparent" }}>
                      <td style={{ textAlign: "center", padding: "12px 10px" }}>
                        {isAssigned ? (
                          <span style={{ color: "var(--text-muted)" }}>—</span>
                        ) : (
                          <input
                            type="checkbox"
                            checked={isChecked}
                            aria-label={`Select ${st.name}`}
                            disabled={!activeSlot}
                            onChange={() => toggleStudent(st.id)}
                            style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                          />
                        )}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ width: 34, height: 34, borderRadius: "999px", background: st.avatarBg, color: st.avatarColor, display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 700, flexShrink: 0 }}>
                            {st.initials}
                          </span>
                          <strong style={{ color: "var(--heading)" }}>{st.name}</strong>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{st.applicationNo}</td>
                      <td style={{ padding: "12px 16px" }}>{st.className}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 600, color: isAssigned ? "var(--primary)" : "var(--text-muted)" }}>
                        {assignedSlotId || "—"}
                      </td>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <StatusBadge tone={isAssigned ? "success" : "amber"}>
                            {isAssigned ? "Assigned" : "Unassigned"}
                          </StatusBadge>
                          {isAssigned && alternateSlots.length >= 0 && slots.filter((s) => s.assessmentType === assessmentType && s.id !== assignedSlotId && s.status !== "COMPLETED").length > 0 && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                const alts = slots.filter((s) => s.assessmentType === assessmentType && s.id !== assignedSlotId && s.status !== "COMPLETED");
                                setReassignTarget({ student: st, fromSlotId: assignedSlotId });
                                setReassignSlotId(alts[0]?.id || "");
                              }}
                            >
                              Reassign
                            </Button>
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
      </section>

      {/* Sticky Bottom Action Bar */}
      <StickyActionBar
        left={
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 size={16} style={{ color: "var(--primary)" }} />
            {selectedIds.length} student{selectedIds.length === 1 ? "" : "s"} selected
          </span>
        }
      >
        <Button variant="secondary" onClick={() => setSelectedIds([])} disabled={selectedIds.length === 0}>
          Clear Selection
        </Button>
        <Button
          variant="primary"
          icon={<UserPlus size={15} />}
          onClick={handleAssign}
          disabled={!activeSlot || selectedIds.length === 0}
        >
          Assign {selectedIds.length} Student{selectedIds.length === 1 ? "" : "s"}
        </Button>
      </StickyActionBar>

      {/* Controlled Reassign Modal */}
      {reassignTarget && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setReassignTarget(null); }}>
          <div className="ps-modal" style={{ maxWidth: 420, width: "92vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
                Reassign Slot — {reassignTarget.student.name}
              </h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setReassignTarget(null)} />
            </div>
            <form onSubmit={handleReassignSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)" }}>
                Current slot: <strong>{reassignTarget.fromSlotId}</strong>
              </p>
              <FormField label="Move to Slot" required>
                <Select value={reassignSlotId} onChange={(e) => setReassignSlotId(e.target.value)}>
                  {alternateSlots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id} · {formatDateShort(s.date)}, {formatTime12h(s.startTime)}
                    </option>
                  ))}
                </Select>
              </FormField>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
                <Button variant="secondary" onClick={() => setReassignTarget(null)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={!reassignSlotId}>Confirm Reassign</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
