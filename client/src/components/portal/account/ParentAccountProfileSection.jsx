import React, { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Edit3,
  Info,
  Lock,
  Save,
  UserCog,
  X,
} from "lucide-react";
import { Button, Input } from "../../ui/index.js";
import {
  resolvePhase5Student,
  saveEditableProfileOverrides,
  subscribeStudentPhase5,
} from "../../../data/studentPhase5DemoStore.js";

function ReadOnlyCell({ label, value }) {
  return (
    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 13px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11, fontWeight: 650, color: "#64748b", marginBottom: 3 }}>
        <span>{label}</span>
        <Lock size={11} color="#94a3b8" />
      </div>
      <div style={{ fontSize: 14, fontWeight: 750, color: "#17365d" }}>{value || "—"}</div>
    </div>
  );
}

export default function ParentAccountProfileSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const [tick, setTick] = useState(0);
  const student = resolvePhase5Student(selectedApp, studentSession);

  const [editing, setEditing] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [error, setError] = useState("");
  const [savedBanner, setSavedBanner] = useState(false);
  const [draft, setDraft] = useState({
    mobile: student.mobile || "",
    email: student.email || "",
    address: student.address || "",
    city: student.city || "",
    state: student.state || "",
    pinCode: student.pinCode || "",
  });

  useEffect(() => subscribeStudentPhase5(() => setTick((v) => v + 1)), []);

  function handleStartEdit() {
    setDraft({
      mobile: student.mobile || "",
      email: student.email || "",
      address: student.address || "",
      city: student.city || "",
      state: student.state || "",
      pinCode: student.pinCode || "",
    });
    setPhotoPreview(student.photoUrl || "");
    setError("");
    setSavedBanner(false);
    setEditing(true);
  }

  function handleCancel() {
    setEditing(false);
    setError("");
    setPhotoPreview("");
  }

  function handlePhotoPick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\//i.test(file.type)) {
      setError("Please select a valid image file (JPG, PNG, or WEBP).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoPreview(String(reader.result || ""));
      setError("");
    };
    reader.readAsDataURL(file);
  }

  function handleSave(e) {
    e.preventDefault();
    const cleanMobile = draft.mobile.replace(/\D/g, "");
    if (!cleanMobile || cleanMobile.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (draft.pinCode && !/^\d{6}$/.test(draft.pinCode.trim())) {
      setError("PIN Code must be a 6-digit number.");
      return;
    }
    saveEditableProfileOverrides({
      mobile: cleanMobile.slice(0, 10),
      parentContact: cleanMobile.slice(0, 10),
      email: draft.email.trim(),
      address: draft.address.trim(),
      city: draft.city.trim(),
      state: draft.state.trim(),
      pinCode: draft.pinCode.trim(),
      ...(photoPreview ? { photoUrl: photoPreview } : {}),
    });
    setEditing(false);
    setError("");
    setSavedBanner(true);
    onToast?.("Demo only: My Profile updated in frontend state only.");
  }

  const displayPhoto = editing ? photoPreview || student.photoUrl : student.photoUrl;
  const initials = String(student.studentName || "RS")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }} data-tick={tick}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Account / <strong style={{ color: "#17365d" }}>My Profile</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              My Profile
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Manage your permitted contact details and local photo preview.
            </p>
          </div>
          {!editing && (
            <Button variant="primary" icon={<Edit3 size={14} />} onClick={handleStartEdit}>
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      {savedBanner && (
        <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", fontSize: 13, fontWeight: 650 }}>
          <CheckCircle2 size={17} />
          <span>Demo only — profile contact details were updated in frontend state only. No database record was modified.</span>
        </div>
      )}

      {/* Read-only Student Identity Card */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap", marginBottom: 16 }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            {displayPhoto ? (
              <img
                src={displayPhoto}
                alt={student.studentName}
                style={{ width: 84, height: 84, borderRadius: "50%", objectFit: "cover", border: "3px solid #2563eb" }}
              />
            ) : (
              <div style={{ width: 84, height: 84, borderRadius: "50%", background: "#eff6ff", border: "3px solid #2563eb", color: "#17365d", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 800 }}>
                {initials}
              </div>
            )}
            {editing && (
              <label
                title="Change photo preview (demo only)"
                style={{
                  position: "absolute",
                  right: -2,
                  bottom: -2,
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background: "#2563eb",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  border: "2px solid #fff",
                }}
              >
                <Camera size={14} />
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={handlePhotoPick} />
              </label>
            )}
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 21, color: "#17365d" }}>{student.studentName}</h2>
            <div style={{ fontSize: 13.5, color: "#475569", marginTop: 3 }}>
              Admission No: <strong>{student.admissionNo}</strong> · Class <strong>{student.className}-{student.section}</strong>
            </div>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
              Official identity fields are managed by the school office (read-only).
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 10 }}>
          <ReadOnlyCell label="Student Name" value={student.studentName} />
          <ReadOnlyCell label="Admission Number" value={student.admissionNo} />
          <ReadOnlyCell label="Class" value={`Class ${student.className}`} />
          <ReadOnlyCell label="Section" value={student.section} />
        </div>
      </section>

      {/* Editable Contact Details */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, fontSize: 16, color: "#17365d", display: "flex", alignItems: "center", gap: 8 }}>
            <UserCog size={18} color="#2563eb" /> Editable Contact Information
          </h2>
          <span style={{ fontSize: 11.5, fontWeight: 700, padding: "2px 9px", borderRadius: 99, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8" }}>
            Student-editable (Demo only)
          </span>
        </div>

        {editing ? (
          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {error && (
              <div role="alert" style={{ padding: "9px 12px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: 13 }}>
                {error}
              </div>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))", gap: 12 }}>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                Mobile Number *
                <Input
                  value={draft.mobile}
                  maxLength={10}
                  onChange={(e) => setDraft({ ...draft, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                  placeholder="10-digit mobile number"
                />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                Email Address
                <Input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  placeholder="name@example.com"
                />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                City
                <Input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                State
                <Input value={draft.state} onChange={(e) => setDraft({ ...draft, state: e.target.value })} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                PIN Code
                <Input
                  value={draft.pinCode}
                  maxLength={6}
                  onChange={(e) => setDraft({ ...draft, pinCode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                  placeholder="6-digit PIN"
                />
              </label>
            </div>
            <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
              Address
              <Input value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 6 }}>
              <Button type="button" variant="secondary" icon={<X size={14} />} onClick={handleCancel}>Cancel</Button>
              <Button type="submit" variant="primary" icon={<Save size={14} />}>Save Changes</Button>
            </div>
          </form>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 10 }}>
            {[
              ["Mobile Number", student.mobile],
              ["Email Address", student.email],
              ["Address", student.address],
              ["City", student.city],
              ["State", student.state],
              ["PIN Code", student.pinCode],
            ].map(([label, value]) => (
              <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 13px" }}>
                <div style={{ fontSize: 11, fontWeight: 650, color: "#64748b", marginBottom: 3 }}>{label}</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d", wordBreak: "break-word" }}>{value || "—"}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "10px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span><strong>Demo only:</strong> Changes to contact information and photo preview stay in your browser only and do not modify backend records.</span>
      </div>
    </div>
  );
}
