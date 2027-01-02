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
import { getHolidayDetails, subscribeCalendarStore } from "../../data/academicCalendarStore.js";
import {
  ATTENDANCE_STATUS,
  getApprovedLeaveStudentIds,
  getDailyAttendance,
  saveDailyAttendance,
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
  {
    key: ATTENDANCE_STATUS.PRESENT,
    label: "Present",
    activeBg: "#2563EB",
    activeBorder: "#2563EB",
    activeText: "#FFFFFF",
    hoverBg: "#EFF6FF",
  },
  {
    key: ATTENDANCE_STATUS.ABSENT,
    label: "Absent",
    activeBg: "#DC2626",
    activeBorder: "#DC2626",
    activeText: "#FFFFFF",
    hoverBg: "#FEF2F2",
  },
  {
    key: ATTENDANCE_STATUS.LEAVE,
    label: "On Leave",
    activeBg: "#7C3AED",
    activeBorder: "#7C3AED",
    activeText: "#FFFFFF",
    hoverBg: "#F5F3FF",
  },
  {
    key: ATTENDANCE_STATUS.LATE,
    label: "Late",
    activeBg: "#EA580C",
    activeBorder: "#EA580C",
    activeText: "#FFFFFF",
    hoverBg: "#FFF7ED",
  },
];

