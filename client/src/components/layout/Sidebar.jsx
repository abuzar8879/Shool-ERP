import React, { useEffect, useState } from "react";
import {
  Activity,
  ArrowRightLeft,
  Award,
  BarChart3,
  BellRing,
  BookMarked,
  BookOpen,
  Boxes,
  Bus,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  CalendarPlus,
  CalendarRange,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  CircleDollarSign,
  Clock,
  FileBadge,
  FileBarChart,
  FileCheck,
  FileCheck2,
  FileOutput,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  History,
  IdCard,
  Images,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  LifeBuoy,
  Pill,
  ShieldAlert,
  Siren,
  Stethoscope,
  TicketCheck,
  TicketPlus,
  UserRoundPlus,
  AlarmClock,
  ListChecks,
  LogOut,
  MapPin,
  MessageSquare,
  Monitor,
  Navigation,
  NotebookPen,
  Package,
  PackageSearch,
  PenTool,
  Printer,
  ReceiptText,
  Repeat,
  Route,
  Ruler,
  ScanLine,
  Settings,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Table2,
  TrendingUp,
  UserCheck,
  UserCog,
  UserPlus,
  UserRound,
  Users,
  Tags,
  Truck,
  ShoppingCart,
  Warehouse,
  WalletCards,
  Wrench,
  X,
} from "lucide-react";
import { BrandLogo } from "../BrandLogo.jsx";

const ICON_MAP = {
  Activity,
  ArrowRightLeft,
  Award,
  BarChart3,
  Boxes,
  Bus,
  BellRing,
  BookMarked,
  HeartPulse,
  LayoutDashboard,
  LifeBuoy,
  Pill,
  ShieldAlert,
  Siren,
  Stethoscope,
  MapPin,
  Navigation,
  Route,
  Wrench,
  TicketCheck,
  TicketPlus,
  UserRoundPlus,
  AlarmClock,
  ListChecks,
  Users,
  WalletCards,
  ReceiptText,
  ClipboardCheck,
  ClipboardList,
  CircleDollarSign,
  Clock,
  FileBadge,
  FileBarChart,
  FileCheck,
  FileCheck2,
  FileOutput,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  History,
  IdCard,
  Images,
  LayoutTemplate,
  MessageSquare,
  Monitor,
  NotebookPen,
  Package,
  PackageSearch,
  PenTool,
  Printer,
  Repeat,
  Ruler,
  ScanLine,
  Shield,
  Smartphone,
  Sparkles,
  Table2,
  TrendingUp,
  UserCheck,
  UserCog,
  UserPlus,
  BookOpen,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  CalendarPlus,
  CalendarRange,
  Layers,
  Settings,
  SlidersHorizontal,
  Tags,
  Truck,
  ShoppingCart,
  Warehouse,
};

const OPEN_GROUPS_STORAGE_KEY = "ps_sidebar_open_groups_v1";

