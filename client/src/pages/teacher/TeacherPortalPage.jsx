import React, { useMemo } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppShell } from "../../layouts/AppShell.jsx";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_SCHOOL } from "../../data/mockDemoData.js";
import { getAllTeachers } from "../../data/teacherStore.js";
import { getAllocationsByTeacher } from "../../data/subjectTeacherAllocationStore.js";
import { TEACHER_NAV_GROUPS, TEACHER_PAGE_ROUTES, TEACHER_PROFILE_ROUTES } from "./teacherNavigation.js";

const DEMO_SCOPE = { branchId: "main-campus", academicYearId: "ay-2026-27" };
const ACTIVE_BRANCH = MOCK_BRANCHES.find((branch) => branch.id === DEMO_SCOPE.branchId) || MOCK_BRANCHES[0];
const ACTIVE_YEAR = MOCK_ACADEMIC_YEARS.find((year) => year.id === DEMO_SCOPE.academicYearId) || MOCK_ACADEMIC_YEARS[0];

function getDemoTeacher() {
  const teachers = getAllTeachers({ branchId: DEMO_SCOPE.branchId, activeOnly: true });
  return teachers.find((teacher) => getAllocationsByTeacher(teacher.id, DEMO_SCOPE).length > 0) || teachers[0] || null;
}

function PortalPage({ title, teacher, logout, demoMode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname.replace(/^\/teacher-portal\/?/, "").split("/")[0] || "dashboard";
  const activeSchool = useMemo(() => ({ ...MOCK_SCHOOL, id: "default-school" }), []);
  const user = useMemo(() => ({
    ...teacher,
    username: teacher?.name || "Teacher Demo",
    displayName: teacher?.name || "Teacher Demo",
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
      profileInitials={user.initials || getInitials(user.displayName)}
      profileRole={demoMode ? "Teacher · Development-only demo" : "Teacher"}
      logoutLabel="Logout"
      notificationFallbackPath="/teacher-portal/notifications"
      profileActions={[
        { label: "My Profile", path: "/teacher-portal/my-profile" },
        { label: "Change Password", path: "/teacher-portal/change-password" },
      ]}
    >
      <div className="page-heading" style={{ marginBottom: 0 }}>
        <div><h1>{title}</h1></div>
      </div>
    </AppShell>
  );
}

function getInitials(name = "") {
  return String(name).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "T";
}

export default function TeacherPortalPage({ teacherIdentity = null, demoMode = false, onLogout = null }) {
  const navigate = useNavigate();
  const demoTeacher = useMemo(getDemoTeacher, []);
  const teacher = teacherIdentity || demoTeacher;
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
