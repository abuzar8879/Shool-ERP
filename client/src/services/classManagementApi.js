/**
 * Unified Class, Sections & Seat Capacity API Layer (Phase 4, Step 4.2).
 *
 * Intentionally targets `/api/v1/classes/unified` on the per-school database
 * rather than `powerstudent_demo`.
 */
import { request } from "../utils/api.js";

export async function fetchUnifiedClasses({ branchId = "", academicYearId = "" } = {}) {
  const qs = new URLSearchParams();
  if (branchId) qs.set("branchId", branchId);
  if (academicYearId) qs.set("academicYearId", academicYearId);
  return request(`/api/v1/classes/unified?${qs.toString()}`);
}

export async function createUnifiedClass(payload) {
  return request("/api/v1/classes/unified", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateUnifiedClass(classId, payload) {
  return request(`/api/v1/classes/unified/${encodeURIComponent(classId)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function bulkCreateUnifiedClasses(payload) {
  return request("/api/v1/classes/unified/bulk", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
