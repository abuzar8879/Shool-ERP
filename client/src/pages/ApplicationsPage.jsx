import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FileText,
  History,
  IndianRupee,
  ListChecks,
  Plus,
  Printer,
  Search,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  Button,
  Checkbox,
  EmptyState,
  FormField,
  Input,
  Select,
  SideDrawer,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import { MOCK_SCHOOL } from "../data/mockDemoData.js";
import { request } from "../utils/api.js";
import { importLocalApplicationToDatabase } from "../utils/localApplicationMigration.js";
import {
  getDemoApplications,
  getLocallySubmittedApplications,
  isAppVisibleToAdmin,
  subscribeDemoStoreChange,
  syncDemoStoreWithServer,
  updateDemoApplication,
} from "../data/demoApplicationStore.js";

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

function fromDatabaseApplication(row) {
  const guardian = row.guardianData || {};
  const details = row.applicantData || {};
  return {
    id: row.id,
    applicationNo: row.reference || row.id,
    applicantName: row.applicantName,
    guardianName: guardian.name || "",
    mobile: guardian.phone || "",
    email: guardian.email || "",
    classId: row.classId || row.schoolClass?.id || "",
    className: row.schoolClass?.name || "",
    sectionId: row.sectionId || row.section?.id || "",
    sectionName: row.section?.name || "",
    academicYearId: row.academicYearId || row.academicYear?.id || "",
    academicYear: row.academicYear?.name || "",
    applicationDate: row.registeredAt ? new Date(row.registeredAt).toISOString().slice(0, 10) : new Date(row.createdAt).toISOString().slice(0, 10),
    status: row.status,
    profileCompleted: true,
    submittedForVerification: true,
    databaseBacked: true,
    firstName: details.firstName || row.applicantName,
    lastName: details.lastName || "",
    dob: details.dateOfBirth || "",
    gender: details.gender || "",
    documents: (() => {
      // Keep only the latest uploaded document per typeSnapshot so re-uploads replace older rejected/stale docs
      const byType = new Map();
      (row.documents || []).forEach((doc) => {
        const key = String(doc.typeSnapshot || doc.id).trim().toLowerCase();
        const prev = byType.get(key);
        if (!prev || new Date(doc.createdAt || 0).getTime() >= new Date(prev.createdAt || 0).getTime()) {
          byType.set(key, doc);
        }
      });
      return Array.from(byType.values()).map((doc) => ({
        id: doc.id, name: doc.typeSnapshot, required: true,
        fileName: String(doc.filePath || "document").split(/[\\/]/).pop(),
        dataUrl: `/api/documents/${encodeURIComponent(doc.id)}/file`,
        status: doc.reviewStatus === "APPROVED" ? "Verified" : doc.reviewStatus === "REJECTED" ? "Rejected" : "Under Review",
        verified: doc.reviewStatus === "APPROVED", rejectionReason: doc.remarks || "",
      }));
    })(),
    fees: { admissionFee: Number(row.rulesSnapshot?.admissionFee || 0), paidAmount: 0 },
    history: (row.decisions || []).map((decision) => ({ date: new Date(decision.createdAt).toLocaleDateString("en-IN"), action: decision.decision, by: "School Admin", note: decision.remarks })),
  };
}

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialStatus = new URLSearchParams(location.search).get("status") || "ALL";
  const readVisibleApps = () =>
    getDemoApplications().map((app) => ({
      ...app,
      documents: (app.documents || []).map((d) => ({ ...d })),
      fees: { ...(app.fees || {}) },
      history: (app.history || []).map((h) => ({ ...h })),
    }));

  const [allDemoApps, setAllDemoApps] = useState(readVisibleApps);

  useEffect(() => {
    let alive = true;
    const loadDatabaseApplications = async () => {
      const localBeforeSync = getLocallySubmittedApplications();
      await syncDemoStoreWithServer();
      const latestById = new Map(getLocallySubmittedApplications().map((app) => [app.id, app]));
      for (const app of localBeforeSync) latestById.set(app.id, app);
      const localApplications = [...latestById.values()].filter((app) => app && !["APPROVED", "CONFIRMED", "REJECTED", "CANCELLED"].includes(String(app.status).toUpperCase()));
      for (const localApp of localApplications) {
        try {
          await importLocalApplicationToDatabase(localApp);
        } catch (error) {
          if (alive) setToast(`Could not sync ${localApp.applicationNo || localApp.applicantName}: ${error.message}`);
        }
      }
      const rows = await request("/api/applications");
      if (!alive || !Array.isArray(rows)) return;
      const databaseApps = rows.map(fromDatabaseApplication);
      const databaseIds = new Set(databaseApps.map((app) => app.id));
      const databaseAppNos = new Set(databaseApps.map((app) => String(app.applicationNo || "").trim().toUpperCase()).filter(Boolean));
      const importedIds = new Set(getLocallySubmittedApplications().map((app) => app.databaseBackedId).filter(Boolean));
      const importedLocalIds = new Set(getLocallySubmittedApplications().filter((app) => app.databaseBackedId).map((app) => app.id));
      setAllDemoApps([
        ...databaseApps,
        ...readVisibleApps().filter((app) => {
          const appNo = String(app.applicationNo || "").trim().toUpperCase();
          if (databaseIds.has(app.id) || importedIds.has(app.id) || importedLocalIds.has(app.id)) return false;
          if (appNo && databaseAppNos.has(appNo)) return false;
          return true;
        }),
      ]);
    };
    loadDatabaseApplications().catch((error) => { if (alive) setToast(`Could not load school applications: ${error.message}`); });
    const onFocus = () => loadDatabaseApplications().catch((error) => { if (alive) setToast(`Could not refresh school applications: ${error.message}`); });
    window.addEventListener("focus", onFocus);
    const unsub = subscribeDemoStoreChange(() => {
      loadDatabaseApplications().catch(() => {
        if (!alive) return;
        setAllDemoApps((current) => {
          const databaseApps = current.filter((app) => app.databaseBacked);
          const databaseIds = new Set(databaseApps.map((app) => app.id));
          const databaseAppNos = new Set(databaseApps.map((app) => String(app.applicationNo || "").trim().toUpperCase()).filter(Boolean));
          const importedIds = new Set(getLocallySubmittedApplications().map((app) => app.databaseBackedId).filter(Boolean));
          const importedLocalIds = new Set(getLocallySubmittedApplications().filter((app) => app.databaseBackedId).map((app) => app.id));
          return [
            ...databaseApps,
            ...readVisibleApps().filter((app) => {
              const appNo = String(app.applicationNo || "").trim().toUpperCase();
              if (databaseIds.has(app.id) || importedIds.has(app.id) || importedLocalIds.has(app.id)) return false;
              if (appNo && databaseAppNos.has(appNo)) return false;
              return true;
            }),
          ];
        });
      });
    });
    return () => {
      alive = false;
      window.removeEventListener("focus", onFocus);
      unsub();
    };
  }, []);

  // Only show applications that reached 100% profile completion (plus legacy seed records).
  const applications = useMemo(() => allDemoApps.filter(isAppVisibleToAdmin), [allDemoApps]);
  const pendingProfileCount = useMemo(
    () => allDemoApps.filter((a) => !isAppVisibleToAdmin(a)).length,
    [allDemoApps]
  );

  // Preserved filters
  const [activeTab, setActiveTab] = useState(initialStatus);
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  // Drawer & Tabs
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [drawerTab, setDrawerTab] = useState("overview");

  // Modals
  const [docPreview, setDocPreview] = useState(null);
  const [decisionModalApp, setDecisionModalApp] = useState(null);
  const [decisionType, setDecisionType] = useState("APPROVED");
  const [decisionRemarks, setDecisionRemarks] = useState("");

  const [feeModalApp, setFeeModalApp] = useState(null);
  const [feeSection, setFeeSection] = useState("A");
  const [feeMethod, setFeeMethod] = useState("UPI");
  const [feeCollectAmount, setFeeCollectAmount] = useState("");

  const [receiptApp, setReceiptApp] = useState(null);
  const [confirmApp, setConfirmApp] = useState(null);
  const [confirmSections, setConfirmSections] = useState([]);
  const [confirmSectionId, setConfirmSectionId] = useState("");
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [formPreviewApp, setFormPreviewApp] = useState(null);
  const [formModal, setFormModal] = useState(null); // { mode: 'create' | 'edit', data }
  const [toast, setToast] = useState(() => location.state?.toast || "");

  useEffect(() => {
    if (location.state?.toast) {
      setToast(location.state.toast);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location.state?.toast, location.pathname, location.search, navigate]);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  const counts = useMemo(() => {
    const c = { ALL: applications.length, REGISTERED: 0, UNDER_REVIEW: 0, APPROVED: 0, WAITLISTED: 0, CONFIRMED: 0, REJECTED: 0 };
    for (const app of applications) {
      if (c[app.status] !== undefined) c[app.status] += 1;
    }
    return c;
  }, [applications]);

  const classOptions = useMemo(() => {
    const set = new Set(["Nursery", "KG-1", "Class 1", "Class 2", "Class 3"]);
    applications.forEach((a) => set.add(a.className));
    return Array.from(set);
  }, [applications]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (activeTab !== "ALL" && app.status !== activeTab) return false;
      if (statusFilter && app.status !== statusFilter) return false;
      if (classFilter && app.className !== classFilter) return false;
      if (dateFilter && app.applicationDate !== dateFilter) return false;
      if (q) {
        const hay = `${app.applicationNo} ${app.applicantName} ${app.guardianName} ${app.mobile}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, activeTab, statusFilter, classFilter, dateFilter, searchQuery]);

  const hasFilters = Boolean(searchQuery || classFilter || statusFilter || dateFilter || activeTab !== "ALL");

  function clearFilters() {
    setActiveTab("ALL");
    setSearchQuery("");
    setClassFilter("");
    setStatusFilter("");
    setDateFilter("");
  }

  function openDrawer(app, tab = "overview") {
    setSelectedAppId(app.id);
    setDrawerTab(tab);
  }

  function toggleDocumentVerified(appId, docId) {
    const target = allDemoApps.find((a) => a.id === appId);
    if (!target) return;
    const nextDocs = target.documents.map((d) =>
      d.id === docId ? { ...d, verified: !d.verified, status: !d.verified ? "Verified" : "Under review" } : d
    );
    const allVerified = nextDocs.every((d) => d.verified);
    const nextStatus = target.status === "REGISTERED" && allVerified ? "UNDER_REVIEW" : target.status;
    updateDemoApplication(appId, {
      status: nextStatus,
      documents: nextDocs,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: "Document Status Updated",
          by: "School Admin",
          note: allVerified ? "All documents verified" : "Checklist updated",
        },
        ...target.history,
      ],
    });
    setAllDemoApps(readVisibleApps());
    setToast("Document verification status updated.");
  }

  function openDecisionModal(app, initialDecision = "APPROVED") {
    setDecisionModalApp(app);
    setDecisionType(initialDecision);
    setDecisionRemarks("");
  }

  function submitDecision(e) {
    e.preventDefault();
    if (!decisionModalApp) return;
    const labelMap = { APPROVED: "Approved by Principal", WAITLISTED: "Moved to Waiting List", REJECTED: "Application Rejected" };
    updateDemoApplication(decisionModalApp.id, {
      status: decisionType,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: labelMap[decisionType],
          by: "Principal",
          note: decisionRemarks.trim() || "Decision recorded",
        },
        ...decisionModalApp.history,
      ],
    });
    setAllDemoApps(readVisibleApps());
    setToast(`${decisionModalApp.applicantName} marked as ${STATUS_META[decisionType]?.label}.`);
    setDecisionModalApp(null);
  }

  function openFeeModal(app) {
    const due = Math.max(0, app.fees.admissionFee - app.fees.paidAmount);
    setFeeModalApp(app);
    setFeeSection(app.sectionName || "A");
    setFeeMethod("UPI");
    setFeeCollectAmount(String(due));
  }

  function submitFeeCollection(e) {
    e.preventDefault();
    if (!feeModalApp) return;
    const payNow = Math.max(0, Number(feeCollectAmount) || 0);
    const totalPaid = Math.min(feeModalApp.fees.admissionFee, feeModalApp.fees.paidAmount + payNow);
    const fullyPaid = totalPaid >= feeModalApp.fees.admissionFee;
    const receiptNo = feeModalApp.fees.receiptNo || `RCPT-2026-${String(Math.floor(100 + Math.random() * 900))}`;
    const updatedApp = {
      ...feeModalApp,
      status: fullyPaid ? "CONFIRMED" : feeModalApp.status,
      sectionName: fullyPaid ? feeSection : feeModalApp.sectionName,
      admissionNo: fullyPaid ? feeModalApp.admissionNo || `GPS-2026-${Math.floor(100 + Math.random() * 900)}` : feeModalApp.admissionNo,
      fees: {
        ...feeModalApp.fees,
        paidAmount: totalPaid,
        receiptNo,
        paidDate: new Date().toISOString().slice(0, 10),
        paymentMethod: feeMethod,
      },
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: fullyPaid ? "Fee Collected & Admission Confirmed" : "Partial Fee Collected",
          by: "Accountant",
          note: `${formatINR(payNow)} via ${feeMethod} · ${receiptNo}`,
        },
        ...feeModalApp.history,
      ],
    };

    updateDemoApplication(feeModalApp.id, {
      status: updatedApp.status,
      sectionName: updatedApp.sectionName,
      admissionNo: updatedApp.admissionNo,
      fees: updatedApp.fees,
      history: updatedApp.history,
    });
    setAllDemoApps(readVisibleApps());
    setFeeModalApp(null);
    setReceiptApp(updatedApp);
    setToast(`Receipt ${receiptNo} generated.`);
  }

  function handleExportCsv() {
    const header = ["Application No", "Applicant Name", "Class", "Guardian", "Mobile", "Date", "Status"];
    const rows = filteredApps.map((a) => [
      a.applicationNo,
      a.applicantName,
      a.className,
      a.guardianName,
      a.mobile,
      a.applicationDate,
      STATUS_META[a.status]?.label || a.status,
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "admission-applications.csv";
    link.click();
    URL.revokeObjectURL(url);
    setToast("Exported filtered applications to CSV.");
  }

  function openNewOrEditForm(mode, app = null) {
    setFormModal({
      mode,
      id: app?.id || null,
      applicantName: app?.applicantName || "",
      className: app?.className || "Class 1",
      dob: app?.dob || "",
      gender: app?.gender || "Male",
      guardianName: app?.guardianName || "",
      motherName: app?.motherName || "",
      mobile: app?.mobile || "",
      email: app?.email || "",
      address: app?.address || "",
    });
  }

  function submitAppForm(e) {
    e.preventDefault();
    if (!formModal) return;
    if (formModal.mode === "edit") {
      updateDemoApplication(formModal.id, {
        applicantName: formModal.applicantName,
        className: formModal.className,
        dob: formModal.dob,
        gender: formModal.gender,
        guardianName: formModal.guardianName,
        motherName: formModal.motherName,
        mobile: formModal.mobile,
        email: formModal.email,
        address: formModal.address,
      });
      setAllDemoApps(readVisibleApps());
      setToast("Application details updated.");
    } else {
      navigate("/register-student?from=workspace");
    }
    setFormModal(null);
  }

  async function openConfirmModal(app) {
    setConfirmApp(app);
    setConfirmError("");
    setConfirmSectionId(app.sectionId || "");
    setConfirmSections([]);
    try {
      const classes = await request("/api/classes");
      const matchedClass = (Array.isArray(classes) ? classes : []).find(
        (c) => (app.classId && c.id === app.classId) || c.name === app.className
      );
      const secs = (matchedClass?.sections || []).filter((s) => !s.isArchived);
      setConfirmSections(secs);
      if (!app.sectionId && secs.length > 0) setConfirmSectionId(secs[0].id);
    } catch (e) {
      setConfirmError(e.message || "Could not load sections.");
    }
  }

  async function submitConfirmAdmission() {
    if (!confirmApp || confirmBusy) return;
    if (!confirmSectionId) {
      setConfirmError("Please select a section before confirming.");
      return;
    }
    setConfirmBusy(true);
    setConfirmError("");
    try {
      const res = await request(`/api/applications/${encodeURIComponent(confirmApp.id)}/confirm`, {
        method: "POST",
        body: JSON.stringify({ sectionId: confirmSectionId }),
      });
      const admNo = res?.student?.admissionNo || "";
      const secName = res?.application?.section?.name || "";
      setConfirmApp(null);
      setToast(`Admission confirmed for ${confirmApp.applicantName}${admNo ? ` (${admNo})` : ""}${secName ? ` · Section ${secName}` : ""}.`);
      const rows = await request("/api/applications");
      if (Array.isArray(rows)) {
        const databaseApps = rows.map(fromDatabaseApplication);
        const databaseIds = new Set(databaseApps.map((a) => a.id));
        const databaseAppNos = new Set(databaseApps.map((a) => String(a.applicationNo || "").trim().toUpperCase()).filter(Boolean));
        const importedIds = new Set(getLocallySubmittedApplications().map((a) => a.databaseBackedId).filter(Boolean));
        const importedLocalIds = new Set(getLocallySubmittedApplications().filter((a) => a.databaseBackedId).map((a) => a.id));
        setAllDemoApps([
          ...databaseApps,
          ...readVisibleApps().filter((a) => {
            const appNo = String(a.applicationNo || "").trim().toUpperCase();
            if (databaseIds.has(a.id) || importedIds.has(a.id) || importedLocalIds.has(a.id)) return false;
            if (appNo && databaseAppNos.has(appNo)) return false;
            return true;
          }),
        ]);
      }
    } catch (e) {
      setConfirmError(e.message || "Could not confirm admission.");
    } finally {
      setConfirmBusy(false);
    }
  }

  function renderQuickAction(app) {
    const hasRejectedDocs = (app.documents || []).some(
      (d) => String(d.status || "").toLowerCase() === "rejected"
    );
    const canVerify =
      app.databaseBacked && (app.status === "REGISTERED" || app.status === "UNDER_REVIEW") && !hasRejectedDocs;

    return (
      <>
        {canVerify && (
          <Button
            size="sm"
            variant="primary"
            icon={<FileCheck2 size={14} />}
            onClick={() => navigate(`/workspace/verify/${encodeURIComponent(app.id)}?mode=verify`)}
          >
            Verify &amp; Approve
          </Button>
        )}
        <Button
          size="sm"
          variant="soft"
          icon={<FileCheck2 size={14} />}
          onClick={() => navigate(`/workspace/verify/${encodeURIComponent(app.id)}?mode=view`)}
        >
          View Documents
        </Button>
        {app.status === "WAITLISTED" && (
          <Button size="sm" variant="soft" icon={<ListChecks size={14} />} onClick={() => openDecisionModal(app, "APPROVED")}>
            Review Waiting List
          </Button>
        )}
        {app.databaseBacked && app.status === "APPROVED" && (
          <Button
            size="sm"
            variant="primary"
            icon={<CheckCircle2 size={14} />}
            onClick={() => openConfirmModal(app)}
          >
            Confirm Admission
          </Button>
        )}
        {app.status === "CONFIRMED" && (
          <Button size="sm" variant="soft" icon={<Printer size={14} />} onClick={() => setReceiptApp(app)}>
            Print Receipt
          </Button>
        )}
      </>
    );
  }

  const tabs = [
    { id: "ALL", label: "All Applications", count: counts.ALL },
    { id: "REGISTERED", label: "Registered", count: counts.REGISTERED },
    { id: "UNDER_REVIEW", label: "Under Review", count: counts.UNDER_REVIEW },
    { id: "APPROVED", label: "Approved", count: counts.APPROVED },
    { id: "WAITLISTED", label: "Waiting List", count: counts.WAITLISTED },
    { id: "CONFIRMED", label: "Confirmed", count: counts.CONFIRMED },
    { id: "REJECTED", label: "Rejected", count: counts.REJECTED },
  ];

  const progressSteps = ["REGISTERED", "UNDER_REVIEW", "APPROVED", "CONFIRMED"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--text-primary)" }}>
            Admission Applications
          </h1>
          {pendingProfileCount > 0 && (
            <StatusBadge tone="amber">
              {pendingProfileCount} student{pendingProfileCount === 1 ? "" : "s"} completing profile
            </StatusBadge>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" size="sm" icon={<Download size={14} />} onClick={handleExportCsv}>
            Export
          </Button>
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => navigate("/register-student?from=workspace")}>
            New Application
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 12,
        }}
      >
        {[
          {
            id: "ALL",
            label: "Total Applications",
            value: counts.ALL,
            bg: "var(--primary-soft)",
            color: "var(--primary)",
            border: "var(--primary)",
            Icon: Users,
          },
          {
            id: "UNDER_REVIEW",
            label: "Under Review",
            value: counts.UNDER_REVIEW,
            bg: "var(--warning-bg)",
            color: "var(--warning)",
            border: "var(--warning)",
            Icon: Clock,
          },
          {
            id: "APPROVED",
            label: "Approved",
            value: counts.APPROVED,
            bg: "var(--indigo-bg)",
            color: "var(--indigo)",
            border: "var(--indigo)",
            Icon: CheckCircle2,
          },
          {
            id: "CONFIRMED",
            label: "Confirmed",
            value: counts.CONFIRMED,
            bg: "var(--success-bg)",
            color: "var(--success)",
            border: "var(--success)",
            Icon: UserCheck,
          },
        ].map(({ id, label, value, bg, color, border, Icon }) => {
          const isSelected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              className="ps-kpi-card clickable"
              onClick={() => {
                setActiveTab(id);
                setStatusFilter("");
              }}
              style={{
                cursor: "pointer",
                padding: "20px 22px",
                minHeight: 96,
                alignItems: "center",
                borderColor: isSelected ? border : "var(--border)",
                boxShadow: isSelected ? `0 0 0 2px ${bg}, var(--shadow-md)` : "var(--shadow-sm)",
                background: isSelected ? "#F8FBFF" : "#ffffff",
              }}
            >
              <div>
                <div style={{ fontSize: 14, color: "var(--text-secondary)", fontWeight: 500 }}>
                  {label}
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 700,
                    marginTop: 4,
                    color: "var(--heading)",
                    lineHeight: 1.15,
                  }}
                >
                  {value}
                </div>
              </div>
              <div className="ps-kpi-icon" style={{ background: bg, color, width: 46, height: 46 }}>
                <Icon size={22} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Card */}
      <div className="ps-card" style={{ padding: 18 }}>
        {/* Status Tabs with Counts */}
        <div
          style={{
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            borderBottom: "1px solid var(--border)",
            paddingBottom: 12,
            marginBottom: 14,
          }}
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  border: active ? "1px solid var(--primary-light)" : "1px solid transparent",
                  background: active ? "var(--primary-soft)" : "transparent",
                  color: active ? "var(--primary-active)" : "var(--text-secondary)",
                  padding: "6px 12px",
                  borderRadius: 8,
                  fontSize: 13.5,
                  fontWeight: active ? 600 : 500,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    background: active ? "var(--primary-light)" : "var(--table-header)",
                    color: active ? "var(--heading)" : "var(--text-primary)",
                    fontSize: 11.5,
                    fontWeight: 600,
                    padding: "1px 7px",
                    borderRadius: 999,
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filters */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
          <div style={{ position: "relative", flex: "1 1 250px", maxWidth: 340 }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ref no, guardian, or mobile..."
              style={{ paddingLeft: 34 }}
            />
          </div>
          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} style={{ width: 155 }}>
            <option value="">All Classes</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 160 }}>
            <option value="">All Statuses</option>
            {Object.entries(STATUS_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </Select>
          <Input
            type="date"
            aria-label="Filter by application date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={{ width: 160 }}
          />
          {hasFilters && (
            <Button size="sm" variant="ghost" icon={<X size={14} />} onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        {/* Application Table */}
        {filteredApps.length === 0 ? (
          <EmptyState
            title="No matching applications"
            description="Adjust your search or filter criteria to view applications."
            action={hasFilters ? <Button size="sm" variant="soft" onClick={clearFilters}>Clear filters</Button> : null}
          />
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ background: "#f9fbfa", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>APPLICATION NO</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>APPLICANT</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>CLASS</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>GUARDIAN</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>MOBILE</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>DATE</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>DOCUMENTS</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>STATUS</th>
                  <th style={{ textAlign: "left", padding: "10px 12px", fontSize: 12, color: "var(--text-muted)" }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredApps.map((app) => {
                  const verifiedCount = app.documents.filter((d) => d.verified).length;
                  const totalDocs = app.documents.length;
                  const pct = totalDocs ? Math.round((verifiedCount / totalDocs) * 100) : 0;
                  const meta = STATUS_META[app.status] || { label: app.status, tone: "neutral" };

                  return (
                    <tr key={app.id} style={{ borderBottom: "1px solid #eff4f1" }}>
                      <td style={{ padding: "12px", fontWeight: 600, whiteSpace: "nowrap" }}>{app.applicationNo}</td>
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
                            color: "var(--text-primary)",
                            fontWeight: 600,
                            fontSize: 14,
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
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                        {app.className}
                        {app.sectionName ? ` · ${app.sectionName}` : ""}
                      </td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{app.guardianName}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>{app.mobile}</td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap", color: "var(--text-secondary)" }}>{app.applicationDate}</td>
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
                        {(app.status === "REGISTERED" || app.status === "UNDER_REVIEW") &&
                        (app.documents || []).some((d) => String(d.status || "").toLowerCase() === "rejected") ? (
                          <StatusBadge tone="red">Awaiting Re-upload</StatusBadge>
                        ) : (
                          <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                        )}
                      </td>
                      <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Button
                            size="sm"
                            variant="secondary"
                            title="View Application"
                            icon={<Eye size={13} />}
                            onClick={() => window.open(`/application-form/${encodeURIComponent(app.id)}`, "_blank")}
                          >
                            View Application
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            title="Edit Profile"
                            icon={<Edit3 size={13} />}
                            onClick={() => window.open(`/workspace/edit-student/${encodeURIComponent(app.id)}`, "_blank")}
                          >
                            Edit Profile
                          </Button>
                          {renderQuickAction(app)}
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Application History"
                            onClick={() => openDrawer(app, "history")}
                            icon={<History size={14} />}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Right-Side Application Details Drawer */}
      <SideDrawer
        open={Boolean(selectedApp)}
        title={selectedApp ? selectedApp.applicantName : ""}
        subtitle={selectedApp ? `${selectedApp.applicationNo} · ${selectedApp.className}${selectedApp.sectionName ? ` (${selectedApp.sectionName})` : ""}` : ""}
        onClose={() => setSelectedAppId(null)}
        footer={
          selectedApp && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <Button size="sm" variant="secondary" icon={<Printer size={14} />} onClick={() => setFormPreviewApp(selectedApp)}>
                Print Application
              </Button>
              <div style={{ display: "flex", gap: 8 }}>{renderQuickAction(selectedApp)}</div>
            </div>
          )
        }
      >
        {selectedApp && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Visual Admission Progress Indicator */}
            <div style={{ background: "var(--bg-workspace)", border: "1px solid var(--border)", borderRadius: 10, padding: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>Admission Progress</span>
                <StatusBadge tone={STATUS_META[selectedApp.status]?.tone}>{STATUS_META[selectedApp.status]?.label}</StatusBadge>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                {progressSteps.map((step, idx) => {
                  const currentIdx = progressSteps.indexOf(selectedApp.status);
                  const done = selectedApp.status !== "REJECTED" && (currentIdx >= idx || selectedApp.status === "CONFIRMED");
                  return (
                    <div key={step} style={{ textAlign: "center" }}>
                      <div style={{ height: 5, borderRadius: 999, background: done ? "var(--primary)" : "var(--border)", marginBottom: 4 }} />
                      <span style={{ fontSize: 11, fontWeight: done ? 600 : 400, color: done ? "var(--heading)" : "var(--text-muted)" }}>
                        {STATUS_META[step]?.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Drawer Tabs */}
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap", borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
              {[
                { id: "overview", label: "Overview" },
                { id: "student", label: "Student Details" },
                { id: "parent", label: "Parent Details" },
                { id: "documents", label: "Documents" },
                { id: "fees", label: "Fees" },
                { id: "history", label: "Application History" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id)}
                  style={{
                    border: 0,
                    background: drawerTab === t.id ? "var(--primary-soft)" : "transparent",
                    color: drawerTab === t.id ? "var(--primary-active)" : "var(--text-secondary)",
                    padding: "5px 10px",
                    borderRadius: 7,
                    fontSize: 13,
                    fontWeight: drawerTab === t.id ? 600 : 500,
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {drawerTab === "overview" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 14 }}>
                <div className="ps-card" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Class Applied</div>
                  <strong>{selectedApp.className}{selectedApp.sectionName ? ` · Sec ${selectedApp.sectionName}` : ""}</strong>
                </div>
                <div className="ps-card" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Documents Verified</div>
                  <strong>{selectedApp.documents.filter((d) => d.verified).length} / {selectedApp.documents.length}</strong>
                </div>
                <div className="ps-card" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Admission Fee</div>
                  <strong>{formatINR(selectedApp.fees.admissionFee)}</strong>
                </div>
                <div className="ps-card" style={{ padding: 12 }}>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>Fee Balance</div>
                  <strong>{formatINR(Math.max(0, selectedApp.fees.admissionFee - selectedApp.fees.paidAmount))}</strong>
                </div>
              </div>
            )}

            {drawerTab === "student" && (
              <div className="ps-card" style={{ padding: 14, display: "grid", gap: 10, fontSize: 14 }}>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Full Name</span><strong>{selectedApp.applicantName}</strong></div>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Date of Birth</span><strong>{selectedApp.dob}</strong></div>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Gender</span><strong>{selectedApp.gender}</strong></div>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Previous School</span><strong>{selectedApp.previousSchool}</strong></div>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Residential Address</span><strong>{selectedApp.address}</strong></div>
              </div>
            )}

            {drawerTab === "parent" && (
              <div className="ps-card" style={{ padding: 14, display: "grid", gap: 10, fontSize: 14 }}>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Primary Guardian ({selectedApp.relationship})</span><strong>{selectedApp.guardianName}</strong></div>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Mother Name</span><strong>{selectedApp.motherName}</strong></div>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Mobile Number</span><strong>{selectedApp.mobile}</strong></div>
                <div><span style={{ color: "var(--text-muted)", fontSize: 12, display: "block" }}>Email Address</span><strong>{selectedApp.email}</strong></div>
              </div>
            )}

            {drawerTab === "documents" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {selectedApp.documents.map((doc) => (
                  <div key={doc.id} className="ps-card" style={{ padding: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <div>
                      <Checkbox
                        id={`chk-${doc.id}`}
                        checked={doc.verified}
                        onChange={() => toggleDocumentVerified(selectedApp.id, doc.id)}
                        label={doc.name}
                      />
                      <div style={{ fontSize: 12, color: "var(--text-muted)", marginLeft: 24 }}>{doc.fileName}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <StatusBadge tone={doc.verified ? "success" : "amber"}>{doc.status}</StatusBadge>
                      <Button size="sm" variant="soft" onClick={() => setDocPreview({ app: selectedApp, doc })}>
                        Preview
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {drawerTab === "fees" && (
              <div className="ps-card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 12, fontSize: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Registration Form Fee</span>
                  <strong>{formatINR(selectedApp.fees.formFee)} (Paid)</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Admission Fee</span>
                  <strong>{formatINR(selectedApp.fees.admissionFee)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Amount Paid</span>
                  <strong style={{ color: "var(--success)" }}>{formatINR(selectedApp.fees.paidAmount)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 10 }}>
                  <strong>Balance Due</strong>
                  <strong>{formatINR(Math.max(0, selectedApp.fees.admissionFee - selectedApp.fees.paidAmount))}</strong>
                </div>
                {selectedApp.fees.receiptNo && (
                  <Button variant="soft" icon={<Printer size={14} />} onClick={() => setReceiptApp(selectedApp)}>
                    View / Print Receipt ({selectedApp.fees.receiptNo})
                  </Button>
                )}
              </div>
            )}

            {drawerTab === "history" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {selectedApp.history.map((item, idx) => (
                  <div key={idx} className="ps-card" style={{ padding: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)" }}>
                      <span>{item.by}</span>
                      <span>{item.date}</span>
                    </div>
                    <strong style={{ fontSize: 14, display: "block", marginTop: 2 }}>{item.action}</strong>
                    {item.note && <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>{item.note}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </SideDrawer>

      {/* Document Preview Modal */}
      {docPreview && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{docPreview.doc.name}</h2>
              <Button size="sm" variant="ghost" onClick={() => setDocPreview(null)}><X size={16} /></Button>
            </div>
            <div style={{ border: "1px dashed var(--border-strong)", borderRadius: 10, padding: 24, textAlign: "center", background: "var(--bg-workspace)", marginBottom: 16 }}>
              <FileText size={38} style={{ color: "var(--primary)", marginBottom: 8 }} />
              <div style={{ fontWeight: 600 }}>{docPreview.doc.fileName}</div>
              <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>
                Applicant: {docPreview.app.applicantName} ({docPreview.app.applicationNo})
              </div>
              <div style={{ marginTop: 10 }}>
                <StatusBadge tone={docPreview.doc.verified ? "success" : "amber"}>{docPreview.doc.status}</StatusBadge>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <Button variant="secondary" onClick={() => setDocPreview(null)}>Close</Button>
              <Button
                variant="primary"
                icon={<Check size={14} />}
                onClick={() => {
                  if (!docPreview.doc.verified) toggleDocumentVerified(docPreview.app.id, docPreview.doc.id);
                  setDocPreview(null);
                }}
              >
                {docPreview.doc.verified ? "Verified" : "Mark as Verified"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Approval / Rejection Modal */}
      {decisionModalApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Application Decision</h2>
              <Button size="sm" variant="ghost" onClick={() => setDecisionModalApp(null)}><X size={16} /></Button>
            </div>
            <p style={{ fontSize: 14, color: "var(--text-secondary)", marginBottom: 14 }}>
              {decisionModalApp.applicantName} ({decisionModalApp.applicationNo}) · {decisionModalApp.className}
            </p>
            <form onSubmit={submitDecision} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <FormField label="Decision">
                <Select value={decisionType} onChange={(e) => setDecisionType(e.target.value)}>
                  <option value="APPROVED">Approve Application</option>
                  <option value="WAITLISTED">Move to Waiting List</option>
                  <option value="REJECTED">Reject Application</option>
                </Select>
              </FormField>
              <FormField label="Remarks" required>
                <textarea
                  className="ps-textarea"
                  rows={3}
                  value={decisionRemarks}
                  onChange={(e) => setDecisionRemarks(e.target.value)}
                  placeholder="Enter decision remarks"
                  required
                />
              </FormField>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <Button variant="secondary" onClick={() => setDecisionModalApp(null)}>Cancel</Button>
                <Button type="submit" variant={decisionType === "REJECTED" ? "danger" : "primary"}>
                  Save Decision
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fee Collection Modal */}
      {feeModalApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Collect Admission Fee</h2>
              <Button size="sm" variant="ghost" onClick={() => setFeeModalApp(null)}><X size={16} /></Button>
            </div>
            <div className="ps-card" style={{ padding: 12, marginBottom: 14, background: "var(--bg-workspace)" }}>
              <div style={{ fontWeight: 600 }}>{feeModalApp.applicantName} · {feeModalApp.className}</div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, marginTop: 6 }}>
                <span>Total Admission Fee:</span>
                <strong>{formatINR(feeModalApp.fees.admissionFee)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, marginTop: 4 }}>
                <span>Balance Due:</span>
                <strong style={{ color: "var(--primary)" }}>{formatINR(Math.max(0, feeModalApp.fees.admissionFee - feeModalApp.fees.paidAmount))}</strong>
              </div>
            </div>
            <form onSubmit={submitFeeCollection} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <FormField label="Amount to Collect (₹)" required>
                  <Input
                    type="number"
                    min={1}
                    max={Math.max(1, feeModalApp.fees.admissionFee - feeModalApp.fees.paidAmount)}
                    value={feeCollectAmount}
                    onChange={(e) => setFeeCollectAmount(e.target.value)}
                    required
                  />
                </FormField>
                <FormField label="Payment Method">
                  <Select value={feeMethod} onChange={(e) => setFeeMethod(e.target.value)}>
                    <option value="UPI">UPI</option>
                    <option value="Card">Debit / Credit Card</option>
                    <option value="NetBanking">Net Banking</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Cash">Cash</option>
                  </Select>
                </FormField>
              </div>
              <FormField label="Assign Section">
                <Select value={feeSection} onChange={(e) => setFeeSection(e.target.value)}>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </Select>
              </FormField>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                <Button variant="secondary" onClick={() => setFeeModalApp(null)}>Cancel</Button>
                <Button type="submit" variant="primary" icon={<CheckCircle2 size={15} />}>
                  Record Fee &amp; Confirm
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Admission Receipt Modal */}
      {receiptApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Admission Fee Receipt</h2>
              <Button size="sm" variant="ghost" onClick={() => setReceiptApp(null)}><X size={16} /></Button>
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 16, fontSize: 14, display: "grid", gap: 8 }}>
              <div style={{ textAlign: "center", borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
                <strong style={{ fontSize: 16 }}>{MOCK_SCHOOL.name}</strong>
                <div style={{ fontSize: 12.5, color: "var(--text-muted)" }}>{MOCK_SCHOOL.city}</div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Receipt No:</span><strong>{receiptApp.fees.receiptNo}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Student:</span><strong>{receiptApp.applicantName}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Class &amp; Section:</span><strong>{receiptApp.className} {receiptApp.sectionName ? `· ${receiptApp.sectionName}` : ""}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Payment Method:</span><strong>{receiptApp.fees.paymentMethod || "UPI"}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 8 }}>
                <strong>Amount Paid:</strong>
                <strong style={{ color: "var(--success)", fontSize: 16 }}>{formatINR(receiptApp.fees.paidAmount)}</strong>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setReceiptApp(null)}>Close</Button>
              <Button variant="primary" icon={<Printer size={14} />} onClick={() => window.print()}>Print Receipt</Button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Application Form Preview Modal */}
      {formPreviewApp && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal" style={{ width: "min(100%, 580px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Application Form Preview</h2>
              <Button size="sm" variant="ghost" onClick={() => setFormPreviewApp(null)}><X size={16} /></Button>
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 16, fontSize: 14, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
                <div><strong>{MOCK_SCHOOL.name}</strong><div style={{ fontSize: 12, color: "var(--text-muted)" }}>{formPreviewApp.applicationNo}</div></div>
                <StatusBadge tone={STATUS_META[formPreviewApp.status]?.tone}>{STATUS_META[formPreviewApp.status]?.label}</StatusBadge>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div><small style={{ color: "var(--text-muted)", display: "block" }}>Applicant Name</small><strong>{formPreviewApp.applicantName}</strong></div>
                <div><small style={{ color: "var(--text-muted)", display: "block" }}>Class</small><strong>{formPreviewApp.className}</strong></div>
                <div><small style={{ color: "var(--text-muted)", display: "block" }}>Date of Birth</small><strong>{formPreviewApp.dob}</strong></div>
                <div><small style={{ color: "var(--text-muted)", display: "block" }}>Gender</small><strong>{formPreviewApp.gender}</strong></div>
                <div><small style={{ color: "var(--text-muted)", display: "block" }}>Father / Guardian</small><strong>{formPreviewApp.guardianName}</strong></div>
                <div><small style={{ color: "var(--text-muted)", display: "block" }}>Mobile</small><strong>{formPreviewApp.mobile}</strong></div>
              </div>
              <div><small style={{ color: "var(--text-muted)", display: "block" }}>Address</small><strong>{formPreviewApp.address}</strong></div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setFormPreviewApp(null)}>Close</Button>
              <Button variant="primary" icon={<Printer size={14} />} onClick={() => window.print()}>Print</Button>
            </div>
          </div>
        </div>
      )}

      {/* New / Edit Application Modal */}
      {formModal && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal" style={{ width: "min(100%, 560px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                {formModal.mode === "edit" ? "Edit Application" : "New Application"}
              </h2>
              <Button size="sm" variant="ghost" onClick={() => setFormModal(null)}><X size={16} /></Button>
            </div>
            <form onSubmit={submitAppForm} style={{ display: "grid", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <FormField label="Applicant Name" required>
                  <Input value={formModal.applicantName} onChange={(e) => setFormModal({ ...formModal, applicantName: e.target.value })} required />
                </FormField>
                <FormField label="Class" required>
                  <Select value={formModal.className} onChange={(e) => setFormModal({ ...formModal, className: e.target.value })}>
                    {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </FormField>
                <FormField label="Date of Birth">
                  <Input type="date" value={formModal.dob} onChange={(e) => setFormModal({ ...formModal, dob: e.target.value })} />
                </FormField>
                <FormField label="Gender">
                  <Select value={formModal.gender} onChange={(e) => setFormModal({ ...formModal, gender: e.target.value })}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </Select>
                </FormField>
                <FormField label="Guardian Name" required>
                  <Input value={formModal.guardianName} onChange={(e) => setFormModal({ ...formModal, guardianName: e.target.value })} required />
                </FormField>
                <FormField label="Mobile Number" required>
                  <Input maxLength={10} value={formModal.mobile} onChange={(e) => setFormModal({ ...formModal, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} required />
                </FormField>
              </div>
              <FormField label="Address">
                <Input value={formModal.address} onChange={(e) => setFormModal({ ...formModal, address: e.target.value })} />
              </FormField>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                <Button variant="secondary" onClick={() => setFormModal(null)}>Cancel</Button>
                <Button type="submit" variant="primary">{formModal.mode === "edit" ? "Save Changes" : "Register Application"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {confirmApp && (
        <div
          onClick={() => !confirmBusy && setConfirmApp(null)}
          style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#fff", borderRadius: 14, padding: 20, width: "100%", maxWidth: 440, boxShadow: "0 20px 50px rgba(15,23,42,0.22)" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#17365D" }}>Confirm Admission</h3>
              <button type="button" onClick={() => !confirmBusy && setConfirmApp(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}><X size={18} /></button>
            </div>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "#475569" }}>
              Assign a section to confirm <strong>{confirmApp.applicantName}</strong> ({confirmApp.applicationNo} · {confirmApp.className}). This creates the enrolled Student record and issues an Admission Number.
            </p>
            <FormField label="Section" required>
              <Select value={confirmSectionId} onChange={(e) => setConfirmSectionId(e.target.value)} disabled={confirmBusy || confirmSections.length === 0}>
                {confirmSections.length === 0 ? (
                  <option value="">No active sections found</option>
                ) : (
                  confirmSections.map((s) => (
                    <option key={s.id} value={s.id}>
                      Section {s.name} (Capacity: {s.seatLimit})
                    </option>
                  ))
                )}
              </Select>
            </FormField>
            {confirmError && (
              <div style={{ marginTop: 10, padding: "8px 12px", borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", fontSize: 12.5 }}>
                {confirmError}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" disabled={confirmBusy} onClick={() => setConfirmApp(null)}>Cancel</Button>
              <Button variant="primary" disabled={confirmBusy || !confirmSectionId} onClick={submitConfirmAdmission}>
                {confirmBusy ? "Confirming..." : "Confirm Admission"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
