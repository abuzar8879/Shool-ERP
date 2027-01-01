import React, { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle, ArrowLeft, ArrowRight, Bus, Check, ChevronDown,
  ChevronLeft, ChevronRight, CircleHelp, Clock3, FileText, MapPin, Minus,
  MoreVertical, Navigation, Plus, RotateCcw, Route as RouteIcon, Search,
  UsersRound, ZoomIn, ZoomOut, Maximize2, Pencil, Eye, UserRound,
} from "lucide-react";
import { Button, Input, SearchableSelect, Textarea } from "../../components/ui/index.js";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const ROUTE_STATUSES = ["Draft", "Active", "Inactive"];
const DETAIL_TABS = ["Overview", "Stops & Timings", "Vehicle & Staff", "Allocated Students", "Route Map"];

const emptyForm = (branch, year) => ({
  academicYearId: year?.id || "", branchId: branch?.id || "", branchName: branch?.name || "",
  routeCode: "", routeName: "", startPoint: "", destination: branch?.name || "", description: "",
  distanceKm: "", durationMinutes: "", effectiveFrom: "", effectiveUntil: "", status: "Draft",
  morningEnabled: true, morningStartLocation: "", morningDeparture: "", schoolArrival: "",
  afternoonEnabled: true, schoolDeparture: "", afternoonFinalDrop: "", afternoonEndLocation: branch?.name || "",
  workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], vehicleId: "",
  emergencyContact: "", instructions: "", remarks: "",
});

const display = (value) => value === undefined || value === null || value === "" ? "—" : value;
const employeeName = (employee) => employee?.name || employee?.fullName || employee?.staffName || "";

function StatusBadge({ status }) {
  const colors = status === "Active"
    ? { color: "#15803d", background: "#dcfce7", border: "#bbf7d0" }
    : status === "Draft"
    ? { color: "#1d4ed8", background: "#eff6ff", border: "#bfdbfe" }
    : { color: "#64748b", background: "#f1f5f9", border: "#cbd5e1" };
  return <span className="rm-status" style={colors}>{status || "Draft"}</span>;
}

function RouteMapPreview({ route, stops = [], expanded = false, onExpand, zoom = 0, onZoom }) {
  const scale = Math.max(0.85, Math.min(1.2, 1 + zoom * 0.08));
  return (
    <div className={`rm-map ${expanded ? "rm-map-expanded" : ""}`}>
      <div className="rm-map-toolbar">
        <span><Navigation size={14} /> Schematic route preview</span>
        <div>
          <button type="button" title="Zoom out" onClick={() => onZoom?.(-1)}><ZoomOut size={15}/></button>
          <button type="button" title="Zoom in" onClick={() => onZoom?.(1)}><ZoomIn size={15}/></button>
          <button type="button" title="Expand preview" onClick={onExpand}><Maximize2 size={15}/></button>
        </div>
      </div>
      <div className="rm-map-canvas" aria-label="Schematic route preview. Not a geographic map or live vehicle location.">
        <div className="rm-map-grid" />
        <svg className="rm-route-line" viewBox="0 0 640 230" preserveAspectRatio="none" style={{ transform: `scale(${scale})` }} aria-hidden="true">
          <path d="M48 178 C142 174 118 86 226 107 S342 180 405 107 S503 69 591 49" />
          {stops.slice(0, 5).map((stop, index) => <circle key={stop.id || index} cx={140 + index * 82} cy={156 - (index % 2) * 39} r="6" className="rm-map-stop" />)}
        </svg>
        <div className="rm-map-pin rm-map-start"><span><MapPin size={16}/></span><small>{display(route.startPoint || route.startingPoint)}</small></div>
        {(stops || []).slice(0, 5).map((stop, index) => <span className="rm-map-mini-stop" style={{ left: `${22 + index * 10}%`, top: `${43 + (index % 2) * 15}%` }} key={stop.id || `${stop.name}-${index}`} title={stop.name}>{index + 1}</span>)}
        <div className="rm-map-pin rm-map-end"><span><Bus size={16}/></span><small>{display(route.destination)}</small></div>
        {!route.startPoint && !route.startingPoint && !route.destination && <div className="rm-map-empty">Enter a starting point and destination to preview the route.</div>}
      </div>
      <div className="rm-map-caption"><CircleHelp size={13}/> Schematic only. No geographic locations, GPS, or live vehicle positions are shown.</div>
    </div>
  );
}

function RouteSummary({ form, vehicle, driver, attendant, stops, onPreview, zoom, onZoom, expanded, onExpand }) {
  const dayText = form.workingDays.length ? form.workingDays.map((day) => day.slice(0, 3)).join(", ") : "—";
  const allocated = vehicle?.allocatedStudents ?? vehicle?.allocatedStudentCount;
  const capacity = vehicle?.seatingCapacity;
  return <div className="rm-side-stack">
    <section className="rm-panel rm-summary-panel">
      <div className="rm-panel-head"><div><span className="rm-kicker">LIVE PREVIEW</span><h2>Route summary</h2></div><span className="rm-icon-tile"><RouteIcon size={17}/></span></div>
      <div className="rm-summary-title">{display(form.routeName)}</div>
      <dl className="rm-summary-grid">
        <div><dt>Starting point</dt><dd>{display(form.startPoint)}</dd></div><div><dt>Destination</dt><dd>{display(form.destination)}</dd></div>
        <div><dt>Distance</dt><dd>{form.distanceKm ? `${form.distanceKm} km` : "—"}</dd></div><div><dt>Estimated duration</dt><dd>{form.durationMinutes ? `${form.durationMinutes} min` : "—"}</dd></div>
        <div><dt>Morning</dt><dd>{form.morningEnabled ? `${display(form.morningDeparture)} → ${display(form.schoolArrival)}` : "Disabled"}</dd></div>
        <div><dt>Afternoon</dt><dd>{form.afternoonEnabled ? `${display(form.schoolDeparture)} → ${display(form.afternoonFinalDrop)}` : "Disabled"}</dd></div>
        <div className="rm-summary-wide"><dt>Working days</dt><dd>{dayText}</dd></div>
      </dl>
      <Button variant="soft" size="sm" onClick={onPreview} icon={<Eye size={14}/>}>Preview route details</Button>
    </section>
    <section className="rm-panel rm-vehicle-summary">
      <div className="rm-panel-head"><div><span className="rm-kicker">ASSIGNMENT PREVIEW</span><h2>Vehicle &amp; staff</h2></div><Bus size={18} color="#2563eb"/></div>
      {vehicle ? <>
        <div className="rm-vehicle-hero"><div className="rm-vehicle-photo">{vehicle.photoUrl ? <img src={vehicle.photoUrl} alt={vehicle.regNo || "Selected vehicle"}/> : <Bus size={23}/>}</div><div><strong>{display(vehicle.regNo)}</strong><small>{display(vehicle.vehicleType)}</small></div><StatusBadge status={vehicle.status}/></div>
        <div className="rm-vehicle-facts"><div><span>Driver</span><strong>{display(employeeName(driver) || vehicle.driverName)}</strong></div><div><span>Attendant</span><strong>{display(employeeName(attendant) || vehicle.attendantName)}</strong></div><div><span>Seating capacity</span><strong>{display(capacity)}</strong></div><div><span>Allocated students</span><strong>{display(allocated)}</strong></div><div><span>Available seats</span><strong>{Number.isFinite(Number(capacity)) && allocated !== undefined ? Math.max(0, Number(capacity) - Number(allocated)) : "—"}</strong></div></div>
      </> : <div className="rm-vehicle-empty"><Bus size={22}/><span>No vehicle selected</span><small>Vehicle details appear here when selected.</small></div>}
      <div className="rm-panel-footnote">Selection is a preview only. It does not change a vehicle assignment.</div>
    </section>
    <RouteMapPreview route={form} stops={stops} zoom={zoom} onZoom={onZoom} expanded={expanded} onExpand={onExpand}/>
  </div>;
}

