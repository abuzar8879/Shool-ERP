import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Bus,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  MoreVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { MOCK_STAFF } from "../../data/hrmsMockData.js";

const ATTENDANT_STATUSES = ["Active", "Inactive", "On Leave"];
const VERIFICATION_STATUSES = ["Pending", "Verified", "Rejected", "Not Applicable"];
const DUTY_TYPES = ["Morning Pickup", "Afternoon Drop", "Both"];

const DOC_TYPES = [
  { key: "police", label: "Police Verification Certificate", hasExpiry: false },
  { key: "medical", label: "Medical Fitness Certificate", hasExpiry: true },
  { key: "firstAid", label: "First Aid Training Certificate", hasExpiry: true },
  { key: "childSafety", label: "Child Safety Training Certificate", hasExpiry: false },
  { key: "experience", label: "Experience Certificate", hasExpiry: false },
  { key: "other", label: "Other Supporting Documents", hasExpiry: false },
];

const DETAIL_TABS = [
  { id: "overview", label: "Overview" },
  { id: "vehicle", label: "Vehicle & Route" },
  { id: "documents", label: "Verification & Documents" },
  { id: "history", label: "Assignment History" },
];

function badgeStyle(status) {
  if (status === "Active" || status === "Verified") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Pending") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (status === "On Leave") return { bg: "#F3E8FF", color: "#7E22CE", border: "#E9D5FF" };
  if (status === "Rejected") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function overallVerification(row) {
  if (row.policeStatus === "Rejected" || row.medicalStatus === "Rejected" || row.bgStatus === "Rejected") return "Rejected";
  if (row.policeStatus === "Verified" && row.medicalStatus === "Verified" && (row.bgStatus === "Verified" || row.bgStatus === "Not Applicable")) return "Verified";
  return "Pending";
}

function emptyDocs() {
  return DOC_TYPES.map((t) => ({
    ...t,
    fileName: "",
    previewUrl: "",
    expiryDate: "",
    verificationStatus: "Pending",
  }));
}

function makeEmptyForm(branchName = "Main Campus") {
  return {
    staffId: "",
    experienceYears: "",
    languages: "",
    firstAidTraining: "No",
    childSafetyTraining: "No",
    trainingDate: "",
    status: "Active",
    remarks: "",
    policeStatus: "Pending",
    policeDate: "",
    medicalStatus: "Pending",
    medicalExpiry: "",
    bgStatus: "Pending",
    verificationRemarks: "",
    branch: branchName,
    vehicleNo: "",
    vehicleType: "",
    driverName: "",
    driverContact: "",
    routeName: "",
    dutyType: "Both",
    assignmentStartDate: "",
    documents: emptyDocs(),
  };
}

export default function AttendantManagementPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
  attendants: sharedAttendants,
  onAttendantsChange,
  vehicles = [],
  drivers = [],
  routes = [],
}) {
  void activeSchool; void activeYear; void academicYears; void user; void permissions;

  const navigate = useNavigate();
  const branchName = activeBranch?.name || "Main Campus";

  // Uses the shared browser demo store for cross-module assignments.
  const [localAttendants, setLocalAttendants] = useState([]);
  const attendants = sharedAttendants ?? localAttendants;
  const setAttendants = onAttendantsChange ?? setLocalAttendants;
  const [mode, setMode] = useState("list"); // list | form | view
  const [editingId, setEditingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [detailTab, setDetailTab] = useState("overview");

  // Filters
  const [search, setSearch] = useState("");
  const [assignFilter, setAssignFilter] = useState("ALL");
  const [routeFilter, setRouteFilter] = useState("");
  const [verifFilter, setVerifFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form
  const [form, setForm] = useState(() => makeEmptyForm(branchName));
  const [formError, setFormError] = useState("");

  // Popovers / Modals
  const [menuState, setMenuState] = useState(null);
  const [assignModalAttendant, setAssignModalAttendant] = useState(null);
  const [assignForm, setAssignForm] = useState({
    vehicleNo: "",
    driverName: "",
    routeName: "",
    dutyType: "Both",
    effectiveDate: "2027-01-01",
    remarks: "",
  });
  const [previewDoc, setPreviewDoc] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [toast, setToast] = useState(null);

  // Reuse HRMS Staff Directory records
  const staffOptions = useMemo(
    () =>
      [...MOCK_STAFF.filter((staff) => !drivers.some((driver) => driver.staffId === staff.id)), ...attendants.filter((attendant) => !MOCK_STAFF.some((staff) => staff.id === attendant.staffId))].map((s) => ({
        value: s.id || s.staffId,
        label: `${s.name} · ${s.employeeId || s.empCode || s.staffId} · ${s.mobile || "Demo contact"}`,
      })).concat([{ value: "__new_transport_staff__", label: "+ Add fictional transport employee" }]),
    [attendants, drivers]
  );
  const selectedStaff = useMemo(
    () => form.staffId === "__new_transport_staff__" ? { staffId: form.staffId, employeeId: "Generated on save", name: form.newStaffName || "New transport employee", mobile: form.newStaffMobile || "", initials: "NE" } : MOCK_STAFF.find((s) => s.id === form.staffId) || attendants.find((attendant) => attendant.staffId === form.staffId) || null,
    [form.staffId, form.newStaffName, form.newStaffMobile, attendants]
  );

  // Prepared empty dropdown for future Vehicle Management integration
  const vehicleOptions = useMemo(
    () => [{ value: "", label: "Unassigned" }, ...vehicles.filter((vehicle) => vehicle.status === "Active" && (!vehicle.attendantId || vehicle.attendantId === (attendants.find((attendant) => attendant.id === editingId)?.id || ""))).map((vehicle) => ({ value: vehicle.regNo, label: `${vehicle.regNo} · ${vehicle.vehicleType}` }))],
    [vehicles, attendants, editingId]
  );
  const routeOptions = useMemo(() => [{ value: "", label: "Unassigned" }, ...routes.filter((route) => route.status === "Active").map((route) => ({ value: route.routeName, label: `${route.routeCode} · ${route.routeName}` }))], [routes]);

  const kpis = useMemo(
    () => ({
      total: attendants.length,
      assigned: attendants.filter((a) => Boolean(a.vehicleNo)).length,
      unassigned: attendants.filter((a) => !a.vehicleNo).length,
      onLeave: attendants.filter((a) => a.status === "On Leave").length,
    }),
    [attendants]
  );

  const filteredAttendants = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rq = routeFilter.trim().toLowerCase();
    return attendants.filter((a) => {
      if (assignFilter === "Assigned" && !a.vehicleNo) return false;
      if (assignFilter === "Unassigned" && a.vehicleNo) return false;
      if (rq && !String(a.routeName || "").toLowerCase().includes(rq)) return false;
      if (verifFilter !== "ALL" && overallVerification(a) !== verifFilter) return false;
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (q && !`${a.name} ${a.empCode} ${a.mobile}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [attendants, assignFilter, routeFilter, verifFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredAttendants.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredAttendants.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredAttendants, safePage, pageSize]
  );

  const viewingAttendant = useMemo(
    () => attendants.find((a) => a.id === viewingId) || null,
    [attendants, viewingId]
  );

  const openAddForm = () => {
    setEditingId(null);
    setForm(makeEmptyForm(branchName));
    setFormError("");
    setMode("form");
  };

  const openEditForm = (a) => {
    setEditingId(a.id);
    setForm({
      ...makeEmptyForm(branchName),
      ...a,
      documents: a.documents?.length ? a.documents : emptyDocs(),
    });
    setFormError("");
    setMode("form");
    setMenuState(null);
  };

  const openViewPage = (a, tab = "overview") => {
    setViewingId(a.id);
    setDetailTab(tab);
    setMode("view");
    setMenuState(null);
  };

  const handleDocUpload = (docKey, file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setForm((f) => ({
      ...f,
      documents: f.documents.map((d) => (d.key === docKey ? { ...d, fileName: file.name, previewUrl: url } : d)),
    }));
  };

  const handleSaveAttendant = (e) => {
    e.preventDefault();
    if (!selectedStaff) {
      setFormError("Please select an employee from the HRMS Staff Directory.");
      return;
    }
    if (form.staffId === "__new_transport_staff__" && (!form.newStaffName?.trim() || !form.newStaffMobile?.trim())) {
      setFormError("Enter the new employee name and mobile number.");
      return;
    }
    if (attendants.some((attendant) => attendant.id !== editingId && attendant.staffId === form.staffId)) {
      setFormError("This employee already has a transport attendant record.");
      return;
    }
    if (drivers.some((driver) => driver.staffId === form.staffId)) {
      setFormError("This employee already has a transport driver record.");
      return;
    }
    if (form.staffId === "__new_transport_staff__" && [...drivers, ...attendants].some((person) => String(person.mobile || "").replace(/\D/g, "") === String(form.newStaffMobile).replace(/\D/g, "") || String(person.name || "").trim().toLowerCase() === String(form.newStaffName).trim().toLowerCase())) {
      setFormError("That employee name or mobile number is already used in Transport Management.");
      return;
    }
    setFormError("");
    const transportEmployeeId = form.staffId === "__new_transport_staff__" ? `TRN-ATT-${Date.now().toString().slice(-6)}` : selectedStaff.employeeId;
    const baseData = {
      ...form,
      staffId: form.staffId === "__new_transport_staff__" ? `transport-attendant-staff-${Date.now()}` : form.staffId,
      employeeId: transportEmployeeId,
      schoolId: activeSchool?.id || "school-default",
      branchId: activeBranch?.id || "branch-default",
      academicYearId: activeYear?.id || "year-default",
      name: form.staffId === "__new_transport_staff__" ? form.newStaffName.trim() : selectedStaff.name,
      empCode: transportEmployeeId,
      gender: selectedStaff.gender || "—",
      initials: selectedStaff.initials,
      avatarBg: selectedStaff.avatarBg,
      avatarColor: selectedStaff.avatarColor,
      mobile: form.staffId === "__new_transport_staff__" ? form.newStaffMobile.trim() : selectedStaff.mobile,
      email: selectedStaff.email,
      department: selectedStaff.department,
      designation: selectedStaff.designation,
      joiningDate: selectedStaff.joiningDate,
      address: selectedStaff.address,
      emergencyContact: selectedStaff.emergencyContact,
    };
    if (editingId) {
      setAttendants((prev) => prev.map((a) => (a.id === editingId ? { ...a, ...baseData } : a)));
      setToast({ type: "success", message: `Attendant ${selectedStaff.name} updated in the shared demo store.` });
    } else {
      const history = form.vehicleNo
        ? [{ vehicleNo: form.vehicleNo, driverName: form.driverName || "—", route: form.routeName || "—", dutyType: form.dutyType, startDate: form.assignmentStartDate || "2027-01-01", endDate: "—", assignedBy: "School Admin", status: "Active" }]
        : [];
      setAttendants((prev) => [{ id: `att-${Date.now()}`, ...baseData, assignmentHistory: history }, ...prev]);
      setToast({ type: "success", message: `Attendant ${selectedStaff.name} added to the shared demo store.` });
    }
    setMode("list");
  };

  const resetFilters = () => {
    setSearch("");
    setAssignFilter("ALL");
    setRouteFilter("");
    setVerifFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const openAssignModal = (a) => {
    setAssignModalAttendant(a);
    setAssignForm({
      vehicleNo: a.vehicleNo || "",
      driverName: a.driverName || "",
      routeName: a.routeName || "",
      dutyType: a.dutyType || "Both",
      effectiveDate: "2027-01-01",
      remarks: "",
    });
    setMenuState(null);
  };

  const overlappingDuty = useMemo(() => {
    if (!assignModalAttendant || !assignForm.vehicleNo.trim()) return [];
    const targetVeh = assignForm.vehicleNo.trim().toLowerCase();
    return attendants.filter((a) => {
      if (a.id === assignModalAttendant.id) return false;
      if (String(a.vehicleNo || "").trim().toLowerCase() !== targetVeh) return false;
      if (assignForm.dutyType === "Both" || a.dutyType === "Both") return true;
      return a.dutyType === assignForm.dutyType;
    });
  }, [attendants, assignModalAttendant, assignForm.vehicleNo, assignForm.dutyType]);

  const confirmAssignVehicle = () => {
    if (!assignModalAttendant) return;
    setAttendants((prev) =>
      prev.map((a) => {
        if (a.id !== assignModalAttendant.id) return a;
        const nextHistory = [
          ...(a.assignmentHistory || []).map((h) => (h.status === "Active" ? { ...h, endDate: assignForm.effectiveDate, status: "Ended" } : h)),
          ...(assignForm.vehicleNo
            ? [{ vehicleNo: assignForm.vehicleNo, driverName: assignForm.driverName || "—", route: assignForm.routeName || "—", dutyType: assignForm.dutyType, startDate: assignForm.effectiveDate, endDate: "—", assignedBy: "School Admin", status: "Active" }]
            : []),
        ];
        return {
          ...a,
          vehicleNo: assignForm.vehicleNo,
          driverName: assignForm.driverName,
          routeName: assignForm.routeName,
          dutyType: assignForm.dutyType,
          assignmentHistory: nextHistory,
        };
      })
    );
    setToast({ type: "success", message: `Vehicle assignment updated for ${assignModalAttendant.name}.` });
    setAssignModalAttendant(null);
  };

  const removeAssignment = (a) => {
    if (routes.some((route) => route.vehicleId === a.vehicleId && route.status === "Active")) {
      setToast({ type: "error", message: "Deactivate or reassign the active route before removing this attendant assignment." });
      setMenuState(null);
      return;
    }
    setConfirmState({
      title: "Remove Vehicle Assignment?",
      message: `Unassign ${a.vehicleNo || "current vehicle"} from ${a.name} in the browser demo?`,
      onConfirm: () => {
        setAttendants((prev) => prev.map((x) => (x.id === a.id ? { ...x, vehicleNo: "", driverName: "", routeName: "" } : x)));
        setToast({ type: "success", message: `Assignment removed for ${a.name}.` });
        setConfirmState(null);
      },
    });
    setMenuState(null);
  };

  const toggleActive = (a) => {
    const nextStatus = a.status === "Active" ? "Inactive" : "Active";
    if (nextStatus !== "Active" && routes.some((route) => route.vehicleId === a.vehicleId && route.status === "Active")) {
      setToast({ type: "error", message: "Deactivate or reassign the active route before changing this attendant status." });
      setMenuState(null);
      return;
    }
    setConfirmState({
      title: `${nextStatus === "Active" ? "Activate" : "Deactivate"} Attendant?`,
      message: `Set ${a.name} status to "${nextStatus}" in the browser demo?`,
      onConfirm: () => {
        setAttendants((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: nextStatus } : x)));
        setToast({ type: "success", message: `${a.name} marked as ${nextStatus}.` });
        setConfirmState(null);
      },
    });
    setMenuState(null);
  };

  // --- Dedicated Add / Edit Form ---
  if (mode === "form") {
    return (
      <form onSubmit={handleSaveAttendant} style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>
              {editingId ? "Edit Attendant" : "Add Attendant"}
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
              Frontend UI preview only — HRMS remains the primary source of employee records.
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={() => setMode("list")}>
            <ArrowLeft size={14} /> Back to Attendant Management
          </Button>
        </div>

        {formError && (
          <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 13, fontWeight: 500 }}>
            {formError}
          </div>
        )}

        {/* Section A — Employee Selection */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section A — Employee Selection (From HRMS Staff Directory)</h3>
            <Button type="button" variant="secondary" onClick={() => navigate("/workspace/hrms/staff/add")} style={{ padding: "5px 12px", fontSize: 12 }}>
              <UserPlus size={13} /> Add New Staff
            </Button>
          </div>
          <div style={{ marginBottom: selectedStaff ? 14 : 0 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Select Employee *</label>
            <SearchableSelect options={staffOptions} value={form.staffId} onChange={(v) => setForm((f) => ({ ...f, staffId: v }))} placeholder="Search by employee name, ID or mobile number..." />
          </div>
          {form.staffId === "__new_transport_staff__" && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 12 }}><div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Fictional employee name *</label><Input value={form.newStaffName || ""} onChange={(event) => setForm((current) => ({ ...current, newStaffName: event.target.value }))} placeholder="Enter demo staff name"/></div><div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Fictional mobile number *</label><Input value={form.newStaffMobile || ""} onChange={(event) => setForm((current) => ({ ...current, newStaffMobile: event.target.value }))} placeholder="Enter demo contact"/></div></div>}
          {selectedStaff && (
            <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 16, alignItems: "start", background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 10, padding: 14 }}>
              <div style={{ width: 54, height: 54, borderRadius: "50%", background: selectedStaff.avatarBg, color: selectedStaff.avatarColor, fontWeight: 800, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {selectedStaff.initials}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: 10, fontSize: 12.5 }}>
                {[
                  ["Full Name", selectedStaff.name],
                  ["Employee ID", selectedStaff.employeeId],
                  ["Gender", selectedStaff.gender || "—"],
                  ["Mobile Number", selectedStaff.mobile],
                  ["Email Address", selectedStaff.email],
                  ["Department", selectedStaff.department],
                  ["Designation", selectedStaff.designation],
                  ["Date of Joining", selectedStaff.joiningDate],
                  ["Emergency Contact", selectedStaff.emergencyContact || "—"],
                  ["Residential Address", selectedStaff.address || "—"],
                ].map(([k, val]) => (
                  <div key={k}>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{k}</div>
                    <div style={{ fontWeight: 600, color: "var(--heading)" }}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Section B — Attendant Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section B — Attendant Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Transport Experience (Years)</label><Input type="number" min="0" value={form.experienceYears} onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Languages Known</label><Input value={form.languages} onChange={(e) => setForm((f) => ({ ...f, languages: e.target.value }))} placeholder="e.g. Hindi, Marathi, English" /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>First Aid Training</label>
              <select value={form.firstAidTraining} onChange={(e) => setForm((f) => ({ ...f, firstAidTraining: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Child Safety Training</label>
              <select value={form.childSafetyTraining} onChange={(e) => setForm((f) => ({ ...f, childSafetyTraining: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                <option value="No">No</option>
                <option value="Yes">Yes</option>
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Training Completion Date</label><Input type="date" value={form.trainingDate} onChange={(e) => setForm((f) => ({ ...f, trainingDate: e.target.value }))} /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Attendant Status</label>
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {ATTENDANT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: "1 / -1" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Additional Remarks</label><Textarea rows={2} value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></div>
          </div>
        </div>

        {/* Section C — Verification Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section C — Verification Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Police Verification Status</label>
              <select value={form.policeStatus} onChange={(e) => setForm((f) => ({ ...f, policeStatus: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Police Verification Date</label><Input type="date" value={form.policeDate} onChange={(e) => setForm((f) => ({ ...f, policeDate: e.target.value }))} /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Medical Fitness Status</label>
              <select value={form.medicalStatus} onChange={(e) => setForm((f) => ({ ...f, medicalStatus: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Medical Fitness Expiry</label><Input type="date" value={form.medicalExpiry} onChange={(e) => setForm((f) => ({ ...f, medicalExpiry: e.target.value }))} /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Background Verification</label>
              <select value={form.bgStatus} onChange={(e) => setForm((f) => ({ ...f, bgStatus: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ gridColumn: "1 / -1" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Verification Remarks</label><Textarea rows={2} value={form.verificationRemarks} onChange={(e) => setForm((f) => ({ ...f, verificationRemarks: e.target.value }))} /></div>
          </div>
        </div>

        {/* Section D — Vehicle Assignment */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section D — Vehicle Assignment (Optional)</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Branch</label><Input value={form.branch} onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Vehicle</label><SearchableSelect options={vehicleOptions} value={form.vehicleNo} onChange={(v) => setForm((f) => ({ ...f, vehicleNo: v }))} placeholder="Unassigned" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Driver</label><Input value={form.driverName} readOnly placeholder="Auto-filled from vehicle" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Route</label><SearchableSelect options={routeOptions} value={form.routeName} onChange={(value) => setForm((f) => ({ ...f, routeName: value || "" }))} placeholder="Select route" /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Duty Type</label>
              <select value={form.dutyType} onChange={(e) => setForm((f) => ({ ...f, dutyType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {DUTY_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assignment Start Date</label><Input type="date" value={form.assignmentStartDate} onChange={(e) => setForm((f) => ({ ...f, assignmentStartDate: e.target.value }))} /></div>
          </div>
        </div>

        {/* Section E — Documents */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section E — Documents (Temporary Browser Preview Only)</h3>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "10px 14px" }}>Document</th>
                  <th style={{ padding: "10px 12px" }}>File Name</th>
                  <th style={{ padding: "10px 12px" }}>Expiry Date</th>
                  <th style={{ padding: "10px 12px" }}>Verification</th>
                  <th style={{ padding: "10px 14px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {form.documents.map((d) => (
                  <tr key={d.key} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 14px", fontWeight: 600 }}>{d.label}</td>
                    <td style={{ padding: "10px 12px", color: d.fileName ? "#1D4ED8" : "#94A3B8" }}>{d.fileName || "Not uploaded"}</td>
                    <td style={{ padding: "10px 12px", width: 165 }}>
                      {d.hasExpiry ? <Input type="date" value={d.expiryDate || ""} onChange={(e) => setForm((f) => ({ ...f, documents: f.documents.map((x) => (x.key === d.key ? { ...x, expiryDate: e.target.value } : x)) }))} style={{ height: 34 }} /> : "—"}
                    </td>
                    <td style={{ padding: "10px 12px", width: 150 }}>
                      <select value={d.verificationStatus} onChange={(e) => setForm((f) => ({ ...f, documents: f.documents.map((x) => (x.key === d.key ? { ...x, verificationStatus: e.target.value } : x)) }))} style={{ width: "100%", height: 34, borderRadius: 6, border: "1px solid var(--border)", padding: "0 8px", fontSize: 12 }}>
                        {VERIFICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 6 }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, border: "1px solid var(--border)", background: "#fff", cursor: "pointer", fontSize: 11.5, fontWeight: 600 }}>
                          <Upload size={12} /> Upload
                          <input type="file" hidden onChange={(e) => handleDocUpload(d.key, e.target.files?.[0])} />
                        </label>
                        {d.fileName && (
                          <>
                            <Button type="button" variant="secondary" onClick={() => setPreviewDoc(d)} style={{ padding: "5px 8px", fontSize: 11.5 }}><Eye size={12} /></Button>
                            <Button type="button" variant="secondary" onClick={() => setForm((f) => ({ ...f, documents: f.documents.map((x) => (x.key === d.key ? { ...x, fileName: "", previewUrl: "" } : x)) }))} style={{ padding: "5px 8px", fontSize: 11.5, color: "#DC2626" }}><Trash2 size={12} /></Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sticky Bottom Bar */}
        <div style={{ position: "sticky", bottom: 0, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "flex-end", gap: 8, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
          <Button type="button" variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <Button type="button" variant="secondary" onClick={() => setForm(makeEmptyForm(branchName))}>Reset</Button>
          <Button type="submit">Save Attendant</Button>
        </div>

        {previewDoc && (
          <div style={{ position: "fixed", inset: 0, zIndex: 130, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
            <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 500, overflow: "hidden" }}>
              <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{previewDoc.label} — {previewDoc.fileName}</strong>
                <button type="button" onClick={() => setPreviewDoc(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
              </div>
              <div style={{ padding: 28, textAlign: "center", background: "#F8FAFC" }}>
                <FileText size={36} color="#1D4ED8" style={{ margin: "0 auto 10px" }} />
                <p style={{ fontSize: 13, color: "#475569" }}>Temporary browser preview for <strong>{previewDoc.fileName}</strong>. Server upload is pending backend integration.</p>
              </div>
            </div>
          </div>
        )}
      </form>
    );
  }

  // --- Dedicated View Attendant Details Page ---
  if (mode === "view" && viewingAttendant) {
    const a = viewingAttendant;
    const sStyle = badgeStyle(a.status);
    const vSt = overallVerification(a);
    const vStyle = badgeStyle(vSt);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 58, height: 58, borderRadius: "50%", background: a.avatarBg || "#DBEAFE", color: a.avatarColor || "#1D4ED8", fontWeight: 800, fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center" }}>{a.initials}</div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>{a.name}</h1>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4, fontSize: 12, alignItems: "center" }}>
                <span style={{ color: "var(--text-muted)" }}>{a.empCode} · {a.mobile}</span>
                <span style={{ padding: "2px 8px", borderRadius: 999, fontWeight: 600, background: sStyle.bg, color: sStyle.color, border: `1px solid ${sStyle.border}` }}>{a.status}</span>
                <span style={{ padding: "2px 8px", borderRadius: 999, fontWeight: 600, background: vStyle.bg, color: vStyle.color, border: `1px solid ${vStyle.border}` }}>Verification: {vSt}</span>
                <span style={{ color: "#1D4ED8", fontWeight: 600 }}>{a.vehicleNo || "Unassigned"}</span>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back</Button>
            <Button onClick={() => openEditForm(a)}><Pencil size={14} /> Edit Attendant</Button>
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, borderBottom: "1px solid var(--border)" }}>
          {DETAIL_TABS.map((t) => {
            const active = detailTab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => setDetailTab(t.id)} style={{ background: active ? "#EFF6FF" : "transparent", color: active ? "#1D4ED8" : "#475569", border: "none", borderBottom: active ? "2px solid #1D4ED8" : "2px solid transparent", padding: "9px 14px", fontSize: 13, fontWeight: active ? 700 : 500, cursor: "pointer", borderRadius: "8px 8px 0 0" }}>
                {t.label}
              </button>
            );
          })}
        </div>

        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          {detailTab === "overview" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12, fontSize: 13 }}>
              {[
                ["Employee ID", a.empCode],
                ["Full Name", a.name],
                ["Mobile Number", a.mobile],
                ["Email Address", a.email || "—"],
                ["Department", a.department || "—"],
                ["Designation", a.designation || "—"],
                ["Experience", a.experienceYears ? `${a.experienceYears} years` : "—"],
                ["Languages Known", a.languages || "—"],
                ["First Aid Training", a.firstAidTraining],
                ["Child Safety Training", a.childSafetyTraining],
                ["Emergency Contact", a.emergencyContact || "—"],
              ].map(([k, val]) => (
                <div key={k} style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{k}</div>
                  <div style={{ fontWeight: 600, marginTop: 3 }}>{val}</div>
                </div>
              ))}
            </div>
          )}
          {detailTab === "vehicle" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
              <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 14 }}>
                <div><strong>Assigned Vehicle:</strong> {a.vehicleNo || "Unassigned"}</div>
                <div><strong>Assigned Driver:</strong> {a.driverName || "Unassigned"}</div>
                <div><strong>Assigned Route:</strong> {a.routeName || "Unassigned"}</div>
                <div><strong>Duty Type:</strong> {a.dutyType}</div>
              </div>
              <div><Button variant="secondary" onClick={() => openAssignModal(a)}><Bus size={14} /> Assign / Change Vehicle</Button></div>
            </div>
          )}
          {detailTab === "documents" && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "9px 12px" }}>Document</th>
                    <th style={{ padding: "9px 12px" }}>File</th>
                    <th style={{ padding: "9px 12px" }}>Expiry</th>
                    <th style={{ padding: "9px 12px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(a.documents || []).map((doc) => (
                    <tr key={doc.key} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "9px 12px", fontWeight: 600 }}>{doc.label}</td>
                      <td style={{ padding: "9px 12px", color: doc.fileName ? "#1D4ED8" : "#94A3B8" }}>{doc.fileName || "Missing"}</td>
                      <td style={{ padding: "9px 12px" }}>{doc.expiryDate || "—"}</td>
                      <td style={{ padding: "9px 12px" }}>{doc.verificationStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {detailTab === "history" && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "9px 12px" }}>Vehicle Number</th>
                    <th style={{ padding: "9px 12px" }}>Driver Name</th>
                    <th style={{ padding: "9px 12px" }}>Route</th>
                    <th style={{ padding: "9px 12px" }}>Duty Type</th>
                    <th style={{ padding: "9px 12px" }}>Assignment Date</th>
                    <th style={{ padding: "9px 12px" }}>End Date</th>
                    <th style={{ padding: "9px 12px" }}>Assigned By</th>
                    <th style={{ padding: "9px 12px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {!a.assignmentHistory?.length ? (
                    <tr><td colSpan={8} style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>No assignment history available yet.</td></tr>
                  ) : (
                    a.assignmentHistory.map((h, i) => (
                      <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "9px 12px", fontWeight: 600 }}>{h.vehicleNo}</td>
                        <td style={{ padding: "9px 12px" }}>{h.driverName}</td>
                        <td style={{ padding: "9px 12px" }}>{h.route}</td>
                        <td style={{ padding: "9px 12px" }}>{h.dutyType}</td>
                        <td style={{ padding: "9px 12px" }}>{h.startDate}</td>
                        <td style={{ padding: "9px 12px" }}>{h.endDate}</td>
                        <td style={{ padding: "9px 12px" }}>{h.assignedBy}</td>
                        <td style={{ padding: "9px 12px" }}>{h.status}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- List View ---
  return (
    <div className="atm-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .atm-page .atm-kpi { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .atm-page .atm-filters { display: grid; grid-template-columns: 1.4fr repeat(4, 1fr) auto; gap: 10px; align-items: end; }
        .atm-page .atm-filters input, .atm-page .atm-filters select { height: 38px; box-sizing: border-box; }
        .atm-page .atm-card { cursor: pointer; transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease; }
        .atm-page .atm-card:hover { transform: translateY(-2px); border-color: #93C5FD; box-shadow: 0 8px 18px rgba(29,78,216,0.10); }
        @media (max-width: 1120px) { .atm-page .atm-filters { grid-template-columns: 1fr 1fr 1fr; } }
        @media (max-width: 960px) { .atm-page .atm-kpi { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 520px) {
          .atm-page .atm-kpi { grid-template-columns: 1fr; }
          .atm-page .atm-filters { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Attendant Management</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-muted)" }}>Manage transport attendants, vehicle assignments and verification details.</p>
        </div>
        <Button onClick={openAddForm}><Plus size={15} /> Add Attendant</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="atm-kpi">
        {[
          { label: "Total Attendants", value: kpis.total, icon: Users, bg: "#EFF6FF", color: "#1D4ED8", onClick: () => { setAssignFilter("ALL"); setStatusFilter("ALL"); setPage(1); } },
          { label: "Assigned Attendants", value: kpis.assigned, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", onClick: () => { setAssignFilter("Assigned"); setStatusFilter("ALL"); setPage(1); } },
          { label: "Unassigned Attendants", value: kpis.unassigned, icon: UserCheck, bg: "#FFF7ED", color: "#C2410C", onClick: () => { setAssignFilter("Unassigned"); setStatusFilter("ALL"); setPage(1); } },
          { label: "On Leave", value: kpis.onLeave, icon: Clock, bg: "#F3E8FF", color: "#7E22CE", onClick: () => { setStatusFilter("On Leave"); setAssignFilter("ALL"); setPage(1); } },
        ].map(({ label, value, icon: Icon, bg, color, onClick }) => (
          <div key={label} className="atm-card" onClick={onClick} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div>
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "var(--heading)", marginTop: 4 }}>{value}</div>
            </div>
            <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon size={20} /></div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14 }}>
        <div className="atm-filters">
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Attendant</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Name, employee ID or mobile..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Assignment</label>
            <SearchableSelect options={[{ value: "ALL", label: "All Attendants" }, { value: "Assigned", label: "Assigned" }, { value: "Unassigned", label: "Unassigned" }]} value={assignFilter} onChange={(v) => { setAssignFilter(v || "ALL"); setPage(1); }} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Route</label>
            <Input value={routeFilter} onChange={(e) => { setRouteFilter(e.target.value); setPage(1); }} placeholder="Filter by route..." />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Verification</label>
            <SearchableSelect options={[{ value: "ALL", label: "All" }, { value: "Verified", label: "Verified" }, { value: "Pending", label: "Pending" }, { value: "Rejected", label: "Rejected" }]} value={verifFilter} onChange={(v) => { setVerifFilter(v || "ALL"); setPage(1); }} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Status</label>
            <SearchableSelect options={[{ value: "ALL", label: "All Statuses" }, ...ATTENDANT_STATUSES.map((s) => ({ value: s, label: s }))]} value={statusFilter} onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }} />
          </div>
          <Button variant="secondary" onClick={resetFilters} style={{ height: 38, whiteSpace: "nowrap" }}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Table */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 14.5, color: "var(--heading)" }}>Attendant Directory</strong>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Matching records: {filteredAttendants.length}</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                <th style={{ padding: "11px 14px" }}>Attendant</th>
                <th style={{ padding: "11px 10px" }}>Employee ID</th>
                <th style={{ padding: "11px 10px" }}>Mobile</th>
                <th style={{ padding: "11px 10px" }}>Vehicle</th>
                <th style={{ padding: "11px 10px" }}>Driver</th>
                <th style={{ padding: "11px 10px" }}>Route</th>
                <th style={{ padding: "11px 10px" }}>Verification</th>
                <th style={{ padding: "11px 10px" }}>Status</th>
                <th style={{ padding: "11px 14px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: "52px 24px", textAlign: "center" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 48, height: 48, borderRadius: 12, background: "#EFF6FF", color: "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Users size={22} />
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 15, color: "var(--heading)" }}>No attendants added yet</div>
                      <div style={{ fontSize: 13, color: "var(--text-muted)", maxWidth: 400 }}>
                        Click <strong>+ Add Attendant</strong> to link an employee from the HRMS Staff Directory and record verification and vehicle assignment details.
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedRows.map((a) => {
                  const vSt = overallVerification(a);
                  const vBadge = badgeStyle(vSt);
                  const sBadge = badgeStyle(a.status);
                  return (
                    <tr key={a.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                          <div style={{ width: 32, height: 32, borderRadius: "50%", background: a.avatarBg || "#DBEAFE", color: a.avatarColor || "#1D4ED8", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{a.initials}</div>
                          <span style={{ fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>{a.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{a.empCode}</td>
                      <td style={{ padding: "10px 10px", whiteSpace: "nowrap" }}>{a.mobile}</td>
                      <td style={{ padding: "10px 10px", color: "#475569" }}>{a.vehicleNo || "Unassigned"}</td>
                      <td style={{ padding: "10px 10px", color: "#475569" }}>{a.driverName || "Unassigned"}</td>
                      <td style={{ padding: "10px 10px", color: "#475569" }}>{a.routeName || "Unassigned"}</td>
                      <td style={{ padding: "10px 10px" }}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: vBadge.bg, color: vBadge.color, border: `1px solid ${vBadge.border}` }}>{vSt}</span></td>
                      <td style={{ padding: "10px 10px" }}><span style={{ padding: "2px 8px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: sBadge.bg, color: sBadge.color, border: `1px solid ${sBadge.border}` }}>{a.status}</span></td>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                          <button type="button" title="View" onClick={() => openViewPage(a)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={14} /></button>
                          <button type="button" title="Edit" onClick={() => openEditForm(a)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Pencil size={14} /></button>
                          <button
                            type="button"
                            title="More actions"
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuState({ attendant: a, x: Math.min(window.innerWidth - 210, rect.right - 190), y: rect.bottom + 4 });
                            }}
                            style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}
                          >
                            <MoreVertical size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: "10px 16px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, borderTop: "1px solid var(--border)", fontSize: 12.5, color: "var(--text-muted)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span>Rows per page:</span>
            <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} style={{ height: 30, borderRadius: 6, border: "1px solid var(--border)", padding: "0 6px" }}>
              {[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span>Page {safePage} of {totalPages}</span>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <Button variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Previous</Button>
            <Button variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ padding: "4px 10px", fontSize: 12 }}>Next</Button>
          </div>
        </div>
      </div>

      {/* Portal 3-dot Menu */}
      {menuState && createPortal(
        <div onMouseDown={() => setMenuState(null)} style={{ position: "fixed", inset: 0, zIndex: 120 }}>
          <div onMouseDown={(e) => e.stopPropagation()} style={{ position: "fixed", left: menuState.x, top: menuState.y, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 12px 30px rgba(15,23,42,0.18)", padding: 6, minWidth: 196, display: "flex", flexDirection: "column", gap: 2 }}>
            {[
              { label: menuState.attendant.vehicleNo ? "Change Vehicle" : "Assign Vehicle", onClick: () => openAssignModal(menuState.attendant) },
              ...(menuState.attendant.vehicleNo ? [{ label: "Remove Assignment", onClick: () => removeAssignment(menuState.attendant) }] : []),
              { label: "Manage Documents", onClick: () => openViewPage(menuState.attendant, "documents") },
              { label: "View Assignment History", onClick: () => openViewPage(menuState.attendant, "history") },
              { label: menuState.attendant.status === "Active" ? "Deactivate" : "Activate", onClick: () => toggleActive(menuState.attendant) },
            ].map((item) => (
              <button key={item.label} type="button" onClick={item.onClick} style={{ textAlign: "left", background: "none", border: "none", padding: "7px 10px", borderRadius: 6, fontSize: 12.5, color: "#0F172A", cursor: "pointer" }}>
                {item.label}
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}

      {/* Assign Vehicle Modal */}
      {assignModalAttendant && (
        <div style={{ position: "fixed", inset: 0, zIndex: 130, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 480, overflow: "hidden", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Assign Vehicle</h3>
              <button type="button" onClick={() => setAssignModalAttendant(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
            </div>
            <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12, fontSize: 13 }}>
              <div style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 10 }}>
                <div><strong>Attendant:</strong> {assignModalAttendant.name}</div>
                <div><strong>Current Vehicle:</strong> {assignModalAttendant.vehicleNo || "Unassigned"}</div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Registration Number</label>
                <SearchableSelect options={[{ value: "", label: "Unassigned" }, ...vehicles.filter((vehicle) => vehicle.status === "Active" && (!vehicle.attendantId || vehicle.attendantId === assignModalAttendant.id)).map((vehicle) => ({ value: vehicle.regNo, label: `${vehicle.regNo} · ${vehicle.vehicleType}` }))]} value={assignForm.vehicleNo} onChange={(value) => { const vehicle = vehicles.find((item) => item.regNo === value); setAssignForm((f) => ({ ...f, vehicleNo: value || "", driverName: drivers.find((driver) => driver.id === vehicle?.driverId)?.name || "" })); }} placeholder="Select active vehicle" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Driver</label><Input value={assignForm.driverName} onChange={(e) => setAssignForm((f) => ({ ...f, driverName: e.target.value }))} /></div>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Route</label><SearchableSelect options={routeOptions} value={assignForm.routeName} onChange={(value) => setAssignForm((f) => ({ ...f, routeName: value || "" }))} placeholder="Select route" /></div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Duty Type</label>
                  <select value={assignForm.dutyType} onChange={(e) => setAssignForm((f) => ({ ...f, dutyType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                    {DUTY_TYPES.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Effective Date</label><Input type="date" value={assignForm.effectiveDate} onChange={(e) => setAssignForm((f) => ({ ...f, effectiveDate: e.target.value }))} /></div>
              </div>
              {overlappingDuty.length > 0 && (
                <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: 10, fontSize: 12, color: "#92400E" }}>
                  <strong>Warning:</strong> Overlapping duty assignment detected with {overlappingDuty.map((x) => `${x.name} (${x.dutyType})`).join(", ")}.
                </div>
              )}
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Remarks</label><Textarea rows={2} value={assignForm.remarks} onChange={(e) => setAssignForm((f) => ({ ...f, remarks: e.target.value }))} /></div>
            </div>
            <div style={{ padding: "12px 18px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setAssignModalAttendant(null)}>Cancel</Button>
              <Button onClick={confirmAssignVehicle}>Confirm Assignment</Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmState && (
        <div style={{ position: "fixed", inset: 0, zIndex: 130, background: "rgba(15,23,42,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 420, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.22)" }}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700 }}>{confirmState.title}</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-muted)" }}>{confirmState.message}</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setConfirmState(null)}>Cancel</Button>
              <Button onClick={confirmState.onConfirm}>Confirm</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}
