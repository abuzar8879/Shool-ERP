import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "../components/ui/index.js";

const SIS_PAGES = {
  directory: "Student Directory",
  allocation: "Class & Section Allocation",
  "house-club": "House & Club Allocation",
  "promotion-transfer": "Promotion & Transfer",
  "id-cards": "ID Card Generation",
  reports: "Reports & Export",
  profile: "Student 360° Portfolio",
  edit: "Edit Student Profile",
};

export default function SisPlaceholderPage({ subpage = "directory", studentId = "" }) {
  const navigate = useNavigate();
  const title = SIS_PAGES[subpage] || SIS_PAGES.directory;
  const showBack = subpage === "profile" || subpage === "edit";

  return (
    <div>
      {showBack && (
        <Button
          variant="ghost"
          size="sm"
          icon={<ArrowLeft size={14} />}
          onClick={() => navigate("/workspace/students")}
          style={{ marginBottom: 8, paddingLeft: 0 }}
        >
          Back to Student Directory
        </Button>
      )}
      <h1
        style={{
          margin: 0,
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: "-0.02em",
          color: "var(--heading)",
        }}
      >
        {title}
      </h1>
      {showBack && studentId && (
        <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
          Student ID: {studentId}
        </p>
      )}
    </div>
  );
}
