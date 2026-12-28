import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarOff,
  CheckCheck,
  Clock,
  Lock,
  Pencil,
  RotateCcw,
  Save,
  Search,
  UserCheck,
  UserRound,
  Users,
  UserX,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StickyActionBar,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  getEnrolledStudents,
  subscribeStudentStore,
} from "../../data/studentDirectoryStore.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import {
  getAllSubjects,
  getDayNameFromDate,
  getPeriodsForSchedule,
} from "../../data/demoTimetableStore.js";
import {
  ATTENDANCE_STATUS,
  getApprovedLeaveStudentIds,
  getPeriodAttendance,
  savePeriodAttendance,
  subscribeAttendanceStore,
} from "../../data/studentAttendanceStore.js";

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function compareRoll(a, b) {
  const na = Number.parseInt(String(a.rollNo || "").replace(/\D/g, ""), 10);
  const nb = Number.parseInt(String(b.rollNo || "").replace(/\D/g, ""), 10);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
  return String(a.rollNo || "").localeCompare(String(b.rollNo || ""));
}

const STATUS_BUTTONS = [
  { key: ATTENDANCE_STATUS.PRESENT, label: "Present", activeBg: "#2563EB", activeBorder: "#2563EB", activeText: "#FFFFFF" },
  { key: ATTENDANCE_STATUS.ABSENT, label: "Absent", activeBg: "#DC2626", activeBorder: "#DC2626", activeText: "#FFFFFF" },
  { key: ATTENDANCE_STATUS.LEAVE, label: "On Leave", activeBg: "#7C3AED", activeBorder: "#7C3AED", activeText: "#FFFFFF" },
  { key: ATTENDANCE_STATUS.LATE, label: "Late", activeBg: "#EA580C", activeBorder: "#EA580C", activeText: "#FFFFFF" },
];

