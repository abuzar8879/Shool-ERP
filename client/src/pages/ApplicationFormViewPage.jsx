import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Printer,
  Send,
  XCircle,
} from "lucide-react";
import { MOCK_APPLICATIONS, MOCK_SCHOOL } from "../data/mockDemoData.js";
import {
  getDemoApplicationById,
  getLocallySubmittedApplications,
  refreshDemoStoreFromServer,
  updateDemoApplication,
} from "../data/demoApplicationStore.js";
import { ApplicationFormDocument } from "../components/ApplicationFormDocument.jsx";
import { Button, StatusBadge, ToastNotification } from "../components/ui/index.js";
import { request, money } from "../utils/api.js";
import { importLocalApplicationToDatabase } from "../utils/localApplicationMigration.js";

function isDocReviewable(doc) {
  const fn = String(doc?.fileName || "").trim().toLowerCase();
  const status = String(doc?.status || "").toLowerCase();
  if (doc?.dataUrl) return true;
  if (fn && fn !== "—" && fn !== "not uploaded" && fn !== "not uploaded yet") return true;
  if (status === "under review" || status === "verified" || status === "rejected" || status === "pending verification") {
    return true;
  }
  return Boolean(doc?.required);
}

function initialDecisionFor(doc) {
  const s = String(doc?.status || "").toLowerCase();
  if (doc?.verified || s === "verified") return "ACCEPTED";
  if (s === "rejected") return "REJECTED";
  return "";
}

