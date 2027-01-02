import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bus,
  Clock3,
  MapPin,
  Navigation,
  Play,
  RotateCcw,
  Route as RouteIcon,
  School,
  UserRound,
} from "lucide-react";
import TransportOverviewHeader from "./TransportOverviewHeader.jsx";
import {
  SIMULATED_TRACKING_STATES,
  STUDENT_TRANSPORT_ASSIGNMENT,
  formatTransportTime,
  getSimulatedTrackingStateId,
  setSimulatedTrackingStateId,
  subscribeStudentTransport,
} from "../../../data/studentTransportDemoStore.js";

const TRACK_STYLES = `
.slt-metrics{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:11px}
.slt-metric{background:#fff;border:1px solid #dce5ef;border-radius:12px;padding:13px 14px;display:flex;flex-direction:column;gap:5px}
.slt-metric-top{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:#64748b}
.slt-metric-val{font-size:14.5px;font-weight:750;color:#17365d;line-height:1.25}
.slt-layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(280px,1fr);gap:14px;align-items:stretch}
.slt-map{position:relative;width:100%;aspect-ratio:16 / 9;min-height:290px;border-radius:12px;border:1px solid #bfdbfe;overflow:hidden;background:radial-gradient(ellipse at 18% 22%,#e6f4ea 0 18%,transparent 18.5%),radial-gradient(ellipse at 78% 76%,#e6f4ea 0 21%,transparent 21.5%),linear-gradient(135deg,#f8fafc 0%,#eff6ff 55%,#f8fafc 100%)}
.slt-map-callout{position:absolute;top:12px;right:12px;background:rgba(255,255,255,.96);border:1px solid #dce5ef;border-radius:10px;padding:9px 12px;box-shadow:0 6px 18px rgba(15,23,42,.1);display:flex;flex-direction:column;gap:2px;max-width:220px}
.slt-map-legend{display:flex;flex-wrap:wrap;gap:12px;margin-top:11px;font-size:12px;color:#475569}
.slt-leg-item{display:inline-flex;align-items:center;gap:6px}
.slt-leg-dot{width:11px;height:11px;border-radius:50%;display:inline-block}
.slt-status-pills{display:flex;flex-wrap:wrap;gap:7px}
.slt-pill{border:1px solid #cbd5e1;background:#fff;color:#334155;font-size:12px;font-weight:650;padding:6px 11px;border-radius:999px;cursor:pointer;transition:all .14s}
.slt-pill:hover{background:#f8fafc;border-color:#93c5fd}
.slt-progress-track{width:100%;height:10px;border-radius:999px;background:#e2e8f0;overflow:hidden}
.slt-progress-fill{height:100%;border-radius:999px;transition:width .4s ease}
.slt-ctrl-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#17365d;font-size:12.5px;font-weight:650;cursor:pointer}
.slt-ctrl-btn.primary{background:#2563eb;border-color:#2563eb;color:#fff}
.slt-ctrl-btn:hover{filter:brightness(.97)}
.slt-pulse{animation:sltPulse 1.8s ease-out infinite}
@keyframes sltPulse{0%{transform:scale(1);opacity:.75}100%{transform:scale(2.15);opacity:0}}
@media(max-width:1200px){.slt-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:960px){.slt-layout{grid-template-columns:1fr}}
@media(max-width:600px){.slt-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.slt-map{aspect-ratio:4 / 3;min-height:240px}}
@media(max-width:440px){.slt-metrics{grid-template-columns:1fr}}
`;

function interpolatePosition(stops, stopIndex) {
  if (!stops.length) return { x: 10, y: 72 };
  const clamped = Math.max(0, Math.min(stops.length - 1, stopIndex));
  const lo = Math.floor(clamped);
  const hi = Math.min(stops.length - 1, lo + 1);
  const t = clamped - lo;
  return {
    x: stops[lo].x + (stops[hi].x - stops[lo].x) * t,
    y: stops[lo].y + (stops[hi].y - stops[lo].y) * t,
  };
}

