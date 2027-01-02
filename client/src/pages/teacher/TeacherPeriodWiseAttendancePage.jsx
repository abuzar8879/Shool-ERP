import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  CheckCheck,
  CheckCircle2,
  Clock,
  Pencil,
  Repeat,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
  useDialog,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS } from "../../data/mockDemoData.js";
import { getEnrolledStudents, subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getTeacherById } from "../../data/teacherStore.js";
import { subscribeTimetableStore } from "../../data/timetableStore.js";
import { getSubstitutionForSlot, subscribeSubstitutionStore } from "../../data/substitutionStore.js";
import { subscribeCalendarStore } from "../../data/academicCalendarStore.js";
import { getTeacherLecturesForDate } from "../../data/teacherWorkDiaryStore.js";
import {
  ATTENDANCE_STATUS,
  getApprovedLeaveStudentIds,
  getPeriodAttendance,
  savePeriodAttendance,
  subscribeAttendanceStore,
} from "../../data/studentAttendanceStore.js";
import { canMarkPeriodAttendance, getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";

function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function formatTime12(hhmm) {
  if (!hhmm || !String(hhmm).includes(":")) return hhmm || "—";
  const [h, m] = String(hhmm).split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDayName(iso) {
  if (!iso) return "";
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long" });
}

function compareRoll(a, b) {
  const na = Number.parseInt(String(a.rollNo || "").replace(/\D/g, ""), 10);
  const nb = Number.parseInt(String(b.rollNo || "").replace(/\D/g, ""), 10);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb;
  return String(a.rollNo || "").localeCompare(String(b.rollNo || ""));
}

const STATUS_BUTTONS = [
  { key: ATTENDANCE_STATUS.PRESENT, label: "Present", activeBg: "#16A34A", activeBorder: "#16A34A", activeText: "#FFFFFF" },
  { key: ATTENDANCE_STATUS.ABSENT, label: "Absent", activeBg: "#DC2626", activeBorder: "#DC2626", activeText: "#FFFFFF" },
  { key: ATTENDANCE_STATUS.LEAVE, label: "On Leave", activeBg: "#7C3AED", activeBorder: "#7C3AED", activeText: "#FFFFFF" },
  { key: ATTENDANCE_STATUS.LATE, label: "Late", activeBg: "#EA580C", activeBorder: "#EA580C", activeText: "#FFFFFF" },
];

export default function TeacherPeriodWiseAttendancePage({ teacher, accessContext = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const dialog = useDialog();
  const [storeVersion, setStoreVersion] = useState(0);

  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeAttendanceStore(bump),
      subscribeTimetableStore(bump),
      subscribeSubstitutionStore(bump),
      subscribeStudentStore(bump),
      subscribeCalendarStore(bump),
    ];
    return () => unsubs.forEach((fn) => fn && fn());
  }, []);

  const [yearFilter, setYearFilter] = useState(
    accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId
  );
  const [dateInput, setDateInput] = useState(getTodayIso);
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [cardFilter, setCardFilter] = useState("ALL"); // ALL | MARKED | PENDING | SUB

  const [selectedLectureKey, setSelectedLectureKey] = useState("");
  const [draftMarks, setDraftMarks] = useState({});
  const [savedSnapshot, setSavedSnapshot] = useState({});
  const [approvedLeaveIds, setApprovedLeaveIds] = useState(() => new Set());
  const [isSaved, setIsSaved] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [toast, setToast] = useState("");

  const scope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: yearFilter || DEFAULT_TEACHER_SCOPE.academicYearId,
    }),
    [accessContext?.schoolId, accessContext?.branchId, teacher?.schoolId, teacher?.branchId, yearFilter]
  );

  const context = useMemo(() => {
    void storeVersion;
    const tid = teacher?.teacherId || accessContext?.teacherId || "";
    if (!tid) return null;
    return getTeacherAccessContext(tid, scope);
  }, [teacher?.teacherId, accessContext?.teacherId, scope, storeVersion]);

  const authorizedYears = useMemo(() => {
    const activeId = accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId;
    const yearObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === activeId);
    return yearObj
      ? [{ value: yearObj.id, label: `${yearObj.name}${yearObj.isActive ? " · Active" : ""}` }]
      : [{ value: activeId, label: activeId }];
  }, [accessContext?.academicYearId, teacher?.academicYearId]);

  const yearName = useMemo(
    () => MOCK_ACADEMIC_YEARS.find((y) => y.id === scope.academicYearId)?.name || scope.academicYearId,
    [scope.academicYearId]
  );

  const today = getTodayIso();
  const isFutureDate = dateInput > today;

  // Enrolled students indexed for counting lecture rosters
  const activeStudents = useMemo(() => {
    void storeVersion;
    return getEnrolledStudents().filter(
      (s) =>
        s.status === "Active" &&
        (!s.branchId || s.branchId === scope.branchId) &&
        (!s.academicYearId || s.academicYearId === scope.academicYearId)
    );
  }, [scope.branchId, scope.academicYearId, storeVersion]);

  // Effective lectures for this teacher on dateInput (published timetable + substitutions)
  const lectureSchedule = useMemo(() => {
    void storeVersion;
    if (!context?.operationalAllowed || !dateInput) {
      return { isHoliday: false, holidayReason: "", lectures: [] };
    }
    const raw = getTeacherLecturesForDate({
      scope,
      teacherId: context.teacherId,
      dateIso: dateInput,
    });
    if (raw.isHoliday) return raw;

    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();

    const enriched = (raw.lectures || [])
      .filter((lec) => {
        if (lec.cancelled || lec.status === "Cancelled") return false;
        // Double-check authorization through teacherAccessService
        return canMarkPeriodAttendance(context, {
          date: dateInput,
          className: lec.className,
          sectionName: lec.sectionName,
          subjectId: lec.subjectId,
          periodId: lec.periodId,
        });
      })
      .map((lec) => {
        const subRec = getSubstitutionForSlot({
          scope,
          date: dateInput,
          className: lec.className,
          sectionName: lec.sectionName,
          periodId: lec.periodId,
        });
        const isSub = Boolean(lec.isSubstitution || (subRec && subRec.substituteTeacherId === context.teacherId));
        const att = getPeriodAttendance({
          ...scope,
          classId: lec.className,
          sectionId: lec.sectionName,
          date: dateInput,
          periodId: lec.periodId,
        });
        const roster = activeStudents.filter(
          (s) => s.className === lec.className && s.section === lec.sectionName
        );
        const startMins = lec.startTime ? Number(lec.startTime.split(":")[0]) * 60 + Number(lec.startTime.split(":")[1]) : -1;
        const endMins = lec.endTime ? Number(lec.endTime.split(":")[0]) * 60 + Number(lec.endTime.split(":")[1]) : -1;
        const isOngoing = dateInput === today && startMins >= 0 && nowMins >= startMins && nowMins <= endMins;
        const isUpcoming = isFutureDate || (dateInput === today && startMins >= 0 && nowMins < startMins);
        const attStatus = att ? "Marked" : isUpcoming ? "Upcoming" : "Pending";
        const origTeacher = isSub && subRec?.originalTeacherId ? getTeacherById(subRec.originalTeacherId) : null;
        return {
          ...lec,
          key: `${dateInput}::${lec.className}::${lec.sectionName}::${lec.periodId}::${lec.subjectId}`,
          subjectName: getSubjectById(lec.subjectId)?.name || lec.subjectId,
          isSubstitution: isSub,
          originalTeacherId: subRec?.originalTeacherId || "",
          originalTeacherName: origTeacher?.name || subRec?.originalTeacherId || "",
          studentCount: roster.length,
          attendance: att,
          attendanceStatus: attStatus,
          isOngoing,
          isUpcoming,
        };
      })
      .sort((a, b) => String(a.startTime || "").localeCompare(String(b.startTime || "")));

    return { ...raw, lectures: enriched };
  }, [context, scope, dateInput, today, isFutureDate, activeStudents, storeVersion]);

  // Apply URL query params from Teacher Dashboard once
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reqDate = params.get("date");
    if (reqDate && /^\d{4}-\d{2}-\d{2}$/.test(reqDate)) {
      setDateInput(reqDate);
    }
  }, [location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reqClass = params.get("class");
    const reqSection = params.get("section");
    const reqSubject = params.get("subject");
    const reqPeriod = params.get("period");
    if (!reqClass || !reqSection || !reqPeriod || !lectureSchedule.lectures.length) return;
    const match = lectureSchedule.lectures.find(
      (l) =>
        l.className === reqClass &&
        l.sectionName === reqSection &&
        l.periodId === reqPeriod &&
        (!reqSubject || l.subjectId === reqSubject)
    );
    if (match && !selectedLectureKey) {
      selectLecture(match);
    }
  }, [location.search, lectureSchedule.lectures]);

  // Filter options strictly derived from selected date's authorized lectures
  const classOptions = useMemo(() => {
    const names = [...new Set(lectureSchedule.lectures.map((l) => l.className))];
    return [{ value: "ALL", label: "All Classes" }, ...names.map((c) => ({ value: c, label: c }))];
  }, [lectureSchedule.lectures]);

  const sectionOptions = useMemo(() => {
    const src = classFilter === "ALL" ? lectureSchedule.lectures : lectureSchedule.lectures.filter((l) => l.className === classFilter);
    const names = [...new Set(src.map((l) => l.sectionName))].sort();
    return [{ value: "ALL", label: "All Sections" }, ...names.map((s) => ({ value: s, label: `Section ${s}` }))];
  }, [lectureSchedule.lectures, classFilter]);

  const subjectOptions = useMemo(() => {
    const src = lectureSchedule.lectures.filter(
      (l) => (classFilter === "ALL" || l.className === classFilter) && (sectionFilter === "ALL" || l.sectionName === sectionFilter)
    );
    const map = new Map();
    src.forEach((l) => map.set(l.subjectId, l.subjectName));
    return [{ value: "ALL", label: "All Subjects" }, ...[...map.entries()].map(([value, label]) => ({ value, label }))];
  }, [lectureSchedule.lectures, classFilter, sectionFilter]);

  const filteredLectures = useMemo(() => {
    return lectureSchedule.lectures.filter((l) => {
      if (classFilter !== "ALL" && l.className !== classFilter) return false;
      if (sectionFilter !== "ALL" && l.sectionName !== sectionFilter) return false;
      if (subjectFilter !== "ALL" && l.subjectId !== subjectFilter) return false;
      if (cardFilter === "MARKED" && l.attendanceStatus !== "Marked") return false;
      if (cardFilter === "PENDING" && l.attendanceStatus !== "Pending") return false;
      if (cardFilter === "SUB" && !l.isSubstitution) return false;
      return true;
    });
  }, [lectureSchedule.lectures, classFilter, sectionFilter, subjectFilter, cardFilter]);

  const lectureKpis = useMemo(() => {
    const list = lectureSchedule.lectures;
    return {
      total: list.length,
      marked: list.filter((l) => l.attendanceStatus === "Marked").length,
      pending: list.filter((l) => l.attendanceStatus === "Pending").length,
      substitutions: list.filter((l) => l.isSubstitution).length,
    };
  }, [lectureSchedule.lectures]);

  const selectedLecture = useMemo(
    () => lectureSchedule.lectures.find((l) => l.key === selectedLectureKey) || null,
    [lectureSchedule.lectures, selectedLectureKey]
  );

  const lectureStudents = useMemo(() => {
    if (!selectedLecture) return [];
    return activeStudents
      .filter((s) => s.className === selectedLecture.className && s.section === selectedLecture.sectionName)
      .sort(compareRoll);
  }, [selectedLecture, activeStudents]);

  function selectLecture(lec) {
    if (!lec) return;
    if (isFutureDate) {
      setToast("Attendance cannot be marked for a future date.");
      return;
    }
    const attScope = {
      ...scope,
      classId: lec.className,
      sectionId: lec.sectionName,
      date: dateInput,
      periodId: lec.periodId,
    };
    const existing = getPeriodAttendance(attScope);
    const approvedSet = getApprovedLeaveStudentIds(attScope);
    setApprovedLeaveIds(approvedSet);

    if (existing) {
      const next = {};
      Object.entries(existing.records || {}).forEach(([id, rec]) => {
        next[id] = rec.status;
      });
      approvedSet.forEach((id) => {
        next[id] = ATTENDANCE_STATUS.LEAVE;
      });
      setDraftMarks(next);
      setSavedSnapshot(next);
      setIsSaved(true);
      setIsEditing(false);
    } else {
      const next = {};
      approvedSet.forEach((id) => {
        next[id] = ATTENDANCE_STATUS.LEAVE;
      });
      setDraftMarks(next);
      setSavedSnapshot(next);
      setIsSaved(false);
      setIsEditing(true);
    }
    setDirty(false);
    setSearch("");
    setStatusFilter("ALL");
    setSelectedLectureKey(lec.key);
  }

  async function handleChangeLecture() {
    if (dirty) {
      const ok = await dialog.confirm({
        title: "Discard Unsaved Changes?",
        message: "You have unsaved attendance marks. Return to lecture list without saving?",
        confirmLabel: "Discard",
        tone: "danger",
      });
      if (!ok) return;
    }
    setSelectedLectureKey("");
    setDirty(false);
  }

  function handleSelectStatus(studentId, status) {
    if (!isEditing) return;
    setDraftMarks((prev) => ({ ...prev, [String(studentId)]: status }));
    setDirty(true);
  }

  function handleMarkAllPresent() {
    if (!isEditing || lectureStudents.length === 0) return;
    let count = 0;
    setDraftMarks((prev) => {
      const next = { ...prev };
      lectureStudents.forEach((stu) => {
        const id = String(stu.id);
        if (approvedLeaveIds.has(id) || next[id]) return;
        next[id] = ATTENDANCE_STATUS.PRESENT;
        count += 1;
      });
      return next;
    });
    if (count > 0) {
      setDirty(true);
      setToast(`Marked ${count} unmarked student${count === 1 ? "" : "s"} as Present.`);
    } else {
      setToast("No unmarked students remaining to mark as Present.");
    }
  }

  function handleSaveAttendance() {
    if (!selectedLecture || lectureStudents.length === 0) return;
    if (isFutureDate) {
      setToast("Attendance cannot be marked for a future date.");
      return;
    }
    if (
      !canMarkPeriodAttendance(context, {
        date: dateInput,
        className: selectedLecture.className,
        sectionName: selectedLecture.sectionName,
        subjectId: selectedLecture.subjectId,
        periodId: selectedLecture.periodId,
      })
    ) {
      setToast("You are not authorized to save attendance for this lecture.");
      return;
    }
    const allMarked = lectureStudents.every((s) => Boolean(draftMarks[String(s.id)]));
    if (!allMarked) {
      setToast("Please mark attendance for all students before saving.");
      return;
    }
    savePeriodAttendance(
      {
        ...scope,
        classId: selectedLecture.className,
        sectionId: selectedLecture.sectionName,
        date: dateInput,
        periodId: selectedLecture.periodId,
      },
      draftMarks,
      {
        subjectId: selectedLecture.subjectId,
        subjectName: selectedLecture.subjectName,
        teacherId: context.teacherId,
        teacherName: context.displayName || teacher?.displayName || context.teacherId,
        markedBy: context.displayName || teacher?.displayName || context.teacherId,
        isSubstitution: selectedLecture.isSubstitution,
        originalTeacherId: selectedLecture.originalTeacherId,
        startTime: selectedLecture.startTime,
        endTime: selectedLecture.endTime,
        source: "TEACHER_PERIOD_WEB",
      }
    );
    setSavedSnapshot({ ...draftMarks });
    setIsSaved(true);
    setIsEditing(false);
    setDirty(false);
    setToast(
      `Attendance saved for ${selectedLecture.className} - ${selectedLecture.sectionName} (${selectedLecture.periodLabel || selectedLecture.periodId} · ${selectedLecture.subjectName}).`
    );
  }

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    let late = 0;
    let marked = 0;
    lectureStudents.forEach((stu) => {
      const st = draftMarks[String(stu.id)];
      if (!st) return;
      marked += 1;
      if (st === ATTENDANCE_STATUS.PRESENT) present += 1;
      else if (st === ATTENDANCE_STATUS.ABSENT) absent += 1;
      else if (st === ATTENDANCE_STATUS.LEAVE) leave += 1;
      else if (st === ATTENDANCE_STATUS.LATE) late += 1;
    });
    return { total: lectureStudents.length, marked, present, absent, leave, late };
  }, [lectureStudents, draftMarks]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lectureStudents.filter((stu) => {
      const st = draftMarks[String(stu.id)] || "";
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (q) {
        const hay = `${stu.name} ${stu.rollNo || ""} ${stu.admissionNo || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [lectureStudents, draftMarks, statusFilter, search]);

  const allMarked = lectureStudents.length > 0 && counts.marked === counts.total;

  if (!context?.operationalAllowed) {
    return (
      <div className="tpw-page">
        <div className="tpw-state-card" role="alert">
          <div className="tpw-state-icon tpw-danger"><ShieldAlert size={22} /></div>
          <div>
            <h1>Period-wise Attendance unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to mark period attendance."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const hasAnyAllocations = (context.allocations || []).length > 0 || (context.substitutionDuties || []).length > 0;

  return (
    <div className="tpw-page">
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div className="tpw-header">
        <div>
          <h1>Period-wise Attendance</h1>
          <p>Mark attendance for your scheduled lectures and substitution duties.</p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/teacher-portal/my-timetable")}>
          <CalendarDays size={15} /> My Timetable
        </Button>
      </div>

      {/* Filters */}
      <div className="tpw-filter-card">
        <div className="tpw-filter-grid">
          <div>
            <label>Academic Year</label>
            <SearchableSelect
              ariaLabel="Academic Year"
              options={authorizedYears}
              value={yearFilter}
              onChange={(v) => { setYearFilter(v || authorizedYears[0]?.value || ""); setSelectedLectureKey(""); }}
            />
          </div>
          <div>
            <label>Attendance Date</label>
            <Input
              type="date"
              value={dateInput}
              max={today}
              onChange={(e) => { setDateInput(e.target.value); setSelectedLectureKey(""); setCardFilter("ALL"); }}
            />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect
              ariaLabel="Class"
              options={classOptions}
              value={classFilter}
              onChange={(v) => { setClassFilter(v || "ALL"); setSectionFilter("ALL"); setSubjectFilter("ALL"); }}
            />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect
              ariaLabel="Section"
              options={sectionOptions}
              value={sectionFilter}
              onChange={(v) => { setSectionFilter(v || "ALL"); setSubjectFilter("ALL"); }}
            />
          </div>
          <div>
            <label>Subject</label>
            <SearchableSelect
              ariaLabel="Subject"
              options={subjectOptions}
              value={subjectFilter}
              onChange={(v) => setSubjectFilter(v || "ALL")}
            />
          </div>
          <Button
            variant="secondary"
            style={{ height: 38, whiteSpace: "nowrap" }}
            onClick={() => {
              setDateInput(today);
              setClassFilter("ALL");
              setSectionFilter("ALL");
              setSubjectFilter("ALL");
              setCardFilter("ALL");
              setSelectedLectureKey("");
            }}
          >
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="tpw-kpi-grid">
        {[
          { key: "ALL", label: "Total Lectures", value: lectureKpis.total, icon: CalendarDays, bg: "#EFF6FF", color: "#1D4ED8" },
          { key: "MARKED", label: "Attendance Marked", value: lectureKpis.marked, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857" },
          { key: "PENDING", label: "Pending Attendance", value: lectureKpis.pending, icon: Clock, bg: "#FFF7ED", color: "#C2410C" },
          { key: "SUB", label: "Substitution Duties", value: lectureKpis.substitutions, icon: Repeat, bg: "#F3E8FF", color: "#6D28D9" },
        ].map(({ key, label, value, icon: Icon, bg, color }) => (
          <div
            key={key}
            className={`tpw-kpi-card ${cardFilter === key && key !== "ALL" ? "active" : ""}`}
            onClick={() => setCardFilter((prev) => (prev === key && key !== "ALL" ? "ALL" : key))}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setCardFilter((prev) => (prev === key && key !== "ALL" ? "ALL" : key)); } }}
          >
            <div>
              <div className="tpw-kpi-label">{label}</div>
              <div className="tpw-kpi-value">{value}</div>
            </div>
            <div className="tpw-kpi-icon" style={{ background: bg, color }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {!selectedLecture ? (
        /* My Lectures Table */
        <section className="tpw-card">
          <div className="tpw-card-head">
            <strong>My Lectures</strong>
            <span className="tpw-muted">{formatDayName(dateInput)} · {dateInput}</span>
          </div>

          {!hasAnyAllocations ? (
            <div className="tpw-empty">No subjects have been assigned to you.</div>
          ) : lectureSchedule.isHoliday ? (
            <div className="tpw-empty tpw-holiday">
              Attendance cannot be marked on this holiday ({lectureSchedule.holidayReason}).
            </div>
          ) : filteredLectures.length === 0 ? (
            <div className="tpw-empty">No published lectures are available for this date.</div>
          ) : (
            <div className="tpw-table-wrap">
              <table className="tpw-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Time</th>
                    <th>Class &amp; Section</th>
                    <th>Subject</th>
                    <th>Lecture Type</th>
                    <th style={{ textAlign: "right" }}>Total Students</th>
                    <th>Attendance Status</th>
                    <th style={{ textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLectures.map((lec) => {
                    const attTone = lec.attendanceStatus === "Marked" ? "success" : lec.attendanceStatus === "Pending" ? "amber" : "neutral";
                    return (
                      <tr key={lec.key} className={lec.isOngoing ? "tpw-ongoing" : ""}>
                        <td><strong>{lec.periodLabel || lec.periodId}</strong></td>
                        <td className="tpw-nowrap">{formatTime12(lec.startTime)} – {formatTime12(lec.endTime)}</td>
                        <td className="tpw-nowrap">{lec.className} - {lec.sectionName}</td>
                        <td>{lec.subjectName}</td>
                        <td>
                          <StatusBadge tone={lec.isSubstitution ? "purple" : "blue"}>
                            {lec.isSubstitution ? "Substitution" : "Regular"}
                          </StatusBadge>
                        </td>
                        <td style={{ textAlign: "right", fontWeight: 600 }}>{lec.studentCount}</td>
                        <td><StatusBadge tone={attTone}>{lec.attendanceStatus}</StatusBadge></td>
                        <td style={{ textAlign: "right" }}>
                          <Button
                            size="sm"
                            variant={lec.attendanceStatus === "Marked" ? "secondary" : "primary"}
                            disabled={isFutureDate}
                            onClick={() => selectLecture(lec)}
                          >
                            {lec.attendanceStatus === "Marked" ? "View / Edit" : "Mark Attendance"}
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
      ) : (
        /* Selected Lecture Attendance Interface */
        <>
          <section className="tpw-card tpw-lec-info">
            <div className="tpw-card-head">
              <strong>Selected Lecture Information</strong>
              <div style={{ display: "flex", gap: 8 }}>
                <Button size="sm" variant="secondary" icon={<ArrowLeft size={14} />} onClick={handleChangeLecture}>
                  Change Lecture
                </Button>
                {isSaved && !isEditing && (
                  <Button size="sm" variant="primary" icon={<Pencil size={14} />} onClick={() => setIsEditing(true)}>
                    Edit Attendance
                  </Button>
                )}
              </div>
            </div>
            <div className="tpw-info-grid">
              <div><span>Academic Year</span><strong>{yearName}</strong></div>
              <div><span>Date &amp; Day</span><strong>{dateInput} ({formatDayName(dateInput)})</strong></div>
              <div><span>Class &amp; Section</span><strong>{selectedLecture.className} - {selectedLecture.sectionName}</strong></div>
              <div><span>Subject</span><strong>{selectedLecture.subjectName}</strong></div>
              <div><span>Period &amp; Time</span><strong>{selectedLecture.periodLabel || selectedLecture.periodId} · {formatTime12(selectedLecture.startTime)} – {formatTime12(selectedLecture.endTime)}</strong></div>
              <div><span>Teacher</span><strong>{context.displayName}</strong></div>
              <div>
                <span>Lecture Type</span>
                <div style={{ marginTop: 3 }}>
                  <StatusBadge tone={selectedLecture.isSubstitution ? "purple" : "blue"}>
                    {selectedLecture.isSubstitution ? "Substitution" : "Regular"}
                  </StatusBadge>
                </div>
              </div>
              <div>
                <span>Attendance Status</span>
                <div style={{ marginTop: 3 }}>
                  <StatusBadge tone={isSaved ? "success" : "amber"}>{isSaved ? "Marked" : "Not Marked"}</StatusBadge>
                </div>
              </div>
              {selectedLecture.isSubstitution && (
                <>
                  <div><span>Original Teacher</span><strong>{selectedLecture.originalTeacherName || "—"}</strong></div>
                  <div><span>Substitute Teacher</span><strong>{context.displayName}</strong></div>
                </>
              )}
            </div>
          </section>

          {/* 5 Clickable Attendance Summary Cards */}
          <div className="tpw-att-kpis">
            {[
              { id: "ALL", label: "Total Students", value: counts.total, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users },
              { id: ATTENDANCE_STATUS.PRESENT, label: "Present", value: counts.present, bg: "#DCFCE7", color: "#15803D", Icon: UserCheck },
              { id: ATTENDANCE_STATUS.ABSENT, label: "Absent", value: counts.absent, bg: "#FEE2E2", color: "#DC2626", Icon: UserX },
              { id: ATTENDANCE_STATUS.LEAVE, label: "On Leave", value: counts.leave, bg: "#F3E8FF", color: "#7C3AED", Icon: CalendarOff },
              { id: ATTENDANCE_STATUS.LATE, label: "Late", value: counts.late, bg: "#FFEDD5", color: "#EA580C", Icon: Clock },
            ].map(({ id, label, value, bg, color, Icon }) => (
              <button
                key={id}
                type="button"
                className={`tpw-att-kpi ${statusFilter === id && id !== "ALL" ? "active" : ""}`}
                onClick={() => setStatusFilter((prev) => (prev === id && id !== "ALL" ? "ALL" : id))}
              >
                <div>
                  <div className="tpw-kpi-label">{label}</div>
                  <div className="tpw-kpi-value">{value}</div>
                </div>
                <div className="tpw-kpi-icon" style={{ background: bg, color }}><Icon size={19} /></div>
              </button>
            ))}
          </div>

          {/* Student Attendance Table (NO Remarks column) */}
          <section className="tpw-card">
            <div className="tpw-card-head" style={{ flexWrap: "wrap" }}>
              <strong>Student Attendance</strong>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ position: "relative" }}>
                  <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, roll or adm no..."
                    style={{ paddingLeft: 32, height: 34, width: 220 }}
                  />
                </div>
                <Button size="sm" variant="secondary" icon={<CheckCheck size={14} />} disabled={!isEditing || lectureStudents.length === 0} onClick={handleMarkAllPresent}>
                  Mark All Present
                </Button>
                <Button size="sm" variant="secondary" icon={<RotateCcw size={14} />} disabled={!dirty} onClick={() => { setDraftMarks({ ...savedSnapshot }); setDirty(false); }}>
                  Reset Changes
                </Button>
              </div>
            </div>

            {lectureStudents.length === 0 ? (
              <div className="tpw-empty">No students are available for this lecture.</div>
            ) : (
              <div className="tpw-table-wrap">
                <table className="tpw-table">
                  <thead>
                    <tr>
                      <th style={{ width: 64 }}>Sr. No.</th>
                      <th style={{ width: 64 }}>Photo</th>
                      <th>Roll Number</th>
                      <th>Student Name</th>
                      <th>Admission Number</th>
                      <th>Attendance Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((stu, idx) => {
                      const id = String(stu.id);
                      const current = draftMarks[id] || "";
                      const onLeave = approvedLeaveIds.has(id);
                      return (
                        <tr key={id}>
                          <td className="tpw-muted">{idx + 1}</td>
                          <td>
                            {stu.photoUrl ? (
                              <img src={stu.photoUrl} alt={stu.name} className="tpw-avatar-img" />
                            ) : (
                              <span className="tpw-avatar" style={{ background: stu.avatarBg, color: stu.avatarColor }}>
                                {stu.initials}
                              </span>
                            )}
                          </td>
                          <td>{stu.rollNo || "—"}</td>
                          <td>
                            <strong>{stu.name}</strong>
                            {onLeave && <span className="tpw-leave-tag">Approved Leave</span>}
                          </td>
                          <td className="tpw-mono">{stu.admissionNo || "—"}</td>
                          <td>
                            <div className="tpw-status-btns">
                              {STATUS_BUTTONS.map((btn) => {
                                const selected = current === btn.key;
                                return (
                                  <button
                                    key={btn.key}
                                    type="button"
                                    disabled={!isEditing || (onLeave && btn.key !== ATTENDANCE_STATUS.LEAVE)}
                                    aria-pressed={selected}
                                    onClick={() => handleSelectStatus(id, btn.key)}
                                    style={{
                                      padding: "6px 11px",
                                      borderRadius: 7,
                                      fontSize: 12,
                                      fontWeight: selected ? 700 : 500,
                                      border: `1px solid ${selected ? btn.activeBorder : "#CBD5E1"}`,
                                      background: selected ? btn.activeBg : "#FFFFFF",
                                      color: selected ? btn.activeText : "#475569",
                                      cursor: isEditing && !(onLeave && btn.key !== ATTENDANCE_STATUS.LEAVE) ? "pointer" : "default",
                                      opacity: !isEditing && !selected ? 0.55 : 1,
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
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {lectureStudents.length > 0 && (
            <StickyActionBar
              left={
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                  Total: {counts.total} · Marked: {counts.marked} · Unmarked: {Math.max(0, counts.total - counts.marked)}
                </span>
              }
            >
              {isSaved && !isEditing ? (
                <Button variant="primary" icon={<Pencil size={15} />} onClick={() => setIsEditing(true)}>
                  Edit Attendance
                </Button>
              ) : (
                <>
                  <Button variant="secondary" icon={<RotateCcw size={14} />} disabled={!dirty} onClick={() => { setDraftMarks({ ...savedSnapshot }); setDirty(false); }}>
                    Reset Changes
                  </Button>
                  <Button variant="primary" icon={<Save size={15} />} disabled={!allMarked || isFutureDate} onClick={handleSaveAttendance}>
                    Save Attendance
                  </Button>
                </>
              )}
            </StickyActionBar>
          )}
        </>
      )}

      <style>{styles}</style>
    </div>
  );
}

const styles = `
.tpw-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:28px;color:var(--text-primary)}
.tpw-header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.tpw-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.tpw-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}

.tpw-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.tpw-filter-grid{display:grid;grid-template-columns:repeat(5,minmax(130px,1fr)) auto;gap:10px;align-items:end}
.tpw-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}

