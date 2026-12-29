/**
 * Shared reusable Question Bank store (`ps_question_bank_v1`).
 * Editing a question here never mutates already-published quizzes or past attempts
 * because quizzes store immutable question snapshots on publish.
 */

const STORAGE_KEY = "ps_question_bank_v1";
const listeners = new Set();

export const QUESTION_TYPES = [
  "Multiple Choice (Single Answer)",
  "Multiple Choice (Multiple Answers)",
  "True / False",
  "Fill in the Blanks",
  "Short Answer",
  "Descriptive Answer",
];

export const DIFFICULTY_LEVELS = ["Easy", "Medium", "Hard"];

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { questions: [] };
    const parsed = JSON.parse(raw);
    return { questions: Array.isArray(parsed?.questions) ? parsed.questions : [] };
  } catch {
    return { questions: [] };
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

export function subscribeQuestionBank(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  return true;
}

export function getQuestions(scope = {}, filters = {}) {
  const q = String(filters.search || "").trim().toLowerCase();
  return [...state.questions]
    .filter((item) => matchesScope(item, scope))
    .filter((item) => (filters.includeInactive ? true : item.isActive !== false))
    .filter((item) => (!filters.className || filters.className === "ALL" || item.className === filters.className))
    .filter((item) => (!filters.subjectId || filters.subjectId === "ALL" || item.subjectId === filters.subjectId))
    .filter((item) => (!filters.chapter || filters.chapter === "ALL" || (item.chapter || "").toLowerCase().includes(String(filters.chapter).toLowerCase())))
    .filter((item) => (!filters.topic || filters.topic === "ALL" || (item.topic || "").toLowerCase().includes(String(filters.topic).toLowerCase())))
    .filter((item) => (!filters.questionType || filters.questionType === "ALL" || item.questionType === filters.questionType))
    .filter((item) => (!filters.difficulty || filters.difficulty === "ALL" || item.difficulty === filters.difficulty))
    .filter((item) => {
      if (!q) return true;
      return `${item.text} ${item.chapter || ""} ${item.topic || ""}`.toLowerCase().includes(q);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function saveQuestion(data = {}, scope = {}) {
  if (!String(data.text || "").trim()) throw new Error("Question text is required.");
  const marks = Number(data.marks);
  if (!Number.isFinite(marks) || marks <= 0) throw new Error("Marks must be greater than 0.");
  const now = new Date().toISOString();
  const prev = data.id ? state.questions.find((q) => q.id === data.id) : null;
  const saved = {
    ...prev,
    ...data,
    id: data.id || uid("qb"),
    schoolId: String(scope.schoolId || prev?.schoolId || "default-school"),
    branchId: String(scope.branchId || prev?.branchId || "main-campus"),
    questionType: data.questionType || "Multiple Choice (Single Answer)",
    options: Array.isArray(data.options) ? data.options : ["", "", "", ""],
    marks,
    difficulty: data.difficulty || "Medium",
    isActive: prev ? prev.isActive !== false : true,
    createdAt: prev?.createdAt || now,
    updatedAt: now,
  };
  state = {
    questions: prev
      ? state.questions.map((q) => (q.id === saved.id ? saved : q))
      : [saved, ...state.questions],
  };
  persist();
  notify();
  return saved;
}

export function duplicateQuestion(id) {
  const src = state.questions.find((q) => q.id === id);
  if (!src) return null;
  return saveQuestion(
    { ...src, id: "", text: `${src.text} (Copy)` },
    { schoolId: src.schoolId, branchId: src.branchId }
  );
}

export function toggleQuestionActive(id) {
  state = {
    questions: state.questions.map((q) =>
      q.id === id ? { ...q, isActive: q.isActive === false, updatedAt: new Date().toISOString() } : q
    ),
  };
  persist();
  notify();
}
