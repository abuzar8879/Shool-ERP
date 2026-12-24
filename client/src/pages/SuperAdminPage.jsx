import { useState } from "react";
import { ArrowRight, Building2, ClipboardList, GraduationCap, LoaderCircle, LogOut, Plus, ShieldCheck, UserRound, UsersRound, X } from "lucide-react";
import { request } from "../utils/api.js";
import { BrandLogo } from "../components/BrandLogo.jsx";

function Field({ label, hint, children }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}

function Button({ children, onClick, variant = "primary", type = "button", disabled = false, className = "" }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`button button-${variant} ${className}`}>{children}</button>;
}

export function ForcePasswordChange({ onSaved, logout }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await request("/api/auth/password", { method: "PATCH", body: JSON.stringify({ password }) });
      await onSaved();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout password-change">
      <section className="auth-main">
        <div className="auth-card">
          <div className="auth-card-icon"><ShieldCheck size={20} /></div>
          <div className="eyebrow">SECURE YOUR ACCOUNT</div>
          <h2>Choose a new password</h2>
          <p className="auth-intro">Your school admin issued a temporary password. Set a private password to continue.</p>
          <form className="stack-form" onSubmit={submit}>
            <Field label="New password"><input type="password" minLength={10} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>
            <Field label="Confirm password"><input type="password" minLength={10} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></Field>
            {error && <div className="alert alert-error">{error}</div>}
            <Button type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <>Save password <ArrowRight size={15} /></>}</Button>
            <Button variant="ghost" onClick={logout}>Sign out</Button>
          </form>
        </div>
      </section>
    </main>
  );
}

function CredentialReveal({ credentials, onClose }) {
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // ignore clipboard error
    }
  }
  return (
    <section className="credential-reveal">
      <div>
        <span className="eyebrow">SHOW ONCE · SAVE THESE CREDENTIALS</span>
        <h2>{credentials.schoolName} · {credentials.kind}</h2>
        <p>Only the password hash is stored. If these credentials are lost, reset the account.</p>
        <div className="credential-values">
          <label>Username <strong>{credentials.username}</strong></label>
          <label>Temporary password <strong>{credentials.temporaryPassword}</strong></label>
        </div>
        <button className="stage-secondary" onClick={() => copy(`${credentials.username}\n${credentials.temporaryPassword}`)}>
          <ClipboardList size={14} />Copy credentials
        </button>
        <button className="icon-button" onClick={onClose} aria-label="Close credentials"><X size={15} /></button>
      </div>
    </section>
  );
}

export default function SuperAdminPage({ presenter, schools, refresh, logout }) {
  const [form, setForm] = useState({ name: "", slug: "", logoPath: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [credentials, setCredentials] = useState(null);

  async function createSchool(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await request("/api/schools", { method: "POST", body: JSON.stringify({ ...form, logoPath: form.logoPath || null }) });
      setCredentials({ ...result.adminCredentials, schoolName: result.school.name, kind: "School Admin" });
      setForm({ name: "", slug: "", logoPath: "" });
      await refresh();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function reset(school) {
    setError("");
    try {
      const result = await request(`/api/schools/${school.id}/admin-account/reset-password`, { method: "POST", body: "{}" });
      setCredentials({ ...result, schoolName: school.name, kind: "School Admin reset" });
    } catch (reason) {
      setError(reason.message);
    }
  }

  return (
    <main className="portal-shell">
      <header className="portal-topbar">
        <BrandLogo variant="light" subtitle="Super Admin" />
        <span className="portal-user"><UserRound size={15} />{presenter.username}<button className="icon-button" onClick={logout} aria-label="Sign out"><LogOut size={16} /></button></span>
      </header>
      <div className="portal-content">
        <div className="page-heading"><div><div className="eyebrow"><span className="heading-line" />GLOBAL SETUP</div><h1>Schools and admin accounts</h1><p>Create a school and its login, or reset a School Admin password.</p></div></div>
        {credentials && <CredentialReveal credentials={credentials} onClose={() => setCredentials(null)} />}
        {error && <div className="alert alert-error">{error}</div>}
        <div className="superadmin-grid">
          <section className="portal-card">
            <div className="portal-card-head"><span className="portal-icon"><Building2 size={17} /></span><div><h2>Create a school</h2><p>A School Admin account is created with the school.</p></div></div>
            <form className="stack-form" onSubmit={createSchool}>
              <Field label="School name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} minLength={2} required /></Field>
              <Field label="School URL key"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></Field>
              <Field label="Logo path (optional)"><input value={form.logoPath} onChange={(e) => setForm({ ...form, logoPath: e.target.value })} /></Field>
              <Button type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={15} /> : <><Plus size={15} />Create school and login</>}</Button>
            </form>
          </section>
          <section className="portal-card">
            <div className="portal-card-head"><span className="portal-icon"><UsersRound size={17} /></span><div><h2>School accounts</h2><p>Each account is isolated to one school.</p></div></div>
            <div className="school-admin-list">
              {schools.length ? schools.map((school) => (
                <article key={school.id}>
                  <div><strong>{school.name}</strong><small>{school.slug} · {school.portalUsers?.[0]?.username || "Admin login not provisioned"}</small></div>
                  <button className="stage-secondary" onClick={() => reset(school)} disabled={!school.portalUsers?.length}>Reset password</button>
                </article>
              )) : <div className="table-empty"><strong>No schools yet</strong><small>Create one to issue a School Admin login.</small></div>}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