.tpw-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tpw-kpi-card,.tpw-att-kpi{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;text-align:left;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tpw-kpi-card:hover,.tpw-att-kpi:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tpw-kpi-card.active,.tpw-att-kpi.active{border:1.5px solid #1D4ED8}
.tpw-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.tpw-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.tpw-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.tpw-att-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
.tpw-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.tpw-card-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px}
.tpw-card-head strong{font-size:14.5px;color:var(--heading)}
.tpw-info-grid{padding:14px 16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
.tpw-info-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:9px 11px}
.tpw-info-grid span{display:block;font-size:11px;color:#64748B}
.tpw-info-grid strong{display:block;font-size:13px;color:var(--heading);margin-top:2px}

.tpw-table-wrap{overflow-x:auto}
.tpw-table{width:100%;border-collapse:collapse;font-size:13px;min-width:760px}
.tpw-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.tpw-table th{padding:10px 12px;font-size:12px;font-weight:600;white-space:nowrap}
.tpw-table td{padding:10px 12px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.tpw-table tbody tr:last-child td{border-bottom:0}
.tpw-table tbody tr:hover td{background:#F8FAFC}
.tpw-ongoing td{background:#EFF6FF}
.tpw-nowrap{white-space:nowrap}
.tpw-muted{color:#64748B;font-size:12.5px}
.tpw-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#475569}

.tpw-avatar{width:32px;height:32px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:11.5px}
.tpw-avatar-img{width:32px;height:32px;border-radius:999px;object-fit:cover;border:1px solid var(--border)}
.tpw-leave-tag{display:inline-block;margin-left:8px;font-size:11px;font-weight:600;padding:2px 7px;border-radius:999px;background:#F3E8FF;color:#6D28D9}
.tpw-status-btns{display:flex;gap:6px;flex-wrap:wrap}

.tpw-empty{padding:36px 20px;text-align:center;color:#64748B;font-size:13.5px}
.tpw-holiday{color:#B45309;background:#FFFBEB}
.tpw-state-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tpw-state-icon{width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tpw-danger{background:#FEE2E2;color:#B91C1C}
.tpw-state-card h1{margin:0;font-size:20px;font-weight:700;color:var(--heading)}
.tpw-state-card p{margin:4px 0 0;font-size:13.5px;color:#475569}

@media(max-width:1100px){
  .tpw-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
  .tpw-att-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:960px){
  .tpw-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tpw-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){
  .tpw-filter-grid,.tpw-att-kpis{grid-template-columns:1fr}
  .tpw-kpi-grid{grid-template-columns:1fr 1fr;gap:10px}
}
@media(max-width:390px){
  .tpw-kpi-grid{grid-template-columns:1fr}
}
`;
