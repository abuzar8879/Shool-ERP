import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileOutput,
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
  SearchableSelect,
  Select,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  getEnrolledStudents,
  getStudentAcademicHistory,
  subscribeStudentStore,
} from "../../data/studentDirectoryStore.js";
import {
  dateToWords,
  findExistingCertificate,
  generateCertificate,
  previewNextCertificateNo,
  subscribeCertificateStore,
} from "../../data/certificateStore.js";
import {
  getActiveTemplatesForType,
  getDefaultTemplateForType,
  subscribeTemplateStore,
} from "../../data/certificateTemplateStore.js";

const REASONS = [
  "Parent Request",
  "Family Relocation",
  "Transfer to Another School",
  "Completion of Studies",
  "Change of Residence",
  "Other",
];

const CONDUCT_OPTIONS = ["Excellent", "Very Good", "Good", "Satisfactory", "Other"];

function getTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function buildLeavingCertPrintHtml({ data, school, branch, isSample, docTitle }) {
  const rows = [
    ["1. Name of the Pupil (in full)", data.studentFullName],
    ["2. Father's Name", data.fatherName],
    ["3. Mother's Name", data.motherName],
    ["4. Nationality", data.nationality],
    ["5. Religion / Caste", [data.religion, data.caste].filter(Boolean).join(" / ") || "—"],
    ["6. Mother Tongue", data.motherTongue],
    ["7. Place of Birth", data.placeOfBirth],
    ["8. Date of Birth (in figures)", data.dob],
    ["9. Date of Birth (in words)", data.dobInWords],
    ["10. Last School Attended", data.previousSchool],
    ["11. Date of Admission & Class", [data.admissionDate, data.admissionClass].filter(Boolean).join(" — ") || "—"],
    ["12. Last Class Attended", data.lastClass],
    ["13. Last Date of Attendance", data.lastAttendanceDate],
    ["14. Date of Leaving School", data.leavingDate],
    ["15. Academic Progress", data.academicProgress],
    ["16. Conduct", data.conductFinal],
    ["17. Reason for Leaving School", data.reasonFinal],
    ["18. Remarks", data.remarks],
  ];

  const rowsHtml = rows
    .map(([label, val]) => `<tr><td class="lbl">${escapeHtml(label)}</td><td class="val">${escapeHtml(val || "—")}</td></tr>`)
    .join("");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Georgia, "Times New Roman", serif; color: #1e293b; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { position: relative; border: 2px double #17365d; padding: 14mm 12mm; min-height: 270mm; display: flex; flex-direction: column; }
  .wm { position: fixed; top: 45%; left: 50%; transform: translate(-50%,-50%) rotate(-32deg); font-size: 80pt; font-weight: 800; color: rgba(23,54,93,0.08); letter-spacing: 0.14em; pointer-events: none; z-index: 0; }
  .hdr { text-align: center; border-bottom: 1.5px solid #17365d; padding-bottom: 8px; margin-bottom: 10px; position: relative; }
  .hdr img { width: 52px; height: 52px; object-fit: contain; position: absolute; left: 0; top: 0; }
  .sch-name { font-size: 19pt; font-weight: 700; color: #17365d; margin: 0; }
  .sch-sub { font-size: 9.5pt; color: #475569; margin: 3px 0 0; }
  .meta { display: flex; justify-content: space-between; font-size: 9.5pt; margin: 8px 0 10px; font-weight: 600; }
  .title { text-align: center; font-size: 13pt; font-weight: 700; letter-spacing: 0.08em; background: #17365d; color: #fff; padding: 6px; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5pt; }
  td { border: 0.6px solid #cbd5e1; padding: 7px 10px; vertical-align: top; }
  td.lbl { width: 46%; font-weight: 600; color: #1e293b; background: #f8fafc; }
  td.val { width: 54%; color: #0f172a; }
  .sigs { margin-top: auto; padding-top: 26mm; display: flex; justify-content: space-between; text-align: center; font-size: 9.5pt; font-weight: 600; color: #17365d; }
  .sig-box { width: 30%; border-top: 1px solid #334155; padding-top: 5px; }
</style>
</head>
<body>
  <div class="sheet">
    ${isSample ? `<div class="wm">SAMPLE</div>` : ""}
    <div class="hdr">
      <img src="${escapeHtml(school.logoUrl || "/PS-LOGO-07-09-2020.webp")}" alt="Logo" />
      <h1 class="sch-name">${escapeHtml(school.name)}</h1>
      <p class="sch-sub">${escapeHtml(branch.address || "School Address")}</p>
      <p class="sch-sub">${[school.code ? `School Code: ${school.code}` : "", school.udise ? `UDISE+: ${school.udise}` : "", school.affiliation ? school.affiliation : ""].filter(Boolean).join(" · ")}</p>
    </div>
    <div class="meta">
      <span>LC No.: ${escapeHtml(data.certificateNo)}</span>
      <span>GR No.: ${escapeHtml(data.grNumber || "—")}</span>
      <span>Issue Date: ${escapeHtml(data.issueDate)}</span>
    </div>
    <div class="title">SCHOOL LEAVING CERTIFICATE</div>
    <table><tbody>${rowsHtml}</tbody></table>
    <div class="sigs">
      <div class="sig-box">${escapeHtml(data.signatory || "Prepared By / Clerk")}</div>
      <div class="sig-box">School Stamp</div>
      <div class="sig-box">Principal Signature</div>
    </div>
  </div>
  <script>window.onload=function(){window.print();};</script>
</body>
</html>`;
}

function CollapsibleSection({ title, open, onToggle, children }) {
  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden", background: "#FFFFFF" }}>
      <button
        type="button"
        onClick={onToggle}
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "11px 14px",
          border: 0,
          background: open ? "#F8FBFF" : "#FFFFFF",
          borderBottom: open ? "1px solid var(--border)" : "none",
          cursor: "pointer",
          fontSize: 13.5,
          fontWeight: 700,
          color: "var(--heading)",
        }}
      >
        <span>{title}</span>
        {open ? <ChevronUp size={16} color="var(--text-secondary)" /> : <ChevronDown size={16} color="var(--text-secondary)" />}
      </button>
      {open && <div style={{ padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>{children}</div>}
    </div>
  );
}

export default function LeavingCertificatePage({ activeSchool, activeBranch, activeYear, user }) {
  const navigate = useNavigate();
  const [stuTick, setStuTick] = useState(0);
  const [certTick, setCertTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStuTick((t) => t + 1)), []);
  const [tplTick, setTplTick] = useState(0);
  useEffect(() => subscribeCertificateStore(() => setCertTick((t) => t + 1)), []);
  useEffect(() => subscribeTemplateStore(() => setTplTick((t) => t + 1)), []);

  const availableTemplates = useMemo(
    () => getActiveTemplatesForType("LEAVING", activeSchool?.id || ""),
    [tplTick, activeSchool?.id]
  );
  const defaultTemplateId = useMemo(
    () => getDefaultTemplateForType("LEAVING", activeSchool?.id || "")?.id || "tpl-leaving-std",
    [tplTick, activeSchool?.id]
  );

  const schoolCtx = useMemo(
    () => ({
      name: activeSchool?.name || "School Name",
      logoUrl: activeSchool?.logoUrl || activeSchool?.logoPath || "/PS-LOGO-07-09-2020.webp",
      code: activeSchool?.code || activeSchool?.slug || "",
      udise: activeSchool?.udiseCode || "",
      affiliation: activeSchool?.board ? `Affiliated to ${activeSchool.board}` : "",
    }),
    [activeSchool]
  );

  const branchCtx = useMemo(
    () => ({
      id: activeBranch?.id || "main-campus",
      name: activeBranch?.name || "Main Campus",
      address: activeBranch?.address || "",
    }),
    [activeBranch]
  );

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: branchCtx.id,
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool, branchCtx.id, activeYear]
  );

  const yearName = activeYear?.name || "2026-2027";
  const allStudents = useMemo(() => getEnrolledStudents(), [stuTick]);

  const [studentQuery, setStudentQuery] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [zoom, setZoom] = useState(0.85);
  const [openSec, setOpenSec] = useState({ student: true, academic: true, leaving: true, settings: false });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [issuedRecord, setIssuedRecord] = useState(null);
  const [toast, setToast] = useState("");

  const emptyForm = useMemo(
    () => ({
      academicYear: yearName,
      templateId: "standard-a4",
      certificateNo: previewNextCertificateNo("LEAVING", yearName),
      issueDate: getTodayIso(),
      grNumber: "",
      studentFullName: "",
      fatherName: "",
      motherName: "",
      nationality: "",
      religion: "",
      caste: "",
      motherTongue: "",
      placeOfBirth: "",
      dob: "",
      dobInWords: "",
      previousSchool: "",
      admissionDate: "",
      admissionClass: "",
      lastClass: "",
      lastAttendanceDate: "",
      leavingDate: getTodayIso(),
      academicProgress: "Good",
      conduct: "Good",
      conductCustom: "",
      reason: "Parent Request",
      reasonCustom: "",
      remarks: "",
      signatory: "Principal",
    }),
    [yearName, certTick]
  );

  const [form, setForm] = useState(emptyForm);

  const matchingStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return allStudents;
    return allStudents.filter((s) =>
      `${s.name} ${s.admissionNo} ${s.grNumber || ""} ${s.rollNo || ""}`.toLowerCase().includes(q)
    );
  }, [allStudents, studentQuery]);

  const selectedStudent = useMemo(
    () => allStudents.find((s) => String(s.id) === String(selectedStudentId)) || null,
    [allStudents, selectedStudentId]
  );

  const existingCert = useMemo(
    () =>
      selectedStudent
        ? findExistingCertificate({ type: "LEAVING", studentId: selectedStudent.id, branchId: branchCtx.id })
        : null,
    [selectedStudent, branchCtx.id, certTick]
  );

  function selectStudent(stu) {
    setSelectedStudentId(stu.id);
    setIssuedRecord(null);

    const history = getStudentAcademicHistory(stu.id) || [];
    const leavingEvent = history.find((ev) => ev.type === "SCHOOL_LEAVING") || null;

    setForm({
      ...emptyForm,
      certificateNo: previewNextCertificateNo("LEAVING", yearName),
      grNumber: stu.grNumber || "",
      studentFullName: stu.name || "",
      fatherName: stu.fatherName || stu.parentName || "",
      motherName: stu.motherName || "",
      nationality: stu.nationality || "",
      religion: stu.religion || "",
      caste: stu.caste || stu.category || "",
      motherTongue: stu.motherTongue || "",
      placeOfBirth: stu.placeOfBirth || "",
      dob: stu.dob || "",
      dobInWords: stu.dob ? dateToWords(stu.dob) : "",
      previousSchool: stu.previousSchool || "",
      admissionDate: stu.admissionDate || "",
      admissionClass: stu.admissionClass || stu.className || "",
      lastClass: `${stu.className || ""}${stu.section ? ` - ${stu.section}` : ""}`,
      lastAttendanceDate: leavingEvent?.date || "",
      leavingDate: leavingEvent?.date || getTodayIso(),
      reason: REASONS.includes(leavingEvent?.reason) ? leavingEvent.reason : leavingEvent?.reason ? "Other" : "Parent Request",
      reasonCustom: leavingEvent?.reason && !REASONS.includes(leavingEvent.reason) ? leavingEvent.reason : "",
      remarks: leavingEvent?.remarks || "",
    });
  }

  function handleReset() {
    setSelectedStudentId("");
    setIssuedRecord(null);
    setForm(emptyForm);
    setToast("Form reset.");
  }

  const finalReason = form.reason === "Other" ? form.reasonCustom.trim() : form.reason;
  const finalConduct = form.conduct === "Other" ? form.conductCustom.trim() : form.conduct;

  const activeData = issuedRecord
    ? { ...issuedRecord.snapshot, certificateNo: issuedRecord.certificateNo }
    : { ...form, conductFinal: finalConduct, reasonFinal: finalReason };

  const isSample = !issuedRecord && !existingCert;

  function validateBeforeGenerate() {
    if (!selectedStudent) return "Please select a student first.";
    if (!form.studentFullName.trim()) return "Student full name is required.";
    if (!form.leavingDate) return "Date of leaving school is required.";
    if (form.admissionDate && form.leavingDate < form.admissionDate) {
      return "Leaving date cannot be earlier than admission date.";
    }
    if (!finalReason) return "Reason for leaving is required.";
    return "";
  }

  function handleGenerateConfirm() {
    const err = validateBeforeGenerate();
    if (err) {
      setToast(err);
      setConfirmOpen(false);
      return;
    }
    try {
      const record = generateCertificate({
        type: "LEAVING",
        scope,
        studentId: selectedStudent.id,
        admissionNo: selectedStudent.admissionNo,
        templateId: form.templateId,
        issueDate: form.issueDate,
        generatedBy: user?.username || "School Admin",
        yearName,
        snapshot: { ...form, conductFinal: finalConduct, reasonFinal: finalReason },
      });
      setIssuedRecord(record);
      setConfirmOpen(false);
      setToast(`Leaving Certificate ${record.certificateNo} generated and saved to Certificate History.`);
    } catch (e) {
      setToast(e.message);
      setConfirmOpen(false);
    }
  }

  function handlePrintOrPdf(mode) {
    const recordToPrint = issuedRecord || existingCert;
    const data = recordToPrint
      ? { ...recordToPrint.snapshot, certificateNo: recordToPrint.certificateNo }
      : { ...form, conductFinal: finalConduct, reasonFinal: finalReason };
    const docTitle = `Leaving_Certificate_${(selectedStudent?.admissionNo || "Draft").replace(/\s+/g, "")}_${yearName.slice(0, 4)}`;
    const html = buildLeavingCertPrintHtml({
      data,
      school: schoolCtx,
      branch: branchCtx,
      isSample: !recordToPrint,
      docTitle,
    });
    const win = window.open("", "_blank", "width=900,height=780");
    if (!win) {
      setToast("Pop-up blocked. Please allow pop-ups to print or download PDF.");
      return;
    }
    win.document.write(html);
    win.document.close();
    setToast(mode === "PDF" ? `Opened PDF save dialog (${docTitle}.pdf).` : "Opened print dialog.");
  }

  const canOutput = Boolean(issuedRecord || existingCert);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Leaving Certificate
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {branchCtx.name} · Academic Year {yearName}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon={<Printer size={15} />} disabled={!canOutput} onClick={() => handlePrintOrPdf("PRINT")}>
            Print
          </Button>
          <Button variant="primary" icon={<Download size={15} />} disabled={!canOutput} onClick={() => handlePrintOrPdf("PDF")}>
            Download PDF
          </Button>
        </div>
      </div>

      {/* Two-Column Layout */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 46%) minmax(340px, 54%)", gap: 16, alignItems: "start" }}>
        {/* LEFT PANEL — Form */}
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {/* Student Selection Card */}
          <div className="ps-card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)" }}>Select Student *</span>
              <SearchableSelect
                ariaLabel="Select Student"
                options={allStudents}
                value={selectedStudentId}
                onChange={(nextVal, stu) => {
                  if (stu) selectStudent(stu);
                  else setSelectedStudentId("");
                }}
                placeholder="Search by name, admission no., GR no. or roll no."
                getOptionValue={(s) => s.id}
                getOptionLabel={(s) => s.name}
                getOptionSearchText={(s) => `${s.name} ${s.admissionNo} ${s.grNo || ""} ${s.rollNo || ""}`}
                emptyMessage="No students found"
                renderOption={(s) => (
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ width: 30, height: 30, borderRadius: "50%", background: s.avatarBg || "#dbeafe", color: s.avatarColor || "#1d4ed8", display: "grid", placeItems: "center", fontSize: 11, fontWeight: 700, flexShrink: 0, overflow: "hidden" }}>
                      {s.photoUrl ? <img src={s.photoUrl} alt={s.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : s.initials}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>{s.name}</div>
                      <div style={{ fontSize: 11.5, color: "#64748b" }}>{s.admissionNo} · {s.className}{s.section ? `-${s.section}` : ""} · Roll {s.rollNo || "—"}</div>
                    </div>
                  </div>
                )}
              />
            </label>

            {selectedStudent && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 10, borderRadius: 8, background: "var(--primary-soft)", border: "1px solid var(--primary-light)" }}>
                {selectedStudent.photoUrl ? (
                  <img src={selectedStudent.photoUrl} alt={selectedStudent.name} style={{ width: 42, height: 42, borderRadius: "9999px", objectFit: "cover" }} />
                ) : (
                  <span style={{ width: 42, height: 42, borderRadius: "9999px", background: selectedStudent.avatarBg, color: selectedStudent.avatarColor, display: "grid", placeItems: "center", fontWeight: 700 }}>
                    {selectedStudent.initials}
                  </span>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: "block", color: "var(--heading)" }}>{selectedStudent.name}</strong>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    {selectedStudent.admissionNo} · {selectedStudent.className}-{selectedStudent.section || "—"} · Roll {selectedStudent.rollNo || "—"}
                  </span>
                </div>
                <StatusBadge tone={selectedStudent.status === "Active" ? "success" : "neutral"}>
                  {selectedStudent.status}
                </StatusBadge>
              </div>
            )}

            {selectedStudent && selectedStudent.status === "Active" && (
              <div style={{ padding: "9px 12px", borderRadius: 8, background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E", fontSize: 12.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <AlertTriangle size={14} /> Student is still Active. Complete School Leaving before final issuance.
                </span>
                <button
                  type="button"
                  onClick={() => navigate("/workspace/students/promotion-transfer")}
                  style={{ border: 0, background: "transparent", color: "#1D4ED8", fontWeight: 700, cursor: "pointer", textDecoration: "underline", fontSize: 12 }}
                >
                  Open Promotion &amp; Transfer
                </button>
              </div>
            )}

            {existingCert && !issuedRecord && (
              <div style={{ padding: "9px 12px", borderRadius: 8, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E40AF", fontSize: 12.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle2 size={14} /> Existing LC <strong>{existingCert.certificateNo}</strong> found.
                </span>
                <Button size="sm" variant="secondary" onClick={() => setIssuedRecord(existingCert)}>
                  View Existing
                </Button>
              </div>
            )}
          </div>

          {/* Collapsible Sections */}
          <CollapsibleSection title="Student Information" open={openSec.student} onToggle={() => setOpenSec((s) => ({ ...s, student: !s.student }))}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Full Name *</span>
              <Input value={form.studentFullName} onChange={(e) => setForm((f) => ({ ...f, studentFullName: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Father's Name</span>
              <Input value={form.fatherName} onChange={(e) => setForm((f) => ({ ...f, fatherName: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Mother's Name</span>
              <Input value={form.motherName} onChange={(e) => setForm((f) => ({ ...f, motherName: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Nationality</span>
              <Input value={form.nationality} onChange={(e) => setForm((f) => ({ ...f, nationality: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Religion</span>
              <Input value={form.religion} onChange={(e) => setForm((f) => ({ ...f, religion: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Caste</span>
              <Input value={form.caste} onChange={(e) => setForm((f) => ({ ...f, caste: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Mother Tongue</span>
              <Input value={form.motherTongue} onChange={(e) => setForm((f) => ({ ...f, motherTongue: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Place of Birth</span>
              <Input value={form.placeOfBirth} onChange={(e) => setForm((f) => ({ ...f, placeOfBirth: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Date of Birth</span>
              <Input
                type="date"
                value={form.dob}
                onChange={(e) => setForm((f) => ({ ...f, dob: e.target.value, dobInWords: dateToWords(e.target.value) }))}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>DOB in Words</span>
              <Input value={form.dobInWords} onChange={(e) => setForm((f) => ({ ...f, dobInWords: e.target.value }))} />
            </label>
          </CollapsibleSection>

          <CollapsibleSection title="Academic Information" open={openSec.academic} onToggle={() => setOpenSec((s) => ({ ...s, academic: !s.academic }))}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Previous School</span>
              <Input value={form.previousSchool} onChange={(e) => setForm((f) => ({ ...f, previousSchool: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Date of Admission</span>
              <Input type="date" value={form.admissionDate} onChange={(e) => setForm((f) => ({ ...f, admissionDate: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Class at Admission</span>
              <Input value={form.admissionClass} onChange={(e) => setForm((f) => ({ ...f, admissionClass: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Last Class Attended</span>
              <Input value={form.lastClass} onChange={(e) => setForm((f) => ({ ...f, lastClass: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Last Attendance Date</span>
              <Input type="date" value={form.lastAttendanceDate} onChange={(e) => setForm((f) => ({ ...f, lastAttendanceDate: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Academic Progress</span>
              <Input value={form.academicProgress} onChange={(e) => setForm((f) => ({ ...f, academicProgress: e.target.value }))} />
            </label>
          </CollapsibleSection>

          <CollapsibleSection title="Leaving Details" open={openSec.leaving} onToggle={() => setOpenSec((s) => ({ ...s, leaving: !s.leaving }))}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Date of Leaving School *</span>
              <Input type="date" value={form.leavingDate} onChange={(e) => setForm((f) => ({ ...f, leavingDate: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Conduct</span>
              <Select value={form.conduct} onChange={(e) => setForm((f) => ({ ...f, conduct: e.target.value }))}>
                {CONDUCT_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </label>
            {form.conduct === "Other" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>Custom Conduct</span>
                <Input value={form.conductCustom} onChange={(e) => setForm((f) => ({ ...f, conductCustom: e.target.value }))} />
              </label>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Reason for Leaving *</span>
              <Select value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}>
                {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </Select>
            </label>
            {form.reason === "Other" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>Custom Reason *</span>
                <Input value={form.reasonCustom} onChange={(e) => setForm((f) => ({ ...f, reasonCustom: e.target.value }))} />
              </label>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 3, gridColumn: "1 / -1" }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Remarks</span>
              <Input value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} />
            </label>
          </CollapsibleSection>

          <CollapsibleSection title="Certificate Settings" open={openSec.settings} onToggle={() => setOpenSec((s) => ({ ...s, settings: !s.settings }))}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Academic Year</span>
              <Input value={form.academicYear} readOnly />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>LC Number (Auto)</span>
              <Input value={activeData.certificateNo} readOnly />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Issue Date</span>
              <Input type="date" value={form.issueDate} onChange={(e) => setForm((f) => ({ ...f, issueDate: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>General Register No.</span>
              <Input value={form.grNumber} onChange={(e) => setForm((f) => ({ ...f, grNumber: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Authorised Signatory</span>
              <Input value={form.signatory} onChange={(e) => setForm((f) => ({ ...f, signatory: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Certificate Template</span>
              <Select value={form.templateId} onChange={(e) => setForm((f) => ({ ...f, templateId: e.target.value }))}>
                {availableTemplates.length > 0 ? (
                  availableTemplates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}{t.isDefault ? " (Default)" : ""}</option>
                  ))
                ) : (
                  <option value={defaultTemplateId}>Standard Leaving</option>
                )}
              </Select>
            </label>
          </CollapsibleSection>
        </section>

        {/* RIGHT PANEL — Live A4 Preview */}
        <section className="ps-card" style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 14, color: "var(--heading)" }}>Live A4 Certificate Preview</strong>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Button size="sm" variant="ghost" icon={<ZoomOut size={14} />} onClick={() => setZoom((z) => Math.max(0.55, Math.round((z - 0.1) * 100) / 100))} />
              <span style={{ fontSize: 12, fontWeight: 600, minWidth: 38, textAlign: "center" }}>{Math.round(zoom * 100)}%</span>
              <Button size="sm" variant="ghost" icon={<ZoomIn size={14} />} onClick={() => setZoom((z) => Math.min(1.2, Math.round((z + 0.1) * 100) / 100))} />
            </div>
          </div>

          <div style={{ overflow: "auto", background: "#F1F5F9", borderRadius: 10, padding: 16, display: "flex", justifyContent: "center" }}>
            <div
              style={{
                position: "relative",
                width: `${560 * zoom}px`,
                minHeight: `${780 * zoom}px`,
                background: "#FFFFFF",
                border: "2px double #17365D",
                boxShadow: "0 8px 24px rgba(15,23,42,0.12)",
                padding: `${28 * zoom}px ${26 * zoom}px`,
                fontFamily: "Georgia, 'Times New Roman', serif",
                color: "#1E293B",
                display: "flex",
                flexDirection: "column",
                flexShrink: 0,
              }}
            >
              {isSample && (
                <div
                  style={{
                    position: "absolute",
                    top: "44%",
                    left: "50%",
                    transform: "translate(-50%, -50%) rotate(-32deg)",
                    fontSize: `${56 * zoom}px`,
                    fontWeight: 800,
                    color: "rgba(23, 54, 93, 0.08)",
                    letterSpacing: "0.14em",
                    pointerEvents: "none",
                  }}
                >
                  SAMPLE
                </div>
              )}

              <div style={{ textAlign: "center", borderBottom: "1.5px solid #17365D", paddingBottom: 8 * zoom, marginBottom: 8 * zoom, position: "relative" }}>
                <img
                  src={schoolCtx.logoUrl}
                  alt="School Logo"
                  style={{ width: 42 * zoom, height: 42 * zoom, objectFit: "contain", position: "absolute", left: 0, top: 0 }}
                />
                <div style={{ fontSize: `${17 * zoom}px`, fontWeight: 700, color: "#17365D" }}>{schoolCtx.name}</div>
                {branchCtx.address && <div style={{ fontSize: `${9 * zoom}px`, color: "#475569" }}>{branchCtx.address}</div>}
                <div style={{ fontSize: `${8.5 * zoom}px`, color: "#64748B", marginTop: 2 }}>
                  {[schoolCtx.code && `School Code: ${schoolCtx.code}`, schoolCtx.udise && `UDISE+: ${schoolCtx.udise}`, schoolCtx.affiliation].filter(Boolean).join(" · ") || " "}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: `${9 * zoom}px`, fontWeight: 600, marginBottom: 8 * zoom }}>
                <span>LC No.: {activeData.certificateNo}</span>
                <span>GR No.: {activeData.grNumber || "—"}</span>
                <span>Date: {activeData.issueDate}</span>
              </div>

              <div style={{ textAlign: "center", background: "#17365D", color: "#FFFFFF", fontSize: `${11.5 * zoom}px`, fontWeight: 700, letterSpacing: "0.08em", padding: `${5 * zoom}px`, marginBottom: 10 * zoom }}>
                SCHOOL LEAVING CERTIFICATE
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: `${9.2 * zoom}px` }}>
                <tbody>
                  {[
                    ["1. Name of the Pupil", activeData.studentFullName],
                    ["2. Father's Name", activeData.fatherName],
                    ["3. Mother's Name", activeData.motherName],
                    ["4. Nationality", activeData.nationality],
                    ["5. Religion / Caste", [activeData.religion, activeData.caste].filter(Boolean).join(" / ")],
                    ["6. Mother Tongue", activeData.motherTongue],
                    ["7. Place of Birth", activeData.placeOfBirth],
                    ["8. Date of Birth", activeData.dob],
                    ["9. DOB (in words)", activeData.dobInWords],
                    ["10. Previous School", activeData.previousSchool],
                    ["11. Admission Date & Class", [activeData.admissionDate, activeData.admissionClass].filter(Boolean).join(" — ")],
                    ["12. Last Class Attended", activeData.lastClass],
                    ["13. Last Attendance Date", activeData.lastAttendanceDate],
                    ["14. Date of Leaving", activeData.leavingDate],
                    ["15. Academic Progress", activeData.academicProgress],
                    ["16. Conduct", activeData.conductFinal],
                    ["17. Reason for Leaving", activeData.reasonFinal],
                    ["18. Remarks", activeData.remarks],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ border: "0.6px solid #CBD5E1", padding: `${4.5 * zoom}px ${7 * zoom}px`, width: "45%", fontWeight: 600, background: "#F8FAFC" }}>{k}</td>
                      <td style={{ border: "0.6px solid #CBD5E1", padding: `${4.5 * zoom}px ${7 * zoom}px`, width: "55%" }}>{v || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ marginTop: "auto", paddingTop: `${48 * zoom}px`, display: "flex", justifyContent: "space-between", fontSize: `${9 * zoom}px`, fontWeight: 600, color: "#17365D", textAlign: "center" }}>
                <div style={{ width: "30%", borderTop: "1px solid #334155", paddingTop: 4 }}>{activeData.signatory || "Prepared By"}</div>
                <div style={{ width: "30%", borderTop: "1px solid #334155", paddingTop: 4 }}>School Stamp</div>
                <div style={{ width: "30%", borderTop: "1px solid #334155", paddingTop: 4 }}>Principal Signature</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Bottom Action Bar */}
      <StickyActionBar
        left={
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
            {issuedRecord
              ? `Generated: ${issuedRecord.certificateNo}`
              : existingCert
              ? `Existing: ${existingCert.certificateNo}`
              : `Draft · ${form.certificateNo}`}
          </span>
        }
      >
        <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleReset}>
          Reset
        </Button>
        <Button
          variant="primary"
          icon={<FileOutput size={15} />}
          disabled={Boolean(existingCert)}
          onClick={() => {
            const err = validateBeforeGenerate();
            if (err) {
              setToast(err);
              return;
            }
            setConfirmOpen(true);
          }}
        >
          Generate Certificate
        </Button>
      </StickyActionBar>

      {/* Confirm Generation Modal */}
      {confirmOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmOpen(false); }}>
          <div className="ps-modal" style={{ maxWidth: 440, width: "92vw", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>Confirm Leaving Certificate</h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setConfirmOpen(false)} />
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Generate Leaving Certificate <strong>{form.certificateNo}</strong> for <strong>{selectedStudent?.name}</strong> ({selectedStudent?.admissionNo})? This saves an immutable snapshot to Certificate History. The student's enrollment status will <strong>not</strong> be changed automatically.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleGenerateConfirm}>Confirm Generate</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
