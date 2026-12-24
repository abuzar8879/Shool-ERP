import React, { useEffect, useRef, useState } from "react";
import { Bell, Building2, Calendar, ChevronDown, LogOut, MapPin, Menu, PanelLeft, UserRound } from "lucide-react";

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
  notifications = [],
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function onOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    const activeBranches = branches.filter((b) => b.status === "ACTIVE");

  return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const activeBranches = branches.filter((b) => b.status === "ACTIVE");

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
        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="ps-btn ps-btn-sm"
            style={{ width: 36, height: 36, padding: 0, position: "relative" }}
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
          >
            <Bell size={16} />
            {notifications.length > 0 && (
              <span style={{ position: "absolute", top: 6, right: 7, width: 7, height: 7, borderRadius: "999px", background: "#ef4444" }} />
            )}
          </button>
          {notifOpen && (
            <div
              style={{
                position: "absolute",
                right: 0,
                top: "calc(100% + 6px)",
                width: 280,
                background: "#fff",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                boxShadow: "var(--shadow-md)",
                padding: 12,
                zIndex: 45,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Notifications</div>
              {notifications.length === 0 ? (
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>No new notifications.</div>
              ) : (
                notifications.map((n, i) => (
                  <div key={i} style={{ fontSize: 13, padding: "6px 0", borderTop: i ? "1px solid var(--border)" : 0 }}>
                    {n}
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div style={{ position: "relative" }}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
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
              <UserRound size={14} />
            </span>
            <span className="ps-hide-mobile">{user?.username || "Admin"}</span>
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
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{user?.username}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {user?.role === "SUPER_ADMIN" ? "Super Admin" : "School Admin"}
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="ps-btn ps-btn-ghost ps-btn-sm"
                style={{ width: "100%", justifyContent: "flex-start", color: "var(--red-700)" }}
              >
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
