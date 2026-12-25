import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Eye,
  FileText,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { MOCK_APPLICATIONS, MOCK_SCHOOL } from "../data/mockDemoData.js";
import {
  getDemoApplicationById,
  refreshDemoStoreFromServer,
  updateDemoApplication,
} from "../data/demoApplicationStore.js";
import { getAdmissionSettings } from "../data/admissionSettingsStore.js";
import { StudentEditProfileForm } from "../components/StudentEditProfileForm.jsx";
import { Button, StatusBadge, ToastNotification } from "../components/ui/index.js";

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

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

export default function AdminEditStudentPage({ applicationId = "", initialTab = "personal", onOfflineAddComplete }) {
  const navigate = useNavigate();
  const [application, setApplication] = useState(
    () => getDemoApplicationById(applicationId) || MOCK_APPLICATIONS[0]
  );
  const [activeTab, setActiveTab] = useState(initialTab); // "personal" | "documents"
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const [previewItem, setPreviewItem] = useState(null);
  const completionCalled = useRef(false);

  useEffect(() => {
    let alive = true;
    refreshDemoStoreFromServer().then(() => {
      if (!alive) return;
      const latest = getDemoApplicationById(applicationId);
      if (latest) setApplication(latest);
    });
    return () => {
      alive = false;
    };
  }, [applicationId]);

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const settings = useMemo(() => getSettingsForApp(application), [application]);

  function handleBack() {
    if (window.opener) {
      window.close();
    } else {
      navigate("/workspace/applications");
    }
  }

  function handleSavePersonal(patch) {
    const updated = updateDemoApplication(application.id, {
      ...patch,
      // Preserve existing document verification states when admin edits personal info
      documents: patch.documents || application.documents,
      profileCompleted: true,
    });
    if (updated) {
      setApplication(updated);
      showToast(`Student details updated for ${updated.applicantName}.`);
    }
  }

  async function handleReplaceDoc(doc, file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("File size must be under 5 MB.", "error");
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    const existingDocs = Array.isArray(application?.documents) ? [...application.documents] : [];
    const idx = existingDocs.findIndex(
      (d) => d.id === doc.id || String(d.name || "").toLowerCase() === String(doc.name || "").toLowerCase()
    );
    const nextDoc = {
      ...(idx >= 0 ? existingDocs[idx] : doc),
      id: doc.id,
      name: doc.name,
      fileName: file.name,
      dataUrl,
      status: idx >= 0 && existingDocs[idx].verified ? "Verified" : "Under review",
    };
    const nextDocs =
      idx >= 0
        ? existingDocs.map((d, i) => (i === idx ? nextDoc : d))
        : [...existingDocs, nextDoc];

    const photoPatch = {};
    if (/student photo/i.test(doc.name)) {
      photoPatch.studentPhotoUrl = dataUrl;
      photoPatch.studentPhotoName = file.name;
    } else if (/father photo/i.test(doc.name)) {
      photoPatch.parents = {
        ...(application.parents || {}),
        father: { ...(application.parents?.father || {}), photoUrl: dataUrl, photoName: file.name },
      };
    } else if (/mother photo/i.test(doc.name)) {
      photoPatch.parents = {
        ...(application.parents || {}),
        mother: { ...(application.parents?.mother || {}), photoUrl: dataUrl, photoName: file.name },
      };
    }

    const updated = updateDemoApplication(application.id, {
      ...photoPatch,
      documents: nextDocs,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: `${doc.name} Updated by Admin`,
          by: "School Admin",
          note: `Uploaded file: ${file.name}`,
        },
        ...(application.history || []),
      ],
    });
    if (updated) {
      setApplication(updated);
      showToast(`${doc.name} updated successfully.`);
      if (onOfflineAddComplete) {
        const required = nextDocs.filter((item) => item.required !== false);
        const complete = required.every((item) => Boolean(item.dataUrl) || (Boolean(item.fileName) && !["not uploaded", "not uploaded yet", "—"].includes(String(item.fileName).toLowerCase())));
        if (complete) completeOfflineAdd(nextDocs);
      }
    }
  }

  async function handleReplaceAsset(kind, label, file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("File size must be under 5 MB.", "error");
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    let patch = {};
    if (kind === "studentPhoto") {
      patch = { studentPhotoUrl: dataUrl, studentPhotoName: file.name };
    } else if (kind === "studentSignature") {
      patch = { studentSignatureUrl: dataUrl, studentSignatureName: file.name };
    } else if (kind === "fatherPhoto") {
      patch = {
        parents: {
          ...(application.parents || {}),
          father: { ...(application.parents?.father || {}), photoUrl: dataUrl, photoName: file.name },
        },
      };
    } else if (kind === "fatherSignature") {
      patch = {
        parents: {
          ...(application.parents || {}),
          father: { ...(application.parents?.father || {}), signatureUrl: dataUrl, signatureName: file.name },
        },
      };
    } else if (kind === "motherPhoto") {
      patch = {
        parents: {
          ...(application.parents || {}),
          mother: { ...(application.parents?.mother || {}), photoUrl: dataUrl, photoName: file.name },
        },
      };
    } else if (kind === "motherSignature") {
      patch = {
        parents: {
          ...(application.parents || {}),
          mother: { ...(application.parents?.mother || {}), signatureUrl: dataUrl, signatureName: file.name },
        },
      };
    }

    // Keep matching document row synced for photos
    if (["studentPhoto", "fatherPhoto", "motherPhoto"].includes(kind)) {
      const regex =
        kind === "studentPhoto" ? /student photo/i : kind === "fatherPhoto" ? /father photo/i : /mother photo/i;
      const existingDocs = Array.isArray(application?.documents) ? [...application.documents] : [];
      const idx = existingDocs.findIndex((d) => regex.test(String(d.name || "")));
      if (idx >= 0) {
        existingDocs[idx] = { ...existingDocs[idx], fileName: file.name, dataUrl };
        patch.documents = existingDocs;
      }
    }

    const updated = updateDemoApplication(application.id, {
      ...patch,
      history: [
        {
          date: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
          action: `${label} Updated by Admin`,
          by: "School Admin",
          note: `Uploaded file: ${file.name}`,
        },
        ...(application.history || []),
      ],
    });
    if (updated) {
      setApplication(updated);
      showToast(`${label} updated successfully.`);
    }
  }

  const photoAndSignItems = useMemo(
    () => [
      {
        kind: "studentPhoto",
        label: "Student Passport Photo",
        fileName: application?.studentPhotoName || (application?.studentPhotoUrl ? "student_photo.jpg" : ""),
        dataUrl:
          application?.studentPhotoUrl ||
          application?.documents?.find((d) => /student photo/i.test(String(d.name || "")))?.dataUrl ||
          "",
      },
      {
        kind: "studentSignature",
        label: "Student Signature",
        fileName: application?.studentSignatureName || "",
        dataUrl: application?.studentSignatureUrl || "",
      },
      {
        kind: "fatherPhoto",
        label: "Father Photograph",
        fileName: application?.parents?.father?.photoName || "",
        dataUrl:
          application?.parents?.father?.photoUrl ||
          application?.documents?.find((d) => /father photo/i.test(String(d.name || "")))?.dataUrl ||
          "",
      },
      {
        kind: "fatherSignature",
        label: "Father Signature",
        fileName: application?.parents?.father?.signatureName || "",
        dataUrl: application?.parents?.father?.signatureUrl || "",
      },
      {
        kind: "motherPhoto",
        label: "Mother Photograph",
        fileName: application?.parents?.mother?.photoName || "",
        dataUrl:
          application?.parents?.mother?.photoUrl ||
          application?.documents?.find((d) => /mother photo/i.test(String(d.name || "")))?.dataUrl ||
          "",
      },
      {
        kind: "motherSignature",
        label: "Mother Signature",
        fileName: application?.parents?.mother?.signatureName || "",
        dataUrl: application?.parents?.mother?.signatureUrl || "",
      },
    ],
    [application]
  );

  const documentList = useMemo(() => {
    const savedDocs = Array.isArray(application?.documents) ? application.documents : [];
    const ruleDocs = settings?.documents || [];
    const map = new Map();
    ruleDocs.forEach((r) => {
      const existing = savedDocs.find(
        (d) => d.id === r.id || String(d.name || "").toLowerCase() === String(r.name || "").toLowerCase()
      );
      map.set(r.id, {
        id: r.id,
        name: r.name,
        required: Boolean(r.required),
        formats: r.formats || ["PDF", "JPG", "PNG"],
        fileName: existing?.fileName || "",
        dataUrl: existing?.dataUrl || "",
        status: existing?.status || "Not uploaded",
        verified: Boolean(existing?.verified),
      });
    });
    savedDocs.forEach((d) => {
      if (![...map.values()].some((x) => x.id === d.id || x.name.toLowerCase() === String(d.name || "").toLowerCase())) {
        map.set(d.id, d);
      }
    });
    return [...map.values()];
  }, [application, settings]);

  function completeOfflineAdd(sourceDocs = documentList) {
    if (!onOfflineAddComplete || completionCalled.current) return;
    const required = sourceDocs.filter((item) => item.required);
    const complete = required.every((item) => Boolean(item.dataUrl) || (Boolean(item.fileName) && !["not uploaded", "not uploaded yet", "—"].includes(String(item.fileName).toLowerCase())));
    if (!complete) {
      showToast("Upload every required document before finishing.", "error");
      return;
    }
    completionCalled.current = true;
    updateDemoApplication(application.id, { documentsCompleted: true, submittedForVerification: true });
    window.setTimeout(() => onOfflineAddComplete(), 250);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Button variant="secondary" size="sm" icon={<ArrowLeft size={14} />} onClick={handleBack}>
            Back to Applications
          </Button>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>
              Edit Student — {application?.applicantName}
            </h1>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              <strong>{application?.applicationNo}</strong> · {application?.className} · {application?.academicYear}
              {application?.loginCredentials?.username && (
                <>
                  {" "}· Login: <strong>{application.loginCredentials.username}</strong>
                </>
              )}
            </div>
          </div>
        </div>
        <Button
          variant="soft"
          size="sm"
          icon={<Eye size={14} />}
          onClick={() => window.open(`/application-form/${encodeURIComponent(application.id)}`, "_blank")}
        >
          View Application Form
        </Button>
      </div>

      {/* Sub-Tabs matching screenshot style (ONLY Personal Details & Documents) */}
      <div
        role="tablist"
        aria-label="Edit student sections"
        style={{
          display: "flex",
          gap: 6,
          background: "#ffffff",
          borderBottom: "1px solid var(--border)",
          padding: "0 12px",
          borderRadius: "10px 10px 0 0",
          boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
        }}
      >
        {[
          { id: "personal", label: "Personal Details", Icon: UserRound },
          { id: "documents", label: "Documents", Icon: FileText },
        ].map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              style={{
                border: 0,
                borderBottom: active ? "2.5px solid var(--primary)" : "2.5px solid transparent",
                background: "transparent",
                color: active ? "var(--primary)" : "var(--text-secondary)",
                padding: "13px 18px",
                fontSize: 14.5,
                fontWeight: active ? 700 : 500,
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                cursor: "pointer",
              }}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "personal" && application && (
        <StudentEditProfileForm
          key={`${application.id}-admin-${application.updatedAt || ""}`}
          application={application}
          settings={settings}
          hideHeader
          isAdminEdit
          submitLabel="Save Student Details"
          showNextArrow={false}
          onSave={handleSavePersonal}
          onCancel={handleBack}
        />
      )}

      {activeTab === "documents" && application && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Photos & Signatures Section */}
          <section className="ps-card" style={{ padding: 18 }}>
            <h2 style={{ margin: "0 0 12px", fontSize: 16.5, fontWeight: 700, color: "var(--heading)" }}>
              Photos &amp; Signatures
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
              {photoAndSignItems.map((item) => (
                <div
                  key={item.kind}
                  style={{
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                    padding: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    background: "#ffffff",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <strong style={{ fontSize: 13.5, color: "var(--heading)" }}>{item.label}</strong>
                    <StatusBadge tone={item.dataUrl ? "success" : "neutral"}>
                      {item.dataUrl ? "Uploaded" : "Missing"}
                    </StatusBadge>
                  </div>
                  <div
                    style={{
                      height: 110,
                      borderRadius: 8,
                      border: "1px dashed var(--border-strong)",
                      background: "#F8FAFC",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      overflow: "hidden",
                    }}
                  >
                    {item.dataUrl ? (
                      <img src={item.dataUrl} alt={item.label} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                    ) : (
                      <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Not uploaded</span>
                    )}
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    {item.dataUrl && (
                      <Button
                        size="sm"
                        variant="soft"
                        icon={<Eye size={13} />}
                        onClick={() => setPreviewItem({ title: item.label, fileName: item.fileName, dataUrl: item.dataUrl })}
                      >
                        View
                      </Button>
                    )}
                    <label className="ps-btn ps-btn-secondary ps-btn-sm" style={{ cursor: "pointer" }}>
                      <Upload size={13} />
                      <span>{item.dataUrl ? "Replace" : "Upload"}</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          handleReplaceAsset(item.kind, item.label, e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* All Admission Documents Section */}
          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid var(--border)" }}>
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: "var(--heading)" }}>
                Uploaded Admission Documents
              </h2>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Document</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Requirement</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>File</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Status</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {documentList.map((doc) => {
                    const lower = String(doc.status || "").toLowerCase();
                    const tone = lower === "verified" ? "success" : lower === "rejected" ? "red" : lower === "under review" ? "amber" : "neutral";
                    const acceptStr = (doc.formats || ["PDF", "JPG", "PNG"]).map((f) => `.${f.toLowerCase()}`).join(",");
                    const hasFile = Boolean(doc.dataUrl) || (Boolean(doc.fileName) && doc.fileName !== "—" && doc.fileName !== "Not uploaded");
                    return (
                      <tr key={doc.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "12px 14px" }}>
                          <strong style={{ color: "var(--heading)" }}>{doc.name}</strong>
                        </td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone={doc.required ? "blue" : "neutral"}>
                            {doc.required ? "Required" : "Optional"}
                          </StatusBadge>
                        </td>
                        <td style={{ padding: "12px 14px", color: "var(--text-secondary)" }}>
                          {doc.fileName || "Not uploaded"}
                        </td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone={tone}>{doc.status || "Not uploaded"}</StatusBadge>
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                            {hasFile && (
                              <Button
                                size="sm"
                                variant="soft"
                                icon={<Eye size={13} />}
                                onClick={() => setPreviewItem({ title: doc.name, fileName: doc.fileName, dataUrl: doc.dataUrl })}
                              >
                                View
                              </Button>
                            )}
                            <label className="ps-btn ps-btn-secondary ps-btn-sm" style={{ cursor: "pointer" }}>
                              <Upload size={13} />
                              <span>{hasFile ? "Replace" : "Upload"}</span>
                              <input
                                type="file"
                                accept={acceptStr}
                                style={{ display: "none" }}
                                onChange={(e) => {
                                  handleReplaceDoc(doc, e.target.files?.[0]);
                                  e.target.value = "";
                                }}
                              />
                            </label>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          {onOfflineAddComplete && <div style={{ display: "flex", justifyContent: "flex-end" }}><Button onClick={() => completeOfflineAdd()}>Finish adding student</Button></div>}
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setPreviewItem(null)}>
          <div className="ps-modal" style={{ width: "min(100%, 560px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 17, color: "var(--heading)" }}>{previewItem.title}</h3>
                <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{previewItem.fileName || "Uploaded file"}</span>
              </div>
              <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={() => setPreviewItem(null)} />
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
              {previewItem.dataUrl && !(String(previewItem.fileName || "").toLowerCase().endsWith(".pdf") || String(previewItem.dataUrl).startsWith("data:application/pdf")) ? (
                <img src={previewItem.dataUrl} alt={previewItem.title} style={{ maxWidth: "100%", maxHeight: 390, objectFit: "contain", borderRadius: 6 }} />
              ) : previewItem.dataUrl ? (
                <div style={{ textAlign: "center" }}>
                  <FileText size={42} style={{ color: "var(--primary)", marginBottom: 8 }} />
                  <div style={{ fontWeight: 600, marginBottom: 10 }}>{previewItem.fileName}</div>
                  <a href={previewItem.dataUrl} download={previewItem.fileName || "document.pdf"} className="ps-btn ps-btn-primary ps-btn-sm" style={{ textDecoration: "none" }}>
                    Download PDF
                  </a>
                </div>
              ) : (
                <div style={{ textAlign: "center", color: "var(--text-muted)" }}>
                  <FileText size={38} style={{ color: "var(--primary-light)", marginBottom: 8 }} />
                  <div style={{ fontWeight: 500 }}>{previewItem.fileName || "Uploaded file"}</div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>Demo preview placeholder</div>
                </div>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <Button variant="primary" onClick={() => setPreviewItem(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
