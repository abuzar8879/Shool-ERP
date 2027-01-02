import React, { useMemo, useState } from "react";
import { Eye, RotateCcw, Search } from "lucide-react";
import { Button, Input, Select, StatusBadge } from "../../ui/index.js";
import {
  EXAM_EVENTS,
  EXAM_TYPE_OPTIONS,
  canViewExamPage,
  deriveExamStatus,
} from "../../../data/studentPhase7DemoStore.js";

function statusTone(status) {
  if (status === "Completed") return "success";
  if (status === "Scheduled") return "blue";
  return "neutral";
}

/**
 * Shared first-screen list used identically across all 4 Examination & Results pages:
 * Filters: Academic Year, Exam Type, Search, Reset
 * Table: Exam Name | Code | Academic Year | Class | Year | Month | Status | View
 */
export default function ExamEventListScreen({
  pageKey,
  pageTitle,
  pageSubtitle,
  student,
  icon = null,
  onViewEvent,
}) {
  const [yearFilter, setYearFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const academicYears = useMemo(
    () => Array.from(new Set(EXAM_EVENTS.map((e) => e.academicYear))),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXAM_EVENTS.filter((e) => {
      if (yearFilter !== "ALL" && e.academicYear !== yearFilter) return false;
      if (typeFilter !== "ALL" && e.examType !== typeFilter) return false;
      if (
        q &&
        !`${e.examName} ${e.examCode} ${e.examMonth} ${e.examYear} ${e.status}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [yearFilter, typeFilter, search]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Examination &amp; Results / <strong style={{ color: "#17365d" }}>{pageTitle}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)", display: "flex", alignItems: "center", gap: 9 }}>
              {icon} {pageTitle}
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              {pageSubtitle} · {student.studentName} ({student.admissionNo}) · Class {student.className}-{student.section}
            </p>
          </div>
          <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 11px", borderRadius: 99, background: "#fef3c7", border: "1px solid #fcd34d", color: "#92400e" }}>
            Demo data
          </span>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 10, alignItems: "end" }}>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Academic Year
          <Select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="ALL">All Academic Years</option>
            {academicYears.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Exam Type
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="ALL">All Exam Types</option>
            {EXAM_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Search
          <div style={{ position: "relative" }}>
            <Search size={14} color="#94a3b8" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Exam name or code..."
              style={{ paddingLeft: 32 }}
            />
          </div>
        </label>
        <div>
          <Button
            variant="secondary"
            icon={<RotateCcw size={13} />}
            onClick={() => { setYearFilter("ALL"); setTypeFilter("ALL"); setSearch(""); }}
          >
            Reset
          </Button>
        </div>
      </div>

      {/* Consistent Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center", color: "#64748b" }}>No data found</div>
        ) : (
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 780, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                  {["Exam Name", "Code", "Academic Year", "Class", "Year", "Month", "Status", "View"].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "11px 12px",
                        borderBottom: "1px solid #e2e8f0",
                        textAlign: h === "View" ? "right" : "left",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((ev) => {
                  const status = deriveExamStatus(ev);
                  const allowed = canViewExamPage(pageKey, ev);
                  return (
                    <tr key={ev.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "11px 12px", fontWeight: 750, color: "#17365d" }}>{ev.examName}</td>
                      <td style={{ padding: "11px 12px", fontFamily: "ui-monospace, monospace", fontWeight: 600, color: "#475569" }}>{ev.examCode}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{ev.academicYear}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{ev.className}</td>
                      <td style={{ padding: "11px 12px" }}>{ev.examYear}</td>
                      <td style={{ padding: "11px 12px" }}>{ev.examMonth}</td>
                      <td style={{ padding: "11px 12px" }}>
                        <StatusBadge tone={statusTone(status)}>{status}</StatusBadge>
                      </td>
                      <td style={{ padding: "11px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                        {allowed ? (
                          <Button size="sm" variant="primary" icon={<Eye size={13} />} onClick={() => onViewEvent(ev)}>
                            View
                          </Button>
                        ) : (
                          <span style={{ color: "#94a3b8", fontWeight: 700, paddingRight: 10 }}>-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
