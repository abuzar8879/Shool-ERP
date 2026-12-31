import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  ToastNotification,
} from "../../../components/ui/index.js";
import {
  MOCK_DEPARTMENTS,
  MOCK_DESIGNATIONS,
  MOCK_SALARY_SLIPS,
} from "../../../data/hrmsMockData.js";

const FY_OPTIONS = [
  { value: "2026-2027", label: "2026-2027" },
  { value: "2025-2026", label: "2025-2026" },
];

const MONTH_OPTIONS = [
  { value: "December 2026", label: "December 2026" },
  { value: "November 2026", label: "November 2026" },
  { value: "October 2026", label: "October 2026" },
  { value: "January 2027", label: "January 2027" },
  { value: "February 2027", label: "February 2027" },
  { value: "March 2027", label: "March 2027" },
];

const STAFF_TYPE_OPTIONS = [
  { value: "ALL", label: "All Staff" },
  { value: "Teaching", label: "Teaching" },
  { value: "Non-Teaching", label: "Non-Teaching" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "Generated", label: "Generated" },
  { value: "Pending", label: "Pending" },
  { value: "Payroll Not Finalised", label: "Payroll Not Finalised" },
  { value: "On Hold", label: "On Hold" },
];

const PAGE_SIZE = 5;

function fmtInr(n) {
  const num = Number(n || 0);
  return `₹${num.toLocaleString("en-IN")}`;
}

