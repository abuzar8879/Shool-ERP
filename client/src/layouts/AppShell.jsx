import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar.jsx";
import { Header } from "../components/layout/Header.jsx";

const COLLAPSED_STORAGE_KEY = "ps_sidebar_collapsed_v1";

export function AppShell({
  navGroups = [],
  activeSection,
  onSelectSection,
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
  onLogout,
  notifications = [],
  profileActions = [],
  profileName = "",
  profileInitials = "",
  profileRole = "",
  logoutLabel = "Sign out",
  notificationFallbackPath = "/workspace/communication/history",
  children,
}) {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSED_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  return (
    <div style={{ display: "flex", minHeight: "100vh", width: "100%", background: "var(--bg-workspace)" }}>
      <Sidebar
        groups={navGroups}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        user={user}
        schoolName={activeSchool?.name || "School ERP"}
        onLogout={onLogout}
      />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <Header
          activeSchool={activeSchool}
          schools={schools}
          activeSchoolId={activeSchoolId}
          onChangeSchool={onChangeSchool}
          branches={branches}
          activeBranchId={activeBranchId}
          onChangeBranch={onChangeBranch}
          years={years}
          activeYearId={activeYearId}
          onChangeYear={onChangeYear}
          user={user}
          onToggleSidebar={() => setCollapsed((v) => !v)}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={onLogout}
          onNavigate={(path) => navigate(path)}
          notifications={notifications}
          profileActions={profileActions}
          profileName={profileName}
          profileInitials={profileInitials}
          profileRole={profileRole}
          logoutLabel={logoutLabel}
          notificationFallbackPath={notificationFallbackPath}
        />

        <main style={{ flex: 1, width: "100%", padding: "24px 28px" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
