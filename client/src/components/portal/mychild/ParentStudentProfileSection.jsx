import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  GraduationCap,
  Info,
  Lock,
  MapPin,
  UserRound,
  Users,
} from "lucide-react";
import {
  formatPhase5Date,
  resolvePhase5Student,
  subscribeStudentPhase5,
} from "../../../data/studentPhase5DemoStore.js";

function ReadItem({ label, value, locked = false }) {
  return (
    <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 13px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11, fontWeight: 600, color: "#64748b", marginBottom: 4 }}>
        <span>{label}</span>
        {locked && <Lock size={11} color="#94a3b8" title="Managed by school office" />}
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d", wordBreak: "break-word" }}>{value || "—"}</div>
    </div>
  );
}

export default function ParentStudentProfileSection({
  selectedApp = null,
  studentSession = null,
}) {
  const [tick, setTick] = useState(0);
  const student = resolvePhase5Student(selectedApp, studentSession);

  useEffect(() => subscribeStudentPhase5(() => setTick((v) => v + 1)), []);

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
          My Child / <strong style={{ color: "#17365d" }}>Student Profile</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Student Profile</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              View-only official student record.
            </p>
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 700, padding: "5px 11px", borderRadius: 99, background: "#f1f5f9", border: "1px solid #cbd5e1", color: "#475569" }}>
            <Lock size={12} /> View Only
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "9px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={15} style={{ flexShrink: 0 }} />
        <span>To update permitted contact details or your photo preview, please open <strong>Account → My Profile</strong>.</span>
      </div>

      {/* Hero Card */}
      <section style={{ background: "linear-gradient(135deg, #17365d 0%, #2563eb 100%)", color: "#fff", borderRadius: 14, padding: 20, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
        {student.photoUrl ? (
          <img src={student.photoUrl} alt={student.studentName} style={{ width: 76, height: 76, borderRadius: "50%", objectFit: "cover", border: "3px solid rgba(255,255,255,.7)" }} />
        ) : (
          <div style={{ width: 76, height: 76, borderRadius: "50%", background: "rgba(255,255,255,.18)", border: "3px solid rgba(255,255,255,.55)", display: "grid", placeItems: "center", fontSize: 26, fontWeight: 800 }}>
            {initials}
          </div>
        )}
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{student.studentName}</h2>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: "#dcfce7", color: "#15803d" }}>
              <CheckCircle2 size={12} /> {student.studentStatus}
            </span>
          </div>
          <div style={{ fontSize: 13.5, opacity: 0.92, marginTop: 4 }}>
            Admission No: <strong>{student.admissionNo}</strong> · Class <strong>{student.className}-{student.section}</strong> · Roll No: <strong>{student.rollNo}</strong>
          </div>
          <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 2 }}>
            Academic Year {student.academicYear} · {student.schoolName} ({student.branchName})
          </div>
        </div>
      </section>

      {/* A. Personal Information */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <h2 style={{ margin: "0 0 13px", fontSize: 15.5, color: "#17365d", display: "flex", alignItems: "center", gap: 8 }}>
          <UserRound size={17} color="#2563eb" /> Personal Information
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 11 }}>
          <ReadItem label="Student Name" value={student.studentName} locked />
          <ReadItem label="Admission Number" value={student.admissionNo} locked />
          <ReadItem label="Date of Birth" value={formatPhase5Date(student.dob)} locked />
          <ReadItem label="Gender" value={student.gender} locked />
          <ReadItem label="Blood Group" value={student.bloodGroup} locked />
          <ReadItem label="Nationality" value={student.nationality} locked />
          <ReadItem label="Religion" value={student.religion} locked />
          <ReadItem label="Category" value={student.category} locked />
        </div>
      </section>

      {/* B. Academic Information */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <h2 style={{ margin: "0 0 13px", fontSize: 15.5, color: "#17365d", display: "flex", alignItems: "center", gap: 8 }}>
          <GraduationCap size={17} color="#6d28d9" /> Academic Information (Read-only)
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 11 }}>
          <ReadItem label="Academic Year" value={student.academicYear} locked />
          <ReadItem label="Class" value={`Class ${student.className}`} locked />
          <ReadItem label="Section" value={student.section} locked />
          <ReadItem label="Roll Number" value={student.rollNo} locked />
          <ReadItem label="Admission Date" value={formatPhase5Date(student.admissionDate)} locked />
          <ReadItem label="Student Status" value={student.studentStatus} locked />
          <ReadItem label="House Name" value={student.houseName} locked />
        </div>
      </section>

      {/* C. Parent / Guardian Information */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <h2 style={{ margin: "0 0 13px", fontSize: 15.5, color: "#17365d", display: "flex", alignItems: "center", gap: 8 }}>
          <Users size={17} color="#0891b2" /> Parent / Guardian Information
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 11 }}>
          <ReadItem label="Father's Name" value={student.fatherName} locked />
          <ReadItem label="Mother's Name" value={student.motherName} locked />
          <ReadItem label="Guardian Name" value={student.guardianName} locked />
          <ReadItem label="Parent / Guardian Contact" value={student.parentContact} />
          <ReadItem label="Email Address" value={student.email} />
        </div>
      </section>

      {/* D. Contact & Address (View-only here; edit under Account -> My Profile) */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 13, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, fontSize: 15.5, color: "#17365d", display: "flex", alignItems: "center", gap: 8 }}>
            <MapPin size={17} color="#d97706" /> Contact and Address Information
          </h2>
          <span style={{ fontSize: 11.5, color: "#475569", background: "#f1f5f9", border: "1px solid #cbd5e1", padding: "2px 8px", borderRadius: 99, fontWeight: 650 }}>
            View Only
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 11 }}>
          <ReadItem label="Mobile Number" value={student.mobile} locked />
          <ReadItem label="Email" value={student.email} locked />
          <ReadItem label="Address" value={student.address} locked />
          <ReadItem label="City" value={student.city} locked />
          <ReadItem label="State" value={student.state} locked />
          <ReadItem label="PIN Code" value={student.pinCode} locked />
        </div>
      </section>
    </div>
  );
}