export function Sidebar({
  groups = [],
  activeSection,
  onSelectSection,
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
  user,
  schoolName = "PowerStudent",
  onLogout,
}) {
  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const saved = localStorage.getItem(OPEN_GROUPS_STORAGE_KEY);
      return saved ? { enquiries: true, assessments: true, students: true, attendance: true, certificates: true, learning: true, communication: true, "fee-management": true, "inventory-management": true, ...JSON.parse(saved) } : { enquiries: true, assessments: true, admissions: true, students: true, attendance: true, certificates: true, academics: true, learning: true, communication: true, "fee-management": true, "inventory-management": true, administration: true };
    } catch {
      return { enquiries: true, assessments: true, admissions: true, students: true, attendance: true, certificates: true, academics: true, learning: true, communication: true, "fee-management": true, "inventory-management": true, administration: true };
    }
  });

  // Automatically expand a collapsible group (and nested submenu) when one of its child routes becomes active
  useEffect(() => {
    const parentGroup = groups.find(
      (g) =>
        g.collapsible &&
        g.items.some(
          (item) =>
            item.id === activeSection ||
            (Array.isArray(item.children) && item.children.some((c) => c.id === activeSection))
        )
    );
    const parentSub = groups
      .flatMap((g) => g.items)
      .find(
        (item) =>
          Array.isArray(item.children) && item.children.some((c) => c.id === activeSection)
      );
    if (parentGroup || parentSub) {
      setOpenGroups((prev) => {
        const next = { ...prev };
        let changed = false;
        if (parentGroup && prev[parentGroup.id] === false) {
          next[parentGroup.id] = true;
          changed = true;
        }
        if (parentSub && prev[parentSub.id] === false) {
          next[parentSub.id] = true;
          changed = true;
        }
        return changed ? next : prev;
      });
    }
  }, [activeSection, groups]);

  useEffect(() => {
    try {
      localStorage.setItem(OPEN_GROUPS_STORAGE_KEY, JSON.stringify(openGroups));
    } catch {
      // ignore storage errors
    }
  }, [openGroups]);

  function toggleGroup(groupId) {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  }

  function handleSelect(id) {
    onSelectSection?.(id);
    onCloseMobile?.();
  }

  const sidebarContent = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          background: "var(--sidebar-bg)",
          color: "var(--sidebar-text)",
          borderRight: "1px solid var(--sidebar-border)",
          width: isCollapsed ? 72 : 260,
          transition: "width 0.18s ease",
          overflow: "hidden",
        }}
      >
        {/* Brand */}
        <div
          style={{
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "space-between",
            gap: 10,
            borderBottom: "1px solid var(--sidebar-border)",
            minHeight: 62,
          }}
        >
          <BrandLogo variant="sidebar" compact={isCollapsed} subtitle={isCollapsed ? "" : schoolName} />
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation"
              style={{
                border: 0,
                background: "rgba(255,255,255,0.1)",
                color: "#ffffff",
                borderRadius: 8,
                width: 32,
                height: 32,
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Workspace navigation" className="ps-sidebar-nav" style={{ flex: 1, padding: "12px 10px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          {groups.map((group, groupIndex) => {
            const isOpen = group.collapsible ? openGroups[group.id] !== false : true;
            return (
              <div
                key={group.id}
                style={{
                  marginBottom: 4,
                  paddingTop: groupIndex > 0 ? 6 : 0,
                  borderTop: groupIndex > 0 ? "1px solid var(--sidebar-border)" : "none",
                }}
              >
                {!isCollapsed && (
                  group.collapsible ? (
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.id)}
                      aria-expanded={isOpen}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 6,
                        padding: "6px 10px 5px",
                        border: 0,
                        background: "transparent",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        color: "var(--sidebar-muted)",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{group.label}</span>
                      <ChevronDown
                        size={13}
                        style={{
                          flexShrink: 0,
                          transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)",
                          transition: "transform 0.15s ease",
                        }}
                      />
                    </button>
                  ) : (
                    <div
                      style={{
                        padding: "6px 10px 5px",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        color: "var(--sidebar-muted)",
                      }}
                    >
                      {group.label}
                    </div>
                  )
                )}

                {isOpen && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    {group.items.map((item) => {
                      const Icon = ICON_MAP[item.icon] || LayoutDashboard;
                      const hasChildren = Array.isArray(item.children) && item.children.length > 0;
                      const isChildActive = hasChildren && item.children.some((c) => activeSection === c.id || (activeSection && activeSection.startsWith(`${item.id}/`)));
                      const isActive = activeSection === item.id;
                      const isSubOpen = hasChildren ? (openGroups[item.id] ?? true) : false;

                      if (hasChildren) {
                        return (
                          <div key={item.id} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (isCollapsed) {
                                  handleSelect(item.children[0].id);
                                } else {
                                  toggleGroup(item.id);
                                }
                              }}
                              title={isCollapsed ? item.label : undefined}
                              aria-expanded={isSubOpen}
                              style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: isCollapsed ? "center" : "space-between",
                                gap: 8,
                                padding: isCollapsed ? "10px" : "9px 11px",
                                border: 0,
                                borderRadius: 9,
                                background: isChildActive && isCollapsed ? "var(--sidebar-active)" : "transparent",
                                color: isChildActive ? "#ffffff" : "#E2ECF8",
                                fontSize: 14,
                                fontWeight: isChildActive ? 600 : 500,
                                cursor: "pointer",
                                textAlign: "left",
                                transition: "background-color 0.14s ease, color 0.14s ease",
                              }}
                              onMouseEnter={(e) => {
                                if (!(isChildActive && isCollapsed)) e.currentTarget.style.background = "var(--sidebar-hover)";
                              }}
                              onMouseLeave={(e) => {
                                if (!(isChildActive && isCollapsed)) e.currentTarget.style.background = "transparent";
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                                <Icon size={18} style={{ flexShrink: 0, color: isChildActive ? "#ffffff" : "var(--sidebar-muted)" }} />
                                {!isCollapsed && (
                                  <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {item.label}
                                  </span>
                                )}
                              </span>
                              {!isCollapsed && (
                                <ChevronDown
                                  size={13}
                                  style={{
                                    flexShrink: 0,
                                    color: "var(--sidebar-muted)",
                                    transform: isSubOpen ? "rotate(0deg)" : "rotate(-90deg)",
                                    transition: "transform 0.15s ease",
                                  }}
                                />
                              )}
                            </button>

                            {!isCollapsed && isSubOpen && (
                              <div style={{ display: "flex", flexDirection: "column", gap: 2, paddingLeft: 18 }}>
                                {item.children.map((child) => {
                                  const ChildIcon = ICON_MAP[child.icon] || LayoutDashboard;
                                  const childActive = activeSection === child.id;
                                  return (
                                    <button
                                      key={child.id}
                                      type="button"
                                      onClick={() => handleSelect(child.id)}
                                      aria-current={childActive ? "page" : undefined}
                                      style={{
                                        width: "100%",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 9,
                                        padding: "7px 10px",
                                        border: 0,
                                        borderRadius: 8,
                                        background: childActive ? "var(--sidebar-active)" : "transparent",
                                        color: childActive ? "#ffffff" : "#D4E2F4",
                                        fontSize: 13.5,
                                        fontWeight: childActive ? 600 : 500,
                                        cursor: "pointer",
                                        textAlign: "left",
                                        transition: "background-color 0.14s ease, color 0.14s ease",
                                      }}
                                      onMouseEnter={(e) => {
                                        if (!childActive) e.currentTarget.style.background = "var(--sidebar-hover)";
                                      }}
                                      onMouseLeave={(e) => {
                                        if (!childActive) e.currentTarget.style.background = "transparent";
                                      }}
                                    >
                                      <ChildIcon size={15} style={{ flexShrink: 0, color: childActive ? "#ffffff" : "var(--sidebar-muted)" }} />
                                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {child.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          title={isCollapsed ? item.label : undefined}
                          aria-current={isActive ? "page" : undefined}
                          style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: isCollapsed ? "center" : "flex-start",
                            gap: 10,
                            padding: isCollapsed ? "10px" : "9px 11px",
                            border: 0,
                            borderRadius: 9,
                            background: isActive ? "var(--sidebar-active)" : "transparent",
                            color: isActive ? "#ffffff" : "#E2ECF8",
                            fontSize: 14,
                            fontWeight: isActive ? 600 : 500,
                            cursor: "pointer",
                            textAlign: "left",
                            transition: "background-color 0.14s ease, color 0.14s ease",
                          }}
                          onMouseEnter={(e) => {
                            if (!isActive) e.currentTarget.style.background = "var(--sidebar-hover)";
                          }}
                          onMouseLeave={(e) => {
                            if (!isActive) e.currentTarget.style.background = "transparent";
                          }}
                        >
                          <Icon size={18} style={{ flexShrink: 0, color: isActive ? "#ffffff" : "var(--sidebar-muted)" }} />
                          {!isCollapsed && (
                            <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {item.label}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile & Logout */}
        <div
          style={{
            padding: 12,
            borderTop: "1px solid var(--sidebar-border)",
            background: "#122C4D",
            display: "flex",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "space-between",
            gap: 8,
          }}
        >
          {!isCollapsed && (
            <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "999px",
                  background: "var(--sidebar-active)",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <UserRound size={16} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#ffffff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {user?.displayName || user?.name || user?.username || "Admin"}
                </div>
                <div style={{ fontSize: 12, color: "var(--sidebar-muted)" }}>
                  {user?.role === "SUPER_ADMIN" ? "Super Admin" : user?.role === "TEACHER" ? "Teacher" : "School Admin"}
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            style={{
              width: 34,
              height: 34,
              padding: 0,
              flexShrink: 0,
              border: "1px solid var(--sidebar-border)",
              borderRadius: 8,
              background: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="ps-desktop-sidebar" style={{ flexShrink: 0 }}>
        {sidebarContent(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="ps-drawer-backdrop"
          style={{ justifyContent: "flex-start" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile?.();
          }}
        >
          <aside aria-label="Mobile navigation" style={{ height: "100%" }}>
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
