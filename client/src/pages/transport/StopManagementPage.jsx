import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Bus, Check,
  ChevronDown, Clock3, Eye, GripVertical, MapPin, MapPinned, MoreVertical,
  Pencil, Plus, RotateCcw, Route as RouteIcon, Search, Trash2, UsersRound, X,
} from "lucide-react";
import { Button, Input, SearchableSelect, Textarea } from "../../components/ui/index.js";

const STOP_TYPES = ["Pickup Only", "Drop Only", "Pickup & Drop"];
const TRIP_TYPES = ["Pickup", "Drop"];
const initialStop = (route) => ({
  id: "", stopCode: "", stopName: "", sequence: "", stopType: "Pickup & Drop", address: "", landmark: "", area: "", pinCode: "",
  distanceKm: "", status: "Active", pickupTime: "", dropTime: "", dropSequence: "", waitingMinutes: "", latitude: "", longitude: "", instructions: "", remarks: "",
});
const display = (value) => value === null || value === undefined || value === "" ? "—" : value;
const formatTime = (value) => {
  if (!value) return "—";
  const match = String(value).match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? "PM" : "AM"}`;
};
const stopTypesForTrip = (trip) => trip === "Pickup" ? ["Pickup Only", "Pickup & Drop"] : ["Drop Only", "Pickup & Drop"];

function StopBadge({ status }) { return <span className={`sm-status ${status === "Inactive" ? "is-inactive" : "is-active"}`}>{status || "Active"}</span>; }

function Field({ label, required, hint, error, className = "", children }) {
  return <label className={`sm-field ${className}`}><span>{label}{required && <b> *</b>}</span>{children}{error && <small className="sm-error">{error}</small>}{hint && <small>{hint}</small>}</label>;
}

function RouteTimeline({ route, stops, trip, selectedId, onSelect }) {
  const ordered = trip === "Drop" ? [...stops].sort((a, b) => a.dropSequence && b.dropSequence ? Number(a.dropSequence) - Number(b.dropSequence) : a.dropSequence ? -1 : b.dropSequence ? 1 : Number(b.sequence || 0) - Number(a.sequence || 0)) : [...stops].sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0));
  const duration = trip === "Pickup" ? route?.morningDurationMinutes : route?.afternoonDurationMinutes;
  return <section className="sm-panel sm-timeline-panel">
    <div className="sm-panel-heading"><h2>Route Timeline</h2><RouteIcon size={18}/></div>
    <div className="sm-trip-tabs">{TRIP_TYPES.map((item) => <button key={item} className={trip === item ? "active" : ""} onClick={() => onSelect(item)}>{item === "Pickup" ? "Morning Pickup" : "Afternoon Drop"}</button>)}</div>
    <div className="sm-timeline">
      <div className="sm-timeline-item terminal"><span className="sm-marker"><Bus size={14}/></span><div><strong>{display(route?.startPoint || route?.startingPoint || "Starting point")}</strong><small>{trip === "Pickup" ? formatTime(route?.morningDeparture) : formatTime(route?.afternoonFinalDrop)} · Route start</small></div></div>
      {ordered.map((stop, index) => <button type="button" className={`sm-timeline-item ${selectedId === stop.id ? "selected" : ""}`} key={stop.id || `${stop.stopCode}-${index}`} onClick={() => onSelect(stop.id)}><span className="sm-marker sm-stop-marker">{stop.sequence || index + 1}</span><div><strong>{stop.stopName}</strong><small>{trip === "Pickup" ? formatTime(stop.pickupTime) : formatTime(stop.dropTime)} · {Number(stop.allocatedStudents || 0)} students</small></div></button>)}
      <div className="sm-timeline-item terminal"><span className="sm-marker school-marker"><MapPin size={14}/></span><div><strong>{display(route?.destination || route?.branchName || "School destination")}</strong><small>{trip === "Pickup" ? formatTime(route?.schoolArrival) : formatTime(route?.schoolDeparture)} · School</small></div></div>
      {!stops.length && <div className="sm-timeline-empty">No stops are configured for this route yet.</div>}
    </div>
    <div className="sm-timeline-foot"><span><MapPinned size={14}/>{stops.length} {stops.length === 1 ? "stop" : "stops"}</span><span><Clock3 size={14}/>{duration ? `${duration} min estimated` : "Journey duration unavailable"}</span></div>
  </section>;
}

export default function StopManagementPage({
  activeSchool = null, activeBranch = null, activeYear = null, academicYears = [], branches = [],
  vehicles = [], drivers = [], attendants = [], routeRecords = [], allStops = [], allocations = [], onStopsChange, user = null, permissions = null,
}) {
  void activeSchool; void user; void permissions;
  const navigate = useNavigate();
  const location = useLocation();
  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const routeContextId = query.get("routeId") || "";
  const routeContextName = query.get("routeName") || "";
  const [yearId, setYearId] = useState(activeYear?.id || "");
  const [branchId, setBranchId] = useState(activeBranch?.id || "");
  const [routeId, setRouteId] = useState(routeContextId);
  const [loadedRoute, setLoadedRoute] = useState(null);
  const [stops, setStops] = useState([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [drawer, setDrawer] = useState("");
  const [editingId, setEditingId] = useState("");
  const [viewingStop, setViewingStop] = useState(null);
  const [trip, setTrip] = useState("Pickup");
  const [form, setForm] = useState(() => initialStop(null));
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [reordering, setReordering] = useState(false);
  const [originalOrder, setOriginalOrder] = useState([]);
  const [draggedId, setDraggedId] = useState("");
  const [menuId, setMenuId] = useState("");

  const yearOptions = academicYears.map((year) => ({ value: year.id, label: year.name }));
  const branchOptions = branches.map((branch) => ({ value: branch.id, label: branch.name }));
  const availableRoutes = routeRecords.filter((route) => (!yearId || route.academicYearId === yearId) && (!branchId || route.branchId === branchId));
  const routeOptions = availableRoutes.map((route) => ({ value: route.id, label: `${route.routeCode || "Route"} · ${route.routeName || "Unnamed route"}`, subtitle: `${route.startPoint || route.startingPoint || "Start"} → ${route.destination || "School"}` }));
  if (routeContextId && routeContextName && !routeOptions.some((item) => item.value === routeContextId)) routeOptions.push({ value: routeContextId, label: routeContextName, subtitle: "Preselected route context" });
  const selectedRoute = loadedRoute?.id === routeId
    ? routeRecords.find((route) => route.id === routeId) || loadedRoute
    : null;
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedRoute?.vehicleId) || null;
  const selectedDriver = drivers.find((driver) => driver.id === selectedVehicle?.driverId || driver.staffId === selectedVehicle?.driverId) || null;
  const selectedAttendant = attendants.find((attendant) => attendant.id === selectedVehicle?.attendantId || attendant.staffId === selectedVehicle?.attendantId) || null;
  const filteredStops = useMemo(() => (reordering ? stops : stops.filter((stop) => {
    const term = search.trim().toLowerCase();
    if (term && !`${stop.stopName || ""} ${stop.stopCode || ""}`.toLowerCase().includes(term)) return false;
    if (typeFilter && stop.stopType !== typeFilter) return false;
    if (statusFilter && stop.status !== statusFilter) return false;
    return true;
  })), [stops, search, typeFilter, statusFilter, reordering]);
  const activeCount = stops.filter((stop) => stop.status === "Active").length;
  const inactiveCount = stops.filter((stop) => stop.status === "Inactive").length;
  const allocatedCount = selectedRoute ? allocations.filter((allocation) => allocation.routeId === selectedRoute.id && ["", "active", "allocated", "confirmed"].includes(String(allocation.status || "").toLowerCase())).length : 0;
  const selectedStopId = drawer === "details" ? viewingStop?.id : "";
  const canPickup = form.stopType !== "Drop Only";
  const canDrop = form.stopType !== "Pickup Only";
  const pickupOrder = [...stops].filter((stop) => stop.stopType !== "Drop Only").sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0));
  const dropOrder = [...stops].filter((stop) => stop.stopType !== "Pickup Only").sort((a, b) => a.dropSequence && b.dropSequence ? Number(a.dropSequence) - Number(b.dropSequence) : a.dropSequence ? -1 : b.dropSequence ? 1 : Number(b.sequence || 0) - Number(a.sequence || 0));
  const timingConflict = pickupOrder.some((stop, index) => index > 0 && stop.pickupTime && pickupOrder[index - 1].pickupTime && stop.pickupTime < pickupOrder[index - 1].pickupTime) || dropOrder.some((stop, index) => index > 0 && stop.dropTime && dropOrder[index - 1].dropTime && stop.dropTime < dropOrder[index - 1].dropTime);

  function resetFilters() { setSearch(""); setTypeFilter(""); setStatusFilter(""); }
  function loadRoute() {
    const route = routeRecords.find((item) => item.id === routeId) || (routeContextName && routeId === routeContextId ? { id: routeContextId, routeName: routeContextName, routeCode: "", branchId, academicYearId: yearId, branchName: activeBranch?.name || "", destination: activeBranch?.name || "", stops: [] } : null);
    if (!routeId) { setNotice("Select a route before loading its stops."); return; }
    if (!route) { setLoadedRoute(null); setStops([]); setNotice("That route is not available in the selected school, branch, and academic year."); return; }
    setLoadedRoute(route);
    setStops([...allStops.filter((stop) => stop.routeId === routeId)].sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0)));
    setReordering(false); setDraggedId(""); setNotice("");
  }
  function resetRouteSelection() { setYearId(activeYear?.id || ""); setBranchId(activeBranch?.id || ""); setRouteId(""); setLoadedRoute(null); setStops([]); setReordering(false); setNotice(""); }
  function openAdd() { if (!selectedRoute) { setNotice("Load a route before adding a stop."); return; } setForm({ ...initialStop(selectedRoute), sequence: String(stops.length + 1) }); setEditingId(""); setErrors({}); setDrawer("form"); }
  function openEdit(stop) { setForm({ ...initialStop(selectedRoute), ...stop }); setEditingId(stop.id); setErrors({}); setDrawer("form"); setMenuId(""); }
  function setValue(key, value) { setForm((current) => ({ ...current, [key]: value })); }
  function saveRouteStops(next) {
    setStops(next);
    if (selectedRoute?.id) onStopsChange?.((current) => [...current.filter((stop) => stop.routeId !== selectedRoute.id), ...next.map((stop) => ({ ...stop, routeId: selectedRoute.id }))]);
  }
  function validateStop() {
    const next = {};
    if (!selectedRoute) next.route = "Select and load a route first.";
    if (!form.stopName.trim()) next.stopName = "Stop name is required.";
    if (!form.sequence || !Number.isInteger(Number(form.sequence)) || Number(form.sequence) < 1) next.sequence = "Enter a whole sequence number greater than zero.";
    if (!form.stopType) next.stopType = "Select a stop type.";
    if (canPickup && !form.pickupTime) next.pickupTime = "Morning pickup time is required for this stop type.";
    if (canDrop && !form.dropTime) next.dropTime = "Afternoon drop time is required for this stop type.";
    if (form.distanceKm !== "" && (!Number.isFinite(Number(form.distanceKm)) || Number(form.distanceKm) < 0)) next.distanceKm = "Enter a valid non-negative distance.";
    if (form.waitingMinutes !== "" && (!Number.isInteger(Number(form.waitingMinutes)) || Number(form.waitingMinutes) < 0)) next.waitingMinutes = "Enter a whole non-negative waiting duration.";
    if (form.dropSequence && (!Number.isInteger(Number(form.dropSequence)) || Number(form.dropSequence) < 1)) next.dropSequence = "Drop sequence must be a whole number greater than zero.";
    if (form.pinCode && !/^\d{6}$/.test(String(form.pinCode).trim())) next.pinCode = "Enter a 6-digit PIN code.";
    if (form.latitude !== "" && (!Number.isFinite(Number(form.latitude)) || Number(form.latitude) < -90 || Number(form.latitude) > 90)) next.latitude = "Latitude must be between -90 and 90.";
    if (form.longitude !== "" && (!Number.isFinite(Number(form.longitude)) || Number(form.longitude) < -180 || Number(form.longitude) > 180)) next.longitude = "Longitude must be between -180 and 180.";
    const direction = form.stopType;
    if (stops.some((stop) => stop.id !== editingId && Number(stop.sequence) === Number(form.sequence) && (stop.stopType === direction || stop.stopType === "Pickup & Drop" || direction === "Pickup & Drop"))) next.sequence = "That sequence number is already used for an overlapping trip direction.";
    if (canDrop && form.dropSequence && stops.some((stop) => stop.id !== editingId && stop.stopType !== "Pickup Only" && Number(stop.dropSequence) === Number(form.dropSequence))) next.dropSequence = "That drop sequence number is already in use.";
    if (canPickup && form.pickupTime && selectedRoute?.morningDeparture && form.pickupTime < selectedRoute.morningDeparture) next.pickupTime = "Pickup time must be at or after the route departure.";
    if (canPickup && form.pickupTime && selectedRoute?.schoolArrival && form.pickupTime > selectedRoute.schoolArrival) next.pickupTime = "Pickup time must be before school arrival.";
    if (canDrop && form.dropTime && selectedRoute?.schoolDeparture && form.dropTime < selectedRoute.schoolDeparture) next.dropTime = "Drop time must be at or after school departure.";
    if (canDrop && form.dropTime && selectedRoute?.afternoonFinalDrop && form.dropTime > selectedRoute.afternoonFinalDrop) next.dropTime = "Drop time must be before the final drop time.";
    const orderedForTrip = [...stops.filter((stop) => stop.id !== editingId), { ...form, id: editingId || "new", sequence: Number(form.sequence), dropSequence: Number(form.dropSequence) || undefined }];
    const pickupStops = orderedForTrip.filter((stop) => stop.stopType !== "Drop Only").sort((a, b) => Number(a.sequence) - Number(b.sequence));
    if (pickupStops.some((stop, index) => index > 0 && stop.pickupTime && pickupStops[index - 1].pickupTime && stop.pickupTime < pickupStops[index - 1].pickupTime)) next.pickupTime = "Pickup times must follow the configured stop sequence.";
    const dropStops = orderedForTrip.filter((stop) => stop.stopType !== "Pickup Only").sort((a, b) => a.dropSequence && b.dropSequence ? Number(a.dropSequence) - Number(b.dropSequence) : a.dropSequence ? -1 : b.dropSequence ? 1 : Number(b.sequence) - Number(a.sequence));
    if (dropStops.some((stop, index) => index > 0 && stop.dropTime && dropStops[index - 1].dropTime && stop.dropTime < dropStops[index - 1].dropTime)) next.dropTime = "Drop times must follow the configured drop sequence.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }
  function saveStop(event) {
    event.preventDefault();
    if (!validateStop()) return;
    const record = { ...form, id: editingId || `stop-${Date.now()}`, stopCode: form.stopCode || `${selectedRoute?.routeCode || "ST"}-S${String(form.sequence).padStart(2, "0")}`, sequence: Number(form.sequence), dropSequence: form.dropSequence ? Number(form.dropSequence) : undefined, distanceKm: form.distanceKm === "" ? "" : Number(form.distanceKm), waitingMinutes: form.waitingMinutes === "" ? "" : Number(form.waitingMinutes), routeId: selectedRoute?.id, routeName: selectedRoute?.routeName, schoolId: activeSchool?.id || "school-default", branchId: selectedRoute?.branchId || activeBranch?.id || "branch-default", academicYearId: selectedRoute?.academicYearId || activeYear?.id || "year-default" };
    saveRouteStops([...stops.filter((stop) => stop.id !== record.id), record].sort((a, b) => Number(a.sequence) - Number(b.sequence)));
    setDrawer(""); setNotice(editingId ? "Stop updated." : "Stop added.");
  }
  function moveStop(index, amount) {
    const next = [...stops]; const target = index + amount;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setStops(next.map((stop, position) => ({ ...stop, sequence: position + 1 })));
  }
  function beginReorder() { setOriginalOrder([...stops]); setReordering(true); }
  function resetOrder() { setStops([...originalOrder]); setReordering(false); setDraggedId(""); }
  function saveOrder() { saveRouteStops(stops); setReordering(false); setNotice("Stop order saved."); }
  function removeStop(stop) {
    if (Number(stop.allocatedStudents || 0) > 0 && !window.confirm(`${stop.stopName} has allocated students. Remove the stop preview? Student allocations will not be changed.`)) return;
    saveRouteStops(stops.filter((item) => item.id !== stop.id).map((item, index) => ({ ...item, sequence: index + 1 })));
    setMenuId("");
    setNotice(`${stop.stopName} removed from this route.`);
  }
  function toggleStopStatus(stop) {
    saveRouteStops(stops.map((item) => item.id === stop.id ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" } : item));
    setMenuId("");
    setNotice(`${stop.stopName} ${stop.status === "Active" ? "deactivated" : "activated"}.`);
  }
  function openAllocation(stop) {
    const params = new URLSearchParams();
    if (selectedRoute?.id) params.set("routeId", selectedRoute.id);
    if (selectedRoute?.routeName) params.set("routeName", selectedRoute.routeName);
    if (stop?.id) params.set("stopId", stop.id);
    if (stop?.stopName) params.set("stopName", stop.stopName);
    navigate(`/workspace/transport/student-allocation?${params.toString()}`);
  }
  function resetForm() { setForm({ ...initialStop(selectedRoute), sequence: String(stops.length + 1) }); setErrors({}); }
  function useDemoCoordinates() {
    const sequence = Math.max(1, Number(form.sequence) || 1);
    setForm((current) => ({ ...current, latitude: (18.5204 + sequence * 0.0041).toFixed(6), longitude: (73.8567 + sequence * 0.0033).toFixed(6) }));
    setErrors((current) => ({ ...current, latitude: undefined, longitude: undefined }));
  }
  function dragDrop(targetId) {
    if (!draggedId || draggedId === targetId) return;
    const next = [...stops]; const from = next.findIndex((item) => item.id === draggedId); const to = next.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0) return;
    const [item] = next.splice(from, 1); next.splice(to, 0, item);
    setStops(next.map((stop, index) => ({ ...stop, sequence: index + 1 }))); setDraggedId("");
  }

  const pageStyle = <style>{`
    .stop-management{--sm-navy:#102a56;--sm-blue:#2563eb;--sm-border:#e2e8f0;--sm-muted:#64748b;color:#1e293b;max-width:1500px;margin:0 auto;padding:22px 24px 52px;font-size:13px}.stop-management *{box-sizing:border-box}.sm-page-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:20px}.sm-kicker{display:block;font-size:10px;letter-spacing:.12em;font-weight:800;color:#2563eb}.sm-page-head h1{font-size:28px;line-height:1.2;letter-spacing:-.035em;color:var(--sm-navy);margin:6px 0}.sm-page-head p{margin:0;color:#64748b;font-size:13px}.sm-selector{display:grid;grid-template-columns:1fr 1fr 1.5fr auto auto;gap:10px;align-items:end;padding:14px;background:#fff;border:1px solid var(--sm-border);border-radius:12px;margin-bottom:14px}.sm-field{min-width:0;display:grid;gap:6px;color:#334155;font-size:11px;font-weight:650}.sm-field>span b{color:#dc2626}.sm-field>small{font-size:10px;font-weight:450;color:#94a3b8}.sm-field .sm-error,.sm-error{color:#dc2626;font-weight:600}.sm-selector select,.sm-filter select{height:37px;border:1px solid #dbe3ef;border-radius:7px;padding:0 10px;background:#fff;color:#334155;min-width:0}.sm-notice{padding:10px 12px;background:#eff6ff;border:1px solid #bfdbfe;color:#1d4ed8;border-radius:8px;margin-bottom:12px;display:flex;align-items:center;gap:8px}.sm-route-card{background:#fff;border:1px solid var(--sm-border);border-radius:12px;padding:15px 17px;margin-bottom:14px}.sm-panel-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:13px;color:#2563eb}.sm-panel-heading h2{color:var(--sm-navy);font-size:15px;margin:4px 0 0}.sm-route-facts{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:14px}.sm-route-facts>div{min-width:0;display:grid;gap:4px}.sm-route-facts span{font-size:10px;color:#94a3b8}.sm-route-facts strong{font-size:11px;color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sm-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}.sm-summary-card{background:#fff;border:1px solid var(--sm-border);border-radius:11px;padding:13px 15px;display:flex;align-items:center;justify-content:space-between;min-height:75px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}.sm-summary-card:hover{transform:translateY(-2px);border-color:#93c5fd;box-shadow:0 8px 18px rgba(29,78,216,.10)}.sm-summary-card span{display:block;color:#64748b;font-size:11px}.sm-summary-card strong{display:block;color:var(--sm-navy);font-size:23px;margin-top:4px}.sm-summary-card i{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-style:normal}.sm-summary-card.blue i{background:#eff6ff;color:#2563eb}.sm-summary-card.green i{background:#ecfdf5;color:#16a34a}.sm-summary-card.purple i{background:#f5f3ff;color:#7c3aed}.sm-summary-card.orange i{background:#fff7ed;color:#ea580c}.sm-content-grid{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(290px,1fr);gap:14px;align-items:start}.sm-panel{background:#fff;border:1px solid var(--sm-border);border-radius:12px;padding:15px;min-width:0}.sm-table-panel{padding:0;overflow:visible}.sm-table-heading{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 15px 12px}.sm-table-heading h2{margin:0;color:var(--sm-navy);font-size:15px}.sm-table-actions{display:flex;gap:7px;flex-wrap:wrap}.sm-filter{padding:10px 14px;display:grid;grid-template-columns:minmax(150px,1fr) 175px 130px auto;gap:8px;border-top:1px solid #f1f5f9;border-bottom:1px solid var(--sm-border)}.sm-search{position:relative}.sm-search svg{position:absolute;left:10px;top:11px;color:#94a3b8}.sm-search input{width:100%;height:37px;padding:0 10px 0 32px;border:1px solid #dbe3ef;border-radius:7px;outline-color:#93c5fd}.sm-table-wrap{overflow-x:auto} .sm-table{width:100%;border-collapse:collapse;white-space:nowrap}.sm-table th{height:37px;background:#f8fafc;text-align:left;color:#64748b;font-size:9px;letter-spacing:.07em;padding:0 9px;border-bottom:1px solid var(--sm-border)}.sm-table td{height:51px;padding:7px 9px;border-bottom:1px solid #f1f5f9;font-size:11px;color:#475569}.sm-table td:first-child,.sm-table th:first-child{padding-left:14px}.sm-table tr:last-child td{border-bottom:0}.sm-status{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:99px;font-size:9px;font-weight:750}.sm-status i{width:5px;height:5px;border-radius:50%;background:currentColor}.sm-status.is-active{background:#ecfdf5;color:#15803d}.sm-status.is-inactive{background:#f1f5f9;color:#64748b}.sm-row-action{position:relative;display:flex;align-items:center;gap:3px}.sm-row-action>button,.sm-table button.icon{border:0;background:transparent;color:#64748b;width:27px;height:27px;border-radius:6px;display:inline-grid;place-items:center;cursor:pointer}.sm-row-action>button:hover,.sm-table button.icon:hover{background:#eff6ff;color:#2563eb}.sm-action-menu{position:absolute;right:0;top:28px;z-index:5;width:170px;padding:5px;background:#fff;border:1px solid var(--sm-border);box-shadow:0 10px 25px #0f172a1a;border-radius:8px;display:grid}.sm-action-menu button{border:0;background:#fff;text-align:left;padding:8px;border-radius:5px;color:#334155;font-size:11px;cursor:pointer}.sm-action-menu button:hover{background:#f8fafc}.sm-action-menu button:disabled{opacity:.4;cursor:not-allowed}.sm-empty{padding:38px 22px;text-align:center;display:grid;justify-items:center;gap:8px;color:#64748b}.sm-empty>span{width:42px;height:42px;border-radius:12px;background:#eff6ff;color:#2563eb;display:grid;place-items:center}.sm-empty strong{color:#334155}.sm-empty p{max-width:420px;font-size:11px;line-height:1.5;margin:0}.sm-timeline-panel{position:sticky;top:14px}.sm-trip-tabs{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid var(--sm-border);margin-bottom:10px}.sm-trip-tabs button{border:0;border-bottom:2px solid transparent;background:none;padding:9px 2px;font-size:10px;color:#64748b;cursor:pointer}.sm-trip-tabs button.active{border-color:#2563eb;color:#1d4ed8;font-weight:750}.sm-timeline{position:relative;padding:8px 0 4px 4px;max-height:520px;overflow:auto}.sm-timeline:before{content:"";position:absolute;left:15px;top:25px;bottom:27px;width:2px;background:#dbeafe}.sm-timeline-item{position:relative;z-index:1;width:100%;display:flex;align-items:flex-start;gap:11px;text-align:left;border:0;background:transparent;padding:6px 7px;margin:1px 0;border-radius:8px;color:#334155}.sm-timeline-item.selected{background:#eff6ff}.sm-timeline-item>div{display:grid;gap:3px;padding-top:2px;min-width:0}.sm-timeline-item strong{font-size:11px;overflow:hidden;text-overflow:ellipsis}.sm-timeline-item small{font-size:9px;color:#94a3b8}.sm-marker{flex:0 0 23px;width:23px;height:23px;border-radius:50%;display:grid;place-items:center;background:#2563eb;border:2px solid white;box-shadow:0 0 0 1px #93c5fd;color:white;font-size:9px}.sm-stop-marker{background:#fff;color:#2563eb;font-weight:800}.school-marker{background:#16a34a;box-shadow:0 0 0 1px #86efac}.sm-timeline-empty{margin:12px 6px 12px 36px;border:1px dashed #cbd5e1;border-radius:8px;padding:13px;color:#94a3b8;font-size:10px}.sm-timeline-foot{border-top:1px solid #f1f5f9;padding-top:11px;display:flex;justify-content:space-between;gap:8px;color:#64748b;font-size:9px}.sm-timeline-foot span{display:flex;align-items:center;gap:5px}.sm-drawer-backdrop{position:fixed;z-index:80;inset:0;background:#0f172a55;display:flex;justify-content:flex-end}.sm-drawer{width:min(640px,100vw);height:100%;background:#f8fafc;box-shadow:-15px 0 45px #0f172a25;display:flex;flex-direction:column;animation:sm-slide-in .2s ease-out}.sm-drawer-head{display:flex;justify-content:space-between;align-items:flex-start;padding:17px 19px;background:#fff;border-bottom:1px solid var(--sm-border)}.sm-drawer-head h2{font-size:18px;color:var(--sm-navy);margin:0}.sm-drawer-head p{font-size:11px;color:#64748b;margin:5px 0 0}.sm-drawer-head>button{border:0;background:#f1f5f9;color:#475569;width:31px;height:31px;border-radius:8px;display:grid;place-items:center;cursor:pointer}.sm-drawer-body{padding:14px 18px;overflow:auto;display:grid;gap:12px}.sm-form-section{background:#fff;border:1px solid var(--sm-border);border-radius:10px;padding:13px}.sm-form-section h3{font-size:12px;color:var(--sm-navy);margin:0 0 10px}.sm-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sm-form-grid .full{grid-column:1/-1}.sm-form-grid input,.sm-form-grid select,.sm-form-grid textarea{width:100%;min-width:0}.sm-form-grid input,.sm-form-grid select{height:36px;border:1px solid #dbe3ef;border-radius:7px;padding:0 9px;color:#334155;background:white}.sm-form-grid textarea{border:1px solid #dbe3ef;border-radius:7px;padding:9px}.sm-location-placeholder{padding:11px;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:10px}.sm-location-placeholder small{display:block;font-size:9px;color:#94a3b8;margin-top:4px}.sm-drawer-foot{display:flex;justify-content:space-between;gap:8px;padding:12px 18px;background:#fff;border-top:1px solid var(--sm-border)}.sm-drawer-foot>div{display:flex;gap:7px}.sm-detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}.sm-detail-grid>div{padding:10px;border-radius:8px;background:#f8fafc;display:grid;gap:4px;min-width:0}.sm-detail-grid span{font-size:9px;color:#94a3b8}.sm-detail-grid strong{font-size:11px;color:#334155;overflow-wrap:anywhere}.sm-dragging{opacity:.4}.sm-reorder-note{display:flex;gap:7px;align-items:center;padding:8px 11px;background:#fffbeb;color:#a16207;font-size:10px;border-bottom:1px solid #fde68a}.sm-remove-warning{display:flex;gap:8px;padding:10px;background:#fff7ed;color:#c2410c;font-size:10px;border-radius:8px}.sm-mobile-map-placeholder{min-height:130px;display:grid;place-items:center;text-align:center;color:#64748b;background:linear-gradient(135deg,#f8fafc,#eff6ff);border:1px dashed #bfdbfe;border-radius:9px;padding:20px;font-size:10px}.sm-toast{position:fixed;z-index:90;right:20px;bottom:20px;padding:10px 14px;background:var(--sm-navy);color:white;border-radius:8px;box-shadow:0 6px 22px #0f172a2a;font-size:11px}@keyframes sm-slide-in{from{transform:translateX(25px);opacity:.7}to{transform:translateX(0);opacity:1}}@media(max-width:1100px){.sm-route-facts{grid-template-columns:repeat(4,minmax(0,1fr))}.sm-selector{grid-template-columns:1fr 1fr 1.4fr}.sm-content-grid{grid-template-columns:minmax(0,1.4fr) minmax(270px,1fr)}}@media(max-width:800px){.stop-management{padding:16px 12px 40px}.sm-page-head{align-items:flex-start}.sm-page-head h1{font-size:24px}.sm-selector{grid-template-columns:1fr 1fr}.sm-selector>.sm-field:nth-child(3){grid-column:1/-1}.sm-content-grid{grid-template-columns:1fr}.sm-timeline-panel{position:static}.sm-filter{grid-template-columns:1fr 1fr}.sm-filter .sm-search{grid-column:1/-1}.sm-route-facts{grid-template-columns:repeat(2,minmax(0,1fr))}.sm-table-heading{align-items:flex-start;flex-direction:column}.sm-drawer{width:min(570px,100vw)}}@media(max-width:520px){.sm-page-head{flex-direction:column;align-items:stretch}.sm-page-head>.ui-button{align-self:flex-start}.sm-selector{grid-template-columns:1fr}.sm-selector>.sm-field:nth-child(3){grid-column:auto}.sm-summary{grid-template-columns:1fr 1fr;gap:8px}.sm-summary-card{padding:10px;min-height:67px}.sm-summary-card strong{font-size:20px}.sm-filter{grid-template-columns:1fr}.sm-filter .sm-search{grid-column:auto}.sm-form-grid{grid-template-columns:1fr}.sm-form-grid .full{grid-column:auto}.sm-route-facts{grid-template-columns:1fr 1fr}.sm-drawer-foot{padding:10px;flex-wrap:wrap}.sm-drawer-foot>div{margin-left:auto}.sm-timeline-foot{flex-direction:column}}
  `}</style>;

  return <main className="stop-management">{pageStyle}<style>{`
    .stop-management{display:flex;flex-direction:column;gap:16px;width:100%;max-width:none;margin:0;padding:0 0 24px;color:var(--text,#334155);font-size:13px}
    .sm-page-head{align-items:center;gap:12px;margin:0}
    .sm-page-head h1{margin:0;color:var(--heading,#102a56);font-size:24px;font-weight:700;line-height:1.25;letter-spacing:-.02em}
    .sm-page-head p{margin:4px 0 0;color:var(--text-muted,#64748b);font-size:13.5px}
    .sm-selector{grid-template-columns:minmax(150px,1fr) minmax(150px,1fr) minmax(220px,1.5fr) auto auto;gap:10px;align-items:end;margin:0;padding:14px;border-color:var(--border,#e2e8f0);border-radius:12px}
    .sm-field,.sm-filter-field{gap:4px;color:var(--heading,#334155);font-size:12px;font-weight:600}
    .sm-selector input,.sm-selector select,.sm-filter select{height:38px;min-width:0;box-sizing:border-box;font-weight:400}
    .sm-selector .ui-input,.sm-selector input{font-weight:400}
    .sm-selector>.ps-btn{height:38px;white-space:nowrap}
    .sm-notice{margin:0;padding:10px 12px;border-radius:8px;font-size:13px}
    .sm-route-card{margin:0;padding:14px 16px;border-color:var(--border,#e2e8f0);border-radius:12px}
    .sm-panel-heading{margin:0 0 13px;color:#2563eb}
    .sm-panel-heading h2{margin:0;color:var(--heading,#102a56);font-size:15px;font-weight:700}
    .sm-route-facts{grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 18px}
    .sm-route-facts>div{gap:4px}
    .sm-route-facts span{font-size:12px;color:var(--text-muted,#64748b)}
    .sm-route-facts strong{font-size:13px;font-weight:600;color:var(--heading,#334155);white-space:normal;overflow-wrap:anywhere}
    .sm-summary{gap:12px;margin:0}
    .sm-summary-card{min-height:76px;padding:14px 16px;border-radius:12px;border-color:var(--border,#e2e8f0)}
    .sm-summary-card span{font-size:12.5px;font-weight:500;color:var(--text-muted,#64748b)}
    .sm-summary-card strong{font-size:24px;line-height:1.2;font-weight:700;margin-top:4px;color:var(--heading,#102a56)}
    .sm-summary-card i{width:42px;height:42px;border-radius:10px}
    .sm-summary-card i svg{width:20px;height:20px}
    .sm-summary-card.blue strong{color:#1d4ed8}.sm-summary-card.green strong{color:#047857}.sm-summary-card.purple strong{color:#7c3aed}.sm-summary-card.orange strong{color:#c2410c}
    .sm-content-grid{grid-template-columns:minmax(0,2.33fr) minmax(300px,1fr);gap:16px;align-items:start}
    .sm-panel{border-color:var(--border,#e2e8f0);border-radius:12px}
    .sm-table-panel{padding:0;overflow:hidden}
    .sm-table-heading{min-height:48px;padding:12px 16px;border-bottom:1px solid var(--border,#e2e8f0)}
    .sm-table-title{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
    .sm-table-heading h2{font-size:14.5px;font-weight:700;color:var(--heading,#102a56)}
    .sm-table-title>span{font-size:12px;color:var(--text-muted,#64748b)}
    .sm-table-actions{gap:7px}
    .sm-filter{grid-template-columns:minmax(190px,1fr) minmax(140px,175px) minmax(120px,130px) auto;gap:10px;align-items:end;padding:12px 14px;border-top:0;border-bottom:1px solid var(--border,#e2e8f0)}
    .sm-filter-field{display:grid;min-width:0}
    .sm-filter-field>span{line-height:1.3}
    .sm-filter select,.sm-search input{height:38px;border-color:var(--border,#dbe3ef);border-radius:7px;background:#fff;color:#334155;font-size:13px;font-weight:400}
    .sm-search svg{top:12px}
    .sm-table-wrap{width:100%;overflow-x:auto}
    .sm-table{min-width:1080px;white-space:nowrap;font-size:13px}
    .sm-table th{height:42px;padding:11px 12px;background:#f8fafc;border-bottom:1px solid var(--border,#e2e8f0);color:#475569;font-size:13px;font-weight:700;letter-spacing:0}
    .sm-table td{height:49px;padding:10px 12px;border-bottom:1px solid var(--border,#e2e8f0);color:#334155;font-size:13px;font-weight:400}
    .sm-table td:first-child,.sm-table th:first-child{padding-left:14px}
    .sm-table th:last-child,.sm-table td:last-child{padding-right:14px}
    .sm-table tbody tr{transition:background-color .14s ease}
    .sm-table tbody tr:hover{background:#f8fafc}
    .sm-table td strong{font-weight:600;color:var(--heading,#334155)}
    .sm-status{gap:0;padding:2px 9px;border:1px solid transparent;border-radius:999px;font-size:11px;font-weight:600}
    .sm-status i{display:none}
    .sm-status.is-active{background:#dcfce7;color:#15803d;border-color:#bbf7d0}
    .sm-status.is-inactive{background:#f1f5f9;color:#64748b;border-color:#cbd5e1}
    .sm-row-action{gap:4px}
    .sm-row-action>button,.sm-table button.icon{width:29px;height:29px;border:1px solid var(--border,#e2e8f0);border-radius:6px;background:#fff;color:#334155}
    .sm-row-action>button:hover,.sm-table button.icon:hover{border-color:#93c5fd;background:#eff6ff;color:#1d4ed8}
    .sm-row-action>button:disabled{opacity:.4;cursor:not-allowed}
    .sm-action-menu{top:32px;border-color:var(--border,#e2e8f0);border-radius:9px}
    .sm-action-menu button{font-size:12px}
    .sm-empty{padding:42px 22px}.sm-empty p{font-size:13px}
    .sm-timeline-panel{position:sticky;top:14px;padding:16px}
    .sm-timeline-panel .sm-panel-heading{margin-bottom:12px}
    .sm-trip-tabs{margin-bottom:13px;border-bottom-color:var(--border,#e2e8f0)}
    .sm-trip-tabs button{padding:10px 4px;font-size:13px;font-weight:600;color:#64748b}
    .sm-trip-tabs button.active{border-bottom:2px solid #2563eb;color:#1d4ed8}
    .sm-timeline{max-height:520px;padding:8px 0 8px 4px}
    .sm-timeline:before{left:15px;background:#bfdbfe}
    .sm-timeline-item{gap:12px;padding:9px 8px;margin:2px 0;border-radius:8px}
    .sm-timeline-item>div{gap:4px;padding-top:2px}
    .sm-timeline-item strong{font-size:13px;font-weight:600;color:#1e293b;white-space:normal}
    .sm-timeline-item small{font-size:12px;line-height:1.4;color:#64748b}
    .sm-marker{flex-basis:27px;width:27px;height:27px;font-size:11px}
    .sm-marker svg{width:15px;height:15px}
    .sm-timeline-empty{margin:12px 6px 12px 40px;font-size:12px;color:#64748b}
    .sm-timeline-foot{padding-top:12px;font-size:12px;color:#475569}
    .sm-timeline-foot span{gap:6px}
    .sm-drawer{background:#f8fafc}
    .sm-drawer-head{padding:18px 20px}
    .sm-drawer-head h2{font-size:20px;color:var(--heading,#102a56)}
    .sm-drawer-head p{font-size:13px;color:var(--text-muted,#64748b)}
    .sm-drawer-body{padding:16px 20px;gap:14px}
    .sm-form-section{padding:15px;border-color:var(--border,#e2e8f0);border-radius:10px}
    .sm-form-section h3{font-size:14px;font-weight:700;margin:0 0 12px;color:var(--heading,#102a56)}
    .sm-form-grid{gap:12px}
    .sm-form-grid input,.sm-form-grid select{height:38px;border-color:var(--border,#dbe3ef);font-size:13px}
    .sm-form-grid textarea{font-size:13px}
    .sm-field{font-size:12px}
    .sm-field>small{font-size:11px;color:var(--text-muted,#64748b)}
    .sm-field .sm-error,.sm-error{font-size:11px;color:#b91c1c}
    .sm-location-placeholder small{font-size:11px;color:#64748b}
    .sm-drawer-foot{position:sticky;bottom:0;padding:12px 20px;box-shadow:0 -4px 12px #0f172a0a}
    .sm-detail-grid{gap:12px}
    .sm-detail-grid>div{padding:12px;border:1px solid var(--border,#e2e8f0);background:#f8fafc}
    .sm-detail-grid span{font-size:12px;color:var(--text-muted,#64748b)}
    .sm-detail-grid strong{font-size:13px;font-weight:600;color:var(--heading,#334155)}
    .sm-reorder-note{font-size:12px;padding:9px 14px}
    .sm-remove-warning{padding:10px 14px;font-size:12px}
    @media(max-width:1100px){.sm-route-facts{grid-template-columns:repeat(4,minmax(0,1fr))}.sm-selector{grid-template-columns:repeat(3,minmax(0,1fr))}.sm-selector>.ps-btn{width:100%}.sm-content-grid{grid-template-columns:minmax(0,2fr) minmax(280px,1fr)}}
    @media(max-width:800px){.stop-management{padding:0 0 24px}.sm-page-head{align-items:center}.sm-selector{grid-template-columns:1fr 1fr}.sm-selector>.sm-field:nth-child(3){grid-column:1/-1}.sm-selector>.ps-btn{width:100%}.sm-content-grid{grid-template-columns:1fr}.sm-timeline-panel{position:static}.sm-filter{grid-template-columns:1fr 1fr}.sm-filter .sm-filter-field:first-child{grid-column:1/-1}.sm-route-facts{grid-template-columns:repeat(2,minmax(0,1fr))}.sm-drawer{width:min(600px,100vw)}}
    @media(max-width:520px){.sm-page-head{align-items:flex-start}.sm-page-head h1{font-size:24px}.sm-page-head>.ps-btn{align-self:flex-start}.sm-selector{grid-template-columns:1fr}.sm-selector>.sm-field:nth-child(3){grid-column:auto}.sm-summary{grid-template-columns:1fr 1fr;gap:8px}.sm-summary-card{padding:12px;min-height:72px}.sm-summary-card strong{font-size:21px}.sm-filter{grid-template-columns:1fr}.sm-filter .sm-filter-field:first-child{grid-column:auto}.sm-table-heading{align-items:flex-start;flex-direction:column}.sm-table-actions{width:100%}.sm-form-grid{grid-template-columns:1fr}.sm-form-grid .full{grid-column:auto}.sm-route-facts{grid-template-columns:1fr 1fr}.sm-drawer-foot{padding:10px;flex-wrap:wrap}.sm-drawer-foot>div{margin-left:auto}.sm-timeline-foot{flex-direction:column}}
  `}</style>
    <header className="sm-page-head"><div><h1>Stop Management</h1><p>Manage route stops, pickup and drop timings, and stop sequences.</p></div><Button variant="primary" onClick={openAdd} disabled={!selectedRoute} icon={<Plus size={15}/>}>Add Stop</Button></header>
    <section className="sm-selector"><Field label="Academic Year"><SearchableSelect options={yearOptions} value={yearId} onChange={(value) => { setYearId(value || ""); setRouteId(""); setLoadedRoute(null); setStops([]); setReordering(false); }} placeholder="Select academic year" clearable={false}/></Field><Field label="Branch"><SearchableSelect options={branchOptions} value={branchId} onChange={(value) => { setBranchId(value || ""); setRouteId(""); setLoadedRoute(null); setStops([]); setReordering(false); }} placeholder="Select branch" clearable={false}/></Field><Field label="Select Route"><SearchableSelect options={routeOptions} value={routeId} onChange={(value) => { setRouteId(value || ""); setLoadedRoute(null); setStops([]); setReordering(false); setDraggedId(""); setNotice(""); }} placeholder={routeContextName && routeContextId === routeId ? routeContextName : routeOptions.length ? "Search routes" : "No saved routes available"}/></Field><Button variant="primary" onClick={loadRoute} disabled={!routeId}>Load Route</Button><Button variant="secondary" onClick={resetRouteSelection} icon={<RotateCcw size={14}/>}>Reset</Button></section>
    {notice && <div className="sm-notice"><Check size={15}/>{notice}<button style={{ marginLeft: "auto", border: 0, background: "transparent", color: "inherit", cursor: "pointer" }} onClick={() => setNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}
    {selectedRoute && <><section className="sm-route-card"><div className="sm-panel-heading"><div><h2>Route Information</h2></div><RouteIcon size={19}/></div><div className="sm-route-facts"><div><span>Route Code</span><strong>{display(selectedRoute.routeCode)}</strong></div><div><span>Route Name</span><strong>{display(selectedRoute.routeName || routeContextName)}</strong></div><div><span>Assigned Vehicle</span><strong>{display(selectedVehicle?.regNo || selectedRoute.vehicleRegNo || "Unassigned")}</strong></div><div><span>Driver</span><strong>{display(selectedDriver?.name || selectedDriver?.fullName || selectedRoute.driverName || "Unassigned")}</strong></div><div><span>Attendant</span><strong>{display(selectedAttendant?.name || selectedAttendant?.fullName || selectedRoute.attendantName || "Unassigned")}</strong></div><div><span>Total Distance</span><strong>{selectedRoute.distanceKm ? `${selectedRoute.distanceKm} km` : "—"}</strong></div><div><span>Seating Capacity</span><strong>{display(selectedVehicle?.seatingCapacity || selectedRoute.seatingCapacity)}</strong></div><div><span>Available Seats</span><strong>{selectedVehicle?.seatingCapacity ? Math.max(0, Number(selectedVehicle.seatingCapacity) - Number(selectedVehicle.allocatedStudents || 0)) : display(selectedRoute.availableSeats)}</strong></div></div></section>
      <div className="sm-summary"><div className="sm-summary-card blue"><div><span>Total Stops</span><strong>{stops.length}</strong></div><i><MapPin size={17}/></i></div><div className="sm-summary-card green"><div><span>Active Stops</span><strong>{activeCount}</strong></div><i><Check size={17}/></i></div><div className="sm-summary-card purple"><div><span>Allocated Students</span><strong>{allocatedCount}</strong></div><i><UsersRound size={17}/></i></div><div className="sm-summary-card orange"><div><span>Inactive Stops</span><strong>{inactiveCount}</strong></div><i><X size={17}/></i></div></div>
      <div className="sm-content-grid"><section className="sm-panel sm-table-panel"><div className="sm-table-heading"><div className="sm-table-title"><h2>Stop Overview</h2><span>Matching records: <strong>{filteredStops.length}</strong></span></div><div className="sm-table-actions">{reordering ? <><Button variant="secondary" size="sm" onClick={resetOrder}>Reset Order</Button><Button variant="primary" size="sm" onClick={saveOrder}>Save Order</Button></> : <><Button variant="secondary" size="sm" onClick={beginReorder} disabled={!stops.length}><GripVertical size={14}/> Reorder Stops</Button></>}</div></div>
        {reordering && <div className="sm-reorder-note"><GripVertical size={14}/>Drag rows to reorder, or use Move Up and Move Down. This order is temporary.</div>}{timingConflict && <div className="sm-remove-warning"><AlertTriangle size={14}/>The current stop order may not match the saved pickup or drop times. Review timing before saving order.</div>}
        <div className="sm-filter"><label className="sm-filter-field"><span>Search Stop Name or Code</span><div className="sm-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Enter stop name or code"/></div></label><label className="sm-filter-field"><span>Stop Type</span><select aria-label="Stop type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">All stop types</option>{STOP_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label><label className="sm-filter-field"><span>Status</span><select aria-label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="">All statuses</option><option>Active</option><option>Inactive</option></select></label><Button variant="secondary" size="sm" onClick={resetFilters}><RotateCcw size={14}/> Reset Filters</Button></div>
        <div className="sm-table-wrap"><table className="sm-table"><thead><tr><th>Sequence</th><th>Stop Code</th><th>Stop Name</th><th>Pickup Time</th><th>Drop Time</th><th>Distance</th><th>Students</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredStops.map((stop, index) => <tr key={stop.id} draggable={reordering} onDragStart={() => setDraggedId(stop.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => dragDrop(stop.id)} className={draggedId === stop.id ? "sm-dragging" : ""}><td>{reordering && <GripVertical size={13} style={{ verticalAlign: "middle", marginRight: 3, color: "#94a3b8" }}/>}<strong>{stop.sequence || index + 1}</strong></td><td>{display(stop.stopCode)}</td><td><strong>{stop.stopName}</strong></td><td>{formatTime(stop.pickupTime)}</td><td>{formatTime(stop.dropTime)}</td><td>{stop.distanceKm !== "" && stop.distanceKm !== undefined ? `${stop.distanceKm} km` : "—"}</td><td>{Number(stop.allocatedStudents || 0)}</td><td><StopBadge status={stop.status}/></td><td><div className="sm-row-action"><button className="icon" title="View stop" onClick={() => { setViewingStop(stop); setDrawer("details"); }}><Eye size={14}/></button><button className="icon" title="Edit stop" onClick={() => openEdit(stop)}><Pencil size={14}/></button>{reordering && <><button className="icon" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => moveStop(index, -1)}><ArrowUp size={14}/></button><button className="icon" title="Move down" aria-label="Move down" disabled={index === stops.length - 1} onClick={() => moveStop(index, 1)}><ArrowDown size={14}/></button></>}<button className="icon" title="More actions" onClick={() => setMenuId(menuId === stop.id ? "" : stop.id)}><MoreVertical size={14}/></button>{menuId === stop.id && <div className="sm-action-menu"><button onClick={() => toggleStopStatus(stop)}>{stop.status === "Active" ? "Deactivate" : "Activate"}</button><button onClick={() => removeStop(stop)}><Trash2 size={13}/> Remove Stop</button></div>}</div></td></tr>)}{filteredStops.length === 0 && <tr><td colSpan="9"><div className="sm-empty"><span><MapPin size={20}/></span><strong>{stops.length ? "No stops match these filters" : "No stops configured for this route"}</strong><p>{stops.length ? "Clear or adjust the filters to show other stops." : "Add a stop to show the route sequence."}</p>{!stops.length && <Button variant="soft" size="sm" onClick={openAdd} icon={<Plus size={13}/>}>Add the first stop</Button>}</div></td></tr>}</tbody></table></div>
      </section><RouteTimeline route={selectedRoute} stops={stops} trip={trip} selectedId={selectedStopId} onSelect={(value) => { if (value === "Pickup" || value === "Drop") setTrip(value); else { const found = stops.find((item) => item.id === value); if (found) { setViewingStop(found); setDrawer("details"); } } }}/></div></>}
    {!selectedRoute && <section className="sm-panel sm-empty"><span><RouteIcon size={22}/></span><strong>Select a route to manage its stops</strong><p>Select and load an academic year, branch, and route to view its stops.</p>{routeContextName && <Button variant="secondary" onClick={loadRoute}>Load {routeContextName}</Button>}</section>}
    {drawer && <div className="sm-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawer(""); }}><aside className="sm-drawer" role="dialog" aria-modal="true" aria-label={drawer === "form" ? (editingId ? "Edit stop" : "Add stop") : "Stop details"}>
      {drawer === "form" ? <><div className="sm-drawer-head"><div><h2>{editingId ? "Edit Stop" : "Add Stop"}</h2><p>Configure stop details for {selectedRoute?.routeName || routeContextName || "the selected route"}.</p></div><button onClick={() => setDrawer("")} aria-label="Close"><X size={17}/></button></div><form className="sm-drawer-body" onSubmit={saveStop}>
        <section className="sm-form-section"><h3>A. Route Details</h3><div className="sm-form-grid"><Field label="Academic Year"><Input readOnly value={academicYears.find((year) => year.id === selectedRoute?.academicYearId)?.name || activeYear?.name || ""}/></Field><Field label="Branch"><Input readOnly value={branches.find((branch) => branch.id === selectedRoute?.branchId)?.name || selectedRoute?.branchName || activeBranch?.name || ""}/></Field><Field label="Route Name"><Input readOnly value={selectedRoute?.routeName || routeContextName || ""}/></Field><Field label="Route Code"><Input readOnly value={selectedRoute?.routeCode || ""}/></Field></div>{errors.route && <small className="sm-error">{errors.route}</small>}</section>
        <section className="sm-form-section"><h3>B. Stop Information</h3><div className="sm-form-grid"><Field label="Stop Code" hint="Created automatically"><Input readOnly value={form.stopCode} placeholder="Auto-generated"/></Field><Field label="Stop Name" required error={errors.stopName}><Input value={form.stopName} onChange={(event) => setValue("stopName", event.target.value)} placeholder="Enter stop name"/></Field><Field label="Stop Sequence" required error={errors.sequence}><Input type="number" min="1" step="1" value={form.sequence} onChange={(event) => setValue("sequence", event.target.value)}/></Field><Field label="Stop Type" required error={errors.stopType}><select value={form.stopType} onChange={(event) => setValue("stopType", event.target.value)}>{STOP_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field><Field label="Full Address" className="full"><Textarea rows={2} value={form.address} onChange={(event) => setValue("address", event.target.value)} placeholder="Street, building, or address"/></Field><Field label="Nearby Landmark"><Input value={form.landmark} onChange={(event) => setValue("landmark", event.target.value)} placeholder="Optional landmark"/></Field><Field label="Area / Locality"><Input value={form.area} onChange={(event) => setValue("area", event.target.value)} placeholder="Optional locality"/></Field><Field label="PIN Code" error={errors.pinCode}><Input inputMode="numeric" maxLength={6} value={form.pinCode} onChange={(event) => setValue("pinCode", event.target.value)} placeholder="6-digit PIN code"/></Field><Field label="Distance from School (KM)" error={errors.distanceKm}><Input type="number" min="0" step="0.1" value={form.distanceKm} onChange={(event) => setValue("distanceKm", event.target.value)} placeholder="0"/></Field><Field label="Stop Status"><select value={form.status} onChange={(event) => setValue("status", event.target.value)}><option>Active</option><option>Inactive</option></select></Field></div></section>
        <section className="sm-form-section"><h3>C. Stop Timings</h3><div className="sm-form-grid">{canPickup && <Field label="Morning Pickup Time" required error={errors.pickupTime}><Input type="time" value={form.pickupTime} onChange={(event) => setValue("pickupTime", event.target.value)}/></Field>}{canDrop && <Field label="Afternoon Drop Time" required error={errors.dropTime}><Input type="time" value={form.dropTime} onChange={(event) => setValue("dropTime", event.target.value)}/></Field>}{canDrop && <Field label="Drop Sequence" hint="Optional; default drop order reverses pickup order." error={errors.dropSequence}><Input type="number" min="1" step="1" value={form.dropSequence} onChange={(event) => setValue("dropSequence", event.target.value)} placeholder="Reverse pickup order"/></Field>}<Field label="Waiting Duration (Minutes)" error={errors.waitingMinutes}><Input type="number" min="0" step="1" value={form.waitingMinutes} onChange={(event) => setValue("waitingMinutes", event.target.value)} placeholder="0"/></Field></div></section>
        <section className="sm-form-section"><h3>D. Location Details</h3><div className="sm-form-grid"><Field label="Latitude" error={errors.latitude}><Input type="number" step="any" value={form.latitude} onChange={(event) => setValue("latitude", event.target.value)} placeholder="Optional"/></Field><Field label="Longitude" error={errors.longitude}><Input type="number" step="any" value={form.longitude} onChange={(event) => setValue("longitude", event.target.value)} placeholder="Optional"/></Field><div className="sm-location-placeholder full"><div><strong>Location helper</strong><small>Enter coordinates or fill suggested coordinates based on the stop sequence.</small></div><Button type="button" variant="secondary" size="sm" onClick={useDemoCoordinates}><MapPinned size={13}/>Suggest Coordinates</Button></div></div></section>
        <section className="sm-form-section"><h3>E. Additional Information</h3><div className="sm-form-grid"><Field label="Stop Instructions" className="full"><Textarea rows={2} value={form.instructions} onChange={(event) => setValue("instructions", event.target.value)} placeholder="Optional instructions"/></Field><Field label="Remarks" className="full"><Textarea rows={2} value={form.remarks} onChange={(event) => setValue("remarks", event.target.value)} placeholder="Optional remarks"/></Field></div></section>
      </form><div className="sm-drawer-foot"><span style={{ color: "#94a3b8", fontSize: 10 }}></span><div><Button variant="secondary" onClick={() => setDrawer("")}>Cancel</Button><Button variant="secondary" onClick={resetForm}>Reset</Button><Button variant="primary" onClick={saveStop}>{editingId ? "Save Changes" : "Save Stop"}</Button></div></div></> : <><div className="sm-drawer-head"><div><h2>{viewingStop?.stopName || "Stop"}</h2><p>{display(viewingStop?.stopCode)} · {display(selectedRoute?.routeName)}</p></div><button onClick={() => setDrawer("")} aria-label="Close"><X size={17}/></button></div><div className="sm-drawer-body"><section className="sm-form-section"><div className="sm-detail-grid">{[["Stop Name", viewingStop?.stopName],["Stop Code",viewingStop?.stopCode],["Route Name",selectedRoute?.routeName],["Address",viewingStop?.address],["Landmark",viewingStop?.landmark],["Pickup Time",viewingStop?.pickupTime],["Drop Time",viewingStop?.dropTime],["Distance from School",viewingStop?.distanceKm ? `${viewingStop.distanceKm} km` : ""],["Assigned Vehicle",selectedVehicle?.regNo],["Assigned Driver",selectedDriver?.name || selectedDriver?.fullName || selectedRoute?.driverName],["Assigned Attendant",selectedAttendant?.name || selectedAttendant?.fullName || selectedRoute?.attendantName],["Allocated Students",Number(viewingStop?.allocatedStudents || 0)],["Location",viewingStop?.latitude && viewingStop?.longitude ? `${viewingStop.latitude}, ${viewingStop.longitude}` : "Not set"]].map(([label,value])=><div key={label}><span>{label}</span><strong>{display(value)}</strong></div>)}</div></section>{Number(viewingStop?.allocatedStudents || 0)>0&&<div className="sm-remove-warning"><AlertTriangle size={15}/>This stop has allocated students. Removing it will not alter their allocations.</div>}<Button variant="primary" onClick={() => openAllocation(viewingStop)} icon={<UsersRound size={14}/>}>View Allocated Students</Button></div><div className="sm-drawer-foot"><Button variant="secondary" onClick={() => setDrawer("")}>Close</Button><Button variant="primary" onClick={() => openEdit(viewingStop)} icon={<Pencil size={13}/>}>Edit Stop</Button></div></>}
    </aside></div>}
    {notice && <div className="sm-toast" role="status">{notice}</div>}
  </main>;
}
