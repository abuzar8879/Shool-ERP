import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Bus,
  Calendar,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  CreditCard,
  Edit3,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  History,
  IdCard,
  IndianRupee,
  KeyRound,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquare,
  Navigation,
  NotebookPen,
  PanelLeft,
  Printer,
  Receipt,
  Search,
  Send,
  TicketCheck,
  TicketPlus,
  Upload,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo.jsx";
import ParentAssignmentsSection from "../components/portal/ParentAssignmentsSection.jsx";
import ParentQuizzesSection from "../components/portal/ParentQuizzesSection.jsx";
import StudentStudyMaterialsSection from "../components/portal/StudentStudyMaterialsSection.jsx";
import StudentMyProgressSection from "../components/portal/StudentMyProgressSection.jsx";
import ParentNotificationsSection from "../components/portal/communication/ParentNotificationsSection.jsx";
import ParentCircularsSection from "../components/portal/communication/ParentCircularsSection.jsx";
import ParentNoticeBoardSection from "../components/portal/communication/ParentNoticeBoardSection.jsx";
import ParentTeacherMessagesSection from "../components/portal/communication/ParentTeacherMessagesSection.jsx";
import ParentRequestCertificateSection from "../components/portal/certificates/ParentRequestCertificateSection.jsx";
import ParentMyCertificatesSection from "../components/portal/certificates/ParentMyCertificatesSection.jsx";
import ParentRaiseTicketSection from "../components/portal/helpdesk/ParentRaiseTicketSection.jsx";
import ParentMyTicketsSection from "../components/portal/helpdesk/ParentMyTicketsSection.jsx";
import ParentBookSearchSection from "../components/portal/library/ParentBookSearchSection.jsx";
import ParentMyBooksSection from "../components/portal/library/ParentMyBooksSection.jsx";
import ParentFineDetailsSection from "../components/portal/library/ParentFineDetailsSection.jsx";
import ParentStudentProfileSection from "../components/portal/mychild/ParentStudentProfileSection.jsx";
import ParentAcademicHistorySection from "../components/portal/mychild/ParentAcademicHistorySection.jsx";
import ParentIdCardSection from "../components/portal/mychild/ParentIdCardSection.jsx";
import ParentAttendanceSection from "../components/portal/attendance/ParentAttendanceSection.jsx";
import ParentLeaveHistorySection from "../components/portal/attendance/ParentLeaveHistorySection.jsx";
import ParentClassTimetableSection from "../components/portal/academics/ParentClassTimetableSection.jsx";
import ParentAcademicCalendarSection from "../components/portal/academics/ParentAcademicCalendarSection.jsx";
import ParentSyllabusProgressSection from "../components/portal/academics/ParentSyllabusProgressSection.jsx";
import ParentHomeworkSection from "../components/portal/academics/ParentHomeworkSection.jsx";
import ParentExamScheduleSection from "../components/portal/exams/ParentExamScheduleSection.jsx";
import ParentHallTicketSection from "../components/portal/exams/ParentHallTicketSection.jsx";
import ParentResultsReportCardsSection from "../components/portal/exams/ParentResultsReportCardsSection.jsx";
import ParentPerformanceAnalysisSection from "../components/portal/exams/ParentPerformanceAnalysisSection.jsx";
import ParentFeeDetailsSection from "../components/portal/fees/ParentFeeDetailsSection.jsx";
import ParentPayFeesSection from "../components/portal/fees/ParentPayFeesSection.jsx";
import ParentPaymentHistorySection from "../components/portal/fees/ParentPaymentHistorySection.jsx";
import ParentAccountProfileSection from "../components/portal/account/ParentAccountProfileSection.jsx";
import ParentChangePasswordSection from "../components/portal/account/ParentChangePasswordSection.jsx";
import StudentQuickOverviewPanel from "../components/portal/StudentQuickOverviewPanel.jsx";
import ParentTransportDetailsSection from "../components/portal/transport/ParentTransportDetailsSection.jsx";
import ParentLiveBusTrackingSection from "../components/portal/transport/ParentLiveBusTrackingSection.jsx";
import ParentTransportNotificationsSection from "../components/portal/transport/ParentTransportNotificationsSection.jsx";
import { NotificationBell, resolveRelatedTarget } from "../components/communication/NotificationBell.jsx";
import { getStudentLinkStatus } from "../data/learningContentStore.js";
import {
  Button,
  FormField,
  Input,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import { ApplicationFormDocument } from "../components/ApplicationFormDocument.jsx";
import { StudentEditProfileForm } from "../components/StudentEditProfileForm.jsx";
import { ParentLeaveSection } from "../components/ParentLeaveSection.jsx";
import { MOCK_SCHOOL } from "../data/mockDemoData.js";
import {
  DEMO_PARENT_ACCOUNT,
  computeProfileCompletion,
  getDemoApplicationsForParent,
  getDemoApplicationsForStudentSession,
  refreshDemoStoreFromServer,
  subscribeDemoStoreChange,
  updateDemoApplication,
} from "../data/demoApplicationStore.js";
import { getAdmissionSettings } from "../data/admissionSettingsStore.js";

const STATUS_META = {
  REGISTERED: { label: "Registered", tone: "blue" },
  UNDER_REVIEW: { label: "Under Review", tone: "amber" },
  APPROVED: { label: "Approved", tone: "indigo" },
  RETURNED: { label: "Returned for Correction", tone: "amber" },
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

function getSettingsForApp(app) {
  return (
    app?.settingsSnapshot ||
    getAdmissionSettings({
      schoolId: MOCK_SCHOOL.id,
      branchId: app?.branchId || "main-campus",
      academicYearId: app?.academicYearId || "ay-2026-27",
      className: app?.className || "Class 1",
    })
  );
}

function getDocumentRequirementsForApp(app) {
  const savedRules = getSettingsForApp(app)?.documents || [];
  return savedRules.map((rule) => {
    const existing = (app?.documents || []).find(
      (d) =>
        d.id === rule.id ||
        String(d.name || "").toLowerCase() === String(rule.name || "").toLowerCase()
    );
    const status = existing?.status || "Not uploaded";
    return {
      id: rule.id,
      name: rule.name,
      required: Boolean(rule.required),
      formats: rule.formats || ["PDF", "JPG", "PNG"],
      fileName: existing?.fileName || "",
      dataUrl: existing?.dataUrl || "",
      status,
      verified: Boolean(existing?.verified) || status === "Verified",
      rejectionReason: existing?.rejectionReason || existing?.remarks || "",
    };
  });
}

function getReceiptsForApp(app) {
  const receipts = [];
  if (app?.fees?.formFee > 0 && app?.fees?.formFeePaid) {
    receipts.push({
      id: `${app.id}-form`,
      appId: app.id,
      applicationNo: app.applicationNo,
      applicantName: app.applicantName,
      className: app.className,
      receiptNo: app.fees.formReceiptNo || `FORM-${app.applicationNo}`,
      paymentDate: app.applicationDate || "2026-12-10",
      feeType: "Registration Form Fee",
      amount: Number(app.fees.formFee),
      paymentMethod: app.fees.paymentMethod || "UPI",
      transactionId: app.fees.transactionId || "TXN-DEMO-FORM",
      nonRefundable: true,
    });
  }
  if (app?.fees?.paidAmount > 0) {
    receipts.push({
      id: `${app.id}-adm`,
      appId: app.id,
      applicationNo: app.applicationNo,
      applicantName: app.applicantName,
      className: app.className,
      receiptNo: app.fees.receiptNo || `ADM-${app.applicationNo}`,
      paymentDate: app.fees.paidDate || app.applicationDate || "2026-12-18",
      feeType: "Admission Fee",
      amount: Number(app.fees.paidAmount),
      paymentMethod: app.fees.paymentMethod || "UPI",
      transactionId: app.fees.transactionId || "TXN-DEMO-ADM",
      nonRefundable: false,
    });
  }
  return receipts;
}

function computeProgressSteps(app) {
  const completion = computeProfileCompletion(app);
  const steps = [
    { key: "reg", label: "Registration", done: true },
    { key: "docs", label: "Documents", done: Boolean(completion.documentsCompleted) || String(app?.status || "").toUpperCase() === "CONFIRMED" },
  ];

  let assignedCurrent = false;
  return steps.map((step) => {
    if (step.done) return { ...step, state: "done" };
    if (!assignedCurrent) {
      assignedCurrent = true;
      return { ...step, state: "current" };
    }
    return { ...step, state: "pending" };
  });
}

const SIDEBAR_COLLAPSE_KEY = "ps_parent_sidebar_collapsed_v1";

export default function ParentPortalPage({ presenter, demoStudentSession = null, logout }) {
  const navigate = useNavigate();
  const isStudentMode = Boolean(demoStudentSession?.applicationId);
  const loadApps = () =>
    isStudentMode
      ? getDemoApplicationsForStudentSession(demoStudentSession)
      : getDemoApplicationsForParent(DEMO_PARENT_ACCOUNT.id);

  const [applications, setApplications] = useState(loadApps);
  const [syncing, setSyncing] = useState(() => isStudentMode && loadApps().length === 0);
  const [activeTab, setActiveTab] = useState("applications");
  const [openPortalGroups, setOpenPortalGroups] = useState({
    "my-child": true,
    admissions: true,
    "attendance-leave": true,
    academics: true,
    "fee-management": true,
    certificates: true,
    "my-learning": true,
    "examination-results": true,
    communication: true,
    helpdesk: true,
    library: true,
    "my-transport": true,
    account: true,
  });
  const [pendingOpenMaterialId, setPendingOpenMaterialId] = useState("");
  const [selectedAppId, setSelectedAppId] = useState(() => applications[0]?.id || "");
  const [receiptModal, setReceiptModal] = useState(null);
  const [docPreviewModal, setDocPreviewModal] = useState(null);
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  useEffect(() => {
    let alive = true;
    setApplications(loadApps());
    refreshDemoStoreFromServer().finally(() => {
      if (alive) {
        setApplications(loadApps());
        setSyncing(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [demoStudentSession?.applicationId]);

  useEffect(() => {
    const onFocus = () => {
      refreshDemoStoreFromServer();
    };
    window.addEventListener("focus", onFocus);
    const unsub = subscribeDemoStoreChange(() => setApplications(loadApps()));
    return () => {
      window.removeEventListener("focus", onFocus);
      unsub();
    };
  }, [demoStudentSession?.applicationId]);

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(collapsed));
    } catch {
      // ignore storage errors
    }
  }, [collapsed]);

  const [correctionDraft, setCorrectionDraft] = useState(null);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || applications[0] || null,
    [applications, selectedAppId]
  );

  const allReceipts = useMemo(
    () => applications.flatMap((app) => getReceiptsForApp(app)),
    [applications]
  );

  const actionItems = useMemo(() => {
    const items = [];
    applications.forEach((app) => {
      if (app.status === "RETURNED") {
        items.push({
          id: `corr-${app.id}`,
          kind: "correction",
          appId: app.id,
          applicantName: app.applicantName,
          pendingAction: "Application Correction Required",
          reason: app.correctionRemarks || "Please review and resubmit the returned application details.",
          cta: "Correct Application",
        });
      }
      getDocumentRequirementsForApp(app)
        .filter((doc) => String(doc.status).toLowerCase() === "rejected")
        .forEach((doc) => {
          items.push({
            id: `doc-${app.id}-${doc.id}`,
            kind: "document",
            appId: app.id,
            applicantName: app.applicantName,
            pendingAction: `Replace ${doc.name}`,
            reason: doc.rejectionReason || "Please upload a clearer copy.",
            cta: "Replace Document",
          });
        });
    });
    return items;
  }, [applications]);

  const showToast = (message, tone = "success") => {
    setToastTone(tone);
    setToast(message);
  };

  function refreshApplications() {
    setApplications(loadApps());
  }

  function handleSaveProfile(app, patch) {
    const mergedDocs = patch.documents || app.documents || [];
    const tentativeApp = { ...app, ...patch, documents: mergedDocs };
    const comp = computeProfileCompletion(tentativeApp);
    const shouldSubmit = comp.percent === 100 || Boolean(app.submittedForVerification);

    updateDemoApplication(app.id, {
      ...patch,
      profileCompleted: true,
      documentsCompleted: comp.documentsCompleted,
      submittedForVerification: shouldSubmit,
    });
    refreshApplications();
    setActiveTab("documents");
    showToast(
      comp.documentsCompleted
        ? "Profile saved! Profile completion is 100% — submitted for admin verification."
        : "Profile details saved! Please upload the required documents."
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const selectedCompletion = useMemo(
    () => computeProfileCompletion(selectedApp),
    [selectedApp]
  );

  function isTabLocked(tabId) {
    if (!selectedApp) return false;
    if (tabId === "documents") return !selectedCompletion.profileCompleted;
    if (tabId === "form") return !(selectedCompletion.profileCompleted && selectedCompletion.documentsCompleted);
    return false;
  }

  function handleNavSelect(tabId) {
    if (isTabLocked(tabId)) {
      if (tabId === "documents") {
        showToast("Please complete and save Edit Profile first to unlock Documents.", "error");
      } else if (tabId === "form") {
        showToast("Complete both Edit Profile and Documents (100%) to view the Application Form.", "error");
      }
      setMobileOpen(false);
      return;
    }
    setActiveTab(tabId);
    setMobileOpen(false);
  }

  function openCorrection(app) {
    setSelectedAppId(app.id);
    setCorrectionDraft({
      appId: app.id,
      applicantName: app.applicantName || "",
      mobile: app.mobile || "",
      email: app.email || "",
      address: app.address || "",
      medicalInfo: app.medicalInfo || "",
    });
    setActiveTab("form");
  }

  function handleResubmitCorrection(e) {
    e.preventDefault();
    if (!correctionDraft || !selectedApp) return;
    if (!correctionDraft.applicantName.trim() || !/^\d{10}$/.test(correctionDraft.mobile.trim())) {
      showToast("Please provide a valid student name and 10-digit mobile number.", "error");
      return;
    }

    const updated = updateDemoApplication(selectedApp.id, {
      applicantName: correctionDraft.applicantName.trim(),
      mobile: correctionDraft.mobile.trim(),
      email: correctionDraft.email.trim(),
      address: correctionDraft.address.trim(),
      medicalInfo: correctionDraft.medicalInfo.trim(),
      status: "UNDER_REVIEW",
      correctionRemarks: "",
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: "Application Resubmitted",
          by: `Parent (${DEMO_PARENT_ACCOUNT.name})`,
          note: "Corrections completed and resubmitted for review.",
        },
        ...(selectedApp.history || []),
      ],
    });
    if (updated) {
      refreshApplications();
      setCorrectionDraft(null);
      showToast(`Corrections submitted for ${updated.applicantName}. Status updated to Under Review.`);
    }
  }

  function handleUploadDocument(app, docRule, file) {
    if (!file) return;
    const ext = String(file.name || "").split(".").pop()?.toUpperCase() || "";
    if (docRule.formats.length > 0 && !docRule.formats.includes(ext)) {
      showToast(`Allowed formats for ${docRule.name}: ${docRule.formats.join(", ")}`, "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const existingDocs = app.documents || [];
      const idx = existingDocs.findIndex(
        (d) =>
          d.id === docRule.id ||
          String(d.name || "").toLowerCase() === String(docRule.name || "").toLowerCase()
      );
      const nextDoc = {
        id: docRule.id,
        name: docRule.name,
        required: docRule.required,
        formats: docRule.formats,
        fileName: file.name,
        dataUrl: String(reader.result || ""),
        status: "Under review",
        verified: false,
        rejectionReason: "",
      };
      const nextDocs =
        idx >= 0
          ? existingDocs.map((d, i) => (i === idx ? nextDoc : d))
          : [...existingDocs, nextDoc];

      const tentativeApp = { ...app, documents: nextDocs };
      const comp = computeProfileCompletion(tentativeApp);
      const nowReadyForAdmin = comp.percent === 100;
      const previouslySubmitted = Boolean(app.submittedForVerification);

      const historyEntry = nowReadyForAdmin && !previouslySubmitted
        ? [
            {
              date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
              action: "Profile & Documents 100% Complete",
              by: app.applicantName || "Student",
              note: "Submitted for school document verification.",
            },
            ...(app.history || []),
          ]
        : docRule.status && String(docRule.status).toLowerCase() === "rejected"
        ? [
            {
              date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
              action: `Re-uploaded ${docRule.name}`,
              by: app.applicantName || "Student",
              note: "Replaced rejected document for re-verification.",
            },
            ...(app.history || []),
          ]
        : app.history;

      const photoPatch = {};
      if (/student photo/i.test(docRule.name)) {
        photoPatch.studentPhotoUrl = String(reader.result || "");
        photoPatch.studentPhotoName = file.name;
      } else if (/father photo/i.test(docRule.name)) {
        photoPatch.parents = {
          ...(app.parents || {}),
          father: { ...(app.parents?.father || {}), photoUrl: String(reader.result || ""), photoName: file.name },
        };
      } else if (/mother photo/i.test(docRule.name)) {
        photoPatch.parents = {
          ...(app.parents || {}),
          mother: { ...(app.parents?.mother || {}), photoUrl: String(reader.result || ""), photoName: file.name },
        };
      }

      updateDemoApplication(app.id, {
        ...photoPatch,
        documents: nextDocs,
        documentsCompleted: comp.documentsCompleted,
        submittedForVerification: previouslySubmitted || nowReadyForAdmin,
        ...(historyEntry ? { history: historyEntry } : {}),
      });
      refreshApplications();
      if (nowReadyForAdmin && !previouslySubmitted) {
        showToast("All required documents uploaded! Profile completion is now 100% and sent to the school for verification.");
      } else {
        showToast(`${docRule.name} uploaded for ${app.applicantName}. Status: Under review.`);
      }
    };
    reader.readAsDataURL(file);
  }

  const username = presenter?.username || DEMO_PARENT_ACCOUNT.username;
  const parentName = isStudentMode
    ? selectedApp?.applicantName || demoStudentSession?.fullName || "Student"
    : DEMO_PARENT_ACCOUNT.name;
  const activeAcademicYear = selectedApp?.academicYear || "2026-2027";

  const sidebarNavGroups = [
    {
      id: "main",
      label: "MAIN",
      items: [{ id: "applications", label: isStudentMode ? "Dashboard" : "My Applications", Icon: LayoutDashboard }],
    },
    {
      id: "my-child",
      label: "MY CHILD",
      collapsible: true,
      items: [
        { id: "child-profile", label: "Student Profile", Icon: UserRound },
        { id: "child-academic-history", label: "Academic History", Icon: History },
        { id: "child-id-card", label: "ID Card", Icon: IdCard },
      ],
    },
    {
      id: "admissions",
      label: "ADMISSIONS",
      collapsible: true,
      items: [
        { id: "edit-profile", label: "Edit Profile", Icon: Edit3 },
        { id: "documents", label: "Documents", Icon: FileCheck2 },
        { id: "form", label: "Application Form", Icon: FileText },
      ],
    },
    {
      id: "fee-management",
      label: "FEES & PAYMENTS",
      collapsible: true,
      items: [
        { id: "fees-details", label: "Fee Details", Icon: IndianRupee },
        { id: "fees-history", label: "Payment History & Receipts", Icon: History },
        { id: "receipts", label: "Registration Fees Receipt", Icon: Receipt },
      ],
    },
    {
      id: "attendance-leave",
      label: "ATTENDANCE & LEAVE",
      collapsible: true,
      items: [
        { id: "child-attendance", label: "Attendance", Icon: CalendarCheck },
        { id: "leave", label: "Apply Leave", Icon: Calendar },
        { id: "child-leave-history", label: "Leave History", Icon: History },
      ],
    },
    {
      id: "certificates",
      label: "CERTIFICATES",
      collapsible: true,
      items: [
        { id: "cert-request", label: "Request Certificate", Icon: FilePlus2 },
        { id: "cert-my", label: "My Certificates", Icon: Award },
      ],
    },
    {
      id: "academics",
      label: "ACADEMICS",
      collapsible: true,
      items: [
        { id: "acad-timetable", label: "Class Timetable", Icon: Clock3 },
        { id: "acad-calendar", label: "Academic Calendar", Icon: CalendarDays },
        { id: "acad-syllabus", label: "Syllabus & Progress", Icon: Layers },
        { id: "acad-homework", label: "Homework", Icon: NotebookPen },
        { id: "assignments", label: "Assignments", Icon: BookOpen },
        { id: "quizzes", label: "Quizzes", Icon: CheckCircle2 },
      ],
    },
    {
      id: "my-learning",
      label: "MY LEARNING",
      collapsible: true,
      items: [
        { id: "study-materials", label: "Study Materials", Icon: FileText },
        { id: "my-progress", label: "Learning Progress", Icon: CheckCircle2 },
      ],
    },
    {
      id: "examination-results",
      label: "EXAMINATION & RESULTS",
      collapsible: true,
      items: [
        { id: "exam-schedule", label: "Exam Schedule", Icon: CalendarDays },
        { id: "exam-hall-ticket", label: "Hall Ticket", Icon: IdCard },
        { id: "exam-results", label: "Results & Report Cards", Icon: ClipboardCheck },
        { id: "exam-analysis", label: "Performance Analysis", Icon: BarChart3 },
      ],
    },
    {
      id: "communication",
      label: "COMMUNICATION",
      collapsible: true,
      items: [
        { id: "comm-notifications", label: "Notifications", Icon: CheckCircle2 },
        { id: "comm-circulars", label: "Circulars", Icon: FileText },
        { id: "comm-notice-board", label: "Notice Board", Icon: BookOpen },
        { id: "comm-teacher-messages", label: "Teacher Messages", Icon: MessageSquare },
      ],
    },
    {
      id: "helpdesk",
      label: "HELPDESK & GRIEVANCE",
      collapsible: true,
      items: [
        { id: "helpdesk-raise-ticket", label: "Raise Ticket", Icon: TicketPlus },
        { id: "helpdesk-my-tickets", label: "My Tickets", Icon: TicketCheck },
      ],
    },
    {
      id: "my-transport",
      label: "MY TRANSPORT",
      collapsible: true,
      items: [
        { id: "transport-details", label: "Transport Details", Icon: Bus },
        { id: "transport-live-tracking", label: "Live Bus Tracking", Icon: Navigation },
        { id: "transport-notifications", label: "Transport Notifications", Icon: CheckCircle2 },
      ],
    },
    {
      id: "account",
      label: "ACCOUNT",
      collapsible: true,
      items: [
        { id: "account-profile", label: "My Profile", Icon: UserRound },
        { id: "account-change-password", label: "Change Password", Icon: KeyRound },
      ],
    },
  ];

  // Auto-expand the parent group when an item inside it becomes active
  useEffect(() => {
    const parentGroup = sidebarNavGroups.find(
      (g) => g.collapsible && g.items.some((item) => item.id === activeTab)
    );
    if (parentGroup) {
      setOpenPortalGroups((prev) =>
        prev[parentGroup.id] === false ? { ...prev, [parentGroup.id]: true } : prev
      );
    }
    const prevTitle = document.title;
    if (activeTab === "receipts") {
      document.title = "Registration Fees Receipt | PowerStudent ERP";
    }
    return () => {
      if (activeTab === "receipts") document.title = prevTitle;
    };
  }, [activeTab]);

  const renderSidebarContent = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile;
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          background: "var(--sidebar-bg)",
          color: "var(--sidebar-text)",
          borderRight: "1px solid var(--sidebar-border)",
          width: isCollapsed ? 72 : 260,
          transition: "width 0.18s ease",
          overflow: "hidden",
        }}
      >
        {/* Top Brand */}
        <div
          style={{
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "space-between",
            gap: 10,
            borderBottom: "1px solid var(--sidebar-border)",
            minHeight: 62,
          }}
        >
          <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
            <BrandLogo variant="sidebar" compact={isCollapsed} subtitle={isCollapsed ? "" : MOCK_SCHOOL.name} />
          </div>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              style={{
                border: 0,
                background: "rgba(255,255,255,0.1)",
                color: "#ffffff",
                borderRadius: 8,
                width: 32,
                height: 32,
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Nav Groups */}
        <nav aria-label="Parent portal navigation" className="ps-sidebar-nav" style={{ flex: 1, padding: "12px 10px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
          {sidebarNavGroups.map((group, idx) => {
            const isOpen = openPortalGroups[group.id] ?? true;
            return (
            <div
              key={group.id}
              style={{
                marginBottom: 4,
                paddingTop: idx > 0 ? 6 : 0,
                borderTop: idx > 0 ? "1px solid var(--sidebar-border)" : "none",
              }}
            >
              {!isCollapsed && (
                group.collapsible ? (
                  <button
                    type="button"
                    onClick={() => setOpenPortalGroups((prev) => ({ ...prev, [group.id]: !(prev[group.id] ?? true) }))}
                    aria-expanded={isOpen}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 6,
                      padding: "6px 10px 5px",
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "var(--sidebar-muted)",
                      background: "transparent",
                      border: 0,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{group.label}</span>
                    <ChevronDown
                      size={13}
                      style={{
                        flexShrink: 0,
                        transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)",
                        transition: "transform 0.15s ease",
                      }}
                    />
                  </button>
                ) : (
                  <div
                    style={{
                      padding: "6px 10px 5px",
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "var(--sidebar-muted)",
                    }}
                  >
                    {group.label}
                  </div>
                )
              )}
              {(isCollapsed || !group.collapsible || isOpen) && (
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {group.items.map(({ id, label, Icon }) => {
                  const isActive = activeTab === id;
                  const locked = isTabLocked(id);
                  const lockTip =
                    id === "documents"
                      ? "Complete Edit Profile first"
                      : id === "form"
                      ? "Complete Edit Profile & Documents first"
                      : label;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={locked}
                      onClick={() => handleNavSelect(id)}
                      title={locked ? lockTip : isCollapsed ? label : undefined}
                      aria-current={isActive ? "page" : undefined}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: isCollapsed ? "center" : "flex-start",
                        gap: 10,
                        padding: isCollapsed ? "10px" : "9px 11px",
                        border: 0,
                        borderRadius: 9,
                        background: isActive ? "var(--sidebar-active)" : "transparent",
                        color: isActive ? "#ffffff" : "#E2ECF8",
                        fontSize: 14,
                        fontWeight: isActive ? 600 : 500,
                        cursor: locked ? "not-allowed" : "pointer",
                        opacity: locked ? 0.48 : 1,
                        textAlign: "left",
                        transition: "background-color 0.14s ease",
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive && !locked) e.currentTarget.style.background = "var(--sidebar-hover)";
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive && !locked) e.currentTarget.style.background = "transparent";
                      }}
                    >
                      <Icon size={18} style={{ flexShrink: 0, color: isActive ? "#ffffff" : "var(--sidebar-muted)" }} />
                      {!isCollapsed && <span>{label}</span>}
                    </button>
                  );
                })}
              </div>
              )}
            </div>
            );
          })}

        </nav>

        {/* Bottom Parent Profile & Logout */}
        <div
          style={{
            padding: 12,
            borderTop: "1px solid var(--sidebar-border)",
            background: "#122C4D",
            display: "flex",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "space-between",
            gap: 8,
          }}
        >
          {!isCollapsed && (
            <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "999px",
                  background: "var(--sidebar-active)",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <UserRound size={16} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: "#ffffff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {parentName}
                </div>
                <div style={{ fontSize: 12, color: "var(--sidebar-muted)" }}>
                  {username}
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => (logout ? logout() : navigate("/login"))}
            title="Logout"
            aria-label="Logout"
            style={{
              width: 34,
              height: 34,
              padding: 0,
              flexShrink: 0,
              border: "1px solid var(--sidebar-border)",
              borderRadius: 8,
              background: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", width: "100%", background: "var(--workspace-bg)" }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Desktop Left Sidebar */}
      <aside className="ps-desktop-sidebar" style={{ flexShrink: 0 }}>
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="ps-drawer-backdrop"
          style={{ justifyContent: "flex-start" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside aria-label="Mobile navigation" style={{ height: "100%" }}>
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Slim White Header */}
        <header
          style={{
            height: 62,
            background: "#ffffff",
            borderBottom: "1px solid var(--border)",
            padding: "0 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            position: "sticky",
            top: 0,
            zIndex: 30,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="ps-btn ps-btn-sm ps-mobile-menu-btn"
              aria-label="Open menu"
              style={{ width: 36, height: 36, padding: 0 }}
            >
              <Menu size={18} />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="ps-btn ps-btn-sm ps-desktop-toggle-btn"
              aria-label="Toggle sidebar"
              title="Collapse or expand sidebar"
              style={{ width: 36, height: 36, padding: 0 }}
            >
              <PanelLeft size={17} />
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: "var(--primary-soft)",
                  border: "1px solid var(--primary-light)",
                  color: "var(--primary)",
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                <Building2 size={16} />
              </div>
              <span style={{ fontWeight: 700, fontSize: 15, color: "var(--heading)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {MOCK_SCHOOL.name}
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              className="ps-hide-mobile"
              style={{
                alignItems: "center",
                gap: 6,
                border: "1px solid var(--border)",
                borderRadius: 9,
                padding: "5px 10px",
                background: "var(--surface-secondary)",
                fontSize: 13.5,
                fontWeight: 500,
                color: "var(--heading)",
                whiteSpace: "nowrap",
              }}
            >
              <Calendar size={14} style={{ color: "var(--primary)" }} />
              <span>{activeAcademicYear}</span>
            </div>

            <NotificationBell
              mode="PORTAL"
              recipientId={getStudentLinkStatus({ studentSession: demoStudentSession, selectedApp, presenter }).student?.id || ""}
              user={presenter}
              scope={(() => {
                const st = getStudentLinkStatus({ studentSession: demoStudentSession, selectedApp, presenter }).student;
                return {
                  schoolId: st?.schoolId || selectedApp?.schoolId || presenter?.schoolId || "",
                  branchId: st?.branchId || selectedApp?.branchId || presenter?.branchId || "",
                  academicYearId: st?.academicYearId || selectedApp?.academicYearId || "",
                };
              })()}
              onOpenAll={() => setActiveTab("comm-notifications")}
              onSelectNotification={(n) => {
                const target = resolveRelatedTarget(n, true);
                setActiveTab(target.type === "tab" ? target.value : "comm-notifications");
              }}
            />

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "4px 10px 4px 5px",
                border: "1px solid var(--border)",
                borderRadius: "999px",
                background: "#fff",
                fontSize: 13.5,
                fontWeight: 600,
                color: "var(--heading)",
              }}
            >
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "999px",
                  background: "var(--primary-soft)",
                  color: "var(--primary)",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <UserRound size={14} />
              </span>
              <span className="ps-hide-mobile">{parentName}</span>
            </div>

            <Button
              size="sm"
              variant="secondary"
              icon={<LogOut size={14} />}
              onClick={() => (logout ? logout() : navigate("/login"))}
              aria-label="Logout"
              title="Logout"
            >
              <span className="ps-hide-mobile">Logout</span>
            </Button>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main style={{ flex: 1, width: "100%", padding: "22px 24px 36px", display: "flex", flexDirection: "column", gap: 18 }}>
          {/* Action Required Notification */}
          {actionItems.length > 0 && activeTab === "applications" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {actionItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: item.kind === "correction" ? "var(--warning-bg)" : "var(--danger-bg)",
                    border: `1px solid ${item.kind === "correction" ? "var(--warning-border)" : "var(--danger-border)"}`,
                    borderRadius: 12,
                    padding: "12px 16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0 }}>
                    <AlertTriangle
                      size={18}
                      style={{ color: item.kind === "correction" ? "var(--warning)" : "var(--danger)", flexShrink: 0, marginTop: 2 }}
                    />
                    <div style={{ fontSize: 13.5, color: item.kind === "correction" ? "#78350F" : "#7F1D1D" }}>
                      <strong>Action Required — {item.applicantName}:</strong> {item.pendingAction}.{" "}
                      <span>{item.reason}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={item.kind === "correction" ? "primary" : "danger"}
                    onClick={() => {
                      const targetApp = applications.find((a) => a.id === item.appId);
                      if (item.kind === "correction" && targetApp) {
                        openCorrection(targetApp);
                      } else {
                        setSelectedAppId(item.appId);
                        setActiveTab("documents");
                      }
                    }}
                  >
                    {item.cta}
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* MY APPLICATIONS — DEFAULT DASHBOARD */}
          {activeTab === "applications" && (
            <>
              <div>
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
                  My Applications
                </h1>
                <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--text-secondary)" }}>
                  Linked admission applications for {parentName} ({applications.length} {applications.length === 1 ? "child" : "children"}).
                </p>
              </div>

              <div className="ps-parent-app-grid">
                {isStudentMode && applications.length === 0 && (
                  <div className="ps-card" style={{ padding: 28, textAlign: "center", color: "var(--text-secondary)" }}>
                    {syncing ? "Loading your student dashboard…" : "No linked student application was found for this account."}
                  </div>
                )}
                {applications.map((app) => {
                  const meta = STATUS_META[app.status] || { label: app.status, tone: "neutral" };
                  const docReqs = getDocumentRequirementsForApp(app);
                  const pendingDocs = docReqs.filter((d) => !d.verified && String(d.status).toLowerCase() !== "rejected").length;
                  const rejectedDocs = docReqs.filter((d) => String(d.status).toLowerCase() === "rejected").length;
                  const mandatoryDocs = docReqs.filter((d) => d.required);
                  const allMandatoryVerified =
                    mandatoryDocs.length === 0 || mandatoryDocs.every((d) => d.verified);
                  const isConfirmedAndVerified = app.status === "CONFIRMED" && allMandatoryVerified;
                  const uploadedPhotoDoc = docReqs.find(
                    (d) => /student photo/i.test(d.name) && d.dataUrl
                  );
                  const studentPhotoSrc = app.studentPhotoUrl || uploadedPhotoDoc?.dataUrl || "";
                  const receipts = getReceiptsForApp(app);
                  const progressSteps = computeProgressSteps(app);
                  const completion = computeProfileCompletion(app);

                  return (
                    <article key={app.id} className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 14, padding: 18, minWidth: 0, overflow: "hidden" }}>
                      {/* Card Header */}
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {studentPhotoSrc ? (
                          <img
                            src={studentPhotoSrc}
                            alt={app.applicantName}
                            style={{ width: 50, height: 50, borderRadius: 12, objectFit: "cover", border: "1px solid var(--border)", flexShrink: 0 }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 50,
                              height: 50,
                              borderRadius: 12,
                              background: "var(--primary-soft)",
                              color: "var(--primary)",
                              border: "1px solid var(--primary-light)",
                              display: "grid",
                              placeItems: "center",
                              fontSize: 17,
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(app.applicantName)}
                          </div>
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
                              {app.applicantName}
                            </h2>
                            <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                          </div>
                          <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
                            <strong>{app.applicationNo}</strong> · {app.className}{app.sectionName ? ` (${app.sectionName})` : ""} · {app.academicYear}
                          </div>
                        </div>
                      </div>

                      {/* Compact Visual Admission Progress Tracker */}
                      <div
                        style={{
                          padding: "10px 8px",
                          borderRadius: 10,
                          background: "var(--surface-secondary)",
                          border: "1px solid var(--border)",
                          overflowX: "auto",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 4, minWidth: progressSteps.length > 4 ? 360 : 260 }}>
                          {progressSteps.map((step, idx) => (
                            <div
                              key={step.key}
                              style={{
                                flex: 1,
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                textAlign: "center",
                                position: "relative",
                                minWidth: 0,
                              }}
                            >
                              {idx > 0 && (
                                <div
                                  style={{
                                    position: "absolute",
                                    top: 10,
                                    left: "-50%",
                                    width: "100%",
                                    height: 2,
                                    background: step.state === "done" || step.state === "current" ? "var(--primary)" : "var(--border-strong)",
                                    zIndex: 0,
                                  }}
                                />
                              )}
                              <div
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: "999px",
                                  position: "relative",
                                  zIndex: 1,
                                  display: "grid",
                                  placeItems: "center",
                                  fontSize: 11,
                                  fontWeight: 700,
                                  background:
                                    step.state === "done"
                                      ? "var(--success)"
                                      : step.state === "current"
                                      ? "var(--primary)"
                                      : "#ffffff",
                                  color: step.state === "pending" ? "var(--text-muted)" : "#ffffff",
                                  border:
                                    step.state === "pending"
                                      ? "1.5px solid var(--border-strong)"
                                      : "none",
                                  boxShadow: step.state === "current" ? "0 0 0 3px rgba(37, 99, 235, 0.2)" : "none",
                                }}
                              >
                                {step.state === "done" ? <Check size={12} strokeWidth={3} /> : idx + 1}
                              </div>
                              <span
                                style={{
                                  marginTop: 5,
                                  fontSize: 10.5,
                                  lineHeight: 1.2,
                                  fontWeight: step.state === "current" ? 700 : 500,
                                  color:
                                    step.state === "current"
                                      ? "var(--primary)"
                                      : step.state === "done"
                                      ? "var(--heading)"
                                      : "var(--text-muted)",
                                }}
                              >
                                {step.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Compact Summary Strip */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(3, 1fr)",
                          gap: 8,
                          padding: "8px 10px",
                          borderRadius: 9,
                          border: "1px solid var(--border)",
                          background: "#ffffff",
                          textAlign: "center",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>Pending Docs</div>
                          <strong style={{ fontSize: 15, color: pendingDocs > 0 ? "var(--warning)" : "var(--success)" }}>
                            {pendingDocs}
                          </strong>
                        </div>
                        <div style={{ borderLeft: "1px solid var(--border)", borderRight: "1px solid var(--border)" }}>
                          <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>Rejected Docs</div>
                          <strong style={{ fontSize: 15, color: rejectedDocs > 0 ? "var(--danger)" : "var(--heading)" }}>
                            {rejectedDocs}
                          </strong>
                        </div>
                        <div>
                          <div style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>Receipts</div>
                          <strong style={{ fontSize: 15, color: "var(--primary)" }}>{receipts.length}</strong>
                        </div>
                      </div>

                      {/* Profile Completion Widget */}
                      <div
                        style={{
                          padding: "12px 14px",
                          borderRadius: 10,
                          background: completion.percent === 100 ? "var(--success-bg)" : "var(--primary-soft)",
                          border: `1px solid ${completion.percent === 100 ? "var(--success-border, #BBF7D0)" : "var(--primary-light)"}`,
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ fontSize: 13.5, color: completion.percent === 100 ? "var(--success)" : "var(--heading)" }}>
                            Profile Completion
                          </strong>
                          <strong style={{ fontSize: 15, color: completion.percent === 100 ? "var(--success)" : "var(--primary)" }}>
                            {completion.percent}%
                          </strong>
                        </div>
                        <div style={{ width: "100%", height: 8, background: "rgba(255,255,255,0.8)", borderRadius: 999, overflow: "hidden", border: "1px solid var(--border)" }}>
                          <div
                            style={{
                              width: `${completion.percent}%`,
                              height: "100%",
                              background: completion.percent === 100 ? "var(--success)" : "var(--primary)",
                              borderRadius: 999,
                              transition: "width 0.25s ease",
                            }}
                          />
                        </div>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12.5 }}>
                          <StatusBadge tone={completion.profileCompleted ? "success" : "amber"}>
                            Profile Details: {completion.profileCompleted ? "Completed" : "Pending"}
                          </StatusBadge>
                          <StatusBadge tone={completion.documentsCompleted ? "success" : completion.hasRejectedDocs ? "red" : "amber"}>
                            Documents: {completion.documentsCompleted ? "Completed" : completion.hasRejectedDocs ? "Action Needed" : "Pending"}
                          </StatusBadge>
                        </div>
                      </div>

                      {/* Direct Actions (Stacked Vertically for Mobile & Desktop) */}
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <Button
                          size="sm"
                          variant={completion.profileCompleted ? "secondary" : "primary"}
                          icon={<Edit3 size={14} />}
                          style={{ width: "100%", justifyContent: "flex-start" }}
                          onClick={() => {
                            setSelectedAppId(app.id);
                            setActiveTab("edit-profile");
                          }}
                        >
                          Edit Profile
                        </Button>
                        <Button
                          size="sm"
                          variant={completion.profileCompleted && !completion.documentsCompleted ? "primary" : "soft"}
                          disabled={!completion.profileCompleted}
                          title={!completion.profileCompleted ? "Complete Edit Profile first" : undefined}
                          icon={isConfirmedAndVerified ? <FileCheck2 size={14} /> : <Upload size={14} />}
                          style={{ width: "100%", justifyContent: "flex-start" }}
                          onClick={() => {
                            if (!completion.profileCompleted) return;
                            setSelectedAppId(app.id);
                            setActiveTab("documents");
                          }}
                        >
                          {isConfirmedAndVerified ? "View Documents" : "Upload Documents"}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={!(completion.profileCompleted && completion.documentsCompleted)}
                          title={
                            !(completion.profileCompleted && completion.documentsCompleted)
                              ? "Complete Edit Profile and Documents (100%) to view Application Form"
                              : undefined
                          }
                          icon={<Eye size={14} />}
                          style={{ width: "100%", justifyContent: "flex-start" }}
                          onClick={() => {
                            if (!(completion.profileCompleted && completion.documentsCompleted)) return;
                            setSelectedAppId(app.id);
                            setCorrectionDraft(null);
                            setActiveTab("form");
                          }}
                        >
                          View Application
                        </Button>
                        {app.status === "RETURNED" && (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<Edit3 size={14} />}
                            style={{ width: "100%", justifyContent: "flex-start" }}
                            onClick={() => openCorrection(app)}
                          >
                            Correct Application
                          </Button>
                        )}
                        {receipts.length > 0 && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Receipt size={14} />}
                            style={{ width: "100%", justifyContent: "flex-start" }}
                            onClick={() => {
                              setSelectedAppId(app.id);
                              setActiveTab("receipts");
                            }}
                          >
                            View Receipts
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
              <StudentQuickOverviewPanel onNavigateTab={setActiveTab} />
            </>
          )}

          {/* EDIT PROFILE */}
          {activeTab === "edit-profile" && selectedApp && (
            <StudentEditProfileForm
              key={`${selectedApp.id}-${selectedApp.profileCompleted ? "1" : "0"}`}
              application={selectedApp}
              settings={getSettingsForApp(selectedApp)}
              onSave={(patch) => handleSaveProfile(selectedApp, patch)}
              onCancel={() => setActiveTab("applications")}
            />
          )}

          {/* APPLICATION FORM */}
          {activeTab === "form" && selectedApp && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <label style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }} htmlFor="portal-app-select">
                    Child Application:
                  </label>
                  <select
                    id="portal-app-select"
                    className="ps-select"
                    style={{ width: "auto", minWidth: 240 }}
                    value={selectedApp.id}
                    onChange={(e) => {
                      setSelectedAppId(e.target.value);
                      setCorrectionDraft(null);
                    }}
                  >
                    {applications.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.applicantName} ({a.applicationNo} · {a.className})
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {selectedApp.status === "RETURNED" && !correctionDraft && (
                    <Button variant="secondary" icon={<Edit3 size={14} />} onClick={() => openCorrection(selectedApp)}>
                      Correct Application
                    </Button>
                  )}
                  <Button variant="primary" icon={<Printer size={15} />} onClick={() => window.print()}>
                    Print Application Form
                  </Button>
                </div>
              </div>

              {selectedApp.status === "RETURNED" && (
                <section className="ps-card" style={{ background: "#FFFDF5", border: "1px solid var(--warning-border)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
                    <strong style={{ fontSize: 15.5, color: "#92400E" }}>
                      Application Returned for Correction
                    </strong>
                    {!correctionDraft && (
                      <Button size="sm" variant="primary" onClick={() => openCorrection(selectedApp)}>
                        Edit &amp; Resubmit
                      </Button>
                    )}
                  </div>
                  <p style={{ margin: "0 0 12px", fontSize: 14, color: "#78350F" }}>
                    <strong>School Remarks:</strong> {selectedApp.correctionRemarks || "Please review and resubmit your details."}
                  </p>

                  {correctionDraft && (
                    <form onSubmit={handleResubmitCorrection} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                        <FormField label="Student Full Name" required>
                          <Input
                            value={correctionDraft.applicantName}
                            onChange={(e) => setCorrectionDraft((p) => ({ ...p, applicantName: e.target.value }))}
                          />
                        </FormField>
                        <FormField label="Emergency Contact Mobile" required>
                          <Input
                            maxLength={10}
                            value={correctionDraft.mobile}
                            onChange={(e) => setCorrectionDraft((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                          />
                        </FormField>
                        <FormField label="Parent Email">
                          <Input
                            type="email"
                            value={correctionDraft.email}
                            onChange={(e) => setCorrectionDraft((p) => ({ ...p, email: e.target.value }))}
                          />
                        </FormField>
                        <FormField label="Medical Information">
                          <Input
                            value={correctionDraft.medicalInfo}
                            onChange={(e) => setCorrectionDraft((p) => ({ ...p, medicalInfo: e.target.value }))}
                          />
                        </FormField>
                      </div>
                      <FormField label="Residential Address">
                        <Input
                          value={correctionDraft.address}
                          onChange={(e) => setCorrectionDraft((p) => ({ ...p, address: e.target.value }))}
                        />
                      </FormField>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                        <Button variant="ghost" onClick={() => setCorrectionDraft(null)}>Cancel</Button>
                        <Button type="submit" variant="primary" icon={<Send size={14} />}>
                          Resubmit Application
                        </Button>
                      </div>
                    </form>
                  )}
                </section>
              )}

              <div style={{ background: "#E2E8F0", padding: "16px 8px", borderRadius: 12, overflowX: "auto" }}>
                <ApplicationFormDocument application={selectedApp} school={MOCK_SCHOOL} />
              </div>
            </div>
          )}

          {/* DOCUMENTS */}
          {activeTab === "documents" && selectedApp && (() => {
            const docList = getDocumentRequirementsForApp(selectedApp);
            const hasAnyRejected = docList.some((d) => String(d.status).toLowerCase() === "rejected");
            const completion = computeProfileCompletion(selectedApp);
            return (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>
                    Documents
                  </h1>
                  <p style={{ margin: "3px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                    Profile Completion: <strong>{completion.percent}%</strong> ·{" "}
                    {hasAnyRejected
                      ? "Please re-upload ONLY the rejected documents highlighted below."
                      : completion.percent === 100
                      ? "All required details and documents are complete and submitted for verification."
                      : "Upload all required documents to reach 100% profile completion."}
                  </p>
                </div>
                {applications.length > 1 && (
                  <select
                    className="ps-select"
                    style={{ width: "auto", minWidth: 240 }}
                    value={selectedApp.id}
                    onChange={(e) => setSelectedAppId(e.target.value)}
                  >
                    {applications.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.applicantName} ({a.applicationNo} · {a.className})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {hasAnyRejected && (
                <div
                  style={{
                    background: "var(--danger-bg)",
                    border: "1px solid var(--danger-border)",
                    borderRadius: 10,
                    padding: "12px 15px",
                    fontSize: 13.5,
                    color: "#7F1D1D",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <AlertTriangle size={18} style={{ color: "var(--danger)", flexShrink: 0 }} />
                  <span>
                    <strong>Document Verification Update:</strong> Some documents were rejected by the school. You can upload <strong>only the rejected documents</strong> again below.
                  </span>
                </div>
              )}

              <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                      <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                        <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Document</th>
                        <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Requirement</th>
                        <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Uploaded File</th>
                        <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Status</th>
                        <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {docList.map((doc) => {
                        const lowerStatus = String(doc.status).toLowerCase();
                        const isRejected = lowerStatus === "rejected";
                        const isVerified = lowerStatus === "verified";
                        // When any document has been rejected, allow re-upload ONLY for rejected docs.
                        const canUpload = isRejected || (!hasAnyRejected && !isVerified);
                        const tone =
                          isVerified
                            ? "success"
                            : isRejected
                            ? "red"
                            : lowerStatus === "under review"
                            ? "amber"
                            : "neutral";
                        const acceptStr = doc.formats.map((f) => `.${f.toLowerCase()}`).join(",");
                        return (
                          <tr key={doc.id} style={{ borderBottom: "1px solid var(--border)", background: isRejected ? "#FEF2F2" : "transparent" }}>
                            <td style={{ padding: "12px 14px" }}>
                              <strong style={{ color: "var(--heading)", display: "block" }}>{doc.name}</strong>
                              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                                Allowed: {doc.formats.join(", ")}
                              </span>
                              {isRejected && doc.rejectionReason && (
                                <div style={{ marginTop: 4, fontSize: 12.5, color: "var(--danger)", fontWeight: 600 }}>
                                  Rejection Reason: {doc.rejectionReason}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                              <StatusBadge tone={doc.required ? "blue" : "neutral"}>
                                {doc.required ? "Required" : "Optional"}
                              </StatusBadge>
                            </td>
                            <td style={{ padding: "12px 14px", color: "var(--text-secondary)" }}>
                              {doc.fileName || "Not uploaded yet"}
                            </td>
                            <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                              <StatusBadge tone={tone}>{doc.status}</StatusBadge>
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
                                {(doc.dataUrl || (doc.fileName && doc.fileName !== "—" && doc.fileName !== "Not uploaded")) && (
                                  <Button
                                    size="sm"
                                    variant="soft"
                                    icon={<Eye size={13} />}
                                    onClick={() => setDocPreviewModal(doc)}
                                  >
                                    View
                                  </Button>
                                )}
                                {isVerified ? (
                                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 13, color: "var(--success)", fontWeight: 600 }}>
                                    <CheckCircle2 size={15} /> Accepted
                                  </span>
                                ) : canUpload ? (
                                  <label className={`ps-btn ps-btn-sm ${isRejected ? "ps-btn-primary" : "ps-btn-secondary"}`} style={{ cursor: "pointer" }}>
                                    <Upload size={13} />
                                    <span>{isRejected ? "Re-upload" : doc.fileName ? "Replace" : "Upload"}</span>
                                    <input
                                      type="file"
                                      accept={acceptStr}
                                      style={{ display: "none" }}
                                      onChange={(e) => {
                                        handleUploadDocument(selectedApp, doc, e.target.files?.[0]);
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                ) : (
                                  <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>Locked</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
            );
          })()}

          {/* REGISTRATION FEES RECEIPT */}
          {activeTab === "receipts" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>
                  Registration Fees Receipt
                </h1>
                <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--text-secondary)" }}>
                  View and print receipts for registration form fees and confirmed admission fees.
                </p>
              </div>

              <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
                {allReceipts.length === 0 ? (
                  <div style={{ padding: 36, textAlign: "center", color: "var(--text-secondary)" }}>
                    No fee receipts are available yet.
                  </div>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                      <thead>
                        <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                          <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Receipt No</th>
                          <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Student</th>
                          <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Payment Date</th>
                          <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Fee Type</th>
                          <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Amount</th>
                          <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allReceipts.map((r) => (
                          <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                            <td style={{ padding: "12px 14px", fontFamily: "ui-monospace, monospace", fontWeight: 600, color: "var(--heading)" }}>
                              {r.receiptNo}
                            </td>
                            <td style={{ padding: "12px 14px" }}>
                              <strong style={{ display: "block", color: "var(--heading)" }}>{r.applicantName}</strong>
                              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                                {r.applicationNo} · {r.className}
                              </span>
                            </td>
                            <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{r.paymentDate}</td>
                            <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                              <StatusBadge tone={r.nonRefundable ? "blue" : "success"}>{r.feeType}</StatusBadge>
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 700, color: "var(--success)" }}>
                              {formatINR(r.amount)}
                            </td>
                            <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                              <div style={{ display: "inline-flex", gap: 6 }}>
                                <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => setReceiptModal(r)}>
                                  View
                                </Button>
                                <Button size="sm" variant="secondary" icon={<Printer size={13} />} onClick={() => setReceiptModal(r)}>
                                  Print
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === "leave" && (
            <ParentLeaveSection
              childrenApps={applications}
              parentId={DEMO_PARENT_ACCOUNT.id}
              parentName={parentName}
              onToast={showToast}
            />
          )}
          {activeTab === "child-profile" && (
            <ParentStudentProfileSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "child-academic-history" && (
            <ParentAcademicHistorySection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
            />
          )}
          {activeTab === "child-id-card" && (
            <ParentIdCardSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "child-attendance" && (
            <ParentAttendanceSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "child-leave-history" && (
            <ParentLeaveHistorySection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              childrenApps={applications}
              parentId={DEMO_PARENT_ACCOUNT.id}
              onNavigateTab={setActiveTab}
            />
          )}
          {activeTab === "acad-timetable" && (
            <ParentClassTimetableSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
            />
          )}
          {activeTab === "acad-calendar" && <ParentAcademicCalendarSection />}
          {activeTab === "acad-syllabus" && (
            <ParentSyllabusProgressSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
            />
          )}
          {activeTab === "acad-homework" && (
            <ParentHomeworkSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}

          {activeTab === "assignments" && (
            <ParentAssignmentsSection
              studentSession={demoStudentSession}
              selectedApp={selectedApp}
              presenter={presenter}
              onToast={showToast}
            />
          )}

          {activeTab === "quizzes" && (
            <ParentQuizzesSection
              studentSession={demoStudentSession}
              selectedApp={selectedApp}
              presenter={presenter}
              onToast={showToast}
            />
          )}

          {activeTab === "study-materials" && (
            <StudentStudyMaterialsSection
              studentSession={demoStudentSession}
              selectedApp={selectedApp}
              presenter={presenter}
              initialOpenMaterialId={pendingOpenMaterialId}
              onConsumeInitialMaterial={() => setPendingOpenMaterialId("")}
              onToast={showToast}
            />
          )}

          {activeTab === "my-progress" && (
            <StudentMyProgressSection
              studentSession={demoStudentSession}
              selectedApp={selectedApp}
              presenter={presenter}
              onOpenMaterial={(materialId) => {
                setPendingOpenMaterialId(materialId);
                setActiveTab("study-materials");
              }}
              onViewStudyMaterials={() => {
                setPendingOpenMaterialId("");
                setActiveTab("study-materials");
              }}
            />
          )}

          {activeTab === "exam-schedule" && (
            <ParentExamScheduleSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "exam-hall-ticket" && (
            <ParentHallTicketSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "exam-results" && (
            <ParentResultsReportCardsSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "exam-analysis" && (
            <ParentPerformanceAnalysisSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "fees-details" && (
            <ParentFeeDetailsSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onNavigateTab={setActiveTab}
              onToast={showToast}
            />
          )}
          {activeTab === "fees-pay" && (
            <ParentPayFeesSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onNavigateTab={setActiveTab}
              onToast={showToast}
            />
          )}
          {activeTab === "fees-history" && (
            <ParentPaymentHistorySection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}

          {activeTab === "comm-notifications" && (
            <ParentNotificationsSection
              studentSession={demoStudentSession}
              selectedApp={selectedApp}
              presenter={presenter}
              onNavigateTab={setActiveTab}
              onToast={showToast}
            />
          )}
          {activeTab === "comm-circulars" && (
            <ParentCircularsSection
              studentSession={demoStudentSession}
              selectedApp={selectedApp}
              presenter={presenter}
              onToast={showToast}
            />
          )}
          {activeTab === "comm-notice-board" && (
            <ParentNoticeBoardSection
              studentSession={demoStudentSession}
              selectedApp={selectedApp}
              presenter={presenter}
            />
          )}
          {activeTab === "comm-teacher-messages" && (
            <ParentTeacherMessagesSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "cert-request" && (
            <ParentRequestCertificateSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "cert-my" && (
            <ParentMyCertificatesSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "helpdesk-raise-ticket" && (
            <ParentRaiseTicketSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onNavigateTab={setActiveTab}
              onToast={showToast}
            />
          )}
          {activeTab === "helpdesk-my-tickets" && (
            <ParentMyTicketsSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onNavigateTab={setActiveTab}
              onToast={showToast}
            />
          )}
          {activeTab === "library-book-search" && <ParentBookSearchSection />}
          {activeTab === "library-my-books" && (
            <ParentMyBooksSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
            />
          )}
          {activeTab === "library-fine-details" && (
            <ParentFineDetailsSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
            />
          )}
          {activeTab === "transport-details" && (
            <ParentTransportDetailsSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onNavigateTab={setActiveTab}
            />
          )}
          {activeTab === "transport-live-tracking" && (
            <ParentLiveBusTrackingSection onNavigateTab={setActiveTab} />
          )}
          {activeTab === "transport-notifications" && (
            <ParentTransportNotificationsSection
              onNavigateTab={setActiveTab}
              onToast={showToast}
            />
          )}
          {activeTab === "account-profile" && (
            <ParentAccountProfileSection
              selectedApp={selectedApp}
              studentSession={demoStudentSession}
              onToast={showToast}
            />
          )}
          {activeTab === "account-change-password" && (
            <ParentChangePasswordSection onToast={showToast} />
          )}
        </main>
      </div>

      {/* Document Preview Modal */}
      {docPreviewModal && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setDocPreviewModal(null)}>
          <div className="ps-modal" style={{ width: "min(100%, 560px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, color: "var(--heading)" }}>{docPreviewModal.name}</h3>
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{docPreviewModal.fileName || "Uploaded document"}</span>
              </div>
              <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={() => setDocPreviewModal(null)} />
            </div>
            <div
              style={{
                border: "1px solid var(--border)",
                borderRadius: 10,
                background: "#F8FAFC",
                minHeight: 240,
                maxHeight: 420,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                padding: 12,
              }}
            >
              {docPreviewModal.dataUrl && !(String(docPreviewModal.fileName || "").toLowerCase().endsWith(".pdf") || String(docPreviewModal.dataUrl).startsWith("data:application/pdf")) ? (
                <img
                  src={docPreviewModal.dataUrl}
                  alt={docPreviewModal.name}
                  style={{ maxWidth: "100%", maxHeight: 390, objectFit: "contain", borderRadius: 6 }}
                />
              ) : docPreviewModal.dataUrl ? (
                <div style={{ textAlign: "center" }}>
                  <FileText size={42} style={{ color: "var(--primary)", marginBottom: 8 }} />
                  <div style={{ fontWeight: 600, marginBottom: 10 }}>{docPreviewModal.fileName}</div>
                  <a
                    href={docPreviewModal.dataUrl}
                    download={docPreviewModal.fileName || "document.pdf"}
                    className="ps-btn ps-btn-primary ps-btn-sm"
                    style={{ textDecoration: "none" }}
                  >
                    Download PDF
                  </a>
                </div>
              ) : (
                <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
                  <FileText size={38} style={{ color: "var(--primary-light)", marginBottom: 8 }} />
                  <div style={{ fontWeight: 500 }}>{docPreviewModal.fileName || "Uploaded file"}</div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>Demo file preview unavailable</div>
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <Button variant="primary" onClick={() => setDocPreviewModal(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Fee Receipt Modal */}
      {receiptModal && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--heading)" }}>Fee Receipt</h3>
              <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={() => setReceiptModal(null)} />
            </div>
            <div style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 14, display: "grid", gap: 9, fontSize: 14 }}>
              <div style={{ textAlign: "center", borderBottom: "1px solid var(--border)", paddingBottom: 10, marginBottom: 2 }}>
                <strong style={{ fontSize: 16, color: "var(--heading)", display: "block" }}>{MOCK_SCHOOL.name}</strong>
                <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{receiptModal.feeType}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Receipt No:</span><strong>{receiptModal.receiptNo}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Payment Date:</span><strong>{receiptModal.paymentDate}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Application No:</span><strong>{receiptModal.applicationNo}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Student Name:</span><strong>{receiptModal.applicantName}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Class:</span><strong>{receiptModal.className}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Payment Method:</span><strong>{receiptModal.paymentMethod}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Transaction ID:</span><strong>{receiptModal.transactionId}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: 9, marginTop: 2 }}>
                <strong>Amount Paid:</strong>
                <strong style={{ color: "var(--success)", fontSize: 16 }}>{formatINR(receiptModal.amount)}</strong>
              </div>
              {receiptModal.nonRefundable && (
                <div style={{ fontSize: 12, color: "var(--text-secondary)", textAlign: "center" }}>
                  Non-refundable registration form fee.
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
              <Button variant="secondary" onClick={() => setReceiptModal(null)}>Close</Button>
              <Button variant="primary" icon={<Printer size={14} />} onClick={() => window.print()}>Print Receipt</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
