import React, { useMemo } from "react";
import { GraduationCap } from "lucide-react";
import { MOCK_SCHOOL } from "../data/mockDemoData.js";
import { maskIdentifier } from "../data/demoApplicationStore.js";

const STATUS_LABELS = {
  REGISTERED: "Registered",
  UNDER_REVIEW: "Under Review",
  APPROVED: "Approved",
  RETURNED: "Returned for Correction",
  WAITLISTED: "Waiting List",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
};

const formatINR = (amount) =>
  amount === null || amount === undefined || amount === ""
    ? "—"
    : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount));

const getInitials = (name) =>
  String(name || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/**
 * Reusable traditional A4 School Admission Application Form.
 * Used both for "Preview Before Submission" and `/application-form/:applicationId`.
 */
export function ApplicationFormDocument({ application, school = MOCK_SCHOOL }) {
  const generatedTimestamp = useMemo(
    () =>
      new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    []
  );

  if (!application) return null;

  const feeBalance = Math.max(0, (application.fees?.admissionFee || 0) - (application.fees?.paidAmount || 0));
  const paymentStatus =
    application.fees?.paidAmount >= application.fees?.admissionFee && application.fees?.admissionFee > 0
      ? "Paid in Full"
      : application.fees?.paidAmount > 0
      ? "Partially Paid"
      : application.fees?.formFeePaid
      ? "Registration Fee Paid (Admission Fee Pending)"
      : "Pending";

  const isNursery = application.className === "Nursery" || application.noPreviousSchool;

  const checklistRows = application.documentChecklist || [
    { name: "Student Photograph", req: "Required", docKey: "Student Photo" },
    { name: "Birth Certificate", req: "Required", docKey: "Birth Certificate" },
    { name: "Father Photograph", req: "Required", docKey: "Father Photo" },
    { name: "Mother Photograph", req: "Required", docKey: "Mother Photo" },
    {
      name: "Student Aadhaar Card",
      req: "Optional",
      submitted: Boolean(application.aadhaarMasked && application.aadhaarMasked !== "Not Provided" && application.aadhaarMasked !== "Not Applicable"),
      status: application.aadhaarMasked && application.aadhaarMasked !== "Not Provided" ? "Pending Verification" : "Not Submitted",
    },
    {
      name: "Transfer Certificate",
      req: isNursery ? "Not Applicable" : "Required",
      submitted: !isNursery && application.previousEducation?.lcNumber && application.previousEducation?.lcNumber !== "Not Applicable",
      status: isNursery ? "Not Applicable" : "Pending Verification",
    },
    {
      name: "Previous Marksheet",
      req: isNursery ? "Not Applicable" : "Required",
      submitted: !isNursery && Boolean(application.previousEducation?.schoolName && application.previousEducation?.schoolName !== "Not Applicable"),
      status: isNursery ? "Not Applicable" : "Pending Verification",
    },
  ];

  const renderAddressLine = (addr) => {
    if (!addr) return "—";
    if (addr.line1) return addr.line1;
    return [addr.houseNo, addr.building, addr.street, addr.area].filter(Boolean).join(", ") || "—";
  };

  return (
    <article className="ps-a4-sheet">
      <style>{`
        .ps-a4-sheet {
          width: 210mm;
          max-width: 100%;
          margin: 0 auto;
          background: #ffffff;
          padding: 14mm 14mm 12mm;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.12);
          font-size: 12px;
          line-height: 1.4;
          color: #111827;
          font-family: "Inter", system-ui, -apple-system, sans-serif;
        }
        .ps-doc-section {
          margin-top: 12px;
          break-inside: avoid;
        }
        .ps-doc-heading {
          background: #EFF6FF;
          border: 1px solid #1E3A8A;
          border-bottom: 0;
          padding: 5px 8px;
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #142D4E;
        }
        .ps-doc-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }
        .ps-doc-table th,
        .ps-doc-table td {
          border: 1px solid #1E3A8A;
          padding: 5px 7px;
          vertical-align: top;
          word-wrap: break-word;
          font-size: 11.5px;
        }
        .ps-doc-table th {
          background: #F8FAFC;
          font-weight: 600;
          text-align: left;
          color: #142D4E;
        }
        .ps-label-cell {
          background: #F8FAFC;
          font-weight: 600;
          color: #142D4E;
          width: 22%;
        }
        .ps-photo-box {
          border: 1px solid #1f2937;
          width: 112px;
          height: 136px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #f9fafb;
          margin: 0 auto;
          text-align: center;
          padding: 4px;
          overflow: hidden;
        }
        .ps-photo-avatar {
          width: 54px;
          height: 54px;
          border-radius: 999px;
          background: #DBEAFE;
          color: #142D4E;
          display: grid;
          place-items: center;
          font-weight: 700;
          font-size: 18px;
          margin-bottom: 6px;
          border: 1px solid #93C5FD;
        }
        .ps-sig-box {
          height: 46px;
          border-bottom: 1px dashed #6b7280;
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        @media (max-width: 768px) {
          .ps-a4-sheet { padding: 14px; }
          .ps-doc-table, .ps-doc-table tbody, .ps-doc-table tr, .ps-doc-table td, .ps-doc-table th {
            font-size: 11px;
          }
        }
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          .ps-no-print { display: none !important; }
          .ps-a4-sheet {
            width: 100% !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          tr, .ps-doc-section { break-inside: avoid; }
        }
      `}</style>

      {/* SCHOOL HEADER */}
      <header style={{ border: "1px solid #1E3A8A", padding: "10px 12px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div
            style={{
              width: 56,
              height: 56,
              border: "1px solid #93C5FD",
              borderRadius: 8,
              background: "#EFF6FF",
              color: "#2563EB",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <GraduationCap size={30} />
          </div>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: "0.02em", textTransform: "uppercase", color: "#142D4E" }}>
              {school.name}
            </div>
            <div style={{ fontSize: 11.5, color: "#374151", marginTop: 2 }}>{school.address}</div>
            <div style={{ fontSize: 11, color: "#4b5563", marginTop: 1 }}>
              Phone: {school.phone} · Email: {school.email} · {school.affiliation}
            </div>
          </div>
          <div style={{ width: 56, flexShrink: 0 }} />
        </div>

        <div
          style={{
            marginTop: 10,
            padding: "5px 8px",
            background: "#111827",
            color: "#ffffff",
            textAlign: "center",
            fontSize: 12.5,
            fontWeight: 700,
            letterSpacing: "0.08em",
          }}
        >
          STUDENT ADMISSION APPLICATION FORM
        </div>

        <table className="ps-doc-table" style={{ marginTop: 8 }}>
          <tbody>
            <tr>
              <td className="ps-label-cell">Academic Year</td>
              <td>{application.academicYear || "2026-2027"}</td>
              <td className="ps-label-cell">Application Number</td>
              <td><strong>{application.applicationNo || "Preview (Assigned on Submit)"}</strong></td>
            </tr>
            <tr>
              <td className="ps-label-cell">Application Date</td>
              <td>{application.applicationDate || new Date().toISOString().slice(0, 10)}</td>
              <td className="ps-label-cell">Application Status</td>
              <td><strong>{STATUS_LABELS[application.status] || application.status || "Registered"}</strong></td>
            </tr>
          </tbody>
        </table>
      </header>

      {/* 1. ADMISSION DETAILS */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">1. Admission Details</div>
        <table className="ps-doc-table">
          <tbody>
            <tr>
              <td className="ps-label-cell">Academic Year</td>
              <td>{application.academicYear || "2026-2027"}</td>
              <td className="ps-label-cell">Branch</td>
              <td>{application.branchName || "Main Campus"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Class Applied For</td>
              <td><strong>{application.className || "—"}</strong></td>
              <td className="ps-label-cell">Section / Division</td>
              <td>{application.sectionName || "To be assigned at confirmation"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Medium of Instruction</td>
              <td>{application.medium || "English"}</td>
              <td className="ps-label-cell">Admission Type</td>
              <td>{application.admissionType || "Fresh Admission"}</td>
            </tr>
            {application.status === "CONFIRMED" && application.admissionNo && (
              <tr>
                <td className="ps-label-cell">Admission Number</td>
                <td colSpan={3}><strong>{application.admissionNo}</strong></td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* 2. STUDENT PERSONAL INFORMATION */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">2. Student Personal Information</div>
        <table className="ps-doc-table">
          <tbody>
            <tr>
              <td className="ps-label-cell">Student Full Name</td>
              <td colSpan={2}><strong>{application.applicantName || "—"}</strong></td>
              <td rowSpan={6} style={{ width: 152, textAlign: "center", verticalAlign: "top", padding: 8 }}>
                {application.loginCredentials?.username && (
                  <div
                    style={{
                      border: "1px solid #93C5FD",
                      background: "#EFF6FF",
                      borderRadius: 6,
                      padding: "5px 6px",
                      marginBottom: 8,
                      textAlign: "left",
                      fontSize: 10,
                      lineHeight: 1.35,
                      color: "#142D4E",
                    }}
                  >
                    <div style={{ fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em", color: "#1D4ED8", marginBottom: 2, fontSize: 9.5 }}>
                      Portal Login
                    </div>
                    <div>
                      <span style={{ color: "#475569" }}>User: </span>
                      <strong style={{ wordBreak: "break-all" }}>{application.loginCredentials.username}</strong>
                    </div>
                    <div>
                      <span style={{ color: "#475569" }}>Pass: </span>
                      <strong style={{ wordBreak: "break-all" }}>{application.loginCredentials.password}</strong>
                    </div>
                  </div>
                )}
                <div className="ps-photo-box">
                  {application.studentPhotoUrl ? (
                    <img src={application.studentPhotoUrl} alt="Student" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <>
                      <div className="ps-photo-avatar">{getInitials(application.applicantName) || "ST"}</div>
                      <div style={{ fontSize: 10.5, fontWeight: 600 }}>Passport Photo</div>
                      <div style={{ fontSize: 9.5, color: "#4b5563" }}>
                        {application.documents?.find((d) => d.name === "Student Photo" || d.name === "Student Photograph")?.status || "Not Uploaded"}
                      </div>
                    </>
                  )}
                </div>
              </td>
            </tr>
            <tr>
              <td className="ps-label-cell">First Name</td>
              <td colSpan={2}>{application.firstName || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Middle Name</td>
              <td colSpan={2}>{application.middleName || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Last Name</td>
              <td colSpan={2}>{application.lastName || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Name in Regional Language</td>
              <td colSpan={2}>{application.regionalName || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Date of Birth / Age</td>
              <td colSpan={2}>{application.dob || "—"}{application.age ? ` (${application.age})` : ""}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Gender</td>
              <td>{application.gender || "—"}</td>
              <td className="ps-label-cell">Place of Birth</td>
              <td>{application.placeOfBirth || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Nationality</td>
              <td>{application.nationality || "—"}</td>
              <td className="ps-label-cell">Religion / Category</td>
              <td>{application.religion || "—"} / {application.category || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Mother Tongue</td>
              <td>{application.motherTongue || "—"}</td>
              <td className="ps-label-cell">Blood Group</td>
              <td>{application.bloodGroup || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">APAAR ID (Masked)</td>
              <td colSpan={3}>{maskIdentifier(application.apaarMasked)}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Student Mobile</td>
              <td>{application.studentMobile || "—"}</td>
              <td className="ps-label-cell">Email Address</td>
              <td>{application.email || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Medical Information</td>
              <td>{application.medicalInfo || "None"}</td>
              <td className="ps-label-cell">Student Signature</td>
              <td style={{ height: 36, textAlign: "center", verticalAlign: "middle" }}>
                {application.studentSignatureUrl ? (
                  <img src={application.studentSignatureUrl} alt="Student signature" style={{ maxHeight: 32, maxWidth: "100%", objectFit: "contain" }} />
                ) : (
                  <span style={{ color: "#9ca3af", fontSize: 10 }}>—</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 3. PARENT AND GUARDIAN DETAILS */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">3. Parent and Guardian Details</div>
        <table className="ps-doc-table">
          <thead>
            <tr>
              <th style={{ width: "22%" }}>Field</th>
              <th style={{ width: "26%" }}>Father</th>
              <th style={{ width: "26%" }}>Mother</th>
              <th style={{ width: "26%" }}>Guardian</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="ps-label-cell">Full Name</td>
              <td><strong>{application.parents?.father?.name || "—"}</strong></td>
              <td><strong>{application.parents?.mother?.name || "—"}</strong></td>
              <td>{application.parents?.guardian?.name || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Relationship</td>
              <td>{application.parents?.father?.relationship || "Father"}</td>
              <td>{application.parents?.mother?.relationship || "Mother"}</td>
              <td>{application.parents?.guardian?.relationship || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Qualification</td>
              <td>{application.parents?.father?.qualification || "—"}</td>
              <td>{application.parents?.mother?.qualification || "—"}</td>
              <td>{application.parents?.guardian?.qualification || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Occupation</td>
              <td>{application.parents?.father?.occupation || "—"}</td>
              <td>{application.parents?.mother?.occupation || "—"}</td>
              <td>{application.parents?.guardian?.occupation || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Designation</td>
              <td>{application.parents?.father?.designation || "—"}</td>
              <td>{application.parents?.mother?.designation || "—"}</td>
              <td>{application.parents?.guardian?.designation || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Annual Income</td>
              <td>{formatINR(application.parents?.father?.annualIncome)}</td>
              <td>{formatINR(application.parents?.mother?.annualIncome)}</td>
              <td>{formatINR(application.parents?.guardian?.annualIncome)}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Mobile Number</td>
              <td>{application.parents?.father?.mobile || "—"}</td>
              <td>{application.parents?.mother?.mobile || "—"}</td>
              <td>{application.parents?.guardian?.mobile || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Email Address</td>
              <td>{application.parents?.father?.email || "—"}</td>
              <td>{application.parents?.mother?.email || "—"}</td>
              <td>{application.parents?.guardian?.email || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Office Address</td>
              <td>{application.parents?.father?.officeAddress || "—"}</td>
              <td>{application.parents?.mother?.officeAddress || "—"}</td>
              <td>{application.parents?.guardian?.officeAddress || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Photograph</td>
              <td style={{ textAlign: "center" }}>
                {application.parents?.father?.photoUrl ? (
                  <img src={application.parents.father.photoUrl} alt="Father" style={{ width: 42, height: 48, objectFit: "cover", border: "1px solid #9ca3af" }} />
                ) : (
                  <span style={{ fontSize: 10.5, color: "#4b5563" }}>
                    {application.parents?.father?.name && application.parents.father.name !== "—" ? `[${getInitials(application.parents.father.name)}]` : "—"}
                  </span>
                )}
              </td>
              <td style={{ textAlign: "center" }}>
                {application.parents?.mother?.photoUrl ? (
                  <img src={application.parents.mother.photoUrl} alt="Mother" style={{ width: 42, height: 48, objectFit: "cover", border: "1px solid #9ca3af" }} />
                ) : (
                  <span style={{ fontSize: 10.5, color: "#4b5563" }}>
                    {application.parents?.mother?.name && application.parents.mother.name !== "—" ? `[${getInitials(application.parents.mother.name)}]` : "—"}
                  </span>
                )}
              </td>
              <td style={{ textAlign: "center", fontSize: 10.5, color: "#4b5563" }}>
                {application.parents?.guardian?.photoUrl ? (
                  <img src={application.parents.guardian.photoUrl} alt="Guardian" style={{ width: 42, height: 48, objectFit: "cover", border: "1px solid #9ca3af" }} />
                ) : (
                  "—"
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 4. CORRESPONDENCE ADDRESS */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">4. Correspondence Address</div>
        <table className="ps-doc-table">
          <tbody>
            <tr>
              <td className="ps-label-cell">Complete Address</td>
              <td colSpan={3}>{renderAddressLine(application.correspondenceAddress)}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Landmark</td>
              <td>{application.correspondenceAddress?.landmark || "—"}</td>
              <td className="ps-label-cell">City / Taluka</td>
              <td>{application.correspondenceAddress?.city || "—"} / {application.correspondenceAddress?.taluka || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">District / State</td>
              <td>{application.correspondenceAddress?.district || "—"}, {application.correspondenceAddress?.state || "—"}</td>
              <td className="ps-label-cell">Country / PIN Code</td>
              <td>{application.correspondenceAddress?.country || "India"} - {application.correspondenceAddress?.pinCode || "—"}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 5. PERMANENT ADDRESS */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">5. Permanent Address</div>
        <table className="ps-doc-table">
          <tbody>
            <tr>
              <td className="ps-label-cell">Complete Address</td>
              <td colSpan={3}>{renderAddressLine(application.permanentAddress)}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Landmark</td>
              <td>{application.permanentAddress?.landmark || "—"}</td>
              <td className="ps-label-cell">City / Taluka</td>
              <td>{application.permanentAddress?.city || "—"} / {application.permanentAddress?.taluka || "—"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">District / State</td>
              <td>{application.permanentAddress?.district || "—"}, {application.permanentAddress?.state || "—"}</td>
              <td className="ps-label-cell">Country / PIN Code</td>
              <td>{application.permanentAddress?.country || "India"} - {application.permanentAddress?.pinCode || "—"}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 6. PREVIOUS EDUCATION DETAILS */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">6. Previous Education Details</div>
        <table className="ps-doc-table">
          <thead>
            <tr>
              <th>Previous School Name</th>
              <th>Board</th>
              <th>Previous Class</th>
              <th>Academic Year</th>
              <th>Medium</th>
              <th>Marks / Max</th>
              <th>% / Grade</th>
              <th>Result</th>
              <th>LC / TC No.</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{isNursery ? "Not Applicable" : application.previousEducation?.schoolName || "Not Applicable"}</td>
              <td>{isNursery ? "Not Applicable" : application.previousEducation?.board || "—"}</td>
              <td>{isNursery ? "Not Applicable" : application.previousEducation?.previousClass || "—"}</td>
              <td>{isNursery ? "Not Applicable" : application.previousEducation?.academicYear || "—"}</td>
              <td>{isNursery ? "Not Applicable" : application.previousEducation?.medium || "—"}</td>
              <td>
                {isNursery
                  ? "N/A"
                  : `${application.previousEducation?.marksObtained || "—"} / ${application.previousEducation?.maxMarks || "—"}`}
              </td>
              <td>{isNursery ? "N/A" : application.previousEducation?.percentage || application.previousEducation?.grade || "—"}</td>
              <td>{isNursery ? "N/A" : application.previousEducation?.result || "—"}</td>
              <td>{isNursery ? "N/A" : application.previousEducation?.lcNumber || "—"}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 7. SIBLING DETAILS */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">7. Sibling Details (Studying in Same School)</div>
        <table className="ps-doc-table">
          <thead>
            <tr>
              <th>Sibling Name</th>
              <th>Admission Number</th>
              <th>Class</th>
              <th>Division</th>
              <th>Relationship</th>
            </tr>
          </thead>
          <tbody>
            {application.siblings?.length > 0 ? (
              application.siblings.map((sib, idx) => (
                <tr key={idx}>
                  <td>{sib.name}</td>
                  <td>{sib.admissionNo}</td>
                  <td>{sib.className}</td>
                  <td>{sib.division}</td>
                  <td>{sib.relationship}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", color: "#4b5563" }}>Not Applicable</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* 8. DOCUMENT CHECKLIST */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">8. Document Verification Checklist</div>
        <table className="ps-doc-table">
          <thead>
            <tr>
              <th style={{ width: "8%" }}>Sr.</th>
              <th style={{ width: "38%" }}>Document Name</th>
              <th style={{ width: "18%" }}>Requirement</th>
              <th style={{ width: "16%" }}>Submitted</th>
              <th style={{ width: "20%" }}>Verification Status</th>
            </tr>
          </thead>
          <tbody>
            {checklistRows.map((row, idx) => {
              const matched = row.docKey
                ? application.documents?.find((d) => d.name === row.docKey || d.name === row.name)
                : null;
              const submitted = matched
                ? matched.submitted !== false
                  ? "Yes"
                  : "No"
                : row.submitted
                ? "Yes"
                : row.req === "Not Applicable"
                ? "N/A"
                : "No";
              const status = matched ? matched.status : row.status;
              return (
                <tr key={`${row.name}-${idx}`}>
                  <td>{idx + 1}</td>
                  <td>{row.name}</td>
                  <td>{row.req}</td>
                  <td>{submitted}</td>
                  <td><strong>{status}</strong></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* 9. ADMISSION ASSESSMENT DETAILS */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">9. Admission Assessment Details</div>
        <table className="ps-doc-table">
          <tbody>
            <tr>
              <td className="ps-label-cell">Entrance Exam Date</td>
              <td>{application.assessment?.examDate || "Pending"}</td>
              <td className="ps-label-cell">Marks Obtained / Max</td>
              <td>
                {application.assessment?.marksObtained
                  ? `${application.assessment.marksObtained} / ${application.assessment.maxMarks || "—"}`
                  : "Pending"}
              </td>
            </tr>
            <tr>
              <td className="ps-label-cell">Interview Date</td>
              <td>{application.assessment?.interviewDate || "Pending"}</td>
              <td className="ps-label-cell">Interview Result</td>
              <td>{application.assessment?.interviewResult || "Pending"}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Merit Position</td>
              <td>{application.assessment?.meritPosition || "To Be Assigned"}</td>
              <td className="ps-label-cell">Admission Decision</td>
              <td><strong>{application.assessment?.decision || "Pending Review"}</strong></td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 10. FEE INFORMATION */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">10. Fee Information</div>
        <table className="ps-doc-table">
          <tbody>
            <tr>
              <td className="ps-label-cell">Registration Fee</td>
              <td>{formatINR(application.fees?.formFee || 500)} ({application.fees?.formFeePaid ? "Paid" : "Pending"})</td>
              <td className="ps-label-cell">Admission Fee</td>
              <td>{formatINR(application.fees?.admissionFee || 18500)}</td>
            </tr>
            <tr>
              <td className="ps-label-cell">Amount Paid</td>
              <td>{formatINR(application.fees?.paidAmount || 0)}</td>
              <td className="ps-label-cell">Outstanding Balance</td>
              <td><strong>{formatINR(feeBalance)}</strong></td>
            </tr>
            <tr>
              <td className="ps-label-cell">Receipt Number</td>
              <td>{application.fees?.receiptNo || application.fees?.formReceiptNo || "Pending"}</td>
              <td className="ps-label-cell">Payment Date / Status</td>
              <td>{application.fees?.paidDate || application.applicationDate || "—"} · <strong>{paymentStatus}</strong></td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* 11. DECLARATION */}
      <section className="ps-doc-section">
        <div className="ps-doc-heading">11. Declaration by Parent / Guardian</div>
        <div style={{ border: "1px solid #1f2937", padding: "8px 10px", fontSize: 11.5 }}>
          I hereby declare that the particulars furnished in this admission application form are true, complete, and correct to the best of my knowledge and belief. I agree to abide by the rules, regulations, and fee policies of <strong>{school.name}</strong> and understand that any false information may result in cancellation of admission.
        </div>
      </section>

      {/* 12. SIGNATURE SECTION */}
      <section className="ps-doc-section">
        <table className="ps-doc-table">
          <tbody>
            <tr>
              <td style={{ width: "25%", textAlign: "center", paddingTop: 8 }}>
                <div className="ps-sig-box">
                  {application.studentSignatureUrl && (
                    <img src={application.studentSignatureUrl} alt="Student signature" style={{ maxHeight: 40, maxWidth: "100%", objectFit: "contain" }} />
                  )}
                </div>
                <strong>Student Signature</strong>
              </td>
              <td style={{ width: "25%", textAlign: "center", paddingTop: 8 }}>
                <div className="ps-sig-box">
                  {application.parentSignatureUrl && (
                    <img src={application.parentSignatureUrl} alt="Parent signature" style={{ maxHeight: 40, maxWidth: "100%", objectFit: "contain" }} />
                  )}
                </div>
                <strong>Father / Mother / Guardian</strong>
              </td>
              <td style={{ width: "25%", textAlign: "center", paddingTop: 8 }}>
                <div className="ps-sig-box" />
                <strong>Admission Officer</strong>
              </td>
              <td style={{ width: "25%", textAlign: "center", paddingTop: 8 }}>
                <div className="ps-sig-box" />
                <strong>Principal</strong>
              </td>
            </tr>
            <tr>
              <td colSpan={2}><strong>Place:</strong> {application.declarationPlace || application.correspondenceAddress?.city || "Pune, Maharashtra"}</td>
              <td><strong>Date:</strong> {application.declarationDate || application.applicationDate || new Date().toISOString().slice(0, 10)}</td>
              <td style={{ textAlign: "center", color: "#4b5563" }}>[ School Official Stamp ]</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* FOOTER */}
      <footer
        style={{
          marginTop: 12,
          paddingTop: 8,
          borderTop: "1px solid #9ca3af",
          display: "flex",
          justifyContent: "space-between",
          fontSize: 10,
          color: "#4b5563",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <span>Generated on: {generatedTimestamp}</span>
        <span>Application No: {application.applicationNo || "Preview"}</span>
        <span>Page 1</span>
        <span>Powered by PowerStudent ERP</span>
      </footer>
    </article>
  );
}
