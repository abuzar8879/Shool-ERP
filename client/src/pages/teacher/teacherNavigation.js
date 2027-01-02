export const TEACHER_NAV_GROUPS = [
  {
    id: "teacher-main",
    label: "MAIN",
    collapsible: false,
    items: [{ id: "dashboard", label: "Dashboard", icon: "LayoutDashboard" }],
  },
  {
    id: "teacher-classes",
    label: "MY CLASSES",
    collapsible: true,
    icon: "Users",
    items: [
      { id: "assigned-classes", label: "Assigned Classes", icon: "Users" },
      { id: "student-directory", label: "Student Directory", icon: "IdCard" },
      { id: "student-progress", label: "Student Progress", icon: "TrendingUp" },
    ],
  },
  {
    id: "teacher-attendance",
    label: "STUDENT ATTENDANCE",
    collapsible: true,
    icon: "ClipboardCheck",
    items: [
      { id: "daily-attendance", label: "Daily Attendance", icon: "ClipboardCheck" },
      { id: "period-wise-attendance", label: "Period-wise Attendance", icon: "CalendarCheck" },
      { id: "attendance-history", label: "Attendance History", icon: "History" },
      { id: "correction-requests", label: "Correction Requests", icon: "FileCheck" },
      { id: "student-leave-applications", label: "Student Leave Applications", icon: "CalendarOff" },
    ],
  },
  {
    id: "teacher-timetable",
    label: "MY TIMETABLE",
    collapsible: true,
    icon: "CalendarRange",
    items: [
      { id: "my-timetable", label: "My Timetable", icon: "Calendar" },
      { id: "class-timetable", label: "Class Timetable", icon: "CalendarRange" },
      { id: "substitution-duties", label: "Substitution Duties", icon: "Repeat" },
    ],
  },
  {
    id: "teacher-academics",
    label: "ACADEMICS",
    collapsible: true,
    icon: "BookOpen",
    items: [
      { id: "academic-planning", label: "Academic Planning", icon: "BookOpen" },
      { id: "syllabus-planning", label: "Syllabus Planning", icon: "BookMarked" },
      { id: "lesson-planning", label: "Lesson Planning", icon: "NotebookPen" },
      { id: "teacher-work-diary", label: "Teacher Work Diary", icon: "ClipboardList" },
      { id: "homework", label: "Homework", icon: "FileOutput" },
      { id: "academic-calendar", label: "Academic Calendar", icon: "CalendarDays" },
    ],
  },
  {
    id: "teacher-assignments-quizzes",
    label: "ASSIGNMENTS & QUIZZES",
    collapsible: true,
    icon: "ClipboardCheck",
    items: [
      { id: "create-assignment", label: "Create Assignment", icon: "FilePlus2" },
      { id: "manage-assignments", label: "Manage Assignments", icon: "ClipboardList" },
      { id: "assignment-evaluation", label: "Assignment Evaluation", icon: "ClipboardCheck" },
      { id: "create-quiz", label: "Create Quiz", icon: "FilePlus2" },
      { id: "manage-quizzes", label: "Manage Quizzes", icon: "ListChecks" },
      { id: "quiz-results", label: "Quiz Results", icon: "BarChart3" },
    ],
  },
  {
    id: "teacher-learning",
    label: "LEARNING MANAGEMENT",
    collapsible: true,
    icon: "BookOpen",
    items: [
      { id: "add-content", label: "Add Content", icon: "FilePlus2" },
      { id: "manage-content", label: "Manage Content", icon: "FolderOpen" },
      { id: "ai-content-generator", label: "AI Content Generator", icon: "Sparkles" },
      { id: "generated-content-history", label: "Generated Content History", icon: "History" },
      { id: "learning-progress", label: "Learning Progress", icon: "TrendingUp" },
    ],
  },
  {
    id: "teacher-examination",
    label: "EXAMINATION & RESULTS",
    collapsible: true,
    icon: "GraduationCap",
    items: [
      { id: "exam-timetable", label: "Exam Timetable", icon: "CalendarDays" },
      { id: "marks-entry", label: "Marks Entry", icon: "ClipboardCheck" },
      { id: "co-scholastic-assessment", label: "Co-Scholastic Assessment", icon: "Award" },
      { id: "result-analysis", label: "Result Analysis", icon: "BarChart3" },
    ],
  },
  {
    id: "teacher-communication",
    label: "COMMUNICATION",
    collapsible: true,
    icon: "MessageSquare",
    items: [
      { id: "notifications", label: "Notifications", icon: "BellRing" },
      { id: "circulars", label: "Circulars", icon: "FileCheck" },
      { id: "notice-board", label: "Notice Board", icon: "Monitor" },
      { id: "send-message", label: "Send Message", icon: "MessageSquare" },
      { id: "communication-history", label: "Communication History", icon: "History" },
    ],
  },
  {
    id: "teacher-hr",
    label: "MY HR",
    collapsible: true,
    icon: "UserRound",
    items: [
      { id: "my-profile", label: "My Profile", icon: "UserRound" },
      { id: "my-attendance", label: "My Attendance", icon: "Clock" },
      { id: "apply-leave", label: "Apply Leave", icon: "CalendarPlus" },
      { id: "leave-balance", label: "Leave Balance", icon: "WalletCards" },
      { id: "leave-history", label: "Leave History", icon: "History" },
      { id: "salary-slips", label: "Salary Slips", icon: "FileSpreadsheet" },
      { id: "loans-advances", label: "Loans & Advances", icon: "CircleDollarSign" },
      { id: "my-performance", label: "My Performance", icon: "Award" },
      { id: "my-documents", label: "My Documents", icon: "FolderOpen" },
      { id: "resignation", label: "Resignation", icon: "LogOut" },
    ],
  },
  {
    id: "teacher-helpdesk",
    label: "HELPDESK & GRIEVANCE",
    collapsible: true,
    icon: "LifeBuoy",
    items: [
      { id: "raise-ticket", label: "Raise Ticket", icon: "TicketPlus" },
      { id: "my-tickets", label: "My Tickets", icon: "TicketCheck" },
      { id: "assigned-tickets", label: "Assigned Tickets", icon: "Users" },
    ],
  },
  {
    id: "teacher-reports",
    label: "REPORTS",
    collapsible: true,
    icon: "BarChart3",
    items: [
      { id: "attendance-reports", label: "Attendance Reports", icon: "BarChart3" },
      { id: "academic-reports", label: "Academic Reports", icon: "BookOpen" },
      { id: "examination-reports", label: "Examination Reports", icon: "GraduationCap" },
    ],
  },
];

export const TEACHER_PAGE_ROUTES = TEACHER_NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ path: item.id, title: item.label }))
);

export const TEACHER_PROFILE_ROUTES = [
  { path: "change-password", title: "Change Password" },
];
