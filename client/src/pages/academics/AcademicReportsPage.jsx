import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeftRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Columns3,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  NotebookPen,
  Play,
  Printer,
  RotateCcw,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getAllTeachers, getTeacherById } from "../../data/teacherStore.js";
import { getAllocations } from "../../data/subjectTeacherAllocationStore.js";
import { getClassTimetable, getPeriodSettings, getTeacherTimetable } from "../../data/timetableStore.js";
import { getSubstitutions } from "../../data/substitutionStore.js";
import { getAcademicPlans } from "../../data/academicPlanningStore.js";
import { computeSyllabusMetrics, getSyllabusPlans } from "../../data/syllabusPlanningStore.js";
import { getAllLessons } from "../../data/lessonPlanningStore.js";
import { getConductedPeriodStats, getDiaryHistory, todayIso } from "../../data/teacherWorkDiaryStore.js";
import {
  deriveAssignmentStatus,
  getAssignmentStats,
  getAssignments,
  getSubmissionsForAssignment,
  resolveAssignedStudentIds,
} from "../../data/assignmentStore.js";
import {
  getAttemptsForQuiz,
  getQuizStats,
  getQuizzes,
} from "../../data/quizStore.js";
import { getEnrolledStudents } from "../../data/studentDirectoryStore.js";

const REPORT_CARDS = [
  { id: "timetable", label: "Timetable Report", icon: CalendarDays, desc: "Published & pending class schedules" },
  { id: "workload", label: "Teacher Workload", icon: Users, desc: "Allocated, scheduled & conducted load" },
  { id: "substitution", label: "Substitution Report", icon: ArrowLeftRight, desc: "Daily coverage & cancelled records" },
  { id: "planning", label: "Academic Planning Report", icon: Layers, desc: "Planned vs conducted periods" },
  { id: "syllabus", label: "Syllabus Completion", icon: BookOpen, desc: "Actual unit & topic progress" },
  { id: "diary", label: "Lesson Plan & Work Diary", icon: NotebookPen, desc: "Daily lectures & diary compliance" },
  { id: "assignment", label: "Assignment Report", icon: ClipboardCheck, desc: "Submission rates & marks" },
  { id: "quiz", label: "Quiz Performance", icon: CheckCircle2, desc: "Scores, averages & pass rates" },
];

