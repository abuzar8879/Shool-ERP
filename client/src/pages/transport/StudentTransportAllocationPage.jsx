import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bus, Check, ChevronLeft, ChevronRight, Clock3, Filter, History, Pencil, Plus, RotateCcw, Search, UserPlus, UsersRound, X } from "lucide-react";
import { Button, Input, Pagination, SearchableSelect } from "../../components/ui/index.js";
import { getEnrolledStudents, getStudentInitials } from "../../data/studentDirectoryStore.js";

const TYPES = ["Both Pickup & Drop", "Pickup Only", "Drop Only"];
const activeAllocation = (allocation) => ["", "active", "allocated", "confirmed"].includes(String(allocation?.status || "").toLowerCase());
const today = () => new Date().toISOString().slice(0, 10);
const clean = (value) => String(value || "").trim();
const normalizedYear = (value) => String(value || "").match(/\d{4}/)?.[0] || String(value || "").replace(/[^0-9]/g, "");

function Select({ value, onChange, children, style = {} }) {
  const options = React.Children.toArray(children).filter((child) => React.isValidElement(child) && child.type === "option").map((child) => ({ value: child.props.value ?? child.props.children, label: child.props.children }));
  return <div style={{ width: "100%", minWidth: 0, ...style }}><SearchableSelect options={options} value={value} onChange={onChange} clearable={false} ariaLabel="Select an option" /></div>;
}

function Avatar({ student }) {
  return student.photoUrl
    ? <img src={student.photoUrl} alt={student.name} style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", border: "1px solid var(--border)", flexShrink: 0 }} />
    : <span aria-label={`${student.name} initials`} style={{ width: 34, height: 34, flex: "0 0 34px", display: "grid", placeItems: "center", borderRadius: "50%", background: student.avatarBg || "#e0f2fe", color: student.avatarColor || "#0369a1", fontWeight: 700, fontSize: 12.5 }}>{student.initials || getStudentInitials(student.name)}</span>;
}

function Modal({ title, subtitle, onClose, children, footer }) {
  return <div className="sta-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 100, background: "#102a5680", display: "grid", placeItems: "center", padding: 16 }}>
    <section className="sta-modal" role="dialog" aria-modal="true" aria-label={title} style={{ width: "min(920px,100%)", maxHeight: "92vh", overflow: "auto", background: "#fff", borderRadius: 16, boxShadow: "0 24px 70px #102a5640" }}>
      <header className="sta-modal-head" style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "start", padding: "20px 22px", borderBottom: "1px solid #edf1f5" }}><div><h2 style={{ margin: 0, color: "#102a56", fontSize: 20 }}>{title}</h2>{subtitle && <p style={{ margin: "5px 0 0", color: "#64748b", fontSize: 13 }}>{subtitle}</p>}</div><button aria-label="Close" onClick={onClose} style={{ border: 0, background: "#f1f5f9", borderRadius: 8, padding: 7, cursor: "pointer" }}><X size={17}/></button></header>
      <div className="sta-modal-body" style={{ padding: 22 }}>{children}</div>{footer && <footer className="sta-modal-foot" style={{ padding: "14px 22px", borderTop: "1px solid #edf1f5", display: "flex", justifyContent: "flex-end", gap: 8 }}>{footer}</footer>}
    </section>
  </div>;
}

