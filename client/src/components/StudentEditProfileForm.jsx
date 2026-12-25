import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Plus,
  Upload,
} from "lucide-react";
import {
  Button,
  Checkbox,
  FormField,
  Input,
  Select,
  StatusBadge,
} from "./ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_CLASSES, MOCK_SCHOOL } from "../data/mockDemoData.js";
import { maskIdentifier } from "../data/demoApplicationStore.js";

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

function cleanVal(v) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (s === "—" || s === "Not Provided" || s === "Not Applicable" || s === "None") return "";
  return s;
}

function UploadBox({ label, required = false, accept = ".jpg,.jpeg,.png", valueUrl, fileName, onUpload, onRemove, hint = "Max 5 MB" }) {
  const [err, setErr] = useState("");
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
      style={{
        border: `1.5px dashed ${valueUrl ? "var(--primary-light)" : "var(--border-strong)"}`,
        background: valueUrl ? "var(--surface-secondary)" : "#ffffff",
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
            <div style={{ width: 44, height: 44, borderRadius: 8, background: "var(--primary-soft)", color: "var(--primary)", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <FileText size={20} />
            </div>
          ) : (
            <img src={valueUrl} alt={label} style={{ width: 44, height: 44, borderRadius: 8, objectFit: "cover", border: "1px solid var(--border)" }} />
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fileName || "Uploaded"}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 3 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "var(--primary)", cursor: "pointer" }}>
                Replace
                <input type="file" accept={accept} style={{ display: "none" }} onChange={(e) => processFile(e.target.files?.[0])} />
              </label>
              {onRemove && (
                <button type="button" onClick={onRemove} style={{ border: 0, background: "transparent", color: "var(--danger)", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}>
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, color: "var(--text-secondary)", padding: "4px 0" }}>
          <Upload size={15} style={{ color: "var(--primary)" }} />
          <span>Click to <strong>browse</strong> ({accept}) · {hint}</span>
          <input type="file" accept={accept} style={{ display: "none" }} onChange={(e) => processFile(e.target.files?.[0])} />
        </label>
      )}
      {err && <span style={{ fontSize: 12, color: "var(--danger)" }}>{err}</span>}
    </div>
  );
}