function fromDatabaseApplication(row) {
  const guardian = row.guardianData || {};
  const details = row.applicantData || {};
  return {
    id: row.id, applicationNo: row.reference || row.id, applicantName: row.applicantName,
    guardianName: guardian.name || "", mobile: guardian.phone || "", email: guardian.email || "",
    className: row.schoolClass?.name || "", sectionName: row.section?.name || "",
    academicYear: row.academicYear?.name || "", status: row.status, databaseBacked: true,
    firstName: details.firstName || row.applicantName, lastName: details.lastName || "",
    dob: details.dateOfBirth || "", gender: details.gender || "",
    documents: (() => {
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
  };
}

export default function ApplicationFormViewPage({ inWorkspace = false, routeApplicationId = "" }) {
  const { applicationId: paramAppId } = useParams();
  const applicationId = routeApplicationId || paramAppId;
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const modeParam = searchParams.get("mode") || "";
  const isVerifyMode = modeParam === "verify" || modeParam === "view" || inWorkspace;
  const isExplicitViewMode = modeParam === "view";

  const [application, setApplication] = useState(
    () => getDemoApplicationById(applicationId) || MOCK_APPLICATIONS[0]
  );

  useEffect(() => {
    let alive = true;
    request(`/api/applications/${encodeURIComponent(applicationId)}`).then((row) => {
      if (!alive) return;
      const latest = fromDatabaseApplication(row);
      setApplication(latest);
      setDecisions(Object.fromEntries(latest.documents.map((doc) => [doc.id, initialDecisionFor(doc)])));
      setReasons(Object.fromEntries(latest.documents.map((doc) => [doc.id, doc.rejectionReason || ""])));
    }).catch(() => {});
    refreshDemoStoreFromServer().then(() => {
      if (!alive) return;
      const latest = getDemoApplicationById(applicationId);
      if (latest) {
        if (latest.databaseBackedId) {
          const syncPromise = inWorkspace
            ? importLocalApplicationToDatabase(latest).catch(() => request(`/api/applications/${encodeURIComponent(latest.databaseBackedId)}`))
            : request(`/api/applications/${encodeURIComponent(latest.databaseBackedId)}`);
          syncPromise.then((row) => {
            if (!alive || !row) return;
            const mapped = fromDatabaseApplication(row);
            setApplication(mapped);
            setDecisions(Object.fromEntries(mapped.documents.map((doc) => [doc.id, initialDecisionFor(doc)])));
            setReasons(Object.fromEntries(mapped.documents.map((doc) => [doc.id, doc.rejectionReason || ""])));
          }).catch(() => {});
          return;
        }
        const submitted = inWorkspace && getLocallySubmittedApplications().find((item) => item.id === applicationId);
        if (submitted) {
          importLocalApplicationToDatabase(submitted).then((row) => {
            if (!alive) return;
            const mapped = fromDatabaseApplication(row);
            setApplication(mapped);
            setDecisions(Object.fromEntries(mapped.documents.map((doc) => [doc.id, initialDecisionFor(doc)])));
            setReasons(Object.fromEntries(mapped.documents.map((doc) => [doc.id, doc.rejectionReason || ""])));
          }).catch((error) => { if (alive) setFeeError(error.message); });
          return;
        }
        setApplication(latest);
        const decMap = {};
        const reasonMap = {};
        (latest.documents || []).forEach((d) => {
          decMap[d.id] = initialDecisionFor(d);
          reasonMap[d.id] = d.rejectionReason || d.remarks || "";
        });
        setDecisions(decMap);
        setReasons(reasonMap);
      }
    });
    return () => {
      alive = false;
    };
  }, [applicationId]);
  const anyRejectedInSaved = useMemo(
    () => (application?.documents || []).some((d) => String(d.status || "").toLowerCase() === "rejected"),
    [application]
  );
  const isLockedStatus = ["APPROVED", "CONFIRMED", "REJECTED", "CANCELLED"].includes(
    String(application?.status || "").toUpperCase()
  );
  const isReadOnly = isExplicitViewMode || isLockedStatus || anyRejectedInSaved;

  const [viewTab, setViewTab] = useState(isVerifyMode ? "verify" : "form");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const [completedBanner, setCompletedBanner] = useState("");
  const [feeOptions, setFeeOptions] = useState(null);
  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [feeLoading, setFeeLoading] = useState(false);
  const [feeSaving, setFeeSaving] = useState(false);
  const [feeError, setFeeError] = useState("");
  const [paymentType, setPaymentType] = useState("FULL");
  const [installmentFrequency, setInstallmentFrequency] = useState("");
  const [installments, setInstallments] = useState([]);

  function feeSetupErrorMessage(message) {
    return /no active fee structure/i.test(String(message || ""))
      ? "Fee setup is missing for this class."
      : message;
  }

  function makeInstallments(frequency, total) {
    const count = frequency === "MONTHLY" ? 12 : 4;
    const baseCents = Math.floor(Math.round(Number(total) * 100) / count);
    const remainder = Math.round(Number(total) * 100) - baseCents * count;
    const rows = [];
    const first = new Date();
    first.setDate(1);
    first.setMonth(first.getMonth() + 1);
    for (let index = 0; index < count; index += 1) {
      const due = new Date(first);
      due.setMonth(first.getMonth() + index * (frequency === "MONTHLY" ? 1 : 3));
      rows.push({ amount: ((baseCents + (index === 0 ? remainder : 0)) / 100).toFixed(2), dueDate: due.toISOString().slice(0, 10) });
    }
    return rows;
  }

  useEffect(() => {
    if (feeOptions && paymentType === "INSTALLMENT" && installmentFrequency) {
      setInstallments(makeInstallments(installmentFrequency, feeOptions.totalAmount));
    } else {
      setInstallments([]);
    }
  }, [feeOptions, paymentType, installmentFrequency]);

  // Local verification decisions map: { [docId]: "ACCEPTED" | "REJECTED" | "" }
  const [decisions, setDecisions] = useState(() => {
    const map = {};
    (application?.documents || []).forEach((d) => {
      map[d.id] = initialDecisionFor(d);
    });
    return map;
  });
  const [reasons, setReasons] = useState(() => {
    const map = {};
    (application?.documents || []).forEach((d) => {
      map[d.id] = d.rejectionReason || d.remarks || "";
    });
    return map;
  });

  const documents = useMemo(() => application?.documents || [], [application]);
  const reviewableDocs = useMemo(() => documents.filter(isDocReviewable), [documents]);

  const anyRejected = useMemo(
    () => reviewableDocs.some((d) => decisions[d.id] === "REJECTED"),
    [reviewableDocs, decisions]
  );
  const allDecided = useMemo(
    () => reviewableDocs.length > 0 && reviewableDocs.every((d) => decisions[d.id] === "ACCEPTED" || decisions[d.id] === "REJECTED"),
    [reviewableDocs, decisions]
  );
  const allAccepted = useMemo(
    () => reviewableDocs.length > 0 && reviewableDocs.every((d) => decisions[d.id] === "ACCEPTED"),
    [reviewableDocs, decisions]
  );
  const missingRejectionReason = useMemo(
    () => reviewableDocs.some((d) => decisions[d.id] === "REJECTED" && !String(reasons[d.id] || "").trim()),
    [reviewableDocs, decisions, reasons]
  );

  function showToast(msg, tone = "success") {
    setToastTone(tone);
    setToast(msg);
  }

  function handleBack() {
    if (window.opener) {
      window.close();
    } else {
      navigate("/workspace/applications");
    }
  }

  async function setDocDecision(docId, decision) {
    if (inWorkspace && application?.databaseBacked) {
      try {
        const saved = await request(`/api/documents/${encodeURIComponent(docId)}/review`, {
          method: "PATCH",
          body: JSON.stringify({ reviewStatus: decision === "ACCEPTED" ? "APPROVED" : "REJECTED", remarks: decision === "REJECTED" ? String(reasons[docId] || "Document could not be verified.").trim() : null }),
        });
        setApplication((current) => ({ ...current, documents: current.documents.map((doc) => doc.id === docId ? { ...doc, status: saved.reviewStatus === "APPROVED" ? "Verified" : "Rejected", verified: saved.reviewStatus === "APPROVED", rejectionReason: saved.remarks || "" } : doc) }));
      } catch (error) {
        showToast(error.message, "error");
        return;
      }
    }
    setDecisions((prev) => ({ ...prev, [docId]: decision }));
    if (!(inWorkspace && application?.databaseBacked)) {
      const updatedDocuments = documents.map((doc) => doc.id !== docId ? doc : {
        ...doc,
        verified: decision === "ACCEPTED",
        status: decision === "ACCEPTED" ? "Verified" : "Rejected",
        rejectionReason: decision === "REJECTED" ? String(reasons[docId] || "Document could not be verified.").trim() : "",
      });
      const saved = updateDemoApplication(application.id, { documents: updatedDocuments });
      if (saved) setApplication(saved);
    }
    if (decision === "ACCEPTED") {
      setReasons((prev) => ({ ...prev, [docId]: "" }));
    }
  }

  function handleFinalize(actionType) {
    if (actionType === "APPROVE" && !allAccepted) {
      showToast("Accept all documents before approving the application.", "error");
      return;
    }
    if (actionType === "APPROVE" && inWorkspace && !application?.databaseBacked) {
      showToast("This application is still being connected to the school database. Wait for the sync message, then try again.", "error");
      return;
    }
    if (actionType === "SUBMIT_REJECTION" && missingRejectionReason) {
      showToast("Please enter a rejection reason for every rejected document.", "error");
      return;
    }

    if (actionType === "APPROVE" && inWorkspace) {
      setFeeError("");
      setFeeLoading(true);
      request(`/api/applications/${encodeURIComponent(application.id)}/fee-assignment-options`)
        .then((options) => {
          setFeeOptions(options);
          setPaymentType("FULL");
          setInstallmentFrequency("");
          setFeeModalOpen(true);
        })
        .catch((error) => setFeeError(feeSetupErrorMessage(error.message)))
        .finally(() => setFeeLoading(false));
      return;
    }

    const updatedDocs = documents.map((doc) => {
      const dec = decisions[doc.id];
      if (dec === "ACCEPTED") {
        return { ...doc, verified: true, status: "Verified", rejectionReason: "" };
      }
      if (dec === "REJECTED") {
        return {
          ...doc,
          verified: false,
          status: "Rejected",
          rejectionReason: String(reasons[doc.id] || "").trim(),
        };
      }
      return doc;
    });

    const isApprove = actionType === "APPROVE";
    const rejectedNames = updatedDocs
      .filter((d) => d.status === "Rejected")
      .map((d) => d.name)
      .join(", ");

    const patch = {
      documents: updatedDocs,
      status: isApprove ? "APPROVED" : "UNDER_REVIEW",
      documentsCompleted: isApprove ? true : false,
      submittedForVerification: true,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: isApprove ? "Documents Verified & Application Approved" : "Documents Rejected — Sent Back to Student",
          by: "School Admin",
          note: isApprove
            ? "All required documents accepted. Ready for admission fee collection."
            : `Rejected document(s): ${rejectedNames}. Student notified to re-upload.`,
        },
        ...(application?.history || []),
      ],
    };

    const updated = updateDemoApplication(application.id, patch);
    if (updated) {
      setApplication(updated);
    }

    if (isApprove) {
      const msg = `${application.applicantName} approved successfully! Ready for fee collection.`;
      if (inWorkspace || !window.opener) {
        navigate("/workspace/applications", { state: { toast: msg } });
      } else {
        setCompletedBanner(msg);
        showToast(msg);
      }
    } else {
      const msg = `Rejection submitted for ${application.applicantName}. Student notified to re-upload: ${rejectedNames}.`;
      if (inWorkspace || !window.opener) {
        navigate("/workspace/applications", { state: { toast: msg } });
      } else {
        setCompletedBanner(msg);
        showToast(msg);
      }
    }
  }

  async function confirmFeeApproval() {
    if (!feeOptions) return;
    if (paymentType === "INSTALLMENT" && !installmentFrequency) {
      setFeeError("Select Monthly or Quarterly installments.");
      return;
    }
    const cents = installments.reduce((sum, row) => sum + Math.round(Number(row.amount || 0) * 100), 0);
    if (paymentType === "INSTALLMENT" && cents !== Math.round(feeOptions.totalAmount * 100)) {
      setFeeError("Installment amounts must add up exactly to the total fee.");
      return;
    }
    if (paymentType === "INSTALLMENT" && installments.some((row) => !row.dueDate || Number(row.amount) <= 0)) {
      setFeeError("Enter a valid amount and due date for every installment.");
      return;
    }
    setFeeSaving(true);
    setFeeError("");
    try {
      await request(`/api/applications/${encodeURIComponent(application.id)}/decision`, {
        method: "POST",
        body: JSON.stringify({
          decision: "APPROVED",
          remarks: "Documents verified and fee assignment confirmed.",
          feeAssignment: {
            paymentType,
            installmentFrequency: paymentType === "INSTALLMENT" ? installmentFrequency : null,
            installments: paymentType === "INSTALLMENT" ? installments.map((row) => ({ amount: Number(row.amount), dueDate: row.dueDate })) : [],
          },
        }),
      });
      setFeeModalOpen(false);
      navigate("/workspace/applications", { state: { toast: `${application.applicantName} approved and fee assignment saved.` } });
    } catch (error) {
      setFeeError(feeSetupErrorMessage(error.message));
    } finally {
      setFeeSaving(false);
    }
  }

  return (
    <div className={inWorkspace ? "ps-form-page-workspace" : "ps-form-page-bg"}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />
      <style>{`
        .ps-form-page-workspace {
          padding-bottom: 28px;
          color: #111827;
        }
        .ps-form-page-bg {
          min-height: 100vh;
          background: ${viewTab === "verify" ? "#F1F5F9" : "#e5e7eb"};
          padding: 18px 16px 80px;
          font-family: "Inter", system-ui, -apple-system, sans-serif;
          color: #111827;
        }
        .ps-form-toolbar {
          max-width: ${inWorkspace ? "100%" : viewTab === "verify" ? "1060px" : "210mm"};
          margin: 0 auto 14px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .ps-form-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 8px 14px;
          border-radius: 8px;
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #111827;
        }
        .ps-form-btn-primary {
          background: #2563EB;
          border-color: #2563EB;
          color: #ffffff;
        }
        @media print {
          .ps-no-print { display: none !important; }
          .ps-form-page-bg { background: #ffffff !important; padding: 0 !important; }
        }
      `}</style>

      <div className="ps-form-toolbar ps-no-print">
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" className="ps-form-btn" onClick={handleBack}>
            <ArrowLeft size={15} /> Back to Applications
          </button>
          {isVerifyMode && (
            <div style={{ display: "inline-flex", background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: 9, padding: 3, gap: 4 }}>
              <button
                type="button"
                onClick={() => setViewTab("verify")}
                style={{
                  border: 0,
                  borderRadius: 7,
                  padding: "6px 12px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: viewTab === "verify" ? "var(--primary)" : "transparent",
                  color: viewTab === "verify" ? "#ffffff" : "var(--text-secondary)",
                }}
              >
                <FileCheck2 size={14} /> Document Verification
              </button>
              <button
                type="button"
                onClick={() => setViewTab("form")}
                style={{
                  border: 0,
                  borderRadius: 7,
                  padding: "6px 12px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: viewTab === "form" ? "var(--primary)" : "transparent",
                  color: viewTab === "form" ? "#ffffff" : "var(--text-secondary)",
                }}
              >
                <FileText size={14} /> Application Form
              </button>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {viewTab === "form" && (
            <>
              <button type="button" className="ps-form-btn" onClick={() => window.print()}>
                <Download size={15} /> Download PDF
              </button>
              <button type="button" className="ps-form-btn ps-form-btn-primary" onClick={() => window.print()}>
                <Printer size={15} /> Print Application Form
              </button>
            </>
          )}
        </div>
      </div>

      {viewTab === "verify" && application && (
        <div style={{ maxWidth: inWorkspace ? "100%" : 1060, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Student Summary Banner */}
          <section className="ps-card" style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  {isReadOnly ? "Documents Overview (Read-Only)" : "Admin Document Verification"}
                </div>
                <h1 style={{ margin: "2px 0 4px", fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>
                  {application.applicantName}
                </h1>
                <div style={{ fontSize: 13.5, color: "var(--text-secondary)" }}>
                  <strong>{application.applicationNo}</strong> · {application.className} · {application.academicYear} · Guardian: {application.guardianName || "—"} ({application.mobile})
                </div>
              </div>
              <StatusBadge tone={application.status === "APPROVED" || application.status === "CONFIRMED" ? "success" : anyRejectedInSaved ? "red" : application.status === "UNDER_REVIEW" ? "amber" : "blue"}>
                {application.status === "APPROVED"
                  ? "Approved"
                  : application.status === "CONFIRMED"
                  ? "Confirmed"
                  : anyRejectedInSaved
                  ? "Awaiting Re-upload"
                  : application.status === "UNDER_REVIEW"
                  ? "Under Review"
                  : application.status}
              </StatusBadge>
            </div>

            {isReadOnly && (
              <div
                style={{
                  marginTop: 12,
                  padding: "10px 14px",
                  borderRadius: 9,
                  background: isLockedStatus ? "var(--success-bg)" : "var(--warning-bg)",
                  border: `1px solid ${isLockedStatus ? "#BBF7D0" : "var(--warning-border)"}`,
                  color: isLockedStatus ? "#166534" : "#78350F",
                  fontSize: 13.5,
                  fontWeight: 500,
                }}
              >
                {isLockedStatus
                  ? "This application has already been verified and approved. Documents are shown in view-only mode."
                  : "Rejected documents have been submitted back to the student. Waiting for the student to re-upload the rejected document(s)."}
              </div>
            )}

            {completedBanner && (
              <div
                style={{
                  marginTop: 14,
                  padding: "12px 14px",
                  borderRadius: 9,
                  background: application.status === "APPROVED" ? "var(--success-bg)" : "var(--warning-bg)",
                  border: `1px solid ${application.status === "APPROVED" ? "#BBF7D0" : "var(--warning-border)"}`,
                  color: application.status === "APPROVED" ? "#166534" : "#78350F",
                  fontSize: 13.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <CheckCircle2 size={17} />
                  <strong>{completedBanner}</strong>
                </span>
                <Button size="sm" variant="primary" onClick={handleBack}>
                  Return to Applications
                </Button>
              </div>
            )}
          </section>

          {/* Individual Document Verification Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 }}>
            {documents.map((doc) => {
              const dec = decisions[doc.id] || "";
              const isAccepted = dec === "ACCEPTED";
              const isRejected = dec === "REJECTED";
              const reviewable = isDocReviewable(doc);
              const isPdf = String(doc.fileName || "").toLowerCase().endsWith(".pdf") || String(doc.dataUrl || "").startsWith("data:application/pdf");

              return (
                <section
                  key={doc.id}
                  className="ps-card"
                  style={{
                    padding: 16,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    border: isAccepted
                      ? "1.5px solid #86EFAC"
                      : isRejected
                      ? "1.5px solid #FCA5A5"
                      : "1px solid var(--border)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div>
                      <strong style={{ fontSize: 15, color: "var(--heading)", display: "block" }}>{doc.name}</strong>
                      <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                        {doc.fileName && doc.fileName !== "—" ? doc.fileName : "Not uploaded"}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <StatusBadge tone={doc.required ? "blue" : "neutral"}>
                        {doc.required ? "Required" : "Optional"}
                      </StatusBadge>
                      {isAccepted && <StatusBadge tone="success">Accepted</StatusBadge>}
                      {isRejected && <StatusBadge tone="red">Rejected</StatusBadge>}
                      {!dec && reviewable && <StatusBadge tone="amber">Pending</StatusBadge>}
                    </div>
                  </div>

                  {/* Document Preview Area */}
                  <div
                    style={{
                      height: 180,
                      borderRadius: 9,
                      border: "1px solid var(--border)",
                      background: "#F8FAFC",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                      position: "relative",
                    }}
                  >
                    {doc.dataUrl && !isPdf ? (
                      <img src={doc.dataUrl} alt={doc.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    ) : doc.dataUrl && isPdf ? (
                      <div style={{ textAlign: "center", padding: 14 }}>
                        <FileText size={38} style={{ color: "var(--primary)", marginBottom: 8 }} />
                        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{doc.fileName}</div>
                        <a
                          href={doc.dataUrl}
                          download={doc.fileName || "document.pdf"}
                          className="ps-btn ps-btn-secondary ps-btn-sm"
                          style={{ textDecoration: "none" }}
                        >
                          <ExternalLink size={13} /> Open / Download PDF
                        </a>
                      </div>
                    ) : (
                      <div style={{ textAlign: "center", color: "var(--text-muted)", padding: 14 }}>
                        <FileText size={34} style={{ color: "var(--primary-light)", marginBottom: 6 }} />
                        <div style={{ fontSize: 13, fontWeight: 500 }}>
                          {doc.fileName && doc.fileName !== "—" ? doc.fileName : "No file uploaded"}
                        </div>
                        {reviewable && (
                          <div style={{ fontSize: 11.5, marginTop: 3 }}>Demo preview placeholder</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Accept / Reject Controls (hidden in read-only mode) */}
                  {isReadOnly ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: isAccepted ? "var(--success)" : isRejected ? "var(--danger)" : "var(--text-muted)" }}>
                        {isAccepted
                          ? "Document Accepted"
                          : isRejected
                          ? "Document Rejected"
                          : reviewable
                          ? "Pending Verification"
                          : "Optional document not uploaded"}
                      </div>
                      {isRejected && (doc.rejectionReason || reasons[doc.id]) && (
                        <div style={{ fontSize: 12.5, color: "var(--danger)", background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 7, padding: "7px 10px" }}>
                          <strong>Reason:</strong> {doc.rejectionReason || reasons[doc.id]}
                        </div>
                      )}
                    </div>
                  ) : reviewable ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <Button
                          size="sm"
                          variant={isAccepted ? "primary" : "secondary"}
                          icon={<Check size={14} />}
                          onClick={() => setDocDecision(doc.id, "ACCEPTED")}
                          style={isAccepted ? { background: "var(--success)", borderColor: "var(--success)" } : undefined}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant={isRejected ? "danger" : "secondary"}
                          icon={<XCircle size={14} />}
                          onClick={() => setDocDecision(doc.id, "REJECTED")}
                        >
                          Reject
                        </Button>
                      </div>

                      {isRejected && (
                        <div>
                          <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "var(--danger)", marginBottom: 4 }}>
                            Rejection Reason *
                          </label>
                          <textarea
                            className="ps-textarea"
                            rows={2}
                            placeholder="Explain why this document was rejected (required)"
                            value={reasons[doc.id] || ""}
                            onChange={(e) => setReasons((prev) => ({ ...prev, [doc.id]: e.target.value }))}
                            style={{
                              width: "100%",
                              borderColor: !String(reasons[doc.id] || "").trim() ? "var(--danger)" : undefined,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12.5, color: "var(--text-muted)", textAlign: "center", padding: "6px 0" }}>
                      Optional document not uploaded
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Sticky Verification Decision Bar: hidden in read-only mode */}
          {!isReadOnly && (
          <section
            className="ps-card"
            style={{
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              position: "sticky",
              bottom: 14,
              zIndex: 20,
              boxShadow: "0 10px 25px rgba(15, 23, 42, 0.12)",
            }}
          >
            <div style={{ fontSize: 13.5, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 8 }}>
              <AlertCircle size={16} style={{ color: anyRejected ? "var(--danger)" : allAccepted ? "var(--success)" : "var(--primary)" }} />
              {anyRejected ? (
                <span>
                  <strong style={{ color: "var(--danger)" }}>
                    {reviewableDocs.filter((d) => decisions[d.id] === "REJECTED").length} document(s) rejected.
                  </strong>{" "}
                  Click <strong>Submit</strong> to notify the student to re-upload only the rejected documents.
                </span>
              ) : allAccepted ? (
                <span>
                  <strong style={{ color: "var(--success)" }}>All documents accepted!</strong>{" "}
                  Click <strong>Approve</strong> to assign the applicable fee structure and approve this application.
                </span>
              ) : (
                <span>
                  Review all documents ({reviewableDocs.filter((d) => decisions[d.id]).length}/{reviewableDocs.length} decided). Accept or Reject each document to continue.
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              {anyRejected ? (
                <Button
                  variant="danger"
                  icon={<Send size={15} />}
                  disabled={missingRejectionReason}
                  onClick={() => handleFinalize("SUBMIT_REJECTION")}
                >
                  Submit
                </Button>
              ) : (
                <Button
                  variant="primary"
                  icon={<CheckCircle2 size={15} />}
                  disabled={!allDecided || !allAccepted || feeLoading}
                  onClick={() => handleFinalize("APPROVE")}
                  style={allAccepted ? { background: "var(--success)", borderColor: "var(--success)" } : undefined}
                >
                  {feeLoading ? "Loading fee structure…" : "Approve"}
                </Button>
              )}
            </div>
          </section>
          )}
        </div>
      )}

      {viewTab === "form" && (
        <ApplicationFormDocument application={application} school={MOCK_SCHOOL} />
      )}

      {feeError && !feeModalOpen && <div role="alert" style={{ position: "fixed", right: 20, bottom: 20, zIndex: 50, maxWidth: 420, padding: 14, background: "#fff1f0", color: "#9f2d26", border: "1px solid #fecaca", borderRadius: 10 }}>{feeError}</div>}
      {feeModalOpen && feeOptions && (
        <div role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !feeSaving && setFeeModalOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(15,23,42,.48)", display: "grid", placeItems: "center", padding: 16 }}>
          <section role="dialog" aria-modal="true" aria-labelledby="fee-assignment-title" style={{ width: "min(520px, 100%)", maxHeight: "90vh", overflow: "auto", background: "white", borderRadius: 14, padding: 22, boxShadow: "0 24px 70px rgba(0,0,0,.24)" }}>
            <h2 id="fee-assignment-title" style={{ margin: "0 0 5px" }}>Select Payment Type</h2>
            <p style={{ margin: "0 0 16px", color: "#64748b" }}>{feeOptions.application.applicantName} · {feeOptions.application.reference || application.applicationNo} · {feeOptions.application.className} · {feeOptions.application.academicYear}</p>
            <div style={{ display: "grid", gap: 12, marginBottom: paymentType === "INSTALLMENT" ? 16 : 0 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 9 }}><input type="radio" name="fee-payment-type" checked={paymentType === "FULL"} onChange={() => { setPaymentType("FULL"); setInstallmentFrequency(""); }} /> Full Payment</label>
              <label style={{ display: "flex", alignItems: "center", gap: 9 }}><input type="radio" name="fee-payment-type" checked={paymentType === "INSTALLMENT"} onChange={() => setPaymentType("INSTALLMENT")} /> Installment Payment</label>
            </div>
            {paymentType === "INSTALLMENT" && <label style={{ display: "grid", gap: 6, maxWidth: 260 }}>Installment frequency <select required value={installmentFrequency} onChange={(event) => setInstallmentFrequency(event.target.value)} style={{ padding: "9px 10px", border: "1px solid #cbd5e1", borderRadius: 8 }}><option value="">Select frequency</option><option value="MONTHLY">Monthly</option><option value="QUARTERLY">Quarterly</option></select></label>}
            {feeError && <div role="alert" style={{ marginTop: 12, padding: 10, background: "#fff1f0", color: "#9f2d26", borderRadius: 8 }}>{feeError}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 18 }}><Button variant="secondary" disabled={feeSaving} onClick={() => setFeeModalOpen(false)}>Cancel</Button><Button variant="primary" disabled={feeSaving || (paymentType === "INSTALLMENT" && !installmentFrequency)} onClick={confirmFeeApproval}>{feeSaving ? "Saving…" : "Confirm & Approve"}</Button></div>
          </section>
        </div>
      )}
    </div>
  );
}
