import { Suspense, lazy, useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  Building2,
  Check,
  CircleHelp,
  FileSliders,
  Layers3,
  LoaderCircle,
  Plus,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";
import { AppShell } from "../layouts/AppShell.jsx";
import { getAuthorizedNavGroups } from "../config/navigation.js";
import { LoadingSkeleton, ToastNotification, useDialog } from "../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_CLASSES, MOCK_ENQUIRIES, MOCK_SCHOOL } from "../data/mockDemoData.js";
import { getApplicableAcademicYears, resolveApplicableActiveYear, resolveViewedYear } from "../utils/academicScope.js";
import { dateInput, money, request } from "../utils/api.js";
import { updateTransportCollection, useTransportData } from "../data/transportStore.js";

const StageTwo = lazy(() => import("../StageTwo.jsx"));
const ClassManagementPage = lazy(() => import("./ClassManagementPage.jsx"));
const ApplicationsPage = lazy(() => import("./ApplicationsPage.jsx"));
const AssessmentsPage = lazy(() => import("./AssessmentsPage.jsx"));
const AssessmentCreateSlotPage = lazy(() => import("./AssessmentCreateSlotPage.jsx"));
const AssessmentAssignSlotPage = lazy(() => import("./AssessmentAssignSlotPage.jsx"));
const AssessmentReportsPage = lazy(() => import("./AssessmentReportsPage.jsx"));
const MeritListPage = lazy(() => import("./MeritListPage.jsx"));
const SisPlaceholderPage = lazy(() => import("./SisPlaceholderPage.jsx"));
const StudentDirectoryPage = lazy(() => import("./StudentDirectoryPage.jsx"));
const ClassSectionAllocationPage = lazy(() => import("./ClassSectionAllocationPage.jsx"));
const HouseClubAllocationPage = lazy(() => import("./HouseClubAllocationPage.jsx"));
const PromotionTransferPage = lazy(() => import("./PromotionTransferPage.jsx"));
const IdCardGenerationPage = lazy(() => import("./IdCardGenerationPage.jsx"));
const IdFormatPage = lazy(() => import("./IdFormatPage.jsx"));
const IdCardDesignEditorPage = lazy(() => import("./IdCardDesignEditorPage.jsx"));
const StudentReportsPage = lazy(() => import("./StudentReportsPage.jsx"));
const DailyAttendancePage = lazy(() => import("./attendance/DailyAttendancePage.jsx"));
const PeriodWiseAttendancePage = lazy(() => import("./attendance/PeriodWiseAttendancePage.jsx"));
const RfidAttendancePage = lazy(() => import("./attendance/RfidAttendancePage.jsx"));
const AbsenteeNotificationsPage = lazy(() => import("./attendance/AbsenteeNotificationsPage.jsx"));
const LeaveManagementPage = lazy(() => import("./attendance/LeaveManagementPage.jsx"));
const CorrectionApprovalPage = lazy(() => import("./attendance/CorrectionApprovalPage.jsx"));
const AttendanceReportsPage = lazy(() => import("./attendance/AttendanceReportsPage.jsx"));
const AttendanceAnalysisPage = lazy(() => import("./attendance/AttendanceAnalysisPage.jsx"));
const BonafideCertificatePage = lazy(() => import("./certificates/BonafideCertificatePage.jsx"));
const LeavingCertificatePage = lazy(() => import("./certificates/LeavingCertificatePage.jsx"));
const TransferCertificatePage = lazy(() => import("./certificates/TransferCertificatePage.jsx"));
const CharacterCertificatePage = lazy(() => import("./certificates/CharacterCertificatePage.jsx"));
const CertificateTemplatesPage = lazy(() => import("./certificates/CertificateTemplatesPage.jsx"));
const CertificateDesignEditorPage = lazy(() => import("./certificates/CertificateDesignEditorPage.jsx"));
const DocumentRepositoryPage = lazy(() => import("./certificates/DocumentRepositoryPage.jsx"));
const CertificateHistoryPage = lazy(() => import("./certificates/CertificateHistoryPage.jsx"));
const SubjectManagementPage = lazy(() => import("./academics/SubjectManagementPage.jsx"));
const SubjectTeacherAllocationPage = lazy(() => import("./academics/SubjectTeacherAllocationPage.jsx"));
const CreateTimetablePage = lazy(() => import("./academics/CreateTimetablePage.jsx"));
const ClassTimetablePage = lazy(() => import("./academics/ClassTimetablePage.jsx"));
const TeacherTimetablePage = lazy(() => import("./academics/TeacherTimetablePage.jsx"));
const SubstitutionManagementPage = lazy(() => import("./academics/SubstitutionManagementPage.jsx"));
const AcademicPlanningPage = lazy(() => import("./academics/AcademicPlanningPage.jsx"));
const SyllabusPlanningPage = lazy(() => import("./academics/SyllabusPlanningPage.jsx"));
const LessonPlanningPage = lazy(() => import("./academics/LessonPlanningPage.jsx"));
const TeacherWorkDiaryPage = lazy(() => import("./academics/TeacherWorkDiaryPage.jsx"));
const AssignmentsPage = lazy(() => import("./academics/AssignmentsPage.jsx"));
const QuizzesPage = lazy(() => import("./academics/QuizzesPage.jsx"));
const SubmissionsEvaluationPage = lazy(() => import("./academics/SubmissionsEvaluationPage.jsx"));
const AcademicCalendarPage = lazy(() => import("./academics/AcademicCalendarPage.jsx"));
const AcademicReportsPage = lazy(() => import("./academics/AcademicReportsPage.jsx"));
const AddContentPage = lazy(() => import("./learning/AddContentPage.jsx"));
const ManageContentPage = lazy(() => import("./learning/ManageContentPage.jsx"));
const GenerateContentPage = lazy(() => import("./learning/GenerateContentPage.jsx"));
const GeneratedContentHistoryPage = lazy(() => import("./learning/GeneratedContentHistoryPage.jsx"));
const LearningReportsPage = lazy(() => import("./learning/LearningReportsPage.jsx"));
const SendNotificationPage = lazy(() => import("./communication/SendNotificationPage.jsx"));
const CircularManagementPage = lazy(() => import("./communication/CircularManagementPage.jsx"));
const NoticeBoardPage = lazy(() => import("./communication/NoticeBoardPage.jsx"));
const AutomatedNotificationsPage = lazy(() => import("./communication/AutomatedNotificationsPage.jsx"));
const MessageTemplatesPage = lazy(() => import("./communication/MessageTemplatesPage.jsx"));
const CommunicationHistoryPage = lazy(() => import("./communication/CommunicationHistoryPage.jsx"));
const CommunicationSettingsPage = lazy(() => import("./communication/CommunicationSettingsPage.jsx"));
// Module 11 — HRMS
const StaffDirectoryPage = lazy(() => import("./hrms/staff/StaffDirectoryPage.jsx"));
const StaffProfilePage = lazy(() => import("./hrms/staff/StaffProfilePage.jsx"));
const AddStaffPage = lazy(() => import("./hrms/staff/AddStaffPage.jsx"));
const DepartmentDesignationPage = lazy(() => import("./hrms/staff/DepartmentDesignationPage.jsx"));
const StaffDailyAttendancePage = lazy(() => import("./hrms/attendance/StaffDailyAttendancePage.jsx"));
const StaffAttendanceReportsPage = lazy(() => import("./hrms/attendance/StaffAttendanceReportsPage.jsx"));
const LeavePoliciesPage = lazy(() => import("./hrms/leave/LeavePoliciesPage.jsx"));
const LeaveApplicationPage = lazy(() => import("./hrms/leave/LeaveApplicationPage.jsx"));
const LeaveApprovalPage = lazy(() => import("./hrms/leave/LeaveApprovalPage.jsx"));
const LeaveBalancePage = lazy(() => import("./hrms/leave/LeaveBalancePage.jsx"));
const SalaryStructurePage = lazy(() => import("./hrms/payroll/SalaryStructurePage.jsx"));
const AllowancesDeductionsPage = lazy(() => import("./hrms/payroll/AllowancesDeductionsPage.jsx"));
const PayrollProcessingPage = lazy(() => import("./hrms/payroll/PayrollProcessingPage.jsx"));
const SalarySlipsPage = lazy(() => import("./hrms/payroll/SalarySlipsPage.jsx"));
const LoanAdvancePage = lazy(() => import("./hrms/payroll/LoanAdvancePage.jsx"));
const StatutoryDeductionsPage = lazy(() => import("./hrms/payroll/StatutoryDeductionsPage.jsx"));
const PerformanceEvaluationPage = lazy(() => import("./hrms/PerformanceEvaluationPage.jsx"));
const VacancyManagementPage = lazy(() => import("./hrms/recruitment/VacancyManagementPage.jsx"));
const CandidateApplicationsPage = lazy(() => import("./hrms/recruitment/CandidateApplicationsPage.jsx"));
const InterviewSelectionPage = lazy(() => import("./hrms/recruitment/InterviewSelectionPage.jsx"));
const StaffOnboardingPage = lazy(() => import("./hrms/recruitment/StaffOnboardingPage.jsx"));
const StaffExitManagementPage = lazy(() => import("./hrms/StaffExitManagementPage.jsx"));
const HrReportsPage = lazy(() => import("./hrms/HrReportsPage.jsx"));
// Module — Transport Management
const VehicleManagementPage = lazy(() => import("./transport/VehicleManagementPage.jsx"));
const DriverManagementPage = lazy(() => import("./transport/DriverManagementPage.jsx"));
const AttendantManagementPage = lazy(() => import("./transport/AttendantManagementPage.jsx"));
const RouteManagementPage = lazy(() => import("./transport/RouteManagementPage.jsx"));
const StopManagementPage = lazy(() => import("./transport/StopManagementPage.jsx"));
const StudentTransportAllocationPage = lazy(() => import("./transport/StudentTransportAllocationPage.jsx"));
const TransportFeesPage = lazy(() => import("./transport/TransportFeesPage.jsx"));
const GPSTrackingPage = lazy(() => import("./transport/GPSTrackingPage.jsx"));
const VehicleMaintenancePage = lazy(() => import("./transport/VehicleMaintenancePage.jsx"));
const TransportReportsPage = lazy(() => import("./transport/TransportReportsPage.jsx"));
const DashboardPage = lazy(() => import("./DashboardPage.jsx"));
const SchoolBranchesPage = lazy(() => import("./SchoolBranchesPage.jsx"));
const AcademicYearsPage = lazy(() => import("./AcademicYearsPage.jsx"));
const EnquiriesPage = lazy(() => import("./EnquiriesPage.jsx"));
const NewEnquiryPage = lazy(() => import("./NewEnquiryPage.jsx"));
const EnquiryReportsPage = lazy(() => import("./EnquiryReportsPage.jsx"));
const AdmissionSettingsPage = lazy(() => import("./AdmissionSettingsPage.jsx"));
const ApplicationFormViewPage = lazy(() => import("./ApplicationFormViewPage.jsx"));
const AdminEditStudentPage = lazy(() => import("./AdminEditStudentPage.jsx"));
const OfflineAddStudentPage = lazy(() => import("./OfflineAddStudentPage.jsx"));
const SeatAvailabilityPage = lazy(() => import("./SeatAvailabilityPage.jsx"));
const BulkStudentImportPage = lazy(() => import("./BulkStudentImportPage.jsx"));
const FeeHeadPage = lazy(() => import("./FeeHeadPage.jsx"));
const FeeStructurePage = lazy(() => import("./FeeStructurePage.jsx"));
const LateFeeSetupPage = lazy(() => import("./LateFeeSetupPage.jsx"));
const StudentFeeCollectionPage = lazy(() => import("./StudentFeeCollectionPage.jsx"));
const FeeReceiptManagementPage = lazy(() => import("./FeeReceiptManagementPage.jsx"));
const FeeRemindersPage = lazy(() => import("./FeeRemindersPage.jsx"));
const FeeCollectionReportsPage = lazy(() => import("./FeeCollectionReportsPage.jsx"));
const StudentFeesReportPage = lazy(() => import("./StudentFeesReportPage.jsx"));
const BalanceFeesReportPage = lazy(() => import("./BalanceFeesReportPage.jsx"));
const FeesSummaryReportPage = lazy(() => import("./FeesSummaryReportPage.jsx"));
const FinancialMisReportsPage = lazy(() => import("./FinancialMisReportsPage.jsx"));
const InventoryMasterPage = lazy(() => import("./InventoryMasterPage.jsx"));
const VendorManagementPage = lazy(() => import("./VendorManagementPage.jsx"));
const PurchaseRequisitionPage = lazy(() => import("./PurchaseRequisitionPage.jsx"));
const PurchaseOrdersPage = lazy(() => import("./PurchaseOrdersPage.jsx"));
const GoodsReceiptPage = lazy(() => import("./GoodsReceiptPage.jsx"));
const InventoryOperationsPage = lazy(() => import("./InventoryOperationsPage.jsx"));
const HelpdeskPage = lazy(() => import("./HelpdeskPage.jsx"));
const HealthDashboardPage = lazy(() => import("./health/HealthDashboardPage.jsx"));
const StudentHealthCardPage = lazy(() => import("./health/StudentHealthCardPage.jsx"));
const HealthCheckupsPage = lazy(() => import("./health/HealthCheckupsPage.jsx"));
const IncidentsFirstAidPage = lazy(() => import("./health/IncidentsFirstAidPage.jsx"));
const MedicationRecordsPage = lazy(() => import("./health/MedicationRecordsPage.jsx"));
const SafetyIncidentsPage = lazy(() => import("./health/SafetyIncidentsPage.jsx"));
const EmergencyNotificationsPage = lazy(() => import("./health/EmergencyNotificationsPage.jsx"));
const HealthReportsPage = lazy(() => import("./health/HealthReportsPage.jsx"));
const EventDashboardPage = lazy(() => import("./events/EventDashboardPage.jsx"));
const SchoolCalendarPage = lazy(() => import("./events/SchoolCalendarPage.jsx"));
const EventsListPage = lazy(() => import("./events/EventsListPage.jsx"));
const EventFormPage = lazy(() => import("./events/EventFormPage.jsx"));
const EventDetailsPage = lazy(() => import("./events/EventDetailsPage.jsx"));
const EventRegistrationPage = lazy(() => import("./events/EventRegistrationPage.jsx"));
const EventNotificationsPage = lazy(() => import("./events/EventNotificationsPage.jsx"));
const EventPhotoGalleryPage = lazy(() => import("./events/EventPhotoGalleryPage.jsx"));
const EventReportsPage = lazy(() => import("./events/EventReportsPage.jsx"));
const MisReportsDashboardPage = lazy(() => import("./MisReportsDashboardPage.jsx"));
const MisReportPage = lazy(() => import("./MisReportPage.jsx"));

const VALID_SECTIONS = new Set(["dashboard", "enquiries", "applications", "assessments", "merit-list", "students", "attendance", "certificates", "academics", "learning", "communication", "hrms", "transport", "add-student", "seat-statistics", "bulk-import", "verify", "edit-student", "parent-access", "academic-years", "classes", "schools", "settings", "fee-heads", "fee-structures", "late-fee-setups", "fee-collection", "fee-receipts", "fee-reminders", "fee-collection-reports", "student-fees-report", "balance-fees-report", "fees-summary-report", "financial-mis-reports", "mis-reports-dashboard", "mis-report-student-strength", "mis-report-admission-analysis", "mis-report-attendance-analysis", "mis-report-fee-collection", "mis-report-fee-outstanding", "mis-report-examination-analysis", "mis-report-student-performance", "mis-report-teacher-performance", "mis-report-staff-attendance", "mis-report-transport", "mis-report-inventory", "mis-report-classwise", "mis-report-yearwise", "mis-report-custom-builder", "inventory-dashboard", "inventory-categories", "inventory-items", "inventory-units", "inventory-stores", "inventory-departments", "inventory-vendors", "inventory-requisitions", "inventory-purchase-orders", "inventory-grn", "inventory-stock", "inventory-consumables", "inventory-assets", "inventory-alerts", "inventory-reports", "helpdesk-dashboard", "helpdesk-tickets", "helpdesk-create", "helpdesk-ticket", "helpdesk-ticket-assignment", "helpdesk-department-allocation", "helpdesk-priority-escalation", "helpdesk-response-management", "helpdesk-resolution-tracking", "helpdesk-query-reports", "health-dashboard", "health-cards", "health-checkups", "health-incidents", "health-medications", "health-safety-incidents", "health-emergency-notifications", "health-reports", "event-dashboard", "event-calendar", "events", "event-add", "event-details", "event-registration", "event-notifications", "event-gallery", "event-reports"]);

const INVENTORY_PLACEHOLDERS = {};

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function Button({ children, onClick, variant = "primary", type = "button", disabled = false, className = "" }) {
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={`button button-${variant} ${className}`}>
      {children}
    </button>
  );
}

