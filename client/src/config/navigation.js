/**
 * Role-aware sidebar navigation configuration.
 * Only authorized, currently implemented destinations are included.
 */
export const WORKSPACE_NAV_GROUPS = [
  {
    id: "main",
    label: "MAIN",
    collapsible: false,
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: "LayoutDashboard",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "enquiries",
    label: "Enquiries & Follow-ups",
    collapsible: true,
    icon: "MessageSquare",
    items: [
      {
        id: "enquiries/new",
        label: "New Enquiry",
        icon: "FilePlus2",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "enquiries/manage",
        label: "Manage",
        icon: "MessageSquare",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "enquiries/reports",
        label: "Reports",
        icon: "BarChart3",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "assessments",
    label: "Admission Test & Interview",
    collapsible: true,
    icon: "ClipboardCheck",
    items: [
      {
        id: "assessments/create-slot",
        label: "Create Slot",
        icon: "CalendarPlus",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "assessments/assign-slot",
        label: "Assign Slot to Students",
        icon: "UserPlus",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "assessments/marks-entry",
        label: "Attendance & Marks Entry",
        icon: "ClipboardCheck",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "assessments/reports",
        label: "Reports",
        icon: "BarChart3",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "admissions",
    label: "ADMISSIONS",
    collapsible: true,
    icon: "Users",
    items: [
      {
        id: "applications",
        label: "Applications",
        icon: "ClipboardList",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "merit-list",
        label: "Merit List & Selection",
        icon: "Award",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "add-student",
        label: "Add Student",
        icon: "UserPlus",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "seat-statistics",
        label: "Seat Availability & Statistics",
        icon: "BarChart3",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "bulk-import",
        label: "Bulk Admission / Student Import",
        icon: "FileSpreadsheet",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "parent-access",
        label: "Parent Accounts",
        icon: "UserCheck",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "students",
    label: "Student Information System",
    collapsible: true,
    icon: "Users",
    items: [
      {
        id: "students",
        label: "Student Directory",
        icon: "Users",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "students/allocation",
        label: "Class & Section Allocation",
        icon: "Layers",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "students/house-club",
        label: "House & Club Allocation",
        icon: "Shield",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "students/promotion-transfer",
        label: "Promotion & Transfer",
        icon: "ArrowRightLeft",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "students/id-cards",
        label: "ID Card Generation",
        icon: "IdCard",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
        children: [
          {
            id: "students/id-cards/formats",
            label: "ID Format",
            icon: "SlidersHorizontal",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "students/id-cards/designer",
            label: "Design Editor",
            icon: "PenTool",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "students/id-cards",
            label: "Generate ID Cards",
            icon: "Printer",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
        ],
      },
      {
        id: "students/profile-export",
        label: "Student Profile Export",
        icon: "FileSpreadsheet",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "students/reports",
        label: "Reports",
        icon: "BarChart3",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "attendance",
    label: "STUDENT ATTENDANCE",
    collapsible: true,
    icon: "CalendarCheck",
    items: [
      {
        id: "attendance/daily",
        label: "Daily Attendance",
        icon: "CalendarCheck",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "attendance/period-wise",
        label: "Period-wise Attendance",
        icon: "Clock",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "attendance/rfid",
        label: "RFID Attendance",
        icon: "ScanLine",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "attendance/notifications",
        label: "Absentee Notifications",
        icon: "BellRing",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "attendance/leave",
        label: "Leave Management",
        icon: "CalendarOff",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "attendance/reports",
        label: "Attendance Reports",
        icon: "FileBarChart",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "attendance/analysis",
        label: "Attendance Analysis",
        icon: "TrendingUp",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "certificates",
    label: "CERTIFICATE & DOCUMENTS",
    collapsible: true,
    icon: "FileBadge",
    items: [
      {
        id: "certificates/bonafide",
        label: "Bonafide Certificate",
        icon: "FileBadge",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "certificates/leaving",
        label: "Leaving Certificate",
        icon: "FileOutput",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "certificates/transfer",
        label: "Transfer Certificate",
        icon: "FileCheck",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "certificates/character",
        label: "Character Certificate",
        icon: "Award",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "certificates/templates",
        label: "Certificate Templates",
        icon: "LayoutTemplate",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
        children: [
          {
            id: "certificates/templates",
            label: "Template Formats",
            icon: "LayoutTemplate",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "certificates/design-editor",
            label: "Design Editor",
            icon: "PenTool",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
        ],
      },
      {
        id: "certificates/documents",
        label: "Document Repository",
        icon: "FolderOpen",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "certificates/history",
        label: "Certificate History",
        icon: "History",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "academics",
    label: "ACADEMICS",
    collapsible: true,
    icon: "BookOpen",
    items: [
      {
        id: "academic-years",
        label: "Academic Years",
        icon: "Calendar",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "classes",
        label: "Classes & Sections",
        icon: "Layers",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "academics/subjects",
        label: "Subject Management",
        icon: "BookMarked",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "academics/teacher-allocation",
        label: "Subject Teacher Allocation",
        icon: "UserCog",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "academics/timetable",
        label: "Timetable & Substitution",
        icon: "Table2",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
        children: [
          {
            id: "academics/timetable/create",
            label: "Create Timetable",
            icon: "CalendarPlus",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "academics/timetable/class",
            label: "Class Timetable",
            icon: "CalendarDays",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "academics/timetable/teacher",
            label: "Teacher Timetable",
            icon: "Clock",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "academics/timetable/substitution",
            label: "Substitution Management",
            icon: "Repeat",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
        ],
      },
      {
        id: "academics/planning",
        label: "Academic Planning",
        icon: "CalendarRange",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "academics/syllabus",
        label: "Syllabus Planning",
        icon: "BookOpen",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "academics/lesson-planning",
        label: "Lesson Planning",
        icon: "NotebookPen",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "academics/work-diary",
        label: "Teacher Work Diary",
        icon: "ClipboardList",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "academics/calendar",
        label: "Academic Calendar",
        icon: "CalendarDays",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },

      {
        id: "academics/assignments-group",
        label: "Assignments & Quizzes",
        icon: "GraduationCap",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
        children: [
          {
            id: "academics/assignments",
            label: "Assignments",
            icon: "FileCheck2",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "academics/quizzes",
            label: "Quizzes",
            icon: "HelpCircle",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
          {
            id: "academics/submissions",
            label: "Submissions & Evaluation",
            icon: "ClipboardCheck",
            roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
          },
        ],
      },

      {
        id: "academics/reports",
        label: "Reports",
        icon: "BarChart3",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
  {
    id: "fee-management",
    label: "FEE MANAGEMENT",
    collapsible: true,
    icon: "CircleDollarSign",
    items: [
      {
        id: "fee-heads",
        label: "Fee Head Master",
        icon: "CircleDollarSign",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "fee-structures",
        label: "Fee Structure Configuration",
        icon: "CircleDollarSign",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "fee-collection",
        label: "Student Fee Collection",
        icon: "WalletCards",
        roles: ["SCHOOL_ADMIN"],
      },
    ],
  },
  {
    id: "administration",
    label: "ADMINISTRATION",
    collapsible: true,
    icon: "Settings",
    items: [
      {
        id: "schools",
        label: "School & Branches",
        icon: "Building2",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
      {
        id: "settings",
        label: "Admission Settings",
        icon: "SlidersHorizontal",
        roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"],
      },
    ],
  },
];

export function getAuthorizedNavGroups(role) {
  return WORKSPACE_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);
}
