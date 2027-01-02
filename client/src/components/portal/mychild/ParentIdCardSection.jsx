import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Download,
  Printer,
  RefreshCw,
  School,
} from "lucide-react";
import { Button } from "../../ui/index.js";
import {
  formatPhase5Date,
  resolvePhase5Student,
} from "../../../data/studentPhase5DemoStore.js";

function openIdCardPrint(student) {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const initials = String(student.studentName || "RS").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const html = `<!doctype html><html><head><meta charset="utf-8"/><title>Student ID Card - ${esc(student.studentName)} (DEMO)</title>
  <style>
    @page{size:A4 portrait;margin:16mm}
    body{font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;align-items:center;gap:18px;margin:0;color:#1e293b}
    .note{background:#fef3c7;color:#92400e;border:1px solid #fcd34d;padding:6px 12px;font-size:11px;font-weight:700;border-radius:6px}
    .card{width:85.6mm;height:54mm;border:1.5px solid #17365d;border-radius:3mm;overflow:hidden;display:flex;flex-direction:column;box-sizing:border-box;background:#fff}
    .hdr{background:#17365d;color:#fff;padding:2.4mm 3.5mm;display:flex;justify-content:space-between;align-items:center}
    .hdr strong{font-size:8.5pt}.hdr small{font-size:5.5pt;display:block;opacity:.85}
    .body{flex:1;padding:3mm 3.5mm;display:flex;gap:3mm;align-items:center}
    .photo{width:19mm;height:23mm;border-radius:1.8mm;border:1px solid #2563eb;background:#eff6ff;color:#17365d;display:grid;place-items:center;font-weight:800;font-size:12pt;flex:none;overflow:hidden}
    .photo img{width:100%;height:100%;object-fit:cover}
    .fields{font-size:6.2pt;line-height:1.45;flex:1}
    .fields h3{margin:0 0 1mm;font-size:8.5pt;color:#17365d}
    .foot{background:#eff6ff;border-top:1px solid #bfdbfe;padding:1.4mm 3.5mm;font-size:5.5pt;color:#1e40af;display:flex;justify-content:space-between;font-weight:700}
    .back{padding:3.5mm;font-size:6.2pt;line-height:1.55;display:flex;flex-direction:column;justify-content:space-between;flex:1}
  </style></head><body>
    <div class="note">DEMO STUDENT ID CARD PREVIEW (85.6 × 54 mm) — Not an officially issued card</div>
    <div class="card">
      <div class="hdr"><div><strong>${esc(student.schoolName)}</strong><small>${esc(student.branchName)} · Academic Year ${esc(student.academicYear)}</small></div><span style="font-size:6pt;font-weight:700">ID CARD</span></div>
      <div class="body">
        <div class="photo">${student.photoUrl ? `<img src="${esc(student.photoUrl)}" alt=""/>` : esc(initials)}</div>
        <div class="fields">
          <h3>${esc(student.studentName)}</h3>
          <div><strong>Admission No:</strong> ${esc(student.admissionNo)}</div>
          <div><strong>Class & Section:</strong> Class ${esc(student.className)}-${esc(student.section)} · <strong>Roll:</strong> ${esc(student.rollNo)}</div>
          <div><strong>DOB:</strong> ${esc(formatPhase5Date(student.dob))} · <strong>Blood Group:</strong> ${esc(student.bloodGroup)}</div>
          <div><strong>Parent Contact:</strong> ${esc(student.parentContact)}</div>
        </div>
      </div>
      <div class="foot"><span>STUDENT IDENTITY CARD</span><span>Valid Until: ${esc(formatPhase5Date(student.cardValidUntil))}</span></div>
    </div>
    <div class="card">
      <div class="hdr"><strong>${esc(student.schoolName)}</strong><span style="font-size:6pt">BACK SIDE</span></div>
      <div class="back">
        <div>
          <div><strong>Parent / Guardian:</strong> ${esc(student.fatherName)}</div>
          <div><strong>Address:</strong> ${esc(student.address)}, ${esc(student.city)}, ${esc(student.state)} - ${esc(student.pinCode)}</div>
          <div><strong>School Address:</strong> ${esc(student.schoolAddress)}</div>
          <div><strong>School Contact:</strong> ${esc(student.schoolContact)}</div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;border-top:1px dashed #cbd5e1;padding-top:2mm">
          <span style="font-size:5.3pt;color:#64748b">If found, please return to the school office.</span>
          <strong style="color:#17365d">Principal Signature</strong>
        </div>
      </div>
    </div>
    <script>window.onload=function(){window.print();};</script>
  </body></html>`;
  const win = window.open("", "_blank", "width=760,height=720");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}

