import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  FileText,
  Landmark,
  Paperclip,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserPlus,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
  Textarea,
} from "../../../components/ui/index.js";
import { getAllSubjects } from "../../../data/subjectManagementStore.js";
import { getAllTeachers } from "../../../data/teacherStore.js";

const STEPS = [
  { id: 1, title: "Personal Details" },
  { id: 2, title: "Contact & Address" },
  { id: 3, title: "Employment Details" },
  { id: 4, title: "Qualification & Experience" },
  { id: 5, title: "Bank & Statutory Details" },
  { id: 6, title: "Documents" },
  { id: 7, title: "Login & Access" },
  { id: 8, title: "Review & Submit" },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const EMPLOYMENT_TYPES = ["Permanent", "Contractual", "Probation", "Part-time", "Temporary"];
const ROLES = ["Teacher", "Principal", "Accountant", "Librarian", "Receptionist", "HR Manager", "Other Authorised Staff"];

const DEFAULT_DOCS = [
  "Staff Photograph",
  "Signature",
  "Identity Proof",
  "Address Proof",
  "PAN Card",
  "Educational Certificates",
  "Experience Certificates",
  "Joining Letter",
  "Appointment Letter",
  "Bank Account Proof",
];

function maskValue(val, visible = 4) {
  const s = String(val || "").trim();
  if (!s) return "—";
  if (s.length <= visible) return "••••";
  return `${"•".repeat(Math.max(4, s.length - visible))}${s.slice(-visible)}`;
}

function emptyQual() {
  return { id: `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`, qualification: "", specialisation: "", university: "", institution: "", passingYear: "", resultType: "Percentage", result: "", fileName: "" };
}

function emptyExp() {
  return { id: `e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`, organisation: "", designation: "", fromDate: "", toDate: "", responsibilities: "", fileName: "" };
}

export default function AddStaffPage({
  editId = "",
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool;
  void user;
  void permissions;

  const isEdit = Boolean(editId);
  const existingStaff = useMemo(() => {
    if (!editId) return null;
    const list = getAllTeachers({ branchId: activeBranch?.id || "", activeOnly: false }) || [];
    return list.find((t) => String(t.id) === String(editId) || String(t.employeeId || t.code) === String(editId)) || null;
  }, [editId, activeBranch?.id]);
  const splitName = (existingStaff?.name || "").trim().split(/\s+/);

  const navigate = useNavigate();
  const photoInputRef = useRef(null);
  const [step, setStep] = useState(1);
  const [visitedMax, setVisitedMax] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [draftNoticeOpen, setDraftNoticeOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null); // { name, url, type }
  const [showSecrets, setShowSecrets] = useState({ bank: false, pan: false, aadhaar: false });
  const [otherDocName, setOtherDocName] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const subjectOptions = useMemo(() => {
    try {
      return (getAllSubjects({ activeOnly: true }) || []).map((s) => ({
        value: s.id || s.name,
        label: s.name,
        subtitle: s.code || "",
      }));
    } catch {
      return [];
    }
  }, []);

  // Temporary React state ONLY (no localStorage, no IndexedDB, no API)
  const [form, setForm] = useState({
    // Step 1 — Personal
    employeeId: existingStaff ? existingStaff.employeeId || existingStaff.code || existingStaff.id : "EMP-AUTO-0001",
    photoName: "",
    photoUrl: existingStaff?.photoUrl || "",
    photoType: "",
    firstName: existingStaff ? splitName[0] || "" : "",
    middleName: existingStaff && splitName.length > 2 ? splitName.slice(1, -1).join(" ") : "",
    lastName: existingStaff && splitName.length > 1 ? splitName[splitName.length - 1] : "",
    gender: existingStaff?.gender || "",
    dob: existingStaff?.dob || "",
    bloodGroup: existingStaff?.bloodGroup || "",
    maritalStatus: "",
    nationality: "Indian",
    // Step 2 — Contact & Address
    mobile: existingStaff?.mobile || existingStaff?.phone || "",
    altMobile: "",
    personalEmail: existingStaff?.email || "",
    officialEmail: existingStaff?.email || "",
    curAddr1: "",
    curAddr2: "",
    curCountry: "India",
    curState: "",
    curDistrict: "",
    curCity: "",
    curPin: "",
    sameAsCurrent: false,
    permAddr1: "",
    permAddr2: "",
    permCountry: "India",
    permState: "",
    permDistrict: "",
    permCity: "",
    permPin: "",
    emgName: "",
    emgRelation: "",
    emgMobile: "",
    emgAltMobile: "",
    // Step 3 — Employment
    academicYear: activeYear?.name || academicYears[0]?.name || "2026-2027",
    branch: activeBranch?.name || "Main Campus",
    staffType: "Teaching",
    department: "",
    designation: "",
    reportingManager: "",
    joiningDate: "",
    employmentType: "Permanent",
    probationStart: "",
    probationEnd: "",
    contractStart: "",
    contractEnd: "",
    workShift: "Morning",
    employmentStatus: "Active",
    teachingExperience: "",
    primarySubject: "",
    additionalSubjects: [],
    specialisation: "",
    // Step 4 — Qualifications & Experience
    qualifications: [emptyQual()],
    experiences: [],
    // Step 5 — Bank & Statutory
    accountHolder: "",
    bankName: "",
    bankBranch: "",
    accountNo: "",
    confirmAccountNo: "",
    ifsc: "",
    accountType: "Savings",
    pan: "",
    aadhaar: "",
    uan: "",
    pfNo: "",
    esicNo: "",
    dedPf: false,
    dedEsic: false,
    dedPt: false,
    dedTds: false,
    // Step 6 — Documents
    docs: DEFAULT_DOCS.map((name) => ({ id: name, name, fileName: "", url: "", type: "", custom: false })),
    // Step 7 — Login & Access
    createLogin: false,
    username: "",
    loginEmail: "",
    userRole: "Teacher",
    loginStatus: "Active",
    sendActivationLink: false,
  });

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const goToStep = (next) => {
    const clamped = Math.max(1, Math.min(8, next));
    setStep(clamped);
    setVisitedMax((m) => Math.max(m, clamped));
  };

  const handlePhotoPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      photoName: file.name,
      photoUrl: url,
      photoType: file.type,
      docs: prev.docs.map((d) =>
        d.name === "Staff Photograph" ? { ...d, fileName: file.name, url, type: file.type } : d
      ),
    }));
  };

  const handleRemovePhoto = () => {
    setForm((prev) => ({
      ...prev,
      photoName: "",
      photoUrl: "",
      photoType: "",
      docs: prev.docs.map((d) =>
        d.name === "Staff Photograph" ? { ...d, fileName: "", url: "", type: "" } : d
      ),
    }));
    if (photoInputRef.current) photoInputRef.current.value = "";
  };

  const handleDocUpload = (docId, file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setForm((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => (d.id === docId ? { ...d, fileName: file.name, url, type: file.type } : d)),
    }));
  };

  const handleDocRemove = (docId) => {
    setForm((prev) => ({
      ...prev,
      docs: prev.docs.map((d) => (d.id === docId ? { ...d, fileName: "", url: "", type: "" } : d)),
    }));
  };

  const addOtherDocument = () => {
    const nm = otherDocName.trim();
    if (!nm) return;
    setForm((prev) => ({
      ...prev,
      docs: [...prev.docs, { id: `custom-${Date.now()}`, name: nm, fileName: "", url: "", type: "", custom: true }],
    }));
    setOtherDocName("");
  };

  const toggleSameAsCurrent = (checked) => {
    setForm((prev) => ({
      ...prev,
      sameAsCurrent: checked,
      ...(checked
        ? {
            permAddr1: prev.curAddr1,
            permAddr2: prev.curAddr2,
            permCountry: prev.curCountry,
            permState: prev.curState,
            permDistrict: prev.curDistrict,
            permCity: prev.curCity,
            permPin: prev.curPin,
          }
        : {}),
    }));
  };

  const fullName = [form.firstName, form.middleName, form.lastName].filter(Boolean).join(" ").trim() || "New Staff Member";
  const progressPct = Math.round((step / STEPS.length) * 100);

  return (
    <div className="as-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
      <style>{`
        .as-page .as-layout { display: grid; grid-template-columns: minmax(210px, 22%) minmax(0, 78%); gap: 16px; align-items: start; }
        .as-page .as-form-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
        .as-page .as-two-col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        .as-page .as-sticky-bar { position: sticky; bottom: 0; z-index: 20; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 12px 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 -4px 18px rgba(15,23,42,0.06); }
        @media (max-width: 1024px) {
          .as-page .as-layout { grid-template-columns: 1fr; }
          .as-page .as-form-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 640px) {
          .as-page .as-form-grid, .as-page .as-two-col { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          {isEdit ? "Edit Staff" : "Add Staff"}
        </h1>
        <Button variant="secondary" onClick={() => navigate("/workspace/hrms/staff")}>
          <ArrowLeft size={14} /> Back to Staff Directory
        </Button>
      </div>

      {/* Main Two-Panel Layout */}
      <div className="as-layout">
        {/* Left Vertical Stepper (22%) */}
        <aside style={{ ...cardStyle, position: "sticky", top: 76 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#17365D" }}>Registration Progress</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#2563EB" }}>{progressPct}%</span>
          </div>
          <div style={{ height: 6, background: "#E2E8F0", borderRadius: 99, overflow: "hidden", marginBottom: 14 }}>
            <div style={{ width: `${progressPct}%`, height: "100%", background: "#2563EB", transition: "width 0.2s ease" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {STEPS.map((s) => {
              const active = s.id === step;
              const done = s.id < step || (s.id < visitedMax && s.id !== step);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStep(s.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 10px",
                    borderRadius: 9,
                    border: active ? "1.5px solid #2563EB" : "1px solid transparent",
                    background: active ? "#EFF6FF" : "transparent",
                    cursor: "pointer",
                    textAlign: "left",
                    width: "100%",
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 99,
                      flexShrink: 0,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11.5,
                      fontWeight: 700,
                      background: active ? "#2563EB" : done ? "#DCFCE7" : "#F1F5F9",
                      color: active ? "#fff" : done ? "#15803D" : "#475569",
                    }}
                  >
                    {done ? <Check size={13} /> : s.id}
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: active ? 700 : 500, color: active ? "#1D4ED8" : "#334155" }}>
                    {s.title}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Form Panel (78%) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* STEP 1 — PERSONAL DETAILS */}
          {step === 1 && (
            <div style={cardStyle}>
              <h2 style={secTitleStyle}><User size={16} /> Step 1 — Personal Details</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", padding: 14, border: "1px dashed #CBD5E1", borderRadius: 10, background: "#F8FAFC", marginBottom: 16 }}>
                <div style={{ width: 92, height: 92, borderRadius: 12, border: "1px solid var(--border)", background: "#fff", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {form.photoUrl ? (
                    <img src={form.photoUrl} alt="Staff preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <User size={34} color="#94A3B8" />
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: "#0F172A" }}>Staff Photograph</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>{form.photoName || "JPG, JPEG, or PNG (UI preview only)"}</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <input ref={photoInputRef} type="file" accept=".jpg,.jpeg,.png" style={{ display: "none" }} onChange={handlePhotoPick} />
                    <Button variant="primary" onClick={() => photoInputRef.current?.click()}><Upload size={13} /> {form.photoUrl ? "Replace Photo" : "Upload Photo"}</Button>
                    {form.photoUrl && (
                      <Button variant="secondary" onClick={handleRemovePhoto}><Trash2 size={13} /> Remove Photo</Button>
                    )}
                  </div>
                </div>
              </div>
              <div className="as-form-grid">
                <div><label style={labelStyle}>Employee ID (Auto-generated)</label><Input value={form.employeeId} readOnly disabled /></div>
                <div><label style={labelStyle}>First Name <Req /></label><Input value={form.firstName} onChange={(e) => setField("firstName", e.target.value)} placeholder="Enter first name" /></div>
                <div><label style={labelStyle}>Middle Name</label><Input value={form.middleName} onChange={(e) => setField("middleName", e.target.value)} placeholder="Enter middle name" /></div>
                <div><label style={labelStyle}>Last Name <Req /></label><Input value={form.lastName} onChange={(e) => setField("lastName", e.target.value)} placeholder="Enter last name" /></div>
                <div><label style={labelStyle}>Gender <Req /></label><Select value={form.gender} onChange={(e) => setField("gender", e.target.value)}><option value="">Select gender</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></Select></div>
                <div><label style={labelStyle}>Date of Birth <Req /></label><Input type="date" value={form.dob} onChange={(e) => setField("dob", e.target.value)} /></div>
                <div><label style={labelStyle}>Blood Group</label><Select value={form.bloodGroup} onChange={(e) => setField("bloodGroup", e.target.value)}><option value="">Select blood group</option>{BLOOD_GROUPS.map((g) => <option key={g} value={g}>{g}</option>)}</Select></div>
                <div><label style={labelStyle}>Marital Status</label><Select value={form.maritalStatus} onChange={(e) => setField("maritalStatus", e.target.value)}><option value="">Select status</option><option value="Single">Single</option><option value="Married">Married</option><option value="Other">Other</option></Select></div>
                <div><label style={labelStyle}>Nationality</label><Input value={form.nationality} onChange={(e) => setField("nationality", e.target.value)} placeholder="Indian" /></div>
              </div>
            </div>
          )}

          {/* STEP 2 — CONTACT & ADDRESS */}
          {step === 2 && (
            <>
              <div style={cardStyle}>
                <h2 style={secTitleStyle}>Section A — Contact Information</h2>
                <div className="as-form-grid">
                  <div><label style={labelStyle}>Mobile Number <Req /></label><Input value={form.mobile} onChange={(e) => setField("mobile", e.target.value)} placeholder="+91 XXXXXXXXXX" /></div>
                  <div><label style={labelStyle}>Alternate Mobile Number</label><Input value={form.altMobile} onChange={(e) => setField("altMobile", e.target.value)} placeholder="Optional" /></div>
                  <div><label style={labelStyle}>Personal Email <Req /></label><Input type="email" value={form.personalEmail} onChange={(e) => setField("personalEmail", e.target.value)} placeholder="name@example.com" /></div>
                  <div><label style={labelStyle}>Official Email</label><Input type="email" value={form.officialEmail} onChange={(e) => setField("officialEmail", e.target.value)} placeholder="name@school.edu" /></div>
                </div>
              </div>
              <div style={cardStyle}>
                <h2 style={secTitleStyle}>Section B — Current Address</h2>
                <div className="as-form-grid">
                  <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Address Line 1 <Req /></label><Input value={form.curAddr1} onChange={(e) => setField("curAddr1", e.target.value)} placeholder="Street / House No." /></div>
                  <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Address Line 2</label><Input value={form.curAddr2} onChange={(e) => setField("curAddr2", e.target.value)} placeholder="Area / Landmark" /></div>
                  <div><label style={labelStyle}>Country <Req /></label><Input value={form.curCountry} onChange={(e) => setField("curCountry", e.target.value)} /></div>
                  <div><label style={labelStyle}>State <Req /></label><Input value={form.curState} onChange={(e) => setField("curState", e.target.value)} /></div>
                  <div><label style={labelStyle}>District</label><Input value={form.curDistrict} onChange={(e) => setField("curDistrict", e.target.value)} /></div>
                  <div><label style={labelStyle}>City <Req /></label><Input value={form.curCity} onChange={(e) => setField("curCity", e.target.value)} /></div>
                  <div><label style={labelStyle}>PIN Code <Req /></label><Input value={form.curPin} onChange={(e) => setField("curPin", e.target.value)} placeholder="6-digit PIN" /></div>
                </div>
              </div>
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                  <h2 style={{ ...secTitleStyle, margin: 0 }}>Section C — Permanent Address</h2>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: 12.5, fontWeight: 600, color: "#1D4ED8", cursor: "pointer" }}>
                    <input type="checkbox" checked={form.sameAsCurrent} onChange={(e) => toggleSameAsCurrent(e.target.checked)} />
                    Same as Current Address
                  </label>
                </div>
                <div className="as-form-grid">
                  <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Address Line 1</label><Input disabled={form.sameAsCurrent} value={form.sameAsCurrent ? form.curAddr1 : form.permAddr1} onChange={(e) => setField("permAddr1", e.target.value)} /></div>
                  <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Address Line 2</label><Input disabled={form.sameAsCurrent} value={form.sameAsCurrent ? form.curAddr2 : form.permAddr2} onChange={(e) => setField("permAddr2", e.target.value)} /></div>
                  <div><label style={labelStyle}>Country</label><Input disabled={form.sameAsCurrent} value={form.sameAsCurrent ? form.curCountry : form.permCountry} onChange={(e) => setField("permCountry", e.target.value)} /></div>
                  <div><label style={labelStyle}>State</label><Input disabled={form.sameAsCurrent} value={form.sameAsCurrent ? form.curState : form.permState} onChange={(e) => setField("permState", e.target.value)} /></div>
                  <div><label style={labelStyle}>District</label><Input disabled={form.sameAsCurrent} value={form.sameAsCurrent ? form.curDistrict : form.permDistrict} onChange={(e) => setField("permDistrict", e.target.value)} /></div>
                  <div><label style={labelStyle}>City</label><Input disabled={form.sameAsCurrent} value={form.sameAsCurrent ? form.curCity : form.permCity} onChange={(e) => setField("permCity", e.target.value)} /></div>
                  <div><label style={labelStyle}>PIN Code</label><Input disabled={form.sameAsCurrent} value={form.sameAsCurrent ? form.curPin : form.permPin} onChange={(e) => setField("permPin", e.target.value)} /></div>
                </div>
              </div>
              <div style={cardStyle}>
                <h2 style={secTitleStyle}>Section D — Emergency Contact</h2>
                <div className="as-form-grid">
                  <div><label style={labelStyle}>Contact Person Name</label><Input value={form.emgName} onChange={(e) => setField("emgName", e.target.value)} /></div>
                  <div><label style={labelStyle}>Relationship</label><Input value={form.emgRelation} onChange={(e) => setField("emgRelation", e.target.value)} placeholder="e.g. Spouse / Parent" /></div>
                  <div><label style={labelStyle}>Mobile Number</label><Input value={form.emgMobile} onChange={(e) => setField("emgMobile", e.target.value)} /></div>
                  <div><label style={labelStyle}>Alternate Mobile Number</label><Input value={form.emgAltMobile} onChange={(e) => setField("emgAltMobile", e.target.value)} /></div>
                </div>
              </div>
            </>
          )}

          {/* STEP 3 — EMPLOYMENT DETAILS */}
          {step === 3 && (
            <>
              <div style={cardStyle}>
                <h2 style={secTitleStyle}><Building2 size={16} /> Section A — Employment Information</h2>
                <div className="as-form-grid">
                  <div><label style={labelStyle}>Academic Year</label><Input value={form.academicYear} onChange={(e) => setField("academicYear", e.target.value)} /></div>
                  <div><label style={labelStyle}>Branch <Req /></label><Input value={form.branch} onChange={(e) => setField("branch", e.target.value)} /></div>
                  <div><label style={labelStyle}>Staff Type <Req /></label><Select value={form.staffType} onChange={(e) => setField("staffType", e.target.value)}><option value="Teaching">Teaching</option><option value="Non-Teaching">Non-Teaching</option></Select></div>
                  <div><label style={labelStyle}>Department <Req /></label><Input value={form.department} onChange={(e) => setField("department", e.target.value)} placeholder="Select or type department" /></div>
                  <div><label style={labelStyle}>Designation <Req /></label><Input value={form.designation} onChange={(e) => setField("designation", e.target.value)} placeholder="Select or type designation" /></div>
                  <div><label style={labelStyle}>Reporting Manager</label><Input value={form.reportingManager} onChange={(e) => setField("reportingManager", e.target.value)} placeholder="Optional" /></div>
                  <div><label style={labelStyle}>Date of Joining <Req /></label><Input type="date" value={form.joiningDate} onChange={(e) => setField("joiningDate", e.target.value)} /></div>
                  <div><label style={labelStyle}>Employment Type <Req /></label><Select value={form.employmentType} onChange={(e) => setField("employmentType", e.target.value)}>{EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
                  <div><label style={labelStyle}>Work Shift</label><Select value={form.workShift} onChange={(e) => setField("workShift", e.target.value)}><option value="Morning">Morning</option><option value="Afternoon">Afternoon</option><option value="General">General</option></Select></div>
                  <div><label style={labelStyle}>Employment Status</label><Select value={form.employmentStatus} onChange={(e) => setField("employmentStatus", e.target.value)}><option value="Active">Active</option><option value="Inactive">Inactive</option></Select></div>
                  {form.employmentType === "Probation" && (
                    <>
                      <div><label style={labelStyle}>Probation Start Date</label><Input type="date" value={form.probationStart} onChange={(e) => setField("probationStart", e.target.value)} /></div>
                      <div><label style={labelStyle}>Probation End Date</label><Input type="date" value={form.probationEnd} onChange={(e) => setField("probationEnd", e.target.value)} /></div>
                    </>
                  )}
                  {form.employmentType === "Contractual" && (
                    <>
                      <div><label style={labelStyle}>Contract Start Date</label><Input type="date" value={form.contractStart} onChange={(e) => setField("contractStart", e.target.value)} /></div>
                      <div><label style={labelStyle}>Contract End Date</label><Input type="date" value={form.contractEnd} onChange={(e) => setField("contractEnd", e.target.value)} /></div>
                    </>
                  )}
                </div>
              </div>

              {form.staffType === "Teaching" && (
                <div style={cardStyle}>
                  <h2 style={secTitleStyle}>Section B — Teaching Information</h2>
                  <p style={{ margin: "-6px 0 12px", fontSize: 12, color: "var(--muted)" }}>
                    Class and section assignments remain under Academics → Subject Teacher Allocation.
                  </p>
                  <div className="as-form-grid">
                    <div><label style={labelStyle}>Teaching Experience</label><Input value={form.teachingExperience} onChange={(e) => setField("teachingExperience", e.target.value)} placeholder="e.g. 5 Years" /></div>
                    <div>
                      <label style={labelStyle}>Primary Subject</label>
                      <SearchableSelect options={subjectOptions} value={form.primarySubject} onChange={(val) => setField("primarySubject", val)} placeholder="Search subject..." emptyMessage="No subjects found" />
                    </div>
                    <div><label style={labelStyle}>Specialisation</label><Input value={form.specialisation} onChange={(e) => setField("specialisation", e.target.value)} placeholder="e.g. Organic Chemistry" /></div>
                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={labelStyle}>Additional Subjects</label>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {subjectOptions.length === 0 ? (
                          <span style={{ fontSize: 12, color: "var(--muted)" }}>No subjects available in Subject Management.</span>
                        ) : (
                          subjectOptions.map((s) => {
                            const active = form.additionalSubjects.includes(s.label);
                            return (
                              <button
                                key={s.value}
                                type="button"
                                onClick={() =>
                                  setField(
                                    "additionalSubjects",
                                    active
                                      ? form.additionalSubjects.filter((x) => x !== s.label)
                                      : [...form.additionalSubjects, s.label]
                                  )
                                }
                                style={{
                                  padding: "5px 11px",
                                  borderRadius: 99,
                                  fontSize: 12,
                                  fontWeight: 600,
                                  border: active ? "1.5px solid #2563EB" : "1px solid var(--border)",
                                  background: active ? "#EFF6FF" : "#fff",
                                  color: active ? "#1D4ED8" : "#334155",
                                  cursor: "pointer",
                                }}
                              >
                                {s.label}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP 4 — QUALIFICATION & EXPERIENCE */}
          {step === 4 && (
            <>
              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                  <h2 style={{ ...secTitleStyle, margin: 0 }}>Section A — Educational Qualifications</h2>
                  <Button variant="secondary" onClick={() => setField("qualifications", [...form.qualifications, emptyQual()])}><Plus size={13} /> Add Qualification</Button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {form.qualifications.map((q, idx) => (
                    <div key={q.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, background: "#F8FAFC" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 700, color: "#17365D" }}>Qualification #{idx + 1}</span>
                        {form.qualifications.length > 1 && (
                          <button type="button" onClick={() => setField("qualifications", form.qualifications.filter((x) => x.id !== q.id))} style={removeBtnStyle}><Trash2 size={13} /> Remove</button>
                        )}
                      </div>
                      <div className="as-form-grid">
                        <div><label style={labelStyle}>Qualification</label><Input value={q.qualification} onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, qualification: e.target.value } : x))} placeholder="e.g. M.Sc. / B.Ed." /></div>
                        <div><label style={labelStyle}>Specialisation</label><Input value={q.specialisation} onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, specialisation: e.target.value } : x))} /></div>
                        <div><label style={labelStyle}>University / Board</label><Input value={q.university} onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, university: e.target.value } : x))} /></div>
                        <div><label style={labelStyle}>Institution Name</label><Input value={q.institution} onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, institution: e.target.value } : x))} /></div>
                        <div><label style={labelStyle}>Passing Year</label><Input value={q.passingYear} onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, passingYear: e.target.value } : x))} placeholder="YYYY" /></div>
                        <div><label style={labelStyle}>Result Type</label><Select value={q.resultType} onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, resultType: e.target.value } : x))}><option value="Percentage">Percentage</option><option value="CGPA">CGPA</option><option value="Grade">Grade</option></Select></div>
                        <div><label style={labelStyle}>Result</label><Input value={q.result} onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, result: e.target.value } : x))} placeholder="e.g. 82%" /></div>
                        <div><label style={labelStyle}>Certificate Upload</label><Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setField("qualifications", form.qualifications.map((x) => x.id === q.id ? { ...x, fileName: e.target.files?.[0]?.name || "" } : x))} /></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={cardStyle}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                  <h2 style={{ ...secTitleStyle, margin: 0 }}>Section B — Previous Employment Experience</h2>
                  <Button variant="secondary" onClick={() => setField("experiences", [...form.experiences, emptyExp()])}><Plus size={13} /> Add Experience</Button>
                </div>
                {form.experiences.length === 0 ? (
                  <div style={{ fontSize: 13, color: "var(--muted)", textAlign: "center", padding: 20 }}>No previous experience added yet.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {form.experiences.map((ex, idx) => (
                      <div key={ex.id} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12, background: "#F8FAFC" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                          <span style={{ fontSize: 12.5, fontWeight: 700, color: "#17365D" }}>Experience #{idx + 1}</span>
                          <button type="button" onClick={() => setField("experiences", form.experiences.filter((x) => x.id !== ex.id))} style={removeBtnStyle}><Trash2 size={13} /> Remove</button>
                        </div>
                        <div className="as-form-grid">
                          <div><label style={labelStyle}>Organisation Name</label><Input value={ex.organisation} onChange={(e) => setField("experiences", form.experiences.map((x) => x.id === ex.id ? { ...x, organisation: e.target.value } : x))} /></div>
                          <div><label style={labelStyle}>Designation</label><Input value={ex.designation} onChange={(e) => setField("experiences", form.experiences.map((x) => x.id === ex.id ? { ...x, designation: e.target.value } : x))} /></div>
                          <div><label style={labelStyle}>From Date</label><Input type="date" value={ex.fromDate} onChange={(e) => setField("experiences", form.experiences.map((x) => x.id === ex.id ? { ...x, fromDate: e.target.value } : x))} /></div>
                          <div><label style={labelStyle}>To Date</label><Input type="date" value={ex.toDate} onChange={(e) => setField("experiences", form.experiences.map((x) => x.id === ex.id ? { ...x, toDate: e.target.value } : x))} /></div>
                          <div style={{ gridColumn: "1 / -1" }}><label style={labelStyle}>Responsibilities</label><Textarea rows={2} value={ex.responsibilities} onChange={(e) => setField("experiences", form.experiences.map((x) => x.id === ex.id ? { ...x, responsibilities: e.target.value } : x))} /></div>
                          <div><label style={labelStyle}>Experience Certificate</label><Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setField("experiences", form.experiences.map((x) => x.id === ex.id ? { ...x, fileName: e.target.files?.[0]?.name || "" } : x))} /></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* STEP 5 — BANK & STATUTORY */}
          {step === 5 && (
            <>
              <div style={cardStyle}>
                <h2 style={secTitleStyle}><Landmark size={16} /> Section A — Bank Information</h2>
                <div className="as-form-grid">
                  <div><label style={labelStyle}>Account Holder Name</label><Input value={form.accountHolder} onChange={(e) => setField("accountHolder", e.target.value)} /></div>
                  <div><label style={labelStyle}>Bank Name</label><Input value={form.bankName} onChange={(e) => setField("bankName", e.target.value)} /></div>
                  <div><label style={labelStyle}>Bank Branch</label><Input value={form.bankBranch} onChange={(e) => setField("bankBranch", e.target.value)} /></div>
                  <div>
                    <label style={labelStyle}>Account Number</label>
                    <div style={{ position: "relative" }}>
                      <Input type={showSecrets.bank ? "text" : "password"} value={form.accountNo} onChange={(e) => setField("accountNo", e.target.value)} />
                      <button type="button" onClick={() => setShowSecrets((s) => ({ ...s, bank: !s.bank }))} style={eyeBtnStyle}>{showSecrets.bank ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                    </div>
                  </div>
                  <div><label style={labelStyle}>Confirm Account Number</label><Input type={showSecrets.bank ? "text" : "password"} value={form.confirmAccountNo} onChange={(e) => setField("confirmAccountNo", e.target.value)} /></div>
                  <div><label style={labelStyle}>IFSC Code</label><Input value={form.ifsc} onChange={(e) => setField("ifsc", e.target.value.toUpperCase())} /></div>
                  <div><label style={labelStyle}>Account Type</label><Select value={form.accountType} onChange={(e) => setField("accountType", e.target.value)}><option value="Savings">Savings</option><option value="Current">Current</option></Select></div>
                </div>
              </div>
              <div style={cardStyle}>
                <h2 style={secTitleStyle}>Section B — Statutory Information</h2>
                <div className="as-form-grid">
                  <div>
                    <label style={labelStyle}>PAN Number</label>
                    <div style={{ position: "relative" }}>
                      <Input type={showSecrets.pan ? "text" : "password"} value={form.pan} onChange={(e) => setField("pan", e.target.value.toUpperCase())} />
                      <button type="button" onClick={() => setShowSecrets((s) => ({ ...s, pan: !s.pan }))} style={eyeBtnStyle}>{showSecrets.pan ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                    </div>
                  </div>
                  <div>
                    <label style={labelStyle}>Aadhaar Number (Optional)</label>
                    <div style={{ position: "relative" }}>
                      <Input type={showSecrets.aadhaar ? "text" : "password"} value={form.aadhaar} onChange={(e) => setField("aadhaar", e.target.value)} />
                      <button type="button" onClick={() => setShowSecrets((s) => ({ ...s, aadhaar: !s.aadhaar }))} style={eyeBtnStyle}>{showSecrets.aadhaar ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                    </div>
                  </div>
                  <div><label style={labelStyle}>UAN Number</label><Input value={form.uan} onChange={(e) => setField("uan", e.target.value)} /></div>
                  <div><label style={labelStyle}>PF Account Number</label><Input value={form.pfNo} onChange={(e) => setField("pfNo", e.target.value)} /></div>
                  <div><label style={labelStyle}>ESIC Number</label><Input value={form.esicNo} onChange={(e) => setField("esicNo", e.target.value)} /></div>
                </div>
              </div>
              <div style={cardStyle}>
                <h2 style={secTitleStyle}>Section C — Applicable Deductions (UI Only)</h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                  {[["dedPf", "Provident Fund (PF)"], ["dedEsic", "ESIC"], ["dedPt", "Professional Tax"], ["dedTds", "TDS"]].map(([k, lbl]) => (
                    <label key={k} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "9px 14px", border: "1px solid var(--border)", borderRadius: 9, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                      <input type="checkbox" checked={Boolean(form[k])} onChange={(e) => setField(k, e.target.checked)} />
                      {lbl}
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* STEP 6 — DOCUMENTS */}
          {step === 6 && (
            <div style={cardStyle}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <h2 style={{ ...secTitleStyle, margin: 0 }}><Paperclip size={16} /> Step 6 — Documents</h2>
                <div style={{ display: "flex", gap: 8 }}>
                  <Input value={otherDocName} onChange={(e) => setOtherDocName(e.target.value)} placeholder="Other document name..." />
                  <Button variant="secondary" onClick={addOtherDocument}><Plus size={13} /> Add Other</Button>
                </div>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                      <th style={{ padding: "10px 12px" }}>Document Name</th>
                      <th style={{ padding: "10px 12px" }}>Upload Document</th>
                      <th style={{ padding: "10px 12px" }}>File Name</th>
                      <th style={{ padding: "10px 12px" }}>Status</th>
                      <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.docs.map((doc) => (
                      <tr key={doc.id} style={{ borderTop: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px", fontWeight: 600 }}>{doc.name}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: 600, color: "#1D4ED8", cursor: "pointer" }}>
                            <Upload size={13} /> {doc.fileName ? "Replace" : "Upload"}
                            <input type="file" accept=".jpg,.jpeg,.png,.pdf" style={{ display: "none" }} onChange={(e) => handleDocUpload(doc.id, e.target.files?.[0])} />
                          </label>
                        </td>
                        <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--muted)" }}>{doc.fileName || "—"}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: doc.fileName ? "#DCFCE7" : "#FEF3C7", color: doc.fileName ? "#15803D" : "#B45309" }}>
                            {doc.fileName ? "Uploaded" : "Pending"}
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                          {doc.fileName && (
                            <div style={{ display: "inline-flex", gap: 4 }}>
                              <button type="button" title="Preview" style={iconBtnStyle} onClick={() => setPreviewFile({ name: doc.name, fileName: doc.fileName, url: doc.url, type: doc.type })}><Eye size={13} /></button>
                              <button type="button" title="Remove" style={iconBtnStyle} onClick={() => handleDocRemove(doc.id)}><Trash2 size={13} color="#DC2626" /></button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 7 — LOGIN & ACCESS */}
          {step === 7 && (
            <div style={cardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                <h2 style={{ ...secTitleStyle, margin: 0 }}><ShieldCheck size={16} /> Step 7 — Login &amp; Access</h2>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, color: "#17365D", cursor: "pointer" }}>
                  <input type="checkbox" checked={form.createLogin} onChange={(e) => setField("createLogin", e.target.checked)} />
                  Create Staff Login Account
                </label>
              </div>
              {!form.createLogin ? (
                <div style={{ fontSize: 13, color: "var(--muted)", background: "#F8FAFC", border: "1px dashed #CBD5E1", borderRadius: 10, padding: 20 }}>
                  Enable <strong>Create Staff Login Account</strong> to configure portal access (UI only — no account or password is created).
                </div>
              ) : (
                <div className="as-form-grid">
                  <div><label style={labelStyle}>Username</label><Input value={form.username} onChange={(e) => setField("username", e.target.value)} placeholder="e.g. emp.username" /></div>
                  <div><label style={labelStyle}>Official Email</label><Input type="email" value={form.loginEmail || form.officialEmail} onChange={(e) => setField("loginEmail", e.target.value)} /></div>
                  <div><label style={labelStyle}>User Role</label><Select value={form.userRole} onChange={(e) => setField("userRole", e.target.value)}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</Select></div>
                  <div><label style={labelStyle}>Login Status</label><Select value={form.loginStatus} onChange={(e) => setField("loginStatus", e.target.value)}><option value="Active">Active</option><option value="Inactive">Inactive</option></Select></div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
                      <input type="checkbox" checked={form.sendActivationLink} onChange={(e) => setField("sendActivationLink", e.target.checked)} />
                      Send Account Activation Link (pending backend integration)
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 8 — REVIEW & SUBMIT */}
          {step === 8 && (
            <>
              <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, background: "#F8FAFF", borderColor: "#BFDBFE" }}>
                <div style={{ width: 72, height: 72, borderRadius: 12, overflow: "hidden", background: "#fff", border: "1px solid #BFDBFE", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {form.photoUrl ? <img src={form.photoUrl} alt="Staff" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <User size={28} color="#64748B" />}
                </div>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontSize: 18, fontWeight: 700, color: "#17365D" }}>{fullName}</div>
                  <div style={{ fontSize: 12.5, color: "#475569", marginTop: 2 }}>
                    {form.employeeId} · {form.department || "Department —"} · {form.designation || "Designation —"}
                  </div>
                  <div style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>
                    {form.staffType} · Joining: {form.joiningDate || "—"} · Mobile: {form.mobile || "—"}
                  </div>
                </div>
              </div>

              {[
                { s: 1, title: "Personal Details", rows: [["Full Name", fullName], ["Gender", form.gender || "—"], ["DOB", form.dob || "—"], ["Blood Group", form.bloodGroup || "—"]] },
                { s: 2, title: "Contact & Address", rows: [["Mobile", form.mobile || "—"], ["Personal Email", form.personalEmail || "—"], ["City / State", [form.curCity, form.curState].filter(Boolean).join(", ") || "—"], ["Emergency Contact", form.emgName || "—"]] },
                { s: 3, title: "Employment Details", rows: [["Branch", form.branch], ["Staff Type", form.staffType], ["Department", form.department || "—"], ["Employment Type", form.employmentType]] },
                { s: 4, title: "Qualification & Experience", rows: [["Qualifications", `${form.qualifications.filter((q) => q.qualification).length} entered`], ["Experience Entries", `${form.experiences.length} entered`]] },
                { s: 5, title: "Bank & Statutory Details", rows: [["Bank Name", form.bankName || "—"], ["Account Number", maskValue(form.accountNo)], ["PAN", maskValue(form.pan)], ["Aadhaar", maskValue(form.aadhaar)]] },
                { s: 6, title: "Documents", rows: [["Uploaded", `${form.docs.filter((d) => d.fileName).length} of ${form.docs.length}`]] },
                { s: 7, title: "Login & Access", rows: [["Create Login", form.createLogin ? "Yes" : "No"], ["Role", form.createLogin ? form.userRole : "—"]] },
              ].map((sec) => (
                <div key={sec.title} style={cardStyle}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#17365D" }}>{sec.title}</h3>
                    <Button variant="secondary" onClick={() => goToStep(sec.s)}><Pencil size={12} /> Edit</Button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 8, fontSize: 12.5 }}>
                    {sec.rows.map(([k, v]) => (
                      <div key={k}><div style={{ fontSize: 11, color: "var(--muted)" }}>{k}</div><div style={{ fontWeight: 600, color: "#0F172A" }}>{v}</div></div>
                    ))}
                  </div>
                </div>
              ))}

              <div style={cardStyle}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, color: "#0F172A", cursor: "pointer" }}>
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                  I confirm that the information entered above is correct.
                </label>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="as-sticky-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Button variant="secondary" disabled={step === 1} onClick={() => goToStep(step - 1)}>
            <ArrowLeft size={14} /> Previous
          </Button>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--muted)" }}>Step {step} of 8</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {step < 8 ? (
            <>
              <Button variant="secondary" onClick={() => setDraftNoticeOpen(true)}><Save size={14} /> Save Draft</Button>
              <Button variant="primary" onClick={() => goToStep(step + 1)}>Save &amp; Next <ArrowRight size={14} /></Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><Eye size={14} /> Preview</Button>
              <Button variant="primary" disabled={!confirmed} onClick={() => setConfirmOpen(true)}><UserPlus size={14} /> {isEdit ? "Update Staff" : "Register Staff"}</Button>
            </>
          )}
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewFile && (
        <div style={modalOverlayStyle} onClick={() => setPreviewFile(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: "#17365D", fontSize: 16 }}>{previewFile.name} — {previewFile.fileName}</h3>
              <button type="button" style={iconBtnStyle} onClick={() => setPreviewFile(null)}><X size={14} /></button>
            </div>
            {String(previewFile.type || "").startsWith("image/") ? (
              <img src={previewFile.url} alt={previewFile.name} style={{ width: "100%", maxHeight: 460, objectFit: "contain", borderRadius: 8, border: "1px solid var(--border)" }} />
            ) : String(previewFile.type || "") === "application/pdf" ? (
              <iframe title={previewFile.name} src={previewFile.url} style={{ width: "100%", height: 460, border: "1px solid var(--border)", borderRadius: 8 }} />
            ) : (
              <div style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}><FileText size={32} /><p>Preview unavailable for this file type.</p></div>
            )}
          </div>
        </div>
      )}

      {/* Backend-pending Draft Notice */}
      {draftNoticeOpen && (
        <div style={modalOverlayStyle} onClick={() => setDraftNoticeOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Draft Persistence Pending Backend</h3>
            <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.55 }}>
              This page is strictly UI-only. Draft saving and browser/database persistence are not connected yet, so your entries remain in temporary session state while on this page.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <Button variant="primary" onClick={() => setDraftNoticeOpen(false)}>Understood</Button>
            </div>
          </div>
        </div>
      )}

      {/* Backend-pending Registration Modal */}
      {confirmOpen && (
        <div style={modalOverlayStyle} onClick={() => setConfirmOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Registration Pending Backend Integration</h3>
            <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.55 }}>
              All form steps for <strong>{fullName}</strong> are ready in the UI. Actual staff registration, Employee ID generation, document uploads, and login account creation will be activated in the backend phase.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Req() {
  return <span style={{ color: "#DC2626" }}>*</span>;
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 };
const secTitleStyle = { margin: "0 0 14px", fontSize: 15.5, fontWeight: 700, color: "#17365D", display: "flex", alignItems: "center", gap: 8 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const removeBtnStyle = { display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600, color: "#DC2626", background: "none", border: "none", cursor: "pointer" };
const eyeBtnStyle = { position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#64748B", display: "inline-flex" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
