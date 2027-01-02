import React, { useMemo, useState } from "react";
import {
  Activity, AlarmClock, ArrowRight, Bell, BookOpen, CalendarDays, CheckCircle2,
  ClipboardCheck, ClipboardList, Clock3, FileText, HeartPulse, Megaphone,
  NotebookPen, ShieldCheck, Users, WalletCards,
} from "lucide-react";
import { DashboardCard } from "../../components/ui/DashboardCard.jsx";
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
import { MOCK_BRANCHES, MOCK_ACADEMIC_YEARS, MOCK_SCHOOL } from "../../data/mockDemoData.js";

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
  const academicYear = MOCK_ACADEMIC_YEARS.find((year) => year.id === scope.academicYearId)?.name || "2026–2027";
  const branch = MOCK_BRANCHES.find((item) => item.id === scope.branchId)?.name || "Main Campus";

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

  return <div className="td-dashboard">
    <header className="td-greeting">
      <div><span className="td-eyebrow">TEACHER OVERVIEW</span><h1>{greeting(now.getHours())}, {teacher?.displayName || context.displayName}</h1><p>{context.designation || "Teacher"}{context.employee?.primarySubject ? ` · ${context.employee.primarySubject}` : ""} <span>·</span> {MOCK_SCHOOL.name || "Greenwood Public School"}</p>
        <div className="td-scope-line"><span><CalendarDays size={14} /> Academic Year {academicYear}</span><span><Users size={14} /> {branch}</span></div>
      </div><time className="td-date-chip"><CalendarDays size={17} /><span>{formatDate(now)}</span></time>
    </header>

    <div className="td-kpis">
      <DashboardCard title="Today's Lectures" value={scheduledCount} subtitle={holiday.isHoliday ? holiday.reason : "Scheduled for today"} icon={<CalendarDays size={19} />} />
      <DashboardCard title="Assigned Classes" value={sections.length} subtitle="Class and section groups" icon={<Users size={19} />} />
      <DashboardCard title="Pending Evaluations" value={pendingEvaluationCount} subtitle="Submitted work to review" icon={<ClipboardCheck size={19} />} />
      <DashboardCard title="Pending Attendance" value={pendingAttendanceCount} subtitle="Eligible periods without a mark" icon={<HeartPulse size={19} />} />
    </div>

    <div className="td-columns">
      <div className="td-main-col">
        <Panel title="Today's Timetable" icon={CalendarDays} action={<button className="td-link" disabled title="My Timetable page is not available yet">View Full Timetable <ArrowRight size={15} /></button>}>
          {holiday.isHoliday ? <div className="td-empty"><span className="td-empty-icon"><CalendarDays size={19} /></span><strong>{holiday.reason || "School holiday"}</strong><p>No lectures are scheduled for today.</p></div> : timetable.lectures.length ? <div className="td-table-scroll"><table className="td-table"><thead><tr><th>Period</th><th>Time</th><th>Class & Section</th><th>Subject</th><th>Status</th><th>Attendance</th><th>Action</th></tr></thead><tbody>{timetable.lectures.map((lecture) => {
            const attendanceMarked = Boolean(lecture.attendance?.marked);
            const mins = now.getHours() * 60 + now.getMinutes();
            const start = lecture.startTime.split(":").map(Number); const end = lecture.endTime.split(":").map(Number);
            const isCurrent = mins >= start[0] * 60 + start[1] && mins <= end[0] * 60 + end[1];
            const isPast = mins > end[0] * 60 + end[1];
            const status = lecture.cancelled || lecture.status === "Cancelled" ? "Cancelled" : lecture.isSubstitution ? "Substitution" : isCurrent ? "Ongoing" : isPast ? "Completed" : "Upcoming";
            const tone = status === "Completed" ? "success" : status === "Ongoing" ? "blue" : status === "Substitution" ? "purple" : status === "Cancelled" ? "red" : "neutral";
            const attendanceText = attendanceMarked ? "Marked" : isPast || isCurrent ? "Pending" : "Not Yet Available";
            const canMark = !attendanceMarked && (isPast || isCurrent) && canMarkPeriodAttendance(context, { date: today, className: lecture.className, sectionName: lecture.sectionName, subjectId: lecture.subjectId, periodId: lecture.periodId });
            return <tr key={lecture.key} className={isCurrent ? "td-current-row" : ""}><td><strong>{lecture.periodLabel}</strong>{lecture.isSubstitution && <span className="td-sub-label">Substitution</span>}</td><td>{formatTime(lecture.startTime)} – {formatTime(lecture.endTime)}</td><td>{lecture.className} · {lecture.sectionName}</td><td>{getSubjectById(lecture.subjectId)?.name || lecture.subjectId}</td><td><StatusBadge tone={tone}>{status}</StatusBadge></td><td><span className={`td-attendance ${attendanceMarked ? "is-marked" : attendanceText === "Pending" ? "is-pending" : ""}`}>{attendanceMarked && <CheckCircle2 size={13} />}{attendanceText}</span></td><td><button className="td-icon-action" title={canMark ? "Period attendance screen is not available yet" : "Timetable details screen is not available yet"} disabled><ArrowRight size={15} /></button></td></tr>;
          })}</tbody></table></div> : <div className="td-empty"><span className="td-empty-icon"><CalendarDays size={19} /></span><strong>No lectures scheduled today</strong><p>Your timetable has no published periods for this date.</p></div>}
        </Panel>

        <Panel title="Academic Progress" icon={Activity}>
          <div className="td-progress-filters"><label>Class<SearchableSelect ariaLabel="Academic progress class" options={classes.map((value) => ({ value, label: value }))} value={selectedClass} onChange={(value) => { setClassValue(value); setSubjectValue(""); }} placeholder="Select class" /></label><label>Subject<SearchableSelect ariaLabel="Academic progress subject" options={subjects.map((value) => ({ value, label: getSubjectById(value)?.name || value }))} value={selectedSubject} onChange={setSubjectValue} placeholder="Select subject" /></label></div>
          {plans.length || syllabusPlans.length || diary.length || assignments.length ? <div className="td-progress-grid">
            <ProgressRow label="Syllabus Completion" percent={syllabusPercent || 0} detail={syllabusPercent == null ? "No linked syllabus topic records" : `${topicCounts.completed} of ${topicCounts.total} topics completed`} unavailable={syllabusPercent == null} tone="blue" />
            <ProgressRow label="Planned vs Conducted Lectures" percent={plannedPercent || 0} detail={plannedPercent == null ? "No academic plan or diary records" : `${conducted} submitted conducted entries · ${planned} planned periods`} unavailable={plannedPercent == null} tone="green" />
            <ProgressRow label="Assignment Submission Rate" percent={submissionRate || 0} detail={submissionRate == null ? "No relevant published assignments" : `${allSubmissions.length} submissions of ${assignmentSlots} assigned places`} unavailable={submissionRate == null} tone="orange" />
          </div> : <div className="td-empty td-empty-inline"><BookOpen size={18} /><span>No academic progress records are available for this class and subject yet.</span></div>}
        </Panel>

        <Panel title="Recent Assignments" icon={ClipboardList} action={<button className="td-link" disabled title="Manage Assignments page is not available yet">View All <ArrowRight size={15} /></button>}>
          {recent.length ? <div className="td-table-scroll"><table className="td-table td-assignment-table"><thead><tr><th>Assignment</th><th>Class & Section</th><th>Subject</th><th>Due Date</th><th>Submissions</th><th>Pending Evaluation</th><th>Status</th><th /></tr></thead><tbody>{recent.map(({ assignment, submissions, pending, assigned, status }) => {
            const tone = status === "Overdue" ? "red" : status === "Closed" ? "success" : status === "Draft" ? "neutral" : "blue";
            return <tr key={assignment.id}><td><strong>{assignment.title}</strong></td><td>{assignment.className} · {(assignment.sectionNames || []).join(", ")}</td><td>{getSubjectById(assignment.subjectId)?.name || assignment.subjectId}</td><td>{displayDate(assignment.dueAt)}</td><td><span className="td-submission-count">{submissions.length} / {assigned}</span><span className="td-mini-track"><span style={{ width: `${assigned ? Math.min(100, submissions.length / assigned * 100) : 0}%` }} /></span></td><td>{pending}</td><td><StatusBadge tone={tone}>{status}</StatusBadge></td><td><button className="td-icon-action" title="Manage Assignments page is not available yet" disabled><ArrowRight size={15} /></button></td></tr>;
          })}</tbody></table></div> : <div className="td-empty"><span className="td-empty-icon"><ClipboardList size={19} /></span><strong>No assignments to show</strong><p>Published assignments assigned to your classes will appear here.</p></div>}
        </Panel>
      </div>

      <aside className="td-side-col">
        <Panel title="Quick Actions" icon={Activity}>
          <div className="td-actions-grid">{ACTIONS.map(({ label, icon: Icon, path, capability }) => {
            const permitted = capability === "attendance" && sections.some((entry) => canMarkPeriodAttendance(context, { date: today, className: entry.className, sectionName: entry.sectionName, subjectId: getAccessibleSubjects(context, entry)[0], periodId: context.timetable.find((period) => period.className === entry.className && period.sectionName === entry.sectionName)?.periodId }));
            const available = false; // All destination screens are currently title-only placeholders.
            const reason = capability === "attendance" && !permitted ? "Period attendance is not currently available for your assignments." : "This teacher page is not available yet.";
            return <button key={path} type="button" className="td-action" disabled={!available} title={reason} aria-label={`${label}. ${reason}`}><span className={`td-action-icon td-action-${path}`}><Icon size={17} /></span><span>{label}</span><ArrowRight size={14} className="td-action-arrow" /></button>;
          })}</div><p className="td-action-note">Actions become available when their teacher pages are ready.</p>
        </Panel>

        <Panel title="Pending Tasks" icon={AlarmClock}>
          <div className="td-task-list">
            {pendingAttendanceCount > 0 && <div className="td-task"><span className="td-task-icon td-task-orange"><ClipboardCheck size={16} /></span><span><strong>Attendance pending</strong><small>{countLabel(pendingAttendanceCount, "eligible period")} to mark</small></span><StatusBadge tone="amber">Due</StatusBadge></div>}
            {pendingEvaluationCount > 0 && <div className="td-task"><span className="td-task-icon td-task-blue"><FileText size={16} /></span><span><strong>Assignments awaiting evaluation</strong><small>{countLabel(pendingEvaluationCount, "submission")} to review</small></span><StatusBadge tone="blue">Review</StatusBadge></div>}
            {context.substitutionDuties.filter((duty) => duty.date >= today).map((duty) => <div key={duty.id} className="td-task"><span className="td-task-icon td-task-purple"><Users size={16} /></span><span><strong>Substitution duty</strong><small>{duty.className} · {duty.sectionName} · {displayDate(duty.date)}</small></span><StatusBadge tone="purple">Scheduled</StatusBadge></div>)}
            {assignmentRows.filter(({ assignment, status }) => status !== "Closed" && assignment.dueAt && assignment.dueAt.slice(0, 10) >= today).slice(0, 2).map(({ assignment }) => <div key={`due-${assignment.id}`} className="td-task"><span className="td-task-icon td-task-orange"><Clock3 size={16} /></span><span><strong>{assignment.title}</strong><small>Due {displayDate(assignment.dueAt)}</small></span><StatusBadge tone="amber">Upcoming</StatusBadge></div>)}
            {!pendingAttendanceCount && !pendingEvaluationCount && !context.substitutionDuties.some((duty) => duty.date >= today) && !assignmentRows.some(({ assignment, status }) => status !== "Closed" && assignment.dueAt && assignment.dueAt.slice(0, 10) >= today) && <div className="td-empty td-empty-compact"><CheckCircle2 size={18} /><span>No pending teaching tasks</span></div>}
          </div>
        </Panel>

        <Panel title="My HR Summary" icon={WalletCards} action={<button className="td-link td-link-small" disabled title="My Profile page is not available yet">My HR <ArrowRight size={14} /></button>}>
          <div className="td-hr-grid"><div><span>Current Month Attendance</span><strong>{monthAttendance.length ? `${monthAttendance.filter((row) => ["present", "late", "half day"].includes(String(row.status || "").toLowerCase())).length} / ${monthAttendance.length}` : "Unavailable"}</strong></div><div><span>Leave Balance</span><strong>{balance ? `${balance.available ?? balance.balance ?? "—"} days` : "Unavailable"}</strong></div><div><span>Pending Leave Applications</span><strong>{hr.leaveApplications.length ? pendingLeaves : "Unavailable"}</strong></div><div><span>Approved Leaves</span><strong>{hr.leaveApplications.length ? approvedLeaves : "Unavailable"}</strong></div></div>
          <p className="td-privacy"><ShieldCheck size={13} /> Personal HR summary from your linked employee profile.</p>
        </Panel>

        <Panel title="Notifications & Upcoming Events" icon={Bell}>
          <div className="td-feed-tabs" role="tablist" aria-label="Teacher dashboard feed"><button role="tab" aria-selected={feedTab === "notifications"} className={feedTab === "notifications" ? "active" : ""} onClick={() => setFeedTab("notifications")}>Notifications <span>{notifications.length}</span></button><button role="tab" aria-selected={feedTab === "events"} className={feedTab === "events" ? "active" : ""} onClick={() => setFeedTab("events")}>Upcoming Events <span>{events.length}</span></button></div>
          {feedTab === "notifications" ? notifications.length ? <div className="td-feed-list">{notifications.slice(0, 4).map((item) => <article key={`${item.feedKind}-${item.id}`} className="td-feed-item"><span className="td-feed-icon"><Megaphone size={15} /></span><div><strong>{item.title || item.subject || item.name || "School update"}</strong><p>{item.message || item.description || item.summary || "A school update is available."}</p><small>{displayDateTime(item.createdAt || item.publishedAt || item.date)}</small></div>{item.isRead === false && <i aria-label="Unread" className="td-unread-dot" />}</article>)}</div> : <div className="td-empty td-empty-compact"><Bell size={17} /><span>No teacher notifications</span></div> : events.length ? <div className="td-feed-list">{events.map((event) => <article key={event.id} className="td-feed-item"><span className="td-event-date"><strong>{new Date(`${event.startDate}T12:00:00`).getDate()}</strong><small>{new Date(`${event.startDate}T12:00:00`).toLocaleDateString("en-IN", { month: "short" })}</small></span><div><strong>{event.name}</strong><p>{event.eventType}{event.endDate !== event.startDate ? ` · ${displayDate(event.startDate)} – ${displayDate(event.endDate)}` : ""}</p></div></article>)}</div> : <div className="td-empty td-empty-compact"><CalendarDays size={17} /><span>No upcoming calendar events</span></div>}
        </Panel>
      </aside>
    </div>
    <style>{styles}</style>
  </div>;
}

