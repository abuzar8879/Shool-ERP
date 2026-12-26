import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  MapPin,
  Users,
} from "lucide-react";
import { Button, StatusBadge, ToastNotification } from "../components/ui/index.js";
import { EnquiryForm } from "../components/EnquiryForm.jsx";
import {
  resolveApplicableActiveYear,
  resolveViewedYear,
} from "../utils/academicScope.js";
import {
  getMonthRange,
  getTodayIso,
  getWeekRange,
} from "../utils/enquiryUtils.js";

export default function NewEnquiryPage({
  activeSchool,
  activeBranch,
  academicYears = [],
  selectedYear,
  classes = [],
  enquiries = [],
  onUpdateEnquiries,
}) {
  const navigate = useNavigate();
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const branchId = activeBranch?.id || "main-campus";
  const applicableActiveYear = useMemo(
    () => resolveApplicableActiveYear(academicYears, branchId),
    [academicYears, branchId]
  );
  const viewedYear = useMemo(
    () => resolveViewedYear(academicYears, selectedYear?.id, branchId),
    [academicYears, selectedYear?.id, branchId]
  );

  const todayIso = useMemo(() => getTodayIso(), []);
  const weekRange = useMemo(() => getWeekRange(todayIso), [todayIso]);
  const monthRange = useMemo(() => getMonthRange(todayIso), [todayIso]);

  const scopedEnquiries = useMemo(() => {
    if (!viewedYear) return [];
    return enquiries.filter((item) => {
      if (item.academicYearId !== viewedYear.id) return false;
      if (item.branchId && item.branchId !== "ALL" && item.branchId !== branchId) return false;
      return true;
    });
  }, [enquiries, viewedYear, branchId]);

  const counts = useMemo(() => {
    let today = 0;
    let week = 0;
    let month = 0;
    scopedEnquiries.forEach((item) => {
      const dt = item.createdAt || "";
      if (dt === todayIso) today += 1;
      if (dt >= weekRange.from && dt <= weekRange.to) week += 1;
      if (dt >= monthRange.from && dt <= monthRange.to) month += 1;
    });
    return { today, week, month, total: scopedEnquiries.length };
  }, [scopedEnquiries, todayIso, weekRange, monthRange]);

  if (!applicableActiveYear) {
    return (
      <div className="ps-card" style={{ textAlign: "center", padding: "48px 24px" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: "var(--primary-soft)",
            color: "var(--primary)",
            display: "grid",
            placeItems: "center",
            margin: "0 auto 14px",
          }}
        >
          <ClipboardList size={22} />
        </div>
        <h2 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 700, color: "var(--heading)" }}>
          Add an academic year
        </h2>
        <p style={{ margin: "0 auto 18px", maxWidth: 420, fontSize: 14, color: "var(--text-secondary)" }}>
          Create and activate an academic year for {activeBranch?.name || "this branch"} before capturing enquiries.
        </p>
        <Button variant="primary" icon={<ArrowRight size={15} />} onClick={() => navigate("/workspace/academic-years")}>
          Go to Academic Years
        </Button>
      </div>
    );
  }

  function handleSaveNew(payload, { addAnother } = {}) {
    const seq = String(enquiries.length + 1).padStart(3, "0");
    const yearTag = new Date().getFullYear();
    const newEnquiry = {
      id: `enq-${Date.now()}`,
      enquiryNo: `ENQ-${yearTag}-${seq}`,
      ...payload,
      branchId,
      academicYearId: viewedYear.id,
      status: "NEW",
      followUpDate: "",
      followUpOwner: "",
      lastFollowUpDate: "",
      createdAt: todayIso,
      applicationId: null,
      history: [
        {
          date: todayIso,
          action: "Enquiry Created",
          note: `Captured via ${payload.source}`,
        },
      ],
    };

    onUpdateEnquiries((prev) => [newEnquiry, ...prev]);
    setToastTone("success");
    setToast(
      addAnother
        ? `Enquiry ${newEnquiry.enquiryNo} saved for ${newEnquiry.applicantName}. Ready to add another.`
        : `Enquiry ${newEnquiry.enquiryNo} saved for ${newEnquiry.applicantName}.`
    );

    if (!addAnother) {
      navigate("/workspace/enquiries/manage");
    }
    return true;
  }

  const cards = [
    {
      label: "Today's Enquiries",
      value: counts.today,
      sub: "Captured today",
      bg: "var(--indigo-bg)",
      color: "var(--indigo)",
      Icon: Calendar,
      onClick: () => navigate(`/workspace/enquiries/manage?from=${todayIso}&to=${todayIso}`),
    },
    {
      label: "This Week",
      value: counts.week,
      sub: "Current week",
      bg: "#FFF7ED",
      color: "#EA580C",
      Icon: CalendarDays,
      onClick: () => navigate(`/workspace/enquiries/manage?from=${weekRange.from}&to=${weekRange.to}`),
    },
    {
      label: "This Month",
      value: counts.month,
      sub: "Current month",
      bg: "var(--purple-bg)",
      color: "var(--purple)",
      Icon: CalendarRange,
      onClick: () => navigate(`/workspace/enquiries/manage?from=${monthRange.from}&to=${monthRange.to}`),
    },
    {
      label: "Total Enquiries",
      value: counts.total,
      sub: `${activeBranch?.name || "Main Campus"} · ${viewedYear?.name}`,
      bg: "var(--primary-soft)",
      color: "var(--primary)",
      Icon: Users,
      onClick: () => navigate("/workspace/enquiries/manage"),
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            New Enquiry
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, fontSize: 13, color: "var(--text-secondary)", flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <MapPin size={13} style={{ color: "var(--primary)" }} />
              <strong>{activeBranch?.name || "Main Campus"}</strong>
            </span>
            <span>·</span>
            <span>Academic Year: <strong>{viewedYear?.name}</strong></span>
            {viewedYear?.id !== applicableActiveYear.id && (
              <StatusBadge tone="amber">Viewing non-active year (Active: {applicableActiveYear.name})</StatusBadge>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Button
            variant="soft"
            size="md"
            onClick={() => navigate("/workspace/enquiries/manage")}
          >
            Manage Enquiries
          </Button>
        </div>
      </div>

      {/* 4 Clickable Summary Cards */}
      <div className="ps-dash-kpi-grid">
        {cards.map(({ label, value, sub, bg, color, Icon, onClick }) => (
          <button
            key={label}
            type="button"
            className="ps-kpi-card clickable"
            onClick={onClick}
          >
            <div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{value}</div>
              <div style={{ fontSize: 12.5, color, fontWeight: 500 }}>{sub}</div>
            </div>
            <div className="ps-kpi-icon" style={{ background: bg, color }}>
              <Icon size={20} />
            </div>
          </button>
        ))}
      </div>

      {/* Complete Full Admission Information Sheet Form (matching /inquiry) */}
      <EnquiryForm
        classes={classes}
        activeSchoolName={activeSchool?.name || "Greenwood Public School"}
        activeBranchName={activeBranch?.name || "Main Campus"}
        activeYearName={viewedYear?.name || ""}
        showSaveAndAddAnother
        onSave={handleSaveNew}
      />
    </div>
  );
}