export default function ParentIdCardSection({
  selectedApp = null,
  studentSession = null,
  onToast,
}) {
  const student = useMemo(() => resolvePhase5Student(selectedApp, studentSession), [selectedApp, studentSession]);
  const [side, setSide] = useState("FRONT"); // FRONT | BACK

  const initials = String(student.studentName || "RS")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  function handlePrint() {
    const ok = openIdCardPrint(student);
    if (!ok) onToast?.("Please allow pop-ups to print or download the demo ID card.", "error");
    else onToast?.("Opened demo ID card print preview (85.6 × 54 mm).");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          My Child / <strong style={{ color: "#17365d" }}>ID Card</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Student ID Card</h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Preview front and back sides of your demo ID card (standard 85.6 × 54 mm format).
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="secondary" icon={<RefreshCw size={14} />} onClick={() => setSide((s) => (s === "FRONT" ? "BACK" : "FRONT"))}>
              Flip to {side === "FRONT" ? "Back" : "Front"}
            </Button>
            <Button variant="secondary" icon={<Download size={14} />} onClick={handlePrint}>
              Download Demo
            </Button>
            <Button variant="primary" icon={<Printer size={14} />} onClick={handlePrint}>
              Print ID Card
            </Button>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "flex-start", gap: 9, padding: "11px 14px", borderRadius: 10, background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: 12.5 }}>
        <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>Demo ID Card preview only:</strong> Layout and fields follow the Admin ID Card Format Designer (85.6 × 54 mm). This is not an officially issued ID card.
        </span>
      </div>

      {/* Controls */}
      <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
        {["FRONT", "BACK"].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSide(s)}
            style={{
              padding: "7px 20px",
              borderRadius: 999,
              border: "1px solid #cbd5e1",
              background: side === s ? "#2563eb" : "#fff",
              color: side === s ? "#fff" : "#334155",
              fontSize: 13,
              fontWeight: 650,
              cursor: "pointer",
            }}
          >
            {s === "FRONT" ? "Front Side" : "Back Side"}
          </button>
        ))}
      </div>

      {/* Card Preview */}
      <div style={{ display: "flex", justifyContent: "center", padding: "14px 0" }}>
        {side === "FRONT" ? (
          <div style={{ width: "min(100%, 440px)", aspectRatio: "85.6 / 54", borderRadius: 16, overflow: "hidden", border: "2px solid #17365d", boxShadow: "0 18px 40px rgba(23,54,93,.18)", background: "#fff", display: "flex", flexDirection: "column" }}>
            <div style={{ background: "linear-gradient(135deg, #17365d, #1e40af)", color: "#fff", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: "rgba(255,255,255,.18)", display: "grid", placeItems: "center" }}>
                  <School size={18} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.1 }}>{student.schoolName}</div>
                  <div style={{ fontSize: 10.5, opacity: 0.85 }}>{student.branchName} · {student.academicYear}</div>
                </div>
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "rgba(255,255,255,.18)" }}>DEMO</span>
            </div>

            <div style={{ flex: 1, padding: "14px 16px", display: "flex", gap: 14, alignItems: "center" }}>
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.studentName} style={{ width: 88, height: 108, borderRadius: 10, objectFit: "cover", border: "2px solid #2563eb", flexShrink: 0 }} />
              ) : (
                <div style={{ width: 88, height: 108, borderRadius: 10, background: "#eff6ff", border: "2px solid #2563eb", color: "#17365d", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 800, flexShrink: 0 }}>
                  {initials}
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 4, fontSize: 12, color: "#334155" }}>
                <div style={{ fontSize: 16.5, fontWeight: 800, color: "#17365d", marginBottom: 2 }}>{student.studentName}</div>
                <div><strong>Admission No:</strong> {student.admissionNo}</div>
                <div><strong>Class / Sec:</strong> Class {student.className}-{student.section} · <strong>Roll:</strong> {student.rollNo}</div>
                <div><strong>DOB:</strong> {formatPhase5Date(student.dob)}</div>
                <div><strong>Blood Group:</strong> <span style={{ color: "#dc2626", fontWeight: 750 }}>{student.bloodGroup}</span></div>
                <div><strong>Contact:</strong> {student.parentContact}</div>
              </div>
            </div>

            <div style={{ background: "#eff6ff", borderTop: "1px solid #bfdbfe", padding: "7px 16px", display: "flex", justifyContent: "space-between", fontSize: 10.5, fontWeight: 700, color: "#1e40af" }}>
              <span>STUDENT IDENTITY CARD</span>
              <span>Valid Until: {formatPhase5Date(student.cardValidUntil)}</span>
            </div>
          </div>
        ) : (
          <div style={{ width: "min(100%, 440px)", aspectRatio: "85.6 / 54", borderRadius: 16, overflow: "hidden", border: "2px solid #17365d", boxShadow: "0 18px 40px rgba(23,54,93,.18)", background: "#fff", display: "flex", flexDirection: "column" }}>
            <div style={{ background: "#17365d", color: "#fff", padding: "11px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 13.5 }}>{student.schoolName}</strong>
              <span style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.85 }}>BACK SIDE</span>
            </div>
            <div style={{ flex: 1, padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between", fontSize: 12.5, color: "#334155", lineHeight: 1.55 }}>
              <div style={{ display: "grid", gap: 6 }}>
                <div><strong>Parent / Guardian:</strong> {student.fatherName}</div>
                <div><strong>House:</strong> {student.houseName}</div>
                <div><strong>Student Address:</strong> {student.address}, {student.city}, {student.state} – {student.pinCode}</div>
                <div><strong>School Address:</strong> {student.schoolAddress}</div>
                <div><strong>School Contact:</strong> {student.schoolContact}</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: "1px dashed #cbd5e1", paddingTop: 10 }}>
                <span style={{ fontSize: 10.5, color: "#64748b" }}>If found, please return to the school office.</span>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: "#17365d", borderTop: "1px solid #17365d", paddingTop: 3 }}>Principal Signature</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
