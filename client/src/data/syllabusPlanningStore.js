/**
 * Shared frontend store for Syllabus Planning.
 * Reuses academicPlanningStore.js and prepares stable unit/topic IDs for
 * upcoming Lesson Planning, Teacher Work Diary, and Academic Reports modules.
 */

import { getAcademicPlans, getPublishedPlans } from "./academicPlanningStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_syllabus_plans_v1";
const listeners = new Set();

export const TEACHING_METHODS = [
  "Classroom Teaching",
  "Practical",
  "Activity Based",
  "Demonstration",
  "Group Discussion",
  "Digital Learning",
  "Other",
];

export const TOPIC_STATUSES = ["Not Started", "In Progress", "Completed"];

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { plans: [] };
    const parsed = JSON.parse(raw);
    return { plans: Array.isArray(parsed?.plans) ? parsed.plans : [] };
  } catch {
    return { plans: [] };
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

export function subscribeSyllabusPlanStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Converts a published Academic Plan's rows into syllabus units.
 * Keeps stable planRowId so Lesson Planning & Work Diary link cleanly.
 */
export function importUnitsFromAcademicPlan(academicPlan) {
  if (!academicPlan || !Array.isArray(academicPlan.rows)) return [];
  return academicPlan.rows.map((row, idx) => ({
    id: row.id ? `unit-${row.id}` : uid("unit"),
    planRowId: row.id || "",
    unitNumber: idx + 1,
    unitName: String(row.unit || `Unit ${idx + 1}`).trim(),
    term: row.term || "Term 1",
    month: row.month || "",
    startDate: row.startDate || academicPlan.startDate || "",
    endDate: row.endDate || academicPlan.endDate || "",
    allocatedPeriods: Math.max(0, Number(row.plannedPeriods) || 0),
    objectives: String(row.objectives || "").trim(),
    topics: [],
  }));
}

/**
 * Computes unit- and syllabus-level totals and teaching progress.
 * Progress is strictly derived from actual topic statuses (defaults to 0%).
 */
export function computeSyllabusMetrics(syllabusOrUnits = []) {
  const units = Array.isArray(syllabusOrUnits)
    ? syllabusOrUnits
    : Array.isArray(syllabusOrUnits?.units)
    ? syllabusOrUnits.units
    : [];

  let totalTopics = 0;
  let allocatedPeriods = 0;
  let usedPeriods = 0;
  let completedTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;

  const unitSummaries = units.map((u) => {
    const uAlloc = Math.max(0, Number(u.allocatedPeriods) || 0);
    const topics = Array.isArray(u.topics) ? u.topics : [];
    let uUsed = 0;
    topics.forEach((t) => {
      totalTopics += 1;
      uUsed += Math.max(0, Number(t.requiredPeriods) || 0);
      if (t.status === "Completed") completedTopics += 1;
      else if (t.status === "In Progress") inProgressTopics += 1;
      else notStartedTopics += 1;
    });
    allocatedPeriods += uAlloc;
    usedPeriods += uUsed;
    return {
      id: u.id,
      allocatedPeriods: uAlloc,
      usedPeriods: uUsed,
      remainingPeriods: uAlloc - uUsed,
      topicCount: topics.length,
    };
  });

  const completionPercent = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    totalUnits: units.length,
    totalTopics,
    allocatedPeriods,
    usedPeriods,
    remainingPeriods: allocatedPeriods - usedPeriods,
    completedTopics,
    inProgressTopics,
    notStartedTopics,
    completionPercent,
    unitSummaries,
  };
}

