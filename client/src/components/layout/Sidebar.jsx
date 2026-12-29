import React, { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  BellRing,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  CircleDollarSign,
  FilePlus2,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { BrandLogo } from "../BrandLogo.jsx";

const ICON_MAP = {
  Award,
  BarChart3,
  BellRing,
  LayoutDashboard,
  Users,
  WalletCards,
  ReceiptText,
  ClipboardCheck,
  ClipboardList,
  CircleDollarSign,
  FilePlus2,
  FileSpreadsheet,
  MessageSquare,
  UserCheck,
  UserPlus,
  BookOpen,
  Building2,
  Calendar,
  Layers,
  Settings,
  SlidersHorizontal,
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
      return saved ? { enquiries: true, "fee-management": true, ...JSON.parse(saved) } : { enquiries: true, admissions: true, academics: true, "fee-management": true, administration: true };
    } catch {
      return { enquiries: true, admissions: true, academics: true, "fee-management": true, administration: true };
    }
  });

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
                        padding: "6px 10px 5px",
                        border: 0,
                        background: "transparent",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        color: "var(--sidebar-muted)",
                        cursor: "pointer",
                      }}
                    >
                      <span>{group.label}</span>
                      <ChevronDown
                        size={13}
                        style={{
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
                      const isActive = activeSection === item.id;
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
                  {user?.username || "Admin"}
                </div>
                <div style={{ fontSize: 12, color: "var(--sidebar-muted)" }}>
                  {user?.role === "SUPER_ADMIN" ? "Super Admin" : "School Admin"}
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
