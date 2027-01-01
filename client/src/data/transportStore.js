import { useCallback, useEffect, useState } from "react";
import { MOCK_STAFF } from "./hrmsMockData.js";
import { getEnrolledStudents } from "./studentDirectoryStore.js";

const STORAGE_KEY = "powerstudent.transport.demo.v1";
const SEED_VERSION = 1;
const STOP_SEED_VERSION = 1;
const ALLOCATION_SEED_VERSION = 1;
const CHANGE_EVENT = "powerstudent:transport-store-change";
const isLiveAllocation = (allocation) => ["", "active", "allocated", "confirmed"].includes(String(allocation?.status || "").toLowerCase());

const employee = (id) => MOCK_STAFF.find((staff) => staff.id === id);
const staffInfo = (id) => {
  const staff = employee(id);
  return staff ? { staffId: staff.id, employeeId: staff.employeeId, name: staff.name, mobile: staff.mobile } : null;
};
const demoStaff = [
  { staffId: "transport-driver-01", employeeId: "TRN-DRV-001", name: "Rajesh Kumar", mobile: "+91 98111 23001" },
  { staffId: "transport-driver-02", employeeId: "TRN-DRV-002", name: "Amit Patil", mobile: "+91 98111 23002" },
  { staffId: "transport-driver-03", employeeId: "TRN-DRV-003", name: "Ravi Singh", mobile: "+91 98111 23003" },
  { staffId: "transport-driver-04", employeeId: "TRN-DRV-004", name: "Suresh Jadhav", mobile: "+91 98111 23004" },
  { staffId: "transport-driver-05", employeeId: "TRN-DRV-005", name: "Arun Nair", mobile: "+91 98111 23005" },
  { staffId: "transport-driver-06", employeeId: "TRN-DRV-006", name: "Mahesh Sharma", mobile: "+91 98111 23006" },
  { staffId: "transport-attendant-01", employeeId: "TRN-ATT-001", name: "Sunita More", mobile: "+91 98222 31001" },
  { staffId: "transport-attendant-02", employeeId: "TRN-ATT-002", name: "Pooja Pawar", mobile: "+91 98222 31002" },
  { staffId: "transport-attendant-03", employeeId: "TRN-ATT-003", name: "Kiran Desai", mobile: "+91 98222 31003" },
  { staffId: "transport-attendant-04", employeeId: "TRN-ATT-004", name: "Deepa Joshi", mobile: "+91 98222 31004" },
  { staffId: "transport-attendant-05", employeeId: "TRN-ATT-005", name: "Nitin Shinde", mobile: "+91 98222 31005" },
  { staffId: "transport-attendant-06", employeeId: "TRN-ATT-006", name: "Farida Khan", mobile: "+91 98222 31006" },
  { staffId: "transport-attendant-07", employeeId: "TRN-ATT-007", name: "Nilesh Pawar", mobile: "+91 98222 31007" },
];
const driverStaffPool = [staffInfo("stf-104"), staffInfo("stf-105"), staffInfo("stf-106"), staffInfo("stf-107"), staffInfo("stf-108"), ...demoStaff.slice(0, 5)].filter(Boolean);
const attendantStaffPool = [staffInfo("stf-101"), staffInfo("stf-102"), staffInfo("stf-103"), ...demoStaff.slice(6)].filter(Boolean);

