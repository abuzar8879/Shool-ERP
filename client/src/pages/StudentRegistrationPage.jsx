import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  IndianRupee,
  KeyRound,
  Landmark,
  Plus,
  Printer,
  Save,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import {
  Button,
  Checkbox,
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
  clearRegistrationDraft,
  getDemoApplications,
  loadRegistrationDraft,
  maskIdentifier,
  saveRegistrationDraft,
} from "../data/demoApplicationStore.js";
import { ApplicationFormDocument } from "../components/ApplicationFormDocument.jsx";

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

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

const EMPTY_ADDRESS = {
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
};

const EMPTY_PARENT = {
  name: "",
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
};

function createInitialFormState() {
  return {
    // 1. Admission
    branchId: MOCK_BRANCHES[0].id,
    academicYearId: MOCK_ACADEMIC_YEARS[0].id,
    className: "",
    medium: "English",
    admissionType: "Fresh Admission",
    // 2. Student Personal (never pre-select gender/names)
    firstName: "",
    middleName: "",
    lastName: "",
    regionalName: "",
    dob: "",
    gender: "",
    placeOfBirth: "",
    nationality: "Indian",
    religion: "",
    category: "",
    motherTongue: "",
    bloodGroup: "",
    aadhaarNumber: "",
    apaarId: "",
    studentMobile: "",
    email: "",
    medicalInfo: "",
    studentPhotoUrl: "",
    studentPhotoName: "",
    studentSignatureUrl: "",
    studentSignatureName: "",
    // 3. Parents & Guardian
    singleParent: false,
    singleParentRole: "Mother",
    guardianApplicable: false,
    primaryContact: "Father",
    father: { ...EMPTY_PARENT },
    mother: { ...EMPTY_PARENT },
    guardian: { ...EMPTY_PARENT, relationship: "" },
    additionalGuardian: false,
    extraGuardian: { name: "", relationship: "", mobile: "", email: "" },
    // 4 & 5. Addresses
    correspondenceAddress: { ...EMPTY_ADDRESS },
    sameAsCorrespondence: true,
    permanentAddress: { ...EMPTY_ADDRESS },
    // 6. Previous Education
    noPreviousSchool: false,
    previousEducation: {
      schoolName: "",
      schoolAddress: "",
      board: "",
      previousClass: "",
      academicYear: "2025-2026",
      medium: "English",
      marksObtained: "",
      maxMarks: "",
      grade: "",
      result: "",
      lcNumber: "",
      lcDate: "",
    },
    // 7. Siblings
    hasSibling: false,
    siblings: [{ name: "", admissionNo: "", className: "", division: "", relationship: "" }],
    // 8. Additional Documents
    docs: {
      birthCertificate: null, // { name, type, dataUrl }
      aadhaarCard: null,
      previousMarksheet: null,
      transferCertificate: null,
      additionalDocs: [],
    },
    dynamicDocs: {},
    customFieldValues: {},
    // 9. Registration Fee
    paymentMethod: "UPI",
    // 10. Declaration
    declarationAccepted: false,
    declarationPlace: "Pune, Maharashtra",
    declarationDate: new Date().toISOString().slice(0, 10),
    parentSignatureUrl: "",
    parentSignatureName: "",
  };
}

