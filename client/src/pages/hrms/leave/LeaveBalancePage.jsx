import React, { useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarOff,
  Clock,
  Eye,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  SideDrawer,
} from "../../../components/ui/index.js";
import { MOCK_DEPARTMENTS, MOCK_DESIGNATIONS, MOCK_LEAVE_APPLICATIONS, MOCK_LEAVE_BALANCES } from "../../../data/hrmsMockData.js";

const LEAVE_YEARS = ["2026-2027", "2025-2026", "2024-2025"];

export default function LeaveBalancePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void activeBranch; void user; void permissions;

  const [tab, setTab] = useState("employee"); // employee | type
  const [leaveYear, setLeaveYear] = useState(activeYear?.name || academicYears[0]?.name || "2026-2027");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [leaveTypeFilter, setLeaveTypeFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [viewEmp, setViewEmp] = useState(null);

  const deptOptions = useMemo(() => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name })), []);
  const desigOptions = useMemo(() => MOCK_DESIGNATIONS.map((d) => ({ value: d.name, label: d.name })), []);

  // Demo mock leave balance rows for UI preview (no backend/DB persistence)
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MOCK_LEAVE_BALANCES.filter((s) => {
      if (deptFilter && s.department !== deptFilter) return false;
      if (desigFilter && s.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && s.staffType !== staffTypeFilter) return false;
      if (q && !`${s.name} ${s.employeeId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [deptFilter, desigFilter, staffTypeFilter, search]);

  const kpiTotals = useMemo(() => ({
    allocated: rows.reduce((a, r) => a + r.allocated, 0),
    utilised: rows.reduce((a, r) => a + r.utilised, 0),
    available: rows.reduce((a, r) => a + r.available, 0),
  }), [rows]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setLeaveTypeFilter("ALL");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="lb-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .lb-page .lb-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .lb-page .lb-filter-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(175px, 1fr)); gap: 10px; align-items: end; }
        .lb-page .lb-filter-card input, .lb-page .lb-filter-card select { height: 38px; box-sizing: border-box; }
        .lb-page .lb-sticky-id { position: sticky; left: 0; z-index: 2; background: #fff; min-width: 120px; }
        .lb-page .lb-sticky-name { position: sticky; left: 120px; z-index: 2; background: #fff; min-width: 185px; box-shadow: 2px 0 6px rgba(15,23,42,0.06); }
        @media (max-width: 960px) { .lb-page .lb-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .lb-page .lb-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Leave Balance
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled title="Pending backend balance data"><Printer size={14} /> Print</Button>
          <Button variant="secondary" disabled title="Pending backend balance data"><FileSpreadsheet size={14} /> Export Excel</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="lb-kpi-grid">
        {[
          { label: "Total Staff", value: rows.length, bg: "#EFF6FF", color: "#1D4ED8", Icon: Users },
          { label: "Total Allocated Leaves", value: kpiTotals.allocated, bg: "#DBEAFE", color: "#1E40AF", Icon: CalendarCheck },
          { label: "Utilised Leaves", value: kpiTotals.utilised, bg: "#FFEDD5", color: "#EA580C", Icon: Clock },
          { label: "Available Leaves", value: kpiTotals.available, bg: "#DCFCE7", color: "#15803D", Icon: CalendarOff },
        ].map((k) => (
          <div key={k.label} style={{ ...cardStyle, display: "flex", alignItems: "center", justifyContent: "space-between", height: "100%" }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <k.Icon size={19} />
            </div>
          </div>
        ))}
      </div>

      {/* Internal Tabs */}
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "1px solid var(--border)" }}>
        {[["employee", "Employee-wise Balance"], ["type", "Leave Type-wise Balance"]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => { setTab(id); setPage(1); }} style={{ padding: "9px 16px", fontSize: 13.5, fontWeight: tab === id ? 700 : 500, color: tab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>
            {lbl}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="lb-filter-card" style={cardStyle}>
        <div className="lb-filter-grid">
          <div>
            <label style={labelStyle}>Leave Year</label>
            <Select value={leaveYear} onChange={(e) => setLeaveYear(e.target.value)}>
              {LEAVE_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
          <div><label style={labelStyle}>Department</label><SearchableSelect options={deptOptions} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" /></div>
          {tab === "employee" && (
            <div><label style={labelStyle}>Designation</label><SearchableSelect options={desigOptions} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} placeholder="All Designations" /></div>
          )}
          <div>
            <label style={labelStyle}>Staff Type</label>
            <Select value={staffTypeFilter} onChange={(e) => { setStaffTypeFilter(e.target.value); setPage(1); }}>
              <option value="ALL">All Staff</option>
              <option value="Teaching">Teaching</option>
              <option value="Non-Teaching">Non-Teaching</option>
            </Select>
          </div>
          <div>
            <label style={labelStyle}>Leave Type</label>
            <Select value={leaveTypeFilter} onChange={(e) => { setLeaveTypeFilter(e.target.value); setPage(1); }}>
              <option value="ALL">All Configured Types</option>
            </Select>
          </div>
          <div><label style={labelStyle}>Search Employee</label><Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name or employee ID..." /></div>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, paddingTop: 10, borderTop: "1px solid #F1F5F9" }}>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset Filters</Button>
        </div>
      </div>

      {/* EMPLOYEE-WISE BALANCE */}
      {tab === "employee" && (
        <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
            <thead>
              <tr style={theadRowStyle}>
                <th style={thStyle}>Employee ID</th>
                <th style={thStyle}>Employee Name</th>
                <th style={thStyle}>Department</th>
                <th style={thStyle}>Designation</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Allocated</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Utilised</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Pending</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Available</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={9} style={emptyTdStyle}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                      <CalendarOff size={34} color="#94A3B8" />
                      <div style={{ fontWeight: 700, color: "#17365D" }}>
                        {search || deptFilter || desigFilter || staffTypeFilter !== "ALL" ? "No employees match the selected filters." : "No leave balance records available."}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                paged.map((s) => (
                  <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{s.employeeId}</td>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                        <span style={{ width: 32, height: 32, borderRadius: "50%", background: s.avatarBg, color: s.avatarColor, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11.5, fontWeight: 700, flexShrink: 0 }}>{s.initials}</span>
                        <div><div style={{ fontWeight: 600, color: "#0F172A" }}>{s.name}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>{s.staffType}</div></div>
                      </div>
                    </td>
                    <td style={tdStyle}>{s.department}</td>
                    <td style={tdStyle}>{s.designation}</td>
                    <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#1D4ED8" }}>{s.allocated}</td>
                    <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#EA580C" }}>{s.utilised}</td>
                    <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#CA8A04" }}>{s.pending}</td>
                    <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#15803D" }}>{s.available}</td>
                    <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                      <Button variant="secondary" onClick={() => setViewEmp(s)}><Eye size={12} /> View Details</Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {rows.length > 0 && (
            <div style={{ padding: "12px 16px" }}>
              <Pagination page={safePage} totalPages={totalPages} totalItems={rows.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
            </div>
          )}
        </div>
      )}

      {/* LEAVE TYPE-WISE BALANCE */}
      {tab === "type" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ ...cardStyle, padding: "10px 14px", fontSize: 12, color: "#475569" }}>
            <strong>Legend:</strong> Format displays <strong>Available / Allocated</strong> once Leave Types &amp; Policies are connected on the backend.
          </div>
          <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={theadRowStyle}>
                  <th className="lb-sticky-id" style={{ ...thStyle, background: "#F8FAFC" }}>Employee ID</th>
                  <th className="lb-sticky-name" style={{ ...thStyle, background: "#F8FAFC" }}>Employee Name</th>
                  <th style={thStyle}>Department</th>
                  <th style={{ ...thStyle, textAlign: "center" }}>CL</th>
                  <th style={{ ...thStyle, textAlign: "center" }}>SL</th>
                  <th style={{ ...thStyle, textAlign: "center" }}>EL</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Total Available</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={emptyTdStyle}>
                      {search || deptFilter || staffTypeFilter !== "ALL" ? "No employees match the selected filters." : "No leave balance records available."}
                    </td>
                  </tr>
                ) : (
                  paged.map((s) => (
                    <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td className="lb-sticky-id" style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{s.employeeId}</td>
                      <td className="lb-sticky-name" style={{ ...tdStyle, fontWeight: 600 }}>{s.name}</td>
                      <td style={tdStyle}>{s.department}</td>
                      <td style={{ ...tdStyle, textAlign: "center", fontWeight: 600 }}>{s.cl}</td>
                      <td style={{ ...tdStyle, textAlign: "center", fontWeight: 600 }}>{s.sl}</td>
                      <td style={{ ...tdStyle, textAlign: "center", fontWeight: 600 }}>{s.el}</td>
                      <td style={{ ...tdStyle, textAlign: "right", fontWeight: 700, color: "#15803D" }}>{s.available}</td>
                      <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                        <Button variant="secondary" onClick={() => setViewEmp(s)}><Eye size={12} /> View Details</Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Employee Leave Details Drawer */}
      <SideDrawer open={Boolean(viewEmp)} onClose={() => setViewEmp(null)} title={viewEmp ? `Leave Balance — ${viewEmp.name}` : "Leave Details"}>
        {viewEmp && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 12.5 }}>
            <div style={subBoxStyle}>
              <div style={subTitleStyle}>Section A — Employee Information</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
                <div><strong>Name:</strong> {viewEmp.name}</div>
                <div><strong>Employee ID:</strong> {viewEmp.employeeId}</div>
                <div><strong>Department:</strong> {viewEmp.department}</div>
                <div><strong>Designation:</strong> {viewEmp.designation}</div>
                <div><strong>Staff Type:</strong> {viewEmp.staffType}</div>
                <div><strong>Leave Year:</strong> {leaveYear}</div>
              </div>
            </div>
            <div style={subBoxStyle}>
              <div style={subTitleStyle}>Section B — Leave Balance Breakdown</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, textAlign: "center" }}>
                <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, padding: 8 }}><div style={{ fontSize: 11, color: "var(--muted)" }}>CL (Avail/Alloc)</div><strong>{viewEmp.cl}</strong></div>
                <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, padding: 8 }}><div style={{ fontSize: 11, color: "var(--muted)" }}>SL (Avail/Alloc)</div><strong>{viewEmp.sl}</strong></div>
                <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, padding: 8 }}><div style={{ fontSize: 11, color: "var(--muted)" }}>EL (Avail/Alloc)</div><strong>{viewEmp.el}</strong></div>
              </div>
            </div>
            <div style={subBoxStyle}>
              <div style={subTitleStyle}>Section C — Leave History</div>
              {MOCK_LEAVE_APPLICATIONS.filter((a) => a.employeeId === viewEmp.id).length === 0 ? (
                <div style={{ textAlign: "center", color: "var(--muted)", padding: 14 }}>No leave application history recorded for {leaveYear}.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {MOCK_LEAVE_APPLICATIONS.filter((a) => a.employeeId === viewEmp.id).map((a) => (
                    <div key={a.id} style={{ display: "flex", justifyContent: "space-between", background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, padding: "7px 10px" }}>
                      <span><strong>{a.appNo}</strong> · {a.leaveType} ({a.fromDate})</span>
                      <strong>{a.status}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" onClick={() => setViewEmp(null)}>Close</Button>
              <Button variant="secondary" disabled title="Pending backend balance data"><Printer size={13} /> Print Statement</Button>
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const subBoxStyle = { background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12 };
const subTitleStyle = { fontSize: 12.5, fontWeight: 700, color: "#17365D", marginBottom: 8 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const theadRowStyle = { background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const emptyTdStyle = { padding: 48, textAlign: "center", color: "var(--muted)", fontSize: 13 };
