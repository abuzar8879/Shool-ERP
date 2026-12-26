import React, { useEffect, useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  Armchair,
  Award,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
} from "../components/ui/index.js";
import { sanitizeExcelText } from "../utils/enquiryUtils.js";

const AVAILABLE_SEATS = 3;

const INITIAL_MERIT_RECORDS = [
  {
    id: "mer-1",
    rank: 1,
    applicationNo: "APP-2026-002",
    applicantName: "Ananya Patel",
    initials: "AP",
    avatarBg: "#DCFCE7",
    avatarColor: "#15803D",
    className: "KG-1",
    testScore: 90,
    interviewScore: 45,
    meritScore: "90%",
    defaultSelected: true,
  },
  {
    id: "mer-2",
    rank: 2,
    applicationNo: "APP-2026-004",
    applicantName: "Diya Nair",
    initials: "DN",
    avatarBg: "#F3E8FF",
    avatarColor: "#7E22CE",
    className: "Nursery",
    testScore: 88,
    interviewScore: 42,
    meritScore: "86.8%",
    defaultSelected: true,
  },
  {
    id: "mer-3",
    rank: 3,
    applicationNo: "APP-2026-001",
    applicantName: "Aarav Sharma",
    initials: "AS",
    avatarBg: "#DBEAFE",
    avatarColor: "#1D4ED8",
    className: "Class 1",
    testScore: 85,
    interviewScore: 40,
    meritScore: "83.5%",
    defaultSelected: true,
  },
  {
    id: "mer-4",
    rank: 4,
    applicationNo: "APP-2026-003",
    applicantName: "Rohan Verma",
    initials: "RV",
    avatarBg: "#FEF3C7",
    avatarColor: "#B45309",
    className: "Class 2",
    testScore: 75,
    interviewScore: 35,
    meritScore: "73.5%",
    defaultSelected: false,
  },
  {
    id: "mer-5",
    rank: 5,
    applicationNo: "APP-2026-005",
    applicantName: "Kabir Khan",
    initials: "KK",
    avatarBg: "#E0E7FF",
    avatarColor: "#4338CA",
    className: "Class 3",
    testScore: 65,
    interviewScore: 30,
    meritScore: "63.5%",
    defaultSelected: false,
  },
];

const CLASS_OPTIONS = ["Nursery", "KG-1", "Class 1", "Class 2", "Class 3"];
const DEFAULT_SELECTED_IDS = INITIAL_MERIT_RECORDS.filter((r) => r.defaultSelected).map((r) => r.id);

