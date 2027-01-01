import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Eye,
  HeartPulse,
  Pill,
  Plus,
  ShieldAlert,
  Siren,
  Stethoscope,
  UserPlus,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, StatusBadge } from "../../components/ui/index.js";
import {
  formatStudentName,
  getTodayIso,
  hasAllergies,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";

const STATUS_TONE = {
  Open: "red",
  Monitoring: "amber",
  Resolved: "success",
};

export default function HealthDashboardPage({ onNavigate }) {
  const { students, checkups, incidents, medications, safetyIncidents, notifications } = useHealthSafetyStore();
  const [viewIncident, setViewIncident] = useState(null);
  const today = getTodayIso();

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const stats = useMemo(() => {
    const withAllergies = students.filter(hasAllergies).length;
    const todaysIncidents = incidents.filter((i) => i.date === today).length;
    const medsDue = medications.filter((m) => m.status === "Due").length;
    const medsWaitingConsent = medications.filter(
      (m) => m.status === "Due" && !m.parentConsent
    ).length;
    const openSafetyIncidents = safetyIncidents.filter((s) => s.status !== "Closed").length;
    return {
      withAllergies,
      todaysIncidents,
      medsDue,
      medsWaitingConsent,
      checkupsCount: checkups.length,
      openSafetyIncidents,
      totalSafetyIncidents: safetyIncidents.length,
      notificationsCount: notifications.length,
    };
  }, [students, checkups, incidents, medications, safetyIncidents, notifications, today]);

  const incidentsByStatus = useMemo(() => {
    const counts = { Open: 0, Monitoring: 0, Resolved: 0 };
    for (const inc of incidents) {
      counts[inc.status] = (counts[inc.status] || 0) + 1;
    }
    return [
      { status: "Open", count: counts.Open, color: "#DC2626" },
      { status: "Monitoring", count: counts.Monitoring, color: "#D97706" },
      { status: "Resolved", count: counts.Resolved, color: "#16A34A" },
    ];
  }, [incidents]);

  const allergyChart = useMemo(() => {
    const allergic = students.filter(hasAllergies).length;
    const none = students.length - allergic;
    return [
      { name: "With Allergies", value: allergic },
      { name: "No Allergies", value: none },
    ];
  }, [students]);

  const recentIncidents = useMemo(
    () =>
      [...incidents]
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
        .slice(0, 5),
    [incidents]
  );

  const kpiCards = [
    {
      label: "Students with Allergies",
      value: stats.withAllergies,
      sub: `of ${students.length} health records`,
      color: "#DC2626",
      bg: "#FEF2F2",
      Icon: AlertTriangle,
      target: "health-cards",
    },
    {
      label: "Today's Incidents",
      value: stats.todaysIncidents,
      sub: `${incidents.length} total recorded`,
      color: "#D97706",
      bg: "#FFFBEB",
      Icon: Activity,
      target: "health-incidents",
    },
    {
      label: "Medicines Due",
      value: stats.medsDue,
      sub: `${stats.medsWaitingConsent} awaiting consent`,
      color: "#2563EB",
      bg: "#EFF6FF",
      Icon: Pill,
      target: "health-medications",
    },
    {
      label: "Health Check-ups",
      value: stats.checkupsCount,
      sub: `for ${students.length} students`,
      color: "#7C3AED",
      bg: "#F5F3FF",
      Icon: Stethoscope,
      target: "health-checkups",
    },
    {
      label: "Safety Incidents",
      value: stats.totalSafetyIncidents,
      sub: `${stats.openSafetyIncidents} open / under review`,
      color: "#B91C1C",
      bg: "#FEF2F2",
      Icon: ShieldAlert,
      target: "health-safety-incidents",
    },
    {
      label: "Notifications Logged",
      value: stats.notificationsCount,
      sub: "Demo only — no SMS/email",
      color: "#EA580C",
      bg: "#FFF7ED",
      Icon: Siren,
      target: "health-emergency-notifications",
    },
  ];

  const viewedStudent = viewIncident ? studentById.get(viewIncident.studentId) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Header with Quick Action Buttons */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "var(--primary-soft)",
              color: "var(--primary)",
              border: "1px solid var(--primary-light)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <HeartPulse size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Health Dashboard
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Quick overview of student health records, check-ups, incidents, and medicines.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button
            variant="secondary"
            icon={<UserPlus size={15} />}
            onClick={() => onNavigate?.("health-cards", { openAdd: true })}
          >
            Add Student
          </Button>
          <Button
            variant="secondary"
            icon={<Plus size={15} />}
            onClick={() => onNavigate?.("health-checkups", { openAdd: true })}
          >
            Add Check-up
          </Button>
          <Button
            variant="primary"
            icon={<Activity size={15} />}
            onClick={() => onNavigate?.("health-incidents", { openAdd: true })}
          >
            Record Incident
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(215px, 1fr))", gap: 14 }}>
        {kpiCards.map(({ label, value, sub, color, bg, Icon, target }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate?.(target)}
            className="ps-card"
            style={{
              textAlign: "left",
              cursor: "pointer",
              padding: 18,
              border: "1px solid var(--border)",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-secondary)" }}>{label}</span>
              <span
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: bg,
                  color,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Icon size={18} />
              </span>
            </div>
            <div style={{ fontSize: 30, fontWeight: 800, color: "var(--heading)", lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{sub}</div>
          </button>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
        <section className="ps-card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Incidents by Status
          </h2>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incidentsByStatus} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid stroke="#E8EEF5" vertical={false} />
                <XAxis dataKey="status" tick={{ fill: "#475569", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "#475569", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Incidents" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {incidentsByStatus.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="ps-card" style={{ padding: 18 }}>
          <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Student Allergy Overview
          </h2>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={allergyChart}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={86}
                  paddingAngle={4}
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  <Cell fill="#DC2626" />
                  <Cell fill="#16A34A" />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Incidents */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div
          style={{
            padding: "14px 18px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
            Recent Incidents
          </h2>
          <Button size="sm" variant="soft" onClick={() => onNavigate?.("health-incidents")}>
            View All Incidents
          </Button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 680 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>DATE &amp; TIME</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STUDENT</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>WHAT HAPPENED</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STATUS</th>
                <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {recentIncidents.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>
                    No data found
                  </td>
                </tr>
              ) : (
                recentIncidents.map((inc) => {
                  const stu = studentById.get(inc.studentId);
                  return (
                    <tr key={inc.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                        {inc.date} · {inc.time}
                      </td>
                      <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                        <strong style={{ color: "var(--heading)", display: "block" }}>{formatStudentName(stu)}</strong>
                        <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                          {stu ? `${stu.className}${stu.division ? ` · Div ${stu.division}` : ""}` : "—"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px", maxWidth: 280 }}>{inc.whatHappened}</td>
                      <td style={{ padding: "12px 14px" }}>
                        <StatusBadge tone={STATUS_TONE[inc.status] || "neutral"}>{inc.status}</StatusBadge>
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => setViewIncident(inc)}>
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Read-only Incident View Modal */}
      {viewIncident && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setViewIncident(null)}
        >
          <div className="ps-modal" style={{ width: "min(100%, 540px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--heading)" }}>Incident Details</h3>
              <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={() => setViewIncident(null)} />
            </div>
            <div style={{ display: "grid", gap: 10, fontSize: 14 }}>
              <div><strong>Student:</strong> {formatStudentName(viewedStudent)}</div>
              {viewedStudent && (
                <div>
                  <strong>Class:</strong> {viewedStudent.className}{viewedStudent.division ? ` · Div ${viewedStudent.division}` : ""}
                </div>
              )}
              {viewedStudent && hasAllergies(viewedStudent) && (
                <div style={{ padding: "9px 12px", borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", display: "flex", alignItems: "center", gap: 8 }}>
                  <AlertTriangle size={15} /> <strong>Allergy:</strong> {viewedStudent.allergies}
                </div>
              )}
              <div><strong>Date &amp; Time:</strong> {viewIncident.date} at {viewIncident.time}</div>
              <div>
                <strong>Status:</strong>{" "}
                <StatusBadge tone={STATUS_TONE[viewIncident.status] || "neutral"}>{viewIncident.status}</StatusBadge>
              </div>
              <div>
                <strong>Parent Informed:</strong>{" "}
                <StatusBadge tone={viewIncident.parentInformed ? "success" : "amber"}>
                  {viewIncident.parentInformed ? "Yes" : "No"}
                </StatusBadge>
              </div>
              <div style={{ padding: 11, background: "var(--surface-secondary)", borderRadius: 8 }}>
                <strong>What Happened:</strong> {viewIncident.whatHappened}
              </div>
              <div style={{ padding: 11, background: "var(--surface-secondary)", borderRadius: 8 }}>
                <strong>First Aid Given:</strong> {viewIncident.firstAid}
              </div>
              <div style={{ padding: 11, background: "var(--surface-secondary)", borderRadius: 8 }}>
                <strong>Action Taken:</strong> {viewIncident.action}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <Button variant="primary" onClick={() => setViewIncident(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
