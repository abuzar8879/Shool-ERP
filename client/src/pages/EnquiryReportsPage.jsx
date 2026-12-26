import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  FileSpreadsheet,
  Percent,
  RotateCcw,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Pagination,
  Select,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import {
  ENQUIRY_SOURCES,
  exportEnquiriesToExcel,
  getEnquiryNumber,
  getEnquiryStatusMeta,
  getLastFollowUpDate,
  isEnquiryConverted,
} from "../utils/enquiryUtils.js";

const PAGE_SIZE = 20;

const EMPTY_FILTERS = {
  fromDate: "",
  toDate: "",
  academicYearId: "",
  branchId: "",
  classId: "",
  source: "",
  status: "",
  search: "",
};

export default function EnquiryReportsPage({
  activeSchool,
  activeBranch,
  branches = [],
  academicYears = [],
  selectedYear,
  classes = [],
  enquiries = [],
}) {
  const defaultDraft = {
    ...EMPTY_FILTERS,
    branchId: activeBranch?.id || "",
    academicYearId: selectedYear?.id || "",
  };

  const [draftFilters, setDraftFilters] = useState(defaultDraft);
  const [appliedFilters, setAppliedFilters] = useState(defaultDraft);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const branchMap = useMemo(() => {
    const map = {};
    branches.forEach((b) => {
      map[b.id] = b.name;
    });
    return map;
  }, [branches]);

  const yearMap = useMemo(() => {
    const map = {};
    academicYears.forEach((y) => {
      map[y.id] = y.name;
    });
    return map;
  }, [academicYears]);

  const matchingRows = useMemo(() => {
    const q = appliedFilters.search.trim().toLowerCase();
    return enquiries.filter((item, idx) => {
      if (appliedFilters.fromDate && (item.createdAt || "") < appliedFilters.fromDate) return false;
      if (appliedFilters.toDate && (item.createdAt || "") > appliedFilters.toDate) return false;
      if (appliedFilters.academicYearId && item.academicYearId !== appliedFilters.academicYearId) return false;
      if (appliedFilters.branchId && item.branchId !== appliedFilters.branchId) return false;
      if (appliedFilters.classId && item.classId !== appliedFilters.classId) {
        const clsObj = classes.find((c) => c.id === appliedFilters.classId);
        if (!clsObj || item.className !== (clsObj.className || clsObj.name)) return false;
      }
      if (appliedFilters.source && item.source !== appliedFilters.source) return false;
      if (appliedFilters.status) {
        if (appliedFilters.status === "CONVERTED") {
          if (!isEnquiryConverted(item)) return false;
        } else if (isEnquiryConverted(item) || item.status !== appliedFilters.status) {
          return false;
        }
      }
      if (q) {
        const enqNo = getEnquiryNumber(item, idx).toLowerCase();
        const nameMatch = (item.applicantName || "").toLowerCase().includes(q);
        const phoneMatch = (item.phone || "").toLowerCase().includes(q);
        const numMatch = enqNo.includes(q);
        if (!nameMatch && !phoneMatch && !numMatch) return false;
      }
      return true;
    });
  }, [enquiries, appliedFilters, classes]);

  const kpis = useMemo(() => {
    const total = matchingRows.length;
    const converted = matchingRows.filter((item) => isEnquiryConverted(item)).length;
    const notInterested = matchingRows.filter(
      (item) => !isEnquiryConverted(item) && item.status === "NOT_INTERESTED"
    ).length;
    const rate = total > 0 ? ((converted / total) * 100).toFixed(1) : "0.0";
    return { total, converted, notInterested, rate };
  }, [matchingRows]);

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return matchingRows.slice(start, start + PAGE_SIZE);
  }, [matchingRows, page]);

  function handleApply() {
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  }

  function handleReset() {
    setDraftFilters({ ...EMPTY_FILTERS });
    setAppliedFilters({ ...EMPTY_FILTERS });
    setPage(1);
  }

  function handleExportExcel() {
    if (matchingRows.length === 0) return;
    const result = exportEnquiriesToExcel({
      rows: matchingRows,
      schoolName: activeSchool?.name || "Greenwood Public School",
      fromDate: appliedFilters.fromDate,
      toDate: appliedFilters.toDate,
      branchLabel: appliedFilters.branchId ? branchMap[appliedFilters.branchId] || appliedFilters.branchId : "All Branches",
      academicYearLabel: appliedFilters.academicYearId ? yearMap[appliedFilters.academicYearId] || appliedFilters.academicYearId : "All Academic Years",
      branchMap,
      yearMap,
    });
    if (result) {
      setToastTone("success");
      setToast(`Downloaded ${result.filename} with ${result.count} matching record${result.count === 1 ? "" : "s"}.`);
    }
  }

  const startNum = matchingRows.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endNum = Math.min(matchingRows.length, page * PAGE_SIZE);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Enquiry Reports
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            Filter enquiries, review conversion metrics, and export all matching records to Excel (.xlsx).
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          disabled={matchingRows.length === 0}
          icon={<FileSpreadsheet size={16} />}
          onClick={handleExportExcel}
        >
          Download Excel (.xlsx)
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="ps-dash-kpi-grid">
        <div className="ps-kpi-card">
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Total Enquiries</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{kpis.total}</div>
            <div style={{ fontSize: 12.5, color: "var(--primary)", fontWeight: 500 }}>Matching current filters</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}>
            <Users size={20} />
          </div>
        </div>

        <div className="ps-kpi-card">
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Converted Enquiries</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{kpis.converted}</div>
            <div style={{ fontSize: 12.5, color: "var(--success)", fontWeight: 500 }}>Linked to applications</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "var(--success-bg)", color: "var(--success)" }}>
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="ps-kpi-card">
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Not Interested</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{kpis.notInterested}</div>
            <div style={{ fontSize: 12.5, color: "var(--danger)", fontWeight: 500 }}>Closed enquiries</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "var(--danger-bg)", color: "var(--danger)" }}>
            <XCircle size={20} />
          </div>
        </div>

        <div className="ps-kpi-card">
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Conversion Rate</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{kpis.rate}%</div>
            <div style={{ fontSize: 12.5, color: "var(--indigo)", fontWeight: 500 }}>Converted / Total × 100</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "var(--indigo-bg)", color: "var(--indigo)" }}>
            <Percent size={20} />
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      <section className="ps-card">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          <FormField label="From Date">
            <Input
              type="date"
              value={draftFilters.fromDate}
              onChange={(e) => setDraftFilters((p) => ({ ...p, fromDate: e.target.value }))}
            />
          </FormField>

          <FormField label="To Date">
            <Input
              type="date"
              value={draftFilters.toDate}
              onChange={(e) => setDraftFilters((p) => ({ ...p, toDate: e.target.value }))}
            />
          </FormField>

          <FormField label="Academic Year">
            <Select
              value={draftFilters.academicYearId}
              onChange={(e) => setDraftFilters((p) => ({ ...p, academicYearId: e.target.value }))}
            >
              <option value="">All Academic Years</option>
              {academicYears.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Branch">
            <Select
              value={draftFilters.branchId}
              onChange={(e) => setDraftFilters((p) => ({ ...p, branchId: e.target.value }))}
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Class">
            <Select
              value={draftFilters.classId}
              onChange={(e) => setDraftFilters((p) => ({ ...p, classId: e.target.value }))}
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className || c.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Enquiry Source">
            <Select
              value={draftFilters.source}
              onChange={(e) => setDraftFilters((p) => ({ ...p, source: e.target.value }))}
            >
              <option value="">All Sources</option>
              {ENQUIRY_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Enquiry Status">
            <Select
              value={draftFilters.status}
              onChange={(e) => setDraftFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="">All Statuses</option>
              <option value="NEW">New</option>
              <option value="FOLLOW_UP_PENDING">Follow-up pending</option>
              <option value="INTERESTED">Interested</option>
              <option value="CONVERTED">Converted</option>
              <option value="NOT_INTERESTED">Not interested</option>
            </Select>
          </FormField>

          <FormField label="Search">
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
              />
              <Input
                value={draftFilters.search}
                onChange={(e) => setDraftFilters((p) => ({ ...p, search: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleApply();
                }}
                placeholder="Name, mobile or enquiry no"
                style={{ paddingLeft: 34 }}
              />
            </div>
          </FormField>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 14,
            paddingTop: 12,
            borderTop: "1px solid var(--border)",
          }}
        >
          <span style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
            Showing <strong>{startNum}–{endNum}</strong> of <strong>{matchingRows.length}</strong> matching {matchingRows.length === 1 ? "enquiry" : "enquiries"}.
          </span>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button variant="secondary" size="sm" icon={<RotateCcw size={14} />} onClick={handleReset}>
              Reset Filters
            </Button>
            <Button variant="primary" size="sm" onClick={handleApply}>
              Apply Filters
            </Button>
          </div>
        </div>
      </section>

      {/* Read-Only Report Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {matchingRows.length === 0 ? (
          <div style={{ padding: "42px 24px", textAlign: "center", color: "var(--text-secondary)" }}>
            <strong style={{ display: "block", fontSize: 16, color: "var(--heading)", marginBottom: 6 }}>
              No matching enquiries found
            </strong>
            <span>Try adjusting or resetting the report filters.</span>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Enquiry No</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Enquiry Date</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Student Name</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Parent / Guardian</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Mobile</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Email</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Class</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Branch</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Academic Year</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Source</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Status</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Last Follow-up</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Next Follow-up</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", whiteSpace: "nowrap" }}>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((item, idx) => {
                  const meta = getEnquiryStatusMeta(item);
                  return (
                    <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "11px 12px", fontFamily: "ui-monospace, monospace", fontSize: 12.5, fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>
                        {getEnquiryNumber(item, (page - 1) * PAGE_SIZE + idx)}
                      </td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{item.createdAt || "—"}</td>
                      <td style={{ padding: "11px 12px", fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>
                        {item.applicantName}
                      </td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{item.guardianName || "—"}</td>
                      <td style={{ padding: "11px 12px", fontFamily: "ui-monospace, monospace", whiteSpace: "nowrap" }}>{item.phone || "—"}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap", color: "var(--text-secondary)" }}>{item.email || "—"}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{item.className || "—"}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{branchMap[item.branchId] || item.branchId || "—"}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{yearMap[item.academicYearId] || item.academicYearId || "—"}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{item.source || "—"}</td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap", color: "var(--text-secondary)" }}>
                        {getLastFollowUpDate(item) || "—"}
                      </td>
                      <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{item.followUpDate || "—"}</td>
                      <td style={{ padding: "11px 12px", minWidth: 200, color: "var(--text-secondary)" }}>
                        {item.notes || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {matchingRows.length > PAGE_SIZE && (
          <div style={{ padding: "10px 16px 14px", borderTop: "1px solid var(--border)" }}>
            <Pagination page={page} pageSize={PAGE_SIZE} total={matchingRows.length} onPageChange={setPage} />
          </div>
        )}
      </section>
    </div>
  );
}
