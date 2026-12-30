import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  UserX,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getAllTeachers, getTeacherById, subscribeTeacherStore } from "../../data/teacherStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getHolidayDetails, subscribeCalendarStore } from "../../data/academicCalendarStore.js";
import { getDayNameFromDate } from "../../data/demoTimetableStore.js";
import { getTeacherTimetable, subscribeTimetableStore } from "../../data/timetableStore.js";
import {
  ABSENCE_REASONS,
  cancelSubstitution,
  getAvailableSubstituteTeachers,
  getSubstitutionForSlot,
  getSubstitutions,
  getSubstitutionsForDate,
  reassignSubstitution,
  saveSubstitutionsBatch,
  subscribeSubstitutionStore,
} from "../../data/substitutionStore.js";

function getTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function SubstitutionManagementPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  user = null,
}) {
  const [subTick, setSubTick] = useState(0);
  const [ttTick, setTtTick] = useState(0);
  const [calTick, setCalTick] = useState(0);
  const [tchTick, setTchTick] = useState(0);

  const [tab, setTab] = useState("assign"); // assign | history

  // Assign form
  const [dateInput, setDateInput] = useState(getTodayIso);
  const [absentTeacherId, setAbsentTeacherId] = useState("");
  const [reason, setReason] = useState("Sick Leave");
  const [loaded, setLoaded] = useState(null); // { date, day, teacherId, reason }
  const [picks, setPicks] = useState({}); // { [entryId]: substituteTeacherId }
  const [confirmOpen, setConfirmOpen] = useState(false);

  // History filters
  const [hFrom, setHFrom] = useState("");
  const [hTo, setHTo] = useState("");
  const [hClass, setHClass] = useState("ALL");
  const [hStatus, setHStatus] = useState("ALL");
  const [hOrig, setHOrig] = useState("ALL");
  const [hSub, setHSub] = useState("ALL");

  // Modals
  const [viewRecord, setViewRecord] = useState(null);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [reassignTeacherId, setReassignTeacherId] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => subscribeSubstitutionStore(() => setSubTick((v) => v + 1)), []);
  useEffect(() => subscribeTimetableStore(() => setTtTick((v) => v + 1)), []);
  useEffect(() => subscribeCalendarStore(() => setCalTick((v) => v + 1)), []);
  useEffect(() => subscribeTeacherStore(() => setTchTick((v) => v + 1)), []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, activeYear?.id]
  );

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const teachers = useMemo(() => getAllTeachers({ branchId: scope.branchId, activeOnly: true }), [scope.branchId, tchTick]);
  const allTeachers = useMemo(() => getAllTeachers({ branchId: scope.branchId }), [scope.branchId, tchTick]);

  const holidayInfo = useMemo(
    () => getHolidayDetails(dateInput, scope),
    [dateInput, scope, calTick]
  );

  const affectedLectures = useMemo(() => {
    if (!loaded) return [];
    const list = getTeacherTimetable(loaded.teacherId, scope).filter((l) => l.day === loaded.day);
    return list.sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)));
  }, [loaded, scope, ttTick]);

  const dateSubs = useMemo(
    () => getSubstitutionsForDate(loaded?.date || dateInput, scope),
    [loaded?.date, dateInput, scope, subTick]
  );

  const summary = useMemo(() => {
    const absentSet = new Set(dateSubs.map((s) => s.originalTeacherId));
    if (loaded?.teacherId) absentSet.add(loaded.teacherId);
    const affectedCount = affectedLectures.length;
    const assignedCount = affectedLectures.filter((l) =>
      getSubstitutionForSlot({ scope, date: loaded?.date, className: l.className, sectionName: l.sectionName, periodId: l.periodId })
    ).length;
    return {
      absentTeachers: absentSet.size,
      affectedPeriods: affectedCount || dateSubs.length,
      assigned: dateSubs.length,
      pending: Math.max(0, affectedCount - assignedCount),
    };
  }, [dateSubs, loaded, affectedLectures, scope, subTick]);

  const historyRows = useMemo(
    () =>
      getSubstitutions(scope, {
        dateFrom: hFrom,
        dateTo: hTo,
        className: hClass,
        status: hStatus,
        originalTeacherId: hOrig,
        substituteTeacherId: hSub,
      }),
    [scope, hFrom, hTo, hClass, hStatus, hOrig, hSub, subTick]
  );

  const handleLoad = () => {
    if (!absentTeacherId) {
      setToast({ type: "error", message: "Please select an absent teacher." });
      return;
    }
    if (!dateInput) {
      setToast({ type: "error", message: "Please select a date." });
      return;
    }
    const day = getDayNameFromDate(dateInput);
    setLoaded({ date: dateInput, day, teacherId: absentTeacherId, reason });
    setPicks({});
  };

  const handleSaveConfirm = () => {
    if (!loaded) return;
    const items = affectedLectures
      .filter((l) => picks[l.id])
      .map((l) => ({
        ...l,
        substituteTeacherId: picks[l.id],
      }));
    try {
      const saved = saveSubstitutionsBatch({
        scope,
        date: loaded.date,
        day: loaded.day,
        absentTeacherId: loaded.teacherId,
        reason: loaded.reason,
        items,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setConfirmOpen(false);
      setPicks({});
      setToast({ type: "success", message: `Saved ${saved.length} substitution(s). Reflected in Class Timetable, Teacher Timetable & Attendance.` });
    } catch (err) {
      setConfirmOpen(false);
      setToast({ type: "error", message: err.message });
    }
  };

  const handleReassignSubmit = () => {
    if (!reassignTarget) return;
    try {
      reassignSubstitution(reassignTarget.id, reassignTeacherId, user?.name || user?.username || "School Admin");
      setReassignTarget(null);
      setToast({ type: "success", message: "Substitution reassigned." });
    } catch (err) {
      setToast({ type: "error", message: err.message });
    }
  };

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    cancelSubstitution(cancelTarget.id, user?.name || user?.username || "School Admin");
    setCancelTarget(null);
    setToast({ type: "success", message: "Substitution cancelled. Original teacher restored for that date." });
  };

  const handleExportExcel = () => {
    if (!historyRows.length) return;
    const rows = historyRows.map((r) => ({
      Date: r.date,
      Period: `${r.periodName} (${r.startTime}-${r.endTime})`,
      "Class & Section": `${r.className}-${r.sectionName}`,
      Subject: getSubjectById(r.subjectId)?.name || r.subjectId,
      "Original Teacher": getTeacherById(r.originalTeacherId)?.name || r.originalTeacherId,
      "Substitute Teacher": getTeacherById(r.substituteTeacherId)?.name || r.substituteTeacherId,
      Reason: r.reason,
      Status: r.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Substitutions");
    XLSX.writeFile(wb, `Substitution_History_${activeYear?.name || "2026-2027"}.xlsx`);
    setToast({ type: "success", message: "Exported Substitution History to Excel." });
  };

  const pickedCount = Object.values(picks).filter(Boolean).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Substitution Management
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Assign date-specific substitute teachers without altering the published weekly timetable.
          </p>
        </div>
        {tab === "history" && (
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" disabled={!historyRows.length} onClick={() => window.print()}><Printer size={14} /> Print</Button>
            <Button variant="primary" disabled={!historyRows.length} onClick={handleExportExcel}><FileSpreadsheet size={14} /> Export Excel</Button>
          </div>
        )}
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
        {[
          { label: "Absent Teachers", value: summary.absentTeachers, color: "#991b1b", bg: "#fef2f2", Icon: UserX },
          { label: "Affected Periods", value: summary.affectedPeriods, color: "#17365d", bg: "#eff6ff", Icon: Clock },
          { label: "Substitutions Assigned", value: summary.assigned, color: "#166534", bg: "#f0fdf4", Icon: CheckCircle2 },
          { label: "Pending Substitutions", value: summary.pending, color: "#b45309", bg: "#fffbeb", Icon: AlertCircle },
        ].map(({ label, value, color, bg, Icon }) => (
          <div key={label} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "13px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 25, fontWeight: 700, color, marginTop: 3 }}>{value}</div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center" }}>
              <Icon size={19} />
            </div>
          </div>
        ))}
      </div>

      {/* Internal Tabs */}
      <div style={{ display: "flex", gap: 6, borderBottom: "1px solid #e2e8f0" }}>
        {[
          ["assign", "Assign Substitution"],
          ["history", `Substitution History (${historyRows.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            style={{
              padding: "10px 16px",
              border: "none",
              borderBottom: tab === id ? "2.5px solid #2879c7" : "2.5px solid transparent",
              background: "transparent",
              color: tab === id ? "#17365d" : "#64748b",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: ASSIGN SUBSTITUTION */}
      {tab === "assign" && (
        <>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "end" }}>
            <div>
              <label className="sm-label">Date *</label>
              <Input type="date" value={dateInput} onChange={(e) => setDateInput(e.target.value)} />
            </div>
            <div>
              <label className="sm-label">Absent Teacher *</label>
              <SearchableSelect
                ariaLabel="Absent Teacher"
                options={teachers}
                value={absentTeacherId}
                onChange={(val) => setAbsentTeacherId(val)}
                placeholder="Search teacher by name or EMP ID"
                getOptionValue={(t) => t.id}
                getOptionLabel={(t) => t.name}
                getOptionSearchText={(t) => `${t.name} ${t.employeeId}`}
                renderOption={(t) => (
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{t.name}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{t.employeeId}</div>
                  </div>
                )}
              />
            </div>
            <div>
              <label className="sm-label">Reason for Absence</label>
              <Select value={reason} onChange={(e) => setReason(e.target.value)}>
                {ABSENCE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </div>
            <Button variant="primary" onClick={handleLoad} disabled={holidayInfo.isHoliday}>
              <Search size={14} /> Load Timetable
            </Button>
          </div>

          {holidayInfo.isHoliday && (
            <div style={{ padding: "10px 14px", borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13, fontWeight: 600 }}>
              Holiday — {holidayInfo.label}. Substitutions are not required on non-working days.
            </div>
          )}

          {!loaded ? (
            <div style={{ background: "#fff", border: "1px dashed #cbd5e1", borderRadius: 12, padding: 44, textAlign: "center", color: "#64748b" }}>
              Select a date and absent teacher, then click <strong>Load Timetable</strong>.
            </div>
          ) : affectedLectures.length === 0 ? (
            <div style={{ background: "#fff", border: "1px dashed #cbd5e1", borderRadius: 12, padding: 44, textAlign: "center", color: "#64748b" }}>
              No published lectures scheduled for {getTeacherById(loaded.teacherId)?.name} on {loaded.day} ({loaded.date}).
            </div>
          ) : (
            <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "visible" }}>
              <div style={{ overflowX: "auto" }}>
                <table className="sm-table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>Time</th>
                      <th>Class</th>
                      <th>Sec</th>
                      <th>Subject</th>
                      <th>Original Teacher</th>
                      <th style={{ minWidth: 230 }}>Substitute Teacher</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {affectedLectures.map((l) => {
                      const existing = getSubstitutionForSlot({ scope, date: loaded.date, className: l.className, sectionName: l.sectionName, periodId: l.periodId });
                      const avail = getAvailableSubstituteTeachers({
                        scope,
                        date: loaded.date,
                        day: loaded.day,
                        startTime: l.startTime,
                        endTime: l.endTime,
                        absentTeacherId: loaded.teacherId,
                        subjectId: l.subjectId,
                      });
                      const sub = getSubjectById(l.subjectId);
                      const origT = getTeacherById(loaded.teacherId);
                      return (
                        <tr key={l.id}>
                          <td><strong>{l.periodName}</strong></td>
                          <td style={{ fontSize: 12, color: "#64748b" }}>{l.startTime} – {l.endTime}</td>
                          <td>{l.className}</td>
                          <td>{l.sectionName}</td>
                          <td>{sub?.name || l.subjectId}</td>
                          <td>{origT?.name || loaded.teacherId}</td>
                          <td>
                            {existing ? (
                              <span style={{ fontWeight: 600, color: "#7e22ce" }}>
                                {getTeacherById(existing.substituteTeacherId)?.name || existing.substituteTeacherId}
                              </span>
                            ) : avail.length === 0 ? (
                              <span style={{ fontSize: 12, color: "#b45309" }}>No available teacher</span>
                            ) : (
                              <SearchableSelect
                                ariaLabel="Substitute Teacher"
                                options={avail}
                                value={picks[l.id] || ""}
                                onChange={(val) => setPicks((p) => ({ ...p, [l.id]: val }))}
                                placeholder="Select substitute..."
                                getOptionValue={(t) => t.id}
                                getOptionLabel={(t) => `${t.name}${t.sameSubject ? " ★" : ""}`}
                                getOptionSearchText={(t) => `${t.name} ${t.employeeId}`}
                                renderOption={(t) => (
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div>
                                      <div style={{ fontSize: 12.5, fontWeight: 600 }}>{t.name}</div>
                                      <div style={{ fontSize: 11, color: "#64748b" }}>{t.employeeId}</div>
                                    </div>
                                    {t.sameSubject && (
                                      <span style={{ fontSize: 10, fontWeight: 700, background: "#dcfce7", color: "#166534", padding: "2px 6px", borderRadius: 999 }}>Same Subject</span>
                                    )}
                                  </div>
                                )}
                              />
                            )}
                          </td>
                          <td>
                            <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: existing ? "#f3e8ff" : "#fef3c7", color: existing ? "#7e22ce" : "#92400e" }}>
                              {existing ? "Assigned" : "Pending"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div style={{ padding: "12px 16px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" onClick={() => setPicks({})}><RotateCcw size={13} /> Reset</Button>
                <Button variant="primary" disabled={pickedCount === 0} onClick={() => setConfirmOpen(true)}><Save size={14} /> Save Substitutions ({pickedCount})</Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: SUBSTITUTION HISTORY */}
      {tab === "history" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 8 }}>
            <div><label className="sm-label">From Date</label><Input type="date" value={hFrom} onChange={(e) => setHFrom(e.target.value)} /></div>
            <div><label className="sm-label">To Date</label><Input type="date" value={hTo} onChange={(e) => setHTo(e.target.value)} /></div>
            <div>
              <label className="sm-label">Class</label>
              <Select value={hClass} onChange={(e) => setHClass(e.target.value)}>
                <option value="ALL">All Classes</option>
                {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="sm-label">Status</label>
              <Select value={hStatus} onChange={(e) => setHStatus(e.target.value)}>
                <option value="ALL">All</option>
                <option value="Assigned">Assigned</option>
                <option value="Cancelled">Cancelled</option>
              </Select>
            </div>
            <div>
              <label className="sm-label">Original Teacher</label>
              <Select value={hOrig} onChange={(e) => setHOrig(e.target.value)}>
                <option value="ALL">All</option>
                {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="sm-label">Substitute Teacher</label>
              <Select value={hSub} onChange={(e) => setHSub(e.target.value)}>
                <option value="ALL">All</option>
                {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            {historyRows.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>No substitution records found.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="sm-table">
                  <thead>
                    <tr><th>Date</th><th>Period</th><th>Class &amp; Sec</th><th>Subject</th><th>Original</th><th>Substitute</th><th>Reason</th><th>Status</th><th style={{ textAlign: "right" }}>Actions</th></tr>
                  </thead>
                  <tbody>
                    {historyRows.map((r) => (
                      <tr key={r.id}>
                        <td>{r.date}</td>
                        <td>{r.periodName} ({r.startTime})</td>
                        <td>{r.className}-{r.sectionName}</td>
                        <td>{getSubjectById(r.subjectId)?.name || r.subjectId}</td>
                        <td>{getTeacherById(r.originalTeacherId)?.name || r.originalTeacherId}</td>
                        <td><strong>{getTeacherById(r.substituteTeacherId)?.name || r.substituteTeacherId}</strong></td>
                        <td>{r.reason}</td>
                        <td>
                          <span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: r.status === "Assigned" ? "#f3e8ff" : "#f1f5f9", color: r.status === "Assigned" ? "#7e22ce" : "#475569" }}>
                            {r.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button type="button" className="sm-act-btn" onClick={() => setViewRecord(r)}><Eye size={13} /></button>
                          {r.status === "Assigned" && (
                            <>
                              <button type="button" className="sm-act-btn" onClick={() => { setReassignTarget(r); setReassignTeacherId(r.substituteTeacherId); }}><RefreshCw size={13} /></button>
                              <button type="button" className="sm-act-btn" style={{ color: "#b91c1c" }} onClick={() => setCancelTarget(r)}><X size={13} /></button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirm Save Modal */}
      {confirmOpen && (
        <div className="sm-modal-backdrop">
          <div className="sm-modal" style={{ maxWidth: 420 }}>
            <div className="sm-modal-head"><h3>Confirm Substitutions</h3><button type="button" onClick={() => setConfirmOpen(false)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13.5, color: "#334155" }}>
              Save <strong>{pickedCount}</strong> substitution(s) for <strong>{getTeacherById(loaded?.teacherId)?.name}</strong> on <strong>{loaded?.date}</strong>?
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleSaveConfirm}>Confirm &amp; Save</Button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewRecord && (
        <div className="sm-modal-backdrop" onClick={() => setViewRecord(null)}>
          <div className="sm-modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="sm-modal-head"><h3>Substitution Details</h3><button type="button" onClick={() => setViewRecord(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13 }}>
              {[
                ["Date", viewRecord.date],
                ["Period", `${viewRecord.periodName} (${viewRecord.startTime}–${viewRecord.endTime})`],
                ["Class & Section", `${viewRecord.className}-${viewRecord.sectionName}`],
                ["Subject", getSubjectById(viewRecord.subjectId)?.name || viewRecord.subjectId],
                ["Original Teacher", getTeacherById(viewRecord.originalTeacherId)?.name],
                ["Substitute Teacher", getTeacherById(viewRecord.substituteTeacherId)?.name],
                ["Reason", viewRecord.reason],
                ["Status", viewRecord.status],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <span style={{ color: "#64748b" }}>{k}</span><strong>{v}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reassign Modal */}
      {reassignTarget && (
        <div className="sm-modal-backdrop">
          <div className="sm-modal" style={{ maxWidth: 420 }}>
            <div className="sm-modal-head"><h3>Reassign Substitute</h3><button type="button" onClick={() => setReassignTarget(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
              <label className="sm-label">New Substitute Teacher</label>
              <Select value={reassignTeacherId} onChange={(e) => setReassignTeacherId(e.target.value)}>
                {teachers.filter((t) => t.id !== reassignTarget.originalTeacherId).map((t) => (
                  <option key={t.id} value={t.id}>{t.name} ({t.employeeId})</option>
                ))}
              </Select>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" onClick={() => setReassignTarget(null)}>Cancel</Button>
                <Button variant="primary" onClick={handleReassignSubmit}>Save</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirm Modal */}
      {cancelTarget && (
        <div className="sm-modal-backdrop">
          <div className="sm-modal" style={{ maxWidth: 420 }}>
            <div className="sm-modal-head"><h3>Cancel Substitution</h3><button type="button" onClick={() => setCancelTarget(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13.5, color: "#334155" }}>
              Cancel substitution for <strong>{cancelTarget.className}-{cancelTarget.sectionName} ({cancelTarget.periodName})</strong> on <strong>{cancelTarget.date}</strong>? The original teacher will be restored.
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep</Button>
              <Button variant="primary" style={{ background: "#b91c1c" }} onClick={handleConfirmCancel}>Cancel Substitution</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .sm-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .sm-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
        .sm-table th { background: #f8fafc; color: #17365d; padding: 9px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 11px; text-transform: uppercase; }
        .sm-table td { padding: 9px 12px; border-bottom: 1px solid #f1f5f9; }
        .sm-act-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 4px 6px; cursor: pointer; color: #475569; margin-left: 4px; display: inline-flex; align-items: center; }
        .sm-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .sm-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .sm-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
        .sm-modal-head h3 { margin: 0; font-size: 15.5px; font-weight: 700; color: #17365d; }
        .sm-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
      `}</style>
    </div>
  );
}
