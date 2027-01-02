import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { PublicNav } from "./PublicSite.jsx";
import { BrandLogo } from "./components/BrandLogo.jsx";
import "./parent.css";
import { ArrowRight, CircleHelp, GraduationCap, LoaderCircle, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { request } from "./utils/api.js";
import { isDevelopmentTeacherPortalPath } from "./data/teacherPortalRoute.js";
import {
  clearActiveDemoStudentSession,
  getActiveDemoStudentSession,
  loginDemoStudentRemote,
  setActiveDemoStudentSession,
  syncDemoStoreWithServer,
} from "./data/demoApplicationStore.js";

const PublicAdmissionPage = lazy(() => import("./StageTwo.jsx").then((m) => ({ default: m.PublicAdmissionPage })));
const PublicHome = lazy(() => import("./PublicSite.jsx").then((m) => ({ default: m.PublicHome })));
const PublicAbout = lazy(() => import("./PublicSite.jsx").then((m) => ({ default: m.PublicAbout })));
const PublicInquiry = lazy(() => import("./PublicSite.jsx").then((m) => ({ default: m.PublicInquiry })));
const PublicRegistration = lazy(() => import("./PublicSite.jsx").then((m) => ({ default: m.PublicRegistration })));
const WorkspacePage = lazy(() => import("./pages/WorkspacePage.jsx"));
const ParentPortalPage = lazy(() => import("./pages/ParentPortalPage.jsx"));
const SuperAdminPage = lazy(() => import("./pages/SuperAdminPage.jsx"));
const ForcePasswordChange = lazy(() => import("./pages/SuperAdminPage.jsx").then((m) => ({ default: m.ForcePasswordChange })));
const ApplicationFormViewPage = lazy(() => import("./pages/ApplicationFormViewPage.jsx"));
const StudentRegistrationPage = lazy(() => import("./pages/StudentRegistrationPage.jsx"));
const OfflineAddStudentPage = lazy(() => import("./pages/OfflineAddStudentPage.jsx"));
const StudentFeePaymentPage = lazy(() => import("./pages/StudentFeePaymentPage.jsx"));
const FeeReceiptDocumentPage = lazy(() => import("./pages/FeeReceiptDocumentPage.jsx"));
const TeacherPortalPage = lazy(() => import("./pages/teacher/TeacherPortalPage.jsx"));

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function Button({ children, onClick, variant = "primary", type = "button", disabled = false, className = "" }) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`button button-${variant} ${className}`}>
      {children}
    </button>
  );
}

class WorkspaceBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <main className="error-screen">
          <div className="auth-card-icon"><CircleHelp size={20} /></div>
          <h2>The workspace hit a display error</h2>
          <p>{this.state.error.message}</p>
          <p className="muted">Reload the page. If it continues, sign out and back in.</p>
          <Button onClick={() => window.location.reload()}>Reload workspace</Button>
        </main>
      );
    }
    return this.props.children;
  }
}