export default function DailyAttendancePage({
  activeSchool,
  activeBranch,
  activeYear,
  allowedSections = null,
  actorName = "",
  canMarkSection = null,
  subtitle = "",
  preventFutureDate = false,
  attendanceSource = "DAILY_WEB",
}) {
  const [studentTick, setStudentTick] = useState(0);
  const [attendanceTick, setAttendanceTick] = useState(0);
  const [calendarTick, setCalendarTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStudentTick((t) => t + 1)), []);
  useEffect(() => subscribeAttendanceStore(() => setAttendanceTick((t) => t + 1)), []);
  useEffect(() => subscribeCalendarStore(() => setCalendarTick((t) => t + 1)), []);

  const schoolId = activeSchool?.id || "default-school";
  const branchId = activeBranch?.id || "main-campus";
  const academicYearId = activeYear?.id || "ay-2026-27";
  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";

  const enrolledStudents = useMemo(
    () => getEnrolledStudents().filter((s) => s.status === "Active"),
    [studentTick]
  );

  // Combine configured class/section names with enrolled student classes
  const classList = useMemo(() => {
    if (Array.isArray(allowedSections)) {
      const map = new Map();
      allowedSections.forEach(({ className, sectionName }) => {
        if (!className || !sectionName) return;
        if (!map.has(className)) map.set(className, new Set());
        map.get(className).add(sectionName);
      });
      return Array.from(map.entries()).map(([name, secSet]) => ({
        name,
        sections: Array.from(secSet).sort(),
      }));
    }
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
  }, [enrolledStudents, allowedSections]);

  // Filter inputs (before clicking Load Students)
  const [dateInput, setDateInput] = useState(getTodayIso);
  const [classInput, setClassInput] = useState("");
  const [sectionInput, setSectionInput] = useState("");

  // Loaded scope (records appear ONLY after Load Students is clicked)
  const [loadedScope, setLoadedScope] = useState(null);

  // Table search & status filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL | PRESENT | ABSENT | LEAVE | LATE

  // Editable attendance map { [studentId]: "PRESENT" | "ABSENT" | "LEAVE" | "LATE" }
  const [draftMarks, setDraftMarks] = useState({});
  const [savedSnapshot, setSavedSnapshot] = useState({});
  const [approvedLeaveIds, setApprovedLeaveIds] = useState(() => new Set());
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState("");
  const [lastUpdatedBy, setLastUpdatedBy] = useState("");
  const [lastUpdatedAt, setLastUpdatedAt] = useState("");

  // Auto-preselect when restricted to exactly one authorized class-section (e.g. Class Teacher)
  useEffect(() => {
    if (!Array.isArray(allowedSections)) return;
    if (allowedSections.length === 1) {
      const only = allowedSections[0];
      setClassInput((prev) => prev || only.className);
      setSectionInput((prev) => prev || only.sectionName);
    }
  }, [allowedSections]);

  const availableSections = useMemo(() => {
    const found = classList.find((c) => c.name === classInput);
    return found ? found.sections : [];
  }, [classList, classInput]);

  const calendarStatus = useMemo(
    () =>
      getHolidayDetails(
        dateInput || getTodayIso(),
        { schoolId, branchId, academicYearId },
        classInput,
        sectionInput
      ),
    [dateInput, schoolId, branchId, academicYearId, classInput, sectionInput, calendarTick]
  );

  useEffect(() => {
    if (sectionInput && !availableSections.includes(sectionInput)) {
      setSectionInput("");
    }
  }, [availableSections, sectionInput]);

  // Resolve students for the currently loaded scope (strictly by class & section, respecting branch/year when IDs match)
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

  // If globally selected branch or academic year changes, reset the loaded view to keep strict isolation
  useEffect(() => {
    if (!loadedScope) return;
    if (loadedScope.branchId !== branchId || loadedScope.academicYearId !== academicYearId) {
      setLoadedScope(null);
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

  function loadSessionForScope(scope) {
    const existing = getDailyAttendance(scope);
    const approvedSet = getApprovedLeaveStudentIds(scope);
    setApprovedLeaveIds(approvedSet);

    if (existing) {
      const nextMap = {};
      Object.entries(existing.records || {}).forEach(([stuId, rec]) => {
        nextMap[stuId] = rec.status;
      });
      // Ensure any newly approved leave is automatically reflected
      approvedSet.forEach((stuId) => {
        nextMap[stuId] = ATTENDANCE_STATUS.LEAVE;
      });
      setDraftMarks(nextMap);
      setSavedSnapshot(nextMap);
      setLastUpdatedBy(existing.markedBy || "");
      setLastUpdatedAt(existing.savedAt || "");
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
      setLastUpdatedBy("");
      setLastUpdatedAt("");
      setIsSaved(false);
      setIsEditing(true);
      setDirty(false);
    }
  }

  // Re-sync approved leave if store updates while loaded
  useEffect(() => {
    if (!loadedScope || attendanceTick === 0) return;
    const approvedSet = getApprovedLeaveStudentIds(loadedScope);
    setApprovedLeaveIds(approvedSet);
  }, [attendanceTick, loadedScope]);

  function handleLoadStudents(e) {
    e?.preventDefault();
    if (!classInput || !sectionInput) {
      setToast("Please select both Class and Section before loading students.");
      return;
    }
    const targetDate = dateInput || getTodayIso();
    if (preventFutureDate && targetDate > getTodayIso()) {
      setToast("Attendance cannot be marked for a future date.");
      return;
    }
    if (typeof canMarkSection === "function" && !canMarkSection(classInput, sectionInput)) {
      setToast("You are not authorized to access daily attendance for this class and section.");
      return;
    }
    const nextScope = {
      schoolId,
      branchId,
      academicYearId,
      classId: classInput,
      sectionId: sectionInput,
      date: targetDate,
    };
    setLoadedScope(nextScope);
    setSearch("");
    setStatusFilter("ALL");
    loadSessionForScope(nextScope);
  }

  function handleSelectStatus(studentId, nextStatus) {
    if (!isEditing) return;
    const id = String(studentId);
    setDraftMarks((prev) => ({
      ...prev,
      [id]: nextStatus,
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
        // Never overwrite approved leave or individually marked students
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
    if (preventFutureDate && loadedScope.date > getTodayIso()) {
      setToast("Attendance cannot be marked for a future date.");
      return;
    }
    if (typeof canMarkSection === "function" && !canMarkSection(loadedScope.classId, loadedScope.sectionId)) {
      setToast("You are not authorized to save daily attendance for this class and section.");
      return;
    }
    const allMarked = loadedStudents.every((s) => Boolean(draftMarks[String(s.id)]));
    if (!allMarked) {
      setToast("Please mark attendance for all students before saving.");
      return;
    }
    const saved = saveDailyAttendance(loadedScope, draftMarks, { source: attendanceSource, markedBy: actorName });
    setSavedSnapshot({ ...draftMarks });
    setLastUpdatedBy(saved?.markedBy || actorName || "");
    setLastUpdatedAt(saved?.savedAt || new Date().toISOString());
    setIsSaved(true);
    setIsEditing(false);
    setDirty(false);
    setToast(
      `Attendance saved for ${loadedScope.classId} - Section ${loadedScope.sectionId} (${loadedScope.date}).`
    );
  }

  // Dynamic KPI summary counts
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
            Daily Attendance
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {subtitle || `${branchName} · Academic Year ${yearName}`}
            {lastUpdatedBy && lastUpdatedAt && loadedScope
              ? ` · Last updated by ${lastUpdatedBy}`
              : ""}
          </p>
        </div>

        {loadedScope && isSaved && !isEditing && (
          <Button variant="primary" icon={<Pencil size={15} />} onClick={() => setIsEditing(true)}>
            Edit Attendance
          </Button>
        )}
      </div>

      {/* 5 Dynamic Summary Cards in One Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: 12,
        }}
      >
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

      {/* Attendance Filters Bar */}
      <section className="ps-card" style={{ padding: 14 }}>
        <form
          onSubmit={handleLoadStudents}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: 12,
            alignItems: "end",
          }}
        >
          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Date</span>
            <Input
              type="date"
              value={dateInput}
              max={preventFutureDate ? getTodayIso() : undefined}
              onChange={(e) => setDateInput(e.target.value)}
              required
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Class</span>
            <Select
              aria-label="Class"
              value={classInput}
              onChange={(e) => setClassInput(e.target.value)}
              required
            >
              <option value="">Select Class</option>
              {classList.map((cls) => (
                <option key={cls.name} value={cls.name}>
                  {cls.name}
                </option>
              ))}
            </Select>
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Section</span>
            <Select
              aria-label="Section"
              value={sectionInput}
              onChange={(e) => setSectionInput(e.target.value)}
              disabled={!classInput}
              required
            >
              <option value="">{classInput ? "Select Section" : "Select Class First"}</option>
              {availableSections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </Select>
          </label>

          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <Button
              type="submit"
              variant="primary"
              disabled={calendarStatus.isHoliday}
              icon={<CalendarCheck size={15} />}
              style={{ width: "100%" }}
            >
              Load Students
            </Button>
          </div>
        </form>
        {calendarStatus.isHoliday && (
          <div style={{ marginTop: 10, padding: "9px 12px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13, fontWeight: 600 }}>
            Holiday — {calendarStatus.label}. Normal attendance marking is disabled for this date.
          </div>
        )}
        {!calendarStatus.isHoliday && calendarStatus.isSpecialWorkingDay && (
          <div style={{ marginTop: 10, padding: "9px 12px", borderRadius: 8, background: "#f0fdfa", border: "1px solid #99f6e4", color: "#0f766e", fontSize: 13, fontWeight: 600 }}>
            Special Working Day — {calendarStatus.label}. Attendance marking is enabled.
          </div>
        )}
        {!calendarStatus.isHoliday && calendarStatus.isHalfDay && (
          <div style={{ marginTop: 10, padding: "9px 12px", borderRadius: 8, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: 13, fontWeight: 600 }}>
            Half Working Day — {calendarStatus.label}.
          </div>
        )}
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
              <CalendarCheck size={24} />
            </div>
            <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: "var(--heading)" }}>
              Select Class &amp; Section to Load Students
            </h2>
            <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Choose a date, class, and section above, then click <strong>Load Students</strong> to mark daily attendance.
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
                  <Select
                    aria-label="Filter by attendance status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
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
              <Button
                variant="primary"
                icon={<Save size={15} />}
                disabled={!allMarked || calendarStatus.isHoliday}
                onClick={handleSaveAttendance}
              >
                Save Attendance
              </Button>
            </>
          )}
        </StickyActionBar>
      )}
    </div>
  );
}