export default function StudentTransportAllocationPage({ activeSchool, activeBranch, activeYear, academicYears = [], vehicles = [], drivers = [], attendants = [], routes = [], allocations = [], allStops = [], onAllocationsChange }) {
  const location = useLocation();
  const navigate = useNavigate();
  const query = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [tab, setTab] = useState("All Students");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ year: query.get("academicYearId") || activeYear?.id || "", className: "", section: "", routeId: query.get("routeId") || "", stopId: query.get("stopId") || "", vehicleId: "", type: "" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modal, setModal] = useState("");
  const [editing, setEditing] = useState(null);
  const [studentId, setStudentId] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [form, setForm] = useState({ routeId: query.get("routeId") || "", pickupStopId: query.get("stopId") || "", dropStopId: "", transportType: TYPES[0], note: "" });
  const [discontinueReason, setDiscontinueReason] = useState("");
  const [message, setMessage] = useState("");

  const students = useMemo(() => getEnrolledStudents().filter((student) => clean(student.status).toLowerCase() === "active"), [allocations, location.key]);
  const studentMap = useMemo(() => new Map(students.map((student) => [String(student.id), student])), [students]);
  const activeByStudent = useMemo(() => new Map(allocations.filter(activeAllocation).map((allocation) => [String(allocation.studentId), allocation])), [allocations]);
  const activeRoutes = useMemo(() => routes.filter((route) => route.status === "Active"), [routes]);
  const routeById = useMemo(() => new Map(routes.map((route) => [route.id, route])), [routes]);
  const vehicleById = useMemo(() => new Map(vehicles.map((vehicle) => [vehicle.id, vehicle])), [vehicles]);
  const driverById = useMemo(() => new Map(drivers.map((driver) => [driver.id, driver])), [drivers]);
  const attendantById = useMemo(() => new Map(attendants.map((attendant) => [attendant.id, attendant])), [attendants]);
  const stopById = useMemo(() => new Map(allStops.map((stop) => [stop.id, stop])), [allStops]);
  const classOptions = [...new Set(students.map((student) => student.className).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const sectionOptions = [...new Set(students.filter((student) => !filters.className || student.className === filters.className).map((student) => student.section).filter(Boolean))].sort();
  const yearOptions = [...new Map([...academicYears, ...students.map((student) => ({ id: student.academicYearId, name: student.academicYearId }))].filter((year) => year.id).map((year) => [year.id, year])).values()];
  const discontinued = allocations.filter((allocation) => allocation.status === "Discontinued");
  const unallocatedIds = new Set(students.filter((student) => !activeByStudent.has(String(student.id))).map((student) => String(student.id)));
  const visibleStudents = useMemo(() => {
    const needle = search.toLowerCase();
    return students.filter((student) => {
      const allocation = tab === "Discontinued Allocations" ? allocations.filter((item) => String(item.studentId) === String(student.id) && item.status === "Discontinued").at(-1) : activeByStudent.get(String(student.id));
      const route = allocation && routeById.get(allocation.routeId);
      const vehicle = allocation && vehicleById.get(allocation.vehicleId || route?.vehicleId);
      const studentYear = student.academicYearId || activeYear?.id || "";
      if (filters.year && normalizedYear(studentYear) !== normalizedYear(filters.year)) return false;
      if (filters.className && student.className !== filters.className) return false;
      if (filters.section && student.section !== filters.section) return false;
      if (filters.routeId && allocation?.routeId !== filters.routeId) return false;
      if (filters.stopId && ![allocation?.pickupStopId, allocation?.dropStopId].includes(filters.stopId)) return false;
      if (filters.vehicleId && vehicle?.id !== filters.vehicleId) return false;
      if (filters.type && allocation?.transportType !== filters.type) return false;
      if (tab === "Allocated Students" && !allocation) return false;
      if (tab === "Unallocated Students" && allocation) return false;
      if (tab === "Discontinued Allocations" && !allocation) return false;
      if (tab === "Allocation History") return false;
      return !needle || `${student.name} ${student.admissionNo} ${student.rollNo} ${student.className} ${student.section}`.toLowerCase().includes(needle);
    });
  }, [students, activeByStudent, allocations, routeById, vehicleById, filters, tab, search, activeYear]);
  const historyRows = useMemo(() => (allocations || []).flatMap((allocation) => {
    const entries = allocation.history?.length ? allocation.history : [{ action: `${allocation.status || "Existing"} allocation`, date: allocation.allocatedAt || allocation.createdAt || "", routeId: allocation.routeId, transportType: allocation.transportType, note: allocation.discontinueReason || "Existing saved allocation" }];
    return entries.map((entry, index) => ({ ...entry, allocationId: allocation.id, studentId: allocation.studentId, studentName: allocation.studentName || studentMap.get(String(allocation.studentId))?.name || "Student", studentCode: allocation.studentCode || allocation.admissionNo || studentMap.get(String(allocation.studentId))?.admissionNo, routeId: entry.routeId || allocation.routeId, key: `${allocation.id}-${entry.date || index}-${index}` }));
  }).sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))), [allocations, studentMap]);
  const historyVisible = tab === "Allocation History" ? historyRows.filter((row) => !search || `${row.studentName} ${row.studentCode} ${row.action} ${row.routeName}`.toLowerCase().includes(search.toLowerCase())) : [];
  const pageRows = tab === "Allocation History" ? historyVisible : visibleStudents;
  const pageCount = Math.max(1, Math.ceil(pageRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedRows = pageRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const allocatedCount = activeByStudent.size;
  const selectedStudent = studentMap.get(String(studentId));
  const formRoute = routeById.get(form.routeId);
  const routeStops = allStops.filter((stop) => stop.routeId === form.routeId && stop.status !== "Inactive").sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0));
  const routeVehicle = vehicleById.get(formRoute?.vehicleId);
  const routeDriver = driverById.get(routeVehicle?.driverId || formRoute?.driverId);
  const routeAttendant = attendantById.get(routeVehicle?.attendantId || formRoute?.attendantId);
  const routeOccupied = allocations.filter((allocation) => activeAllocation(allocation) && (allocation.routeId === form.routeId || (routeVehicle && allocation.vehicleId === routeVehicle.id))).length;
  const routeCapacity = Number(routeVehicle?.seatingCapacity || 0);
  const morningOccupied = formRoute?.morningAvailableSeats !== undefined ? Math.max(0, routeCapacity - Number(formRoute.morningAvailableSeats)) : routeOccupied;
  const afternoonOccupied = formRoute?.afternoonAvailableSeats !== undefined ? Math.max(0, routeCapacity - Number(formRoute.afternoonAvailableSeats)) : routeOccupied;
  const canSave = Boolean(form.routeId && (form.transportType === "Drop Only" || form.pickupStopId) && (form.transportType === "Pickup Only" || form.dropStopId));

  function updateFilter(key, value) { setPage(1); setFilters((current) => ({ ...current, [key]: value, ...(key === "routeId" ? { stopId: "" } : {}) })); }
  function resetFilters() { setFilters({ year: activeYear?.id || "", className: "", section: "", routeId: "", stopId: "", vehicleId: "", type: "" }); setSearch(""); setPage(1); }
  function openAllocate(student = null, existing = null) {
    setEditing(existing);
    setStudentId(String(student?.id || existing?.studentId || ""));
    setForm({ routeId: existing?.routeId || query.get("routeId") || "", pickupStopId: existing?.pickupStopId || query.get("stopId") || "", dropStopId: existing?.dropStopId || "", transportType: existing?.transportType || TYPES[0], note: "" });
    setModal("allocation");
  }
  function appendHistory(allocation, action, details = {}) {
    const entry = { action, date: today(), at: new Date().toISOString(), routeId: details.routeId || allocation.routeId, routeName: routeById.get(details.routeId || allocation.routeId)?.routeName || "", note: details.note || "", pickupStopId: details.pickupStopId ?? allocation.pickupStopId ?? "", dropStopId: details.dropStopId ?? allocation.dropStopId ?? "", transportType: details.transportType || allocation.transportType };
    return [...(allocation.history || []), entry];
  }
  function saveAllocation() {
    if (!selectedStudent || !formRoute) return;
    if (form.transportType !== "Drop Only" && !form.pickupStopId) return;
    if (form.transportType !== "Pickup Only" && !form.dropStopId) return;
    const occupiedWithoutCurrent = allocations.filter((allocation) => activeAllocation(allocation) && allocation.id !== editing?.id && (allocation.routeId === form.routeId || (routeVehicle && allocation.vehicleId === routeVehicle.id))).length;
    if (routeCapacity && occupiedWithoutCurrent >= routeCapacity) { setMessage(`No seats remain on ${formRoute.routeCode}.`); return; }
    const previous = editing || allocations.find((allocation) => allocation.status === "Discontinued" && String(allocation.studentId) === String(selectedStudent.id));
    const record = {
      ...(previous || {}), id: previous?.status === "Discontinued" ? `allocation-${Date.now()}-${selectedStudent.id}` : (previous?.id || `allocation-${Date.now()}-${selectedStudent.id}`),
      studentId: String(selectedStudent.id), studentName: selectedStudent.name, studentCode: selectedStudent.admissionNo, admissionNo: selectedStudent.admissionNo,
      className: selectedStudent.className, section: selectedStudent.section || "—", academicYearId: selectedStudent.academicYearId || activeYear?.id || "",
      schoolId: activeSchool?.id || previous?.schoolId || "", branchId: activeBranch?.id || previous?.branchId || "",
      routeId: form.routeId, vehicleId: formRoute.vehicleId || "", pickupStopId: form.transportType === "Drop Only" ? "" : form.pickupStopId,
      dropStopId: form.transportType === "Pickup Only" ? "" : form.dropStopId, transportType: form.transportType,
      status: "Active", allocatedAt: previous?.allocatedAt || new Date().toISOString(), source: previous?.source || "MANUAL_DEMO",
      history: previous?.status === "Discontinued"
        ? [{ action: "Reallocated", date: today(), at: new Date().toISOString(), routeId: form.routeId, routeName: formRoute.routeName, pickupStopId: form.pickupStopId, dropStopId: form.dropStopId, transportType: form.transportType, note: clean(form.note) }]
        : appendHistory(previous || { routeId: form.routeId, transportType: form.transportType }, previous ? "Allocation updated" : "Allocated", { routeId: form.routeId, pickupStopId: form.pickupStopId, dropStopId: form.dropStopId, transportType: form.transportType, note: clean(form.note) }),
    };
    onAllocationsChange?.((current) => [...current.filter((item) => item.id !== record.id), record]);
    setModal(""); setMessage(`${selectedStudent.name} saved on ${formRoute.routeCode}.`);
  }
  function saveBulk() {
    const chosen = students.filter((student) => selectedIds.includes(String(student.id)) && !activeByStudent.has(String(student.id)));
    if (!chosen.length || !canSave) return;
    const capacityLeft = routeCapacity ? Math.max(0, routeCapacity - routeOccupied) : chosen.length;
    const batch = chosen.slice(0, capacityLeft).map((student, index) => ({
      id: `allocation-bulk-${Date.now()}-${student.id}`, studentId: String(student.id), studentName: student.name, studentCode: student.admissionNo,
      admissionNo: student.admissionNo, className: student.className, section: student.section || "—", academicYearId: student.academicYearId || activeYear?.id || "",
      schoolId: activeSchool?.id || "", branchId: activeBranch?.id || "", routeId: form.routeId, vehicleId: formRoute.vehicleId || "",
      pickupStopId: form.transportType === "Drop Only" ? "" : form.pickupStopId, dropStopId: form.transportType === "Pickup Only" ? "" : form.dropStopId,
      transportType: form.transportType, status: "Active", allocatedAt: new Date().toISOString(), source: "MANUAL_BULK_DEMO",
      history: [{ action: "Bulk allocated", date: today(), at: new Date().toISOString(), routeId: form.routeId, routeName: formRoute.routeName, note: clean(form.note), transportType: form.transportType }],
    }));
    if (!batch.length) { setMessage("The selected route has no available seats."); return; }
    onAllocationsChange?.((current) => [...current, ...batch]);
    setModal(""); setSelectedIds([]); setTab("Allocated Students"); setMessage(`${batch.length} students allocated${batch.length < chosen.length ? `; ${chosen.length - batch.length} did not fit` : ""}.`);
  }
  function startDiscontinue(allocation) { setEditing(allocation); setDiscontinueReason(""); setModal("discontinue"); }
  function confirmDiscontinue() {
    if (!clean(discontinueReason) || !editing) return;
    onAllocationsChange?.((current) => current.map((item) => item.id === editing.id ? { ...item, status: "Discontinued", discontinuedAt: new Date().toISOString(), discontinueReason: clean(discontinueReason), history: appendHistory(item, "Transport discontinued", { note: clean(discontinueReason) }) } : item));
    setModal(""); setMessage(`${editing.studentName} transport discontinued; the seat is released.`);
  }
  function selectAllVisible(checked) { setSelectedIds(checked ? visibleStudents.filter((student) => !activeByStudent.has(String(student.id))).map((student) => String(student.id)) : []); }
  const card = (label, value, color, icon) => <div key={label} className="sta-kpi-card" style={{ background: "white", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px", display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}><div><small style={{ color: "var(--text-muted)", fontWeight: 500 }}>{label}</small><strong style={{ display: "block", marginTop: 4, fontSize: 24, lineHeight: 1.2, color: "var(--heading)" }}>{value}</strong></div><span style={{ display: "grid", placeItems: "center", width: 42, height: 42, borderRadius: 10, color, background: `${color}15` }}>{React.cloneElement(icon, { size: 20 })}</span></div>;

  return <main className="sta-page sta-page-container">
    <style>{`
      .sta-page-container{display:flex;flex-direction:column;gap:16px;width:100%;max-width:none!important;margin:0!important;padding:0 0 24px!important;color:var(--text,#334155)!important}
      .sta-header{align-items:center!important;gap:12px!important;margin:0!important}
      .sta-header h1{margin:0!important;color:var(--heading,#102a56)!important;font-size:24px!important;font-weight:700!important;line-height:1.25;letter-spacing:-.02em}
      .sta-header p{margin:4px 0 0!important;color:var(--text-muted,#64748b)!important;font-size:13.5px!important}
      .sta-header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .sta-message{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;margin:0;border:1px solid #bfdbfe;border-radius:8px;background:#eff6ff;color:#1e40af;font-size:13px}
      .sta-message button{border:0;background:none;color:inherit;cursor:pointer;display:grid;place-items:center}
      .sta-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0}
      .sta-kpi-card{min-height:76px;box-shadow:none!important}
      .sta-kpi-card:hover{transform:translateY(-2px);border-color:#93c5fd!important;box-shadow:0 8px 18px rgba(29,78,216,.10)!important}
      .sta-kpi-card small{font-size:12.5px!important;color:var(--text-muted,#64748b)!important;font-weight:500!important}
      .sta-kpi-card strong{font-size:24px!important;line-height:1.2!important;color:var(--heading,#102a56)!important}
      .sta-tabs{display:flex;align-items:center;gap:3px;overflow-x:auto;margin:0;border-bottom:1px solid var(--border,#e2e8f0)}
      .sta-tabs button{position:relative;display:inline-flex;align-items:center;gap:7px;flex:0 0 auto;border:0;border-bottom:2px solid transparent;background:transparent;color:#64748b;padding:11px 13px;font-size:13px;font-weight:600;white-space:nowrap;cursor:pointer}
      .sta-tabs button.active{border-bottom-color:#2563eb;color:#1d4ed8}
      .sta-tabs button>span{padding:2px 7px;border-radius:999px;background:#f1f5f9;color:#64748b;font-size:11px;font-weight:600}
      .sta-tabs button.active>span{background:#eff6ff;color:#1d4ed8}
      .sta-filter-card{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px 10px;align-items:end;padding:14px;background:#fff;border:1px solid var(--border,#e2e8f0);border-radius:12px;margin:0}
      .sta-filter-field{min-width:0;display:grid!important;gap:4px!important;color:var(--heading,#334155)!important;font-size:12px!important;font-weight:600!important}
      .sta-filter-field>span:first-child{line-height:1.3}
      .sta-filter-field input,.sta-filter-field select{box-sizing:border-box;min-width:0;height:38px;font-weight:400!important}
      .sta-filter-field>span[style]{position:relative;display:block}
      .sta-search-field{grid-column:span 2}
      .sta-filter-card>.ps-btn{height:38px;white-space:nowrap}
      .sta-filter-field>div{width:100%}
      .sta-table-card{border:1px solid var(--border,#e2e8f0)!important;border-radius:12px!important;background:#fff;overflow:hidden}
      .sta-table-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border,#e2e8f0);color:var(--text-muted,#64748b);font-size:12px}
      .sta-table-heading h2{margin:0;color:var(--heading,#102a56);font-size:14.5px;font-weight:700}
      .sta-table-wrap{width:100%;overflow-x:auto}
      .sta-table{font-size:13px}
      .sta-table thead tr{background:#f8fafc!important;color:#475569!important;font-size:13px!important;letter-spacing:0!important}
      .sta-table th{padding:11px 12px!important;border-bottom:1px solid var(--border,#e2e8f0);color:#475569!important;font-size:13px!important;font-weight:700!important;letter-spacing:0!important}
      .sta-table td{padding:10px 12px!important;border-top:0!important;border-bottom:1px solid var(--border,#e2e8f0);color:#334155;font-size:13px!important;font-weight:400}
      .sta-table tbody tr{transition:background-color .14s ease}
      .sta-table tbody tr:hover{background:#f8fafc}
      .sta-student-identity{display:grid;gap:2px;min-width:0}
      .sta-student-identity strong{color:var(--heading,#18324b);font-weight:600}
      .sta-student-identity small{color:var(--text-muted,#64748b);font-size:11.5px}
      .sta-pagination-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:8px 14px;border-top:1px solid var(--border,#e2e8f0);color:var(--text-muted,#64748b);font-size:12px}
      .sta-rows{display:flex;align-items:center;gap:8px}
      .sta-rows input{height:32px!important;font-size:12px!important}
      .sta-pagination-footer>div:last-child{flex:1;padding-top:0!important;font-size:12px!important}
      .sta-pagination-footer>div:last-child>div{gap:8px!important}
      .sta-pagination-footer .ps-btn{height:30px;min-height:30px}
      .sta-allocation-layout{display:grid;grid-template-columns:minmax(0,3fr) minmax(280px,2fr);gap:16px;align-items:start}
      .sta-allocation-fields{grid-template-columns:repeat(2,minmax(0,1fr))!important;align-content:start}
      .sta-allocation-aside{display:grid;gap:12px;min-width:0}
      .sta-info-card{padding:14px;border:1px solid var(--border,#e2e8f0);border-radius:10px;background:#fff}
      .sta-info-card h3{margin:0 0 12px;color:var(--heading,#102a56);font-size:14px;font-weight:700}
      .sta-selected-student{display:flex;align-items:center;gap:10px;margin-bottom:12px}
      .sta-selected-student>div{display:grid;gap:3px;min-width:0}.sta-selected-student strong{color:var(--heading,#102a56);font-size:14px}.sta-selected-student small{color:var(--text-muted,#64748b);font-size:12px}
      .sta-info-card dl{display:grid;gap:9px;margin:0}.sta-info-card dl>div{display:grid;gap:2px}.sta-info-card dt,.sta-capacity-values span{color:var(--text-muted,#64748b);font-size:11.5px}.sta-info-card dd{margin:0;color:#334155;font-size:12.5px;font-weight:600;overflow-wrap:anywhere}
      .sta-capacity-values{display:grid;grid-template-columns:1fr 1fr;gap:10px}.sta-capacity-values>div{display:grid;gap:3px}.sta-capacity-values strong{color:var(--heading,#102a56);font-size:16px}.sta-capacity-track{height:7px;margin:12px 0 8px;overflow:hidden;border-radius:999px;background:#e2e8f0}.sta-capacity-track span{display:block;height:100%;border-radius:inherit;background:#2563eb}.sta-info-card>small{color:var(--text-muted,#64748b);font-size:11px;line-height:1.5}
      .sta-modal-backdrop{padding:20px}
      .sta-modal{border-radius:12px!important}
      .sta-modal-head{padding:16px 18px!important}
      .sta-modal-head h2{font-size:20px!important;font-weight:700!important}
      .sta-modal-body{padding:18px!important}
      .sta-modal-foot{padding:12px 18px!important;position:sticky;bottom:0;background:#fff;z-index:2}
      .sta-modal-body select,.sta-modal-body input:not([type=checkbox]),.sta-modal-body textarea{min-height:38px;border-color:var(--border,#dbe3eb)!important;border-radius:7px!important;font-size:13px!important;font-weight:400!important}
      .sta-modal-body textarea{min-height:unset}
      @media(max-width:1120px){.sta-filter-card{grid-template-columns:repeat(3,minmax(0,1fr))}.sta-search-field{grid-column:span 2}}
      @media(max-width:760px){.sta-allocation-layout{grid-template-columns:1fr}.sta-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.sta-filter-card{grid-template-columns:repeat(2,minmax(0,1fr))}.sta-search-field{grid-column:span 2}.sta-table-heading{align-items:flex-start;flex-direction:column}.sta-modal-backdrop{padding:10px}}
      @media(max-width:520px){.sta-page-container{gap:16px}.sta-header{align-items:flex-start!important}.sta-header-actions{width:100%}.sta-header-actions>.ps-btn{flex:1}.sta-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.sta-kpi-card{min-height:72px;padding:12px!important}.sta-kpi-card>span{width:38px!important;height:38px!important}.sta-filter-card{grid-template-columns:1fr}.sta-search-field{grid-column:auto}.sta-pagination-footer{align-items:flex-start}.sta-pagination-footer>div:last-child{flex-basis:100%}}
    `}</style>
    <header className="sta-header"><div><h1>Student Allocation</h1><p>Manage student transport assignments, pickup and drop stops, and vehicle capacity.</p></div><div className="sta-header-actions"><Button variant="secondary" onClick={() => { setForm({ routeId: "", pickupStopId: "", dropStopId: "", transportType: TYPES[0], note: "" }); setSelectedIds([]); setModal("bulk"); }} icon={<UsersRound size={16}/>}>Bulk Allocation</Button><Button variant="primary" onClick={() => openAllocate()} icon={<Plus size={16}/>}>Allocate Student</Button></div></header>
    {message && <div className="sta-message" role="status">{message}<button onClick={() => setMessage("")} aria-label="Dismiss message"><X size={15}/></button></div>}
    <section className="sta-kpis">{[card("Total Enrolled Students", students.length, "#2563eb", <UsersRound/>), card("Transport Allocated", allocatedCount, "#15803d", <Bus/>), card("Unallocated Students", unallocatedIds.size, "#c2410c", <UserPlus/>), card("Discontinued Transport", discontinued.length, "#7c3aed", <Clock3/>)]}</section>
    <nav className="sta-tabs" aria-label="Student allocation views">{["All Students", "Allocated Students", "Unallocated Students", "Discontinued Allocations", "Allocation History"].map((item) => { const count = item === "All Students" ? students.length : item === "Allocated Students" ? allocatedCount : item === "Unallocated Students" ? unallocatedIds.size : item === "Discontinued Allocations" ? discontinued.length : historyRows.length; return <button key={item} className={tab === item ? "active" : ""} onClick={() => { setTab(item); setPage(1); }}>{item}<span>{count}</span></button>; })}</nav>
    <section className="sta-filter-card">
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b" }}>Academic Year<Select value={filters.year} onChange={(value) => updateFilter("year", value)}><option value="">All years</option>{yearOptions.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</Select></label>
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b" }}>Class<Select value={filters.className} onChange={(value) => { updateFilter("className", value); setFilters((current) => ({ ...current, section: "" })); }}><option value="">All classes</option>{classOptions.map((value) => <option key={value}>{value}</option>)}</Select></label>
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b" }}>Section<Select value={filters.section} onChange={(value) => updateFilter("section", value)}><option value="">All sections</option>{sectionOptions.map((value) => <option key={value}>{value}</option>)}</Select></label>
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b" }}>Route<Select value={filters.routeId} onChange={(value) => updateFilter("routeId", value)}><option value="">All routes</option>{routes.map((route) => <option key={route.id} value={route.id}>{route.routeCode} · {route.routeName}</option>)}</Select></label>
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b" }}>Stop<Select value={filters.stopId} onChange={(value) => updateFilter("stopId", value)}><option value="">All stops</option>{allStops.filter((stop) => !filters.routeId || stop.routeId === filters.routeId).map((stop) => <option key={stop.id} value={stop.id}>{stop.stopName}</option>)}</Select></label>
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b" }}>Vehicle<Select value={filters.vehicleId} onChange={(value) => updateFilter("vehicleId", value)}><option value="">All vehicles</option>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.regNo}</option>)}</Select></label>
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b" }}>Transport Type<Select value={filters.type} onChange={(value) => updateFilter("type", value)}><option value="">All types</option>{TYPES.map((type) => <option key={type}>{type}</option>)}</Select></label>
      <label className="sta-filter-field" style={{ display: "grid", gap: 5, fontSize: 11, color: "#60758b", gridColumn: "span 2" }}><span>Student Search</span><span style={{ position: "relative" }}><Search size={15} style={{ position: "absolute", top: 11, left: 10, color: "#94a3b8" }}/><Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Name or admission number" style={{ paddingLeft: 32 }}/></span></label>
      <Button variant="secondary" onClick={resetFilters} icon={<RotateCcw size={14}/>}>Reset Filters</Button>
    </section>
    <section className="sta-table-card">
      <div className="sta-table-heading"><h2>Student Transport Overview</h2><span>Matching records: {pageRows.length}</span></div>
      <div className="sta-table-wrap"><table className="sta-table" style={{ width: "100%", minWidth: tab === "Allocation History" ? 850 : 1180, borderCollapse: "collapse" }}><thead><tr style={{ background: "#f7faf9", color: "#60758b", fontSize: 10, letterSpacing: ".055em", textAlign: "left" }}>{tab === "Allocation History" ? ["DATE", "STUDENT", "ACTION", "ROUTE", "TRANSPORT", "NOTE"].map((label) => <th key={label} style={{ padding: "12px 13px" }}>{label}</th>) : <><th style={{ padding: "12px 13px", width: 36 }}>{tab === "Unallocated Students" && <input aria-label="Select visible unallocated students" type="checkbox" checked={pagedRows.length > 0 && pagedRows.every((student) => selectedIds.includes(String(student.id)))} onChange={(event) => selectAllVisible(event.target.checked)}/>}</th>{["STUDENT", "ADMISSION NUMBER", "CLASS & SECTION", "ROUTE", "VEHICLE", "PICKUP STOP", "DROP STOP", "TRANSPORT TYPE", "STATUS", "ACTIONS"].map((label) => <th key={label} style={{ padding: "12px 13px", whiteSpace: "nowrap" }}>{label}</th>)}</>}</tr></thead><tbody>
        {tab === "Allocation History" ? historyVisible.length ? pagedRows.map((row) => <tr key={row.key} style={{ borderTop: "1px solid #edf1f5" }}><td style={{ padding: 12 }}>{row.date || "—"}</td><td style={{ padding: 12, fontWeight: 700 }}>{row.studentName}<small style={{ display: "block", color: "#8190a1" }}>{row.studentCode}</small></td><td style={{ padding: 12 }}>{row.action}</td><td style={{ padding: 12 }}>{row.routeName || routeById.get(row.routeId)?.routeName || "—"}</td><td style={{ padding: 12 }}>{row.transportType || "—"}</td><td style={{ padding: 12 }}>{row.note || "—"}</td></tr>) : <tr><td colSpan="6" style={{ textAlign: "center", padding: 42, color: "#708197" }}><History size={22}/><p>No allocation history matches this view.</p></td></tr> : pagedRows.length ? pagedRows.map((student) => {
          const allocation = tab === "Discontinued Allocations" ? allocations.filter((item) => String(item.studentId) === String(student.id) && item.status === "Discontinued").at(-1) : activeByStudent.get(String(student.id)); const isActive = activeAllocation(allocation); const route = allocation && routeById.get(allocation.routeId); const vehicle = allocation && vehicleById.get(route?.vehicleId || allocation.vehicleId); const pickup = allocation && stopById.get(allocation.pickupStopId); const drop = allocation && stopById.get(allocation.dropStopId);
          return <tr key={student.id} style={{ borderTop: "1px solid #edf1f5" }}><td style={{ padding: "10px 13px" }}>{tab === "Unallocated Students" && <input type="checkbox" aria-label={`Select ${student.name}`} checked={selectedIds.includes(String(student.id))} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, String(student.id)] : current.filter((id) => id !== String(student.id)))}/>}</td><td style={{ padding: "10px 13px" }}><div style={{ display: "flex", gap: 9, alignItems: "center", minWidth: 165 }}><Avatar student={student}/><div className="sta-student-identity"><strong>{student.name}</strong><small>Roll No. {student.rollNo || "—"}</small></div></div></td><td style={{ padding: "10px 13px", whiteSpace: "nowrap" }}>{student.admissionNo}</td><td style={{ padding: "10px 13px", whiteSpace: "nowrap" }}>{student.className} · {student.section || "—"}</td><td style={{ padding: "10px 13px", minWidth: 155 }}>{route ? <><strong>{route.routeCode}</strong><small style={{ display: "block", color: "#8190a1", maxWidth: 190 }}>{route.routeName}</small></> : "Unassigned"}</td><td style={{ padding: "10px 13px", whiteSpace: "nowrap" }}>{vehicle?.regNo || "Unassigned"}</td><td style={{ padding: "10px 13px" }}>{pickup?.stopName || "Unassigned"}</td><td style={{ padding: "10px 13px" }}>{drop?.stopName || "Unassigned"}</td><td style={{ padding: "10px 13px", whiteSpace: "nowrap" }}>{allocation?.transportType || "Unassigned"}</td><td style={{ padding: "10px 13px" }}><span style={{ display: "inline-block", borderRadius: 20, padding: "4px 8px", background: isActive ? "#dcfce7" : allocation ? "#fee2e2" : "#f1f5f9", color: isActive ? "#15803d" : allocation ? "#b91c1c" : "#64748b", border: `1px solid ${isActive ? "#bbf7d0" : allocation ? "#fecaca" : "#cbd5e1"}`, fontSize: 11, fontWeight: 600 }}>{isActive ? "Allocated" : allocation ? "Discontinued" : "Unallocated"}</span></td><td style={{ padding: "10px 13px", whiteSpace: "nowrap" }}><div style={{ display: "flex", gap: 5 }}>{isActive ? <><button title="Edit allocation / change route or stop" aria-label={`Edit allocation for ${student.name}`} onClick={() => openAllocate(student, allocation)} style={iconButton}><Pencil size={15}/></button><button title="Discontinue transport" aria-label={`Discontinue transport for ${student.name}`} onClick={() => startDiscontinue(allocation)} style={{ ...iconButton, color: "#b91c1c" }}><X size={15}/></button></> : <button title="Reallocate student" aria-label={`Reallocate ${student.name}`} onClick={() => openAllocate(student, allocation)} style={iconButton}><RotateCcw size={15}/></button>}<button title="View allocation history" aria-label={`View history for ${student.name}`} onClick={() => { setSearch(student.admissionNo); setTab("Allocation History"); }} style={iconButton}><History size={15}/></button></div></td></tr>;
        }) : <tr><td colSpan="11" style={{ padding: 48, textAlign: "center", color: "#718096" }}><UsersRound size={24}/><h3 style={{ margin: "8px 0 4px", color: "#29445d" }}>No students match these filters</h3><p style={{ margin: 0 }}>Adjust the filters or reset them to see the Student Directory records.</p></td></tr>}
      </tbody></table></div>
      {tab === "Unallocated Students" && selectedIds.length > 0 && <div style={{ borderTop: "1px solid #edf1f5", padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}><span>{selectedIds.length} students selected</span><Button variant="primary" onClick={() => { setForm({ routeId: "", pickupStopId: "", dropStopId: "", transportType: TYPES[0], note: "" }); setModal("bulk"); }} icon={<UsersRound size={14}/>}>Allocate Selected</Button></div>}
      <footer className="sta-pagination-footer"><div className="sta-rows"><span>Rows per page</span><Select value={String(pageSize)} onChange={(value) => { setPageSize(Number(value)); setPage(1); }} style={{ width: 78 }}><option value="10">10</option><option value="20">20</option><option value="50">50</option></Select></div><Pagination page={safePage} pageSize={pageSize} total={pageRows.length} onPageChange={setPage}/></footer>
    </section>
    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 11, color: "#77879a" }}><span>{activeSchool?.name || "School"} · {activeYear?.name || "Selected academic year"}</span><button onClick={() => navigate("/workspace/transport/routes")} style={{ border: 0, background: "none", color: "#2563eb", cursor: "pointer", fontWeight: 700 }}>Manage routes and capacity →</button></div>

    {(modal === "allocation" || modal === "bulk") && <Modal title={modal === "bulk" ? "Bulk Student Allocation" : editing ? "Edit Student Allocation" : "Allocate Student"} subtitle={modal === "bulk" ? `${selectedIds.length} selected students · one route and stop pair` : selectedStudent ? `${selectedStudent.name} · ${selectedStudent.admissionNo}` : "Choose an enrolled student and transport assignment."} onClose={() => setModal("")} footer={<><Button variant="secondary" onClick={() => setModal("")}>Cancel</Button><Button variant="primary" disabled={!canSave || (modal === "bulk" ? !selectedIds.length : !selectedStudent)} onClick={modal === "bulk" ? saveBulk : saveAllocation} icon={<Check size={15}/>}>{modal === "bulk" ? "Allocate Students" : editing ? "Save Allocation" : "Confirm Allocation"}</Button></>}>
      <div className="sta-allocation-layout"><div className="sta-allocation-fields" style={formGrid}><label style={fieldStyle}>Student{modal === "bulk" ? <div style={valueBox}>{selectedIds.length ? `${selectedIds.length} selected` : "Select the enrolled students below"}</div> : <Select value={studentId} onChange={(value) => setStudentId(value)}><option value="">Select enrolled student</option>{students.filter((student) => !activeByStudent.has(String(student.id)) || String(student.id) === String(studentId)).map((student) => <option key={student.id} value={student.id}>{student.name} · {student.admissionNo} · {student.className} {student.section}</option>)}</Select>}</label>
        {modal === "bulk" && <div style={{ ...fieldStyle, gridColumn: "1 / -1" }}>Unallocated students<div style={{ maxHeight: 180, overflow: "auto", border: "1px solid #dbe3eb", borderRadius: 8, padding: 8, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 6 }}>{students.filter((student) => !activeByStudent.has(String(student.id))).map((student) => <label key={student.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: 7, borderRadius: 6, background: selectedIds.includes(String(student.id)) ? "#eff6ff" : "#fff", fontSize: 12, fontWeight: 500 }}><input type="checkbox" checked={selectedIds.includes(String(student.id))} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...current, String(student.id)] : current.filter((id) => id !== String(student.id)))}/>{student.name} · {student.admissionNo}</label>)}{students.every((student) => activeByStudent.has(String(student.id))) && <span style={{ color: "#64748b", fontWeight: 400 }}>All enrolled students already have an active transport assignment.</span>}</div></div>}
        <label style={fieldStyle}>Route<Select value={form.routeId} onChange={(value) => setForm((current) => ({ ...current, routeId: value, pickupStopId: "", dropStopId: "" }))}><option value="">Select active route</option>{activeRoutes.map((route) => { const v = vehicleById.get(route.vehicleId); const occ = allocations.filter((allocation) => activeAllocation(allocation) && (allocation.routeId === route.id || (v && allocation.vehicleId === v.id))).length; return <option key={route.id} value={route.id}>{route.routeCode} · {route.routeName} · {Math.max(0, Number(v?.seatingCapacity || 0) - occ)} seats left</option>; })}</Select></label>
        <label style={fieldStyle}>Transport Type<Select value={form.transportType} onChange={(value) => setForm((current) => ({ ...current, transportType: value, pickupStopId: value === "Drop Only" ? "" : current.pickupStopId, dropStopId: value === "Pickup Only" ? "" : current.dropStopId }))}>{TYPES.map((type) => <option key={type}>{type}</option>)}</Select></label>
        {form.transportType !== "Drop Only" && <label style={fieldStyle}>Pickup Stop<Select value={form.pickupStopId} onChange={(value) => setForm((current) => ({ ...current, pickupStopId: value }))}><option value="">Select pickup stop</option>{routeStops.map((stop) => <option key={stop.id} value={stop.id}>{stop.stopName} · {stop.pickupTime}</option>)}</Select></label>}
        {form.transportType !== "Pickup Only" && <label style={fieldStyle}>Drop Stop<Select value={form.dropStopId} onChange={(value) => setForm((current) => ({ ...current, dropStopId: value }))}><option value="">Select drop stop</option>{routeStops.map((stop) => <option key={stop.id} value={stop.id}>{stop.stopName} · {stop.dropTime}</option>)}</Select></label>}
        <label style={{ ...fieldStyle, gridColumn: "1 / -1" }}>Allocation note<textarea value={form.note} onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))} rows={3} placeholder="Optional note" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #dbe3eb", borderRadius: 8, padding: 10, resize: "vertical" }}/></label>
      </div><aside className="sta-allocation-aside">{selectedStudent && <section className="sta-info-card"><h3>Student Information</h3><div className="sta-selected-student"><Avatar student={selectedStudent}/><div><strong>{selectedStudent.name}</strong><small>{selectedStudent.admissionNo} · Roll No. {selectedStudent.rollNo || "—"}</small></div></div><dl><div><dt>Class & Section</dt><dd>{selectedStudent.className} · {selectedStudent.section || "—"}</dd></div><div><dt>Parent Name</dt><dd>{selectedStudent.parentName || "Unassigned"}</dd></div><div><dt>Parent Contact</dt><dd>{selectedStudent.mobile || "Unassigned"}</dd></div><div><dt>Residential Address</dt><dd>{selectedStudent.address || "Unassigned"}</dd></div></dl></section>}{formRoute && <section className="sta-info-card"><h3>Vehicle Information</h3><dl><div><dt>Vehicle Number</dt><dd>{routeVehicle?.regNo || "Unassigned"}</dd></div><div><dt>Driver Name</dt><dd>{routeDriver?.name || routeDriver?.fullName || "Unassigned"}</dd></div><div><dt>Attendant Name</dt><dd>{routeAttendant?.name || routeAttendant?.fullName || "Unassigned"}</dd></div><div><dt>Route</dt><dd>{formRoute.routeCode} · {formRoute.routeName}</dd></div><div><dt>Pickup Time</dt><dd>{routeStops.find((stop) => stop.id === form.pickupStopId)?.pickupTime || "Unassigned"}</dd></div><div><dt>Drop Time</dt><dd>{routeStops.find((stop) => stop.id === form.dropStopId)?.dropTime || "Unassigned"}</dd></div></dl></section>} {formRoute && <section className="sta-info-card"><h3>Seat Availability</h3><div className="sta-capacity-values"><div><span>Total Capacity</span><strong>{routeCapacity || "Not set"}</strong></div><div><span>Morning Occupancy</span><strong>{morningOccupied}</strong></div><div><span>Afternoon Occupancy</span><strong>{afternoonOccupied}</strong></div><div><span>Available Seats</span><strong>{Math.max(0, routeCapacity - routeOccupied)}</strong></div></div><div className="sta-capacity-track"><span style={{ width: routeCapacity ? `${Math.min(100, routeOccupied / routeCapacity * 100)}%` : "0%" }}/></div><small>Morning available: {formRoute.morningAvailableSeats ?? Math.max(0, routeCapacity - routeOccupied)} · Afternoon available: {formRoute.afternoonAvailableSeats ?? Math.max(0, routeCapacity - routeOccupied)}</small></section>}</aside></div>
    </Modal>}
    {modal === "discontinue" && <Modal title="Discontinue Transport" subtitle={`Release the current seat assigned to ${editing?.studentName || "this student"}.`} onClose={() => setModal("")} footer={<><Button variant="secondary" onClick={() => setModal("")}>Keep Allocation</Button><Button variant="primary" disabled={!clean(discontinueReason)} onClick={confirmDiscontinue}>Confirm Discontinuation</Button></>}><label style={fieldStyle}>Reason for discontinuation *<textarea autoFocus value={discontinueReason} onChange={(event) => setDiscontinueReason(event.target.value)} rows={4} placeholder="Enter the reason. This will be saved in allocation history." style={{ width: "100%", boxSizing: "border-box", border: "1px solid #dbe3eb", borderRadius: 8, padding: 10 }}/></label><div style={{ marginTop: 12, color: "#975a16", background: "#fffbeb", padding: 11, borderRadius: 8, fontSize: 12 }}>This marks transport as discontinued and immediately releases its route and vehicle seat.</div></Modal>}
  </main>;
}

const iconButton = { border: "1px solid var(--border)", background: "white", color: "#334155", borderRadius: 6, width: 29, height: 29, display: "grid", placeItems: "center", cursor: "pointer" };
const pageButton = { border: "1px solid #dbe3eb", background: "white", borderRadius: 7, width: 30, height: 30, display: "grid", placeItems: "center", cursor: "pointer" };
const formGrid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 14 };
const fieldStyle = { display: "grid", gap: 6, color: "#40566d", fontSize: 12, fontWeight: 650 };
const valueBox = { border: "1px solid #dbe3eb", borderRadius: 8, padding: "10px", fontSize: 12, color: "#64748b", fontWeight: 400 };
