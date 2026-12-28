import React, { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Layers,
  Printer,
  RotateCcw,
  Search,
  Shield,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import {
  getEnrolledStudents,
  getStudentAcademicHistory,
  subscribeStudentStore,
} from "../data/studentDirectoryStore.js";
import { useHouseClubStore } from "../data/houseClubStore.js";
import { sanitizeExcelText } from "../utils/enquiryUtils.js";

const REPORT_TYPES = [
  {
    id: "MASTER",
    label: "Student Master",
    desc: "Core & extended profiles",
    filePrefix: "Student_Master_Report",
    Icon: Users,
  },
  {
    id: "CLASS_SECTION",
    label: "Class & Section",
    desc: "Section & roll allocation",
    filePrefix: "Class_Section_Report",
    Icon: Layers,
  },
  {
    id: "HOUSE_CLUB",
    label: "House & Club",
    desc: "House & club memberships",
    filePrefix: "House_Club_Report",
    Icon: Shield,
  },
  {
    id: "PROMOTION_TRANSFER",
    label: "Promotion & Transfer",
    desc: "Academic movement history",
    filePrefix: "Promotion_Transfer_Report",
    Icon: ArrowRightLeft,
  },
];

const COLUMNS_BY_REPORT = {
  MASTER: [
    { key: "admissionNo", label: "Admission No.", defaultOn: true, text: true, width: 15 },
    { key: "name", label: "Student Name", defaultOn: true, width: 22 },
    { key: "className", label: "Class", defaultOn: true, width: 12 },
    { key: "section", label: "Section", defaultOn: true, width: 10 },
    { key: "rollNo", label: "Roll No.", defaultOn: true, text: true, width: 10 },
    { key: "parentName", label: "Parent Name", defaultOn: true, width: 20 },
    { key: "status", label: "Status", defaultOn: true, width: 11 },
    { key: "dob", label: "Date of Birth", defaultOn: false, width: 14 },
    { key: "gender", label: "Gender", defaultOn: false, width: 10 },
    { key: "bloodGroup", label: "Blood Group", defaultOn: false, width: 13 },
    { key: "nationality", label: "Nationality", defaultOn: false, width: 13 },
    { key: "motherTongue", label: "Mother Tongue", defaultOn: false, width: 15 },
    { key: "fatherName", label: "Father Name", defaultOn: false, width: 18 },
    { key: "motherName", label: "Mother Name", defaultOn: false, width: 18 },
    { key: "guardianName", label: "Guardian Name", defaultOn: false, width: 18 },
    { key: "mobile", label: "Mobile Number", defaultOn: false, text: true, width: 15 },
    { key: "email", label: "Email Address", defaultOn: false, width: 24 },
    { key: "address", label: "Address", defaultOn: false, width: 26 },
    { key: "admissionDate", label: "Admission Date", defaultOn: false, width: 15 },
    { key: "academicYear", label: "Academic Year", defaultOn: false, width: 14 },
    { key: "branchName", label: "Branch", defaultOn: false, width: 16 },
    { key: "houseName", label: "House", defaultOn: false, width: 14 },
    { key: "clubNames", label: "Club Memberships", defaultOn: false, width: 24 },
  ],
  CLASS_SECTION: [
    { key: "admissionNo", label: "Admission No.", defaultOn: true, text: true, width: 15 },
    { key: "name", label: "Student Name", defaultOn: true, width: 22 },
    { key: "className", label: "Class", defaultOn: true, width: 12 },
    { key: "section", label: "Section", defaultOn: true, width: 10 },
    { key: "rollNo", label: "Roll No.", defaultOn: true, text: true, width: 10 },
    { key: "academicYear", label: "Academic Year", defaultOn: true, width: 14 },
    { key: "branchName", label: "Branch", defaultOn: true, width: 16 },
    { key: "allocationStatus", label: "Allocation Status", defaultOn: true, width: 17 },
  ],
  HOUSE_CLUB: [
    { key: "admissionNo", label: "Admission No.", defaultOn: true, text: true, width: 15 },
    { key: "name", label: "Student Name", defaultOn: true, width: 22 },
    { key: "className", label: "Class", defaultOn: true, width: 12 },
    { key: "section", label: "Section", defaultOn: true, width: 10 },
    { key: "rollNo", label: "Roll No.", defaultOn: true, text: true, width: 10 },
    { key: "houseName", label: "House Name", defaultOn: true, width: 15 },
    { key: "clubNames", label: "Club Memberships", defaultOn: true, width: 26 },
    { key: "allocationDate", label: "Allocation Date", defaultOn: true, width: 15 },
  ],
  PROMOTION_TRANSFER: [
    { key: "admissionNo", label: "Admission No.", defaultOn: true, text: true, width: 15 },
    { key: "name", label: "Student Name", defaultOn: true, width: 22 },
    { key: "fromYear", label: "Previous Year", defaultOn: true, width: 14 },
    { key: "toYear", label: "Destination Year", defaultOn: true, width: 15 },
    { key: "fromBranch", label: "Previous Branch", defaultOn: true, width: 16 },
    { key: "toBranch", label: "Destination Branch", defaultOn: true, width: 16 },
    { key: "fromClassSection", label: "Previous Class/Sec", defaultOn: true, width: 17 },
    { key: "toClassSection", label: "Destination Class/Sec", defaultOn: true, width: 19 },
    { key: "activityType", label: "Activity Type", defaultOn: true, width: 16 },
    { key: "effectiveDate", label: "Effective Date", defaultOn: true, width: 14 },
    { key: "remarks", label: "Remarks", defaultOn: true, width: 26 },
  ],
};

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

function defaultColsFor(reportId) {
  return COLUMNS_BY_REPORT[reportId].filter((c) => c.defaultOn).map((c) => c.key);
}

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

export default function StudentReportsPage({
  activeSchool,
  activeBranch,
  activeYear,
  branches = [],
  academicYears = [],
  profileExportMode = false,
}) {
  const [storeTick, setStoreTick] = useState(0);
  useEffect(() => subscribeStudentStore(() => setStoreTick((t) => t + 1)), []);
  const { houses, clubs, allocations } = useHouseClubStore();

  const [reportType, setReportType] = useState("MASTER");
  const [selectedColsByReport, setSelectedColsByReport] = useState(() => ({
    MASTER: defaultColsFor("MASTER"),
    CLASS_SECTION: defaultColsFor("CLASS_SECTION"),
    HOUSE_CLUB: defaultColsFor("HOUSE_CLUB"),
    PROMOTION_TRANSFER: defaultColsFor("PROMOTION_TRANSFER"),
  }));
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const colMenuRef = useRef(null);

  // Filters
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [allocStatusFilter, setAllocStatusFilter] = useState("");
  const [rollStatusFilter, setRollStatusFilter] = useState("");
  const [houseFilter, setHouseFilter] = useState("");
  const [clubFilter, setClubFilter] = useState("");
  const [activityFilter, setActivityFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Student Profile Export mode: only load rows after user selects an academic year and clicks Search
  const [hasSearched, setHasSearched] = useState(!profileExportMode);
  const [appliedYearFilter, setAppliedYearFilter] = useState("");

  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!colMenuOpen) return;
    function onDocClick(e) {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target)) {
        setColMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [colMenuOpen]);

  const students = useMemo(() => getEnrolledStudents(), [storeTick]);
  const houseMap = useMemo(() => new Map(houses.map((h) => [h.id, h])), [houses]);
  const clubMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);
  const yearMap = useMemo(() => new Map(academicYears.map((y) => [y.id, y.name])), [academicYears]);

  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";
  const selectedYearObj = useMemo(
    () => academicYears.find((y) => y.id === (profileExportMode ? appliedYearFilter || yearFilter : "")) || null,
    [academicYears, profileExportMode, appliedYearFilter, yearFilter]
  );
  const effectiveYearLabel = profileExportMode && selectedYearObj ? selectedYearObj.name : yearName;

  const reportMeta = REPORT_TYPES.find((r) => r.id === reportType) || REPORT_TYPES[0];
  const allReportCols = COLUMNS_BY_REPORT[reportType];
  const activeColKeys = selectedColsByReport[reportType] || defaultColsFor(reportType);
  const visibleCols = allReportCols.filter((c) => activeColKeys.includes(c.key));

  // Build normalized rows from live shared stores
  const enrichedStudents = useMemo(() => {
    return students.map((stu) => {
      const hc = allocations[stu.id] || { houseId: "", clubIds: [], updatedAt: "" };
      const houseObj = houseMap.get(hc.houseId);
      const clubNames = (hc.clubIds || [])
        .map((id) => clubMap.get(id)?.name)
        .filter(Boolean)
        .join(", ");
      return {
        ...stu,
        academicYear: yearMap.get(stu.academicYearId) || yearName,
        branchName: branchMap.get(stu.branchId) || branchName,
        houseId: hc.houseId || "",
        houseName: houseObj?.name || "—",
        clubIds: hc.clubIds || [],
        clubNames: clubNames || "—",
        allocationDate: hc.updatedAt || "—",
        allocationStatus: stu.section ? "Assigned" : "Unassigned",
        bloodGroup: stu.bloodGroup || "—",
        nationality: stu.nationality || "Indian",
        motherTongue: stu.motherTongue || "—",
        fatherName: stu.fatherName || stu.parentName || "—",
        motherName: stu.motherName || "—",
        guardianName: stu.parentName || "—",
        dob: stu.dob || "—",
        email: stu.email || "—",
        address: stu.address || "—",
        section: stu.section || "—",
        rollNo: stu.rollNo || "—",
        rawSection: stu.section || "",
        rawRollNo: stu.rollNo || "",
      };
    });
  }, [students, allocations, houseMap, clubMap, branchMap, yearMap, yearName, branchName]);

  const historyRows = useMemo(() => {
    const out = [];
    students.forEach((stu) => {
      const events = getStudentAcademicHistory(stu.id);
      events.forEach((ev, idx) => {
        const typeLabel =
          ev.type === "PROMOTION"
            ? /Retained/i.test(ev.reason || "")
              ? "Retained"
              : "Promoted"
            : ev.type === "BRANCH_TRANSFER"
            ? "Branch Transfer"
            : "School Leaving";
        const [fromYear = "—", fromCS = ev.from] = String(ev.from || "").split(" · ");
        const [toYear = "—", toCS = ev.to] = String(ev.to || "").split(" · ");
        out.push({
          id: `${stu.id}-ev-${idx}`,
          admissionNo: stu.admissionNo,
          name: stu.name,
          className: stu.className,
          section: stu.section || "",
          fromYear: ev.type === "PROMOTION" ? fromYear : yearName,
          toYear: ev.type === "PROMOTION" ? toYear : "—",
          fromBranch: ev.type === "BRANCH_TRANSFER" ? fromYear : branchName,
          toBranch: ev.type === "BRANCH_TRANSFER" ? toYear : "—",
          fromClassSection: fromCS || "—",
          toClassSection: toCS || "—",
          activityType: typeLabel,
          effectiveDate: ev.date || "—",
          remarks: ev.remarks || ev.reason || "—",
        });
      });
    });
    return out;
  }, [students, yearName, branchName]);

  const classOptions = useMemo(
    () => Array.from(new Set(students.map((s) => s.className).filter(Boolean))),
    [students]
  );

  const sectionOptions = useMemo(() => {
    const scoped = classFilter ? students.filter((s) => s.className === classFilter) : students;
    return Array.from(new Set(scoped.map((s) => s.section).filter(Boolean))).sort();
  }, [students, classFilter]);

  useEffect(() => {
    if (sectionFilter && !sectionOptions.includes(sectionFilter)) setSectionFilter("");
  }, [sectionOptions, sectionFilter]);

  const filteredRows = useMemo(() => {
    if (profileExportMode && (!hasSearched || !appliedYearFilter)) {
      return [];
    }
    const q = search.trim().toLowerCase();
    if (reportType === "PROMOTION_TRANSFER") {
      return historyRows.filter((r) => {
        if (q && !r.name.toLowerCase().includes(q) && !r.admissionNo.toLowerCase().includes(q)) return false;
        if (classFilter && r.className !== classFilter) return false;
        if (sectionFilter && r.section !== sectionFilter) return false;
        if (activityFilter && r.activityType !== activityFilter) return false;
        if (yearFilter && r.fromYear !== yearFilter && r.toYear !== yearFilter) return false;
        if (fromDate && r.effectiveDate < fromDate) return false;
        if (toDate && r.effectiveDate > toDate) return false;
        return true;
      });
    }

    return enrichedStudents.filter((r) => {
      if (profileExportMode && appliedYearFilter) {
        const matchObj = academicYears.find((y) => y.id === appliedYearFilter);
        const matchName = matchObj?.name || "";
        if (r.academicYearId !== appliedYearFilter && (!matchName || r.academicYear !== matchName)) {
          return false;
        }
      }
      if (q) {
        const hay = `${r.name} ${r.admissionNo} ${r.mobile || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (classFilter && r.className !== classFilter) return false;
      if (sectionFilter && r.rawSection !== sectionFilter) return false;

      if (reportType === "MASTER") {
        if (genderFilter && r.gender !== genderFilter) return false;
        if (statusFilter && r.status !== statusFilter) return false;
        if (fromDate && (r.admissionDate || "") < fromDate) return false;
        if (toDate && (r.admissionDate || "") > toDate) return false;
      } else if (reportType === "CLASS_SECTION") {
        if (genderFilter && r.gender !== genderFilter) return false;
        if (allocStatusFilter && r.allocationStatus !== allocStatusFilter) return false;
        if (rollStatusFilter === "ASSIGNED" && !r.rawRollNo) return false;
        if (rollStatusFilter === "UNASSIGNED" && r.rawRollNo) return false;
      } else if (reportType === "HOUSE_CLUB") {
        if (houseFilter && r.houseId !== houseFilter) return false;
        if (clubFilter && !r.clubIds.includes(clubFilter)) return false;
        if (allocStatusFilter === "HOUSE_ASSIGNED" && !r.houseId) return false;
        if (allocStatusFilter === "NO_HOUSE" && r.houseId) return false;
        if (allocStatusFilter === "IN_CLUB" && r.clubIds.length === 0) return false;
      }
      return true;
    });
  }, [
    reportType,
    enrichedStudents,
    historyRows,
    search,
    classFilter,
    sectionFilter,
    genderFilter,
    statusFilter,
    allocStatusFilter,
    rollStatusFilter,
    houseFilter,
    clubFilter,
    activityFilter,
    yearFilter,
    fromDate,
    toDate,
    profileExportMode,
    hasSearched,
    appliedYearFilter,
    academicYears,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = filteredRows.slice(startIdx, startIdx + pageSize);

  useEffect(() => {
    setPage(1);
  }, [reportType, search, classFilter, sectionFilter, genderFilter, statusFilter, allocStatusFilter, rollStatusFilter, houseFilter, clubFilter, activityFilter, yearFilter, fromDate, toDate, pageSize]);

  function handleProfileSearch() {
    if (!yearFilter) {
      setToast("Please select an academic year before searching.");
      return;
    }
    setAppliedYearFilter(yearFilter);
    setHasSearched(true);
    setPage(1);
  }

  function resetFilters() {
    setSearch("");
    setClassFilter("");
    setSectionFilter("");
    setGenderFilter("");
    setStatusFilter("");
    setAllocStatusFilter("");
    setRollStatusFilter("");
    setHouseFilter("");
    setClubFilter("");
    setActivityFilter("");
    setYearFilter("");
    setFromDate("");
    setToDate("");
    if (profileExportMode) {
      setAppliedYearFilter("");
      setHasSearched(false);
    }
  }

  function toggleColumn(key) {
    setSelectedColsByReport((prev) => {
      const current = prev[reportType] || defaultColsFor(reportType);
      if (current.includes(key)) {
        if (current.length <= 1) {
          setToast("At least one column must remain selected.");
          return prev;
        }
        return { ...prev, [reportType]: current.filter((k) => k !== key) };
      }
      return { ...prev, [reportType]: [...current, key] };
    });
  }

  function selectAllColumns() {
    setSelectedColsByReport((prev) => ({
      ...prev,
      [reportType]: allReportCols.map((c) => c.key),
    }));
  }

  function restoreDefaultColumns() {
    setSelectedColsByReport((prev) => ({
      ...prev,
      [reportType]: defaultColsFor(reportType),
    }));
  }

  function handleExportExcel() {
    if (!filteredRows.length) return;
    const headers = visibleCols.map((c) => ({ t: "s", v: sanitizeExcelText(c.label) }));
    const dataRows = filteredRows.map((row) =>
      visibleCols.map((col) => {
        const val = row[col.key] ?? "";
        return { t: "s", v: sanitizeExcelText(val) };
      })
    );
    const ws = XLSX.utils.aoa_to_sheet([headers, ...dataRows]);
    ws["!cols"] = visibleCols.map((c) => ({ wch: c.width || 16 }));
    ws["!autofilter"] = {
      ref: XLSX.utils.encode_range({
        s: { r: 0, c: 0 },
        e: { r: dataRows.length, c: visibleCols.length - 1 },
      }),
    };
    ws["!views"] = [{ state: "frozen", ySplit: 1 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, reportMeta.label.slice(0, 31));
    const filePrefix = profileExportMode ? "Student_Profile_Export" : reportMeta.filePrefix;
    const filename = `${filePrefix}_${effectiveYearLabel.replace(/\s+/g, "-")}.xlsx`;
    XLSX.writeFile(wb, filename);
    setToast(`Exported ${filteredRows.length} record${filteredRows.length === 1 ? "" : "s"} to ${filename}.`);
  }

  function handlePrint() {
    if (!filteredRows.length) return;
    const orientation = visibleCols.length > 7 ? "landscape" : "portrait";
    const headCells = visibleCols.map((c) => `<th>${escapeHtml(c.label)}</th>`).join("");
    const bodyRows = filteredRows
      .map(
        (r) =>
          `<tr>${visibleCols
            .map((c) => `<td>${escapeHtml(r[c.key] ?? "—")}</td>`)
            .join("")}</tr>`
      )
      .join("");

    const activeFilterList = [
      profileExportMode && effectiveYearLabel && `Academic Year: ${effectiveYearLabel}`,
      classFilter && `Class: ${classFilter}`,
      sectionFilter && `Section: ${sectionFilter}`,
      genderFilter && `Gender: ${genderFilter}`,
      statusFilter && `Status: ${statusFilter}`,
      allocStatusFilter && `Allocation: ${allocStatusFilter}`,
      activityFilter && `Activity: ${activityFilter}`,
      fromDate && `From: ${fromDate}`,
      toDate && `To: ${toDate}`,
      search && `Search: "${search}"`,
    ]
      .filter(Boolean)
      .join(" · ");

    const win = window.open("", "_blank", "width=1050,height=740");
    if (!win) {
      setToast("Pop-up blocked. Please allow pop-ups to print.");
      return;
    }
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(reportMeta.label)} Report</title><style>
      @page { size: A4 ${orientation}; margin: 10mm; }
      body { font: 11.5px/1.4 Arial, sans-serif; color: #1e293b; margin: 0; background: #fff; }
      .head { display: flex; align-items: center; gap: 12px; border-bottom: 2px solid #17365d; padding-bottom: 10px; margin-bottom: 12px; }
      .head img { width: 40px; height: 40px; object-fit: contain; }
      h1 { margin: 0; font-size: 17px; color: #142d4e; }
      .meta { font-size: 11px; color: #64748b; margin-top: 2px; }
      .filters { font-size: 10.5px; color: #334155; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 10px; margin-bottom: 10px; }
      table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 7px; text-align: left; }
      th { background: #f1f5f9; color: #142d4e; font-weight: 700; white-space: nowrap; }
      tr { break-inside: avoid; page-break-inside: avoid; }
      .foot { margin-top: 10px; font-size: 10px; color: #64748b; }
    </style></head><body>
      <div class="head">
        <img src="/PS-LOGO-07-09-2020.webp" alt="Logo" />
        <div>
          <h1>${escapeHtml(schoolName)} — ${escapeHtml(profileExportMode ? "Student Profile Export" : `${reportMeta.label} Report`)}</h1>
          <div class="meta">${escapeHtml(branchName)} · Academic Year ${escapeHtml(effectiveYearLabel)} · Total Matching Records: ${filteredRows.length} · Generated: ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
        </div>
      </div>
      ${activeFilterList ? `<div class="filters"><strong>Applied Filters:</strong> ${escapeHtml(activeFilterList)}</div>` : ""}
      <table><thead><tr>${headCells}</tr></thead><tbody>${bodyRows}</tbody></table>
      <div class="foot">PowerStudent ERP · Student Information System</div>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    win.document.close();
  }

  const pageNumbers = useMemo(() => {
    const arr = [];
    for (let i = 1; i <= totalPages; i += 1) arr.push(i);
    return arr;
  }, [totalPages]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            {profileExportMode ? "Student Profile Export" : "Reports"}
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {branchName} · {profileExportMode ? (selectedYearObj ? `Academic Year ${selectedYearObj.name}` : "Select an academic year") : `Academic Year ${yearName}`}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Button variant="secondary" icon={<Printer size={15} />} onClick={handlePrint} disabled={filteredRows.length === 0}>
            Print
          </Button>
          <Button variant="primary" icon={<Download size={15} />} onClick={handleExportExcel} disabled={filteredRows.length === 0}>
            Export Excel ({filteredRows.length})
          </Button>
        </div>
      </div>

      {/* 4 Report Selection Cards */}
      {!profileExportMode && (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
        {REPORT_TYPES.map(({ id, label, desc, Icon }) => {
          const active = reportType === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setReportType(id);
                resetFilters();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "16px 18px",
                borderRadius: 12,
                border: `1.5px solid ${active ? "var(--primary)" : "var(--border)"}`,
                background: active ? "var(--primary-soft)" : "#ffffff",
                boxShadow: active ? "0 0 0 2px #DBEAFE, var(--shadow-sm)" : "var(--shadow-sm)",
                cursor: "pointer",
                textAlign: "left",
              }}
            >
              <span
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: active ? "var(--primary)" : "var(--table-header)",
                  color: active ? "#ffffff" : "var(--primary)",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <Icon size={19} />
              </span>
              <div>
                <strong style={{ display: "block", fontSize: 14.5, color: "var(--heading)" }}>{label}</strong>
                <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{desc}</span>
              </div>
            </button>
          );
        })}
      </div>
      )}

      {/* Dynamic Filters Card */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, alignItems: "center" }}>
          {profileExportMode && (
            <Select aria-label="Academic Year" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
              <option value="">Select Academic Year</option>
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}{y.isArchived ? " (Archived)" : y.isActive ? " (Active)" : ""}
                </option>
              ))}
            </Select>
          )}
          <div style={{ position: "relative" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={reportType === "MASTER" ? "Search name, adm no., mobile..." : "Search student or adm no..."}
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>

          <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
            <option value="">All Sections</option>
            {sectionOptions.map((sec) => <option key={sec} value={sec}>Section {sec}</option>)}
          </Select>

          {reportType === "MASTER" && (
            <>
              <Select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
                <option value="">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Select>
              <Input type="date" aria-label="Admission from date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <Input type="date" aria-label="Admission to date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </>
          )}

          {reportType === "CLASS_SECTION" && (
            <>
              <Select value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
                <option value="">All Genders</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </Select>
              <Select value={allocStatusFilter} onChange={(e) => setAllocStatusFilter(e.target.value)}>
                <option value="">All Allocations</option>
                <option value="Assigned">Assigned</option>
                <option value="Unassigned">Unassigned</option>
              </Select>
              <Select value={rollStatusFilter} onChange={(e) => setRollStatusFilter(e.target.value)}>
                <option value="">All Roll Nos.</option>
                <option value="ASSIGNED">Roll Assigned</option>
                <option value="UNASSIGNED">Roll Unassigned</option>
              </Select>
            </>
          )}

          {reportType === "HOUSE_CLUB" && (
            <>
              <Select value={houseFilter} onChange={(e) => setHouseFilter(e.target.value)}>
                <option value="">All Houses</option>
                {houses.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </Select>
              <Select value={clubFilter} onChange={(e) => setClubFilter(e.target.value)}>
                <option value="">All Clubs</option>
                {clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Select value={allocStatusFilter} onChange={(e) => setAllocStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="HOUSE_ASSIGNED">House Assigned</option>
                <option value="NO_HOUSE">No House</option>
                <option value="IN_CLUB">In a Club</option>
              </Select>
            </>
          )}

          {reportType === "PROMOTION_TRANSFER" && (
            <>
              <Select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
                <option value="">All Years</option>
                {academicYears.map((y) => <option key={y.id} value={y.name}>{y.name}</option>)}
              </Select>
              <Select value={activityFilter} onChange={(e) => setActivityFilter(e.target.value)}>
                <option value="">All Activities</option>
                <option value="Promoted">Promoted</option>
                <option value="Retained">Retained</option>
                <option value="Branch Transfer">Branch Transfer</option>
                <option value="School Leaving">School Leaving</option>
              </Select>
              <Input type="date" aria-label="Effective from date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
              <Input type="date" aria-label="Effective to date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </>
          )}

          {profileExportMode && (
            <Button variant="primary" size="sm" icon={<Search size={14} />} onClick={handleProfileSearch}>
              Search
            </Button>
          )}

          <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters}>
            Reset Filters
          </Button>
        </div>
      </section>

      {/* Table Card with Columns Selector */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid var(--border)", background: "var(--surface-secondary)", gap: 10, flexWrap: "wrap" }}>
          <strong style={{ fontSize: 15, color: "var(--heading)" }}>
            {reportMeta.label} Report <span style={{ fontWeight: 500, color: "var(--text-secondary)", fontSize: 13 }}>({filteredRows.length} matching)</span>
          </strong>

          <div ref={colMenuRef} style={{ position: "relative" }}>
            <Button size="sm" variant="secondary" icon={<Columns3 size={14} />} onClick={() => setColMenuOpen((o) => !o)}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                Columns ({visibleCols.length})
                <ChevronDown size={13} />
              </span>
            </Button>
            {colMenuOpen && (
              <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", minWidth: 230, maxHeight: 330, overflowY: "auto", background: "#fff", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "var(--shadow-lg)", padding: 8, zIndex: 40 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, paddingBottom: 6, marginBottom: 6, borderBottom: "1px solid var(--border)" }}>
                  <button type="button" onClick={selectAllColumns} style={{ border: 0, background: "transparent", color: "var(--primary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Select All</button>
                  <button type="button" onClick={restoreDefaultColumns} style={{ border: 0, background: "transparent", color: "var(--text-secondary)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Defaults</button>
                </div>
                {allReportCols.map((col) => {
                  const checked = activeColKeys.includes(col.key);
                  return (
                    <label key={col.key} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 6px", borderRadius: 6, cursor: "pointer", fontSize: 13 }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleColumn(col.key)} style={{ accentColor: "var(--primary)" }} />
                      <span>{col.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {visibleCols.map((col) => (
                  <th key={col.key} style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={visibleCols.length} style={{ padding: "38px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    {profileExportMode && !hasSearched
                      ? "Select an academic year and click Search to view student records."
                      : reportType === "PROMOTION_TRANSFER" && historyRows.length === 0
                      ? "No promotion or transfer events recorded yet. Complete a promotion or transfer to see rows here."
                      : "No records match the selected filters."}
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={row.id || idx} style={{ borderBottom: "1px solid var(--border)" }}>
                    {visibleCols.map((col) => {
                      const val = row[col.key] ?? "—";
                      if (col.key === "status") {
                        return <td key={col.key} style={{ padding: "10px 14px", whiteSpace: "nowrap" }}><StatusBadge tone={val === "Active" ? "success" : "red"}>{val}</StatusBadge></td>;
                      }
                      if (col.key === "allocationStatus") {
                        return <td key={col.key} style={{ padding: "10px 14px", whiteSpace: "nowrap" }}><StatusBadge tone={val === "Assigned" ? "success" : "amber"}>{val}</StatusBadge></td>;
                      }
                      if (col.key === "activityType") {
                        const tone = val === "Promoted" ? "success" : val === "School Leaving" ? "red" : val === "Branch Transfer" ? "blue" : "amber";
                        return <td key={col.key} style={{ padding: "10px 14px", whiteSpace: "nowrap" }}><StatusBadge tone={tone}>{val}</StatusBadge></td>;
                      }
                      return (
                        <td
                          key={col.key}
                          style={{
                            padding: "10px 14px",
                            whiteSpace: "nowrap",
                            fontWeight: col.key === "name" ? 600 : 400,
                            color: col.key === "name" ? "var(--heading)" : "var(--text-primary)",
                            fontVariantNumeric: col.text ? "tabular-nums" : undefined,
                          }}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "12px 16px", borderTop: "1px solid var(--border)", background: "var(--surface-secondary)", fontSize: 13, color: "var(--text-secondary)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span>
              {filteredRows.length === 0
                ? "Showing 0 records"
                : `Excel includes all ${filteredRows.length} filtered record${filteredRows.length === 1 ? "" : "s"} across ${totalPages} page${totalPages === 1 ? "" : "s"}.`}
            </span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span>Rows:</span>
              <Select aria-label="Records per page" value={String(pageSize)} onChange={(e) => setPageSize(Number(e.target.value))} style={{ width: 76, height: 32 }}>
                {PAGE_SIZE_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
              </Select>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <Button size="sm" variant="secondary" disabled={safePage <= 1} icon={<ChevronLeft size={14} />} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                style={{
                  minWidth: 32,
                  height: 32,
                  borderRadius: 7,
                  border: `1px solid ${num === safePage ? "var(--primary)" : "var(--border)"}`,
                  background: num === safePage ? "var(--primary)" : "#ffffff",
                  color: num === safePage ? "#ffffff" : "var(--heading)",
                  fontSize: 13,
                  fontWeight: num === safePage ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                {num}
              </button>
            ))}
            <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>Next <ChevronRight size={14} /></span>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
