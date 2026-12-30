import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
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
import { getEnrolledStudents, subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import {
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

const RATING_OPTIONS = ["Excellent", "Very Good", "Good", "Satisfactory", "Other"];
const PURPOSE_OPTIONS = [
  "Higher Education",
  "Scholarship",
  "Admission to Another Institution",
  "Employment",
  "Official Documentation",
  "Personal Use",
  "Other",
];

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

function defaultTemplateForStatus(isActive) {
  const verb = isActive ? "has been a student" : "was a student";
  const tense = isActive ? "is" : "was";
  return `This is to certify that [Student Name], bearing Admission Number [Admission Number], ${verb} of [School Name] from [From Date] to [To Date].

During this period, the student's character ${tense} [Character] and conduct ${tense} [Conduct].

This certificate is issued for [Purpose].

[Additional Remarks]

We wish the student success in all future endeavours.`;
}

function interpolateTemplate(template, vars) {
  let out = String(template || "");
  Object.entries(vars).forEach(([token, value]) => {
    const val = String(value ?? "").trim();
    out = out.split(token).join(val);
  });
  return out
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function buildCharacterPrintHtml({ data, bodyText, school, branch, isSample, docTitle }) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Georgia, "Times New Roman", serif; color: #1e293b; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { position: relative; border: 2px double #17365d; padding: 16mm 14mm; min-height: 268mm; display: flex; flex-direction: column; }
  .wm { position: fixed; top: 45%; left: 50%; transform: translate(-50%,-50%) rotate(-32deg); font-size: 80pt; font-weight: 800; color: rgba(23,54,93,0.08); letter-spacing: 0.14em; pointer-events: none; }
  .hdr { text-align: center; border-bottom: 1.5px solid #17365d; padding-bottom: 10px; margin-bottom: 12px; position: relative; }
  .hdr img { width: 54px; height: 54px; object-fit: contain; position: absolute; left: 0; top: 0; }
  .sch-name { font-size: 20pt; font-weight: 700; color: #17365d; margin: 0; }
  .sch-sub { font-size: 9.5pt; color: #475569; margin: 3px 0 0; }
  .meta { display: flex; justify-content: space-between; font-size: 9.5pt; margin: 10px 0 18px; font-weight: 600; }
  .title { text-align: center; font-size: 14pt; font-weight: 700; letter-spacing: 0.1em; background: #17365d; color: #fff; padding: 7px; margin-bottom: 18px; }
  .info { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 10pt; }
  .info td { border: 0.6px solid #cbd5e1; padding: 6px 9px; }
  .info td.lbl { width: 28%; background: #f8fafc; font-weight: 600; }
  .body-text { font-size: 11.5pt; line-height: 1.85; text-align: justify; white-space: pre-line; margin: 10px 0; }
  .sigs { margin-top: auto; padding-top: 28mm; display: flex; justify-content: space-between; text-align: center; font-size: 9.5pt; font-weight: 600; color: #17365d; }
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
      <p class="sch-sub">${[school.code ? `School Code: ${school.code}` : "", school.affiliation || ""].filter(Boolean).join(" · ")}</p>
    </div>
    <div class="meta">
      <span>Cert No.: ${escapeHtml(data.certificateNo)}</span>
      <span>Date: ${escapeHtml(data.issueDate)}</span>
    </div>
    <div class="title">CHARACTER CERTIFICATE</div>
    <table class="info">
      <tbody>
        <tr><td class="lbl">Student Name</td><td>${escapeHtml(data.studentFullName || "—")}</td><td class="lbl">Admission No.</td><td>${escapeHtml(data.admissionNo || "—")}</td></tr>
        <tr><td class="lbl">Class &amp; Section</td><td>${escapeHtml(data.classSection || "—")}</td><td class="lbl">GR No.</td><td>${escapeHtml(data.grNumber || "—")}</td></tr>
        <tr><td class="lbl">Duration</td><td>${escapeHtml([data.durationFrom, data.durationTo].filter(Boolean).join(" to ") || "—")}</td><td class="lbl">Character / Conduct</td><td>${escapeHtml([data.characterFinal, data.conductFinal].filter(Boolean).join(" / ") || "—")}</td></tr>
      </tbody>
    </table>
    <div class="body-text">${escapeHtml(bodyText)}</div>
    <div class="sigs">
      <div class="sig-box">${escapeHtml(data.signatory || "Prepared By")}</div>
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

export default function CharacterCertificatePage({ activeSchool, activeBranch, activeYear, user }) {
  const [stuTick, setStuTick] = useState(0);
  const [certTick, setCertTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStuTick((t) => t + 1)), []);
  const [tplTick, setTplTick] = useState(0);
  useEffect(() => subscribeCertificateStore(() => setCertTick((t) => t + 1)), []);
  useEffect(() => subscribeTemplateStore(() => setTplTick((t) => t + 1)), []);

  const availableTemplates = useMemo(
    () => getActiveTemplatesForType("CHARACTER", activeSchool?.id || ""),
    [tplTick, activeSchool?.id]
  );
  const defaultTemplateId = useMemo(
    () => getDefaultTemplateForType("CHARACTER", activeSchool?.id || "")?.id || "tpl-character-std",
    [tplTick, activeSchool?.id]
  );

  const schoolCtx = useMemo(
    () => ({
      name: activeSchool?.name || "School Name",
      logoUrl: activeSchool?.logoUrl || activeSchool?.logoPath || "/PS-LOGO-07-09-2020.webp",
      code: activeSchool?.code || activeSchool?.slug || "",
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
  const [openSec, setOpenSec] = useState({ settings: false, student: true, character: true });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [issuedRecord, setIssuedRecord] = useState(null);
  const [toast, setToast] = useState("");

  const emptyForm = useMemo(
    () => ({
      academicYear: yearName,
      templateId: "standard-char-a4",
      certificateNo: previewNextCertificateNo("CHARACTER", yearName),
      issueDate: getTodayIso(),
      signatory: "Principal",
      studentFullName: "",
      admissionNo: "",
      grNumber: "",
      fatherName: "",
      motherName: "",
      dob: "",
      classSection: "",
      admissionDate: "",
      durationFrom: "",
      durationTo: getTodayIso(),
      character: "", // Must be explicitly selected by authorised staff
      characterCustom: "",
      conduct: "", // Must be explicitly selected by authorised staff
      conductCustom: "",
      purpose: "",
      purposeCustom: "",
      remarks: "",
      contentTemplate: defaultTemplateForStatus(true),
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
        ? findExistingCertificate({ type: "CHARACTER", studentId: selectedStudent.id, branchId: branchCtx.id })
        : null,
    [selectedStudent, branchCtx.id, certTick]
  );

  function selectStudent(stu) {
    setSelectedStudentId(stu.id);
    setIssuedRecord(null);
    setForm({
      ...emptyForm,
      certificateNo: previewNextCertificateNo("CHARACTER", yearName),
      studentFullName: stu.name || "",
      admissionNo: stu.admissionNo || "",
      grNumber: stu.grNumber || "",
      fatherName: stu.fatherName || stu.parentName || "",
      motherName: stu.motherName || "",
      dob: stu.dob || "",
      classSection: `${stu.className || ""}${stu.section ? ` - ${stu.section}` : ""}`,
      admissionDate: stu.admissionDate || "",
      durationFrom: stu.admissionDate || "",
      durationTo: getTodayIso(),
      contentTemplate: defaultTemplateForStatus(stu.status === "Active"),
    });
  }

  function handleReset() {
    setSelectedStudentId("");
    setIssuedRecord(null);
    setForm(emptyForm);
    setToast("Form reset.");
  }

  const characterFinal = form.character === "Other" ? form.characterCustom.trim() : form.character;
  const conductFinal = form.conduct === "Other" ? form.conductCustom.trim() : form.conduct;
  const purposeFinal = form.purpose === "Other" ? form.purposeCustom.trim() : form.purpose;

  const renderedBody = useMemo(() => {
    const vars = {
      "[Student Name]": form.studentFullName || "[Student Name]",
      "[Admission Number]": form.admissionNo || "[Admission Number]",
      "[School Name]": schoolCtx.name,
      "[From Date]": form.durationFrom || "[From Date]",
      "[To Date]": form.durationTo || "[To Date]",
      "[Character]": characterFinal || "[Character]",
      "[Conduct]": conductFinal || "[Conduct]",
      "[Purpose]": purposeFinal || "[Purpose]",
      "[Additional Remarks]": form.remarks || "",
    };
    return interpolateTemplate(form.contentTemplate, vars);
  }, [form, schoolCtx.name, characterFinal, conductFinal, purposeFinal]);

  const activeData = issuedRecord
    ? { ...issuedRecord.snapshot, certificateNo: issuedRecord.certificateNo }
    : { ...form, characterFinal, conductFinal, purposeFinal };

  const activeBodyText = issuedRecord?.snapshot?.renderedBody || renderedBody;
  const isSample = !issuedRecord;

  function validateBeforeGenerate() {
    if (!selectedStudent) return "Please select a student first.";
    if (!form.durationFrom || !form.durationTo) return "Academic duration (From & To dates) is required.";
    if (form.durationTo < form.durationFrom) return "Academic duration To Date cannot be earlier than From Date.";
    if (!characterFinal) return "Please select or enter the student's Character rating.";
    if (!conductFinal) return "Please select or enter the student's Conduct rating.";
    if (!purposeFinal) return "Please select or enter the Purpose.";
    if (/\[[^\]]+\]/.test(renderedBody)) {
      return "Certificate wording still contains unresolved [Placeholder] tokens. Please complete all required fields.";
    }
    return "";
  }

  function handleGenerateConfirm() {
    const err = validateBeforeGenerate();
    if (err) { setToast(err); setConfirmOpen(false); return; }
    try {
      const record = generateCertificate({
        type: "CHARACTER",
        scope,
        studentId: selectedStudent.id,
        admissionNo: selectedStudent.admissionNo,
        templateId: form.templateId,
        issueDate: form.issueDate,
        generatedBy: user?.username || "School Admin",
        yearName,
        snapshot: {
          ...form,
          characterFinal,
          conductFinal,
          purposeFinal,
          renderedBody,
        },
      });
      setIssuedRecord(record);
      setConfirmOpen(false);
      setToast(`Character Certificate ${record.certificateNo} generated and saved to Certificate History.`);
    } catch (e) {
      setToast(e.message);
      setConfirmOpen(false);
    }
  }

  function handlePrintOrPdf(mode) {
    const docTitle = `Character_Certificate_${(selectedStudent?.admissionNo || "Draft").replace(/\s+/g, "")}_${yearName.slice(0, 4)}`;
    const html = buildCharacterPrintHtml({
      data: activeData,
      bodyText: activeBodyText,
      school: schoolCtx,
      branch: branchCtx,
      isSample,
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

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Character Certificate
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {branchCtx.name} · Academic Year {yearName}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" icon={<Printer size={15} />} disabled={!canOutput} onClick={() => handlePrintOrPdf("PRINT")}>Print</Button>
          <Button variant="primary" icon={<Download size={15} />} disabled={!canOutput} onClick={() => handlePrintOrPdf("PDF")}>Download PDF</Button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 46%) minmax(340px, 54%)", gap: 16, alignItems: "start" }}>
        {/* LEFT PANEL */}
        <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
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
                <StatusBadge tone={selectedStudent.status === "Active" ? "success" : "neutral"}>{selectedStudent.status}</StatusBadge>
              </div>
            )}

            {existingCert && !issuedRecord && (
              <div style={{ padding: "9px 12px", borderRadius: 8, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E40AF", fontSize: 12.5, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle2 size={14} /> Previous Character Certificate <strong>{existingCert.certificateNo}</strong> exists.
                </span>
                <Button size="sm" variant="secondary" onClick={() => setIssuedRecord(existingCert)}>View Existing</Button>
              </div>
            )}
          </div>

          <CollapsibleSection title="A. Certificate Settings" open={openSec.settings} onToggle={() => setOpenSec((s) => ({ ...s, settings: !s.settings }))}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Academic Year</span>
              <Input value={form.academicYear} readOnly />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Certificate Template</span>
              <Select
                value={form.templateId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  const tpl = availableTemplates.find((t) => t.id === nextId);
                  setForm((f) => ({
                    ...f,
                    templateId: nextId,
                    ...(tpl?.content
                      ? {
                          contentTemplate: tpl.content
                            .replace(/\{\{student_name\}\}/g, "[Student Name]")
                            .replace(/\{\{admission_number\}\}/g, "[Admission Number]")
                            .replace(/\{\{school_name\}\}/g, "[School Name]")
                            .replace(/\{\{character\}\}/g, "[Character]")
                            .replace(/\{\{conduct\}\}/g, "[Conduct]")
                            .replace(/\{\{purpose\}\}/g, "[Purpose]")
                            .replace(/\{\{remarks\}\}/g, "[Additional Remarks]"),
                        }
                      : {}),
                  }));
                }}
              >
                {availableTemplates.length > 0 ? (
                  availableTemplates.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}{t.isDefault ? " (Default)" : ""}</option>
                  ))
                ) : (
                  <option value={defaultTemplateId}>Standard Character</option>
                )}
              </Select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Certificate No. (Auto)</span>
              <Input value={activeData.certificateNo} readOnly />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Issue Date</span>
              <Input type="date" value={form.issueDate} onChange={(e) => setForm((f) => ({ ...f, issueDate: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Authorised Signatory</span>
              <Input value={form.signatory} onChange={(e) => setForm((f) => ({ ...f, signatory: e.target.value }))} />
            </label>
          </CollapsibleSection>

          <CollapsibleSection title="B. Student Information" open={openSec.student} onToggle={() => setOpenSec((s) => ({ ...s, student: !s.student }))}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Student Full Name</span>
              <Input value={form.studentFullName} onChange={(e) => setForm((f) => ({ ...f, studentFullName: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Admission No.</span>
              <Input value={form.admissionNo} onChange={(e) => setForm((f) => ({ ...f, admissionNo: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>General Register No.</span>
              <Input value={form.grNumber} onChange={(e) => setForm((f) => ({ ...f, grNumber: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Class &amp; Section</span>
              <Input value={form.classSection} onChange={(e) => setForm((f) => ({ ...f, classSection: e.target.value }))} />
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
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Duration From *</span>
              <Input type="date" value={form.durationFrom} onChange={(e) => setForm((f) => ({ ...f, durationFrom: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Duration To *</span>
              <Input type="date" value={form.durationTo} onChange={(e) => setForm((f) => ({ ...f, durationTo: e.target.value }))} />
            </label>
          </CollapsibleSection>

          <CollapsibleSection title="C. Character and Conduct" open={openSec.character} onToggle={() => setOpenSec((s) => ({ ...s, character: !s.character }))}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Character *</span>
              <Select value={form.character} onChange={(e) => setForm((f) => ({ ...f, character: e.target.value }))}>
                <option value="">Select Character</option>
                {RATING_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </Select>
            </label>
            {form.character === "Other" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>Custom Character *</span>
                <Input value={form.characterCustom} onChange={(e) => setForm((f) => ({ ...f, characterCustom: e.target.value }))} />
              </label>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Conduct *</span>
              <Select value={form.conduct} onChange={(e) => setForm((f) => ({ ...f, conduct: e.target.value }))}>
                <option value="">Select Conduct</option>
                {RATING_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </Select>
            </label>
            {form.conduct === "Other" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>Custom Conduct *</span>
                <Input value={form.conductCustom} onChange={(e) => setForm((f) => ({ ...f, conductCustom: e.target.value }))} />
              </label>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Purpose *</span>
              <Select value={form.purpose} onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}>
                <option value="">Select Purpose</option>
                {PURPOSE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
              </Select>
            </label>
            {form.purpose === "Other" && (
              <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <span style={{ fontSize: 11.5, fontWeight: 600 }}>Custom Purpose *</span>
                <Input value={form.purposeCustom} onChange={(e) => setForm((f) => ({ ...f, purposeCustom: e.target.value }))} />
              </label>
            )}
            <label style={{ display: "flex", flexDirection: "column", gap: 3, gridColumn: "1 / -1" }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Additional Remarks (optional)</span>
              <Input value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3, gridColumn: "1 / -1" }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Certificate Content (editable)</span>
              <textarea
                rows={7}
                value={form.contentTemplate}
                onChange={(e) => setForm((f) => ({ ...f, contentTemplate: e.target.value }))}
                style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontFamily: "inherit", fontSize: 13, lineHeight: 1.5, resize: "vertical" }}
              />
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
                padding: `${32 * zoom}px ${28 * zoom}px`,
                fontFamily: "Georgia, 'Times New Roman', serif",
                color: "#1E293B",
                display: "flex",
                flexDirection: "column",
                flexShrink: 0,
              }}
            >
              {isSample && (
                <div style={{ position: "absolute", top: "44%", left: "50%", transform: "translate(-50%, -50%) rotate(-32deg)", fontSize: `${56 * zoom}px`, fontWeight: 800, color: "rgba(23, 54, 93, 0.08)", letterSpacing: "0.14em", pointerEvents: "none" }}>
                  SAMPLE
                </div>
              )}

              <div style={{ textAlign: "center", borderBottom: "1.5px solid #17365D", paddingBottom: 8 * zoom, marginBottom: 10 * zoom, position: "relative" }}>
                <img src={schoolCtx.logoUrl} alt="School Logo" style={{ width: 44 * zoom, height: 44 * zoom, objectFit: "contain", position: "absolute", left: 0, top: 0 }} />
                <div style={{ fontSize: `${18 * zoom}px`, fontWeight: 700, color: "#17365D" }}>{schoolCtx.name}</div>
                {branchCtx.address && <div style={{ fontSize: `${9 * zoom}px`, color: "#475569" }}>{branchCtx.address}</div>}
                <div style={{ fontSize: `${8.4 * zoom}px`, color: "#64748B", marginTop: 2 }}>
                  {[schoolCtx.code && `School Code: ${schoolCtx.code}`, schoolCtx.affiliation].filter(Boolean).join(" · ") || " "}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: `${9 * zoom}px`, fontWeight: 600, marginBottom: 14 * zoom }}>
                <span>Cert No.: {activeData.certificateNo}</span>
                <span>Date: {activeData.issueDate}</span>
              </div>

              <div style={{ textAlign: "center", background: "#17365D", color: "#FFFFFF", fontSize: `${12.5 * zoom}px`, fontWeight: 700, letterSpacing: "0.1em", padding: `${6 * zoom}px`, marginBottom: 16 * zoom }}>
                CHARACTER CERTIFICATE
              </div>

              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: `${8.8 * zoom}px`, marginBottom: 18 * zoom }}>
                <tbody>
                  <tr>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, background: "#F8FAFC", fontWeight: 600, width: "26%" }}>Student Name</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, width: "24%" }}>{activeData.studentFullName || "—"}</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, background: "#F8FAFC", fontWeight: 600, width: "26%" }}>Admission No.</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, width: "24%" }}>{activeData.admissionNo || "—"}</td>
                  </tr>
                  <tr>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, background: "#F8FAFC", fontWeight: 600 }}>Class &amp; Sec</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px` }}>{activeData.classSection || "—"}</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, background: "#F8FAFC", fontWeight: 600 }}>GR No.</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px` }}>{activeData.grNumber || "—"}</td>
                  </tr>
                  <tr>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, background: "#F8FAFC", fontWeight: 600 }}>Duration</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px` }}>{[activeData.durationFrom, activeData.durationTo].filter(Boolean).join(" to ") || "—"}</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px`, background: "#F8FAFC", fontWeight: 600 }}>Character / Conduct</td>
                    <td style={{ border: "0.6px solid #CBD5E1", padding: `${5 * zoom}px ${7 * zoom}px` }}>{[activeData.characterFinal, activeData.conductFinal].filter(Boolean).join(" / ") || "—"}</td>
                  </tr>
                </tbody>
              </table>

              <div style={{ fontSize: `${10.6 * zoom}px`, lineHeight: 1.85, textAlign: "justify", whiteSpace: "pre-line", color: "#0F172A" }}>
                {activeBodyText}
              </div>

              <div style={{ marginTop: "auto", paddingTop: `${56 * zoom}px`, display: "flex", justifyContent: "space-between", fontSize: `${9 * zoom}px`, fontWeight: 600, color: "#17365D", textAlign: "center" }}>
                <div style={{ width: "30%", borderTop: "1px solid #334155", paddingTop: 4 }}>{activeData.signatory || "Prepared By"}</div>
                <div style={{ width: "30%", borderTop: "1px solid #334155", paddingTop: 4 }}>School Stamp</div>
                <div style={{ width: "30%", borderTop: "1px solid #334155", paddingTop: 4 }}>Principal Signature</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <StickyActionBar
        left={
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
            {issuedRecord ? `Generated: ${issuedRecord.certificateNo}` : `Draft · ${form.certificateNo}`}
          </span>
        }
      >
        <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleReset}>Reset</Button>
        <Button
          variant="primary"
          icon={<Award size={15} />}
          onClick={() => {
            const err = validateBeforeGenerate();
            if (err) { setToast(err); return; }
            setConfirmOpen(true);
          }}
        >
          Generate Certificate
        </Button>
      </StickyActionBar>

      {confirmOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmOpen(false); }}>
          <div className="ps-modal" style={{ maxWidth: 440, width: "92vw", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>Confirm Character Certificate</h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setConfirmOpen(false)} />
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              Generate Character Certificate <strong>{form.certificateNo}</strong> for <strong>{selectedStudent?.name}</strong> ({selectedStudent?.admissionNo})?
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
