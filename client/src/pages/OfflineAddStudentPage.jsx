import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, KeyRound } from "lucide-react";
import { StudentEditProfileForm } from "../components/StudentEditProfileForm.jsx";
import { Button, ToastNotification } from "../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_SCHOOL } from "../data/mockDemoData.js";
import { getAdmissionSettings } from "../data/admissionSettingsStore.js";
import { addDemoApplication, getDemoApplications, getDemoStudentAccounts, registerDemoStudentAccount, updateDemoApplication } from "../data/demoApplicationStore.js";

export default function OfflineAddStudentPage() {
  const navigate = useNavigate();
  const [stage, setStage] = useState("profile");
  const [credentials, setCredentials] = useState(null);
  const [application, setApplication] = useState(null);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const [feeMethod, setFeeMethod] = useState("Cash");
  const baseSettings = useMemo(() => getAdmissionSettings({
    schoolId: MOCK_SCHOOL.id,
    branchId: MOCK_BRANCHES[0].id,
    academicYearId: MOCK_ACADEMIC_YEARS.find((year) => year.isActive)?.id || MOCK_ACADEMIC_YEARS[0].id,
    className: "Class 1",
  }), []);
  const blankApplication = useMemo(() => ({
    id: "offline-new-student",
    applicationNo: "New Student",
    applicantName: "",
    className: "Class 1",
    branchId: MOCK_BRANCHES[0].id,
    academicYearId: MOCK_ACADEMIC_YEARS.find((year) => year.isActive)?.id || MOCK_ACADEMIC_YEARS[0].id,
    medium: "English",
    admissionType: "Fresh Admission",
    parents: { father: {}, mother: {}, guardian: {} },
    correspondenceAddress: {}, permanentAddress: {}, previousEducation: {},
    documents: [],
  }), []);

  function saveProfile(patch) {
    const settings = getAdmissionSettings({
      schoolId: MOCK_SCHOOL.id,
      branchId: patch.branchId,
      academicYearId: patch.academicYearId,
      className: patch.className,
    });
    const current = getDemoApplications();
    const nextIdx = current.length + 1;
    const year = new Date().getFullYear();
    const sequence = String(nextIdx).padStart(3, "0");
    const id = `offline-${year}-${Date.now().toString(36)}`;
    let username = `STU${year}${sequence}`;
    const existingUsernames = new Set(getDemoStudentAccounts().map((account) => String(account.username).toLowerCase()));
    let usernameSuffix = nextIdx;
    while (existingUsernames.has(username.toLowerCase())) {
      usernameSuffix += 1;
      username = `STU${year}${String(usernameSuffix).padStart(3, "0")}`;
    }
    const password = `Pass@${Math.floor(1000 + Math.random() * 9000)}`;
    const documents = (settings.documents || baseSettings.documents || []).map((doc) => {
      const uploaded = (patch.documents || []).find((item) => item.id === doc.id || String(item.name || "").toLowerCase() === String(doc.name || "").toLowerCase());
      return {
        id: doc.id,
        name: doc.name,
        required: Boolean(doc.required),
        formats: doc.formats || ["PDF", "JPG", "PNG"],
        fileName: uploaded?.fileName || "",
        dataUrl: uploaded?.dataUrl || "",
        status: uploaded?.status || "Not uploaded",
        verified: Boolean(uploaded?.verified),
      };
    });
    const credentialsForStudent = { username, password };
    const record = {
      ...blankApplication,
      ...patch,
      id,
      applicationNo: `APP-${year}-${sequence}`,
      applicationDate: new Date().toISOString().slice(0, 10),
      status: "REGISTERED",
      source: "Offline (Admin)",
      profileCompleted: true,
      documentsCompleted: documents.filter((doc) => doc.required).length === 0,
      submittedForVerification: false,
      documents,
      settingsSnapshot: settings,
      fees: {
        formFee: Number(settings.formFee || 0),
        formFeePaid: Number(settings.formFee || 0) === 0,
        paymentStatus: Number(settings.formFee || 0) === 0 ? "Paid" : "Pending",
        admissionFee: Number(settings.admissionFee || 0),
        paidAmount: 0,
        paymentMethod: "Cash",
      },
      history: [{ date: new Date().toLocaleString("en-IN"), action: "Offline Student Added", by: "School Admin", note: "Profile completed at the school office." }],
    };
    const account = registerDemoStudentAccount({ username, password, applicationId: id, fullName: patch.applicantName, schoolName: MOCK_SCHOOL.name });
    record.studentAccountId = account.id;
    record.loginCredentials = credentialsForStudent;
    addDemoApplication(record);
    setApplication(record);
    setCredentials(credentialsForStudent);
    setStage("credentials");
  }

  function finishFeeStep() {
    if (!application) return;
    const updated = {
      ...application,
      fees: { ...application.fees, formFeePaid: true, paymentStatus: "Paid", paidAmount: application.fees.formFee, paymentMethod: feeMethod, paidDate: new Date().toISOString().slice(0, 10) },
    };
    // Updating through the common store keeps the application and student portal in sync.
    updateDemoApplication(application.id, { fees: updated.fees });
    setApplication(updated);
    setStage("documents");
  }

  if (stage === "documents" && application) {
    return <div style={{ maxWidth: 1180, margin: "0 auto", padding: "22px 18px" }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
      <AdminEditStudentPageForDocs applicationId={application.id} onComplete={() => { setToastTone("success"); setToast("Student added successfully. Reloading..."); setTimeout(() => window.location.assign("/workspace/applications"), 1800); }} />
    </div>;
  }

  return <main style={{ minHeight: "100vh", background: "var(--bg-workspace)", padding: "22px 18px 36px" }}>
    <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
    <div style={{ maxWidth: 1120, margin: "0 auto" }}>
      <Button variant="secondary" size="sm" icon={<ArrowLeft size={14} />} onClick={() => navigate("/workspace/applications")}>Back to Applications</Button>
      <h1 style={{ margin: "18px 0 5px", color: "var(--heading)" }}>Add Student</h1>
      <p style={{ margin: "0 0 18px", color: "var(--text-secondary)" }}>Complete the student profile, record the registration fee, then upload the required documents.</p>
      {stage === "profile" && <StudentEditProfileForm key="offline-add-profile" application={blankApplication} settings={baseSettings} hideHeader isAdminEdit submitLabel="Save Profile & Generate Login" showNextArrow={false} onSave={saveProfile} onCancel={() => navigate("/workspace/applications")} />}
      {stage === "credentials" && <div className="ps-backdrop" role="dialog" aria-modal="true"><section className="ps-modal" style={{ width: "min(100%, 560px)", padding: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, color: "var(--primary)" }}><KeyRound size={20}/><h2 style={{ margin: 0 }}>Student login created</h2></div>
        <p>Save these credentials for the student.</p>
        <p><strong>Username:</strong> {credentials.username}</p><p><strong>Password:</strong> {credentials.password}</p>
        <Button onClick={() => setStage("fee")}>Continue to registration fee</Button>
      </section></div>}
      {stage === "fee" && application && <section className="ps-card" style={{ maxWidth: 620, margin: "24px auto", padding: 24 }}>
        <h2 style={{ marginTop: 0 }}>Registration fee</h2>
        <p>Fee due: <strong>₹{Number(application.fees.formFee || 0).toLocaleString("en-IN")}</strong></p>
        <p>Record the registration fee as collected to continue to document upload.</p>
        {Number(application.fees.formFee || 0) > 0 && <label style={{ display: "block", margin: "12px 0" }}>Payment method <select value={feeMethod} onChange={(event) => setFeeMethod(event.target.value)}><option>Cash</option><option>UPI</option><option>Bank Transfer</option><option>Card</option></select></label>}
        <Button onClick={finishFeeStep}><Check size={15}/> {application.fees.formFee ? "Mark fee collected & upload documents" : "Continue to upload documents"}</Button>
      </section>}
    </div>
  </main>;
}

function AdminEditStudentPageForDocs({ applicationId, onComplete }) {
  const [Editor, setEditor] = useState(null);
  React.useEffect(() => { import("./AdminEditStudentPage.jsx").then((module) => setEditor(() => module.default)); }, []);
  if (!Editor) return <div className="ps-card" style={{ padding: 20 }}>Loading documents…</div>;
  return <Editor applicationId={applicationId} initialTab="documents" onOfflineAddComplete={onComplete} />;
}
