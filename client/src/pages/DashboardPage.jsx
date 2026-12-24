import React, { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Armchair,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileCheck2,
  IndianRupee,
  ListChecks,
  Plus,
  Printer,
  Table2,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Button,
  Checkbox,
  FormField,
  Input,
  Select,
  SideDrawer,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import { MOCK_CLASSES, MOCK_SCHOOL } from "../data/mockDemoData.js";
import { getDemoApplications } from "../data/demoApplicationStore.js";

const STATUS_META = {
  REGISTERED: { label: "Registered", tone: "blue" },
  UNDER_REVIEW: { label: "Under Review", tone: "amber" },
  APPROVED: { label: "Approved", tone: "indigo" },
  WAITLISTED: { label: "Waiting List", tone: "amber" },
  CONFIRMED: { label: "Confirmed", tone: "success" },
  REJECTED: { label: "Rejected", tone: "red" },
};

const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount || 0));

const getInitials = (name) =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export default function DashboardPage() {
  const navigate = useNavigate();

  const [applications, setApplications] = useState(() =>
    getDemoApplications().map((app) => ({
      ...app,
      documents: app.documents.map((d) => ({ ...d })),
      fees: { ...app.fees },
      history: app.history.map((h) => ({ ...h })),
    }))
  );

  // Class Capacity & Occupancy view toggle & inline section breakdown
  const [classViewMode, setClassViewMode] = useState("graph");
  const [selectedChartClassId, setSelectedChartClassId] = useState(null);
  const lastBarClickRef = useRef(0);
  const [expandedClasses, setExpandedClasses] = useState({});

  // Direct single-click action modals / drawer
  const [docDrawerAppId, setDocDrawerAppId] = useState(null);
  const [decisionApp, setDecisionApp] = useState(null);
  const [decisionType, setDecisionType] = useState("APPROVED");
  const [decisionRemarks, setDecisionRemarks] = useState("");
  const [feeApp, setFeeApp] = useState(null);
  const [feeAmount, setFeeAmount] = useState("");
  const [feeMethod, setFeeMethod] = useState("UPI");
  const [feeSection, setFeeSection] = useState("A");
  const [receiptApp, setReceiptApp] = useState(null);
  const [toast, setToast] = useState("");

  const docDrawerApp = useMemo(
    () => applications.find((a) => a.id === docDrawerAppId) || null,
    [applications, docDrawerAppId]
  );

  // Dynamic Class Capacity & Occupancy from MOCK_CLASSES
  const classMetrics = useMemo(() => {
    const rows = MOCK_CLASSES.map((cls) => {
      const capacity = cls.sections.reduce((s, sec) => s + Number(sec.seatLimit || 0), 0);
      const enrolled = cls.sections.reduce((s, sec) => s + Number(sec.enrolledCount || 0), 0);
      const available = Math.max(0, capacity - enrolled);
      const occupancyPct = capacity > 0 ? Math.round((enrolled / capacity) * 100) : 0;
      return { ...cls, capacity, enrolled, available, occupancyPct };
    });
    const totalCapacity = rows.reduce((s, r) => s + r.capacity, 0);
    const totalEnrolled = rows.reduce((s, r) => s + r.enrolled, 0);
    const totalAvailable = Math.max(0, totalCapacity - totalEnrolled);
    const overallPct = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;
    return { rows, totalCapacity, totalEnrolled, totalAvailable, overallPct };
  }, []);

  // KPI Counts
  const kpiCounts = useMemo(() => {
    const totalApps = applications.length;
    const underReview = applications.filter((a) => a.status === "UNDER_REVIEW").length;
    const confirmed = applications.filter((a) => a.status === "CONFIRMED").length;
    return { totalApps, underReview, confirmed };
  }, [applications]);

  // Needs Attention actionable tasks
  const attentionTasks = useMemo(() => {
    const tasks = [];
    const reg = applications.find((a) => a.status === "REGISTERED");
    if (reg) {
      tasks.push({
        id: `t-doc-${reg.id}`,
        label: `Verify Documents — ${reg.applicantName}`,
        sub: `${reg.className} · ${reg.documents.filter((d) => d.verified).length}/${reg.documents.length} verified`,
        icon: <FileCheck2 size={17} />,
        toneBg: "var(--primary-soft)",
        toneColor: "var(--primary)",
        onClick: () => setDocDrawerAppId(reg.id),
      });
    }
    const rev = applications.find((a) => a.status === "UNDER_REVIEW");
    if (rev) {
      tasks.push({
        id: `t-rev-${rev.id}`,
        label: `Review Application — ${rev.applicantName}`,
        sub: `${rev.className} · Ready for decision`,
        icon: <ClipboardCheck size={17} />,
        toneBg: "var(--amber-50)",
        toneColor: "var(--amber-700)",
        onClick: () => {
          setDecisionApp(rev);
          setDecisionType("APPROVED");
          setDecisionRemarks("");
        },
      });
    }
    const app = applications.find((a) => a.status === "APPROVED");
    if (app) {
      tasks.push({
        id: `t-fee-${app.id}`,
        label: `Collect Admission Fee — ${app.applicantName}`,
        sub: `${app.className} · ${formatINR(Math.max(0, app.fees.admissionFee - app.fees.paidAmount))} due`,
        icon: <IndianRupee size={17} />,
        toneBg: "var(--blue-50)",
        toneColor: "var(--blue-700)",
        onClick: () => {
          setFeeApp(app);
          setFeeAmount(String(Math.max(0, app.fees.admissionFee - app.fees.paidAmount)));
          setFeeMethod("UPI");
          setFeeSection("A");
        },
      });
    }
    const wait = applications.find((a) => a.status === "WAITLISTED");
    if (wait) {
      tasks.push({
        id: `t-wait-${wait.id}`,
        label: `Review Waiting List — ${wait.applicantName}`,
        sub: `${wait.className} · Position #${wait.waitlistPosition || 1}`,
        icon: <ListChecks size={17} />,
        toneBg: "#f3e8ff",
        toneColor: "#6b21a8",
        onClick: () => {
          setDecisionApp(wait);
          setDecisionType("APPROVED");
          setDecisionRemarks("");
        },
      });
    }
    return tasks;
  }, [applications]);

  function toggleClassExpand(id) {
    setExpandedClasses((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleDocumentVerified(appId, docId) {
    setApplications((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        const nextDocs = app.documents.map((d) =>
          d.id === docId ? { ...d, verified: !d.verified, status: !d.verified ? "Verified" : "Under review" } : d
        );
        const allVerified = nextDocs.every((d) => d.verified);
        return {
          ...app,
          status: app.status === "REGISTERED" && allVerified ? "UNDER_REVIEW" : app.status,
          documents: nextDocs,
        };
      })
    );
    setToast("Document status updated.");
  }

  function submitDecision(e) {
    e.preventDefault();
    if (!decisionApp) return;
    setApplications((prev) =>
      prev.map((a) => (a.id === decisionApp.id ? { ...a, status: decisionType } : a))
    );
    setToast(`${decisionApp.applicantName} marked as ${STATUS_META[decisionType]?.label}.`);
    setDecisionApp(null);
  }

  function submitFee(e) {
    e.preventDefault();
    if (!feeApp) return;
    const payNow = Math.max(0, Number(feeAmount) || 0);
    const totalPaid = Math.min(feeApp.fees.admissionFee, feeApp.fees.paidAmount + payNow);
    const fullyPaid = totalPaid >= feeApp.fees.admissionFee;
    const receiptNo = feeApp.fees.receiptNo || `RCPT-2026-${Math.floor(100 + Math.random() * 900)}`;
    const updated = {
      ...feeApp,
      status: fullyPaid ? "CONFIRMED" : feeApp.status,
      sectionName: fullyPaid ? feeSection : feeApp.sectionName,
      fees: { ...feeApp.fees, paidAmount: totalPaid, receiptNo, paymentMethod: feeMethod, paidDate: new Date().toISOString().slice(0, 10) },
    };
    setApplications((prev) => prev.map((a) => (a.id === feeApp.id ? updated : a)));
    setFeeApp(null);
    setReceiptApp(updated);
    setToast(`Fee recorded (${receiptNo}).`);
  }

  function getProgressColor(pct) {
    if (pct > 95) return "#dc2626";
    if (pct >= 85) return "#d97706";
    return "var(--primary)";
  }

  function renderQuickAction(app) {
    if (app.status === "REGISTERED") {
      return (
        <Button size="sm" variant="soft" icon={<FileCheck2 size={14} />} onClick={() => setDocDrawerAppId(app.id)}>
          Verify Documents
        </Button>
      );
    }
    if (app.status === "UNDER_REVIEW") {
      return (
        <Button
          size="sm"
          variant="primary"
          icon={<ClipboardCheck size={14} />}
          onClick={() => {
            setDecisionApp(app);
            setDecisionType("APPROVED");
            setDecisionRemarks("");
          }}
        >
          Approve / Reject
        </Button>
      );
    }
    if (app.status === "APPROVED") {
      return (
        <Button
          size="sm"
          variant="primary"
          icon={<IndianRupee size={14} />}
          onClick={() => {
            setFeeApp(app);
            setFeeAmount(String(Math.max(0, app.fees.admissionFee - app.fees.paidAmount)));
            setFeeMethod("UPI");
            setFeeSection("A");
          }}
        >
          Collect Fee
        </Button>
      );
    }
    if (app.status === "WAITLISTED") {
      return (
        <Button
          size="sm"
          variant="soft"
          icon={<ListChecks size={14} />}
          onClick={() => {
            setDecisionApp(app);
            setDecisionType("APPROVED");
            setDecisionRemarks("");
          }}
        >
          Review
        </Button>
      );
    }
    if (app.status === "CONFIRMED") {
      return (
        <Button size="sm" variant="soft" icon={<Printer size={14} />} onClick={() => setReceiptApp(app)}>
          Print Receipt
        </Button>
      );
    }
    return null;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* 2. DASHBOARD HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Admission Dashboard
        </h1>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Button variant="secondary" size="md" icon={<Plus size={15} />} onClick={() => navigate("/workspace/enquiries?new=1")}>
            New Enquiry
          </Button>
          <Button variant="primary" size="md" icon={<Plus size={15} />} onClick={() => navigate("/register-student?from=workspace")}>
            New Admission
          </Button>
        </div>
      </div>

      {/* 3. SUMMARY KPI CARDS */}
      <div className="ps-dash-kpi-grid">
        <button type="button" className="ps-kpi-card clickable" onClick={() => navigate("/workspace/applications")}>
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Total Applications</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{kpiCounts.totalApps}</div>
            <div style={{ fontSize: 12.5, color: "var(--primary)", fontWeight: 500 }}>View all applications</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}>
            <Users size={20} />
          </div>
        </button>

        <button type="button" className="ps-kpi-card clickable" onClick={() => navigate("/workspace/applications?status=UNDER_REVIEW")}>
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Under Review</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{kpiCounts.underReview}</div>
            <div style={{ fontSize: 12.5, color: "#EA580C", fontWeight: 500 }}>Awaiting decision</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "#FFF7ED", color: "#EA580C" }}>
            <Clock size={20} />
          </div>
        </button>

        <button type="button" className="ps-kpi-card clickable" onClick={() => navigate("/workspace/applications?status=CONFIRMED")}>
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Confirmed Admissions</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{kpiCounts.confirmed}</div>
            <div style={{ fontSize: 12.5, color: "var(--indigo)", fontWeight: 500 }}>Enrolled students</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "var(--indigo-bg)", color: "var(--indigo)" }}>
            <CheckCircle2 size={20} />
          </div>
        </button>

        <button type="button" className="ps-kpi-card clickable" onClick={() => navigate("/workspace/classes")}>
          <div>
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>Available Seats</div>
            <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>
              {classMetrics.totalAvailable} / {classMetrics.totalCapacity}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--purple)", fontWeight: 500 }}>Across {classMetrics.rows.length} classes</div>
          </div>
          <div className="ps-kpi-icon" style={{ background: "var(--purple-bg)", color: "var(--purple)" }}>
            <Armchair size={20} />
          </div>
        </button>
      </div>

      {/* 4. CLASS CAPACITY & OCCUPANCY (65%) + 5. NEEDS ATTENTION (35%) */}
      <div className="ps-dash-split">
        {/* Left Card: Class Capacity and Occupancy */}
        <section className="ps-card" style={{ minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
                Class Capacity &amp; Occupancy
              </h2>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 3, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <span>Overall occupancy: <strong style={{ color: "var(--primary)" }}>{classMetrics.overallPct}%</strong></span>
                <span>·</span>
                <span><strong>{classMetrics.totalEnrolled}</strong> enrolled</span>
                <span>·</span>
                <span><strong>{classMetrics.totalAvailable}</strong> available of {classMetrics.totalCapacity} seats</span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <div
                role="group"
                aria-label="Class capacity view mode"
                style={{
                  display: "inline-flex",
                  padding: 3,
                  borderRadius: 9,
                  background: "var(--table-header)",
                  border: "1px solid var(--border)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setClassViewMode("graph")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "5px 10px",
                    borderRadius: 7,
                    border: 0,
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    background: classViewMode === "graph" ? "#ffffff" : "transparent",
                    color: classViewMode === "graph" ? "var(--primary)" : "var(--text-secondary)",
                    boxShadow: classViewMode === "graph" ? "var(--shadow-sm)" : "none",
                  }}
                >
                  <BarChart3 size={14} /> Graph
                </button>
                <button
                  type="button"
                  onClick={() => setClassViewMode("table")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "5px 10px",
                    borderRadius: 7,
                    border: 0,
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: "pointer",
                    background: classViewMode === "table" ? "#ffffff" : "transparent",
                    color: classViewMode === "table" ? "var(--primary)" : "var(--text-secondary)",
                    boxShadow: classViewMode === "table" ? "var(--shadow-sm)" : "none",
                  }}
                >
                  <Table2 size={14} /> Table
                </button>
              </div>
              <Button size="sm" variant="soft" onClick={() => navigate("/workspace/classes")}>
                Manage Classes
              </Button>
            </div>
          </div>

          {classViewMode === "graph" ? (
            <div>
              <div style={{ width: "100%", height: 270 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={classMetrics.rows}
                    margin={{ top: 24, right: 16, left: 0, bottom: 4 }}
                    barCategoryGap="24%"
                    onClick={(state) => {
                      if (Date.now() - lastBarClickRef.current < 80) return;
                      const idx = Number(state?.activeTooltipIndex);
                      const clicked =
                        state?.activePayload?.[0]?.payload ||
                        (Number.isFinite(idx) ? classMetrics.rows[idx] : null) ||
                        classMetrics.rows.find((r) => r.className === state?.activeLabel);
                      if (clicked?.id) {
                        setSelectedChartClassId((prev) => (prev === clicked.id ? null : clicked.id));
                      }
                    }}
                  >
                    <CartesianGrid stroke="#e5ece8" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="className" interval={0} tick={{ fill: "#374151", fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: "#cbd8d0" }} tickLine={false} />
                    <YAxis tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(16, 185, 129, 0.08)" }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div
                            style={{
                              background: "#ffffff",
                              border: "1px solid var(--border-strong)",
                              borderRadius: 10,
                              padding: "10px 12px",
                              boxShadow: "var(--shadow-md)",
                              fontSize: 12.5,
                              lineHeight: 1.55,
                            }}
                          >
                            <div style={{ fontWeight: 700, color: "var(--heading)", marginBottom: 4 }}>{d.className}</div>
                            <div>Total capacity: <strong>{d.capacity}</strong></div>
                            <div>Enrolled students: <strong style={{ color: "#2563EB" }}>{d.enrolled}</strong></div>
                            <div>Available seats: <strong style={{ color: "#1D4ED8" }}>{d.available}</strong></div>
                            <div>Occupancy: <strong>{d.occupancyPct}%</strong></div>
                          </div>
                        );
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: 12.5, paddingTop: 6 }}
                      iconType="circle"
                    />
                    <Bar
                      dataKey="enrolled"
                      name="Enrolled Students"
                      stackId="seats"
                      fill="#2563EB"
                      isAnimationActive
                      animationDuration={450}
                      style={{ cursor: "pointer" }}
                      onClick={(data, index) => {
                        lastBarClickRef.current = Date.now();
                        const row = data?.payload || classMetrics.rows[index];
                        if (row?.id) {
                          setSelectedChartClassId((prev) => (prev === row.id ? null : row.id));
                        }
                      }}
                    >
                      <LabelList dataKey="enrolled" position="center" fill="#ffffff" fontSize={11.5} fontWeight={600} />
                    </Bar>
                    <Bar
                      dataKey="available"
                      name="Available Seats"
                      stackId="seats"
                      fill="#93C5FD"
                      radius={[6, 6, 0, 0]}
                      isAnimationActive
                      animationDuration={450}
                      style={{ cursor: "pointer" }}
                      onClick={(data, index) => {
                        lastBarClickRef.current = Date.now();
                        const row = data?.payload || classMetrics.rows[index];
                        if (row?.id) {
                          setSelectedChartClassId((prev) => (prev === row.id ? null : row.id));
                        }
                      }}
                    >
                      <LabelList dataKey="available" position="center" fill="#142D4E" fontSize={11.5} fontWeight={600} />
                      <LabelList
                        dataKey="capacity"
                        content={(props) => {
                          const { x, y, width, index } = props;
                          const row = classMetrics.rows[index];
                          if (!row) return null;
                          return (
                            <text
                              x={Number(x) + Number(width) / 2}
                              y={Number(y) - 6}
                              textAnchor="middle"
                              fill="#111827"
                              fontSize={12}
                              fontWeight={700}
                            >
                              {row.capacity}
                            </text>
                          );
                        }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {selectedChartClassId && (() => {
                const chosen = classMetrics.rows.find((r) => r.id === selectedChartClassId);
                if (!chosen) return null;
                return (
                  <div
                    style={{
                      marginTop: 12,
                      padding: "12px 14px",
                      borderRadius: 10,
                      background: "var(--primary-soft)",
                      border: "1px solid var(--primary-light)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <strong style={{ fontSize: 13.5, color: "var(--heading)" }}>
                        {chosen.className} — Section-wise Breakdown ({chosen.occupancyPct}% occupied)
                      </strong>
                      <button
                        type="button"
                        onClick={() => setSelectedChartClassId(null)}
                        aria-label="Close section breakdown"
                        style={{ border: 0, background: "transparent", cursor: "pointer", color: "var(--primary)", display: "grid", placeItems: "center" }}
                      >
                        <X size={15} />
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      {chosen.sections.map((sec) => {
                        const open = Math.max(0, sec.seatLimit - sec.enrolledCount);
                        const secPct = sec.seatLimit > 0 ? Math.round((sec.enrolledCount / sec.seatLimit) * 100) : 0;
                        return (
                          <div
                            key={sec.id}
                            style={{
                              padding: "7px 11px",
                              borderRadius: 8,
                              background: "#ffffff",
                              border: "1px solid var(--primary-light)",
                              fontSize: 12.5,
                            }}
                          >
                            <strong>Section {sec.sectionName}</strong>: {sec.enrolledCount}/{sec.seatLimit} ({open} open · {secPct}%)
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ background: "#f9fbfa", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 12, color: "var(--text-muted)" }}>CLASS</th>
                    <th style={{ textAlign: "right", padding: "9px 10px", fontSize: 12, color: "var(--text-muted)" }}>ENROLLED</th>
                    <th style={{ textAlign: "right", padding: "9px 10px", fontSize: 12, color: "var(--text-muted)" }}>CAPACITY</th>
                    <th style={{ textAlign: "left", padding: "9px 10px", fontSize: 12, color: "var(--text-muted)", minWidth: 150 }}>OCCUPANCY</th>
                    <th style={{ textAlign: "right", padding: "9px 10px", fontSize: 12, color: "var(--text-muted)" }}>AVAILABLE</th>
                  </tr>
                </thead>
                <tbody>
                  {classMetrics.rows.map((cls) => {
                    const expanded = Boolean(expandedClasses[cls.id]);
                    const barColor = getProgressColor(cls.occupancyPct);
                    return (
                      <React.Fragment key={cls.id}>
                        <tr
                          onClick={() => toggleClassExpand(cls.id)}
                          style={{ borderBottom: "1px solid #eff4f1", cursor: "pointer" }}
                        >
                          <td style={{ padding: "11px 10px", fontWeight: 600 }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                              <ChevronDown
                                size={14}
                                style={{
                                  color: "var(--text-muted)",
                                  transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                                  transition: "transform 0.15s ease",
                                }}
                              />
                              {cls.className}
                            </span>
                          </td>
                          <td style={{ padding: "11px 10px", textAlign: "right" }}>{cls.enrolled}</td>
                          <td style={{ padding: "11px 10px", textAlign: "right" }}>{cls.capacity}</td>
                          <td style={{ padding: "11px 10px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ flex: 1, height: 7, background: "#e8efeb", borderRadius: 999, overflow: "hidden" }}>
                                <div style={{ width: `${cls.occupancyPct}%`, height: "100%", background: barColor, borderRadius: 999 }} />
                              </div>
                              <span style={{ fontSize: 12.5, fontWeight: 600, minWidth: 34 }}>{cls.occupancyPct}%</span>
                            </div>
                          </td>
                          <td style={{ padding: "11px 10px", textAlign: "right" }}>
                            <StatusBadge tone="blue">{cls.available}</StatusBadge>
                          </td>
                        </tr>
                        {expanded && (
                          <tr style={{ background: "var(--surface-secondary)", borderBottom: "1px solid var(--border)" }}>
                            <td colSpan={5} style={{ padding: "10px 14px" }}>
                              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                                {cls.sections.map((sec) => {
                                  const open = Math.max(0, sec.seatLimit - sec.enrolledCount);
                                  return (
                                    <div
                                      key={sec.id}
                                      style={{
                                        padding: "6px 10px",
                                        borderRadius: 8,
                                        background: "#ffffff",
                                        border: "1px solid var(--primary-light)",
                                        fontSize: 12.5,
                                      }}
                                    >
                                      <strong>Section {sec.sectionName}</strong>: {sec.enrolledCount}/{sec.seatLimit} ({open} open)
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Card: Needs Attention */}
        <section className="ps-card" style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>
            Needs Attention
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {attentionTasks.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={task.onClick}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  padding: "11px 12px",
                  borderRadius: 10,
                  border: "1px solid var(--border)",
                  background: "#ffffff",
                  cursor: "pointer",
                  textAlign: "left",
                  width: "100%",
                  transition: "border-color 0.15s ease, background-color 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "var(--primary)";
                  e.currentTarget.style.background = "var(--primary-soft)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--border)";
                  e.currentTarget.style.background = "#ffffff";
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 9,
                      background: task.toneBg,
                      color: task.toneColor,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    {task.icon}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)" }}>{task.label}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{task.sub}</div>
                  </div>
                </div>
                <ArrowRight size={16} style={{ color: "var(--primary)", flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* 6. RECENT APPLICATIONS TABLE */}
      <section className="ps-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--text-primary)" }}>
            Recent Applications
          </h2>
          <Button size="sm" variant="soft" onClick={() => navigate("/workspace/applications")}>
            View All Applications
          </Button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "#f9fbfa", borderBottom: "1px solid var(--border)" }}>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>STUDENT NAME</th>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>APPLICATION NO</th>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>CLASS</th>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>APPLICATION DATE</th>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>DOCUMENT PROGRESS</th>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>STATUS</th>
                <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>QUICK ACTION</th>
              </tr>
            </thead>
            <tbody>
              {applications.slice(0, 5).map((app) => {
                const verifiedCount = app.documents.filter((d) => d.verified).length;
                const totalDocs = app.documents.length;
                const pct = totalDocs ? Math.round((verifiedCount / totalDocs) * 100) : 0;
                const meta = STATUS_META[app.status] || { label: app.status, tone: "neutral" };

                return (
                  <tr key={app.id} style={{ borderBottom: "1px solid #eff4f1" }}>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        onClick={() => window.open(`/application-form/${encodeURIComponent(app.id)}`, "_blank")}
                        style={{
                          border: 0,
                          background: "transparent",
                          padding: 0,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 9,
                          fontWeight: 600,
                          fontSize: 14,
                          color: "var(--text-primary)",
                        }}
                      >
                        <span
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: "999px",
                            background: "var(--primary-soft)",
                            color: "var(--heading)",
                            display: "grid",
                            placeItems: "center",
                            fontSize: 12,
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(app.applicantName)}
                        </span>
                        <span style={{ textDecoration: "underline", textDecorationColor: "var(--primary-light)", textUnderlineOffset: 3 }}>
                          {app.applicantName}
                        </span>
                      </button>
                    </td>
                    <td style={{ padding: "12px", fontWeight: 600, whiteSpace: "nowrap" }}>{app.applicationNo}</td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      {app.className}
                      {app.sectionName ? ` · ${app.sectionName}` : ""}
                    </td>
                    <td style={{ padding: "12px", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>{app.applicationDate}</td>
                    <td style={{ padding: "12px", minWidth: 145 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                        <span>{verifiedCount}/{totalDocs} verified</span>
                        <span>{pct}%</span>
                      </div>
                      <div style={{ width: "100%", height: 6, background: "#e8efeb", borderRadius: 999, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? "var(--success)" : "var(--primary)", borderRadius: 999 }} />
                      </div>
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    </td>
                    <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{renderQuickAction(app)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Document Verification Drawer */}
      <SideDrawer
        open={Boolean(docDrawerApp)}
        title={docDrawerApp ? `Verify Documents — ${docDrawerApp.applicantName}` : ""}
        subtitle={docDrawerApp ? `${docDrawerApp.applicationNo} · ${docDrawerApp.className}` : ""}
        onClose={() => setDocDrawerAppId(null)}
      >
        {docDrawerApp && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {docDrawerApp.documents.map((doc) => (
              <div key={doc.id} className="ps-card" style={{ padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <div>
                  <Checkbox
                    id={`dash-doc-${doc.id}`}
                    checked={doc.verified}
                    onChange={() => toggleDocumentVerified(docDrawerApp.id, doc.id)}
                    label={doc.name}
                  />
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginLeft: 24 }}>{doc.fileName}</div>
                </div>
                <StatusBadge tone={doc.verified ? "success" : "amber"}>{doc.status}</StatusBadge>
              </div>
            ))}
          </div>
        )}
      </SideDrawer>

      {/* Approval / Rejection Modal */}
      {decisionApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Application Decision</h2>
              <Button size="sm" variant="ghost" onClick={() => setDecisionApp(null)}><X size={16} /></Button>
            </div>
            <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 14 }}>
              {decisionApp.applicantName} ({decisionApp.applicationNo}) · {decisionApp.className}
            </p>
            <form onSubmit={submitDecision} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <FormField label="Decision">
                <Select value={decisionType} onChange={(e) => setDecisionType(e.target.value)}>
                  <option value="APPROVED">Approve Application</option>
                  <option value="WAITLISTED">Keep on Waiting List</option>
                  <option value="REJECTED">Reject Application</option>
                </Select>
              </FormField>
              <FormField label="Remarks" required>
                <textarea className="ps-textarea" rows={3} value={decisionRemarks} onChange={(e) => setDecisionRemarks(e.target.value)} placeholder="Enter decision remarks" required />
              </FormField>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <Button variant="secondary" onClick={() => setDecisionApp(null)}>Cancel</Button>
                <Button type="submit" variant={decisionType === "REJECTED" ? "danger" : "primary"}>Save Decision</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fee Collection Modal */}
      {feeApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Collect Admission Fee</h2>
              <Button size="sm" variant="ghost" onClick={() => setFeeApp(null)}><X size={16} /></Button>
            </div>
            <form onSubmit={submitFee} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <FormField label="Amount (₹)" required>
                  <Input type="number" min={1} value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} required />
                </FormField>
                <FormField label="Payment Method">
                  <Select value={feeMethod} onChange={(e) => setFeeMethod(e.target.value)}>
                    <option value="UPI">UPI</option><option value="Card">Card</option><option value="NetBanking">Net Banking</option><option value="Cash">Cash</option>
                  </Select>
                </FormField>
              </div>
              <FormField label="Assign Section">
                <Select value={feeSection} onChange={(e) => setFeeSection(e.target.value)}>
                  <option value="A">Section A</option><option value="B">Section B</option><option value="C">Section C</option>
                </Select>
              </FormField>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <Button variant="secondary" onClick={() => setFeeApp(null)}>Cancel</Button>
                <Button type="submit" variant="primary" icon={<CheckCircle2 size={15} />}>Record Fee &amp; Confirm</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Admission Fee Receipt</h2>
              <Button size="sm" variant="ghost" onClick={() => setReceiptApp(null)}><X size={16} /></Button>
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 16, fontSize: 14, display: "grid", gap: 8 }}>
              <div style={{ textAlign: "center", borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
                <strong>{MOCK_SCHOOL.name}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Receipt No:</span><strong>{receiptApp.fees.receiptNo}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Student:</span><strong>{receiptApp.applicantName}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Class &amp; Section:</span><strong>{receiptApp.className}{receiptApp.sectionName ? ` · ${receiptApp.sectionName}` : ""}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 8 }}>
                <strong>Amount Paid:</strong>
                <strong style={{ color: "var(--success)" }}>{formatINR(receiptApp.fees.paidAmount)}</strong>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setReceiptApp(null)}>Close</Button>
              <Button variant="primary" icon={<Printer size={14} />} onClick={() => window.print()}>Print Receipt</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
