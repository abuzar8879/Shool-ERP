import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Bus, CalendarDays, CheckCircle2, ClipboardList, Columns3, Download,
  FileBarChart, FileSpreadsheet, Fuel, MapPin, Printer, RotateCcw, Search,
  ShieldCheck, UsersRound, Wrench,
} from "lucide-react";
import { Button, Input, Pagination, SearchableSelect } from "../../components/ui/index.js";
import { getEnrolledStudents } from "../../data/studentDirectoryStore.js";

const REPORTS = [
  { id: "vehicles", title: "Vehicle Report", description: "Vehicle details and document status", icon: Bus },
  { id: "staff", title: "Driver & Attendant Report", description: "Staff assignments and verification details", icon: UsersRound },
  { id: "routes", title: "Route & Stop Report", description: "Route details, stops and timings", icon: MapPin },
  { id: "allocations", title: "Student Allocation Report", description: "Student-wise transport assignments", icon: ClipboardList },
  { id: "seats", title: "Seat Availability Report", description: "Vehicle capacity and trip occupancy", icon: CheckCircle2 },
  { id: "fees", title: "Transport Fee Report", description: "Configured transport charges by route", icon: FileBarChart },
  { id: "maintenance", title: "Vehicle Maintenance Report", description: "Saved service history and repair costs", icon: Wrench },
  { id: "fuel", title: "Fuel Expense Report", description: "Fuel usage and operating expenses", icon: Fuel },
  { id: "documents", title: "Document Expiry Report", description: "Vehicle document validity and expiry", icon: ShieldCheck },
];

const COLUMNS = {
  vehicles: [
    { key: "regNo", label: "Vehicle Registration Number" }, { key: "vehicleType", label: "Vehicle Type" }, { key: "manufacturer", label: "Manufacturer" }, { key: "model", label: "Model" }, { key: "seatingCapacity", label: "Seating Capacity", numeric: true }, { key: "driver", label: "Assigned Driver" }, { key: "attendant", label: "Assigned Attendant" }, { key: "route", label: "Assigned Route" }, { key: "gps", label: "GPS Availability" }, { key: "documentStatus", label: "Document Status" }, { key: "status", label: "Vehicle Status" },
  ],
  drivers: [
    { key: "name", label: "Employee Name" }, { key: "employeeId", label: "Employee ID" }, { key: "staffType", label: "Staff Type" }, { key: "mobile", label: "Mobile Number" }, { key: "vehicle", label: "Assigned Vehicle" }, { key: "route", label: "Assigned Route" }, { key: "verification", label: "Verification Status" }, { key: "licenceExpiry", label: "Licence Expiry" }, { key: "status", label: "Employment Status" },
  ],
  attendants: [
    { key: "name", label: "Employee Name" }, { key: "employeeId", label: "Employee ID" }, { key: "staffType", label: "Staff Type" }, { key: "mobile", label: "Mobile Number" }, { key: "vehicle", label: "Assigned Vehicle" }, { key: "route", label: "Assigned Route" }, { key: "verification", label: "Verification Status" }, { key: "status", label: "Employment Status" },
  ],
  routes: [
    { key: "routeCode", label: "Route Code" }, { key: "routeName", label: "Route Name" }, { key: "startPoint", label: "Starting Point" }, { key: "destination", label: "Destination" }, { key: "vehicle", label: "Vehicle" }, { key: "driver", label: "Driver" }, { key: "totalStops", label: "Total Stops", numeric: true }, { key: "distance", label: "Total Distance (km)", numeric: true }, { key: "allocated", label: "Allocated Students", numeric: true }, { key: "status", label: "Status" },
  ],
  stops: [
    { key: "routeName", label: "Route Name" }, { key: "sequence", label: "Stop Sequence", numeric: true }, { key: "stopCode", label: "Stop Code" }, { key: "stopName", label: "Stop Name" }, { key: "pickupTime", label: "Pickup Time" }, { key: "dropTime", label: "Drop Time" }, { key: "distance", label: "Distance (km)", numeric: true }, { key: "allocated", label: "Allocated Students", numeric: true }, { key: "status", label: "Status" },
  ],
  allocations: [
    { key: "studentName", label: "Student Name" }, { key: "admissionNo", label: "Admission Number" }, { key: "className", label: "Class" }, { key: "section", label: "Section" }, { key: "rollNo", label: "Roll Number" }, { key: "route", label: "Route" }, { key: "vehicle", label: "Vehicle" }, { key: "pickupStop", label: "Pickup Stop" }, { key: "dropStop", label: "Drop Stop" }, { key: "transportType", label: "Transport Type" }, { key: "parentContact", label: "Parent Contact" }, { key: "startDate", label: "Start Date" }, { key: "status", label: "Allocation Status" },
  ],
  seats: [
    { key: "vehicle", label: "Vehicle Number" }, { key: "route", label: "Route" }, { key: "capacity", label: "Total Capacity", numeric: true }, { key: "morningOccupied", label: "Morning Occupied", numeric: true }, { key: "morningAvailable", label: "Morning Available", numeric: true }, { key: "afternoonOccupied", label: "Afternoon Occupied", numeric: true }, { key: "afternoonAvailable", label: "Afternoon Available", numeric: true }, { key: "occupancy", label: "Occupancy %", numeric: true, total: false }, { key: "status", label: "Status" },
  ],
  fees: [
    { key: "plan", label: "Fee Plan" }, { key: "routeCode", label: "Route Code" }, { key: "route", label: "Route" }, { key: "frequency", label: "Billing Frequency" }, { key: "amount", label: "Configured Amount", numeric: true, money: true }, { key: "status", label: "Status" },
  ],
  maintenance: [
    { key: "vehicle", label: "Vehicle Number" }, { key: "maintenanceType", label: "Maintenance Type" }, { key: "serviceDate", label: "Service Date" }, { key: "provider", label: "Service Provider" }, { key: "odometer", label: "Odometer Reading", numeric: true, total: false }, { key: "cost", label: "Total Expense", numeric: true, money: true }, { key: "nextServiceDate", label: "Next Service Date" }, { key: "status", label: "Status" },
  ],
  fuel: [
    { key: "date", label: "Date" }, { key: "vehicle", label: "Vehicle Number" }, { key: "driver", label: "Driver" }, { key: "fuelType", label: "Fuel Type" }, { key: "quantity", label: "Quantity", numeric: true }, { key: "rate", label: "Rate per Unit", numeric: true, money: true, total: false }, { key: "amount", label: "Total Amount", numeric: true, money: true }, { key: "odometer", label: "Odometer Reading", numeric: true, total: false }, { key: "mileage", label: "Mileage", numeric: true, total: false },
  ],
  documents: [
    { key: "vehicle", label: "Vehicle Number" }, { key: "documentType", label: "Document Type" }, { key: "documentNumber", label: "Document Number" }, { key: "issueDate", label: "Issue Date" }, { key: "expiryDate", label: "Expiry Date" }, { key: "daysRemaining", label: "Days Remaining", numeric: true, total: false }, { key: "status", label: "Status" },
  ],
};

