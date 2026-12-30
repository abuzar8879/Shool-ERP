import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  Layers,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  Select,
  SideDrawer,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getAllocations, subscribeAllocationStore } from "../../data/subjectTeacherAllocationStore.js";
import { getTeacherById } from "../../data/teacherStore.js";
import {
  SUBJECT_TYPES,
  assignSubjectsToClassSections,
  createSubject,
  getAllSubjects,
  getClassSubjectAllocations,
  getSubjectById,
  removeClassSubjectAllocation,
  subscribeSubjectStore,
  toggleSubjectStatus,
  updateClassSubjectAllocation,
  updateSubject,
} from "../../data/subjectManagementStore.js";

function statusPill(status) {
  if (status === "Active") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  return { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" };
}

export default function SubjectManagementPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
}) {
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("master"); // master | allocation

  // Filters — Subject Master
  const [mSearch, setMSearch] = useState("");
  const [mType, setMType] = useState("ALL");
  const [mStatus, setMStatus] = useState("ALL");
  const [mOnlyUnassigned, setMOnlyUnassigned] = useState(false);
  const [mPage, setMPage] = useState(1);
  const [mPageSize, setMPageSize] = useState(10);

  // Filters — Class-wise Allocation
  const [aYear, setAYear] = useState(activeYear?.id || "ay-2026-27");
  const [aClass, setAClass] = useState("ALL");
  const [aSection, setASection] = useState("ALL");
  const [aSubject, setASubject] = useState("ALL");
  const [aStatus, setAStatus] = useState("ALL");
  const [aPage, setAPage] = useState(1);
  const [aPageSize, setAPageSize] = useState(10);

  // Drawers & Modals
  const [subjectDrawer, setSubjectDrawer] = useState(null); // { mode: 'add'|'edit', id?, name, code, shortName, type, status }
  const [assignDrawerOpen, setAssignDrawerOpen] = useState(false);
  const [assignClass, setAssignClass] = useState("");
  const [assignSections, setAssignSections] = useState([]);
  const [assignSearch, setAssignSearch] = useState("");
  const [assignSelection, setAssignSelection] = useState({}); // { [subjectId]: { checked: bool, compulsory: bool } }
  const [editAllocModal, setEditAllocModal] = useState(null);
  const [viewSubject, setViewSubject] = useState(null);
  const [drawerError, setDrawerError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const u1 = subscribeSubjectStore(() => setTick((v) => v + 1));
    const u2 = subscribeAllocationStore(() => setTick((v) => v + 1));
    return () => { u1(); u2(); };
  }, []);
  useEffect(() => { if (activeYear?.id) setAYear(activeYear.id); }, [activeYear?.id]);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }]),
    [academicYears, activeYear]
  );
  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: aYear || activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, aYear, activeYear?.id]
  );

  const allSubjects = useMemo(() => getAllSubjects(), [tick]);
  const allClassAllocs = useMemo(() => getClassSubjectAllocations(scope), [scope, tick]);
  const teacherAllocs = useMemo(() => getAllocations(scope), [scope, tick]);

  const unassignedSubjectCount = useMemo(
    () => allSubjects.filter((s) => !(s.classNames || []).length).length,
    [allSubjects]
  );

  const summary = useMemo(
    () => ({
      total: allSubjects.length,
      active: allSubjects.filter((s) => s.status === "Active").length,
      inactive: allSubjects.filter((s) => s.status === "Inactive").length,
      unassigned: unassignedSubjectCount,
    }),
    [allSubjects, unassignedSubjectCount]
  );

  const filteredMaster = useMemo(() => {
    const q = mSearch.trim().toLowerCase();
    return allSubjects
      .filter((s) => (mType === "ALL" ? true : s.type === mType))
      .filter((s) => (mStatus === "ALL" ? true : s.status === mStatus))
      .filter((s) => (!mOnlyUnassigned ? true : !(s.classNames || []).length))
      .filter((s) => !q || `${s.name} ${s.code} ${s.shortName || ""}`.toLowerCase().includes(q));
  }, [allSubjects, mType, mStatus, mOnlyUnassigned, mSearch]);

  const pagedMaster = useMemo(
    () => filteredMaster.slice((mPage - 1) * mPageSize, mPage * mPageSize),
    [filteredMaster, mPage, mPageSize]
  );

  const filteredAllocs = useMemo(
    () => getClassSubjectAllocations(scope, { className: aClass, sectionName: aSection, subjectId: aSubject, status: aStatus }),
    [scope, aClass, aSection, aSubject, aStatus, tick]
  );
  const pagedAllocs = useMemo(
    () => filteredAllocs.slice((aPage - 1) * aPageSize, aPage * aPageSize),
    [filteredAllocs, aPage, aPageSize]
  );

  const assignSectionOptions = useMemo(
    () => (classList.find((c) => c.name === assignClass)?.sections || []).map((s) => s.name),
    [classList, assignClass]
  );

  const activeSubjectsForAssign = useMemo(() => {
    const q = assignSearch.trim().toLowerCase();
    return allSubjects
      .filter((s) => s.status === "Active")
      .filter((s) => !q || `${s.name} ${s.code}`.toLowerCase().includes(q));
  }, [allSubjects, assignSearch]);

  const handleSaveSubject = () => {
    if (!subjectDrawer) return;
    setDrawerError("");
    try {
      if (subjectDrawer.mode === "add") {
        createSubject({
          name: subjectDrawer.name,
          code: subjectDrawer.code,
          shortName: subjectDrawer.shortName,
          type: subjectDrawer.type,
          status: subjectDrawer.status,
        });
        setToast({ type: "success", message: `Subject "${subjectDrawer.name}" created.` });
      } else {
        updateSubject(subjectDrawer.id, {
          name: subjectDrawer.name,
          code: subjectDrawer.code,
          shortName: subjectDrawer.shortName,
          type: subjectDrawer.type,
          status: subjectDrawer.status,
        });
        setToast({ type: "success", message: `Subject "${subjectDrawer.name}" updated.` });
      }
      setSubjectDrawer(null);
    } catch (e) {
      setDrawerError(e.message);
    }
  };

  const handleSaveAssignDrawer = () => {
    setDrawerError("");
    const items = Object.entries(assignSelection)
      .filter(([, val]) => val?.checked)
      .map(([subjectId, val]) => ({ subjectId, compulsory: val.compulsory !== false }));
    try {
      const { addedCount, skippedCount } = assignSubjectsToClassSections({
        scope,
        className: assignClass,
        sectionNames: assignSections,
        items,
      });
      setAssignDrawerOpen(false);
      setAssignSelection({});
      setAssignSections([]);
      setToast({
        type: "success",
        message: `Assigned ${addedCount} subject allocation(s)${skippedCount ? ` (${skippedCount} already existed)` : ""}.`,
      });
      setTab("allocation");
    } catch (e) {
      setDrawerError(e.message);
    }
  };

  const getTeacherForClassAlloc = (row) => {
    const match = teacherAllocs.find(
      (t) => t.className === row.className && t.sectionName === row.sectionName && t.subjectId === row.subjectId
    );
    return match ? getTeacherById(match.teacherId) : null;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Subject Management
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Shared subject master and class-wise allocations powering Teacher Allocation, Timetables, Planning &amp; Reports.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button
            variant="secondary"
            onClick={() => {
              setDrawerError("");
              setAssignClass(classList[0]?.name || "");
              setAssignSections([]);
              setAssignSelection({});
              setAssignSearch("");
              setAssignDrawerOpen(true);
            }}
          >
            <Layers size={14} /> Assign Subjects to Classes
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setDrawerError("");
              setSubjectDrawer({ mode: "add", name: "", code: "", shortName: "", type: "Theory", status: "Active" });
            }}
          >
            <Plus size={14} /> Add Subject
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { key: "ALL", label: "Total Subjects", value: summary.total, color: "#2563EB", bg: "#EFF6FF", icon: BookOpen },
          { key: "Active", label: "Active Subjects", value: summary.active, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { key: "Inactive", label: "Inactive Subjects", value: summary.inactive, color: "#475569", bg: "#F1F5F9", icon: Power },
          { key: "UNASSIGNED", label: "Unassigned Subjects", value: summary.unassigned, color: "#B45309", bg: "#FEF3C7", icon: AlertCircle },
        ].map((card) => {
          const Icon = card.icon;
          const active =
            tab === "master" &&
            (card.key === "UNASSIGNED" ? mOnlyUnassigned : !mOnlyUnassigned && mStatus === card.key);
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setTab("master");
                if (card.key === "UNASSIGNED") {
                  setMOnlyUnassigned(true);
                  setMStatus("ALL");
                } else {
                  setMOnlyUnassigned(false);
                  setMStatus(card.key);
                }
                setMPage(1);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 16px",
                borderRadius: 12,
                background: "#fff",
                border: active ? `1.5px solid ${card.color}` : "1px solid var(--border)",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{card.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{card.value}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: card.bg, color: card.color, display: "grid", placeItems: "center" }}>
                <Icon size={20} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[
          { id: "master", label: `Subject Master (${allSubjects.length})` },
          { id: "allocation", label: `Class-wise Subject Allocation (${allClassAllocs.length})` },
        ].map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                padding: "10px 16px",
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                color: active ? "#2563EB" : "var(--muted)",
                background: "transparent",
                border: "none",
                borderBottom: active ? "2.5px solid #2563EB" : "2.5px solid transparent",
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SUBJECT MASTER */}
      {tab === "master" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ ...cardStyle, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "end" }}>
            <div>
              <label style={labelStyle}>Search</label>
              <Input value={mSearch} onChange={(e) => { setMSearch(e.target.value); setMPage(1); }} placeholder="Subject name or code..." />
            </div>
            <div>
              <label style={labelStyle}>Subject Type</label>
              <Select value={mType} onChange={(e) => { setMType(e.target.value); setMPage(1); }}>
                <option value="ALL">All Types</option>
                {SUBJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                <option value="Core">Core (Legacy)</option>
                <option value="Language">Language (Legacy)</option>
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Status</label>
              <Select value={mStatus} onChange={(e) => { setMStatus(e.target.value); setMOnlyUnassigned(false); setMPage(1); }}>
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={() => { setMSearch(""); setMType("ALL"); setMStatus("ALL"); setMOnlyUnassigned(false); setMPage(1); }}>
              <RotateCcw size={13} /> Reset Filters
            </Button>
          </div>

          <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                    <th style={{ padding: "11px 12px", width: 52, textAlign: "center" }}>Sr.</th>
                    <th style={{ padding: "11px 12px" }}>Subject Code</th>
                    <th style={{ padding: "11px 12px" }}>Subject Name</th>
                    <th style={{ padding: "11px 12px" }}>Short Name</th>
                    <th style={{ padding: "11px 12px" }}>Subject Type</th>
                    <th style={{ padding: "11px 12px" }}>Assigned Classes</th>
                    <th style={{ padding: "11px 12px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedMaster.length === 0 ? (
                    <tr><td colSpan={8} style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>No subjects match the selected filters.</td></tr>
                  ) : pagedMaster.map((s, idx) => {
                    const pill = statusPill(s.status);
                    return (
                      <tr key={s.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px", textAlign: "center" }}>{(mPage - 1) * mPageSize + idx + 1}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 700, color: "#17365D" }}>{s.code}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 600 }}>{s.name}</td>
                        <td style={{ padding: "10px 12px", color: "var(--muted)" }}>{s.shortName || s.code}</td>
                        <td style={{ padding: "10px 12px" }}>{s.type}</td>
                        <td style={{ padding: "10px 12px", fontSize: 12 }}>
                          {(s.classNames || []).length ? s.classNames.join(", ") : <span style={{ color: "#B45309", fontStyle: "italic" }}>Unassigned</span>}
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{s.status}</span>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 4 }}>
                            <button type="button" title="View" onClick={() => setViewSubject(s)} style={iconBtnStyle}><Eye size={13} /></button>
                            <button type="button" title="Edit" onClick={() => { setDrawerError(""); setSubjectDrawer({ mode: "edit", id: s.id, name: s.name, code: s.code, shortName: s.shortName || s.code, type: s.type, status: s.status }); }} style={iconBtnStyle}><Pencil size={13} /></button>
                            <button type="button" title={s.status === "Active" ? "Deactivate" : "Activate"} onClick={() => { const ns = toggleSubjectStatus(s.id); setToast({ type: "success", message: `${s.name} marked ${ns}.` }); }} style={{ ...iconBtnStyle, color: s.status === "Active" ? "#B45309" : "#15803D" }}><Power size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredMaster.length > 0 && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                <Pagination page={mPage} pageSize={mPageSize} total={filteredMaster.length} onPageChange={setMPage} onPageSizeChange={setMPageSize} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CLASS-WISE SUBJECT ALLOCATION */}
      {tab === "allocation" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ ...cardStyle, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
            <div><label style={labelStyle}>Academic Year</label><Select value={aYear} onChange={(e) => setAYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Class</label><Select value={aClass} onChange={(e) => { setAClass(e.target.value); setASection("ALL"); }}><option value="ALL">All Classes</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Section</label><Select value={aSection} onChange={(e) => setASection(e.target.value)} disabled={aClass === "ALL"}><option value="ALL">All Sections</option>{(classList.find((c) => c.name === aClass)?.sections || []).map((s) => <option key={s.name} value={s.name}>Section {s.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Subject</label><Select value={aSubject} onChange={(e) => setASubject(e.target.value)}><option value="ALL">All Subjects</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
            <div><label style={labelStyle}>Status</label><Select value={aStatus} onChange={(e) => setAStatus(e.target.value)}><option value="ALL">All</option><option value="Active">Active</option><option value="Inactive">Inactive</option></Select></div>
            <Button variant="secondary" onClick={() => { setAClass("ALL"); setASection("ALL"); setASubject("ALL"); setAStatus("ALL"); }}><RotateCcw size={13} /> Reset</Button>
          </div>

          <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                    <th style={{ padding: "11px 12px" }}>Class</th>
                    <th style={{ padding: "11px 12px" }}>Section</th>
                    <th style={{ padding: "11px 12px" }}>Code</th>
                    <th style={{ padding: "11px 12px" }}>Subject Name</th>
                    <th style={{ padding: "11px 12px" }}>Type</th>
                    <th style={{ padding: "11px 12px" }}>Compulsory / Optional</th>
                    <th style={{ padding: "11px 12px" }}>Assigned Teacher</th>
                    <th style={{ padding: "11px 12px" }}>Status</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedAllocs.length === 0 ? (
                    <tr><td colSpan={9} style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>No class-wise subject allocations found.</td></tr>
                  ) : pagedAllocs.map((row) => {
                    const sub = getSubjectById(row.subjectId);
                    const tch = getTeacherForClassAlloc(row);
                    const pill = statusPill(row.status);
                    return (
                      <tr key={row.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px", fontWeight: 600 }}>{row.className}</td>
                        <td style={{ padding: "10px 12px" }}>{row.sectionName}</td>
                        <td style={{ padding: "10px 12px", color: "#17365D", fontWeight: 600 }}>{sub?.code || "—"}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 600 }}>{sub?.name || row.subjectId}</td>
                        <td style={{ padding: "10px 12px" }}>{sub?.type || "—"}</td>
                        <td style={{ padding: "10px 12px" }}>{row.compulsory ? "Compulsory" : "Optional"}</td>
                        <td style={{ padding: "10px 12px" }}>{tch ? tch.name : <span style={{ color: "var(--muted)", fontStyle: "italic" }}>Unassigned</span>}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: pill.bg, color: pill.color, border: `1px solid ${pill.border}` }}>{row.status}</span>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 4 }}>
                            <button type="button" title="Edit Allocation" onClick={() => setEditAllocModal({ ...row })} style={iconBtnStyle}><Pencil size={13} /></button>
                            <button
                              type="button"
                              title="Remove Allocation"
                              onClick={() => {
                                try {
                                  removeClassSubjectAllocation(row.id, Boolean(tch));
                                  setToast({ type: "success", message: "Allocation removed." });
                                } catch (e) {
                                  setToast({ type: "error", message: e.message });
                                }
                              }}
                              style={{ ...iconBtnStyle, color: "#DC2626" }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredAllocs.length > 0 && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                <Pagination page={aPage} pageSize={aPageSize} total={filteredAllocs.length} onPageChange={setAPage} onPageSizeChange={setAPageSize} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Right-side Drawer: Add / Edit Subject */}
      <SideDrawer open={Boolean(subjectDrawer)} onClose={() => setSubjectDrawer(null)} title={subjectDrawer?.mode === "edit" ? "Edit Subject" : "Add Subject"}>
        {subjectDrawer && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {drawerError && <div style={{ padding: "8px 10px", borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 12.5 }}>{drawerError}</div>}
            <div><label style={labelStyle}>Subject Name *</label><Input value={subjectDrawer.name} onChange={(e) => setSubjectDrawer((p) => ({ ...p, name: e.target.value }))} placeholder="e.g., Science" /></div>
            <div><label style={labelStyle}>Subject Code *</label><Input value={subjectDrawer.code} onChange={(e) => setSubjectDrawer((p) => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="e.g., SCI" /></div>
            <div><label style={labelStyle}>Short Name</label><Input value={subjectDrawer.shortName} onChange={(e) => setSubjectDrawer((p) => ({ ...p, shortName: e.target.value }))} placeholder="e.g., Sci" /></div>
            <div>
              <label style={labelStyle}>Subject Type *</label>
              <Select value={subjectDrawer.type} onChange={(e) => setSubjectDrawer((p) => ({ ...p, type: e.target.value }))}>
                {SUBJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Status</label>
              <Select value={subjectDrawer.status} onChange={(e) => setSubjectDrawer((p) => ({ ...p, status: e.target.value }))}>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <Button variant="secondary" onClick={() => setSubjectDrawer(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveSubject}><Save size={14} /> Save Subject</Button>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Right-side Drawer: Assign Subjects to Classes */}
      <SideDrawer open={assignDrawerOpen} onClose={() => setAssignDrawerOpen(false)} title="Assign Subjects to Classes">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {drawerError && <div style={{ padding: "8px 10px", borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 12.5 }}>{drawerError}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div><label style={labelStyle}>Academic Year</label><Input value={yearOptions.find((y) => y.id === aYear)?.name || ""} readOnly disabled /></div>
            <div><label style={labelStyle}>Branch</label><Input value={activeBranch?.name || "Main Campus"} readOnly disabled /></div>
          </div>
          <div>
            <label style={labelStyle}>Class *</label>
            <Select value={assignClass} onChange={(e) => { setAssignClass(e.target.value); setAssignSections([]); }}>
              <option value="">Select class...</option>
              {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </Select>
          </div>
          {assignClass && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <label style={{ ...labelStyle, marginBottom: 0 }}>Section(s) *</label>
                <button type="button" onClick={() => setAssignSections(assignSectionOptions)} style={{ fontSize: 11.5, color: "#2563EB", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>Select All Sections</button>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {assignSectionOptions.map((sec) => {
                  const on = assignSections.includes(sec);
                  return (
                    <button key={sec} type="button" onClick={() => setAssignSections((p) => on ? p.filter((x) => x !== sec) : [...p, sec])} style={{ padding: "5px 12px", borderRadius: 99, fontSize: 12.5, fontWeight: 600, background: on ? "#2563EB" : "#F1F5F9", color: on ? "#fff" : "#334155", border: "none", cursor: "pointer" }}>
                      Section {sec}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Input value={assignSearch} onChange={(e) => setAssignSearch(e.target.value)} placeholder="Search subjects..." />
            <Button variant="secondary" onClick={() => {
              const next = {};
              activeSubjectsForAssign.forEach((s) => { next[s.id] = { checked: true, compulsory: true }; });
              setAssignSelection(next);
            }}>Select All</Button>
            <Button variant="secondary" onClick={() => setAssignSelection({})}>Clear</Button>
          </div>
          <div style={{ maxHeight: 280, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead><tr style={{ background: "#F8FAFC", textAlign: "left" }}><th style={{ padding: 7, width: 34 }}></th><th style={{ padding: 7 }}>Code</th><th style={{ padding: 7 }}>Subject</th><th style={{ padding: 7 }}>Type</th><th style={{ padding: 7 }}>Comp.</th></tr></thead>
              <tbody>
                {activeSubjectsForAssign.map((s) => {
                  const sel = assignSelection[s.id] || { checked: false, compulsory: true };
                  return (
                    <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={{ padding: 7 }}><input type="checkbox" checked={Boolean(sel.checked)} onChange={(e) => setAssignSelection((p) => ({ ...p, [s.id]: { checked: e.target.checked, compulsory: sel.compulsory } }))} /></td>
                      <td style={{ padding: 7, fontWeight: 600 }}>{s.code}</td>
                      <td style={{ padding: 7 }}>{s.name}</td>
                      <td style={{ padding: 7 }}>{s.type}</td>
                      <td style={{ padding: 7 }}>
                        <select value={sel.compulsory ? "C" : "O"} onChange={(e) => setAssignSelection((p) => ({ ...p, [s.id]: { ...sel, compulsory: e.target.value === "C" } }))} style={{ fontSize: 11.5 }}>
                          <option value="C">Compulsory</option>
                          <option value="O">Optional</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
            <Button variant="secondary" onClick={() => setAssignDrawerOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSaveAssignDrawer}><Save size={14} /> Save Allocation</Button>
          </div>
        </div>
      </SideDrawer>

      {/* Edit Class-wise Allocation Modal */}
      {editAllocModal && (
        <div style={modalOverlayStyle} onClick={() => setEditAllocModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 12px", fontSize: 16, color: "#17365D" }}>Edit Allocation</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div><label style={labelStyle}>Type</label><Select value={editAllocModal.compulsory ? "C" : "O"} onChange={(e) => setEditAllocModal((p) => ({ ...p, compulsory: e.target.value === "C" }))}><option value="C">Compulsory</option><option value="O">Optional</option></Select></div>
              <div><label style={labelStyle}>Status</label><Select value={editAllocModal.status} onChange={(e) => setEditAllocModal((p) => ({ ...p, status: e.target.value }))}><option value="Active">Active</option><option value="Inactive">Inactive</option></Select></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setEditAllocModal(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => { updateClassSubjectAllocation(editAllocModal.id, { compulsory: editAllocModal.compulsory, status: editAllocModal.status }); setEditAllocModal(null); setToast({ type: "success", message: "Allocation updated." }); }}>Save</Button>
            </div>
          </div>
        </div>
      )}

      {/* View Subject Modal */}
      {viewSubject && (
        <div style={modalOverlayStyle} onClick={() => setViewSubject(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>{viewSubject.name} ({viewSubject.code})</h3>
              <button type="button" onClick={() => setViewSubject(null)} style={iconBtnStyle}><X size={15} /></button>
            </div>
            <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 6 }}>
              <div><strong>Short Name:</strong> {viewSubject.shortName || viewSubject.code}</div>
              <div><strong>Subject Type:</strong> {viewSubject.type}</div>
              <div><strong>Status:</strong> {viewSubject.status}</div>
              <div><strong>Assigned Classes:</strong> {(viewSubject.classNames || []).join(", ") || "None"}</div>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
