import React, { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { MOCK_APPLICATIONS, MOCK_SCHOOL } from "../data/mockDemoData.js";
import { getDemoApplicationById } from "../data/demoApplicationStore.js";
import { ApplicationFormDocument } from "../components/ApplicationFormDocument.jsx";

export default function ApplicationFormViewPage() {
  const { applicationId } = useParams();
  const navigate = useNavigate();

  const application = useMemo(
    () => getDemoApplicationById(applicationId) || MOCK_APPLICATIONS[0],
    [applicationId]
  );

  function handleBack() {
    if (window.opener) {
      window.close();
    } else {
      navigate("/workspace/applications");
    }
  }

  return (
    <div className="ps-form-page-bg">
      <style>{`
        .ps-form-page-bg {
          min-height: 100vh;
          background: #e5e7eb;
          padding: 18px 16px 40px;
          font-family: "Inter", system-ui, -apple-system, sans-serif;
          color: #111827;
        }
        .ps-form-toolbar {
          max-width: 210mm;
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
        <button type="button" className="ps-form-btn" onClick={handleBack}>
          <ArrowLeft size={15} /> Back to Applications
        </button>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="ps-form-btn" onClick={() => window.print()}>
            <Download size={15} /> Download PDF
          </button>
          <button type="button" className="ps-form-btn ps-form-btn-primary" onClick={() => window.print()}>
            <Printer size={15} /> Print Application Form
          </button>
        </div>
      </div>

      <ApplicationFormDocument application={application} school={MOCK_SCHOOL} />
    </div>
  );
}