const SUBTABS = {
  staff: ["Drivers", "Attendants"],
  routes: ["Route-wise Report", "Stop-wise Report"],
  allocations: ["Allocated Students", "Unallocated Students", "Discontinued Transport", "Scheduled Allocations"],
  fees: ["Fee Configuration"],
};
const FILTERS = {
  vehicles: ["vehicle", "vehicleType", "driver", "route", "documentStatus", "status", "search"],
  staff: ["vehicle", "route", "status", "search"],
  routes: ["route", "vehicle", "driver", "status", "search"],
  allocations: ["class", "section", "student", "route", "stop", "vehicle", "transportType", "fromDate", "toDate", "status", "search"],
  seats: ["route", "vehicle", "status", "search"],
  fees: ["route", "status", "search"],
  maintenance: ["vehicle", "maintenanceType", "fromDate", "toDate", "status", "search"],
  fuel: ["vehicle", "driver", "fuelType", "fromDate", "toDate", "search"],
  documents: ["vehicle", "documentType", "documentStatus", "fromDate", "toDate", "search"],
};

const EMPTY_FILTERS = { class: "", section: "", student: "", route: "", stop: "", vehicle: "", driver: "", attendant: "", vehicleType: "", transportType: "", maintenanceType: "", documentType: "", documentStatus: "", status: "", fromDate: "", toDate: "", search: "", academicYear: "", branch: "" };
const isLive = (allocation) => ["", "active", "allocated", "confirmed"].includes(String(allocation?.status || "").toLowerCase());
const fmtTime = (value) => {
  if (!value) return "—";
  const parts = String(value).split(":").map(Number);
  if (parts.length < 2 || !Number.isFinite(parts[0])) return value;
  return `${parts[0] % 12 || 12}:${String(parts[1]).padStart(2, "0")} ${parts[0] >= 12 ? "PM" : "AM"}`;
};
const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function TransportReportsPage({
  activeSchool = null, activeBranch = null, branches = [], activeYear = null, academicYears = [],
  vehicles = [], drivers = [], attendants = [], routes = [], stops = [], allocations = [],
  feePlans = [], maintenance = [], fuelExpenses = [],
}) {
  const [reportId, setReportId] = useState("");
  const [subTab, setSubTab] = useState("");
  const [generated, setGenerated] = useState(false);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [hiddenColumns, setHiddenColumns] = useState([]);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [sort, setSort] = useState({ key: "", direction: "asc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const students = useMemo(() => getEnrolledStudents(), []);
  const scopedStudents = useMemo(() => students.filter((student) => (!activeYear?.id || !student.academicYearId || student.academicYearId === activeYear.id) && (!activeBranch?.id || !student.branchId || student.branchId === activeBranch.id)), [students, activeYear?.id, activeBranch?.id]);
  const availableYears = academicYears.length ? academicYears : activeYear ? [activeYear] : [];
  const report = REPORTS.find((item) => item.id === reportId);
  const studentById = useMemo(() => new Map(students.map((student) => [String(student.id), student])), [students]);
  const routeById = useMemo(() => new Map(routes.map((route) => [String(route.id), route])), [routes]);
  const vehicleById = useMemo(() => new Map(vehicles.map((vehicle) => [String(vehicle.id), vehicle])), [vehicles]);
  const stopById = useMemo(() => new Map(stops.map((stop) => [String(stop.id), stop])), [stops]);

  function chooseReport(id) {
    setReportId(id); setSubTab((SUBTABS[id] || [])[0] || ""); setGenerated(false);
    setFilters(EMPTY_FILTERS); setHiddenColumns([]); setSort({ key: "", direction: "asc" }); setPage(1); setColumnsOpen(false);
  }
  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value, ...(key === "route" ? { stop: "" } : {}), ...(key === "class" ? { section: "" } : {}) }));
    setPage(1);
  }
  function resetFilters() { setFilters(EMPTY_FILTERS); setGenerated(false); setPage(1); setHiddenColumns([]); }

  const reportRows = useMemo(() => {
    if (!reportId) return [];
    const allocByRoute = new Map();
    allocations.filter(isLive).forEach((allocation) => allocByRoute.set(String(allocation.routeId), [...(allocByRoute.get(String(allocation.routeId)) || []), allocation]));
    const driverFor = (vehicle) => drivers.find((item) => item.id === vehicle?.driverId);
    const attendantFor = (vehicle) => attendants.find((item) => item.id === vehicle?.attendantId);
    const routeForVehicle = (vehicle) => routes.find((route) => route.vehicleId === vehicle?.id || route.id === vehicle?.routeId);
    const stopCount = (routeId) => stops.filter((stop) => String(stop.routeId) === String(routeId)).length;
    const allocationCount = (routeId) => (allocByRoute.get(String(routeId)) || []).length;

    if (reportId === "vehicles") return vehicles.map((vehicle) => {
      const route = routeForVehicle(vehicle); const driver = driverFor(vehicle); const attendant = attendantFor(vehicle);
      const docs = vehicle.documents || [];
      const documentStatus = docs.some((doc) => doc.status === "Expired") ? "Expired" : docs.some((doc) => doc.status === "Expiring Soon") ? "Expiring Soon" : docs.some((doc) => doc.status === "Missing") ? "Missing" : docs.length ? "Valid" : "Missing";
      return { key: vehicle.id, vehicleId: vehicle.id, routeId: route?.id || "", driverId: driver?.id || "", regNo: vehicle.regNo || "—", vehicleType: vehicle.vehicleType || "—", manufacturer: vehicle.manufacturer || "—", model: vehicle.model || "—", seatingCapacity: Number(vehicle.seatingCapacity || 0), driver: driver?.name || "—", attendant: attendant?.name || "—", route: route ? `${route.routeCode} · ${route.routeName}` : "Unassigned", gps: vehicle.gpsInstalled === "Yes" ? `Available (${vehicle.gpsDeviceId || "device listed"})` : "Unavailable", documentStatus, status: vehicle.status || "—", academicYearId: vehicle.academicYearId, branchId: vehicle.branchId, dateValue: "" };
    });
    if (reportId === "staff") {
      const source = subTab === "Attendants" ? attendants : drivers;
      return source.map((person) => {
        const vehicle = vehicleById.get(String(person.vehicleId)) || vehicles.find((item) => item.driverId === person.id || item.attendantId === person.id);
        const route = routes.find((item) => item.id === person.routeId) || routeForVehicle(vehicle);
        return { key: person.id, vehicleId: vehicle?.id || "", routeId: route?.id || "", driverId: subTab === "Drivers" ? person.id : "", attendantId: subTab === "Attendants" ? person.id : "", name: person.name || person.fullName || "—", employeeId: person.employeeId || person.staffId || "—", staffType: subTab === "Attendants" ? "Attendant" : "Driver", mobile: person.mobile || person.phone || "—", vehicle: vehicle?.regNo || "Unassigned", route: route ? `${route.routeCode} · ${route.routeName}` : "Unassigned", verification: person.verificationStatus || "—", licenceExpiry: subTab === "Drivers" ? (person.expiryDate || person.licenceExpiry || "—") : undefined, status: person.status || "—", academicYearId: person.academicYearId, branchId: person.branchId, dateValue: person.joiningDate || "" };
      });
    }
    if (reportId === "routes") {
      if (subTab === "Stop-wise Report") return stops.map((stop) => {
        const route = routeById.get(String(stop.routeId));
        return { key: stop.id, routeId: route?.id || stop.routeId || "", vehicleId: route?.vehicleId || "", stopId: stop.id, routeName: route?.routeName || "—", sequence: Number(stop.sequence || 0), stopCode: stop.stopCode || "—", stopName: stop.stopName || stop.name || "—", pickupTime: fmtTime(stop.pickupTime), dropTime: fmtTime(stop.dropTime), distance: Number(stop.distanceKm || 0), allocated: Number(stop.allocatedStudents || 0), status: stop.status || "—", academicYearId: stop.academicYearId || route?.academicYearId, branchId: stop.branchId || route?.branchId, dateValue: "" };
      });
      return routes.map((route) => {
        const vehicle = vehicleById.get(String(route.vehicleId)); const driver = driverFor(vehicle);
        return { key: route.id, routeId: route.id, vehicleId: vehicle?.id || "", driverId: driver?.id || "", routeCode: route.routeCode || "—", routeName: route.routeName || "—", startPoint: route.startPoint || route.startingPoint || "—", destination: route.destination || "—", vehicle: vehicle?.regNo || "Unassigned", driver: driver?.name || "—", totalStops: stopCount(route.id), distance: Number(route.distanceKm || 0), allocated: allocationCount(route.id), status: route.status || "—", academicYearId: route.academicYearId, branchId: route.branchId, dateValue: "" };
      });
    }
    if (reportId === "allocations") {
      if (subTab === "Unallocated Students") {
        const allocatedIds = new Set(allocations.filter(isLive).map((allocation) => String(allocation.studentId)));
        return scopedStudents.filter((student) => !allocatedIds.has(String(student.id))).map((student) => ({ key: `unallocated-${student.id}`, studentId: student.id, studentName: student.name || "—", admissionNo: student.admissionNo || "—", className: student.className || "—", section: student.section || "—", rollNo: student.rollNo || "—", route: "—", vehicle: "—", pickupStop: "—", dropStop: "—", transportType: "—", parentContact: student.mobile || student.parentMobile || "—", startDate: "—", status: "Unallocated", academicYearId: student.academicYearId, branchId: student.branchId, dateValue: "" }));
      }
      const selectedAllocations = subTab === "Discontinued Transport" ? allocations.filter((allocation) => ["discontinued", "cancelled", "canceled", "inactive"].includes(String(allocation.status || "").toLowerCase()))
        : subTab === "Scheduled Allocations" ? allocations.filter((allocation) => String(allocation.status || "").toLowerCase() === "scheduled")
        : allocations.filter(isLive);
      return selectedAllocations.map((allocation) => {
        const student = studentById.get(String(allocation.studentId)); const route = routeById.get(String(allocation.routeId));
        const vehicle = vehicleById.get(String(allocation.vehicleId || route?.vehicleId));
        const pickup = stopById.get(String(allocation.pickupStopId || allocation.stopId)); const drop = stopById.get(String(allocation.dropStopId));
        return { key: allocation.id, studentId: allocation.studentId, routeId: route?.id || allocation.routeId || "", vehicleId: vehicle?.id || "", stopId: pickup?.id || drop?.id || "", studentName: allocation.studentName || student?.name || "—", admissionNo: allocation.admissionNo || allocation.studentCode || student?.admissionNo || "—", className: allocation.className || student?.className || "—", section: allocation.section || student?.section || "—", rollNo: allocation.rollNo || student?.rollNo || "—", route: route ? `${route.routeCode} · ${route.routeName}` : "—", vehicle: vehicle?.regNo || "—", pickupStop: pickup?.stopName || "—", dropStop: drop?.stopName || "—", transportType: allocation.transportType || "—", parentContact: student?.mobile || student?.parentMobile || allocation.parentContact || "—", startDate: allocation.startDate || allocation.allocatedAt?.slice?.(0, 10) || "—", status: allocation.status || "Allocated", academicYearId: allocation.academicYearId || student?.academicYearId, branchId: allocation.branchId || student?.branchId, dateValue: allocation.startDate || allocation.allocatedAt?.slice?.(0, 10) || "" };
      });
    }
    if (reportId === "seats") return routes.map((route) => {
      const vehicle = vehicleById.get(String(route.vehicleId)); const rows = allocByRoute.get(String(route.id)) || [];
      const capacity = Number(vehicle?.seatingCapacity || 0);
      const morning = rows.filter((allocation) => allocation.transportType !== "Drop Only").length;
      const afternoon = rows.filter((allocation) => allocation.transportType !== "Pickup Only").length;
      return { key: route.id, routeId: route.id, vehicleId: vehicle?.id || "", vehicle: vehicle?.regNo || "Unassigned", route: `${route.routeCode || ""} · ${route.routeName || ""}`.trim(), capacity: vehicle ? capacity : 0, morningOccupied: morning, morningAvailable: vehicle ? Math.max(0, capacity - morning) : 0, afternoonOccupied: afternoon, afternoonAvailable: vehicle ? Math.max(0, capacity - afternoon) : 0, occupancy: capacity ? Math.round((Math.max(morning, afternoon) / capacity) * 100) : 0, status: route.status || "—", academicYearId: route.academicYearId, branchId: route.branchId, dateValue: "" };
    });
    if (reportId === "fees") return feePlans.map((plan) => {
      const route = routeById.get(String(plan.routeId));
      return { key: plan.id, routeId: route?.id || plan.routeId || "", plan: plan.name || "Transport Fee Plan", routeCode: route?.routeCode || "—", route: route?.routeName || "—", frequency: plan.frequency || "—", amount: Number(plan.amount || 0), status: plan.status || "—", academicYearId: plan.academicYearId, branchId: plan.branchId, dateValue: "" };
    });
    if (reportId === "maintenance") return maintenance.map((item) => {
      const vehicle = vehicleById.get(String(item.vehicleId)); const route = routes.find((entry) => entry.vehicleId === vehicle?.id);
      return { key: item.id, vehicleId: vehicle?.id || item.vehicleId || "", routeId: route?.id || "", vehicle: vehicle?.regNo || "—", maintenanceType: item.category || "—", serviceDate: item.date || "—", provider: item.vendor || "—", odometer: Number(item.odometer || 0), cost: Number(item.cost || 0), nextServiceDate: item.nextServiceDate || "—", status: item.status || "—", academicYearId: item.academicYearId || vehicle?.academicYearId, branchId: item.branchId || vehicle?.branchId, dateValue: item.date || "" };
    });
    if (reportId === "fuel") return fuelExpenses.map((item) => {
      const vehicle = vehicleById.get(String(item.vehicleId)); const driver = drivers.find((entry) => entry.id === item.driverId) || driverFor(vehicle);
      return { key: item.id, vehicleId: vehicle?.id || item.vehicleId || "", driverId: driver?.id || "", date: item.date || item.fuelDate || "—", vehicle: vehicle?.regNo || "—", driver: driver?.name || "—", fuelType: item.fuelType || vehicle?.fuelType || "—", quantity: Number(item.quantity || 0), rate: Number(item.rate || item.ratePerUnit || 0), amount: Number(item.amount || item.totalAmount || (Number(item.quantity || 0) * Number(item.rate || item.ratePerUnit || 0))), odometer: Number(item.odometer || 0), mileage: Number(item.mileage || 0), academicYearId: item.academicYearId || vehicle?.academicYearId, branchId: item.branchId || vehicle?.branchId, dateValue: item.date || item.fuelDate || "" };
    });
    if (reportId === "documents") {
      const rows = [];
      vehicles.forEach((vehicle) => {
        const docs = vehicle.documents || [];
        docs.forEach((doc) => {
          const expiryDate = doc.expiryDate || vehicle[`${doc.key}Expiry`] || "";
          const daysRemaining = expiryDate ? Math.ceil((new Date(`${expiryDate}T00:00:00`) - new Date(new Date().toDateString())) / 86400000) : null;
          const status = doc.status === "Missing" || !expiryDate ? "Missing" : daysRemaining < 0 ? "Expired" : daysRemaining <= 30 ? "Expiring Soon" : "Valid";
          const numberKey = { rc: "regNo", insurance: "insurancePolicyNo", fitness: "fitnessNo", puc: "pucNo", permit: "permitNo" }[doc.key];
          rows.push({ key: `${vehicle.id}-${doc.key}`, vehicleId: vehicle.id, vehicle: vehicle.regNo || "—", documentType: doc.label || doc.key || "Vehicle document", documentNumber: (numberKey && vehicle[numberKey]) || "—", issueDate: doc.issueDate || "—", expiryDate: expiryDate || "—", daysRemaining: daysRemaining ?? "—", status, documentStatus: status, academicYearId: vehicle.academicYearId, branchId: vehicle.branchId, dateValue: expiryDate });
        });
      });
      return rows;
    }
    return [];
  }, [reportId, subTab, vehicles, drivers, attendants, routes, stops, allocations, feePlans, maintenance, fuelExpenses, scopedStudents, studentById, routeById, vehicleById, stopById]);

  const filterOptions = useMemo(() => {
    const options = {
      class: [...new Set(scopedStudents.map((student) => student.className).filter(Boolean))].map((value) => ({ value, label: value })),
      section: [...new Set(scopedStudents.filter((student) => !filters.class || student.className === filters.class).map((student) => student.section).filter(Boolean))].map((value) => ({ value, label: value })),
      student: scopedStudents.map((student) => ({ value: String(student.id), label: `${student.name || "Student"} · ${student.admissionNo || ""}` })),
      route: routes.map((route) => ({ value: String(route.id), label: `${route.routeCode || "Route"} · ${route.routeName || ""}` })),
      stop: stops.filter((stop) => !filters.route || String(stop.routeId) === String(filters.route)).map((stop) => ({ value: String(stop.id), label: `${stop.stopCode || "Stop"} · ${stop.stopName || stop.name || ""}` })),
      vehicle: vehicles.map((vehicle) => ({ value: String(vehicle.id), label: `${vehicle.regNo || "Vehicle"} · ${vehicle.vehicleType || ""}` })),
      driver: drivers.map((driver) => ({ value: String(driver.id), label: driver.name || driver.fullName || "Driver" })),
      attendant: attendants.map((person) => ({ value: String(person.id), label: person.name || person.fullName || "Attendant" })),
      vehicleType: [...new Set(vehicles.map((vehicle) => vehicle.vehicleType).filter(Boolean))].map((value) => ({ value, label: value })),
      transportType: [...new Set(allocations.map((allocation) => allocation.transportType).filter(Boolean))].map((value) => ({ value, label: value })),
      maintenanceType: [...new Set(maintenance.map((item) => item.category).filter(Boolean))].map((value) => ({ value, label: value })),
      documentType: [...new Set(vehicles.flatMap((vehicle) => (vehicle.documents || []).map((doc) => doc.label).filter(Boolean)))].map((value) => ({ value, label: value })),
      documentStatus: ["Valid", "Expiring Soon", "Expired", "Missing"].map((value) => ({ value, label: value })),
      status: [...new Set(reportRows.map((row) => row.status).filter(Boolean))].map((value) => ({ value, label: value })),
      academicYear: availableYears.map((year) => ({ value: String(year.id), label: year.name })),
      branch: branches.map((branch) => ({ value: String(branch.id), label: branch.name })),
    };
    return options;
  }, [scopedStudents, filters.class, routes, stops, vehicles, drivers, attendants, allocations, maintenance, reportRows, availableYears, branches]);

  const filteredRows = useMemo(() => {
    const searchableFields = (row) => Object.entries(row).filter(([key]) => !["key", "academicYearId", "branchId", "dateValue"].includes(key)).map(([, value]) => String(value ?? "")).join(" ").toLowerCase();
    return reportRows.filter((row) => {
      if (filters.search && !searchableFields(row).includes(filters.search.trim().toLowerCase())) return false;
      if (filters.academicYear && row.academicYearId && String(row.academicYearId) !== String(filters.academicYear)) return false;
      if (filters.branch && row.branchId && String(row.branchId) !== String(filters.branch)) return false;
      if (filters.class && row.className !== filters.class) return false;
      if (filters.section && row.section !== filters.section) return false;
      if (filters.student && String(row.studentId) !== String(filters.student)) return false;
      if (filters.route && String(row.routeId) !== String(filters.route)) return false;
      if (filters.stop && String(row.stopId) !== String(filters.stop)) return false;
      if (filters.vehicle && String(row.vehicleId) !== String(filters.vehicle)) return false;
      if (filters.driver && String(row.driverId) !== String(filters.driver)) return false;
      if (filters.attendant && String(row.attendantId) !== String(filters.attendant)) return false;
      if (filters.vehicleType && row.vehicleType !== filters.vehicleType) return false;
      if (filters.fuelType && row.fuelType !== filters.fuelType) return false;
      if (filters.transportType && row.transportType !== filters.transportType) return false;
      if (filters.maintenanceType && row.maintenanceType !== filters.maintenanceType) return false;
      if (filters.documentType && row.documentType !== filters.documentType) return false;
      if (filters.documentStatus && row.documentStatus !== filters.documentStatus) return false;
      if (filters.status && row.status !== filters.status) return false;
      if (filters.fromDate && (!row.dateValue || row.dateValue < filters.fromDate)) return false;
      if (filters.toDate && (!row.dateValue || row.dateValue > filters.toDate)) return false;
      return true;
    });
  }, [reportRows, filters]);

  const columns = COLUMNS[reportId === "staff" ? (subTab === "Attendants" ? "attendants" : "drivers") : reportId === "routes" ? (subTab === "Stop-wise Report" ? "stops" : "routes") : reportId] || [];
  const visibleColumns = columns.filter((column) => !hiddenColumns.includes(column.key));
  const sortedRows = useMemo(() => {
    if (!sort.key) return filteredRows;
    const sign = sort.direction === "asc" ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const av = a[sort.key]; const bv = b[sort.key];
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * sign;
      return String(av ?? "").localeCompare(String(bv ?? ""), undefined, { numeric: true, sensitivity: "base" }) * sign;
    });
  }, [filteredRows, sort]);
  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const schoolName = activeSchool?.name || activeSchool?.schoolName || "School";
  const branchName = activeBranch?.name || "All branches";
  const yearName = activeYear?.name || "Academic year";
  const generatedDate = new Date().toLocaleString("en-IN");

  function toggleSort(key) { setSort((current) => current.key === key ? { key, direction: current.direction === "asc" ? "desc" : "asc" } : { key, direction: "asc" }); setPage(1); }
  function toggleColumn(key) { setHiddenColumns((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key]); }
  function selectAllColumns() { setHiddenColumns([]); }
  function clearColumns() { setHiddenColumns(columns.map((column) => column.key)); }

  const exportRows = sortedRows.map((row) => visibleColumns.map((column) => row[column.key] ?? ""));
  function exportExcel() {
    if (!generated || !sortedRows.length || !visibleColumns.length) return;
    const header = [[schoolName], [branchName, yearName], [report?.title || "Transport Report"], [filters.fromDate || filters.toDate ? `Date range: ${filters.fromDate || "Any"} to ${filters.toDate || "Any"}` : ""], [`Generated: ${generatedDate}`], [], visibleColumns.map((column) => column.label), ...exportRows];
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(header), "Transport Report");
    XLSX.writeFile(book, `${(report?.title || "Transport_Report").replace(/[^a-z0-9]+/gi, "_")}.xlsx`);
  }
  function printReport() { if (generated && sortedRows.length && visibleColumns.length) window.print(); }

  const filterLabel = { class: "Class", section: "Section", student: "Student", route: "Route", stop: "Stop", vehicle: "Vehicle", driver: "Driver", attendant: "Attendant", vehicleType: "Vehicle Type", transportType: "Transport Type", maintenanceType: "Maintenance Type", documentType: "Document Type", documentStatus: "Document Status", status: "Status" };
  const selectedFilterKeys = FILTERS[reportId] || [];

  return <main className="transport-reports-page">
    <style>{`
      .transport-reports-page{--rp-navy:#102a56;--rp-blue:#2563eb;--rp-border:var(--border,#e2e8f0);width:100%;min-width:0;display:flex;flex-direction:column;gap:16px;padding:0 0 28px;color:#334155}.transport-reports-page *{box-sizing:border-box}.rp-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}.rp-header h1{margin:0;color:var(--rp-navy);font-size:24px;font-weight:700;letter-spacing:-.02em}.rp-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted,#64748b)}.rp-head-actions{display:flex;gap:8px;flex-wrap:wrap}
      .rp-card-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.rp-report-card{height:100%;min-height:84px;min-width:0;padding:14px 16px;border-radius:12px;display:flex;align-items:flex-start;gap:12px;text-align:left;cursor:pointer;transition:border-color .15s,background-color .15s,box-shadow .15s}.rp-report-card:hover{box-shadow:0 2px 8px #0f172a0f}.rp-report-card.selected{background:#eff6ff;border:1.5px solid #2563eb}.rp-report-card:not(.selected){background:#fff;border:1px solid var(--rp-border)}.rp-report-icon{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex:none}.rp-report-card-title{font-size:14px;font-weight:700;line-height:1.3;color:var(--rp-navy)}.rp-report-card.selected .rp-report-card-title{color:#1d4ed8}.rp-report-card-desc{font-size:12px;line-height:1.4;color:#64748b;margin-top:3px}
      .rp-subtabs{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid var(--rp-border)}.rp-subtabs button{flex:0 0 auto;border:0;border-bottom:2px solid transparent;background:none;padding:9px 13px;color:#64748b;font-size:12.5px;font-weight:550;cursor:pointer}.rp-subtabs button.active{border-bottom-color:#2563eb;color:#1d4ed8;font-weight:700}
      .rp-filters{padding:15px;background:#fff;border:1px solid var(--rp-border);border-radius:12px}.rp-filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;align-items:end}.rp-field{display:flex;flex-direction:column;gap:5px;min-width:0;color:#334155;font-size:12px;font-weight:600}.rp-field input,.rp-field select{height:38px;min-width:0;width:100%;box-sizing:border-box}.rp-field .rp-search-box{position:relative}.rp-search-box svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#94a3b8;z-index:1}.rp-search-box input{padding-left:32px!important}.rp-filter-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid var(--rp-border)}
      .rp-empty{background:#fff;border:1px solid var(--rp-border);border-radius:12px;padding:48px 24px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:9px;color:#64748b}.rp-empty-icon{width:52px;height:52px;border-radius:13px;background:#eff6ff;color:#1d4ed8;display:grid;place-items:center;margin-bottom:3px}.rp-empty strong{font-size:15px;color:var(--rp-navy)}.rp-empty span{font-size:13px;max-width:480px}
      .rp-results{background:#fff;border:1px solid var(--rp-border);border-radius:12px;overflow:visible}.rp-results-head{min-height:52px;padding:10px 14px;border-bottom:1px solid var(--rp-border);display:flex;justify-content:space-between;align-items:center;gap:10px;position:relative}.rp-results-title{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.rp-results-title strong{font-size:14.5px;color:var(--rp-navy)}.rp-results-title span{font-size:12px;color:#64748b}.rp-column-wrap{position:relative}.rp-column-menu{position:absolute;z-index:20;right:0;top:calc(100% + 6px);min-width:235px;max-height:380px;overflow:auto;padding:10px;background:#fff;border:1px solid var(--rp-border);border-radius:10px;box-shadow:0 12px 30px #0f172a24}.rp-column-actions{display:flex;justify-content:space-between;padding-bottom:7px;margin-bottom:5px;border-bottom:1px solid var(--rp-border)}.rp-column-actions button{padding:0;border:0;background:none;color:#1d4ed8;font-size:11.5px;font-weight:650;cursor:pointer}.rp-column-actions button:last-child{color:#64748b}.rp-column-menu label{display:flex;align-items:center;gap:7px;padding:4px 2px;color:#334155;font-size:12px;cursor:pointer}.rp-column-menu input{accent-color:#2563eb}.rp-table-scroll{max-width:100%;overflow:auto}.rp-table{width:100%;min-width:850px;border-collapse:collapse;font-size:13px}.rp-table th{padding:11px 12px;background:#f8fafc;color:#475569;font-size:12px;font-weight:700;text-align:left;white-space:nowrap;border-bottom:1px solid var(--rp-border);cursor:pointer}.rp-table td{padding:10px 12px;border-bottom:1px solid #edf1f5;color:#334155;vertical-align:middle;white-space:nowrap}.rp-table tbody tr:last-child td{border-bottom:0}.rp-numeric{text-align:right;font-variant-numeric:tabular-nums}.rp-badge{display:inline-flex;align-items:center;padding:2px 9px;border:1px solid;border-radius:999px;font-size:11px;font-weight:600;white-space:nowrap}.rp-badge.good{background:#ecfdf5;color:#15803d;border-color:#bbf7d0}.rp-badge.warn{background:#fff7ed;color:#c2410c;border-color:#fed7aa}.rp-badge.bad{background:#fef2f2;color:#b91c1c;border-color:#fecaca}.rp-badge.info{background:#eff6ff;color:#1d4ed8;border-color:#bfdbfe}.rp-badge.neutral{background:#f1f5f9;color:#64748b;border-color:#cbd5e1}.rp-bar{display:grid;gap:4px;min-width:90px}.rp-bar>span{display:flex;justify-content:space-between;gap:6px;font-size:10px;color:#64748b}.rp-bar i{height:5px;border-radius:5px;background:#e2e8f0;overflow:hidden}.rp-bar b{display:block;height:100%;background:#2563eb}.rp-table-empty{padding:36px 20px!important;text-align:center;color:#64748b!important;white-space:normal!important}.rp-total-row td{background:#eff6ff;border-top:2px solid #bfdbfe;font-weight:700;color:var(--rp-navy)}.rp-results-foot{padding:4px 14px 10px;border-top:1px solid var(--rp-border)}.rp-page-size{height:30px;border:1px solid var(--rp-border);border-radius:6px;padding:0 6px;background:#fff;color:#334155}
      @media(max-width:900px){.rp-card-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.rp-header{align-items:flex-start;flex-direction:column}.rp-head-actions{width:100%}.rp-head-actions>*{flex:1}.rp-card-grid{grid-template-columns:1fr}.rp-report-card{min-height:74px}.rp-filter-grid{grid-template-columns:1fr 1fr}.rp-filter-actions{flex-wrap:wrap}.rp-results-head{align-items:flex-start;flex-direction:column}.rp-column-wrap{align-self:flex-end}}@media(max-width:430px){.rp-filter-grid{grid-template-columns:1fr}}
      .rp-print-header{display:flex;align-items:center;gap:14px;border-bottom:2px solid #1d4ed8;padding-bottom:12px;margin-bottom:14px}.rp-print-header img{width:56px;height:56px;object-fit:contain}.rp-print-header h1{font-size:20px;color:#102a56;margin:0 0 5px}.rp-print-header p{font-size:11px;color:#475569;margin:3px 0}.rp-print-meta{display:flex;gap:20px;flex-wrap:wrap;font-size:10px;color:#475569;margin:12px 0 16px}
      @media print{body *{visibility:hidden!important}.rp-print-root,.rp-print-root *{visibility:visible!important}.rp-print-root{display:block!important;position:absolute;inset:0;padding:16mm;background:#fff;color:#1e293b;font:12px Arial,sans-serif}.rp-print-root table{width:100%;border-collapse:collapse;font-size:10px}.rp-print-root th,.rp-print-root td{padding:7px;border:1px solid #cbd5e1;text-align:left}.rp-print-root th{background:#eff6ff}}
    `}</style>

    <header className="rp-header"><div><h1>Transport Reports</h1><p>Generate and export transport-related reports.</p></div><div className="rp-head-actions"><Button variant="secondary" disabled={!generated || !filteredRows.length || !visibleColumns.length} onClick={printReport}><Printer size={14}/> Print</Button><Button variant="secondary" disabled={!generated || !filteredRows.length || !visibleColumns.length} onClick={printReport}><Download size={14}/> Download PDF</Button><Button variant="primary" disabled={!generated || !filteredRows.length || !visibleColumns.length} onClick={exportExcel}><FileSpreadsheet size={14}/> Export Excel</Button></div></header>

    <section className="rp-card-grid" aria-label="Select a transport report">{REPORTS.map(({ id, title, description, icon: Icon }) => {
      const selected = reportId === id;
      return <button key={id} type="button" className={`rp-report-card ${selected ? "selected" : ""}`} aria-pressed={selected} onClick={() => chooseReport(id)}><span className="rp-report-icon" style={{ background: selected ? "#2563eb" : "#f1f5f9", color: selected ? "#fff" : "#1d4ed8" }}><Icon size={18}/></span><span style={{ minWidth: 0 }}><span className="rp-report-card-title">{title}</span><span className="rp-report-card-desc">{description}</span></span></button>;
    })}</section>

    {reportId && SUBTABS[reportId] && SUBTABS[reportId].length > 1 && <nav className="rp-subtabs" aria-label={`${report?.title} views`}>{SUBTABS[reportId].map((tab) => <button key={tab} type="button" className={subTab === tab ? "active" : ""} onClick={() => { setSubTab(tab); setGenerated(false); setHiddenColumns([]); setPage(1); }}>{tab}</button>)}</nav>}

    {reportId && <section className="rp-filters"><div className="rp-filter-grid">
      {availableYears.length > 0 && <label className="rp-field">Academic Year<SearchableSelect options={[{ value: "", label: "All loaded years" }, ...filterOptions.academicYear]} value={filters.academicYear} onChange={(value) => updateFilter("academicYear", value || "")}/></label>}
      {branches.length > 1 && <label className="rp-field">Branch<SearchableSelect options={[{ value: "", label: "All loaded branches" }, ...filterOptions.branch]} value={filters.branch} onChange={(value) => updateFilter("branch", value || "")}/></label>}
      {selectedFilterKeys.includes("class") && <label className="rp-field">{filterLabel.class}<SearchableSelect options={[{ value: "", label: "All classes" }, ...(filterOptions.class || [])]} value={filters.class} onChange={(value) => updateFilter("class", value || "")}/></label>}
      {selectedFilterKeys.includes("section") && <label className="rp-field">{filterLabel.section}<SearchableSelect options={[{ value: "", label: "All sections" }, ...(filterOptions.section || [])]} value={filters.section} onChange={(value) => updateFilter("section", value || "")} disabled={!filters.class}/></label>}
      {selectedFilterKeys.includes("student") && <label className="rp-field">{filterLabel.student}<SearchableSelect options={[{ value: "", label: "All students" }, ...(filterOptions.student || [])]} value={filters.student} onChange={(value) => updateFilter("student", value || "")}/></label>}
      {selectedFilterKeys.includes("route") && <label className="rp-field">{filterLabel.route}<SearchableSelect options={[{ value: "", label: "All routes" }, ...(filterOptions.route || [])]} value={filters.route} onChange={(value) => updateFilter("route", value || "")}/></label>}
      {(selectedFilterKeys.includes("stop") || (reportId === "routes" && subTab === "Stop-wise Report")) && <label className="rp-field">{filterLabel.stop}<SearchableSelect options={[{ value: "", label: "All stops" }, ...(filterOptions.stop || [])]} value={filters.stop} onChange={(value) => updateFilter("stop", value || "")} disabled={!filters.route}/></label>}
      {selectedFilterKeys.includes("vehicle") && <label className="rp-field">{filterLabel.vehicle}<SearchableSelect options={[{ value: "", label: "All vehicles" }, ...(filterOptions.vehicle || [])]} value={filters.vehicle} onChange={(value) => updateFilter("vehicle", value || "")}/></label>}
      {selectedFilterKeys.includes("vehicleType") && <label className="rp-field">{filterLabel.vehicleType}<SearchableSelect options={[{ value: "", label: "All types" }, ...(filterOptions.vehicleType || [])]} value={filters.vehicleType} onChange={(value) => updateFilter("vehicleType", value || "")}/></label>}
      {(selectedFilterKeys.includes("driver") || (reportId === "staff" && subTab === "Drivers")) && <label className="rp-field">{filterLabel.driver}<SearchableSelect options={[{ value: "", label: "All drivers" }, ...(filterOptions.driver || [])]} value={filters.driver} onChange={(value) => updateFilter("driver", value || "")}/></label>}
      {(selectedFilterKeys.includes("attendant") || (reportId === "staff" && subTab === "Attendants")) && <label className="rp-field">{filterLabel.attendant}<SearchableSelect options={[{ value: "", label: "All attendants" }, ...(filterOptions.attendant || [])]} value={filters.attendant} onChange={(value) => updateFilter("attendant", value || "")}/></label>}
      {selectedFilterKeys.includes("transportType") && <label className="rp-field">{filterLabel.transportType}<SearchableSelect options={[{ value: "", label: "All transport types" }, ...(filterOptions.transportType || [])]} value={filters.transportType} onChange={(value) => updateFilter("transportType", value || "")}/></label>}
      {selectedFilterKeys.includes("maintenanceType") && <label className="rp-field">{filterLabel.maintenanceType}<SearchableSelect options={[{ value: "", label: "All maintenance types" }, ...(filterOptions.maintenanceType || [])]} value={filters.maintenanceType} onChange={(value) => updateFilter("maintenanceType", value || "")}/></label>}
      {reportId === "fuel" && <label className="rp-field">Fuel Type<SearchableSelect options={[{ value: "", label: "All fuel types" }, ...[...new Set(fuelExpenses.map((item) => item.fuelType || vehicles.find((vehicle) => vehicle.id === item.vehicleId)?.fuelType).filter(Boolean))].map((value) => ({ value, label: value }))]} value={filters.fuelType || ""} onChange={(value) => updateFilter("fuelType", value || "")}/></label>}
      {selectedFilterKeys.includes("documentType") && <label className="rp-field">{filterLabel.documentType}<SearchableSelect options={[{ value: "", label: "All document types" }, ...(filterOptions.documentType || [])]} value={filters.documentType} onChange={(value) => updateFilter("documentType", value || "")}/></label>}
      {selectedFilterKeys.includes("documentStatus") && <label className="rp-field">{filterLabel.documentStatus}<SearchableSelect options={[{ value: "", label: "All document statuses" }, ...(filterOptions.documentStatus || [])]} value={filters.documentStatus} onChange={(value) => updateFilter("documentStatus", value || "")}/></label>}
      {selectedFilterKeys.includes("status") && <label className="rp-field">Status<SearchableSelect options={[{ value: "", label: "All statuses" }, ...(filterOptions.status || [])]} value={filters.status} onChange={(value) => updateFilter("status", value || "")}/></label>}
      {selectedFilterKeys.includes("fromDate") && <label className="rp-field">From Date<Input type="date" value={filters.fromDate} onChange={(event) => updateFilter("fromDate", event.target.value)}/></label>}
      {selectedFilterKeys.includes("toDate") && <label className="rp-field">To Date<Input type="date" value={filters.toDate} onChange={(event) => updateFilter("toDate", event.target.value)}/></label>}
      {selectedFilterKeys.includes("search") && <label className="rp-field">Search<div className="rp-search-box"><Search size={14}/><Input value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Search report records"/></div></label>}
    </div><div className="rp-filter-actions"><Button variant="secondary" onClick={resetFilters}><RotateCcw size={14}/> Reset Filters</Button><Button variant="primary" onClick={() => { setGenerated(true); setPage(1); }}><FileBarChart size={14}/> Generate Report</Button></div></section>}

    {!generated ? <section className="rp-empty"><div className="rp-empty-icon"><FileBarChart size={25}/></div><strong>{reportId ? "Select a report and click Generate Report to view records." : "Select a report and click Generate Report to view records."}</strong><span>{reportId ? `Selected report: ${report?.title}. Results will use the connected transport records.` : "Choose one of the transport reports above to begin."}</span></section> : <>
      {reportId === "fees" && <div className="rp-empty" style={{ padding: "16px 18px", alignItems: "flex-start", textAlign: "left" }}><strong>Fee data available: configured route charges only.</strong><span>Student collections, concessions, paid amounts and outstanding balances are not present in the transport fee records.</span></div>}
      {reportId === "fuel" && !filteredRows.length && <div className="rp-empty" style={{ padding: "16px 18px", alignItems: "flex-start", textAlign: "left" }}><strong>No fuel expense records are connected.</strong><span>This report uses the shared fuel expense collection when it contains records.</span></div>}
      <section className="rp-results"><div className="rp-results-head"><div className="rp-results-title"><strong>{report?.title}{subTab ? ` · ${subTab}` : ""}</strong><span>Matching records: {filteredRows.length}</span></div><div className="rp-column-wrap"><Button variant="secondary" size="sm" onClick={() => setColumnsOpen((open) => !open)}><Columns3 size={14}/> Columns ({visibleColumns.length}/{columns.length})</Button>{columnsOpen && <div className="rp-column-menu"><div className="rp-column-actions"><button type="button" onClick={selectAllColumns}>Select All</button><button type="button" onClick={clearColumns}>Clear All</button></div>{columns.map((column) => <label key={column.key}><input type="checkbox" checked={!hiddenColumns.includes(column.key)} onChange={() => toggleColumn(column.key)}/>{column.label}</label>)}</div>}</div></div>
        <div className="rp-table-scroll"><table className="rp-table"><thead><tr>{visibleColumns.map((column) => <th key={column.key} onClick={() => toggleSort(column.key)} style={column.numeric ? { textAlign: "right" } : undefined}>{column.label}{sort.key === column.key ? (sort.direction === "asc" ? " ↑" : " ↓") : ""}</th>)}</tr></thead><tbody>{!pageRows.length ? <tr><td className="rp-table-empty" colSpan={Math.max(1, visibleColumns.length)}>{!columns.length ? "No columns are available for this report." : !filteredRows.length ? "No records match this report or filter. The connected source has no matching data." : "No rows on this page."}</td></tr> : pageRows.map((row) => <tr key={row.key}>{visibleColumns.map((column) => {
          const value = row[column.key];
          if (reportId === "seats" && column.key === "occupancy") return <td key={column.key} className="rp-numeric"><div className="rp-bar"><span><b>{Number(value || 0)}%</b><span>capacity</span></span><i><b style={{ width: `${Math.min(100, Number(value || 0))}%` }}/></i></div></td>;
          if (column.key === "status" || column.key === "documentStatus") { const lower = String(value || "").toLowerCase(); const tone = ["active", "completed", "valid", "allocated"].includes(lower) ? "good" : ["overdue", "expired", "cancelled", "discontinued"].includes(lower) ? "bad" : ["scheduled", "draft", "unallocated"].includes(lower) ? "info" : ["in progress", "expiring soon"].includes(lower) ? "warn" : "neutral"; return <td key={column.key}><span className={`rp-badge ${tone}`}>{value || "—"}</span></td>; }
          return <td key={column.key} className={column.numeric ? "rp-numeric" : ""}>{column.money ? money(value) : value ?? "—"}</td>;
        })}</tr>)}</tbody>{filteredRows.length > 0 && visibleColumns.some((column) => column.numeric && column.total !== false) && <tfoot><tr className="rp-total-row">{visibleColumns.map((column, index) => <td key={column.key} className={column.numeric ? "rp-numeric" : ""}>{index === 0 ? "Total" : column.numeric && column.total !== false ? (column.money ? money(filteredRows.reduce((sum, row) => sum + Number(row[column.key] || 0), 0)) : filteredRows.reduce((sum, row) => sum + Number(row[column.key] || 0), 0).toLocaleString("en-IN")) : ""}</td>)}</tr></tfoot>}</table></div>
        {filteredRows.length > 0 && <div className="rp-results-foot"><div style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 10, fontSize: 12, color: "#64748b" }}>Rows per page <select className="rp-page-size" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>{[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}</select></div><Pagination page={safePage} pageSize={pageSize} total={filteredRows.length} onPageChange={setPage}/></div>}
      </section>
    </>}

    {generated && filteredRows.length > 0 && <div className="rp-print-root" style={{ display: "none" }}><header className="rp-print-header">{(activeSchool?.logoUrl || activeSchool?.logo) && <img src={activeSchool.logoUrl || activeSchool.logo} alt="School logo"/>}<div><h1>{schoolName}</h1><p>{branchName} · {yearName}</p><p><b>{report?.title}{subTab ? ` · ${subTab}` : ""}</b></p></div></header><div className="rp-print-meta"><span>{filters.fromDate || filters.toDate ? `Date range: ${filters.fromDate || "Any"} to ${filters.toDate || "Any"}` : "All dates"}</span><span>Generated: {generatedDate}</span><span>Records: {sortedRows.length}</span></div><table><thead><tr>{visibleColumns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead><tbody>{sortedRows.map((row) => <tr key={row.key}>{visibleColumns.map((column) => <td key={column.key}>{column.money ? money(row[column.key]) : row[column.key] ?? "—"}</td>)}</tr>)}</tbody></table></div>}
  </main>;
}
