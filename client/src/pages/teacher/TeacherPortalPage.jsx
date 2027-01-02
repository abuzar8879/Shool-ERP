import React, { useMemo } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppShell } from "../../layouts/AppShell.jsx";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_SCHOOL } from "../../data/mockDemoData.js";
import { DEFAULT_TEACHER_SCOPE, getDemoTeacherContext, getTeacherIdentityContext } from "../../data/teacherIdentityService.js";
import { TEACHER_NAV_GROUPS, TEACHER_PAGE_ROUTES, TEACHER_PROFILE_ROUTES } from "./teacherNavigation.js";
import TeacherDashboardPage from "./TeacherDashboardPage.jsx";

const DEMO_SCOPE = DEFAULT_TEACHER_SCOPE;
const ACTIVE_BRANCH = MOCK_BRANCHES.find((branch) => branch.id === DEMO_SCOPE.branchId) || MOCK_BRANCHES[0];
const ACTIVE_YEAR = MOCK_ACADEMIC_YEARS.find((year) => year.id === DEMO_SCOPE.academicYearId) || MOCK_ACADEMIC_YEARS[0];

function PortalPage({ title, teacher, logout, demoMode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname.replace(/^\/teacher-portal\/?/, "").split("/")[0] || "dashboard";
  const activeSchool = useMemo(() => ({ ...MOCK_SCHOOL, id: "default-school" }), []);
  const user = useMemo(() => ({
    ...(teacher || {}),
    username: teacher?.displayName || "Teacher Demo",
    displayName: teacher?.displayName || "Teacher Demo",
    role: "TEACHER",
    photoUrl: teacher?.photoUrl || "",
  }), [teacher]);

  return (
    <AppShell
      navGroups={TEACHER_NAV_GROUPS}
      activeSection={currentPath}
      onSelectSection={(path) => navigate(`/teacher-portal/${path}`)}
      activeSchool={activeSchool}
      schools={[activeSchool]}
      activeSchoolId={activeSchool.id}
      branches={ACTIVE_BRANCH ? [ACTIVE_BRANCH] : []}
      activeBranchId={ACTIVE_BRANCH?.id || ""}
      years={ACTIVE_YEAR ? [ACTIVE_YEAR] : []}
      activeYearId={ACTIVE_YEAR?.id || ""}
      user={user}
      onLogout={logout}
      profileName={user.displayName}
      profileInitials={user.initials || "T"}
      profileRole={demoMode ? "Teacher · Development-only demo" : "Teacher"}
      logoutLabel="Logout"
      notificationFallbackPath="/teacher-portal/notifications"
      profileActions={[
        { label: "My Profile", path: "/teacher-portal/my-profile" },
        { label: "Change Password", path: "/teacher-portal/change-password" },
      ]}
    >
      {currentPath === "dashboard" ? <TeacherDashboardPage teacher={teacher} /> : <div className="page-heading" style={{ marginBottom: 0 }}>
        <div>
          <h1>{title}</h1>
          {!teacher?.linked && (
            <p role="status" style={{ marginTop: 8, color: "var(--text-muted)" }}>
              Your teacher profile is not linked to an HRMS employee yet. HR profile information is unavailable.
            </p>
          )}
        </div>
      </div>}
    </AppShell>
  );
}

export default function TeacherPortalPage({ teacherIdentity = null, demoMode = false, onLogout = null }) {
  const navigate = useNavigate();
  const demoTeacher = useMemo(() => getDemoTeacherContext(DEMO_SCOPE), []);
  const teacher = useMemo(() => {
    if (teacherIdentity?.teacherId || teacherIdentity?.id) {
      return getTeacherIdentityContext(teacherIdentity.teacherId || teacherIdentity.id, DEMO_SCOPE);
    }
    return demoTeacher;
  }, [teacherIdentity, demoTeacher]);
  const logout = onLogout || (() => navigate("/login", { replace: true }));
  const routes = [...TEACHER_PAGE_ROUTES, ...TEACHER_PROFILE_ROUTES];

  return (
    <Routes>
      <Route path="/teacher-portal" element={<Navigate to="/teacher-portal/dashboard" replace />} />
      {routes.map(({ path, title }) => (
        <Route key={path} path={`/teacher-portal/${path}`} element={<PortalPage title={title} teacher={teacher} logout={logout} demoMode={demoMode} />} />
      ))}
      <Route path="*" element={<Navigate to="/teacher-portal/dashboard" replace />} />
    </Routes>
  );
}
