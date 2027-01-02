import React, { useMemo, useState } from "react";
import {
  Bus,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Lock,
  MapPin,
  Phone,
  Printer,
  Route as RouteIcon,
  School,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import TransportOverviewHeader from "./TransportOverviewHeader.jsx";
import { openStudentPrintReport } from "../../../utils/studentPrintUtil.js";
import {
  STUDENT_TRANSPORT_ASSIGNMENT,
  formatTransportTime,
  resolveStudentTransportInfo,
} from "../../../data/studentTransportDemoStore.js";

const ROUTE_STYLES = `
.std-trip-tabs{display:inline-flex;background:#f1f5f9;border-radius:9px;padding:3px;gap:3px}
.std-trip-tab{border:0;background:transparent;color:#475569;font-size:12.5px;font-weight:650;padding:6px 13px;border-radius:7px;cursor:pointer}
.std-trip-tab.active{background:#fff;color:#1d4ed8;box-shadow:0 1px 4px rgba(15,23,42,.08)}
.std-timeline{display:grid;grid-template-columns:repeat(5,minmax(145px,1fr));gap:0;overflow-x:auto;padding:8px 2px 4px}
.std-stop{position:relative;padding:0 10px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px}
.std-stop::before{content:"";position:absolute;top:17px;left:0;right:50%;height:3px;background:#cbd5e1;z-index:0}
.std-stop::after{content:"";position:absolute;top:17px;left:50%;right:0;height:3px;background:#cbd5e1;z-index:0}
.std-stop:first-child::before,.std-stop:last-child::after{display:none}
.std-stop-dot{position:relative;z-index:1;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;border:3px solid #fff;box-shadow:0 0 0 2px #cbd5e1;background:#f8fafc;color:#475569;font-size:12.5px;font-weight:750}
.std-stop.pickup .std-stop-dot{background:#d97706;color:#fff;box-shadow:0 0 0 2px #fcd34d}
.std-stop.drop .std-stop-dot{background:#059669;color:#fff;box-shadow:0 0 0 2px #6ee7b7}
.std-stop.pickup::after{background:#60a5fa}
.std-stop-name{font-size:13px;font-weight:700;color:#17365d;line-height:1.25}
.std-stop-meta{font-size:11.5px;color:#64748b}
.std-stop-time{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:650;color:#334155;background:#f1f5f9;padding:3px 8px;border-radius:999px}
@media(max-width:768px){
  .std-timeline{grid-template-columns:1fr;gap:0;padding:4px 0}
  .std-stop{flex-direction:row;text-align:left;align-items:flex-start;padding:0 0 16px 0;gap:12px}
  .std-stop::before{top:0;bottom:50%;left:17px;right:auto;width:3px;height:auto}
  .std-stop::after{top:36px;bottom:0;left:17px;right:auto;width:3px;height:auto}
  .std-stop-body{display:flex;flex-direction:column;gap:3px;align-items:flex-start}
}
`;

export default function ParentTransportDetailsSection({
  selectedApp = null,
  studentSession = null,
  onNavigateTab,
}) {
  const [tripView, setTripView] = useState("pickup"); // pickup | drop
  const studentInfo = useMemo(
    () => resolveStudentTransportInfo(selectedApp, studentSession),
    [selectedApp, studentSession]
  );

  const { vehicle, driver, attendant, route, stops, transportType, status } = STUDENT_TRANSPORT_ASSIGNMENT;
  const orderedStops = useMemo(
    () => (tripView === "pickup" ? stops : [...stops].reverse()),
    [stops, tripView]
  );

  return (
    <div className="st-wrap">
      <style>{ROUTE_STYLES}</style>

      <TransportOverviewHeader
        activeTab="transport-details"
        title="Transport Details"
        subtitle="View your assigned vehicle, driver, attendant, route, and pickup/drop schedule."
        onNavigateTab={onNavigateTab}
      />

      <div className="st-notice blue" style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 9, flex: 1, minWidth: 220 }}>
          <Lock size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Read-only assignment:</strong> Official vehicle, driver, attendant, and route details are managed by the school office and cannot be edited here.
            {studentInfo.isFallbackDemo && " Showing demo transport record for Rahul Sharma."}
          </span>
        </div>
        <button
          type="button"
          className="st-nav-btn"
          onClick={() => openStudentPrintReport({
            title: "Student Transport Details",
            subtitle: `Route ${route.routeCode} · ${route.routeName}`,
            student: studentInfo,
            details: [
              ["Vehicle Number", vehicle.regNo],
              ["Vehicle Type", `${vehicle.vehicleType} (${vehicle.seatingCapacity} seats)`],
              ["Driver Name", driver.name],
              ["Driver Mobile", driver.mobile],
              ["Attendant Name", attendant.name],
              ["Attendant Mobile", attendant.mobile],
              ["Pickup Point", `${route.pickupPoint} (${formatTransportTime(route.morningPickupTime)})`],
              ["Drop Point", `${route.dropPoint} (${formatTransportTime(route.afternoonDropTime)})`],
              ["Transport Type", transportType],
              ["Transport Status", status],
            ],
            columns: ["Stop #", "Stop Name", "Landmark", "Morning Pickup", "Afternoon Drop"],
            rows: stops.map((s, i) => [i + 1, s.stopName, s.landmark, formatTransportTime(s.pickupTime), formatTransportTime(s.dropTime)]),
          })}
        >
          <Printer size={14} /> Print Details
        </button>
      </div>

      {/* A. Student Information */}
      <section className="st-card">
        <div className="st-card-head">
          <h2 className="st-card-title">
            <GraduationCap size={18} color="#2563eb" />
            Student Information
          </h2>
          <span
            className="st-badge"
            style={{ background: "#f0fdf4", borderColor: "#bbf7d0", color: "#15803d" }}
          >
            <CheckCircle2 size={12} />
            {status}
          </span>
        </div>
        <div className="st-info-grid">
          <div className="st-info-item">
            <div className="st-info-label">Student Name</div>
            <div className="st-info-value">{studentInfo.studentName}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Admission Number</div>
            <div className="st-info-value">{studentInfo.admissionNo}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Academic Year</div>
            <div className="st-info-value">{studentInfo.academicYear}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Class</div>
            <div className="st-info-value">{studentInfo.className}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Section</div>
            <div className="st-info-value">{studentInfo.section}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Transport Type</div>
            <div className="st-info-value">{transportType}</div>
          </div>
        </div>
      </section>

      {/* B. Vehicle Information */}
      <section className="st-card">
        <div className="st-card-head">
          <h2 className="st-card-title">
            <Bus size={18} color="#1d4ed8" />
            Vehicle Information
          </h2>
          <span
            className="st-badge"
            style={{ background: "#eff6ff", borderColor: "#bfdbfe", color: "#1d4ed8" }}
          >
            {vehicle.vehicleType} · {vehicle.seatingCapacity} Seats
          </span>
        </div>
        <div className="st-info-grid">
          <div className="st-info-item">
            <div className="st-info-label">Vehicle Number</div>
            <div className="st-info-value">{vehicle.regNo}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Vehicle Type</div>
            <div className="st-info-value">{vehicle.vehicleType}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Vehicle Capacity</div>
            <div className="st-info-value">{vehicle.seatingCapacity} seats ({vehicle.manufacturer} {vehicle.model})</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Driver Name</div>
            <div className="st-info-value" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <UserRound size={15} color="#0891b2" />
              {driver.name}
            </div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Driver Mobile Number</div>
            <div className="st-info-value" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Phone size={14} color="#64748b" />
              {driver.mobile}
            </div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Attendant Name</div>
            <div className="st-info-value" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={15} color="#7c3aed" />
              {attendant.name}
            </div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Attendant Mobile Number</div>
            <div className="st-info-value" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Phone size={14} color="#64748b" />
              {attendant.mobile}
            </div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">GPS Device Status</div>
            <div className="st-info-value">{vehicle.gpsInstalled === "Yes" ? "Installed (Demo)" : "Unavailable"}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Fuel Type</div>
            <div className="st-info-value">{vehicle.fuelType}</div>
          </div>
        </div>
      </section>

      {/* C. Route Information */}
      <section className="st-card">
        <div className="st-card-head">
          <h2 className="st-card-title">
            <RouteIcon size={18} color="#6d28d9" />
            Route Information
          </h2>
          <span
            className="st-badge"
            style={{ background: "#f5f3ff", borderColor: "#ddd6fe", color: "#6d28d9" }}
          >
            {route.routeCode} · {route.distanceKm} km
          </span>
        </div>
        <div className="st-info-grid">
          <div className="st-info-item">
            <div className="st-info-label">Route Number</div>
            <div className="st-info-value">{route.routeCode}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Route Name</div>
            <div className="st-info-value">{route.routeName}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Transport Status</div>
            <div className="st-info-value" style={{ color: "#15803d" }}>{route.status}</div>
          </div>
          <div className="st-info-item" style={{ background: "#fffbeb", borderColor: "#fde68a" }}>
            <div className="st-info-label" style={{ color: "#b45309" }}>Pickup Point</div>
            <div className="st-info-value" style={{ color: "#92400e" }}>{route.pickupPoint}</div>
          </div>
          <div className="st-info-item" style={{ background: "#ecfdf5", borderColor: "#a7f3d0" }}>
            <div className="st-info-label" style={{ color: "#047857" }}>Drop Point</div>
            <div className="st-info-value" style={{ color: "#065f46" }}>{route.dropPoint}</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Operating Days</div>
            <div className="st-info-value" style={{ fontSize: 13 }}>Mon – Fri</div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Morning Pickup Time</div>
            <div className="st-info-value" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Clock3 size={14} color="#d97706" />
              {formatTransportTime(route.morningPickupTime)}
            </div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">Afternoon Drop Time</div>
            <div className="st-info-value" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Clock3 size={14} color="#059669" />
              {formatTransportTime(route.afternoonDropTime)}
            </div>
          </div>
          <div className="st-info-item">
            <div className="st-info-label">School Arrival / Departure</div>
            <div className="st-info-value" style={{ fontSize: 13 }}>
              {formatTransportTime(route.schoolArrival)} / {formatTransportTime(route.schoolDeparture)}
            </div>
          </div>
        </div>
      </section>

      {/* D. Visual Route Display */}
      <section className="st-card">
        <div className="st-card-head">
          <h2 className="st-card-title">
            <MapPin size={18} color="#d97706" />
            Route Stop Visualization
          </h2>
          <div className="std-trip-tabs" role="tablist" aria-label="Trip direction">
            <button
              type="button"
              role="tab"
              aria-selected={tripView === "pickup"}
              className={`std-trip-tab${tripView === "pickup" ? " active" : ""}`}
              onClick={() => setTripView("pickup")}
            >
              Morning Pickup
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tripView === "drop"}
              className={`std-trip-tab${tripView === "drop" ? " active" : ""}`}
              onClick={() => setTripView("drop")}
            >
              Afternoon Drop
            </button>
          </div>
        </div>

        <div className="std-timeline" aria-label="Assigned route stops">
          {orderedStops.map((stop, idx) => {
            const cls = stop.isPickup ? " pickup" : stop.isDrop ? " drop" : "";
            const timeVal = tripView === "pickup" ? stop.pickupTime : stop.dropTime;
            return (
              <div className={`std-stop${cls}`} key={stop.id}>
                <div className="std-stop-dot" aria-hidden="true">
                  {stop.isDrop ? <School size={16} /> : stop.isPickup ? <MapPin size={16} /> : idx + 1}
                </div>
                <div className="std-stop-body">
                  <div className="std-stop-name">{stop.stopName}</div>
                  <div className="std-stop-meta">{stop.landmark}</div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "wrap", marginTop: 2 }}>
                    <span className="std-stop-time">
                      <Clock3 size={11} />
                      {formatTransportTime(timeVal)}
                    </span>
                    {stop.isPickup && (
                      <span
                        className="st-badge"
                        style={{ background: "#fffbeb", borderColor: "#fcd34d", color: "#b45309", fontSize: 10 }}
                      >
                        Your Pickup
                      </span>
                    )}
                    {stop.isDrop && (
                      <span
                        className="st-badge"
                        style={{ background: "#ecfdf5", borderColor: "#6ee7b7", color: "#047857", fontSize: 10 }}
                      >
                        School / Drop
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
