import React, { useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, CheckCircle2, ChevronDown, ClipboardList, Clock3, Download, FileSpreadsheet, FileText, RotateCcw, UsersRound } from "lucide-react";
import * as XLSX from "xlsx";
import { Button } from "../components/ui/index.js";
import { getClassCapacityData } from "../data/classCapacityStore.js";
import { getDemoApplications, subscribeDemoStoreChange, syncDemoStoreWithServer } from "../data/demoApplicationStore.js";
import { sanitizeExcelText } from "../utils/enquiryUtils.js";

const labelStyle = { display: "block", marginBottom: 6, color: "var(--text-secondary)", fontSize: 12, fontWeight: 600 };
const selectStyle = { width: "100%", minWidth: 150, height: 40, padding: "0 11px", border: "1px solid var(--border)", borderRadius: 8, background: "var(--surface)", color: "var(--text-primary)" };

function applicationMatchesYear(application, year) {
  if (application.academicYearId) return String(application.academicYearId) === String(year.id);
  if (application.academicYear) return String(application.academicYear) === String(year.name);
  return true;
}

function hasRejectedDocument(application) {
  return (application.documents || []).some((document) =>
    [document.status, document.reviewStatus].some((status) => String(status || "").toLowerCase() === "rejected")
  ) || ["AWAITING_REUPLOAD", "DOCUMENTS_REJECTED", "RETURNED_FOR_DOCUMENTS"].includes(String(application.status || "").toUpperCase());
}

function getStatusCounts(applications) {
  const confirmed = applications.filter((application) => String(application.status).toUpperCase() === "CONFIRMED").length;
  return {
    total: applications.length,
    registered: applications.filter((application) => String(application.status).toUpperCase() === "REGISTERED").length,
    approved: applications.filter((application) => String(application.status).toUpperCase() === "APPROVED").length,
    confirmed,
    pending: Math.max(0, applications.length - confirmed),
    underReview: applications.filter((application) => String(application.status).toUpperCase() === "UNDER_REVIEW").length,
    waitingList: applications.filter((application) => String(application.status).toUpperCase() === "WAITLISTED").length,
    awaitingReupload: applications.filter(hasRejectedDocument).length,
  };
}

function Metric({ label, value, Icon, tone = "blue" }) {
  const palette = {
    blue: ["#edf4ff", "#3972b5"],
    green: ["#eaf7ef", "#38885b"],
    amber: ["#fff6e8", "#a87927"],
    purple: ["#f2efff", "#715bb5"],
  }[tone];
  return <article className="ps-card" style={{ padding: 17, minWidth: 0 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
      <span style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 600 }}>{label}</span>
      <span style={{ width: 32, height: 32, borderRadius: 9, display: "grid", placeItems: "center", background: palette[0], color: palette[1] }}><Icon size={16} /></span>
    </div>
    <strong style={{ display: "block", marginTop: 10, fontSize: 25, lineHeight: 1, color: "var(--heading)", fontVariantNumeric: "tabular-nums" }}>{value.toLocaleString("en-IN")}</strong>
  </article>;
}