function AuthScreen({ setupRequired, onSuccess, onOpenTeacherDemo }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!setupRequired) {
        const demoStudent = await loginDemoStudentRemote(username, password);
        if (demoStudent) {
          setActiveDemoStudentSession(demoStudent);
          await onSuccess({ ...demoStudent, role: "PARENT_STUDENT", isDemoStudent: true });
          return;
        }
      }
      const account = await request(setupRequired ? "/api/auth/setup" : "/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      await onSuccess(account);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout">
      <aside className="auth-aside">
        <BrandLogo variant="sidebar" subtitle="School ERP" />
        <div className="auth-aside-copy">
          <span className="eyebrow eyebrow-light"><Sparkles size={13} /> SCHOOL ADMISSIONS</span>
          <h1>Make school<br />admissions feel<br /><em>effortless.</em></h1>
          <p>A focused workspace for school setup, enquiries, applications, document verification, and fee receipts.</p>
        </div>
        <div className="aside-foot"><ShieldCheck size={15} /> Secure role-based access</div>
        <div className="auth-orbit orbit-one" />
        <div className="auth-orbit orbit-two" />
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-card-icon"><UserRound size={20} /></div>
          <div className="eyebrow">PORTAL SIGN IN</div>
          <h2>{setupRequired ? "Set up your presenter login" : "Welcome back"}</h2>
          <p className="auth-intro">
            {setupRequired
              ? "Create the first account for this empty database. This creates a login only—no schools or sample records are added."
              : "Sign in to manage school settings and admissions."}
          </p>
          <form onSubmit={submit} className="stack-form">
            <Field label="Username">
              <input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Choose a username" minLength={3} required />
            </Field>
            <Field label="Password" hint={setupRequired ? "Use at least 10 characters." : undefined}>
              <input autoComplete={setupRequired ? "new-password" : "current-password"} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={setupRequired ? "At least 10 characters" : "Your password"} minLength={setupRequired ? 10 : 1} required />
            </Field>
            {error && <div className="alert alert-error">{error}</div>}
            <Button type="submit" disabled={busy} className="button-full">
              {busy ? <LoaderCircle className="spin" size={16} /> : <>{setupRequired ? "Create presenter account" : "Sign in"}<ArrowRight size={16} /></>}
            </Button>
          </form>
          {import.meta.env.DEV && (
            <Button type="button" variant="secondary" className="button-full" onClick={onOpenTeacherDemo}>
              Open development-only Teacher Portal demo <ArrowRight size={16} />
            </Button>
          )}
          <div className="auth-note"><ShieldCheck size={15} /> Enquiries are public. School Admin and Parent/Student accounts see only their permitted records.</div>
        </div>
        <div className="auth-copyright">POWERSTUDENT ERP</div>
      </section>
    </main>
  );
}

const PageLoader = (
  <div className="loading-screen">
    <span className="loader-mark"><GraduationCap size={22} /></span>
    <LoaderCircle className="spin" size={17} /> Loading…
  </div>
);

