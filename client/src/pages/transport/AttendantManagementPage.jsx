import React from "react";

export default function AttendantManagementPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool; void activeBranch; void activeYear; void academicYears; void user; void permissions;
  return (
    <div style={{ padding: "4px 0" }}>
      <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
        Attendant Management
      </h1>
    </div>
  );
}
