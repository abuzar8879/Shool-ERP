import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Landmark,
  Smartphone,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
} from "../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_CLASSES, MOCK_SCHOOL } from "../data/mockDemoData.js";
import { getAdmissionSettings } from "../data/admissionSettingsStore.js";
import {
  DEMO_PARENT_ACCOUNT,
  addDemoApplication,
  clearEnquiryPrefill,
  getDemoApplications,
  linkEnquiryToApplication,
  loadEnquiryPrefill,
  registerDemoStudentAccount,
  splitFullName,
} from "../data/demoApplicationStore.js";

function calculateAge(dobStr) {
  if (!dobStr) return "";
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return "";
  const now = new Date();
  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  if (now.getDate() < dob.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return "";
  return `${years} Years ${months} Months`;
}

function createInitialFormState(enquiryPrefill = null) {
  const split = splitFullName(enquiryPrefill?.applicantName || "");
  const matchedClass = enquiryPrefill?.className
    ? MOCK_CLASSES.find((c) => c.className.toLowerCase() === enquiryPrefill.className.toLowerCase())?.className || enquiryPrefill.className
    : "";
  const validBranchId = enquiryPrefill?.branchId && MOCK_BRANCHES.some((b) => b.id === enquiryPrefill.branchId)
    ? enquiryPrefill.branchId
    : MOCK_BRANCHES[0].id;
  const validYearId = enquiryPrefill?.academicYearId && MOCK_ACADEMIC_YEARS.some((y) => y.id === enquiryPrefill.academicYearId)
    ? enquiryPrefill.academicYearId
    : (MOCK_ACADEMIC_YEARS.find((y) => y.isActive)?.id || MOCK_ACADEMIC_YEARS[0].id);

  return {
    // 1. Admission Details
    branchId: validBranchId,
    academicYearId: validYearId,
    className: matchedClass,
    medium: "English",
    admissionType: "Fresh Admission",
    // 2. Basic Student Personal Information
    firstName: split.firstName,
    middleName: split.middleName,
    lastName: split.lastName,
    regionalName: "",
    dob: enquiryPrefill?.dob || "",
    gender: enquiryPrefill?.gender || "",
    fatherMobile: String(enquiryPrefill?.phone || "").replace(/\D/g, "").slice(0, 10),
    // Silent prefill from enquiry (shown later in Edit Profile)
    prefilledGuardianName: enquiryPrefill?.guardianName || "",
    prefilledEmail: enquiryPrefill?.email || "",
    enquiryId: enquiryPrefill?.id || "",
    // 3. Payment Method
    paymentMethod: "UPI",
  };
}

export default function StudentRegistrationPage({ fromWorkspace = false, fromParent = false }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const enquiryId = searchParams.get("enquiryId") || "";

  const enquiryPrefill = useMemo(() => {
    if (!enquiryId) return null;
    return loadEnquiryPrefill(enquiryId);
  }, [enquiryId]);

  const [form, setForm] = useState(() => createInitialFormState(enquiryPrefill));
  const [openSections, setOpenSections] = useState({ s1: true, s2: true, s3: true });
  const [touched, setTouched] = useState(false);
  const [mode, setMode] = useState("form"); // "form" | "payment" | "success"
  const [submittedApp, setSubmittedApp] = useState(null);
  const [submittedCredentials, setSubmittedCredentials] = useState(null);
  const [showPassword, setShowPassword] = useState(true);
  const [paymentError, setPaymentError] = useState("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [toast, setToast] = useState("");

  const classSettings = useMemo(
    () =>
      getAdmissionSettings({
        schoolId: MOCK_SCHOOL.id,
        branchId: form.branchId,
        academicYearId: form.academicYearId,
        className: form.className,
      }),
    [form.branchId, form.academicYearId, form.className]
  );

  const feeConfig = useMemo(
    () => ({ formFee: classSettings.formFee, admissionFee: classSettings.admissionFee }),
    [classSettings]
  );
  const registrationFee = Number(feeConfig.formFee || 0);

  const fullName = useMemo(
    () => [form.firstName, form.middleName, form.lastName].map((s) => s.trim()).filter(Boolean).join(" "),
    [form.firstName, form.middleName, form.lastName]
  );

  const computedAge = useMemo(() => calculateAge(form.dob), [form.dob]);

  const validationErrors = useMemo(() => {
    const errs = {};
    if (!form.className) errs.className = "Please select a class.";
    if (!form.firstName.trim()) errs.firstName = "First name is required.";
    if (!form.lastName.trim()) errs.lastName = "Last name is required.";
    if (!form.dob) errs.dob = "Date of birth is required.";
    if (!form.gender) errs.gender = "Please select gender.";
    if (!/^\d{10}$/.test(form.fatherMobile)) errs.fatherMobile = "Enter 10-digit father mobile number.";
    return errs;
  }, [form]);

  const sectionCompletion = useMemo(
    () => ({
      s1: Boolean(form.className && form.medium && form.admissionType),
      s2: Boolean(
        form.firstName.trim() &&
          form.lastName.trim() &&
          form.dob &&
          form.gender &&
          /^\d{10}$/.test(form.fatherMobile)
      ),
      s3: true,
    }),
    [form]
  );

  const completedCount = Object.values(sectionCompletion).filter(Boolean).length;

  function toggleSection(key) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function buildApplicationRecord() {
    const existingList = getDemoApplications();
    const nextIdx = existingList.length + 1;
    const appNo = `APP-2026-${String(nextIdx).padStart(3, "0")}`;
    const appId = `app-2026-${String(nextIdx).padStart(3, "0")}-${Date.now().toString(36)}`;
    const branchObj = MOCK_BRANCHES.find((b) => b.id === form.branchId) || MOCK_BRANCHES[0];
    const yearObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === form.academicYearId) || MOCK_ACADEMIC_YEARS[0];
    const today = new Date().toISOString().slice(0, 10);

    return {
      id: appId,
      applicationNo: appNo,
      applicantName: fullName,
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim(),
      lastName: form.lastName.trim(),
      regionalName: form.regionalName.trim(),
      dob: form.dob,
      age: computedAge,
      gender: form.gender,
      placeOfBirth: "",
      nationality: "Indian",
      religion: "",
      category: "",
      motherTongue: "",
      bloodGroup: "",
      aadhaarMasked: "Not Provided",
      apaarMasked: "Not Provided",
      studentMobile: "",
      email: form.prefilledEmail || "",
      medicalInfo: "",
      studentPhotoUrl: "",
      studentSignatureUrl: "",
      parentSignatureUrl: "",
      className: form.className,
      sectionName: "",
      branchId: branchObj.id,
      branchName: branchObj.name,
      academicYearId: yearObj.id,
      academicYear: yearObj.name,
      medium: form.medium,
      admissionType: form.admissionType,
      applicationDate: today,
      status: "REGISTERED",
      source: enquiryId ? "Offline (Enquiry)" : "Online Registration",
      enquiryId: form.enquiryId || "",
      // Profile & document completion tracking for new workflow
      profileCompleted: false,
      documentsCompleted: false,
      submittedForVerification: false,
      ...(fromParent ? { parentAccountId: DEMO_PARENT_ACCOUNT.id } : {}),
      guardianName: form.prefilledGuardianName || "",
      motherName: "",
      relationship: "Father",
      mobile: form.fatherMobile,
      address: "",
      correspondenceAddress: {
        houseNo: "",
        building: "",
        street: "",
        area: "",
        landmark: "",
        city: "",
        taluka: "",
        district: "",
        state: "",
        country: "India",
        pinCode: "",
        line1: "",
      },
      permanentAddress: {
        houseNo: "",
        building: "",
        street: "",
        area: "",
        landmark: "",
        city: "",
        taluka: "",
        district: "",
        state: "",
        country: "India",
        pinCode: "",
        line1: "",
      },
      sameAsCorrespondence: true,
      singleParent: false,
      singleParentRole: "Mother",
      guardianApplicable: false,
      primaryContact: "Father",
      parents: {
        father: {
          name: form.prefilledGuardianName || "",
          relationship: "Father",
          qualification: "",
          occupation: "",
          designation: "",
          annualIncome: "",
          mobile: form.fatherMobile,
          email: "",
          officeAddress: "",
          photoUrl: "",
          photoName: "",
          signatureUrl: "",
          signatureName: "",
        },
        mother: {
          name: "",
          relationship: "Mother",
          qualification: "",
          occupation: "",
          designation: "",
          annualIncome: "",
          mobile: "",
          email: "",
          officeAddress: "",
          photoUrl: "",
          photoName: "",
          signatureUrl: "",
          signatureName: "",
        },
        guardian: {
          name: "",
          relationship: "",
          mobile: "",
          email: "",
        },
      },
      noPreviousSchool: form.className === "Nursery",
      previousEducation: {
        schoolName: "",
        board: "",
        previousClass: "",
        academicYear: "2025-2026",
        medium: "English",
        marksObtained: "",
        maxMarks: "",
        percentage: "",
        result: "",
        lcNumber: "",
      },
      hasSibling: false,
      siblings: [],
      documents: (classSettings.documents || []).map((doc) => ({
        id: doc.id,
        name: doc.name,
        required: Boolean(doc.required),
        formats: doc.formats || ["PDF", "JPG", "PNG"],
        fileName: "",
        dataUrl: "",
        status: "Not uploaded",
        verified: false,
        rejectionReason: "",
      })),
      customFields: (classSettings.customFields || []).map((cf) => ({
        id: cf.id,
        name: cf.name,
        type: cf.type,
        value: "",
      })),
      customFieldValues: {},
      settingsSnapshot: classSettings,
      assessment: {
        examEnabled: classSettings.entranceExamEnabled,
        examDate: classSettings.entranceExamEnabled ? "Pending" : "Not Applicable",
        marksObtained: "",
        maxMarks: classSettings.entranceExamEnabled ? String(classSettings.examMaximumScore || 100) : "N/A",
        interviewEnabled: classSettings.interviewEnabled,
        interviewDate: classSettings.interviewEnabled ? "Pending" : "Not Applicable",
        interviewResult: classSettings.interviewEnabled ? "Pending" : "Not Applicable",
        meritPosition: "To Be Assigned",
        decision: "Pending Review",
      },
      fees: {
        formFee: registrationFee,
        formFeePaid: registrationFee > 0,
        paymentStatus: registrationFee > 0 ? "Paid" : "Not Required",
        transactionId: registrationFee > 0 ? `TXN-2026-${Math.floor(100000 + Math.random() * 900000)}` : "",
        formReceiptNo: registrationFee > 0 ? `FORM-2026-${Math.floor(1000 + Math.random() * 9000)}` : "",
        admissionFee: feeConfig.admissionFee || 18500,
        paidAmount: 0,
        receiptNo: "",
        paymentMethod: registrationFee > 0 ? form.paymentMethod : "Not Required",
        paidDate: today,
      },
      declarationAccepted: false,
      declarationPlace: "",
      declarationDate: today,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: enquiryId ? "Registered from Enquiry" : "Student Registered",
          by: enquiryId || fromWorkspace ? "School Admin" : "Online Registration",
          note:
            registrationFee > 0
              ? `Registration fee ₹${registrationFee} paid (${form.paymentMethod}). Profile completion pending.`
              : "No registration fee required (₹0). Profile completion pending.",
        },
      ],
    };
  }

  function finalizeSubmission(txnOverride = null) {
    if (submittedApp) return;
    const newRecord = buildApplicationRecord();
    if (txnOverride) {
      newRecord.fees.transactionId = txnOverride;
    }

    const seqNum = newRecord.applicationNo.split("-").pop() || "006";
    const yearShort = new Date().getFullYear();
    const creds = {
      username: `STU${yearShort}${seqNum}`,
      password: `Pass@${Math.floor(1000 + Math.random() * 9000)}`,
    };

    const studentAccount = registerDemoStudentAccount({
      username: creds.username,
      password: creds.password,
      applicationId: newRecord.id,
      fullName: newRecord.applicantName,
      schoolName: MOCK_SCHOOL.name,
    });

    newRecord.studentAccountId = studentAccount.id;
    newRecord.loginCredentials = creds;
    addDemoApplication(newRecord);

    if (form.enquiryId) {
      linkEnquiryToApplication(form.enquiryId, newRecord.id);
      clearEnquiryPrefill(form.enquiryId);
    }

    setSubmittedApp(newRecord);
    setSubmittedCredentials(creds);
    setShowPassword(true);
    setMode("success");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSubmitOrProceed() {
    setTouched(true);
    if (Object.keys(validationErrors).length > 0) {
      setToast("Please complete the highlighted required fields.");
      return;
    }
    if (registrationFee === 0) {
      finalizeSubmission();
    } else {
      setPaymentError("");
      setMode("payment");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleSimulatedPayment(outcome) {
    if (paymentProcessing || submittedApp) return;
    setPaymentError("");
    if (outcome === "fail") {
      setPaymentError("Simulated payment failed (bank declined). Your form details are preserved — please retry or choose another method.");
      return;
    }
    if (outcome === "cancel") {
      setPaymentError("Payment was cancelled. Your form details are preserved — click Pay to retry.");
      return;
    }
    setPaymentProcessing(true);
    setTimeout(() => {
      setPaymentProcessing(false);
      finalizeSubmission(`TXN-2026-${Math.floor(100000 + Math.random() * 900000)}`);
    }, 350);
  }

  async function copyText(txt, label) {
    try {
      await navigator.clipboard.writeText(txt);
      setToast(`${label} copied.`);
    } catch {
      setToast(`${label}: ${txt}`);
    }
  }

  function handleSuccessOk() {
    if (fromWorkspace && enquiryId) {
      if (window.opener) {
        window.close();
      } else {
        navigate("/workspace/enquiries");
      }
      return;
    }
    navigate("/login");
  }

  const sectionHeader = (key, num, title) => (
    <button
      type="button"
      onClick={() => toggleSection(key)}
      aria-expanded={openSections[key]}
      style={{
        width: "100%",
        padding: "14px 18px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        border: 0,
        background: openSections[key] ? "var(--primary-soft)" : "#ffffff",
        borderBottom: openSections[key] ? "1px solid var(--primary-light)" : "none",
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span
          style={{
            width: 28,
            height: 28,
            borderRadius: 8,
            background: sectionCompletion[key] ? "var(--primary)" : "var(--border)",
            color: sectionCompletion[key] ? "#ffffff" : "var(--text-primary)",
            display: "grid",
            placeItems: "center",
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {sectionCompletion[key] ? <Check size={15} /> : num}
        </span>
        <strong style={{ fontSize: 15.5, color: "var(--heading)" }}>{title}</strong>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <StatusBadge tone={sectionCompletion[key] ? "success" : "neutral"}>
          {sectionCompletion[key] ? "Complete" : "Pending"}
        </StatusBadge>
        <ChevronDown
          size={17}
          style={{
            color: "var(--primary)",
            transform: openSections[key] ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.18s ease",
          }}
        />
      </div>
    </button>
  );

  // REGISTRATION FEE PAYMENT SCREEN (when registrationFee > 0)
  if (mode === "payment") {
    const yearName = MOCK_ACADEMIC_YEARS.find((y) => y.id === form.academicYearId)?.name || "2026-2027";
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg-workspace)", padding: "32px 16px" }}>
        <ToastNotification message={toast} onClose={() => setToast("")} />
        <div style={{ maxWidth: 620, margin: "0 auto" }} className="ps-card">
          <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--primary)", color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <GraduationCap size={24} />
            </div>
            <div>
              <strong style={{ fontSize: 17, display: "block", color: "var(--heading)" }}>{MOCK_SCHOOL.name}</strong>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Registration Fee Payment</span>
            </div>
          </div>

          <div style={{ background: "var(--primary-soft)", border: "1px solid var(--primary-light)", borderRadius: 10, padding: 14, margin: "16px 0", display: "grid", gap: 8, fontSize: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Student Name</span><strong>{fullName}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Class Applied For</span><strong>{form.className}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Academic Year</span><strong>{yearName}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--primary-light)", paddingTop: 8, marginTop: 4 }}>
              <strong style={{ color: "var(--heading)" }}>Registration Fee Payable</strong>
              <strong style={{ fontSize: 18, color: "var(--primary)" }}>₹{registrationFee}</strong>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 8 }}>Select Payment Method</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
              {[
                { id: "UPI", label: "UPI", icon: <Smartphone size={17} /> },
                { id: "Debit / Credit Card", label: "Debit / Credit Card", icon: <CreditCard size={17} /> },
                { id: "Net Banking", label: "Net Banking", icon: <Landmark size={17} /> },
              ].map((m) => {
                const active = form.paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setForm({ ...form, paymentMethod: m.id })}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "11px 12px",
                      borderRadius: 9,
                      border: `1.5px solid ${active ? "var(--primary)" : "var(--border-strong)"}`,
                      background: active ? "var(--primary-soft)" : "#ffffff",
                      color: active ? "var(--heading)" : "var(--text-primary)",
                      fontWeight: active ? 600 : 500,
                      fontSize: 13.5,
                      cursor: "pointer",
                    }}
                  >
                    {m.icon}
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {paymentError && (
            <div role="alert" style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 13px", borderRadius: 9, background: "var(--red-50)", border: "1px solid var(--red-200)", color: "var(--red-700)", fontSize: 13.5, marginBottom: 14 }}>
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{paymentError}</span>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <Button variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => setMode("form")} disabled={paymentProcessing}>
              Back to Form
            </Button>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button size="sm" variant="ghost" onClick={() => handleSimulatedPayment("fail")} disabled={paymentProcessing}>
                Simulate Failure
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleSimulatedPayment("cancel")} disabled={paymentProcessing}>
                Simulate Cancel
              </Button>
              <Button variant="primary" loading={paymentProcessing} onClick={() => handleSimulatedPayment("success")}>
                Pay ₹{registrationFee} &amp; Complete Registration
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STREAMLINED REGISTRATION FORM
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-workspace)", paddingBottom: 90 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Clean Dedicated Header */}
      <header style={{ background: "#ffffff", borderBottom: "1px solid var(--border)", padding: "14px 24px", position: "sticky", top: 0, zIndex: 30 }}>
        <div style={{ maxWidth: 1040, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: "var(--primary)", color: "#fff", display: "grid", placeItems: "center" }}>
              <GraduationCap size={20} />
            </div>
            <div>
              <strong style={{ fontSize: 16, display: "block" }}>{MOCK_SCHOOL.name}</strong>
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                {enquiryId ? "Offline Admission Registration (From Enquiry)" : "Student Admission Registration"}
              </span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StatusBadge tone="blue">{completedCount} / 3 Sections Complete</StatusBadge>
            {fromWorkspace && (
              <Button
                size="sm"
                variant="secondary"
                icon={<ArrowLeft size={14} />}
                onClick={() => (window.opener ? window.close() : navigate(enquiryId ? "/workspace/enquiries" : "/workspace/applications"))}
              >
                {enquiryId ? "Back to Enquiries" : "Back to Applications"}
              </Button>
            )}
            {fromParent && (
              <Button size="sm" variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => navigate("/parent-portal")}>
                Back to Parent Portal
              </Button>
            )}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1040, margin: "20px auto", padding: "0 16px", display: "flex", flexDirection: "column", gap: 14 }}>
        {enquiryPrefill && (
          <div
            style={{
              background: "var(--primary-soft)",
              border: "1px solid var(--primary-light)",
              borderRadius: 10,
              padding: "11px 16px",
              fontSize: 13.5,
              color: "var(--heading)",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <CheckCircle2 size={17} style={{ color: "var(--primary)", flexShrink: 0 }} />
            <span>
              <strong>Pre-filled from Enquiry:</strong> {enquiryPrefill.applicantName} ({enquiryPrefill.className} · {enquiryPrefill.phone}). Please complete the remaining fields and click Register.
            </span>
          </div>
        )}

        {/* 1. Admission Details */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s1", 1, "Admission Details")}
          {openSections.s1 && (
            <div style={{ padding: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}>
              <FormField label="School Name">
                <Input value={MOCK_SCHOOL.name} disabled />
              </FormField>
              <FormField label="Academic Year">
                <Select value={form.academicYearId} onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}>
                  {MOCK_ACADEMIC_YEARS.map((y) => <option key={y.id} value={y.id}>{y.name}{y.isActive ? " (Active)" : ""}</option>)}
                </Select>
              </FormField>
              <FormField label="Branch">
                <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                  {MOCK_BRANCHES.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </FormField>
              <FormField label="Class Applied For" required error={touched ? validationErrors.className : ""}>
                <Select value={form.className} invalid={touched && Boolean(validationErrors.className)} onChange={(e) => setForm({ ...form, className: e.target.value })}>
                  <option value="">Select class...</option>
                  {MOCK_CLASSES.map((c) => <option key={c.id} value={c.className}>{c.className}</option>)}
                  <option value="Class 3">Class 3</option>
                </Select>
              </FormField>
              <FormField label="Medium of Instruction">
                <Select value={form.medium} onChange={(e) => setForm({ ...form, medium: e.target.value })}>
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Marathi">Marathi</option>
                </Select>
              </FormField>
              <FormField label="Admission Type">
                <Select value={form.admissionType} onChange={(e) => setForm({ ...form, admissionType: e.target.value })}>
                  <option value="Fresh Admission">Fresh Admission</option>
                  <option value="Transfer Admission">Transfer Admission</option>
                </Select>
              </FormField>
            </div>
          )}
        </section>

        {/* 2. Student Personal Information (Basic Registration Fields Only) */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s2", 2, "Student Personal Information")}
          {openSections.s2 && (
            <div style={{ padding: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
                <FormField label="First Name" required error={touched ? validationErrors.firstName : ""}>
                  <Input
                    value={form.firstName}
                    invalid={touched && Boolean(validationErrors.firstName)}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    placeholder="Enter first name"
                  />
                </FormField>
                <FormField label="Middle Name">
                  <Input
                    value={form.middleName}
                    onChange={(e) => setForm({ ...form, middleName: e.target.value })}
                    placeholder="Enter middle name"
                  />
                </FormField>
                <FormField label="Last Name" required error={touched ? validationErrors.lastName : ""}>
                  <Input
                    value={form.lastName}
                    invalid={touched && Boolean(validationErrors.lastName)}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    placeholder="Enter last name"
                  />
                </FormField>
                <FormField label="Full Name">
                  <Input value={fullName} disabled placeholder="Generated automatically" />
                </FormField>
                <FormField label="Name in Regional Language">
                  <Input
                    value={form.regionalName}
                    onChange={(e) => setForm({ ...form, regionalName: e.target.value })}
                    placeholder="Optional"
                  />
                </FormField>
                <FormField label="Date of Birth" required error={touched ? validationErrors.dob : ""}>
                  <Input
                    type="date"
                    value={form.dob}
                    invalid={touched && Boolean(validationErrors.dob)}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  />
                </FormField>
                <FormField label="Age">
                  <Input value={computedAge} disabled placeholder="Calculated from DOB" />
                </FormField>
                <FormField label="Gender" required error={touched ? validationErrors.gender : ""}>
                  <Select
                    value={form.gender}
                    invalid={touched && Boolean(validationErrors.gender)}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  >
                    <option value="">Select gender...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </Select>
                </FormField>
                <FormField label="Father Mobile Number" required error={touched ? validationErrors.fatherMobile : ""}>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.fatherMobile}
                    invalid={touched && Boolean(validationErrors.fatherMobile)}
                    onChange={(e) => setForm({ ...form, fatherMobile: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                    placeholder="10-digit mobile number"
                  />
                </FormField>
              </div>
              <p style={{ margin: "14px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
                After registration, log in with the generated username &amp; password to complete your remaining profile details and upload required documents.
              </p>
            </div>
          )}
        </section>

        {/* 3. Registration Fee */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s3", 3, "Registration Fee")}
          {openSections.s3 && (
            <div style={{ padding: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14, alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Registration Form Fee</div>
                <strong style={{ fontSize: 22, color: "var(--primary)" }}>₹{registrationFee}</strong>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {registrationFee === 0 ? "No registration fee required for this class" : "Non-refundable Registration Form Fee"}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Payment Step</div>
                <strong>{registrationFee === 0 ? "Direct Registration (₹0)" : "Collected before submission"}</strong>
              </div>
              <div>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Admission Fee (Separate · After Approval)</div>
                <strong>₹{(feeConfig.admissionFee || 18500).toLocaleString("en-IN")}</strong>
              </div>
            </div>
          )}
        </section>

        <StickyActionBar
          left={<span style={{ fontSize: 13.5, fontWeight: 600 }}>Registration Fee: ₹{registrationFee} · {completedCount}/3 sections complete</span>}
        >
          <Button variant="primary" icon={<CheckCircle2 size={15} />} onClick={handleSubmitOrProceed}>
            {registrationFee > 0 ? `Proceed to Payment (₹${registrationFee})` : "Register"}
          </Button>
        </StickyActionBar>
      </main>

      {/* REGISTRATION SUCCESS POPUP MODAL WITH CREDENTIALS */}
      {mode === "success" && submittedApp && submittedCredentials && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" aria-labelledby="reg-success-title">
          <div className="ps-modal" style={{ width: "min(100%, 500px)" }}>
            <div style={{ textAlign: "center", paddingBottom: 14, borderBottom: "1px solid var(--border)" }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 999,
                  background: "var(--success-bg)",
                  color: "var(--success)",
                  display: "grid",
                  placeItems: "center",
                  margin: "0 auto 10px",
                }}
              >
                <CheckCircle2 size={32} />
              </div>
              <h2 id="reg-success-title" style={{ margin: "0 0 4px", fontSize: 21, fontWeight: 700, color: "var(--heading)" }}>
                Registration Successful!
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                {Number(submittedApp.fees?.formFee || 0) > 0
                  ? `Payment of ₹${submittedApp.fees.formFee} completed successfully (${submittedApp.fees.transactionId}).`
                  : "Your student registration has been completed successfully."}
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 14, fontSize: 13.5 }}>
              <div style={{ padding: "8px 10px", background: "var(--bg-workspace)", borderRadius: 8 }}>
                <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Application No</div>
                <strong style={{ color: "var(--primary)" }}>{submittedApp.applicationNo}</strong>
              </div>
              <div style={{ padding: "8px 10px", background: "var(--bg-workspace)", borderRadius: 8 }}>
                <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Student Name</div>
                <strong>{submittedApp.applicantName}</strong>
              </div>
            </div>

            <div
              style={{
                marginTop: 14,
                padding: 14,
                borderRadius: 10,
                background: "var(--primary-soft)",
                border: "1.5px solid var(--primary-light)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 14.5, color: "var(--heading)" }}>
                <KeyRound size={16} style={{ color: "var(--primary)" }} />
                <span>Student Login Credentials</span>
              </div>

              <div style={{ background: "#ffffff", border: "1px solid var(--primary-light)", borderRadius: 8, padding: "8px 11px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Username</div>
                  <strong style={{ fontSize: 15, letterSpacing: "0.02em" }}>{submittedCredentials.username}</strong>
                </div>
                <Button size="sm" variant="soft" icon={<Copy size={13} />} onClick={() => copyText(submittedCredentials.username, "Username")}>
                  Copy
                </Button>
              </div>

              <div style={{ background: "#ffffff", border: "1px solid var(--primary-light)", borderRadius: 8, padding: "8px 11px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>Password</div>
                  <strong style={{ fontSize: 15, letterSpacing: "0.02em" }}>
                    {showPassword ? submittedCredentials.password : "•••••••••"}
                  </strong>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((v) => !v)}
                    icon={showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                  />
                  <Button size="sm" variant="soft" icon={<Copy size={13} />} onClick={() => copyText(submittedCredentials.password, "Password")}>
                    Copy
                  </Button>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 12.5, color: "var(--heading)", lineHeight: 1.45 }}>
                Please save these credentials. Use them to log in to the Student Portal, complete your profile details, and upload required documents.
              </p>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
              <Button
                variant="secondary"
                icon={<Copy size={14} />}
                onClick={() =>
                  copyText(
                    `Username: ${submittedCredentials.username}\nPassword: ${submittedCredentials.password}`,
                    "Credentials"
                  )
                }
              >
                Copy Both
              </Button>
              <Button variant="primary" onClick={handleSuccessOk}>
                {fromWorkspace && enquiryId ? "OK" : "OK — Go to Login"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
