import React, { useMemo, useState } from "react";
import {
  Ban,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Eye,
  IndianRupee,
  Landmark,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import {
  MOCK_DEPARTMENTS,
  MOCK_LOANS,
  MOCK_REPAYMENT_HISTORY,
  MOCK_STAFF,
} from "../../../data/hrmsMockData.js";

const TABS = [
  { id: "all", label: "All Records" },
  { id: "active-loans", label: "Active Loans" },
  { id: "advances", label: "Salary Advances" },
  { id: "completed", label: "Completed" },
  { id: "history", label: "Repayment History" },
];

const TYPE_OPTIONS = [
  { value: "ALL", label: "All Types" },
  { value: "Staff Loan", label: "Staff Loan" },
  { value: "Salary Advance", label: "Salary Advance" },
];

const STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "Pending Approval", label: "Pending Approval" },
  { value: "Active", label: "Active" },
  { value: "Completed", label: "Completed" },
  { value: "Rejected", label: "Rejected" },
  { value: "Cancelled", label: "Cancelled" },
];

const FY_OPTIONS = [
  { value: "2026-2027", label: "2026-2027" },
  { value: "2025-2026", label: "2025-2026" },
];

const PAGE_SIZE = 5;

function fmtInr(n) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`;
}

function loanBadgeStyle(status) {
  if (status === "Active") return { bg: "#DBEAFE", color: "#1D4ED8", border: "#BFDBFE" };
  if (status === "Completed") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Pending Approval") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (status === "Rejected") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function schedBadgeStyle(status) {
  if (status === "Paid") return { bg: "#DCFCE7", color: "#15803D" };
  if (status === "Partially Paid") return { bg: "#FEF3C7", color: "#B45309" };
  if (status === "Pending") return { bg: "#FFEDD5", color: "#C2410C" };
  return { bg: "#F1F5F9", color: "#475569" };
}

const EMPTY_FORM = {
  employeeId: "",
  type: "Staff Loan",
  applicationDate: "2026-12-31",
  requestedAmount: "",
  approvedAmount: "",
  reason: "",
  disbursementDate: "",
  repaymentStartMonth: "",
  instalments: "",
  monthlyInstalment: "",
  repaymentMethod: "Salary Deduction",
  remarks: "",
};

export default function LoanAdvancePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void academicYears; void user; void permissions;

  const branchLabel = activeBranch?.name || "Main Campus";
  const yearLabel = activeYear?.label || "2026-2027";

  // Temporary React state (no localStorage / API)
  const [records, setRecords] = useState(() => MOCK_LOANS);
  const [repayments, setRepayments] = useState(() => MOCK_REPAYMENT_HISTORY);
  const [activeTab, setActiveTab] = useState("all");

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fyFilter, setFyFilter] = useState("2026-2027");
  const [page, setPage] = useState(1);

  // Drawers & Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewRecord, setViewRecord] = useState(null);
  const [viewSection, setViewSection] = useState("details"); // details | schedule
  const [repayTarget, setRepayTarget] = useState(null);
  const [repayForm, setRepayForm] = useState({
    paymentDate: "2026-12-31",
    amount: "",
    method: "Direct Payment",
    txRef: "",
    remarks: "",
  });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const employeeOptions = useMemo(
    () => MOCK_STAFF.map((s) => ({ value: s.id, label: `${s.name} (${s.employeeId})` })),
    []
  );
  const selectedStaff = useMemo(
    () => MOCK_STAFF.find((s) => s.id === form.employeeId) || null,
    [form.employeeId]
  );

  // Summary metrics
  const metrics = useMemo(() => {
    const loanTotal = records.filter((r) => r.type === "Staff Loan" && r.status !== "Rejected" && r.status !== "Cancelled").reduce((a, r) => a + r.approvedAmount, 0);
    const advTotal = records.filter((r) => r.type === "Salary Advance" && r.status !== "Rejected" && r.status !== "Cancelled").reduce((a, r) => a + r.approvedAmount, 0);
    const recovered = records.reduce((a, r) => a + r.recoveredAmount, 0);
    const outstanding = records.filter((r) => r.status === "Active" || r.status === "Pending Approval").reduce((a, r) => a + r.outstandingAmount, 0);
    return { loanTotal, advTotal, recovered, outstanding };
  }, [records]);

  const tabFiltered = useMemo(() => {
    return records.filter((r) => {
      if (activeTab === "active-loans") return r.type === "Staff Loan" && r.status === "Active";
      if (activeTab === "advances") return r.type === "Salary Advance";
      if (activeTab === "completed") return r.status === "Completed";
      return true;
    });
  }, [records, activeTab]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tabFiltered.filter((r) => {
      if (fyFilter && r.fy !== fyFilter) return false;
      if (deptFilter && r.department !== deptFilter) return false;
      if (typeFilter !== "ALL" && r.type !== typeFilter) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (q && !`${r.name} ${r.empCode} ${r.refNo}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tabFiltered, fyFilter, deptFilter, typeFilter, statusFilter, search]);

  const filteredRepayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repayments.filter((rep) => {
      if (typeFilter !== "ALL" && rep.type !== typeFilter) return false;
      if (q && !`${rep.name} ${rep.empCode} ${rep.refNo} ${rep.txRef}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [repayments, typeFilter, search]);

  const totalPages = Math.max(1, Math.ceil((activeTab === "history" ? filteredRepayments.length : filteredRecords.length) / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRecords = useMemo(
    () => filteredRecords.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRecords, safePage]
  );
  const pagedRepayments = useMemo(
    () => filteredRepayments.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredRepayments, safePage]
  );

  const resetFilters = () => {
    setSearch("");
    setDeptFilter("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
    setFyFilter("2026-2027");
    setPage(1);
  };

  const openNewForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditForm = (rec) => {
    setEditingId(rec.id);
    setForm({
      employeeId: rec.employeeId,
      type: rec.type,
      applicationDate: rec.applicationDate,
      requestedAmount: String(rec.requestedAmount || ""),
      approvedAmount: String(rec.approvedAmount || ""),
      reason: rec.reason || "",
      disbursementDate: rec.disbursementDate || "",
      repaymentStartMonth: rec.repaymentStartMonth === "—" ? "" : rec.repaymentStartMonth,
      instalments: String(rec.instalments || ""),
      monthlyInstalment: String(rec.monthlyInstalment || ""),
      repaymentMethod: rec.repaymentMethod || "Salary Deduction",
      remarks: rec.remarks || "",
    });
    setFormOpen(true);
  };

  const saveDraftPreview = () => {
    if (!selectedStaff) {
      setToast({ type: "error", message: "Please select an employee first." });
      return;
    }
    const reqAmt = Number(form.requestedAmount || 0);
    const appAmt = Number(form.approvedAmount || reqAmt || 0);
    const inst = Number(form.instalments || 0);
    const monthly = Number(form.monthlyInstalment || 0);

    if (editingId) {
      setRecords((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? {
                ...r,
                type: form.type,
                applicationDate: form.applicationDate,
                requestedAmount: reqAmt,
                approvedAmount: appAmt,
                reason: form.reason,
                disbursementDate: form.disbursementDate,
                repaymentStartMonth: form.repaymentStartMonth || "—",
                instalments: inst,
                monthlyInstalment: monthly,
                repaymentMethod: form.repaymentMethod,
                remarks: form.remarks,
              }
            : r
        )
      );
      setToast({ type: "success", message: `Updated ${selectedStaff.name} draft in UI session only.` });
    } else {
      const nextNum = String(records.length + 1).padStart(3, "0");
      const newRec = {
        id: `ln-tmp-${Date.now()}`,
        refNo: `${form.type === "Staff Loan" ? "LN" : "ADV"}-2026-${nextNum}`,
        employeeId: selectedStaff.id,
        empCode: selectedStaff.employeeId,
        name: selectedStaff.name,
        initials: selectedStaff.initials,
        avatarBg: selectedStaff.avatarBg,
        avatarColor: selectedStaff.avatarColor,
        department: selectedStaff.department,
        designation: selectedStaff.designation,
        type: form.type,
        fy: fyFilter,
        applicationDate: form.applicationDate,
        requestedAmount: reqAmt,
        approvedAmount: appAmt,
        disbursementDate: form.disbursementDate,
        repaymentStartMonth: form.repaymentStartMonth || "—",
        instalments: inst,
        monthlyInstalment: monthly,
        recoveredAmount: 0,
        outstandingAmount: appAmt,
        repaymentMethod: form.repaymentMethod,
        reason: form.reason,
        remarks: form.remarks,
        status: "Pending Approval",
        schedule: [],
      };
      setRecords((prev) => [newRec, ...prev]);
      setToast({ type: "success", message: "Draft saved to temporary UI state (not persisted)." });
    }
    setFormOpen(false);
  };

  const handleRecordRepayment = () => {
    if (!repayTarget) return;
    const amt = Number(repayForm.amount || 0);
    if (amt <= 0) {
      setToast({ type: "error", message: "Enter a payment amount greater than 0." });
      return;
    }
    setRepayments((prev) => [
      {
        id: `rep-tmp-${Date.now()}`,
        refNo: repayTarget.refNo,
        employeeId: repayTarget.employeeId,
        empCode: repayTarget.empCode,
        name: repayTarget.name,
        type: repayTarget.type,
        paymentDate: repayForm.paymentDate,
        amount: amt,
        method: repayForm.method,
        txRef: repayForm.txRef || "UI-PREVIEW",
        remarks: repayForm.remarks || "Recorded in UI preview state.",
      },
      ...prev,
    ]);
    setToast({ type: "success", message: `Repayment of ${fmtInr(amt)} previewed in session state (no real deduction).` });
    setRepayTarget(null);
    setRepayForm({ paymentDate: "2026-12-31", amount: "", method: "Direct Payment", txRef: "", remarks: "" });
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    setRecords((prev) => prev.map((r) => (r.id === cancelTarget.id ? { ...r, status: "Cancelled" } : r)));
    setToast({ type: "success", message: `${cancelTarget.refNo} marked as Cancelled (UI session only).` });
    setCancelTarget(null);
  };

  return (
    <div className="lam-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .lam-page .lam-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .lam-page .lam-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .lam-page .lam-filter-card input, .lam-page .lam-filter-card select { height: 38px; box-sizing: border-box; }
        .lam-page .lam-kpi-card { cursor: pointer; transition: border-color 0.15s ease, box-shadow 0.15s ease; }
        .lam-page .lam-kpi-card:hover { border-color: #93C5FD; box-shadow: 0 4px 12px rgba(29,78,216,0.08); }
        @media (max-width: 960px) { .lam-page .lam-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .lam-page .lam-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Loan &amp; Advance Management
          </h1>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 4, fontSize: 13, color: "var(--text-muted)" }}>
            <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{branchLabel}</span>
            <span style={{ background: "#F1F5F9", color: "#334155", padding: "2px 8px", borderRadius: 999, fontWeight: 600, fontSize: 11.5 }}>{yearLabel}</span>
            <span>UI preview mode — no actual disbursements or salary deductions.</span>
          </div>
        </div>
        <Button onClick={openNewForm}>
          <Plus size={15} /> New Loan / Advance
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="lam-kpi-grid">
        {[
          { label: "Total Loan Amount", value: fmtInr(metrics.loanTotal), icon: Landmark, bg: "#EFF6FF", color: "#1D4ED8", onClick: () => { setActiveTab("active-loans"); setTypeFilter("Staff Loan"); setPage(1); } },
          { label: "Total Salary Advances", value: fmtInr(metrics.advTotal), icon: Wallet, bg: "#EEF2FF", color: "#4338CA", onClick: () => { setActiveTab("advances"); setTypeFilter("Salary Advance"); setPage(1); } },
          { label: "Amount Recovered", value: fmtInr(metrics.recovered), icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", onClick: () => { setActiveTab("history"); setPage(1); } },
          { label: "Outstanding Balance", value: fmtInr(metrics.outstanding), icon: IndianRupee, bg: "#FFF7ED", color: "#C2410C", onClick: () => { setActiveTab("all"); setStatusFilter("Active"); setPage(1); } },
        ].map(({ label, value, icon: Icon, bg, color, onClick }) => (
          <div
            key={label}
            className="lam-kpi-card"
            onClick={onClick}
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
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--heading)", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>{value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, borderBottom: "1px solid var(--border)", paddingBottom: 1 }}>
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => { setActiveTab(t.id); setPage(1); }}
              style={{
                background: active ? "#EFF6FF" : "transparent",
                color: active ? "#1D4ED8" : "#475569",
                border: "none",
                borderBottom: active ? "2px solid #1D4ED8" : "2px solid transparent",
                padding: "9px 14px",
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                borderRadius: "8px 8px 0 0",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="lam-filter-card" style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
        <div className="lam-filter-grid">
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Search</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by employee name, ID, or ref no..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Department</label>
            <SearchableSelect options={[{ value: "", label: "All Departments" }, ...deptOptions]} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Loan / Advance Type</label>
            <SearchableSelect options={TYPE_OPTIONS} value={typeFilter} onChange={(v) => { setTypeFilter(v || "ALL"); setPage(1); }} placeholder="All Types" />
          </div>
          {activeTab !== "history" && (
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Status</label>
              <SearchableSelect options={STATUS_OPTIONS} value={statusFilter} onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }} placeholder="All Statuses" />
            </div>
          )}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4, color: "var(--heading)" }}>Financial Year</label>
            <SearchableSelect options={FY_OPTIONS} value={fyFilter} onChange={(v) => { setFyFilter(v || "2026-2027"); setPage(1); }} placeholder="Select FY" />
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
          <Button variant="secondary" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Table Card */}
      <div style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        {activeTab === "history" ? (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "11px 12px" }}>Ref No.</th>
                  <th style={{ padding: "11px 12px" }}>Employee</th>
                  <th style={{ padding: "11px 12px" }}>Type</th>
                  <th style={{ padding: "11px 12px" }}>Payment Date</th>
                  <th style={{ padding: "11px 12px", textAlign: "right" }}>Amount</th>
                  <th style={{ padding: "11px 12px" }}>Method</th>
                  <th style={{ padding: "11px 12px" }}>Transaction Ref</th>
                  <th style={{ padding: "11px 12px" }}>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {pagedRepayments.length === 0 ? (
                  <tr><td colSpan={8} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No repayment history records found.</td></tr>
                ) : (
                  pagedRepayments.map((rep) => (
                    <tr key={rep.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "11px 12px", fontWeight: 600, color: "#1D4ED8" }}>{rep.refNo}</td>
                      <td style={{ padding: "11px 12px" }}>
                        <div style={{ fontWeight: 600, color: "var(--heading)" }}>{rep.name}</div>
                        <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{rep.empCode}</div>
                      </td>
                      <td style={{ padding: "11px 12px" }}>{rep.type}</td>
                      <td style={{ padding: "11px 12px" }}>{rep.paymentDate}</td>
                      <td style={{ padding: "11px 12px", textAlign: "right", fontWeight: 600, color: "#15803D", fontVariantNumeric: "tabular-nums" }}>{fmtInr(rep.amount)}</td>
                      <td style={{ padding: "11px 12px" }}>{rep.method}</td>
                      <td style={{ padding: "11px 12px", fontFamily: "monospace", fontSize: 12 }}>{rep.txRef}</td>
                      <td style={{ padding: "11px 12px", color: "#475569" }}>{rep.remarks}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "10px 12px" }}>Employee</th>
                  <th style={{ padding: "10px 10px" }}>Employee ID</th>
                  <th style={{ padding: "10px 10px" }}>Department</th>
                  <th style={{ padding: "10px 10px" }}>Type</th>
                  <th style={{ padding: "10px 10px", textAlign: "right" }}>Approved</th>
                  <th style={{ padding: "10px 10px", textAlign: "right" }}>Monthly EMI</th>
                  <th style={{ padding: "10px 10px", textAlign: "right" }}>Recovered</th>
                  <th style={{ padding: "10px 10px", textAlign: "right" }}>Outstanding</th>
                  <th style={{ padding: "10px 10px" }}>Start Date</th>
                  <th style={{ padding: "10px 10px" }}>Status</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedRecords.length === 0 ? (
                  <tr><td colSpan={11} style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>No loan or advance records match the selected filters.</td></tr>
                ) : (
                  pagedRecords.map((r) => {
                    const badge = loanBadgeStyle(r.status);
                    return (
                      <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ width: 30, height: 30, borderRadius: "50%", background: r.avatarBg, color: r.avatarColor, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              {r.initials}
                            </div>
                            <span style={{ fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>{r.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "10px 10px", color: "#334155", whiteSpace: "nowrap" }}>{r.empCode}</td>
                        <td style={{ padding: "10px 10px", color: "#475569" }}>{r.department}</td>
                        <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{r.type}</td>
                        <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{fmtInr(r.approvedAmount)}</td>
                        <td style={{ padding: "10px 10px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{r.monthlyInstalment ? fmtInr(r.monthlyInstalment) : "—"}</td>
                        <td style={{ padding: "10px 10px", textAlign: "right", color: "#15803D", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{fmtInr(r.recoveredAmount)}</td>
                        <td style={{ padding: "10px 10px", textAlign: "right", color: r.outstandingAmount > 0 ? "#C2410C" : "#64748B", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{fmtInr(r.outstandingAmount)}</td>
                        <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{r.disbursementDate || r.applicationDate}</td>
                        <td style={{ padding: "10px 10px" }}>
                          <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`, whiteSpace: "nowrap" }}>
                            {r.status}
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                            <button type="button" title="View Details" onClick={() => { setViewRecord(r); setViewSection("details"); }} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={13} /></button>
                            <button type="button" title="Edit" disabled={r.status === "Completed" || r.status === "Cancelled"} onClick={() => openEditForm(r)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Pencil size={13} /></button>
                            <button type="button" title="View Repayment Schedule" onClick={() => { setViewRecord(r); setViewSection("schedule"); }} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#1D4ED8" }}><CalendarClock size={13} /></button>
                            <button type="button" title="Record Repayment" disabled={r.status !== "Active"} onClick={() => setRepayTarget(r)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: r.status === "Active" ? "pointer" : "not-allowed", color: r.status === "Active" ? "#15803D" : "#CBD5E1" }}><CreditCard size={13} /></button>
                            <button type="button" title="Cancel" disabled={r.status === "Completed" || r.status === "Cancelled" || r.status === "Rejected"} onClick={() => setCancelTarget(r)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#DC2626" }}><Ban size={13} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-muted)" }}>
          <span>Page {safePage} of {totalPages}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <Button variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Previous</Button>
            <Button variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Next</Button>
          </div>
        </div>
      </div>

      {/* Future Module Connectivity */}
      <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", fontSize: 12.5, color: "#475569", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ color: "var(--heading)" }}>Future Module Connectivity:</strong>
        {["Staff Directory", "Salary Structure", "Payroll Processing", "Salary Slip Generation", "Allowances & Deductions"].map((mod) => (
          <span key={mod} style={{ background: "#FFFFFF", border: "1px solid var(--border)", borderRadius: 999, padding: "2px 10px", fontSize: 11.5 }}>{mod}</span>
        ))}
      </div>

      {/* New / Edit Drawer */}
      <SideDrawer
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? "Edit Loan / Advance" : "New Loan / Advance"}
        width={520}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "#1D4ED8", letterSpacing: "0.05em" }}>Employee Details</div>
          <div>
            <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Employee *</label>
            <SearchableSelect
              options={employeeOptions}
              value={form.employeeId}
              onChange={(v) => setForm((f) => ({ ...f, employeeId: v }))}
              placeholder="Search and select employee..."
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 3 }}>Employee ID</label>
              <Input value={selectedStaff?.employeeId || ""} readOnly placeholder="Auto-filled" />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 3 }}>Department</label>
              <Input value={selectedStaff?.department || ""} readOnly placeholder="Auto-filled" />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 11.5, color: "var(--text-muted)", marginBottom: 3 }}>Designation</label>
              <Input value={selectedStaff?.designation || ""} readOnly placeholder="Auto-filled" />
            </div>
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "#1D4ED8", letterSpacing: "0.05em", marginTop: 6 }}>Loan / Advance Details</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Type *</label>
              <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="Staff Loan">Staff Loan</option>
                <option value="Salary Advance">Salary Advance</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Application Date</label>
              <Input type="date" value={form.applicationDate} onChange={(e) => setForm((f) => ({ ...f, applicationDate: e.target.value }))} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Requested Amount (₹)</label>
              <Input type="number" value={form.requestedAmount} onChange={(e) => setForm((f) => ({ ...f, requestedAmount: e.target.value }))} placeholder="0" />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Approved Amount (₹)</label>
              <Input type="number" value={form.approvedAmount} onChange={(e) => setForm((f) => ({ ...f, approvedAmount: e.target.value }))} placeholder="0" />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Disbursement Date</label>
              <Input type="date" value={form.disbursementDate} onChange={(e) => setForm((f) => ({ ...f, disbursementDate: e.target.value }))} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Repayment Start Month</label>
              <Input value={form.repaymentStartMonth} onChange={(e) => setForm((f) => ({ ...f, repaymentStartMonth: e.target.value }))} placeholder="e.g. February 2027" />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Number of Instalments</label>
              <Input type="number" value={form.instalments} onChange={(e) => setForm((f) => ({ ...f, instalments: e.target.value }))} placeholder="e.g. 6" />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Monthly Instalment (₹)</label>
              <Input type="number" value={form.monthlyInstalment} onChange={(e) => setForm((f) => ({ ...f, monthlyInstalment: e.target.value }))} placeholder="0" />
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Repayment Method</label>
            <select value={form.repaymentMethod} onChange={(e) => setForm((f) => ({ ...f, repaymentMethod: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
              <option value="Salary Deduction">Salary Deduction</option>
              <option value="Direct Payment">Direct Payment</option>
            </select>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Reason</label>
            <Textarea rows={2} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Brief reason for loan or advance..." />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Remarks</label>
            <Textarea rows={2} value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} placeholder="Optional remarks..." />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button variant="secondary" onClick={saveDraftPreview}>Save Draft</Button>
            <Button disabled title="Approval workflow submission requires backend integration">Submit for Approval</Button>
          </div>
        </div>
      </SideDrawer>

      {/* View Details & Schedule Drawer */}
      <SideDrawer
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        title={viewRecord ? `${viewRecord.refNo} — ${viewRecord.name}` : "Loan Details"}
        width={620}
      >
        {viewRecord && (() => {
          const pct = viewRecord.approvedAmount > 0 ? Math.min(100, Math.round((viewRecord.recoveredAmount / viewRecord.approvedAmount) * 100)) : 0;
          const recHistory = repayments.filter((rep) => rep.refNo === viewRecord.refNo);
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", gap: 8, borderBottom: "1px solid var(--border)" }}>
                {[
                  { id: "details", label: "Loan Overview" },
                  { id: "schedule", label: "Repayment Schedule & History" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewSection(tab.id)}
                    style={{
                      background: "none",
                      border: "none",
                      borderBottom: viewSection === tab.id ? "2px solid #1D4ED8" : "2px solid transparent",
                      padding: "8px 12px",
                      fontSize: 13,
                      fontWeight: viewSection === tab.id ? 700 : 500,
                      color: viewSection === tab.id ? "#1D4ED8" : "#64748B",
                      cursor: "pointer",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {viewSection === "details" ? (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                    <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: 10 }}>
                      <div style={{ fontSize: 11, color: "#1E40AF" }}>Approved Amount</div>
                      <div style={{ fontSize: 17, fontWeight: 700, color: "#1D4ED8", marginTop: 2 }}>{fmtInr(viewRecord.approvedAmount)}</div>
                    </div>
                    <div style={{ background: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: 8, padding: 10 }}>
                      <div style={{ fontSize: 11, color: "#065F46" }}>Recovered Amount</div>
                      <div style={{ fontSize: 17, fontWeight: 700, color: "#047857", marginTop: 2 }}>{fmtInr(viewRecord.recoveredAmount)}</div>
                    </div>
                    <div style={{ background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 8, padding: 10 }}>
                      <div style={{ fontSize: 11, color: "#9A3412" }}>Outstanding Balance</div>
                      <div style={{ fontSize: 17, fontWeight: 700, color: "#C2410C", marginTop: 2 }}>{fmtInr(viewRecord.outstandingAmount)}</div>
                    </div>
                  </div>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600 }}>Repayment Progress</span>
                      <span style={{ fontWeight: 700, color: "#1D4ED8" }}>{pct}%</span>
                    </div>
                    <div style={{ height: 8, borderRadius: 999, background: "#E2E8F0", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: "#1D4ED8", borderRadius: 999 }} />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12.5, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                    <div><strong>Employee ID:</strong> {viewRecord.empCode}</div>
                    <div><strong>Department:</strong> {viewRecord.department}</div>
                    <div><strong>Designation:</strong> {viewRecord.designation}</div>
                    <div><strong>Type:</strong> {viewRecord.type}</div>
                    <div><strong>Application Date:</strong> {viewRecord.applicationDate}</div>
                    <div><strong>Disbursement Date:</strong> {viewRecord.disbursementDate || "—"}</div>
                    <div><strong>Instalments:</strong> {viewRecord.instalments || "—"}</div>
                    <div><strong>Monthly EMI:</strong> {viewRecord.monthlyInstalment ? fmtInr(viewRecord.monthlyInstalment) : "—"}</div>
                    <div><strong>Repayment Method:</strong> {viewRecord.repaymentMethod}</div>
                    <div><strong>Status:</strong> {viewRecord.status}</div>
                    <div style={{ gridColumn: "span 2" }}><strong>Reason:</strong> {viewRecord.reason || "—"}</div>
                    <div style={{ gridColumn: "span 2" }}><strong>Remarks:</strong> {viewRecord.remarks || "—"}</div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--heading)" }}>Repayment Schedule</div>
                  <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                          <th style={{ padding: "8px" }}>#</th>
                          <th style={{ padding: "8px" }}>Month</th>
                          <th style={{ padding: "8px", textAlign: "right" }}>Instalment</th>
                          <th style={{ padding: "8px", textAlign: "right" }}>Paid</th>
                          <th style={{ padding: "8px", textAlign: "right" }}>Balance</th>
                          <th style={{ padding: "8px" }}>Method</th>
                          <th style={{ padding: "8px" }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!viewRecord.schedule?.length ? (
                          <tr><td colSpan={7} style={{ padding: 20, textAlign: "center", color: "var(--text-muted)" }}>No repayment schedule available yet.</td></tr>
                        ) : (
                          viewRecord.schedule.map((row) => {
                            const s = schedBadgeStyle(row.status);
                            return (
                              <tr key={row.no} style={{ borderBottom: "1px solid var(--border)" }}>
                                <td style={{ padding: "8px" }}>{row.no}</td>
                                <td style={{ padding: "8px" }}>{row.month}</td>
                                <td style={{ padding: "8px", textAlign: "right" }}>{fmtInr(row.amount)}</td>
                                <td style={{ padding: "8px", textAlign: "right", color: "#15803D" }}>{fmtInr(row.paid)}</td>
                                <td style={{ padding: "8px", textAlign: "right" }}>{fmtInr(row.remaining)}</td>
                                <td style={{ padding: "8px" }}>{row.method}</td>
                                <td style={{ padding: "8px" }}>
                                  <span style={{ padding: "2px 7px", borderRadius: 999, fontSize: 10.5, fontWeight: 600, background: s.bg, color: s.color }}>{row.status}</span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--heading)", marginTop: 6 }}>Repayment History</div>
                  <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: 8 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                          <th style={{ padding: "8px" }}>Date</th>
                          <th style={{ padding: "8px", textAlign: "right" }}>Amount</th>
                          <th style={{ padding: "8px" }}>Method</th>
                          <th style={{ padding: "8px" }}>Reference</th>
                        </tr>
                      </thead>
                      <tbody>
                        {!recHistory.length ? (
                          <tr><td colSpan={4} style={{ padding: 18, textAlign: "center", color: "var(--text-muted)" }}>No repayment entries recorded yet.</td></tr>
                        ) : (
                          recHistory.map((h) => (
                            <tr key={h.id} style={{ borderBottom: "1px solid var(--border)" }}>
                              <td style={{ padding: "8px" }}>{h.paymentDate}</td>
                              <td style={{ padding: "8px", textAlign: "right", color: "#15803D", fontWeight: 600 }}>{fmtInr(h.amount)}</td>
                              <td style={{ padding: "8px" }}>{h.method}</td>
                              <td style={{ padding: "8px", fontFamily: "monospace" }}>{h.txRef}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          );
        })()}
      </SideDrawer>

      {/* Record Repayment Modal */}
      {repayTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 460, overflow: "hidden", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Record Repayment</h3>
              <button type="button" onClick={() => setRepayTarget(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontSize: 12.5 }}>
                <div><div style={{ color: "var(--text-muted)" }}>Employee Name</div><strong>{repayTarget.name}</strong></div>
                <div><div style={{ color: "var(--text-muted)" }}>Outstanding Balance</div><strong style={{ color: "#C2410C" }}>{fmtInr(repayTarget.outstandingAmount)}</strong></div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Payment Date</label>
                  <Input type="date" value={repayForm.paymentDate} onChange={(e) => setRepayForm((f) => ({ ...f, paymentDate: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Payment Amount (₹)</label>
                  <Input type="number" value={repayForm.amount} onChange={(e) => setRepayForm((f) => ({ ...f, amount: e.target.value }))} placeholder="0" />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Payment Method</label>
                <select value={repayForm.method} onChange={(e) => setRepayForm((f) => ({ ...f, method: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                  <option value="Direct Payment">Direct Payment</option>
                  <option value="Salary Deduction">Salary Deduction</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Transaction Reference</label>
                <Input value={repayForm.txRef} onChange={(e) => setRepayForm((f) => ({ ...f, txRef: e.target.value }))} placeholder="e.g. UPI / UTR / Receipt No." />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Remarks</label>
                <Textarea rows={2} value={repayForm.remarks} onChange={(e) => setRepayForm((f) => ({ ...f, remarks: e.target.value }))} placeholder="Optional remarks..." />
              </div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setRepayTarget(null)}>Cancel</Button>
              <Button onClick={handleRecordRepayment}>Record Payment</Button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 420, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.22)" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Cancel Loan / Advance?</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-muted)" }}>
              Mark <strong>{cancelTarget.refNo}</strong> for <strong>{cancelTarget.name}</strong> as Cancelled in temporary UI state?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep Record</Button>
              <Button onClick={confirmCancel} style={{ background: "#DC2626", borderColor: "#DC2626" }}>Confirm Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
