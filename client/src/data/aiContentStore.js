/**
 * Shared frontend store for AI-Generated Content History (`ps_ai_generated_content_v1`).
 * Reused by Generate Content and Generated Content History.
 */

const STORAGE_KEY = "ps_ai_generated_content_v1";
const listeners = new Set();

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { records: [] };
    const parsed = JSON.parse(raw);
    return { records: Array.isArray(parsed?.records) ? parsed.records : [] };
  } catch {
    return { records: [] };
  }
}

let state = readStorage();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribeAiContentStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function getAiContents(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.records]
    .filter((r) => matchesScope(r, scope))
    .filter((r) => (!filters.className || filters.className === "ALL" || r.className === filters.className))
    .filter((r) => (!filters.subjectId || filters.subjectId === "ALL" || r.subjectId === filters.subjectId))
    .filter((r) => (!filters.contentType || filters.contentType === "ALL" || r.contentType === filters.contentType))
    .filter((r) => (!filters.status || filters.status === "ALL" || r.status === filters.status))
    .filter((r) => (!filters.language || filters.language === "ALL" || r.language === filters.language))
    .filter((r) => (!filters.difficulty || filters.difficulty === "ALL" || r.difficulty === filters.difficulty))
    .filter((r) => (!q || `${r.title} ${r.chapterName || ""} ${r.topicName || ""}`.toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getAiContentById(id) {
  return state.records.find((r) => r.id === id) || null;
}

export function saveAiContent(record = {}) {
  const now = new Date().toISOString();
  const prev = record.id ? state.records.find((r) => r.id === record.id) : null;
  const saved = {
    ...prev,
    ...record,
    id: record.id || uid("ai"),
    schoolId: String(record.schoolId || prev?.schoolId || "default-school"),
    branchId: String(record.branchId || prev?.branchId || "main-campus"),
    academicYearId: String(record.academicYearId || prev?.academicYearId || "ay-2026-27"),
    generationMode: record.generationMode || "Demo",
    status: record.status || prev?.status || "Draft",
    linkedDestinationIds: { ...(prev?.linkedDestinationIds || {}), ...(record.linkedDestinationIds || {}) },
    createdAt: prev?.createdAt || now,
    updatedAt: now,
  };
  state = {
    records: prev
      ? state.records.map((r) => (r.id === saved.id ? saved : r))
      : [saved, ...state.records],
  };
  persist();
  notify();
  return saved;
}

export function markAiContentLinked(id, destKey, destId) {
  const target = state.records.find((r) => r.id === id);
  if (!target) return;
  const updated = {
    ...target,
    status: "Published",
    linkedDestinationIds: { ...(target.linkedDestinationIds || {}), [destKey]: destId },
    updatedAt: new Date().toISOString(),
  };
  state = { records: state.records.map((r) => (r.id === id ? updated : r)) };
  persist();
  notify();
}

export function archiveAiContent(id) {
  state = {
    records: state.records.map((r) =>
      r.id === id ? { ...r, status: "Archived", updatedAt: new Date().toISOString() } : r
    ),
  };
  persist();
  notify();
}

export function duplicateAiContent(id) {
  const src = state.records.find((r) => r.id === id);
  if (!src) return null;
  return saveAiContent({
    ...src,
    id: undefined,
    title: `${src.title} (Copy)`,
    status: "Draft",
    linkedDestinationIds: {},
  });
}

export function deleteAiContent(id) {
  const target = state.records.find((r) => r.id === id);
  if (!target) return;
  const hasLinks = target.linkedDestinationIds && Object.keys(target.linkedDestinationIds).length > 0;
  if (target.status !== "Draft" && target.status !== "Generated") {
    throw new Error("Only unlinked drafts or generated records can be deleted. Archive published records instead.");
  }
  if (hasLinks) {
    throw new Error("Cannot delete a record linked to published destination materials.");
  }
  state = { records: state.records.filter((r) => r.id !== id) };
  persist();
  notify();
}
