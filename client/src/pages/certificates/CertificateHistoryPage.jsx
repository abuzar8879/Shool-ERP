import React, { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Award,
  Download,
  Eye,
  FileBadge2,
  FileCheck,
  FileOutput,
  FileSpreadsheet,
  FileText,
  History,
  Info,
  MoreVertical,
  Printer,
  RefreshCw,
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
  getCertificates,
  reissueCertificate,
  subscribeCertificateStore,
} from "../../data/certificateStore.js";
import { getStudentInitials } from "../../data/studentDirectoryStore.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { CERTIFICATE_TYPE_LABELS } from "../../data/certificateTemplateStore.js";

const REISSUE_REASONS = [
  "Lost Certificate",
  "Damaged Certificate",
  "Correction Required",
  "Additional Copy",
  "Other",
];

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function sanitizeCell(v) {
  const s = String(v ?? "");
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

function typeIcon(type) {
  if (type === "BONAFIDE") return FileBadge2;
  if (type === "LEAVING") return FileOutput;
  if (type === "TRANSFER") return FileCheck;
  if (type === "CHARACTER") return Award;
  return FileText;
}

function formatDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function buildSnapshotPrintHtml(record, title) {
  const snap = record?.snapshot || {};
  const body = String(snap.renderedBody || snap.bodyText || "").replace(/\n/g, "<br/>");
  return `<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Georgia, "Times New Roman", serif; color: #1e293b; background: #fff; }
    .sheet { border: 3px double #17365d; padding: 16mm 14mm; min-height: 266mm; display: flex; flex-direction: column; }
    .hdr { text-align: center; border-bottom: 2px solid #17365d; padding-bottom: 12px; margin-bottom: 14px; }
    .hdr h1 { margin: 0; font-size: 20pt; color: #17365d; }
    .hdr p { margin: 3px 0 0; font-size: 9.5pt; color: #475569; }
    .meta { display: flex; justify-content: space-between; font-size: 10pt; font-weight: 600; font-family: Arial, sans-serif; margin-bottom: 24px; }
    .ttl { text-align: center; font-size: 15pt; font-weight: 700; letter-spacing: 0.1em; color: #17365d; border-top: 2px solid #17365d; border-bottom: 2px solid #17365d; padding: 8px; margin-bottom: 24px; background: #f8fbff; }
    .body-txt { font-size: 12pt; line-height: 1.85; text-align: justify; }
    .sigs { margin-top: auto; padding-top: 32mm; display: flex; justify-content: space-between; font-family: Arial, sans-serif; font-size: 9.5pt; font-weight: 700; color: #17365d; }
    .sig { width: 170px; text-align: center; border-top: 1.5px solid #17365d; padding-top: 6px; }
  </style></head><body><div class="sheet">
    <div class="hdr">
      <h1>${escapeHtml(snap.schoolName || "PowerStudent School")}</h1>
      <p>${escapeHtml([snap.branchName, snap.schoolAddress].filter(Boolean).join(" · "))}</p>
    </div>
    <div class="meta"><span>Certificate No.: ${escapeHtml(record.certificateNo)}</span><span>Date: ${escapeHtml(record.issueDate)}</span></div>
    <div class="ttl">${escapeHtml(CERTIFICATE_TYPE_LABELS[record.certificateType] || record.certificateType).toUpperCase()}</div>
    <div class="body-txt">${body || `This certifies that ${escapeHtml(record.studentName || snap.studentName || "")} (Admission No. ${escapeHtml(record.admissionNo || "")}) was issued this certificate.`}</div>
    <div class="sigs"><div class="sig">School Stamp</div><div class="sig">${escapeHtml(snap.signatoryName || record.signatory || "Principal")}</div></div>
  </div></body></html>`;
}

function openPrintDoc(html) {
  const win = window.open("", "_blank", "width=950,height=1020");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
  return true;
}

export default function CertificateHistoryPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
}) {
  const [certTick, setCertTick] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  const [yearFilter, setYearFilter] = useState(activeYear?.id || "ALL");
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [generatedByFilter, setGeneratedByFilter] = useState("");

  const [sortBy, setSortBy] = useState("generatedAt");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [openMenuId, setOpenMenuId] = useState("");
  const [viewRecord, setViewRecord] = useState(null);
  const [viewZoom, setViewZoom] = useState(0.95);
  const [detailRecord, setDetailRecord] = useState(null);

  const [reissueTarget, setReissueTarget] = useState(null);
  const [reissueDate, setReissueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reissueReason, setReissueReason] = useState("");
  const [reissueCustom, setReissueCustom] = useState("");
  const [reissueError, setReissueError] = useState("");

  const [toast, setToast] = useState(null);

  useEffect(() => subscribeCertificateStore(() => setCertTick((v) => v + 1)), []);
  useEffect(() => {
    const close = () => setOpenMenuId("");
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const sectionOptions = useMemo(() => {
    if (classFilter === "ALL") return [];
    const cls = classList.find((c) => c.name === classFilter);
    return (cls?.sections || []).map((s) => s.name);
  }, [classList, classFilter]);

  const yearOptions = useMemo(() => {
    if (Array.isArray(academicYears) && academicYears.length > 0) return academicYears;
    return activeYear ? [activeYear] : [{ id: "ay-2026-27", name: "2026-2027" }];
  }, [academicYears, activeYear]);

  const allBranchRecords = useMemo(
    () => getCertificates({ branchId: activeBranch?.id || "" }),
    [certTick, activeBranch?.id]
  );

  const summary = useMemo(() => {
    return {
      total: allBranchRecords.length,
      bonafide: allBranchRecords.filter((r) => r.certificateType === "BONAFIDE").length,
      leaving: allBranchRecords.filter((r) => r.certificateType === "LEAVING").length,
      transfer: allBranchRecords.filter((r) => r.certificateType === "TRANSFER").length,
      character: allBranchRecords.filter((r) => r.certificateType === "CHARACTER").length,
    };
  }, [allBranchRecords]);

  const filteredRecords = useMemo(() => {
    if (!hasSearched) return [];
    const q = searchQuery.trim().toLowerCase();
    const gb = generatedByFilter.trim().toLowerCase();
    const rows = allBranchRecords.filter((r) => {
      if (yearFilter !== "ALL" && r.academicYearId && r.academicYearId !== yearFilter) return false;
      if (typeFilter !== "ALL" && r.certificateType !== typeFilter) return false;
      const clsSec = String(r.classSection || r.snapshot?.classSection || "");
      if (classFilter !== "ALL" && !clsSec.toLowerCase().includes(classFilter.toLowerCase())) return false;
      if (sectionFilter !== "ALL" && !clsSec.toLowerCase().includes(sectionFilter.toLowerCase())) return false;
      if (fromDate && r.issueDate < fromDate) return false;
      if (toDate && r.issueDate > toDate) return false;
      if (gb && !String(r.generatedBy || "").toLowerCase().includes(gb)) return false;
      if (q) {
        const hay = `${r.certificateNo} ${r.studentName || r.snapshot?.studentName || ""} ${r.admissionNo || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    rows.sort((a, b) => {
      const av = String(a[sortBy] || "");
      const bv = String(b[sortBy] || "");
      const cmp = av.localeCompare(bv);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [hasSearched, allBranchRecords, yearFilter, typeFilter, classFilter, sectionFilter, fromDate, toDate, generatedByFilter, searchQuery, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / rowsPerPage));
  const pagedRecords = useMemo(() => {
    const start = (page - 1) * rowsPerPage;
    return filteredRecords.slice(start, start + rowsPerPage);
  }, [filteredRecords, page, rowsPerPage]);

  const toggleSort = (col) => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(col);
      setSortDir("asc");
    }
  };

  const handleCardClick = (type) => {
    setTypeFilter(type);
    setHasSearched(true);
    setPage(1);
  };

  const handleReset = () => {
    setYearFilter(activeYear?.id || "ALL");
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setTypeFilter("ALL");
    setSearchQuery("");
    setFromDate("");
    setToDate("");
    setGeneratedByFilter("");
    setHasSearched(false);
    setPage(1);
  };

  const handleReissueSubmit = (e) => {
    e.preventDefault();
    if (!reissueTarget) return;
    setReissueError("");
    const finalReason = reissueReason === "Other" ? reissueCustom.trim() : reissueReason;
    if (!finalReason) {
      setReissueError("Please select or enter a reissue reason.");
      return;
    }
    try {
      const created = reissueCertificate({
        originalId: reissueTarget.id,
        reissueDate,
        reason: finalReason,
        generatedBy: user?.name || user?.username || "School Admin",
      });
      setReissueTarget(null);
      setHasSearched(true);
      setToast({
        type: "success",
        message: `Reissued as ${created.certificateNo} (linked to ${reissueTarget.certificateNo}).`,
      });
    } catch (err) {
      setReissueError(err.message);
    }
  };

  const handleExportExcel = () => {
    if (!filteredRecords.length) return;
    const yr = (yearOptions.find((y) => y.id === yearFilter)?.name || activeYear?.name || "2026-2027").replace(/[^0-9-]/g, "");
    const typePrefix =
      typeFilter === "BONAFIDE"
        ? "Bonafide"
        : typeFilter === "TRANSFER"
        ? "Transfer_Certificate"
        : typeFilter === "LEAVING"
        ? "Leaving_Certificate"
        : typeFilter === "CHARACTER"
        ? "Character_Certificate"
        : "Certificate";

    const meta = [
      ["School", activeSchool?.name || "PowerStudent School"],
      ["Branch", activeBranch?.name || "Main Campus"],
      ["Academic Year", yr],
      ["Certificate Type", typeFilter === "ALL" ? "All Types" : CERTIFICATE_TYPE_LABELS[typeFilter]],
      ["Date Range", `${fromDate || "Start"} to ${toDate || "Today"}`],
      ["Total Matching Certificates", filteredRecords.length],
      [],
    ];
    const header = ["Certificate No.", "Certificate Type", "Student Name", "Admission No.", "Class & Section", "Academic Year", "Issue Date", "Generated By", "Generated Date", "Reissue Info"];
    const body = filteredRecords.map((r) => [
      sanitizeCell(r.certificateNo),
      sanitizeCell(CERTIFICATE_TYPE_LABELS[r.certificateType] || r.certificateType),
      sanitizeCell(r.studentName || r.snapshot?.studentName || ""),
      sanitizeCell(r.admissionNo),
      sanitizeCell(r.classSection || r.snapshot?.classSection || ""),
      sanitizeCell(r.snapshot?.academicYear || yr),
      sanitizeCell(r.issueDate),
      sanitizeCell(r.generatedBy),
      sanitizeCell(formatDateTime(r.generatedAt)),
      sanitizeCell(r.isReissue ? `Reissued from ${r.reissuedFromNo} (${r.reissueReason})` : "Original"),
    ]);

    const ws = XLSX.utils.aoa_to_sheet([...meta, header, ...body]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Certificate History");
    XLSX.writeFile(wb, `${typePrefix}_History_${yr}.xlsx`);
    setToast({ type: "success", message: `Exported ${filteredRecords.length} record(s) to Excel.` });
  };

  const handlePrintReport = () => {
    if (!filteredRecords.length) return;
    const rowsHtml = filteredRecords
      .map(
        (r) =>
          `<tr>
            <td>${escapeHtml(r.certificateNo)}</td>
            <td>${escapeHtml(r.studentName || r.snapshot?.studentName || "—")}</td>
            <td>${escapeHtml(r.admissionNo || "—")}</td>
            <td>${escapeHtml(r.classSection || r.snapshot?.classSection || "—")}</td>
            <td>${escapeHtml(CERTIFICATE_TYPE_LABELS[r.certificateType] || r.certificateType)}</td>
            <td>${escapeHtml(r.issueDate)}</td>
            <td>${escapeHtml(r.generatedBy)}</td>
          </tr>`
      )
      .join("");
    const html = `<!doctype html><html><head><meta charset="utf-8" /><title>Certificate History Report</title>
    <style>
      @page { size: A4 landscape; margin: 12mm; }
      body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; }
      h1 { margin: 0; font-size: 16pt; color: #17365d; }
      .meta { font-size: 9pt; color: #475569; margin: 4px 0 14px; }
      table { width: 100%; border-collapse: collapse; font-size: 9pt; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
      th { background: #f1f5f9; color: #17365d; }
    </style></head><body>
      <h1>${escapeHtml(activeSchool?.name || "PowerStudent School")} — Certificate History Register</h1>
      <div class="meta">Branch: ${escapeHtml(activeBranch?.name || "Main Campus")} · Total Certificates: ${filteredRecords.length} · Generated: ${escapeHtml(new Date().toLocaleDateString("en-IN"))}</div>
      <table><thead><tr><th>Cert No.</th><th>Student Name</th><th>Admission No.</th><th>Class &amp; Section</th><th>Type</th><th>Issue Date</th><th>Generated By</th></tr></thead><tbody>${rowsHtml}</tbody></table>
    </body></html>`;
    if (!openPrintDoc(html)) {
      setToast({ type: "error", message: "Please allow pop-ups to print the report." });
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Certificate History
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
            View, reprint, download, and reissue historical certificates with immutable snapshots.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" disabled={filteredRecords.length === 0} onClick={handlePrintReport}>
            <Printer size={15} /> Print Report
          </Button>
          <Button variant="primary" disabled={filteredRecords.length === 0} onClick={handleExportExcel}>
            <FileSpreadsheet size={15} /> Export Excel
          </Button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Certificates", value: summary.total, type: "ALL", color: "#17365d", bg: "#eff6ff", Icon: History },
          { label: "Bonafide Certificates", value: summary.bonafide, type: "BONAFIDE", color: "#2879c7", bg: "#eff6ff", Icon: FileBadge2 },
          { label: "Leaving Certificates", value: summary.leaving, type: "LEAVING", color: "#4338ca", bg: "#eef2ff", Icon: FileOutput },
          { label: "Transfer Certificates", value: summary.transfer, type: "TRANSFER", color: "#0f766e", bg: "#f0fdfa", Icon: FileCheck },
          { label: "Character Certificates", value: summary.character, type: "CHARACTER", color: "#b45309", bg: "#fffbeb", Icon: Award },
        ].map(({ label, value, type, color, bg, Icon }) => {
          const active = hasSearched && typeFilter === type;
          return (
            <button
              key={label}
              type="button"
              onClick={() => handleCardClick(type)}
              style={{
                background: "#fff",
                border: active ? `2px solid ${color}` : "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "13px 15px",
                textAlign: "left",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#64748b" }}>{label}</div>
                <div style={{ fontSize: 24, fontWeight: 700, color, marginTop: 3 }}>{value}</div>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Icon size={18} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
          <div>
            <label className="ch-label">Academic Year</label>
            <Select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
              <option value="ALL">All Academic Years</option>
              {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
            </Select>
          </div>
          <div>
            <label className="ch-label">Class</label>
            <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setSectionFilter("ALL"); }}>
              <option value="ALL">All Classes</option>
              {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <label className="ch-label">Section</label>
            <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)} disabled={classFilter === "ALL"}>
              <option value="ALL">All Sections</option>
              {sectionOptions.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
            </Select>
          </div>
          <div>
            <label className="ch-label">Certificate Type</label>
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="ALL">All Certificate Types</option>
              <option value="BONAFIDE">Bonafide Certificate</option>
              <option value="LEAVING">Leaving Certificate</option>
              <option value="TRANSFER">Transfer Certificate</option>
              <option value="CHARACTER">Character Certificate</option>
              <option value="CUSTOM">Custom Certificate</option>
            </Select>
          </div>
          <div>
            <label className="ch-label">From Date</label>
            <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          </div>
          <div>
            <label className="ch-label">To Date</label>
            <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
          </div>
          <div>
            <label className="ch-label">Generated By</label>
            <Input value={generatedByFilter} onChange={(e) => setGeneratedByFilter(e.target.value)} placeholder="Staff name..." />
          </div>
          <div>
            <label className="ch-label">Search Student / Adm / Cert No.</label>
            <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search..." />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 12.5, color: "#64748b" }}>
            {hasSearched ? <>Showing <strong style={{ color: "#17365d" }}>{filteredRecords.length}</strong> matching certificate(s)</> : ""}
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={handleReset}><RotateCcw size={14} /> Reset Filters</Button>
            <Button variant="primary" onClick={() => { setHasSearched(true); setPage(1); }}><Search size={14} /> View History</Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "visible" }}>
        {!hasSearched ? (
          <div style={{ padding: 48, textAlign: "center", color: "#64748b" }}>
            <History size={36} style={{ opacity: 0.35, marginBottom: 8 }} />
            <div style={{ fontWeight: 600, color: "#334155" }}>Select filters and click &ldquo;View History&rdquo; to load certificates.</div>
          </div>
        ) : allBranchRecords.length === 0 ? (
          <div style={{ padding: 44, textAlign: "center", color: "#64748b" }}>No certificates generated yet.</div>
        ) : filteredRecords.length === 0 ? (
          <div style={{ padding: 44, textAlign: "center", color: "#64748b" }}>No certificates found for the selected filters.</div>
        ) : (
          <>
            <div style={{ overflowX: "auto" }}>
              <table className="ch-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort("certificateNo")} style={{ cursor: "pointer" }}>Certificate No.</th>
                    <th onClick={() => toggleSort("studentName")} style={{ cursor: "pointer" }}>Student Name</th>
                    <th>Admission No.</th>
                    <th>Class &amp; Section</th>
                    <th>Certificate Type</th>
                    <th onClick={() => toggleSort("issueDate")} style={{ cursor: "pointer" }}>Issue Date</th>
                    <th>Generated By</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRecords.map((r) => {
                    const name = r.studentName || r.snapshot?.studentName || "—";
                    const Icon = typeIcon(r.certificateType);
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong style={{ color: "#17365d" }}>{r.certificateNo}</strong>
                          {r.isReissue && (
                            <div style={{ fontSize: 10.5, color: "#b45309", fontWeight: 600 }}>Reissue of {r.reissuedFromNo}</div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#dbeafe", color: "#1d4ed8", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                              {getStudentInitials(name)}
                            </div>
                            <span>{name}</span>
                          </div>
                        </td>
                        <td>{r.admissionNo || "—"}</td>
                        <td>{r.classSection || r.snapshot?.classSection || "—"}</td>
                        <td>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5 }}>
                            <Icon size={14} color="#2879c7" />
                            {CERTIFICATE_TYPE_LABELS[r.certificateType] || r.certificateType}
                          </span>
                        </td>
                        <td>{r.issueDate}</td>
                        <td>{r.generatedBy || "—"}</td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button type="button" className="ch-act-btn" title="View" onClick={() => { setViewRecord(r); setViewZoom(0.95); }}><Eye size={13} /></button>
                          <button type="button" className="ch-act-btn" title="Download PDF" onClick={() => openPrintDoc(buildSnapshotPrintHtml(r, r.certificateNo))}><Download size={13} /></button>
                          <button type="button" className="ch-act-btn" title="Print" onClick={() => openPrintDoc(buildSnapshotPrintHtml(r, r.certificateNo))}><Printer size={13} /></button>
                          <span style={{ position: "relative", display: "inline-block" }} onClick={(e) => e.stopPropagation()}>
                            <button type="button" className="ch-act-btn" onClick={() => setOpenMenuId((cur) => (cur === r.id ? "" : r.id))}><MoreVertical size={13} /></button>
                            {openMenuId === r.id && (
                              <div className="ch-menu">
                                <button type="button" onClick={() => { setOpenMenuId(""); setDetailRecord(r); }}><Info size={13} /> View Details</button>
                                <button type="button" onClick={() => { setOpenMenuId(""); setReissueTarget(r); setReissueReason(""); setReissueCustom(""); setReissueError(""); }}><RefreshCw size={13} /> Reissue Certificate</button>
                              </div>
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid #e2e8f0", fontSize: 12.5, color: "#64748b", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span>Rows:</span>
                <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(1); }} style={{ border: "1px solid #cbd5e1", borderRadius: 6, padding: "2px 6px" }}>
                  {[5, 10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: "4px 10px", fontSize: 12 }}>Prev</Button>
                <span>Page {page} of {totalPages}</span>
                <Button variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} style={{ padding: "4px 10px", fontSize: 12 }}>Next</Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* VIEW CERTIFICATE MODAL */}
      {viewRecord && (
        <div className="ch-modal-backdrop" onClick={() => setViewRecord(null)}>
          <div className="ch-modal" style={{ maxWidth: 880, width: "95vw", height: "88vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
            <div className="ch-modal-head">
              <div>
                <h3 style={{ margin: 0 }}>{viewRecord.certificateNo} · {viewRecord.studentName || viewRecord.snapshot?.studentName}</h3>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  {CERTIFICATE_TYPE_LABELS[viewRecord.certificateType]} · Issued {viewRecord.issueDate} · By {viewRecord.generatedBy}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <button type="button" className="ch-act-btn" onClick={() => setViewZoom((z) => Math.max(0.5, z - 0.15))}><ZoomOut size={13} /></button>
                <button type="button" className="ch-act-btn" onClick={() => setViewZoom((z) => Math.min(1.4, z + 0.15))}><ZoomIn size={13} /></button>
                <Button variant="secondary" style={{ padding: "5px 9px", fontSize: 12 }} onClick={() => openPrintDoc(buildSnapshotPrintHtml(viewRecord, viewRecord.certificateNo))}><Printer size={13} /> Print</Button>
                <Button variant="primary" style={{ padding: "5px 9px", fontSize: 12 }} onClick={() => openPrintDoc(buildSnapshotPrintHtml(viewRecord, viewRecord.certificateNo))}><Download size={13} /> PDF</Button>
                <Button variant="secondary" style={{ padding: "5px 9px", fontSize: 12 }} onClick={() => setViewRecord(null)}>Close</Button>
              </div>
            </div>
            <div style={{ flex: 1, overflow: "auto", background: "#cbd5e1", padding: 24, display: "flex", justifyContent: "center" }}>
              {!viewRecord.snapshot ? (
                <div style={{ padding: 48, background: "#fff", borderRadius: 10, color: "#64748b" }}>Original certificate snapshot unavailable.</div>
              ) : (
                <div style={{ width: 680, minHeight: 880, background: "#fff", padding: 36, transform: `scale(${viewZoom})`, transformOrigin: "top center", border: "3px double #17365d", fontFamily: "Georgia, serif", display: "flex", flexDirection: "column" }}>
                  <div style={{ textAlign: "center", borderBottom: "2px solid #17365d", paddingBottom: 12, marginBottom: 16 }}>
                    <h2 style={{ margin: 0, color: "#17365d" }}>{viewRecord.snapshot.schoolName || "PowerStudent School"}</h2>
                    <div style={{ fontSize: 12.5, color: "#475569", marginTop: 3 }}>{[viewRecord.snapshot.branchName, viewRecord.snapshot.schoolAddress].filter(Boolean).join(" · ")}</div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 600, fontFamily: "Arial, sans-serif", marginBottom: 24 }}>
                    <span>Certificate No.: {viewRecord.certificateNo}</span>
                    <span>Date: {viewRecord.issueDate}</span>
                  </div>
                  <div style={{ textAlign: "center", fontSize: 18, fontWeight: 700, letterSpacing: "0.1em", color: "#17365d", borderTop: "2px solid #17365d", borderBottom: "2px solid #17365d", padding: 8, marginBottom: 28, background: "#f8fbff" }}>
                    {(CERTIFICATE_TYPE_LABELS[viewRecord.certificateType] || viewRecord.certificateType).toUpperCase()}
                  </div>
                  <p style={{ fontSize: 15.5, lineHeight: 1.85, textAlign: "justify", whiteSpace: "pre-line" }}>
                    {viewRecord.snapshot.renderedBody || viewRecord.snapshot.bodyText || `Issued to ${viewRecord.studentName || ""} (${viewRecord.admissionNo}).`}
                  </p>
                  <div style={{ marginTop: "auto", paddingTop: 90, display: "flex", justifyContent: "space-between", fontFamily: "Arial, sans-serif", fontSize: 12.5, fontWeight: 700, color: "#17365d" }}>
                    <div style={{ width: 150, textAlign: "center", borderTop: "1.5px solid #17365d", paddingTop: 5 }}>School Stamp</div>
                    <div style={{ width: 170, textAlign: "center", borderTop: "1.5px solid #17365d", paddingTop: 5 }}>{viewRecord.snapshot.signatoryName || viewRecord.signatory || "Principal"}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW DETAILS DRAWER */}
      {detailRecord && (
        <div className="ch-modal-backdrop" onClick={() => setDetailRecord(null)} style={{ justifyContent: "flex-end", padding: 0 }}>
          <div style={{ background: "#fff", width: "100%", maxWidth: 420, height: "100%", padding: 20, overflowY: "auto", boxShadow: "-10px 0 30px rgba(15,23,42,0.18)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e2e8f0", paddingBottom: 12, marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 17, color: "#17365d" }}>Certificate Details</h3>
              <button type="button" onClick={() => setDetailRecord(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16, fontSize: 13 }}>
              <section>
                <div className="ch-sec-title">Student Information</div>
                <div className="ch-kv"><span>Student Name</span><strong>{detailRecord.studentName || detailRecord.snapshot?.studentName || "—"}</strong></div>
                <div className="ch-kv"><span>Admission No.</span><strong>{detailRecord.admissionNo || "—"}</strong></div>
                <div className="ch-kv"><span>Class &amp; Section</span><strong>{detailRecord.classSection || detailRecord.snapshot?.classSection || "—"}</strong></div>
                <div className="ch-kv"><span>Academic Year</span><strong>{detailRecord.snapshot?.academicYear || "—"}</strong></div>
              </section>
              <section>
                <div className="ch-sec-title">Certificate Information</div>
                <div className="ch-kv"><span>Certificate No.</span><strong>{detailRecord.certificateNo}</strong></div>
                <div className="ch-kv"><span>Type</span><strong>{CERTIFICATE_TYPE_LABELS[detailRecord.certificateType] || detailRecord.certificateType}</strong></div>
                <div className="ch-kv"><span>Issue Date</span><strong>{detailRecord.issueDate}</strong></div>
                {detailRecord.purpose && <div className="ch-kv"><span>Purpose</span><strong>{detailRecord.purpose}</strong></div>}
                <div className="ch-kv"><span>Generated By</span><strong>{detailRecord.generatedBy}</strong></div>
                <div className="ch-kv"><span>Generated At</span><strong>{formatDateTime(detailRecord.generatedAt)}</strong></div>
              </section>
              <section>
                <div className="ch-sec-title">Issuance Information</div>
                <div className="ch-kv"><span>Status</span><strong>{detailRecord.isReissue ? "Reissued Certificate" : "Original Certificate"}</strong></div>
                {detailRecord.reissuedFromNo && <div className="ch-kv"><span>Previous Cert No.</span><strong>{detailRecord.reissuedFromNo}</strong></div>}
                {detailRecord.reissueReason && <div className="ch-kv"><span>Reissue Reason</span><strong>{detailRecord.reissueReason}</strong></div>}
              </section>
            </div>
          </div>
        </div>
      )}

      {/* REISSUE MODAL */}
      {reissueTarget && (
        <div className="ch-modal-backdrop">
          <div className="ch-modal" style={{ maxWidth: 440 }}>
            <div className="ch-modal-head"><h3>Reissue Certificate</h3><button type="button" onClick={() => setReissueTarget(null)}><X size={16} /></button></div>
            <form onSubmit={handleReissueSubmit} style={{ padding: 18, display: "flex", flexDirection: "column", gap: 11, fontSize: 13 }}>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10 }}>
                <div><strong>Original:</strong> {reissueTarget.certificateNo}</div>
                <div><strong>Student:</strong> {reissueTarget.studentName || reissueTarget.snapshot?.studentName}</div>
                <div><strong>Type:</strong> {CERTIFICATE_TYPE_LABELS[reissueTarget.certificateType]}</div>
              </div>
              <div>
                <label className="ch-label">Reissue Date</label>
                <Input type="date" value={reissueDate} onChange={(e) => setReissueDate(e.target.value)} />
              </div>
              <div>
                <label className="ch-label">Reissue Reason *</label>
                <Select value={reissueReason} onChange={(e) => setReissueReason(e.target.value)}>
                  <option value="">Select reason</option>
                  {REISSUE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </Select>
              </div>
              {reissueReason === "Other" && (
                <div>
                  <label className="ch-label">Custom Reason *</label>
                  <Input value={reissueCustom} onChange={(e) => setReissueCustom(e.target.value)} placeholder="Enter reissue reason" />
                </div>
              )}
              {reissueError && <div style={{ color: "#b91c1c", fontSize: 12 }}>{reissueError}</div>}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 }}>
                <Button variant="secondary" type="button" onClick={() => setReissueTarget(null)}>Cancel</Button>
                <Button variant="primary" type="submit">Confirm Reissue</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <style>{`
        .ch-label { display: block; font-size: 11.5px; font-weight: 600; color: #475569; margin-bottom: 4px; }
        .ch-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .ch-table th { text-align: left; padding: 10px 14px; background: #f8fafc; color: #475569; font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #e2e8f0; white-space: nowrap; }
        .ch-table td { padding: 11px 14px; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
        .ch-act-btn { border: 1px solid #e2e8f0; background: #fff; border-radius: 6px; padding: 5px 6px; cursor: pointer; color: #475569; margin-left: 4px; display: inline-flex; align-items: center; }
        .ch-menu { position: absolute; right: 0; top: 100%; margin-top: 4px; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; box-shadow: 0 10px 24px rgba(15,23,42,0.14); min-width: 170px; z-index: 40; padding: 4px; display: flex; flex-direction: column; }
        .ch-menu button { display: flex; align-items: center; gap: 7px; padding: 7px 10px; border: none; background: none; font-size: 12.5px; color: #1e293b; cursor: pointer; border-radius: 6px; text-align: left; }
        .ch-menu button:hover { background: #f1f5f9; }
        .ch-modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px; }
        .ch-modal { background: #fff; border-radius: 12px; width: 100%; box-shadow: 0 20px 50px rgba(15,23,42,0.22); overflow: hidden; }
        .ch-modal-head { padding: 14px 18px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
        .ch-modal-head h3 { margin: 0; font-size: 16px; font-weight: 700; color: #17365d; }
        .ch-modal-head > button { background: none; border: none; cursor: pointer; color: #64748b; }
        .ch-sec-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #2879c7; margin-bottom: 8px; }
        .ch-kv { display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #f1f5f9; font-size: 12.5px; gap: 12px; }
        .ch-kv span { color: #64748b; }
      `}</style>
    </div>
  );
}