function FormField({ label, required, hint, error, children, className = "" }) {
  return <label className={`rm-field ${className}`}><span>{label}{required && <b> *</b>}</span>{children}{error && <small className="rm-error">{error}</small>}{hint && <small>{hint}</small>}</label>;
}

export default function RouteManagementPage({
  activeSchool = null, activeBranch = null, activeYear = null, academicYears = [],
  branches = [], vehicles = [], drivers = [], attendants = [], permissions = null,
  routeRecords = [], allocations = [], onRoutesChange,
}) {
  void activeSchool; void permissions;
  const navigate = useNavigate();
  const { subId: routeId, detailId } = useParams();
  const [screen, setScreen] = useState("list");
  const [form, setForm] = useState(() => emptyForm(activeBranch, activeYear));
  const [editingRouteId, setEditingRouteId] = useState("");
  const [detailRoute, setDetailRoute] = useState(null);
  const [detailTab, setDetailTab] = useState("Overview");
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [driverFilter, setDriverFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [summaryFilter, setSummaryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [formErrors, setFormErrors] = useState({});
  const [menuId, setMenuId] = useState("");
  const [zoom, setZoom] = useState(0);
  const [expandedMap, setExpandedMap] = useState(false);

  const rows = routeRecords;
  const activeRoutes = rows.filter((row) => row.status === "Active").length;
  const unassignedRoutes = rows.filter((row) => !row.vehicleId).length;
  const inactiveRoutes = rows.filter((row) => row.status === "Inactive").length;
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (term && !`${row.routeName || ""} ${row.routeCode || ""}`.toLowerCase().includes(term)) return false;
      if (yearFilter && row.academicYearId !== yearFilter) return false;
      if (vehicleFilter && row.vehicleId !== vehicleFilter) return false;
      if (driverFilter && row.driverId !== driverFilter) return false;
      if (statusFilter && row.status !== statusFilter) return false;
      if (summaryFilter === "assigned" && row.vehicleId) return false;
      if (["active", "inactive"].includes(summaryFilter) && (row.status || "").toLowerCase() !== summaryFilter) return false;
      return true;
    });
  }, [rows, search, yearFilter, vehicleFilter, driverFilter, statusFilter, summaryFilter]);
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((Math.min(page, totalPages) - 1) * pageSize, Math.min(page, totalPages) * pageSize);

  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === form.vehicleId) || null;
  const selectedDriver = drivers.find((driver) => driver.id === selectedVehicle?.driverId || driver.staffId === selectedVehicle?.driverId) || null;
  const selectedAttendant = attendants.find((attendant) => attendant.id === selectedVehicle?.attendantId || attendant.staffId === selectedVehicle?.attendantId) || null;
  const formStops = routeRecords.find((route) => route.id === editingRouteId)?.stops || [];
  const vehicleOptions = vehicles.filter((vehicle) => (vehicle.status === "Active" || vehicle.id === form.vehicleId) && (!routeRecords.some((route) => route.vehicleId === vehicle.id && route.id !== editingRouteId) || vehicle.id === form.vehicleId)).map((vehicle) => ({ value: vehicle.id, label: vehicle.regNo || "Vehicle", subtitle: `${vehicle.vehicleType || "Vehicle"} · ${vehicle.status || "Status unavailable"}` }));
  const yearOptions = academicYears.map((year) => ({ value: year.id, label: year.name }));
  const branchOptions = branches.filter((branch) => branch.status === "ACTIVE" || branch.status === "Active" || !branch.status).map((branch) => ({ value: branch.id, label: branch.name }));
  const driverOptions = drivers.map((driver) => ({ value: driver.id, label: employeeName(driver), subtitle: driver.mobile || driver.phone || driver.staffId || "" }));
  const statusOptions = ROUTE_STATUSES.map((status) => ({ value: status, label: status }));

  function resetFilters() { setSearch(""); setYearFilter(""); setVehicleFilter(""); setDriverFilter(""); setStatusFilter(""); setSummaryFilter(""); setPage(1); }
  function openCreate() { setForm(emptyForm(activeBranch, activeYear)); setEditingRouteId(""); setFormErrors({}); setScreen("form"); }
  function openEdit(route) { setForm({ ...emptyForm(activeBranch, activeYear), ...route }); setEditingRouteId(route.unsaved ? "unsaved-preview" : (route.id || "")); setFormErrors({}); setDetailRoute(null); setScreen("form"); }
  function openPreview() { setDetailRoute({ ...form, id: "", unsaved: true, stops: [] }); setDetailTab("Overview"); setScreen("details"); }
  function goStops(route = detailRoute) {
    const query = new URLSearchParams();
    if (route?.id) query.set("routeId", route.id);
    if (route?.routeName) query.set("routeName", route.routeName);
    navigate(`/workspace/transport/stops${query.size ? `?${query}` : ""}`);
  }
  function goAllocation(route = detailRoute) {
    const query = new URLSearchParams();
    if (route?.id) query.set("routeId", route.id);
    if (route?.routeName) query.set("routeName", route.routeName);
    navigate(`/workspace/transport/student-allocation${query.size ? `?${query}` : ""}`);
  }
  function validate(status = form.status) {
    const errors = {};
    if (!form.routeName.trim()) errors.routeName = "Route name is required.";
    if (!form.startPoint.trim()) errors.startPoint = "Starting point is required.";
    if (!form.destination.trim()) errors.destination = "Destination is required.";
    if (!form.workingDays.length) errors.workingDays = "Select at least one working day.";
    if (status === "Active") {
      if (!form.vehicleId) errors.vehicle = "Select a vehicle before activating this route.";
      else if (!selectedVehicle || selectedVehicle.status !== "Active") errors.vehicle = "Active routes need an active vehicle.";
      else if (!selectedDriver || selectedDriver.status !== "Active") errors.vehicle = "Assign an active driver to the selected vehicle first.";
      else if (!selectedAttendant || selectedAttendant.status !== "Active") errors.vehicle = "Assign an active attendant to the selected vehicle first.";
    }
    if (form.effectiveFrom && form.effectiveUntil && form.effectiveUntil < form.effectiveFrom) errors.effectiveUntil = "Effective until must be on or after effective from.";
    if (form.morningEnabled) {
      if (!form.morningDeparture) errors.morningDeparture = "Enter the morning departure time.";
      if (!form.schoolArrival) errors.schoolArrival = "Enter the school arrival time.";
      if (form.morningDeparture && form.schoolArrival && form.schoolArrival <= form.morningDeparture) errors.schoolArrival = "Arrival must be after morning departure.";
    }
    if (form.afternoonEnabled) {
      if (!form.schoolDeparture) errors.schoolDeparture = "Enter the school departure time.";
      if (!form.afternoonFinalDrop) errors.afternoonFinalDrop = "Enter the final drop time.";
      if (form.schoolDeparture && form.afternoonFinalDrop && form.afternoonFinalDrop <= form.schoolDeparture) errors.afternoonFinalDrop = "Final drop must be after school departure.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }
  function setValue(key, value) { setForm((current) => ({ ...current, [key]: value })); setFormErrors((current) => ({ ...current, [key]: "" })); }
  function saveRoute(status = form.status) {
    if (!validate(status)) return;
    const id = editingRouteId && editingRouteId !== "unsaved-preview" ? editingRouteId : `route-${Date.now()}`;
    const usedCodes = routeRecords.map((route) => Number(String(route.routeCode || "").replace(/\D/g, "")) || 0);
    const next = { ...form, id, routeCode: form.routeCode || `RT-${String(Math.max(0, ...usedCodes) + 1).padStart(3, "0")}`, status, schoolId: activeSchool?.id || "school-default", branchId: form.branchId || activeBranch?.id || "", branchName: form.branchName || activeBranch?.name || "", academicYearId: form.academicYearId || activeYear?.id || "", vehicleId: form.vehicleId || "" };
    onRoutesChange?.((current) => editingRouteId && editingRouteId !== "unsaved-preview" ? current.map((route) => route.id === id ? { ...route, ...next } : route) : [next, ...current]);
    setEditingRouteId(id); setDetailRoute(next); setScreen("list");
  }
  function toggleRouteStatus(route) {
    const nextStatus = route.status === "Active" ? "Inactive" : "Active";
    onRoutesChange?.((current) => current.map((item) => item.id === route.id ? { ...item, status: nextStatus } : item));
    setMenuId("");
  }

  const assignedWarning = selectedVehicle && !selectedDriver && !selectedVehicle.driverName ? "No driver is assigned to this vehicle." : "";
  const attendantWarning = selectedVehicle && !selectedAttendant && !selectedVehicle.attendantName ? "No attendant is assigned to this vehicle." : "";
  const vehicleWarnings = selectedVehicle ? [
    selectedVehicle.status === "Under Maintenance" ? "Selected vehicle is under maintenance." : "",
    selectedVehicle.status === "Inactive" ? "Selected vehicle is inactive." : "",
    assignedWarning, attendantWarning,
  ].filter(Boolean) : [];

  if (routeId && !routeRecords.some((row) => row.id === routeId) && detailId !== "edit") {
    return <div className="route-page"><div className="rm-not-found"><RouteIcon size={26}/><h1>Route details unavailable</h1><p>This route is not available in the current browser demo scope.</p><Button onClick={() => navigate("/workspace/transport/routes")} icon={<ArrowLeft size={15}/>}>Back to Route Management</Button></div><RouteStyles/></div>;
  }

  if (screen === "form") return <div className="route-page rm-form-page">
    <RouteStyles/>
    <div className="rm-form-head"><div><button className="rm-back-link" onClick={() => setScreen("list")}><ArrowLeft size={15}/>Back to Route Management</button><div className="rm-title-row"><div><span className="rm-kicker">TRANSPORT MANAGEMENT</span><h1>{editingRouteId ? "Edit Route" : "Create Route"}</h1><p>Configure route details and preview schedules, staff, and map layout.</p></div><StatusBadge status={form.status}/></div></div></div>
    <div className="rm-form-layout"><div className="rm-form-main">
      <section className="rm-panel"><div className="rm-section-head"><span className="rm-section-icon"><RouteIcon size={17}/></span><div><h2>A. Basic Route Information</h2><p>Set the route identity, branch scope, and effective dates.</p></div></div>
        <div className="rm-field-grid"><FormField label="Academic Year"><SearchableSelect options={yearOptions} value={form.academicYearId} onChange={(value) => setValue("academicYearId", value)} placeholder="Select academic year" clearable={false}/></FormField><FormField label="Branch"><SearchableSelect options={branchOptions} value={form.branchId} onChange={(value) => { const branch = branches.find((item) => item.id === value) || null; setForm((current) => ({ ...current, branchId: value, branchName: branch?.name || "", destination: branch?.name || current.destination, afternoonEndLocation: branch?.name || current.afternoonEndLocation })); }} placeholder="Select branch" clearable={false}/></FormField>
          <FormField label="Route Code" hint="Generated when route persistence is connected"><Input value={form.routeCode} placeholder="Auto-generated" readOnly/></FormField><FormField label="Route Name" required error={formErrors.routeName}><Input value={form.routeName} onChange={(event) => setValue("routeName", event.target.value)} placeholder="Enter route name" aria-invalid={Boolean(formErrors.routeName)}/></FormField>
          <FormField label="Starting Point" required error={formErrors.startPoint}><Input value={form.startPoint} onChange={(event) => { setValue("startPoint", event.target.value); if (form.morningEnabled && !form.morningStartLocation) setValue("morningStartLocation", event.target.value); }} placeholder="Enter pickup area or landmark"/></FormField><FormField label="Destination" required error={formErrors.destination}><Input value={form.destination} onChange={(event) => setValue("destination", event.target.value)} placeholder="School branch or destination"/></FormField>
          <FormField label="Total Distance (KM)"><Input type="number" min="0" step="0.1" value={form.distanceKm} onChange={(event) => setValue("distanceKm", event.target.value)} placeholder="e.g. 18.5"/></FormField><FormField label="Estimated Travel Duration (Minutes)"><Input type="number" min="0" step="1" value={form.durationMinutes} onChange={(event) => setValue("durationMinutes", event.target.value)} placeholder="e.g. 45"/></FormField>
          <FormField label="Effective From"><Input type="date" value={form.effectiveFrom} onChange={(event) => setValue("effectiveFrom", event.target.value)}/></FormField><FormField label="Effective Until" error={formErrors.effectiveUntil}><Input type="date" value={form.effectiveUntil} onChange={(event) => setValue("effectiveUntil", event.target.value)}/></FormField>
          <FormField label="Route Status"><SearchableSelect options={statusOptions} value={form.status} onChange={(value) => setValue("status", value)} clearable={false}/></FormField><FormField label="Route Description" className="rm-field-wide"><Textarea rows={2} value={form.description} onChange={(event) => setValue("description", event.target.value)} placeholder="Optional route overview"/></FormField>
        </div>
      </section>
      <section className="rm-panel"><div className="rm-section-head"><span className="rm-section-icon"><Clock3 size={17}/></span><div><h2>B. Route Schedule</h2><p>Define pickup and drop windows, plus the days this route operates.</p></div></div>
        <div className="rm-trip-grid"><div className="rm-trip-card"><label className="rm-toggle-line"><input type="checkbox" checked={form.morningEnabled} onChange={(event) => setValue("morningEnabled", event.target.checked)}/><span><strong>Morning Pickup</strong><small>Enable morning pickup trip</small></span></label>{form.morningEnabled && <div className="rm-field-grid rm-trip-fields"><FormField label="Starting Location"><Input value={form.morningStartLocation} onChange={(event) => setValue("morningStartLocation", event.target.value)} placeholder="Use route starting point"/></FormField><FormField label="Departure Time" required error={formErrors.morningDeparture}><Input type="time" value={form.morningDeparture} onChange={(event) => setValue("morningDeparture", event.target.value)}/></FormField><FormField label="School Arrival Time" required error={formErrors.schoolArrival}><Input type="time" value={form.schoolArrival} onChange={(event) => setValue("schoolArrival", event.target.value)}/></FormField></div>}</div>
          <div className="rm-trip-card"><label className="rm-toggle-line"><input type="checkbox" checked={form.afternoonEnabled} onChange={(event) => setValue("afternoonEnabled", event.target.checked)}/><span><strong>Afternoon Drop</strong><small>Enable afternoon drop trip</small></span></label>{form.afternoonEnabled && <div className="rm-field-grid rm-trip-fields"><FormField label="School Departure Time" required error={formErrors.schoolDeparture}><Input type="time" value={form.schoolDeparture} onChange={(event) => setValue("schoolDeparture", event.target.value)}/></FormField><FormField label="Final Drop Time" required error={formErrors.afternoonFinalDrop}><Input type="time" value={form.afternoonFinalDrop} onChange={(event) => setValue("afternoonFinalDrop", event.target.value)}/></FormField><FormField label="Ending Location"><Input value={form.afternoonEndLocation} onChange={(event) => setValue("afternoonEndLocation", event.target.value)} placeholder="Use route destination"/></FormField></div>}</div></div>
        <div className="rm-days-head"><div><h3>Working Days</h3><small>Prepared for future Academic Calendar integration.</small></div><button type="button" onClick={() => setValue("workingDays", form.workingDays.length === WEEKDAYS.length ? [] : [...WEEKDAYS])}>{form.workingDays.length === WEEKDAYS.length ? "Clear all" : "Select all"}</button></div><div className="rm-days-grid">{WEEKDAYS.map((day) => <label key={day}><input type="checkbox" checked={form.workingDays.includes(day)} onChange={(event) => setValue("workingDays", event.target.checked ? [...form.workingDays, day] : form.workingDays.filter((item) => item !== day))}/>{day}</label>)}</div>{formErrors.workingDays && <small className="rm-error">{formErrors.workingDays}</small>}
      </section>
      <section className="rm-panel"><div className="rm-section-head"><span className="rm-section-icon"><Bus size={17}/></span><div><h2>C. Vehicle Assignment</h2><p>Choose a vehicle to see information from Vehicle Management. Selection is not applied.</p></div></div>
        <div className="rm-field-grid"><FormField label="Select Vehicle" error={formErrors.vehicle}><SearchableSelect options={vehicleOptions} value={form.vehicleId} onChange={(value) => setValue("vehicleId", value || "")} placeholder={vehicles.length ? "Search registration or type" : "No vehicles available in this session"}/></FormField><FormField label="Vehicle Registration Number"><Input readOnly value={selectedVehicle?.regNo || ""} placeholder="—"/></FormField><FormField label="Vehicle Type"><Input readOnly value={selectedVehicle?.vehicleType || ""} placeholder="—"/></FormField><FormField label="Seating Capacity"><Input readOnly value={selectedVehicle?.seatingCapacity || ""} placeholder="—"/></FormField><FormField label="Assigned Driver"><Input readOnly value={employeeName(selectedDriver) || selectedVehicle?.driverName || ""} placeholder="—"/></FormField><FormField label="Driver Contact Number"><Input readOnly value={selectedDriver?.mobile || selectedDriver?.phone || selectedVehicle?.driverContact || ""} placeholder="—"/></FormField><FormField label="Assigned Attendant"><Input readOnly value={employeeName(selectedAttendant) || selectedVehicle?.attendantName || ""} placeholder="—"/></FormField><FormField label="Attendant Contact Number"><Input readOnly value={selectedAttendant?.mobile || selectedAttendant?.phone || selectedVehicle?.attendantContact || ""} placeholder="—"/></FormField></div>
        {vehicleWarnings.length > 0 && <div className="rm-warning-list">{vehicleWarnings.map((warning) => <div key={warning}><AlertTriangle size={15}/>{warning}</div>)}</div>}
        {!vehicles.length && <div className="rm-inline-info"><CircleHelp size={15}/>Vehicle data is read from the current Vehicle Management UI session; no vehicle records are seeded.</div>}
        <div className="rm-shortcuts"><button type="button" onClick={() => navigate("/workspace/transport/vehicles")}><Bus size={14}/>Manage Vehicle<ArrowRight size={13}/></button><button type="button" onClick={() => navigate("/workspace/transport/drivers")}><UserRound size={14}/>Manage Driver<ArrowRight size={13}/></button><button type="button" onClick={() => navigate("/workspace/transport/attendants")}><UsersRound size={14}/>Manage Attendant<ArrowRight size={13}/></button></div>
      </section>
      <section className="rm-panel"><div className="rm-section-head"><span className="rm-section-icon"><MapPin size={17}/></span><div><h2>E. Route Stops</h2><p>Stops are managed on the separate Stops page and shown here as read-only context.</p></div></div><RouteStopsTable stops={editingRouteId ? routeRecords.find((route) => route.id === editingRouteId)?.stops || [] : []}/><div className="rm-shortcuts"><button type="button" onClick={() => goStops({ id: editingRouteId, routeName: form.routeName })}><MapPin size={14}/>Manage Stops<ArrowRight size={13}/></button></div></section>
      <section className="rm-panel"><div className="rm-section-head"><span className="rm-section-icon"><FileText size={17}/></span><div><h2>D. Additional Information</h2><p>Optional safety and route notes.</p></div></div><div className="rm-field-grid"><FormField label="Emergency Contact Number"><Input type="tel" value={form.emergencyContact} onChange={(event) => setValue("emergencyContact", event.target.value)} placeholder="School transport contact"/></FormField><FormField label="Route Instructions" className="rm-field-wide"><Textarea rows={3} value={form.instructions} onChange={(event) => setValue("instructions", event.target.value)} placeholder="Instructions for the route team"/></FormField><FormField label="Additional Remarks" className="rm-field-wide"><Textarea rows={2} value={form.remarks} onChange={(event) => setValue("remarks", event.target.value)} placeholder="Optional remarks"/></FormField></div></section>
    </div><aside className="rm-form-aside"><RouteSummary form={form} vehicle={selectedVehicle} driver={selectedDriver} attendant={selectedAttendant} stops={formStops} zoom={zoom} onZoom={(amount) => setZoom((value) => Math.max(-2, Math.min(2, value + amount)))} expanded={expandedMap} onExpand={() => setExpandedMap((value) => !value)} onPreview={() => { if (validate()) openPreview(); }}/></aside></div>
    <div className="rm-sticky-actions"><div><span className="rm-unsaved-dot"/>Saved in this browser demo · no backend connection</div><div><Button variant="secondary" onClick={() => setScreen("list")}>Cancel</Button><Button variant="secondary" onClick={() => { setForm(emptyForm(activeBranch, activeYear)); setFormErrors({}); }}>Reset</Button><Button onClick={() => saveRoute("Draft")}>Save Draft</Button><Button variant="primary" onClick={() => saveRoute("Active")}>Save Route</Button></div></div>
  </div>;

  if (screen === "details") {
    const route = detailRoute || (routeId ? routeRecords.find((row) => row.id === routeId) : null) || { ...form, stops: [], unsaved: true };
    const selected = vehicles.find((vehicle) => vehicle.id === route.vehicleId) || null;
    const routeStops = route.stops || [];
    return <div className="route-page"><RouteStyles/><div className="rm-detail-head"><div><button className="rm-back-link" onClick={() => setScreen("list")}><ArrowLeft size={15}/>Back to Route Management</button><div className="rm-detail-title"><span className="rm-route-code">{display(route.routeCode || "UNSAVED PREVIEW")}</span><h1>{display(route.routeName)}</h1><p>{display(route.startPoint)} <ArrowRight size={14}/> {display(route.destination)}</p>{route.unsaved && <div className="rm-inline-info"><CircleHelp size={14}/> Unsaved UI preview. This is not a stored route record.</div>}</div></div><div className="rm-detail-actions"><Button variant="secondary" onClick={() => goStops(route)}>Manage Stops</Button><Button variant="secondary" onClick={() => goAllocation(route)}>Allocate Students</Button><Button variant="primary" onClick={() => openEdit(route)} icon={<Pencil size={14}/>}>Edit Route</Button></div></div>
      <div className="rm-detail-stats"><div><span>Route status</span><StatusBadge status={route.status}/></div><div><span>Assigned vehicle</span><strong>{display(selected?.regNo)}</strong></div><div><span>Total stops</span><strong>{routeStops.length}</strong></div><div><span>Seating capacity</span><strong>{display(selected?.seatingCapacity)}</strong></div><div><span>Available seats</span><strong>{selected?.seatingCapacity && selected?.allocatedStudents !== undefined ? Math.max(0, Number(selected.seatingCapacity) - Number(selected.allocatedStudents)) : "—"}</strong></div></div>
      <nav className="rm-detail-tabs">{DETAIL_TABS.map((tab) => <button key={tab} className={detailTab === tab ? "active" : ""} onClick={() => setDetailTab(tab)}>{tab}</button>)}</nav>
      <section className="rm-panel rm-detail-body">{detailTab === "Overview" && <><div className="rm-detail-kpis"><div><span>Starting point</span><strong>{display(route.startPoint)}</strong></div><div><span>Destination</span><strong>{display(route.destination)}</strong></div><div><span>Total distance</span><strong>{route.distanceKm ? `${route.distanceKm} km` : "—"}</strong></div><div><span>Estimated duration</span><strong>{route.durationMinutes ? `${route.durationMinutes} min` : "—"}</strong></div></div><p>{route.description || "No route description available."}</p></>}
        {detailTab === "Stops & Timings" && <><h2>Stops &amp; Timings</h2><RouteStopsTable stops={routeStops}/><div className="rm-detail-trip"><span>Morning</span><strong>{route.morningEnabled ? `${display(route.morningDeparture)} → ${display(route.schoolArrival)}` : "Disabled"}</strong><span>Afternoon</span><strong>{route.afternoonEnabled ? `${display(route.schoolDeparture)} → ${display(route.afternoonFinalDrop)}` : "Disabled"}</strong><button onClick={() => goStops(route)}>Manage Stops <ArrowRight size={13}/></button></div></>}
        {detailTab === "Vehicle & Staff" && <><h2>Vehicle &amp; Staff</h2><div className="rm-detail-kpis"><div><span>Vehicle</span><strong>{display(selected?.regNo)}</strong></div><div><span>Vehicle type</span><strong>{display(selected?.vehicleType)}</strong></div><div><span>Driver</span><strong>{display(employeeName(drivers.find((item) => item.id === selected?.driverId)))}</strong></div><div><span>Attendant</span><strong>{display(employeeName(attendants.find((item) => item.id === selected?.attendantId)))}</strong></div></div></>}
        {detailTab === "Allocated Students" && <><h2>Allocated Students</h2><div className="rm-empty-inline"><UsersRound size={18}/>{allocations.filter((allocation) => allocation.routeId === route.id && allocation.status !== "Cancelled").length} students currently allocated.<button onClick={() => goAllocation(route)}>Open Student Allocation</button></div></>}
        {detailTab === "Route Map" && <RouteMapPreview route={route} stops={routeStops} expanded={expandedMap} onExpand={() => setExpandedMap(!expandedMap)} onZoom={(amount) => setZoom((value) => Math.max(-2, Math.min(2, value + amount)))}/>}</section>
    </div>;
  }

  return <div className="route-page rm-list-page"><RouteStyles/>
    <header className="rm-page-header"><div><h1>Route Management</h1><p>Manage school transport routes, vehicle assignments and pickup and drop schedules.</p></div><Button onClick={openCreate}><Plus size={15}/> Create Route</Button></header>
    <section className="rm-metrics">{[
      { label: "Total Routes", count: rows.length, key: "", icon: RouteIcon, color: "#2563eb", bg: "#eff6ff" },
      { label: "Active Routes", count: activeRoutes, key: "active", icon: Check, color: "#15803d", bg: "#ecfdf5" },
      { label: "Unassigned Routes", count: unassignedRoutes, key: "assigned", icon: Bus, color: "#c2410c", bg: "#fff7ed" },
      { label: "Inactive Routes", count: inactiveRoutes, key: "inactive", icon: Minus, color: "#64748b", bg: "#f1f5f9" },
    ].map(({ label, count, key, icon: Icon, color, bg }) => <button type="button" key={label} className={`rm-metric ${summaryFilter === key ? "selected" : ""}`} onClick={() => { setSummaryFilter(summaryFilter === key ? "" : key); setPage(1); }}><span><small>{label}</small><strong>{count}</strong></span><i style={{ color, background: bg }}><Icon size={19}/></i></button>)}</section>
    <section className="rm-panel rm-filter-panel"><div className="rm-filter-grid"><label className="rm-field"><span>Search Route</span><div className="rm-search"><Search size={15}/><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Route name or code"/></div></label><FormField label="Academic Year"><SearchableSelect options={[{ value: "", label: "All academic years" }, ...yearOptions]} value={yearFilter} onChange={(value) => { setYearFilter(value || ""); setPage(1); }}/></FormField><FormField label="Vehicle"><SearchableSelect options={[{ value: "", label: "All vehicles" }, ...vehicleOptions]} value={vehicleFilter} onChange={(value) => { setVehicleFilter(value || ""); setPage(1); }}/></FormField><FormField label="Driver"><SearchableSelect options={[{ value: "", label: "All drivers" }, ...driverOptions]} value={driverFilter} onChange={(value) => { setDriverFilter(value || ""); setPage(1); }}/></FormField><FormField label="Route Status"><SearchableSelect options={[{ value: "", label: "All statuses" }, ...statusOptions]} value={statusFilter} onChange={(value) => { setStatusFilter(value || ""); setPage(1); }}/></FormField><Button variant="secondary" onClick={resetFilters} icon={<RotateCcw size={14}/>}>Reset Filters</Button></div></section>
    <section className="rm-panel rm-table-panel"><div className="rm-table-top"><h2>Route Overview</h2><span>Matching records: <strong>{filteredRows.length}</strong></span></div><div className="rm-table-scroll"><table><thead><tr><th>Route Code</th><th>Route Name</th><th>Starting Point</th><th>Destination</th><th>Assigned Vehicle</th><th>Total Stops</th><th>Seat Occupancy</th><th>Status</th><th>Actions</th></tr></thead><tbody>{visibleRows.map((route) => { const vehicle = vehicles.find((item) => item.id === route.vehicleId); const occupied = route.allocatedStudents ?? 0; const capacity = Number(vehicle?.seatingCapacity || route.seatingCapacity || 0); const ratio = capacity ? Math.min(100, occupied / capacity * 100) : 0; return <tr key={route.id}><td><strong>{display(route.routeCode)}</strong></td><td><button className="rm-link-button" onClick={() => { setDetailRoute(route); setScreen("details"); }}>{route.routeName}</button></td><td>{display(route.startPoint)}</td><td>{display(route.destination)}</td><td>{display(vehicle?.regNo)}</td><td>{route.stops?.length || 0}</td><td><div className="rm-occupancy"><div><strong>{capacity ? `${occupied} / ${capacity} Seats` : "—"}</strong><span>{capacity ? `${Math.max(0, capacity - occupied)} available` : "Available seats —"}</span></div>{capacity > 0 && <i><b style={{ width: `${ratio}%` }}/></i>}</div></td><td><StatusBadge status={route.status}/></td><td><div className="rm-row-actions"><button aria-label="View route" title="View" onClick={() => { setDetailRoute(route); setScreen("details"); }}><Eye size={15}/></button><button aria-label="Edit route" title="Edit" onClick={() => openEdit(route)}><Pencil size={14}/></button><button aria-label="More route actions" title="More actions" onClick={() => setMenuId(menuId === route.id ? "" : route.id)}><MoreVertical size={14}/></button>{menuId === route.id && <div className="rm-row-menu"><button onClick={() => goStops(route)}>Manage Stops</button><button onClick={() => openEdit(route)}>Assign / Change Vehicle</button><button onClick={() => goAllocation(route)}>View Allocated Students</button><button onClick={() => { setDetailRoute(route); setDetailTab("Route Map"); setScreen("details"); }}>View Route Map</button><button onClick={() => toggleRouteStatus(route)}>{route.status === "Active" ? "Deactivate" : "Activate"}</button></div>}</div></td></tr>; })}{visibleRows.length === 0 && <tr><td colSpan={9}><div className="rm-empty"><span><RouteIcon size={21}/></span><strong>{rows.length ? "No routes match these filters" : "No routes configured yet"}</strong><p>{rows.length ? "Adjust or reset the filters to see other routes." : "Create a route to add it to the shared browser demo store."}</p>{rows.length ? <Button variant="soft" onClick={resetFilters}>Reset Filters</Button> : <Button variant="primary" onClick={openCreate} icon={<Plus size={14}/>}>Create Route</Button>}</div></td></tr>}</tbody></table></div><div className="rm-table-footer"><span>Showing {filteredRows.length ? (Math.min(page, totalPages) - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length} routes</span><div className="rm-pagination"><label>Rows per page <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select></label><button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}><ChevronLeft size={16}/></button><span>Page {Math.min(page, totalPages)} of {totalPages}</span><button disabled={page >= totalPages} onClick={() => setPage((value) => Math.min(totalPages, value + 1))}><ChevronRight size={16}/></button></div></div></section>
  </div>;
}

function RouteStopsTable({ stops = [] }) {
  return <div className="rm-table-scroll"><table><thead><tr><th>Stop Sequence</th><th>Stop Name</th><th>Morning Pickup Time</th><th>Afternoon Drop Time</th><th>Distance from School</th><th>Allocated Students</th></tr></thead><tbody>{stops.length ? stops.map((stop, index) => <tr key={stop.id || index}><td>{stop.sequence ?? index + 1}</td><td>{display(stop.name)}</td><td>{display(stop.morningTime)}</td><td>{display(stop.afternoonTime)}</td><td>{stop.distanceKm ? `${stop.distanceKm} km` : "—"}</td><td>{display(stop.allocatedStudents)}</td></tr>) : <tr><td colSpan={6}><div className="rm-empty-inline"><MapPin size={17}/>No stop records are connected yet.</div></td></tr>}</tbody></table></div>;
}

function RouteStyles() {
  return <style>{`
    .route-page{--rm-navy:#102a56;--rm-blue:#2563eb;--rm-border:#e2e8f0;--rm-muted:#64748b;color:#1e293b;padding:4px 0 30px;max-width:100%;min-width:0;}
    .route-page *{box-sizing:border-box}.rm-page-header,.rm-form-head,.rm-detail-head{display:flex;justify-content:space-between;align-items:flex-start;gap:18px;margin-bottom:20px}.rm-page-header h1,.rm-form-head h1,.rm-detail-head h1{margin:3px 0 5px;color:var(--rm-navy);font-size:27px;line-height:1.2;letter-spacing:-.03em}.rm-page-header p,.rm-form-head p{margin:0;color:#64748b;font-size:14px}.rm-kicker{color:#2563eb;font-size:10px;font-weight:800;letter-spacing:.12em}.rm-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;margin-bottom:17px}.rm-metric{min-height:96px;border:1px solid var(--rm-border);border-radius:12px;background:white;padding:16px 17px;display:flex;align-items:center;justify-content:space-between;text-align:left;cursor:pointer;transition:border-color .15s,box-shadow .15s,transform .15s}.rm-metric:hover{border-color:#93c5fd;box-shadow:0 8px 18px rgba(29,78,216,.10);transform:translateY(-2px)}.rm-metric.selected{border:1.5px solid #2563eb;box-shadow:0 0 0 3px #2563eb12}.rm-metric span{display:grid;gap:8px}.rm-metric small{font-size:12px;color:#64748b;font-weight:600}.rm-metric strong{font-size:26px;line-height:1;color:var(--rm-navy)}.rm-metric i,.rm-icon-tile{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;font-style:normal}.rm-panel{background:#fff;border:1px solid var(--rm-border);border-radius:13px;box-shadow:0 2px 8px #0f172a05;padding:17px;margin-bottom:15px;min-width:0}.rm-filter-panel{padding:15px}.rm-filter-grid{display:grid;grid-template-columns:minmax(190px,1.4fr) repeat(4,minmax(135px,1fr)) auto;align-items:end;gap:11px}.rm-field{display:flex;flex-direction:column;gap:6px;min-width:0;color:#334155;font-size:12px;font-weight:650}.rm-field>span{line-height:1.3}.rm-field b{color:#dc2626}.rm-field>small{color:#64748b;font-size:11px;font-weight:450}.rm-field input,.rm-field textarea{width:100%;min-width:0}.rm-search{position:relative}.rm-search>svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#94a3b8;z-index:1}.rm-search input{padding-left:32px!important}.rm-table-panel{padding:0;overflow:visible}.rm-table-top{padding:15px 17px;border-bottom:1px solid var(--rm-border);display:flex;align-items:center;justify-content:space-between;gap:12px}.rm-table-top h2{font-size:15px;color:var(--rm-navy);margin:0 0 4px}.rm-table-top span,.rm-table-top label{font-size:12px;color:#64748b}.rm-table-top select{margin-left:7px;border:1px solid var(--rm-border);background:#fff;border-radius:7px;padding:6px;color:#334155}.rm-table-scroll{width:100%;overflow-x:auto}.rm-table-scroll table{width:100%;min-width:1040px;border-collapse:collapse;font-size:12px}.rm-table-scroll th{text-align:left;background:#f8fafc;color:#475569;font-size:10px;letter-spacing:.04em;padding:11px 12px;white-space:nowrap;border-bottom:1px solid var(--rm-border)}.rm-table-scroll td{padding:11px 12px;border-bottom:1px solid #edf1f5;color:#334155;vertical-align:middle}.rm-link-button{border:0;background:none;padding:0;color:#1d4ed8;font:inherit;font-weight:700;cursor:pointer}.rm-status{display:inline-flex;align-items:center;gap:6px;border:1px solid;border-radius:99px;padding:4px 8px;font-size:10.5px;font-weight:700;white-space:nowrap}.rm-status i{width:6px;height:6px;border-radius:50%;background:currentColor}.rm-occupancy{min-width:115px;display:grid;gap:5px}.rm-occupancy>div{display:flex;justify-content:space-between;gap:7px;align-items:center}.rm-occupancy strong{font-size:11px;color:#334155;white-space:nowrap}.rm-occupancy span{font-size:10px;color:#64748b;white-space:nowrap}.rm-occupancy>i{height:5px;border-radius:6px;background:#e2e8f0;overflow:hidden}.rm-occupancy>i b{display:block;height:100%;background:#2563eb;border-radius:inherit}.rm-row-actions{display:flex;gap:2px;position:relative}.rm-row-actions>button,.rm-map-toolbar button,.rm-table-footer button{width:29px;height:29px;border:0;border-radius:7px;background:transparent;color:#64748b;display:grid;place-items:center;cursor:pointer}.rm-row-actions>button:hover,.rm-map-toolbar button:hover{background:#eff6ff;color:#1d4ed8}.rm-row-menu{position:absolute;z-index:5;right:0;top:31px;width:185px;padding:5px;background:white;border:1px solid var(--rm-border);box-shadow:0 12px 24px #0f172a1b;border-radius:9px}.rm-row-menu button{display:block;width:100%;border:0;background:none;text-align:left;padding:8px;border-radius:6px;font-size:12px;color:#334155;cursor:pointer}.rm-row-menu button:hover:not(:disabled){background:#eff6ff;color:#1d4ed8}.rm-row-menu button:disabled{color:#94a3b8;cursor:not-allowed}.rm-table-footer{display:flex;align-items:center;justify-content:space-between;padding:10px 15px;color:#64748b;font-size:11px}.rm-table-footer>div{display:flex;align-items:center;gap:9px}.rm-table-footer button:disabled{opacity:.35;cursor:not-allowed}.rm-empty{padding:40px 20px;display:grid;justify-items:center;text-align:center;gap:9px;color:#64748b}.rm-empty>span{width:44px;height:44px;border-radius:12px;background:#eff6ff;color:#2563eb;display:grid;place-items:center}.rm-empty strong{color:#102a56;font-size:15px}.rm-empty p{max-width:440px;margin:0 0 4px;font-size:12px;line-height:1.5}.rm-integration-note,.rm-inline-info{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:8px;background:#f8fafc;color:#64748b;font-size:11px}.rm-table-footer+.rm-integration-note{margin-top:12px}.rm-form-page{padding-bottom:90px}.rm-back-link{display:inline-flex;align-items:center;gap:7px;padding:0;border:0;background:none;color:#2563eb;font-size:12px;font-weight:650;cursor:pointer;margin-bottom:13px}.rm-title-row{display:flex;align-items:center;gap:20px}.rm-form-layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(285px,.9fr);align-items:start;gap:16px}.rm-form-main,.rm-side-stack{min-width:0}.rm-form-main>.rm-panel{padding:18px}.rm-section-head,.rm-panel-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:17px}.rm-section-head{justify-content:flex-start}.rm-section-icon{width:35px;height:35px;border-radius:9px;display:grid;place-items:center;flex-shrink:0;background:#eff6ff;color:#2563eb}.rm-section-head h2,.rm-panel-head h2,.rm-detail-body h2{font-size:15px;color:#102a56;margin:1px 0 4px}.rm-section-head p{font-size:11px;color:#64748b;margin:0}.rm-field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 13px}.rm-field-wide{grid-column:1/-1}.rm-trip-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.rm-trip-card{padding:13px;border:1px solid var(--rm-border);border-radius:10px;background:#fbfdff}.rm-toggle-line{display:flex;gap:9px;align-items:center;cursor:pointer}.rm-toggle-line input,.rm-days-grid input{accent-color:#2563eb}.rm-toggle-line span{display:grid;gap:3px}.rm-toggle-line strong{color:#102a56;font-size:12px}.rm-toggle-line small,.rm-days-head small{font-size:10.5px;color:#64748b}.rm-trip-fields{margin-top:14px;grid-template-columns:1fr}.rm-days-head{display:flex;align-items:center;justify-content:space-between;margin:17px 0 9px}.rm-days-head h3{font-size:12px;color:#102a56;margin:0 0 3px}.rm-days-head button{border:0;background:none;color:#2563eb;font-size:11px;font-weight:650;cursor:pointer}.rm-days-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.rm-days-grid label{border:1px solid var(--rm-border);border-radius:7px;padding:8px 5px;display:flex;justify-content:center;align-items:center;gap:5px;font-size:10px;color:#475569}.rm-error{display:block;color:#b91c1c;font-size:11px;margin-top:7px}.rm-warning-list{display:grid;gap:6px;margin-top:12px}.rm-warning-list div{display:flex;align-items:center;gap:8px;color:#9a3412;background:#fff7ed;border:1px solid #fed7aa;padding:8px 10px;border-radius:7px;font-size:11px}.rm-inline-info{margin-top:12px;background:#eff6ff;color:#1d4ed8}.rm-shortcuts{display:flex;gap:8px;flex-wrap:wrap;margin-top:13px}.rm-shortcuts button{display:inline-flex;align-items:center;gap:6px;padding:7px 9px;border:1px solid #dbeafe;background:#f8fbff;color:#1d4ed8;border-radius:7px;font-size:10.5px;font-weight:650;cursor:pointer}.rm-side-stack{display:grid;gap:13px}.rm-side-stack>.rm-panel{margin:0;padding:15px}.rm-panel-head{align-items:center;margin-bottom:13px}.rm-panel-head h2{margin-top:3px}.rm-icon-tile{background:#eff6ff;color:#2563eb}.rm-summary-title{font-size:16px;font-weight:750;color:#102a56;margin-bottom:11px}.rm-summary-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px;margin:0 0 13px}.rm-summary-grid div{min-width:0}.rm-summary-grid dt,.rm-vehicle-facts span{font-size:10px;color:#64748b;margin-bottom:3px}.rm-summary-grid dd{font-size:11px;font-weight:650;color:#334155;margin:0;overflow-wrap:anywhere}.rm-summary-wide{grid-column:1/-1}.rm-vehicle-hero{display:flex;align-items:center;gap:9px}.rm-vehicle-photo{width:44px;height:40px;border-radius:8px;display:grid;place-items:center;background:#eff6ff;color:#2563eb;overflow:hidden}.rm-vehicle-photo img{width:100%;height:100%;object-fit:cover}.rm-vehicle-hero>div:nth-child(2){display:grid;gap:2px;flex:1;min-width:0}.rm-vehicle-hero strong{font-size:12px;color:#102a56}.rm-vehicle-hero small{font-size:10px;color:#64748b}.rm-vehicle-facts{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-top:14px}.rm-vehicle-facts>div{display:grid;gap:3px}.rm-vehicle-facts strong{font-size:11px;color:#334155}.rm-vehicle-empty{padding:18px 5px 14px;display:grid;justify-items:center;gap:5px;color:#94a3b8}.rm-vehicle-empty span{font-size:12px;color:#475569;font-weight:650}.rm-vehicle-empty small{font-size:10px}.rm-panel-footnote{font-size:9.5px;color:#94a3b8;margin-top:12px}.rm-map{border:1px solid var(--rm-border);background:#fff;border-radius:12px;overflow:hidden;min-width:0}.rm-map-toolbar{height:39px;display:flex;align-items:center;justify-content:space-between;padding:0 8px 0 11px;border-bottom:1px solid var(--rm-border)}.rm-map-toolbar>span{display:flex;align-items:center;gap:6px;color:#334155;font-size:10px;font-weight:700}.rm-map-toolbar>div{display:flex}.rm-map-toolbar button{width:27px;height:27px}.rm-map-canvas{height:160px;position:relative;overflow:hidden;background:#f8fafc}.rm-map-grid{position:absolute;inset:0;background-image:linear-gradient(#dbe4f0 1px,transparent 1px),linear-gradient(90deg,#dbe4f0 1px,transparent 1px);background-size:28px 28px;opacity:.42}.rm-route-line{position:absolute;inset:0;width:100%;height:100%;overflow:visible;transition:transform .2s}.rm-route-line path{fill:none;stroke:#2563eb;stroke-width:4;stroke-linecap:round;stroke-dasharray:8 5}.rm-map-stop{fill:#fff;stroke:#2563eb;stroke-width:3}.rm-map-pin{position:absolute;z-index:1;display:grid;gap:4px;justify-items:center;max-width:110px}.rm-map-pin span{width:31px;height:31px;display:grid;place-items:center;background:#2563eb;color:#fff;border:3px solid white;border-radius:50%;box-shadow:0 2px 7px #0f172a24}.rm-map-pin small{background:#fff;border:1px solid var(--rm-border);border-radius:5px;padding:3px 5px;font-size:9px;color:#334155;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rm-map-start{left:5%;bottom:14%}.rm-map-end{right:5%;top:10%}.rm-map-mini-stop{position:absolute;left:calc(23% + var(--index,0)*8%);top:48%;z-index:1;width:19px;height:19px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#1d4ed8;border:2px solid #60a5fa;font-size:9px}.rm-map-empty{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:max-content;max-width:60%;text-align:center;font-size:10px;color:#64748b}.rm-map-caption{padding:8px 10px;display:flex;align-items:flex-start;gap:6px;font-size:9.5px;line-height:1.4;color:#64748b}.rm-map-expanded{position:fixed;z-index:1000;inset:8vh 7vw;background:#fff;box-shadow:0 20px 80px #0f172a5c}.rm-map-expanded .rm-map-canvas{height:calc(100% - 72px)}.rm-map-expanded:before{content:"";position:fixed;z-index:-1;inset:0;background:#0f172a88}.rm-sticky-actions{position:fixed;z-index:30;bottom:0;left:var(--sidebar-width,250px);right:0;min-height:65px;padding:10px 22px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:#fffffff2;backdrop-filter:blur(10px);border-top:1px solid var(--rm-border);box-shadow:0 -6px 18px #0f172a0a}.rm-sticky-actions>div{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.rm-sticky-actions>div:first-child{font-size:10px;color:#64748b}.rm-unsaved-dot{width:7px;height:7px;border-radius:50%;background:#f59e0b}.rm-detail-head{padding:17px;background:#fff;border:1px solid var(--rm-border);border-radius:12px;align-items:center}.rm-detail-title h1{margin:4px 0}.rm-detail-title>p{display:flex;align-items:center;gap:6px;margin:4px 0;color:#64748b;font-size:12px}.rm-route-code{font-size:10px;font-weight:800;letter-spacing:.09em;color:#2563eb}.rm-detail-actions{display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end}.rm-detail-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:13px 0}.rm-detail-stats>div{min-height:67px;background:#fff;border:1px solid var(--rm-border);border-radius:10px;padding:11px;display:flex;flex-direction:column;justify-content:space-between;gap:7px}.rm-detail-stats span{font-size:10px;color:#64748b}.rm-detail-stats strong{font-size:13px;color:#102a56}.rm-detail-tabs{display:flex;gap:3px;overflow-x:auto;border-bottom:1px solid var(--rm-border);margin-bottom:12px}.rm-detail-tabs button{flex:0 0 auto;border:0;border-bottom:2px solid transparent;background:none;padding:11px 13px;color:#64748b;font-size:11px;font-weight:650;cursor:pointer}.rm-detail-tabs button.active{border-color:#2563eb;color:#1d4ed8}.rm-detail-body{min-height:220px}.rm-detail-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.rm-detail-kpis>div{padding:12px;background:#f8fafc;border-radius:8px;display:grid;gap:6px}.rm-detail-kpis span{font-size:10px;color:#64748b}.rm-detail-kpis strong{font-size:12px;color:#102a56}.rm-detail-trip{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:16px;padding:12px;border-radius:8px;background:#f8fafc;font-size:11px}.rm-detail-trip span{color:#64748b}.rm-detail-trip strong{color:#102a56;margin-right:12px}.rm-detail-trip button,.rm-empty-inline button{border:0;background:none;color:#2563eb;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:5px;cursor:pointer}.rm-empty-inline{display:flex;align-items:center;justify-content:center;gap:10px;padding:24px;color:#64748b;font-size:11px}.rm-detail-body>.rm-map{max-width:760px}.rm-not-found{min-height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;color:#64748b}.rm-not-found h1{margin:0;color:#102a56}.rm-not-found p{font-size:13px}.rm-toast{position:fixed;right:20px;bottom:82px;background:#102a56;color:#fff;padding:11px 14px;border-radius:9px;box-shadow:0 8px 22px #0f172a2c;font-size:12px;display:flex;gap:8px;align-items:center;z-index:100}
    @media(max-width:1100px){.rm-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.rm-form-layout{grid-template-columns:minmax(0,1.4fr) minmax(260px,.85fr)}}
    @media(max-width:760px){.rm-page-header,.rm-detail-head{flex-direction:column;align-items:stretch}.rm-page-header .ps-btn{align-self:flex-start}.rm-metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.rm-metric{min-height:82px;padding:12px}.rm-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.rm-filter-grid>.ps-btn{width:100%}.rm-form-layout{grid-template-columns:1fr}.rm-side-stack{order:2}.rm-form-main{order:1}.rm-trip-grid{grid-template-columns:1fr}.rm-detail-actions{justify-content:flex-start}.rm-detail-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.rm-detail-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.rm-sticky-actions{left:0;padding:9px 12px;align-items:flex-start;flex-direction:column}.rm-sticky-actions>div:last-child{width:100%;justify-content:flex-end}.rm-form-page{padding-bottom:155px}.rm-days-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
    @media(max-width:460px){.rm-page-header h1,.rm-form-head h1,.rm-detail-head h1{font-size:23px}.rm-filter-grid{grid-template-columns:1fr}.rm-field-grid{grid-template-columns:1fr}.rm-field-wide{grid-column:auto}.rm-detail-stats{grid-template-columns:1fr 1fr}.rm-detail-kpis{grid-template-columns:1fr 1fr}.rm-table-top{align-items:flex-start;flex-direction:column}.rm-title-row{align-items:flex-start;flex-direction:column;gap:8px}}
    /* Local alignment with Vehicle Management's approved transport UI. */
    .route-page{color:var(--text);padding:0 0 24px}
    .route-page.rm-list-page{display:flex;flex-direction:column;gap:16px}
    .rm-page-header,.rm-form-head,.rm-detail-head{align-items:center;gap:12px;margin-bottom:0}
    .rm-page-header h1,.rm-form-head h1,.rm-detail-head h1{margin:0;color:var(--heading);font-size:24px;font-weight:700;line-height:1.25;letter-spacing:-.02em}
    .rm-page-header p,.rm-form-head p{margin:4px 0 0;color:var(--text-muted);font-size:13.5px}
    .rm-kicker{display:none}
    .rm-metrics{gap:12px;margin:0}
    .rm-metric{min-height:0;padding:14px 16px;border-radius:12px;box-shadow:none}
    .rm-metric span{gap:4px}.rm-metric small{font-size:12.5px;color:var(--text-muted);font-weight:500}.rm-metric strong{margin-top:4px;color:var(--heading);font-size:24px;line-height:1.2}
    .rm-metric i,.rm-icon-tile{width:42px;height:42px;border-radius:10px}
    .rm-panel{margin-bottom:0;border-radius:12px;box-shadow:none;padding:14px}
    .rm-filter-panel{padding:14px}
    .rm-filter-grid{grid-template-columns:minmax(190px,1.5fr) repeat(4,minmax(130px,1fr)) auto;gap:10px}
    .rm-field{gap:4px;color:var(--heading);font-size:12px;font-weight:600}
    .rm-field input,.rm-field textarea,.rm-field select{height:38px;box-sizing:border-box;font-weight:400}
    .rm-filter-grid>.ps-btn{height:38px;white-space:nowrap}
    .rm-table-panel{padding:0;overflow:hidden}
    .rm-table-top{padding:12px 16px;border-bottom:1px solid var(--border)}
    .rm-table-top h2{margin:0;color:var(--heading);font-size:14.5px;font-weight:700}
    .rm-table-top>span{font-size:12px;color:var(--text-muted)}
    .rm-table-scroll table{min-width:1120px;font-size:13px}
    .rm-table-scroll th{padding:11px 12px;background:#f8fafc;color:#475569;font-size:13px;font-weight:700;letter-spacing:0;border-bottom:1px solid var(--border)}
    .rm-table-scroll td{padding:10px 12px;border-bottom:1px solid var(--border);font-size:13px;font-weight:400;color:#334155}
    .rm-table-scroll tbody tr:last-child td{border-bottom:0}
    .rm-link-button{color:#1d4ed8;font-weight:600}
    .rm-status{gap:0;padding:2px 9px;border:1px solid;border-radius:999px;font-size:11px;font-weight:600}
    .rm-status i{display:none}
    .rm-occupancy{min-width:145px;gap:6px}
    .rm-occupancy>div{align-items:baseline;flex-wrap:wrap;justify-content:space-between;gap:3px 8px}
    .rm-occupancy strong{font-size:12px;color:var(--heading)}.rm-occupancy span{font-size:11px}
    .rm-occupancy>i{height:6px;background:#e2e8f0}.rm-occupancy>i b{background:#1d4ed8}
    .rm-row-actions{gap:4px}
    .rm-row-actions>button{width:29px;height:29px;border:1px solid var(--border);border-radius:6px;background:#fff;color:#334155}
    .rm-row-actions>button:hover{background:#eff6ff;border-color:#93c5fd;color:#1d4ed8}
    .rm-table-footer{min-height:48px;padding:8px 15px;border-top:1px solid var(--border);font-size:12px}
    .rm-pagination{display:flex;align-items:center;gap:8px}
    .rm-pagination label{display:flex;align-items:center;gap:6px;margin-right:5px;color:var(--text-muted)}
    .rm-pagination select{height:30px;padding:3px 8px;border:1px solid var(--border);border-radius:6px;background:#fff;color:var(--text);font:inherit}
    .rm-table-footer button{border:1px solid var(--border);border-radius:6px;background:#fff;color:#334155}
    .rm-table-footer button:hover:not(:disabled){background:#eff6ff;border-color:#93c5fd;color:#1d4ed8}
    .rm-detail-head{padding:16px;border:1px solid var(--border);border-radius:12px}
    .rm-detail-title>p{font-size:13px;color:var(--text-muted)}
    .rm-route-code{font-size:12px;color:#1d4ed8}
    .rm-detail-stats>div{border-radius:10px;padding:12px}.rm-detail-stats span{font-size:12px}.rm-detail-stats strong{font-size:14px;color:var(--heading)}
    .rm-detail-kpis>div{padding:13px;border:1px solid var(--border);border-radius:8px;background:#f8fafc}
    .rm-detail-kpis span{font-size:12px}.rm-detail-kpis strong{font-size:13px;color:var(--heading)}
    .rm-section-head h2,.rm-panel-head h2,.rm-detail-body h2{font-size:15px;color:var(--heading)}
    .rm-field-grid{gap:14px 13px}.rm-trip-card{background:#fff;border-color:var(--border)}
    .rm-summary-title{color:var(--heading)}.rm-summary-grid dd,.rm-vehicle-facts strong{font-size:12px}
    @media(max-width:1100px){.rm-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(max-width:760px){.rm-page-header,.rm-form-head,.rm-detail-head{align-items:flex-start}.rm-page-header h1,.rm-form-head h1,.rm-detail-head h1{font-size:24px}.rm-table-footer{align-items:flex-start;gap:10px;flex-wrap:wrap}.rm-pagination{flex-wrap:wrap}}
  `}</style>;
}
