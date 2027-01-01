import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Bus,
  CheckCircle2,
  Eye,
  FileText,
  MoreVertical,
  PauseCircle,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Wrench,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  SideDrawer,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";

const VEHICLE_TYPES = ["Bus", "Mini Bus", "Van", "Car", "Other"];
const VEHICLE_STATUSES = ["Active", "Under Maintenance", "Inactive"];
const DOC_STATUSES = ["Valid", "Expiring Soon", "Expired", "Missing"];
const FUEL_TYPES = ["Petrol", "Diesel", "CNG", "Electric", "Hybrid", "Other"];
const OWNERSHIP_TYPES = ["School Owned", "Rented", "Contracted"];

const DOC_TYPES = [
  { key: "rc", label: "Registration Certificate (RC)", hasExpiry: true },
  { key: "insurance", label: "Insurance Certificate", hasExpiry: true },
  { key: "fitness", label: "Fitness Certificate", hasExpiry: true },
  { key: "puc", label: "PUC Certificate", hasExpiry: true },
  { key: "permit", label: "Vehicle Permit", hasExpiry: true },
  { key: "roadTax", label: "Road Tax Receipt", hasExpiry: true },
  { key: "other", label: "Other Documents", hasExpiry: false },
];

const DETAIL_TABS = [
  { id: "overview", label: "Overview" },
  { id: "registration", label: "Registration & Insurance" },
  { id: "staff", label: "Driver & Attendant" },
  { id: "route", label: "Route & Students" },
  { id: "documents", label: "Documents" },
  { id: "maintenance", label: "Maintenance History" },
];

function statusStyle(status) {
  if (status === "Active" || status === "Valid") return { bg: "#DCFCE7", color: "#15803D", border: "#BBF7D0" };
  if (status === "Under Maintenance" || status === "Expiring Soon") return { bg: "#FFEDD5", color: "#C2410C", border: "#FED7AA" };
  if (status === "Expired") return { bg: "#FEE2E2", color: "#B91C1C", border: "#FECACA" };
  return { bg: "#F1F5F9", color: "#475569", border: "#CBD5E1" };
}

function computeDocStatus(docs = []) {
  const required = docs.filter((d) => d.key !== "other");
  const uploaded = required.filter((d) => Boolean(d.fileName));
  if (uploaded.length === 0) return "Missing";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let hasExpired = false;
  let hasExpiring = false;
  for (const d of uploaded) {
    if (!d.expiryDate) continue;
    const exp = new Date(`${d.expiryDate}T00:00:00`);
    const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) hasExpired = true;
    else if (diffDays <= 30) hasExpiring = true;
  }
  if (hasExpired) return "Expired";
  if (hasExpiring) return "Expiring Soon";
  if (uploaded.length < required.length) return "Missing";
  return "Valid";
}

function emptyDocs() {
  return DOC_TYPES.map((t) => ({ ...t, fileName: "", previewUrl: "", expiryDate: "" }));
}

function makeEmptyForm(branchName = "Main Campus") {
  return {
    photoUrl: "",
    photoName: "",
    regNo: "",
    vehicleType: "Bus",
    manufacturer: "",
    model: "",
    year: "",
    colour: "",
    seatingCapacity: "",
    fuelType: "Diesel",
    ownershipType: "School Owned",
    status: "Active",
    regDate: "",
    regValidUntil: "",
    rto: "",
    chassisNo: "",
    engineNo: "",
    permitNo: "",
    permitExpiry: "",
    insuranceCompany: "",
    insurancePolicyNo: "",
    insuranceStart: "",
    insuranceExpiry: "",
    fitnessNo: "",
    fitnessExpiry: "",
    pucNo: "",
    pucExpiry: "",
    roadTaxValidUntil: "",
    branch: branchName,
    driverId: "",
    attendantId: "",
    routeId: "",
    gpsInstalled: "No",
    gpsDeviceId: "",
    gpsProvider: "",
    gpsSimNo: "",
    gpsInstallDate: "",
    documents: emptyDocs(),
    purchaseDate: "",
    purchaseCost: "",
    odometer: "",
    emergencyContact: "",
    remarks: "",
  };
}