export default function PeriodWiseAttendancePage({ activeSchool, activeBranch, activeYear }) {
  const [studentTick, setStudentTick] = useState(0);
  const [attendanceTick, setAttendanceTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStudentTick((t) => t + 1)), []);
  useEffect(() => subscribeAttendanceStore(() => setAttendanceTick((t) => t + 1)), []);

  const schoolId = activeSchool?.id || "default-school";
  const branchId = activeBranch?.id || "main-campus";
  const academicYearId = activeYear?.id || "ay-2026-27";
  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";

  const enrolledStudents = useMemo(
    () => getEnrolledStudents().filter((s) => s.status === "Active"),
    [studentTick]
  );

  const classList = useMemo(() => {
    const capClasses = getClassCapacityData() || [];
    const map = new Map();
    capClasses.forEach((cls) => {
      if (!cls?.name) return;
      const secs = (cls.sections || []).map((s) => s.name).filter(Boolean);
      map.set(cls.name, new Set(secs));
    });
    enrolledStudents.forEach((stu) => {
      if (!stu.className) return;
      if (!map.has(stu.className)) map.set(stu.className, new Set());
      if (stu.section) map.get(stu.className).add(stu.section);
    });
    return Array.from(map.entries()).map(([name, secSet]) => ({
      name,
      sections: Array.from(secSet).sort(),
    }));
  }, [enrolledStudents]);

  const allSubjects = useMemo(() => getAllSubjects(), []);

  // Filter inputs
  const [dateInput, setDateInput] = useState(getTodayIso);
  const [classInput, setClassInput] = useState("");
  const [sectionInput, setSectionInput] = useState("");
  const [periodInput, setPeriodInput] = useState("P1");
  const [subjectInput, setSubjectInput] = useState("");

  // Loaded scope & metadata
  const [loadedScope, setLoadedScope] = useState(null);
  const [loadedMeta, setLoadedMeta] = useState(null);

  // Table search & status filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Attendance state
  const [draftMarks, setDraftMarks] = useState({});
  const [savedSnapshot, setSavedSnapshot] = useState({});
  const [approvedLeaveIds, setApprovedLeaveIds] = useState(() => new Set());
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState("");

  const availableSections = useMemo(() => {
    const found = classList.find((c) => c.name === classInput);
    return found ? found.sections : [];
  }, [classList, classInput]);

  useEffect(() => {
    if (sectionInput && !availableSections.includes(sectionInput)) {
      setSectionInput("");
    }
  }, [availableSections, sectionInput]);

  // Timetable periods for the selected date / class / section
  const periodOptions = useMemo(() => {
    if (!classInput || !sectionInput) {
      return getPeriodsForSchedule({ className: "Class 1", section: "A", date: dateInput });
    }
    return getPeriodsForSchedule({ className: classInput, section: sectionInput, date: dateInput });
  }, [classInput, sectionInput, dateInput]);

  const activePeriodEntry = useMemo(
    () => periodOptions.find((p) => p.periodId === periodInput) || periodOptions[0] || null,
    [periodOptions, periodInput]
  );

  // Auto-populate subject when date, class, section or period changes
  useEffect(() => {
    if (activePeriodEntry) {
      setSubjectInput(activePeriodEntry.subjectId);
    }
  }, [activePeriodEntry?.subjectId, activePeriodEntry?.periodId, classInput, sectionInput, dateInput]);

  const displaySubject = useMemo(
    () => allSubjects.find((s) => s.id === subjectInput) || null,
    [allSubjects, subjectInput]
  );

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    function handleBeforeUnload(e) {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  // Reset loaded view when globally selected branch or academic year changes
  useEffect(() => {
    if (!loadedScope) return;
    if (loadedScope.branchId !== branchId || loadedScope.academicYearId !== academicYearId) {
      setLoadedScope(null);
      setLoadedMeta(null);
      setDraftMarks({});
      setSavedSnapshot({});
      setApprovedLeaveIds(new Set());
      setIsSaved(false);
      setIsEditing(true);
      setDirty(false);
      setStatusFilter("ALL");
      setSearch("");
    }
  }, [branchId, academicYearId, loadedScope]);

  const loadedStudents = useMemo(() => {
    if (!loadedScope) return [];
    const byClassSec = enrolledStudents.filter(
      (s) => s.className === loadedScope.classId && s.section === loadedScope.sectionId
    );
    const hasExactScope = byClassSec.some(
      (s) => s.branchId === loadedScope.branchId && s.academicYearId === loadedScope.academicYearId
    );
    const scoped = hasExactScope
      ? byClassSec.filter(
          (s) => s.branchId === loadedScope.branchId && s.academicYearId === loadedScope.academicYearId
        )
      : byClassSec;
    return [...scoped].sort(compareRoll);
  }, [loadedScope, enrolledStudents]);

  function loadPeriodSession(scope, meta) {
    const existing = getPeriodAttendance(scope);
    const approvedSet = getApprovedLeaveStudentIds(scope);
    setApprovedLeaveIds(approvedSet);

    if (existing) {
      const nextMap = {};
      Object.entries(existing.records || {}).forEach(([stuId, rec]) => {
        nextMap[stuId] = rec.status;
      });
      approvedSet.forEach((stuId) => {
        nextMap[stuId] = ATTENDANCE_STATUS.LEAVE;
      });
      setDraftMarks(nextMap);
      setSavedSnapshot(nextMap);
      setLoadedMeta({
        ...meta,
        subjectName: existing.subjectName || meta.subjectName,
        teacherName: existing.teacherName || meta.teacherName,
        startTime: existing.startTime || meta.startTime,
        endTime: existing.endTime || meta.endTime,
      });
      setIsSaved(true);
      setIsEditing(false);
      setDirty(false);
    } else {
      const initialMap = {};
      approvedSet.forEach((stuId) => {
        initialMap[stuId] = ATTENDANCE_STATUS.LEAVE;
      });
      setDraftMarks(initialMap);
      setSavedSnapshot(initialMap);
      setLoadedMeta(meta);
      setIsSaved(false);
      setIsEditing(true);
      setDirty(false);
    }
  }

  useEffect(() => {
    if (!loadedScope || attendanceTick === 0) return;
    setApprovedLeaveIds(getApprovedLeaveStudentIds(loadedScope));
  }, [attendanceTick, loadedScope]);

  function handleLoadStudents(e) {
    e?.preventDefault();
    if (!classInput || !sectionInput || !periodInput) {
      setToast("Please select Class, Section, and Period before loading students.");
      return;
    }
    if (dirty && !window.confirm("You have unsaved attendance changes. Load a different period and discard them?")) {
      return;
    }
    const nextScope = {
      schoolId,
      branchId,
      academicYearId,
      classId: classInput,
      sectionId: sectionInput,
      date: dateInput || getTodayIso(),
      periodId: periodInput,
    };
    const meta = {
      periodLabel: activePeriodEntry?.label || periodInput,
      subjectId: displaySubject?.id || activePeriodEntry?.subjectId || "",
      subjectName: displaySubject?.name || activePeriodEntry?.subject || "",
      teacherId: displaySubject?.teacherId || activePeriodEntry?.teacherId || "",
      teacherName: displaySubject?.teacherName || activePeriodEntry?.teacherName || "",
      startTime: activePeriodEntry?.startTime || "",
      endTime: activePeriodEntry?.endTime || "",
      day: getDayNameFromDate(nextScope.date),
    };
    setLoadedScope(nextScope);
    setSearch("");
    setStatusFilter("ALL");
    loadPeriodSession(nextScope, meta);
  }

  function handleSelectStatus(studentId, nextStatus) {
    if (!isEditing) return;
    setDraftMarks((prev) => ({
      ...prev,
      [String(studentId)]: nextStatus,
    }));
    setDirty(true);
  }

  function handleMarkAllPresent() {
    if (!isEditing || loadedStudents.length === 0) return;
    let newlyMarked = 0;
    setDraftMarks((prev) => {
      const next = { ...prev };
      loadedStudents.forEach((stu) => {
        const id = String(stu.id);
        if (approvedLeaveIds.has(id)) return;
        if (next[id]) return;
        next[id] = ATTENDANCE_STATUS.PRESENT;
        newlyMarked += 1;
      });
      return next;
    });
    if (newlyMarked > 0) {
      setDirty(true);
      setToast(`Marked ${newlyMarked} unmarked student${newlyMarked === 1 ? "" : "s"} as Present.`);
    } else {
      setToast("No unmarked students remaining to mark as Present.");
    }
  }

  function handleReset() {
    setDraftMarks({ ...savedSnapshot });
    setDirty(false);
    setToast(isSaved ? "Reverted unsaved changes." : "Cleared unmarked selections.");
  }

  function handleSaveAttendance() {
    if (!loadedScope || loadedStudents.length === 0) return;
    const allMarked = loadedStudents.every((s) => Boolean(draftMarks[String(s.id)]));
    if (!allMarked) {
      setToast("Please mark attendance for all students before saving.");
      return;
    }
    savePeriodAttendance(loadedScope, draftMarks, {
      subjectId: loadedMeta?.subjectId || "",
      subjectName: loadedMeta?.subjectName || "",
      teacherId: loadedMeta?.teacherId || "",
      teacherName: loadedMeta?.teacherName || "",
      startTime: loadedMeta?.startTime || "",
      endTime: loadedMeta?.endTime || "",
    });
    setSavedSnapshot({ ...draftMarks });
    setIsSaved(true);
    setIsEditing(false);
    setDirty(false);
    setToast(
      `Saved ${loadedMeta?.periodLabel || loadedScope.periodId} (${loadedMeta?.subjectName}) attendance for ${loadedScope.classId} - ${loadedScope.sectionId}.`
    );
  }

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    let late = 0;
    let marked = 0;
    loadedStudents.forEach((stu) => {
      const st = draftMarks[String(stu.id)];
      if (!st) return;
      marked += 1;
      if (st === ATTENDANCE_STATUS.PRESENT) present += 1;
      else if (st === ATTENDANCE_STATUS.ABSENT) absent += 1;
      else if (st === ATTENDANCE_STATUS.LEAVE) leave += 1;
      else if (st === ATTENDANCE_STATUS.LATE) late += 1;
    });
    return { total: loadedStudents.length, marked, present, absent, leave, late };
  }, [loadedStudents, draftMarks]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loadedStudents.filter((stu) => {
      const st = draftMarks[String(stu.id)] || "";
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (q) {
        const hay = `${stu.name} ${stu.rollNo || ""} ${stu.admissionNo || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [loadedStudents, draftMarks, statusFilter, search]);

  const allMarked = loadedStudents.length > 0 && counts.marked === counts.total;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Period-wise Attendance
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {branchName} · Academic Year {yearName}
          </p>
        </div>

        {loadedScope && isSaved && !isEditing && (
          <Button variant="primary" icon={<Pencil size={15} />} onClick={() => setIsEditing(true)}>
            Edit Attendance
          </Button>
        )}
      </div>

      {/* 5 Dynamic Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
        {[
          { id: "ALL", label: "Total Students", value: counts.total, bg: "var(--primary-soft)", color: "var(--primary)", border: "var(--primary)", Icon: Users },
          { id: ATTENDANCE_STATUS.PRESENT, label: "Present", value: counts.present, bg: "#DBEAFE", color: "#2563EB", border: "#2563EB", Icon: UserCheck },
          { id: ATTENDANCE_STATUS.ABSENT, label: "Absent", value: counts.absent, bg: "#FEE2E2", color: "#DC2626", border: "#DC2626", Icon: UserX },
          { id: ATTENDANCE_STATUS.LEAVE, label: "On Leave", value: counts.leave, bg: "#F3E8FF", color: "#7C3AED", border: "#7C3AED", Icon: CalendarOff },
          { id: ATTENDANCE_STATUS.LATE, label: "Late", value: counts.late, bg: "#FFEDD5", color: "#EA580C", border: "#EA580C", Icon: Clock },
        ].map(({ id, label, value, bg, color, border, Icon }) => {
          const isSelected = statusFilter === id;
          return (
            <button
              key={id}
              type="button"
              className="ps-kpi-card clickable"
              onClick={() => setStatusFilter((prev) => (prev === id && id !== "ALL" ? "ALL" : id))}
              style={{
                cursor: "pointer",
                padding: "15px 16px",
                alignItems: "center",
                borderColor: isSelected ? border : "var(--border)",
                boxShadow: isSelected ? `0 0 0 2px ${bg}, var(--shadow-md)` : "var(--shadow-sm)",
                background: isSelected ? "#F8FBFF" : "#FFFFFF",
              }}
            >
              <div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
                <div style={{ fontSize: 27, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                  {value}
                </div>
              </div>
              <div className="ps-kpi-icon" style={{ background: bg, color, width: 40, height: 40 }}>
                <Icon size={19} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters Card + Teacher/Timing Strip */}
      <section className="ps-card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
        <form
          onSubmit={handleLoadStudents}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 10,
            alignItems: "end",
          }}
        >
          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Date</span>
            <Input type="date" value={dateInput} onChange={(e) => setDateInput(e.target.value)} required />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Class</span>
            <Select aria-label="Class" value={classInput} onChange={(e) => setClassInput(e.target.value)} required>
              <option value="">Select Class</option>
              {classList.map((cls) => (
                <option key={cls.name} value={cls.name}>{cls.name}</option>
              ))}
            </Select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Section</span>
            <Select aria-label="Section" value={sectionInput} onChange={(e) => setSectionInput(e.target.value)} disabled={!classInput} required>
              <option value="">{classInput ? "Select Section" : "Select Class First"}</option>
              {availableSections.map((sec) => (
                <option key={sec} value={sec}>Section {sec}</option>
              ))}
            </Select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Period</span>
            <Select aria-label="Period" value={periodInput} onChange={(e) => setPeriodInput(e.target.value)} required>
              {periodOptions.map((p) => (
                <option key={p.periodId} value={p.periodId}>
                  {p.label} ({p.subject})
                </option>
              ))}
            </Select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Subject</span>
            <Select aria-label="Subject" value={subjectInput} onChange={(e) => setSubjectInput(e.target.value)} required>
              {allSubjects.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </Select>
          </label>

          <Button type="submit" variant="primary" icon={<CalendarCheck size={15} />} style={{ width: "100%" }}>
            Load Students
          </Button>
        </form>

        {/* Teacher Name & Lecture Timing */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            flexWrap: "wrap",
            padding: "9px 12px",
            borderRadius: 8,
            background: "var(--primary-soft)",
            border: "1px solid var(--primary-light)",
            fontSize: 13,
            color: "var(--heading)",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <UserRound size={15} style={{ color: "var(--primary)" }} />
            Teacher: <strong>{displaySubject?.teacherName || activePeriodEntry?.teacherName || "—"}</strong>
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Clock size={15} style={{ color: "var(--primary)" }} />
            <strong>{activePeriodEntry?.startTime || "—"} – {activePeriodEntry?.endTime || "—"}</strong>
          </span>
          <span style={{ color: "var(--text-secondary)", fontSize: 12.5 }}>
            {getDayNameFromDate(dateInput)} · {activePeriodEntry?.label || periodInput}
          </span>
        </div>
      </section>

      {/* Attendance Table Card */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {!loadedScope ? (
          <div style={{ padding: "52px 20px", textAlign: "center" }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 12px",
              }}
            >
              <Clock size={24} />
            </div>
            <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: "var(--heading)" }}>
              Select Class, Section &amp; Period to Load Students
            </h2>
            <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Teacher and lecture timing auto-populate from the schedule. Click <strong>Load Students</strong> to mark period attendance.
            </p>
          </div>
        ) : (
          <>
            {/* Table Toolbar */}
            <div
              style={{
                padding: "12px 16px",
                borderBottom: "1px solid var(--border)",
                background: "var(--surface-secondary)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", flex: 1 }}>
                <div style={{ position: "relative", minWidth: 220, flex: "1 1 220px", maxWidth: 320 }}>
                  <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search student name or roll no..."
                    style={{ paddingLeft: 32 }}
                  />
                </div>

                <div style={{ minWidth: 155 }}>
                  <Select aria-label="Filter by attendance status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="ALL">All Statuses</option>
                    <option value={ATTENDANCE_STATUS.PRESENT}>Present</option>
                    <option value={ATTENDANCE_STATUS.ABSENT}>Absent</option>
                    <option value={ATTENDANCE_STATUS.LEAVE}>On Leave</option>
                    <option value={ATTENDANCE_STATUS.LATE}>Late</option>
                  </Select>
                </div>

                {isSaved && !isEditing && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: "#DCFCE7",
                      color: "#15803D",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    <Lock size={12} /> Saved (Read-only)
                  </span>
                )}
              </div>

              <Button
                size="sm"
                variant="secondary"
                icon={<CheckCheck size={15} />}
                disabled={!isEditing || loadedStudents.length === 0}
                onClick={handleMarkAllPresent}
              >
                Mark All Present
              </Button>
            </div>

            {/* Table — EXACTLY 4 Columns (No Remarks column) */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", width: 96 }}>
                      Roll No.
                    </th>
                    <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>
                      Student Name
                    </th>
                    <th style={{ textAlign: "left", padding: "12px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", width: 150 }}>
                      Admission No.
                    </th>
                    <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", minWidth: 340 }}>
                      Attendance
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loadedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                        No enrolled active students found in {loadedScope.classId} - Section {loadedScope.sectionId}.
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                        No students match the current search or status filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((stu) => {
                      const id = String(stu.id);
                      const currentStatus = draftMarks[id] || "";
                      const hasApprovedLeave = approvedLeaveIds.has(id);

                      return (
                        <tr key={id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "11px 16px", fontWeight: 700, color: "var(--heading)", fontVariantNumeric: "tabular-nums" }}>
                            {stu.rollNo || "—"}
                          </td>
                          <td style={{ padding: "11px 14px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              {stu.photoUrl ? (
                                <img
                                  src={stu.photoUrl}
                                  alt={stu.name}
                                  style={{ width: 34, height: 34, borderRadius: "9999px", objectFit: "cover", border: "1px solid var(--border)", flexShrink: 0 }}
                                />
                              ) : (
                                <span
                                  style={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: "9999px",
                                    background: stu.avatarBg,
                                    color: stu.avatarColor,
                                    display: "grid",
                                    placeItems: "center",
                                    fontSize: 12,
                                    fontWeight: 700,
                                    flexShrink: 0,
                                  }}
                                >
                                  {stu.initials}
                                </span>
                              )}
                              <div style={{ minWidth: 0 }}>
                                <strong style={{ color: "var(--heading)", display: "block" }}>{stu.name}</strong>
                                {hasApprovedLeave && (
                                  <span style={{ fontSize: 11, fontWeight: 600, color: "#7C3AED" }}>
                                    Approved Leave
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "11px 14px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                            {stu.admissionNo}
                          </td>
                          <td style={{ padding: "10px 16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              {STATUS_BUTTONS.map((btn) => {
                                const selected = currentStatus === btn.key;
                                return (
                                  <button
                                    key={btn.key}
                                    type="button"
                                    disabled={!isEditing}
                                    aria-pressed={selected}
                                    onClick={() => handleSelectStatus(id, btn.key)}
                                    style={{
                                      padding: "6px 12px",
                                      borderRadius: 7,
                                      fontSize: 12.5,
                                      fontWeight: selected ? 700 : 500,
                                      border: `1px solid ${selected ? btn.activeBorder : "#CBD5E1"}`,
                                      background: selected ? btn.activeBg : "#FFFFFF",
                                      color: selected ? btn.activeText : "#475569",
                                      cursor: isEditing ? "pointer" : "default",
                                      opacity: !isEditing && !selected ? 0.55 : 1,
                                      transition: "all 0.12s ease",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    {btn.label}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Sticky Bottom Action Bar */}
      {loadedScope && loadedStudents.length > 0 && (
        <StickyActionBar
          left={
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                {counts.marked} of {counts.total} students marked
              </span>
              {dirty && (
                <span style={{ fontSize: 12, fontWeight: 600, color: "#D97706", background: "#FEF3C7", padding: "2px 9px", borderRadius: 999 }}>
                  Unsaved changes
                </span>
              )}
            </div>
          }
        >
          {isSaved && !isEditing ? (
            <Button variant="primary" icon={<Pencil size={15} />} onClick={() => setIsEditing(true)}>
              Edit Attendance
            </Button>
          ) : (
            <>
              <Button variant="secondary" icon={<RotateCcw size={14} />} disabled={!dirty && !isSaved} onClick={handleReset}>
                Reset
              </Button>
              <Button variant="primary" icon={<Save size={15} />} disabled={!allMarked} onClick={handleSaveAttendance}>
                Save Attendance
              </Button>
            </>
          )}
        </StickyActionBar>
      )}
    </div>
  );
}
