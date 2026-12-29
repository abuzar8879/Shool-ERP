/**
 * Shared frontend store for Quizzes & Student Attempts (`ps_quizzes_v1`).
 *
 * IMPORTANT SECURITY NOTE:
 * Browser-only storage (localStorage) is strictly for frontend demo & testing.
 * Secure answer hiding, authoritative server-side timers, auth enforcement,
 * and tamper-proof scoring require backend integration before real exams.
 */

import { getEnrolledStudents } from "./studentDirectoryStore.js";
import { getSubjectById } from "./subjectManagementStore.js";
import { getTeacherById } from "./teacherStore.js";

const STORAGE_KEY = "ps_quizzes_v1";
const listeners = new Set();

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { quizzes: [], attempts: [] };
    const parsed = JSON.parse(raw);
    return {
      quizzes: Array.isArray(parsed?.quizzes) ? parsed.quizzes : [],
      attempts: Array.isArray(parsed?.attempts) ? parsed.attempts : [],
    };
  } catch {
    return { quizzes: [], attempts: [] };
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

export function subscribeQuizStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function matchesScope(rec, scope = {}) {
  if (scope.schoolId && rec.schoolId && rec.schoolId !== scope.schoolId) return false;
  if (scope.branchId && rec.branchId && rec.branchId !== scope.branchId) return false;
  if (scope.academicYearId && rec.academicYearId && rec.academicYearId !== scope.academicYearId) return false;
  return true;
}

export function deriveQuizStatus(quiz, nowMs = Date.now()) {
  if (!quiz) return "Draft";
  if (quiz.isClosed) return "Closed";
  if (quiz.isDraft) return "Draft";
  const startMs = quiz.startAt ? new Date(quiz.startAt).getTime() : 0;
  const endMs = quiz.endAt ? new Date(quiz.endAt).getTime() : 0;
  if (startMs && nowMs < startMs) return "Scheduled";
  if (endMs && nowMs > endMs) return "Closed";
  return "Active";
}

export function isManualQuestionType(qType) {
  return qType === "Short Answer" || qType === "Descriptive Answer";
}

export function resolveQuizAssignedStudentIds(q) {
  const students = getEnrolledStudents().filter((s) => s.status === "Active");
  if (!q) return [];
  if (q.assignMode === "SELECTED_STUDENTS") {
    return Array.isArray(q.selectedStudentIds) ? q.selectedStudentIds : [];
  }
  if (q.assignMode === "SELECTED_SECTIONS") {
    const secs = Array.isArray(q.sectionNames) ? q.sectionNames : [];
    return students.filter((s) => s.className === q.className && secs.includes(s.section)).map((s) => s.id);
  }
  return students.filter((s) => s.className === q.className).map((s) => s.id);
}

export function getQuizTotalMarks(questions = []) {
  return (questions || []).reduce((s, q) => s + Math.max(0, Number(q.marks) || 0), 0);
}

export function getQuizzes(scope = {}, filters = {}) {
  const query = String(filters.search || "").trim().toLowerCase();
  return [...state.quizzes]
    .filter((qz) => matchesScope(qz, scope))
    .filter((qz) => (!filters.className || filters.className === "ALL" || qz.className === filters.className))
    .filter((qz) => (!filters.sectionName || filters.sectionName === "ALL" || (qz.sectionNames || []).includes(filters.sectionName)))
    .filter((qz) => (!filters.subjectId || filters.subjectId === "ALL" || qz.subjectId === filters.subjectId))
    .filter((qz) => (!filters.teacherId || filters.teacherId === "ALL" || qz.teacherId === filters.teacherId))
    .filter((qz) => (!filters.status || filters.status === "ALL" || deriveQuizStatus(qz) === filters.status))
    .filter((qz) => (!filters.fromDate || (qz.endAt || "").slice(0, 10) >= filters.fromDate))
    .filter((qz) => (!filters.toDate || (qz.startAt || "").slice(0, 10) <= filters.toDate))
    .filter((qz) => {
      if (!query) return true;
      const sub = getSubjectById(qz.subjectId);
      const tch = getTeacherById(qz.teacherId);
      return `${qz.title} ${qz.className} ${sub?.name || ""} ${tch?.name || ""}`.toLowerCase().includes(query);
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getQuizById(id) {
  return state.quizzes.find((q) => q.id === id) || null;
}

export function getQuizStats(quizId) {
  const quiz = state.quizzes.find((q) => q.id === quizId);
  if (!quiz) return { assigned: 0, attempted: 0, notAttempted: 0, pendingEval: 0, percent: 0 };
  const assignedIds = resolveQuizAssignedStudentIds(quiz);
  const attempts = state.attempts.filter((a) => a.quizId === quizId && a.status !== "In Progress");
  const attemptedSet = new Set(attempts.map((a) => a.studentId));
  const pendingSet = new Set(attempts.filter((a) => a.evaluationStatus === "Pending Evaluation").map((a) => a.studentId));
  const assigned = assignedIds.length;
  const attempted = assignedIds.filter((id) => attemptedSet.has(id)).length;
  return {
    assigned,
    attempted,
    notAttempted: Math.max(0, assigned - attempted),
    pendingEval: pendingSet.size,
    percent: assigned > 0 ? Math.round((attempted / assigned) * 100) : 0,
  };
}

export function saveQuiz({ data = {}, publish = false, createdBy = "School Admin" }) {
  const scope = {
    schoolId: String(data.schoolId || "default-school"),
    branchId: String(data.branchId || "main-campus"),
    academicYearId: String(data.academicYearId || "ay-2026-27"),
  };

  if (publish) {
    if (!String(data.title || "").trim()) throw new Error("Quiz title is required.");
    if (!data.className || !data.subjectId) throw new Error("Class and subject are required.");
    if (!data.startAt || !data.endAt) throw new Error("Start and end date/time are required.");
    if (new Date(data.endAt).getTime() <= new Date(data.startAt).getTime()) {
      throw new Error("End date/time must be after start date/time.");
    }
    if (Number(data.durationMinutes) <= 0) throw new Error("Duration must be greater than 0 minutes.");
    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      throw new Error("Add at least one question before publishing.");
    }
    const eligible = resolveQuizAssignedStudentIds(data);
    if (eligible.length === 0) throw new Error("Assign this quiz to at least one active enrolled student.");
  }

  const now = new Date().toISOString();
  const prev = data.id ? state.quizzes.find((q) => q.id === data.id) : null;
  // Snapshot questions so editing the Question Bank never mutates published quizzes
  const questionSnapshots = JSON.parse(
    JSON.stringify((data.questions || []).map((q, i) => ({ ...q, id: q.id || uid("qq"), order: i + 1 })))
  );

  const saved = {
    ...prev,
    ...data,
    id: data.id || uid("qz"),
    schoolId: scope.schoolId,
    branchId: scope.branchId,
    academicYearId: scope.academicYearId,
    title: String(data.title || "Untitled Quiz").trim(),
    sectionNames: Array.isArray(data.sectionNames) ? data.sectionNames : [],
    selectedStudentIds: Array.isArray(data.selectedStudentIds) ? data.selectedStudentIds : [],
    questions: questionSnapshots,
    totalMarks: getQuizTotalMarks(questionSnapshots),
    durationMinutes: Math.max(1, Number(data.durationMinutes) || 30),
    passingMarks: data.passingMarks === "" || data.passingMarks == null ? null : Number(data.passingMarks),
    isDraft: !publish,
    isClosed: Boolean(prev?.isClosed && !publish),
    createdBy: prev?.createdBy || createdBy,
    createdAt: prev?.createdAt || now,
    updatedAt: now,
    ...(publish ? { publishedAt: now } : {}),
  };

  state = {
    ...state,
    quizzes: prev
      ? state.quizzes.map((q) => (q.id === saved.id ? saved : q))
      : [saved, ...state.quizzes],
  };
  persist();
  notify();
  return saved;
}

export function publishQuizById(id) {
  const target = state.quizzes.find((q) => q.id === id);
  if (!target) throw new Error("Quiz not found.");
  return saveQuiz({ data: target, publish: true, createdBy: target.createdBy });
}

export function extendQuizDeadline(id, newEndAt) {
  const target = state.quizzes.find((q) => q.id === id);
  if (!target) throw new Error("Quiz not found.");
  if (target.startAt && new Date(newEndAt).getTime() <= new Date(target.startAt).getTime()) {
    throw new Error("New deadline must be after start date/time.");
  }
  state = {
    ...state,
    quizzes: state.quizzes.map((q) => (q.id === id ? { ...q, endAt: newEndAt, isClosed: false, updatedAt: new Date().toISOString() } : q)),
  };
  persist();
  notify();
}

export function closeQuizById(id) {
  state = {
    ...state,
    quizzes: state.quizzes.map((q) => (q.id === id ? { ...q, isClosed: true, updatedAt: new Date().toISOString() } : q)),
  };
  persist();
  notify();
}

export function deleteDraftQuiz(id) {
  const target = state.quizzes.find((q) => q.id === id);
  if (!target) return;
  const hasAttempts = state.attempts.some((a) => a.quizId === id);
  if (!target.isDraft || hasAttempts) {
    throw new Error("Published quizzes with attempts cannot be deleted.");
  }
  state = { ...state, quizzes: state.quizzes.filter((q) => q.id !== id) };
  persist();
  notify();
}

export function duplicateQuiz(id, createdBy = "School Admin") {
  const src = state.quizzes.find((q) => q.id === id);
  if (!src) throw new Error("Quiz not found.");
  return saveQuiz({
    data: { ...src, id: "", title: `${src.title} (Copy)`, isDraft: true, isClosed: false },
    publish: false,
    createdBy,
  });
}

// ---------- Student Portal Attempts & Timer ----------
export function getStudentQuizzes(studentId, studentClass = "", studentSection = "") {
  const nowMs = Date.now();
  return [...state.quizzes]
    .filter((qz) => {
      const st = deriveQuizStatus(qz, nowMs);
      if (st === "Draft") return false;
      if (qz.assignMode === "SELECTED_STUDENTS") {
        return Array.isArray(qz.selectedStudentIds) && qz.selectedStudentIds.includes(studentId);
      }
      if (qz.assignMode === "SELECTED_SECTIONS") {
        return qz.className === studentClass && (qz.sectionNames || []).includes(studentSection);
      }
      return qz.className === studentClass;
    })
    .map((qz) => {
      const attempts = state.attempts
        .filter((a) => a.quizId === qz.id && a.studentId === studentId)
        .sort((a, b) => (b.attemptNumber || 0) - (a.attemptNumber || 0));
      const inProgress = attempts.find((a) => a.status === "In Progress") || null;
      const latest = attempts[0] || null;
      const derivedStatus = deriveQuizStatus(qz, nowMs);
      return {
        ...qz,
        derivedStatus,
        attempts,
        inProgressAttempt: inProgress,
        latestAttempt: latest,
      };
    });
}

export function getAttemptById(attemptId) {
  return state.attempts.find((a) => a.id === attemptId) || null;
}

export function getAttemptsForQuiz(quizId) {
  return state.attempts
    .filter((a) => a.quizId === quizId)
    .sort((a, b) => new Date(b.submittedAt || b.startedAt).getTime() - new Date(a.submittedAt || a.startedAt).getTime());
}

export function startOrResumeAttempt({ quizId, studentId }) {
  const quiz = state.quizzes.find((q) => q.id === quizId);
  if (!quiz) throw new Error("Quiz not found.");
  const st = deriveQuizStatus(quiz);
  if (st === "Scheduled") throw new Error("This quiz has not started yet.");
  if (st === "Closed") throw new Error("This quiz is closed.");

  const existingAttempts = state.attempts.filter((a) => a.quizId === quizId && a.studentId === studentId);
  const inProgress = existingAttempts.find((a) => a.status === "In Progress");
  if (inProgress) return inProgress; // preserve original deadlineAt across refreshes!

  const maxAllowed = quiz.allowMultipleAttempts ? Math.max(1, Number(quiz.maxAttempts) || 2) : 1;
  if (existingAttempts.length >= maxAllowed) {
    throw new Error(`Maximum attempts (${maxAllowed}) reached for this quiz.`);
  }

  const nowMs = Date.now();
  const durationDeadline = nowMs + Math.max(1, Number(quiz.durationMinutes) || 30) * 60 * 1000;
  const quizEndMs = quiz.endAt ? new Date(quiz.endAt).getTime() : durationDeadline;
  const deadlineAt = new Date(Math.min(durationDeadline, quizEndMs)).toISOString();

  const attempt = {
    id: uid("att"),
    quizId,
    studentId,
    attemptNumber: existingAttempts.length + 1,
    startedAt: new Date(nowMs).toISOString(),
    deadlineAt,
    submittedAt: null,
    status: "In Progress",
    evaluationStatus: "In Progress",
    answers: {},
    markedForReview: {},
    visited: {},
    autoSubmitted: false,
    result: null,
    manualMarks: {},
  };

  state = { ...state, attempts: [attempt, ...state.attempts] };
  persist();
  notify();
  return attempt;
}

export function saveAttemptAnswer({ attemptId, questionId, answer, markedForReview, visited = true }) {
  state = {
    ...state,
    attempts: state.attempts.map((a) => {
      if (a.id !== attemptId || a.status !== "In Progress") return a;
      return {
        ...a,
        answers: answer !== undefined ? { ...a.answers, [questionId]: answer } : a.answers,
        markedForReview:
          markedForReview !== undefined ? { ...a.markedForReview, [questionId]: markedForReview } : a.markedForReview,
        visited: visited ? { ...a.visited, [questionId]: true } : a.visited,
      };
    }),
  };
  persist();
  notify();
}

function isAutoCorrect(q, userAnswer) {
  if (q.questionType === "Multiple Choice (Single Answer)" || q.questionType === "True / False") {
    return String(userAnswer || "").trim() === String(q.correctAnswer || "").trim();
  }
  if (q.questionType === "Multiple Choice (Multiple Answers)") {
    const expected = Array.isArray(q.correctAnswer)
      ? q.correctAnswer.map(String).sort()
      : String(q.correctAnswer || "").split(",").map((s) => s.trim()).filter(Boolean).sort();
    const got = Array.isArray(userAnswer) ? userAnswer.map(String).sort() : [];
    return expected.length > 0 && JSON.stringify(expected) === JSON.stringify(got);
  }
  if (q.questionType === "Fill in the Blanks") {
    const accepted = String(q.correctAnswer || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    return accepted.includes(String(userAnswer || "").trim().toLowerCase());
  }
  return false;
}

export function computeAttemptResult(quiz, attempt) {
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let obtained = 0;
  let negativeTotal = 0;
  let needsManual = false;
  const negRate = quiz.negativeMarking ? Math.max(0, Number(quiz.negativeMarksPerWrong) || 0) : 0;

  (quiz.questions || []).forEach((q) => {
    const ans = attempt.answers?.[q.id];
    const isEmpty = ans === undefined || ans === null || String(ans).trim() === "" || (Array.isArray(ans) && ans.length === 0);
    if (isEmpty) {
      unanswered += 1;
      return;
    }
    if (isManualQuestionType(q.questionType)) {
      const manual = attempt.manualMarks?.[q.id];
      if (manual === undefined || manual === null) {
        needsManual = true;
      } else {
        obtained += Number(manual) || 0;
      }
      return;
    }
    if (isAutoCorrect(q, ans)) {
      correct += 1;
      obtained += Number(q.marks) || 0;
    } else {
      incorrect += 1;
      negativeTotal += negRate;
      obtained -= negRate;
    }
  });

  const totalMarks = getQuizTotalMarks(quiz.questions || []);
  const finalObtained = Math.max(0, Number(obtained.toFixed(2)));
  const percentage = totalMarks > 0 ? Number(((finalObtained / totalMarks) * 100).toFixed(1)) : 0;
  const passed = quiz.passingMarks != null && !needsManual ? finalObtained >= Number(quiz.passingMarks) : null;

  return {
    correct,
    incorrect,
    unanswered,
    obtainedMarks: finalObtained,
    negativeMarks: Number(negativeTotal.toFixed(2)),
    totalMarks,
    percentage,
    passed,
    needsManual,
  };
}

export function submitQuizAttempt(attemptId, { autoSubmitted = false } = {}) {
  const attempt = state.attempts.find((a) => a.id === attemptId);
  if (!attempt) throw new Error("Attempt not found.");
  if (attempt.status !== "In Progress") return attempt; // prevent duplicate submission
  const quiz = state.quizzes.find((q) => q.id === attempt.quizId);
  if (!quiz) throw new Error("Quiz not found.");

  const result = computeAttemptResult(quiz, attempt);
  const updated = {
    ...attempt,
    status: "Submitted",
    evaluationStatus: result.needsManual ? "Pending Evaluation" : "Evaluated",
    submittedAt: new Date().toISOString(),
    autoSubmitted,
    result,
  };

  state = { ...state, attempts: state.attempts.map((a) => (a.id === attemptId ? updated : a)) };
  persist();
  notify();
  return updated;
}

/** Hook for Submissions & Evaluation page */
export function evaluateAttemptManualQuestions(attemptId, manualMarksMap = {}, { isDraft = false, feedbackMap = null } = {}) {
  const attempt = state.attempts.find((a) => a.id === attemptId);
  if (!attempt) return null;
  const quiz = state.quizzes.find((q) => q.id === attempt.quizId);
  if (!quiz) return null;
  for (const [qId, val] of Object.entries(manualMarksMap)) {
    const q = (quiz.questions || []).find((x) => x.id === qId);
    if (!q || val === "" || val == null) continue;
    const num = Number(val);
    if (!Number.isFinite(num) || num < 0) throw new Error("Manual marks cannot be negative.");
    if (num > Number(q.marks)) throw new Error(`Marks for "${q.text.slice(0, 30)}" cannot exceed ${q.marks}.`);
  }
  const now = new Date().toISOString();
  const prevHist = Array.isArray(attempt.evalHistory) ? attempt.evalHistory : [];
  const nextHist = attempt.result
    ? [{ obtainedMarks: attempt.result.obtainedMarks, evaluatedAt: attempt.evaluatedAt || now }, ...prevHist].slice(0, 10)
    : prevHist;

  const merged = {
    ...attempt,
    manualMarks: { ...(attempt.manualMarks || {}), ...manualMarksMap },
    manualFeedback: feedbackMap ? { ...(attempt.manualFeedback || {}), ...feedbackMap } : attempt.manualFeedback || {},
    evaluatedAt: now,
    evalHistory: nextHist,
  };
  const result = computeAttemptResult(quiz, merged);
  const updated = {
    ...merged,
    evaluationStatus: isDraft
      ? "Evaluation Draft"
      : result.needsManual
      ? "Pending Evaluation"
      : "Evaluated",
    result,
  };
  state = { ...state, attempts: state.attempts.map((a) => (a.id === attemptId ? updated : a)) };
  persist();
  notify();
  return updated;
}

/** Releases completed quiz evaluations to the Student Portal */
export function releaseQuizResults({ quizId, attemptIds = [] }) {
  const set = new Set(attemptIds);
  const now = new Date().toISOString();
  let count = 0;
  const nextAttempts = state.attempts.map((a) => {
    if (a.quizId !== quizId) return a;
    if (set.size > 0 && !set.has(a.id)) return a;
    if (a.evaluationStatus !== "Evaluated" && a.evaluationStatus !== "Result Released") return a;
    count += 1;
    return { ...a, evaluationStatus: "Result Released", resultReleased: true, releasedAt: now };
  });
  if (count === 0) throw new Error("No completed quiz evaluations selected to release.");
  state = { ...state, attempts: nextAttempts };
  persist();
  notify();
  return count;
}

export function getQuizPerformanceReport(scope = {}) {
  return getQuizzes(scope).map((qz) => ({
    ...qz,
    derivedStatus: deriveQuizStatus(qz),
    stats: getQuizStats(qz.id),
  }));
}
