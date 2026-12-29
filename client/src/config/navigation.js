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
        id: "assessments",
        label: "Admission Test & Interview",
        icon: "ClipboardCheck",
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
        id: "late-fee-setups",
        label: "Late Fee Setup",
        icon: "CalendarClock",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "fee-collection",
        label: "Student Fee Collection",
        icon: "WalletCards",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "fee-receipts",
        label: "Students Fees Receipts",
        icon: "ReceiptText",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "fee-reminders",
        label: "Fee Reminders",
        icon: "BellRing",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "fee-collection-reports",
        label: "Daily Fees Report",
        icon: "BarChart3",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "student-fees-report",
        label: "Student Fees Report",
        icon: "Users",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "balance-fees-report",
        label: "Balance Fees Report",
        icon: "WalletCards",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "fees-summary-report",
        label: "Fees Summary Report",
        icon: "FileSpreadsheet",
        roles: ["SCHOOL_ADMIN"],
      },
      {
        id: "financial-mis-reports",
        label: "Financial MIS Reports",
        icon: "BarChart3",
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
