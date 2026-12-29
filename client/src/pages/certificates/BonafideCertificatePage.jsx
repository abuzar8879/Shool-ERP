import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileBadge2,
  Maximize2,
  Printer,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  getEnrolledStudents,
  subscribeStudentStore,
} from "../../data/studentDirectoryStore.js";
import {
  findDuplicateBonafide,
  generateCertificate,
  previewNextCertificateNo,
  renderCertificateTemplate,
  subscribeCertificateStore,
} from "../../data/certificateStore.js";
import {
  getActiveTemplatesForType,
  getDefaultTemplateForType,
  subscribeTemplateStore,
} from "../../data/certificateTemplateStore.js";

const PURPOSE_OPTIONS = [
  "Scholarship Application",
  "Bank Account Opening",
  "Passport Application",
  "Railway Concession",
  "Bus Pass",
  "Government Scheme",
  "Educational Loan",
  "Admission Purpose",
  "Address Proof",
  "Official Documentation",
  "Other",
];

const SIGNATORY_OPTIONS = [
  { value: "Principal", label: "Principal", designation: "Principal" },
  { value: "Vice Principal", label: "Vice Principal", designation: "Vice Principal" },
  { value: "Authorised School Official", label: "Authorised School Official", designation: "Authorised School Official" },
];

const BONAFIDE_TEMPLATES = [
  {
    id: "standard-bonafide",
    name: "Standard Bonafide",
    type: "BONAFIDE",
    getBody: (isPreviousYear) =>
      isPreviousYear
        ? `This is to certify that {{student_name}}, bearing Admission Number {{admission_number}}, was a bonafide student of {{school_name}}, studying in {{class}} {{section}} during the academic year {{academic_year}}.\n\nThis certificate is issued for {{purpose}}.`
        : `This is to certify that {{student_name}}, bearing Admission Number {{admission_number}}, is a bonafide student of {{school_name}}, studying in {{class}} {{section}} during the academic year {{academic_year}}.\n\nThis certificate is issued for {{purpose}}.`,
  },
  {
    id: "detailed-bonafide",
    name: "Detailed Bonafide (with Parent & DOB)",
    type: "BONAFIDE",
    getBody: (isPreviousYear) =>
      isPreviousYear
        ? `This is to certify that {{student_name}}, son/daughter of {{father_name}}, bearing Admission Number {{admission_number}} (Roll No. {{roll_number}}), was a bonafide student of {{school_name}}, {{branch_name}}, studying in {{class}} {{section}} during the academic year {{academic_year}}.\n\nAccording to our school records, the student's date of birth is {{date_of_birth}}.\n\nThis certificate is issued for {{purpose}}.`
        : `This is to certify that {{student_name}}, son/daughter of {{father_name}}, bearing Admission Number {{admission_number}} (Roll No. {{roll_number}}), is a bonafide student of {{school_name}}, {{branch_name}}, studying in {{class}} {{section}} during the academic year {{academic_year}}.\n\nAccording to our school records, the student's date of birth is {{date_of_birth}}.\n\nThis certificate is issued for {{purpose}}.`,
  },
];

function getTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDisplayDate(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function sanitizeFilenamePart(v) {
  return String(v || "")
    .trim()
    .replace(/[^a-zA-Z0-9-]+/g, "")
    .replace(/-+/g, "-") || "CERT";
}

function buildBonafidePrintHtml({ snapshot, docTitle }) {
  const contactLine = [snapshot.schoolPhone, snapshot.schoolEmail].filter(Boolean).join(" | ");
  const codeLine = [
    snapshot.schoolCode ? `School Code: ${snapshot.schoolCode}` : "",
    snapshot.udiseCode ? `UDISE+: ${snapshot.udiseCode}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const paragraphs = String(snapshot.renderedBody || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p class="body-p">${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
    .join("\n");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; color: #1e293b; font-family: Georgia, "Times New Roman", serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet {
    position: relative;
    width: 100%;
    min-height: 272mm;
    border: 3px double #17365d;
    padding: 16mm 15mm;
    display: flex;
    flex-direction: column;
    background: #fff;
  }
  .inner-frame {
    position: absolute;
    inset: 4px;
    border: 0.75px solid #93c5fd;
    pointer-events: none;
  }
  .hdr {
    display: flex;
    align-items: center;
    gap: 14px;
    border-bottom: 2px solid #17365d;
    padding-bottom: 12px;
    margin-bottom: 14px;
    position: relative;
    z-index: 1;
  }
  .hdr-logo {
    width: 66px;
    height: 66px;
    object-fit: contain;
    flex-shrink: 0;
  }
  .hdr-text {
    flex: 1;
    text-align: center;
    padding-right: 66px;
  }
  .sch-name { font-size: 21pt; font-weight: 700; color: #17365d; margin: 0; letter-spacing: 0.02em; }
  .sch-branch { font-size: 10.5pt; font-weight: 600; color: #2879c7; margin: 2px 0 0; }
  .sch-meta { font-size: 9pt; color: #475569; margin: 2px 0 0; line-height: 1.4; }
  .meta-row {
    display: flex;
    justify-content: space-between;
    font-size: 10pt;
    font-weight: 600;
    color: #1e293b;
    margin: 6px 0 24px;
    font-family: "Segoe UI", Arial, sans-serif;
    position: relative;
    z-index: 1;
  }
  .cert-title-wrap { text-align: center; margin: 6px 0 26px; position: relative; z-index: 1; }
  .cert-title {
    display: inline-block;
    font-size: 16pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: #17365d;
    border-top: 2px solid #17365d;
    border-bottom: 2px solid #17365d;
    padding: 8px 28px;
    background: #f8fbff;
  }
  .body-area {
    position: relative;
    z-index: 1;
    margin-top: 8px;
  }
  .body-p {
    font-size: 12.5pt;
    line-height: 1.95;
    text-align: justify;
    margin: 0 0 18px;
    color: #0f172a;
    text-indent: 24px;
  }
  .footer-sigs {
    margin-top: auto;
    padding-top: 36mm;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    position: relative;
    z-index: 1;
  }
  .stamp-col {
    width: 170px;
    text-align: center;
  }
  .stamp-box {
    width: 106px;
    height: 106px;
    border: 1.5px dashed #94a3b8;
    border-radius: 50%;
    margin: 0 auto 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 8.5pt;
    color: #64748b;
    font-family: "Segoe UI", Arial, sans-serif;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .sig-col {
    width: 220px;
    text-align: center;
  }
  .sig-line {
    border-top: 1.25px solid #17365d;
    padding-top: 6px;
    font-size: 10pt;
    font-weight: 700;
    color: #17365d;
    font-family: "Segoe UI", Arial, sans-serif;
  }
  .sig-sub {
    font-size: 9pt;
    color: #475569;
    font-family: "Segoe UI", Arial, sans-serif;
    margin-top: 2px;
  }
  .sig-space { height: 48px; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="inner-frame"></div>
    <div class="hdr">
      <img class="hdr-logo" src="${escapeHtml(snapshot.schoolLogo || "/PS-LOGO-07-09-2020.webp")}" alt="School Logo" />
      <div class="hdr-text">
        <h1 class="sch-name">${escapeHtml(snapshot.schoolName)}</h1>
        ${snapshot.branchName ? `<p class="sch-branch">${escapeHtml(snapshot.branchName)}</p>` : ""}
        ${snapshot.schoolAddress ? `<p class="sch-meta">${escapeHtml(snapshot.schoolAddress)}</p>` : ""}
        ${contactLine ? `<p class="sch-meta">${escapeHtml(contactLine)}</p>` : ""}
        ${codeLine ? `<p class="sch-meta">${escapeHtml(codeLine)}</p>` : ""}
      </div>
    </div>
    <div class="meta-row">
      <span>Certificate No.: ${escapeHtml(snapshot.certificateNo)}</span>
      <span>Date: ${escapeHtml(formatDisplayDate(snapshot.issueDate))}</span>
    </div>
    <div class="cert-title-wrap">
      <div class="cert-title">BONAFIDE CERTIFICATE</div>
    </div>
    <div class="body-area">
      ${paragraphs}
    </div>
    <div class="footer-sigs">
      <div class="stamp-col">
        ${snapshot.schoolStamp ? `<img src="${escapeHtml(snapshot.schoolStamp)}" alt="School Stamp" style="max-width:106px;max-height:106px;object-fit:contain;margin-bottom:6px;" />` : `<div class="stamp-box">School Stamp</div>`}
        <div class="sig-line">School Stamp</div>
      </div>
      <div class="sig-col">
        ${snapshot.signatureImage ? `<img src="${escapeHtml(snapshot.signatureImage)}" alt="Signature" style="max-width:160px;max-height:48px;object-fit:contain;margin:0 auto 4px;display:block;" />` : `<div class="sig-space"></div>`}
        <div class="sig-line">${escapeHtml(snapshot.signatoryName || snapshot.signatoryDesignation || "Authorised Signatory")}</div>
        <div class="sig-sub">${escapeHtml(snapshot.signatoryDesignation || "Authorised Signatory")}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function openPrintWindow(html, { autoPrint = true } = {}) {
  const win = window.open("", "_blank", "width=900,height=1050");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  if (autoPrint) {
    win.onload = () => {
      setTimeout(() => {
        win.focus();
        win.print();
      }, 250);
    };
  }
  return true;
}

export default function BonafideCertificatePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const [studentsVersion, setStudentsVersion] = useState(0);
  const [certVersion, setCertVersion] = useState(0);
  const [tplVersion, setTplVersion] = useState(0);

  const [studentQuery, setStudentQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");

  const [selectedYearId, setSelectedYearId] = useState(activeYear?.id || "");
  const [templateId, setTemplateId] = useState(() => getDefaultTemplateForType("BONAFIDE", activeSchool?.id || "")?.id || "tpl-bonafide-std");
  const [issueDate, setIssueDate] = useState(getTodayIso);
  const [purpose, setPurpose] = useState("");
  const [customPurpose, setCustomPurpose] = useState("");
  const [signatory, setSignatory] = useState("Principal");

  const [zoom, setZoom] = useState(0.76);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [generatedRecord, setGeneratedRecord] = useState(null);
  const [generatedSignature, setGeneratedSignature] = useState("");
  const [toast, setToast] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const dropdownRef = useRef(null);
  const previewContainerRef = useRef(null);

  useEffect(() => subscribeStudentStore(() => setStudentsVersion((v) => v + 1)), []);
  useEffect(() => subscribeCertificateStore(() => setCertVersion((v) => v + 1)), []);
  useEffect(() => subscribeTemplateStore(() => setTplVersion((v) => v + 1)), []);

  useEffect(() => {
    if (activeYear?.id && !selectedYearId) {
      setSelectedYearId(activeYear.id);
    }
  }, [activeYear?.id]);

  // Reset student selection when global branch changes so branch isolation is preserved
  useEffect(() => {
    setSelectedStudentId("");
    setStudentQuery("");
    setGeneratedRecord(null);
    setGeneratedSignature("");
    setErrorMsg("");
  }, [activeBranch?.id]);

  useEffect(() => {
    function handleOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const yearOptions = useMemo(() => {
    if (Array.isArray(academicYears) && academicYears.length > 0) {
      return academicYears;
    }
    if (activeYear) return [activeYear];
    return [
      { id: "ay-2026-27", name: "2026-2027", status: "ACTIVE" },
      { id: "ay-2025-26", name: "2025-2026", status: "INACTIVE" },
      { id: "ay-2024-25", name: "2024-2025", status: "ARCHIVED" },
    ];
  }, [academicYears, activeYear]);

  const selectedYearObj = useMemo(() => {
    return (
      yearOptions.find((y) => y.id === selectedYearId) ||
      activeYear ||
      yearOptions[0] ||
      { id: "ay-2026-27", name: "2026-2027", status: "ACTIVE" }
    );
  }, [yearOptions, selectedYearId, activeYear]);

  const isPreviousYear = useMemo(() => {
    if (!selectedYearObj) return false;
    const status = String(selectedYearObj.status || "").toUpperCase();
    if (status === "ARCHIVED" || status === "INACTIVE") return true;
    if (activeYear?.id && selectedYearObj.id !== activeYear.id) {
      return String(selectedYearObj.name || "") < String(activeYear.name || "");
    }
    return false;
  }, [selectedYearObj, activeYear]);

  const allBranchStudents = useMemo(() => {
    const all = getEnrolledStudents() || [];
    const branchId = activeBranch?.id;
    return all.filter((s) => {
      if (branchId && s.branchId && s.branchId !== branchId) return false;
      return true;
    });
  }, [studentsVersion, activeBranch?.id]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return allBranchStudents.slice(0, 20);
    return allBranchStudents
      .filter((s) => {
        const fields = [s.name, s.admissionNo, s.grNo, s.generalRegisterNo, s.rollNo];
        return fields.some((f) => String(f || "").toLowerCase().includes(q));
      })
      .slice(0, 20);
  }, [allBranchStudents, studentQuery]);

  const selectedStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return allBranchStudents.find((s) => String(s.id) === String(selectedStudentId)) || null;
  }, [allBranchStudents, selectedStudentId]);

  const availableTemplates = useMemo(() => {
    const active = getActiveTemplatesForType("BONAFIDE", activeSchool?.id || "");
    if (active.length > 0) return active;
    return BONAFIDE_TEMPLATES.map((t) => ({ id: t.id, name: t.name, content: t.getBody(false), isDefault: t.id === "standard-bonafide" }));
  }, [tplVersion, activeSchool?.id]);

  useEffect(() => {
    if (!availableTemplates.some((t) => t.id === templateId)) {
      const def = getDefaultTemplateForType("BONAFIDE", activeSchool?.id || "") || availableTemplates[0];
      if (def) setTemplateId(def.id);
    }
  }, [availableTemplates, templateId, activeSchool?.id]);

  const selectedTemplate = useMemo(
    () => availableTemplates.find((t) => t.id === templateId) || availableTemplates[0] || BONAFIDE_TEMPLATES[0],
    [availableTemplates, templateId]
  );

  const effectivePurpose = purpose === "Other" ? customPurpose.trim() : purpose;

  const previewCertNo = useMemo(() => {
    return previewNextCertificateNo("BONAFIDE", selectedYearObj?.name || "2026-2027");
  }, [certVersion, selectedYearObj?.name]);

  const schoolMeta = useMemo(() => {
    const name = activeSchool?.name || "PowerStudent School";
    const logo = activeSchool?.logoUrl || activeSchool?.logoPath || "/PS-LOGO-07-09-2020.webp";
    const address = activeBranch?.address || activeSchool?.address || "";
    const branchName = activeBranch?.name || "";
    const phone = activeBranch?.phone || activeSchool?.phone || "";
    const email = activeBranch?.email || activeSchool?.email || "";
    const code = activeSchool?.code || activeSchool?.schoolCode || "";
    const udise = activeSchool?.udiseCode || activeSchool?.udise || "";
    const stamp = activeSchool?.stampUrl || "";
    const signature = activeSchool?.signatureUrl || "";
    return { name, logo, address, branchName, phone, email, code, udise, stamp, signature };
  }, [activeSchool, activeBranch]);

  const signatoryObj = useMemo(
    () => SIGNATORY_OPTIONS.find((s) => s.value === signatory) || SIGNATORY_OPTIONS[0],
    [signatory]
  );

  const currentFormSignature = useMemo(() => {
    return JSON.stringify({
      selectedStudentId,
      selectedYearId: selectedYearObj?.id || "",
      templateId,
      issueDate,
      effectivePurpose,
      signatory,
      branchId: activeBranch?.id || "",
    });
  }, [selectedStudentId, selectedYearObj?.id, templateId, issueDate, effectivePurpose, signatory, activeBranch?.id]);

  const isGeneratedCurrent = Boolean(generatedRecord && generatedSignature === currentFormSignature);

  const activeCertificateNo = isGeneratedCurrent ? generatedRecord.certificateNo : previewCertNo;

  const templateData = useMemo(() => {
    const s = selectedStudent || {};
    return {
      student_name: s.name || "",
      admission_number: s.admissionNo || "",
      gr_number: s.grNo || s.generalRegisterNo || "",
      roll_number: s.rollNo || "",
      class: s.className || "",
      section: s.section ? `Section ${s.section}` : "",
      academic_year: selectedYearObj?.name || "",
      date_of_birth: s.dob ? formatDisplayDate(s.dob) : "",
      father_name: s.fatherName || s.parentName || "",
      mother_name: s.motherName || "",
      school_name: schoolMeta.name,
      school_address: schoolMeta.address,
      school_logo: schoolMeta.logo,
      branch_name: schoolMeta.branchName,
      certificate_number: activeCertificateNo,
      issue_date: formatDisplayDate(issueDate),
      purpose: effectivePurpose || "[Purpose]",
      signatory_name: signatoryObj.label,
      signatory_designation: signatoryObj.designation,
      signature: schoolMeta.signature,
      school_stamp: schoolMeta.stamp,
    };
  }, [selectedStudent, selectedYearObj?.name, schoolMeta, activeCertificateNo, issueDate, effectivePurpose, signatoryObj]);

  const templateResult = useMemo(() => {
    let raw = selectedTemplate?.content || (selectedTemplate?.getBody ? selectedTemplate.getBody(isPreviousYear) : BONAFIDE_TEMPLATES[0].getBody(isPreviousYear));
    if (isPreviousYear && typeof raw === "string") {
      raw = raw.replace(/\bis a bonafide student\b/gi, "was a bonafide student");
    }
    return renderCertificateTemplate(raw, templateData);
  }, [selectedTemplate, isPreviousYear, templateData]);

  const liveSnapshot = useMemo(() => {
    if (isGeneratedCurrent && generatedRecord?.snapshot) {
      return generatedRecord.snapshot;
    }
    return {
      certificateNo: activeCertificateNo,
      issueDate,
      studentName: selectedStudent?.name || "",
      admissionNo: selectedStudent?.admissionNo || "",
      classSection: selectedStudent ? `${selectedStudent.className}${selectedStudent.section ? ` - ${selectedStudent.section}` : ""}` : "",
      academicYear: selectedYearObj?.name || "",
      purpose: effectivePurpose,
      renderedBody: templateResult.rendered,
      schoolName: schoolMeta.name,
      schoolLogo: schoolMeta.logo,
      schoolAddress: schoolMeta.address,
      branchName: schoolMeta.branchName,
      schoolPhone: schoolMeta.phone,
      schoolEmail: schoolMeta.email,
      schoolCode: schoolMeta.code,
      udiseCode: schoolMeta.udise,
      schoolStamp: schoolMeta.stamp,
      signatureImage: schoolMeta.signature,
      signatoryName: signatoryObj.label,
      signatoryDesignation: signatoryObj.designation,
    };
  }, [isGeneratedCurrent, generatedRecord, activeCertificateNo, issueDate, selectedStudent, selectedYearObj?.name, effectivePurpose, templateResult.rendered, schoolMeta, signatoryObj]);

  const handleSelectStudent = (stu) => {
    setSelectedStudentId(String(stu.id));
    setStudentQuery(`${stu.name} (${stu.admissionNo})`);
    setDropdownOpen(false);
    setErrorMsg("");
  };

  const handleReset = () => {
    setSelectedStudentId("");
    setStudentQuery("");
    setSelectedYearId(activeYear?.id || yearOptions[0]?.id || "");
    setTemplateId(getDefaultTemplateForType("BONAFIDE", activeSchool?.id || "")?.id || availableTemplates[0]?.id || "tpl-bonafide-std");
    setIssueDate(getTodayIso());
    setPurpose("");
    setCustomPurpose("");
    setSignatory("Principal");
    setGeneratedRecord(null);
    setGeneratedSignature("");
    setErrorMsg("");
  };

  const handleFitToScreen = () => {
    const el = previewContainerRef.current;
    if (!el) {
      setZoom(0.72);
      return;
    }
    const availableW = Math.max(el.clientWidth - 48, 280);
    // 210mm ~= 794px at 96dpi
    const fit = Math.min(Math.max(availableW / 794, 0.4), 1.05);
    setZoom(Number(fit.toFixed(2)));
  };

  const validateBeforeGenerate = () => {
    if (!selectedStudent) return "Please select a student first.";
    if (!selectedYearObj?.id) return "Please select an academic year.";
    if (!issueDate) return "Please choose an issue date.";
    if (!purpose) return "Please select a purpose for this certificate.";
    if (purpose === "Other" && !customPurpose.trim()) return "Please enter the custom purpose.";
    if (templateResult.unresolved.length > 0) {
      return `Unresolved placeholders found: ${templateResult.unresolved.join(", ")}`;
    }
    const dup = findDuplicateBonafide({
      studentId: selectedStudent.id,
      academicYearId: selectedYearObj.id,
      purpose: effectivePurpose,
      issueDate,
      branchId: activeBranch?.id || "main-campus",
    });
    if (dup) {
      return `Bonafide Certificate ${dup.certificateNo} has already been issued for "${effectivePurpose}" on ${issueDate}. Choose a different purpose or date to issue a new certificate.`;
    }
    return "";
  };

  const handleOpenGenerateModal = () => {
    const err = validateBeforeGenerate();
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg("");
    setConfirmOpen(true);
  };

  const handleConfirmGenerate = () => {
    try {
      const rec = generateCertificate({
        type: "BONAFIDE",
        scope: {
          schoolId: activeSchool?.id || "default-school",
          branchId: activeBranch?.id || "main-campus",
          academicYearId: selectedYearObj?.id || "ay-2026-27",
        },
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        classSection: `${selectedStudent.className}${selectedStudent.section ? ` - ${selectedStudent.section}` : ""}`,
        admissionNo: selectedStudent.admissionNo,
        templateId: selectedTemplate.id,
        issueDate,
        purpose: effectivePurpose,
        signatory: signatoryObj.label,
        generatedBy: user?.name || user?.username || "School Admin",
        yearName: selectedYearObj?.name || "2026-2027",
        snapshot: {
          ...liveSnapshot,
          certificateNo: undefined,
        },
      });
      setGeneratedRecord(rec);
      setGeneratedSignature(currentFormSignature);
      setConfirmOpen(false);
      setErrorMsg("");
      setToast({
        type: "success",
        message: `Bonafide Certificate ${rec.certificateNo} generated successfully.`,
      });
    } catch (e) {
      setConfirmOpen(false);
      setErrorMsg(e.message || "Unable to generate certificate.");
    }
  };

  const getDocumentTitle = () => {
    const adm = sanitizeFilenamePart(liveSnapshot.admissionNo || selectedStudent?.admissionNo || "STUDENT");
    const yr = sanitizeFilenamePart(liveSnapshot.academicYear || selectedYearObj?.name || "2026-2027");
    return `Bonafide_Certificate_${adm}_${yr}`;
  };

  const handlePrint = () => {
    if (!isGeneratedCurrent) return;
    const html = buildBonafidePrintHtml({
      snapshot: liveSnapshot,
      docTitle: getDocumentTitle(),
    });
    const ok = openPrintWindow(html, { autoPrint: true });
    if (!ok) {
      setToast({ type: "error", message: "Please allow pop-ups to print the certificate." });
    }
  };

  const handleDownloadPdf = () => {
    if (!isGeneratedCurrent) return;
    const title = getDocumentTitle();
    const html = buildBonafidePrintHtml({
      snapshot: liveSnapshot,
      docTitle: title,
    });
    const ok = openPrintWindow(html, { autoPrint: true });
    if (ok) {
      setToast({
        type: "success",
        message: `Save as PDF using filename: ${title}.pdf`,
      });
    } else {
      setToast({ type: "error", message: "Please allow pop-ups to download the PDF." });
    }
  };

  const previewParagraphs = String(liveSnapshot.renderedBody || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Bonafide Certificate
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Generate, preview, and print official bonafide certificates for enrolled students.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Button
            variant="secondary"
            disabled={!isGeneratedCurrent}
            onClick={handlePrint}
          >
            <Printer size={15} /> Print
          </Button>
          <Button
            variant="primary"
            disabled={!isGeneratedCurrent}
            onClick={handleDownloadPdf}
          >
            <Download size={15} /> Download PDF
          </Button>
        </div>
      </div>

      {/* Main Two-Column Layout (40% Left / 60% Right) */}
      <div
        className="bonafide-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(320px, 2fr) minmax(0, 3fr)",
          gap: 18,
          alignItems: "start",
        }}
      >
        {/* LEFT PANEL — Student & Certificate Details */}
        <div
          style={{
            background: "#fff",
            border: "1px solid var(--border, #e2e8f0)",
            borderRadius: 12,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 16,
            boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
          }}
        >
          {/* Student Details */}
          <div>
            <h2 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700, color: "#17365d", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Student Details
            </h2>
            <div ref={dropdownRef} style={{ position: "relative" }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 6 }}>
                Select Student <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <div style={{ position: "relative" }}>
                <Search
                  size={15}
                  style={{
                    position: "absolute",
                    left: 11,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#64748b",
                    pointerEvents: "none",
                  }}
                />
                <input
                  type="text"
                  value={studentQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setStudentQuery(e.target.value);
                    setDropdownOpen(true);
                    if (selectedStudentId) setSelectedStudentId("");
                  }}
                  placeholder="Search by Name, Admission No., GR No. or Roll No."
                  style={{
                    width: "100%",
                    padding: "9px 32px 9px 34px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13.5,
                    outline: "none",
                    background: "#fff",
                    color: "#0f172a",
                  }}
                />
                {studentQuery && (
                  <button
                    type="button"
                    aria-label="Clear student search"
                    onClick={() => {
                      setStudentQuery("");
                      setSelectedStudentId("");
                      setDropdownOpen(true);
                    }}
                    style={{
                      position: "absolute",
                      right: 8,
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      color: "#64748b",
                      padding: 2,
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {dropdownOpen && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    marginTop: 4,
                    background: "#fff",
                    border: "1px solid #cbd5e1",
                    borderRadius: 10,
                    boxShadow: "0 10px 25px rgba(15,23,42,0.12)",
                    maxHeight: 240,
                    overflowY: "auto",
                    zIndex: 30,
                  }}
                >
                  {filteredStudents.length === 0 ? (
                    <div style={{ padding: 12, fontSize: 13, color: "#64748b", textAlign: "center" }}>
                      No matching students found in this branch.
                    </div>
                  ) : (
                    filteredStudents.map((stu) => (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => handleSelectStudent(stu)}
                        style={{
                          width: "100%",
                          textAlign: "left",
                          padding: "9px 12px",
                          border: "none",
                          borderBottom: "1px solid #f1f5f9",
                          background: String(stu.id) === String(selectedStudentId) ? "#eff6ff" : "#fff",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: "50%",
                            background: stu.avatarBg || "#dbeafe",
                            color: stu.avatarColor || "#1d4ed8",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 11,
                            fontWeight: 700,
                            flexShrink: 0,
                            overflow: "hidden",
                          }}
                        >
                          {stu.photoUrl ? (
                            <img src={stu.photoUrl} alt={stu.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            stu.initials
                          )}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {stu.name}
                          </div>
                          <div style={{ fontSize: 11.5, color: "#64748b" }}>
                            {stu.admissionNo} · {stu.className}{stu.section ? `-${stu.section}` : ""} · Roll {stu.rollNo || "—"}
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Selected Student Compact Card */}
            {selectedStudent && (
              <div
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 10,
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 10,
                    background: selectedStudent.avatarBg || "#dbeafe",
                    color: selectedStudent.avatarColor || "#1d4ed8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 16,
                    fontWeight: 700,
                    overflow: "hidden",
                    flexShrink: 0,
                  }}
                >
                  {selectedStudent.photoUrl ? (
                    <img src={selectedStudent.photoUrl} alt={selectedStudent.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    selectedStudent.initials
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#17365d" }}>
                    {selectedStudent.name}
                  </div>
                  <div style={{ fontSize: 12, color: "#475569", marginTop: 2, display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
                    <span><strong>Adm No.:</strong> {selectedStudent.admissionNo}</span>
                    <span><strong>Class:</strong> {selectedStudent.className}</span>
                    <span><strong>Section:</strong> {selectedStudent.section || "—"}</span>
                    <span><strong>Roll:</strong> {selectedStudent.rollNo || "—"}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: 0 }} />

          {/* Certificate Details */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#17365d", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Certificate Details
            </h2>

            <div>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                Academic Year
              </label>
              <Select
                value={selectedYearObj?.id || ""}
                onChange={(e) => setSelectedYearId(e.target.value)}
              >
                {yearOptions.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}{y.status === "ACTIVE" ? " (Active)" : y.status === "ARCHIVED" ? " (Archived)" : ""}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                Certificate Template
              </label>
              <Select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                {availableTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}{t.isDefault ? " (Default)" : ""}
                  </option>
                ))}
              </Select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                  Certificate Number
                </label>
                <Input
                  value={activeCertificateNo}
                  readOnly
                  style={{ background: "#f1f5f9", fontWeight: 600, color: "#17365d" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                  Issue Date
                </label>
                <Input
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                Purpose <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <Select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              >
                <option value="">Select purpose</option>
                {PURPOSE_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </div>

            {purpose === "Other" && (
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                  Custom Purpose <span style={{ color: "#dc2626" }}>*</span>
                </label>
                <Input
                  value={customPurpose}
                  onChange={(e) => setCustomPurpose(e.target.value)}
                  placeholder="Enter purpose for issuing certificate"
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 }}>
                Authorised Signatory
              </label>
              <Select
                value={signatory}
                onChange={(e) => setSignatory(e.target.value)}
              >
                {SIGNATORY_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </Select>
            </div>
          </div>

          {errorMsg && (
            <div
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                fontSize: 12.5,
                fontWeight: 500,
              }}
            >
              {errorMsg}
            </div>
          )}

          {generatedRecord && !isGeneratedCurrent && (
            <div
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                background: "#fffbeb",
                border: "1px solid #fde68a",
                color: "#92400e",
                fontSize: 12.5,
              }}
            >
              Certificate details were modified after generation. Generate a new record before printing or downloading the updated certificate.
            </div>
          )}

          {isGeneratedCurrent && (
            <div
              style={{
                padding: "9px 12px",
                borderRadius: 8,
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                color: "#166534",
                fontSize: 12.5,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <CheckCircle2 size={16} />
              <span>
                Certificate <strong>{generatedRecord.certificateNo}</strong> generated and saved to history. Ready to print or download.
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, paddingTop: 4 }}>
            <Button variant="secondary" onClick={handleReset}>
              <RotateCcw size={14} /> Reset
            </Button>
            <Button variant="primary" onClick={handleOpenGenerateModal}>
              <FileBadge2 size={15} /> Generate Certificate
            </Button>
          </div>
        </div>

        {/* RIGHT PANEL — Live Certificate Preview */}
        <div
          style={{
            background: "#f1f5f9",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            minHeight: 620,
          }}
        >
          {/* Preview Toolbar */}
          <div
            style={{
              background: "#fff",
              borderBottom: "1px solid #e2e8f0",
              padding: "10px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d" }}>Live Preview</span>
              {selectedStudent && (
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: isGeneratedCurrent ? "#dcfce7" : "#fef3c7",
                    color: isGeneratedCurrent ? "#166534" : "#92400e",
                  }}
                >
                  {isGeneratedCurrent ? "Issued" : "Sample Preview"}
                </span>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                title="Zoom Out"
                onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))}
                style={{
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  borderRadius: 6,
                  padding: "5px 7px",
                  cursor: "pointer",
                  color: "#334155",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <ZoomOut size={14} />
              </button>
              <span style={{ fontSize: 12, fontWeight: 600, color: "#475569", minWidth: 42, textAlign: "center" }}>
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                title="Zoom In"
                onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                style={{
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  borderRadius: 6,
                  padding: "5px 7px",
                  cursor: "pointer",
                  color: "#334155",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                title="Fit to Screen"
                onClick={handleFitToScreen}
                style={{
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                  borderRadius: 6,
                  padding: "5px 9px",
                  cursor: "pointer",
                  color: "#334155",
                  fontSize: 12,
                  fontWeight: 500,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Maximize2 size={13} /> Fit
              </button>
            </div>
          </div>

          {/* Preview Canvas */}
          <div
            ref={previewContainerRef}
            style={{
              flex: 1,
              overflow: "auto",
              padding: 20,
              display: "flex",
              justifyContent: "center",
              alignItems: selectedStudent ? "flex-start" : "center",
            }}
          >
            {!selectedStudent ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>
                <FileBadge2 size={42} style={{ opacity: 0.35, marginBottom: 10 }} />
                <div style={{ fontSize: 14.5, fontWeight: 600, color: "#475569" }}>
                  Select a student to preview the certificate.
                </div>
              </div>
            ) : (
              <div
                style={{
                  width: 794 * zoom,
                  height: 1123 * zoom,
                  position: "relative",
                  flexShrink: 0,
                }}
              >
                {/* Exact A4 Portrait Canvas (794 x 1123 px @ 96dpi) */}
                <div
                  style={{
                    width: 794,
                    height: 1123,
                    background: "#fff",
                    boxShadow: "0 12px 32px rgba(15,23,42,0.16)",
                    transform: `scale(${zoom})`,
                    transformOrigin: "top left",
                    padding: 42,
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    color: "#0f172a",
                    position: "relative",
                  }}
                >
                  {/* Outer Navy Double Border */}
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      border: "4px double #17365d",
                      padding: "46px 48px",
                      position: "relative",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 5,
                        border: "1px solid #93c5fd",
                        pointerEvents: "none",
                      }}
                    />

                    {/* SAMPLE Watermark */}
                    {!isGeneratedCurrent && (
                      <div
                        style={{
                          position: "absolute",
                          top: "48%",
                          left: "50%",
                          transform: "translate(-50%, -50%) rotate(-32deg)",
                          fontSize: 96,
                          fontWeight: 800,
                          color: "rgba(23, 54, 93, 0.07)",
                          letterSpacing: "0.14em",
                          pointerEvents: "none",
                          fontFamily: '"Segoe UI", Arial, sans-serif',
                          zIndex: 0,
                        }}
                      >
                        SAMPLE
                      </div>
                    )}

                    {/* School Header */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 16,
                        borderBottom: "2px solid #17365d",
                        paddingBottom: 16,
                        marginBottom: 18,
                        position: "relative",
                        zIndex: 1,
                      }}
                    >
                      <img
                        src={liveSnapshot.schoolLogo || "/PS-LOGO-07-09-2020.webp"}
                        alt="School Logo"
                        style={{ width: 72, height: 72, objectFit: "contain", flexShrink: 0 }}
                      />
                      <div style={{ flex: 1, textAlign: "center", paddingRight: 72 }}>
                        <div style={{ fontSize: 26, fontWeight: 700, color: "#17365d", letterSpacing: "0.02em" }}>
                          {liveSnapshot.schoolName}
                        </div>
                        {liveSnapshot.branchName && (
                          <div style={{ fontSize: 14, fontWeight: 600, color: "#2879c7", marginTop: 3 }}>
                            {liveSnapshot.branchName}
                          </div>
                        )}
                        {liveSnapshot.schoolAddress && (
                          <div style={{ fontSize: 12, color: "#475569", marginTop: 3 }}>
                            {liveSnapshot.schoolAddress}
                          </div>
                        )}
                        {(liveSnapshot.schoolPhone || liveSnapshot.schoolEmail) && (
                          <div style={{ fontSize: 11.5, color: "#475569", marginTop: 2 }}>
                            {[liveSnapshot.schoolPhone, liveSnapshot.schoolEmail].filter(Boolean).join(" | ")}
                          </div>
                        )}
                        {(liveSnapshot.schoolCode || liveSnapshot.udiseCode) && (
                          <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                            {[
                              liveSnapshot.schoolCode ? `School Code: ${liveSnapshot.schoolCode}` : "",
                              liveSnapshot.udiseCode ? `UDISE+: ${liveSnapshot.udiseCode}` : "",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Certificate Meta Row */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 13.5,
                        fontWeight: 600,
                        color: "#1e293b",
                        fontFamily: '"Segoe UI", Arial, sans-serif',
                        marginBottom: 38,
                        position: "relative",
                        zIndex: 1,
                      }}
                    >
                      <span>Certificate No.: {liveSnapshot.certificateNo}</span>
                      <span>Date: {formatDisplayDate(liveSnapshot.issueDate)}</span>
                    </div>

                    {/* Heading */}
                    <div style={{ textAlign: "center", marginBottom: 40, position: "relative", zIndex: 1 }}>
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: 22,
                          fontWeight: 700,
                          letterSpacing: "0.12em",
                          color: "#17365d",
                          borderTop: "2px solid #17365d",
                          borderBottom: "2px solid #17365d",
                          padding: "10px 32px",
                          background: "#f8fbff",
                        }}
                      >
                        BONAFIDE CERTIFICATE
                      </span>
                    </div>

                    {/* Body Content */}
                    <div style={{ position: "relative", zIndex: 1 }}>
                      {previewParagraphs.map((para, i) => (
                        <p
                          key={i}
                          style={{
                            fontSize: 17,
                            lineHeight: 1.95,
                            textAlign: "justify",
                            textIndent: 28,
                            margin: "0 0 22px",
                            color: "#0f172a",
                          }}
                        >
                          {para}
                        </p>
                      ))}
                    </div>

                    {/* Signatures & Stamp Footer */}
                    <div
                      style={{
                        marginTop: "auto",
                        paddingTop: 120,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-end",
                        position: "relative",
                        zIndex: 1,
                      }}
                    >
                      <div style={{ width: 190, textAlign: "center" }}>
                        {liveSnapshot.schoolStamp ? (
                          <img
                            src={liveSnapshot.schoolStamp}
                            alt="School Stamp"
                            style={{ maxWidth: 112, maxHeight: 112, objectFit: "contain", margin: "0 auto 8px", display: "block" }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 112,
                              height: 112,
                              border: "1.5px dashed #94a3b8",
                              borderRadius: "50%",
                              margin: "0 auto 10px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              color: "#64748b",
                              fontFamily: '"Segoe UI", Arial, sans-serif',
                              textTransform: "uppercase",
                              letterSpacing: "0.06em",
                            }}
                          >
                            School Stamp
                          </div>
                        )}
                        <div
                          style={{
                            borderTop: "1.5px solid #17365d",
                            paddingTop: 6,
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: "#17365d",
                            fontFamily: '"Segoe UI", Arial, sans-serif',
                          }}
                        >
                          School Stamp
                        </div>
                      </div>

                      <div style={{ width: 240, textAlign: "center" }}>
                        {liveSnapshot.signatureImage ? (
                          <img
                            src={liveSnapshot.signatureImage}
                            alt="Authorised Signature"
                            style={{ maxWidth: 168, maxHeight: 54, objectFit: "contain", margin: "0 auto 4px", display: "block" }}
                          />
                        ) : (
                          <div style={{ height: 54 }} />
                        )}
                        <div
                          style={{
                            borderTop: "1.5px solid #17365d",
                            paddingTop: 6,
                            fontSize: 13.5,
                            fontWeight: 700,
                            color: "#17365d",
                            fontFamily: '"Segoe UI", Arial, sans-serif',
                          }}
                        >
                          {liveSnapshot.signatoryName || "Authorised Signatory"}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "#475569",
                            fontFamily: '"Segoe UI", Arial, sans-serif',
                            marginTop: 2,
                          }}
                        >
                          {liveSnapshot.signatoryDesignation || "Authorised Signatory"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && selectedStudent && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 460,
              boxShadow: "0 20px 50px rgba(15,23,42,0.22)",
              overflow: "hidden",
            }}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#17365d" }}>
                Confirm Certificate Generation
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setConfirmOpen(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: "16px 20px", fontSize: 13.5, color: "#334155" }}>
              <p style={{ margin: "0 0 12px" }}>
                Please verify the details below before issuing this Bonafide Certificate:
              </p>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 14px", display: "grid", gridTemplateColumns: "130px 1fr", gap: "8px 10px", fontSize: 13 }}>
                <span style={{ color: "#64748b" }}>Student Name</span>
                <strong style={{ color: "#0f172a" }}>{selectedStudent.name}</strong>
                <span style={{ color: "#64748b" }}>Admission No.</span>
                <strong>{selectedStudent.admissionNo}</strong>
                <span style={{ color: "#64748b" }}>Class &amp; Section</span>
                <strong>{selectedStudent.className}{selectedStudent.section ? ` - ${selectedStudent.section}` : ""}</strong>
                <span style={{ color: "#64748b" }}>Academic Year</span>
                <strong>{selectedYearObj?.name}</strong>
                <span style={{ color: "#64748b" }}>Certificate No.</span>
                <strong style={{ color: "#17365d" }}>{previewCertNo}</strong>
                <span style={{ color: "#64748b" }}>Purpose</span>
                <strong>{effectivePurpose}</strong>
                <span style={{ color: "#64748b" }}>Issue Date</span>
                <strong>{formatDisplayDate(issueDate)}</strong>
              </div>
            </div>
            <div style={{ padding: "12px 20px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8, background: "#f8fafc" }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleConfirmGenerate}>Confirm &amp; Generate</Button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <ToastNotification
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}

      <style>{`
        @media (max-width: 1024px) {
          .bonafide-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
