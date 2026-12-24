/**
 * Shared Academic Year and Branch resolution helpers.
 * Ensures school-wide academic years (branchId === "ALL") apply to all active branches,
 * while branch-specific academic years apply to their respective branch.
 */

export function getApplicableAcademicYears(academicYears = [], branchId = "") {
  return academicYears.filter(
    (y) => !y.isArchived && (y.branchId === "ALL" || !y.branchId || y.branchId === branchId)
  );
}

export function resolveApplicableActiveYear(academicYears = [], branchId = "") {
  const applicable = getApplicableAcademicYears(academicYears, branchId);
  // Prefer a branch-specific active year if one exists, otherwise fall back to school-wide active year
  return (
    applicable.find((y) => y.isActive && y.branchId === branchId) ||
    applicable.find((y) => y.isActive) ||
    null
  );
}

export function resolveViewedYear(academicYears = [], selectedYearId = "", branchId = "") {
  const applicable = getApplicableAcademicYears(academicYears, branchId);
  if (selectedYearId) {
    const match = applicable.find((y) => y.id === selectedYearId);
    if (match) return match;
  }
  return resolveApplicableActiveYear(academicYears, branchId) || applicable[0] || null;
}