function UploadBox({ label, required = false, accept = ".jpg,.jpeg,.png", valueUrl, fileName, onUpload, onRemove, hint = "Max 5 MB" }) {
  const [err, setErr] = useState("");
  const [dragOver, setDragOver] = useState(false);

  async function processFile(file) {
    setErr("");
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErr("File size must be under 5 MB.");
      return;
    }
    const allowedExts = accept.split(",").map((x) => x.trim().toLowerCase());
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (!allowedExts.includes(ext)) {
      setErr(`Allowed formats: ${accept}`);
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    onUpload?.({ name: file.name, type: file.type || ext, dataUrl });
  }

  const isPdf = fileName?.toLowerCase().endsWith(".pdf") || valueUrl?.startsWith("data:application/pdf");

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        processFile(e.dataTransfer.files?.[0]);
      }}
      style={{
        border: `1.5px dashed ${dragOver ? "var(--primary)" : valueUrl ? "var(--primary-light)" : "var(--border-strong)"}`,
        background: dragOver ? "var(--primary-soft)" : valueUrl ? "var(--surface-secondary)" : "#ffffff",
        borderRadius: 10,
        padding: 12,
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
        <strong style={{ fontSize: 13.5 }}>{label}</strong>
        <StatusBadge tone={required ? "blue" : "neutral"}>{required ? "Required" : "Optional"}</StatusBadge>
      </div>

      {valueUrl ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {isPdf ? (
            <div style={{ width: 46, height: 46, borderRadius: 8, background: "var(--primary-soft)", color: "var(--primary)", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <FileText size={22} />
            </div>
          ) : (
            <img src={valueUrl} alt={label} style={{ width: 46, height: 46, borderRadius: 8, objectFit: "cover", border: "1px solid var(--border)" }} />
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fileName || "Uploaded file"}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--primary)", cursor: "pointer" }}>
                Replace
                <input type="file" accept={accept} style={{ display: "none" }} onChange={(e) => processFile(e.target.files?.[0])} />
              </label>
              {onRemove && (
                <button type="button" onClick={onRemove} style={{ border: 0, background: "transparent", color: "var(--red-700)", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, color: "var(--text-secondary)", padding: "6px 0" }}>
          <Upload size={16} style={{ color: "var(--primary)" }} />
          <span>Drag &amp; drop or <strong>browse</strong> ({accept}) · {hint}</span>
          <input type="file" accept={accept} style={{ display: "none" }} onChange={(e) => processFile(e.target.files?.[0])} />
        </label>
      )}
      {err && <span style={{ fontSize: 12, color: "var(--red-700)" }}>{err}</span>}
    </div>
  );
}

export default function StudentRegistrationPage({ fromWorkspace = false, fromParent = false }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => loadRegistrationDraft() || createInitialFormState());
  const [openSections, setOpenSections] = useState({
    s1: true, s2: true, s3: true, s4: true, s5: false, s6: true, s7: false, s8: true, s9: true, s10: true,
  });
  const [touched, setTouched] = useState(false);
  const [mode, setMode] = useState("form"); // "form" | "preview" | "payment" | "success"
  const [submittedApp, setSubmittedApp] = useState(null);
  const [submittedCredentials, setSubmittedCredentials] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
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

  useEffect(() => {
    if (form.sameAsCorrespondence) {
      setForm((prev) => ({ ...prev, permanentAddress: { ...prev.correspondenceAddress } }));
    }
  }, [form.sameAsCorrespondence, form.correspondenceAddress]);

  const fullName = useMemo(
    () => [form.firstName, form.middleName, form.lastName].map((s) => s.trim()).filter(Boolean).join(" "),
    [form.firstName, form.middleName, form.lastName]
  );

  const computedAge = useMemo(() => calculateAge(form.dob), [form.dob]);

  const computedPercentage = useMemo(() => {
    const obt = Number(form.previousEducation.marksObtained);
    const max = Number(form.previousEducation.maxMarks);
    if (!obt || !max || max <= 0) return "";
    return `${((obt / max) * 100).toFixed(1)}%`;
  }, [form.previousEducation.marksObtained, form.previousEducation.maxMarks]);

  const isNursery = form.className === "Nursery";
  const showFather = !form.singleParent || form.singleParentRole === "Father";
  const showMother = !form.singleParent || form.singleParentRole === "Mother";

  const validationErrors = useMemo(() => {
    const errs = {};
    if (!form.className) errs.className = "Please select a class.";
    if (!form.firstName.trim()) errs.firstName = "First name is required.";
    if (!form.lastName.trim()) errs.lastName = "Last name is required.";
    if (!form.dob) errs.dob = "Date of birth is required.";
    if (!form.gender) errs.gender = "Please select gender.";
    if (showFather && !form.father.name.trim()) errs.fatherName = "Father name is required.";
    if (showFather && !/^\d{10}$/.test(form.father.mobile)) errs.fatherMobile = "Enter 10-digit mobile number.";
    if (showMother && !form.mother.name.trim()) errs.motherName = "Mother name is required.";
    if (showMother && !/^\d{10}$/.test(form.mother.mobile)) errs.motherMobile = "Enter 10-digit mobile number.";
    if (form.guardianApplicable && !form.guardian.name.trim()) errs.guardianName = "Guardian name is required.";
    if (!form.correspondenceAddress.city.trim()) errs.city = "City is required.";
    if (!/^\d{6}$/.test(form.correspondenceAddress.pinCode)) errs.pinCode = "Enter 6-digit PIN code.";
    if (!form.declarationAccepted) errs.declaration = "Please accept the declaration.";
    (classSettings.customFields || []).forEach((cf) => {
      if (cf.required && !String(form.customFieldValues?.[cf.id] || "").trim()) {
        errs[`cf_${cf.id}`] = `${cf.name} is required.`;
      }
    });
    return errs;
  }, [form, showFather, showMother, classSettings]);

  const sectionCompletion = useMemo(() => ({
    s1: Boolean(form.className && form.medium && form.admissionType),
    s2: Boolean(form.firstName.trim() && form.lastName.trim() && form.dob && form.gender),
    s3: Boolean(
      (!showFather || (form.father.name.trim() && /^\d{10}$/.test(form.father.mobile))) &&
      (!showMother || (form.mother.name.trim() && /^\d{10}$/.test(form.mother.mobile)))
    ),
    s4: Boolean(form.correspondenceAddress.city.trim() && /^\d{6}$/.test(form.correspondenceAddress.pinCode)),
    s5: form.sameAsCorrespondence || Boolean(form.permanentAddress.city.trim()),
    s6: form.noPreviousSchool || isNursery || Boolean(form.previousEducation.schoolName.trim()),
    s7: !form.hasSibling || form.siblings.some((s) => s.name.trim()),
    s8: Boolean(form.docs.birthCertificate || form.studentPhotoUrl),
    s9: Boolean(form.paymentMethod),
    s10: Boolean(form.declarationAccepted && form.declarationPlace.trim()),
  }), [form, showFather, showMother, isNursery]);

  const completedCount = Object.values(sectionCompletion).filter(Boolean).length;

  function toggleSection(key) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function buildApplicationRecord(assignNumber = false) {
    const existingList = getDemoApplications();
    const nextIdx = existingList.length + 1;
    const appNo = assignNumber ? `APP-2026-${String(nextIdx).padStart(3, "0")}` : "Preview";
    const appId = assignNumber ? `app-2026-${String(nextIdx).padStart(3, "0")}-${Date.now().toString(36)}` : "preview";
    const branchName = MOCK_BRANCHES.find((b) => b.id === form.branchId)?.name || "Main Campus";
    const yearName = MOCK_ACADEMIC_YEARS.find((y) => y.id === form.academicYearId)?.name || "2026-2027";
    const today = new Date().toISOString().slice(0, 10);

    const primaryObj =
      form.primaryContact === "Mother" && showMother
        ? form.mother
        : form.primaryContact === "Guardian" && form.guardianApplicable
        ? form.guardian
        : showFather
        ? form.father
        : form.mother;

    const docEntries = [
      { id: "doc-sphoto", name: "Student Photo", type: "JPG", fileName: form.studentPhotoName || "—", verified: false, submitted: Boolean(form.studentPhotoUrl), status: form.studentPhotoUrl ? "Pending Verification" : "Not Submitted" },
      { id: "doc-birth", name: "Birth Certificate", type: "PDF", fileName: form.docs.birthCertificate?.name || "—", verified: false, submitted: Boolean(form.docs.birthCertificate), status: form.docs.birthCertificate ? "Pending Verification" : "Not Submitted" },
      { id: "doc-fphoto", name: "Father Photo", type: "JPG", fileName: form.father.photoName || "—", verified: false, submitted: Boolean(form.father.photoUrl), status: form.father.photoUrl ? "Pending Verification" : "Not Submitted" },
      { id: "doc-mphoto", name: "Mother Photo", type: "JPG", fileName: form.mother.photoName || "—", verified: false, submitted: Boolean(form.mother.photoUrl), status: form.mother.photoUrl ? "Pending Verification" : "Not Submitted" },
    ];

    const parentSig =
      form.parentSignatureUrl ||
      (form.primaryContact === "Mother" ? form.mother.signatureUrl : form.father.signatureUrl) ||
      form.guardian.signatureUrl ||
      "";

    const hidePrevEdu = form.noPreviousSchool || isNursery;

    return {
      id: appId,
      applicationNo: appNo,
      applicantName: fullName || "Student Name",
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim(),
      lastName: form.lastName.trim(),
      regionalName: form.regionalName.trim() || "—",
      dob: form.dob,
      age: computedAge,
      gender: form.gender,
      placeOfBirth: form.placeOfBirth.trim() || "—",
      nationality: form.nationality.trim() || "Indian",
      religion: form.religion.trim() || "—",
      category: form.category || "—",
      motherTongue: form.motherTongue.trim() || "—",
      bloodGroup: form.bloodGroup || "—",
      aadhaarMasked: form.aadhaarNumber ? maskIdentifier(form.aadhaarNumber) : "Not Provided",
      apaarMasked: form.apaarId ? maskIdentifier(form.apaarId) : "Not Provided",
      studentMobile: form.studentMobile.trim() || "—",
      email: form.email.trim() || primaryObj.email || "—",
      medicalInfo: form.medicalInfo.trim() || "None",
      studentPhotoUrl: form.studentPhotoUrl,
      studentSignatureUrl: form.studentSignatureUrl,
      parentSignatureUrl: parentSig,
      className: form.className,
      sectionName: "",
      branchName,
      academicYear: yearName,
      medium: form.medium,
      admissionType: form.admissionType,
      applicationDate: today,
      status: "REGISTERED",
      ...(fromParent ? { parentAccountId: DEMO_PARENT_ACCOUNT.id } : {}),
      guardianName: primaryObj.name || "—",
      motherName: showMother ? form.mother.name || "—" : "Not Applicable",
      relationship: form.primaryContact,
      mobile: primaryObj.mobile || "—",
      address: [
        form.correspondenceAddress.houseNo,
        form.correspondenceAddress.building,
        form.correspondenceAddress.street,
        form.correspondenceAddress.area,
        form.correspondenceAddress.city,
      ]
        .filter(Boolean)
        .join(", "),
      correspondenceAddress: {
        ...form.correspondenceAddress,
        line1: [
          form.correspondenceAddress.houseNo,
          form.correspondenceAddress.building,
          form.correspondenceAddress.street,
          form.correspondenceAddress.area,
        ]
          .filter(Boolean)
          .join(", "),
      },
      permanentAddress: {
        ...form.permanentAddress,
        line1: [
          form.permanentAddress.houseNo,
          form.permanentAddress.building,
          form.permanentAddress.street,
          form.permanentAddress.area,
        ]
          .filter(Boolean)
          .join(", "),
      },
      parents: {
        father: showFather ? { ...form.father, relationship: "Father" } : { name: "Not Applicable", relationship: "—" },
        mother: showMother ? { ...form.mother, relationship: "Mother" } : { name: "Not Applicable", relationship: "—" },
        guardian: form.guardianApplicable ? { ...form.guardian } : { name: "—", relationship: "—" },
      },
      noPreviousSchool: hidePrevEdu,
      previousEducation: hidePrevEdu
        ? {
            schoolName: "Not Applicable",
            board: "Not Applicable",
            previousClass: "Not Applicable",
            academicYear: "Not Applicable",
            medium: "Not Applicable",
            marksObtained: "Not Applicable",
            maxMarks: "Not Applicable",
            percentage: "Not Applicable",
            result: "Not Applicable",
            lcNumber: "Not Applicable",
          }
        : {
            ...form.previousEducation,
            percentage: computedPercentage || form.previousEducation.grade || "—",
          },
      siblings: form.hasSibling ? form.siblings.filter((s) => s.name.trim()) : [],
      documents: (classSettings.documents || []).map((doc) => {
        const lower = doc.name.toLowerCase();
        const uploaded =
          form.dynamicDocs?.[doc.id] ||
          (lower.includes("student photo") && form.studentPhotoUrl ? { name: form.studentPhotoName || "Student Photo", dataUrl: form.studentPhotoUrl } : null) ||
          (lower.includes("father photo") && form.father?.photoUrl ? { name: form.father.photoName || "Father Photo", dataUrl: form.father.photoUrl } : null) ||
          (lower.includes("mother photo") && form.mother?.photoUrl ? { name: form.mother.photoName || "Mother Photo", dataUrl: form.mother.photoUrl } : null) ||
          (lower.includes("birth") ? form.docs?.birthCertificate : null) ||
          (lower.includes("aadhaar") ? form.docs?.aadhaarCard : null);
        return {
          id: doc.id,
          name: doc.name,
          required: Boolean(doc.required),
          formats: doc.formats,
          fileName: uploaded?.name || (uploaded ? "Uploaded" : "Not uploaded"),
          dataUrl: uploaded?.dataUrl || "",
          status: uploaded ? "Under review" : "Not uploaded",
          verified: false,
        };
      }),
      customFields: (classSettings.customFields || []).map((cf) => ({
        id: cf.id,
        name: cf.name,
        type: cf.type,
        value: form.customFieldValues?.[cf.id] || "",
      })),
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
        transactionId: assignNumber && registrationFee > 0 ? `TXN-2026-${Math.floor(100000 + Math.random() * 900000)}` : "",
        formReceiptNo: assignNumber && registrationFee > 0 ? `FORM-2026-${Math.floor(1000 + Math.random() * 9000)}` : "",
        admissionFee: feeConfig.admissionFee || 18500,
        paidAmount: 0,
        receiptNo: "",
        paymentMethod: registrationFee > 0 ? form.paymentMethod : "Not Required",
        paidDate: today,
      },
      declarationPlace: form.declarationPlace,
      declarationDate: form.declarationDate,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: "Application Registered",
          by: "Online Registration",
          note: registrationFee > 0 ? `Registration fee ₹${registrationFee} (${form.paymentMethod})` : "No registration fee required (₹0)",
        },
      ],
    };
  }

  function handleSaveDraft() {
    saveRegistrationDraft(form);
    setToast("Registration draft saved for this session.");
  }

  function handlePreview() {
    setTouched(true);
    if (Object.keys(validationErrors).length > 0) {
      setToast("Please complete the highlighted required fields.");
      return;
    }
    setMode("preview");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function finalizeSubmission(txnOverride = null) {
    if (submittedApp) return;
    const newRecord = buildApplicationRecord(true);
    if (txnOverride) {
      newRecord.fees.transactionId = txnOverride;
    }
    addDemoApplication(newRecord);
    clearRegistrationDraft();

    const seqNum = newRecord.applicationNo.split("-").pop() || "006";
    const yearShort = new Date().getFullYear();
    const creds = {
      username: `STU${yearShort}${seqNum}`,
      password: `Demo@${Math.floor(1000 + Math.random() * 9000)}`,
    };

    setSubmittedApp(newRecord);
    setSubmittedCredentials(creds);
    setShowPassword(false);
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

  function handleRegisterAnother() {
    setForm(createInitialFormState());
    setTouched(false);
    setSubmittedApp(null);
    setSubmittedCredentials(null);
    setPaymentError("");
    setMode("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  // PREVIEW MODE (Traditional A4 Application Form)
  if (mode === "preview") {
    const previewRecord = buildApplicationRecord(false);
    return (
      <div style={{ minHeight: "100vh", background: "#e5e7eb", padding: "18px 16px 80px" }}>
        <div className="ps-no-print" style={{ maxWidth: "210mm", margin: "0 auto 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={() => setMode("form")}>
            Back to Edit
          </Button>
          <div style={{ display: "flex", gap: 10 }}>
            <Button variant="primary" icon={<CheckCircle2 size={15} />} onClick={handleSubmitOrProceed}>
              {registrationFee > 0 ? `Proceed to Payment (₹${registrationFee})` : "Submit Application"}
            </Button>
          </div>
        </div>
        <ApplicationFormDocument application={previewRecord} school={MOCK_SCHOOL} />
      </div>
    );
  }

  // REGISTRATION FEE PAYMENT SCREEN (when registrationFee > 0)
  if (mode === "payment") {
    const yearName = MOCK_ACADEMIC_YEARS.find((y) => y.id === form.academicYearId)?.name || "2026-2027";
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg-workspace)", padding: "32px 16px" }}>
        <ToastNotification message={toast} onClose={() => setToast("")} />
        <div style={{ maxWidth: 620, margin: "0 auto" }} className="ps-card">
          {/* School Logo & Name */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: "var(--primary)", color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <GraduationCap size={24} />
            </div>
            <div>
              <strong style={{ fontSize: 17, display: "block", color: "var(--heading)" }}>{MOCK_SCHOOL.name}</strong>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Registration Fee Payment</span>
            </div>
          </div>

          {/* Payment Summary */}
          <div style={{ background: "var(--primary-soft)", border: "1px solid var(--primary-light)", borderRadius: 10, padding: 14, margin: "16px 0", display: "grid", gap: 8, fontSize: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Student Name</span><strong>{fullName}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Class Applied For</span><strong>{form.className}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Academic Year</span><strong>{yearName}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--primary-light)", paddingTop: 8, marginTop: 4 }}>
              <strong style={{ color: "var(--heading)" }}>Registration Fee Payable</strong>
              <strong style={{ fontSize: 18, color: "var(--primary)" }}>₹{registrationFee}</strong>
            </div>
          </div>

          {/* Payment Method Selection */}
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

          {/* Actions */}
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
                Pay ₹{registrationFee} &amp; Submit Application
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // REDESIGNED SUCCESS SCREEN
  if (mode === "success" && submittedApp) {
    const isPaid = Number(submittedApp.fees?.formFee || 0) > 0;
    const copyText = async (txt, label) => {
      try {
        await navigator.clipboard.writeText(txt);
        setToast(`${label} copied.`);
      } catch {
        setToast(`${label}: ${txt}`);
      }
    };

    return (
      <div style={{ minHeight: "100vh", background: "var(--bg-workspace)", padding: "28px 16px" }}>
        <ToastNotification message={toast} onClose={() => setToast("")} />
        <div style={{ maxWidth: 740, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          {/* A. Registration Submitted Successfully */}
          <section className="ps-card">
            <div style={{ textAlign: "center", paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
              <div style={{ width: 54, height: 54, borderRadius: 999, background: "var(--success-bg)", color: "var(--success)", display: "grid", placeItems: "center", margin: "0 auto 10px" }}>
                <CheckCircle2 size={30} />
              </div>
              <h1 style={{ margin: "0 0 4px", fontSize: 23, fontWeight: 700, color: "var(--heading)" }}>
                Registration Submitted Successfully
              </h1>
              <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                {MOCK_SCHOOL.name} · Academic Year {submittedApp.academicYear}
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10, marginTop: 16 }}>
              <div style={{ padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Application Number</div>
                <strong style={{ fontSize: 15.5, color: "var(--primary)" }}>{submittedApp.applicationNo}</strong>
              </div>
              <div style={{ padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Student Name</div>
                <strong style={{ fontSize: 15 }}>{submittedApp.applicantName}</strong>
              </div>
              <div style={{ padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Class Applied For</div>
                <strong style={{ fontSize: 15 }}>{submittedApp.className}</strong>
              </div>
              <div style={{ padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Registration Status</div>
                <StatusBadge tone="blue">Registered</StatusBadge>
              </div>
              <div style={{ padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Registration Fee</div>
                <strong>₹{submittedApp.fees?.formFee || 0}</strong>
              </div>
              <div style={{ padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Payment Status</div>
                <StatusBadge tone={isPaid ? "success" : "neutral"}>{isPaid ? "Paid" : "Not Required"}</StatusBadge>
              </div>
              {isPaid && submittedApp.fees?.transactionId && (
                <div style={{ padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Transaction ID</div>
                  <strong style={{ fontSize: 13.5 }}>{submittedApp.fees.transactionId}</strong>
                </div>
              )}
            </div>
          </section>

          {/* B. Your Login Credentials */}
          {submittedCredentials && (
            <section
              className="ps-card"
              style={{ background: "var(--primary-soft)", border: "1.5px solid var(--primary-light)" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 12 }}>
                <span style={{ width: 32, height: 32, borderRadius: 8, background: "var(--primary)", color: "#fff", display: "grid", placeItems: "center" }}>
                  <KeyRound size={17} />
                </span>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
                  Your Login Credentials
                </h2>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, marginBottom: 12 }}>
                <div style={{ background: "#ffffff", border: "1px solid var(--primary-light)", borderRadius: 9, padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Username</div>
                    <strong style={{ fontSize: 15, letterSpacing: "0.02em" }}>{submittedCredentials.username}</strong>
                  </div>
                  <Button size="sm" variant="soft" icon={<Copy size={13} />} onClick={() => copyText(submittedCredentials.username, "Username")}>
                    Copy
                  </Button>
                </div>

                <div style={{ background: "#ffffff", border: "1px solid var(--primary-light)", borderRadius: 9, padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Temporary Password</div>
                    <strong style={{ fontSize: 15, letterSpacing: "0.02em" }}>
                      {showPassword ? submittedCredentials.password : "•••••••••"}
                    </strong>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <Button size="sm" variant="ghost" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((v) => !v)} icon={showPassword ? <EyeOff size={14} /> : <Eye size={14} />} />
                    <Button size="sm" variant="soft" icon={<Copy size={13} />} onClick={() => copyText(submittedCredentials.password, "Temporary password")}>
                      Copy
                    </Button>
                  </div>
                </div>
              </div>

              <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--heading)", lineHeight: 1.5 }}>
                Please save your login credentials. You will need them to track your application and access the student portal. Change your temporary password after your first login.
              </p>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Copy size={14} />}
                  onClick={() =>
                    copyText(
                      `Username: ${submittedCredentials.username}\nTemporary Password: ${submittedCredentials.password}`,
                      "Credentials"
                    )
                  }
                >
                  Copy Both Credentials
                </Button>
                <Button size="sm" variant="primary" onClick={() => navigate("/login")}>
                  Login to Student Portal
                </Button>
              </div>
            </section>
          )}

          {/* C. Application & Receipt */}
          <section className="ps-card">
            <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Application &amp; Receipt</h2>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Button
                variant="primary"
                icon={<ExternalLink size={15} />}
                onClick={() => window.open(`/application-form/${encodeURIComponent(submittedApp.id)}`, "_blank")}
              >
                View Application Form
              </Button>
              <Button
                variant="soft"
                icon={<Download size={15} />}
                onClick={() => window.open(`/application-form/${encodeURIComponent(submittedApp.id)}`, "_blank")}
              >
                Download Application PDF
              </Button>
              <Button
                variant="secondary"
                icon={<Printer size={15} />}
                onClick={() => window.open(`/application-form/${encodeURIComponent(submittedApp.id)}`, "_blank")}
              >
                Print Application Form
              </Button>
              {isPaid && (
                <>
                  <Button variant="soft" icon={<Download size={15} />} onClick={() => setReceiptOpen(true)}>
                    Download Registration Fee Receipt
                  </Button>
                  <Button variant="secondary" icon={<Printer size={15} />} onClick={() => setReceiptOpen(true)}>
                    Print Registration Fee Receipt
                  </Button>
                </>
              )}
              <Button variant="ghost" onClick={handleRegisterAnother}>
                Register Another Student
              </Button>
            </div>
          </section>
        </div>

        {receiptOpen && isPaid && (
          <div className="ps-backdrop" role="dialog" aria-modal="true">
            <div className="ps-modal">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Registration Fee Receipt</h2>
                <Button size="sm" variant="ghost" onClick={() => setReceiptOpen(false)}><X size={16} /></Button>
              </div>
              <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, display: "grid", gap: 8, fontSize: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Receipt No:</span><strong>{submittedApp.fees.formReceiptNo}</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Transaction ID:</span><strong>{submittedApp.fees.transactionId}</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Application No:</span><strong>{submittedApp.applicationNo}</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Student:</span><strong>{submittedApp.applicantName}</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>Payment Method:</span><strong>{submittedApp.fees.paymentMethod}</strong></div>
                <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 8 }}>
                  <strong>Registration Fee Paid:</strong>
                  <strong style={{ color: "var(--success)" }}>₹500</strong>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                <Button variant="secondary" onClick={() => setReceiptOpen(false)}>Close</Button>
                <Button variant="primary" icon={<Printer size={14} />} onClick={() => window.print()}>Print Receipt</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // REGISTRATION FORM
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
              <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Student Admission Registration</span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StatusBadge tone="blue">{completedCount} / 10 Sections Complete</StatusBadge>
            {fromWorkspace && (
              <Button size="sm" variant="secondary" icon={<ArrowLeft size={14} />} onClick={() => navigate("/workspace/applications")}>
                Back to Applications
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

        {/* 2. Student Personal Information */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s2", 2, "Student Personal Information")}
          {openSections.s2 && (
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
                <FormField label="First Name" required error={touched ? validationErrors.firstName : ""}>
                  <Input value={form.firstName} invalid={touched && Boolean(validationErrors.firstName)} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                </FormField>
                <FormField label="Middle Name">
                  <Input value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} />
                </FormField>
                <FormField label="Last Name" required error={touched ? validationErrors.lastName : ""}>
                  <Input value={form.lastName} invalid={touched && Boolean(validationErrors.lastName)} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                </FormField>
                <FormField label="Full Name">
                  <Input value={fullName} disabled placeholder="Generated automatically" />
                </FormField>
                <FormField label="Name in Regional Language">
                  <Input value={form.regionalName} onChange={(e) => setForm({ ...form, regionalName: e.target.value })} />
                </FormField>
                <FormField label="Date of Birth" required error={touched ? validationErrors.dob : ""}>
                  <Input type="date" value={form.dob} invalid={touched && Boolean(validationErrors.dob)} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
                </FormField>
                <FormField label="Age">
                  <Input value={computedAge} disabled placeholder="Calculated from DOB" />
                </FormField>
                <FormField label="Gender" required error={touched ? validationErrors.gender : ""}>
                  <Select value={form.gender} invalid={touched && Boolean(validationErrors.gender)} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="">Select gender...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </Select>
                </FormField>
                <FormField label="Place of Birth">
                  <Input value={form.placeOfBirth} onChange={(e) => setForm({ ...form, placeOfBirth: e.target.value })} />
                </FormField>
                <FormField label="Nationality">
                  <Input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
                </FormField>
                <FormField label="Religion">
                  <Input value={form.religion} onChange={(e) => setForm({ ...form, religion: e.target.value })} />
                </FormField>
                <FormField label="Category">
                  <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="">Select category...</option>
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="EWS">EWS</option>
                  </Select>
                </FormField>
                <FormField label="Mother Tongue">
                  <Input value={form.motherTongue} onChange={(e) => setForm({ ...form, motherTongue: e.target.value })} />
                </FormField>
                <FormField label="Blood Group">
                  <Select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                    <option value="">Select blood group...</option>
                    {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                  </Select>
                </FormField>
                <FormField label="Aadhaar Number (Optional)">
                  <Input maxLength={12} value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, "").slice(0, 12) })} placeholder="12-digit Aadhaar" />
                </FormField>
                <FormField label="APAAR ID (Optional)">
                  <Input maxLength={12} value={form.apaarId} onChange={(e) => setForm({ ...form, apaarId: e.target.value.replace(/\D/g, "").slice(0, 12) })} placeholder="12-digit APAAR ID" />
                </FormField>
                <FormField label="Student Mobile Number">
                  <Input maxLength={10} value={form.studentMobile} onChange={(e) => setForm({ ...form, studentMobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} />
                </FormField>
                <FormField label="Email Address">
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </FormField>
                <FormField label="Medical Information">
                  <Input value={form.medicalInfo} onChange={(e) => setForm({ ...form, medicalInfo: e.target.value })} placeholder="Allergies or medical notes" />
                </FormField>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
                <UploadBox
                  label="Student Passport Photograph"
                  required
                  valueUrl={form.studentPhotoUrl}
                  fileName={form.studentPhotoName}
                  onUpload={(f) => setForm({ ...form, studentPhotoUrl: f.dataUrl, studentPhotoName: f.name })}
                  onRemove={() => setForm({ ...form, studentPhotoUrl: "", studentPhotoName: "" })}
                />
                <UploadBox
                  label="Student Signature"
                  valueUrl={form.studentSignatureUrl}
                  fileName={form.studentSignatureName}
                  onUpload={(f) => setForm({ ...form, studentSignatureUrl: f.dataUrl, studentSignatureName: f.name })}
                  onRemove={() => setForm({ ...form, studentSignatureUrl: "", studentSignatureName: "" })}
                />
              </div>
            </div>
          )}
        </section>

        {/* 3. Parent & Guardian Details */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s3", 3, "Parent and Guardian Details")}
          {openSections.s3 && (
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center", padding: 12, background: "var(--bg-workspace)", borderRadius: 10 }}>
                <Checkbox id="chk-single-parent" label="Single Parent" checked={form.singleParent} onChange={(e) => setForm({ ...form, singleParent: e.target.checked })} />
                {form.singleParent && (
                  <Select value={form.singleParentRole} onChange={(e) => setForm({ ...form, singleParentRole: e.target.value })} style={{ width: 140 }}>
                    <option value="Mother">Mother Only</option>
                    <option value="Father">Father Only</option>
                  </Select>
                )}
                <Checkbox id="chk-guardian" label="Guardian Applicable" checked={form.guardianApplicable} onChange={(e) => setForm({ ...form, guardianApplicable: e.target.checked })} />
                <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>Primary Contact:</span>
                  <Select value={form.primaryContact} onChange={(e) => setForm({ ...form, primaryContact: e.target.value })} style={{ width: 130 }}>
                    {showFather && <option value="Father">Father</option>}
                    {showMother && <option value="Mother">Mother</option>}
                    {form.guardianApplicable && <option value="Guardian">Guardian</option>}
                  </Select>
                </div>
              </div>

              {showFather && (
                <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
                  <strong style={{ display: "block", marginBottom: 12, color: "var(--heading)" }}>A. Father Details</strong>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
                    <FormField label="Full Name" required error={touched ? validationErrors.fatherName : ""}>
                      <Input value={form.father.name} invalid={touched && Boolean(validationErrors.fatherName)} onChange={(e) => setForm({ ...form, father: { ...form.father, name: e.target.value } })} />
                    </FormField>
                    <FormField label="Qualification"><Input value={form.father.qualification} onChange={(e) => setForm({ ...form, father: { ...form.father, qualification: e.target.value } })} /></FormField>
                    <FormField label="Occupation"><Input value={form.father.occupation} onChange={(e) => setForm({ ...form, father: { ...form.father, occupation: e.target.value } })} /></FormField>
                    <FormField label="Designation"><Input value={form.father.designation} onChange={(e) => setForm({ ...form, father: { ...form.father, designation: e.target.value } })} /></FormField>
                    <FormField label="Annual Income (₹)"><Input type="number" min={0} value={form.father.annualIncome} onChange={(e) => setForm({ ...form, father: { ...form.father, annualIncome: e.target.value } })} /></FormField>
                    <FormField label="Mobile Number" required error={touched ? validationErrors.fatherMobile : ""}>
                      <Input maxLength={10} value={form.father.mobile} invalid={touched && Boolean(validationErrors.fatherMobile)} onChange={(e) => setForm({ ...form, father: { ...form.father, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) } })} />
                    </FormField>
                    <FormField label="Email Address"><Input type="email" value={form.father.email} onChange={(e) => setForm({ ...form, father: { ...form.father, email: e.target.value } })} /></FormField>
                    <FormField label="Office Address"><Input value={form.father.officeAddress} onChange={(e) => setForm({ ...form, father: { ...form.father, officeAddress: e.target.value } })} /></FormField>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, marginTop: 12 }}>
                    <UploadBox label="Father Photograph" required valueUrl={form.father.photoUrl} fileName={form.father.photoName} onUpload={(f) => setForm({ ...form, father: { ...form.father, photoUrl: f.dataUrl, photoName: f.name } })} onRemove={() => setForm({ ...form, father: { ...form.father, photoUrl: "", photoName: "" } })} />
                    <UploadBox label="Father Signature" valueUrl={form.father.signatureUrl} fileName={form.father.signatureName} onUpload={(f) => setForm({ ...form, father: { ...form.father, signatureUrl: f.dataUrl, signatureName: f.name } })} onRemove={() => setForm({ ...form, father: { ...form.father, signatureUrl: "", signatureName: "" } })} />
                  </div>
                </div>
              )}

              {showMother && (
                <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
                  <strong style={{ display: "block", marginBottom: 12, color: "var(--heading)" }}>B. Mother Details</strong>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
                    <FormField label="Full Name" required error={touched ? validationErrors.motherName : ""}>
                      <Input value={form.mother.name} invalid={touched && Boolean(validationErrors.motherName)} onChange={(e) => setForm({ ...form, mother: { ...form.mother, name: e.target.value } })} />
                    </FormField>
                    <FormField label="Qualification"><Input value={form.mother.qualification} onChange={(e) => setForm({ ...form, mother: { ...form.mother, qualification: e.target.value } })} /></FormField>
                    <FormField label="Occupation"><Input value={form.mother.occupation} onChange={(e) => setForm({ ...form, mother: { ...form.mother, occupation: e.target.value } })} /></FormField>
                    <FormField label="Designation"><Input value={form.mother.designation} onChange={(e) => setForm({ ...form, mother: { ...form.mother, designation: e.target.value } })} /></FormField>
                    <FormField label="Annual Income (₹)"><Input type="number" min={0} value={form.mother.annualIncome} onChange={(e) => setForm({ ...form, mother: { ...form.mother, annualIncome: e.target.value } })} /></FormField>
                    <FormField label="Mobile Number" required error={touched ? validationErrors.motherMobile : ""}>
                      <Input maxLength={10} value={form.mother.mobile} invalid={touched && Boolean(validationErrors.motherMobile)} onChange={(e) => setForm({ ...form, mother: { ...form.mother, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) } })} />
                    </FormField>
                    <FormField label="Email Address"><Input type="email" value={form.mother.email} onChange={(e) => setForm({ ...form, mother: { ...form.mother, email: e.target.value } })} /></FormField>
                    <FormField label="Office Address"><Input value={form.mother.officeAddress} onChange={(e) => setForm({ ...form, mother: { ...form.mother, officeAddress: e.target.value } })} /></FormField>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, marginTop: 12 }}>
                    <UploadBox label="Mother Photograph" required valueUrl={form.mother.photoUrl} fileName={form.mother.photoName} onUpload={(f) => setForm({ ...form, mother: { ...form.mother, photoUrl: f.dataUrl, photoName: f.name } })} onRemove={() => setForm({ ...form, mother: { ...form.mother, photoUrl: "", photoName: "" } })} />
                    <UploadBox label="Mother Signature" valueUrl={form.mother.signatureUrl} fileName={form.mother.signatureName} onUpload={(f) => setForm({ ...form, mother: { ...form.mother, signatureUrl: f.dataUrl, signatureName: f.name } })} onRemove={() => setForm({ ...form, mother: { ...form.mother, signatureUrl: "", signatureName: "" } })} />
                  </div>
                </div>
              )}

              {form.guardianApplicable && (
                <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
                  <strong style={{ display: "block", marginBottom: 12, color: "var(--heading)" }}>C. Guardian Details</strong>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
                    <FormField label="Full Name" required error={touched ? validationErrors.guardianName : ""}>
                      <Input value={form.guardian.name} onChange={(e) => setForm({ ...form, guardian: { ...form.guardian, name: e.target.value } })} />
                    </FormField>
                    <FormField label="Relationship"><Input value={form.guardian.relationship} onChange={(e) => setForm({ ...form, guardian: { ...form.guardian, relationship: e.target.value } })} /></FormField>
                    <FormField label="Mobile Number"><Input maxLength={10} value={form.guardian.mobile} onChange={(e) => setForm({ ...form, guardian: { ...form.guardian, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) } })} /></FormField>
                    <FormField label="Email Address"><Input value={form.guardian.email} onChange={(e) => setForm({ ...form, guardian: { ...form.guardian, email: e.target.value } })} /></FormField>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4. Correspondence Address */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s4", 4, "Correspondence Address")}
          {openSections.s4 && (
            <div style={{ padding: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
              <FormField label="House / Flat Number"><Input value={form.correspondenceAddress.houseNo} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, houseNo: e.target.value } })} /></FormField>
              <FormField label="Building Name"><Input value={form.correspondenceAddress.building} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, building: e.target.value } })} /></FormField>
              <FormField label="Street / Road"><Input value={form.correspondenceAddress.street} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, street: e.target.value } })} /></FormField>
              <FormField label="Area"><Input value={form.correspondenceAddress.area} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, area: e.target.value } })} /></FormField>
              <FormField label="Landmark"><Input value={form.correspondenceAddress.landmark} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, landmark: e.target.value } })} /></FormField>
              <FormField label="City" required error={touched ? validationErrors.city : ""}>
                <Input value={form.correspondenceAddress.city} invalid={touched && Boolean(validationErrors.city)} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, city: e.target.value } })} />
              </FormField>
              <FormField label="Taluka"><Input value={form.correspondenceAddress.taluka} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, taluka: e.target.value } })} /></FormField>
              <FormField label="District"><Input value={form.correspondenceAddress.district} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, district: e.target.value } })} /></FormField>
              <FormField label="State"><Input value={form.correspondenceAddress.state} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, state: e.target.value } })} /></FormField>
              <FormField label="Country"><Input value={form.correspondenceAddress.country} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, country: e.target.value } })} /></FormField>
              <FormField label="PIN Code" required error={touched ? validationErrors.pinCode : ""}>
                <Input maxLength={6} value={form.correspondenceAddress.pinCode} invalid={touched && Boolean(validationErrors.pinCode)} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, pinCode: e.target.value.replace(/\D/g, "").slice(0, 6) } })} />
              </FormField>
            </div>
          )}
        </section>

        {/* 5. Permanent Address */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s5", 5, "Permanent Address")}
          {openSections.s5 && (
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
              <Checkbox id="chk-same-addr" label="Same as Correspondence Address" checked={form.sameAsCorrespondence} onChange={(e) => setForm({ ...form, sameAsCorrespondence: e.target.checked })} />
              {!form.sameAsCorrespondence && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
                  <FormField label="House / Flat Number"><Input value={form.permanentAddress.houseNo} onChange={(e) => setForm({ ...form, permanentAddress: { ...form.permanentAddress, houseNo: e.target.value } })} /></FormField>
                  <FormField label="Building Name"><Input value={form.permanentAddress.building} onChange={(e) => setForm({ ...form, permanentAddress: { ...form.permanentAddress, building: e.target.value } })} /></FormField>
                  <FormField label="Street / Road"><Input value={form.permanentAddress.street} onChange={(e) => setForm({ ...form, permanentAddress: { ...form.permanentAddress, street: e.target.value } })} /></FormField>
                  <FormField label="City"><Input value={form.permanentAddress.city} onChange={(e) => setForm({ ...form, permanentAddress: { ...form.permanentAddress, city: e.target.value } })} /></FormField>
                  <FormField label="State"><Input value={form.permanentAddress.state} onChange={(e) => setForm({ ...form, permanentAddress: { ...form.permanentAddress, state: e.target.value } })} /></FormField>
                  <FormField label="PIN Code"><Input maxLength={6} value={form.permanentAddress.pinCode} onChange={(e) => setForm({ ...form, permanentAddress: { ...form.permanentAddress, pinCode: e.target.value.replace(/\D/g, "").slice(0, 6) } })} /></FormField>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 6. Previous Education Details */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s6", 6, "Previous Education Details")}
          {openSections.s6 && (
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
              <Checkbox id="chk-no-prev" label="No Previous School (First-time school admission)" checked={form.noPreviousSchool} onChange={(e) => setForm({ ...form, noPreviousSchool: e.target.checked })} />
              {!form.noPreviousSchool && !isNursery && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
                  <FormField label="Previous School Name"><Input value={form.previousEducation.schoolName} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, schoolName: e.target.value } })} /></FormField>
                  <FormField label="Education Board"><Input value={form.previousEducation.board} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, board: e.target.value } })} placeholder="CBSE / ICSE / State" /></FormField>
                  <FormField label="Previous Class"><Input value={form.previousEducation.previousClass} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, previousClass: e.target.value } })} /></FormField>
                  <FormField label="Academic Year"><Input value={form.previousEducation.academicYear} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, academicYear: e.target.value } })} /></FormField>
                  <FormField label="Marks Obtained"><Input type="number" value={form.previousEducation.marksObtained} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, marksObtained: e.target.value } })} /></FormField>
                  <FormField label="Maximum Marks"><Input type="number" value={form.previousEducation.maxMarks} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, maxMarks: e.target.value } })} /></FormField>
                  <FormField label="Percentage"><Input value={computedPercentage} disabled placeholder="Auto-calculated" /></FormField>
                  <FormField label="Grade / Result"><Input value={form.previousEducation.result} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, result: e.target.value } })} placeholder="Passed / Promoted" /></FormField>
                  <FormField label="Leaving Certificate No."><Input value={form.previousEducation.lcNumber} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, lcNumber: e.target.value } })} /></FormField>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 7. Sibling Details */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s7", 7, "Sibling Details")}
          {openSections.s7 && (
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <Checkbox id="chk-has-sibling" label="Is any sibling currently studying in this school?" checked={form.hasSibling} onChange={(e) => setForm({ ...form, hasSibling: e.target.checked })} />
              {form.hasSibling && (
                <>
                  {form.siblings.map((sib, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, padding: 12, background: "var(--bg-workspace)", borderRadius: 9 }}>
                      <FormField label="Sibling Name"><Input value={sib.name} onChange={(e) => setForm({ ...form, siblings: form.siblings.map((s, i) => (i === idx ? { ...s, name: e.target.value } : s)) })} /></FormField>
                      <FormField label="Admission No."><Input value={sib.admissionNo} onChange={(e) => setForm({ ...form, siblings: form.siblings.map((s, i) => (i === idx ? { ...s, admissionNo: e.target.value } : s)) })} /></FormField>
                      <FormField label="Class"><Input value={sib.className} onChange={(e) => setForm({ ...form, siblings: form.siblings.map((s, i) => (i === idx ? { ...s, className: e.target.value } : s)) })} /></FormField>
                      <FormField label="Division"><Input value={sib.division} onChange={(e) => setForm({ ...form, siblings: form.siblings.map((s, i) => (i === idx ? { ...s, division: e.target.value } : s)) })} /></FormField>
                      <FormField label="Relationship"><Input value={sib.relationship} onChange={(e) => setForm({ ...form, siblings: form.siblings.map((s, i) => (i === idx ? { ...s, relationship: e.target.value } : s)) })} /></FormField>
                    </div>
                  ))}
                  <div>
                    <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => setForm({ ...form, siblings: [...form.siblings, { name: "", admissionNo: "", className: "", division: "", relationship: "" }] })}>
                      Add Sibling
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </section>

        {/* 8. Document Upload */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s8", 8, "Document Upload")}
          {openSections.s8 && (
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 16 }}>
              {classSettings.customFields?.length > 0 && (
                <div style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16 }}>
                  <strong style={{ display: "block", marginBottom: 10, fontSize: 14, color: "var(--heading)" }}>
                    Additional Class-Specific Fields ({form.className})
                  </strong>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                    {classSettings.customFields.map((cf) => {
                      const val = form.customFieldValues?.[cf.id] || "";
                      const err = touched ? validationErrors[`cf_${cf.id}`] : "";
                      const onVal = (next) =>
                        setForm((prev) => ({
                          ...prev,
                          customFieldValues: { ...(prev.customFieldValues || {}), [cf.id]: next },
                        }));
                      return (
                        <FormField key={cf.id} label={cf.name} required={cf.required} error={err}>
                          {cf.type === "Dropdown" ? (
                            <Select value={val} invalid={Boolean(err)} onChange={(e) => onVal(e.target.value)}>
                              <option value="">Select {cf.name}</option>
                              {String(cf.options || "")
                                .split(",")
                                .map((o) => o.trim())
                                .filter(Boolean)
                                .map((opt) => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                            </Select>
                          ) : (
                            <Input
                              type={cf.type === "Number" ? "number" : cf.type === "Date" ? "date" : "text"}
                              value={val}
                              invalid={Boolean(err)}
                              onChange={(e) => onVal(e.target.value)}
                            />
                          )}
                        </FormField>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
                {(classSettings.documents || []).map((doc) => {
                  const acceptStr = (doc.formats || ["PDF", "JPG", "PNG"])
                    .map((f) => `.${f.toLowerCase()}`)
                    .join(",");
                  const lower = doc.name.toLowerCase();
                  const existing =
                    form.dynamicDocs?.[doc.id] ||
                    (lower.includes("student photo") && form.studentPhotoUrl
                      ? { name: form.studentPhotoName || "Student Photo", dataUrl: form.studentPhotoUrl }
                      : lower.includes("father photo") && form.father?.photoUrl
                      ? { name: form.father.photoName || "Father Photo", dataUrl: form.father.photoUrl }
                      : lower.includes("mother photo") && form.mother?.photoUrl
                      ? { name: form.mother.photoName || "Mother Photo", dataUrl: form.mother.photoUrl }
                      : null);
                  return (
                    <UploadBox
                      key={doc.id}
                      label={doc.name}
                      required={Boolean(doc.required)}
                      accept={acceptStr}
                      hint={`Allowed: ${(doc.formats || []).join(", ")} · Max 5 MB`}
                      valueUrl={existing?.dataUrl}
                      fileName={existing?.name}
                      onUpload={(f) =>
                        setForm((prev) => ({
                          ...prev,
                          dynamicDocs: { ...(prev.dynamicDocs || {}), [doc.id]: f },
                        }))
                      }
                      onRemove={() =>
                        setForm((prev) => {
                          const next = { ...(prev.dynamicDocs || {}) };
                          delete next[doc.id];
                          return { ...prev, dynamicDocs: next };
                        })
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 9. Registration Fee */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s9", 9, "Registration Fee")}
          {openSections.s9 && (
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
                <strong>{registrationFee === 0 ? "Direct Submission (₹0)" : "Collected before submission"}</strong>
              </div>
              <div>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Admission Fee (Separate · After Approval)</div>
                <strong>₹{(feeConfig.admissionFee || 18500).toLocaleString("en-IN")}</strong>
              </div>
            </div>
          )}
        </section>

        {/* 10. Declaration */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          {sectionHeader("s10", 10, "Declaration")}
          {openSections.s10 && (
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 14 }}>
              <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                I hereby declare that the particulars furnished above are true, complete, and correct to the best of my knowledge. I agree to abide by the rules and fee policies of <strong>{MOCK_SCHOOL.name}</strong>.
              </p>
              <Checkbox
                id="chk-declaration"
                label="I accept the above declaration and confirm the accuracy of all entered details."
                checked={form.declarationAccepted}
                onChange={(e) => setForm({ ...form, declarationAccepted: e.target.checked })}
              />
              {touched && validationErrors.declaration && (
                <span style={{ fontSize: 12.5, color: "var(--red-700)" }}>{validationErrors.declaration}</span>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                <FormField label="Place"><Input value={form.declarationPlace} onChange={(e) => setForm({ ...form, declarationPlace: e.target.value })} /></FormField>
                <FormField label="Date"><Input type="date" value={form.declarationDate} onChange={(e) => setForm({ ...form, declarationDate: e.target.value })} /></FormField>
              </div>
            </div>
          )}
        </section>

        <StickyActionBar
          left={<span style={{ fontSize: 13.5, fontWeight: 600 }}>Registration Fee: ₹{registrationFee} · {completedCount}/10 sections complete</span>}
        >
          <Button variant="secondary" icon={<Save size={14} />} onClick={handleSaveDraft}>
            Save Draft
          </Button>
          <Button variant="soft" icon={<Eye size={15} />} onClick={handlePreview}>
            Preview Application
          </Button>
          <Button variant="primary" icon={<CheckCircle2 size={15} />} onClick={handleSubmitOrProceed}>
            {registrationFee > 0 ? `Proceed to Payment (₹${registrationFee})` : "Submit Application"}
          </Button>
        </StickyActionBar>
      </main>
    </div>
  );
}