const styles = `
.td-dashboard{display:flex;flex-direction:column;gap:16px;min-width:0;color:var(--text-primary)}
.td-greeting{display:flex;align-items:flex-start;justify-content:space-between;gap:18px;margin-bottom:1px}.td-eyebrow{display:block;color:var(--primary);font-size:11px;font-weight:750;letter-spacing:.12em;margin:0 0 7px}.td-greeting h1{margin:0;color:var(--text-primary);font-size:clamp(25px,2.2vw,32px);line-height:1.18;letter-spacing:-.035em}.td-greeting p{margin:7px 0 12px;color:var(--text-secondary);font-size:15px}.td-greeting p span{color:var(--text-muted);padding:0 3px}.td-scope-line{display:flex;flex-wrap:wrap;gap:16px;color:var(--text-muted);font-size:13px}.td-scope-line span{display:inline-flex;align-items:center;gap:6px}.td-date-chip{display:flex;align-items:center;gap:9px;padding:11px 14px;border:1px solid var(--border);border-radius:var(--radius-md);background:var(--bg-card);color:var(--text-secondary);font-size:13px;white-space:nowrap}.td-date-chip svg{color:var(--primary)}
.td-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}.td-kpis .ps-kpi-card{min-height:112px}.td-kpis .ps-kpi-icon{background:#eaf1ff;color:#315dcc}.td-kpis .ps-kpi-card:nth-child(2) .ps-kpi-icon{background:#e9f7ee;color:#24865b}.td-kpis .ps-kpi-card:nth-child(3) .ps-kpi-icon{background:#fff2e4;color:#c6751b}.td-kpis .ps-kpi-card:nth-child(4) .ps-kpi-icon{background:#f1eaff;color:#7755bb}
.td-columns{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(330px,1fr);align-items:start;gap:16px}.td-main-col,.td-side-col{display:flex;flex-direction:column;gap:16px;min-width:0}.td-panel{padding:18px;min-width:0}.td-panel-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:15px}.td-title{display:flex;align-items:center;gap:9px;min-width:0}.td-title h2{font-size:17px;line-height:1.25;margin:0;color:var(--text-primary);font-weight:700;letter-spacing:-.015em}.td-title-icon{width:31px;height:31px;display:grid;place-items:center;border-radius:9px;background:var(--primary-soft);color:var(--primary);flex:none}.td-link{border:0;background:transparent;color:var(--primary);font-size:13px;font-weight:650;display:inline-flex;align-items:center;gap:5px;padding:5px 0;white-space:nowrap}.td-link:hover{color:var(--primary-700)}.td-link:disabled{color:var(--text-muted);cursor:not-allowed;opacity:.8}.td-link-small{font-size:12px}
.td-table-scroll{overflow:auto;margin:0 -5px}.td-table{width:100%;border-collapse:collapse;min-width:780px}.td-table th{text-align:left;padding:10px 9px;border-bottom:1px solid var(--border);background:var(--surface-secondary);color:var(--text-secondary);font-size:11px;font-weight:700;white-space:nowrap}.td-table th:first-child{border-radius:7px 0 0 0}.td-table th:last-child{border-radius:0 7px 0 0}.td-table td{padding:12px 9px;border-bottom:1px solid var(--border);color:var(--text-secondary);font-size:12px;vertical-align:middle}.td-table tbody tr:last-child td{border-bottom:0}.td-table td strong{display:block;color:var(--text-primary);font-weight:650}.td-current-row td{background:#f2f6ff}.td-sub-label{display:block;margin-top:3px;color:#7355a8;font-size:10px}.td-attendance{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.td-attendance.is-marked{color:var(--success)}.td-attendance.is-pending{color:var(--amber-700)}.td-row-action,.td-icon-action{border:1px solid var(--border);background:var(--bg-card);color:var(--primary);border-radius:7px;font-size:11px;font-weight:650;padding:6px 9px;display:inline-flex;align-items:center;justify-content:center}.td-icon-action{width:29px;height:29px;padding:0}.td-row-action:hover,.td-icon-action:hover{border-color:var(--primary);background:var(--primary-soft)}
.td-empty{min-height:148px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:var(--text-muted);padding:20px}.td-empty strong{color:var(--text-primary);font-size:14px;margin-top:9px}.td-empty p{font-size:12px;margin:5px 0 0;line-height:1.5}.td-empty-icon{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--primary-soft);color:var(--primary)}.td-empty-inline{min-height:90px;flex-direction:row;gap:9px;font-size:13px}.td-empty-compact{min-height:74px;flex-direction:row;gap:9px;font-size:12px}
.td-progress-filters{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:19px}.td-progress-filters label{display:flex;flex-direction:column;gap:6px;color:var(--text-secondary);font-size:12px;font-weight:600}.td-progress-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}.td-progress-row{min-width:0}.td-progress-copy{display:flex;justify-content:space-between;gap:8px;color:var(--text-secondary);font-size:12px}.td-progress-copy strong{color:var(--text-primary)}.td-progress-track,.td-mini-track{display:block;height:7px;background:var(--surface-secondary);border-radius:99px;overflow:hidden;margin:10px 0 6px}.td-progress-fill,.td-mini-track span{display:block;height:100%;border-radius:inherit;background:#4775dc}.td-green{background:#3d9a70}.td-orange{background:#dc9141}.td-progress-row small{color:var(--text-muted);font-size:11px;line-height:1.4}
.td-assignment-table{min-width:830px}.td-assignment-table td{font-size:11.5px}.td-submission-count{display:block;color:var(--text-primary);font-weight:600}.td-mini-track{width:65px;height:4px;margin:5px 0 0}.td-mini-track span{background:var(--primary)}
.td-actions-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.td-action{position:relative;min-height:77px;border:1px solid var(--border);border-radius:10px;background:var(--bg-card);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:8px;padding:10px;color:var(--text-secondary);font-size:11px;font-weight:600;text-align:left}.td-action:disabled{opacity:1;color:var(--text-muted);cursor:not-allowed;background:var(--surface-secondary)}.td-action-icon{width:29px;height:29px;border-radius:8px;background:#eaf1ff;color:#3b64c9;display:grid;place-items:center}.td-action-create-assignment,.td-action-create-quiz{background:#fff1e4;color:#c77724}.td-action-add-content{background:#e9f7ef;color:#278257}.td-action-teacher-work-diary{background:#f1eaff;color:#7755bb}.td-action-apply-leave{background:#e8f6f6;color:#32878c}.td-action-arrow{position:absolute;right:9px;top:11px;color:#9aa5b2}.td-action-note{margin:10px 0 0;color:var(--text-muted);font-size:11px}
.td-task-list{display:flex;flex-direction:column}.td-task{width:100%;display:flex;align-items:center;gap:9px;text-align:left;border:0;border-bottom:1px solid var(--border);padding:10px 0;background:transparent;color:inherit}.td-task:last-child{border-bottom:0}.td-task-icon{width:31px;height:31px;border-radius:9px;display:grid;place-items:center;flex:none}.td-task-orange{background:#fff2e4;color:#c77724}.td-task-blue{background:#eaf1ff;color:#3b64c9}.td-task-purple{background:#f1eaff;color:#7755bb}.td-task>span:nth-child(2){display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}.td-task strong{font-size:12px;color:var(--text-primary);font-weight:650}.td-task small{font-size:11px;color:var(--text-muted)}
.td-hr-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}.td-hr-grid>div{padding:10px 0;border-bottom:1px solid var(--border)}.td-hr-grid span{display:block;color:var(--text-muted);font-size:11px;line-height:1.35}.td-hr-grid strong{display:block;margin-top:5px;color:var(--text-primary);font-size:14px}.td-privacy{display:flex;align-items:center;gap:5px;margin:11px 0 0;color:var(--text-muted);font-size:10.5px}.td-privacy svg{color:var(--success);flex:none}
.td-feed-tabs{display:flex;gap:16px;border-bottom:1px solid var(--border)}.td-feed-tabs button{display:flex;align-items:center;gap:6px;border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 9px;color:var(--text-muted);font-size:12px;font-weight:600}.td-feed-tabs button.active{color:var(--primary);border-color:var(--primary)}.td-feed-tabs span{font-size:10px;color:var(--text-muted)}.td-feed-list{display:flex;flex-direction:column}.td-feed-item{display:flex;align-items:flex-start;gap:9px;padding:11px 0;border-bottom:1px solid var(--border);position:relative}.td-feed-item:last-child{border-bottom:0}.td-feed-icon{display:grid;place-items:center;width:29px;height:29px;border-radius:8px;background:var(--primary-soft);color:var(--primary);flex:none}.td-feed-item>div{min-width:0;flex:1}.td-feed-item strong{font-size:12px;color:var(--text-primary);font-weight:650}.td-feed-item p{font-size:11px;line-height:1.4;color:var(--text-secondary);margin:3px 0}.td-feed-item small{font-size:10px;color:var(--text-muted)}.td-unread-dot{width:7px;height:7px;border-radius:50%;background:var(--primary);flex:none;margin-top:5px}.td-event-date{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:38px;height:40px;border:1px solid var(--border);border-radius:8px;background:var(--surface-secondary);color:var(--primary)}.td-event-date strong{font-size:15px;line-height:1}.td-event-date small{font-size:9px;text-transform:uppercase;margin-top:2px}.td-error{display:flex;align-items:flex-start;gap:12px;color:var(--primary)}.td-error h1{margin:0;font-size:20px;color:var(--text-primary)}.td-error p{margin:5px 0 0;color:var(--text-secondary);font-size:13px}
@media(max-width:1120px){.td-columns{grid-template-columns:minmax(0,1.45fr) minmax(300px,1fr)}.td-progress-grid{grid-template-columns:1fr}.td-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:820px){.td-columns{grid-template-columns:1fr}.td-side-col{display:grid;grid-template-columns:1fr 1fr;align-items:start}.td-side-col>.td-panel:last-child{grid-column:1/-1}}
@media(max-width:600px){.td-greeting{flex-direction:column}.td-date-chip{align-self:flex-start}.td-kpis{gap:10px}.td-kpis .ps-kpi-card{min-height:105px;padding:13px}.td-kpis .ps-kpi-card>div:first-child>div:first-child{font-size:12px!important}.td-kpis .ps-kpi-card>div:first-child>div:nth-child(2){font-size:24px!important}.td-columns,.td-main-col,.td-side-col{gap:12px}.td-side-col{display:flex}.td-panel{padding:14px}.td-panel-head{align-items:flex-start}.td-title h2{font-size:15px}.td-link{font-size:11px}.td-progress-filters{grid-template-columns:1fr}.td-progress-grid{gap:13px}.td-actions-grid{gap:7px}.td-action{min-height:72px;font-size:10.5px;padding:9px}.td-scope-line{font-size:12px}.td-greeting p{font-size:13px}.td-table th{font-size:10px}.td-table td{font-size:11px}}
`;