export default function VehicleManagementPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
  vehicles: sharedVehicles,
  onVehiclesChange,
  drivers = [],
  attendants = [],
  routes = [],
}) {
  void academicYears; void user; void permissions;

  const branchName = activeBranch?.name || "Main Campus";

  // Uses the school, branch, and year-scoped shared browser demo store.
  const [localVehicles, setLocalVehicles] = useState([]);
  const vehicles = sharedVehicles ?? localVehicles;
  const setVehicles = onVehiclesChange ?? setLocalVehicles;
  const [mode, setMode] = useState("list"); // list | form | view
  const [editingId, setEditingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [detailTab, setDetailTab] = useState("overview");

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [docFilter, setDocFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form state
  const [form, setForm] = useState(() => makeEmptyForm(branchName));
  const [formError, setFormError] = useState("");

  // Popovers / Modals / Drawers
  const [menuState, setMenuState] = useState(null); // { id, x, y }
  const [docDrawerVehicle, setDocDrawerVehicle] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [confirmState, setConfirmState] = useState(null); // { title, message, onConfirm }
  const [toast, setToast] = useState(null);

  // Prepared empty dropdown options for future Driver/Attendant/Route Management integration
  const driverOptions = useMemo(() => [
    { value: "", label: "Unassigned" },
    ...drivers.filter((driver) => driver.status === "Active" && (!driver.vehicleId || driver.vehicleId === editingId)).map((driver) => ({ value: driver.id, label: `${driver.name || driver.fullName || "Staff member"}${driver.staffId ? ` · ${driver.staffId}` : ""}` })),
  ], [drivers, editingId]);
  const attendantOptions = useMemo(() => [
    { value: "", label: "Unassigned" },
    ...attendants.filter((attendant) => attendant.status === "Active" && (!attendant.vehicleId || attendant.vehicleId === editingId)).map((attendant) => ({ value: attendant.id, label: `${attendant.name || attendant.fullName || "Staff member"}${attendant.staffId ? ` · ${attendant.staffId}` : ""}` })),
  ], [attendants, editingId]);
  const routeOptions = useMemo(() => [{ value: "", label: "Unassigned" }, ...routes.filter((route) => route.status === "Active" && (!route.vehicleId || route.vehicleId === editingId)).map((route) => ({ value: route.id, label: `${route.routeCode} · ${route.routeName}` }))], [routes, editingId]);

  const kpis = useMemo(() => ({
    total: vehicles.length,
    active: vehicles.filter((v) => v.status === "Active").length,
    maintenance: vehicles.filter((v) => v.status === "Under Maintenance").length,
    inactive: vehicles.filter((v) => v.status === "Inactive").length,
  }), [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (typeFilter !== "ALL" && v.vehicleType !== typeFilter) return false;
      if (statusFilter !== "ALL" && v.status !== statusFilter) return false;
      if (docFilter !== "ALL" && computeDocStatus(v.documents) !== docFilter) return false;
      if (q && !v.regNo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [vehicles, typeFilter, statusFilter, docFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredVehicles.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredVehicles, safePage, pageSize]
  );

  const viewingVehicle = useMemo(
    () => vehicles.find((v) => v.id === viewingId) || null,
    [vehicles, viewingId]
  );

  const openAddForm = () => {
    setEditingId(null);
    setForm(makeEmptyForm(branchName));
    setFormError("");
    setMode("form");
  };

  const openEditForm = (v) => {
    setEditingId(v.id);
    setForm({
      ...makeEmptyForm(branchName),
      ...v,
      documents: v.documents?.length ? v.documents : emptyDocs(),
    });
    setFormError("");
    setMode("form");
    setMenuState(null);
  };

  const openViewPage = (v, initialTab = "overview") => {
    setViewingId(v.id);
    setDetailTab(initialTab);
    setMode("view");
    setMenuState(null);
  };

  const handlePhotoUpload = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setForm((f) => ({ ...f, photoUrl: url, photoName: file.name }));
  };

  const handleDocUpload = (docKey, file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setForm((f) => ({
      ...f,
      documents: f.documents.map((d) =>
        d.key === docKey ? { ...d, fileName: file.name, previewUrl: url } : d
      ),
    }));
  };

  const handleSaveVehicle = (e) => {
    e.preventDefault();
    if (!form.regNo.trim()) {
      setFormError("Vehicle Registration Number is required.");
      return;
    }
    if (!form.vehicleType) {
      setFormError("Vehicle Type is required.");
      return;
    }
    if (!form.seatingCapacity || Number(form.seatingCapacity) <= 0) {
      setFormError("Please enter a valid Seating Capacity.");
      return;
    }
    setFormError("");
    const regClean = form.regNo.trim().toUpperCase();
    if (editingId) {
      setVehicles((prev) => prev.map((v) => (v.id === editingId ? { ...v, ...form, regNo: regClean } : v)));
      setToast({ type: "success", message: `Vehicle ${regClean} updated in the shared demo store.` });
    } else {
      const next = { id: `veh-${Date.now()}`, ...form, regNo: regClean, schoolId: activeSchool?.id || "school-default", branchId: activeBranch?.id || "branch-default", academicYearId: activeYear?.id || "year-default" };
      setVehicles((prev) => [next, ...prev]);
      setToast({ type: "success", message: `Vehicle ${regClean} added to the shared demo store.` });
    }
    setMode("list");
  };

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
    setDocFilter("ALL");
    setPage(1);
  };

  const updateVehicleStatus = (v, nextStatus) => {
    if (nextStatus !== "Active" && routes.some((route) => route.vehicleId === v.id && route.status === "Active")) {
      setToast({ type: "error", message: "Deactivate or reassign the active route before changing this vehicle status." });
      setMenuState(null);
      return;
    }
    setConfirmState({
      title: `Update status to ${nextStatus}?`,
      message: `Change ${v.regNo} status from "${v.status}" to "${nextStatus}" in the browser demo?`,
      onConfirm: () => {
        setVehicles((prev) => prev.map((x) => (x.id === v.id ? { ...x, status: nextStatus } : x)));
        setToast({ type: "success", message: `${v.regNo} marked as ${nextStatus}.` });
        setConfirmState(null);
      },
    });
    setMenuState(null);
  };

  // --- Dedicated Add / Edit Vehicle Form ---
  if (mode === "form") {
    return (
      <form onSubmit={handleSaveVehicle} style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "var(--heading)" }}>
              {editingId ? "Edit Vehicle" : "Add Vehicle"}
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
              Demo data is saved in this browser only. No server or live fleet integration is connected.
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={() => setMode("list")}>
            <ArrowLeft size={14} /> Back to Vehicle Management
          </Button>
        </div>

        {formError && (
          <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 13, fontWeight: 500 }}>
            {formError}
          </div>
        )}

        {/* Section A — Basic Vehicle Information */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section A — Basic Vehicle Information</h3>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center", marginBottom: 16, paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
            <div style={{ width: 96, height: 68, borderRadius: 10, border: "1px dashed #CBD5E1", background: "#F8FAFC", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              {form.photoUrl ? (
                <img src={form.photoUrl} alt="Vehicle preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <Bus size={26} color="#94A3B8" />
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Vehicle Photograph</span>
              <div style={{ display: "flex", gap: 8 }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 8, border: "1px solid var(--border)", background: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
                  <Upload size={13} /> Upload Photo
                  <input type="file" accept="image/*" hidden onChange={(e) => handlePhotoUpload(e.target.files?.[0])} />
                </label>
                {form.photoUrl && (
                  <Button type="button" variant="secondary" onClick={() => setForm((f) => ({ ...f, photoUrl: "", photoName: "" }))} style={{ padding: "5px 10px", fontSize: 12, color: "#DC2626" }}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Registration Number *</label><Input value={form.regNo} onChange={(e) => setForm((f) => ({ ...f, regNo: e.target.value }))} placeholder="e.g. MH-12-AB-1234" /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Type *</label>
              <select value={form.vehicleType} onChange={(e) => setForm((f) => ({ ...f, vehicleType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Manufacturer</label><Input value={form.manufacturer} onChange={(e) => setForm((f) => ({ ...f, manufacturer: e.target.value }))} placeholder="e.g. Tata / Ashok Leyland" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Model</label><Input value={form.model} onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Manufacturing Year</label><Input type="number" value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))} placeholder="e.g. 2024" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Colour</label><Input value={form.colour} onChange={(e) => setForm((f) => ({ ...f, colour: e.target.value }))} placeholder="e.g. Yellow" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Seating Capacity *</label><Input type="number" min="1" value={form.seatingCapacity} onChange={(e) => setForm((f) => ({ ...f, seatingCapacity: e.target.value }))} placeholder="e.g. 40" /></div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Fuel Type</label>
              <select value={form.fuelType} onChange={(e) => setForm((f) => ({ ...f, fuelType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {FUEL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Ownership Type</label>
              <select value={form.ownershipType} onChange={(e) => setForm((f) => ({ ...f, ownershipType: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {OWNERSHIP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Status</label>
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} style={{ width: "100%", height: 38, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px" }}>
                {VEHICLE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Section B — Registration Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section B — Registration Details</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Registration Date</label><Input type="date" value={form.regDate} onChange={(e) => setForm((f) => ({ ...f, regDate: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Registration Valid Until</label><Input type="date" value={form.regValidUntil} onChange={(e) => setForm((f) => ({ ...f, regValidUntil: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Registration Authority (RTO)</label><Input value={form.rto} onChange={(e) => setForm((f) => ({ ...f, rto: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Chassis Number</label><Input value={form.chassisNo} onChange={(e) => setForm((f) => ({ ...f, chassisNo: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Engine Number</label><Input value={form.engineNo} onChange={(e) => setForm((f) => ({ ...f, engineNo: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Permit Number</label><Input value={form.permitNo} onChange={(e) => setForm((f) => ({ ...f, permitNo: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Permit Expiry Date</label><Input type="date" value={form.permitExpiry} onChange={(e) => setForm((f) => ({ ...f, permitExpiry: e.target.value }))} /></div>
          </div>
        </div>

        {/* Section C — Insurance & Compliance */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section C — Insurance &amp; Compliance</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Insurance Company</label><Input value={form.insuranceCompany} onChange={(e) => setForm((f) => ({ ...f, insuranceCompany: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Insurance Policy Number</label><Input value={form.insurancePolicyNo} onChange={(e) => setForm((f) => ({ ...f, insurancePolicyNo: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Insurance Start Date</label><Input type="date" value={form.insuranceStart} onChange={(e) => setForm((f) => ({ ...f, insuranceStart: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Insurance Expiry Date</label><Input type="date" value={form.insuranceExpiry} onChange={(e) => setForm((f) => ({ ...f, insuranceExpiry: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Fitness Certificate No.</label><Input value={form.fitnessNo} onChange={(e) => setForm((f) => ({ ...f, fitnessNo: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Fitness Expiry Date</label><Input type="date" value={form.fitnessExpiry} onChange={(e) => setForm((f) => ({ ...f, fitnessExpiry: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>PUC Certificate No.</label><Input value={form.pucNo} onChange={(e) => setForm((f) => ({ ...f, pucNo: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>PUC Expiry Date</label><Input type="date" value={form.pucExpiry} onChange={(e) => setForm((f) => ({ ...f, pucExpiry: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Road Tax Valid Until</label><Input type="date" value={form.roadTaxValidUntil} onChange={(e) => setForm((f) => ({ ...f, roadTaxValidUntil: e.target.value }))} /></div>
          </div>
        </div>

        {/* Section D — Vehicle Assignment */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section D — Vehicle Assignment (Optional)</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Branch</label><Input value={form.branch} onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Driver</label><SearchableSelect options={driverOptions} value={form.driverId} onChange={(v) => setForm((f) => ({ ...f, driverId: v }))} placeholder="Unassigned" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Attendant</label><SearchableSelect options={attendantOptions} value={form.attendantId} onChange={(v) => setForm((f) => ({ ...f, attendantId: v }))} placeholder="Unassigned" /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Assigned Route</label><SearchableSelect options={routeOptions} value={form.routeId} onChange={(v) => setForm((f) => ({ ...f, routeId: v }))} placeholder="Unassigned" /></div>
          </div>
        </div>

        {/* Section E — GPS Details */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: form.gpsInstalled === "Yes" ? 14 : 0 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section E — GPS Details</h3>
            <select value={form.gpsInstalled} onChange={(e) => setForm((f) => ({ ...f, gpsInstalled: e.target.value }))} style={{ height: 36, borderRadius: 8, border: "1px solid var(--border)", padding: "0 10px", fontSize: 12.5 }}>
              <option value="No">GPS Installed: No</option>
              <option value="Yes">GPS Installed: Yes</option>
            </select>
          </div>
          {form.gpsInstalled === "Yes" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>GPS Device ID</label><Input value={form.gpsDeviceId} onChange={(e) => setForm((f) => ({ ...f, gpsDeviceId: e.target.value }))} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>GPS Provider</label><Input value={form.gpsProvider} onChange={(e) => setForm((f) => ({ ...f, gpsProvider: e.target.value }))} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>SIM Number</label><Input value={form.gpsSimNo} onChange={(e) => setForm((f) => ({ ...f, gpsSimNo: e.target.value }))} /></div>
              <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Installation Date</label><Input type="date" value={form.gpsInstallDate} onChange={(e) => setForm((f) => ({ ...f, gpsInstallDate: e.target.value }))} /></div>
            </div>
          )}
        </div>

        {/* Section F — Vehicle Documents */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
          <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section F — Vehicle Documents (Temporary Browser Preview Only)</h3>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "10px 14px" }}>Document</th>
                  <th style={{ padding: "10px 12px" }}>File Name</th>
                  <th style={{ padding: "10px 12px" }}>Expiry Date</th>
                  <th style={{ padding: "10px 14px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {form.documents.map((d) => (
                  <tr key={d.key} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "10px 14px", fontWeight: 600 }}>{d.label}</td>
                    <td style={{ padding: "10px 12px", color: d.fileName ? "#1D4ED8" : "#94A3B8" }}>{d.fileName || "Not uploaded"}</td>
                    <td style={{ padding: "10px 12px", width: 170 }}>
                      {d.hasExpiry ? (
                        <Input
                          type="date"
                          value={d.expiryDate || ""}
                          onChange={(e) => setForm((f) => ({ ...f, documents: f.documents.map((x) => (x.key === d.key ? { ...x, expiryDate: e.target.value } : x)) }))}
                          style={{ height: 34 }}
                        />
                      ) : "—"}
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

        {/* Section G — Additional Information */}
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
          <h3 style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 700, color: "#0F274A" }}>Section G — Additional Information</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 12 }}>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Purchase Date</label><Input type="date" value={form.purchaseDate} onChange={(e) => setForm((f) => ({ ...f, purchaseDate: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Purchase Cost (₹)</label><Input type="number" value={form.purchaseCost} onChange={(e) => setForm((f) => ({ ...f, purchaseCost: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Current Odometer (km)</label><Input type="number" value={form.odometer} onChange={(e) => setForm((f) => ({ ...f, odometer: e.target.value }))} /></div>
            <div><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Emergency Contact Number</label><Input value={form.emergencyContact} onChange={(e) => setForm((f) => ({ ...f, emergencyContact: e.target.value }))} /></div>
            <div style={{ gridColumn: "1 / -1" }}><label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Remarks</label><Textarea rows={2} value={form.remarks} onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))} /></div>
          </div>
        </div>

        {/* Sticky Bottom Action Bar */}
        <div style={{ position: "sticky", bottom: 0, background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "flex-end", gap: 8, boxShadow: "0 -4px 16px rgba(15,23,42,0.08)" }}>
          <Button type="button" variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
          <Button type="button" variant="secondary" onClick={() => setForm(makeEmptyForm(branchName))}>Reset</Button>
          <Button type="submit">Save Vehicle</Button>
        </div>

        {previewDoc && (
          <div style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
            <div style={{ background: "#fff", borderRadius: 12, width: "100%", maxWidth: 520, overflow: "hidden" }}>
              <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>{previewDoc.label} — {previewDoc.fileName}</strong>
                <button type="button" onClick={() => setPreviewDoc(null)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
              </div>
              <div style={{ padding: 24, textAlign: "center", background: "#F8FAFC" }}>
                <FileText size={36} color="#1D4ED8" style={{ margin: "0 auto 10px" }} />
                <p style={{ fontSize: 13, color: "#475569" }}>Temporary browser preview for <strong>{previewDoc.fileName}</strong>. Server upload is pending backend integration.</p>
              </div>
            </div>
          </div>
        )}
      </form>
    );
  }

  // --- Dedicated View Vehicle Details Page ---
  if (mode === "view" && viewingVehicle) {
    const v = viewingVehicle;
    const st = statusStyle(v.status);
    const docSt = computeDocStatus(v.documents);
    const dStyle = statusStyle(docSt);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 72, height: 52, borderRadius: 10, border: "1px solid var(--border)", background: "#F8FAFC", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {v.photoUrl ? <img src={v.photoUrl} alt={v.regNo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Bus size={24} color="#64748B" />}
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>{v.regNo}</h1>
              <div style={{ display: "flex", gap: 8, marginTop: 4, fontSize: 12 }}>
                <span style={{ padding: "2px 8px", borderRadius: 999, fontWeight: 600, background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>{v.status}</span>
                <span style={{ padding: "2px 8px", borderRadius: 999, fontWeight: 600, background: dStyle.bg, color: dStyle.color, border: `1px solid ${dStyle.border}` }}>Docs: {docSt}</span>
                <span style={{ color: "var(--text-muted)" }}>{v.vehicleType} · {v.seatingCapacity} seats</span>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={() => setMode("list")}><ArrowLeft size={14} /> Back</Button>
            <Button onClick={() => openEditForm(v)}><Pencil size={14} /> Edit Vehicle</Button>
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
                ["Registration Number", v.regNo],
                ["Vehicle Type", v.vehicleType],
                ["Manufacturer & Model", `${v.manufacturer || "—"} ${v.model || ""}`.trim()],
                ["Seating Capacity", v.seatingCapacity],
                ["Allocated Students", v.allocatedStudents ?? 0],
                ["Available Seats", v.morningAvailableSeats ?? Math.max(0, Number(v.seatingCapacity || 0) - Number(v.allocatedStudents || 0))],
                ["Assigned Driver", drivers.find((d) => d.id === v.driverId)?.name || v.driverId || "Unassigned"],
                ["Assigned Attendant", attendants.find((a) => a.id === v.attendantId)?.name || v.attendantId || "Unassigned"],
                ["Assigned Route", (() => { const r = routes.find((rt) => rt.id === v.routeId); return r ? `${r.routeCode} · ${r.routeName}` : (v.routeId || "Unassigned"); })()],
                ["Vehicle Status", v.status],
                ["GPS Availability", v.gpsInstalled === "Yes" ? `Installed (${v.gpsDeviceId || "ID pending"})` : "Not Installed"],
              ].map(([k, val]) => (
                <div key={k} style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{k}</div>
                  <div style={{ fontWeight: 600, marginTop: 3 }}>{val}</div>
                </div>
              ))}
            </div>
          )}
          {detailTab === "registration" && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12, fontSize: 13 }}>
              {[
                ["Registration Date", v.regDate || "—"],
                ["Valid Until", v.regValidUntil || "—"],
                ["RTO Authority", v.rto || "—"],
                ["Chassis Number", v.chassisNo || "—"],
                ["Engine Number", v.engineNo || "—"],
                ["Insurance Company", v.insuranceCompany || "—"],
                ["Policy Number", v.insurancePolicyNo || "—"],
                ["Insurance Expiry", v.insuranceExpiry || "—"],
                ["Fitness Expiry", v.fitnessExpiry || "—"],
                ["PUC Expiry", v.pucExpiry || "—"],
              ].map(([k, val]) => (
                <div key={k} style={{ background: "#F8FAFC", border: "1px solid var(--border)", borderRadius: 8, padding: 12 }}>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{k}</div>
                  <div style={{ fontWeight: 600, marginTop: 3 }}>{val}</div>
                </div>
              ))}
            </div>
          )}
          {detailTab === "staff" && <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No driver or attendant assigned yet. Ready for Driver Management &amp; Attendant Management integration.</div>}
          {detailTab === "route" && <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No route or students allocated yet. Ready for Route Management &amp; Student Allocation integration.</div>}
          {detailTab === "documents" && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left" }}>
                    <th style={{ padding: "9px 12px" }}>Document</th>
                    <th style={{ padding: "9px 12px" }}>File</th>
                    <th style={{ padding: "9px 12px" }}>Expiry Date</th>
                  </tr>
                </thead>
                <tbody>
                  {(v.documents || []).map((d) => (
                    <tr key={d.key} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "9px 12px", fontWeight: 600 }}>{d.label}</td>
                      <td style={{ padding: "9px 12px", color: d.fileName ? "#1D4ED8" : "#94A3B8" }}>{d.fileName || "Missing"}</td>
                      <td style={{ padding: "9px 12px" }}>{d.expiryDate || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {detailTab === "maintenance" && <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No maintenance records logged yet. Ready for Vehicle Maintenance integration.</div>}
        </div>
      </div>
    );
  }

  // --- List View ---
  return (
    <div className="vm-tr-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <style>{`
        .vm-tr-page .vm-tr-kpi { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
        .vm-tr-page .vm-tr-filters { display: grid; grid-template-columns: 1.5fr repeat(3, 1fr) auto; gap: 10px; align-items: end; }
        .vm-tr-page .vm-tr-filters input, .vm-tr-page .vm-tr-filters select { height: 38px; box-sizing: border-box; }
        .vm-tr-page .vm-tr-card { cursor: pointer; transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease; }
        .vm-tr-page .vm-tr-card:hover { transform: translateY(-2px); border-color: #93C5FD; box-shadow: 0 8px 18px rgba(29,78,216,0.10); }
        @media (max-width: 960px) {
          .vm-tr-page .vm-tr-kpi { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .vm-tr-page .vm-tr-filters { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 520px) {
          .vm-tr-page .vm-tr-kpi { grid-template-columns: 1fr; }
          .vm-tr-page .vm-tr-filters { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>Vehicle Management</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-muted)" }}>Manage school vehicles, assignments and document validity.</p>
        </div>
        <Button onClick={openAddForm}><Plus size={15} /> Add Vehicle</Button>
      </div>

      {/* 4 Summary Cards */}
      <div className="vm-tr-kpi">
        {[
          { label: "Total Vehicles", value: kpis.total, icon: Bus, bg: "#EFF6FF", color: "#1D4ED8", status: "ALL" },
          { label: "Active Vehicles", value: kpis.active, icon: CheckCircle2, bg: "#ECFDF5", color: "#047857", status: "Active" },
          { label: "Under Maintenance", value: kpis.maintenance, icon: Wrench, bg: "#FFF7ED", color: "#C2410C", status: "Under Maintenance" },
          { label: "Inactive Vehicles", value: kpis.inactive, icon: PauseCircle, bg: "#F1F5F9", color: "#475569", status: "Inactive" },
        ].map(({ label, value, icon: Icon, bg, color, status }) => (
          <div
            key={label}
            className="vm-tr-card"
            onClick={() => { setStatusFilter(status); setPage(1); }}
            style={{
              background: "#fff",
              border: statusFilter === status && status !== "ALL" ? "1.5px solid #1D4ED8" : "1px solid var(--border)",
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

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14 }}>
        <div className="vm-tr-filters">
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Search Vehicle</label>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by vehicle number..." style={{ paddingLeft: 32 }} />
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Type</label>
            <SearchableSelect options={[{ value: "ALL", label: "All Types" }, ...VEHICLE_TYPES.map((t) => ({ value: t, label: t }))]} value={typeFilter} onChange={(v) => { setTypeFilter(v || "ALL"); setPage(1); }} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Vehicle Status</label>
            <SearchableSelect options={[{ value: "ALL", label: "All Statuses" }, ...VEHICLE_STATUSES.map((s) => ({ value: s, label: s }))]} value={statusFilter} onChange={(v) => { setStatusFilter(v || "ALL"); setPage(1); }} />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Document Status</label>
            <SearchableSelect options={[{ value: "ALL", label: "All Doc Statuses" }, ...DOC_STATUSES.map((s) => ({ value: s, label: s }))]} value={docFilter} onChange={(v) => { setDocFilter(v || "ALL"); setPage(1); }} />
          </div>
          <Button variant="secondary" onClick={resetFilters} style={{ height: 38, whiteSpace: "nowrap" }}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Fleet Overview Table */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 14.5, color: "var(--heading)" }}>Fleet Overview</strong>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Matching records: {filteredVehicles.length}</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#F8FAFC", borderBottom: "1px solid var(--border)", textAlign: "left", color: "#475569" }}>
                <th style={{ padding: "11px 14px" }}>Vehicle</th>
                <th style={{ padding: "11px 12px" }}>Type</th>
                <th style={{ padding: "11px 12px", textAlign: "center" }}>Seats</th>
                <th style={{ padding: "11px 12px" }}>Driver</th>
                <th style={{ padding: "11px 12px" }}>Route</th>
                <th style={{ padding: "11px 12px" }}>Documents</th>
                <th style={{ padding: "11px 12px" }}>Status</th>
                <th style={{ padding: "11px 14px", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: "52px 24px", textAlign: "center" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 48, height: 48, borderRadius: 12, background: "#EFF6FF", color: "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <Bus size={22} />
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 15, color: "var(--heading)" }}>No vehicles registered yet</div>
                      <div style={{ fontSize: 13, color: "var(--text-muted)", maxWidth: 380 }}>
                        Click <strong>+ Add Vehicle</strong> to register a school vehicle in the shared browser demo store.
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedRows.map((v) => {
                  const ds = computeDocStatus(v.documents);
                  const dBadge = statusStyle(ds);
                  const vBadge = statusStyle(v.status);
                  return (
                    <tr key={v.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div style={{ width: 44, height: 32, borderRadius: 6, border: "1px solid var(--border)", background: "#F8FAFC", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            {v.photoUrl ? <img src={v.photoUrl} alt={v.regNo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Bus size={16} color="#64748B" />}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: "var(--heading)" }}>{v.regNo}</div>
                            <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{[v.manufacturer, v.model].filter(Boolean).join(" ") || "—"}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "10px 12px" }}>{v.vehicleType}</td>
                      <td style={{ padding: "10px 12px", textAlign: "center", fontWeight: 600 }}>{v.seatingCapacity}</td>
                      <td style={{ padding: "10px 12px", color: "#475569" }}>{drivers.find((d) => d.id === v.driverId)?.name || v.driverId || "Unassigned"}</td>
                      <td style={{ padding: "10px 12px", color: "#475569" }}>{(() => { const r = routes.find((rt) => rt.id === v.routeId); return r ? `${r.routeCode} · ${r.routeName}` : (v.routeId || "Unassigned"); })()}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <button
                          type="button"
                          onClick={() => setDocDrawerVehicle(v)}
                          style={{ padding: "2px 9px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: dBadge.bg, color: dBadge.color, border: `1px solid ${dBadge.border}`, cursor: "pointer" }}
                        >
                          {ds}
                        </button>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ padding: "2px 9px", borderRadius: 999, fontSize: 11, fontWeight: 600, background: vBadge.bg, color: vBadge.color, border: `1px solid ${vBadge.border}` }}>{v.status}</span>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                          <button type="button" title="View" onClick={() => openViewPage(v)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Eye size={14} /></button>
                          <button type="button" title="Edit" onClick={() => openEditForm(v)} style={{ border: "1px solid var(--border)", background: "#fff", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#334155" }}><Pencil size={14} /></button>
                          <button
                            type="button"
                            title="More actions"
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setMenuState({ vehicle: v, x: Math.min(window.innerWidth - 210, rect.right - 190), y: rect.bottom + 4 });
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

        {/* Pagination */}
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
          <div
            onMouseDown={(e) => e.stopPropagation()}
            style={{ position: "fixed", left: menuState.x, top: menuState.y, background: "#fff", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 12px 30px rgba(15,23,42,0.18)", padding: 6, minWidth: 196, display: "flex", flexDirection: "column", gap: 2 }}
          >
            {[
              { label: "Manage Documents", onClick: () => openViewPage(menuState.vehicle, "documents") },
              { label: "Assign Driver", onClick: () => openEditForm(menuState.vehicle) },
              { label: "Assign Attendant", onClick: () => openEditForm(menuState.vehicle) },
              { label: "View Maintenance History", onClick: () => openViewPage(menuState.vehicle, "maintenance") },
              { label: "Mark Under Maintenance", onClick: () => updateVehicleStatus(menuState.vehicle, "Under Maintenance") },
              { label: menuState.vehicle.status === "Active" ? "Deactivate" : "Activate", onClick: () => updateVehicleStatus(menuState.vehicle, menuState.vehicle.status === "Active" ? "Inactive" : "Active") },
            ].map((item) => (
              <button key={item.label} type="button" onClick={item.onClick} style={{ textAlign: "left", background: "none", border: "none", padding: "7px 10px", borderRadius: 6, fontSize: 12.5, color: "#0F172A", cursor: "pointer" }}>
                {item.label}
              </button>
            ))}
          </div>
        </div>,
        document.body
      )}

      {/* Document Status Drawer */}
      <SideDrawer open={Boolean(docDrawerVehicle)} onClose={() => setDocDrawerVehicle(null)} title={docDrawerVehicle ? `Documents — ${docDrawerVehicle.regNo}` : "Documents"} width={460}>
        {docDrawerVehicle && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(docDrawerVehicle.documents || []).map((d) => (
              <div key={d.key} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5 }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{d.label}</div>
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{d.fileName || "Missing"}{d.expiryDate ? ` · Exp: ${d.expiryDate}` : ""}</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: d.fileName ? "#DCFCE7" : "#F1F5F9", color: d.fileName ? "#15803D" : "#64748B" }}>
                  {d.fileName ? "Uploaded" : "Missing"}
                </span>
              </div>
            ))}
          </div>
        )}
      </SideDrawer>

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
