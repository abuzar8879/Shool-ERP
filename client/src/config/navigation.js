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
    id: "inventory-management",
    label: "INVENTORY & ASSET MANAGEMENT",
    collapsible: true,
    icon: "Boxes",
    items: [
      { id: "inventory-dashboard", label: "Inventory Dashboard", icon: "LayoutDashboard", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-units", label: "Unit of Measurement Master", icon: "Ruler", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-categories", label: "Inventory Category Master", icon: "Tags", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-stores", label: "Store / Location Master", icon: "Warehouse", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-departments", label: "Department Master", icon: "Building2", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-items", label: "Inventory Item Master", icon: "PackageSearch", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-vendors", label: "Vendor Management", icon: "Truck", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-requisitions", label: "Purchase Requisition", icon: "ClipboardList", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-purchase-orders", label: "Purchase Orders", icon: "ShoppingCart", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-grn", label: "Goods Receipt (GRN)", icon: "Package", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-stock", label: "Stock Management", icon: "Boxes", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-consumables", label: "Consumable Management", icon: "Package", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-assets", label: "Asset Management", icon: "Monitor", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-alerts", label: "Stock Alerts", icon: "BellRing", roles: ["SCHOOL_ADMIN"] },
      { id: "inventory-reports", label: "Inventory Reports", icon: "BarChart3", roles: ["SCHOOL_ADMIN"] },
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
  {
    id: "helpdesk",
    label: "Helpdesk & Grievance Management",
    collapsible: true,
    icon: "LifeBuoy",
    items: [
      { id: "helpdesk-dashboard", label: "Helpdesk Dashboard", icon: "LayoutDashboard", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-create", label: "Create New Ticket", icon: "TicketPlus", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-tickets", label: "All Tickets", icon: "TicketCheck", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-ticket-assignment", label: "Ticket Assignment", icon: "UserRoundPlus", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-department-allocation", label: "Department-wise Allocation", icon: "Building2", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-priority-escalation", label: "Priority & Escalation", icon: "AlarmClock", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-response-management", label: "Response Management", icon: "MessageSquare", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-resolution-tracking", label: "Resolution Tracking", icon: "ListChecks", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
      { id: "helpdesk-query-reports", label: "Query Reports", icon: "FileBarChart", roles: ["SCHOOL_ADMIN", "SUPER_ADMIN"] },
    ],
  },
];

export function getAuthorizedNavGroups(role) {
  return WORKSPACE_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);
}