function buildInitialFromApp(app) {
  const father = app?.parents?.father || {};
  const mother = app?.parents?.mother || {};
  const guardian = app?.parents?.guardian || {};
  const corr = app?.correspondenceAddress || {};
  const perm = app?.permanentAddress || {};
  const prev = app?.previousEducation || {};
  const nameParts = String(app?.applicantName || "").trim().split(/\s+/).filter(Boolean);

  return {
    branchId: app?.branchId || MOCK_BRANCHES[0].id,
    academicYearId: app?.academicYearId || MOCK_ACADEMIC_YEARS.find((y) => y.isActive)?.id || MOCK_ACADEMIC_YEARS[0].id,
    className: app?.className || "",
    medium: app?.medium || "English",
    admissionType: app?.admissionType || "Fresh Admission",
    firstName: app?.firstName || nameParts[0] || "",
    middleName: app?.middleName || (nameParts.length > 2 ? nameParts.slice(1, -1).join(" ") : ""),
    lastName: app?.lastName || (nameParts.length > 1 ? nameParts[nameParts.length - 1] : ""),
    regionalName: cleanVal(app?.regionalName),
    dob: app?.dob || "",
    gender: app?.gender || "",
    placeOfBirth: cleanVal(app?.placeOfBirth),
    nationality: cleanVal(app?.nationality) || "Indian",
    religion: cleanVal(app?.religion),
    category: cleanVal(app?.category),
    motherTongue: cleanVal(app?.motherTongue),
    bloodGroup: cleanVal(app?.bloodGroup),
    aadhaarNumber: "",
    apaarId: "",
    studentMobile: cleanVal(app?.studentMobile),
    email: cleanVal(app?.email),
    medicalInfo: cleanVal(app?.medicalInfo),
    studentPhotoUrl: app?.studentPhotoUrl || "",
    studentPhotoName: app?.studentPhotoName || (app?.studentPhotoUrl ? "student_photo.jpg" : ""),
    studentSignatureUrl: app?.studentSignatureUrl || "",
    studentSignatureName: app?.studentSignatureName || "",
    singleParent: Boolean(app?.singleParent),
    singleParentRole: app?.singleParentRole || "Mother",
    guardianApplicable: Boolean(app?.guardianApplicable),
    primaryContact: app?.primaryContact || "Father",
    father: {
      name: cleanVal(father.name) || (app?.relationship === "Father" ? cleanVal(app?.guardianName) : ""),
      qualification: cleanVal(father.qualification),
      occupation: cleanVal(father.occupation),
      designation: cleanVal(father.designation),
      annualIncome: father.annualIncome ? String(father.annualIncome) : "",
      mobile: cleanVal(father.mobile) || cleanVal(app?.mobile),
      email: cleanVal(father.email),
      officeAddress: cleanVal(father.officeAddress),
      photoUrl: father.photoUrl || "",
      photoName: father.photoName || "",
      signatureUrl: father.signatureUrl || "",
      signatureName: father.signatureName || "",
    },
    mother: {
      name: cleanVal(mother.name) || cleanVal(app?.motherName),
      qualification: cleanVal(mother.qualification),
      occupation: cleanVal(mother.occupation),
      designation: cleanVal(mother.designation),
      annualIncome: mother.annualIncome ? String(mother.annualIncome) : "",
      mobile: cleanVal(mother.mobile),
      email: cleanVal(mother.email),
      officeAddress: cleanVal(mother.officeAddress),
      photoUrl: mother.photoUrl || "",
      photoName: mother.photoName || "",
      signatureUrl: mother.signatureUrl || "",
      signatureName: mother.signatureName || "",
    },
    guardian: {
      name: cleanVal(guardian.name),
      relationship: cleanVal(guardian.relationship),
      mobile: cleanVal(guardian.mobile),
      email: cleanVal(guardian.email),
    },
    correspondenceAddress: {
      houseNo: cleanVal(corr.houseNo) || cleanVal(corr.line1),
      building: cleanVal(corr.building),
      street: cleanVal(corr.street),
      area: cleanVal(corr.area),
      landmark: cleanVal(corr.landmark),
      city: cleanVal(corr.city),
      taluka: cleanVal(corr.taluka),
      district: cleanVal(corr.district),
      state: cleanVal(corr.state),
      country: cleanVal(corr.country) || "India",
      pinCode: cleanVal(corr.pinCode),
    },
    sameAsCorrespondence: app?.sameAsCorrespondence ?? true,
    permanentAddress: {
      houseNo: cleanVal(perm.houseNo) || cleanVal(perm.line1),
      building: cleanVal(perm.building),
      street: cleanVal(perm.street),
      area: cleanVal(perm.area),
      city: cleanVal(perm.city),
      state: cleanVal(perm.state),
      pinCode: cleanVal(perm.pinCode),
    },
    noPreviousSchool: Boolean(app?.noPreviousSchool || app?.className === "Nursery"),
    previousEducation: {
      schoolName: cleanVal(prev.schoolName),
      board: cleanVal(prev.board),
      previousClass: cleanVal(prev.previousClass),
      academicYear: cleanVal(prev.academicYear) || "2025-2026",
      medium: cleanVal(prev.medium) || "English",
      marksObtained: cleanVal(prev.marksObtained),
      maxMarks: cleanVal(prev.maxMarks),
      result: cleanVal(prev.result),
      lcNumber: cleanVal(prev.lcNumber),
    },
    hasSibling: Boolean(app?.hasSibling || (app?.siblings || []).length > 0),
    siblings: (app?.siblings || []).length > 0
      ? app.siblings.map((s) => ({ ...s }))
      : [{ name: "", admissionNo: "", className: "", division: "", relationship: "" }],
    customFieldValues: { ...(app?.customFieldValues || {}) },
    declarationAccepted: Boolean(app?.declarationAccepted),
    declarationPlace: cleanVal(app?.declarationPlace) || "Pune, Maharashtra",
    declarationDate: app?.declarationDate || new Date().toISOString().slice(0, 10),
  };
}

