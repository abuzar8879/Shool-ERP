import React from "react";
import { FileBarChart, ShieldAlert, Siren } from "lucide-react";
import { StatusBadge } from "../../components/ui/index.js";

const META = {
  "health-safety-incidents": {
    title: "Safety Incidents",
    desc: "Campus hazard logging, investigation workflow, and preventive safety tracking.",
    Icon: ShieldAlert,
  },
  "health-emergency-notifications": {
    title: "Emergency Notifications",
    desc: "Rapid emergency alerts and response logs for urgent school safety events.",
    Icon: Siren,
  },
  "health-reports": {
    title: "Health Reports",
    desc: "Comprehensive health check-up summaries, allergy registers, and incident analytics.",
    Icon: FileBarChart,
  },
};

export default function HealthSafetyPhaseTwoPage({ section }) {
  const info = META[section] || META["health-reports"];
  const { Icon } = info;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--primary-soft)", color: "var(--primary)", border: "1px solid var(--primary-light)", display: "grid", placeItems: "center" }}>
          <Icon size={22} />
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            {info.title}
          </h1>
          <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {info.desc}
          </p>
        </div>
      </div>

      <section className="ps-card" style={{ padding: "48px 24px", textAlign: "center" }}>
        <div style={{ width: 54, height: 54, borderRadius: 14, background: "var(--primary-soft)", color: "var(--primary)", display: "grid", placeItems: "center", margin: "0 auto 14px" }}>
          <Icon size={26} />
        </div>
        <div style={{ marginBottom: 10 }}>
          <StatusBadge tone="blue">Scheduled for Phase 2</StatusBadge>
        </div>
        <h2 style={{ margin: "0 0 6px", fontSize: 19, color: "var(--heading)" }}>
          {info.title} is coming in Phase 2
        </h2>
        <p style={{ margin: "0 auto", maxWidth: 440, fontSize: 14, color: "var(--text-secondary)" }}>
          This Phase 1 preview covers Health Dashboard, Student Health Records, Health Check-ups, Incidents &amp; First Aid, and Medication Records.
        </p>
      </section>
    </div>
  );
}
