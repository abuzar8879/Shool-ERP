import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Info,
  Send,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import {
  CERTIFICATE_PURPOSE_OPTIONS,
  PHASE2_CERTIFICATE_TYPES,
  addDemoCertRequest,
  formatPhase2Date,
  getDemoCertRequests,
  resolvePhase2Student,
  subscribeStudentPhase2,
} from "../../../data/studentPhase2DemoStore.js";

function statusTone(status) {
  const s = String(status || "").toLowerCase();
  if (s.includes("issued") || s.includes("approved")) return { bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d" };
  if (s.includes("review")) return { bg: "#fffbeb", border: "#fde68a", color: "#b45309" };
  return { bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8" };
}

export default function ParentRequestCertificateSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(
    () => resolvePhase2Student(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [requests, setRequests] = useState(getDemoCertRequests);
  const [form, setForm] = useState({
    certificateType: "BONAFIDE",
    purpose: "",
    customPurpose: "",
    requiredDate: "",
    remarks: "",
  });
  const [errors, setErrors] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => subscribeStudentPhase2(() => setRequests(getDemoCertRequests())), []);

  function validate() {
    const next = {};
    if (!form.certificateType) next.certificateType = "Please select a certificate type.";
    if (!form.purpose) next.purpose = "Please select a purpose / reason.";
    if (form.purpose === "Other" && !form.customPurpose.trim()) next.customPurpose = "Please specify your purpose.";
    if (!form.requiredDate) next.requiredDate = "Please select the required date.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmitClick(e) {
    e.preventDefault();
    if (!validate()) return;
    setConfirmOpen(true);
  }

  function confirmSubmit() {
    const finalPurpose = form.purpose === "Other" ? form.customPurpose.trim() : form.purpose;
    addDemoCertRequest({
      certificateType: form.certificateType,
      studentName: student.studentName,
      admissionNo: student.admissionNo,
      academicYear: student.academicYear,
      className: student.className,
      section: student.section,
      purpose: finalPurpose,
      requiredDate: form.requiredDate,
      remarks: form.remarks.trim(),
    });
    setConfirmOpen(false);
    setForm({ certificateType: "BONAFIDE", purpose: "", customPurpose: "", requiredDate: "", remarks: "" });
    setErrors({});
    onToast?.("Demo certificate request submitted and added to your request history.");
  }

  const selectedTypeLabel =
    PHASE2_CERTIFICATE_TYPES.find((t) => t.value === form.certificateType)?.label || form.certificateType;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Certificates / <strong style={{ color: "#17365d" }}>Request Certificate</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Request Certificate
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Submit a new certificate request and track your submitted requests below.
            </p>
          </div>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 11px", borderRadius: 999, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8", fontSize: 11.5, fontWeight: 700 }}>
            Demo Only
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1e40af", fontSize: 12.5 }}>
        <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Frontend demo only:</strong> Submitting this form adds a sample entry to your browser request history and does not trigger an Admin approval workflow or database record.
        </span>
      </div>

      {/* Request Form */}
      <form
        onSubmit={handleSubmitClick}
        noValidate
        style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 12, borderBottom: "1px solid #edf2f7" }}>
          <FilePlus2 size={18} color="#2563eb" />
          <h2 style={{ margin: 0, fontSize: 16, color: "#17365d" }}>Certificate Request Details</h2>
        </div>

        {/* Read-only student fields from logged-in context */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          {[
            ["Student Name", student.studentName],
            ["Admission Number", student.admissionNo],
            ["Academic Year", student.academicYear],
            ["Class", student.className],
            ["Section", student.section],
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "10px 12px" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#64748b", marginBottom: 3 }}>{label}</div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d" }}>{value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Certificate Type *</label>
            <Select
              value={form.certificateType}
              onChange={(e) => { setForm({ ...form, certificateType: e.target.value }); setErrors({ ...errors, certificateType: "" }); }}
            >
              {PHASE2_CERTIFICATE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
            {errors.certificateType && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.certificateType}</span>}
          </div>

          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Purpose / Reason *</label>
            <Select
              value={form.purpose}
              onChange={(e) => { setForm({ ...form, purpose: e.target.value }); setErrors({ ...errors, purpose: "" }); }}
            >
              <option value="">Select purpose...</option>
              {CERTIFICATE_PURPOSE_OPTIONS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Select>
            {errors.purpose && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.purpose}</span>}
          </div>

          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Required Date *</label>
            <Input
              type="date"
              value={form.requiredDate}
              onChange={(e) => { setForm({ ...form, requiredDate: e.target.value }); setErrors({ ...errors, requiredDate: "" }); }}
            />
            {errors.requiredDate && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.requiredDate}</span>}
          </div>
        </div>

        {form.purpose === "Other" && (
          <div style={{ display: "grid", gap: 5 }}>
            <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Specify Purpose *</label>
            <Input
              value={form.customPurpose}
              placeholder="Enter reason for requesting this certificate"
              onChange={(e) => { setForm({ ...form, customPurpose: e.target.value }); setErrors({ ...errors, customPurpose: "" }); }}
            />
            {errors.customPurpose && <span style={{ fontSize: 11.5, color: "#dc2626" }}>{errors.customPurpose}</span>}
          </div>
        )}

        <div style={{ display: "grid", gap: 5 }}>
          <label style={{ fontSize: 12.5, fontWeight: 650, color: "#334155" }}>Additional Remarks</label>
          <textarea
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            placeholder="Optional notes for the school office"
            style={{ width: "100%", minHeight: 82, border: "1px solid #cbd5e1", borderRadius: 9, padding: "9px 12px", font: "inherit", fontSize: 13, resize: "vertical", outline: "none" }}
          />
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid #edf2f7" }}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => { setForm({ certificateType: "BONAFIDE", purpose: "", customPurpose: "", requiredDate: "", remarks: "" }); setErrors({}); }}
          >
            Reset
          </Button>
          <Button type="submit" variant="primary" icon={<Send size={14} />}>
            Submit Request
          </Button>
        </div>
      </form>

      {/* Request History Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, fontSize: 16, color: "#17365d", display: "flex", alignItems: "center", gap: 8 }}>
            <ClipboardList size={18} color="#6d28d9" />
            Request History
          </h2>
          <span style={{ fontSize: 12.5, color: "#64748b" }}>{requests.length} request{requests.length === 1 ? "" : "s"}</span>
        </div>

        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 740, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {["Request ID", "Certificate Type", "Purpose", "Required Date", "Submitted", "Status", "Remarks"].map((h) => (
                  <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const tone = statusTone(r.status);
                return (
                  <tr key={r.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "11px 12px", fontWeight: 700, color: "#1d4ed8", whiteSpace: "nowrap" }}>{r.id}</td>
                    <td style={{ padding: "11px 12px", fontWeight: 650, color: "#17365d" }}>{r.certificateLabel}</td>
                    <td style={{ padding: "11px 12px", color: "#334155" }}>{r.purpose}</td>
                    <td style={{ padding: "11px 12px", color: "#475569", whiteSpace: "nowrap" }}>{formatPhase2Date(r.requiredDate)}</td>
                    <td style={{ padding: "11px 12px", color: "#64748b", whiteSpace: "nowrap" }}>{formatPhase2Date(r.submittedDate)}</td>
                    <td style={{ padding: "11px 12px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 9px", borderRadius: 999, fontSize: 11.5, fontWeight: 700, background: tone.bg, border: `1px solid ${tone.border}`, color: tone.color, whiteSpace: "nowrap" }}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ padding: "11px 12px", color: "#64748b", maxWidth: 220 }}>{r.remarks || "—"}</td>
                  </tr>
                );
              })}
              {requests.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "#64748b" }}>No certificate requests submitted yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confirmation Dialog */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm certificate request"
          onClick={(e) => { if (e.target === e.currentTarget) setConfirmOpen(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}
        >
          <div style={{ width: "min(100%, 460px)", background: "#fff", borderRadius: 14, padding: 22, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "#17365d" }}>Confirm Demo Request</h3>
              <button type="button" onClick={() => setConfirmOpen(false)} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "#475569", lineHeight: 1.5 }}>
              Submit a <strong>demo</strong> request for <strong>{selectedTypeLabel}</strong> for <strong>{student.studentName}</strong> ({student.className}-{student.section})?
            </p>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: 12, fontSize: 12.5, color: "#334155", display: "grid", gap: 4, marginBottom: 16 }}>
              <div><strong>Purpose:</strong> {form.purpose === "Other" ? form.customPurpose : form.purpose}</div>
              <div><strong>Required Date:</strong> {formatPhase2Date(form.requiredDate)}</div>
              {form.remarks && <div><strong>Remarks:</strong> {form.remarks}</div>}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button variant="primary" icon={<CheckCircle2 size={14} />} onClick={confirmSubmit}>Confirm Submit</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