export function StudentEditProfileForm({
  application,
  settings,
  onSave,
  onCancel,
  hideHeader = false,
  submitLabel = "Save Profile & Upload Documents",
  showNextArrow = true,
  isAdminEdit = false,
}) {
  const [form, setForm] = useState(() => buildInitialFromApp(application));
  const [openSections, setOpenSections] = useState({
    s1: true, s2: true, s3: true, s4: true, s5: false, s6: true, s7: false, s8: true,
  });
  const [touched, setTouched] = useState(false);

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
  const customFields = settings?.customFields || [];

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
    customFields.forEach((cf) => {
      if (cf.required && !String(form.customFieldValues?.[cf.id] || "").trim()) {
        errs[`cf_${cf.id}`] = `${cf.name} is required.`;
      }
    });
    return errs;
  }, [form, showFather, showMother, customFields]);

  const sectionDone = {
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
    s8: Boolean(form.declarationAccepted && form.declarationPlace.trim()),
  };

  function toggleSection(key) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(validationErrors).length > 0) {
      // Open all sections with missing fields so user can see errors immediately
      setOpenSections({ s1: true, s2: true, s3: true, s4: true, s5: true, s6: true, s7: true, s8: true });
      return;
    }

    const branchObj = MOCK_BRANCHES.find((b) => b.id === form.branchId) || MOCK_BRANCHES[0];
    const yearObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === form.academicYearId) || MOCK_ACADEMIC_YEARS[0];
    const primaryObj =
      form.primaryContact === "Mother" && showMother
        ? form.mother
        : form.primaryContact === "Guardian" && form.guardianApplicable
        ? form.guardian
        : showFather
        ? form.father
        : form.mother;

    const corrLine1 = [
      form.correspondenceAddress.houseNo,
      form.correspondenceAddress.building,
      form.correspondenceAddress.street,
      form.correspondenceAddress.area,
    ]
      .filter(Boolean)
      .join(", ");

    const permSource = form.sameAsCorrespondence ? form.correspondenceAddress : form.permanentAddress;
    const permLine1 = [permSource.houseNo, permSource.building, permSource.street, permSource.area]
      .filter(Boolean)
      .join(", ");

    const hidePrev = form.noPreviousSchool || isNursery;

    // Auto-sync any uploaded photos into the documents list so student doesn't have to re-upload them
    const existingDocs = Array.isArray(application?.documents) ? [...application.documents] : [];
    const syncPhotoDoc = (matchRegex, name, dataUrl, fileName) => {
      if (!dataUrl) return;
      const idx = existingDocs.findIndex((d) => matchRegex.test(String(d.name || "")));
      if (idx >= 0 && String(existingDocs[idx].status || "").toLowerCase() !== "verified") {
        existingDocs[idx] = {
          ...existingDocs[idx],
          fileName: fileName || existingDocs[idx].fileName || `${name}.jpg`,
          dataUrl,
          status: "Under review",
          verified: false,
          rejectionReason: "",
        };
      }
    };
    syncPhotoDoc(/student photo/i, "Student Photo", form.studentPhotoUrl, form.studentPhotoName);
    syncPhotoDoc(/father photo/i, "Father Photo", form.father.photoUrl, form.father.photoName);
    syncPhotoDoc(/mother photo/i, "Mother Photo", form.mother.photoUrl, form.mother.photoName);

    const patch = {
      branchId: branchObj.id,
      branchName: branchObj.name,
      academicYearId: yearObj.id,
      academicYear: yearObj.name,
      className: form.className,
      medium: form.medium,
      admissionType: form.admissionType,
      applicantName: fullName,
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
      aadhaarMasked: form.aadhaarNumber ? maskIdentifier(form.aadhaarNumber) : application?.aadhaarMasked || "Not Provided",
      apaarMasked: form.apaarId ? maskIdentifier(form.apaarId) : application?.apaarMasked || "Not Provided",
      studentMobile: form.studentMobile.trim() || "—",
      email: form.email.trim() || primaryObj.email || "—",
      medicalInfo: form.medicalInfo.trim() || "None",
      studentPhotoUrl: form.studentPhotoUrl,
      studentPhotoName: form.studentPhotoName,
      studentSignatureUrl: form.studentSignatureUrl,
      studentSignatureName: form.studentSignatureName,
      parentSignatureUrl:
        (form.primaryContact === "Mother" ? form.mother.signatureUrl : form.father.signatureUrl) ||
        application?.parentSignatureUrl ||
        "",
      singleParent: form.singleParent,
      singleParentRole: form.singleParentRole,
      guardianApplicable: form.guardianApplicable,
      primaryContact: form.primaryContact,
      guardianName: primaryObj.name || "—",
      motherName: showMother ? form.mother.name || "—" : "Not Applicable",
      relationship: form.primaryContact,
      mobile: primaryObj.mobile || "—",
      address: [corrLine1, form.correspondenceAddress.city, form.correspondenceAddress.pinCode].filter(Boolean).join(", "),
      correspondenceAddress: { ...form.correspondenceAddress, line1: corrLine1 },
      sameAsCorrespondence: form.sameAsCorrespondence,
      permanentAddress: { ...permSource, line1: permLine1 },
      parents: {
        father: showFather ? { ...form.father, relationship: "Father" } : { name: "Not Applicable", relationship: "—" },
        mother: showMother ? { ...form.mother, relationship: "Mother" } : { name: "Not Applicable", relationship: "—" },
        guardian: form.guardianApplicable ? { ...form.guardian } : { name: "—", relationship: "—" },
      },
      noPreviousSchool: hidePrev,
      previousEducation: hidePrev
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
            percentage: computedPercentage || form.previousEducation.result || "—",
          },
      hasSibling: form.hasSibling,
      siblings: form.hasSibling ? form.siblings.filter((s) => s.name.trim()) : [],
      customFieldValues: form.customFieldValues,
      customFields: customFields.map((cf) => ({
        id: cf.id,
        name: cf.name,
        type: cf.type,
        value: form.customFieldValues?.[cf.id] || "",
      })),
      documents: existingDocs,
      declarationAccepted: form.declarationAccepted,
      declarationPlace: form.declarationPlace,
      declarationDate: form.declarationDate,
      profileCompleted: true,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: isAdminEdit ? "Student Profile Updated by Admin" : "Student Profile Completed",
          by: isAdminEdit ? "School Admin" : `Student (${fullName})`,
          note: isAdminEdit ? "Personal details updated from Edit Student screen." : "Remaining profile details filled and saved.",
        },
        ...(application?.history || []),
      ],
    };

    onSave(patch);
  }

  const sectionHeader = (key, num, title) => (
    <button
      type="button"
      onClick={() => toggleSection(key)}
      aria-expanded={openSections[key]}
      style={{
        width: "100%",
        padding: "13px 16px",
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
            width: 26,
            height: 26,
            borderRadius: 7,
            background: sectionDone[key] ? "var(--primary)" : "var(--border)",
            color: sectionDone[key] ? "#ffffff" : "var(--text-primary)",
            display: "grid",
            placeItems: "center",
            fontSize: 12.5,
            fontWeight: 700,
          }}
        >
          {sectionDone[key] ? <Check size={14} /> : num}
        </span>
        <strong style={{ fontSize: 15, color: "var(--heading)" }}>{title}</strong>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <StatusBadge tone={sectionDone[key] ? "success" : "neutral"}>
          {sectionDone[key] ? "Complete" : "Pending"}
        </StatusBadge>
        <ChevronDown
          size={16}
          style={{
            color: "var(--primary)",
            transform: openSections[key] ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.18s ease",
          }}
        />
      </div>
    </button>
  );

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {!hideHeader && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>
              Edit Profile — {fullName || application?.applicantName}
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Already registered details are pre-filled below. Please complete the remaining blank fields and submit to proceed to document upload.
            </p>
          </div>
          {onCancel && (
            <Button variant="secondary" size="sm" onClick={onCancel}>
              Back to Dashboard
            </Button>
          )}
        </div>
      )}

      {/* 1. Admission Details (Pre-filled from registration) */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {sectionHeader("s1", 1, "Admission Details")}
        {openSections.s1 && (
          <div style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            <FormField label="School Name"><Input value={MOCK_SCHOOL.name} disabled /></FormField>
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
              <Select value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })}>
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

      {/* 2. Student Personal Information (registered fields pre-filled + remaining blank) */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {sectionHeader("s2", 2, "Student Personal Information")}
        {openSections.s2 && (
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
              <FormField label="First Name" required error={touched ? validationErrors.firstName : ""}>
                <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              </FormField>
              <FormField label="Middle Name"><Input value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} /></FormField>
              <FormField label="Last Name" required error={touched ? validationErrors.lastName : ""}>
                <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              </FormField>
              <FormField label="Full Name"><Input value={fullName} disabled placeholder="Auto-generated" /></FormField>
              <FormField label="Name in Regional Language"><Input value={form.regionalName} onChange={(e) => setForm({ ...form, regionalName: e.target.value })} /></FormField>
              <FormField label="Date of Birth" required error={touched ? validationErrors.dob : ""}>
                <Input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
              </FormField>
              <FormField label="Age"><Input value={computedAge} disabled placeholder="Calculated from DOB" /></FormField>
              <FormField label="Gender" required error={touched ? validationErrors.gender : ""}>
                <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="">Select gender...</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </Select>
              </FormField>
              <FormField label="Place of Birth"><Input value={form.placeOfBirth} onChange={(e) => setForm({ ...form, placeOfBirth: e.target.value })} placeholder="City, State" /></FormField>
              <FormField label="Nationality"><Input value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} /></FormField>
              <FormField label="Religion"><Input value={form.religion} onChange={(e) => setForm({ ...form, religion: e.target.value })} /></FormField>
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
              <FormField label="Mother Tongue"><Input value={form.motherTongue} onChange={(e) => setForm({ ...form, motherTongue: e.target.value })} /></FormField>
              <FormField label="Blood Group">
                <Select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                  <option value="">Select blood group...</option>
                  {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                </Select>
              </FormField>
              <FormField label="Aadhaar Number (Optional)">
                <Input
                  maxLength={12}
                  value={form.aadhaarNumber}
                  onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value.replace(/\D/g, "").slice(0, 12) })}
                  placeholder={cleanVal(application?.aadhaarMasked) ? `Saved: ${application.aadhaarMasked} (leave blank to keep)` : "12-digit Aadhaar"}
                />
              </FormField>
              <FormField label="APAAR ID (Optional)">
                <Input
                  maxLength={12}
                  value={form.apaarId}
                  onChange={(e) => setForm({ ...form, apaarId: e.target.value.replace(/\D/g, "").slice(0, 12) })}
                  placeholder={cleanVal(application?.apaarMasked) ? `Saved: ${application.apaarMasked} (leave blank to keep)` : "12-digit APAAR ID"}
                />
              </FormField>
              <FormField label="Student Mobile Number">
                <Input maxLength={10} value={form.studentMobile} onChange={(e) => setForm({ ...form, studentMobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} />
              </FormField>
              <FormField label="Email Address"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
              <FormField label="Medical Information"><Input value={form.medicalInfo} onChange={(e) => setForm({ ...form, medicalInfo: e.target.value })} placeholder="Allergies or medical notes" /></FormField>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
              <UploadBox
                label="Student Passport Photograph"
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
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", padding: 11, background: "var(--bg-workspace)", borderRadius: 9 }}>
              <Checkbox id="ep-single-parent" label="Single Parent" checked={form.singleParent} onChange={(e) => setForm({ ...form, singleParent: e.target.checked })} />
              {form.singleParent && (
                <Select value={form.singleParentRole} onChange={(e) => setForm({ ...form, singleParentRole: e.target.value })} style={{ width: 140 }}>
                  <option value="Mother">Mother Only</option>
                  <option value="Father">Father Only</option>
                </Select>
              )}
              <Checkbox id="ep-guardian" label="Guardian Applicable" checked={form.guardianApplicable} onChange={(e) => setForm({ ...form, guardianApplicable: e.target.checked })} />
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
                <strong style={{ display: "block", marginBottom: 10, color: "var(--heading)" }}>A. Father Details</strong>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                  <FormField label="Full Name" required error={touched ? validationErrors.fatherName : ""}>
                    <Input value={form.father.name} onChange={(e) => setForm({ ...form, father: { ...form.father, name: e.target.value } })} />
                  </FormField>
                  <FormField label="Qualification"><Input value={form.father.qualification} onChange={(e) => setForm({ ...form, father: { ...form.father, qualification: e.target.value } })} /></FormField>
                  <FormField label="Occupation"><Input value={form.father.occupation} onChange={(e) => setForm({ ...form, father: { ...form.father, occupation: e.target.value } })} /></FormField>
                  <FormField label="Designation"><Input value={form.father.designation} onChange={(e) => setForm({ ...form, father: { ...form.father, designation: e.target.value } })} /></FormField>
                  <FormField label="Annual Income (₹)"><Input type="number" min={0} value={form.father.annualIncome} onChange={(e) => setForm({ ...form, father: { ...form.father, annualIncome: e.target.value } })} /></FormField>
                  <FormField label="Mobile Number" required error={touched ? validationErrors.fatherMobile : ""}>
                    <Input maxLength={10} value={form.father.mobile} onChange={(e) => setForm({ ...form, father: { ...form.father, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) } })} />
                  </FormField>
                  <FormField label="Email Address"><Input type="email" value={form.father.email} onChange={(e) => setForm({ ...form, father: { ...form.father, email: e.target.value } })} /></FormField>
                  <FormField label="Office Address"><Input value={form.father.officeAddress} onChange={(e) => setForm({ ...form, father: { ...form.father, officeAddress: e.target.value } })} /></FormField>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginTop: 12 }}>
                  <UploadBox label="Father Photograph" valueUrl={form.father.photoUrl} fileName={form.father.photoName} onUpload={(f) => setForm({ ...form, father: { ...form.father, photoUrl: f.dataUrl, photoName: f.name } })} onRemove={() => setForm({ ...form, father: { ...form.father, photoUrl: "", photoName: "" } })} />
                  <UploadBox label="Father Signature" valueUrl={form.father.signatureUrl} fileName={form.father.signatureName} onUpload={(f) => setForm({ ...form, father: { ...form.father, signatureUrl: f.dataUrl, signatureName: f.name } })} onRemove={() => setForm({ ...form, father: { ...form.father, signatureUrl: "", signatureName: "" } })} />
                </div>
              </div>
            )}

            {showMother && (
              <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
                <strong style={{ display: "block", marginBottom: 10, color: "var(--heading)" }}>B. Mother Details</strong>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                  <FormField label="Full Name" required error={touched ? validationErrors.motherName : ""}>
                    <Input value={form.mother.name} onChange={(e) => setForm({ ...form, mother: { ...form.mother, name: e.target.value } })} />
                  </FormField>
                  <FormField label="Qualification"><Input value={form.mother.qualification} onChange={(e) => setForm({ ...form, mother: { ...form.mother, qualification: e.target.value } })} /></FormField>
                  <FormField label="Occupation"><Input value={form.mother.occupation} onChange={(e) => setForm({ ...form, mother: { ...form.mother, occupation: e.target.value } })} /></FormField>
                  <FormField label="Designation"><Input value={form.mother.designation} onChange={(e) => setForm({ ...form, mother: { ...form.mother, designation: e.target.value } })} /></FormField>
                  <FormField label="Annual Income (₹)"><Input type="number" min={0} value={form.mother.annualIncome} onChange={(e) => setForm({ ...form, mother: { ...form.mother, annualIncome: e.target.value } })} /></FormField>
                  <FormField label="Mobile Number" required error={touched ? validationErrors.motherMobile : ""}>
                    <Input maxLength={10} value={form.mother.mobile} onChange={(e) => setForm({ ...form, mother: { ...form.mother, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) } })} />
                  </FormField>
                  <FormField label="Email Address"><Input type="email" value={form.mother.email} onChange={(e) => setForm({ ...form, mother: { ...form.mother, email: e.target.value } })} /></FormField>
                  <FormField label="Office Address"><Input value={form.mother.officeAddress} onChange={(e) => setForm({ ...form, mother: { ...form.mother, officeAddress: e.target.value } })} /></FormField>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginTop: 12 }}>
                  <UploadBox label="Mother Photograph" valueUrl={form.mother.photoUrl} fileName={form.mother.photoName} onUpload={(f) => setForm({ ...form, mother: { ...form.mother, photoUrl: f.dataUrl, photoName: f.name } })} onRemove={() => setForm({ ...form, mother: { ...form.mother, photoUrl: "", photoName: "" } })} />
                  <UploadBox label="Mother Signature" valueUrl={form.mother.signatureUrl} fileName={form.mother.signatureName} onUpload={(f) => setForm({ ...form, mother: { ...form.mother, signatureUrl: f.dataUrl, signatureName: f.name } })} onRemove={() => setForm({ ...form, mother: { ...form.mother, signatureUrl: "", signatureName: "" } })} />
                </div>
              </div>
            )}

            {form.guardianApplicable && (
              <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
                <strong style={{ display: "block", marginBottom: 10, color: "var(--heading)" }}>C. Guardian Details</strong>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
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
          <div style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
            <FormField label="House / Flat Number"><Input value={form.correspondenceAddress.houseNo} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, houseNo: e.target.value } })} /></FormField>
            <FormField label="Building Name"><Input value={form.correspondenceAddress.building} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, building: e.target.value } })} /></FormField>
            <FormField label="Street / Road"><Input value={form.correspondenceAddress.street} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, street: e.target.value } })} /></FormField>
            <FormField label="Area"><Input value={form.correspondenceAddress.area} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, area: e.target.value } })} /></FormField>
            <FormField label="Landmark"><Input value={form.correspondenceAddress.landmark} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, landmark: e.target.value } })} /></FormField>
            <FormField label="City" required error={touched ? validationErrors.city : ""}>
              <Input value={form.correspondenceAddress.city} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, city: e.target.value } })} />
            </FormField>
            <FormField label="Taluka"><Input value={form.correspondenceAddress.taluka} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, taluka: e.target.value } })} /></FormField>
            <FormField label="District"><Input value={form.correspondenceAddress.district} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, district: e.target.value } })} /></FormField>
            <FormField label="State"><Input value={form.correspondenceAddress.state} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, state: e.target.value } })} /></FormField>
            <FormField label="Country"><Input value={form.correspondenceAddress.country} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, country: e.target.value } })} /></FormField>
            <FormField label="PIN Code" required error={touched ? validationErrors.pinCode : ""}>
              <Input maxLength={6} value={form.correspondenceAddress.pinCode} onChange={(e) => setForm({ ...form, correspondenceAddress: { ...form.correspondenceAddress, pinCode: e.target.value.replace(/\D/g, "").slice(0, 6) } })} />
            </FormField>
          </div>
        )}
      </section>

      {/* 5. Permanent Address */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {sectionHeader("s5", 5, "Permanent Address")}
        {openSections.s5 && (
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            <Checkbox id="ep-same-addr" label="Same as Correspondence Address" checked={form.sameAsCorrespondence} onChange={(e) => setForm({ ...form, sameAsCorrespondence: e.target.checked })} />
            {!form.sameAsCorrespondence && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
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

      {/* 6. Previous Education */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {sectionHeader("s6", 6, "Previous Education Details")}
        {openSections.s6 && (
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            <Checkbox id="ep-no-prev" label="No Previous School (First-time school admission)" checked={form.noPreviousSchool} onChange={(e) => setForm({ ...form, noPreviousSchool: e.target.checked })} />
            {!form.noPreviousSchool && !isNursery && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                <FormField label="Previous School Name"><Input value={form.previousEducation.schoolName} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, schoolName: e.target.value } })} /></FormField>
                <FormField label="Education Board"><Input value={form.previousEducation.board} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, board: e.target.value } })} placeholder="CBSE / ICSE / State" /></FormField>
                <FormField label="Previous Class"><Input value={form.previousEducation.previousClass} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, previousClass: e.target.value } })} /></FormField>
                <FormField label="Academic Year"><Input value={form.previousEducation.academicYear} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, academicYear: e.target.value } })} /></FormField>
                <FormField label="Marks Obtained"><Input type="number" value={form.previousEducation.marksObtained} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, marksObtained: e.target.value } })} /></FormField>
                <FormField label="Maximum Marks"><Input type="number" value={form.previousEducation.maxMarks} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, maxMarks: e.target.value } })} /></FormField>
                <FormField label="Percentage"><Input value={computedPercentage} disabled placeholder="Auto-calculated" /></FormField>
                <FormField label="Grade / Result"><Input value={form.previousEducation.result} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, result: e.target.value } })} /></FormField>
                <FormField label="Leaving Certificate No."><Input value={form.previousEducation.lcNumber} onChange={(e) => setForm({ ...form, previousEducation: { ...form.previousEducation, lcNumber: e.target.value } })} /></FormField>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 7. Sibling Details & Custom Fields */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {sectionHeader("s7", 7, customFields.length > 0 ? "Sibling & Additional Details" : "Sibling Details")}
        {openSections.s7 && (
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
            <Checkbox id="ep-has-sibling" label="Is any sibling currently studying in this school?" checked={form.hasSibling} onChange={(e) => setForm({ ...form, hasSibling: e.target.checked })} />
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

            {customFields.length > 0 && (
              <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
                <strong style={{ display: "block", marginBottom: 10, fontSize: 14, color: "var(--heading)" }}>
                  Additional Class-Specific Fields
                </strong>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                  {customFields.map((cf) => {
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
                          <Select value={val} onChange={(e) => onVal(e.target.value)}>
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
                            onChange={(e) => onVal(e.target.value)}
                          />
                        )}
                      </FormField>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 8. Declaration */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {sectionHeader("s8", 8, "Declaration")}
        {openSections.s8 && (
          <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
              I hereby declare that the particulars furnished above are true, complete, and correct to the best of my knowledge.
            </p>
            <Checkbox
              id="ep-declaration"
              label="I accept the above declaration and confirm the accuracy of all entered details."
              checked={form.declarationAccepted}
              onChange={(e) => setForm({ ...form, declarationAccepted: e.target.checked })}
            />
            {touched && validationErrors.declaration && (
              <span style={{ fontSize: 12.5, color: "var(--danger)" }}>{validationErrors.declaration}</span>
            )}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <FormField label="Place"><Input value={form.declarationPlace} onChange={(e) => setForm({ ...form, declarationPlace: e.target.value })} /></FormField>
              <FormField label="Date"><Input type="date" value={form.declarationDate} onChange={(e) => setForm({ ...form, declarationDate: e.target.value })} /></FormField>
            </div>
          </div>
        )}
      </section>

      {touched && Object.keys(validationErrors).length > 0 && (
        <div role="alert" style={{ padding: "11px 14px", borderRadius: 9, background: "var(--danger-bg)", border: "1px solid var(--danger-border)", color: "var(--danger)", fontSize: 13.5 }}>
          Please complete the highlighted required fields before saving your profile.
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 6, flexWrap: "wrap" }}>
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" variant="primary" icon={<CheckCircle2 size={15} />}>
          {submitLabel} {showNextArrow && <ArrowRight size={15} />}
        </Button>
      </div>
    </form>
  );
}
