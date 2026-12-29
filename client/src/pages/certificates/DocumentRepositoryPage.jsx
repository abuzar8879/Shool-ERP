import React, { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Maximize2,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Upload,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import { getEnrolledStudents, subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import {
  getCertificates,
  subscribeCertificateStore,
} from "../../data/certificateStore.js";
import {
  getDynamicDocumentTypes,
  getStudentDocCounts,
  getStudentDocuments,
  rejectStudentDocument,
  resolveDocumentFileUrl,
  subscribeDocumentStore,
  uploadStudentDocument,
  verifyStudentDocument,
} from "../../data/studentDocumentStore.js";
import { CERTIFICATE_TYPE_LABELS } from "../../data/certificateTemplateStore.js";

function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (!b) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function statusBadgeStyle(status) {
  if (status === "Verified") return { bg: "#dcfce7", color: "#166534", border: "#bbf7d0" };
  if (status === "Rejected") return { bg: "#fee2e2", color: "#991b1b", border: "#fecaca" };
  if (status === "Not Uploaded") return { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" };
  return { bg: "#fef3c7", color: "#92400e", border: "#fde68a" };
}

function sanitizeSheetCell(v) {
  const s = String(v ?? "");
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

function openCertificatePrint(record) {
  const snap = record?.snapshot || {};
  const win = window.open("", "_blank", "width=900,height=1050");
  if (!win) return false;
  const body = String(snap.renderedBody || snap.bodyText || "").replace(/\n/g, "<br/>");
  win.document.open();
  win.document.write(`<!doctype html><html><head><meta charset="utf-8" /><title>${record.certificateNo}</title>
  <style>@page{size:A4 portrait;margin:14mm;}body{font-family:Georgia,serif;color:#1e293b;margin:0;}.sheet{border:3px double #17365d;padding:16mm;min-height:265mm;}</style>
  </head><body><div class="sheet">
  <h2 style="text-align:center;color:#17365d;margin:0 0 6px;">${snap.schoolName || "PowerStudent School"}</h2>
  <p style="text-align:center;margin:0 0 18px;color:#475569;font-size:10pt;">${snap.branchName || ""} ${snap.schoolAddress || ""}</p>
  <div style="display:flex;justify-content:space-between;font-size:10pt;font-weight:600;margin-bottom:20px;"><span>No.: ${record.certificateNo}</span><span>Date: ${record.issueDate}</span></div>
  <h3 style="text-align:center;letter-spacing:.1em;color:#17365d;border-top:1.5px solid #17365d;border-bottom:1.5px solid #17365d;padding:8px;margin:0 0 24px;">${CERTIFICATE_TYPE_LABELS[record.certificateType] || record.certificateType}</h3>
  <p style="font-size:12pt;line-height:1.85;text-align:justify;">${body || `Issued to ${record.studentName || snap.studentName || ""} (${record.admissionNo}).`}</p>
  </div></body></html>`);
  win.document.close();
  win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 200);
  return true;
}

export default function DocumentRepositoryPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const [stuTick, setStuTick] = useState(0);
  const [docTick, setDocTick] = useState(0);
  const [certTick, setCertTick] = useState(0);

  const [activeTab, setActiveTab] = useState("documents"); // documents | certificates
  const [hasSearched, setHasSearched] = useState(false);

  // Filters - Student Documents
  const [yearFilter, setYearFilter] = useState(activeYear?.id || "ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [docTypeFilter, setDocTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Filters - Generated Certificates
  const [certYearFilter, setCertYearFilter] = useState(activeYear?.id || "ALL");
  const [certTypeFilter, setCertTypeFilter] = useState("ALL");
  const [certSearch, setCertSearch] = useState("");
  const [certFromDate, setCertFromDate] = useState("");
  const [certToDate, setCertToDate] = useState("");

  // Drawers & Modals
  const [detailStudent, setDetailStudent] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [uploadForm, setUploadForm] = useState({
    studentId: "",
    documentType: "",
    customName: "",
    file: null,
  });
  const [uploadError, setUploadError] = useState("");
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState("");

  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewZoom, setPreviewZoom] = useState(1);

  const [verifyTarget, setVerifyTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");

  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => subscribeStudentStore(() => setStuTick((v) => v + 1)), []);
  useEffect(() => subscribeDocumentStore(() => setDocTick((v) => v + 1)), []);
  useEffect(() => subscribeCertificateStore(() => setCertTick((v) => v + 1)), []);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const sectionOptions = useMemo(() => {
    if (classFilter === "ALL") return [];
    const cls = classList.find((c) => c.name === classFilter);
    return (cls?.sections || []).map((s) => s.name);
  }, [classList, classFilter]);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: yearFilter !== "ALL" ? yearFilter : activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, yearFilter, activeYear?.id]
  );

  const dynamicDocTypes = useMemo(() => getDynamicDocumentTypes(scope), [scope]);

  const yearOptions = useMemo(() => {
    if (Array.isArray(academicYears) && academicYears.length > 0) return academicYears;
    return activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }];
  }, [academicYears, activeYear]);

  const branchStudents = useMemo(() => {
    const all = getEnrolledStudents() || [];
    return all.filter((s) => !activeBranch?.id || !s.branchId || s.branchId === activeBranch.id);
  }, [stuTick, activeBranch?.id]);

  // Global summary card counts across branch students
  const summaryCounts = useMemo(() => {
    let total = 0;
    let verified = 0;
    let pending = 0;
    let rejected = 0;
    branchStudents.forEach((stu) => {
      const c = getStudentDocCounts(stu, scope);
      total += c.total;
      verified += c.verified;
      pending += c.pending;
      rejected += c.rejected;
    });
    return { total, verified, pending, rejected };
  }, [branchStudents, scope, docTick]);

  const filteredStudents = useMemo(() => {
    if (!hasSearched) return [];
    const q = searchQuery.trim().toLowerCase();
    return branchStudents
      .filter((s) => {
        if (yearFilter !== "ALL" && s.academicYearId && s.academicYearId !== yearFilter) return false;
        if (classFilter !== "ALL" && s.className !== classFilter) return false;
        if (sectionFilter !== "ALL" && s.section !== sectionFilter) return false;
        if (q && !String(s.name || "").toLowerCase().includes(q) && !String(s.admissionNo || "").toLowerCase().includes(q)) return false;

        const docs = getStudentDocuments(s, scope);
        if (docTypeFilter !== "ALL" && !docs.some((d) => d.documentName.toLowerCase() === docTypeFilter.toLowerCase())) return false;
        if (statusFilter !== "ALL" && !docs.some((d) => d.verificationStatus === statusFilter)) return false;
        return true;
      })
      .map((s) => ({ student: s, counts: getStudentDocCounts(s, scope) }));
  }, [hasSearched, branchStudents, yearFilter, classFilter, sectionFilter, searchQuery, docTypeFilter, statusFilter, scope, docTick]);

  const pagedStudents = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, page]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));

  const detailDocs = useMemo(() => {
    if (!detailStudent) return [];
    return getStudentDocuments(detailStudent, scope);
  }, [detailStudent, scope, docTick]);

  // Generated Certificates list
  const filteredCertificates = useMemo(() => {
    const all = getCertificates({
      branchId: activeBranch?.id || "",
      academicYearId: certYearFilter !== "ALL" ? certYearFilter : "",
    });
    const q = certSearch.trim().toLowerCase();
    return all.filter((r) => {
      if (certTypeFilter !== "ALL" && r.certificateType !== certTypeFilter) return false;
      if (certFromDate && r.issueDate < certFromDate) return false;
      if (certToDate && r.issueDate > certToDate) return false;
      if (q) {
        const hay = `${r.certificateNo} ${r.studentName || r.snapshot?.studentName || ""} ${r.admissionNo || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [certTick, activeBranch?.id, certYearFilter, certTypeFilter, certSearch, certFromDate, certToDate]);

  const handleCardClick = (nextStatus) => {
    setActiveTab("documents");
    setStatusFilter(nextStatus);
    setHasSearched(true);
    setPage(1);
  };

  const handleOpenUpload = (stu = null, replaceDoc = null) => {
    setReplaceTarget(replaceDoc);
    setUploadForm({
      studentId: stu ? String(stu.id) : detailStudent ? String(detailStudent.id) : "",
      documentType: replaceDoc ? replaceDoc.documentName : dynamicDocTypes[0]?.name || "",
      customName: "",
      file: null,
    });
    setUploadPreviewUrl("");
    setUploadError("");
    setUploadOpen(true);
  };

  const handlePickFile = (file) => {
    if (!file) return;
    setUploadForm((f) => ({ ...f, file }));
    setUploadError("");
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setUploadPreviewUrl(url);
    } else {
      setUploadPreviewUrl("");
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadError("");
    const stu = branchStudents.find((s) => String(s.id) === String(uploadForm.studentId));
    if (!stu) {
      setUploadError("Please select a student.");
      return;
    }
    const finalDocName =
      uploadForm.documentType === "Other Documents"
        ? uploadForm.customName.trim()
        : uploadForm.documentType;
    if (!finalDocName) {
      setUploadError("Please select or enter a document type.");
      return;
    }
    if (!uploadForm.file) {
      setUploadError("Please select a file to upload.");
      return;
    }
    setUploadBusy(true);
    try {
      await uploadStudentDocument({
        student: stu,
        scope,
        documentType: uploadForm.documentType,
        documentName: finalDocName,
        file: uploadForm.file,
        source: "School Admin",
        uploadedBy: user?.name || user?.username || "School Admin",
        replaceDocId: replaceTarget?.id || "",
      });
      setUploadOpen(false);
      setHasSearched(true);
      setToast({
        type: "success",
        message: `${replaceTarget ? "Replaced" : "Uploaded"} "${finalDocName}" for ${stu.name}. Status: Pending Verification.`,
      });
    } catch (err) {
      setUploadError(err.message || "Upload failed.");
    } finally {
      setUploadBusy(false);
    }
  };

  const handleOpenPreview = async (doc) => {
    setPreviewDoc(doc);
    setPreviewZoom(1);
    setPreviewUrl("");
    const url = await resolveDocumentFileUrl(doc);
    setPreviewUrl(url);
  };

  const handleDownloadDoc = async (doc) => {
    const url = await resolveDocumentFileUrl(doc);
    if (!url) {
      setToast({ type: "error", message: "Document file is unavailable. Please re-upload." });
      return;
    }
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName || `${doc.documentName}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleConfirmVerify = () => {
    if (!verifyTarget) return;
    verifyStudentDocument(verifyTarget, user?.name || user?.username || "School Admin");
    setToast({ type: "success", message: `"${verifyTarget.documentName}" marked as Verified.` });
    setVerifyTarget(null);
  };

  const handleConfirmReject = (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setRejectError("");
    try {
      rejectStudentDocument(rejectTarget, user?.name || user?.username || "School Admin", rejectReason);
      setToast({ type: "success", message: `"${rejectTarget.documentName}" marked as Rejected.` });
      setRejectTarget(null);
      setRejectReason("");
    } catch (err) {
      setRejectError(err.message);
    }
  };

  const handleExportExcel = () => {
    const yearLabel = (activeYear?.name || "2026-2027").replace(/[^0-9-]/g, "");
    if (activeTab === "documents") {
      if (!filteredStudents.length) return;
      const rows = filteredStudents.map(({ student, counts }) => ({
        "Admission No.": sanitizeSheetCell(student.admissionNo),
        "Student Name": sanitizeSheetCell(student.name),
        Class: sanitizeSheetCell(student.className),
        Section: sanitizeSheetCell(student.section || "—"),
        "Total Documents": counts.total,
        Verified: counts.verified,
        Pending: counts.pending,
        Rejected: counts.rejected,
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Student Documents");
      XLSX.writeFile(wb, `Student_Documents_${yearLabel}.xlsx`);
    } else {
      if (!filteredCertificates.length) return;
      const rows = filteredCertificates.map((r) => ({
        "Certificate No.": sanitizeSheetCell(r.certificateNo),
        "Student Name": sanitizeSheetCell(r.studentName || r.snapshot?.studentName || ""),
        "Admission No.": sanitizeSheetCell(r.admissionNo),
        "Class & Section": sanitizeSheetCell(r.classSection || r.snapshot?.classSection || ""),
        "Certificate Type": sanitizeSheetCell(CERTIFICATE_TYPE_LABELS[r.certificateType] || r.certificateType),
        "Issue Date": sanitizeSheetCell(r.issueDate),
        Status: sanitizeSheetCell(r.status || "Issued"),
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Generated Certificates");
      XLSX.writeFile(wb, `Generated_Certificates_${yearLabel}.xlsx`);
    }
    setToast({ type: "success", message: "Excel report exported successfully." });
  };

  const exportDisabled =
    activeTab === "documents" ? filteredStudents.length === 0 : filteredCertificates.length === 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Document Repository
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            Centralized view of student admission documents, verification statuses, and issued certificates.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={exportDisabled} onClick={handleExportExcel}>
            <FileSpreadsheet size={15} /> Export Excel
          </Button>
          <Button variant="primary" onClick={() => handleOpenUpload(null, null)}>
            <Upload size={15} /> + Upload Document
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Documents", value: summaryCounts.total, status: "ALL", color: "#17365d", bg: "#eff6ff", Icon: FolderOpen },
          { label: "Verified Documents", value: summaryCounts.verified, status: "Verified", color: "#166534", bg: "#f0fdf4", Icon: ShieldCheck },
          { label: "Pending Verification", value: summaryCounts.pending, status: "Pending Verification", color: "#92400e", bg: "#fffbeb", Icon: Clock },
          { label: "Rejected Documents", value: summaryCounts.rejected, status: "Rejected", color: "#991b1b", bg: "#fef2f2", Icon: XCircle },
        ].map(({ label, value, status, color, bg, Icon }) => {
          const active = activeTab === "documents" && hasSearched && statusFilter === status;
          return (
            <button
              key={label}
              type="button"
              onClick={() => handleCardClick(status)}
              style={{
                background: "#fff",
                border: active ? `2px solid ${color}` : "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "14px 16px",
                textAlign: "left",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
              }}
            >
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "#64748b" }}>{label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, color, marginTop: 4 }}>{value}</div>
              </div>
              <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={20} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Internal Tabs */}
      <div style={{ display: "flex", gap: 6, borderBottom: "1px solid #e2e8f0" }}>
        {[
          ["documents", "Student Documents"],
          ["certificates", `Generated Certificates (${filteredCertificates.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            style={{
              padding: "10px 16px",
              border: "none",
              borderBottom: activeTab === id ? "2.5px solid #2879c7" : "2.5px solid transparent",
              background: "transparent",
              color: activeTab === id ? "#17365d" : "#64748b",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1 — STUDENT DOCUMENTS */}
      {activeTab === "documents" && (
        <>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10, alignItems: "end" }}>
              <div>
                <label className="dr-label">Academic Year</label>
                <Select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
                  <option value="ALL">All Academic Years</option>
                  {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                </Select>
              </div>
              <div>
                <label className="dr-label">Class</label>
                <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter("ALL"); }}>
                  <option value="ALL">All Classes</option>
                  {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </Select>
              </div>
              <div>
                <label className="dr-label">Section</label>
                <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} disabled={classFilter === "ALL"}>
                  <option value="ALL">All Sections</option>
                  {sectionOptions.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
                </Select>
              </div>
              <div>
                <label className="dr-label">Document Type</label>
                <Select value={docTypeFilter} onChange={(e) => setDocTypeFilter(e.target.value)}>
                  <option value="ALL">All Types</option>
                  {dynamicDocTypes.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
                </Select>
              </div>
              <div>
                <label className="dr-label">Verification Status</label>
                <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="ALL">All Statuses</option>
                  <option value="Verified">Verified</option>
                  <option value="Pending Verification">Pending Verification</option>
                  <option value="Rejected">Rejected</option>
                </Select>
              </div>
              <div>
                <label className="dr-label">Student Name / Adm No.</label>
                <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search..." />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setYearFilter(activeYear?.id || "ALL");
                  setClassFilter("ALL");
                  setSectionFilter("ALL");
                  setDocTypeFilter("ALL");
                  setStatusFilter("ALL");
                  setSearchQuery("");
                  setHasSearched(false);
                  setPage(1);
                }}
              >
                <RotateCcw size={14} /> Reset Filters
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setHasSearched(true);
                  setPage(1);
                }}
              >
                <Search size={14} /> View Documents
              </Button>
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            {!hasSearched ? (
              <div style={{ padding: 48, textAlign: "center", color: "#64748b" }}>
                <FolderOpen size={36} style={{ opacity: 0.35, marginBottom: 8 }} />
                <div style={{ fontWeight: 600, color: "#334155" }}>Select filters and click &ldquo;View Documents&rdquo; to load student records.</div>
              </div>
            ) : filteredStudents.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>No matching students found.</div>
            ) : (
              <>
                <div style={{ overflowX: "auto" }}>
                  <table className="dr-table">
                    <thead>
                      <tr>
                        <th>Student Name</th>
                        <th>Admission No.</th>
                        <th>Class &amp; Section</th>
                        <th style={{ textAlign: "center" }}>Total</th>
                        <th style={{ textAlign: "center" }}>Verified</th>
                        <th style={{ textAlign: "center" }}>Pending</th>
                        <th style={{ textAlign: "center" }}>Rejected</th>
                        <th style={{ textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedStudents.map(({ student, counts }) => (
                        <tr key={student.id}>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div style={{ width: 32, height: 32, borderRadius: "50%", background: student.avatarBg || "#dbeafe", color: student.avatarColor || "#1d4ed8", fontWeight: 700, fontSize: 11.5, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                                {student.photoUrl ? <img src={student.photoUrl} alt={student.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : student.initials}
                              </div>
                              <strong style={{ color: "#17365d" }}>{student.name}</strong>
                            </div>
                          </td>
                          <td>{student.admissionNo}</td>
                          <td>{student.className}{student.section ? ` - ${student.section}` : ""}</td>
                          <td style={{ textAlign: "center", fontWeight: 600 }}>{counts.total}</td>
                          <td style={{ textAlign: "center", color: "#166534", fontWeight: 600 }}>{counts.verified}</td>
                          <td style={{ textAlign: "center", color: "#92400e", fontWeight: 600 }}>{counts.pending}</td>
                          <td style={{ textAlign: "center", color: "#991b1b", fontWeight: 600 }}>{counts.rejected}</td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <Button variant="secondary" style={{ padding: "5px 9px", fontSize: 12, marginRight: 6 }} onClick={() => setDetailStudent(student)}>
                              <Eye size={13} /> View Documents
                            </Button>
                            <Button variant="primary" style={{ padding: "5px 9px", fontSize: 12 }} onClick={() => handleOpenUpload(student, null)}>
                              <Upload size={13} /> Upload
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid #e2e8f0", fontSize: 12.5, color: "#64748b" }}>
                  <span>Showing {filteredStudents.length} matching student(s)</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: "4px 10px", fontSize: 12 }}>Prev</Button>
                    <span>Page {page} of {totalPages}</span>
                    <Button variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: "4px 10px", fontSize: 12 }}>Next</Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {/* TAB 2 — GENERATED CERTIFICATES */}
      {activeTab === "certificates" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
            <div>
              <label className="dr-label">Academic Year</label>
              <Select value={certYearFilter} onChange={(e) => setCertYearFilter(e.target.value)}>
                <option value="ALL">All Years</option>
                {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="dr-label">Certificate Type</label>
              <Select value={certTypeFilter} onChange={(e) => setCertTypeFilter(e.target.value)}>
                <option value="ALL">All Types</option>
                <option value="BONAFIDE">Bonafide Certificate</option>
                <option value="LEAVING">Leaving Certificate</option>
                <option value="TRANSFER">Transfer Certificate</option>
                <option value="CHARACTER">Character Certificate</option>
              </Select>
            </div>
            <div>
              <label className="dr-label">From Date</label>
              <Input type="date" value={certFromDate} onChange={(e) => setCertFromDate(e.target.value)} />
            </div>
            <div>
              <label className="dr-label">To Date</label>
              <Input type="date" value={certToDate} onChange={(e) => setCertToDate(e.target.value)} />
            </div>
            <div>
              <label className="dr-label">Search Name / Adm / No.</label>
              <Input value={certSearch} onChange={(e) => setCertSearch(e.target.value)} placeholder="Search certificates..." />
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
            {filteredCertificates.length === 0 ? (
              <div style={{ padding: 44, textAlign: "center", color: "#64748b" }}>No generated certificates found for the selected filters.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="dr-table">
                  <thead>
                    <tr>
                      <th>Certificate No.</th>
                      <th>Student Name</th>
                      <th>Admission No.</th>
                      <th>Class &amp; Section</th>
                      <th>Certificate Type</th>
                      <th>Issue Date</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCertificates.map((r) => (
                      <tr key={r.id}>
                        <td><strong style={{ color: "#17365d" }}>{r.certificateNo}</strong></td>
                        <td>{r.studentName || r.snapshot?.studentName || "—"}</td>
                        <td>{r.admissionNo || "—"}</td>
                        <td>{r.classSection || r.snapshot?.classSection || "—"}</td>
                        <td>{CERTIFICATE_TYPE_LABELS[r.certificateType] || r.certificateType}</td>
                        <td>{r.issueDate}</td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <Button variant="secondary" style={{ padding: "4px 9px", fontSize: 12, marginRight: 6 }} onClick={() => openCertificatePrint(r)}>
                            <Printer size={13} /> Print
                          </Button>
                          <Button variant="primary" style={{ padding: "4px 9px", fontSize: 12 }} onClick={() => openCertificatePrint(r)}>
                            <Download size={13} /> PDF
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* INDIVIDUAL STUDENT DOCUMENTS MODAL */}
      {detailStudent && (
        <div className="dr-modal-backdrop" onClick={() => setDetailStudent(null)}>
          <div className="dr-modal" style={{ maxWidth: 920, width: "95vw", maxHeight: "88vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
            <div className="dr-modal-head">
              <div>
                <h3 style={{ margin: 0 }}>{detailStudent.name} · Documents</h3>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  Adm No.: {detailStudent.admissionNo} · {detailStudent.className}{detailStudent.section ? ` - ${detailStudent.section}` : ""} · Roll {detailStudent.rollNo || "—"}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Button variant="primary" style={{ padding: "6px 10px", fontSize: 12 }} onClick={() => handleOpenUpload(detailStudent, null)}>
                  <Upload size={13} /> Upload Document
                </Button>
                <button type="button" onClick={() => setDetailStudent(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
              </div>
            </div>
            <div style={{ overflow: "auto", padding: 16 }}>
              {detailDocs.length === 0 ? (
                <div style={{ padding: 36, textAlign: "center", color: "#64748b" }}>
                  No documents uploaded yet for {detailStudent.name}. Click &ldquo;Upload Document&rdquo; to add one.
                </div>
              ) : (
                <table className="dr-table">
                  <thead>
                    <tr>
                      <th>Document Name</th>
                      <th>File Name</th>
                      <th>Source</th>
                      <th>Type</th>
                      <th>Uploaded</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailDocs.map((doc) => {
                      const st = statusBadgeStyle(doc.verificationStatus);
                      return (
                        <tr key={doc.id}>
                          <td>
                            <strong>{doc.documentName}</strong>
                            {doc.rejectionReason && (
                              <div style={{ fontSize: 11, color: "#b91c1c", marginTop: 2 }}>Reason: {doc.rejectionReason}</div>
                            )}
                          </td>
                          <td style={{ fontSize: 12 }}>{doc.fileName || "—"}</td>
                          <td style={{ fontSize: 12 }}>{doc.source}</td>
                          <td style={{ fontSize: 12 }}>{doc.fileType || "—"}</td>
                          <td style={{ fontSize: 12 }}>{doc.uploadDate || "—"}</td>
                          <td>
                            <span style={{ padding: "3px 8px", borderRadius: 999, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                              {doc.verificationStatus}
                            </span>
                          </td>
                          <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                            <button type="button" className="dr-act-btn" title="Preview" onClick={() => handleOpenPreview(doc)}><Eye size={13} /></button>
                            <button type="button" className="dr-act-btn" title="Download" onClick={() => handleDownloadDoc(doc)}><Download size={13} /></button>
                            <button type="button" className="dr-act-btn" title="Replace" onClick={() => handleOpenUpload(detailStudent, doc)}><RefreshCw size={13} /></button>
                            {doc.verificationStatus !== "Verified" && (
                              <button type="button" className="dr-act-btn" style={{ color: "#166534" }} title="Verify" onClick={() => setVerifyTarget(doc)}><CheckCircle2 size={13} /></button>
                            )}
                            {doc.verificationStatus !== "Rejected" && (
                              <button type="button" className="dr-act-btn" style={{ color: "#b91c1c" }} title="Reject" onClick={() => { setRejectTarget(doc); setRejectReason(""); setRejectError(""); }}><XCircle size={13} /></button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* UPLOAD / REPLACE MODAL */}
      {uploadOpen && (
        <div className="dr-modal-backdrop">
          <div className="dr-modal" style={{ maxWidth: 480 }}>
            <div className="dr-modal-head">
              <h3>{replaceTarget ? `Replace · ${replaceTarget.documentName}` : "Upload Document"}</h3>
              <button type="button" onClick={() => setUploadOpen(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleUploadSubmit} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="dr-label">Student *</label>
                <Select
                  value={uploadForm.studentId}
                  disabled={Boolean(replaceTarget)}
                  onChange={(e) => setUploadForm((f) => ({ ...f, studentId: e.target.value }))}
                >
                  <option value="">Select student</option>
                  {branchStudents.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.admissionNo} · {s.className})</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="dr-label">Document Type *</label>
                <Select
                  value={uploadForm.documentType}
                  disabled={Boolean(replaceTarget)}
                  onChange={(e) => setUploadForm((f) => ({ ...f, documentType: e.target.value }))}
                >
                  {dynamicDocTypes.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
                </Select>
              </div>
              {uploadForm.documentType === "Other Documents" && (
                <div>
                  <label className="dr-label">Custom Document Name *</label>
                  <Input value={uploadForm.customName} onChange={(e) => setUploadForm((f) => ({ ...f, customName: e.target.value }))} placeholder="Enter document name" />
                </div>
              )}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handlePickFile(e.dataTransfer.files?.[0]); }}
                style={{
                  border: "2px dashed #cbd5e1",
                  borderRadius: 10,
                  padding: 18,
                  textAlign: "center",
                  cursor: "pointer",
                  background: "#f8fafc",
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  style={{ display: "none" }}
                  onChange={(e) => handlePickFile(e.target.files?.[0])}
                />
                {uploadForm.file ? (
                  <div>
                    {uploadPreviewUrl && <img src={uploadPreviewUrl} alt="preview" style={{ maxHeight: 90, borderRadius: 6, marginBottom: 6 }} />}
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{uploadForm.file.name}</div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>{formatBytes(uploadForm.file.size)}</div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setUploadForm((f) => ({ ...f, file: null })); setUploadPreviewUrl(""); }} style={{ marginTop: 4, fontSize: 11.5, color: "#b91c1c", background: "none", border: "none", cursor: "pointer" }}>
                      Remove Selected File
                    </button>
                  </div>
                ) : (
                  <div style={{ color: "#64748b", fontSize: 12.5 }}>
                    <Upload size={22} style={{ marginBottom: 4 }} />
                    <div>Click or drag &amp; drop PDF, JPG, JPEG, PNG (max 10 MB)</div>
                  </div>
                )}
              </div>
              {uploadError && <div style={{ color: "#b91c1c", fontSize: 12.5 }}>{uploadError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" type="button" onClick={() => setUploadOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit" disabled={uploadBusy}>{uploadBusy ? "Uploading..." : "Upload Document"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="dr-modal-backdrop" onClick={() => setPreviewDoc(null)}>
          <div className="dr-modal" style={{ maxWidth: 820, width: "95vw", height: "86vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
            <div className="dr-modal-head">
              <div>
                <h3 style={{ margin: 0 }}>{previewDoc.documentName}</h3>
                <div style={{ fontSize: 12, color: "#64748b" }}>{previewDoc.fileName || "No file"} · {previewDoc.verificationStatus}</div>
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <button type="button" className="dr-act-btn" onClick={() => setPreviewZoom((z) => Math.max(0.5, z - 0.2))}><ZoomOut size={14} /></button>
                <button type="button" className="dr-act-btn" onClick={() => setPreviewZoom((z) => Math.min(2.5, z + 0.2))}><ZoomIn size={14} /></button>
                <Button variant="secondary" onClick={() => handleDownloadDoc(previewDoc)} style={{ padding: "5px 9px", fontSize: 12 }}><Download size={13} /> Download</Button>
                <Button variant="secondary" onClick={() => setPreviewDoc(null)} style={{ padding: "5px 9px", fontSize: 12 }}>Close</Button>
              </div>
            </div>
            <div style={{ flex: 1, overflow: "auto", background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
              {!previewUrl ? (
                <div style={{ textAlign: "center", color: "#64748b" }}>
                  <AlertCircle size={36} style={{ color: "#b45309", marginBottom: 8 }} />
                  <div style={{ fontWeight: 600, color: "#1e293b" }}>Document file is unavailable. Please re-upload.</div>
                </div>
              ) : previewDoc.fileType === "PDF" || previewUrl.startsWith("data:application/pdf") ? (
                <iframe title={previewDoc.documentName} src={previewUrl} style={{ width: "100%", height: "100%", border: "none", background: "#fff", borderRadius: 6 }} />
              ) : (
                <img src={previewUrl} alt={previewDoc.documentName} style={{ maxWidth: "100%", transform: `scale(${previewZoom})`, transformOrigin: "center", borderRadius: 6 }} />
              )}
            </div>
          </div>
        </div>
      )}

      {/* VERIFY CONFIRM MODAL */}
      {verifyTarget && (
        <div className="dr-modal-backdrop">
          <div className="dr-modal" style={{ maxWidth: 400 }}>
            <div className="dr-modal-head"><h3>Verify Document</h3><button type="button" onClick={() => setVerifyTarget(null)}><X size={16} /></button></div>
            <div style={{ padding: 18, fontSize: 13.5, color: "#334155" }}>
              Mark <strong>{verifyTarget.documentName}</strong> as Verified?
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setVerifyTarget(null)}>Cancel</Button>
              <Button variant="primary" onClick={handleConfirmVerify}>Confirm Verify</Button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT MODAL */}
      {rejectTarget && (
        <div className="dr-modal-backdrop">
          <div className="dr-modal" style={{ maxWidth: 420 }}>
            <div className="dr-modal-head"><h3>Reject Document</h3><button type="button" onClick={() => setRejectTarget(null)}><X size={16} /></button></div>
            <form onSubmit={handleConfirmReject} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
              <label className="dr-label">Rejection Reason *</label>
              <textarea rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explain why this document is rejected..." style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 8, fontSize: 13, fontFamily: "inherit" }} />
              {rejectError && <div style={{ color: "#b91c1c", fontSize: 12 }}>{rejectError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>Cancel</Button>
                <Button variant="primary" type="submit" style={{ background: "#b91c1c" }}>Reject Document</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .dr-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .dr-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .dr-table th { text-align: left; padding: 10px 14px; background: #f8fafc; color: #475569; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #e2e8f0; }
        .dr-table td { padding: 11px 14px; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
        .dr-act-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 5px 6px; cursor: pointer; color: #475569; margin-left: 4px; display: inline-flex; align-items: center; }
        .dr-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .dr-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .dr-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
        .dr-modal-head h3 { margin: 0; font-size: 16px; font-weight: 700; color: #17365d; }
        .dr-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
      `}</style>
    </div>
  );
}
