import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity, AlarmClock, ArrowRight, Bell, BookOpen, CalendarClock, CalendarDays,
  CheckCircle2, ClipboardCheck, ClipboardList, Clock3, FileText, GraduationCap,
  Megaphone, NotebookPen, ShieldCheck, UserCheck, Users, WalletCards,
} from "lucide-react";
import { SearchableSelect } from "../../components/ui/SearchableSelect.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import {
  canMarkPeriodAttendance, getAccessibleAcademicPlans, getAccessibleAssignments,
  getAccessibleClassSections, getAccessiblePersonalHrData, getAccessibleStudents,
  getAccessibleSubjects, getApplicableCirculars, getApplicableNotices,
  getTeacherNotifications, getTeacherAccessContext, getAccessiblePeriodAttendance,
  getAccessibleSyllabusPlans, getAccessibleWorkDiaryEntries,
} from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import { getTeacherLecturesForDate } from "../../data/teacherWorkDiaryStore.js";
import { getTimetableByDate } from "../../data/timetableStore.js";
import { getCalendarEvents, getHolidayDetails } from "../../data/academicCalendarStore.js";
import { getSubmissionsForAssignment, resolveAssignedStudentIds, deriveAssignmentStatus } from "../../data/assignmentStore.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { MOCK_SCHOOL } from "../../data/mockDemoData.js";

const ACTIONS = [
  { label: "Mark Attendance", icon: ClipboardCheck, path: "period-wise-attendance", capability: "attendance" },
  { label: "Create Assignment", icon: FileText, path: "create-assignment" },
  { label: "Create Quiz", icon: ClipboardList, path: "create-quiz" },
  { label: "Add Study Material", icon: BookOpen, path: "add-content" },
  { label: "Update Work Diary", icon: NotebookPen, path: "teacher-work-diary" },
  { label: "Apply Leave", icon: CalendarDays, path: "apply-leave" },
];

const isoDate = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const formatDate = (date) => date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const formatTime = (value) => {
  if (!value) return "—";
  const [h, m] = value.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};
const greeting = (hour) => hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
const displayDate = (value) => value ? new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "No date";
const displayDateTime = (value) => value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Date unavailable";
const countLabel = (value, singular, plural = `${singular}s`) => `${value} ${value === 1 ? singular : plural}`;

function exactScopeEvent(event, context) {
  if (String(event.schoolId || "") !== context.schoolId || String(event.branchId || "") !== context.branchId || String(event.academicYearId || "") !== context.academicYearId) return false;
  const allowed = new Set(getAccessibleClassSections(context).map((item) => `${item.className}::${item.sectionName}`));
  if (event.classNames?.length && !event.classNames.some((name) => [...allowed].some((key) => key.split("::")[0] === name))) return false;
  if (event.sectionNames?.length && !getAccessibleClassSections(context).some((entry) => event.sectionNames.includes(entry.sectionName))) return false;
  if (event.sectionKeys?.length && !event.sectionKeys.some((key) => allowed.has(key))) return false;
  const audience = String(event.audience || event.audienceScope || "").toLowerCase();
  return !audience || audience.includes("teacher") || audience === "all staff" || audience === "all" || audience === "school community";
}

function Panel({ title, icon: Icon, action, children, className = "" }) {
  return <section className={`ps-card td-panel ${className}`}>
    <div className="td-panel-head"><div className="td-title"><span className="td-title-icon"><Icon size={17} /></span><h2>{title}</h2></div>{action}</div>
    {children}
  </section>;
}

function ProgressRow({ label, percent, detail, tone = "blue", unavailable = false }) {
  return <div className="td-progress-row">
    <div className="td-progress-copy"><span>{label}</span><strong>{unavailable ? "—" : `${percent}%`}</strong></div>
    <div className="td-progress-track" aria-label={`${label}: ${unavailable ? "unavailable" : `${percent}%`}`}><span className={`td-progress-fill td-${tone}`} style={{ width: unavailable ? "0%" : `${percent}%` }} /></div>
    <small>{detail}</small>
  </div>;
}

