import React, { useMemo, useState } from "react";
import {
  FileBarChart,
  FileDown,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Search,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Button,
  FormField,
  Input,
  Select,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  NOTIFICATION_TARGET_TYPES,
  SAFETY_STATUSES,
  calculateBmi,
  formatStudentName,
  hasAllergies,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";
import {
  exportHealthReportExcel,
  exportHealthReportPdf,
  printHealthReport,
} from "../../utils/healthReportExport.js";

// Wherever a Class filter exists, Academic Year and Class are shown together.
const REPORT_TABS = [
  { id: "health-records", label: "Health Records", filters: ["academicYear", "class"] },
  { id: "checkup", label: "Check-up", filters: ["fromDate", "toDate", "academicYear", "class"] },
  { id: "allergy", label: "Allergy", filters: ["academicYear", "class"] },
  { id: "medical-incident", label: "Medical Incident", filters: ["fromDate", "toDate", "academicYear", "class", "status"] },
  { id: "medication", label: "Medication", filters: ["academicYear", "class", "status"] },
  { id: "safety-incident", label: "Safety Incident", filters: ["fromDate", "toDate", "status"] },
  { id: "notification", label: "Notification", filters: ["fromDate", "toDate", "status"] },
];

const STATUS_OPTIONS_BY_TAB = {
  "medical-incident": ["Open", "Monitoring", "Resolved"],
  medication: ["Due", "Given", "No Consent"],
  "safety-incident": SAFETY_STATUSES,
  notification: NOTIFICATION_TARGET_TYPES,
};

const EMPTY_FILTERS = {
  fromDate: "",
  toDate: "",
  academicYearId: "",
  classId: "",
  status: "",
};

const CHART_COLORS = ["#2563EB", "#16A34A", "#D97706", "#DC2626", "#7C3AED", "#0EA5E9"];

function inDateRange(dateStr, fromDate, toDate) {
  if (!dateStr) return !fromDate && !toDate;
  if (fromDate && dateStr < fromDate) return false;
  if (toDate && dateStr > toDate) return false;
  return true;
}

export default function HealthReportsPage({ academicYears = [], classes = [] }) {
  const { students, checkups, incidents, medications, safetyIncidents, notifications } = useHealthSafetyStore();
  const [activeTab, setActiveTab] = useState("health-records");
  const [draftFilters, setDraftFilters] = useState({ ...EMPTY_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState({ ...EMPTY_FILTERS });
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const tabMeta = REPORT_TABS.find((t) => t.id === activeTab) || REPORT_TABS[0];
  const studentById = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  // Academic Year options directly from existing Academic Year Master (no hardcoded values)
  const academicYearOptions = useMemo(
    () =>
      (academicYears || [])
        .filter((y) => y && !y.isArchived)
        .map((y) => ({ id: y.id, name: y.name, isActive: Boolean(y.isActive) })),
    [academicYears]
  );

  // Class options directly from existing Class Master (no hardcoded values)
  const allMasterClasses = useMemo(() => {
    const active = (classes || []).filter((c) => c && !c.isArchived);
    return [
      ...new Map(
        active.map((c) => [
          c.id,
          { id: c.id, name: c.name || c.className || "", academicYearId: c.academicYearId || "" },
        ])
      ).values(),
    ].filter((c) => c.name);
  }, [classes]);

  const classOptions = useMemo(() => {
    if (draftFilters.academicYearId) {
      return allMasterClasses.filter((c) => c.academicYearId === draftFilters.academicYearId);
    }
    // Deduplicate display labels when no specific academic year is selected while preserving real master IDs
    const counts = new Map();
    for (const c of allMasterClasses) {
      counts.set(c.name, (counts.get(c.name) || 0) + 1);
    }
    return allMasterClasses.map((c) => {
      if ((counts.get(c.name) || 0) > 1) {
        const yrName = academicYearOptions.find((y) => y.id === c.academicYearId)?.name;
        return { ...c, label: yrName ? `${c.name} (${yrName})` : c.name };
      }
      return { ...c, label: c.name };
    });
  }, [allMasterClasses, draftFilters.academicYearId, academicYearOptions]);

  function matchesStudentFilters(stu, selectedYearObj, selectedClassObj) {
    if (!stu) return !selectedYearObj && !selectedClassObj;
    if (selectedYearObj) {
      const yearOk = stu.academicYearId
        ? stu.academicYearId === selectedYearObj.id
        : String(stu.academicYearName || "").trim() === selectedYearObj.name;
      if (!yearOk) return false;
    }
    if (selectedClassObj) {
      const targetClass = String(selectedClassObj.name || "").trim().toLowerCase();
      if (String(stu.className || "").trim().toLowerCase() !== targetClass) return false;
    }
    return true;
  }

  function updateFilter(patch) {
    const next = { ...draftFilters, ...patch };
    setDraftFilters(next);
    setAppliedFilters(next);
  }

  function switchTab(nextId) {
    setActiveTab(nextId);
    setDraftFilters({ ...EMPTY_FILTERS });
    setAppliedFilters({ ...EMPTY_FILTERS });
  }

  function handleSearch() {
    setAppliedFilters({ ...draftFilters });
  }

  function handleReset() {
    setDraftFilters({ ...EMPTY_FILTERS });
    setAppliedFilters({ ...EMPTY_FILTERS });
  }

  // Compute filtered report dataset (headers, rows, totals, chart)
  const report = useMemo(() => {
    const { fromDate, toDate, academicYearId, classId, status } = appliedFilters;
    const selectedYearObj = academicYearId ? academicYearOptions.find((y) => y.id === academicYearId) || null : null;
    const selectedClassObj = classId ? allMasterClasses.find((c) => c.id === classId) || null : null;

    if (activeTab === "health-records") {
      const items = students.filter((s) => matchesStudentFilters(s, selectedYearObj, selectedClassObj));
      const classMap = new Map();
      items.forEach((s) => classMap.set(s.className || "Unassigned", (classMap.get(s.className || "Unassigned") || 0) + 1));
      return {
        title: "Student Health Records Report",
        headers: ["Academic Year", "Student Name", "Class", "Division", "Blood Group", "Allergies", "Emergency Contact", "Mobile"],
        rows: items.map((s) => [
          s.academicYearName || "—",
          formatStudentName(s),
          s.className || "—",
          s.division || "—",
          s.bloodGroup || "—",
          s.allergies || "None",
          s.emergencyContactName,
          s.emergencyContactMobile,
        ]),
        totals: [
          { label: "Total Students", value: items.length },
          { label: "With Allergies", value: items.filter(hasAllergies).length },
          { label: "No Allergies", value: items.filter((s) => !hasAllergies(s)).length },
        ],
        chartTitle: "Students by Class",
        chartData: [...classMap.entries()].map(([name, count]) => ({ name, count })),
      };
    }

    if (activeTab === "checkup") {
      const items = checkups
        .filter((c) => {
          const stu = studentById.get(c.studentId);
          if (!matchesStudentFilters(stu, selectedYearObj, selectedClassObj)) return false;
          if (!inDateRange(c.date, fromDate, toDate)) return false;
          return true;
        })
        .sort((a, b) => b.date.localeCompare(a.date));

      const bmiMap = new Map();
      items.forEach((c) => {
        const label = calculateBmi(c.heightCm, c.weightKg).label;
        bmiMap.set(label, (bmiMap.get(label) || 0) + 1);
      });
      return {
        title: "Health Check-up Report",
        headers: ["Date", "Academic Year", "Student", "Class", "Height (cm)", "Weight (kg)", "BMI", "Vision", "Dental", "Remarks"],
        rows: items.map((c) => {
          const stu = studentById.get(c.studentId);
          const bmi = calculateBmi(c.heightCm, c.weightKg);
          return [
            c.date,
            stu?.academicYearName || "—",
            formatStudentName(stu),
            stu?.className || "—",
            c.heightCm,
            c.weightKg,
            `${bmi.bmi ?? "—"} (${bmi.label})`,
            c.vision,
            c.dental,
            c.remarks || "—",
          ];
        }),
        totals: [
          { label: "Total Check-ups", value: items.length },
          { label: "Normal BMI", value: items.filter((c) => calculateBmi(c.heightCm, c.weightKg).label === "Normal").length },
          { label: "Dental Follow-up", value: items.filter((c) => c.dental !== "Good").length },
        ],
        chartTitle: "BMI Classification",
        chartData: [...bmiMap.entries()].map(([name, count]) => ({ name, count })),
      };
    }

    if (activeTab === "allergy") {
      const items = students.filter(
        (s) => hasAllergies(s) && matchesStudentFilters(s, selectedYearObj, selectedClassObj)
      );
      const classMap = new Map();
      items.forEach((s) => classMap.set(s.className || "Unassigned", (classMap.get(s.className || "Unassigned") || 0) + 1));
      return {
        title: "Student Allergy Report",
        headers: ["Academic Year", "Student Name", "Class", "Division", "Blood Group", "Allergy Details", "Emergency Contact", "Mobile"],
        rows: items.map((s) => [
          s.academicYearName || "—",
          formatStudentName(s),
          s.className || "—",
          s.division || "—",
          s.bloodGroup || "—",
          s.allergies,
          s.emergencyContactName,
          s.emergencyContactMobile,
        ]),
        totals: [
          { label: "Students with Allergies", value: items.length },
          { label: "Classes Affected", value: classMap.size },
        ],
        chartTitle: "Allergies by Class",
        chartData: [...classMap.entries()].map(([name, count]) => ({ name, count })),
      };
    }

    if (activeTab === "medical-incident") {
      const items = incidents
        .filter((inc) => {
          const stu = studentById.get(inc.studentId);
          if (!matchesStudentFilters(stu, selectedYearObj, selectedClassObj)) return false;
          if (status && inc.status !== status) return false;
          if (!inDateRange(inc.date, fromDate, toDate)) return false;
          return true;
        })
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

      const statusMap = new Map();
      items.forEach((i) => statusMap.set(i.status, (statusMap.get(i.status) || 0) + 1));
      return {
        title: "Medical Incident Report",
        headers: ["Date", "Time", "Academic Year", "Student", "Class", "What Happened", "First Aid", "Parent Informed", "Status"],
        rows: items.map((i) => {
          const stu = studentById.get(i.studentId);
          return [
            i.date,
            i.time,
            stu?.academicYearName || "—",
            formatStudentName(stu),
            stu?.className || "—",
            i.whatHappened,
            i.firstAid,
            i.parentInformed ? "Yes" : "No",
            i.status,
          ];
        }),
        totals: [
          { label: "Total Incidents", value: items.length },
          { label: "Parent Informed", value: items.filter((i) => i.parentInformed).length },
          { label: "Open / Monitoring", value: items.filter((i) => i.status !== "Resolved").length },
        ],
        chartTitle: "Medical Incidents by Status",
        chartData: [...statusMap.entries()].map(([name, count]) => ({ name, count })),
      };
    }

    if (activeTab === "medication") {
      const items = medications.filter((m) => {
        const stu = studentById.get(m.studentId);
        if (!matchesStudentFilters(stu, selectedYearObj, selectedClassObj)) return false;
        if (status === "No Consent" && m.parentConsent) return false;
        if ((status === "Due" || status === "Given") && m.status !== status) return false;
        return true;
      });
      const statusMap = new Map([
        ["Given", items.filter((m) => m.status === "Given").length],
        ["Due", items.filter((m) => m.status === "Due").length],
        ["No Consent", items.filter((m) => !m.parentConsent).length],
      ]);
      return {
        title: "Medication Report",
        headers: ["Academic Year", "Student", "Class", "Medicine", "Dose", "Time", "Parent Consent", "Given By", "Status"],
        rows: items.map((m) => {
          const stu = studentById.get(m.studentId);
          return [
            stu?.academicYearName || "—",
            formatStudentName(stu),
            stu?.className || "—",
            m.medicine,
            m.dose,
            m.time,
            m.parentConsent ? "Consented" : "No Consent",
            m.givenBy || "—",
            m.status,
          ];
        }),
        totals: [
          { label: "Total Records", value: items.length },
          { label: "Given", value: items.filter((m) => m.status === "Given").length },
          { label: "Due", value: items.filter((m) => m.status === "Due").length },
          { label: "Missing Consent", value: items.filter((m) => !m.parentConsent).length },
        ],
        chartTitle: "Medication Status Breakdown",
        chartData: [...statusMap.entries()].map(([name, count]) => ({ name, count })),
      };
    }

    if (activeTab === "safety-incident") {
      const items = safetyIncidents
        .filter((s) => {
          if (status && s.status !== status) return false;
          if (!inDateRange(s.date, fromDate, toDate)) return false;
          return true;
        })
        .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

      const typeMap = new Map();
      items.forEach((s) => typeMap.set(s.type, (typeMap.get(s.type) || 0) + 1));
      return {
        title: "Safety Incident Report",
        headers: ["Date", "Time", "Place", "Type", "People Involved", "Severity", "Action Taken", "Status"],
        rows: items.map((s) => [
          s.date,
          s.time,
          s.place,
          s.type,
          s.peopleInvolved,
          s.severity,
          s.actionTaken,
          s.status,
        ]),
        totals: [
          { label: "Total Safety Incidents", value: items.length },
          { label: "Open", value: items.filter((s) => s.status === "Open").length },
          { label: "Under Review", value: items.filter((s) => s.status === "Under Review").length },
          { label: "Closed", value: items.filter((s) => s.status === "Closed").length },
        ],
        chartTitle: "Safety Incidents by Type",
        chartData: [...typeMap.entries()].map(([name, count]) => ({ name, count })),
      };
    }

    // notification
    const items = notifications
      .filter((n) => {
        if (status && n.targetType !== status) return false;
        if (!inDateRange(n.date, fromDate, toDate)) return false;
        return true;
      })
      .sort((a, b) => b.sentAt.localeCompare(a.sentAt));

    const targetMap = new Map();
    items.forEach((n) => targetMap.set(n.targetType, (targetMap.get(n.targetType) || 0) + 1));
    return {
      title: "Emergency Notification Report",
      headers: ["Sent At", "Send To", "Recipient", "Subject", "Logged By", "Status"],
      rows: items.map((n) => [n.sentAt, n.targetType, n.targetLabel, n.subject, n.sentBy, n.status]),
      totals: [
        { label: "Total Logged", value: items.length },
        { label: "Student's Parent", value: items.filter((n) => n.targetType === "Student's Parent").length },
        { label: "Class / Staff", value: items.filter((n) => n.targetType !== "Student's Parent").length },
      ],
      chartTitle: "Notifications by Recipient Group",
      chartData: [...targetMap.entries()].map(([name, count]) => ({ name, count })),
    };
  }, [
    activeTab,
    appliedFilters,
    academicYearOptions,
    allMasterClasses,
    students,
    checkups,
    incidents,
    medications,
    safetyIncidents,
    notifications,
    studentById,
  ]);

  const filterSummary = useMemo(() => {
    const parts = [];
    if (tabMeta.filters.includes("fromDate") && appliedFilters.fromDate) parts.push(`From: ${appliedFilters.fromDate}`);
    if (tabMeta.filters.includes("toDate") && appliedFilters.toDate) parts.push(`To: ${appliedFilters.toDate}`);
    if (tabMeta.filters.includes("academicYear") && appliedFilters.academicYearId) {
      const yr = academicYearOptions.find((y) => y.id === appliedFilters.academicYearId);
      parts.push(`Academic Year: ${yr?.name || appliedFilters.academicYearId}`);
    }
    if (tabMeta.filters.includes("class") && appliedFilters.classId) {
      const cls = allMasterClasses.find((c) => c.id === appliedFilters.classId);
      parts.push(`Class: ${cls?.name || appliedFilters.classId}`);
    }
    if (tabMeta.filters.includes("status") && appliedFilters.status) {
      parts.push(`${activeTab === "notification" ? "Send To" : "Status"}: ${appliedFilters.status}`);
    }
    return parts.length ? parts.join(" · ") : "All records";
  }, [tabMeta, appliedFilters, academicYearOptions, allMasterClasses, activeTab]);

  const totalsText = report.totals.map((t) => `${t.label}: ${t.value}`).join("  |  ");

  function notify(msg, tone = "success") {
    setToastTone(tone);
    setToast(msg);
  }

  function handleExportExcel() {
    const dateSlug = new Date().toISOString().slice(0, 10);
    const res = exportHealthReportExcel({
      title: report.title,
      filterSummary,
      generatedAt: new Date().toLocaleString("en-IN"),
      headers: report.headers,
      rows: report.rows,
      totalsText,
      filename: `health-${activeTab}-report-${dateSlug}.xlsx`,
    });
    if (res.ok) notify(`Excel exported (${res.rowCount} filtered row(s)).`);
  }

  function handleExportPdf() {
    const dateSlug = new Date().toISOString().slice(0, 10);
    const res = exportHealthReportPdf({
      title: report.title,
      filterSummary,
      generatedAt: new Date().toLocaleString("en-IN"),
      headers: report.headers,
      rows: report.rows,
      totalsText,
      filename: `health-${activeTab}-report-${dateSlug}.pdf`,
    });
    if (res.ok) notify(`PDF downloaded (${report.rows.length} filtered row(s)).`);
  }

  function handlePrint() {
    const res = printHealthReport({
      title: report.title,
      filterSummary,
      generatedAt: new Date().toLocaleString("en-IN"),
      headers: report.headers,
      rows: report.rows,
      totalsText,
    });
    if (!res.ok) notify(res.error || "Could not open print preview.", "error");
  }

  const statusOptions = STATUS_OPTIONS_BY_TAB[activeTab] || [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Header + Export Buttons */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--primary-soft)", color: "var(--primary)", border: "1px solid var(--primary-light)", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <FileBarChart size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Health Reports
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Filter health and safety records, review totals &amp; charts, and export filtered data.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleExportExcel}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 9,
              border: 0,
              background: "#16A34A",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            <FileSpreadsheet size={16} />
            Export Excel
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 9,
              border: 0,
              background: "#DC2626",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            <FileDown size={16} />
            Download PDF
          </button>
          <button
            type="button"
            onClick={handlePrint}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 9,
              border: 0,
              background: "#2563EB",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: 13.5,
              cursor: "pointer",
            }}
          >
            <Printer size={16} />
            Print
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="ps-card" style={{ padding: "8px 10px", display: "flex", gap: 6, flexWrap: "wrap" }} role="tablist">
        {REPORT_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchTab(t.id)}
              style={{
                border: active ? "1px solid var(--primary-light)" : "1px solid transparent",
                background: active ? "var(--primary-soft)" : "transparent",
                color: active ? "var(--primary)" : "var(--text-secondary)",
                borderRadius: 8,
                padding: "7px 13px",
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Filters Row */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end" }}>
          {tabMeta.filters.includes("fromDate") && (
            <FormField label="From Date">
              <Input
                type="date"
                value={draftFilters.fromDate}
                onChange={(e) => updateFilter({ fromDate: e.target.value })}
                style={{ width: 155 }}
              />
            </FormField>
          )}
          {tabMeta.filters.includes("toDate") && (
            <FormField label="To Date">
              <Input
                type="date"
                value={draftFilters.toDate}
                onChange={(e) => updateFilter({ toDate: e.target.value })}
                style={{ width: 155 }}
              />
            </FormField>
          )}
          {tabMeta.filters.includes("academicYear") && (
            <FormField label="Academic Year">
              <Select
                value={draftFilters.academicYearId}
                onChange={(e) => {
                  const nextYearId = e.target.value;
                  const classStillValid =
                    !draftFilters.classId ||
                    !nextYearId ||
                    allMasterClasses.some((c) => c.id === draftFilters.classId && c.academicYearId === nextYearId);
                  updateFilter({
                    academicYearId: nextYearId,
                    classId: classStillValid ? draftFilters.classId : "",
                  });
                }}
                style={{ width: 175 }}
              >
                <option value="">All Academic Years</option>
                {academicYearOptions.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}{y.isActive ? " · Active" : ""}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
          {tabMeta.filters.includes("class") && (
            <FormField label="Class">
              <Select
                value={draftFilters.classId}
                onChange={(e) => updateFilter({ classId: e.target.value })}
                style={{ width: 175 }}
              >
                <option value="">All Classes</option>
                {classOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label || c.name}
                  </option>
                ))}
              </Select>
            </FormField>
          )}
          {tabMeta.filters.includes("status") && (
            <FormField label={activeTab === "notification" ? "Send To" : "Status"}>
              <Select
                value={draftFilters.status}
                onChange={(e) => updateFilter({ status: e.target.value })}
                style={{ width: 165 }}
              >
                <option value="">All</option>
                {statusOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
              </Select>
            </FormField>
          )}
          <div style={{ display: "inline-flex", gap: 6, marginBottom: 1 }}>
            <Button size="sm" variant="primary" icon={<Search size={13} />} onClick={handleSearch}>
              Search
            </Button>
            <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={handleReset}>
              Reset
            </Button>
          </div>
        </div>
        <div style={{ marginTop: 8, fontSize: 12, color: "var(--text-muted)" }}>
          Applied Filters: <strong>{filterSummary}</strong>
        </div>
      </section>

      {/* Totals */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
        {report.totals.map((t) => (
          <div key={t.label} className="ps-card" style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>{t.label}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: "var(--heading)", marginTop: 4 }}>{t.value}</div>
          </div>
        ))}
      </div>

      {/* Simple Chart */}
      <section className="ps-card" style={{ padding: 18 }}>
        <h2 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
          {report.chartTitle}
        </h2>
        {report.chartData.length === 0 || report.rows.length === 0 ? (
          <div style={{ height: 180, display: "grid", placeItems: "center", color: "var(--text-muted)" }}>
            No data found
          </div>
        ) : (
          <div style={{ height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.chartData} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid stroke="#E8EEF5" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "#475569", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "#475569", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {report.chartData.map((entry, i) => (
                    <Cell key={entry.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Report Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <strong style={{ fontSize: 15, color: "var(--heading)" }}>{report.title}</strong>
          <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
            {report.rows.length} row(s) shown
          </span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 780 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {report.headers.map((h) => (
                  <th key={h} style={{ textAlign: "left", padding: "11px 13px", fontSize: 12, color: "var(--heading)", whiteSpace: "nowrap" }}>
                    {h.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.rows.length === 0 ? (
                <tr>
                  <td colSpan={report.headers.length} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>
                    No data found
                  </td>
                </tr>
              ) : (
                report.rows.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid var(--border)" }}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} style={{ padding: "11px 13px", verticalAlign: "top" }}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