function numberToIndianWords(num) {
  const n = Math.floor(Math.max(0, Number(num || 0)));
  if (n === 0) return "Rupees Zero Only";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const twoDigits = (x) => (x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ` ${ones[x % 10]}` : ""}`);
  const threeDigits = (x) => {
    const h = Math.floor(x / 100);
    const r = x % 100;
    return [h ? `${ones[h]} Hundred` : "", r ? twoDigits(r) : ""].filter(Boolean).join(" ");
  };
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;
  const parts = [
    crore ? `${twoDigits(crore)} Crore` : "",
    lakh ? `${twoDigits(lakh)} Lakh` : "",
    thousand ? `${twoDigits(thousand)} Thousand` : "",
    rest ? threeDigits(rest) : "",
  ].filter(Boolean);
  return `Rupees ${parts.join(" ")} Only`;
}

function statusBadgeStyle(status) {
  if (status === "Generated") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Pending") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (status === "On Hold") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function SalarySlipDocument({ record, schoolName, branchName, month, fy, zoom }) {
  const earnRows = record.earnings.length
    ? record.earnings
    : [
        { label: "Basic Salary", amount: 0 },
        { label: "House Rent Allowance", amount: 0 },
        { label: "Dearness Allowance", amount: 0 },
        { label: "Conveyance Allowance", amount: 0 },
        { label: "Medical Allowance", amount: 0 },
        { label: "Special Allowance", amount: 0 },
        { label: "Other Earnings", amount: 0 },
      ];
  const dedRows = record.deductions.length
    ? record.deductions
    : [
        { label: "Provident Fund", amount: 0 },
        { label: "Professional Tax", amount: 0 },
        { label: "ESIC", amount: 0 },
        { label: "TDS", amount: 0 },
        { label: "Loan Recovery", amount: 0 },
        { label: "Other Deductions", amount: 0 },
      ];

  const baseWidth = 680;
  const scaledWidth = Math.round(baseWidth * (zoom / 100));

  return (
    <div style={{ width: scaledWidth, margin: "0 auto", transition: "width 0.15s ease" }}>
      <div
        style={{
          width: baseWidth,
          minHeight: Math.round(baseWidth * (297 / 210)),
          transform: `scale(${zoom / 100})`,
          transformOrigin: "top left",
          background: "#FFFFFF",
          border: "1px solid #CBD5E1",
          borderRadius: 4,
          boxShadow: "0 12px 32px rgba(15, 23, 42, 0.12)",
          padding: "28px 30px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          color: "#0F172A",
          fontFamily: "Inter, system-ui, sans-serif",
        }}
      >
        <div>
          {/* Section A — School Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, borderBottom: "2px solid #0F274A", paddingBottom: 14 }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 10,
                background: "#0F274A",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 20,
                letterSpacing: "0.02em",
                flexShrink: 0,
              }}
            >
              PS
            </div>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#0F274A", letterSpacing: "0.01em" }}>
                {schoolName}
              </div>
              <div style={{ fontSize: 11.5, color: "#475569", marginTop: 2 }}>
                {branchName} · 124 Academic Avenue, Pune, Maharashtra 411001
              </div>
              <div style={{ fontSize: 11, color: "#64748B", marginTop: 1 }}>
                Phone: +91 20 2567 8900 · Email: accounts@greenwood.edu
              </div>
            </div>
            <div style={{ width: 54, flexShrink: 0 }} />
          </div>

          {/* Centred Title & Metadata */}
          <div style={{ textAlign: "center", padding: "14px 0 12px" }}>
            <div
              style={{
                display: "inline-block",
                fontSize: 14,
                fontWeight: 800,
                letterSpacing: "0.14em",
                color: "#1D4ED8",
                borderBottom: "2px solid #1D4ED8",
                paddingBottom: 3,
              }}
            >
              SALARY SLIP
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#334155", marginTop: 12, padding: "6px 10px", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 4 }}>
              <span><strong>Salary Month:</strong> {month} ({fy})</span>
              <span><strong>Slip No.:</strong> {record.slipNumber}</span>
              <span><strong>Issue Date:</strong> {record.issueDate}</span>
            </div>
          </div>

          {/* Section B — Employee Information */}
          <div style={{ marginTop: 6 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#0F274A", marginBottom: 5 }}>
              Employee Information
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5, border: "1px solid #CBD5E1" }}>
              <tbody>
                {[
                  ["Employee ID", record.empCode, "Bank Name", record.bankName],
                  ["Employee Name", record.name, "Account Number", record.maskedAccountNo],
                  ["Department", record.department, "PAN Number", record.maskedPan],
                  ["Designation", record.designation, "UAN Number", record.maskedUan],
                  ["Date of Joining", record.joiningDate || "—", "ESIC Number", record.maskedEsic],
                  ["Employment Type", record.employmentType, "Payment Mode", record.paymentMode],
                ].map(([lk, lv, rk, rv]) => (
                  <tr key={lk}>
                    <td style={{ border: "1px solid #CBD5E1", padding: "5px 8px", background: "#F8FAFC", fontWeight: 600, width: "20%", color: "#334155" }}>{lk}</td>
                    <td style={{ border: "1px solid #CBD5E1", padding: "5px 8px", width: "30%" }}>{lv}</td>
                    <td style={{ border: "1px solid #CBD5E1", padding: "5px 8px", background: "#F8FAFC", fontWeight: 600, width: "20%", color: "#334155" }}>{rk}</td>
                    <td style={{ border: "1px solid #CBD5E1", padding: "5px 8px", width: "30%", fontFamily: rk.includes("Account") || rk.includes("PAN") || rk.includes("UAN") || rk.includes("ESIC") ? "monospace" : "inherit" }}>{rv}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Section C — Attendance Summary */}
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#0F274A", marginBottom: 5 }}>
              Attendance Summary
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5, border: "1px solid #CBD5E1", textAlign: "center" }}>
              <thead>
                <tr style={{ background: "#EFF6FF", color: "#0F274A" }}>
                  <th style={{ border: "1px solid #CBD5E1", padding: "6px" }}>Working Days</th>
                  <th style={{ border: "1px solid #CBD5E1", padding: "6px" }}>Present Days</th>
                  <th style={{ border: "1px solid #CBD5E1", padding: "6px" }}>Paid Leave</th>
                  <th style={{ border: "1px solid #CBD5E1", padding: "6px" }}>Unpaid Leave</th>
                  <th style={{ border: "1px solid #CBD5E1", padding: "6px" }}>Payable Days</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ fontWeight: 600 }}>
                  <td style={{ border: "1px solid #CBD5E1", padding: "6px" }}>{record.attendance.workingDays}</td>
                  <td style={{ border: "1px solid #CBD5E1", padding: "6px" }}>{record.attendance.presentDays}</td>
                  <td style={{ border: "1px solid #CBD5E1", padding: "6px" }}>{record.attendance.paidLeave}</td>
                  <td style={{ border: "1px solid #CBD5E1", padding: "6px" }}>{record.attendance.unpaidLeave}</td>
                  <td style={{ border: "1px solid #CBD5E1", padding: "6px", color: "#1D4ED8", fontWeight: 700 }}>{record.attendance.payableDays}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section D — Earnings & Deductions */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5, border: "1px solid #CBD5E1" }}>
              <thead>
                <tr style={{ background: "#0F274A", color: "#FFFFFF" }}>
                  <th style={{ padding: "6px 8px", textAlign: "left", border: "1px solid #0F274A" }}>EARNINGS</th>
                  <th style={{ padding: "6px 8px", textAlign: "right", border: "1px solid #0F274A", width: 100 }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {earnRows.map((row) => (
                  <tr key={row.label}>
                    <td style={{ padding: "5px 8px", border: "1px solid #CBD5E1" }}>{row.label}</td>
                    <td style={{ padding: "5px 8px", border: "1px solid #CBD5E1", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{fmtInr(row.amount)}</td>
                  </tr>
                ))}
                <tr style={{ background: "#EFF6FF", fontWeight: 700 }}>
                  <td style={{ padding: "6px 8px", border: "1px solid #CBD5E1" }}>Gross Earnings</td>
                  <td style={{ padding: "6px 8px", border: "1px solid #CBD5E1", textAlign: "right", color: "#0F274A", fontVariantNumeric: "tabular-nums" }}>{fmtInr(record.gross)}</td>
                </tr>
              </tbody>
            </table>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11.5, border: "1px solid #CBD5E1" }}>
              <thead>
                <tr style={{ background: "#0F274A", color: "#FFFFFF" }}>
                  <th style={{ padding: "6px 8px", textAlign: "left", border: "1px solid #0F274A" }}>DEDUCTIONS</th>
                  <th style={{ padding: "6px 8px", textAlign: "right", border: "1px solid #0F274A", width: 100 }}>Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                {dedRows.map((row) => (
                  <tr key={row.label}>
                    <td style={{ padding: "5px 8px", border: "1px solid #CBD5E1" }}>{row.label}</td>
                    <td style={{ padding: "5px 8px", border: "1px solid #CBD5E1", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{fmtInr(row.amount)}</td>
                  </tr>
                ))}
                <tr style={{ background: "#FEF2F2", fontWeight: 700 }}>
                  <td style={{ padding: "6px 8px", border: "1px solid #CBD5E1" }}>Total Deductions</td>
                  <td style={{ padding: "6px 8px", border: "1px solid #CBD5E1", textAlign: "right", color: "#991B1B", fontVariantNumeric: "tabular-nums" }}>{fmtInr(record.totalDeductions)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section E — Net Payable Salary */}
          <div
            style={{
              marginTop: 16,
              background: "#EFF6FF",
              border: "1.5px solid #1D4ED8",
              borderRadius: 6,
              padding: "12px 16px",
            }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.25fr", gap: 10, alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 10.5, color: "#475569", textTransform: "uppercase", fontWeight: 600 }}>Gross Earnings</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{fmtInr(record.gross)}</div>
              </div>
              <div>
                <div style={{ fontSize: 10.5, color: "#475569", textTransform: "uppercase", fontWeight: 600 }}>Total Deductions</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#991B1B", marginTop: 2 }}>{fmtInr(record.totalDeductions)}</div>
              </div>
              <div style={{ textAlign: "right", borderLeft: "1px solid #BFDBFE", paddingLeft: 12 }}>
                <div style={{ fontSize: 10.5, color: "#1D4ED8", textTransform: "uppercase", fontWeight: 700 }}>Net Payable Salary</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#0F274A", marginTop: 1, fontVariantNumeric: "tabular-nums" }}>{fmtInr(record.net)}</div>
              </div>
            </div>
            <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px dashed #93C5FD", fontSize: 11.5, color: "#1E3A8A" }}>
              <strong>Amount in Words:</strong> {numberToIndianWords(record.net)}
            </div>
          </div>

          {!record.payrollFinalised && (
            <div style={{ marginTop: 12, padding: "8px 10px", background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 4, fontSize: 11, color: "#9A3412", textAlign: "center" }}>
              Preview layout only — payroll is not yet finalised for this employee.
            </div>
          )}
        </div>

        {/* Section F — Footer */}
        <div style={{ marginTop: 36, paddingTop: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 18, textAlign: "center", fontSize: 11, color: "#334155" }}>
            <div>
              <div style={{ height: 42, borderBottom: "1px solid #94A3B8", marginBottom: 6 }} />
              <strong>Prepared By</strong>
            </div>
            <div>
              <div style={{ height: 42, borderBottom: "1px solid #94A3B8", marginBottom: 6 }} />
              <strong>Authorised Signatory</strong>
            </div>
            <div>
              <div style={{ height: 42, border: "1px dashed #94A3B8", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 10, marginBottom: 6 }}>
                SCHOOL STAMP
              </div>
              <strong>Official Seal</strong>
            </div>
          </div>
          <div style={{ marginTop: 16, fontSize: 10, color: "#94A3B8", textAlign: "center" }}>
            This is a system-previewed A4 salary slip layout (UI preview only). Sensitive identifiers are masked.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SalarySlipsPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void academicYears; void user; void permissions;

  const navigate = useNavigate();
  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchName = activeBranch?.name || "Main Campus";

  // Filters
  const [fy, setFy] = useState(activeYear?.label || "2026-2027");
  const [month, setMonth] = useState("");
  const [branchFilter, setBranchFilter] = useState(branchName);
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loaded, setLoaded] = useState(false);

  // Employee records in temporary UI state
  const [records, setRecords] = useState(() => MOCK_SALARY_SLIPS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState([]);
  const [previewId, setPreviewId] = useState(null);
  const [bulkPreviewMode, setBulkPreviewMode] = useState(false);

  // Preview controls
  const [zoom, setZoom] = useState(80);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  // Modal & toast
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);
  const branchOptions = useMemo(
    () => [{ value: branchName, label: branchName }, { value: "City Branch", label: "City Branch" }],
    [branchName]
  );

  const filteredRecords = useMemo(() => {
    if (!loaded) return [];
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (deptFilter && r.department !== deptFilter) return false;
      if (desigFilter && r.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && r.staffType !== staffTypeFilter) return false;
      if (statusFilter !== "ALL" && r.slipStatus !== statusFilter) return false;
      if (q && !`${r.name} ${r.empCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [loaded, records, deptFilter, desigFilter, staffTypeFilter, statusFilter, search]);

  const finalisedCount = useMemo(() => filteredRecords.filter((r) => r.payrollFinalised).length, [filteredRecords]);
  const generatedCount = useMemo(() => filteredRecords.filter((r) => r.slipStatus === "Generated").length, [filteredRecords]);
  const pendingCount = useMemo(() => filteredRecords.filter((r) => r.slipStatus === "Pending").length, [filteredRecords]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = useMemo(
    () => filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRecords, safePage]
  );

  const previewList = useMemo(() => {
    if (bulkPreviewMode && selectedIds.length > 0) {
      return filteredRecords.filter((r) => selectedIds.includes(r.employeeId));
    }
    return filteredRecords;
  }, [bulkPreviewMode, selectedIds, filteredRecords]);

  const activePreviewIndex = useMemo(
    () => previewList.findIndex((r) => r.employeeId === previewId),
    [previewList, previewId]
  );
  const activeRecord = activePreviewIndex >= 0 ? previewList[activePreviewIndex] : null;

  const selectedRecords = useMemo(
    () => records.filter((r) => selectedIds.includes(r.employeeId)),
    [records, selectedIds]
  );
  const eligibleSelected = selectedRecords.filter((r) => r.payrollFinalised && r.slipStatus !== "On Hold");
  const holdSelected = selectedRecords.filter((r) => r.slipStatus === "On Hold");
  const notFinalisedSelected = selectedRecords.filter((r) => !r.payrollFinalised);
  const pendingSelected = selectedRecords.filter((r) => r.slipStatus === "Pending");

  const allFilteredSelected =
    filteredRecords.length > 0 && filteredRecords.every((r) => selectedIds.includes(r.employeeId));

  const handleLoad = () => {
    if (!month) {
      setToast({ type: "error", message: "Please select a Payroll Month before loading employees." });
      return;
    }
    setLoaded(true);
    setPage(1);
    setBulkPreviewMode(false);
    const first = records.find((r) => {
      if (deptFilter && r.department !== deptFilter) return false;
      if (desigFilter && r.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && r.staffType !== staffTypeFilter) return false;
      if (statusFilter !== "ALL" && r.slipStatus !== statusFilter) return false;
      return true;
    });
    if (first) setPreviewId(first.employeeId);
  };

  const handleReset = () => {
    setFy(activeYear?.label || "2026-2027");
    setMonth("");
    setBranchFilter(branchName);
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setStatusFilter("ALL");
    setSearch("");
    setPage(1);
    setSelectedIds([]);
    setPreviewId(null);
    setBulkPreviewMode(false);
    setLoaded(false);
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAllFiltered = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
      setBulkPreviewMode(false);
    } else {
      setSelectedIds(filteredRecords.map((r) => r.employeeId));
    }
  };

  const navigatePreview = (dir) => {
    if (!previewList.length) return;
    const nextIdx =
      activePreviewIndex < 0
        ? 0
        : (activePreviewIndex + dir + previewList.length) % previewList.length;
    setPreviewId(previewList[nextIdx].employeeId);
  };

  const handleConfirmGeneration = () => {
    const eligibleIds = new Set(eligibleSelected.map((r) => r.employeeId));
    setRecords((prev) =>
      prev.map((r) =>
        eligibleIds.has(r.employeeId)
          ? { ...r, slipStatus: "Generated", issueDate: "31-12-2026" }
          : r
      )
    );
    setConfirmOpen(false);
    setToast({
      type: "success",
      message: `${eligibleIds.size} salary slip(s) marked as Generated in UI preview only (not persisted).`,
    });
  };

  const hasNoFinalised = loaded && filteredRecords.length > 0 && finalisedCount === 0;

  return (
    <div className="ssg-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
      <style>{`
        .ssg-page .ssg-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .ssg-page .ssg-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .ssg-page .ssg-filter-card input, .ssg-page .ssg-filter-card select { height: 38px; box-sizing: border-box; }
        .ssg-page .ssg-split { display: grid; grid-template-columns: minmax(0, 45%) minmax(0, 55%); gap: 16px; align-items: start; }
        .ssg-page .ssg-sticky-bar {
          position: sticky; bottom: 0; z-index: 20;
          background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px;
          box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.08);
          padding: 12px 16px; display: flex; flex-wrap: wrap;
          justify-content: space-between; align-items: center; gap: 12px;
        }
        @media (max-width: 1080px) { .ssg-page .ssg-split { grid-template-columns: 1fr; } }
        @media (max-width: 960px) { .ssg-page .ssg-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .ssg-page .ssg-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Salary Slip Generation
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-muted)" }}>
            Preview and prepare A4 portrait salary slips for finalised payroll periods. UI preview only.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="secondary" disabled title="Printing requires backend integration">
            <Printer size={15} /> Print
          </Button>
          <Button variant="secondary" disabled title="PDF generation requires backend integration">
            <Download size={15} /> Download PDF
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="ssg-kpi-grid">
        {[
          { label: "Total Employees", value: loaded ? filteredRecords.length : 0, icon: Users, bg: "#EFF6FF", color: "#1D4ED8" },
          { label: "Payroll Finalised", value: loaded ? finalisedCount : 0, icon: FileCheck2, bg: "#EEF2FF", color: "#4338CA" },
          { label: "Salary Slips Generated", value: loaded ? generatedCount : 0, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857" },
          { label: "Pending Generation", value: loaded ? pendingCount : 0, icon: Clock, bg: "#FFF7ED", color: "#C2410C" },
        ].map(({ label, value, icon: Icon, bg, color }) => (
          <div
            key={label}
            style={{
              background: "#FFFFFF",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Filter Section */}
      <div className="ssg-filter-card" style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="ssg-filter-grid">
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Financial Year</label>
            <SearchableSelect options={FY_OPTIONS} value={fy} onChange={setFy} placeholder="Select FY" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Payroll Month *</label>
            <SearchableSelect options={MONTH_OPTIONS} value={month} onChange={setMonth} placeholder="Select month" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Branch</label>
            <SearchableSelect options={branchOptions} value={branchFilter} onChange={setBranchFilter} placeholder="Select branch" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Department</label>
            <SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Designation</label>
            <SearchableSelect options={[{ value: "", label: "All Designations" }, ...desigOptions]} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} placeholder="All Designations" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Staff Type</label>
            <SearchableSelect options={STAFF_TYPE_OPTIONS} value={staffTypeFilter} onChange={(v) => { setStaffTypeFilter(v || "ALL"); setPage(1); }} placeholder="All Staff" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Generation Status</label>
            <SearchableSelect options={STATUS_OPTIONS} value={statusFilter} onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }} placeholder="All Statuses" />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={handleReset}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
          <Button onClick={handleLoad}>
            <Users size={14} /> Load Employees
          </Button>
        </div>
      </div>

      {/* Main Content */}
      {!loaded ? (
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: "56px 24px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: 10,
          }}
        >
          <div style={{ width: 52, height: 52, borderRadius: 14, background: "#EFF6FF", color: "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <FileText size={24} />
          </div>
          <div style={{ fontSize: 16, fontWeight: 600, color: "var(--heading)" }}>
            Select a payroll month to load employees.
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", maxWidth: 420 }}>
            Choose a Payroll Month in the filter panel above and click <strong>Load Employees</strong> to preview salary slips.
          </div>
        </div>
      ) : hasNoFinalised ? (
        <div
          style={{
            background: "#FFFFFF",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: "56px 24px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: 10,
          }}
        >
          <div style={{ width: 52, height: 52, borderRadius: 14, background: "#FFF7ED", color: "#C2410C", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <AlertCircle size={24} />
          </div>
          <div style={{ fontSize: 16, fontWeight: 600, color: "var(--heading)" }}>
            No finalised payroll records available.
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", maxWidth: 420 }}>
            Finalise employee payroll records first before generating A4 salary slips.
          </div>
          <Button onClick={() => navigate("/workspace/hrms/payroll/processing")} style={{ marginTop: 4 }}>
            Go to Payroll Processing
          </Button>
        </div>
      ) : (
        <div className="ssg-split">
          {/* Left Panel — Employee Selection (45%) */}
          <div style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ padding: "14px 16px", borderBottom: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>
                  Employee Selection ({filteredRecords.length})
                </span>
                <span style={{ fontSize: 12.5, color: "#1D4ED8", fontWeight: 600 }}>
                  Selected: {selectedIds.length}
                </span>
              </div>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
                <Input
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Search by employee name or ID..."
                  style={{ paddingLeft: 32, height: 36 }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontWeight: 500, color: "var(--heading)" }}>
                  <input type="checkbox" checked={allFilteredSelected} onChange={toggleAllFiltered} />
                  Select All Filtered ({filteredRecords.length})
                </label>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setSelectedIds([]); setBulkPreviewMode(false); }}
                    style={{ background: "none", border: "none", color: "#DC2626", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0 }}
                  >
                    Clear Selection
                  </button>
                )}
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                    <th style={{ padding: "9px 10px", width: 34 }} />
                    <th style={{ padding: "9px 8px" }}>Employee</th>
                    <th style={{ padding: "9px 8px" }}>Department</th>
                    <th style={{ padding: "9px 8px", textAlign: "right" }}>Net Salary</th>
                    <th style={{ padding: "9px 8px" }}>Status</th>
                    <th style={{ padding: "9px 10px", textAlign: "center" }}>Preview</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>
                        No employees match the current filters.
                      </td>
                    </tr>
                  ) : (
                    pagedRecords.map((r) => {
                      const isPreviewed = r.employeeId === previewId;
                      const isChecked = selectedIds.includes(r.employeeId);
                      const badge = statusBadgeStyle(r.slipStatus);
                      return (
                        <tr
                          key={r.employeeId}
                          style={{
                            borderBottom: "1px solid var(--border)",
                            background: isPreviewed ? "#EFF6FF" : "#FFFFFF",
                            boxShadow: isPreviewed ? "inset 3px 0 0 #1D4ED8" : "none",
                          }}
                        >
                          <td style={{ padding: "10px 10px" }}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleOne(r.employeeId)}
                              aria-label={`Select ${r.name}`}
                            />
                          </td>
                          <td style={{ padding: "10px 8px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div
                                style={{
                                  width: 30,
                                  height: 30,
                                  borderRadius: "50%",
                                  background: r.avatarBg,
                                  color: r.avatarColor,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                }}
                              >
                                {r.initials}
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: "var(--heading)", lineHeight: 1.25 }}>{r.name}</div>
                                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{r.empCode}</div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "10px 8px", color: "#334155" }}>{r.department}</td>
                          <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                            {r.payrollFinalised ? fmtInr(r.net) : "—"}
                          </td>
                          <td style={{ padding: "10px 8px" }}>
                            <span
                              style={{
                                display: "inline-block",
                                fontSize: 10.5,
                                fontWeight: 600,
                                padding: "2px 8px",
                                borderRadius: 999,
                                background: badge.bg,
                                color: badge.color,
                                border: `1px solid ${badge.border}`,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {r.slipStatus}
                            </span>
                          </td>
                          <td style={{ padding: "10px 10px", textAlign: "center" }}>
                            <button
                              type="button"
                              onClick={() => { setPreviewId(r.employeeId); setBulkPreviewMode(false); }}
                              title="Preview Salary Slip"
                              style={{
                                border: "1px solid var(--border)",
                                background: isPreviewed ? "#1D4ED8" : "#FFFFFF",
                                color: isPreviewed ? "#FFFFFF" : "#334155",
                                borderRadius: 6,
                                padding: "5px 7px",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                              }}
                            >
                              <Eye size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div style={{ padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: "var(--text-muted)", borderTop: "1px solid var(--border)" }}>
              <span>
                Page {safePage} of {totalPages}
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                <Button variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ padding: "4px 10px", fontSize: 12 }}>
                  Previous
                </Button>
                <Button variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ padding: "4px 10px", fontSize: 12 }}>
                  Next
                </Button>
              </div>
            </div>
          </div>

          {/* Right Panel — Live Salary Slip Preview (55%) */}
          <div style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            {/* Preview Toolbar */}
            <div
              style={{
                padding: "10px 14px",
                borderBottom: "1px solid var(--border)",
                background: "#F8FAFC",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Button variant="secondary" disabled={!previewList.length} onClick={() => navigatePreview(-1)} style={{ padding: "5px 8px" }} title="Previous Employee">
                  <ChevronLeft size={15} />
                </Button>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--heading)", minWidth: 70, textAlign: "center" }}>
                  {previewList.length && activePreviewIndex >= 0 ? `${activePreviewIndex + 1} of ${previewList.length}` : "0 of 0"}
                </span>
                <Button variant="secondary" disabled={!previewList.length} onClick={() => navigatePreview(1)} style={{ padding: "5px 8px" }} title="Next Employee">
                  <ChevronRight size={15} />
                </Button>
                {bulkPreviewMode && selectedIds.length > 0 && (
                  <span style={{ fontSize: 11, fontWeight: 600, background: "#DBEAFE", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999 }}>
                    Bulk Preview ({selectedIds.length})
                  </span>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Button variant="secondary" onClick={() => setZoom((z) => Math.max(50, z - 10))} style={{ padding: "5px 8px" }} title="Zoom Out">
                  <ZoomOut size={15} />
                </Button>
                <span style={{ fontSize: 12, fontWeight: 600, minWidth: 40, textAlign: "center" }}>{zoom}%</span>
                <Button variant="secondary" onClick={() => setZoom((z) => Math.min(130, z + 10))} style={{ padding: "5px 8px" }} title="Zoom In">
                  <ZoomIn size={15} />
                </Button>
                <Button variant="secondary" onClick={() => setZoom(80)} style={{ padding: "5px 10px", fontSize: 12 }}>
                  Fit to Screen
                </Button>
                <Button variant="secondary" disabled={!activeRecord} onClick={() => setFullscreenOpen(true)} style={{ padding: "5px 8px" }} title="Fullscreen Preview">
                  <Maximize2 size={15} />
                </Button>
              </div>
            </div>

            {/* Preview Canvas */}
            <div style={{ background: "#E2E8F0", padding: 20, overflow: "auto", maxHeight: 740, minHeight: 520 }}>
              {!activeRecord ? (
                <div
                  style={{
                    height: 460,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    gap: 10,
                    color: "#475569",
                  }}
                >
                  <div style={{ width: 52, height: 52, borderRadius: 14, background: "#FFFFFF", color: "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(15,23,42,0.08)" }}>
                    <FileText size={24} />
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: "#0F172A" }}>
                    Select an employee to preview their salary slip.
                  </div>
                </div>
              ) : (
                <SalarySlipDocument
                  record={activeRecord}
                  schoolName={schoolName}
                  branchName={branchFilter}
                  month={month || "December 2026"}
                  fy={fy}
                  zoom={zoom}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Action Bar */}
      <div className="ssg-sticky-bar">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 13, color: "var(--text-muted)" }}>
          <span>Selected Employees: <strong style={{ color: "var(--heading)" }}>{selectedRecords.length}</strong></span>
          <span>Eligible Employees: <strong style={{ color: "#15803D" }}>{eligibleSelected.length}</strong></span>
          <span>Pending Employees: <strong style={{ color: "#C2410C" }}>{pendingSelected.length}</strong></span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Button variant="secondary" disabled={selectedIds.length === 0} onClick={() => { setSelectedIds([]); setBulkPreviewMode(false); }}>
            Clear Selection
          </Button>
          <Button
            variant="secondary"
            disabled={selectedIds.length === 0}
            onClick={() => {
              setBulkPreviewMode(true);
              setPreviewId(selectedIds[0]);
              setToast({ type: "success", message: `Bulk preview active for ${selectedIds.length} selected employee(s).` });
            }}
          >
            <Eye size={14} /> Preview Selected
          </Button>
          <Button disabled={selectedIds.length === 0} onClick={() => setConfirmOpen(true)}>
            <Sparkles size={14} /> Generate Salary Slips
          </Button>
          <Button variant="secondary" disabled title="PDF generation requires backend integration">
            <Download size={14} /> Download PDF
          </Button>
          <Button variant="secondary" disabled title="Printing requires backend integration">
            <Printer size={14} /> Print Selected
          </Button>
        </div>
      </div>

      {/* Fullscreen Preview Modal */}
      {fullscreenOpen && activeRecord && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 90,
            background: "rgba(15, 23, 42, 0.72)",
            display: "flex",
            flexDirection: "column",
            padding: 20,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#FFFFFF", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <strong>{activeRecord.name} — {activeRecord.empCode}</strong>
              <span style={{ fontSize: 12, opacity: 0.85 }}>({activePreviewIndex + 1} of {previewList.length})</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Button variant="secondary" onClick={() => navigatePreview(-1)}><ChevronLeft size={15} /> Prev</Button>
              <Button variant="secondary" onClick={() => navigatePreview(1)}>Next <ChevronRight size={15} /></Button>
              <Button variant="secondary" onClick={() => setFullscreenOpen(false)}><Minimize2 size={15} /> Close</Button>
            </div>
          </div>
          <div style={{ flex: 1, overflow: "auto", background: "#CBD5E1", borderRadius: 10, padding: 24 }}>
            <SalarySlipDocument
              record={activeRecord}
              schoolName={schoolName}
              branchName={branchFilter}
              month={month || "December 2026"}
              fy={fy}
              zoom={100}
            />
          </div>
        </div>
      )}

      {/* Generation Confirmation Modal */}
      {confirmOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 95,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div style={{ background: "#FFFFFF", borderRadius: 12, width: "100%", maxWidth: 480, boxShadow: "0 20px 50px rgba(15,23,42,0.22)", overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Confirm Salary Slip Generation</h3>
              <button type="button" onClick={() => setConfirmOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 13 }}>
                <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Payroll Month</div>
                  <div style={{ fontWeight: 700, color: "var(--heading)", marginTop: 2 }}>{month || "December 2026"}</div>
                </div>
                <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Financial Year</div>
                  <div style={{ fontWeight: 700, color: "var(--heading)", marginTop: 2 }}>{fy}</div>
                </div>
                <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11.5, color: "#1E40AF" }}>Selected Employees</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: "#1D4ED8", marginTop: 2 }}>{selectedRecords.length}</div>
                </div>
                <div style={{ background: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11.5, color: "#065F46" }}>Eligible Employees</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: "#047857", marginTop: 2 }}>{eligibleSelected.length}</div>
                </div>
                <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11.5, color: "#991B1B" }}>Employees on Hold</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: "#B91C1C", marginTop: 2 }}>{holdSelected.length}</div>
                </div>
                <div style={{ background: "#F1F5F9", border: "1px solid #CBD5E1", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11.5, color: "#475569" }}>Without Finalised Payroll</div>
                  <div style={{ fontWeight: 700, fontSize: 18, color: "#334155", marginTop: 2 }}>{notFinalisedSelected.length}</div>
                </div>
              </div>
              <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#92400E" }}>
                <strong>UI Preview Only:</strong> Confirming updates only temporary component state. No actual salary slips are generated, stored, printed, or sent.
              </div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button disabled={eligibleSelected.length === 0} onClick={handleConfirmGeneration}>
                Confirm Generation
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <ToastNotification
          type={toast.type}
          message={toast.message}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
