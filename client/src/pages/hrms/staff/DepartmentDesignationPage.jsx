import React, { useMemo, useState } from "react";
import {
  Briefcase,
  Building2,
  Eye,
  GraduationCap,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Users,
} from "lucide-react";
import {
  Button,
  ConfirmModal,
  Input,
  Pagination,
  SearchableSelect,
  Select,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../../components/ui/index.js";
import { getAllTeachers } from "../../../data/teacherStore.js";
import { MOCK_DEPARTMENTS, MOCK_DESIGNATIONS, MOCK_STAFF } from "../../../data/hrmsMockData.js";

const EMPTY_DEPT = {
  id: "",
  name: "",
  code: "",
  type: "Teaching",
  headId: "",
  headName: "",
  description: "",
  status: "Active",
};

const EMPTY_DESIG = {
  id: "",
  name: "",
  code: "",
  departmentId: "",
  staffType: "Teaching",
  reportingToId: "",
  description: "",
  status: "Active",
};

export default function DepartmentDesignationPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool;
  void activeYear;
  void academicYears;
  void user;
  void permissions;

  // Read-only lookup from existing frontend teacher list (optional Head of Department)
  const availableTeachers = useMemo(
    () => getAllTeachers({ branchId: activeBranch?.id || "", activeOnly: true }) || [],
    [activeBranch?.id]
  );

  // Temporary UI-only state pre-seeded with demo mock records for UI preview
  const [departments, setDepartments] = useState(() => MOCK_DEPARTMENTS);
  const [designations, setDesignations] = useState(() => MOCK_DESIGNATIONS);
  const [tab, setTab] = useState("departments"); // departments | designations

  // Departments filters
  const [deptSearch, setDeptSearch] = useState("");
  const [deptTypeFilter, setDeptTypeFilter] = useState("ALL");
  const [deptStatusFilter, setDeptStatusFilter] = useState("ALL");
  const [deptPage, setDeptPage] = useState(1);
  const [deptPageSize, setDeptPageSize] = useState(10);

  // Designations filters
  const [desigSearch, setDesigSearch] = useState("");
  const [desigDeptFilter, setDesigDeptFilter] = useState("ALL");
  const [desigTypeFilter, setDesigTypeFilter] = useState("ALL");
  const [desigStatusFilter, setDesigStatusFilter] = useState("ALL");
  const [desigPage, setDesigPage] = useState(1);
  const [desigPageSize, setDesigPageSize] = useState(10);

  // Drawers & Modals
  const [deptDrawer, setDeptDrawer] = useState({ open: false, mode: "add", form: EMPTY_DEPT });
  const [desigDrawer, setDesigDrawer] = useState({ open: false, mode: "add", form: EMPTY_DESIG });
  const [toggleConfirm, setToggleConfirm] = useState(null); // { entity, item }
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const staffOptions = useMemo(
    () =>
      (MOCK_STAFF.length ? MOCK_STAFF : availableTeachers).map((t) => ({
        value: t.id,
        label: t.name,
        subtitle: t.employeeId || t.code || t.department || "",
      })),
    [availableTeachers]
  );

  const deptOptions = useMemo(
    () =>
      departments.map((d) => ({
        value: d.id,
        label: d.name,
        subtitle: `${d.code} · ${d.type}`,
      })),
    [departments]
  );

  const reportingOptions = useMemo(
    () =>
      designations
        .filter((d) => d.id !== desigDrawer.form.id)
        .map((d) => ({
          value: d.id,
          label: d.name,
          subtitle: d.code,
        })),
    [designations, desigDrawer.form.id]
  );

  const filteredDepts = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return departments.filter((d) => {
      if (deptTypeFilter !== "ALL" && d.type !== deptTypeFilter) return false;
      if (deptStatusFilter !== "ALL" && d.status !== deptStatusFilter) return false;
      if (q && !`${d.name} ${d.code}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [departments, deptSearch, deptTypeFilter, deptStatusFilter]);

  const filteredDesigs = useMemo(() => {
    const q = desigSearch.trim().toLowerCase();
    return designations.filter((d) => {
      if (desigDeptFilter !== "ALL" && d.departmentId !== desigDeptFilter) return false;
      if (desigTypeFilter !== "ALL" && d.staffType !== desigTypeFilter) return false;
      if (desigStatusFilter !== "ALL" && d.status !== desigStatusFilter) return false;
      if (q && !`${d.name} ${d.code}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [designations, desigSearch, desigDeptFilter, desigTypeFilter, desigStatusFilter]);

  const deptTotalPages = Math.max(1, Math.ceil(filteredDepts.length / deptPageSize));
  const safeDeptPage = Math.min(deptPage, deptTotalPages);
  const pagedDepts = filteredDepts.slice((safeDeptPage - 1) * deptPageSize, safeDeptPage * deptPageSize);

  const desigTotalPages = Math.max(1, Math.ceil(filteredDesigs.length / desigPageSize));
  const safeDesigPage = Math.min(desigPage, desigTotalPages);
  const pagedDesigs = filteredDesigs.slice((safeDesigPage - 1) * desigPageSize, safeDesigPage * desigPageSize);

  const getDeptName = (id) => departments.find((d) => d.id === id)?.name || "—";
  const getDesigName = (id) => designations.find((d) => d.id === id)?.name || "—";
  const countDesigsForDept = (deptId) => designations.filter((x) => x.departmentId === deptId).length;
  const countStaffForDept = (deptName) => MOCK_STAFF.filter((s) => s.department === deptName).length;
  const countStaffForDesig = (desigName) => MOCK_STAFF.filter((s) => s.designation === desigName).length;

  const openAddDept = () => {
    setFormError("");
    setDeptDrawer({ open: true, mode: "add", form: { ...EMPTY_DEPT } });
  };

  const openAddDesig = () => {
    setFormError("");
    setDesigDrawer({ open: true, mode: "add", form: { ...EMPTY_DESIG } });
  };

  const handleSaveDept = () => {
    const f = deptDrawer.form;
    if (!f.name.trim() || !f.code.trim() || !f.type) {
      setFormError("Department Name, Code, and Type are required.");
      return;
    }
    const headOpt = staffOptions.find((s) => s.value === f.headId);
    if (deptDrawer.mode === "add") {
      const next = {
        ...f,
        id: `dept-${Date.now().toString(36)}`,
        name: f.name.trim(),
        code: f.code.trim().toUpperCase(),
        headName: headOpt?.label || "",
      };
      setDepartments((prev) => [next, ...prev]);
      setToast({ type: "success", message: "Department added (UI session state)." });
    } else {
      setDepartments((prev) =>
        prev.map((d) =>
          d.id === f.id
            ? { ...f, name: f.name.trim(), code: f.code.trim().toUpperCase(), headName: headOpt?.label || "" }
            : d
        )
      );
      setToast({ type: "success", message: "Department updated (UI session state)." });
    }
    setDeptDrawer({ open: false, mode: "add", form: EMPTY_DEPT });
    setTab("departments");
  };

  const handleSaveDesig = () => {
    const f = desigDrawer.form;
    if (!f.name.trim() || !f.code.trim() || !f.departmentId) {
      setFormError("Designation Name, Code, and Department are required.");
      return;
    }
    const dept = departments.find((d) => d.id === f.departmentId);
    const staffType = dept?.type || f.staffType || "Teaching";
    if (desigDrawer.mode === "add") {
      const next = {
        ...f,
        id: `desig-${Date.now().toString(36)}`,
        name: f.name.trim(),
        code: f.code.trim().toUpperCase(),
        staffType,
      };
      setDesignations((prev) => [next, ...prev]);
      setToast({ type: "success", message: "Designation added (UI session state)." });
    } else {
      setDesignations((prev) =>
        prev.map((d) =>
          d.id === f.id
            ? { ...f, name: f.name.trim(), code: f.code.trim().toUpperCase(), staffType }
            : d
        )
      );
      setToast({ type: "success", message: "Designation updated (UI session state)." });
    }
    setDesigDrawer({ open: false, mode: "add", form: EMPTY_DESIG });
    setTab("designations");
  };

  const handleConfirmToggle = () => {
    if (!toggleConfirm) return;
    const { entity, item } = toggleConfirm;
    const nextStatus = item.status === "Active" ? "Inactive" : "Active";
    if (entity === "department") {
      setDepartments((prev) => prev.map((d) => (d.id === item.id ? { ...d, status: nextStatus } : d)));
    } else {
      setDesignations((prev) => prev.map((d) => (d.id === item.id ? { ...d, status: nextStatus } : d)));
    }
    setToast({ type: "success", message: `${item.name} marked as ${nextStatus} (UI session state).` });
    setToggleConfirm(null);
  };

  const resetDeptFilters = () => {
    setDeptSearch("");
    setDeptTypeFilter("ALL");
    setDeptStatusFilter("ALL");
    setDeptPage(1);
  };

  const resetDesigFilters = () => {
    setDesigSearch("");
    setDesigDeptFilter("ALL");
    setDesigTypeFilter("ALL");
    setDesigStatusFilter("ALL");
    setDesigPage(1);
  };

  const kpis = [
    {
      label: "Total Departments",
      value: departments.length,
      bg: "#EFF6FF",
      color: "#1D4ED8",
      Icon: Building2,
      onClick: () => { setTab("departments"); resetDeptFilters(); },
    },
    {
      label: "Total Designations",
      value: designations.length,
      bg: "#DBEAFE",
      color: "#1E40AF",
      Icon: Briefcase,
      onClick: () => { setTab("designations"); resetDesigFilters(); },
    },
    {
      label: "Teaching Staff",
      value: MOCK_STAFF.filter((s) => s.staffType === "Teaching").length,
      bg: "#DCFCE7",
      color: "#15803D",
      Icon: GraduationCap,
      onClick: () => { setTab("departments"); setDeptTypeFilter("Teaching"); setDeptPage(1); },
    },
    {
      label: "Non-Teaching Staff",
      value: MOCK_STAFF.filter((s) => s.staffType === "Non-Teaching").length,
      bg: "#F3E8FF",
      color: "#7E22CE",
      Icon: Users,
      onClick: () => { setTab("departments"); setDeptTypeFilter("Non-Teaching"); setDeptPage(1); },
    },
  ];

  return (
    <div className="dd-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <style>{`
        .dd-page .dd-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 960px) { .dd-page .dd-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) { .dd-page .dd-kpi-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Department &amp; Designation
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={openAddDept}><Plus size={14} /> Add Department</Button>
          <Button variant="primary" onClick={openAddDesig}><Plus size={14} /> Add Designation</Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="dd-kpi-grid">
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
              gap: 10,
              height: "100%",
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <k.Icon size={19} />
            </div>
          </button>
        ))}
      </div>

      {/* Internal Tabs */}
      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[
          ["departments", `Departments (${departments.length})`],
          ["designations", `Designations (${designations.length})`],
        ].map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            style={{
              padding: "9px 16px",
              fontSize: 13.5,
              fontWeight: tab === id ? 700 : 500,
              color: tab === id ? "#2563EB" : "var(--muted)",
              background: "none",
              border: "none",
              borderBottom: tab === id ? "2.5px solid #2563EB" : "2.5px solid transparent",
              cursor: "pointer",
            }}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* DEPARTMENTS TAB */}
      {tab === "departments" && (
        <>
          <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 220px" }}>
              <label style={labelStyle}>Search</label>
              <Input value={deptSearch} onChange={(e) => { setDeptSearch(e.target.value); setDeptPage(1); }} placeholder="Department name or code..." />
            </div>
            <div style={{ minWidth: 150 }}>
              <label style={labelStyle}>Department Type</label>
              <Select value={deptTypeFilter} onChange={(e) => { setDeptTypeFilter(e.target.value); setDeptPage(1); }}>
                <option value="ALL">All Types</option>
                <option value="Teaching">Teaching</option>
                <option value="Non-Teaching">Non-Teaching</option>
              </Select>
            </div>
            <div style={{ minWidth: 140 }}>
              <label style={labelStyle}>Status</label>
              <Select value={deptStatusFilter} onChange={(e) => { setDeptStatusFilter(e.target.value); setDeptPage(1); }}>
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={resetDeptFilters}><RotateCcw size={13} /> Reset Filters</Button>
          </div>

          <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={theadRowStyle}>
                  <th style={thStyle}>Sr. No.</th>
                  <th style={thStyle}>Department Code</th>
                  <th style={thStyle}>Department Name</th>
                  <th style={thStyle}>Department Type</th>
                  <th style={thStyle}>Head of Department</th>
                  <th style={thStyle}>Designations</th>
                  <th style={thStyle}>Total Staff</th>
                  <th style={thStyle}>Status</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedDepts.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={emptyTdStyle}>
                      No departments added yet. Click <strong>Add Department</strong> to create one.
                    </td>
                  </tr>
                ) : (
                  pagedDepts.map((d, idx) => (
                    <tr key={d.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={tdStyle}>{(safeDeptPage - 1) * deptPageSize + idx + 1}</td>
                      <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{d.code}</td>
                      <td style={{ ...tdStyle, fontWeight: 600, color: "#0F172A" }}>{d.name}</td>
                      <td style={tdStyle}>{d.type}</td>
                      <td style={tdStyle}>{d.headName || "—"}</td>
                      <td style={tdStyle}>{countDesigsForDept(d.id)}</td>
                      <td style={tdStyle}>{countStaffForDept(d.name)}</td>
                      <td style={tdStyle}><StatusPill status={d.status} /></td>
                      <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: 4 }}>
                          <button type="button" title="View" style={iconBtnStyle} onClick={() => setDeptDrawer({ open: true, mode: "view", form: { ...d } })}><Eye size={13} /></button>
                          <button type="button" title="Edit" style={iconBtnStyle} onClick={() => { setFormError(""); setDeptDrawer({ open: true, mode: "edit", form: { ...d } }); }}><Pencil size={13} /></button>
                          <button type="button" title={d.status === "Active" ? "Deactivate" : "Activate"} style={iconBtnStyle} onClick={() => setToggleConfirm({ entity: "department", item: d })}><Power size={13} color={d.status === "Active" ? "#DC2626" : "#15803D"} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {filteredDepts.length > 0 && (
              <div style={{ padding: "12px 16px" }}>
                <Pagination page={safeDeptPage} totalPages={deptTotalPages} totalItems={filteredDepts.length} pageSize={deptPageSize} onPageChange={setDeptPage} onPageSizeChange={(n) => { setDeptPageSize(n); setDeptPage(1); }} />
              </div>
            )}
          </div>
        </>
      )}

      {/* DESIGNATIONS TAB */}
      {tab === "designations" && (
        <>
          <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 220px" }}>
              <label style={labelStyle}>Search</label>
              <Input value={desigSearch} onChange={(e) => { setDesigSearch(e.target.value); setDesigPage(1); }} placeholder="Designation name or code..." />
            </div>
            <div style={{ minWidth: 160 }}>
              <label style={labelStyle}>Department</label>
              <Select value={desigDeptFilter} onChange={(e) => { setDesigDeptFilter(e.target.value); setDesigPage(1); }}>
                <option value="ALL">All Departments</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div style={{ minWidth: 140 }}>
              <label style={labelStyle}>Staff Type</label>
              <Select value={desigTypeFilter} onChange={(e) => { setDesigTypeFilter(e.target.value); setDesigPage(1); }}>
                <option value="ALL">All Types</option>
                <option value="Teaching">Teaching</option>
                <option value="Non-Teaching">Non-Teaching</option>
              </Select>
            </div>
            <div style={{ minWidth: 135 }}>
              <label style={labelStyle}>Status</label>
              <Select value={desigStatusFilter} onChange={(e) => { setDesigStatusFilter(e.target.value); setDesigPage(1); }}>
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={resetDesigFilters}><RotateCcw size={13} /> Reset Filters</Button>
          </div>

          <div style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={theadRowStyle}>
                  <th style={thStyle}>Sr. No.</th>
                  <th style={thStyle}>Designation Code</th>
                  <th style={thStyle}>Designation Name</th>
                  <th style={thStyle}>Department</th>
                  <th style={thStyle}>Staff Type</th>
                  <th style={thStyle}>Reporting To</th>
                  <th style={thStyle}>Total Staff</th>
                  <th style={thStyle}>Status</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedDesigs.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={emptyTdStyle}>
                      No designations added yet. Click <strong>Add Designation</strong> to create one.
                    </td>
                  </tr>
                ) : (
                  pagedDesigs.map((d, idx) => (
                    <tr key={d.id} style={{ borderTop: "1px solid var(--border)" }}>
                      <td style={tdStyle}>{(safeDesigPage - 1) * desigPageSize + idx + 1}</td>
                      <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8" }}>{d.code}</td>
                      <td style={{ ...tdStyle, fontWeight: 600, color: "#0F172A" }}>{d.name}</td>
                      <td style={tdStyle}>{getDeptName(d.departmentId)}</td>
                      <td style={tdStyle}>{d.staffType}</td>
                      <td style={tdStyle}>{getDesigName(d.reportingToId)}</td>
                      <td style={tdStyle}>{countStaffForDesig(d.name)}</td>
                      <td style={tdStyle}><StatusPill status={d.status} /></td>
                      <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", gap: 4 }}>
                          <button type="button" title="View" style={iconBtnStyle} onClick={() => setDesigDrawer({ open: true, mode: "view", form: { ...d } })}><Eye size={13} /></button>
                          <button type="button" title="Edit" style={iconBtnStyle} onClick={() => { setFormError(""); setDesigDrawer({ open: true, mode: "edit", form: { ...d } }); }}><Pencil size={13} /></button>
                          <button type="button" title={d.status === "Active" ? "Deactivate" : "Activate"} style={iconBtnStyle} onClick={() => setToggleConfirm({ entity: "designation", item: d })}><Power size={13} color={d.status === "Active" ? "#DC2626" : "#15803D"} /></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {filteredDesigs.length > 0 && (
              <div style={{ padding: "12px 16px" }}>
                <Pagination page={safeDesigPage} totalPages={desigTotalPages} totalItems={filteredDesigs.length} pageSize={desigPageSize} onPageChange={setDesigPage} onPageSizeChange={(n) => { setDesigPageSize(n); setDesigPage(1); }} />
              </div>
            )}
          </div>
        </>
      )}

      {/* Department Drawer (Add / Edit / View) */}
      <SideDrawer
        open={deptDrawer.open}
        onClose={() => setDeptDrawer({ open: false, mode: "add", form: EMPTY_DEPT })}
        title={deptDrawer.mode === "view" ? "Department Details" : deptDrawer.mode === "edit" ? "Edit Department" : "Add Department"}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {formError && deptDrawer.mode !== "view" && <div style={errorBoxStyle}>{formError}</div>}
          <div>
            <label style={labelStyle}>Department Name <span style={{ color: "#DC2626" }}>*</span></label>
            <Input disabled={deptDrawer.mode === "view"} value={deptDrawer.form.name} onChange={(e) => setDeptDrawer((s) => ({ ...s, form: { ...s.form, name: e.target.value } }))} placeholder="e.g. Science Department" />
          </div>
          <div>
            <label style={labelStyle}>Department Code <span style={{ color: "#DC2626" }}>*</span></label>
            <Input disabled={deptDrawer.mode === "view"} value={deptDrawer.form.code} onChange={(e) => setDeptDrawer((s) => ({ ...s, form: { ...s.form, code: e.target.value } }))} placeholder="e.g. SCI" />
          </div>
          <div>
            <label style={labelStyle}>Department Type <span style={{ color: "#DC2626" }}>*</span></label>
            <Select disabled={deptDrawer.mode === "view"} value={deptDrawer.form.type} onChange={(e) => setDeptDrawer((s) => ({ ...s, form: { ...s.form, type: e.target.value } }))}>
              <option value="Teaching">Teaching</option>
              <option value="Non-Teaching">Non-Teaching</option>
            </Select>
          </div>
          <div>
            <label style={labelStyle}>Head of Department (Optional)</label>
            <SearchableSelect
              options={staffOptions}
              value={deptDrawer.form.headId}
              disabled={deptDrawer.mode === "view"}
              onChange={(val) => setDeptDrawer((s) => ({ ...s, form: { ...s.form, headId: val } }))}
              placeholder="Search staff member..."
              emptyMessage="No staff records available"
            />
          </div>
          <div>
            <label style={labelStyle}>Description (Optional)</label>
            <Textarea rows={3} disabled={deptDrawer.mode === "view"} value={deptDrawer.form.description} onChange={(e) => setDeptDrawer((s) => ({ ...s, form: { ...s.form, description: e.target.value } }))} placeholder="Brief department description..." />
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <Select disabled={deptDrawer.mode === "view"} value={deptDrawer.form.status} onChange={(e) => setDeptDrawer((s) => ({ ...s, form: { ...s.form, status: e.target.value } }))}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </div>
          <div style={drawerFooterStyle}>
            <Button variant="secondary" onClick={() => setDeptDrawer({ open: false, mode: "add", form: EMPTY_DEPT })}>{deptDrawer.mode === "view" ? "Close" : "Cancel"}</Button>
            {deptDrawer.mode !== "view" && <Button variant="primary" onClick={handleSaveDept}>Save Department</Button>}
          </div>
        </div>
      </SideDrawer>

      {/* Designation Drawer (Add / Edit / View) */}
      <SideDrawer
        open={desigDrawer.open}
        onClose={() => setDesigDrawer({ open: false, mode: "add", form: EMPTY_DESIG })}
        title={desigDrawer.mode === "view" ? "Designation Details" : desigDrawer.mode === "edit" ? "Edit Designation" : "Add Designation"}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {formError && desigDrawer.mode !== "view" && <div style={errorBoxStyle}>{formError}</div>}
          <div>
            <label style={labelStyle}>Designation Name <span style={{ color: "#DC2626" }}>*</span></label>
            <Input disabled={desigDrawer.mode === "view"} value={desigDrawer.form.name} onChange={(e) => setDesigDrawer((s) => ({ ...s, form: { ...s.form, name: e.target.value } }))} placeholder="e.g. Senior Teacher" />
          </div>
          <div>
            <label style={labelStyle}>Designation Code <span style={{ color: "#DC2626" }}>*</span></label>
            <Input disabled={desigDrawer.mode === "view"} value={desigDrawer.form.code} onChange={(e) => setDesigDrawer((s) => ({ ...s, form: { ...s.form, code: e.target.value } }))} placeholder="e.g. SRT" />
          </div>
          <div>
            <label style={labelStyle}>Department <span style={{ color: "#DC2626" }}>*</span></label>
            <SearchableSelect
              options={deptOptions}
              value={desigDrawer.form.departmentId}
              disabled={desigDrawer.mode === "view"}
              onChange={(val) => {
                const matched = departments.find((d) => d.id === val);
                setDesigDrawer((s) => ({
                  ...s,
                  form: { ...s.form, departmentId: val, staffType: matched?.type || s.form.staffType },
                }));
              }}
              placeholder="Select department..."
              emptyMessage="Add a department first"
            />
          </div>
          <div>
            <label style={labelStyle}>Staff Type</label>
            <Input readOnly disabled value={desigDrawer.form.staffType || "—"} />
          </div>
          <div>
            <label style={labelStyle}>Reporting To (Optional)</label>
            <SearchableSelect
              options={reportingOptions}
              value={desigDrawer.form.reportingToId}
              disabled={desigDrawer.mode === "view"}
              onChange={(val) => setDesigDrawer((s) => ({ ...s, form: { ...s.form, reportingToId: val } }))}
              placeholder="Search designation..."
              emptyMessage="No other designations available"
            />
          </div>
          <div>
            <label style={labelStyle}>Description (Optional)</label>
            <Textarea rows={3} disabled={desigDrawer.mode === "view"} value={desigDrawer.form.description} onChange={(e) => setDesigDrawer((s) => ({ ...s, form: { ...s.form, description: e.target.value } }))} placeholder="Brief role description..." />
          </div>
          <div>
            <label style={labelStyle}>Status</label>
            <Select disabled={desigDrawer.mode === "view"} value={desigDrawer.form.status} onChange={(e) => setDesigDrawer((s) => ({ ...s, form: { ...s.form, status: e.target.value } }))}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </Select>
          </div>
          <div style={drawerFooterStyle}>
            <Button variant="secondary" onClick={() => setDesigDrawer({ open: false, mode: "add", form: EMPTY_DESIG })}>{desigDrawer.mode === "view" ? "Close" : "Cancel"}</Button>
            {desigDrawer.mode !== "view" && <Button variant="primary" onClick={handleSaveDesig}>Save Designation</Button>}
          </div>
        </div>
      </SideDrawer>

      {/* Activate / Deactivate Confirmation Modal */}
      <ConfirmModal
        open={Boolean(toggleConfirm)}
        title={toggleConfirm?.item?.status === "Active" ? "Deactivate Record" : "Activate Record"}
        message={toggleConfirm ? `Are you sure you want to ${toggleConfirm.item.status === "Active" ? "deactivate" : "activate"} "${toggleConfirm.item.name}"?` : ""}
        confirmLabel={toggleConfirm?.item?.status === "Active" ? "Deactivate" : "Activate"}
        onConfirm={handleConfirmToggle}
        onCancel={() => setToggleConfirm(null)}
      />

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

function StatusPill({ status }) {
  const active = status === "Active";
  return (
    <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: active ? "#DCFCE7" : "#F1F5F9", color: active ? "#15803D" : "#475569", whiteSpace: "nowrap" }}>
      {status}
    </span>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const theadRowStyle = { background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const emptyTdStyle = { padding: 40, textAlign: "center", color: "var(--muted)", fontSize: 13 };
const iconBtnStyle = { width: 30, height: 30, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const drawerFooterStyle = { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10, paddingTop: 12, borderTop: "1px solid var(--border)" };
const errorBoxStyle = { background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 8, padding: "8px 10px", fontSize: 12.5 };