export function getSyllabusPlans(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.plans]
    .filter((s) => matchesScope(s, scope))
    .filter((s) => (!filters.className || filters.className === "ALL" || s.className === filters.className))
    .filter((s) => (!filters.sectionName || filters.sectionName === "ALL" || s.sectionName === filters.sectionName))
    .filter((s) => (!filters.subjectId || filters.subjectId === "ALL" || s.subjectId === filters.subjectId))
    .filter((s) => (!filters.teacherId || filters.teacherId === "ALL" || s.teacherId === filters.teacherId))
    .filter((s) => (!filters.status || filters.status === "ALL" || s.status === filters.status))
    .filter((s) => {
      if (!q) return true;
      const sub = getSubjectById(s.subjectId);
      const tch = getTeacherById(s.teacherId);
      const hay = `${s.className} ${s.sectionName} ${sub?.name || ""} ${tch?.name || ""} ${s.textbookName || ""} ${s.academicPlanTitle || ""}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getSyllabusById(id) {
  return state.plans.find((p) => p.id === id) || null;
}

export function getSyllabusByPlanId(academicPlanId, scope = {}) {
  if (!academicPlanId) return null;
  return (
    state.plans.find(
      (s) => s.academicPlanId === academicPlanId && matchesScope(s, scope)
    ) || null
  );
}

export function getPendingAcademicPlans(scope = {}) {
  const published = getPublishedPlans(scope);
  const coveredPlanIds = new Set(
    state.plans
      .filter((s) => matchesScope(s, scope))
      .map((s) => s.academicPlanId)
  );
  return published.filter((p) => !coveredPlanIds.has(p.id));
}

export function getPublishedSyllabusForLessonPlanning(scope = {}, className, sectionName, subjectId) {
  return state.plans.find(
    (s) =>
      matchesScope(s, scope) &&
      s.status === "Published" &&
      s.className === className &&
      s.sectionName === sectionName &&
      s.subjectId === subjectId
  ) || null;
}

export function getSyllabusCompletionReport(scope = {}) {
  return getSyllabusPlans(scope).map((s) => {
    const m = computeSyllabusMetrics(s);
    return {
      syllabusId: s.id,
      academicPlanId: s.academicPlanId,
      className: s.className,
      sectionName: s.sectionName,
      subjectId: s.subjectId,
      teacherId: s.teacherId,
      status: s.status,
      ...m,
    };
  });
}

function preserveExistingTopicProgress(oldUnits = [], nextUnits = []) {
  const statusMap = new Map();
  oldUnits.forEach((u) => {
    (u.topics || []).forEach((t) => {
      if (t.id && t.status) statusMap.set(t.id, t.status);
    });
  });
  return nextUnits.map((u) => ({
    ...u,
    id: u.id || uid("unit"),
    topics: (u.topics || []).map((t) => ({
      ...t,
      id: t.id || uid("topic"),
      // Never overwrite actual recorded progress; new topics start at Not Started
      status: statusMap.get(t.id) || t.status || "Not Started",
    })),
  }));
}

function validateForPublish(linkedPlan, units, yearRange = null) {
  if (!linkedPlan || linkedPlan.status !== "Published") {
    throw new Error("A published Academic Plan is required before publishing the syllabus.");
  }
  if (!Array.isArray(units) || units.length === 0) {
    throw new Error("Add at least one unit/chapter before publishing.");
  }

  for (let i = 0; i < units.length; i += 1) {
    const u = units[i];
    const uName = u.unitName || `Unit ${i + 1}`;
    const topics = Array.isArray(u.topics) ? u.topics : [];
    if (topics.length === 0) {
      throw new Error(`${uName} has no topics. Add at least one topic before publishing.`);
    }
    let unitSum = 0;
    for (let j = 0; j < topics.length; j += 1) {
      const t = topics[j];
      if (!String(t.name || "").trim()) {
        throw new Error(`${uName}, Topic ${j + 1} requires a topic name.`);
      }
      const req = Number(t.requiredPeriods);
      if (!Number.isFinite(req) || req <= 0) {
        throw new Error(`${uName} → "${t.name}": required periods must be greater than 0.`);
      }
      unitSum += req;
    }
    const alloc = Math.max(0, Number(u.allocatedPeriods) || 0);
    if (alloc > 0 && unitSum > alloc) {
      throw new Error(`${uName}: total topic periods (${unitSum}) exceed unit allocation (${alloc}).`);
    }
    if (yearRange?.startDate && yearRange?.endDate) {
      if (u.startDate && (u.startDate < yearRange.startDate || u.startDate > yearRange.endDate)) {
        throw new Error(`${uName}: start date (${u.startDate}) is outside the selected academic year.`);
      }
      if (u.endDate && (u.endDate < yearRange.startDate || u.endDate > yearRange.endDate)) {
        throw new Error(`${uName}: end date (${u.endDate}) is outside the selected academic year.`);
      }
    }
  }
}

export function saveSyllabusPlan({
  id = "",
  scope = {},
  academicPlanId,
  className,
  sectionName,
  subjectId,
  teacherId = "",
  textbookName = "",
  referenceBook = "",
  description = "",
  units = [],
  status = "Draft",
  yearRange = null,
  createdBy = "School Admin",
}) {
  if (!academicPlanId) throw new Error("A linked Academic Plan is required.");
  if (!className || !sectionName || !subjectId) {
    throw new Error("Class, section, and subject are required.");
  }

  const allPlansInScope = getAcademicPlans(scope);
  const linkedPlan = allPlansInScope.find((p) => p.id === academicPlanId);

  if (status === "Published") {
    validateForPublish(linkedPlan, units, yearRange);
  } else {
    // Allow incomplete drafts, but still forbid negative topic periods
    for (const u of units) {
      for (const t of u.topics || []) {
        if (t.requiredPeriods !== "" && Number(t.requiredPeriods) < 0) {
          throw new Error(`Topic "${t.name || "Untitled"}" cannot have negative periods.`);
        }
      }
    }
  }

  const now = new Date().toISOString();

  if (id) {
    const existing = state.plans.find((p) => p.id === id);
    if (!existing) throw new Error("Syllabus plan not found.");
    const mergedUnits = preserveExistingTopicProgress(existing.units, units);
    const metrics = computeSyllabusMetrics(mergedUnits);
    const prevHistory = Array.isArray(existing.history) ? existing.history : [];
    const nextHistory =
      existing.status === "Published" && status === "Published"
        ? [
            {
              version: existing.version || 1,
              publishedAt: existing.publishedAt || existing.updatedAt,
              publishedBy: existing.publishedBy || createdBy,
              totalUnits: computeSyllabusMetrics(existing.units).totalUnits,
              totalTopics: computeSyllabusMetrics(existing.units).totalTopics,
            },
            ...prevHistory,
          ].slice(0, 15)
        : prevHistory;

    const updated = {
      ...existing,
      academicPlanTitle: linkedPlan?.title || existing.academicPlanTitle || "",
      teacherId: teacherId || linkedPlan?.teacherId || existing.teacherId || "",
      textbookName: String(textbookName || "").trim(),
      referenceBook: String(referenceBook || "").trim(),
      description: String(description || "").trim(),
      units: mergedUnits,
      metrics,
      status,
      version: status === "Published" ? (existing.version || 0) + 1 : existing.version || 0,
      history: nextHistory,
      updatedAt: now,
      ...(status === "Published" ? { publishedAt: now, publishedBy: createdBy } : {}),
    };

    state = { plans: state.plans.map((p) => (p.id === id ? updated : p)) };
    persist();
    notify();
    return updated;
  }

  // Prevent duplicate active syllabus for same plan / class / section / subject
  const dup = state.plans.find(
    (s) =>
      matchesScope(s, scope) &&
      (s.academicPlanId === academicPlanId ||
        (s.className === className && s.sectionName === sectionName && s.subjectId === subjectId))
  );
  if (dup) {
    throw new Error(`A syllabus already exists for ${className} Section ${sectionName} and this subject. Edit the existing record instead.`);
  }

  const normalizedUnits = preserveExistingTopicProgress([], units);
  const metrics = computeSyllabusMetrics(normalizedUnits);

  const created = {
    id: uid("syl"),
    schoolId: String(scope.schoolId || "default-school"),
    branchId: String(scope.branchId || "main-campus"),
    academicYearId: String(scope.academicYearId || "ay-2026-27"),
    academicPlanId,
    academicPlanTitle: linkedPlan?.title || "",
    className,
    sectionName,
    subjectId,
    teacherId: teacherId || linkedPlan?.teacherId || "",
    textbookName: String(textbookName || "").trim(),
    referenceBook: String(referenceBook || "").trim(),
    description: String(description || "").trim(),
    units: normalizedUnits,
    metrics,
    status,
    version: status === "Published" ? 1 : 0,
    history: [],
    createdBy,
    createdAt: now,
    updatedAt: now,
    ...(status === "Published" ? { publishedAt: now, publishedBy: createdBy } : {}),
  };

  state = { plans: [created, ...state.plans] };
  persist();
  notify();
  return created;
}

export function publishSyllabusById(id, yearRange = null, publishedBy = "School Admin") {
  const target = state.plans.find((p) => p.id === id);
  if (!target) throw new Error("Syllabus plan not found.");
  return saveSyllabusPlan({
    ...target,
    scope: { schoolId: target.schoolId, branchId: target.branchId, academicYearId: target.academicYearId },
    status: "Published",
    yearRange,
    createdBy: publishedBy,
  });
}

/**
 * Duplicates a syllabus into a target published academic plan (same or different academic year).
 * Resets topic teaching progress to Not Started so historical progress is never overwritten.
 */
export function duplicateSyllabusToTarget({
  sourceId,
  targetPlan,
  createdBy = "School Admin",
}) {
  const source = state.plans.find((p) => p.id === sourceId);
  if (!source) throw new Error("Source syllabus not found.");
  if (!targetPlan || targetPlan.status !== "Published") {
    throw new Error("Select a published destination Academic Plan.");
  }

  const targetScope = {
    schoolId: targetPlan.schoolId,
    branchId: targetPlan.branchId,
    academicYearId: targetPlan.academicYearId,
  };

  const existing = state.plans.find(
    (s) =>
      matchesScope(s, targetScope) &&
      (s.academicPlanId === targetPlan.id ||
        (s.className === targetPlan.className &&
          s.sectionName === targetPlan.sectionName &&
          s.subjectId === targetPlan.subjectId))
  );
  if (existing) {
    throw new Error(`Destination ${targetPlan.className}-${targetPlan.sectionName} already has a syllabus.`);
  }

  const destUnits = importUnitsFromAcademicPlan(targetPlan);
  const copiedUnits = destUnits.map((du, idx) => {
    const srcUnit = source.units[idx];
    const copiedTopics = (srcUnit?.topics || []).map((t) => ({
      ...t,
      id: uid("topic"),
      status: "Not Started",
    }));
    return { ...du, topics: copiedTopics };
  });

  return saveSyllabusPlan({
    scope: targetScope,
    academicPlanId: targetPlan.id,
    className: targetPlan.className,
    sectionName: targetPlan.sectionName,
    subjectId: targetPlan.subjectId,
    teacherId: targetPlan.teacherId || "",
    textbookName: source.textbookName,
    referenceBook: source.referenceBook,
    description: source.description,
    units: copiedUnits,
    status: "Draft",
    createdBy,
  });
}

/**
 * Future Teacher Work Diary hook to update actual teaching status of a topic.
 */
export function updateTopicProgress(syllabusId, unitId, topicId, status) {
  if (!TOPIC_STATUSES.includes(status)) return null;
  const target = state.plans.find((p) => p.id === syllabusId);
  if (!target) return null;
  const nextUnits = target.units.map((u) => {
    if (u.id !== unitId) return u;
    return {
      ...u,
      topics: (u.topics || []).map((t) => (t.id === topicId ? { ...t, status } : t)),
    };
  });
  const updated = {
    ...target,
    units: nextUnits,
    metrics: computeSyllabusMetrics(nextUnits),
    updatedAt: new Date().toISOString(),
  };
  state = { plans: state.plans.map((p) => (p.id === syllabusId ? updated : p)) };
  persist();
  notify();
  return updated;
}
