import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  Download,
  Eye,
  Printer,
  RotateCcw,
  School,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import {
  DEMO_ISSUED_CERTIFICATES,
  PHASE2_CERTIFICATE_TYPES,
  formatPhase2Date,
  resolvePhase2Student,
} from "../../../data/studentPhase2DemoStore.js";

function renderBody(template, student, cert) {
  return String(template || "")
    .replaceAll("{{student_name}}", student.studentName)
    .replaceAll("{{admission_number}}", student.admissionNo)
    .replaceAll("{{school_name}}", student.schoolName)
    .replaceAll("{{branch_name}}", student.branchName)
    .replaceAll("{{class}}", student.className)
    .replaceAll("{{section}}", student.section)
    .replaceAll("{{academic_year}}", cert.academicYear || student.academicYear)
    .replaceAll("{{purpose}}", cert.purpose || "Official Documentation");
}

function escapeHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function openSamplePrint(cert, student) {
  const bodyHtml = escapeHtml(renderBody(cert.body, student, cert)).replace(/\n/g, "<br/>");
  const html = `<!doctype html><html><head><meta charset="utf-8"/><title>${escapeHtml(cert.certificateName)} (SAMPLE)</title>
  <style>
    @page{size:A4 portrait;margin:14mm}
    body{font-family:Georgia,"Times New Roman",serif;color:#1e293b;margin:0}
    .watermark{text-align:center;background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:6px;font:700 10pt Arial,sans-serif;margin-bottom:12px}
    .sheet{border:3px double #17365d;padding:18mm 14mm;min-height:245mm;display:flex;flex-direction:column}
    .hdr{text-align:center;border-bottom:2px solid #17365d;padding-bottom:12px;margin-bottom:18px}
    .hdr h1{margin:0;color:#17365d;font-size:21pt}
    .hdr p{margin:4px 0 0;color:#475569;font-size:10pt}
    .meta{display:flex;justify-content:space-between;font:600 10pt Arial,sans-serif;margin-bottom:22px}
    .ttl{text-align:center;font:700 15pt Arial,sans-serif;letter-spacing:.08em;color:#17365d;border-top:2px solid #17365d;border-bottom:2px solid #17365d;padding:8px;margin-bottom:24px;background:#f8fbff}
    .body{font-size:12pt;line-height:1.85;text-align:justify}
    .sigs{margin-top:auto;padding-top:32mm;display:flex;justify-content:space-between;font:700 10pt Arial,sans-serif;color:#17365d}
    .sig{width:180px;text-align:center;border-top:1.5px solid #17365d;padding-top:6px}
  </style></head><body>
    <div class="watermark">SAMPLE / DEMO CERTIFICATE PREVIEW — Not an officially issued document</div>
    <div class="sheet">
      <div class="hdr"><h1>${escapeHtml(student.schoolName)}</h1><p>${escapeHtml(student.branchName)}</p></div>
      <div class="meta"><span>Certificate No.: ${escapeHtml(cert.certificateNo)}</span><span>Issue Date: ${escapeHtml(formatPhase2Date(cert.issueDate))}</span></div>
      <div class="ttl">${escapeHtml(cert.certificateLabel.toUpperCase())}</div>
      <div class="body">${bodyHtml}</div>
      <div class="sigs"><div class="sig">School Stamp (Placeholder)</div><div class="sig">${escapeHtml(cert.signatory)}</div></div>
    </div>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`;
  const win = window.open("", "_blank", "width=900,height=780");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

export default function ParentMyCertificatesSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(
    () => resolvePhase2Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [preview, setPreview] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEMO_ISSUED_CERTIFICATES.filter((c) => {
      if (typeFilter !== "ALL" && c.certificateType !== typeFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (q && !`${c.certificateName} ${c.certificateLabel} ${c.certificateNo} ${c.purpose}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [search, typeFilter, statusFilter]);

  function handlePrint(cert) {
    const ok = openSamplePrint(cert, student);
    if (!ok) onToast?.("Please allow pop-ups to print or download the sample certificate.", "error");
    else onToast?.("Opened sample certificate print preview.");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Certificates / <strong style={{ color: "#17365d" }}>My Certificates</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              My Certificates
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Preview and print sample certificates for {student.studentName} ({student.className}-{student.section}).
            </p>
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 11px", borderRadius: 999, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: 11.5, fontWeight: 700 }}>
            Sample Previews Only
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: 12.5 }}>
        <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Sample certificates only:</strong> Previews below are frontend demonstration records. No real school certificate has been officially issued.
        </span>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "center" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search certificate name or number..." style={{ paddingLeft: 32 }} />
        </div>
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="ALL">All Types</option>
          {PHASE2_CERTIFICATE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          <option value="Issued">Issued</option>
          <option value="Under Review">Under Review</option>
        </Select>
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setTypeFilter("ALL"); setStatusFilter("ALL"); }}>
          Reset
        </Button>
      </div>

      {/* Certificates Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {["Certificate Name", "Certificate Type", "Issue Date", "Academic Year", "Certificate Number", "Status", "Actions"].map((h) => (
                  <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((cert) => {
                const issued = cert.status === "Issued";
                return (
                  <tr key={cert.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px", fontWeight: 700, color: "#17365d" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Award size={16} color="#2563eb" />
                        <span>{cert.certificateName}</span>
                      </div>
                    </td>
                    <td style={{ padding: "12px", color: "#334155" }}>{cert.certificateLabel}</td>
                    <td style={{ padding: "12px", color: "#475569", whiteSpace: "nowrap" }}>{formatPhase2Date(cert.issueDate)}</td>
                    <td style={{ padding: "12px", color: "#475569", whiteSpace: "nowrap" }}>{cert.academicYear}</td>
                    <td style={{ padding: "12px", fontWeight: 650, color: "#1d4ed8", whiteSpace: "nowrap" }}>{cert.certificateNo}</td>
                    <td style={{ padding: "12px" }}>
                      <span style={{ display: "inline-flex", padding: "3px 9px", borderRadius: 999, fontSize: 11.5, fontWeight: 700, background: issued ? "#f0fdf4" : "#fffbeb", border: `1px solid ${issued ? "#bbf7d0" : "#fde68a"}`, color: issued ? "#15803d" : "#b45309", whiteSpace: "nowrap" }}>
                        {cert.status}
                      </span>
                    </td>
                    <td style={{ padding: "12px" }}>
                      <div style={{ display: "flex", gap: 6, flexWrap: "nowrap" }}>
                        <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setPreview(cert)}>View</Button>
                        <Button size="sm" variant="primary" icon={<Download size={13} />} onClick={() => handlePrint(cert)}>Print / PDF</Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 30, textAlign: "center", color: "#64748b" }}>No certificates match your filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sample Certificate Preview Modal */}
      {preview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Sample certificate preview"
          onClick={(e) => { if (e.target === e.currentTarget) setPreview(null); }}
          style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.5)", display: "grid", placeItems: "center", padding: 16 }}
        >
          <div style={{ width: "min(100%, 760px)", maxHeight: "92vh", overflow: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.28)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, color: "#17365d" }}>Certificate Preview (Sample)</h3>
              <button type="button" onClick={() => setPreview(null)} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>

            <div style={{ textAlign: "center", background: "#fef3c7", color: "#92400e", border: "1px solid #fcd34d", borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 700, marginBottom: 14 }}>
              SAMPLE / DEMO CERTIFICATE — Not officially issued by the school
            </div>

            <div style={{ border: "3px double #17365d", borderRadius: 6, padding: "28px 26px", background: "#fff", fontFamily: 'Georgia, "Times New Roman", serif' }}>
              <div style={{ textAlign: "center", borderBottom: "2px solid #17365d", paddingBottom: 14, marginBottom: 18 }}>
                <div style={{ display: "inline-grid", placeItems: "center", width: 46, height: 46, borderRadius: "50%", background: "#eff6ff", color: "#17365d", marginBottom: 6 }}>
                  <School size={24} />
                </div>
                <h2 style={{ margin: 0, color: "#17365d", fontSize: 22 }}>{student.schoolName}</h2>
                <div style={{ fontSize: 12.5, color: "#475569", marginTop: 3 }}>{student.branchName} · Logo Placeholder</div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", fontFamily: "inherit", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 18 }}>
                <span>Certificate No.: {preview.certificateNo}</span>
                <span>Issue Date: {formatPhase2Date(preview.issueDate)}</span>
              </div>

              <div style={{ textAlign: "center", fontSize: 17, fontWeight: 700, letterSpacing: "0.08em", color: "#17365d", borderTop: "2px solid #17365d", borderBottom: "2px solid #17365d", padding: "8px 10px", background: "#f8fbff", marginBottom: 20 }}>
                {preview.certificateLabel.toUpperCase()}
              </div>

              <div style={{ fontSize: 15, lineHeight: 1.85, color: "#1e293b", whiteSpace: "pre-line", textAlign: "justify" }}>
                {renderBody(preview.body, student, preview)}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 20, marginTop: 46, fontSize: 13, fontWeight: 700, color: "#17365d" }}>
                <div style={{ width: 170, textAlign: "center", borderTop: "1.5px solid #17365d", paddingTop: 6 }}>School Stamp</div>
                <div style={{ width: 170, textAlign: "center", borderTop: "1.5px solid #17365d", paddingTop: 6 }}>{preview.signatory}</div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setPreview(null)}>Close</Button>
              <Button variant="primary" icon={<Printer size={14} />} onClick={() => handlePrint(preview)}>Download / Print Sample</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
