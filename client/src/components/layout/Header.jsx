import React, { useEffect, useRef, useState } from "react";
import { Building2, Calendar, ChevronDown, LogOut, MapPin, Menu, PanelLeft, UserRound } from "lucide-react";
import { NotificationBell } from "../communication/NotificationBell.jsx";

export function Header({
  activeSchool,
  schools = [],
  activeSchoolId = "",
  onChangeSchool,
  branches = [],
  activeBranchId = "",
  onChangeBranch,
  years = [],
  activeYearId = "",
  onChangeYear,
  user,
  onToggleSidebar,
  onOpenMobileMenu,
  onLogout,
  onNavigate,
  notifications = [],
  profileActions = [],
  profileName = "",
  profileInitials = "",
  profileRole = "",
  logoutLabel = "Sign out",
  notificationFallbackPath = "/workspace/communication/history",
}) {
  void notifications;
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function onOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const activeBranches = branches.filter((b) => b.status === "ACTIVE");
  const displayName = profileName || user?.displayName || user?.username || "Admin";
  const displayRole = profileRole || (user?.role === "SUPER_ADMIN" ? "Super Admin" : user?.role === "TEACHER" ? "Teacher" : "School Admin");

  return (
    <header
      ref={menuRef}
        style={{
          height: 62,
          background: "#ffffff",
          borderBottom: "1px solid var(--border)",
          padding: "0 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          position: "sticky",
          top: 0,
          zIndex: 30,
        }}
    >
      {/* Left: Sidebar Toggle + School Logo & Name */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="ps-btn ps-btn-sm ps-mobile-menu-btn"
          aria-label="Open menu"
          style={{ width: 36, height: 36, padding: 0 }}
        >
          <Menu size={18} />
        </button>

        <button
          type="button"
          onClick={onToggleSidebar}
          className="ps-btn ps-btn-sm ps-desktop-toggle-btn"
          aria-label="Toggle sidebar"
          title="Collapse or expand sidebar"
          style={{ width: 36, height: 36, padding: 0 }}
        >
          <PanelLeft size={17} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "var(--primary-soft)",
              border: "1px solid var(--primary-light)",
              color: "var(--primary)",
              display: "grid",
              placeItems: "center",
              overflow: "hidden",
              flexShrink: 0,
            }}
          >
            {activeSchool?.logoUrl || activeSchool?.logoPath ? (
              <img src={activeSchool.logoUrl || activeSchool.logoPath} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            ) : (
              <Building2 size={16} />
            )}
          </div>
          <span style={{ fontWeight: 700, fontSize: 15, color: "var(--heading)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {activeSchool?.name || "PowerStudent ERP"}
          </span>
        </div>
      </div>

      {/* Right: School/Branch Selector, Academic Year Selector, Notifications, Profile */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        {schools.length > 1 && (
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid var(--border)", borderRadius: 9, padding: "5px 10px", background: "var(--surface-secondary)" }}>
            <Building2 size={14} style={{ color: "var(--primary)" }} />
            <select
              aria-label="Active school"
              value={activeSchoolId}
              onChange={(e) => onChangeSchool?.(e.target.value)}
              style={{ border: 0, outline: 0, background: "transparent", fontSize: 13.5, fontWeight: 500, color: "var(--heading)", cursor: "pointer" }}
            >
              <option value="">Select school</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
        )}

        {activeBranches.length > 0 && (
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid var(--border)", borderRadius: 9, padding: "5px 10px", background: "var(--surface-secondary)" }}>
            <MapPin size={14} style={{ color: "var(--primary)" }} />
            <select
              aria-label="Active branch"
              value={activeBranchId}
              onChange={(e) => onChangeBranch?.(e.target.value)}
              style={{ border: 0, outline: 0, background: "transparent", fontSize: 13.5, fontWeight: 500, color: "var(--heading)", cursor: "pointer" }}
            >
              {activeBranches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        )}

        {activeSchool && years.length > 0 && (
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, border: "1px solid var(--border)", borderRadius: 9, padding: "5px 10px", background: "var(--surface-secondary)" }}>
            <Calendar size={14} style={{ color: "var(--primary)" }} />
            <select
              aria-label="Academic year"
              value={activeYearId}
              onChange={(e) => onChangeYear?.(e.target.value)}
              style={{ border: 0, outline: 0, background: "transparent", fontSize: 13.5, fontWeight: 500, color: "var(--heading)", cursor: "pointer" }}
            >
              <option value="">Select year</option>
              {years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}{y.isActive ? " · Active" : ""}
                </option>
              ))}
            </select>
          </label>
        )}

        {/* Notifications */}
        <NotificationBell
          mode="STAFF"
          recipientId={user?.id || ""}
          user={user}
          scope={{
            schoolId: activeSchoolId || activeSchool?.id || "default-school",
            branchId: activeBranchId || "main-campus",
            academicYearId: activeYearId || "ay-2026-27",
          }}
          onOpenAll={() => onNavigate?.(notificationFallbackPath)}
          onSelectNotification={(n) => {
            if (n?.targetPath) onNavigate?.(n.targetPath);
            else onNavigate?.(notificationFallbackPath);
          }}
        />

        {/* User Profile Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 10px 4px 5px",
              border: "1px solid var(--border)",
              borderRadius: "999px",
              background: "#fff",
              cursor: "pointer",
              fontSize: 13.5,
              fontWeight: 500,
              color: "var(--text-primary)",
            }}
          >
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: "999px",
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "grid",
                placeItems: "center",
              }}
            >
              {user?.photoUrl ? (
                <img src={user.photoUrl} alt="" style={{ width: "100%", height: "100%", borderRadius: "999px", objectFit: "cover" }} />
              ) : profileInitials ? (
                <span style={{ fontSize: 11, fontWeight: 700 }}>{profileInitials}</span>
              ) : (
                <UserRound size={14} />
              )}
            </span>
            <span className="ps-hide-mobile">{displayName}</span>
            <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />
          </button>

          {profileOpen && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 6px)",
                width: 210,
                background: "#fff",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                boxShadow: "var(--shadow-md)",
                padding: 8,
                zIndex: 45,
              }}
            >
              <div style={{ padding: "6px 10px", borderBottom: "1px solid var(--border)", marginBottom: 6 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{displayName}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {displayRole}
                </div>
              </div>
              {profileActions.map((action) => (
                <button
                  key={action.path || action.label}
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    if (action.path) onNavigate?.(action.path);
                    action.onClick?.();
                  }}
                  className="ps-btn ps-btn-ghost ps-btn-sm"
                  style={{ width: "100%", justifyContent: "flex-start" }}
                >
                  {action.label}
                </button>
              ))}
              <button
                type="button"
                onClick={onLogout}
                className="ps-btn ps-btn-ghost ps-btn-sm"
                style={{ width: "100%", justifyContent: "flex-start", color: "var(--red-700)" }}
              >
                <LogOut size={14} /> {logoutLabel}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