function Modal({ title, subtitle, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="modal">
        <header className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}

function CheckItem({ done, label, meta }) {
  return (
    <div className="check-item">
      <span className={`check-circle ${done ? "check-done" : ""}`}>{done ? <Check size={12} /> : null}</span>
      <span className="check-copy"><strong>{label}</strong><small>{meta}</small></span>
    </div>
  );
}

function ErrorNotice({ notice }) {
  if (!notice) return null;
  return (
    <div className="alert alert-error">
      <strong>{notice.message}</strong>
      {notice.details?.length > 0 && (
        <ul>{notice.details.map((item, index) => <li key={index}>{item.path ? `${item.path}: ` : ""}{item.message}</li>)}</ul>
      )}
    </div>
  );
}

function ParentAccessPanel() {
  const [guardians, setGuardians] = useState([]);
  const [parents, setParents] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(true);
  const [selected, setSelected] = useState({});

  async function load() {
    setBusy(true);
    try {
      const [family, accounts] = await Promise.all([request("/api/parent-access"), request("/api/parent-users")]);
      setGuardians(family);
      setParents(accounts);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    load();
  }, []);

  async function create(guardian) {
    setError("");
    setNotice("");
    try {
      await request(`/api/guardians/${guardian.id}/portal-access`, { method: "POST", body: JSON.stringify({ mode: "create" }) });
      setNotice(`Portal access provisioned for ${guardian.name}.`);
      await load();
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function link(guardian) {
    const parentUserId = selected[guardian.id];
    if (!parentUserId) return;
    setError("");
    setNotice("");
    try {
      await request(`/api/guardians/${guardian.id}/portal-access`, { method: "POST", body: JSON.stringify({ mode: "link", parentUserId }) });
      setSelected({ ...selected, [guardian.id]: "" });
      setNotice(`Existing account linked to ${guardian.name}.`);
      await load();
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function reset(user) {
    setError("");
    setNotice("");
    try {
      await request(`/api/parent-users/${user.id}/reset-password`, { method: "POST", body: "{}" });
      setNotice("Password reset completed.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  return (
    <section className="content-column">
      <div className="section-head">
        <div>
          <h2>Parent accounts</h2>
          <p>Provision access for legacy guardian records and reset credentials. Student/parent usernames and passwords are never displayed.</p>
        </div>
        <Button variant="secondary" onClick={load}><Activity size={14} />Refresh</Button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="stage-success"><BadgeCheck size={15} />{notice}</div>}
      {busy ? (
        <div className="config-loading"><LoaderCircle className="spin" size={18} />Loading school guardiansâ€¦</div>
      ) : guardians.length ? (
        <div className="school-list">
          {guardians.map((guardian) => (
            <article key={guardian.id} className="school-card">
              <div className="school-monogram">{guardian.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</div>
              <div className="school-info">
                <div className="school-title"><h3>{guardian.name}</h3></div>
                <p>{guardian.applications.length} linked application(s) Â· {guardian.phone || "No phone"}</p>
                <div className="school-mini-stats">
                  {guardian.applications.map((application) => <span key={application.id}><strong>{application.applicantName}</strong> Â· {application.status}</span>)}
                </div>
                {guardian.parentUsers.map((user) => (
                  <div className="school-mini-stats" key={user.id}>
                    <span><strong>Linked login</strong> Â· {user.isActive ? "Active" : "Disabled"}</span>
                    <Button variant="secondary" onClick={() => reset(user)}>Reset password</Button>
                  </div>
                ))}
              </div>
              <div className="card-actions">
                {guardian.parentUsers.length === 0 && (
                  <>
                    <Button onClick={() => create(guardian)}><Plus size={14} />Provision login</Button>
                    {parents.length > 0 && (
                      <>
                        <select aria-label={`Parent account for ${guardian.name}`} value={selected[guardian.id] || ""} onChange={(event) => setSelected({ ...selected, [guardian.id]: event.target.value })}>
                          <option value="">Link existing login</option>
                          {parents.map((parent) => <option value={parent.id} key={parent.id}>Account #{parent.id.slice(-6)}</option>)}
                        </select>
                        <Button variant="secondary" disabled={!selected[guardian.id]} onClick={() => link(guardian)}>Link account</Button>
                      </>
                    )}
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-card"><h3>No guardian records</h3><p>Applications create school scoped guardian records. Legacy records remain unlinked until you provision access here.</p></div>
      )}
    </section>
  );
}

export default function WorkspacePage({
  schools,
  refresh,
  activeSchool,
  activeSchoolId,
  setActiveSchoolId,
  years,
  activeYear,
  activeYearId,
  setActiveYearId,
  classes,
  classYearRecords = [],
  activeClass,
  activeClassId,
  setActiveClassId,
  presenter,
  logout,
}) {
  const { confirm } = useDialog();
  const { section: routeSection, itemId: routeItemId, subId: routeSubId, detailId: routeDetailId } = useParams();
  const navigate = useNavigate();

  const section = VALID_SECTIONS.has(routeSection) ? routeSection : "dashboard";
  const enquirySubpage = section === "enquiries" ? (routeItemId || "") : "";
  const assessmentSubpage = section === "assessments" ? (routeItemId || "") : "";
  const studentSubpage = section === "students" ? (routeItemId || "") : "";
  const attendanceSubpage = section === "attendance" ? (routeItemId || "") : "";
  const certificateSubpage = section === "certificates" ? (routeItemId || "") : "";
  const academicSubpage = section === "academics" ? (routeItemId || "") : "";
  const academicSubId = section === "academics" ? (routeSubId || "") : "";
  const learningSubpage = section === "learning" ? (routeItemId || "") : "";
  const learningSubId = section === "learning" ? (routeSubId || "") : "";
  const communicationSubpage = section === "communication" ? (routeItemId || "") : "";
  const hrmsSubpage = section === "hrms" ? (routeItemId || "") : "";
  const hrmsSubId = section === "hrms" ? (routeSubId || "") : "";
  const transportSubpage = section === "transport" ? (routeItemId || "") : "";
  const activeNavSection =
    section === "verify" || section === "edit-student"
      ? "applications"
      : section === "event-add" || section === "event-details"
      ? "events"
      : section === "enquiries"
      ? `enquiries/${enquirySubpage === "new" || enquirySubpage === "reports" ? enquirySubpage : "manage"}`
      : section === "assessments"
      ? `assessments/${
          assessmentSubpage === "assign-slot" || assessmentSubpage === "reports"
            ? assessmentSubpage
            : assessmentSubpage === "marks-entry" || assessmentSubpage === "results"
            ? "marks-entry"
            : "create-slot"
        }`
      : section === "students"
      ? studentSubpage === "id-cards"
        ? routeSubId === "formats"
          ? "students/id-cards/formats"
          : routeSubId === "designer"
          ? "students/id-cards/designer"
          : "students/id-cards"
        : studentSubpage && ["allocation", "house-club", "promotion-transfer", "profile-export", "reports"].includes(studentSubpage)
        ? `students/${studentSubpage}`
        : "students"
      : section === "attendance"
      ? `attendance/${
          ["daily", "period-wise", "rfid", "notifications", "leave", "reports", "analysis"].includes(attendanceSubpage)
            ? attendanceSubpage
            : "daily"
        }`
      : section === "certificates"
      ? `certificates/${
          ["bonafide", "leaving", "transfer", "character", "templates", "design-editor", "documents", "history"].includes(certificateSubpage)
            ? certificateSubpage
            : "bonafide"
        }`
      : section === "academics"
      ? academicSubpage === "timetable" && ["create", "class", "teacher", "substitution"].includes(academicSubId)
        ? `academics/timetable/${academicSubId}`
        : `academics/${
            ["subjects", "teacher-allocation", "planning", "syllabus", "lesson-planning", "work-diary", "assignments", "quizzes", "submissions", "calendar", "reports"].includes(academicSubpage)
              ? academicSubpage
              : "subjects"
          }`
      : section === "learning"
      ? learningSubpage === "content" && ["add", "manage"].includes(learningSubId)
        ? `learning/content/${learningSubId}`
        : learningSubpage === "ai" && ["generate", "history"].includes(learningSubId)
        ? `learning/ai/${learningSubId}`
        : "learning/reports"
      : section === "communication"
      ? ["send", "circulars", "notice-board", "automation", "templates", "history", "settings"].includes(communicationSubpage)
        ? `communication/${communicationSubpage}`
        : "communication/send"
      : section === "hrms"
      ? hrmsSubId
        ? `hrms/${hrmsSubpage}/${hrmsSubId}`
        : hrmsSubpage
        ? `hrms/${hrmsSubpage}`
        : "hrms/staff"
      : section === "transport"
      ? transportSubpage
        ? `transport/${transportSubpage}`
        : "transport/vehicles"
      : section;
  const [healthNavState, setHealthNavState] = useState({ target: "", openAdd: false, prefillName: "", nonce: 0 });
  const handleHealthNavigate = (target, opts = {}) => {
    setHealthNavState({
      target,
      openAdd: Boolean(opts?.openAdd || opts?.openForm),
      prefillName: String(opts?.prefillName || ""),
      nonce: Date.now(),
    });
    navigate(`/workspace/${target}`);
  };
  const handleAddNewStudentFromHealth = (prefillName = "") => {
    handleHealthNavigate("health-cards", { openAdd: true, prefillName });
  };
  const [eventNavState, setEventNavState] = useState({ eventId: "", prefillDate: "", returnTo: "events", nonce: 0 });
  const openEventAdd = (prefillDate = "", returnTo = "events") => {
    setEventNavState({ eventId: "", prefillDate: String(prefillDate || ""), returnTo, nonce: Date.now() });
    navigate("/workspace/event-add");
  };
  const openEventEdit = (eventId, returnTo = "events") => {
    setEventNavState({ eventId: String(eventId || ""), prefillDate: "", returnTo, nonce: Date.now() });
    navigate("/workspace/event-add");
  };
  const openEventDetails = (eventId, returnTo = "events") => {
    setEventNavState({ eventId: String(eventId || ""), prefillDate: "", returnTo, nonce: Date.now() });
    navigate(`/workspace/event-details/${encodeURIComponent(eventId)}`);
  };
  const openEventRegistrationFor = (eventId = "") => {
    setEventNavState({ eventId: String(eventId || ""), prefillDate: "", returnTo: "event-registration", nonce: Date.now() });
    navigate("/workspace/event-registration");
  };
  const openEventNotificationsFor = (eventId = "") => {
    setEventNavState({ eventId: String(eventId || ""), prefillDate: "", returnTo: "event-notifications", nonce: Date.now() });
    navigate("/workspace/event-notifications");
  };
  const openEventGalleryFor = (eventId = "") => {
    setEventNavState({ eventId: String(eventId || ""), prefillDate: "", returnTo: "event-gallery", nonce: Date.now() });
    navigate("/workspace/event-gallery");
  };
  const setSection = (nextSection) => {
    setHealthNavState({ target: "", openAdd: false, prefillName: "", nonce: 0 });
    if (
      String(nextSection || "").startsWith("enquiries/") ||
      String(nextSection || "").startsWith("assessments/") ||
      String(nextSection || "").startsWith("students/") ||
      String(nextSection || "").startsWith("attendance/") ||
      String(nextSection || "").startsWith("certificates/") ||
      String(nextSection || "").startsWith("academics/") ||
      String(nextSection || "").startsWith("learning/") ||
      String(nextSection || "").startsWith("communication/") ||
      String(nextSection || "").startsWith("hrms/") ||
      String(nextSection || "").startsWith("transport/")
    ) {
      navigate(`/workspace/${nextSection}`);
      return;
    }
    const target = VALID_SECTIONS.has(nextSection) ? nextSection : "dashboard";
    navigate(`/workspace/${target}`);
  };

  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState(null);
  const [configBusy, setConfigBusy] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [fieldText, setFieldText] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [schoolForm, setSchoolForm] = useState({ name: "", slug: "", logoPath: "" });
  const [yearForm, setYearForm] = useState({ name: "", startsOn: "", endsOn: "", isActive: false });
  const [classForm, setClassForm] = useState({ name: "", sortOrder: 0 });
  const [sectionForm, setSectionForm] = useState({ name: "", seatLimit: "" });
  const [schoolEdit, setSchoolEdit] = useState(false);
  const [yearEditId, setYearEditId] = useState("");
  const [classEditId, setClassEditId] = useState("");
  const [sectionEditId, setSectionEditId] = useState("");
  const [toast, setToast] = useState("");

  const yearKey = activeSchoolId && activeYearId && activeClassId ? `${activeSchoolId}:${activeYearId}:${activeClassId}` : "";
  useEffect(() => {
    if (!yearKey) {
      setConfig(null);
      setConfigLoaded(false);
      return;
    }
    let alive = true;
    setConfigBusy(true);
    setConfigLoaded(false);
    request(`/api/schools/${activeSchoolId}/admission-config?yearId=${activeYearId}&classId=${activeClassId}`)
      .then((value) => {
        if (alive) {
          setConfig(
            value
              ? {
                  ...value,
                  admissionFee: Number(value.admissionFee),
                  formFee: Number(value.formFee || 0),
                  examMaximumScore: value.examMaximumScore === null ? null : Number(value.examMaximumScore),
                }
              : { requiredFields: [], documentTypes: [], entranceExamEnabled: false, examMaximumScore: null, interviewEnabled: false, interviewRequired: false, admissionFee: 0, formFee: 0 }
          );
          setFieldText((value?.requiredFields || []).join(", "));
          setDocumentText((value?.documentTypes || []).join(", "));
          setConfigLoaded(true);
        }
      })
      .catch((e) => {
        if (alive) {
          setNotice({ message: e.message });
          setConfigLoaded(true);
        }
      })
      .finally(() => alive && setConfigBusy(false));
    return () => {
      alive = false;
    };
  }, [yearKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  function showToast(message) {
    setToast(message);
  }

  async function runSave(fn, success) {
    setSaving(true);
    setNotice(null);
    try {
      await fn();
      await refresh();
      if (success) showToast(success);
      setModal(null);
    } catch (e) {
      setNotice({ message: e.message, details: e.details || [] });
    } finally {
      setSaving(false);
    }
  }

  function openSchool(edit = false) {
    setSchoolEdit(edit);
    setSchoolForm(edit && activeSchool ? { name: activeSchool.name, slug: activeSchool.slug, logoPath: activeSchool.logoPath || "" } : { name: "", slug: "", logoPath: "" });
    setNotice(null);
    setModal("school");
  }
  function openYear(year = null) {
    setYearEditId(year?.id || "");
    setYearForm(year ? { name: year.name, startsOn: dateInput(year.startsOn), endsOn: dateInput(year.endsOn), isActive: year.isActive } : { name: "", startsOn: "", endsOn: "", isActive: false });
    setNotice(null);
    setModal("year");
  }
  function openClass(item = null) {
    setClassEditId(item?.id || "");
    setClassForm(item ? { name: item.name, sortOrder: item.sortOrder } : { name: "", sortOrder: 0 });
    setNotice(null);
    setModal("class");
  }
  function openSection(item = null) {
    setSectionEditId(item?.id || "");
    setSectionForm(item ? { name: item.name, seatLimit: item.seatLimit } : { name: "", seatLimit: "" });
    setNotice(null);
    setModal("section");
  }

  const selectedCount = classes.reduce((n, c) => n + c.sections.length, 0);
  const hasConfig = schools.some((s) => s.hasAdmissionConfig) || Boolean(config?.id);
  const doneMilestones = Number(schools.length > 0) + Number(schools.some((s) => s.years.length)) + Number(schools.some((s) => s.classes.length)) + Number(hasConfig);

  async function saveConfig(e) {
    e.preventDefault();
    if (!config) return;
    setConfigBusy(true);
    setNotice(null);
    const body = {
      ...config,
      requiredFields: fieldText.split(",").map((v) => v.trim()).filter(Boolean),
      documentTypes: documentText.split(",").map((v) => v.trim()).filter(Boolean),
      examMaximumScore: config.examMaximumScore === "" || config.examMaximumScore === null ? null : Number(config.examMaximumScore),
      admissionFee: Number(config.admissionFee),
      formFee: Number(config.formFee),
    };
    try {
      const saved = await request(`/api/schools/${activeSchoolId}/admission-config?yearId=${activeYearId}&classId=${activeClassId}`, {
        method: "PUT",
        body: JSON.stringify(body),
      });
      setConfig({
        ...saved,
        admissionFee: Number(saved.admissionFee),
        formFee: Number(saved.formFee || 0),
        examMaximumScore: saved.examMaximumScore === null ? null : Number(saved.examMaximumScore),
      });
      setConfigLoaded(true);
      await refresh();
      showToast("Admission rules saved");
    } catch (e) {
      setNotice({ message: e.message, details: e.details || [] });
    } finally {
      setConfigBusy(false);
    }
  }

  async function archive(url, label) {
    const ok = await confirm({
      title: `Archive ${label}`,
      message: `Archive this ${label}? It will disappear from active choices while existing links are preserved.`,
      confirmLabel: "Archive",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await request(url, { method: "PATCH", body: "{}" });
      await refresh();
      showToast(`${label[0].toUpperCase()}${label.slice(1)} archived`);
    } catch (e) {
      showToast(e.message);
    }
  }

  const navGroups = getAuthorizedNavGroups(presenter?.role);

  const [schoolInfo, setSchoolInfo] = useState(() => ({ ...MOCK_SCHOOL }));
  const [branches, setBranches] = useState(() => MOCK_BRANCHES.map((b) => ({ ...b })));
  const [activeBranchId, setActiveBranchId] = useState(() => {
    const def = MOCK_BRANCHES.find((b) => b.isDefault && b.status === "ACTIVE") || MOCK_BRANCHES.find((b) => b.status === "ACTIVE");
    return def?.id || "";
  });
  const [academicYears, setAcademicYears] = useState(() => years.length ? years.map((y) => ({ ...y, startDate: dateInput(y.startsOn || y.startDate), endDate: dateInput(y.endsOn || y.endDate), branchId: "ALL" })) : MOCK_ACADEMIC_YEARS.map((y) => ({ ...y })));
  const [selectedYearId, setSelectedYearId] = useState(() => {
    const def = MOCK_ACADEMIC_YEARS.find((y) => y.isActive && !y.isArchived) || MOCK_ACADEMIC_YEARS.find((y) => !y.isArchived);
    return def?.id || "";
  });
  const [enquiries, setEnquiries] = useState(() => MOCK_ENQUIRIES.map((e) => ({ ...e })));

  useEffect(() => {
    if (years.length) setAcademicYears(years.map((year) => ({ ...year, startDate: dateInput(year.startsOn || year.startDate), endDate: dateInput(year.endsOn || year.endDate), branchId: "ALL" })));
  }, [years]);

  const activeBranch = branches.find((b) => b.id === activeBranchId && b.status === "ACTIVE")
    || branches.find((b) => b.isDefault && b.status === "ACTIVE")
    || branches.find((b) => b.status === "ACTIVE")
    || null;

  const visibleHeaderYears = getApplicableAcademicYears(academicYears, activeBranch?.id || "");
  const viewedYear = resolveViewedYear(academicYears, selectedYearId, activeBranch?.id || "");
  const transportScope = { schoolId: activeSchool?.id || "school-default", branchId: activeBranch?.id || "branch-default", branchName: activeBranch?.name || "Main Campus", academicYearId: viewedYear?.id || selectedYearId || "year-default" };
  const { data: transportData } = useTransportData(transportScope);

  // When active academic year or branch changes so the currently viewed year is no longer valid, auto-resolve to the applicable active year
  useEffect(() => {
    if (!viewedYear && visibleHeaderYears.length > 0) {
      setSelectedYearId(visibleHeaderYears[0].id);
    } else if (viewedYear && viewedYear.id !== selectedYearId) {
      setSelectedYearId(viewedYear.id);
    }
  }, [activeBranch?.id, academicYears]);

  // Keep header academic year synced when an academic year is newly activated
  const handleUpdateAcademicYears = (updater) => {
    const previous = academicYears;
    const next = typeof updater === "function" ? updater(previous) : updater;
    setAcademicYears(next);
    const prevActive = resolveApplicableActiveYear(previous, activeBranch?.id || "");
    const nextActive = resolveApplicableActiveYear(next, activeBranch?.id || "");
    if (nextActive && nextActive.id !== prevActive?.id) setSelectedYearId(nextActive.id);
    (async () => {
      for (const year of next) {
        const before = previous.find((item) => item.id === year.id);
        const body = { name: year.name, startsOn: year.startDate, endsOn: year.endDate, isActive: Boolean(year.isActive) };
        if (!before) {
          await request(`/api/schools/${activeSchoolId}/years`, { method: "POST", body: JSON.stringify(body) });
          continue;
        }
        if (before.isArchived !== year.isArchived && year.isArchived) {
          await request(`/api/years/${year.id}/archive`, { method: "PATCH", body: "{}" });
          continue;
        }
        if (before.isArchived && !year.isArchived) await request(`/api/years/${year.id}/restore`, { method: "PATCH", body: "{}" });
        if (before.name !== year.name || before.startDate !== year.startDate || before.endDate !== year.endDate || before.isActive !== year.isActive) {
          await request(`/api/years/${year.id}`, { method: "PATCH", body: JSON.stringify(body) });
        }
      }
      await refresh();
    })().catch((error) => {
      setAcademicYears(previous);
      setNotice({ message: `Academic year was not saved: ${error.message}` });
    });
  };

  const handleImportExistingYears = async () => {
    const result = await request("/api/master-data/import", { method: "POST", body: JSON.stringify({ years: academicYears.map((year) => ({ name: year.name, startDate: year.startDate || year.startsOn?.slice(0, 10), endDate: year.endDate || year.endsOn?.slice(0, 10), isActive: Boolean(year.isActive), isArchived: Boolean(year.isArchived) })) }) });
    await refresh();
    return result;
  };

  const headerSchool = {
    ...(activeSchool || {}),
    name: schoolInfo.name || activeSchool?.name || "PowerStudent ERP",
    logoUrl: schoolInfo.logoUrl || activeSchool?.logoPath || "",
    logoPath: schoolInfo.logoUrl || activeSchool?.logoPath || "",
  };

  return (
    <AppShell
      navGroups={navGroups}
      activeSection={activeNavSection}
      onSelectSection={setSection}
      activeSchool={headerSchool}
      schools={schools}
      activeSchoolId={activeSchoolId}
      onChangeSchool={setActiveSchoolId}
      branches={branches}
      activeBranchId={activeBranchId}
      onChangeBranch={setActiveBranchId}
      years={visibleHeaderYears}
      activeYearId={viewedYear?.id || selectedYearId}
      onChangeYear={setSelectedYearId}
      user={presenter}
      onLogout={logout}
    >
      <div key={section}>
        {["classes", "parent-access"].includes(section) && (
          <div className="page-heading" style={{ marginBottom: 22 }}>
            <div>
              <h1>
                {section === "classes" ? "Classes & sections" : "Parent accounts"}
              </h1>
              <p>
                {section === "classes"
                  ? "Configure classes, sections, and seat capacities in one place."
                  : "Provision or link parent portal logins and reset passwords."}
              </p>
            </div>
          </div>
        )}

        <ToastNotification message={toast} onClose={() => setToast("")} />

        {section === "dashboard" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <DashboardPage />
          </Suspense>
        ) : section === "applications" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <ApplicationsPage />
          </Suspense>
        ) : section === "assessments" ? (
          !assessmentSubpage ? (
            <Navigate to="/workspace/assessments/create-slot" replace />
          ) : assessmentSubpage === "assign-slot" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <AssessmentAssignSlotPage />
            </Suspense>
          ) : assessmentSubpage === "reports" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <AssessmentReportsPage />
            </Suspense>
          ) : assessmentSubpage === "marks-entry" || assessmentSubpage === "results" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <AssessmentsPage routeSlotId={routeSubId || ""} />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <AssessmentCreateSlotPage
                activeBranchName={activeBranch?.name || "Main Campus"}
                activeYearName={viewedYear?.name || "2026-2027"}
              />
            </Suspense>
          )
        ) : section === "merit-list" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <MeritListPage />
          </Suspense>
        ) : section === "students" ? (
          !studentSubpage ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <StudentDirectoryPage activeBranch={activeBranch} activeYear={viewedYear} />
            </Suspense>
          ) : studentSubpage === "allocation" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <ClassSectionAllocationPage activeBranch={activeBranch} activeYear={viewedYear} />
            </Suspense>
          ) : studentSubpage === "house-club" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <HouseClubAllocationPage activeBranch={activeBranch} activeYear={viewedYear} />
            </Suspense>
          ) : studentSubpage === "promotion-transfer" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <PromotionTransferPage
                activeBranch={activeBranch}
                activeYear={viewedYear}
                branches={branches}
                academicYears={academicYears}
              />
            </Suspense>
          ) : studentSubpage === "id-cards" ? (
            routeSubId === "formats" ? (
              <Suspense fallback={<LoadingSkeleton rows={5} />}>
                <IdFormatPage
                  activeSchool={headerSchool}
                  activeBranch={activeBranch}
                  activeYear={viewedYear}
                />
              </Suspense>
            ) : routeSubId === "designer" ? (
              <Suspense fallback={<LoadingSkeleton rows={5} />}>
                <IdCardDesignEditorPage
                  activeSchool={headerSchool}
                  activeBranch={activeBranch}
                  activeYear={viewedYear}
                />
              </Suspense>
            ) : (
              <Suspense fallback={<LoadingSkeleton rows={5} />}>
                <IdCardGenerationPage
                  activeSchool={headerSchool}
                  activeBranch={activeBranch}
                  activeYear={viewedYear}
                />
              </Suspense>
            )
          ) : studentSubpage === "profile-export" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <StudentReportsPage
                profileExportMode
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                branches={branches}
                academicYears={academicYears}
              />
            </Suspense>
          ) : studentSubpage === "reports" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <StudentReportsPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                branches={branches}
                academicYears={academicYears}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <SisPlaceholderPage subpage={studentSubpage} studentId={routeSubId || ""} />
            </Suspense>
          )
        ) : section === "attendance" ? (
          !attendanceSubpage ? (
            <Navigate to="/workspace/attendance/daily" replace />
          ) : attendanceSubpage === "period-wise" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <PeriodWiseAttendancePage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
              />
            </Suspense>
          ) : attendanceSubpage === "rfid" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <RfidAttendancePage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
              />
            </Suspense>
          ) : attendanceSubpage === "notifications" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <AbsenteeNotificationsPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
              />
            </Suspense>
          ) : attendanceSubpage === "leave" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <LeaveManagementPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                user={presenter}
              />
            </Suspense>
          ) : attendanceSubpage === "correction-approval" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <CorrectionApprovalPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                user={presenter}
              />
            </Suspense>
          ) : attendanceSubpage === "reports" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <AttendanceReportsPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={academicYears}
              />
            </Suspense>
          ) : attendanceSubpage === "analysis" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <AttendanceAnalysisPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={academicYears}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <DailyAttendancePage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
              />
            </Suspense>
          )
        ) : section === "certificates" ? (
          !certificateSubpage ? (
            <Navigate to="/workspace/certificates/bonafide" replace />
          ) : certificateSubpage === "leaving" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <LeavingCertificatePage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                user={presenter}
              />
            </Suspense>
          ) : certificateSubpage === "transfer" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <TransferCertificatePage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                user={presenter}
              />
            </Suspense>
          ) : certificateSubpage === "character" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <CharacterCertificatePage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                user={presenter}
              />
            </Suspense>
          ) : certificateSubpage === "templates" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <CertificateTemplatesPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                user={presenter}
              />
            </Suspense>
          ) : certificateSubpage === "design-editor" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <CertificateDesignEditorPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
              />
            </Suspense>
          ) : certificateSubpage === "documents" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <DocumentRepositoryPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : certificateSubpage === "history" ? (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <CertificateHistoryPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={3} />}>
              <BonafideCertificatePage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          )
        ) : section === "academics" ? (
          academicSubpage === "teacher-allocation" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <SubjectTeacherAllocationPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
              />
            </Suspense>
          ) : academicSubpage === "timetable" ? (
            academicSubId === "class" ? (
              <Suspense fallback={<LoadingSkeleton rows={2} />}>
                <ClassTimetablePage
                  activeSchool={headerSchool}
                  activeBranch={activeBranch}
                  activeYear={viewedYear}
                  academicYears={visibleHeaderYears}
                />
              </Suspense>
            ) : academicSubId === "teacher" ? (
              <Suspense fallback={<LoadingSkeleton rows={2} />}>
                <TeacherTimetablePage
                  activeSchool={headerSchool}
                  activeBranch={activeBranch}
                  activeYear={viewedYear}
                  academicYears={visibleHeaderYears}
                />
              </Suspense>
            ) : academicSubId === "substitution" ? (
              <Suspense fallback={<LoadingSkeleton rows={2} />}>
                <SubstitutionManagementPage
                  activeSchool={headerSchool}
                  activeBranch={activeBranch}
                  activeYear={viewedYear}
                  user={presenter}
                />
              </Suspense>
            ) : (
              <Suspense fallback={<LoadingSkeleton rows={2} />}>
                <CreateTimetablePage
                  activeSchool={headerSchool}
                  activeBranch={activeBranch}
                  activeYear={viewedYear}
                  user={presenter}
                />
              </Suspense>
            )
          ) : academicSubpage === "planning" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <AcademicPlanningPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "syllabus" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <SyllabusPlanningPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "lesson-planning" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <LessonPlanningPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "work-diary" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <TeacherWorkDiaryPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "assignments" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <AssignmentsPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "quizzes" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <QuizzesPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "submissions" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <SubmissionsEvaluationPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "calendar" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <AcademicCalendarPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
              />
            </Suspense>
          ) : academicSubpage === "reports" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <AcademicReportsPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <SubjectManagementPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
              />
            </Suspense>
          )
        ) : section === "learning" ? (
          learningSubpage === "content" && learningSubId === "add" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <AddContentPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
                permissions={presenter?.permissions || null}
              />
            </Suspense>
          ) : learningSubpage === "content" && learningSubId === "manage" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <ManageContentPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
                permissions={presenter?.permissions || null}
              />
            </Suspense>
          ) : learningSubpage === "ai" && learningSubId === "generate" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <GenerateContentPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
                permissions={presenter?.permissions || null}
              />
            </Suspense>
          ) : learningSubpage === "ai" && learningSubId === "history" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <GeneratedContentHistoryPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
                permissions={presenter?.permissions || null}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <LearningReportsPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                activeYear={viewedYear}
                academicYears={visibleHeaderYears}
                user={presenter}
                permissions={presenter?.permissions || null}
              />
            </Suspense>
          )
        ) : section === "communication" ? (
          communicationSubpage === "circulars" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <CircularManagementPage activeSchool={headerSchool} activeBranch={activeBranch} activeYear={viewedYear} academicYears={visibleHeaderYears} user={presenter} permissions={presenter?.permissions || null} />
            </Suspense>
          ) : communicationSubpage === "notice-board" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <NoticeBoardPage activeSchool={headerSchool} activeBranch={activeBranch} activeYear={viewedYear} academicYears={visibleHeaderYears} user={presenter} permissions={presenter?.permissions || null} />
            </Suspense>
          ) : communicationSubpage === "automation" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <AutomatedNotificationsPage activeSchool={headerSchool} activeBranch={activeBranch} activeYear={viewedYear} academicYears={visibleHeaderYears} user={presenter} permissions={presenter?.permissions || null} />
            </Suspense>
          ) : communicationSubpage === "templates" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <MessageTemplatesPage activeSchool={headerSchool} activeBranch={activeBranch} activeYear={viewedYear} academicYears={visibleHeaderYears} user={presenter} permissions={presenter?.permissions || null} />
            </Suspense>
          ) : communicationSubpage === "history" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <CommunicationHistoryPage activeSchool={headerSchool} activeBranch={activeBranch} activeYear={viewedYear} academicYears={visibleHeaderYears} user={presenter} permissions={presenter?.permissions || null} />
            </Suspense>
          ) : communicationSubpage === "settings" ? (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <CommunicationSettingsPage activeSchool={headerSchool} activeBranch={activeBranch} activeYear={viewedYear} academicYears={visibleHeaderYears} user={presenter} permissions={presenter?.permissions || null} />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={2} />}>
              <SendNotificationPage activeSchool={headerSchool} activeBranch={activeBranch} activeYear={viewedYear} academicYears={visibleHeaderYears} user={presenter} permissions={presenter?.permissions || null} />
            </Suspense>
          )
        ) : section === "hrms" ? (
          (() => {
            const hrmsProps = { activeSchool: headerSchool, activeBranch, activeYear: viewedYear, academicYears: visibleHeaderYears, user: presenter, permissions: presenter?.permissions || null };
            if (hrmsSubpage === "staff" && hrmsSubId === "profile" && routeDetailId) {
              return (
                <Suspense fallback={<LoadingSkeleton rows={2} />}>
                  <StaffProfilePage staffId={decodeURIComponent(routeDetailId)} {...hrmsProps} />
                </Suspense>
              );
            }
            if (hrmsSubpage === "staff" && hrmsSubId === "edit" && routeDetailId) {
              return (
                <Suspense fallback={<LoadingSkeleton rows={2} />}>
                  <AddStaffPage editId={decodeURIComponent(routeDetailId)} {...hrmsProps} />
                </Suspense>
              );
            }
            const hrmsKey = hrmsSubId ? `${hrmsSubpage}/${hrmsSubId}` : hrmsSubpage;
            const HrmsMap = {
              "staff": StaffDirectoryPage,
              "staff/add": AddStaffPage,
              "departments": DepartmentDesignationPage,
              "attendance/daily": StaffDailyAttendancePage,
              "attendance/reports": StaffAttendanceReportsPage,
              "leave/policies": LeavePoliciesPage,
              "leave/applications": LeaveApplicationPage,
              "leave/approval": LeaveApprovalPage,
              "leave/balance": LeaveBalancePage,
              "payroll/salary-structure": SalaryStructurePage,
              "payroll/components": AllowancesDeductionsPage,
              "payroll/processing": PayrollProcessingPage,
              "payroll/salary-slips": SalarySlipsPage,
              "payroll/loans": LoanAdvancePage,
              "payroll/statutory": StatutoryDeductionsPage,
              "performance": PerformanceEvaluationPage,
              "recruitment/vacancies": VacancyManagementPage,
              "recruitment/applications": CandidateApplicationsPage,
              "recruitment/interviews": InterviewSelectionPage,
              "recruitment/onboarding": StaffOnboardingPage,
              "exit": StaffExitManagementPage,
              "reports": HrReportsPage,
            };
            const HrmsComponent = HrmsMap[hrmsKey] || StaffDirectoryPage;
            return (
              <Suspense fallback={<LoadingSkeleton rows={2} />}>
                <HrmsComponent {...hrmsProps} />
              </Suspense>
            );
          })()
        ) : section === "transport" ? (
          (() => {
            const transportProps = {
              activeSchool,
              activeBranch,
              branches,
              activeYear: viewedYear,
              academicYears: visibleHeaderYears,
              user: presenter,
              permissions: null,
              ...transportData,
              routeRecords: transportData.routes,
              allStops: transportData.stops,
              onVehiclesChange: (update) => updateTransportCollection(transportScope, "vehicles", update),
              onDriversChange: (update) => updateTransportCollection(transportScope, "drivers", update),
              onAttendantsChange: (update) => updateTransportCollection(transportScope, "attendants", update),
              onRoutesChange: (update) => updateTransportCollection(transportScope, "routes", update),
              onStopsChange: (update) => updateTransportCollection(transportScope, "stops", update),
              onAllocationsChange: (update) => updateTransportCollection(transportScope, "allocations", update),
              onFeePlansChange: (update) => updateTransportCollection(transportScope, "feePlans", update),
              onMaintenanceChange: (update) => updateTransportCollection(transportScope, "maintenance", update),
            };
            const TransportMap = {
              vehicles: VehicleManagementPage,
              drivers: DriverManagementPage,
              attendants: AttendantManagementPage,
              routes: RouteManagementPage,
              stops: StopManagementPage,
              "student-allocation": StudentTransportAllocationPage,
              fees: TransportFeesPage,
              "gps-tracking": GPSTrackingPage,
              maintenance: VehicleMaintenancePage,
              reports: TransportReportsPage,
            };
            const TransportComponent = TransportMap[transportSubpage] || VehicleManagementPage;
            return (
              <Suspense fallback={<LoadingSkeleton rows={2} />}>
                <TransportComponent {...transportProps} />
              </Suspense>
            );
          })()
        ) : section === "add-student" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <OfflineAddStudentPage />
          </Suspense>
        ) : section === "seat-statistics" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <SeatAvailabilityPage years={visibleHeaderYears} activeYearId={viewedYear?.id || selectedYearId} activeBranchId={activeBranch?.id || activeBranchId} />
          </Suspense>
        ) : section === "bulk-import" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <BulkStudentImportPage years={visibleHeaderYears} activeYearId={viewedYear?.id || selectedYearId} activeBranchId={activeBranch?.id || activeBranchId} />
          </Suspense>
        ) : section.startsWith("helpdesk-") ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><HelpdeskPage view={section} ticketId={section === "helpdesk-ticket" ? routeItemId : ""} onNavigate={(target, ticketId = "") => navigate(target === "helpdesk-ticket" ? `/workspace/helpdesk-ticket/${ticketId}` : `/workspace/${target}`)} /></Suspense>
        ) : section === "health-dashboard" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><HealthDashboardPage onNavigate={handleHealthNavigate} /></Suspense>
        ) : section === "health-cards" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><StudentHealthCardPage key={healthNavState.target === "health-cards" && healthNavState.openAdd ? `add-${healthNavState.nonce}` : "list"} autoOpenAdd={healthNavState.target === "health-cards" && healthNavState.openAdd} prefillName={healthNavState.target === "health-cards" ? healthNavState.prefillName : ""} academicYears={academicYears} classes={classYearRecords} /></Suspense>
        ) : section === "health-checkups" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><HealthCheckupsPage key={healthNavState.target === "health-checkups" && healthNavState.openAdd ? `add-${healthNavState.nonce}` : "list"} autoOpenAdd={healthNavState.target === "health-checkups" && healthNavState.openAdd} onAddNewStudent={handleAddNewStudentFromHealth} /></Suspense>
        ) : section === "health-incidents" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><IncidentsFirstAidPage key={healthNavState.target === "health-incidents" && healthNavState.openAdd ? `add-${healthNavState.nonce}` : "list"} autoOpenAdd={healthNavState.target === "health-incidents" && healthNavState.openAdd} onAddNewStudent={handleAddNewStudentFromHealth} /></Suspense>
        ) : section === "health-medications" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><MedicationRecordsPage key={healthNavState.target === "health-medications" && healthNavState.openAdd ? `add-${healthNavState.nonce}` : "list"} autoOpenAdd={healthNavState.target === "health-medications" && healthNavState.openAdd} onAddNewStudent={handleAddNewStudentFromHealth} /></Suspense>
        ) : section === "health-safety-incidents" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><SafetyIncidentsPage key={healthNavState.target === "health-safety-incidents" && healthNavState.openAdd ? `add-${healthNavState.nonce}` : "list"} autoOpenAdd={healthNavState.target === "health-safety-incidents" && healthNavState.openAdd} /></Suspense>
        ) : section === "health-emergency-notifications" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><EmergencyNotificationsPage key={healthNavState.target === "health-emergency-notifications" && healthNavState.openAdd ? `add-${healthNavState.nonce}` : "list"} autoOpenAdd={healthNavState.target === "health-emergency-notifications" && healthNavState.openAdd} onAddNewStudent={handleAddNewStudentFromHealth} /></Suspense>
        ) : section === "health-reports" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><HealthReportsPage academicYears={academicYears} classes={classYearRecords} /></Suspense>
        ) : section === "event-dashboard" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventDashboardPage
              onAddEvent={(dateStr) => openEventAdd(dateStr, "event-dashboard")}
              onViewEvent={(id) => openEventDetails(id, "event-dashboard")}
              onNavigate={(target) => navigate(`/workspace/${target}`)}
            />
          </Suspense>
        ) : section === "event-calendar" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <SchoolCalendarPage
              onViewEvent={(id) => openEventDetails(id, "event-calendar")}
              onAddEventOnDate={(dateStr) => openEventAdd(dateStr, "event-calendar")}
            />
          </Suspense>
        ) : section === "events" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventsListPage
              onAddEvent={(dateStr) => openEventAdd(dateStr, "events")}
              onViewEvent={(id) => openEventDetails(id, "events")}
              onEditEvent={(id) => openEventEdit(id, "events")}
              onToast={showToast}
            />
          </Suspense>
        ) : section === "event-add" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventFormPage
              key={`ev-form-${eventNavState.nonce}-${eventNavState.eventId || "new"}`}
              editEventId={eventNavState.eventId}
              prefillDate={eventNavState.prefillDate}
              academicYears={academicYears}
              classes={classYearRecords}
              onCancel={() => navigate(`/workspace/${eventNavState.returnTo || "events"}`)}
              onSaved={(savedEvent, message) => {
                showToast(message);
                navigate(`/workspace/${eventNavState.returnTo || "events"}`);
              }}
            />
          </Suspense>
        ) : section === "event-details" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventDetailsPage
              eventId={routeItemId || eventNavState.eventId}
              backLabel={
                eventNavState.returnTo === "event-dashboard"
                  ? "Back to Dashboard"
                  : eventNavState.returnTo === "event-calendar"
                  ? "Back to Calendar"
                  : "Back to Events"
              }
              onBack={() => navigate(`/workspace/${eventNavState.returnTo || "events"}`)}
              onEdit={(ev) => openEventEdit(ev.id, eventNavState.returnTo || "events")}
              onToast={showToast}
              onOpenRegistration={openEventRegistrationFor}
              onOpenNotifications={openEventNotificationsFor}
              onOpenGallery={openEventGalleryFor}
            />
          </Suspense>
        ) : section === "event-registration" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventRegistrationPage
              key={`ev-reg-${eventNavState.nonce}`}
              initialEventFilter={eventNavState.returnTo === "event-registration" ? eventNavState.eventId : ""}
              academicYears={academicYears}
              classes={classYearRecords}
            />
          </Suspense>
        ) : section === "event-notifications" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventNotificationsPage
              key={`ev-ntf-${eventNavState.nonce}`}
              initialEventFilter={eventNavState.returnTo === "event-notifications" ? eventNavState.eventId : ""}
            />
          </Suspense>
        ) : section === "event-gallery" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventPhotoGalleryPage
              key={`ev-gal-${eventNavState.nonce}`}
              initialEventFilter={eventNavState.returnTo === "event-gallery" ? eventNavState.eventId : ""}
            />
          </Suspense>
        ) : section === "event-reports" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <EventReportsPage
              academicYears={academicYears}
              classes={classYearRecords}
            />
          </Suspense>
        ) : section === "inventory-categories" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryMasterPage kind="categories" /></Suspense>
        ) : section === "inventory-items" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryMasterPage kind="items" /></Suspense>
        ) : section === "inventory-units" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryMasterPage kind="units" /></Suspense>
        ) : section === "inventory-stores" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryMasterPage kind="stores" /></Suspense>
        ) : section === "inventory-departments" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryMasterPage kind="departments" /></Suspense>
        ) : section === "inventory-vendors" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><VendorManagementPage /></Suspense>
        ) : section === "inventory-requisitions" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><PurchaseRequisitionPage /></Suspense>
        ) : section === "inventory-purchase-orders" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><PurchaseOrdersPage /></Suspense>
        ) : section === "inventory-grn" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><GoodsReceiptPage /></Suspense>
        ) : section === "inventory-stock" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryOperationsPage kind="stock" /></Suspense>
        ) : section === "inventory-consumables" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryOperationsPage kind="consumables" /></Suspense>
        ) : section === "inventory-assets" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryOperationsPage kind="assets" /></Suspense>
        ) : section === "inventory-alerts" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryOperationsPage kind="alerts" /></Suspense>
        ) : section === "inventory-reports" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryOperationsPage kind="reports" /></Suspense>
        ) : section === "inventory-dashboard" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><InventoryOperationsPage kind="dashboard" /></Suspense>
        ) : section === "mis-reports-dashboard" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><MisReportsDashboardPage onOpenReport={(reportId) => setSection(`mis-report-${reportId}`)} /></Suspense>
        ) : section.startsWith("mis-report-") ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}><MisReportPage reportId={section.slice("mis-report-".length)} years={years} classes={classYearRecords} onBack={() => setSection("mis-reports-dashboard")} /></Suspense>
        ) : INVENTORY_PLACEHOLDERS[section] ? (
          <section className="ps-card" style={{ maxWidth: 760, padding: 24 }}>
            <h1 style={{ margin: "0 0 8px", color: "var(--heading)" }}>{INVENTORY_PLACEHOLDERS[section][0]}</h1>
            <p style={{ margin: 0, color: "var(--text-muted)" }}>{INVENTORY_PLACEHOLDERS[section][1]}</p>
          </section>
        ) : section === "fee-heads" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <FeeHeadPage />
          </Suspense>
        ) : section === "fee-structures" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <FeeStructurePage years={years} classes={classYearRecords} activeYearId={activeYearId} />
          </Suspense>
        ) : section === "late-fee-setups" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <LateFeeSetupPage years={years} classes={classYearRecords} />
          </Suspense>
        ) : section === "fee-collection" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <StudentFeeCollectionPage years={years} classes={classYearRecords} activeYearId={activeYearId} />
          </Suspense>
        ) : section === "fee-receipts" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <FeeReceiptManagementPage years={years} classes={classYearRecords} />
          </Suspense>
        ) : section === "fee-reminders" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <FeeRemindersPage years={years} classes={classYearRecords} />
          </Suspense>
        ) : section === "fee-collection-reports" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <FeeCollectionReportsPage years={years} classes={classYearRecords} />
          </Suspense>
        ) : section === "financial-mis-reports" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <FinancialMisReportsPage years={years} classes={classYearRecords} school={activeSchool} presenter={presenter} />
          </Suspense>
        ) : section === "fees-summary-report" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <FeesSummaryReportPage years={years} classes={classYearRecords} school={activeSchool} presenter={presenter} />
          </Suspense>
        ) : section === "student-fees-report" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <StudentFeesReportPage years={years} classes={classYearRecords} />
          </Suspense>
        ) : section === "balance-fees-report" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <BalanceFeesReportPage years={years} classes={classYearRecords} />
          </Suspense>
        ) : section === "verify" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <ApplicationFormViewPage inWorkspace routeApplicationId={routeItemId || ""} />
          </Suspense>
        ) : section === "edit-student" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <AdminEditStudentPage applicationId={routeItemId || ""} />
          </Suspense>
        ) : section === "schools" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <SchoolBranchesPage
              schoolInfo={schoolInfo}
              onUpdateSchoolInfo={setSchoolInfo}
              branches={branches}
              onUpdateBranches={setBranches}
              activeBranchId={activeBranchId}
              onSwitchBranch={setActiveBranchId}
            />
          </Suspense>
        ) : section === "academic-years" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <AcademicYearsPage
              academicYears={academicYears}
              onUpdateAcademicYears={handleUpdateAcademicYears}
              onImportExistingYears={handleImportExistingYears}
              branches={branches}
              activeBranchId={activeBranch?.id || activeBranchId}
            />
          </Suspense>
        ) : section === "classes" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <ClassManagementPage
              activeSchool={headerSchool}
              years={visibleHeaderYears}
              allAcademicYears={academicYears}
              activeYearId={viewedYear?.id || selectedYearId}
              databaseClasses={classYearRecords}
              onMasterDataImported={refresh}
              branches={branches.filter((b) => b.status === "ACTIVE")}
              activeBranchId={activeBranch?.id || activeBranchId}
            />
          </Suspense>
        ) : section === "parent-access" ? (
          <ParentAccessPanel />
        ) : section === "enquiries" ? (
          !enquirySubpage ? (
            <Navigate to="/workspace/enquiries/manage" replace />
          ) : enquirySubpage === "new" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <NewEnquiryPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                academicYears={academicYears}
                selectedYear={viewedYear}
                classes={MOCK_CLASSES}
                enquiries={enquiries}
                onUpdateEnquiries={setEnquiries}
              />
            </Suspense>
          ) : enquirySubpage === "reports" ? (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <EnquiryReportsPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                branches={branches}
                academicYears={academicYears}
                selectedYear={viewedYear}
                classes={MOCK_CLASSES}
                enquiries={enquiries}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <EnquiriesPage
                activeSchool={headerSchool}
                activeBranch={activeBranch}
                academicYears={academicYears}
                selectedYear={viewedYear}
                classes={MOCK_CLASSES}
                enquiries={enquiries}
                onUpdateEnquiries={setEnquiries}
              />
            </Suspense>
          )
        ) : section === "settings" ? (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <AdmissionSettingsPage
              activeSchool={headerSchool}
              activeBranch={activeBranch}
              academicYears={academicYears}
              selectedYear={viewedYear}
              classes={MOCK_CLASSES}
            />
          </Suspense>
        ) : (
          <div className="setup-grid">
            <section className="content-column">
              {section === "schools" || section === "academic-years" ? (
                <>
                  <div className="section-head"><div><h2>School profile</h2><p>Manage your school branding, academic years, classes and sections.</p></div></div>
                  {schools.length === 0 ? (
                    <div className="empty-card"><div className="empty-icon"><Building2 size={20} /></div><h3>Ask Super Admin to provision a school</h3><p>Schools are created by the Super Admin account.</p></div>
                  ) : (
                    <div className="school-list">
                      {schools.map((school, index) => (
                        <article key={school.id} className={`school-card ${school.id === activeSchoolId ? "school-card-selected" : ""}`}>
                          <div className={`school-monogram monogram-${index % 4}`}>{school.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</div>
                          <div className="school-info">
                            <div className="school-title"><h3>{school.name}</h3>{school.id === activeSchoolId && <span className="active-badge"><Check size={11} />Current</span>}</div>
                            <p><span className="school-slug">/{school.slug}</span>{school.years.length > 0 && <><span className="meta-sep">Â·</span>{school.years.length} academic {school.years.length === 1 ? "year" : "years"}</>}</p>
                            <div className="school-mini-stats"><span><strong>{school.classes.length}</strong> classes</span><span><strong>{school.classes.reduce((n, c) => n + c.sections.length, 0)}</strong> sections</span><span><strong>{school.years.find((y) => y.isActive)?.name || "No active year"}</strong></span></div>
                          </div>
                          <div className="card-actions">
                            <button className="text-action" onClick={() => { setActiveSchoolId(school.id); setActiveYearId(school.years.find((y) => y.isActive)?.id || school.years[0]?.id || ""); }}>Open workspace<ArrowRight size={14} /></button>
                            <button className="icon-button" onClick={() => { setActiveSchoolId(school.id); openSchool(true); }} aria-label={`Edit ${school.name}`}><Settings2 size={16} /></button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                  {activeSchool && (
                    <div className="section-block">
                      <div className="section-head compact">
                        <div><div className="eyebrow">ACADEMIC STRUCTURE</div><h2>{activeSchool.name}</h2><p>Set the school year, classes and seat capacity.</p></div>
                        <Button variant="secondary" onClick={() => openYear()}><Plus size={15} />Add academic year</Button>
                      </div>
                      <div className="structure-grid">
                        <div className="structure-panel">
                          <div className="panel-title"><div className="panel-icon icon-blue"><Layers3 size={16} /></div><div><h3>Academic years</h3><small>School-specific</small></div><span className="count-pill">{years.length}</span></div>
                          {years.length === 0 ? <div className="mini-empty">No academic years yet. Add a year to configure admission rules.</div> : (
                            <div className="record-list">
                              {years.map((year) => (
                                <div className="record-row" key={year.id}>
                                  <span className="record-dot year-dot" />
                                  <div className="record-main"><strong>{year.name}</strong><small>{new Date(year.startsOn).toLocaleDateString(undefined, { month: "short", year: "numeric" })} â€“ {new Date(year.endsOn).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</small></div>
                                  {year.isActive && <span className="active-badge"><Check size={10} />Active</span>}
                                  <button className="row-action" onClick={() => openYear(year)} aria-label={`Edit year ${year.name}`}><Settings2 size={14} /></button>
                                  <button className="row-action row-danger" onClick={() => archive(`/api/years/${year.id}/archive`, "academic year")} aria-label={`Archive year ${year.name}`}><Trash2 size={14} /></button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="structure-panel">
                          <div className="panel-title"><div className="panel-icon icon-violet"><UsersRound size={16} /></div><div><h3>Classes &amp; sections</h3><small>Capacity by section</small></div><span className="count-pill">{selectedCount}</span></div>
                          {classes.length === 0 ? <div className="mini-empty">No classes yet. Create a class to add sections and seat limits.</div> : (
                            <div className="record-list">
                              {classes.map((item) => (
                                <div className="class-row-wrap" key={item.id}>
                                  <div className="record-row class-record">
                                    <span className="record-dot class-dot" />
                                    <div className="record-main"><strong>{item.name}</strong><small>{item.sections.length} {item.sections.length === 1 ? "section" : "sections"}</small></div>
                                    <button className="row-action" onClick={() => openClass(item)} aria-label={`Edit ${item.name}`}><Settings2 size={14} /></button>
                                    <button className="row-action row-danger" onClick={() => archive(`/api/classes/${item.id}/archive`, "class")} aria-label={`Archive ${item.name}`}><Trash2 size={14} /></button>
                                    <button className="small-add" onClick={() => { setActiveClassId(item.id); openSection(); }}><Plus size={13} />Section</button>
                                  </div>
                                  {item.sections.map((sec) => (
                                    <div className="section-row" key={sec.id}>
                                      <span>{sec.name}</span>
                                      <span className="seat-label">{sec.seatLimit} seats</span>
                                      <button className="row-action" onClick={() => { setActiveClassId(item.id); openSection(sec); }} aria-label={`Edit section ${sec.name}`}><Settings2 size={13} /></button>
                                      <button className="row-action row-danger" onClick={() => archive(`/api/sections/${sec.id}/archive`, "section")} aria-label={`Archive section ${sec.name}`}><Trash2 size={13} /></button>
                                    </div>
                                  ))}
                                </div>
                              ))}
                            </div>
                          )}
                          <button className="panel-footer-action" onClick={() => openClass()}><Plus size={14} />Add a class</button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="section-head"><div><h2>Admission rules</h2><p>Rules are scoped to the selected school, year and class. Existing applications keep their saved rules.</p></div></div>
                  {!activeSchool ? (
                    <div className="empty-card"><div className="empty-icon"><Building2 size={20} /></div><h3>Select a school</h3><p>Choose a school from the top bar to edit its admission settings.</p></div>
                  ) : !activeYear ? (
                    <div className="empty-card"><div className="empty-icon"><Layers3 size={20} /></div><h3>Add an academic year</h3><p>Create a year for {activeSchool.name} before editing admission rules.</p><Button onClick={() => { setSection("schools"); openYear(); }}><Plus size={15} />Add academic year</Button></div>
                  ) : classes.length === 0 ? (
                    <div className="empty-card"><div className="empty-icon"><UsersRound size={20} /></div><h3>Add a class first</h3><p>Admission rules are configured per class. Create a class in school setup.</p><Button variant="secondary" onClick={() => setSection("schools")}>Go to school setup<ArrowRight size={15} /></Button></div>
                  ) : (
                    <>
                      <div className="scope-bar">
                        <div className="scope-label"><span className="scope-mark"><SlidersHorizontal size={15} /></span><div><strong>Configuration scope</strong><small>Choose where these rules apply</small></div></div>
                        <div className="scope-selects">
                          <div className="select-control"><span>Academic year</span><select value={activeYearId} onChange={(e) => setActiveYearId(e.target.value)}>{years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</select></div>
                          <div className="select-control"><span>Class</span><select value={activeClassId} onChange={(e) => setActiveClassId(e.target.value)}><option value="">Choose class</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                        </div>
                      </div>
                      {!activeClass ? (
                        <div className="empty-inline">Select a class to load its saved admission rules.</div>
                      ) : configBusy && !configLoaded ? (
                        <div className="config-loading"><LoaderCircle className="spin" size={18} />Loading saved settingsâ€¦</div>
                      ) : !config ? (
                        <div className="alert alert-error">{notice?.message || "Admission settings could not be loaded. Refresh the page and try again."}</div>
                      ) : (
                        <form onSubmit={saveConfig} className="settings-form">
                          <div className="settings-card">
                            <div className="settings-card-head"><div className="panel-icon icon-blue"><FileSliders size={17} /></div><div><h3>Application form</h3><p>Choose extra fields and documents for this class.</p></div></div>
                            <div className="settings-card-body">
                              <Field label="Required application fields" hint="Comma-separated. Standard identity and guardian fields are included in the shared form."><textarea rows="2" value={fieldText} onChange={(e) => setFieldText(e.target.value)} placeholder="Previous school, preferred language, medical note" /></Field>
                              <Field label="Required document types" hint="Applicants will see these items on their document checklist."><textarea rows="2" value={documentText} onChange={(e) => setDocumentText(e.target.value)} placeholder="Birth certificate, transfer certificate" /></Field>
                            </div>
                          </div>
                          <div className="settings-card">
                            <div className="settings-card-head"><div className="panel-icon icon-amber"><BookOpenCheck size={17} /></div><div><h3>Assessments</h3><p>Set entrance exam and interview requirements.</p></div></div>
                            <div className="settings-card-body assessment-settings">
                              <div className="toggle-setting"><div><strong>Entrance examination</strong><small>Enable score-based merit ranking</small></div><button type="button" role="switch" aria-checked={config.entranceExamEnabled} className={`toggle ${config.entranceExamEnabled ? "toggle-on" : ""}`} onClick={() => setConfig({ ...config, entranceExamEnabled: !config.entranceExamEnabled, examMaximumScore: config.entranceExamEnabled ? null : (config.examMaximumScore || 100) })}><span /></button></div>
                              {config.entranceExamEnabled && <Field label="Maximum score"><div className="input-suffix"><input type="number" min="1" step="0.01" value={config.examMaximumScore ?? ""} onChange={(e) => setConfig({ ...config, examMaximumScore: e.target.value === "" ? null : Number(e.target.value) })} /><span>points</span></div></Field>}
                              <div className="toggle-setting"><div><strong>Interview</strong><small>Include an interview step for this class</small></div><button type="button" role="switch" aria-checked={config.interviewEnabled} className={`toggle ${config.interviewEnabled ? "toggle-on" : ""}`} onClick={() => setConfig({ ...config, interviewEnabled: !config.interviewEnabled, interviewRequired: config.interviewEnabled ? false : config.interviewRequired })}><span /></button></div>
                              {config.interviewEnabled && <div className="inline-check"><label className="checkbox-line"><input type="checkbox" checked={config.interviewRequired} onChange={(e) => setConfig({ ...config, interviewRequired: e.target.checked })} /><span>Interview is required before approval</span></label></div>}
                            </div>
                          </div>
                          <div className="settings-card fee-card">
                            <div className="settings-card-head"><div className="panel-icon icon-green"><span className="rupee-mark">â‚¹</span></div><div><h3>Registration and admission fees</h3><p>Set the one-time form fee and the later admission fee separately.</p></div></div>
                            <div className="settings-card-body fee-body">
                              <Field label="Registration form fee"><div className="currency-input"><span>â‚¹</span><input type="number" min="0" step="0.01" value={config.formFee} onChange={(e) => setConfig({ ...config, formFee: e.target.value === "" ? 0 : Number(e.target.value) })} /></div></Field>
                              <Field label="Admission fee"><div className="currency-input"><span>â‚¹</span><input type="number" min="0" step="0.01" value={config.admissionFee} onChange={(e) => setConfig({ ...config, admissionFee: e.target.value === "" ? 0 : Number(e.target.value) })} /></div></Field>
                              <div className="fee-preview"><span>Amount shown at registration</span><strong>{money(config.formFee)}</strong><small>â‚¹0 skips payment and receipt. Existing receipts keep their original amount.</small></div>
                            </div>
                          </div>
                          {notice && <ErrorNotice notice={notice} />}
                          <div className="form-footer">
                            <span><ShieldCheck size={15} /> Changes apply to this school and academic year.</span>
                            <Button type="submit" disabled={configBusy || !activeClass}>{configBusy ? <LoaderCircle className="spin" size={16} /> : <><Check size={15} />Save admission rules</>}</Button>
                          </div>
                        </form>
                      )}
                    </>
                  )}
                </>
              )}
            </section>
            <aside className="right-rail">
              <div className="rail-card progress-card">
                <div className="rail-card-title"><span className="rail-icon"><Sparkles size={16} /></span><h3>Setup checklist</h3></div>
                <p>Complete your school workspace configuration.</p>
                <div className="checklist">
                  <CheckItem done={schools.length > 0} label="School profile" meta={schools.length ? `${schools.length} active` : "Pending"} />
                  <CheckItem done={schools.some((s) => s.years.length)} label="Academic year" meta={schools.some((s) => s.years.length) ? "Ready" : "Per school"} />
                  <CheckItem done={schools.some((s) => s.classes.length)} label="Classes & seats" meta={schools.some((s) => s.classes.length) ? "Ready" : "Per school"} />
                  <CheckItem done={hasConfig} label="Admission rules" meta={hasConfig ? "Ready" : "Per year & class"} />
                </div>
                <div className="progress-track"><span style={{ width: `${doneMilestones * 25}%` }} /></div>
                <small className="progress-caption">{doneMilestones} of 4 milestones</small>
              </div>
              <div className="rail-card scope-help">
                <div className="rail-card-title"><span className="help-icon"><CircleHelp size={16} /></span><h3>School scope</h3></div>
                <p>Each school keeps its own academic structure, application fields, documents, assessment steps and fee rules.</p>
              </div>
            </aside>
          </div>
        )}
      </div>

      {modal && (
        <Modal
          title={modal === "school" ? (schoolEdit ? "Edit school profile" : "Add a school") : modal === "year" ? (yearEditId ? "Edit academic year" : "Add academic year") : modal === "class" ? (classEditId ? "Edit class" : "Add a class") : sectionEditId ? "Edit section" : "Add a section"}
          subtitle="Changes are saved immediately."
          onClose={() => { setModal(null); setNotice(null); }}
        >
          {modal === "school" && (
            <form className="modal-form" onSubmit={(e) => { e.preventDefault(); runSave(() => request(schoolEdit ? `/api/schools/${activeSchool.id}` : "/api/schools", { method: schoolEdit ? "PATCH" : "POST", body: JSON.stringify({ ...schoolForm, logoPath: schoolForm.logoPath || null }) }), schoolEdit ? "School profile saved" : "School created"); }}>
              <Field label="School name"><input value={schoolForm.name} onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })} placeholder="e.g. Northfield Academy" required minLength={2} /></Field>
              <Field label="School URL key" hint="Lowercase letters, numbers and hyphens."><input value={schoolForm.slug} onChange={(e) => setSchoolForm({ ...schoolForm, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })} placeholder="northfield-academy" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></Field>
              <Field label="Logo path (optional)"><input value={schoolForm.logoPath} onChange={(e) => setSchoolForm({ ...schoolForm, logoPath: e.target.value })} placeholder="/uploads/northfield-mark.svg" /></Field>
              <ErrorNotice notice={notice} />
              <div className="modal-actions"><Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? <LoaderCircle className="spin" size={15} /> : schoolEdit ? "Save profile" : "Create school"}</Button></div>
            </form>
          )}
          {modal === "year" && (
            <form className="modal-form" onSubmit={(e) => { e.preventDefault(); const body = { ...yearForm }; runSave(() => request(yearEditId ? `/api/years/${yearEditId}` : `/api/schools/${activeSchoolId}/years`, { method: yearEditId ? "PATCH" : "POST", body: JSON.stringify(body) }), yearEditId ? "Academic year saved" : "Academic year created"); }}>
              <Field label="Year name"><input value={yearForm.name} onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })} placeholder="2026â€“2027" required /></Field>
              <div className="two-fields"><Field label="Starts on"><input type="date" value={yearForm.startsOn} onChange={(e) => setYearForm({ ...yearForm, startsOn: e.target.value })} required /></Field><Field label="Ends on"><input type="date" value={yearForm.endsOn} onChange={(e) => setYearForm({ ...yearForm, endsOn: e.target.value })} required /></Field></div>
              <label className="checkbox-line"><input type="checkbox" checked={yearForm.isActive} onChange={(e) => setYearForm({ ...yearForm, isActive: e.target.checked })} /><span>Set as active academic year</span></label>
              <ErrorNotice notice={notice} />
              <div className="modal-actions"><Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? <LoaderCircle className="spin" size={15} /> : yearEditId ? "Save year" : "Create year"}</Button></div>
            </form>
          )}
          {modal === "class" && (
            <form className="modal-form" onSubmit={(e) => { e.preventDefault(); runSave(() => request(classEditId ? `/api/classes/${classEditId}` : `/api/schools/${activeSchoolId}/classes`, { method: classEditId ? "PATCH" : "POST", body: JSON.stringify({ ...classForm, sortOrder: Number(classForm.sortOrder) }) }), classEditId ? "Class saved" : "Class created"); }}>
              <Field label="Class or grade name"><input value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} placeholder="Class 6" required /></Field>
              <Field label="Display order"><input type="number" min="0" value={classForm.sortOrder} onChange={(e) => setClassForm({ ...classForm, sortOrder: e.target.value })} /></Field>
              <ErrorNotice notice={notice} />
              <div className="modal-actions"><Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? <LoaderCircle className="spin" size={15} /> : classEditId ? "Save class" : "Create class"}</Button></div>
            </form>
          )}
          {modal === "section" && (
            <form className="modal-form" onSubmit={(e) => { e.preventDefault(); runSave(() => request(sectionEditId ? `/api/sections/${sectionEditId}` : `/api/classes/${activeClassId}/sections`, { method: sectionEditId ? "PATCH" : "POST", body: JSON.stringify({ ...sectionForm, seatLimit: Number(sectionForm.seatLimit) }) }), sectionEditId ? "Section saved" : "Section created"); }}>
              <div className="modal-context"><Layers3 size={15} /> {activeClass?.name || "Selected class"}</div>
              <Field label="Section name"><input value={sectionForm.name} onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })} placeholder="Section name" required /></Field>
              <Field label="Seat limit"><input type="number" min="0" step="1" value={sectionForm.seatLimit} onChange={(e) => setSectionForm({ ...sectionForm, seatLimit: e.target.value })} required /></Field>
              <ErrorNotice notice={notice} />
              <div className="modal-actions"><Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? <LoaderCircle className="spin" size={15} /> : sectionEditId ? "Save section" : "Create section"}</Button></div>
            </form>
          )}
        </Modal>
      )}
    </AppShell>
  );
}