function App() {
  const location = useLocation();
  const [authState, setAuthState] = useState(null);
  const [presenter, setPresenter] = useState(null);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeSchoolId, setActiveSchoolId] = useState("");
  const [activeYearId, setActiveYearId] = useState("");
  const [activeClassId, setActiveClassId] = useState("");
  const navigate = useNavigate();

  const load = useCallback(async () => {
    if (
      location.pathname.startsWith("/apply/") ||
      location.pathname.startsWith("/application-form/") ||
      location.pathname === "/register-student" ||
      isDevelopmentTeacherPortalPath(location.pathname, import.meta.env.DEV) ||
      ["/", "/about", "/inquiry", "/register"].includes(location.pathname)
    ) {
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const state = await request("/api/auth/state");
      setAuthState(state);
      if (!state.setupRequired) {
        try {
          const me = await request("/api/auth/me");
          setPresenter(me);
          if (me.role === "SUPER_ADMIN") setSchools(await request("/api/schools"));
          else if (me.role === "SCHOOL_ADMIN") setSchools([await request("/api/my-school")]);
          else setSchools([]);
        } catch (error) {
          if (!["Sign in required.", "Your sign-in has expired. Sign in again."].includes(error.message)) throw error;
          setPresenter(null);
          setSchools([]);
        }
      } else {
        setPresenter(null);
        setSchools([]);
      }
    } catch (error) {
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    // Sync any browser-local student accounts/applications (e.g., already registered students) with the server store
    // so login works seamlessly across Incognito windows, tabs, and browsers.
    syncDemoStoreWithServer();
  }, []);

  useEffect(() => {
    const selectedSchool = schools.find((s) => s.id === activeSchoolId);
    if (!selectedSchool) {
      const next = schools[0];
      setActiveSchoolId(next?.id || "");
      setActiveYearId(next?.years?.find((y) => y.isActive)?.id || next?.years?.[0]?.id || "");
      setActiveClassId("");
      return;
    }
    if (!(selectedSchool.years || []).some((year) => year.id === activeYearId)) {
      setActiveYearId((selectedSchool.years || []).find((year) => year.isActive)?.id || selectedSchool.years?.[0]?.id || "");
    }
    if (!(selectedSchool.classes || []).some((item) => item.id === activeClassId)) setActiveClassId("");
  }, [schools, activeSchoolId, activeYearId, activeClassId]);

  const activeSchool = useMemo(() => schools.find((s) => s.id === activeSchoolId) || null, [schools, activeSchoolId]);
  const years = activeSchool?.years || [];
  const classes = activeSchool?.classes || [];
  const activeYear = years.find((y) => y.id === activeYearId) || null;
  const activeClass = classes.find((c) => c.id === activeClassId) || null;

  async function refresh() {
    const list = presenter?.role === "SUPER_ADMIN" ? await request("/api/schools") : presenter?.role === "SCHOOL_ADMIN" ? [await request("/api/my-school")] : [];
    setSchools(list);
  }

  async function logout() {
    await request("/api/auth/session", { method: "DELETE" });
    setPresenter(null);
    navigate("/login");
  }

  if (location.pathname.startsWith("/application-form/")) {
    return (
      <Suspense fallback={PageLoader}>
        <Routes>
          <Route path="/application-form/:applicationId" element={<ApplicationFormViewPage />} />
        </Routes>
      </Suspense>
    );
  }
  if (location.pathname === "/parent-portal") {
    const demoSession = getActiveDemoStudentSession();
    return (
      <Suspense fallback={PageLoader}>
        <ParentPortalPage
          presenter={demoSession || { username: "2627101", role: "PARENT_STUDENT" }}
          demoStudentSession={demoSession}
          logout={() => {
            clearActiveDemoStudentSession();
            navigate("/login");
          }}
        />
      </Suspense>
    );
  }
  if (location.pathname === "/register-student" || location.pathname.startsWith("/apply/")) {
    const fromParam = new URLSearchParams(location.search).get("from");
    const offlineAdmin = new URLSearchParams(location.search).get("offline") === "1";
    return (
      <Suspense fallback={PageLoader}>
        {offlineAdmin ? <OfflineAddStudentPage /> : <StudentRegistrationPage fromWorkspace={fromParam === "workspace"} fromParent={fromParam === "parent"} />}
      </Suspense>
    );
  }
  if (location.pathname === "/") return <Suspense fallback={PageLoader}><PublicHome /></Suspense>;
  if (location.pathname === "/about") return <Suspense fallback={PageLoader}><PublicAbout /></Suspense>;
  if (location.pathname === "/inquiry") return <Suspense fallback={PageLoader}><PublicInquiry /></Suspense>;
  if (location.pathname === "/register") return <Suspense fallback={PageLoader}><PublicRegistration /></Suspense>;

  if (isDevelopmentTeacherPortalPath(location.pathname, import.meta.env.DEV)) {
    return <Suspense fallback={PageLoader}><TeacherPortalPage demoMode /></Suspense>;
  }

  if (loading) return PageLoader;
  if (loadError) {
    const databaseUnavailable = loadError.status === 503;
    const apiResponded = Number.isInteger(loadError.status);
    return (
      <div className="error-screen">
        <div className="auth-card-icon"><CircleHelp size={20} /></div>
        <h2>{databaseUnavailable ? "The database is unavailable" : apiResponded ? "The API returned an error" : "We couldn’t reach the API"}</h2>
        <p>{loadError.message}</p>
        <p className="muted">
          {databaseUnavailable
            ? <>The API is running, but it cannot connect to the configured MySQL server. Start MySQL and run <code>npm.cmd run db:deploy</code> in PowerShell, then refresh.</>
            : apiResponded
              ? "Check the API logs for the server error, then try again."
              : <>Start the API with <code>npm.cmd run dev</code> in PowerShell, then refresh.</>}
        </p>
        <Button onClick={load}>Try again</Button>
      </div>
    );
  }
  if (!presenter) {
    return location.pathname === "/login" ? (
      <div className="public-login-flow">
        <PublicNav />
        <AuthScreen
          setupRequired={authState?.setupRequired}
          onOpenTeacherDemo={() => navigate("/teacher-portal/dashboard")}
          onSuccess={async (account) => {
            if (account?.isDemoStudent) {
              navigate("/parent-portal");
              return;
            }
            await load();
            navigate(account.role === "PARENT_STUDENT" ? "/parent" : "/workspace");
          }}
        />
      </div>
    ) : (
      <Navigate to="/login" replace />
    );
  }
  if (location.pathname.startsWith("/teacher-portal")) {
    if (presenter.role !== "TEACHER") return <Navigate to={presenter.role === "PARENT_STUDENT" ? "/parent" : "/workspace"} replace />;
    return <Suspense fallback={PageLoader}><TeacherPortalPage teacherIdentity={presenter} onLogout={logout} /></Suspense>;
  }
  if (location.pathname === "/login") return <Navigate to={presenter.role === "PARENT_STUDENT" ? "/parent" : "/workspace"} replace />;
  if (presenter.mustChangePassword) return <Suspense fallback={PageLoader}><ForcePasswordChange onSaved={load} logout={logout} /></Suspense>;
  if (presenter.role === "PARENT_STUDENT") {
    const parentRegistration = location.pathname.match(/^\/parent\/register\/([^/]+)$/);
    if (parentRegistration) {
      return (
        <Suspense fallback={PageLoader}>
          <PublicAdmissionPage slug={decodeURIComponent(parentRegistration[1])} parentSession />
        </Suspense>
      );
    }
    if (location.pathname === "/parent") return <Suspense fallback={PageLoader}><ParentPortalPage presenter={presenter} logout={logout} /></Suspense>;
    return <Navigate to="/parent" replace />;
  }
  if (presenter.role === "SUPER_ADMIN") {
    return <Suspense fallback={PageLoader}><SuperAdminPage presenter={presenter} schools={schools} refresh={refresh} logout={logout} /></Suspense>;
  }
  if (location.pathname.startsWith("/fee-payment/") || location.pathname.startsWith("/fee-receipts/")) {
    return (
      <Suspense fallback={PageLoader}>
        <Routes>
          <Route path="/fee-payment/:assignmentId" element={<StudentFeePaymentPage />} />
          <Route path="/fee-receipts/:receiptId" element={<FeeReceiptDocumentPage />} />
          <Route path="*" element={<Navigate to="/workspace/fee-collection" replace />} />
        </Routes>
      </Suspense>
    );
  }

  const workspaceElement = (
    <WorkspaceBoundary>
      <Suspense fallback={PageLoader}>
        <WorkspacePage
          schools={schools}
          refresh={refresh}
          activeSchool={activeSchool}
          activeSchoolId={activeSchoolId}
          setActiveSchoolId={setActiveSchoolId}
          years={years}
          activeYear={activeYear}
          activeYearId={activeYearId}
          setActiveYearId={setActiveYearId}
          classes={classes}
          classYearRecords={activeSchool?.classRecords || []}
          activeClass={activeClass}
          activeClassId={activeClassId}
          setActiveClassId={setActiveClassId}
          presenter={presenter}
          logout={logout}
        />
      </Suspense>
    </WorkspaceBoundary>
  );

  return (
    <Routes>
      <Route path="/workspace" element={<Navigate to="/workspace/dashboard" replace />} />
      <Route path="/workspace/:section" element={workspaceElement} />
      <Route path="/workspace/:section/:itemId" element={workspaceElement} />
      <Route path="/workspace/:section/:itemId/:subId" element={workspaceElement} />
      <Route path="/workspace/:section/:itemId/:subId/:detailId" element={workspaceElement} />
      <Route path="*" element={<Navigate to="/workspace/dashboard" replace />} />
    </Routes>
  );
}

export default App;
