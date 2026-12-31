import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  MoreVertical,
  Pencil,
  Power,
  Printer,
  RotateCcw,
  UserCheck,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import { getAllTeachers } from "../../../data/teacherStore.js";

const EMPLOYMENT_TYPES = ["Permanent", "Contractual", "Probation", "Part-time", "Temporary"];

export default function StaffDirectoryPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeYear;
  void academicYears;
  void user;
  void permissions;

  const navigate = useNavigate();

  // Read existing frontend teacher records (no new persistent store, no hardcoded staff)
  const baseRecords = useMemo(() => {
    const teachers = getAllTeachers({ branchId: activeBranch?.id || "", activeOnly: false }) || [];
    return teachers.map((t) => ({
      ...t,
      employeeId: t.employeeId || t.code || t.id,
      department: t.department || "Academics",
      designation: t.designation || "Teacher",
      staffType: t.staffType || "Teaching",
      employmentType: t.employmentType || "Permanent",
      workShift: t.workShift || "Morning",
      gender: t.gender || "",
      mobile: t.mobile || t.phone || "—",
      email: t.email || "—",
      joiningDate: t.joiningDate || "—",
      status: t.status || "Active",
    }));
  }, [activeBranch?.id]);

  // Temporary UI status overrides (does not permanently modify records)
  const [statusOverrides, setStatusOverrides] = useState({});
  const records = useMemo(
    () => baseRecords.map((r) => (statusOverrides[r.id] ? { ...r, status: statusOverrides[r.id] } : r)),
    [baseRecords, statusOverrides]
  );

  // Filters
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [desigFilter, setDesigFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [empTypeFilter, setEmpTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [moreOpen, setMoreOpen] = useState(false);
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [shiftFilter, setShiftFilter] = useState("ALL");
  const [joinFrom, setJoinFrom] = useState("");
  const [joinTo, setJoinTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Menus & Modals
  const [menuState, setMenuState] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggleReason, setToggleReason] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const close = () => setMenuState(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
    };
  }, []);

  const deptOptions = useMemo(
    () => Array.from(new Set(records.map((r) => r.department).filter(Boolean))).map((d) => ({ value: d, label: d })),
    [records]
  );
  const desigOptions = useMemo(
    () => Array.from(new Set(records.map((r) => r.designation).filter(Boolean))).map((d) => ({ value: d, label: d })),
    [records]
  );

  const counts = useMemo(() => ({
    total: records.length,
    teaching: records.filter((r) => r.staffType === "Teaching").length,
    nonTeaching: records.filter((r) => r.staffType === "Non-Teaching").length,
    active: records.filter((r) => r.status === "Active").length,
    inactive: records.filter((r) => r.status === "Inactive").length,
  }), [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (deptFilter && r.department !== deptFilter) return false;
      if (desigFilter && r.designation !== desigFilter) return false;
      if (staffTypeFilter !== "ALL" && r.staffType !== staffTypeFilter) return false;
      if (empTypeFilter !== "ALL" && r.employmentType !== empTypeFilter) return false;
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (genderFilter !== "ALL" && r.gender !== genderFilter) return false;
      if (shiftFilter !== "ALL" && r.workShift !== shiftFilter) return false;
      if (joinFrom && r.joiningDate !== "—" && r.joiningDate < joinFrom) return false;
      if (joinTo && r.joiningDate !== "—" && r.joiningDate > joinTo) return false;
      if (q && !`${r.name} ${r.employeeId} ${r.mobile} ${r.email}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, search, deptFilter, desigFilter, staffTypeFilter, empTypeFilter, statusFilter, genderFilter, shiftFilter, joinFrom, joinTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const resetFilters = () => {
    setSearch("");
    setDeptFilter("");
    setDesigFilter("");
    setStaffTypeFilter("ALL");
    setEmpTypeFilter("ALL");
    setStatusFilter("ALL");
    setGenderFilter("ALL");
    setShiftFilter("ALL");
    setJoinFrom("");
    setJoinTo("");
    setPage(1);
  };

  const handleExportExcel = () => {
    if (!filtered.length) return;
    const rows = filtered.map((r) => ({
      "Employee ID": r.employeeId,
      "Staff Name": r.name,
      Email: r.email,
      Department: r.department,
      Designation: r.designation,
      "Staff Type": r.staffType,
      "Employment Type": r.employmentType,
      Mobile: r.mobile,
      "Joining Date": r.joiningDate,
      Status: r.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Staff Directory");
    XLSX.writeFile(wb, `PowerStudent-Staff-Directory-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportSingleProfile = (r) => {
    const ws = XLSX.utils.json_to_sheet([{ "Employee ID": r.employeeId, Name: r.name, Email: r.email, Department: r.department, Designation: r.designation, "Staff Type": r.staffType, Mobile: r.mobile, "Joining Date": r.joiningDate, Status: r.status }]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Profile");
    XLSX.writeFile(wb, `Staff-${r.employeeId}.xlsx`);
  };

  const handlePrint = () => {
    window.print();
  };

  const confirmStatusToggle = () => {
    if (!toggleTarget) return;
    const next = toggleTarget.status === "Active" ? "Inactive" : "Active";
    setStatusOverrides((prev) => ({ ...prev, [toggleTarget.id]: next }));
    setToast({ type: "success", message: `${toggleTarget.name} marked ${next} (temporary UI state only).` });
    setToggleTarget(null);
    setToggleReason("");
  };

  const kpis = [
    { label: "Total Staff", value: counts.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: Users, onClick: resetFilters, active: staffTypeFilter === "ALL" && statusFilter === "ALL" },
    { label: "Teaching Staff", value: counts.teaching, bg: "#DBEAFE", color: "#1E40AF", Icon: GraduationCap, onClick: () => { setStaffTypeFilter("Teaching"); setStatusFilter("ALL"); setPage(1); }, active: staffTypeFilter === "Teaching" },
    { label: "Non-Teaching Staff", value: counts.nonTeaching, bg: "#F3E8FF", color: "#7E22CE", Icon: Users, onClick: () => { setStaffTypeFilter("Non-Teaching"); setStatusFilter("ALL"); setPage(1); }, active: staffTypeFilter === "Non-Teaching" },
    { label: "Active Staff", value: counts.active, bg: "#DCFCE7", color: "#15803D", Icon: UserCheck, onClick: () => { setStatusFilter("Active"); setStaffTypeFilter("ALL"); setPage(1); }, active: statusFilter === "Active" },
    { label: "Inactive Staff", value: counts.inactive, bg: "#FEE2E2", color: "#DC2626", Icon: UserX, onClick: () => { setStatusFilter("Inactive"); setStaffTypeFilter("ALL"); setPage(1); }, active: statusFilter === "Inactive" },
  ];

  return (
    <div className="sd-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .sd-page .sd-kpi-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 1100px) { .sd-page .sd-kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (max-width: 640px) { .sd-page .sd-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 440px) { .sd-page .sd-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Staff Directory
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!filtered.length} onClick={handleExportExcel}><FileSpreadsheet size={14} /> Export Excel</Button>
          <Button variant="secondary" disabled={!filtered.length} onClick={handlePrint}><Printer size={14} /> Print</Button>
          <Button variant="primary" onClick={() => navigate("/workspace/hrms/staff/add")}><UserPlus size={14} /> Add Staff</Button>
        </div>
      </div>

      {/* 5 Equal-Width Summary Cards */}
      <div className="sd-kpi-grid">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={k.onClick}
            style={{
              ...cardStyle,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              height: "100%",
              cursor: "pointer",
              textAlign: "left",
              border: k.active ? "2px solid #2563EB" : "1px solid var(--border)",
              background: k.active ? "#F8FAFF" : "#fff",
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div>
            </div>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <k.Icon size={18} />
            </div>
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div style={cardStyle}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 220px" }}>
            <label style={labelStyle}>Search</label>
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name, employee ID, mobile, email..." />
          </div>
          <div style={{ minWidth: 165 }}>
            <label style={labelStyle}>Department</label>
            <SearchableSelect options={deptOptions} value={deptFilter} onChange={(v) => { setDeptFilter(v); setPage(1); }} placeholder="All Departments" />
          </div>
          <div style={{ minWidth: 165 }}>
            <label style={labelStyle}>Designation</label>
            <SearchableSelect options={desigOptions} value={desigFilter} onChange={(v) => { setDesigFilter(v); setPage(1); }} placeholder="All Designations" />
          </div>
          <div style={{ minWidth: 130 }}>
            <label style={labelStyle}>Staff Type</label>
            <Select value={staffTypeFilter} onChange={(e) => { setStaffTypeFilter(e.target.value); setPage(1); }}>
              <option value="ALL">All Staff</option>
              <option value="Teaching">Teaching</option>
              <option value="Non-Teaching">Non-Teaching</option>
            </Select>
          </div>
          <div style={{ minWidth: 140 }}>
            <label style={labelStyle}>Employment Type</label>
            <Select value={empTypeFilter} onChange={(e) => { setEmpTypeFilter(e.target.value); setPage(1); }}>
              <option value="ALL">All Types</option>
              {EMPLOYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
          <div style={{ minWidth: 120 }}>
            <label style={labelStyle}>Status</label>
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="ALL">All</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </div>
          <Button variant="secondary" onClick={() => setMoreOpen((o) => !o)}>{moreOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />} More Filters</Button>
          <Button variant="secondary" onClick={resetFilters}><RotateCcw size={13} /> Reset Filters</Button>
        </div>

        {moreOpen && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 10, marginTop: 12, paddingTop: 12, borderTop: "1px dashed var(--border)" }}>
            <div><label style={labelStyle}>Gender</label><Select value={genderFilter} onChange={(e) => { setGenderFilter(e.target.value); setPage(1); }}><option value="ALL">All</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></Select></div>
            <div><label style={labelStyle}>Work Shift</label><Select value={shiftFilter} onChange={(e) => { setShiftFilter(e.target.value); setPage(1); }}><option value="ALL">All</option><option value="Morning">Morning</option><option value="Afternoon">Afternoon</option><option value="General">General</option></Select></div>
            <div><label style={labelStyle}>Joining Date From</label><Input type="date" value={joinFrom} onChange={(e) => { setJoinFrom(e.target.value); setPage(1); }} /></div>
            <div><label style={labelStyle}>Joining Date To</label><Input type="date" value={joinTo} onChange={(e) => { setJoinTo(e.target.value); setPage(1); }} /></div>
          </div>
        )}
      </div>

      {/* Staff Table */}
      <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
              <th style={thStyle}>Employee ID</th>
              <th style={thStyle}>Staff Name</th>
              <th style={thStyle}>Department</th>
              <th style={thStyle}>Designation</th>
              <th style={thStyle}>Staff Type</th>
              <th style={thStyle}>Mobile Number</th>
              <th style={thStyle}>Joining Date</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ padding: 52, textAlign: "center" }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    <Users size={36} color="#94A3B8" />
                    <div style={{ fontSize: 15, fontWeight: 700, color: "#17365D" }}>No staff members found</div>
                    <Button variant="primary" onClick={() => navigate("/workspace/hrms/staff/add")}><UserPlus size={14} /> Add Staff</Button>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((r) => (
                <tr key={r.id} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{r.employeeId}</td>
                  <td style={tdStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 36, height: 36, borderRadius: "50%", background: r.avatarBg || "#DBEAFE", color: r.avatarColor || "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12.5, fontWeight: 700, overflow: "hidden", flexShrink: 0 }}>
                        {r.photoUrl ? <img src={r.photoUrl} alt={r.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : r.initials || "ST"}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>{r.name}</div>
                        <div style={{ fontSize: 11.5, color: "var(--muted)", whiteSpace: "nowrap" }}>{r.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={tdStyle}>{r.department}</td>
                  <td style={tdStyle}>{r.designation}</td>
                  <td style={tdStyle}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: r.staffType === "Teaching" ? "#DBEAFE" : "#F3E8FF", color: r.staffType === "Teaching" ? "#1D4ED8" : "#7E22CE", whiteSpace: "nowrap" }}>
                      {r.staffType}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{r.mobile}</td>
                  <td style={{ ...tdStyle, whiteSpace: "nowrap" }}>{r.joiningDate}</td>
                  <td style={tdStyle}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: r.status === "Active" ? "#DCFCE7" : "#FEE2E2", color: r.status === "Active" ? "#15803D" : "#B91C1C", whiteSpace: "nowrap" }}>
                      {r.status}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                    <div style={{ display: "inline-flex", gap: 4 }}>
                      <button type="button" title="View Profile" style={iconBtnStyle} onClick={() => navigate(`/workspace/hrms/staff/profile/${encodeURIComponent(r.id)}`)}><Eye size={13} /></button>
                      <button type="button" title="Edit Profile" style={iconBtnStyle} onClick={() => navigate(`/workspace/hrms/staff/edit/${encodeURIComponent(r.id)}`)}><Pencil size={13} /></button>
                      <button
                        type="button"
                        title="More Actions"
                        style={iconBtnStyle}
                        onClick={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          setMenuState({ r, top: Math.min(window.innerHeight - 190, rect.bottom + 4), left: Math.max(8, rect.right - 180) });
                        }}
                      >
                        <MoreVertical size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {filtered.length > 0 && (
          <div style={{ padding: "12px 16px" }}>
            <Pagination page={safePage} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
          </div>
        )}
      </div>

      {/* Portal Three-Dot Menu */}
      {menuState && createPortal(
        <div onClick={(e) => e.stopPropagation()} style={{ position: "fixed", top: menuState.top, left: menuState.left, zIndex: 1200, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, padding: 6, width: 185, boxShadow: "0 14px 36px rgba(15,23,42,0.18)" }}>
          <button type="button" style={menuItemStyle} onClick={() => { navigate(`/workspace/hrms/staff/profile/${encodeURIComponent(menuState.r.id)}`); setMenuState(null); }}><FileText size={13} /> View Documents</button>
          <button type="button" style={menuItemStyle} onClick={() => { setMenuState(null); window.print(); }}><Printer size={13} /> Print Profile</button>
          <button type="button" style={menuItemStyle} onClick={() => { exportSingleProfile(menuState.r); setMenuState(null); }}><FileSpreadsheet size={13} /> Export Profile</button>
          <button type="button" style={{ ...menuItemStyle, color: menuState.r.status === "Active" ? "#DC2626" : "#15803D" }} onClick={() => { setToggleTarget(menuState.r); setToggleReason(""); setMenuState(null); }}>
            <Power size={13} /> {menuState.r.status === "Active" ? "Deactivate" : "Activate"}
          </button>
        </div>,
        document.body
      )}

      {/* Activate / Deactivate Confirmation Modal */}
      {toggleTarget && (
        <div style={modalOverlayStyle} onClick={() => setToggleTarget(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D", fontSize: 17 }}>
              {toggleTarget.status === "Active" ? "Deactivate Staff Member" : "Activate Staff Member"}
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 9, padding: 12, fontSize: 12.5, marginBottom: 12 }}>
              <div><strong>Name:</strong> {toggleTarget.name}</div>
              <div><strong>Employee ID:</strong> {toggleTarget.employeeId}</div>
              <div><strong>Department:</strong> {toggleTarget.department}</div>
              <div><strong>Designation:</strong> {toggleTarget.designation}</div>
              <div style={{ gridColumn: "1 / -1" }}><strong>Current Status:</strong> {toggleTarget.status}</div>
            </div>
            <div>
              <label style={labelStyle}>Reason (Optional)</label>
              <Textarea rows={2} value={toggleReason} onChange={(e) => setToggleReason(e.target.value)} placeholder="Optional note (UI session only)..." />
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setToggleTarget(null)}>Cancel</Button>
              <Button variant="primary" onClick={confirmStatusToggle}>
                Confirm {toggleTarget.status === "Active" ? "Deactivation" : "Activation"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const menuItemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", fontSize: 12.5, background: "none", border: "none", borderRadius: 6, cursor: "pointer", textAlign: "left", color: "#1E293B" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