export default function MeritListPage() {
  const [classFilter, setClassFilter] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeTab, setActiveTab] = useState("ALL"); // ALL | SELECTED | WAITING
  const [selectionMethod, setSelectionMethod] = useState("AUTOMATIC"); // AUTOMATIC | MANUAL
  const [selectedIds, setSelectedIds] = useState(DEFAULT_SELECTED_IDS);
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef(null);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  useEffect(() => {
    if (!exportOpen) return;
    function handleOutsideClick(e) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [exportOpen]);

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const enrichedRecords = useMemo(() => {
    let waitCounter = 0;
    return INITIAL_MERIT_RECORDS.map((record) => {
      const isSelected = selectedIds.includes(record.id);
      const waitNo = isSelected ? null : ++waitCounter;
      return {
        ...record,
        isSelected,
        waitNo,
        selectionLabel: isSelected ? "Selected" : `Waiting #${waitNo}`,
      };
    });
  }, [selectedIds]);

  const counts = useMemo(() => {
    const selected = enrichedRecords.filter((r) => r.isSelected).length;
    return { total: enrichedRecords.length, selected, waiting: enrichedRecords.length - selected };
  }, [enrichedRecords]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedRecords.filter((r) => {
      if (classFilter && r.className !== classFilter) return false;
      if (activeTab === "SELECTED" && !r.isSelected) return false;
      if (activeTab === "WAITING" && r.isSelected) return false;
      if (statusFilter === "SELECTED" && !r.isSelected) return false;
      if (statusFilter === "WAITING" && r.isSelected) return false;
      if (q && !r.applicantName.toLowerCase().includes(q) && !r.applicationNo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [enrichedRecords, classFilter, activeTab, statusFilter, search]);

  function handleMethodChange(nextMethod) {
    setSelectionMethod(nextMethod);
    if (nextMethod === "AUTOMATIC") {
      setSelectedIds(DEFAULT_SELECTED_IDS);
      showToast("Switched to Automatic — Rank Based selection.", "info");
    } else {
      showToast("Manual selection enabled. Use checkboxes to adjust selection.", "info");
    }
  }

  function handleToggleSelect(id) {
    if (selectionMethod !== "MANUAL") return;
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= AVAILABLE_SEATS) {
        showToast(`Maximum ${AVAILABLE_SEATS} seats available. Uncheck another applicant first.`, "warning");
        return prev;
      }
      return [...prev, id];
    });
  }

  function handleGenerate() {
    setSelectedIds(DEFAULT_SELECTED_IDS);
    setSelectionMethod("AUTOMATIC");
    showToast("Demo merit list generated using rank order.");
  }

  function handleResetSelection() {
    setSelectedIds(DEFAULT_SELECTED_IDS);
    setSelectionMethod("AUTOMATIC");
    setActiveTab("ALL");
    setStatusFilter("");
    showToast("Selection reset to default rank-based list.", "info");
  }

  function handleSendForApproval() {
    showToast(
      `Merit list (${counts.selected} selected, ${counts.waiting} waiting) sent for Principal Approval.`
    );
  }

  function handleExportExcel() {
    setExportOpen(false);
    if (!filteredRecords.length) {
      showToast("No merit list records to export.", "warning");
      return;
    }
    const headers = [
      "Rank",
      "Application No",
      "Applicant Name",
      "Class",
      "Test / 100",
      "Interview / 50",
      "Merit Score",
      "Selection",
    ];
    const makeText = (v) => ({ t: "s", v: sanitizeExcelText(v) });
    const aoa = [
      [makeText("Greenwood Public School — Merit List & Selection")],
      [
        makeText(`Class: ${classFilter || "All Classes"}`),
        makeText(`Method: ${selectionMethod === "AUTOMATIC" ? "Automatic (Rank Based)" : "Manual (Admin Selection)"}`),
        makeText(`Records: ${filteredRecords.length}`),
      ],
      [],
      headers.map((h) => makeText(h)),
      ...filteredRecords.map((row) => [
        row.rank,
        makeText(row.applicationNo),
        makeText(row.applicantName),
        makeText(row.className),
        row.testScore,
        row.interviewScore,
        makeText(row.meritScore),
        makeText(row.selectionLabel),
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
    ws["!cols"] = [
      { wch: 8 },
      { wch: 16 },
      { wch: 24 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 13 },
      { wch: 15 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Merit List");
    const slug = (classFilter || "all-classes").toLowerCase().replace(/\s+/g, "-");
    const filename = `Merit_List_${slug}.xlsx`;
    XLSX.writeFile(wb, filename);
    showToast(`Exported ${filteredRecords.length} record${filteredRecords.length === 1 ? "" : "s"} to ${filename}.`);
  }

  function handleExportPdf() {
    setExportOpen(false);
    if (!filteredRecords.length) {
      showToast("No merit list records to export.", "warning");
      return;
    }
    const esc = (v) =>
      String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const rowsHtml = filteredRecords
      .map(
        (r) => `<tr>
          <td style="text-align:center;font-weight:700">${esc(r.rank)}</td>
          <td><strong>${esc(r.applicantName)}</strong><br><span style="color:#64748b;font-size:11px">${esc(r.applicationNo)}</span></td>
          <td>${esc(r.className)}</td>
          <td style="text-align:right">${esc(r.testScore)}</td>
          <td style="text-align:right">${esc(r.interviewScore)}</td>
          <td style="text-align:right;font-weight:700">${esc(r.meritScore)}</td>
          <td><span class="badge ${r.isSelected ? "selected" : "waiting"}">${esc(r.selectionLabel)}</span></td>
        </tr>`
      )
      .join("");
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) {
      showToast("Pop-up blocked. Please allow pop-ups to export PDF.", "warning");
      return;
    }
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Merit List & Selection</title><style>
      body{font:13px/1.5 Arial,sans-serif;color:#1e293b;margin:28px;background:#fff}
      h1{margin:0;font-size:20px;color:#142d4e}
      .meta{font-size:12px;color:#64748b;margin:4px 0 18px}
      .cards{display:flex;gap:12px;margin-bottom:18px}
      .card{flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px}
      .card small{display:block;color:#64748b;font-size:11px}
      .card strong{font-size:18px;color:#142d4e}
      table{width:100%;border-collapse:collapse;font-size:12.5px}
      th,td{border:1px solid #cbd5e1;padding:8px 10px}
      th{background:#f1f5f9;color:#142d4e;text-transform:uppercase;font-size:11px;text-align:left}
      .badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
      .badge.selected{background:#dbeafe;color:#1d4ed8}
      .badge.waiting{background:#fef3c7;color:#b45309}
      .foot{margin-top:16px;font-size:11.5px;color:#64748b}
      @media print{body{margin:14mm}}
    </style></head><body>
      <h1>Greenwood Public School — Merit List &amp; Selection</h1>
      <div class="meta">Class: ${esc(classFilter || "All Classes")} · Selection Method: ${esc(selectionMethod === "AUTOMATIC" ? "Automatic — Rank Based" : "Manual — Admin Selection")} · Test Weightage 70% · Interview Weightage 30%</div>
      <div class="cards">
        <div class="card"><small>Eligible Applicants</small><strong>${counts.total}</strong></div>
        <div class="card"><small>Available Seats</small><strong>${AVAILABLE_SEATS}</strong></div>
        <div class="card"><small>Selected</small><strong>${counts.selected}</strong></div>
        <div class="card"><small>Waiting List</small><strong>${counts.waiting}</strong></div>
      </div>
      <table><thead><tr>
        <th style="text-align:center;width:54px">Rank</th>
        <th>Applicant</th>
        <th>Class</th>
        <th style="text-align:right">Test / 100</th>
        <th style="text-align:right">Interview / 50</th>
        <th style="text-align:right">Merit Score</th>
        <th>Selection</th>
      </tr></thead><tbody>${rowsHtml}</tbody></table>
      <div class="foot">Generated on ${esc(new Date().toLocaleString("en-IN"))} · PowerStudent ERP</div>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    win.document.close();
    showToast("Opened PDF print preview for the merit list.");
  }

  const summaryCards = [
    { label: "Eligible Applicants", value: counts.total, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users },
    { label: "Available Seats", value: AVAILABLE_SEATS, bg: "var(--indigo-bg)", color: "var(--indigo)", Icon: Armchair },
    { label: "Selected", value: counts.selected, bg: "#DBEAFE", color: "#1D4ED8", Icon: CheckCircle2 },
    { label: "Waiting List", value: counts.waiting, bg: "var(--warning-bg)", color: "var(--warning)", Icon: Clock },
  ];

  const tabs = [
    { id: "ALL", label: "All Applicants", count: counts.total },
    { id: "SELECTED", label: "Selected", count: counts.selected },
    { id: "WAITING", label: "Waiting List", count: counts.waiting },
  ];

  const isManual = selectionMethod === "MANUAL";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Merit List &amp; Selection
        </h1>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ minWidth: 150 }}>
            <Select aria-label="Select class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
              <option value="">All Classes</option>
              {CLASS_OPTIONS.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </Select>
          </div>

          <div ref={exportMenuRef} style={{ position: "relative" }}>
            <Button
              variant="secondary"
              size="md"
              icon={<Download size={15} />}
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
                  onClick={handleExportExcel}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                    padding: "9px 11px",
                    border: 0,
                    borderRadius: 7,
                    background: "transparent",
                    color: "var(--heading)",
                    fontSize: 13.5,
                    fontWeight: 500,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <FileSpreadsheet size={16} style={{ color: "var(--success)" }} />
                  Export as Excel
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportPdf}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                    padding: "9px 11px",
                    border: 0,
                    borderRadius: 7,
                    background: "transparent",
                    color: "var(--heading)",
                    fontSize: 13.5,
                    fontWeight: 500,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                >
                  <FileText size={16} style={{ color: "var(--danger)" }} />
                  Export as PDF
                </button>
              </div>
            )}
          </div>

          <Button variant="primary" size="md" icon={<Sparkles size={15} />} onClick={handleGenerate}>
            Generate Merit List
          </Button>
        </div>
      </div>

      {/* 4 Compact Horizontal Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))", gap: 12 }}>
        {summaryCards.map(({ label, value, bg, color, Icon }) => (
          <div key={label} className="ps-kpi-card" style={{ cursor: "default", padding: "14px 16px", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 26, fontWeight: 700, marginTop: 2, color: "var(--heading)", lineHeight: 1.15 }}>
                {value}
              </div>
            </div>
            <div className="ps-kpi-icon" style={{ background: bg, color, width: 38, height: 38 }}>
              <Icon size={18} />
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Selection Method */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10, alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or application number..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select
            aria-label="Filter by selection status"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              setActiveTab(val || "ALL");
            }}
          >
            <option value="">All Selection Statuses</option>
            <option value="SELECTED">Selected</option>
            <option value="WAITING">Waiting List</option>
          </Select>

          <Select aria-label="Selection method" value={selectionMethod} onChange={(e) => handleMethodChange(e.target.value)}>
            <option value="AUTOMATIC">Automatic — Rank Based</option>
            <option value="MANUAL">Manual — Admin Selection</option>
          </Select>
        </div>
      </section>

      {/* Status Tabs + Merit List Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div
          role="tablist"
          aria-label="Merit list selection filter"
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 14px", borderBottom: "1px solid var(--border)", background: "var(--surface-secondary)", overflowX: "auto" }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setStatusFilter(tab.id === "ALL" ? "" : tab.id);
                }}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 7,
                  padding: "7px 13px", borderRadius: 8,
                  border: active ? "1px solid var(--primary-light)" : "1px solid transparent",
                  background: active ? "var(--primary-soft)" : "transparent",
                  color: active ? "var(--primary)" : "var(--text-secondary)",
                  fontSize: 13.5, fontWeight: active ? 600 : 500, whiteSpace: "nowrap", cursor: "pointer",
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    fontSize: 12, fontWeight: 700, padding: "1px 7px", borderRadius: 999,
                    background: active ? "var(--primary)" : "var(--border)",
                    color: active ? "#ffffff" : "var(--text-secondary)",
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {isManual && <th style={{ width: 44, padding: "12px 10px 12px 16px" }} aria-label="Select" />}
                <th style={{ textAlign: "center", padding: "12px 12px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", width: 72 }}>Rank</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Applicant</th>
                <th style={{ textAlign: "right", padding: "12px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Test / 100</th>
                <th style={{ textAlign: "right", padding: "12px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Interview / 50</th>
                <th style={{ textAlign: "right", padding: "12px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Merit Score</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", width: 140 }}>Selection</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={isManual ? 7 : 6} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No applicants match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((row) => (
                  <tr key={row.id} style={{ borderBottom: "1px solid var(--border)", background: row.isSelected && isManual ? "#F8FBFF" : "transparent" }}>
                    {isManual && (
                      <td style={{ padding: "12px 10px 12px 16px", textAlign: "center" }}>
                        <input
                          type="checkbox"
                          checked={row.isSelected}
                          aria-label={`Select ${row.applicantName}`}
                          onChange={() => handleToggleSelect(row.id)}
                          style={{ width: 16, height: 16, accentColor: "var(--primary)", cursor: "pointer" }}
                        />
                      </td>
                    )}
                    <td style={{ padding: "12px 12px", textAlign: "center", fontWeight: 700, color: row.rank <= 3 ? "var(--primary)" : "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
                      {row.rank}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: 36, height: 36, borderRadius: "999px",
                            background: row.avatarBg, color: row.avatarColor,
                            display: "grid", placeItems: "center",
                            fontSize: 13, fontWeight: 700, flexShrink: 0,
                          }}
                        >
                          {row.initials}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, color: "var(--heading)" }}>{row.applicantName}</div>
                          <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                            {row.applicationNo} · {row.className}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {row.testScore}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                      {row.interviewScore}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--heading)" }}>
                      {row.meritScore}
                    </td>
                    <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                      <StatusBadge tone={row.isSelected ? "blue" : "amber"}>
                        {row.selectionLabel}
                      </StatusBadge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sticky Bottom Action Bar */}
      <StickyActionBar
        left={
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{ fontSize: 12.5, color: "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Award size={14} style={{ color: "var(--primary)" }} />
              Test Weightage 70% · Interview Weightage 30%
            </span>
            <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
              {counts.selected} of {AVAILABLE_SEATS} available seats selected
            </span>
          </div>
        }
      >
        <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleResetSelection}>
          Reset Selection
        </Button>
        <Button variant="primary" icon={<Send size={14} />} onClick={handleSendForApproval}>
          Send for Principal Approval
        </Button>
      </StickyActionBar>
    </div>
  );
}
