import React, { useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { LoaderCircle } from "lucide-react";
import { AppShell } from "../../layouts/AppShell.jsx";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_SCHOOL } from "../../data/mockDemoData.js";
import { DEFAULT_TEACHER_SCOPE, getTeacherDemoResolutionDiagnostics } from "../../data/teacherIdentityService.js";
import { getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { resolveTeacherPortalIdentity } from "../../data/teacherPortalSession.js";
import { TEACHER_NAV_GROUPS, TEACHER_PAGE_ROUTES, TEACHER_PROFILE_ROUTES } from "./teacherNavigation.js";
import TeacherDashboardPage from "./TeacherDashboardPage.jsx";
import TeacherAssignedClassesPage from "./TeacherAssignedClassesPage.jsx";
import TeacherStudentDirectoryPage from "./TeacherStudentDirectoryPage.jsx";
import TeacherStudentProgressPage from "./TeacherStudentProgressPage.jsx";
import TeacherDailyAttendancePage from "./TeacherDailyAttendancePage.jsx";
import TeacherPeriodWiseAttendancePage from "./TeacherPeriodWiseAttendancePage.jsx";
import TeacherAttendanceHistoryPage from "./TeacherAttendanceHistoryPage.jsx";
import TeacherCorrectionRequestsPage from "./TeacherCorrectionRequestsPage.jsx";
import TeacherStudentLeavePage from "./TeacherStudentLeavePage.jsx";
import TeacherMyTimetablePage from "./TeacherMyTimetablePage.jsx";
import TeacherClassTimetablePage from "./TeacherClassTimetablePage.jsx";
import TeacherSubstitutionDutiesPage from "./TeacherSubstitutionDutiesPage.jsx";

function PortalPage({ title, teacher, accessContext, logout, demoMode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname.replace(/^\/teacher-portal\/?/, "").split("/")[0] || "dashboard";
  const activeSchool = useMemo(() => ({ ...MOCK_SCHOOL, id: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId }), [accessContext?.schoolId, teacher?.schoolId]);
  const activeBranch = MOCK_BRANCHES.find((branch) => branch.id === (accessContext?.branchId || teacher?.branchId)) || null;
  const activeYear = MOCK_ACADEMIC_YEARS.find((year) => year.id === (accessContext?.academicYearId || teacher?.academicYearId)) || null;
  const user = useMemo(() => ({
    ...(teacher || {}),
    username: teacher?.displayName || teacher?.name || (demoMode ? "Teacher demo unavailable" : "Teacher identity unavailable"),
    displayName: teacher?.displayName || teacher?.name || (demoMode ? "Teacher demo unavailable" : "Teacher identity unavailable"),
    role: "TEACHER",
    photoUrl: teacher?.photoUrl || "",
  }), [teacher, demoMode]);

  return (
    <AppShell
      navGroups={TEACHER_NAV_GROUPS}
      activeSection={currentPath}
      onSelectSection={(path) => navigate(`/teacher-portal/${path}`)}
      activeSchool={activeSchool}
      schools={[activeSchool]}
      activeSchoolId={activeSchool.id}
      branches={activeBranch ? [activeBranch] : []}
      activeBranchId={activeBranch?.id || ""}
      years={activeYear ? [activeYear] : []}
      activeYearId={activeYear?.id || ""}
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
      {currentPath === "dashboard" ? (
        <TeacherDashboardPage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "assigned-classes" ? (
        <TeacherAssignedClassesPage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "student-directory" ? (
        <TeacherStudentDirectoryPage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "student-progress" ? (
        <TeacherStudentProgressPage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "daily-attendance" ? (
        <TeacherDailyAttendancePage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "period-wise-attendance" ? (
        <TeacherPeriodWiseAttendancePage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "attendance-history" ? (
        <TeacherAttendanceHistoryPage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "correction-requests" ? (
        <TeacherCorrectionRequestsPage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "student-leave-applications" ? (
        <TeacherStudentLeavePage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "my-timetable" ? (
        <TeacherMyTimetablePage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "class-timetable" ? (
        <TeacherClassTimetablePage teacher={teacher} accessContext={accessContext} />
      ) : currentPath === "substitution-duties" ? (
        <TeacherSubstitutionDutiesPage teacher={teacher} accessContext={accessContext} />
      ) : (
        <div className="page-heading" style={{ marginBottom: 0 }}>
          <div>
            <h1>{title}</h1>
            {!teacher?.linked && (
              <p role="status" style={{ marginTop: 8, color: "var(--text-muted)" }}>
                Your teacher profile is not linked to an HRMS employee yet. HR profile information is unavailable.
              </p>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default function TeacherPortalPage({ teacherIdentity = null, demoMode = false, onLogout = null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const identityKey = teacherIdentity?.teacherId || teacherIdentity?.id || "";
  const identityScope = useMemo(() => ({
    schoolId: teacherIdentity?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
    branchId: teacherIdentity?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
    academicYearId: teacherIdentity?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId,
  }), [teacherIdentity?.schoolId, teacherIdentity?.branchId, teacherIdentity?.academicYearId]);
  const [identityState, setIdentityState] = useState({ status: "loading", teacher: null, diagnostics: null });
  useEffect(() => {
    let active = true;
    setIdentityState({ status: "loading", teacher: null });
    Promise.resolve().then(() => {
      const teacher = resolveTeacherPortalIdentity({
        pathname: location.pathname,
        isDevelopment: import.meta.env.DEV,
        demoMode,
        teacherIdentity,
        scope: identityScope,
      });
      const diagnostics = demoMode && !teacher ? getTeacherDemoResolutionDiagnostics(identityScope) : null;
      if (active) setIdentityState({ status: "resolved", teacher, diagnostics });
    }).catch(() => {
      if (active) setIdentityState({
        status: "resolved",
        teacher: null,
        diagnostics: demoMode ? {
          demoSession: "resolution threw before a teacher context was returned",
          teacherRecord: "not confirmed",
          employeeLink: "not confirmed",
          allocationCount: 0,
          scope: identityScope,
          result: "Identity initialization raised an exception. Check the browser console for its stack trace.",
        } : null,
      });
    });
    return () => { active = false; };
  }, [identityKey, identityScope, demoMode, location.pathname, teacherIdentity]);
  const teacher = identityState.teacher;
  const accessContext = useMemo(() => teacher
    ? getTeacherAccessContext(teacher.teacherId, {
        schoolId: teacher.schoolId,
        branchId: teacher.branchId,
        academicYearId: teacher.academicYearId,
      })
    : null, [teacher]);
  const logout = onLogout || (() => navigate("/login", { replace: true }));
  const routes = [...TEACHER_PAGE_ROUTES, ...TEACHER_PROFILE_ROUTES];

  if (identityState.status === "loading") return <div className="loading-screen" role="status"><span className="loader-mark"><LoaderCircle className="spin" size={18} /></span> Resolving teacher identity…</div>;
  if (!teacher && demoMode) return <div className="error-screen" role="alert">
    <div className="auth-card-icon"><LoaderCircle size={20} /></div>
    <h2>Teacher demo identity could not be resolved</h2>
    <p>The development demo stayed behind its normal teacher access checks.</p>
    <section style={{ width: "min(100%, 520px)", textAlign: "left", border: "1px solid #dce5e2", borderRadius: 10, padding: 16, background: "#fff" }} aria-label="Development identity diagnostics">
      <strong>Development identity diagnostics</strong>
      <dl style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: "8px 12px", fontSize: 13, lineHeight: 1.45, marginBottom: 0 }}>
        <dt>Demo session</dt><dd>{identityState.diagnostics?.demoSession || "Unavailable"}</dd>
        <dt>Teacher record</dt><dd>{identityState.diagnostics?.teacherRecord || "Unavailable"}</dd>
        <dt>HRMS link</dt><dd>{identityState.diagnostics?.employeeLink || "Unavailable"}</dd>
        <dt>Matching allocations</dt><dd>{identityState.diagnostics?.allocationCount ?? "Unavailable"}</dd>
        <dt>Scope</dt><dd>{identityState.diagnostics ? `${identityState.diagnostics.scope.schoolId} · ${identityState.diagnostics.scope.branchId} · ${identityState.diagnostics.scope.academicYearId}` : "Unavailable"}</dd>
        <dt>Resolution result</dt><dd>{identityState.diagnostics?.result || "No diagnostic result returned."}</dd>
      </dl>
    </section>
    <p className="muted">If this appears, copy the diagnostics and the first console error and send them with the browser URL.</p>
  </div>;

  return (
    <Routes>
      <Route path="/teacher-portal" element={<Navigate to="/teacher-portal/dashboard" replace />} />
      {routes.map(({ path, title }) => (
        <Route key={path} path={`/teacher-portal/${path}`} element={<PortalPage title={title} teacher={teacher} accessContext={accessContext} logout={logout} demoMode={demoMode} />} />
      ))}
      <Route path="*" element={<Navigate to="/teacher-portal/dashboard" replace />} />
    </Routes>
  );
}