export default function ParentLiveBusTrackingSection({ onNavigateTab }) {
  const [stateId, setStateId] = useState(getSimulatedTrackingStateId);
  useEffect(() => subscribeStudentTransport(() => setStateId(getSimulatedTrackingStateId())), []);

  const { vehicle, driver, route, stops } = STUDENT_TRANSPORT_ASSIGNMENT;
  const activeStateIndex = Math.max(
    0,
    SIMULATED_TRACKING_STATES.findIndex((s) => s.id === stateId)
  );
  const currentState = SIMULATED_TRACKING_STATES[activeStateIndex];

  const busPos = useMemo(
    () => interpolatePosition(stops, currentState.stopIndex),
    [stops, currentState.stopIndex]
  );

  const routePathD = useMemo(() => {
    if (!stops.length) return "";
    return stops
      .map((stop, idx) => `${idx === 0 ? "M" : "L"} ${stop.x} ${stop.y}`)
      .join(" ");
  }, [stops]);

  const progressPathD = useMemo(() => {
    const reachedStops = stops.slice(0, Math.floor(currentState.stopIndex) + 1);
    const pts = [...reachedStops.map((s) => ({ x: s.x, y: s.y })), busPos];
    return pts.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  }, [stops, currentState.stopIndex, busPos]);

  function handleSelectState(nextId) {
    setStateId(nextId);
    setSimulatedTrackingStateId(nextId);
  }

  function handleNextStep() {
    const nextIdx = (activeStateIndex + 1) % SIMULATED_TRACKING_STATES.length;
    handleSelectState(SIMULATED_TRACKING_STATES[nextIdx].id);
  }

  return (
    <div className="st-wrap">
      <style>{TRACK_STYLES}</style>

      <TransportOverviewHeader
        activeTab="transport-live-tracking"
        title="Live Bus Tracking"
        subtitle="Preview your bus route and simulated trip status. No real GPS service is connected."
        onNavigateTab={onNavigateTab}
      />

      {/* Prominent Demo Banner */}
      <div className="st-notice amber" role="status">
        <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>
          <strong>DEMO LIVE TRACKING – Location is simulated and not real-time.</strong>{" "}
          Positions, ETAs, and statuses below are sample frontend values based on Route {route.routeCode}.
        </span>
      </div>

      {/* A. Information Cards */}
      <section className="slt-metrics" aria-label="Live tracking info">
        <div className="slt-metric">
          <div className="slt-metric-top"><Bus size={14} color="#1d4ed8" /> Bus Number</div>
          <div className="slt-metric-val">{vehicle.regNo}</div>
        </div>
        <div className="slt-metric">
          <div className="slt-metric-top"><UserRound size={14} color="#0891b2" /> Driver Name</div>
          <div className="slt-metric-val">{driver.name}</div>
        </div>
        <div className="slt-metric">
          <div className="slt-metric-top"><RouteIcon size={14} color="#6d28d9" /> Route</div>
          <div className="slt-metric-val">{route.routeCode} · {route.pickupPoint}</div>
        </div>
        <div className="slt-metric">
          <div className="slt-metric-top"><Navigation size={14} color={currentState.color} /> Current Status</div>
          <div className="slt-metric-val" style={{ color: currentState.color }}>{currentState.label}</div>
        </div>
        <div className="slt-metric">
          <div className="slt-metric-top"><Clock3 size={14} color="#d97706" /> Estimated Arrival Time</div>
          <div className="slt-metric-val">{currentState.etaText}</div>
        </div>
      </section>

      {/* B. Map-style Visualization + C. Tracking Status Panel */}
      <section className="slt-layout">
        <div className="st-card">
          <div className="st-card-head">
            <h2 className="st-card-title">
              <MapPin size={18} color="#2563eb" />
              Simulated Route Map ({route.routeCode})
            </h2>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
              <button type="button" className="slt-ctrl-btn primary" onClick={handleNextStep}>
                <Play size={13} /> Next Demo Status
              </button>
              <button type="button" className="slt-ctrl-btn" onClick={() => handleSelectState("not-started")}>
                <RotateCcw size={13} /> Reset
              </button>
            </div>
          </div>

          <div className="slt-map" aria-label="Simulated bus tracking route map">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            >
              {/* Subtle city grid */}
              {[20, 40, 60, 80].map((v) => (
                <g key={v}>
                  <line x1={v} y1="0" x2={v} y2="100" stroke="#cbd5e1" strokeWidth="0.3" strokeOpacity="0.55" />
                  <line x1="0" y1={v} x2="100" y2={v} stroke="#cbd5e1" strokeWidth="0.3" strokeOpacity="0.55" />
                </g>
              ))}
              {/* Decorative roads */}
              <path d="M 0 84 Q 35 65, 100 58" fill="none" stroke="#ffffff" strokeWidth="2.4" />
              <path d="M 0 38 Q 48 48, 100 20" fill="none" stroke="#ffffff" strokeWidth="2.0" />
              {/* Full planned route path */}
              <path d={routePathD} fill="none" stroke="#93c5fd" strokeWidth="1.6" strokeDasharray="2.5 2" strokeLinecap="round" strokeLinejoin="round" />
              {/* Simulated completed path */}
              <path d={progressPathD} fill="none" stroke="#2563eb" strokeWidth="2.0" strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            {/* Stops on map */}
            {stops.map((stop, idx) => (
              <div
                key={stop.id}
                style={{
                  position: "absolute",
                  left: `${stop.x}%`,
                  top: `${stop.y}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: stop.isPickup || stop.isDrop ? 3 : 2,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: stop.isPickup || stop.isDrop ? 30 : 22,
                    height: stop.isPickup || stop.isDrop ? 30 : 22,
                    borderRadius: "50%",
                    background: stop.isDrop ? "#15803d" : stop.isPickup ? "#d97706" : "#fff",
                    color: stop.isPickup || stop.isDrop ? "#fff" : "#2563eb",
                    border: "2.5px solid #fff",
                    boxShadow: "0 2px 8px rgba(15,23,42,.2)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 10,
                    fontWeight: 750,
                  }}
                >
                  {stop.isDrop ? <School size={14} /> : stop.isPickup ? <MapPin size={14} /> : idx + 1}
                </div>
                <span
                  style={{
                    marginTop: 4,
                    padding: "2px 6px",
                    borderRadius: 5,
                    background: "rgba(255,255,255,.94)",
                    border: "1px solid #dbeafe",
                    fontSize: 10,
                    fontWeight: 700,
                    color: "#17365d",
                    whiteSpace: "nowrap",
                  }}
                >
                  {stop.stopName}
                </span>
              </div>
            ))}

            {/* Simulated moving bus marker */}
            <div
              style={{
                position: "absolute",
                left: `${busPos.x}%`,
                top: `${busPos.y}%`,
                transform: "translate(-50%, -50%)",
                zIndex: 5,
                transition: "left 0.55s ease, top 0.55s ease",
              }}
            >
              <span
                className="slt-pulse"
                style={{
                  position: "absolute",
                  inset: -4,
                  borderRadius: "50%",
                  background: "#2563eb",
                }}
              />
              <div
                title={`${vehicle.regNo} (Simulated location)`}
                style={{
                  position: "relative",
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: "#1d4ed8",
                  border: "3px solid #fff",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  boxShadow: "0 4px 12px rgba(29,78,216,.45)",
                }}
              >
                <Bus size={17} />
              </div>
            </div>

            <div className="slt-map-callout">
              <strong style={{ fontSize: 12, color: "#17365d" }}>{vehicle.regNo} · Demo Bus</strong>
              <span style={{ fontSize: 11, color: currentState.color, fontWeight: 700 }}>{currentState.label}</span>
              <span style={{ fontSize: 10.5, color: "#64748b" }}>{currentState.currentLocation}</span>
            </div>
          </div>

          <div className="slt-map-legend">
            <span className="slt-leg-item"><span className="slt-leg-dot" style={{ background: "#1d4ed8" }} /> Demo Bus Location</span>
            <span className="slt-leg-item"><span className="slt-leg-dot" style={{ background: "#d97706" }} /> Your Pickup Point ({route.pickupPoint})</span>
            <span className="slt-leg-item"><span className="slt-leg-dot" style={{ background: "#15803d" }} /> School Location ({route.dropPoint})</span>
            <span className="slt-leg-item"><span className="slt-leg-dot" style={{ background: "#93c5fd" }} /> Intermediate Stops</span>
          </div>
        </div>

        {/* C. Demo Tracking Status */}
        <div className="st-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="st-card-head" style={{ marginBottom: 0 }}>
            <h2 className="st-card-title">
              <Navigation size={18} color={currentState.color} />
              Demo Tracking Status
            </h2>
          </div>

          <div
            style={{
              padding: "13px 14px",
              borderRadius: 11,
              background: currentState.bg,
              border: `1px solid ${currentState.border}`,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 750, color: currentState.color }}>{currentState.label}</div>
            <div style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.45 }}>{currentState.summary}</div>
          </div>

          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, fontWeight: 650, color: "#334155", marginBottom: 6 }}>
              <span>Route Progress (Simulated)</span>
              <span style={{ color: currentState.color }}>{currentState.progressPercent}%</span>
            </div>
            <div className="slt-progress-track">
              <div
                className="slt-progress-fill"
                style={{ width: `${currentState.progressPercent}%`, background: currentState.color }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gap: 9 }}>
            <div className="st-info-item">
              <div className="st-info-label">Last Updated Time</div>
              <div className="st-info-value">{currentState.lastUpdated}</div>
            </div>
            <div className="st-info-item">
              <div className="st-info-label">Estimated Arrival Time</div>
              <div className="st-info-value">{currentState.etaText}</div>
            </div>
            <div className="st-info-item">
              <div className="st-info-label">Morning Pickup / School Arrival</div>
              <div className="st-info-value" style={{ fontSize: 13 }}>
                {formatTransportTime(route.morningPickupTime)} → {formatTransportTime(route.schoolArrival)}
              </div>
            </div>
          </div>

          <div>
            <div className="st-info-label" style={{ marginBottom: 7 }}>Preview Simulated Status</div>
            <div className="slt-status-pills">
              {SIMULATED_TRACKING_STATES.map((s) => {
                const active = s.id === stateId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    className="slt-pill"
                    style={active ? { background: s.bg, borderColor: s.color, color: s.color } : undefined}
                    onClick={() => handleSelectState(s.id)}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
