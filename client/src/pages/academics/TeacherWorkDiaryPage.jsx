import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Send,
  X,
  XCircle,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllTeachers, getTeacherById } from "../../data/teacherStore.js";
import { TEACHING_METHODS, getPublishedSyllabusForLessonPlanning } from "../../data/syllabusPlanningStore.js";
import { subscribeTimetableStore } from "../../data/timetableStore.js";
import { subscribeSubstitutionStore } from "../../data/substitutionStore.js";
import { subscribeLessonPlanStore } from "../../data/lessonPlanningStore.js";
import { subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import {
  LECTURE_STATUSES,
  NOT_CONDUCTED_REASONS,
  TOPIC_COMPLETION_STATUSES,
  getDiaryHistory,
  getTeacherLecturesForDate,
  saveDiaryEntry,
  subscribeWorkDiaryStore,
  todayIso,
} from "../../data/teacherWorkDiaryStore.js";

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function addDays(iso, delta) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function lectureBadgeStyle(status) {
  if (status === "Conducted") return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" };
  if (status === "Partially Conducted") return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" };
  if (status === "Not Conducted") return { bg: "#fee2e2", color: "#b91c1c", border: "#fecaca" };
  return { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" };
}

export default function TeacherWorkDiaryPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState("daily"); // daily | history

  const allTeachers = useMemo(() => getAllTeachers(), [tick]);
  const allSubjects = useMemo(() => getAllSubjects(), [tick]);
  const classList = useMemo(() => getClassCapacityData() || [], []);
  const yearOptions = useMemo(
    () =>
      Array.isArray(academicYears) && academicYears.length
        ? academicYears
        : activeYear
        ? [activeYear]
        : [{ id: "ay-2026-27", name: "2026-2027", startDate: "2026-04-01", endDate: "2027-03-31" }],
    [academicYears, activeYear]
  );

  const [selectedYearId, setSelectedYearId] = useState(activeYear?.id || "ay-2026-27");
  const [selectedDate, setSelectedDate] = useState(() => todayIso());
  const [selectedTeacherId, setSelectedTeacherId] = useState(() => allTeachers[0]?.id || "");
  const [loadedParams, setLoadedParams] = useState(() => ({
    date: todayIso(),
    teacherId: allTeachers[0]?.id || "",
  }));

  // History filters
  const [hFrom, setHFrom] = useState("");
  const [hTo, setHTo] = useState("");
  const [hTeacher, setHTeacher] = useState("ALL");
  const [hClass, setHClass] = useState("ALL");
  const [hSection, setHSection] = useState("ALL");
  const [hSubject, setHSubject] = useState("ALL");
  const [hLectureStatus, setHLectureStatus] = useState("ALL");
  const [hDiaryStatus, setHDiaryStatus] = useState("ALL");
  const [hPage, setHPage] = useState(1);
  const [hPageSize, setHPageSize] = useState(10);

  // Drawer / Modal / Toast
  const [activeLecture, setActiveLecture] = useState(null);
  const [readOnlyEntry, setReadOnlyEntry] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const unsubs = [
      subscribeWorkDiaryStore(() => setTick((v) => v + 1)),
      subscribeTimetableStore(() => setTick((v) => v + 1)),
      subscribeSubstitutionStore(() => setTick((v) => v + 1)),
      subscribeLessonPlanStore(() => setTick((v) => v + 1)),
      subscribeAttendanceStore(() => setTick((v) => v + 1)),
    ];
    return () => unsubs.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    if (activeYear?.id) setSelectedYearId(activeYear.id);
  }, [activeYear?.id]);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: selectedYearId || activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, selectedYearId, activeYear?.id]
  );

  const dayData = useMemo(
    () =>
      loadedParams.teacherId && loadedParams.date
        ? getTeacherLecturesForDate({ scope, teacherId: loadedParams.teacherId, dateIso: loadedParams.date })
        : { isHoliday: false, holidayReason: "", lectures: [] },
    [scope, loadedParams, tick]
  );

  const summary = useMemo(() => {
    const list = dayData.lectures || [];
    return {
      scheduled: list.length,
      completed: list.filter((l) => l.diaryEntry?.diaryStatus === "Submitted" && l.diaryEntry?.lectureStatus === "Conducted").length,
      pending: list.filter((l) => !l.diaryEntry || l.diaryEntry.diaryStatus !== "Submitted").length,
      notConducted: list.filter((l) => l.diaryEntry?.diaryStatus === "Submitted" && l.diaryEntry?.lectureStatus === "Not Conducted").length,
    };
  }, [dayData.lectures]);

  const historyList = useMemo(
    () =>
      getDiaryHistory(scope, {
        fromDate: hFrom,
        toDate: hTo,
        teacherId: hTeacher,
        className: hClass,
        sectionName: hSection,
        subjectId: hSubject,
        lectureStatus: hLectureStatus,
        diaryStatus: hDiaryStatus,
      }),
    [scope, hFrom, hTo, hTeacher, hClass, hSection, hSubject, hLectureStatus, hDiaryStatus, tick]
  );

  const pagedHistory = useMemo(
    () => historyList.slice((hPage - 1) * hPageSize, hPage * hPageSize),
    [historyList, hPage, hPageSize]
  );

  const teacherOptions = useMemo(
    () => allTeachers.map((t) => ({ value: t.id, label: `${t.name} (${t.empId || t.id})` })),
    [allTeachers]
  );

  const openEntryDrawer = (lec) => {
    setFormError("");
    setActiveLecture(lec);
    const existing = lec.diaryEntry;
    const planned = lec.plannedLesson;
    const syl = getPublishedSyllabusForLessonPlanning(scope, lec.className, lec.sectionName, lec.subjectId);
    setForm({
      id: existing?.id || "",
      schoolId: scope.schoolId,
      branchId: scope.branchId,
      academicYearId: scope.academicYearId,
      date: lec.date,
      className: lec.className,
      sectionName: lec.sectionName,
      subjectId: lec.subjectId,
      teacherId: lec.teacherId,
      originalTeacherId: lec.originalTeacherId,
      periodId: lec.periodId,
      periodLabel: lec.periodLabel,
      startTime: lec.startTime,
      endTime: lec.endTime,
      isSubstitution: lec.isSubstitution,
      lessonId: existing?.lessonId || planned?.id || "",
      syllabusId: existing?.syllabusId || syl?.id || "",
      unitId: existing?.unitId || planned?.unitId || "",
      topicId: existing?.topicId || planned?.topicId || "",
      plannedTopic: planned?.title || planned?.topicName || "No Lesson Planned",
      lectureStatus: existing?.lectureStatus || "Conducted",
      actualUnit: existing?.actualUnit || planned?.unitName || "",
      actualTopic: existing?.actualTopic || planned?.title || planned?.topicName || "",
      subtopicCovered: existing?.subtopicCovered || planned?.subtopic || "",
      teachingMethod: existing?.teachingMethod || planned?.teachingMethod || "Classroom Teaching",
      activities: existing?.activities || planned?.activities || "",
      resources: existing?.resources || planned?.resources || "",
      homework: existing?.homework || planned?.homework || "",
      remarks: existing?.remarks || "",
      topicCompletion: existing?.topicCompletion || "In Progress",
      remainingNotes: existing?.remainingNotes || "",
      notConductedReason: existing?.notConductedReason || "",
    });
  };

  const handleSaveEntry = (submit = false) => {
    setFormError("");
    try {
      saveDiaryEntry({
        entry: form,
        submit,
        createdBy: user?.name || user?.username || "School Admin",
      });
      setActiveLecture(null);
      setToast({
        type: "success",
        message: submit
          ? "Diary entry submitted. Linked Lesson & Syllabus progress updated."
          : "Diary entry saved as draft.",
      });
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleGoToAttendance = (lec) => {
    const params = new URLSearchParams({
      date: lec.date,
      class: lec.className,
      section: lec.sectionName,
      subject: lec.subjectId,
      period: lec.periodId,
    });
    navigate(`/workspace/attendance/period-wise?${params.toString()}`);
  };

  const handleExportExcel = () => {
    if (!historyList.length) return;
    const rowsData = historyList.map((e) => ({
      Date: e.date,
      Period: `${e.periodLabel} (${e.startTime}-${e.endTime})`,
      Teacher: getTeacherById(e.teacherId)?.name || "—",
      Type: e.isSubstitution ? "Substitution" : "Regular",
      "Class & Section": `${e.className}-${e.sectionName}`,
      Subject: getSubjectById(e.subjectId)?.name || e.subjectId,
      "Planned Topic": e.plannedTopic || "No Lesson Planned",
      "Actual Topic": e.actualTopic || "—",
      "Lecture Status": e.lectureStatus,
      "Topic Completion": e.topicCompletion,
      "Diary Status": e.diaryStatus,
      Remarks: e.remarks || "",
    }));
    const ws = XLSX.utils.json_to_sheet(rowsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Work Diary History");
    XLSX.writeFile(wb, `Teacher_Work_Diary_${selectedDate}.xlsx`);
    setToast({ type: "success", message: `Exported ${rowsData.length} diary record(s).` });
  };

  const handlePrintHistory = (records = historyList, isPdf = false) => {
    const rowsHtml = records
      .map(
        (e) => `<tr>
          <td>${escapeHtml(e.date)}</td>
          <td>${escapeHtml(e.periodLabel)}</td>
          <td>${escapeHtml(getTeacherById(e.teacherId)?.name || "—")}${e.isSubstitution ? " (Sub)" : ""}</td>
          <td>${escapeHtml(e.className)}-${escapeHtml(e.sectionName)}</td>
          <td>${escapeHtml(getSubjectById(e.subjectId)?.name || e.subjectId)}</td>
          <td>${escapeHtml(e.actualTopic || "—")}</td>
          <td>${escapeHtml(e.lectureStatus)}</td>
          <td>${escapeHtml(e.topicCompletion)}</td>
        </tr>`
      )
      .join("");
    const html = `<!doctype html><html><head><title>Teacher Work Diary</title>
      <style>body{font-family:Arial,sans-serif;margin:20px;color:#0f172a}th,td{border:1px solid #cbd5e1;padding:6px 8px;font-size:12px}table{width:100%;border-collapse:collapse;margin-top:12px}</style>
      </head><body>
      <h2 style="margin:0;color:#17365D">${escapeHtml(activeSchool?.name || "PowerStudent School")} — Teacher Work Diary</h2>
      <div style="font-size:12px;color:#475569;margin-top:4px">${escapeHtml(activeBranch?.name || "Main Campus")} · ${records.length} record(s)</div>
      <table><thead><tr style="background:#e2e8f0"><th>Date</th><th>Period</th><th>Teacher</th><th>Class</th><th>Subject</th><th>Actual Topic</th><th>Lecture</th><th>Completion</th></tr></thead><tbody>${rowsHtml || `<tr><td colspan="8" style="text-align:center">No records</td></tr>`}</tbody></table>
      </body></html>`;
    const win = window.open("", "_blank", "width=1050,height=780");
    if (!win) {
      setToast({ type: "error", message: "Please allow pop-ups to print or download PDF." });
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    if (isPdf) setToast({ type: "success", message: "Save as PDF in the print dialog." });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Teacher Work Diary
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Record daily actual teaching progress. Submitted entries automatically sync with Lesson Planning and Syllabus Planning.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!historyList.length} onClick={() => handlePrintHistory(historyList, false)}>
            <Printer size={14} /> Print
          </Button>
          <Button variant="secondary" disabled={!historyList.length} onClick={() => handlePrintHistory(historyList, true)}>
            <Download size={14} /> PDF
          </Button>
          <Button variant="primary" disabled={!historyList.length} onClick={handleExportExcel}>
            <FileSpreadsheet size={14} /> Export Excel
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        {[
          { label: "Scheduled Lectures", value: summary.scheduled, color: "#2563EB", bg: "#EFF6FF", icon: BookOpen },
          { label: "Completed Lectures", value: summary.completed, color: "#15803D", bg: "#DCFCE7", icon: CheckCircle2 },
          { label: "Pending Entries", value: summary.pending, color: "#B45309", bg: "#FEF3C7", icon: AlertCircle },
          { label: "Lectures Not Conducted", value: summary.notConducted, color: "#B91C1C", bg: "#FEE2E2", icon: XCircle },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setTab("daily")}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 16px",
                borderRadius: 12,
                background: "#fff",
                border: "1px solid var(--border)",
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
          { id: "daily", label: "Daily Work Diary" },
          { id: "history", label: `Diary History (${historyList.length})` },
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

      {/* TAB 1: DAILY WORK DIARY */}
      {tab === "daily" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "end" }}>
            <div>
              <label style={labelStyle}>Academic Year</label>
              <Select value={selectedYearId} onChange={(e) => setSelectedYearId(e.target.value)}>
                {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Branch</label>
              <Input value={activeBranch?.name || "Main Campus"} readOnly disabled />
            </div>
            <div>
              <label style={labelStyle}>Date</label>
              <div style={{ display: "flex", gap: 4 }}>
                <button type="button" title="Previous Day" onClick={() => { const nd = addDays(selectedDate, -1); setSelectedDate(nd); setLoadedParams((p) => ({ ...p, date: nd })); }} style={iconBtnStyle}><ChevronLeft size={14} /></button>
                <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
                <button type="button" title="Next Day" onClick={() => { const nd = addDays(selectedDate, 1); setSelectedDate(nd); setLoadedParams((p) => ({ ...p, date: nd })); }} style={iconBtnStyle}><ChevronRight size={14} /></button>
              </div>
            </div>
            <div>
              <label style={labelStyle}>Teacher</label>
              <SearchableSelect options={teacherOptions} value={selectedTeacherId} onChange={setSelectedTeacherId} placeholder="Select teacher..." />
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <Button variant="secondary" onClick={() => { const t = todayIso(); setSelectedDate(t); setLoadedParams({ date: t, teacherId: selectedTeacherId }); }}>Today</Button>
              <Button variant="primary" onClick={() => setLoadedParams({ date: selectedDate, teacherId: selectedTeacherId })} style={{ flex: 1 }}>Load Diary</Button>
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            {dayData.isHoliday ? (
              <div style={{ padding: 36, textAlign: "center", color: "#991B1B" }}>
                <Calendar size={28} style={{ marginBottom: 8, opacity: 0.8 }} />
                <div style={{ fontWeight: 700, fontSize: 15 }}>Holiday — {dayData.holidayReason}</div>
                <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 4 }}>Work diary entries are disabled on applicable calendar holidays.</div>
              </div>
            ) : dayData.lectures.length === 0 ? (
              <div style={{ padding: 36, textAlign: "center", color: "var(--muted)" }}>
                <Clock size={28} style={{ marginBottom: 8, opacity: 0.5 }} />
                <div style={{ fontWeight: 600, color: "var(--heading)" }}>No scheduled lectures for {getTeacherById(loadedParams.teacherId)?.name || "selected teacher"}</div>
                <div style={{ fontSize: 12.5, marginTop: 4 }}>Check published Teacher Timetable or Substitution Management for {loadedParams.date}.</div>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                      <th style={{ padding: "11px 12px" }}>Period</th>
                      <th style={{ padding: "11px 12px" }}>Timing</th>
                      <th style={{ padding: "11px 12px" }}>Class & Section</th>
                      <th style={{ padding: "11px 12px" }}>Subject</th>
                      <th style={{ padding: "11px 12px" }}>Planned Topic</th>
                      <th style={{ padding: "11px 12px" }}>Attendance</th>
                      <th style={{ padding: "11px 12px" }}>Diary Status</th>
                      <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dayData.lectures.map((lec) => {
                      const entry = lec.diaryEntry;
                      const badge = entry ? lectureBadgeStyle(entry.lectureStatus) : lectureBadgeStyle("Pending");
                      return (
                        <tr key={lec.key} style={{ borderBottom: "1px solid var(--border)", background: lec.isCurrent ? "#EFF6FF" : "#fff" }}>
                          <td style={{ padding: "10px 12px", fontWeight: 700, color: "#17365D" }}>
                            {lec.periodLabel}
                            {lec.isSubstitution && <span style={{ marginLeft: 6, fontSize: 10.5, padding: "2px 6px", borderRadius: 99, background: "#FEF3C7", color: "#B45309", fontWeight: 700 }}>SUB</span>}
                            {lec.isCurrent && <span style={{ marginLeft: 6, fontSize: 10.5, padding: "2px 6px", borderRadius: 99, background: "#2563EB", color: "#fff", fontWeight: 700 }}>NOW</span>}
                          </td>
                          <td style={{ padding: "10px 12px", fontSize: 12 }}>{lec.startTime}–{lec.endTime}</td>
                          <td style={{ padding: "10px 12px", fontWeight: 600 }}>{lec.className} - {lec.sectionName}</td>
                          <td style={{ padding: "10px 12px" }}>{getSubjectById(lec.subjectId)?.name || lec.subjectId}</td>
                          <td style={{ padding: "10px 12px" }}>
                            {lec.plannedLesson ? (
                              <div>
                                <div style={{ fontWeight: 600 }}>{lec.plannedLesson.title || lec.plannedLesson.topicName}</div>
                                {lec.plannedLesson.unitName && <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{lec.plannedLesson.unitName}</div>}
                              </div>
                            ) : (
                              <span style={{ fontSize: 12, color: "var(--muted)", fontStyle: "italic" }}>No Lesson Planned</span>
                            )}
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            {lec.attendance.marked ? (
                              <span style={{ fontSize: 11.5, fontWeight: 600, color: "#15803D" }}>
                                Marked ({lec.attendance.present}/{lec.attendance.total})
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleGoToAttendance(lec)}
                                style={{ fontSize: 11.5, fontWeight: 600, color: "#2563EB", background: "#EFF6FF", border: "1px solid #BFDBFE", padding: "3px 8px", borderRadius: 6, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                              >
                                Mark Attendance <ExternalLink size={11} />
                              </button>
                            )}
                          </td>
                          <td style={{ padding: "10px 12px" }}>
                            <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
                              {entry ? `${entry.diaryStatus} · ${entry.lectureStatus}` : "Pending Entry"}
                            </span>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 6 }}>
                              {entry ? (
                                <>
                                  <Button variant="secondary" onClick={() => setReadOnlyEntry(entry)}><Eye size={13} /> View</Button>
                                  <Button variant="secondary" onClick={() => openEntryDrawer(lec)}><Pencil size={13} /> Edit</Button>
                                </>
                              ) : (
                                <Button variant="primary" onClick={() => openEntryDrawer(lec)}><Plus size={13} /> Add Entry</Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DIARY HISTORY */}
      {tab === "history" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, alignItems: "end" }}>
            <div><label style={labelStyle}>From Date</label><Input type="date" value={hFrom} onChange={(e) => setHFrom(e.target.value)} /></div>
            <div><label style={labelStyle}>To Date</label><Input type="date" value={hTo} onChange={(e) => setHTo(e.target.value)} /></div>
            <div>
              <label style={labelStyle}>Teacher</label>
              <Select value={hTeacher} onChange={(e) => setHTeacher(e.target.value)}>
                <option value="ALL">All Teachers</option>
                {allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Class</label>
              <Select value={hClass} onChange={(e) => { setHClass(e.target.value); setHSection("ALL"); }}>
                <option value="ALL">All Classes</option>
                {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Section</label>
              <Select value={hSection} onChange={(e) => setHSection(e.target.value)} disabled={hClass === "ALL"}>
                <option value="ALL">All Sections</option>
                {(classList.find((c) => c.name === hClass)?.sections || []).map((s) => <option key={s.name} value={s.name}>Section {s.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Subject</label>
              <Select value={hSubject} onChange={(e) => setHSubject(e.target.value)}>
                <option value="ALL">All Subjects</option>
                {allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Lecture Status</label>
              <Select value={hLectureStatus} onChange={(e) => setHLectureStatus(e.target.value)}>
                <option value="ALL">All</option>
                {LECTURE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>
            <div>
              <label style={labelStyle}>Diary Status</label>
              <Select value={hDiaryStatus} onChange={(e) => setHDiaryStatus(e.target.value)}>
                <option value="ALL">All</option>
                <option value="Draft">Draft</option>
                <option value="Submitted">Submitted</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={() => { setHFrom(""); setHTo(""); setHTeacher("ALL"); setHClass("ALL"); setHSection("ALL"); setHSubject("ALL"); setHLectureStatus("ALL"); setHDiaryStatus("ALL"); }}>
              <RotateCcw size={13} /> Reset Filters
            </Button>
          </div>

          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                    <th style={{ padding: "11px 12px" }}>Date</th>
                    <th style={{ padding: "11px 12px" }}>Period</th>
                    <th style={{ padding: "11px 12px" }}>Teacher</th>
                    <th style={{ padding: "11px 12px" }}>Class</th>
                    <th style={{ padding: "11px 12px" }}>Subject</th>
                    <th style={{ padding: "11px 12px" }}>Actual Topic</th>
                    <th style={{ padding: "11px 12px" }}>Lecture</th>
                    <th style={{ padding: "11px 12px" }}>Completion</th>
                    <th style={{ padding: "11px 12px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedHistory.length === 0 ? (
                    <tr><td colSpan={9} style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>No diary entries found for selected filters.</td></tr>
                  ) : (
                    pagedHistory.map((e) => {
                      const b = lectureBadgeStyle(e.lectureStatus);
                      return (
                        <tr key={e.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 12px", fontWeight: 600 }}>{e.date}</td>
                          <td style={{ padding: "10px 12px" }}>{e.periodLabel}</td>
                          <td style={{ padding: "10px 12px" }}>{getTeacherById(e.teacherId)?.name || "—"}{e.isSubstitution ? " (Sub)" : ""}</td>
                          <td style={{ padding: "10px 12px" }}>{e.className}-{e.sectionName}</td>
                          <td style={{ padding: "10px 12px" }}>{getSubjectById(e.subjectId)?.name || e.subjectId}</td>
                          <td style={{ padding: "10px 12px" }}>{e.actualTopic || "—"}</td>
                          <td style={{ padding: "10px 12px" }}>
                            <span style={{ fontSize: 11.5, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: b.bg, color: b.color, border: `1px solid ${b.border}` }}>{e.lectureStatus}</span>
                          </td>
                          <td style={{ padding: "10px 12px" }}>{e.topicCompletion}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 4 }}>
                              <button type="button" title="View" onClick={() => setReadOnlyEntry(e)} style={iconBtnStyle}><Eye size={14} /></button>
                              <button type="button" title="Print" onClick={() => handlePrintHistory([e], false)} style={iconBtnStyle}><Printer size={14} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {historyList.length > 0 && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                <Pagination page={hPage} pageSize={hPageSize} total={historyList.length} onPageChange={setHPage} onPageSizeChange={setHPageSize} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Right-side Drawer: Add / Edit Diary Entry */}
      <SideDrawer
        open={Boolean(activeLecture)}
        onClose={() => setActiveLecture(null)}
        title={activeLecture ? `Diary Entry — ${activeLecture.className}-${activeLecture.sectionName} (${activeLecture.periodLabel})` : "Diary Entry"}
      >
        {activeLecture && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {formError && (
              <div style={{ padding: "8px 10px", borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 12.5 }}>{formError}</div>
            )}

            {/* Section A: Lecture Info */}
            <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 10, padding: 10, fontSize: 12.5, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              <div><strong>Date:</strong> {activeLecture.date}</div>
              <div><strong>Timing:</strong> {activeLecture.startTime}–{activeLecture.endTime}</div>
              <div><strong>Subject:</strong> {getSubjectById(activeLecture.subjectId)?.name || activeLecture.subjectId}</div>
              <div><strong>Type:</strong> {activeLecture.isSubstitution ? "Substitution" : "Regular"}</div>
              <div><strong>Teacher:</strong> {getTeacherById(activeLecture.teacherId)?.name || "—"}</div>
              {activeLecture.isSubstitution && (
                <div><strong>Original:</strong> {getTeacherById(activeLecture.originalTeacherId)?.name || "—"}</div>
              )}
            </div>

            {/* Attendance Strip */}
            <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 10, padding: 10, fontSize: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              {activeLecture.attendance.marked ? (
                <span>
                  <strong>Attendance Marked:</strong> Total {activeLecture.attendance.total} · P {activeLecture.attendance.present} · A {activeLecture.attendance.absent} · L {activeLecture.attendance.onLeave} · Late {activeLecture.attendance.late}
                </span>
              ) : (
                <>
                  <span><strong>Attendance Pending</strong> for this lecture.</span>
                  <Button variant="secondary" onClick={() => handleGoToAttendance(activeLecture)}>Mark Attendance</Button>
                </>
              )}
            </div>

            {/* Section B: Planned Lesson */}
            <div style={{ fontSize: 12.5, color: "#334155", borderLeft: "3px solid #2563EB", paddingLeft: 10 }}>
              <strong>Planned Topic:</strong> {form.plannedTopic || "No Lesson Planned"}
            </div>

            {/* Section C: Actual Teaching Details */}
            <div>
              <label style={labelStyle}>Lecture Status *</label>
              <Select value={form.lectureStatus || "Conducted"} onChange={(e) => setForm((p) => ({ ...p, lectureStatus: e.target.value }))}>
                {LECTURE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
            </div>

            {form.lectureStatus === "Not Conducted" ? (
              <div>
                <label style={labelStyle}>Reason for Not Conducting *</label>
                <Select value={form.notConductedReason || ""} onChange={(e) => setForm((p) => ({ ...p, notConductedReason: e.target.value }))}>
                  <option value="">Select reason...</option>
                  {NOT_CONDUCTED_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </Select>
              </div>
            ) : (
              <>
                <div><label style={labelStyle}>Actual Unit / Chapter</label><Input value={form.actualUnit || ""} onChange={(e) => setForm((p) => ({ ...p, actualUnit: e.target.value }))} /></div>
                <div><label style={labelStyle}>Actual Topic Covered *</label><Input value={form.actualTopic || ""} onChange={(e) => setForm((p) => ({ ...p, actualTopic: e.target.value }))} /></div>
                <div><label style={labelStyle}>Subtopic Covered</label><Input value={form.subtopicCovered || ""} onChange={(e) => setForm((p) => ({ ...p, subtopicCovered: e.target.value }))} /></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <div>
                    <label style={labelStyle}>Teaching Method</label>
                    <Select value={form.teachingMethod || "Classroom Teaching"} onChange={(e) => setForm((p) => ({ ...p, teachingMethod: e.target.value }))}>
                      {TEACHING_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </Select>
                  </div>
                  <div>
                    <label style={labelStyle}>Topic Completion</label>
                    <Select value={form.topicCompletion || "In Progress"} onChange={(e) => setForm((p) => ({ ...p, topicCompletion: e.target.value }))}>
                      {TOPIC_COMPLETION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </div>
                </div>
                {form.lectureStatus === "Partially Conducted" && (
                  <div><label style={labelStyle}>Remaining Topic / Carry-forward Notes</label><Textarea rows={2} value={form.remainingNotes || ""} onChange={(e) => setForm((p) => ({ ...p, remainingNotes: e.target.value }))} placeholder="Unfinished work to carry forward..." /></div>
                )}
                <div><label style={labelStyle}>Classroom Activities</label><Input value={form.activities || ""} onChange={(e) => setForm((p) => ({ ...p, activities: e.target.value }))} /></div>
                <div><label style={labelStyle}>Teaching Resources Used</label><Input value={form.resources || ""} onChange={(e) => setForm((p) => ({ ...p, resources: e.target.value }))} /></div>
                <div><label style={labelStyle}>Homework Given (Optional)</label><Textarea rows={2} value={form.homework || ""} onChange={(e) => setForm((p) => ({ ...p, homework: e.target.value }))} /></div>
              </>
            )}

            <div><label style={labelStyle}>Teacher Remarks (Optional)</label><Textarea rows={2} value={form.remarks || ""} onChange={(e) => setForm((p) => ({ ...p, remarks: e.target.value }))} /></div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              <div>
                {form.id && String(form.homework || "").trim() && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      const p = new URLSearchParams({
                        fromDiary: form.id,
                        class: form.className,
                        section: form.sectionName,
                        subject: form.subjectId,
                        topic: form.actualTopic || form.plannedTopic || "",
                        homework: form.homework || "",
                      });
                      navigate(`/workspace/academics/assignments?${p.toString()}`);
                    }}
                  >
                    Create Assignment
                  </Button>
                )}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="secondary" onClick={() => setActiveLecture(null)}>Cancel</Button>
                <Button variant="secondary" onClick={() => handleSaveEntry(false)}><Save size={14} /> Save Draft</Button>
                <Button variant="primary" onClick={() => handleSaveEntry(true)}><Send size={14} /> Submit Entry</Button>
              </div>
            </div>
          </div>
        )}
      </SideDrawer>

      {/* Read-only View Modal */}
      {readOnlyEntry && (
        <div style={modalOverlayStyle} onClick={() => setReadOnlyEntry(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, color: "#17365D" }}>Work Diary Entry</h3>
              <button type="button" onClick={() => setReadOnlyEntry(null)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 13 }}>
              <div><strong>Date:</strong> {readOnlyEntry.date}</div>
              <div><strong>Period:</strong> {readOnlyEntry.periodLabel}</div>
              <div><strong>Class:</strong> {readOnlyEntry.className}-{readOnlyEntry.sectionName}</div>
              <div><strong>Subject:</strong> {getSubjectById(readOnlyEntry.subjectId)?.name}</div>
              <div><strong>Teacher:</strong> {getTeacherById(readOnlyEntry.teacherId)?.name}</div>
              <div><strong>Diary Status:</strong> {readOnlyEntry.diaryStatus}</div>
              <div><strong>Lecture Status:</strong> {readOnlyEntry.lectureStatus}</div>
              <div><strong>Topic Completion:</strong> {readOnlyEntry.topicCompletion}</div>
              <div style={{ gridColumn: "1 / -1" }}><strong>Actual Topic:</strong> {readOnlyEntry.actualTopic || "—"}</div>
              {readOnlyEntry.notConductedReason && <div style={{ gridColumn: "1 / -1" }}><strong>Reason:</strong> {readOnlyEntry.notConductedReason}</div>}
              {readOnlyEntry.homework && <div style={{ gridColumn: "1 / -1" }}><strong>Homework:</strong> {readOnlyEntry.homework}</div>}
              {readOnlyEntry.remarks && <div style={{ gridColumn: "1 / -1" }}><strong>Remarks:</strong> {readOnlyEntry.remarks}</div>}
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const iconBtnStyle = { width: 32, height: 32, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
