import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Clock,
  GraduationCap,
  LogOut,
  RotateCcw,
  Search,
  UserCheck,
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
import { getClassCapacityData } from "../data/classCapacityStore.js";
import {
  getEnrolledStudents,
  getStudentAcademicHistory,
  isStudentPromotedForYear,
  recordBranchTransfer,
  recordPromotions,
  recordSchoolLeaving,
  subscribeStudentStore,
} from "../data/studentDirectoryStore.js";

const CLASS_PROGRESSION = ["Nursery", "LKG", "UKG", "Class 1", "Class 2", "Class 3"];

function getNextClass(current) {
  const idx = CLASS_PROGRESSION.indexOf(current);
  if (idx >= 0 && idx < CLASS_PROGRESSION.length - 1) return CLASS_PROGRESSION[idx + 1];
  return current;
}

export default function PromotionTransferPage({
  activeBranch,
  activeYear,
  branches = [],
  academicYears = [],
}) {
  const [storeTick, setStoreTick] = useState(0);
  useEffect(() => subscribeStudentStore(() => setStoreTick((t) => t + 1)), []);

  const [mainTab, setMainTab] = useState("PROMOTION"); // PROMOTION | TRANSFER
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const students = useMemo(() => getEnrolledStudents(), [storeTick]);
  const capacityClasses = useMemo(() => getClassCapacityData(), []);

  const activeBranches = useMemo(
    () => branches.filter((b) => b.status === "ACTIVE"),
    [branches]
  );

  // Suggest next academic year cleanly
  const currentYearObj = activeYear || academicYears.find((y) => y.isActive) || academicYears[0];
  const suggestedNextYearObj = useMemo(() => {
    if (!currentYearObj) return academicYears[0] || null;
    const sorted = [...academicYears].filter((y) => !y.isArchived).sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    const idx = sorted.findIndex((y) => y.id === currentYearObj.id);
    if (idx >= 0 && idx < sorted.length - 1) return sorted[idx + 1];
    return currentYearObj;
  }, [academicYears, currentYearObj]);

  // ── PROMOTION STATE ────────────────────────────────────────────────────────
  const [fromClass, setFromClass] = useState("Class 1");
  const [fromSection, setFromSection] = useState("ALL");
  const [destYearId, setDestYearId] = useState(suggestedNextYearObj?.id || "");
  const [destClass, setDestClass] = useState(() => getNextClass("Class 1"));
  const [destDefaultSection, setDestDefaultSection] = useState("A");
  const [promoStatusFilter, setPromoStatusFilter] = useState("");
  const [promoSearch, setPromoSearch] = useState("");
  const [selectedPromoIds, setSelectedPromoIds] = useState([]);
  const [rowChoices, setRowChoices] = useState({}); // { [studentId]: { nextClass, nextSection } }
  const [promoError, setPromoError] = useState("");
  const [promoConfirmOpen, setPromoConfirmOpen] = useState(false);

  useEffect(() => {
    if (!destYearId && suggestedNextYearObj?.id) setDestYearId(suggestedNextYearObj.id);
  }, [suggestedNextYearObj, destYearId]);

  const destYearObj = academicYears.find((y) => y.id === destYearId) || suggestedNextYearObj;

  function getSectionsForClass(clsName) {
    const match = capacityClasses.find(
      (c) => String(c.className || c.name).toLowerCase() === String(clsName).toLowerCase()
    );
    if (match?.sections?.length) {
      return match.sections.map((s) => ({
        name: String(s.sectionName || s.name || "A"),
        capacity: Number(s.seatLimit ?? s.capacity ?? 45),
      }));
    }
    return [
      { name: "A", capacity: 45 },
      { name: "B", capacity: 45 },
      { name: "C", capacity: 45 },
    ];
  }

  const destSections = useMemo(() => getSectionsForClass(destClass), [capacityClasses, destClass]);
  const destTotalAvailable = useMemo(
    () => destSections.reduce((sum, s) => sum + s.capacity, 0),
    [destSections]
  );

  // Scoped promotion students
  const promoPool = useMemo(() => {
    return students
      .filter((s) => {
        if (s.status !== "Active") return false;
        if (s.className !== fromClass) return false;
        if (fromSection !== "ALL" && s.section !== fromSection) return false;
        return true;
      })
      .map((s) => {
        const promoted = isStudentPromotedForYear(s.id, destYearObj?.id || "");
        const choice = rowChoices[s.id] || {
          nextClass: destClass,
          nextSection: destDefaultSection || destSections[0]?.name || "A",
        };
        return {
          ...s,
          isPromoted: promoted,
          nextClass: choice.nextClass,
          nextSection: choice.nextSection,
        };
      });
  }, [students, fromClass, fromSection, destYearObj, destClass, destDefaultSection, destSections, rowChoices, storeTick]);

  const promoFiltered = useMemo(() => {
    const q = promoSearch.trim().toLowerCase();
    return promoPool.filter((s) => {
      if (promoStatusFilter === "PENDING" && s.isPromoted) return false;
      if (promoStatusFilter === "PROMOTED" && !s.isPromoted) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.admissionNo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [promoPool, promoStatusFilter, promoSearch]);

  const promoSummary = useMemo(() => {
    const total = promoPool.length;
    const promoted = promoPool.filter((s) => s.isPromoted).length;
    const pending = total - promoted;
    return { total, pending, promoted, selected: selectedPromoIds.length };
  }, [promoPool, selectedPromoIds]);

  const eligiblePromoRows = promoFiltered.filter((s) => !s.isPromoted);
  const allEligibleChecked =
    eligiblePromoRows.length > 0 && eligiblePromoRows.every((s) => selectedPromoIds.includes(s.id));

  function toggleSelectAllPromo() {
    if (allEligibleChecked) {
      setSelectedPromoIds([]);
    } else {
      setSelectedPromoIds(eligiblePromoRows.map((s) => s.id));
    }
  }

  function togglePromoStudent(id) {
    setSelectedPromoIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleReviewPromotion() {
    setPromoError("");
    if (selectedPromoIds.length === 0) {
      setPromoError("Select at least one pending student to promote.");
      return;
    }
    // Validate section capacity
    const countBySec = {};
    selectedPromoIds.forEach((id) => {
      const stu = promoPool.find((s) => s.id === id);
      if (!stu) return;
      countBySec[stu.nextSection] = (countBySec[stu.nextSection] || 0) + 1;
    });
    for (const [secName, count] of Object.entries(countBySec)) {
      const secObj = destSections.find((s) => s.name === secName);
      if (secObj && count > secObj.capacity) {
        setPromoError(`Selected count (${count}) exceeds Section ${secName} capacity (${secObj.capacity}).`);
        return;
      }
    }
    setPromoConfirmOpen(true);
  }

  function confirmPromotion() {
    const selectedPayload = selectedPromoIds
      .map((id) => {
        const stu = promoPool.find((s) => s.id === id);
        if (!stu || stu.isPromoted) return null;
        return { id: stu.id, nextClassName: stu.nextClass, nextSection: stu.nextSection };
      })
      .filter(Boolean);

    recordPromotions({
      students: selectedPayload,
      fromYearName: currentYearObj?.name || "2026-2027",
      toYearId: destYearObj?.id || "ay-2027-28",
      toYearName: destYearObj?.name || "2027-2028",
      fromClassName: fromClass,
    });
    setSelectedPromoIds([]);
    setPromoConfirmOpen(false);
    showToast(`Promoted ${selectedPayload.length} student${selectedPayload.length === 1 ? "" : "s"} to ${destYearObj?.name || "next year"}. Previous history preserved.`);
  }

  const sectionBreakdown = useMemo(() => {
    const map = {};
    selectedPromoIds.forEach((id) => {
      const stu = promoPool.find((s) => s.id === id);
      if (!stu) return;
      map[stu.nextSection] = (map[stu.nextSection] || 0) + 1;
    });
    return Object.entries(map).map(([secName, count]) => {
      const cap = destSections.find((s) => s.name === secName)?.capacity ?? 45;
      return { secName, count, remaining: Math.max(0, cap - count) };
    });
  }, [selectedPromoIds, promoPool, destSections]);

  // ── TRANSFER STATE ─────────────────────────────────────────────────────────
  const [transferType, setTransferType] = useState("BRANCH_TRANSFER"); // BRANCH_TRANSFER | SCHOOL_LEAVING
  const [transferSearch, setTransferSearch] = useState("");
  const [selectedTransferId, setSelectedTransferId] = useState("");
  const [destBranchId, setDestBranchId] = useState("");
  const [transferClass, setTransferClass] = useState("Class 1");
  const [transferSection, setTransferSection] = useState("A");
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [transferReason, setTransferReason] = useState("");
  const [transferRemarks, setTransferRemarks] = useState("");
  const [transferError, setTransferError] = useState("");
  const [transferConfirmOpen, setTransferConfirmOpen] = useState(false);

  const transferMatches = useMemo(() => {
    const q = transferSearch.trim().toLowerCase();
    const list = students.filter((s) => s.status === "Active");
    if (!q) return list.slice(0, 6);
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        String(s.rollNo || "").toLowerCase().includes(q)
    );
  }, [students, transferSearch]);

  const transferStudent = students.find((s) => s.id === selectedTransferId) || null;
  const studentBranchId = transferStudent?.branchId || activeBranch?.id || "main-campus";
  const studentBranchName = branches.find((b) => b.id === studentBranchId)?.name || activeBranch?.name || "Main Campus";

  const availableDestBranches = useMemo(
    () => activeBranches.filter((b) => b.id !== studentBranchId),
    [activeBranches, studentBranchId]
  );

  useEffect(() => {
    if (!destBranchId && availableDestBranches.length > 0) {
      setDestBranchId(availableDestBranches[0].id);
    }
  }, [availableDestBranches, destBranchId]);

  const transferDestSections = useMemo(
    () => getSectionsForClass(transferClass),
    [capacityClasses, transferClass]
  );

  function resetTransferForm() {
    setTransferReason("");
    setTransferRemarks("");
    setEffectiveDate(new Date().toISOString().slice(0, 10));
    setTransferError("");
  }

  function handleReviewTransfer() {
    setTransferError("");
    if (!transferStudent) {
      setTransferError("Please select a student first.");
      return;
    }
    if (!effectiveDate) {
      setTransferError("Please choose an effective date.");
      return;
    }
    if (!transferReason.trim()) {
      setTransferError(
        transferType === "BRANCH_TRANSFER"
          ? "Please provide a reason for branch transfer."
          : "Please provide a reason for leaving."
      );
      return;
    }
    if (transferType === "BRANCH_TRANSFER") {
      if (!destBranchId || destBranchId === studentBranchId) {
        setTransferError("Choose a different active destination branch.");
        return;
      }
    }
    setTransferConfirmOpen(true);
  }

  function confirmTransfer() {
    if (!transferStudent) return;
    if (transferType === "BRANCH_TRANSFER") {
      const destBranchName = branches.find((b) => b.id === destBranchId)?.name || "Destination Branch";
      recordBranchTransfer({
        studentId: transferStudent.id,
        fromBranchName: studentBranchName,
        toBranchId: destBranchId,
        toBranchName: destBranchName,
        fromClassSection: `${transferStudent.className}${transferStudent.section ? ` - ${transferStudent.section}` : ""}`,
        toClassName: transferClass,
        toSection: transferSection,
        effectiveDate,
        reason: transferReason.trim(),
        remarks: transferRemarks.trim(),
      });
      showToast(`${transferStudent.name} transferred to ${destBranchName} (${transferClass} - ${transferSection}). History preserved.`);
    } else {
      recordSchoolLeaving({
        studentId: transferStudent.id,
        fromLabel: `${studentBranchName} · ${transferStudent.className}${transferStudent.section ? ` - ${transferStudent.section}` : ""}`,
        leavingDate: effectiveDate,
        reason: transferReason.trim(),
        remarks: transferRemarks.trim(),
      });
      showToast(`${transferStudent.name} marked as Inactive (School Leaving). All records preserved.`);
    }
    setTransferConfirmOpen(false);
    setSelectedTransferId("");
    resetTransferForm();
  }

  const selectedHistory = transferStudent ? getStudentAcademicHistory(transferStudent.id) : [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Promotion &amp; Transfer
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {activeBranch?.name || "Main Campus"} · Academic Year {currentYearObj?.name || "2026-2027"}
          </p>
        </div>

        {/* Internal Tabs */}
        <div role="tablist" style={{ display: "inline-flex", background: "#ffffff", border: "1px solid var(--border)", borderRadius: 10, padding: 4, gap: 4 }}>
          {[
            { id: "PROMOTION", label: "Promotion", Icon: GraduationCap },
            { id: "TRANSFER", label: "Transfer", Icon: ArrowRightLeft },
          ].map(({ id, label, Icon }) => {
            const active = mainTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMainTab(id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "7px 14px",
                  borderRadius: 7,
                  border: 0,
                  background: active ? "var(--primary)" : "transparent",
                  color: active ? "#ffffff" : "var(--text-secondary)",
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icon size={15} />
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {mainTab === "PROMOTION" ? (
        <>
          {/* 4 Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
            {[
              { label: "Total Students", value: promoSummary.total, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users },
              { label: "Pending Promotion", value: promoSummary.pending, bg: "var(--warning-bg)", color: "var(--warning)", Icon: Clock },
              { label: "Promoted", value: promoSummary.promoted, bg: "var(--success-bg)", color: "var(--success)", Icon: UserCheck },
              { label: "Selected Students", value: promoSummary.selected, bg: "var(--indigo-bg)", color: "var(--indigo)", Icon: CheckCircle2 },
            ].map(({ label, value, bg, color, Icon }) => (
              <div key={label} className="ps-kpi-card" style={{ cursor: "default", padding: "16px 18px", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>{value}</div>
                </div>
                <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
                  <Icon size={20} />
                </div>
              </div>
            ))}
          </div>

          {/* Current vs Destination Configuration */}
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
            <div className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>Current Academic Details</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
                <FormField label="Academic Year">
                  <Input value={currentYearObj?.name || "2026-2027"} readOnly disabled />
                </FormField>
                <FormField label="Class">
                  <Select
                    value={fromClass}
                    onChange={(e) => {
                      const next = e.target.value;
                      setFromClass(next);
                      setDestClass(getNextClass(next));
                      setSelectedPromoIds([]);
                      setRowChoices({});
                    }}
                  >
                    {CLASS_PROGRESSION.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </FormField>
                <FormField label="Section">
                  <Select value={fromSection} onChange={(e) => { setFromSection(e.target.value); setSelectedPromoIds([]); }}>
                    <option value="ALL">All Sections</option>
                    {getSectionsForClass(fromClass).map((s) => (
                      <option key={s.name} value={s.name}>Section {s.name}</option>
                    ))}
                  </Select>
                </FormField>
              </div>
            </div>

            <div className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 12, borderColor: "var(--primary-light)", background: "#FAFCFF" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>Destination Academic Details</h2>
                <StatusBadge tone="blue">{destTotalAvailable} seats</StatusBadge>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
                <FormField label="Academic Year">
                  <Select value={destYearId} onChange={(e) => { setDestYearId(e.target.value); setSelectedPromoIds([]); }}>
                    {academicYears.filter((y) => !y.isArchived).map((y) => (
                      <option key={y.id} value={y.id}>{y.name}</option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Class">
                  <Select value={destClass} onChange={(e) => { setDestClass(e.target.value); setRowChoices({}); }}>
                    {CLASS_PROGRESSION.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </FormField>
                <FormField label="Default Section">
                  <Select value={destDefaultSection} onChange={(e) => { setDestDefaultSection(e.target.value); setRowChoices({}); }}>
                    {destSections.map((s) => (
                      <option key={s.name} value={s.name}>Section {s.name} ({s.capacity})</option>
                    ))}
                  </Select>
                </FormField>
              </div>
            </div>
          </section>

          {promoError && (
            <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 10, background: "var(--danger-bg)", border: "1px solid #FECACA", color: "var(--danger)", fontSize: 13.5 }}>
              <AlertCircle size={16} />
              {promoError}
            </div>
          )}

          {/* Promotion Table */}
          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 340 }}>
                <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input value={promoSearch} onChange={(e) => setPromoSearch(e.target.value)} placeholder="Search student or admission no..." style={{ paddingLeft: 34 }} />
              </div>
              <Select value={promoStatusFilter} onChange={(e) => setPromoStatusFilter(e.target.value)} style={{ width: 170 }}>
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="PROMOTED">Promoted</option>
              </Select>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ width: 48, textAlign: "center", padding: "12px 10px" }}>
                      <input
                        type="checkbox"
                        aria-label="Select all eligible students"
                        checked={allEligibleChecked}
                        disabled={eligiblePromoRows.length === 0}
                        onChange={toggleSelectAllPromo}
                        style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                      />
                    </th>
                    {["Student Name", "Admission No.", "Current Class", "Next Class", "Next Section", "Status"].map((h) => (
                      <th key={h} style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {promoFiltered.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                        No active students found for {fromClass}.
                      </td>
                    </tr>
                  ) : (
                    promoFiltered.map((stu) => {
                      const isChecked = selectedPromoIds.includes(stu.id);
                      const nextOpts = getSectionsForClass(stu.nextClass);
                      return (
                        <tr key={stu.id} style={{ borderBottom: "1px solid var(--border)", background: isChecked ? "#F8FBFF" : "transparent", opacity: stu.isPromoted ? 0.72 : 1 }}>
                          <td style={{ textAlign: "center", padding: "11px 10px" }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={stu.isPromoted}
                              aria-label={`Select ${stu.name}`}
                              onChange={() => togglePromoStudent(stu.id)}
                              style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: stu.isPromoted ? "not-allowed" : "pointer" }}
                            />
                          </td>
                          <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <span style={{ width: 34, height: 34, borderRadius: "999px", background: stu.avatarBg, color: stu.avatarColor, display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 700, flexShrink: 0 }}>
                                {stu.initials}
                              </span>
                              <strong style={{ color: "var(--heading)" }}>{stu.name}</strong>
                            </div>
                          </td>
                          <td style={{ padding: "11px 14px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{stu.admissionNo}</td>
                          <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>{stu.className}{stu.section ? `-${stu.section}` : ""}</td>
                          <td style={{ padding: "11px 14px", width: 145 }}>
                            <Select
                              disabled={stu.isPromoted}
                              value={stu.nextClass}
                              onChange={(e) => setRowChoices((p) => ({ ...p, [stu.id]: { nextClass: e.target.value, nextSection: getSectionsForClass(e.target.value)[0]?.name || "A" } }))}
                            >
                              {CLASS_PROGRESSION.map((c) => (
                                <option key={c} value={c}>{c}{c === stu.className ? " (Retain)" : ""}</option>
                              ))}
                            </Select>
                          </td>
                          <td style={{ padding: "11px 14px", width: 130 }}>
                            <Select
                              disabled={stu.isPromoted}
                              value={stu.nextSection}
                              onChange={(e) => setRowChoices((p) => ({ ...p, [stu.id]: { nextClass: stu.nextClass, nextSection: e.target.value } }))}
                            >
                              {nextOpts.map((sec) => (
                                <option key={sec.name} value={sec.name}>{sec.name}</option>
                              ))}
                            </Select>
                          </td>
                          <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                            <StatusBadge tone={stu.isPromoted ? "success" : "amber"}>
                              {stu.isPromoted ? "Promoted" : "Pending"}
                            </StatusBadge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <StickyActionBar
            left={
              <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                {selectedPromoIds.length} student{selectedPromoIds.length === 1 ? "" : "s"} selected
              </span>
            }
          >
            <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={() => { setSelectedPromoIds([]); setRowChoices({}); setPromoError(""); }}>
              Reset
            </Button>
            <Button variant="primary" icon={<ArrowRight size={15} />} onClick={handleReviewPromotion} disabled={selectedPromoIds.length === 0}>
              Review Promotion
            </Button>
          </StickyActionBar>
        </>
      ) : (
        /* ── TRANSFER TAB ───────────────────────────────────────────────────── */
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Radio Type Selector */}
          <section className="ps-card" style={{ display: "flex", gap: 12, flexWrap: "wrap", padding: 14 }}>
            {[
              { id: "BRANCH_TRANSFER", label: "Branch Transfer", desc: "Move student to another active branch", Icon: Building2 },
              { id: "SCHOOL_LEAVING", label: "School Leaving", desc: "Mark student inactive & preserve history", Icon: LogOut },
            ].map(({ id, label, desc, Icon }) => {
              const active = transferType === id;
              return (
                <label
                  key={id}
                  style={{
                    flex: "1 1 240px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 14px",
                    borderRadius: 10,
                    border: `1.5px solid ${active ? "var(--primary)" : "var(--border)"}`,
                    background: active ? "var(--primary-soft)" : "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="transferType"
                    checked={active}
                    onChange={() => { setTransferType(id); setTransferError(""); }}
                    style={{ accentColor: "var(--primary)", width: 16, height: 16 }}
                  />
                  <Icon size={18} style={{ color: active ? "var(--primary)" : "var(--text-secondary)", flexShrink: 0 }} />
                  <div>
                    <strong style={{ display: "block", fontSize: 14, color: "var(--heading)" }}>{label}</strong>
                    <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{desc}</span>
                  </div>
                </label>
              );
            })}
          </section>

          {/* Student Search & Selection */}
          <section className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>Select Student</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              <div style={{ position: "relative" }}>
                <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input
                  value={transferSearch}
                  onChange={(e) => setTransferSearch(e.target.value)}
                  placeholder="Search name, admission no. or roll no..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select value={selectedTransferId} onChange={(e) => { setSelectedTransferId(e.target.value); setTransferError(""); }}>
                <option value="">Choose an active student</option>
                {transferMatches.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.admissionNo} · {s.className}{s.section ? `-${s.section}` : ""})
                  </option>
                ))}
              </Select>
            </div>

            {transferStudent && (
              <div style={{ padding: 14, borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <span style={{ width: 44, height: 44, borderRadius: "999px", background: transferStudent.avatarBg, color: transferStudent.avatarColor, display: "grid", placeItems: "center", fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
                  {transferStudent.initials}
                </span>
                <div style={{ flex: "1 1 200px" }}>
                  <strong style={{ fontSize: 15, color: "var(--heading)" }}>{transferStudent.name}</strong>
                  <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>
                    {transferStudent.admissionNo} · Roll {transferStudent.rollNo || "—"} · {studentBranchName} · {transferStudent.className}{transferStudent.section ? ` - Section ${transferStudent.section}` : ""} · {currentYearObj?.name || "2026-2027"}
                  </div>
                </div>
                <StatusBadge tone="success">{transferStudent.status}</StatusBadge>
              </div>
            )}
          </section>

          {transferError && (
            <div role="alert" style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 10, background: "var(--danger-bg)", border: "1px solid #FECACA", color: "var(--danger)", fontSize: 13.5 }}>
              <AlertCircle size={16} />
              {transferError}
            </div>
          )}

          {/* Branch Transfer OR School Leaving Form */}
          <section className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
              {transferType === "BRANCH_TRANSFER" ? "Branch Transfer Details" : "School Leaving Details"}
            </h2>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 13 }}>
              {transferType === "BRANCH_TRANSFER" && (
                <>
                  <FormField label="Current Branch">
                    <Input value={studentBranchName} readOnly disabled />
                  </FormField>

                  <FormField label="Destination Branch" required>
                    <Select value={destBranchId} onChange={(e) => setDestBranchId(e.target.value)}>
                      {availableDestBranches.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label="Destination Class" required>
                    <Select value={transferClass} onChange={(e) => { setTransferClass(e.target.value); setTransferSection(getSectionsForClass(e.target.value)[0]?.name || "A"); }}>
                      {CLASS_PROGRESSION.map((c) => <option key={c} value={c}>{c}</option>)}
                    </Select>
                  </FormField>

                  <FormField label="Destination Section" required>
                    <Select value={transferSection} onChange={(e) => setTransferSection(e.target.value)}>
                      {transferDestSections.map((sec) => (
                        <option key={sec.name} value={sec.name}>Section {sec.name} ({sec.capacity} seats)</option>
                      ))}
                    </Select>
                  </FormField>
                </>
              )}

              <FormField label={transferType === "BRANCH_TRANSFER" ? "Effective Date" : "Leaving Date"} required>
                <Input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} />
              </FormField>

              <FormField label={transferType === "BRANCH_TRANSFER" ? "Reason for Transfer" : "Reason for Leaving"} required>
                <Input
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder={transferType === "BRANCH_TRANSFER" ? "e.g. Family relocation" : "e.g. Moving to another city"}
                />
              </FormField>

              <div style={{ gridColumn: "1 / -1" }}>
                <FormField label="Remarks (optional)">
                  <Textarea rows={2} value={transferRemarks} onChange={(e) => setTransferRemarks(e.target.value)} placeholder="Optional administrative notes" />
                </FormField>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={resetTransferForm}>Reset</Button>
              <Button variant="primary" onClick={handleReviewTransfer}>
                {transferType === "BRANCH_TRANSFER" ? "Review Transfer" : "Review School Leaving"}
              </Button>
            </div>
          </section>

          {selectedHistory.length > 0 && (
            <section className="ps-card">
              <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>Student Academic History</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {selectedHistory.map((h, i) => (
                  <div key={i} style={{ padding: "9px 12px", borderRadius: 8, background: "var(--surface-secondary)", border: "1px solid var(--border)", fontSize: 13 }}>
                    <strong>{h.type.replaceAll("_", " ")}</strong> · <span style={{ color: "var(--text-secondary)" }}>{h.date}</span>
                    <div style={{ marginTop: 2 }}>{h.from} → <strong>{h.to}</strong> ({h.reason})</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Promotion Confirmation Modal */}
      {promoConfirmOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setPromoConfirmOpen(false); }}>
          <div className="ps-modal" style={{ maxWidth: 480, width: "92vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>Confirm Promotion</h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setPromoConfirmOpen(false)} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13.5 }}>
              <div><strong>Academic Year:</strong> {currentYearObj?.name} → {destYearObj?.name}</div>
              <div><strong>Class:</strong> {fromClass} → {destClass}</div>
              <div><strong>Selected Students:</strong> {selectedPromoIds.length}</div>
              <div style={{ padding: 10, borderRadius: 8, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
                <strong style={{ display: "block", marginBottom: 6 }}>Destination Section Allocation</strong>
                {sectionBreakdown.map((b) => (
                  <div key={b.secName} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span>Section {b.secName}: {b.count} student{b.count === 1 ? "" : "s"}</span>
                    <span style={{ color: "var(--success)", fontWeight: 600 }}>{b.remaining} seats left</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
              <Button variant="secondary" onClick={() => setPromoConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={confirmPromotion}>Confirm Promotion</Button>
            </div>
          </div>
        </div>
      )}

      {/* Transfer / School Leaving Confirmation Modal */}
      {transferConfirmOpen && transferStudent && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setTransferConfirmOpen(false); }}>
          <div className="ps-modal" style={{ maxWidth: 460, width: "92vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
                {transferType === "BRANCH_TRANSFER" ? "Confirm Branch Transfer" : "Confirm School Leaving"}
              </h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setTransferConfirmOpen(false)} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13.5 }}>
              <div><strong>Student:</strong> {transferStudent.name} ({transferStudent.admissionNo})</div>
              {transferType === "BRANCH_TRANSFER" ? (
                <>
                  <div><strong>From Branch:</strong> {studentBranchName}</div>
                  <div><strong>To Branch:</strong> {branches.find((b) => b.id === destBranchId)?.name} ({transferClass} - Section {transferSection})</div>
                </>
              ) : (
                <div><strong>Status After Leaving:</strong> <StatusBadge tone="red">Inactive</StatusBadge> (records preserved)</div>
              )}
              <div><strong>Effective Date:</strong> {effectiveDate}</div>
              <div><strong>Reason:</strong> {transferReason}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
              <Button variant="secondary" onClick={() => setTransferConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={confirmTransfer}>
                {transferType === "BRANCH_TRANSFER" ? "Confirm Transfer" : "Confirm Leaving"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