export default function AcademicReportsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
}) {
  const navigate = useNavigate();
  const [reportId, setReportId] = useState("timetable");
  const [subView, setSubView] = useState("summary"); // summary | student (for assignment & quiz)
  const [generated, setGenerated] = useState(false);

  // Filters
  const [filterYear, setFilterYear] = useState(activeYear?.id || "ay-2026-27");
  const [filterClass, setFilterClass] = useState("ALL");
  const [filterSection, setFilterSection] = useState("ALL");
  const [filterSubject, setFilterSubject] = useState("ALL");
  const [filterTeacher, setFilterTeacher] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");

  // Column picker & pagination
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const [hiddenCols, setHiddenCols] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailModal, setDetailModal] = useState(null);
  const [toast, setToast] = useState(null);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const allSubjects = useMemo(() => getAllSubjects(), []);
  const allTeachers = useMemo(() => getAllTeachers(), []);
  const students = useMemo(() => getEnrolledStudents(), []);
  const yearOptions = useMemo(
    () => (Array.isArray(academicYears) && academicYears.length ? academicYears : activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }]),
    [academicYears, activeYear]
  );
  const selectedYearName = yearOptions.find((y) => y.id === filterYear)?.name || activeYear?.name || "2026-2027";
  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: filterYear || activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, filterYear, activeYear?.id]
  );

  const switchReport = (nextId) => {
    setReportId(nextId);
    setSubView("summary");
    setGenerated(false);
    setHiddenCols([]);
    setColMenuOpen(false);
    setFilterStatus("ALL");
    setPage(1);
  };

  // Build report payload (computed only when generated === true)
  const reportData = useMemo(() => {
    if (!generated) return { cards: [], columns: [], rows: [], chart: null };
    const q = search.trim().toLowerCase();

    if (reportId === "timetable") {
      const cfg = getPeriodSettings(scope);
      const lectureCount = (cfg.periods || []).filter((p) => p.type === "Lecture").length;
      const workingDays = (cfg.workingDays || []).length || 6;
      const availablePerSec = lectureCount * workingDays;
      const rows = [];
      let publishedCount = 0;
      let unassignedTotal = 0;

      classList.forEach((c) => {
        if (filterClass !== "ALL" && c.name !== filterClass) return;
        (c.sections || []).forEach((s) => {
          if (filterSection !== "ALL" && s.name !== filterSection) return;
          const tt = getClassTimetable(c.name, s.name, scope);
          const assigned = tt?.entries?.length || 0;
          const unassigned = Math.max(0, availablePerSec - assigned);
          const status = tt ? "Published" : "Pending";
          if (filterStatus !== "ALL" && status !== filterStatus) return;
          if (tt) publishedCount += 1;
          unassignedTotal += unassigned;
          rows.push({
            key: `${c.name}-${s.name}`,
            className: c.name,
            section: s.name,
            workingDays,
            available: availablePerSec,
            assigned,
            unassigned,
            status,
            effectiveDate: tt?.effectiveFrom || "—",
          });
        });
      });

      return {
        cards: [
          { label: "Total Classes", value: rows.length, color: "#2563EB" },
          { label: "Published Timetables", value: publishedCount, color: "#15803D" },
          { label: "Pending Timetables", value: rows.length - publishedCount, color: "#B45309" },
          { label: "Unassigned Periods", value: unassignedTotal, color: "#B91C1C" },
        ],
        columns: [
          { key: "className", label: "Class" },
          { key: "section", label: "Section" },
          { key: "workingDays", label: "Working Days" },
          { key: "available", label: "Available Periods" },
          { key: "assigned", label: "Assigned Periods" },
          { key: "unassigned", label: "Unassigned Periods" },
          { key: "status", label: "Status" },
          { key: "effectiveDate", label: "Effective Date" },
        ],
        rows: rows.filter((r) => !q || `${r.className} ${r.section}`.toLowerCase().includes(q)),
        chart: null,
      };
    }

    if (reportId === "workload") {
      const allocs = getAllocations(scope);
      const diary = getDiaryHistory(scope, { fromDate, toDate });
      const subs = getSubstitutions(scope, { fromDate, toDate });
      const rows = allTeachers
        .filter((t) => filterTeacher === "ALL" || t.id === filterTeacher)
        .map((t) => {
          const myAllocs = allocs.filter((a) => a.teacherId === t.id);
          const tt = getTeacherTimetable(t.id, scope);
          const scheduled = Array.isArray(tt) ? tt.length : tt?.entries?.length || 0;
          const myDiary = diary.filter((d) => d.teacherId === t.id && d.diaryStatus === "Submitted");
          const conducted = myDiary.filter((d) => d.lectureStatus === "Conducted" || d.lectureStatus === "Partially Conducted").length;
          const subPeriods = subs.filter((s) => s.substituteTeacherId === t.id && s.status !== "Cancelled").length;
          const weeklyAlloc = myAllocs.reduce((s, a) => s + (Number(a.periodsPerWeek) || 0), 0);
          return {
            key: t.id,
            name: t.name,
            empId: t.empId || t.id,
            subjects: Array.from(new Set(myAllocs.map((a) => getSubjectById(a.subjectId)?.name).filter(Boolean))).join(", ") || "—",
            classes: Array.from(new Set(myAllocs.map((a) => `${a.className}-${a.sectionName}`))).join(", ") || "—",
            weeklyAlloc,
            scheduled,
            conducted,
            subPeriods,
            pendingDiary: Math.max(0, conducted === 0 ? scheduled : 0),
          };
        })
        .filter((r) => !q || `${r.name} ${r.empId} ${r.subjects}`.toLowerCase().includes(q));

      return {
        cards: [
          { label: "Total Teachers", value: rows.length, color: "#2563EB" },
          { label: "Scheduled Periods", value: rows.reduce((s, r) => s + r.scheduled, 0), color: "#0369A1" },
          { label: "Conducted Periods", value: rows.reduce((s, r) => s + r.conducted, 0), color: "#15803D" },
          { label: "Substitution Periods", value: rows.reduce((s, r) => s + r.subPeriods, 0), color: "#7C3AED" },
        ],
        columns: [
          { key: "name", label: "Teacher Name" },
          { key: "empId", label: "Employee ID" },
          { key: "subjects", label: "Subjects" },
          { key: "classes", label: "Classes" },
          { key: "weeklyAlloc", label: "Weekly Allocated" },
          { key: "scheduled", label: "Scheduled" },
          { key: "conducted", label: "Conducted" },
          { key: "subPeriods", label: "Substitution" },
        ],
        rows,
        chart: rows.length > 0 ? {
          title: "Teacher-wise Workload Comparison",
          data: rows.map((r) => ({ name: r.name.split(" ")[0], Scheduled: r.scheduled, Conducted: r.conducted, Substitution: r.subPeriods })),
          bars: [
            { dataKey: "Scheduled", fill: "#2563EB" },
            { dataKey: "Conducted", fill: "#16A34A" },
            { dataKey: "Substitution", fill: "#F59E0B" },
          ],
        } : null,
      };
    }

    if (reportId === "substitution") {
      const subs = getSubstitutions(scope, { fromDate, toDate, status: filterStatus });
      const rows = subs
        .filter((s) => filterClass === "ALL" || s.className === filterClass)
        .filter((s) => filterSection === "ALL" || s.sectionName === filterSection)
        .filter((s) => filterTeacher === "ALL" || s.originalTeacherId === filterTeacher || s.substituteTeacherId === filterTeacher)
        .map((s) => ({
          key: s.id,
          date: s.date,
          period: s.periodLabel || s.periodId,
          classSec: `${s.className}-${s.sectionName}`,
          subject: getSubjectById(s.subjectId)?.name || s.subjectId,
          origTeacher: getTeacherById(s.originalTeacherId)?.name || "—",
          subTeacher: getTeacherById(s.substituteTeacherId)?.name || "Pending",
          reason: s.reason || "—",
          status: s.status || "Assigned",
        }))
        .filter((r) => !q || `${r.origTeacher} ${r.subTeacher} ${r.classSec} ${r.subject}`.toLowerCase().includes(q));

      return {
        cards: [
          { label: "Absent Teachers", value: new Set(subs.map((s) => s.originalTeacherId)).size, color: "#B91C1C" },
          { label: "Affected Periods", value: rows.length, color: "#2563EB" },
          { label: "Assigned Substitutions", value: rows.filter((r) => r.status === "Assigned").length, color: "#15803D" },
          { label: "Pending / Cancelled", value: rows.filter((r) => r.status !== "Assigned").length, color: "#B45309" },
        ],
        columns: [
          { key: "date", label: "Date" },
          { key: "period", label: "Period" },
          { key: "classSec", label: "Class & Section" },
          { key: "subject", label: "Subject" },
          { key: "origTeacher", label: "Original Teacher" },
          { key: "subTeacher", label: "Substitute Teacher" },
          { key: "reason", label: "Reason" },
          { key: "status", label: "Status" },
        ],
        rows,
        chart: null,
      };
    }

    if (reportId === "planning") {
      const plans = getAcademicPlans(scope, { className: filterClass, subjectId: filterSubject, teacherId: filterTeacher, status: filterStatus });
      const statsMap = getConductedPeriodStats(scope);
      const rows = plans
        .filter((p) => filterSection === "ALL" || p.sectionName === filterSection)
        .map((p) => {
          const st = statsMap[`${p.className}::${p.sectionName}::${p.subjectId}`] || { conducted: 0, partial: 0 };
          const conducted = st.conducted + st.partial;
          const pct = p.totalPlanned > 0 ? Math.min(100, Math.round((conducted / p.totalPlanned) * 100)) : 0;
          return {
            key: p.id,
            className: p.className,
            section: p.sectionName,
            subject: getSubjectById(p.subjectId)?.name || p.subjectId,
            teacher: getTeacherById(p.teacherId)?.name || "—",
            available: p.availablePeriods || 0,
            planned: p.totalPlanned || 0,
            conducted,
            remaining: Math.max(0, (p.totalPlanned || 0) - conducted),
            progress: `${pct}%`,
            status: p.status,
          };
        })
        .filter((r) => !q || `${r.className} ${r.subject} ${r.teacher}`.toLowerCase().includes(q));

      return {
        cards: [
          { label: "Total Academic Plans", value: rows.length, color: "#2563EB" },
          { label: "Published Plans", value: rows.filter((r) => r.status === "Published").length, color: "#15803D" },
          { label: "Planned Periods", value: rows.reduce((s, r) => s + r.planned, 0), color: "#0369A1" },
          { label: "Conducted Periods", value: rows.reduce((s, r) => s + r.conducted, 0), color: "#7C3AED" },
        ],
        columns: [
          { key: "className", label: "Class" },
          { key: "section", label: "Section" },
          { key: "subject", label: "Subject" },
          { key: "teacher", label: "Teacher" },
          { key: "available", label: "Available" },
          { key: "planned", label: "Planned" },
          { key: "conducted", label: "Conducted" },
          { key: "remaining", label: "Remaining" },
          { key: "progress", label: "Progress" },
          { key: "status", label: "Status" },
        ],
        rows,
        chart: rows.length > 0 ? {
          title: "Planned vs Conducted Periods",
          data: rows.map((r) => ({ name: `${r.className}-${r.section} ${r.subject.slice(0, 5)}`, Planned: r.planned, Conducted: r.conducted })),
          bars: [
            { dataKey: "Planned", fill: "#2563EB" },
            { dataKey: "Conducted", fill: "#16A34A" },
          ],
        } : null,
      };
    }

    if (reportId === "syllabus") {
      const syls = getSyllabusPlans(scope, { className: filterClass, sectionName: filterSection, subjectId: filterSubject, teacherId: filterTeacher, status: filterStatus });
      let totTopics = 0; let compTopics = 0; let inProg = 0;
      const rows = syls.map((s) => {
        const m = computeSyllabusMetrics(s);
        totTopics += m.totalTopics; compTopics += m.completedTopics; inProg += m.inProgressTopics;
        return {
          key: s.id,
          className: s.className,
          section: s.sectionName,
          subject: getSubjectById(s.subjectId)?.name || s.subjectId,
          teacher: getTeacherById(s.teacherId)?.name || "—",
          totalUnits: m.totalUnits,
          totalTopics: m.totalTopics,
          completed: m.completedTopics,
          pending: m.totalTopics - m.completedTopics,
          pct: m.completionPercent,
          completion: `${m.completionPercent}%`,
          _raw: s,
        };
      });

      return {
        cards: [
          { label: "Total Topics", value: totTopics, color: "#2563EB" },
          { label: "Completed Topics", value: compTopics, color: "#15803D" },
          { label: "In Progress", value: inProg, color: "#0369A1" },
          { label: "Pending Topics", value: Math.max(0, totTopics - compTopics), color: "#B45309" },
        ],
        columns: [
          { key: "className", label: "Class" },
          { key: "section", label: "Section" },
          { key: "subject", label: "Subject" },
          { key: "teacher", label: "Teacher" },
          { key: "totalUnits", label: "Units" },
          { key: "totalTopics", label: "Topics" },
          { key: "completed", label: "Completed" },
          { key: "pending", label: "Pending" },
          { key: "completion", label: "Completion %" },
        ],
        rows,
        hasDetailAction: true,
        chart: rows.length > 0 ? {
          title: "Subject-wise Syllabus Completion (%)",
          data: rows.map((r) => ({ name: r.subject, Completion: r.pct })),
          bars: [{ dataKey: "Completion", fill: "#2563EB" }],
        } : null,
      };
    }

    if (reportId === "diary") {
      const diary = getDiaryHistory(scope, { fromDate, toDate, teacherId: filterTeacher, className: filterClass, sectionName: filterSection, subjectId: filterSubject });
      const lessons = getAllLessons(scope).filter((l) => l.scheduledDate && l.scheduledDate <= todayIso());
      const rows = diary
        .filter((d) => filterStatus === "ALL" || d.lectureStatus === filterStatus || d.diaryStatus === filterStatus)
        .map((d) => ({
          key: d.id,
          date: d.date,
          teacher: getTeacherById(d.teacherId)?.name || "—",
          classSec: `${d.className}-${d.sectionName}`,
          subject: getSubjectById(d.subjectId)?.name || d.subjectId,
          period: d.periodLabel,
          planned: d.plannedTopic || "No Lesson Planned",
          actual: d.actualTopic || "—",
          lectureStatus: d.lectureStatus,
          diaryStatus: d.diaryStatus,
        }));

      return {
        cards: [
          { label: "Scheduled (Past/Today)", value: lessons.length, color: "#2563EB" },
          { label: "Conducted Lectures", value: rows.filter((r) => r.lectureStatus === "Conducted").length, color: "#15803D" },
          { label: "Partially Conducted", value: rows.filter((r) => r.lectureStatus === "Partially Conducted").length, color: "#B45309" },
          { label: "Draft Diary Entries", value: rows.filter((r) => r.diaryStatus === "Draft").length, color: "#7C3AED" },
        ],
        columns: [
          { key: "date", label: "Date" },
          { key: "teacher", label: "Teacher" },
          { key: "classSec", label: "Class & Section" },
          { key: "subject", label: "Subject" },
          { key: "period", label: "Period" },
          { key: "planned", label: "Planned Topic" },
          { key: "actual", label: "Actual Topic" },
          { key: "lectureStatus", label: "Lecture Status" },
          { key: "diaryStatus", label: "Diary Status" },
        ],
        rows,
        chart: null,
      };
    }

    if (reportId === "assignment") {
      const asgs = getAssignments(scope, { className: filterClass, sectionName: filterSection, subjectId: filterSubject, teacherId: filterTeacher, fromDate, toDate, search });
      if (subView === "student") {
        const rows = [];
        asgs.forEach((a) => {
          const assigned = resolveAssignedStudentIds(a);
          const subMap = new Map(getSubmissionsForAssignment(a.id).map((s) => [s.studentId, s]));
          assigned.forEach((sid) => {
            const stu = students.find((s) => s.id === sid);
            const sub = subMap.get(sid);
            rows.push({
              key: `${a.id}-${sid}`,
              admNo: stu?.admissionNo || "—",
              rollNo: stu?.rollNo || "—",
              student: stu?.fullName || sid,
              classSec: stu ? `${stu.className}-${stu.section}` : a.className,
              title: a.title,
              subDate: sub?.submittedAt ? sub.submittedAt.slice(0, 10) : "—",
              subStatus: sub?.status || "Not Submitted",
              maxMarks: a.isGraded ? a.maxMarks : "—",
              obtained: sub?.marksAwarded ?? "—",
              evalStatus: sub?.evaluationStatus || "—",
            });
          });
        });
        return {
          cards: [
            { label: "Total Assignments", value: asgs.length, color: "#2563EB" },
            { label: "Expected Submissions", value: rows.length, color: "#0369A1" },
            { label: "Received Submissions", value: rows.filter((r) => r.subStatus !== "Not Submitted").length, color: "#15803D" },
            { label: "Pending Evaluation", value: rows.filter((r) => r.evalStatus === "Pending Evaluation").length, color: "#B45309" },
          ],
          columns: [
            { key: "admNo", label: "Adm No." },
            { key: "rollNo", label: "Roll" },
            { key: "student", label: "Student" },
            { key: "classSec", label: "Class" },
            { key: "title", label: "Assignment" },
            { key: "subDate", label: "Submitted On" },
            { key: "subStatus", label: "Submission" },
            { key: "maxMarks", label: "Max" },
            { key: "obtained", label: "Marks" },
            { key: "evalStatus", label: "Evaluation" },
          ],
          rows,
          chart: null,
        };
      }

      const rows = asgs.map((a) => {
        const st = getAssignmentStats(a.id);
        return {
          key: a.id,
          title: a.title,
          classSec: `${a.className} ${a.sectionNames?.length ? `(${a.sectionNames.join(",")})` : "(All)"}`,
          subject: getSubjectById(a.subjectId)?.name || a.subjectId,
          teacher: getTeacherById(a.teacherId)?.name || "—",
          dueDate: (a.dueAt || "").slice(0, 10) || "—",
          assigned: st.assigned,
          submitted: st.submitted,
          pending: st.pending,
          evaluated: st.evaluated,
          pct: st.percent,
          rate: `${st.percent}%`,
          status: deriveAssignmentStatus(a),
        };
      });
      return {
        cards: [
          { label: "Total Assignments", value: rows.length, color: "#2563EB" },
          { label: "Expected Submissions", value: rows.reduce((s, r) => s + r.assigned, 0), color: "#0369A1" },
          { label: "Received Submissions", value: rows.reduce((s, r) => s + r.submitted, 0), color: "#15803D" },
          { label: "Pending Evaluation", value: rows.reduce((s, r) => s + (r.submitted - r.evaluated), 0), color: "#B45309" },
        ],
        columns: [
          { key: "title", label: "Assignment Title" },
          { key: "classSec", label: "Class & Section" },
          { key: "subject", label: "Subject" },
          { key: "teacher", label: "Teacher" },
          { key: "dueDate", label: "Due Date" },
          { key: "assigned", label: "Assigned" },
          { key: "submitted", label: "Submitted" },
          { key: "pending", label: "Pending" },
          { key: "evaluated", label: "Evaluated" },
          { key: "rate", label: "Submission %" },
        ],
        rows,
        chart: rows.length > 0 ? {
          title: "Assignment Submission Rate (%)",
          data: rows.map((r) => ({ name: r.title.slice(0, 14), Rate: r.pct })),
          bars: [{ dataKey: "Rate", fill: "#2563EB" }],
        } : null,
      };
    }

    // QUIZ PERFORMANCE
    const qzs = getQuizzes(scope, { className: filterClass, sectionName: filterSection, subjectId: filterSubject, teacherId: filterTeacher, fromDate, toDate, search });
    if (subView === "student") {
      const rows = [];
      qzs.forEach((qz) => {
        getAttemptsForQuiz(qz.id).filter((a) => a.status !== "In Progress").forEach((att) => {
          const stu = students.find((s) => s.id === att.studentId);
          rows.push({
            key: att.id,
            admNo: stu?.admissionNo || "—",
            rollNo: stu?.rollNo || "—",
            student: stu?.fullName || att.studentId,
            title: qz.title,
            attempt: att.attemptNumber,
            maxMarks: qz.totalMarks,
            obtained: att.result?.obtainedMarks ?? "—",
            pct: att.result ? `${att.result.percentage}%` : "—",
            result: att.result?.passed == null ? "—" : att.result.passed ? "Pass" : "Fail",
            evalStatus: att.evaluationStatus,
          });
        });
      });
      return {
        cards: [
          { label: "Total Quizzes", value: qzs.length, color: "#2563EB" },
          { label: "Student Attempts", value: rows.length, color: "#0369A1" },
          { label: "Evaluated", value: rows.filter((r) => r.evalStatus === "Evaluated" || r.evalStatus === "Result Released").length, color: "#15803D" },
          { label: "Pending Evaluation", value: rows.filter((r) => r.evalStatus === "Pending Evaluation").length, color: "#B45309" },
        ],
        columns: [
          { key: "admNo", label: "Adm No." },
          { key: "rollNo", label: "Roll" },
          { key: "student", label: "Student" },
          { key: "title", label: "Quiz" },
          { key: "attempt", label: "Attempt" },
          { key: "maxMarks", label: "Max" },
          { key: "obtained", label: "Obtained" },
          { key: "pct", label: "%" },
          { key: "result", label: "Result" },
          { key: "evalStatus", label: "Evaluation" },
        ],
        rows,
        chart: null,
      };
    }

    const qRows = qzs.map((qz) => {
      const st = getQuizStats(qz.id);
      const completed = getAttemptsForQuiz(qz.id).filter((a) => a.status !== "In Progress" && !a.result?.needsManual && a.result);
      const scores = completed.map((a) => a.result.obtainedMarks);
      const avg = scores.length ? Number((scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(1)) : 0;
      return {
        key: qz.id,
        title: qz.title,
        classSec: `${qz.className} ${qz.sectionNames?.length ? `(${qz.sectionNames.join(",")})` : "(All)"}`,
        subject: getSubjectById(qz.subjectId)?.name || qz.subjectId,
        teacher: getTeacherById(qz.teacherId)?.name || "—",
        totalMarks: qz.totalMarks,
        assigned: st.assigned,
        attempted: st.attempted,
        notAttempted: st.notAttempted,
        avg,
        highest: scores.length ? Math.max(...scores) : 0,
        lowest: scores.length ? Math.min(...scores) : 0,
      };
    });
    const avgOverall = qRows.length ? (qRows.reduce((s, r) => s + r.avg, 0) / qRows.length).toFixed(1) : "0";
    return {
      cards: [
        { label: "Total Quizzes", value: qRows.length, color: "#2563EB" },
        { label: "Student Participation", value: qRows.reduce((s, r) => s + r.attempted, 0), color: "#0369A1" },
        { label: "Average Score", value: avgOverall, color: "#15803D" },
        { label: "Pending Evaluation", value: qzs.reduce((s, q) => s + getQuizStats(q.id).pendingEval, 0), color: "#B45309" },
      ],
      columns: [
        { key: "title", label: "Quiz Title" },
        { key: "classSec", label: "Class & Section" },
        { key: "subject", label: "Subject" },
        { key: "teacher", label: "Teacher" },
        { key: "totalMarks", label: "Max Marks" },
        { key: "assigned", label: "Assigned" },
        { key: "attempted", label: "Attempted" },
        { key: "notAttempted", label: "Not Attempted" },
        { key: "avg", label: "Average" },
        { key: "highest", label: "Highest" },
        { key: "lowest", label: "Lowest" },
      ],
      rows: qRows,
      chart: qRows.length > 0 ? {
        title: "Quiz Average Score Comparison",
        data: qRows.map((r) => ({ name: r.title.slice(0, 14), Average: r.avg, Highest: r.highest })),
        bars: [
          { dataKey: "Average", fill: "#2563EB" },
          { dataKey: "Highest", fill: "#16A34A" },
        ],
      } : null,
    };
  }, [generated, reportId, subView, scope, classList, allTeachers, students, filterClass, filterSection, filterSubject, filterTeacher, filterStatus, fromDate, toDate, search]);

  const visibleCols = useMemo(
    () => reportData.columns.filter((c) => !hiddenCols.includes(c.key)),
    [reportData.columns, hiddenCols]
  );

  const pagedRows = useMemo(
    () => reportData.rows.slice((page - 1) * pageSize, page * pageSize),
    [reportData.rows, page, pageSize]
  );

  const handleExportExcel = () => {
    if (!reportData.rows.length || !visibleCols.length) return;
    const title = REPORT_CARDS.find((r) => r.id === reportId)?.label || "Academic Report";
    const metaRows = [
      [activeSchool?.name || "PowerStudent School", activeBranch?.name || "Main Campus", `AY: ${selectedYearName}`],
      [title, fromDate || toDate ? `Range: ${fromDate || "Start"} to ${toDate || "End"}` : ""],
      [],
      visibleCols.map((c) => c.label),
      ...reportData.rows.map((r) => visibleCols.map((c) => r[c.key] ?? "")),
    ];
    const ws = XLSX.utils.aoa_to_sheet(metaRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `${title.replace(/\s+/g, "_")}_${selectedYearName}.xlsx`);
    setToast({ type: "success", message: `Exported ${reportData.rows.length} row(s) to Excel.` });
  };

  return (
    <div className="ar-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      <style>{`
        .ar-page .ar-cards-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 1024px) {
          .ar-page .ar-cards-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .ar-page .ar-cards-grid {
            grid-template-columns: 1fr;
          }
        }
        .ar-page .ar-report-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 12px;
          height: 100%;
          min-width: 0;
          cursor: pointer;
          text-align: left;
          transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
        }
        .ar-page .ar-report-card:hover {
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
        }
        .ar-page .ar-report-card-title {
          font-size: 13.5px;
          font-weight: 700;
          line-height: 1.3;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .ar-page .ar-report-card-desc {
          font-size: 11.5px;
          line-height: 1.35;
          color: var(--muted);
          margin-top: 2px;
        }
        .ar-page .ar-filters-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: flex-end;
        }
        .ar-page .ar-filter-field {
          flex: 1 1 155px;
          min-width: 145px;
          max-width: 240px;
        }
        .ar-page .ar-filter-field input,
        .ar-page .ar-filter-field select {
          height: 38px;
          box-sizing: border-box;
        }
        .ar-page .ar-filter-actions {
          display: flex;
          gap: 8px;
          align-items: center;
          margin-left: auto;
          flex-shrink: 0;
        }
        .ar-page .ar-filter-actions button {
          height: 38px;
          white-space: nowrap;
        }
        @media (max-width: 768px) {
          .ar-page .ar-filter-field {
            max-width: none;
            flex: 1 1 100%;
          }
          .ar-page .ar-filter-actions {
            margin-left: 0;
            width: 100%;
            justify-content: flex-end;
          }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Academic Reports</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Live interconnected reports across Timetable, Workload, Substitutions, Planning, Syllabus, Diary, Assignments &amp; Quizzes.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!reportData.rows.length} onClick={() => window.print()}><Printer size={14} /> Print</Button>
          <Button variant="secondary" disabled={!reportData.rows.length} onClick={() => window.print()}><Download size={14} /> Download PDF</Button>
          <Button variant="primary" disabled={!reportData.rows.length} onClick={handleExportExcel}>
            <FileSpreadsheet size={14} /> Export Excel ({reportData.rows.length})
          </Button>
        </div>
      </div>

      {/* 8 Report Selection Cards — 4 × 2 Grid */}
      <div className="ar-cards-grid">
        {REPORT_CARDS.map((card) => {
          const Icon = card.icon;
          const active = reportId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              className="ar-report-card"
              onClick={() => switchReport(card.id)}
              style={{
                background: active ? "#EFF6FF" : "#fff",
                border: active ? "1.5px solid #2563EB" : "1px solid var(--border)",
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: 10, background: active ? "#2563EB" : "#F1F5F9", color: active ? "#fff" : "#334155", display: "grid", placeItems: "center", flexShrink: 0 }}>
                <Icon size={18} />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="ar-report-card-title" style={{ color: active ? "#1D4ED8" : "var(--heading)" }}>{card.label}</div>
                <div className="ar-report-card-desc">{card.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Subview switcher for Assignment & Quiz */}
      {(reportId === "assignment" || reportId === "quiz") && (
        <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
          {[["summary", reportId === "assignment" ? "Assignment-wise" : "Quiz-wise"], ["student", "Student-wise"]].map(([id, lbl]) => (
            <button key={id} type="button" onClick={() => { setSubView(id); setHiddenCols([]); setPage(1); }} style={{ padding: "8px 16px", fontSize: 13, fontWeight: subView === id ? 700 : 500, color: subView === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: subView === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{lbl}</button>
          ))}
        </div>
      )}

      {/* Common Filters */}
      <div className="ar-filters-wrap" style={cardStyle}>
        <div className="ar-filter-field"><label style={labelStyle}>Academic Year</label><Select value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>{yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</Select></div>
        {["timetable", "planning", "syllabus", "diary", "substitution", "assignment", "quiz"].includes(reportId) && (
          <div className="ar-filter-field"><label style={labelStyle}>Class</label><Select value={filterClass} onChange={(e) => { setFilterClass(e.target.value); setFilterSection("ALL"); }}><option value="ALL">All Classes</option>{classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</Select></div>
        )}
        {["timetable", "planning", "syllabus", "diary", "substitution", "assignment", "quiz"].includes(reportId) && (
          <div className="ar-filter-field"><label style={labelStyle}>Section</label><Select value={filterSection} onChange={(e) => setFilterSection(e.target.value)} disabled={filterClass === "ALL"}><option value="ALL">All Sections</option>{(classList.find((c) => c.name === filterClass)?.sections || []).map((s) => <option key={s.name} value={s.name}>Section {s.name}</option>)}</Select></div>
        )}
        {["planning", "syllabus", "diary", "assignment", "quiz"].includes(reportId) && (
          <div className="ar-filter-field"><label style={labelStyle}>Subject</label><Select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}><option value="ALL">All Subjects</option>{allSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
        )}
        {["workload", "substitution", "planning", "syllabus", "diary", "assignment", "quiz"].includes(reportId) && (
          <div className="ar-filter-field"><label style={labelStyle}>Teacher</label><Select value={filterTeacher} onChange={(e) => setFilterTeacher(e.target.value)}><option value="ALL">All Teachers</option>{allTeachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
        )}
        {["workload", "substitution", "diary", "assignment", "quiz"].includes(reportId) && (
          <>
            <div className="ar-filter-field"><label style={labelStyle}>From Date</label><Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} /></div>
            <div className="ar-filter-field"><label style={labelStyle}>To Date</label><Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} /></div>
          </>
        )}
        <div className="ar-filter-field"><label style={labelStyle}>Search</label><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter records..." /></div>
        <div className="ar-filter-actions">
          <Button variant="secondary" onClick={() => { setFilterClass("ALL"); setFilterSection("ALL"); setFilterSubject("ALL"); setFilterTeacher("ALL"); setFilterStatus("ALL"); setFromDate(""); setToDate(""); setSearch(""); setGenerated(false); }}><RotateCcw size={13} /> Reset</Button>
          <Button variant="primary" onClick={() => { setGenerated(true); setPage(1); }}><Play size={13} /> Generate Report</Button>
        </div>
      </div>

      {/* Empty prompt before clicking Generate Report */}
      {!generated ? (
        <div
          style={{
            ...cardStyle,
            padding: "48px 24px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: 8,
            color: "var(--muted)",
          }}
        >
          <div style={{ width: 52, height: 52, borderRadius: 12, background: "#F1F5F9", color: "#64748B", display: "grid", placeItems: "center", marginBottom: 4 }}>
            <FileText size={26} />
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>Select filters and click Generate Report</div>
          <div style={{ fontSize: 13, maxWidth: 420 }}>Records are calculated live from the connected PowerStudent modules.</div>
        </div>
      ) : (
        <>
          {/* Dynamic Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            {reportData.cards.map((c) => (
              <div key={c.label} style={{ ...cardStyle, padding: "14px 16px" }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{c.label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color: c.color, marginTop: 4 }}>{c.value}</div>
              </div>
            ))}
          </div>

          {/* Chart */}
          {reportData.chart && reportData.chart.data.length > 0 && (
            <div style={cardStyle}>
              <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D" }}>{reportData.chart.title}</h3>
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={reportData.chart.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11.5 }} />
                    <YAxis tick={{ fontSize: 11.5 }} />
                    <Tooltip />
                    {reportData.chart.bars.map((b) => <Bar key={b.dataKey} dataKey={b.dataKey} fill={b.fill} radius={[4, 4, 0, 0]} />)}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Table + Column Picker */}
          <div style={{ ...cardStyle, padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative" }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{reportData.rows.length} matching record(s)</span>
              <div style={{ position: "relative" }}>
                <Button variant="secondary" onClick={() => setColMenuOpen((v) => !v)}><Columns3 size={14} /> Columns</Button>
                {colMenuOpen && (
                  <div style={{ position: "absolute", right: 0, top: "105%", zIndex: 30, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 10, minWidth: 200, boxShadow: "0 10px 30px rgba(15,23,42,0.14)" }}>
                    <div style={{ display: "flex", gap: 6, marginBottom: 8, fontSize: 11.5 }}>
                      <button type="button" onClick={() => setHiddenCols([])} style={{ background: "none", border: "none", color: "#2563EB", cursor: "pointer", fontWeight: 600 }}>Select All</button>
                      <button type="button" onClick={() => setHiddenCols(reportData.columns.map((c) => c.key))} style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer" }}>Clear</button>
                    </div>
                    {reportData.columns.map((c) => {
                      const checked = !hiddenCols.includes(c.key);
                      return (
                        <label key={c.key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, padding: "3px 0", cursor: "pointer" }}>
                          <input type="checkbox" checked={checked} onChange={() => setHiddenCols((prev) => checked ? [...prev, c.key] : prev.filter((k) => k !== c.key))} />
                          {c.label}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", fontSize: 12, color: "var(--muted)" }}>
                    {visibleCols.map((c) => <th key={c.key} style={{ padding: "10px 12px" }}>{c.label}</th>)}
                    {reportData.hasDetailAction && <th style={{ padding: "10px 12px", textAlign: "right" }}>Details</th>}
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.length === 0 ? (
                    <tr><td colSpan={visibleCols.length + (reportData.hasDetailAction ? 1 : 0)} style={{ padding: 28, textAlign: "center", color: "var(--muted)" }}>No records match the selected filters.</td></tr>
                  ) : pagedRows.map((row) => (
                    <tr key={row.key} style={{ borderBottom: "1px solid var(--border)" }}>
                      {visibleCols.map((c) => <td key={c.key} style={{ padding: "10px 12px" }}>{row[c.key] ?? "—"}</td>)}
                      {reportData.hasDetailAction && (
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>
                          <Button variant="secondary" onClick={() => setDetailModal(row._raw)}>View Details</Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {reportData.rows.length > 0 && (
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)" }}>
                <Pagination page={page} pageSize={pageSize} total={reportData.rows.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
              </div>
            )}
          </div>
        </>
      )}

      {/* Syllabus Detail Drill-down Modal */}
      {detailModal && (
        <div style={modalOverlayStyle} onClick={() => setDetailModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>{detailModal.className}-{detailModal.sectionName} · {getSubjectById(detailModal.subjectId)?.name}</h3>
              <button type="button" onClick={() => setDetailModal(null)} style={{ width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", cursor: "pointer", display: "grid", placeItems: "center" }}><X size={16} /></button>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead><tr style={{ background: "#F1F5F9", textAlign: "left" }}><th style={{ padding: 8 }}>Unit</th><th style={{ padding: 8 }}>Topic</th><th style={{ padding: 8 }}>Planned</th><th style={{ padding: 8 }}>Status</th></tr></thead>
              <tbody>
                {(detailModal.units || []).flatMap((u) => (u.topics || []).map((t) => (
                  <tr key={t.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ padding: 8 }}>{u.unitName}</td>
                    <td style={{ padding: 8 }}>{t.name}</td>
                    <td style={{ padding: 8 }}>{t.requiredPeriods}</td>
                    <td style={{ padding: 8 }}>{t.status || "Not Started"}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
