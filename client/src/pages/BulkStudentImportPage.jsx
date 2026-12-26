import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Download, FileSpreadsheet, History, Info, Upload, UsersRound } from "lucide-react";
import * as XLSX from "xlsx";
import { Button, StatusBadge } from "../components/ui/index.js";
import { getClassCapacityData } from "../data/classCapacityStore.js";
import { MOCK_SCHOOL } from "../data/mockDemoData.js";
import { addDemoApplication, getDemoApplications, getDemoStudentAccounts, registerDemoStudentAccount } from "../data/demoApplicationStore.js";
import { getAdmissionSettings } from "../data/admissionSettingsStore.js";

const HISTORY_KEY = "ps_bulk_student_import_history_v1";
const MANDATORY_FIELDS = ["Student First Name", "Student Last Name", "Date of Birth (YYYY-MM-DD)", "Gender", "Parent/Guardian Name", "Parent/Guardian Mobile"];
const OPTIONAL_FIELDS = ["Student Middle Name", "Student Mobile", "Student Email", "Relationship", "Parent/Guardian Email", "Home Address", "Previous School", "Section"];
const TEMPLATE_HEADERS = [...MANDATORY_FIELDS, ...OPTIONAL_FIELDS];

const cardStyle = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: 18, boxShadow: "var(--shadow-sm, 0 1px 3px rgba(15,23,42,.04))" };
const inputStyle = { width: "100%", height: 40, padding: "0 11px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", color: "var(--text-primary)" };

function SectionCard({ number, title, description, children, action }) {
  return <section style={cardStyle}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 11 }}>
        <span style={{ width: 29, height: 29, flex: "0 0 29px", display: "grid", placeItems: "center", borderRadius: 9, background: "var(--primary-soft)", color: "var(--primary)", fontSize: 12, fontWeight: 800 }}>{number}</span>
        <div><h2 style={{ margin: "1px 0 4px", color: "var(--heading)", fontSize: 16 }}>{title}</h2><p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 12, lineHeight: 1.5 }}>{description}</p></div>
      </div>
      {action}
    </div>
    {children}
  </section>;
}

function normalizeHeader(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

const FIELD_ALIASES = {
  firstName: ["studentfirstname", "firstname", "first name"],
  middleName: ["studentmiddlename", "middlename", "middle name"],
  lastName: ["studentlastname", "lastname", "last name"],
  dob: ["dateofbirthyyyymmdd", "dateofbirth", "dob", "birthdate"],
  gender: ["gender", "sex"],
  studentMobile: ["studentmobile", "studentmobilenumber", "studentphone"],
  studentEmail: ["studentemail", "email"],
  guardianName: ["parentguardianname", "guardianname", "parentname"],
  relationship: ["relationship", "guardianrelationship"],
  guardianMobile: ["parentguardianmobile", "parentguardianmobilenumber", "guardianmobile", "parentmobile"],
  guardianEmail: ["parentguardianemail", "guardianemail", "parentemail"],
  address: ["homeaddress", "address"],
  previousSchool: ["previousschool", "previousschoolname"],
  section: ["section", "sectionname"],
};

function readField(row, field) {
  const found = Object.entries(row).find(([header]) => FIELD_ALIASES[field].includes(normalizeHeader(header)));
  const value = found?.[1];
  if (value instanceof Date && !Number.isNaN(value.getTime())) return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  return String(value ?? "").trim();
}

function parseDate(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  let match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (match) {
    const [, year, month, day] = match;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    if (date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day)) return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return "";
  }
  match = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (match) {
    const [, day, month, year] = match;
    const date = new Date(Number(year), Number(month) - 1, Number(day));
    if (date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day)) return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return "";
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function studentIdentity(student) {
  return `${[student.firstName, student.middleName, student.lastName].filter(Boolean).join(" ").toLowerCase().replace(/\s+/g, " ")}|${student.dob}`;
}

function validateRows(rawRows, selectedClass, existingApplications) {
  const seen = new Set();
  const existing = new Set(existingApplications.map((application) => {
    const name = application.applicantName || [application.firstName, application.middleName, application.lastName].filter(Boolean).join(" ");
    return `${String(name).trim().toLowerCase().replace(/\s+/g, " ")}|${application.dob || ""}`;
  }));
  const validSections = (selectedClass?.sections || []).map((section) => String(section.sectionName || section.name || "").toLowerCase());

  return rawRows.map((raw, index) => {
    const student = {
      firstName: readField(raw, "firstName"),
      middleName: readField(raw, "middleName"),
      lastName: readField(raw, "lastName"),
      dob: parseDate(readField(raw, "dob")),
      gender: readField(raw, "gender"),
      studentMobile: readField(raw, "studentMobile").replace(/\D/g, ""),
      studentEmail: readField(raw, "studentEmail"),
      guardianName: readField(raw, "guardianName"),
      relationship: readField(raw, "relationship"),
      guardianMobile: readField(raw, "guardianMobile").replace(/\D/g, ""),
      guardianEmail: readField(raw, "guardianEmail"),
      address: readField(raw, "address"),
      previousSchool: readField(raw, "previousSchool"),
      section: readField(raw, "section"),
    };
    const errors = [];
    if (!student.firstName) errors.push("Student first name is required.");
    if (!student.lastName) errors.push("Student last name is required.");
    if (!student.dob) errors.push("Enter a valid date of birth.");
    if (!student.gender) errors.push("Gender is required.");
    if (!student.guardianName) errors.push("Parent/guardian name is required.");
    if (!/^\d{10}$/.test(student.guardianMobile)) errors.push("Parent/guardian mobile must be 10 digits.");
    if (student.studentMobile && !/^\d{10}$/.test(student.studentMobile)) errors.push("Student mobile must be 10 digits.");
    if (student.studentEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.studentEmail)) errors.push("Student email is invalid.");
    if (student.guardianEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.guardianEmail)) errors.push("Parent/guardian email is invalid.");
    if (student.section && validSections.length && !validSections.includes(student.section.toLowerCase())) errors.push(`Section “${student.section}” is not configured for this class.`);

    const identity = studentIdentity(student);
    let result = { rowNumber: index + 2, student, errors, state: "Valid" };
    if (errors.length) result = { ...result, state: "Invalid" };
    else if (seen.has(identity) || existing.has(identity)) result = { ...result, state: "Duplicate", errors: ["A student with the same name and date of birth already exists in this file or the ERP."] };
    seen.add(identity);
    return result;
  });
}

function readHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* Ignore local storage quota errors. */ }
}

function safeFilePart(value) {
  return String(value || "all").trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "").toLowerCase() || "all";
}

export default function BulkStudentImportPage({ years = [], activeYearId = "", activeBranchId = "" }) {
  const [yearId, setYearId] = useState(activeYearId);
  const [classId, setClassId] = useState("");
  const [fileName, setFileName] = useState("");
  const [records, setRecords] = useState([]);
  const [history, setHistory] = useState(readHistory);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [previewFilter, setPreviewFilter] = useState("All");
  const classData = useMemo(getClassCapacityData, []);

  useEffect(() => { if (activeYearId) setYearId(activeYearId); }, [activeYearId]);
  const selectedYear = years.find((year) => String(year.id) === String(yearId)) || years.find((year) => year.isActive) || years[0];
  const availableClasses = classData.filter((item) =>
    (!selectedYear || String(item.academicYearId || "") === String(selectedYear.id)) &&
    (!activeBranchId || String(item.branchId || "") === String(activeBranchId))
  );
  const selectedClass = availableClasses.find((item) => String(item.id) === String(classId));
  const validRows = records.filter((record) => record.state === "Valid");
  const invalidRows = records.filter((record) => record.state === "Invalid");
  const duplicateRows = records.filter((record) => record.state === "Duplicate");
  const shownRecords = previewFilter === "All" ? records : records.filter((record) => record.state === previewFilter);

  useEffect(() => { setClassId(""); setRecords([]); setFileName(""); setMessage(""); setError(""); }, [yearId, activeBranchId]);

  function downloadTemplate() {
    const template = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS]);
    template["!cols"] = TEMPLATE_HEADERS.map((header) => ({ wch: Math.max(18, header.length + 4) }));
    const instructions = XLSX.utils.aoa_to_sheet([
      ["Student Registration Import Template"],
      ["Complete the Student Import sheet. Do not rename its columns."],
      ["Mandatory fields", MANDATORY_FIELDS.join("; ")],
      ["Optional fields", OPTIONAL_FIELDS.join("; ")],
      ["Date format", "YYYY-MM-DD (for example, 2020-05-14)"],
      ["Mobile format", "10 digits; numbers only"],
      ["Supported upload format", ".xlsx"],
      ["Fee fields", "This template and import process contain no fee or payment fields."],
    ]);
    instructions["!cols"] = [{ wch: 25 }, { wch: 100 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, template, "Student Import");
    XLSX.utils.book_append_sheet(workbook, instructions, "Instructions");
    XLSX.writeFile(workbook, "powerstudent_student_import_template.xlsx");
  }

  async function handleFile(file) {
    setError(""); setMessage(""); setRecords([]); setFileName("");
    if (!selectedYear || !selectedClass) { setError("Select an academic year and class before uploading the file."); return; }
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) { setError("Upload an Excel workbook with the .xlsx format."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("The workbook must be 10 MB or smaller."); return; }
    setBusy(true);
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
      const worksheet = workbook.Sheets["Student Import"] || workbook.Sheets[workbook.SheetNames[0]];
      if (!worksheet) throw new Error("The workbook has no readable worksheet.");
      const rawRows = XLSX.utils.sheet_to_json(worksheet, { defval: "", raw: true });
      if (!rawRows.length) throw new Error("No student rows were found. Add records below the template header.");
      const requiredKeys = ["firstName", "lastName", "dob", "gender", "guardianName", "guardianMobile"];
      const hasRequiredHeaders = requiredKeys.every((field) => Object.keys(rawRows[0]).some((header) => FIELD_ALIASES[field].includes(normalizeHeader(header))));
      if (!hasRequiredHeaders) throw new Error("The workbook headers do not match the Student Import template. Download a fresh template and keep its header row unchanged.");
      setRecords(validateRows(rawRows, selectedClass, getDemoApplications()));
      setFileName(file.name);
    } catch (reason) {
      setError(reason.message || "Could not read this workbook.");
    } finally {
      setBusy(false);
    }
  }

  function createStudentApplication(student, index) {
    const year = selectedYear;
    const branchId = selectedClass.branchId || activeBranchId;
    const schoolClassSettings = getAdmissionSettings({ schoolId: MOCK_SCHOOL.id, branchId, academicYearId: year.id, className: selectedClass.className || selectedClass.name });
    const documents = (schoolClassSettings.documents || []).map((document) => ({
      id: document.id,
      name: document.name,
      required: Boolean(document.required),
      formats: document.formats || ["PDF", "JPG", "PNG"],
      fileName: "",
      dataUrl: "",
      status: "Not uploaded",
      verified: false,
    }));
    const currentApps = getDemoApplications();
    const nowYear = new Date().getFullYear();
    const sequence = String(currentApps.length + 1).padStart(3, "0");
    const appId = `bulk-${Date.now().toString(36)}-${index}`;
    const accountUsernames = new Set(getDemoStudentAccounts().map((account) => String(account.username).toLowerCase()));
    let usernameSequence = currentApps.length + 1;
    let username = `STU${nowYear}${String(usernameSequence).padStart(3, "0")}`;
    while (accountUsernames.has(username.toLowerCase())) {
      usernameSequence += 1;
      username = `STU${nowYear}${String(usernameSequence).padStart(3, "0")}`;
    }
    const password = `Pass@${Math.floor(1000 + Math.random() * 9000)}`;
    const fullName = [student.firstName, student.middleName, student.lastName].filter(Boolean).join(" ");
    const account = registerDemoStudentAccount({ username, password, applicationId: appId, fullName, schoolName: MOCK_SCHOOL.name });
    const date = new Date().toISOString().slice(0, 10);
    const application = {
      id: appId,
      applicationNo: `APP-${nowYear}-${sequence}`,
      applicantName: fullName,
      firstName: student.firstName,
      middleName: student.middleName,
      lastName: student.lastName,
      dob: student.dob,
      gender: student.gender,
      studentMobile: student.studentMobile,
      email: student.studentEmail || student.guardianEmail,
      className: selectedClass.className || selectedClass.name,
      sectionName: student.section,
      academicYearId: year.id,
      academicYear: year.name,
      branchId,
      source: "Bulk Admission Import",
      status: "REGISTERED",
      applicationDate: date,
      guardianName: student.guardianName,
      relationship: student.relationship || "Parent/Guardian",
      mobile: student.guardianMobile,
      address: student.address,
      parents: { father: { name: student.guardianName, relationship: student.relationship || "Parent/Guardian", mobile: student.guardianMobile, email: student.guardianEmail }, mother: {}, guardian: { name: student.guardianName, relationship: student.relationship || "Parent/Guardian", mobile: student.guardianMobile, email: student.guardianEmail } },
      correspondenceAddress: { line1: student.address, country: "India" },
      permanentAddress: { line1: student.address, country: "India" },
      noPreviousSchool: !student.previousSchool,
      previousEducation: { schoolName: student.previousSchool },
      documents,
      profileCompleted: false,
      documentsCompleted: documents.filter((document) => document.required).length === 0,
      submittedForVerification: true,
      studentAccountId: account.id,
      loginCredentials: { username, password },
      history: [{ date: new Date().toLocaleString("en-IN"), action: "Student Imported", by: "School Admin", note: `Imported from ${fileName}.` }],
    };
    addDemoApplication(application);
  }

  function importValidRows() {
    if (!validRows.length || !selectedYear || !selectedClass) return;
    setBusy(true); setError(""); setMessage("");
    try {
      validRows.forEach((record, index) => createStudentApplication(record.student, index));
      const entry = {
        id: `bulk-import-${Date.now()}`,
        fileName,
        academicYear: selectedYear.name,
        academicYearId: selectedYear.id,
        className: selectedClass.className || selectedClass.name,
        imported: validRows.length,
        invalid: invalidRows.length,
        duplicates: duplicateRows.length,
        date: new Date().toISOString(),
        rows: records.map((record) => ({ rowNumber: record.rowNumber, studentName: [record.student.firstName, record.student.middleName, record.student.lastName].filter(Boolean).join(" "), state: record.state, errors: record.errors })),
      };
      const nextHistory = [entry, ...history];
      setHistory(nextHistory); saveHistory(nextHistory);
      setMessage(`${validRows.length} student${validRows.length === 1 ? "" : "s"} imported. ${invalidRows.length + duplicateRows.length} row${invalidRows.length + duplicateRows.length === 1 ? " was" : "s were"} skipped.`);
    } catch (reason) {
      setError(reason.message || "Import could not be completed.");
    } finally { setBusy(false); }
  }

  function downloadImportReport(entry) {
    const rows = [
      ["Academic Year:", entry.academicYear], ["Class:", entry.className], ["Imported On:", new Date(entry.date).toLocaleString("en-IN")],
      ["Source File:", entry.fileName], ["Imported:", entry.imported], ["Invalid:", entry.invalid], ["Duplicates:", entry.duplicates], [],
      ["Excel Row", "Student Name", "Result", "Validation Details"],
      ...(entry.rows || []).map((row) => [row.rowNumber, row.studentName, row.state, (row.errors || []).join(" ")]),
    ];
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    sheet["!cols"] = [{ wch: 14 }, { wch: 30 }, { wch: 18 }, { wch: 90 }];
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Import Report");
    XLSX.writeFile(book, `student_import_report_${safeFilePart(entry.academicYear)}_${safeFilePart(entry.className)}_${entry.id}.xlsx`);
  }

  const stats = [
    { label: "Valid", value: validRows.length, color: "#167a52" },
    { label: "Invalid", value: invalidRows.length, color: "#b5473d" },
    { label: "Duplicates", value: duplicateRows.length, color: "#a46b17" },
  ];

  return <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 1440, margin: "0 auto" }}>
    <header className="page-heading" style={{ marginBottom: 0 }}><div><span style={{ color: "var(--primary)", fontSize: 11, fontWeight: 800, letterSpacing: ".08em", textTransform: "uppercase" }}>Admissions · Import</span><h1 style={{ marginTop: 6 }}>Bulk Admission / Student Import</h1><p>Prepare an Excel file, validate student records, preview them, and import valid registrations.</p></div></header>

    <SectionCard number="01" title="Download Student Import Template" description="Download the predefined workbook and complete the Student Import sheet. The workbook contains no fee or payment columns." action={<Button variant="secondary" onClick={downloadTemplate}><Download size={15} /> Download Excel Template</Button>}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
        <div style={{ border: "1px solid var(--border)", borderRadius: 9, padding: 12 }}><strong style={{ fontSize: 12, color: "var(--heading)" }}>Mandatory fields</strong><p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>{MANDATORY_FIELDS.join(" · ")}</p></div>
        <div style={{ border: "1px solid var(--border)", borderRadius: 9, padding: 12 }}><strong style={{ fontSize: 12, color: "var(--heading)" }}>Optional fields</strong><p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.6 }}>{OPTIONAL_FIELDS.join(" · ")}</p></div>
        <div style={{ display: "flex", alignItems: "center", gap: 9, border: "1px solid var(--border)", borderRadius: 9, padding: 12, color: "var(--text-secondary)", fontSize: 12 }}><Info size={17} style={{ color: "var(--primary)", flex: "0 0 auto" }} />Supported format: <strong style={{ color: "var(--heading)" }}>.xlsx</strong>. Keep the header names unchanged.</div>
      </div>
    </SectionCard>

    <SectionCard number="02" title="Choose Academic Year and Class" description="These selections will be applied to all student rows in the workbook.">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, maxWidth: 680 }}>
        <label><span style={{ display: "block", marginBottom: 6, fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>Academic Year <b style={{ color: "var(--danger)" }}>*</b></span><select style={inputStyle} value={selectedYear?.id || ""} onChange={(event) => setYearId(event.target.value)}>{years.map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</select></label>
        <label><span style={{ display: "block", marginBottom: 6, fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>Class <b style={{ color: "var(--danger)" }}>*</b></span><select style={inputStyle} value={classId} onChange={(event) => { setClassId(event.target.value); setRecords([]); setFileName(""); setMessage(""); setError(""); }}><option value="">Select class</option>{availableClasses.map((item) => <option key={item.id} value={item.id}>{item.className || item.name}</option>)}</select></label>
      </div>
      {selectedClass && <p style={{ margin: "10px 0 0", fontSize: 12, color: "var(--text-secondary)" }}>Available sections: {(selectedClass.sections || []).map((section) => section.sectionName || section.name).join(", ") || "None configured"}. Section in the workbook is optional.</p>}
    </SectionCard>

    <SectionCard number="03" title="Upload Completed Excel File" description="Choose an .xlsx workbook that uses the provided template." action={<label className="ps-btn ps-btn-primary" style={{ cursor: busy || !selectedClass ? "not-allowed" : "pointer", opacity: busy || !selectedClass ? .6 : 1 }}><Upload size={15} /> {busy ? "Processing…" : "Choose Excel File"}<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={busy || !selectedClass} hidden onChange={(event) => { handleFile(event.target.files?.[0]); event.target.value = ""; }} /></label>}>
      <div style={{ border: "1px dashed var(--border-strong, var(--border))", borderRadius: 10, padding: "16px 18px", background: "var(--surface-secondary, #f8fafc)" }}><div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-secondary)", fontSize: 13 }}><FileSpreadsheet size={19} style={{ color: "var(--primary)" }} />{fileName ? <><strong style={{ color: "var(--heading)" }}>{fileName}</strong><span>· {records.length} records checked</span></> : "Select academic year and class, then upload the completed template."}</div></div>
    </SectionCard>

    {(records.length > 0 || error || message) && <SectionCard number="04" title="Validation Summary" description="Each spreadsheet row is checked for required fields, valid values, class sections, and duplicates.">
      {error && <div role="alert" style={{ display: "flex", alignItems: "flex-start", gap: 8, border: "1px solid #f3c7c3", background: "#fff4f2", color: "#963d35", padding: 12, borderRadius: 8, marginBottom: 12 }}><AlertCircle size={17} />{error}</div>}
      {message && <div role="status" style={{ display: "flex", alignItems: "flex-start", gap: 8, border: "1px solid #bce1c9", background: "#effaf2", color: "#206641", padding: 12, borderRadius: 8, marginBottom: 12 }}><CheckCircle2 size={17} />{message}</div>}
      {records.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>{stats.map((item) => <div key={item.label} style={{ border: "1px solid var(--border)", borderRadius: 9, padding: 13 }}><span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{item.label} records</span><strong style={{ display: "block", marginTop: 5, fontSize: 23, color: item.color }}>{item.value}</strong></div>)}</div>}
    </SectionCard>}

    <SectionCard number="05" title="Preview and Import Students" description="Review each row before importing. Invalid and duplicate records will be skipped; only valid rows are imported." action={<Button onClick={importValidRows} disabled={!validRows.length || busy}><Check size={15} /> Import {validRows.length} Valid Student{validRows.length === 1 ? "" : "s"}</Button>}>
      {records.length > 0 ? <>
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 12 }}>{["All", "Valid", "Invalid", "Duplicate"].map((filter) => <button key={filter} type="button" onClick={() => setPreviewFilter(filter)} style={{ border: `1px solid ${previewFilter === filter ? "var(--primary)" : "var(--border)"}`, background: previewFilter === filter ? "var(--primary-soft)" : "var(--surface)", color: previewFilter === filter ? "var(--primary)" : "var(--text-secondary)", borderRadius: 7, padding: "7px 11px", fontSize: 12, fontWeight: 650 }}>{filter} ({filter === "All" ? records.length : records.filter((record) => record.state === filter).length})</button>)}</div>
        <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 9 }}><table style={{ width: "100%", minWidth: 900, borderCollapse: "collapse", fontSize: 12 }}><thead><tr style={{ background: "var(--surface-secondary, #f8fafc)" }}>{["Excel Row", "Student", "Date of Birth", "Gender", "Guardian", "Guardian Mobile", "Section", "Result", "Validation details"].map((label) => <th key={label} style={{ padding: "10px 9px", borderBottom: "1px solid var(--border)", textAlign: "left", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>{label}</th>)}</tr></thead><tbody>{shownRecords.map((record) => <tr key={record.rowNumber}><td style={{ padding: 9, borderBottom: "1px solid var(--border)" }}>{record.rowNumber}</td><td style={{ padding: 9, borderBottom: "1px solid var(--border)", fontWeight: 650, color: "var(--heading)" }}>{[record.student.firstName, record.student.middleName, record.student.lastName].filter(Boolean).join(" ") || "—"}</td><td style={{ padding: 9, borderBottom: "1px solid var(--border)" }}>{record.student.dob || "—"}</td><td style={{ padding: 9, borderBottom: "1px solid var(--border)" }}>{record.student.gender || "—"}</td><td style={{ padding: 9, borderBottom: "1px solid var(--border)" }}>{record.student.guardianName || "—"}</td><td style={{ padding: 9, borderBottom: "1px solid var(--border)" }}>{record.student.guardianMobile || "—"}</td><td style={{ padding: 9, borderBottom: "1px solid var(--border)" }}>{record.student.section || "—"}</td><td style={{ padding: 9, borderBottom: "1px solid var(--border)" }}><span style={{ display: "inline-block", padding: "4px 8px", borderRadius: 20, background: record.state === "Valid" ? "#e9f7ee" : record.state === "Invalid" ? "#fff0ed" : "#fff6e5", color: record.state === "Valid" ? "#216b43" : record.state === "Invalid" ? "#a34438" : "#8a6215", fontWeight: 700 }}>{record.state}</span></td><td style={{ padding: 9, borderBottom: "1px solid var(--border)", color: record.errors.length ? "var(--danger)" : "var(--text-secondary)" }}>{record.errors.join(" ") || "Ready to import"}</td></tr>)}</tbody></table></div>
      </> : <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px dashed var(--border)", borderRadius: 9, padding: 18, color: "var(--text-secondary)", fontSize: 12 }}><UsersRound size={18} style={{ color: "var(--primary)" }} />Upload a workbook to validate and preview student rows here.</div>}
    </SectionCard>

    <SectionCard number="06" title="Previous Import History" description="Review past bulk imports and download a row-level validation report.">
      {history.length ? <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 9 }}><table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontSize: 12 }}><thead><tr style={{ background: "var(--surface-secondary, #f8fafc)" }}>{["Imported On", "Workbook", "Academic Year", "Class", "Imported", "Invalid", "Duplicates", "Report"].map((label) => <th key={label} style={{ padding: 10, textAlign: "left", borderBottom: "1px solid var(--border)", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>{label}</th>)}</tr></thead><tbody>{history.map((entry) => <tr key={entry.id}><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}>{new Date(entry.date).toLocaleString("en-IN")}</td><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}>{entry.fileName}</td><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}>{entry.academicYear}</td><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}>{entry.className}</td><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}><StatusBadge tone="success">{entry.imported}</StatusBadge></td><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}>{entry.invalid}</td><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}>{entry.duplicates}</td><td style={{ padding: 10, borderBottom: "1px solid var(--border)" }}><Button size="sm" variant="secondary" onClick={() => downloadImportReport(entry)}><Download size={13} /> Download</Button></td></tr>)}</tbody></table></div> : <div style={{ display: "flex", alignItems: "center", gap: 10, border: "1px dashed var(--border)", borderRadius: 9, padding: 18, color: "var(--text-secondary)", fontSize: 12 }}><History size={18} style={{ color: "var(--primary)" }} />No imports have been run yet.</div>}
    </SectionCard>
  </div>;
}