export default function TeacherDashboardPage({ teacher, accessContext = null }) {
  const navigate = useNavigate();
  const [classValue, setClassValue] = useState("");
  const [subjectValue, setSubjectValue] = useState("");
  const [feedTab, setFeedTab] = useState("notifications");
  const scope = useMemo(() => ({
    schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
    branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
    academicYearId: accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId,
  }), [accessContext?.schoolId, accessContext?.branchId, accessContext?.academicYearId, teacher?.schoolId, teacher?.branchId, teacher?.academicYearId]);
  const context = useMemo(() => accessContext || getTeacherAccessContext(teacher?.teacherId, scope), [accessContext, teacher?.teacherId, scope]);
  const now = new Date();
  const today = isoDate(now);
  const sections = context?.operationalAllowed ? getAccessibleClassSections(context) : [];
  const classes = [...new Set(sections.map((entry) => entry.className))];
  const selectedClass = classes.includes(classValue) ? classValue : (classes[0] || "");
  const sectionForClass = sections.find((entry) => entry.className === selectedClass)?.sectionName || "";
  const subjects = context?.operationalAllowed ? getAccessibleSubjects(context, { className: selectedClass, sectionName: sectionForClass }) : [];
  const selectedSubject = subjects.includes(subjectValue) ? subjectValue : (subjects[0] || "");

  const timetable = useMemo(() => {
    if (!context?.operationalAllowed) return { isHoliday: false, holidayReason: "", lectures: [] };
    const source = getTeacherLecturesForDate({ scope, teacherId: context.teacherId, dateIso: today });
    const effective = source.lectures.filter((lecture) => {
      if (lecture.isSubstitution) return context.substitutionDuties.some((duty) => duty.id === lecture.key || (duty.date === today && duty.className === lecture.className && duty.sectionName === lecture.sectionName && duty.periodId === lecture.periodId));
      const record = getTimetableByDate({ scope, className: lecture.className, sectionName: lecture.sectionName, dateIso: today });
      return Boolean(record?.entries?.some((entry) => entry.day === lecture.day && entry.periodId === lecture.periodId && entry.subjectId === lecture.subjectId && entry.teacherId === context.teacherId));
    });
    return { ...source, lectures: effective.sort((a, b) => a.startTime.localeCompare(b.startTime)) };
  }, [context, scope, today]);

  const accessibleStudents = context?.operationalAllowed ? getAccessibleStudents(context) : [];
  const assignments = context?.operationalAllowed ? getAccessibleAssignments(context) : [];
  const assignmentRows = assignments.map((assignment) => {
    const eligible = new Set(resolveAssignedStudentIds(assignment).map(String));
    const ownStudentIds = new Set(accessibleStudents.filter((student) => student.className === assignment.className && assignment.sectionNames?.includes(student.section)).map((student) => String(student.id)));
    const permitted = new Set([...eligible].filter((id) => ownStudentIds.has(id)));
    const submissions = getSubmissionsForAssignment(assignment.id).filter((submission) => permitted.has(String(submission.studentId)));
    const pending = submissions.filter((submission) => submission.evaluationStatus === "Pending Evaluation").length;
    return { assignment, submissions, pending, assigned: permitted.size, status: deriveAssignmentStatus(assignment) };
  }).sort((a, b) => String(b.assignment.updatedAt || b.assignment.createdAt || "").localeCompare(String(a.assignment.updatedAt || a.assignment.createdAt || "")));
  const pendingEvaluationCount = assignmentRows.reduce((total, row) => total + row.pending, 0);
  const scheduledCount = timetable.lectures.filter((lecture) => !lecture.cancelled && lecture.status !== "Cancelled").length;
  const pendingAttendanceCount = timetable.lectures.filter((lecture) => {
    if (lecture.cancelled || lecture.status === "Cancelled" || !canMarkPeriodAttendance(context, { date: today, className: lecture.className, sectionName: lecture.sectionName, subjectId: lecture.subjectId, periodId: lecture.periodId })) return false;
    return lecture.endTime <= `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` && !getAccessiblePeriodAttendance(context, { date: today, className: lecture.className, sectionName: lecture.sectionName, subjectId: lecture.subjectId, periodId: lecture.periodId });
  }).length;

  const plans = context?.operationalAllowed ? getAccessibleAcademicPlans(context).filter((plan) => (!selectedClass || plan.className === selectedClass) && (!selectedSubject || plan.subjectId === selectedSubject)) : [];
  const syllabusPlans = context?.operationalAllowed ? getAccessibleSyllabusPlans(context).filter((plan) => (!selectedClass || plan.className === selectedClass) && (!selectedSubject || plan.subjectId === selectedSubject)) : [];
  const diary = context?.operationalAllowed ? getAccessibleWorkDiaryEntries(context).filter((entry) => (!selectedClass || entry.className === selectedClass) && (!selectedSubject || entry.subjectId === selectedSubject)) : [];
  const topicCounts = syllabusPlans.flatMap((plan) => plan.units || []).flatMap((unit) => unit.topics || []).reduce((counts, topic) => ({ ...counts, total: counts.total + 1, completed: counts.completed + (topic.status === "Completed" ? 1 : 0) }), { total: 0, completed: 0 });
  const syllabusPercent = topicCounts.total ? Math.round((topicCounts.completed / topicCounts.total) * 100) : null;
  const planned = plans.reduce((sum, plan) => sum + (Number(plan.totalPlanned) || 0), 0);
  const conducted = diary.filter((entry) => entry.diaryStatus === "Submitted" && (entry.lectureStatus === "Conducted" || entry.lectureStatus === "Partially Conducted")).length;
  const plannedPercent = planned ? Math.min(100, Math.round((conducted / planned) * 100)) : null;
  const allSubmissions = assignmentRows.flatMap(({ submissions }) => submissions);
  const assignmentSlots = assignmentRows.reduce((sum, row) => sum + row.assigned, 0);
  const submissionRate = assignmentSlots ? Math.min(100, Math.round((allSubmissions.length / assignmentSlots) * 100)) : null;

  const hr = context?.scopeValid ? getAccessiblePersonalHrData(context) : { attendance: [], leaveBalances: [], leaveApplications: [] };
  const monthKey = `${today.slice(0, 7)}`;
  const monthAttendance = hr.attendance.filter((row) => String(row.date || "").startsWith(monthKey));
  const balance = hr.leaveBalances[0];
  const pendingLeaves = hr.leaveApplications.filter((row) => String(row.status || "").toLowerCase() === "pending").length;
  const approvedLeaves = hr.leaveApplications.filter((row) => String(row.status || "").toLowerCase() === "approved").length;

  const notifications = context?.operationalAllowed ? [
    ...getTeacherNotifications(context).map((record) => ({ ...record, feedKind: "notification" })),
    ...getApplicableCirculars(context).map((record) => ({ ...record, feedKind: "circular" })),
    ...getApplicableNotices(context).map((record) => ({ ...record, feedKind: "notice" })),
  ].sort((a, b) => String(b.createdAt || b.publishedAt || "").localeCompare(String(a.createdAt || a.publishedAt || ""))) : [];
  const events = context?.operationalAllowed ? getCalendarEvents(scope).filter((event) => exactScopeEvent(event, context) && event.endDate >= today).slice(0, 5) : [];
  const holiday = context?.operationalAllowed ? getHolidayDetails(today, scope) : { isHoliday: false, reason: "" };
  const recent = assignmentRows.slice(0, 5);

  if (!context?.operationalAllowed) return <div className="td-dashboard"><div className="td-error ps-card"><ShieldCheck size={22} /><div><h1>Teacher dashboard unavailable</h1><p>{context?.deniedReasons?.join(" ") || "A linked, active teacher profile is required to view scoped dashboard data."}</p></div></div><style>{styles}</style></div>;

  const summaryCards = [
    { label: "Today's Lectures", value: scheduledCount, icon: CalendarClock, bg: "#EFF6FF", color: "#1D4ED8" },
    { label: "Assigned Classes", value: sections.length, icon: GraduationCap, bg: "#ECFDF5", color: "#047857" },
    { label: "Pending Evaluations", value: pendingEvaluationCount, icon: ClipboardCheck, bg: "#FFF7ED", color: "#C2410C" },
    { label: "Pending Attendance", value: pendingAttendanceCount, icon: UserCheck, bg: "#F3E8FF", color: "#6D28D9" },
  ];

  return <div className="td-dashboard">
    <header className="td-greeting">
      <div className="td-greeting-copy">
        <h1>{greeting(now.getHours())}, {teacher?.displayName || context.displayName}</h1>
        <p>{context.designation || "Teacher"}{context.employee?.primarySubject ? ` · ${context.employee.primarySubject}` : ""} <span>·</span> {MOCK_SCHOOL.name || "Greenwood Public School"}</p>
      </div>
      <time className="td-date-chip"><CalendarDays size={15} /><span>{formatDate(now)}</span></time>
    </header>

    <div className="td-kpis">
      {summaryCards.map(({ label, value, icon: Icon, bg, color }) => (
        <div key={label} className="td-kpi-card">
          <div>
            <div className="td-kpi-label">{label}</div>
            <div className="td-kpi-value">{value}</div>
          </div>
          <div className="td-kpi-icon" style={{ background: bg, color }}>
            <Icon size={20} />
          </div>
        </div>
      ))}
    </div>

    <div className="td-columns">
      <div className="td-main-col">
        <Panel title="Today's Timetable" icon={CalendarDays} action={<button className="td-link" disabled title="My Timetable page is not available yet">View Full Timetable <ArrowRight size={14} /></button>}>
          {holiday.isHoliday ? <div className="td-empty"><span className="td-empty-icon"><CalendarDays size={18} /></span><strong>{holiday.reason || "School holiday"}</strong><p>No lectures scheduled today.</p></div> : timetable.lectures.length ? <div className="td-table-scroll"><table className="td-table"><thead><tr><th>Period</th><th>Time</th><th>Class & Section</th><th>Subject</th><th>Status</th><th>Attendance</th><th style={{ textAlign: "right" }}>Action</th></tr></thead><tbody>{timetable.lectures.map((lecture) => {
            const attendanceMarked = Boolean(lecture.attendance?.marked);
            const mins = now.getHours() * 60 + now.getMinutes();
            const start = lecture.startTime.split(":").map(Number); const end = lecture.endTime.split(":").map(Number);
            const isCurrent = mins >= start[0] * 60 + start[1] && mins <= end[0] * 60 + end[1];
            const isPast = mins > end[0] * 60 + end[1];
            const status = lecture.cancelled || lecture.status === "Cancelled" ? "Cancelled" : lecture.isSubstitution ? "Substitution" : isCurrent ? "Ongoing" : isPast ? "Completed" : "Upcoming";
            const tone = status === "Completed" ? "success" : status === "Ongoing" ? "blue" : status === "Substitution" ? "purple" : status === "Cancelled" ? "red" : "neutral";
            const attendanceText = attendanceMarked ? "Marked" : isPast || isCurrent ? "Pending" : "Not Yet Available";
            const canMark = !attendanceMarked && (isPast || isCurrent) && canMarkPeriodAttendance(context, { date: today, className: lecture.className, sectionName: lecture.sectionName, subjectId: lecture.subjectId, periodId: lecture.periodId });
            return <tr key={lecture.key} className={isCurrent ? "td-current-row" : ""}><td><strong>{lecture.periodLabel}</strong>{lecture.isSubstitution && <span className="td-sub-label">Substitution</span>}</td><td className="td-nowrap">{formatTime(lecture.startTime)} – {formatTime(lecture.endTime)}</td><td className="td-nowrap">{lecture.className} · {lecture.sectionName}</td><td>{getSubjectById(lecture.subjectId)?.name || lecture.subjectId}</td><td><StatusBadge tone={tone}>{status}</StatusBadge></td><td><span className={`td-attendance ${attendanceMarked ? "is-marked" : attendanceText === "Pending" ? "is-pending" : ""}`}>{attendanceMarked && <CheckCircle2 size={13} />}{attendanceText}</span></td><td style={{ textAlign: "right" }}><button type="button" className="td-icon-action" title={canMark ? "Mark period-wise attendance" : "Open period-wise attendance"} onClick={() => navigate(`/teacher-portal/period-wise-attendance?date=${encodeURIComponent(today)}&class=${encodeURIComponent(lecture.className)}&section=${encodeURIComponent(lecture.sectionName)}&subject=${encodeURIComponent(lecture.subjectId)}&period=${encodeURIComponent(lecture.periodId)}`)}><ArrowRight size={14} /></button></td></tr>;
          })}</tbody></table></div> : <div className="td-empty"><span className="td-empty-icon"><CalendarDays size={18} /></span><strong>No lectures scheduled today.</strong></div>}
        </Panel>

        <Panel title="Academic Progress" icon={Activity}>
          <div className="td-progress-filters"><label><span>Class</span><SearchableSelect ariaLabel="Academic progress class" options={classes.map((value) => ({ value, label: value }))} value={selectedClass} onChange={(value) => { setClassValue(value); setSubjectValue(""); }} placeholder="Select class" /></label><label><span>Subject</span><SearchableSelect ariaLabel="Academic progress subject" options={subjects.map((value) => ({ value, label: getSubjectById(value)?.name || value }))} value={selectedSubject} onChange={setSubjectValue} placeholder="Select subject" /></label></div>
          {plans.length || syllabusPlans.length || diary.length || assignments.length ? <div className="td-progress-grid">
            <ProgressRow label="Syllabus Completion" percent={syllabusPercent || 0} detail={syllabusPercent == null ? "No linked syllabus records" : `${topicCounts.completed} of ${topicCounts.total} topics completed`} unavailable={syllabusPercent == null} tone="blue" />
            <ProgressRow label="Planned vs Conducted Lectures" percent={plannedPercent || 0} detail={plannedPercent == null ? "No lecture plan records" : `${conducted} conducted · ${planned} planned`} unavailable={plannedPercent == null} tone="green" />
            <ProgressRow label="Assignment Submission" percent={submissionRate || 0} detail={submissionRate == null ? "No published assignments" : `${allSubmissions.length} of ${assignmentSlots} submissions`} unavailable={submissionRate == null} tone="purple" />
          </div> : <div className="td-empty td-empty-inline"><BookOpen size={17} /><span>No academic progress records available for this selection.</span></div>}
        </Panel>

        <Panel title="Recent Assignments" icon={ClipboardList} action={<button className="td-link" disabled title="Manage Assignments page is not available yet">View All <ArrowRight size={14} /></button>}>
          {recent.length ? <div className="td-table-scroll"><table className="td-table td-assignment-table"><thead><tr><th>Assignment Title</th><th>Class & Section</th><th>Subject</th><th>Due Date</th><th>Submissions</th><th>Status</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead><tbody>{recent.map(({ assignment, submissions, assigned, status }) => {
            const tone = status === "Overdue" ? "red" : status === "Closed" ? "success" : status === "Draft" ? "neutral" : "blue";
            return <tr key={assignment.id}><td><strong>{assignment.title}</strong></td><td className="td-nowrap">{assignment.className} · {(assignment.sectionNames || []).join(", ")}</td><td>{getSubjectById(assignment.subjectId)?.name || assignment.subjectId}</td><td className="td-nowrap">{displayDate(assignment.dueAt)}</td><td><span className="td-submission-count">{submissions.length} / {assigned}</span><span className="td-mini-track"><span style={{ width: `${assigned ? Math.min(100, submissions.length / assigned * 100) : 0}%` }} /></span></td><td><StatusBadge tone={tone}>{status}</StatusBadge></td><td style={{ textAlign: "right" }}><button className="td-icon-action" title="Manage Assignments page is not available yet" disabled><ArrowRight size={14} /></button></td></tr>;
          })}</tbody></table></div> : <div className="td-empty"><span className="td-empty-icon"><ClipboardList size={18} /></span><strong>No assignments to display.</strong></div>}
        </Panel>
      </div>

      <aside className="td-side-col">
        <Panel title="Quick Actions" icon={Activity}>
          <div className="td-actions-grid">{ACTIONS.map(({ label, icon: Icon, path, capability }) => {
            const isClassTeacher = (context.classTeacherResponsibilities || []).length > 0;
            const available = capability === "attendance" && isClassTeacher;
            const reason = available
              ? "Open Daily Attendance for your assigned class."
              : capability === "attendance"
                ? "You are not currently assigned as a Class Teacher."
                : "This page is not available yet.";
            return (
              <button
                key={path}
                type="button"
                className="td-action"
                disabled={!available}
                onClick={available ? () => navigate("/teacher-portal/daily-attendance") : undefined}
                title={reason}
                aria-label={`${label}. ${reason}`}
              >
                <span className={`td-action-icon td-action-${path}`}><Icon size={16} /></span>
                <span className="td-action-label">{label}</span>
              </button>
            );
          })}</div>
        </Panel>

        <Panel title="Pending Tasks" icon={AlarmClock}>
          <div className="td-task-list">
            {pendingAttendanceCount > 0 && <div className="td-task"><span className="td-task-icon td-task-orange"><ClipboardCheck size={15} /></span><span><strong>Attendance pending</strong><small>{countLabel(pendingAttendanceCount, "period")} to mark</small></span><StatusBadge tone="amber">Due</StatusBadge></div>}
            {pendingEvaluationCount > 0 && <div className="td-task"><span className="td-task-icon td-task-blue"><FileText size={15} /></span><span><strong>Assignments awaiting evaluation</strong><small>{countLabel(pendingEvaluationCount, "submission")} to review</small></span><StatusBadge tone="blue">Review</StatusBadge></div>}
            {context.substitutionDuties.filter((duty) => duty.date >= today).map((duty) => <div key={duty.id} className="td-task"><span className="td-task-icon td-task-purple"><Users size={15} /></span><span><strong>Substitution duty</strong><small>{duty.className} · {duty.sectionName} · {displayDate(duty.date)}</small></span><StatusBadge tone="purple">Scheduled</StatusBadge></div>)}
            {assignmentRows.filter(({ assignment, status }) => status !== "Closed" && assignment.dueAt && assignment.dueAt.slice(0, 10) >= today).slice(0, 2).map(({ assignment }) => <div key={`due-${assignment.id}`} className="td-task"><span className="td-task-icon td-task-orange"><Clock3 size={15} /></span><span><strong>{assignment.title}</strong><small>Due {displayDate(assignment.dueAt)}</small></span><StatusBadge tone="amber">Upcoming</StatusBadge></div>)}
            {!pendingAttendanceCount && !pendingEvaluationCount && !context.substitutionDuties.some((duty) => duty.date >= today) && !assignmentRows.some(({ assignment, status }) => status !== "Closed" && assignment.dueAt && assignment.dueAt.slice(0, 10) >= today) && <div className="td-empty td-empty-success"><span className="td-success-icon"><CheckCircle2 size={16} /></span><strong>You're all caught up.</strong></div>}
          </div>
        </Panel>

        <Panel title="My HR Summary" icon={WalletCards} action={<button className="td-link td-link-small" disabled title="My Profile page is not available yet">My HR <ArrowRight size={13} /></button>}>
          <div className="td-hr-grid">
            <div className="td-hr-tile"><span>Monthly Attendance</span><strong>{monthAttendance.length ? `${monthAttendance.filter((row) => ["present", "late", "half day"].includes(String(row.status || "").toLowerCase())).length} / ${monthAttendance.length}` : "Unavailable"}</strong></div>
            <div className="td-hr-tile"><span>Leave Balance</span><strong>{balance ? `${balance.available ?? balance.balance ?? "—"} days` : "Unavailable"}</strong></div>
            <div className="td-hr-tile"><span>Pending Leave Applications</span><strong>{hr.leaveApplications.length ? pendingLeaves : "Unavailable"}</strong></div>
            <div className="td-hr-tile"><span>Approved Leaves</span><strong>{hr.leaveApplications.length ? approvedLeaves : "Unavailable"}</strong></div>
          </div>
        </Panel>

        <Panel title="Notifications & Upcoming Events" icon={Bell}>
          <div className="td-feed-tabs" role="tablist" aria-label="Teacher dashboard feed"><button role="tab" aria-selected={feedTab === "notifications"} className={feedTab === "notifications" ? "active" : ""} onClick={() => setFeedTab("notifications")}>Notifications <span className="td-tab-count">{notifications.length}</span></button><button role="tab" aria-selected={feedTab === "events"} className={feedTab === "events" ? "active" : ""} onClick={() => setFeedTab("events")}>Upcoming Events <span className="td-tab-count">{events.length}</span></button></div>
          {feedTab === "notifications" ? notifications.length ? <div className="td-feed-list">{notifications.slice(0, 4).map((item) => <article key={`${item.feedKind}-${item.id}`} className="td-feed-item"><span className="td-feed-icon"><Megaphone size={15} /></span><div><strong>{item.title || item.subject || item.name || "School update"}</strong><p>{item.message || item.description || item.summary || "A school update is available."}</p><small>{displayDateTime(item.createdAt || item.publishedAt || item.date)}</small></div>{item.isRead === false && <i aria-label="Unread" className="td-unread-dot" />}</article>)}</div> : <div className="td-empty td-empty-compact"><Bell size={16} /><span>No notifications yet.</span></div> : events.length ? <div className="td-feed-list">{events.map((event) => <article key={event.id} className="td-feed-item"><span className="td-event-date"><strong>{new Date(`${event.startDate}T12:00:00`).getDate()}</strong><small>{new Date(`${event.startDate}T12:00:00`).toLocaleDateString("en-IN", { month: "short" })}</small></span><div><strong>{event.name}</strong><p>{event.eventType}{event.endDate !== event.startDate ? ` · ${displayDate(event.startDate)} – ${displayDate(event.endDate)}` : ""}</p></div></article>)}</div> : <div className="td-empty td-empty-compact"><CalendarDays size={16} /><span>No upcoming events.</span></div>}
        </Panel>
      </aside>
    </div>
    <style>{styles}</style>
  </div>;
}

const styles = `
.td-dashboard{display:flex;flex-direction:column;gap:16px;min-width:0;color:var(--text-primary);padding-bottom:20px}
.td-greeting{display:flex;align-items:center;justify-content:space-between;gap:16px}
.td-greeting-copy{min-width:0}
.td-greeting h1{margin:0;color:var(--heading);font-size:24px;font-weight:700;line-height:1.25;letter-spacing:-.02em}
.td-greeting p{margin:4px 0 0;color:var(--text-muted);font-size:13px;font-weight:400}
.td-greeting p span{color:#94A3B8;padding:0 3px}
.td-date-chip{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--border);border-radius:10px;background:#fff;color:#334155;font-size:12.5px;font-weight:500;white-space:nowrap;flex-shrink:0}
.td-date-chip svg{color:#1D4ED8}

.td-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.td-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease;min-width:0}
.td-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.td-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500;line-height:1.3}
.td-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2;letter-spacing:-.02em}
.td-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.td-columns{display:grid;grid-template-columns:minmax(0,1.86fr) minmax(310px,1fr);align-items:start;gap:16px}
.td-main-col,.td-side-col{display:flex;flex-direction:column;gap:16px;min-width:0}
.td-panel{background:#fff;border:1px solid var(--border);border-radius:12px;padding:16px 18px;box-shadow:none;min-width:0}
.td-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.td-title{display:flex;align-items:center;gap:9px;min-width:0}
.td-title h2{font-size:15px;line-height:1.3;margin:0;color:var(--heading);font-weight:700;letter-spacing:-.01em}
.td-title-icon{width:30px;height:30px;display:grid;place-items:center;border-radius:8px;background:#EFF6FF;color:#1D4ED8;flex:none}
.td-link{border:0;background:transparent;color:#1D4ED8;font-size:12.5px;font-weight:600;display:inline-flex;align-items:center;gap:4px;padding:4px 0;white-space:nowrap;cursor:pointer}
.td-link:hover:not(:disabled){color:#1E40AF}
.td-link:disabled{color:#64748B;cursor:not-allowed;opacity:.85}
.td-link-small{font-size:12px}

.td-table-scroll{overflow-x:auto;margin:0 -2px}
.td-table{width:100%;border-collapse:collapse;min-width:680px;font-size:12.5px}
.td-table th{text-align:left;padding:10px 10px;border-bottom:1px solid var(--border);background:#F8FAFC;color:#475569;font-size:11.5px;font-weight:600;white-space:nowrap}
.td-table th:first-child{border-radius:8px 0 0 0}
.td-table th:last-child{border-radius:0 8px 0 0}
.td-table td{padding:11px 10px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.td-table tbody tr:last-child td{border-bottom:0}
.td-table tbody tr:hover td{background:#F8FAFC}
.td-table td strong{display:block;color:var(--heading);font-weight:600}
.td-nowrap{white-space:nowrap}
.td-current-row td{background:#EFF6FF}
.td-sub-label{display:inline-block;margin-top:2px;color:#6D28D9;font-size:10.5px;font-weight:600}
.td-attendance{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:12px;font-weight:500;color:#64748B}
.td-attendance.is-marked{color:#15803D}
.td-attendance.is-pending{color:#C2410C}
.td-icon-action{width:30px;height:30px;border:1px solid var(--border);background:#fff;color:#1D4ED8;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-color .15s ease,background .15s ease}
.td-icon-action:hover:not(:disabled){border-color:#93C5FD;background:#EFF6FF}
.td-icon-action:disabled{color:#64748B;background:#F8FAFC;cursor:not-allowed}

.td-empty{min-height:92px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#64748B;padding:16px 12px;gap:6px}
.td-empty strong{color:var(--heading);font-size:13.5px;font-weight:600;margin:0}
.td-empty p{font-size:12px;margin:0;line-height:1.4;color:#64748B}
.td-empty-icon{display:grid;place-items:center;width:40px;height:40px;border-radius:10px;background:#EFF6FF;color:#1D4ED8}
.td-empty-inline{min-height:58px;flex-direction:row;gap:8px;font-size:12.5px;padding:10px 8px;background:#F8FAFC;border-radius:8px;border:1px dashed var(--border)}
.td-empty-compact{min-height:60px;flex-direction:row;gap:8px;font-size:12.5px;padding:12px 8px}
.td-empty-success{min-height:56px;flex-direction:row;gap:8px;padding:10px 12px;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:9px}
.td-empty-success strong{color:#15803D;font-size:13px;font-weight:600}
.td-success-icon{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:#DCFCE7;color:#15803D;flex:none}

.td-progress-filters{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px}
.td-progress-filters label{display:flex;flex-direction:column;gap:5px;color:#475569;font-size:12px;font-weight:600}
.td-progress-filters label button,.td-progress-filters label input{font-weight:400}
.td-progress-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.td-progress-row{min-width:0;background:#F8FAFC;border:1px solid var(--border);border-radius:9px;padding:12px}
.td-progress-copy{display:flex;justify-content:space-between;align-items:baseline;gap:8px;color:#334155;font-size:12px;font-weight:500}
.td-progress-copy strong{color:var(--heading);font-weight:700;font-size:13px;white-space:nowrap}
.td-progress-track,.td-mini-track{display:block;height:7px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin:8px 0 6px}
.td-progress-fill,.td-mini-track span{display:block;height:100%;border-radius:inherit}
.td-blue{background:#2563EB}
.td-green{background:#16A34A}
.td-purple{background:#7C3AED}
.td-progress-row small{color:#64748B;font-size:11.5px;line-height:1.35;display:block}

.td-assignment-table{min-width:720px}
.td-submission-count{display:block;color:var(--heading);font-weight:600;font-size:12px}
.td-mini-track{width:68px;height:5px;margin:4px 0 0}
.td-mini-track span{background:#2563EB}

.td-actions-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.td-action{min-height:48px;border:1px solid var(--border);border-radius:10px;background:#fff;display:flex;align-items:center;gap:10px;padding:9px 11px;color:var(--heading);font-size:12.5px;font-weight:500;text-align:left;cursor:pointer;transition:border-color .15s ease,background .15s ease,box-shadow .15s ease}
.td-action:hover:not(:disabled){border-color:#93C5FD;background:#F8FAFC;box-shadow:0 2px 8px rgba(29,78,216,.07)}
.td-action:focus-visible{outline:2px solid #93C5FD;outline-offset:1px}
.td-action:disabled{cursor:not-allowed;background:#F8FAFC;border-color:var(--border);color:#334155}
.td-action-label{line-height:1.25;font-weight:500;min-width:0}
.td-action-icon{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;flex-shrink:0;background:#EFF6FF;color:#1D4ED8}
.td-action-create-assignment{background:#FFF7ED;color:#C2410C}
.td-action-create-quiz{background:#FEF3C7;color:#B45309}
.td-action-add-content{background:#ECFDF5;color:#047857}
.td-action-teacher-work-diary{background:#F3E8FF;color:#6D28D9}
.td-action-apply-leave{background:#E0F2FE;color:#0369A1}

.td-task-list{display:flex;flex-direction:column}
.td-task{width:100%;display:flex;align-items:center;gap:10px;text-align:left;border-bottom:1px solid var(--border);padding:10px 0;background:transparent}
.td-task:first-child{padding-top:2px}
.td-task:last-child{border-bottom:0;padding-bottom:2px}
.td-task-icon{width:30px;height:30px;border-radius:8px;display:grid;place-items:center;flex:none}
.td-task-orange{background:#FFF7ED;color:#C2410C}
.td-task-blue{background:#EFF6FF;color:#1D4ED8}
.td-task-purple{background:#F3E8FF;color:#6D28D9}
.td-task>span:nth-child(2){display:flex;flex:1;min-width:0;flex-direction:column;gap:2px}
.td-task strong{font-size:12.5px;color:var(--heading);font-weight:600;line-height:1.3}
.td-task small{font-size:11.5px;color:#64748B}

.td-hr-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.td-hr-tile{background:#F8FAFC;border:1px solid var(--border);border-radius:9px;padding:10px 12px;min-width:0}
.td-hr-tile span{display:block;color:#64748B;font-size:11.5px;line-height:1.3;font-weight:500}
.td-hr-tile strong{display:block;margin-top:4px;color:var(--heading);font-size:14.5px;font-weight:700}

.td-feed-tabs{display:flex;gap:18px;border-bottom:1px solid var(--border);margin-bottom:4px}
.td-feed-tabs button{display:inline-flex;align-items:center;gap:6px;border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 9px;margin-bottom:-1px;color:#64748B;font-size:12.5px;font-weight:600;cursor:pointer;transition:color .15s ease,border-color .15s ease}
.td-feed-tabs button:hover{color:#1D4ED8}
.td-feed-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}
.td-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#F1F5F9;color:#475569;font-size:10.5px;font-weight:600}
.td-feed-tabs button.active .td-tab-count{background:#EFF6FF;color:#1D4ED8}
.td-feed-list{display:flex;flex-direction:column}
.td-feed-item{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--border)}
.td-feed-item:last-child{border-bottom:0;padding-bottom:2px}
.td-feed-icon{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#EFF6FF;color:#1D4ED8;flex:none}
.td-feed-item>div{min-width:0;flex:1}
.td-feed-item strong{display:block;font-size:12.5px;color:var(--heading);font-weight:600;line-height:1.3}
.td-feed-item p{font-size:11.5px;line-height:1.4;color:#475569;margin:2px 0 3px}
.td-feed-item small{font-size:11px;color:#64748B}
.td-unread-dot{width:7px;height:7px;border-radius:50%;background:#1D4ED8;flex:none;margin-top:5px}
.td-event-date{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:38px;height:40px;border:1px solid #BFDBFE;border-radius:8px;background:#EFF6FF;color:#1D4ED8;flex:none}
.td-event-date strong{font-size:14.5px;font-weight:700;line-height:1}
.td-event-date small{font-size:9.5px;font-weight:600;text-transform:uppercase;margin-top:2px}

.td-error{display:flex;align-items:flex-start;gap:12px;color:#1D4ED8}
.td-error h1{margin:0;font-size:19px;color:var(--heading)}
.td-error p{margin:5px 0 0;color:#475569;font-size:13px}

@media(max-width:1180px){
  .td-columns{grid-template-columns:minmax(0,1.55fr) minmax(290px,1fr)}
  .td-progress-grid{grid-template-columns:1fr}
}
@media(max-width:960px){
  .td-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .td-columns{grid-template-columns:1fr}
  .td-side-col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start}
  .td-side-col>.td-panel:last-child{grid-column:1/-1}
}
@media(max-width:600px){
  .td-greeting{flex-direction:column;align-items:flex-start;gap:10px}
  .td-greeting h1{font-size:21px}
  .td-kpis{gap:10px}
  .td-kpi-card{padding:12px 13px}
  .td-kpi-value{font-size:22px}
  .td-kpi-icon{width:38px;height:38px}
  .td-side-col{display:flex;flex-direction:column}
  .td-panel{padding:14px}
  .td-panel-head{flex-wrap:wrap}
  .td-progress-filters{grid-template-columns:1fr}
  .td-actions-grid{grid-template-columns:1fr 1fr;gap:8px}
  .td-action{font-size:12px;padding:8px 9px;gap:8px}
  .td-action-icon{width:28px;height:28px}
}
@media(max-width:390px){
  .td-kpis{grid-template-columns:1fr}
  .td-actions-grid{grid-template-columns:1fr}
  .td-hr-grid{grid-template-columns:1fr}
}
`;