export default function SeatAvailabilityPage({ years = [], activeYearId = "", activeBranchId = "" }) {
  const [yearId, setYearId] = useState(activeYearId);
  const [classId, setClassId] = useState("");
  const [classes, setClasses] = useState(getClassCapacityData);
  const [applications, setApplications] = useState(getDemoApplications);
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef(null);

  useEffect(() => {
    if (!exportOpen) return;
    function handleOutsideClick(event) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target)) {
        setExportOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [exportOpen]);

  useEffect(() => {
    if (activeYearId) setYearId(activeYearId);
  }, [activeYearId]);

  useEffect(() => {
    setClassId("");
  }, [yearId, activeBranchId]);

  useEffect(() => {
    syncDemoStoreWithServer();
    return subscribeDemoStoreChange(() => setApplications(getDemoApplications()));
  }, []);

  useEffect(() => {
    const onStorage = (event) => {
      if (!event.key || event.key === "ps_demo_class_capacities_v1") setClasses(getClassCapacityData());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const selectedYear = years.find((year) => String(year.id) === String(yearId)) || years.find((year) => year.isActive) || years[0];
  const scopedClasses = useMemo(() => classes.filter((item) =>
    (!selectedYear || String(item.academicYearId || "") === String(selectedYear.id)) &&
    (!activeBranchId || String(item.branchId || "") === String(activeBranchId))
  ), [classes, selectedYear, activeBranchId]);

  const rows = useMemo(() => scopedClasses
    .filter((item) => !classId || String(item.id) === String(classId))
    .flatMap((item) => {
      const sections = item.sections || [];
      if (!sections.length) return [];
      const classApplications = applications.filter((application) =>
        String(application.className || "").trim().toLowerCase() === String(item.className || item.name || "").trim().toLowerCase() &&
        applicationMatchesYear(application, selectedYear || {})
      );
      const counts = getStatusCounts(classApplications);
      const capacity = sections.reduce((sum, section) => sum + Number(section.seatLimit ?? section.capacity ?? 0), 0);
      const enrolled = sections.reduce((sum, section) => sum + Number(section.enrolledCount ?? section.enrolled ?? 0), 0);
      return [{
        id: `${item.id}-all`,
        classId: item.id,
        className: item.className || item.name,
        sectionLabel: sections.map((section) => String(section.sectionName || section.name || "")).filter(Boolean).join(", ") || "No sections configured",
        sectionNames: sections.map((section) => String(section.sectionName || section.name || "")),
        capacity,
        enrolled,
        available: Math.max(0, capacity - Math.max(enrolled, counts.confirmed)),
        applications: classApplications,
        ...counts,
      }];
    }), [scopedClasses, classId, applications, selectedYear]);

  const totals = useMemo(() => rows.reduce((sum, row) => ({
    capacity: sum.capacity + row.capacity,
    applications: sum.applications + row.total,
    confirmed: sum.confirmed + row.confirmed,
    pending: sum.pending + row.pending,
    available: sum.available + row.available,
  }), { capacity: 0, applications: 0, confirmed: 0, pending: 0, available: 0 }), [rows]);

  const selectedClassName = classId
    ? scopedClasses.find((item) => String(item.id) === String(classId))?.className || "Selected Class"
    : "All Classes";

  function exportExcel() {
    setExportOpen(false);
    const currentDate = new Date();
    const dateLabel = currentDate.toLocaleDateString("en-IN");
    const fileDate = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(currentDate.getDate()).padStart(2, "0")}`;
    const makeText = (value) => ({ t: "s", v: sanitizeExcelText(value) });
    const sheetRows = [
      [makeText("Academic Year:"), makeText(selectedYear?.name || "All Academic Years")],
      [makeText("Class:"), makeText(selectedClassName)],
      [makeText("Date:"), makeText(dateLabel)],
      [],
      ["Class", "Sections", "Capacity", "Applications", "Registered", "Approved", "Confirmed", "Pending", "Under Review", "Waiting List", "Awaiting Re-upload", "Available Seats"].map(makeText),
      ...rows.map((row) => [
        makeText(row.className),
        makeText(row.sectionLabel),
        row.capacity,
        row.total,
        row.registered,
        row.approved,
        row.confirmed,
        row.pending,
        row.underReview,
        row.waitingList,
        row.awaitingReupload,
        row.available,
      ]),
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(sheetRows);
    worksheet["!cols"] = [
      { wch: 20 }, { wch: 20 }, { wch: 12 }, { wch: 14 }, { wch: 13 }, { wch: 12 },
      { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 15 }, { wch: 23 }, { wch: 16 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Seat Statistics");
    const safePart = (value) => String(value || "all").trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "").toLowerCase() || "all";
    XLSX.writeFile(workbook, `${safePart(selectedYear?.name || "all_years")}_${safePart(selectedClassName)}_seat_availability_${fileDate}.xlsx`);
  }

  function exportPdf() {
    setExportOpen(false);
    if (!rows.length) return;
    const esc = (v) =>
      String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const rowsHtml = rows
      .map(
        (r) => `<tr>
          <td><strong>${esc(r.className)}</strong><br><span style="color:#64748b;font-size:10.5px">Section ${esc(r.sectionLabel)}</span></td>
          <td style="text-align:center">${r.capacity}</td>
          <td style="text-align:center">${r.total}</td>
          <td style="text-align:center">${r.registered}</td>
          <td style="text-align:center">${r.approved}</td>
          <td style="text-align:center">${r.confirmed}</td>
          <td style="text-align:center">${r.pending}</td>
          <td style="text-align:center">${r.underReview}</td>
          <td style="text-align:center">${r.waitingList}</td>
          <td style="text-align:center">${r.awaitingReupload}</td>
          <td style="text-align:center;font-weight:700;color:#15803d">${r.available}</td>
        </tr>`
      )
      .join("");
    const win = window.open("", "_blank", "width=1000,height=700");
    if (!win) return;
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Seat Availability & Statistics</title><style>
      body{font:12.5px/1.45 Arial,sans-serif;color:#1e293b;margin:24px;background:#fff}
      h1{margin:0;font-size:19px;color:#142d4e}
      .meta{font-size:12px;color:#64748b;margin:4px 0 16px}
      .cards{display:flex;gap:10px;margin-bottom:16px}
      .card{flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:9px 11px}
      .card small{display:block;color:#64748b;font-size:10.5px}
      .card strong{font-size:17px;color:#142d4e}
      table{width:100%;border-collapse:collapse;font-size:11.5px}
      th,td{border:1px solid #cbd5e1;padding:7px 8px}
      th{background:#f1f5f9;color:#142d4e;text-align:center;font-size:10.5px}
      th:first-child{text-align:left}
      .foot{margin-top:14px;font-size:11px;color:#64748b}
      @media print{body{margin:10mm}}
    </style></head><body>
      <h1>Seat Availability &amp; Statistics</h1>
      <div class="meta">Academic Year: ${esc(selectedYear?.name || "All Academic Years")} · Class: ${esc(selectedClassName)} · Date: ${esc(new Date().toLocaleDateString("en-IN"))}</div>
      <div class="cards">
        <div class="card"><small>Total Capacity</small><strong>${totals.capacity}</strong></div>
        <div class="card"><small>Total Applications</small><strong>${totals.applications}</strong></div>
        <div class="card"><small>Confirmed Admissions</small><strong>${totals.confirmed}</strong></div>
        <div class="card"><small>Pending Admissions</small><strong>${totals.pending}</strong></div>
        <div class="card"><small>Available Seats</small><strong>${totals.available}</strong></div>
      </div>
      <table><thead><tr>
        <th>Class / Section</th><th>Capacity</th><th>Applications</th><th>Registered</th><th>Approved</th><th>Confirmed</th><th>Pending</th><th>Under Review</th><th>Waiting List</th><th>Awaiting Re-upload</th><th>Available</th>
      </tr></thead><tbody>${rowsHtml}</tbody></table>
      <div class="foot">PowerStudent ERP · Seat Availability &amp; Statistics Report</div>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    win.document.close();
  }

  return <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
    <header className="page-heading" style={{ marginBottom: 0 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Seat Availability &amp; Statistics
        </h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 13.5 }}>
          Review class capacity and admission progress for the selected academic year.
        </p>
      </div>
      <div ref={exportMenuRef} style={{ position: "relative" }}>
        <Button
          variant="primary"
          size="md"
          icon={<Download size={15} />}
          disabled={!rows.length}
          onClick={() => setExportOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={exportOpen}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            Export
            <ChevronDown size={14} />
          </span>
        </Button>
        {exportOpen && (
          <div
            role="menu"
            style={{
              position: "absolute",
              right: 0,
              top: "calc(100% + 6px)",
              minWidth: 185,
              background: "#ffffff",
              border: "1px solid var(--border)",
              borderRadius: 10,
              boxShadow: "var(--shadow-lg)",
              padding: 6,
              zIndex: 40,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <button
              type="button"
              role="menuitem"
              onClick={exportExcel}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 9, padding: "9px 11px", border: 0, borderRadius: 7, background: "transparent", color: "var(--heading)", fontSize: 13.5, fontWeight: 500, cursor: "pointer", textAlign: "left" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <FileSpreadsheet size={16} style={{ color: "var(--success)" }} />
              Export as Excel
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={exportPdf}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 9, padding: "9px 11px", border: 0, borderRadius: 7, background: "transparent", color: "var(--heading)", fontSize: 13.5, fontWeight: 500, cursor: "pointer", textAlign: "left" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <FileText size={16} style={{ color: "var(--danger)" }} />
              Export as PDF
            </button>
          </div>
        )}
      </div>
    </header>

    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 12 }} aria-label="Seat and admission totals">
      <Metric label="Total Capacity" value={totals.capacity} Icon={UsersRound} />
      <Metric label="Total Applications" value={totals.applications} Icon={ClipboardList} tone="purple" />
      <Metric label="Confirmed Admissions" value={totals.confirmed} Icon={CheckCircle2} tone="green" />
      <Metric label="Pending Admissions" value={totals.pending} Icon={Clock3} tone="amber" />
      <Metric label="Available Seats" value={totals.available} Icon={BarChart3} tone="green" />
    </section>

    <section className="ps-card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, padding: 16 }} aria-label="Report filters">
      <label><span style={labelStyle}>Academic Year</span><select style={selectStyle} value={selectedYear?.id || ""} onChange={(event) => setYearId(event.target.value)}>{years.map((year) => <option key={year.id} value={year.id}>{year.name}{year.isActive ? " · Active" : ""}</option>)}</select></label>
      <label><span style={labelStyle}>Class</span><select style={selectStyle} value={classId} onChange={(event) => setClassId(event.target.value)}><option value="">All classes</option>{scopedClasses.map((item) => <option key={item.id} value={item.id}>{item.className || item.name}</option>)}</select></label>
    </section>

    <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, padding: "16px 18px", borderBottom: "1px solid var(--border)" }}>
        <div><h2 style={{ margin: 0, fontSize: 16, color: "var(--heading)" }}>Class-wise admission summary</h2><p style={{ margin: "4px 0 0", color: "var(--text-secondary)", fontSize: 12 }}>{selectedYear?.name || "Selected year"} · Capacity and application status</p></div>
        <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{rows.length} class{rows.length === 1 ? "" : "es"}</span>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 1040, borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr style={{ background: "var(--surface-secondary, #f8fafc)" }}>{["Class / Section", "Capacity", "Applications", "Registered", "Approved", "Confirmed", "Pending", "Under Review", "Waiting List", "Awaiting Re-upload", "Available"].map((label) => <th key={label} style={{ padding: "12px 10px", borderBottom: "1px solid var(--border)", color: "var(--text-secondary)", textAlign: label === "Class / Section" ? "left" : "center", whiteSpace: "nowrap", fontWeight: 700 }}>{label}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row.id}>
            <td style={{ padding: "13px 10px", borderBottom: "1px solid var(--border)", color: "var(--heading)" }}><strong>{row.className}</strong><div style={{ marginTop: 3, color: "var(--text-secondary)", fontSize: 11 }}>Section {row.sectionLabel}</div></td>
            {[row.capacity, row.total, row.registered, row.approved, row.confirmed, row.pending, row.underReview, row.waitingList, row.awaitingReupload, row.available].map((value, index) => <td key={`${row.id}-${index}`} style={{ padding: "13px 8px", borderBottom: "1px solid var(--border)", textAlign: "center", color: index === 9 ? "var(--success, #21845b)" : "var(--text-primary)", fontWeight: index === 9 ? 700 : 500, fontVariantNumeric: "tabular-nums" }}>{value}</td>)}
          </tr>)}
          {!rows.length && <tr><td colSpan={11} style={{ padding: 34, textAlign: "center", color: "var(--text-secondary)" }}>No class capacity was found for these filters. Add classes and section seat limits in Classes &amp; Sections.</td></tr>}</tbody>
        </table>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "12px 18px", color: "var(--text-secondary)", fontSize: 11 }}><RotateCcw size={13} /> Illustrative figures. Pending means applications not yet confirmed. Available seats use the greater of configured enrolled seats or confirmed applications.</div>
    </section>

  </div>;
}
