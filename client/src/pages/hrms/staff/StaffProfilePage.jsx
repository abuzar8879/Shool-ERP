import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Briefcase,
  CalendarCheck,
  CalendarOff,
  FileText,
  Landmark,
  Mail,
  Pencil,
  Phone,
  Printer,
  User,
  WalletCards,
} from "lucide-react";
import { Button } from "../../../components/ui/index.js";
import { MOCK_STAFF } from "../../../data/hrmsMockData.js";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "personal", label: "Personal Details" },
  { id: "employment", label: "Employment Details" },
  { id: "qualification", label: "Qualification & Experience" },
  { id: "bank", label: "Bank & Statutory Details" },
  { id: "documents", label: "Documents" },
  { id: "attendance", label: "Attendance" },
  { id: "leave", label: "Leave" },
  { id: "payroll", label: "Payroll" },
  { id: "performance", label: "Performance" },
];

export default function StaffProfilePage({
  staffId = "",
  activeBranch = null,
}) {
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");

  const staff = useMemo(() => {
    return (
      MOCK_STAFF.find((t) => String(t.id) === String(staffId) || String(t.employeeId) === String(staffId)) ||
      null
    );
  }, [staffId]);

  if (!staff) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", padding: 56 }}>
        <User size={36} color="#94A3B8" style={{ marginBottom: 8 }} />
        <h2 style={{ margin: "0 0 6px", color: "#17365D" }}>Staff profile not found</h2>
        <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--muted)" }}>
          No matching staff record was found in the current frontend directory.
        </p>
        <Button variant="primary" onClick={() => navigate("/workspace/hrms/staff")}>
          <ArrowLeft size={14} /> Back to Directory
        </Button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Top Bar */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Staff Profile
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => navigate("/workspace/hrms/staff")}><ArrowLeft size={14} /> Back to Directory</Button>
          <Button variant="secondary" onClick={() => window.print()}><Printer size={14} /> Print Profile</Button>
          <Button variant="primary" onClick={() => navigate(`/workspace/hrms/staff/edit/${encodeURIComponent(staff.id)}`)}><Pencil size={14} /> Edit Profile</Button>
        </div>
      </div>

      {/* Profile Header Card */}
      <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center", background: "#F8FAFF", borderColor: "#BFDBFE" }}>
        <div style={{ width: 82, height: 82, borderRadius: "50%", background: staff.avatarBg || "#DBEAFE", color: staff.avatarColor || "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700, overflow: "hidden", flexShrink: 0, border: "2px solid #fff", boxShadow: "0 4px 12px rgba(15,23,42,0.08)" }}>
          {staff.photoUrl ? <img src={staff.photoUrl} alt={staff.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : staff.initials || "ST"}
        </div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#17365D" }}>{staff.name}</h2>
            <Badge label={staff.staffType} bg={staff.staffType === "Teaching" ? "#DBEAFE" : "#F3E8FF"} color={staff.staffType === "Teaching" ? "#1D4ED8" : "#7E22CE"} />
            <Badge label={staff.status} bg={staff.status === "Active" ? "#DCFCE7" : "#FEE2E2"} color={staff.status === "Active" ? "#15803D" : "#B91C1C"} />
          </div>
          <div style={{ fontSize: 13, color: "#334155", marginTop: 4 }}>
            <strong>{staff.employeeId}</strong> · {staff.department} · {staff.designation}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 6, fontSize: 12.5, color: "#64748B" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Phone size={13} /> {staff.mobile}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Mail size={13} /> {staff.email}</span>
            <span>Joined: {staff.joiningDate}</span>
          </div>
        </div>
      </div>

      {/* Internal Tabs */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "1px solid var(--border)" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            style={{
              padding: "9px 12px",
              fontSize: 12.5,
              fontWeight: tab === t.id ? 700 : 500,
              color: tab === t.id ? "#2563EB" : "var(--muted)",
              background: "none",
              border: "none",
              borderBottom: tab === t.id ? "2.5px solid #2563EB" : "2.5px solid transparent",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
          {[
            ["Employment Type", staff.employmentType],
            ["Date of Joining", staff.joiningDate],
            ["Department", staff.department],
            ["Reporting Manager", staff.reportingManager || "—"],
            ["Work Shift", staff.workShift],
            ["Employment Status", staff.status],
          ].map(([k, v]) => (
            <div key={k} style={cardStyle}>
              <div style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 600 }}>{k}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", marginTop: 4 }}>{v}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "personal" && (
        <div style={cardStyle}>
          <h3 style={secTitleStyle}><User size={15} /> Personal &amp; Contact Information</h3>
          <InfoGrid rows={[["Full Name", staff.name], ["Mobile Number", staff.mobile], ["Email Address", staff.email], ["Gender", staff.gender || "—"], ["Date of Birth", staff.dob || "—"], ["Blood Group", staff.bloodGroup || "—"], ["Current Address", staff.address || "—"], ["Permanent Address", staff.permanentAddress || "—"], ["Emergency Contact", staff.emergencyContact || "—"]]} />
        </div>
      )}

      {tab === "employment" && (
        <div style={cardStyle}>
          <h3 style={secTitleStyle}><Briefcase size={15} /> Employment Details</h3>
          <InfoGrid rows={[["Employee ID", staff.employeeId], ["Branch", activeBranch?.name || "Main Campus"], ["Staff Type", staff.staffType], ["Department", staff.department], ["Designation", staff.designation], ["Reporting Manager", staff.reportingManager || "—"], ["Joining Date", staff.joiningDate], ["Employment Type", staff.employmentType], ["Work Shift", staff.workShift], ["Probation / Contract", "—"], ["Teaching Subject", staff.primarySubject || staff.subject || "—"]]} />
        </div>
      )}

      {tab === "qualification" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Educational Qualifications</h3>
            {(staff.qualifications || []).length === 0 ? (
              <div style={emptyBoxStyle}>No qualification records linked yet.</div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead><tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5 }}><th style={{ padding: 8 }}>Qualification</th><th style={{ padding: 8 }}>University / Board</th><th style={{ padding: 8 }}>Passing Year</th><th style={{ padding: 8 }}>Result</th></tr></thead>
                <tbody>{staff.qualifications.map((q, i) => <tr key={i} style={{ borderTop: "1px solid var(--border)" }}><td style={{ padding: 8, fontWeight: 600 }}>{q.qualification}</td><td style={{ padding: 8 }}>{q.university}</td><td style={{ padding: 8 }}>{q.year}</td><td style={{ padding: 8 }}>{q.result}</td></tr>)}</tbody>
              </table>
            )}
          </div>
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Previous Employment Experience</h3>
            {(staff.experiences || []).length === 0 ? (
              <div style={emptyBoxStyle}>No previous experience records linked yet.</div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead><tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5 }}><th style={{ padding: 8 }}>Organisation</th><th style={{ padding: 8 }}>Designation</th><th style={{ padding: 8 }}>From</th><th style={{ padding: 8 }}>To</th></tr></thead>
                <tbody>{staff.experiences.map((ex, i) => <tr key={i} style={{ borderTop: "1px solid var(--border)" }}><td style={{ padding: 8, fontWeight: 600 }}>{ex.organisation}</td><td style={{ padding: 8 }}>{ex.designation}</td><td style={{ padding: 8 }}>{ex.from}</td><td style={{ padding: 8 }}>{ex.to}</td></tr>)}</tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === "bank" && (
        <div style={cardStyle}>
          <h3 style={secTitleStyle}><Landmark size={15} /> Bank &amp; Statutory Details (Masked)</h3>
          <InfoGrid rows={[["Account Holder", staff.name], ["Bank Name", staff.bankName || "—"], ["Account Number", staff.accountNo ? `••••••${staff.accountNo.slice(-4)}` : "—"], ["IFSC Code", staff.ifsc || "—"], ["PAN Number", staff.pan ? `•••••${staff.pan.slice(-4)}` : "—"], ["Aadhaar Number", staff.aadhaar ? `••••••••${staff.aadhaar.slice(-4)}` : "—"], ["UAN Number", staff.uan || "—"], ["PF / ESIC", "Demo UI only"], ["Applicable Deductions", "PF · Professional Tax (UI only)"]]} />
        </div>
      )}

      {tab === "documents" && (
        <div style={cardStyle}>
          <h3 style={secTitleStyle}><FileText size={15} /> Documents</h3>
          {(staff.documents || []).length === 0 ? (
            <div style={emptyBoxStyle}>No uploaded documents found for this staff member.</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead><tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5 }}><th style={{ padding: 8 }}>Document Name</th><th style={{ padding: 8 }}>File Name</th><th style={{ padding: 8 }}>Status</th></tr></thead>
              <tbody>{staff.documents.map((d, i) => <tr key={i} style={{ borderTop: "1px solid var(--border)" }}><td style={{ padding: 8, fontWeight: 600 }}>{d.name}</td><td style={{ padding: 8, color: "var(--muted)" }}>{d.fileName || "—"}</td><td style={{ padding: 8 }}><Badge label={d.status} bg={d.status === "Uploaded" ? "#DCFCE7" : "#FEF3C7"} color={d.status === "Uploaded" ? "#15803D" : "#B45309"} /></td></tr>)}</tbody>
            </table>
          )}
        </div>
      )}

      {tab === "attendance" && (
        <EmptyModuleCard Icon={CalendarCheck} title="Staff Attendance" message="Staff attendance records will appear here once HRMS Daily Attendance is implemented." />
      )}
      {tab === "leave" && (
        <EmptyModuleCard Icon={CalendarOff} title="Leave History" message="Leave balances and applications will appear here once HRMS Leave Management is implemented." />
      )}
      {tab === "payroll" && (
        <EmptyModuleCard Icon={WalletCards} title="Payroll & Salary Slips" message="Salary structure and monthly payslips will appear here once HRMS Payroll Management is implemented." />
      )}
      {tab === "performance" && (
        <EmptyModuleCard Icon={Award} title="Performance Evaluation" message="Appraisals and evaluation history will appear here once Performance Evaluation is implemented." />
      )}
    </div>
  );
}

function Badge({ label, bg, color }) {
  return <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: bg, color, whiteSpace: "nowrap" }}>{label}</span>;
}

function InfoGrid({ rows }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <div style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 600 }}>{k}</div>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: "#0F172A", marginTop: 2 }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

function EmptyModuleCard({ Icon, title, message }) {
  return (
    <div style={{ ...cardStyle, textAlign: "center", padding: 48 }}>
      <Icon size={34} color="#94A3B8" style={{ marginBottom: 8 }} />
      <h3 style={{ margin: "0 0 6px", color: "#17365D", fontSize: 16 }}>{title}</h3>
      <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>{message}</p>
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D", display: "flex", alignItems: "center", gap: 8 };
const emptyBoxStyle = { padding: 24, textAlign: "center", fontSize: 13, color: "var(--muted)", background: "#F8FAFC", border: "1px dashed #CBD5E1", borderRadius: 10 };