function document(key, label, status, expiryDate) {
  return { key, label, fileName: status === "Missing" ? "" : `${key}-demo.pdf`, expiryDate: expiryDate || "", status };
}
function minutesBetween(start, end) { const [sh, sm] = String(start).split(":").map(Number); const [eh, em] = String(end).split(":").map(Number); return Math.max(0, eh * 60 + em - (sh * 60 + sm)); }
function addMinutes(value, amount) { const [hour, minute] = String(value).split(":").map(Number); const total = hour * 60 + minute + amount; return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`; }
function vehicleDocSet(index) {
  const docs = [
    ["rc", "Registration Certificate", "Valid", "2028-08-31"],
    ["insurance", "Insurance", "Valid", "2027-11-30"],
    ["fitness", "Fitness Certificate", "Valid", "2028-04-30"],
    ["puc", "PUC Certificate", "Valid", "2027-07-15"],
    ["permit", "Permit", "Valid", "2028-03-31"],
  ];
  if (index === 1) docs[1] = ["insurance", "Insurance", "Expiring Soon", "2027-01-20"];
  if (index === 2) docs[2] = ["fitness", "Fitness Certificate", "Expired", "2026-12-15"];
  if (index === 3) docs[3] = ["puc", "PUC Certificate", "Missing", ""];
  if (index === 7) docs[4] = ["permit", "Permit", "Expired", "2026-10-30"];
  if (index === 9) docs[0] = ["rc", "Registration Certificate", "Missing", ""];
  return docs.map(([key, label, status, expiry]) => document(key, label, status, expiry));
}

const routeSeeds = [
  { id: "route-rt001", routeCode: "RT-001", routeName: "Kothrud to Greenwood School", startPoint: "Kothrud Depot", destination: "Greenwood School", distanceKm: 12.4, durationMinutes: 45, morningDeparture: "06:55", schoolArrival: "07:45", schoolDeparture: "14:00", afternoonFinalDrop: "14:50", status: "Active", vehicleIndex: 0, driverIndex: 0, attendantIndex: 0, areas: ["Kothrud Depot", "Paud Road", "Karve Statue", "Erandwane", "Nal Stop"] },
  { id: "route-rt002", routeCode: "RT-002", routeName: "Karve Nagar to Greenwood School", startPoint: "Karve Nagar", destination: "Greenwood School", distanceKm: 10.8, durationMinutes: 40, morningDeparture: "07:00", schoolArrival: "07:42", schoolDeparture: "14:00", afternoonFinalDrop: "14:45", status: "Active", vehicleIndex: 1, driverIndex: 1, attendantIndex: 1, areas: ["Karve Nagar", "Warje Bridge", "Dahanukar Colony", "Karve Road", "Deccan"] },
  { id: "route-rt003", routeCode: "RT-003", routeName: "Baner to Greenwood School", startPoint: "Baner", destination: "Greenwood School", distanceKm: 15.2, durationMinutes: 52, morningDeparture: "06:50", schoolArrival: "07:45", schoolDeparture: "14:00", afternoonFinalDrop: "14:55", status: "Active", vehicleIndex: 2, driverIndex: 2, attendantIndex: 2, areas: ["Baner Phata", "Balewadi", "Aundh Road", "University Circle", "Model Colony"] },
  { id: "route-rt004", routeCode: "RT-004", routeName: "Wakad to Greenwood School", startPoint: "Wakad", destination: "Greenwood School", distanceKm: 17.6, durationMinutes: 58, morningDeparture: "06:45", schoolArrival: "07:45", schoolDeparture: "14:00", afternoonFinalDrop: "15:00", status: "Active", vehicleIndex: 3, driverIndex: 3, attendantIndex: 3, areas: ["Wakad Chowk", "Hinjawadi Bridge", "Aundh", "Range Hills", "Shivajinagar"] },
  { id: "route-rt005", routeCode: "RT-005", routeName: "Hadapsar to Greenwood School", startPoint: "Hadapsar", destination: "Greenwood School", distanceKm: 19.1, durationMinutes: 62, morningDeparture: "06:35", schoolArrival: "07:45", schoolDeparture: "14:00", afternoonFinalDrop: "15:05", status: "Active", vehicleIndex: 4, driverIndex: 4, attendantIndex: 4, areas: ["Hadapsar Gadital", "Magarpatta", "Mundhwa", "Kalyani Nagar", "Bund Garden"] },
  { id: "route-rt006", routeCode: "RT-006", routeName: "Aundh to Greenwood School", startPoint: "Aundh", destination: "Greenwood School", distanceKm: 9.6, durationMinutes: 36, morningDeparture: "07:05", schoolArrival: "07:45", schoolDeparture: "14:00", afternoonFinalDrop: "14:42", status: "Inactive", vehicleIndex: null, driverIndex: null, attendantIndex: null, areas: ["Aundh Gaon", "ITI Road", "Sangvi Phata", "Range Hills", "University Circle"] },
  { id: "route-rt007", routeCode: "RT-007", routeName: "Shivajinagar to Greenwood School", startPoint: "Shivajinagar", destination: "Greenwood School", distanceKm: 5.8, durationMinutes: 24, morningDeparture: "07:18", schoolArrival: "07:45", schoolDeparture: "14:00", afternoonFinalDrop: "14:28", status: "Draft", vehicleIndex: null, driverIndex: null, attendantIndex: null, areas: ["Shivajinagar Station", "FC Road", "Deccan Gymkhana", "Law College Road", "Nal Stop"] },
];

function createSeed(scope) {
  const vehicleSpecs = [
    ["MH 12 AB 1234", "Bus", "Tata", "Starbus Ultra", 48, "Diesel", "Active"],
    ["MH 12 CD 5678", "Bus", "Ashok Leyland", "Viking", 50, "Diesel", "Active"],
    ["MH 12 EF 9012", "Bus", "Eicher", "Skyline Pro", 44, "CNG", "Active"],
    ["MH 12 GH 3456", "Bus", "Tata", "LP 712", 42, "Diesel", "Active"],
    ["MH 12 JK 7890", "Bus", "Ashok Leyland", "Oyster", 46, "Diesel", "Active"],
    ["MH 12 LM 2468", "Bus", "Eicher", "Skyline", 40, "Diesel", "Active"],
    ["MH 12 NP 1357", "Bus", "Tata", "Starbus", 45, "CNG", "Active"],
    ["MH 12 QR 8642", "Mini Bus", "Force", "Traveller 3350", 20, "Diesel", "Under Maintenance"],
    ["MH 12 ST 9753", "Mini Bus", "Tata", "Winger", 18, "Diesel", "Under Maintenance"],
    ["MH 12 UV 4321", "Van", "Maruti Suzuki", "Eeco", 8, "Petrol", "Inactive"],
  ];
  const drivers = Array.from({ length: 10 }, (_, index) => {
    const info = driverStaffPool[index];
    const status = index === 6 ? "Inactive" : index > 6 ? "On Leave" : "Active";
    return { id: `driver-${index + 1}`, ...info, schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, status, licenceNo: `MH12-DRV-20${25 + index}-${String(5100 + index)}`, licenceCategory: "HMV / Transport", experienceYears: 5 + index, expiryDate: index === 5 ? "2027-01-18" : `202${8 + (index % 2)}-0${(index % 8) + 1}-28`, verificationStatus: index < 6 ? "Verified" : "Pending", policeStatus: index < 6 ? "Verified" : "Pending", medicalStatus: index < 6 ? "Verified" : "Pending", bgStatus: index < 6 ? "Verified" : "Pending", vehicleId: index < 5 ? `vehicle-${index + 1}` : "", routeId: index < 5 ? routeSeeds[index].id : "", assignmentHistory: index < 5 ? [{ date: "2026-06-01", vehicleId: `vehicle-${index + 1}`, note: "Demo school transport assignment" }] : [] };
  });
  const attendants = Array.from({ length: 10 }, (_, index) => {
    const info = attendantStaffPool[index];
    return { id: `attendant-${index + 1}`, ...info, schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, status: index === 7 ? "Inactive" : index > 7 ? "On Leave" : "Active", emergencyContact: `+91 90000 ${String(41000 + index).slice(-5)}`, dutyType: index % 2 ? "Both" : "Morning Pickup", verificationStatus: index < 7 ? "Verified" : "Pending", policeStatus: index < 7 ? "Verified" : "Pending", medicalStatus: index < 7 ? "Verified" : "Pending", bgStatus: index < 7 ? "Verified" : "Pending", training: { firstAid: index < 6, childSafety: index < 7, lastTraining: "2026-06-10" }, vehicleId: index < 5 ? `vehicle-${index + 1}` : "", routeId: index < 5 ? routeSeeds[index].id : "", driverId: index < 5 ? `driver-${index + 1}` : "", assignmentHistory: index < 5 ? [{ date: "2026-06-01", vehicleId: `vehicle-${index + 1}`, routeId: routeSeeds[index].id, note: "Demo school transport assignment" }] : [] };
  });
  const vehicles = vehicleSpecs.map(([regNo, vehicleType, manufacturer, model, seatingCapacity, fuelType, status], index) => ({
    id: `vehicle-${index + 1}`, schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId,
    regNo, vehicleType, manufacturer, model, year: String(2020 + (index % 5)), colour: ["Yellow", "White", "Blue"][index % 3], seatingCapacity, fuelType,
    ownershipType: index === 8 ? "Rented" : "School Owned", status, regDate: `${2019 + (index % 5)}-06-15`, regValidUntil: "2028-06-15", rto: "Pune RTO", chassisNo: `DEMO-CHASSIS-${String(index + 1).padStart(3, "0")}`, engineNo: `DEMO-ENGINE-${String(index + 1).padStart(3, "0")}`,
    permitNo: `DEMO-PERMIT-${100 + index}`, permitExpiry: vehicleDocSet(index).find((doc) => doc.key === "permit")?.expiryDate || "", insuranceCompany: "Demo General Insurance", insurancePolicyNo: `DEMO-POL-${8000 + index}`, insuranceExpiry: vehicleDocSet(index).find((doc) => doc.key === "insurance")?.expiryDate || "", fitnessNo: `DEMO-FIT-${200 + index}`, fitnessExpiry: vehicleDocSet(index).find((doc) => doc.key === "fitness")?.expiryDate || "", pucNo: `DEMO-PUC-${300 + index}`, pucExpiry: vehicleDocSet(index).find((doc) => doc.key === "puc")?.expiryDate || "", branch: scope.branchName,
    driverId: index < 5 ? `driver-${index + 1}` : "", attendantId: index < 5 ? `attendant-${index + 1}` : "", routeId: index < 5 ? routeSeeds[index].id : "", gpsInstalled: index % 3 === 0 ? "Yes" : "No", gpsDeviceId: index % 3 === 0 ? `DEMO-GPS-${index + 1}` : "", documents: vehicleDocSet(index),
  }));
  const routes = routeSeeds.map((route, index) => ({
    ...route, schoolId: scope.schoolId, branchId: scope.branchId, branchName: scope.branchName, academicYearId: scope.academicYearId,
    workingDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], morningEnabled: true, afternoonEnabled: true,
    vehicleId: route.vehicleIndex === null ? "" : `vehicle-${route.vehicleIndex + 1}`, driverId: route.driverIndex === null ? "" : `driver-${route.driverIndex + 1}`, attendantId: route.attendantIndex === null ? "" : `attendant-${route.attendantIndex + 1}`,
    stops: route.areas.map((name, stopIndex) => ({
      id: `${route.id}-stop-${stopIndex + 1}`, routeId: route.id, schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId,
      stopCode: `${route.routeCode}-S${String(stopIndex + 1).padStart(2, "0")}`, stopName: name, sequence: stopIndex + 1, dropSequence: route.areas.length - stopIndex,
      stopType: "Pickup & Drop", address: `${name}, Pune, Maharashtra`, landmark: `${name} Main Junction`, area: name, pinCode: `4110${String((index * 7 + stopIndex) % 100).padStart(2, "0")}`,
      pickupTime: addMinutes(route.morningDeparture, Math.round((stopIndex + 1) * minutesBetween(route.morningDeparture, route.schoolArrival) / (route.areas.length + 1))),
      dropTime: addMinutes(route.schoolDeparture, Math.round((route.areas.length - stopIndex) * minutesBetween(route.schoolDeparture, route.afternoonFinalDrop) / (route.areas.length + 1))),
      distanceKm: Number(((stopIndex + 1) * route.distanceKm / (route.areas.length + 1)).toFixed(1)), status: "Active",
    })),
  }));
  const data = {
    schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, seedVersion: SEED_VERSION, stopSeedVersion: STOP_SEED_VERSION,
    vehicles, drivers, attendants, routes, stops: routes.flatMap((route) => route.stops), allocations: [],
    feePlans: routes.map((route, index) => ({ id: `feeplan-${route.id}`, routeId: route.id, schoolId: scope.schoolId, branchId: scope.branchId, academicYearId: scope.academicYearId, name: `${route.routeCode} Annual Transport Fee`, amount: 24000 + index * 1500, frequency: "Academic Year", status: route.status === "Active" ? "Active" : "Draft" })),
    maintenance: [
      { id: "maintenance-vehicle-8", vehicleId: "vehicle-8", category: "Scheduled Service", date: "2026-12-28", odometer: 38200, vendor: "Pune Demo Fleet Service", description: "Brake inspection and scheduled service", cost: 14500, status: "In Progress" },
      { id: "maintenance-vehicle-9", vehicleId: "vehicle-9", category: "Repair", date: "2026-12-30", odometer: 41750, vendor: "Pune Demo Fleet Service", description: "Clutch assembly inspection", cost: 22500, status: "In Progress" },
      { id: "maintenance-vehicle-2", vehicleId: "vehicle-2", category: "Inspection", date: "2026-09-15", odometer: 28100, vendor: "Pune Demo Fleet Service", description: "Preventive inspection", cost: 4200, status: "Completed" },
    ], updatedAt: new Date().toISOString(),
  };
  return canonicalize(data);
}

function scopeKey(scope) {
  return [scope.schoolId || "school-default", scope.branchId || "branch-default", scope.academicYearId || "year-default"].join("::");
}
function readRoot() {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}
function writeRoot(root) {
  if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(root));
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function loadTransportData(scope = {}) {
  const key = scopeKey(scope);
  const root = readRoot();
  const current = root[key];
  if (current?.seedVersion === SEED_VERSION) {
    const migrated = seedDemoAllocations(seedDemoStops(current));
    if (migrated !== current) {
      writeRoot({ ...root, [key]: migrated });
      return migrated;
    }
    return current;
  }
  const seed = createSeed({ schoolId: scope.schoolId || "school-default", branchId: scope.branchId || "branch-default", academicYearId: scope.academicYearId || "year-default", branchName: scope.branchName || "Main Campus" });
  const merged = current ? { ...seed, ...current, seedVersion: SEED_VERSION } : seed;
  const migrated = seedDemoAllocations(seedDemoStops(merged));
  writeRoot({ ...root, [key]: migrated });
  return migrated;
}

// Backfill realistic stops once for legacy demo scopes while retaining every saved stop.
function seedDemoStops(data) {
  if (Number(data.stopSeedVersion || 0) >= STOP_SEED_VERSION) return data;
  const routes = data.routes || [];
  const byId = new Map();
  for (const stop of [...(data.stops || []), ...routes.flatMap((route) => route.stops || [])]) {
    if (stop?.id && !byId.has(stop.id)) byId.set(stop.id, stop);
  }
  const stops = [...byId.values()];
  for (const route of routes) {
    const routeSeed = routeSeeds.find((seed) => seed.routeCode === route.routeCode);
    if (!routeSeed) continue;
    const current = stops.filter((stop) => stop.routeId === route.id);
    if (current.length >= 5) continue;
    const usedNames = new Set(current.map((stop) => String(stop.stopName || "").trim().toLowerCase()));
    const nextSequence = Math.max(0, ...current.map((stop) => Number(stop.sequence) || 0)) + 1;
    const nextDropSequence = Math.max(0, ...current.map((stop) => Number(stop.dropSequence) || 0)) + Math.max(0, 5 - current.length);
    const missing = Math.min(5 - current.length, Math.max(0, 8 - current.length));
    const candidates = routeSeed.areas.filter((name) => !usedNames.has(name.toLowerCase()));
    for (let index = 0; index < missing; index += 1) {
      const stopIndex = nextSequence + index;
      const name = candidates[index] || `${routeSeed.areas[index % routeSeed.areas.length]} Stop ${stopIndex}`;
      const morningDeparture = route.morningDeparture || routeSeed.morningDeparture;
      const schoolArrival = route.schoolArrival || routeSeed.schoolArrival;
      const schoolDeparture = route.schoolDeparture || routeSeed.schoolDeparture;
      const afternoonFinalDrop = route.afternoonFinalDrop || routeSeed.afternoonFinalDrop;
      const morningSpan = minutesBetween(morningDeparture, schoolArrival);
      const afternoonSpan = minutesBetween(schoolDeparture, afternoonFinalDrop);
      const timeFraction = Math.min(0.88, (stopIndex / Math.max(6, routeSeed.areas.length + 1)));
      const stopId = `${route.id}-seed-stop-${String(stopIndex).padStart(2, "0")}`;
      if (byId.has(stopId)) continue;
      const stop = {
        id: stopId, routeId: route.id, schoolId: route.schoolId || data.schoolId,
        branchId: route.branchId || data.branchId, academicYearId: route.academicYearId || data.academicYearId,
        stopCode: `${route.routeCode}-S${String(stopIndex).padStart(2, "0")}`, stopName: name,
        sequence: stopIndex, dropSequence: nextDropSequence - index,
        stopType: "Pickup & Drop", address: `${name}, Pune, Maharashtra`, landmark: `${name} Main Junction`, area: name,
        pinCode: `411${String((stopIndex * 7 + routeSeed.routeCode.length) % 1000).padStart(3, "0")}`,
        pickupTime: addMinutes(morningDeparture, Math.round(morningSpan * timeFraction)),
        dropTime: addMinutes(schoolDeparture, Math.round(afternoonSpan * timeFraction)),
        distanceKm: Number((Number(route.distanceKm || routeSeed.distanceKm) * timeFraction).toFixed(1)), status: "Active",
        source: "DEMO_STOP_SEED_V1",
      };
      stops.push(stop);
      byId.set(stopId, stop);
    }
  }
  return { ...data, stops, stopSeedVersion: STOP_SEED_VERSION };
}

// One-time migration for demo stores created before transport allocation existed.
// Existing route/fleet/staff/stop data and any manual allocation records are preserved.
function seedDemoAllocations(data) {
  if (Number(data.allocationSeedVersion || 0) >= ALLOCATION_SEED_VERSION) return data;
  const students = getEnrolledStudents().filter((student) => String(student.status || "Active").toLowerCase() === "active");
  const activeRoutes = (data.routes || []).filter((route) => route.status === "Active" && route.vehicleId && (data.vehicles || []).some((vehicle) => vehicle.id === route.vehicleId && vehicle.status === "Active"));
  if (!students.length || !activeRoutes.length) return { ...data, allocationSeedVersion: ALLOCATION_SEED_VERSION };
  const allocations = [...(data.allocations || [])];
  const allocatedStudentIds = new Set(allocations.filter(isLiveAllocation).map((row) => String(row.studentId)));
  const targetCount = Math.ceil(students.length * 0.6);
  const missingCount = Math.max(0, targetCount - allocatedStudentIds.size);
  const available = students.filter((student) => !allocatedStudentIds.has(String(student.id))).slice(0, missingCount);
  const transportTypes = ["Both Pickup & Drop", "Pickup Only", "Drop Only"];
  const now = new Date().toISOString();
  available.forEach((student, index) => {
    const route = activeRoutes[index % activeRoutes.length];
    const routeStops = (data.stops || []).filter((stop) => stop.routeId === route.id && stop.status !== "Inactive").sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0));
    if (!routeStops.length) return;
    const address = String(student.address || "").toLowerCase();
    const preferredStop = routeStops.find((stop) => address.includes(String(stop.area || stop.stopName || "").toLowerCase())) || routeStops[index % routeStops.length];
    const dropStop = routeStops.find((stop) => stop.id !== preferredStop.id) || preferredStop;
    const transportType = transportTypes[index % transportTypes.length];
    allocations.push({
      id: `allocation-demo-v1-${student.id}`, studentId: String(student.id), studentName: student.name,
      studentCode: student.admissionNo, admissionNo: student.admissionNo, className: student.className,
      section: student.section || "—", academicYearId: student.academicYearId || data.academicYearId,
      schoolId: data.schoolId, branchId: data.branchId, routeId: route.id, vehicleId: route.vehicleId,
      pickupStopId: transportType === "Drop Only" ? "" : preferredStop.id,
      dropStopId: transportType === "Pickup Only" ? "" : dropStop.id,
      transportType, status: "Active", allocatedAt: now, source: "DEMO_SEED_V1",
      history: [{ action: "Demo allocation seeded", date: now.slice(0, 10), at: now, routeId: route.id, routeName: route.routeName, pickupStopId: transportType === "Drop Only" ? "" : preferredStop.id, dropStopId: transportType === "Pickup Only" ? "" : dropStop.id, transportType, note: "Initial fictional transport assignment" }],
    });
  });
  return canonicalize({ ...data, allocations, allocationSeedVersion: ALLOCATION_SEED_VERSION });
}

function canonicalize(data) {
  const vehicles = (data.vehicles || []).map((vehicle) => ({ ...vehicle }));
  const drivers = (data.drivers || []).map((driver) => ({ ...driver }));
  const attendants = (data.attendants || []).map((attendant) => ({ ...attendant }));
  const routes = (data.routes || []).map((route) => ({ ...route }));

  // Vehicle assignments are the source of truth. Keep the display aliases used by older screens in sync.
  for (const driver of drivers) {
    const assigned = vehicles.find((vehicle) => vehicle.driverId === driver.id);
    driver.vehicleId = assigned?.id || "";
    driver.vehicleNo = assigned?.regNo || "";
    const route = routes.find((item) => item.vehicleId === assigned?.id || item.id === driver.routeId);
    driver.routeId = route?.id || "";
    driver.routeName = route?.routeName || "";
  }
  for (const attendant of attendants) {
    const assigned = vehicles.find((vehicle) => vehicle.attendantId === attendant.id);
    attendant.vehicleId = assigned?.id || "";
    attendant.vehicleNo = assigned?.regNo || "";
    const route = routes.find((item) => item.vehicleId === assigned?.id || item.id === attendant.routeId);
    attendant.routeId = route?.id || "";
    attendant.routeName = route?.routeName || "";
    attendant.driverId = assigned?.driverId || "";
    attendant.driverName = drivers.find((driver) => driver.id === assigned?.driverId)?.name || "";
  }
  for (const route of routes) {
    const vehicle = vehicles.find((item) => item.id === route.vehicleId);
    route.driverId = vehicle?.driverId || "";
    route.attendantId = vehicle?.attendantId || "";
    const routeAllocations = (data.allocations || []).filter((allocation) => allocation.routeId === route.id && isLiveAllocation(allocation));
    route.allocatedStudents = routeAllocations.length;
    route.morningAllocatedStudents = routeAllocations.filter((allocation) => allocation.transportType !== "Drop Only").length;
    route.afternoonAllocatedStudents = routeAllocations.filter((allocation) => allocation.transportType !== "Pickup Only").length;
    route.morningAvailableSeats = Math.max(0, Number(vehicle?.seatingCapacity || 0) - route.morningAllocatedStudents);
    route.afternoonAvailableSeats = Math.max(0, Number(vehicle?.seatingCapacity || 0) - route.afternoonAllocatedStudents);
    route.stops = (data.stops || []).filter((stop) => stop.routeId === route.id).sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0));
  }
  for (const vehicle of vehicles) {
    const route = routes.find((item) => item.vehicleId === vehicle.id);
    vehicle.routeId = route?.id || "";
    const vehicleAllocations = (data.allocations || []).filter((allocation) => isLiveAllocation(allocation) && (routes.find((item) => item.id === allocation.routeId)?.vehicleId || allocation.vehicleId) === vehicle.id);
    vehicle.allocatedStudents = vehicleAllocations.length;
    vehicle.morningAllocatedStudents = vehicleAllocations.filter((allocation) => allocation.transportType !== "Drop Only").length;
    vehicle.afternoonAllocatedStudents = vehicleAllocations.filter((allocation) => allocation.transportType !== "Pickup Only").length;
    vehicle.morningAvailableSeats = Math.max(0, Number(vehicle.seatingCapacity || 0) - vehicle.morningAllocatedStudents);
    vehicle.afternoonAvailableSeats = Math.max(0, Number(vehicle.seatingCapacity || 0) - vehicle.afternoonAllocatedStudents);
  }
  for (const person of [...drivers, ...attendants]) {
    const route = routes.find((item) => item.vehicleId === person.vehicleId);
    if (route) person.assignmentHistory = (person.assignmentHistory || []).map((entry) => entry.status === "Active" ? { ...entry, routeId: route.id, route: route.routeName, vehicleNo: vehicles.find((vehicle) => vehicle.id === person.vehicleId)?.regNo || entry.vehicleNo } : entry);
  }
  const stops = (data.stops || []).map((stop) => ({ ...stop, allocatedStudents: (data.allocations || []).filter((allocation) => isLiveAllocation(allocation) && (allocation.pickupStopId === stop.id || allocation.dropStopId === stop.id || allocation.stopId === stop.id)).length }));
  return { ...data, vehicles, drivers, attendants, routes, stops };
}

export function updateTransportData(scope = {}, updater) {
  const key = scopeKey(scope);
  const root = readRoot();
  const current = root[key] || loadTransportData(scope);
  const candidate = typeof updater === "function" ? updater(current) : { ...current, ...updater };
  const data = canonicalize({ ...candidate, updatedAt: new Date().toISOString() });
  writeRoot({ ...readRoot(), [key]: data });
  return data;
}

export function updateTransportCollection(scope = {}, collection, updater) {
  const current = loadTransportData(scope);
  const before = current[collection] || [];
  const after = typeof updater === "function" ? updater(before) : updater;
  return updateTransportData(scope, (state) => {
    const next = { ...state, [collection]: after };
    if (collection === "vehicles") {
      const oldById = new Map(before.map((vehicle) => [vehicle.id, vehicle]));
      const changedVehicles = after.filter((vehicle) => { const old = oldById.get(vehicle.id); return !old || old.routeId !== vehicle.routeId; });
      next.routes = state.routes.map((route) => {
        const target = changedVehicles.find((vehicle) => vehicle.routeId === route.id);
        if (target) return { ...route, vehicleId: target.id };
        const released = changedVehicles.some((vehicle) => oldById.get(vehicle.id)?.routeId === route.id && vehicle.routeId !== route.id);
        const deleted = before.some((vehicle) => !after.some((nextVehicle) => nextVehicle.id === vehicle.id) && vehicle.routeId === route.id);
        if (released || deleted) return { ...route, vehicleId: "" };
        return route;
      });
      const assignmentChanges = after.filter((vehicle) => { const old = oldById.get(vehicle.id); return !old ? Boolean(vehicle.driverId || vehicle.attendantId) : old.driverId !== vehicle.driverId || old.attendantId !== vehicle.attendantId; });
      next.drivers = state.drivers.map((driver) => {
        const change = assignmentChanges.find((vehicle) => vehicle.driverId === driver.id || oldById.get(vehicle.id)?.driverId === driver.id);
        if (!change) return driver;
        const old = oldById.get(change.id);
        if (old?.driverId === driver.id && change.driverId !== driver.id) return { ...driver, assignmentHistory: [...(driver.assignmentHistory || []).map((entry) => entry.status === "Active" ? { ...entry, status: "Ended", endDate: new Date().toISOString().slice(0, 10) } : entry)] };
        if (change.driverId === driver.id && old?.driverId !== driver.id) return { ...driver, assignmentHistory: [...(driver.assignmentHistory || []), { vehicleId: change.id, vehicleNo: change.regNo, route: "", startDate: new Date().toISOString().slice(0, 10), endDate: "—", assignedBy: "School Admin", status: "Active" }] };
        return driver;
      });
      next.attendants = state.attendants.map((attendant) => {
        const change = assignmentChanges.find((vehicle) => vehicle.attendantId === attendant.id || oldById.get(vehicle.id)?.attendantId === attendant.id);
        if (!change) return attendant;
        const old = oldById.get(change.id);
        if (old?.attendantId === attendant.id && change.attendantId !== attendant.id) return { ...attendant, assignmentHistory: [...(attendant.assignmentHistory || []).map((entry) => entry.status === "Active" ? { ...entry, status: "Ended", endDate: new Date().toISOString().slice(0, 10) } : entry)] };
        if (change.attendantId === attendant.id && old?.attendantId !== attendant.id) return { ...attendant, assignmentHistory: [...(attendant.assignmentHistory || []), { vehicleId: change.id, vehicleNo: change.regNo, routeId: change.routeId || "", route: "", startDate: new Date().toISOString().slice(0, 10), endDate: "—", assignedBy: "School Admin", status: "Active" }] };
        return attendant;
      });
    }
    if (collection === "drivers") {
      const oldById = new Map(before.map((driver) => [driver.id, driver]));
      const changedDrivers = after.filter((driver) => { const old = oldById.get(driver.id); return !old || old.vehicleId !== driver.vehicleId || old.vehicleNo !== driver.vehicleNo; });
      const driverTargets = new Map(changedDrivers.map((driver) => { const old = oldById.get(driver.id); const target = old && old.vehicleNo !== driver.vehicleNo ? state.vehicles.find((vehicle) => vehicle.regNo === driver.vehicleNo) : state.vehicles.find((vehicle) => vehicle.id === driver.vehicleId) || state.vehicles.find((vehicle) => vehicle.regNo === driver.vehicleNo); return [driver.id, target?.id || ""]; }));
      next.vehicles = state.vehicles.map((vehicle) => {
        const targetDriver = changedDrivers.find((driver) => driverTargets.get(driver.id) === vehicle.id);
        if (targetDriver) return { ...vehicle, driverId: targetDriver.id };
        const released = changedDrivers.some((driver) => { const old = oldById.get(driver.id); return old && (old.vehicleId === vehicle.id || old.vehicleNo === vehicle.regNo) && driverTargets.get(driver.id) !== vehicle.id; });
        const deleted = before.some((driver) => !after.some((nextDriver) => nextDriver.id === driver.id) && (driver.vehicleId === vehicle.id || driver.vehicleNo === vehicle.regNo));
        if (released || deleted) return { ...vehicle, driverId: "" };
        return vehicle;
      });
    }
    if (collection === "attendants") {
      const oldById = new Map(before.map((attendant) => [attendant.id, attendant]));
      const changedAttendants = after.filter((attendant) => { const old = oldById.get(attendant.id); return !old || old.vehicleId !== attendant.vehicleId || old.vehicleNo !== attendant.vehicleNo; });
      const attendantTargets = new Map(changedAttendants.map((attendant) => { const old = oldById.get(attendant.id); const target = old && old.vehicleNo !== attendant.vehicleNo ? state.vehicles.find((vehicle) => vehicle.regNo === attendant.vehicleNo) : state.vehicles.find((vehicle) => vehicle.id === attendant.vehicleId) || state.vehicles.find((vehicle) => vehicle.regNo === attendant.vehicleNo); return [attendant.id, target?.id || ""]; }));
      next.vehicles = state.vehicles.map((vehicle) => {
        const targetAttendant = changedAttendants.find((attendant) => attendantTargets.get(attendant.id) === vehicle.id);
        if (targetAttendant) return { ...vehicle, attendantId: targetAttendant.id };
        const released = changedAttendants.some((attendant) => { const old = oldById.get(attendant.id); return old && (old.vehicleId === vehicle.id || old.vehicleNo === vehicle.regNo) && attendantTargets.get(attendant.id) !== vehicle.id; });
        const deleted = before.some((attendant) => !after.some((nextAttendant) => nextAttendant.id === attendant.id) && (attendant.vehicleId === vehicle.id || attendant.vehicleNo === vehicle.regNo));
        if (released || deleted) return { ...vehicle, attendantId: "" };
        return vehicle;
      });
    }
    return next;
  });
}

export function useTransportData(scope = {}) {
  const key = scopeKey(scope);
  const [data, setData] = useState(() => loadTransportData(scope));
  useEffect(() => {
    setData(loadTransportData(scope));
    const refresh = () => setData(loadTransportData(scope));
    window.addEventListener(CHANGE_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener(CHANGE_EVENT, refresh); window.removeEventListener("storage", refresh); };
  }, [key]);
  const update = useCallback((updater) => updateTransportData(scope, updater), [key]);
  return { data, update };
}

export function resetTransportDemoData(scope = {}) {
  if (!import.meta.env.DEV) throw new Error("Transport demo reset is available only in development.");
  const root = readRoot();
  const key = scopeKey(scope);
  const next = { ...root };
  delete next[key];
  writeRoot(next);
  return loadTransportData(scope);
}

export function resetAllTransportDemoData() {
  if (!import.meta.env.DEV) throw new Error("Transport demo reset is available only in development.");
  writeRoot({});
}

