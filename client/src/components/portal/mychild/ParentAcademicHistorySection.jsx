import React, { useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Eye,
  GraduationCap,
  Layers,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { Button, Input, Select } from "../../ui/index.js";
import {
  ACADEMIC_HISTORY_RECORDS,
  resolvePhase5Student,
} from "../../../data/studentPhase5DemoStore.js";

export default function ParentAcademicHistorySection({
  selectedApp = null,
  studentSession = null,
}) {
  const student = useMemo(() => resolvePhase5Student(selectedApp, studentSession), [selectedApp, studentSession]);
  const [yearFilter, setYearFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ACADEMIC_HISTORY_RECORDS.filter((r) => {
      if (yearFilter !== "ALL" && r.academicYear !== yearFilter) return false;
      if (q && !`${r.academicYear} Class ${r.className} ${r.section} ${r.promotionStatus} ${r.classTeacher}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [yearFilter, search]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          My Child / <strong style={{ color: "#17365d" }}>Academic History</strong>
        </div>
        <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)" }}>Academic History</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
          Year-wise progression for {student.studentName} ({student.admissionNo}).
        </p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
        {[
          { label: "Current Academic Year", value: student.academicYear, color: "#1d4ed8", bg: "#eff6ff", Icon: Calendar },
          { label: "Current Class", value: `Class ${student.className}`, color: "#6d28d9", bg: "#f5f3ff", Icon: GraduationCap },
          { label: "Current Section", value: student.section, color: "#0891b2", bg: "#ecfeff", Icon: Layers },
          { label: "Previous Academic Years", value: String(ACADEMIC_HISTORY_RECORDS.filter((r) => !r.isCurrent).length), color: "#15803d", bg: "#f0fdf4", Icon: CheckCircle2 },
        ].map(({ label, value, color, bg, Icon }) => (
          <div key={label} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "#64748b" }}>{label}</div>
              <div style={{ fontSize: 21, fontWeight: 750, color: "#17365d", marginTop: 2 }}>{value}</div>
            </div>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: bg, color, display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Icon size={18} />
            </div>
          </div>
        ))}
      </div>

      {/* Academic Journey Timeline */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
        <h2 style={{ margin: "0 0 14px", fontSize: 15.5, color: "#17365d" }}>Academic Progression Timeline</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          {ACADEMIC_HISTORY_RECORDS.slice().reverse().map((r) => (
            <div
              key={r.id}
              style={{
                border: `1.5px solid ${r.isCurrent ? "#2563eb" : "#e2e8f0"}`,
                background: r.isCurrent ? "#eff6ff" : "#f8fafc",
                borderRadius: 12,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 5,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <strong style={{ fontSize: 14, color: "#17365d" }}>{r.academicYear}</strong>
                {r.isCurrent ? (
                  <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#2563eb", color: "#fff" }}>Current</span>
                ) : (
                  <span style={{ fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#dcfce7", color: "#15803d" }}>Completed</span>
                )}
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: r.isCurrent ? "#1d4ed8" : "#334155" }}>
                Class {r.className} – Section {r.section}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>Roll No: {r.rollNo} · {r.promotionStatus}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Filters & History Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search year, class, teacher..." style={{ paddingLeft: 32 }} />
          </div>
          <Select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="ALL">All Academic Years</option>
            {ACADEMIC_HISTORY_RECORDS.map((r) => <option key={r.id} value={r.academicYear}>{r.academicYear}</option>)}
          </Select>
          {(search || yearFilter !== "ALL") && (
            <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setYearFilter("ALL"); }}>Reset</Button>
          )}
        </div>

        <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 740, borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.03em" }}>
                {["Academic Year", "Class", "Section", "Roll Number", "Academic Status", "Promotion Status", "Action"].map((h) => (
                  <th key={h} style={{ padding: "11px 12px", borderBottom: "1px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} style={{ borderBottom: "1px solid #f1f5f9", background: r.isCurrent ? "#f8fbff" : "#fff" }}>
                  <td style={{ padding: "11px 12px", fontWeight: 700, color: "#17365d", whiteSpace: "nowrap" }}>
                    {r.academicYear} {r.isCurrent && <span style={{ marginLeft: 5, fontSize: 10, padding: "2px 6px", borderRadius: 99, background: "#dbeafe", color: "#1d4ed8" }}>Current</span>}
                  </td>
                  <td style={{ padding: "11px 12px", color: "#334155" }}>Class {r.className}</td>
                  <td style={{ padding: "11px 12px", color: "#334155" }}>{r.section}</td>
                  <td style={{ padding: "11px 12px", color: "#475569" }}>{r.rollNo}</td>
                  <td style={{ padding: "11px 12px" }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: r.isCurrent ? "#eff6ff" : "#f0fdf4", color: r.isCurrent ? "#1d4ed8" : "#15803d" }}>
                      {r.academicStatus}
                    </span>
                  </td>
                  <td style={{ padding: "11px 12px", color: "#334155" }}>{r.promotionStatus}</td>
                  <td style={{ padding: "11px 12px" }}>
                    <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setDetail(r)}>View</Button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "#64748b" }}>No academic history records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {detail && (
        <div role="dialog" aria-modal="true" onClick={() => setDetail(null)} style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(15,23,42,.45)", display: "grid", placeItems: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(100%, 480px)", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 24px 60px rgba(15,23,42,.25)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: "#17365d" }}>Academic Record · {detail.academicYear}</h2>
              <button type="button" onClick={() => setDetail(null)} aria-label="Close" style={{ border: 0, background: "#f1f5f9", borderRadius: 7, padding: 6, cursor: "pointer" }}><X size={16} /></button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
              {[
                ["Class & Section", `Class ${detail.className}-${detail.section}`],
                ["Roll Number", detail.rollNo],
                ["Academic Status", detail.academicStatus],
                ["Promotion Status", detail.promotionStatus],
                ["Class Teacher", detail.classTeacher],
                ["Attendance %", detail.attendancePct],
              ].map(([label, val]) => (
                <div key={label} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: "9px 11px" }}>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#17365d" }}>{val}</div>
                </div>
              ))}
            </div>
            <p style={{ margin: "12px 0 16px", fontSize: 13, color: "#475569" }}><strong>Remarks:</strong> {detail.remarks}</p>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="primary" onClick={() => setDetail(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
