import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Eye,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  X,
} from "lucide-react";
import { Button, Select, StatusBadge } from "../ui/index.js";
import {
  LEARNING_SUBJECTS,
  formatLearningDate,
  loadLearningDemoState,
  resolveLearningStudent,
  submitDemoQuiz,
  subscribeLearningDemoState,
} from "../../data/studentLearningDemoStore.js";

function formatClock(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default function ParentQuizzesSection({
  studentSession = null,
  selectedApp = null,
  onToast,
}) {
  const student = useMemo(
    () => resolveLearningStudent(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [state, setState] = useState(loadLearningDemoState);
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [mode, setMode] = useState("VIEW"); // ATTEMPT | REVIEW
  const [answers, setAnswers] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => subscribeLearningDemoState(setState), []);

  // Countdown timer when attempting a quiz
  useEffect(() => {
    if (!activeQuiz || mode !== "ATTEMPT") return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeQuiz, mode]);

  const counts = useMemo(() => {
    const completed = state.quizzes.filter((q) => q.status === "Completed");
    const avgPct = completed.length
      ? Math.round(
          (completed.reduce((s, q) => s + q.score / q.totalMarks, 0) / completed.length) * 100
        )
      : 0;
    return {
      total: state.quizzes.length,
      available: state.quizzes.filter((q) => q.status !== "Completed").length,
      completed: completed.length,
      avgPct,
    };
  }, [state.quizzes]);

  const filtered = useMemo(
    () =>
      state.quizzes.filter((q) => {
        if (subjectFilter !== "ALL" && q.subjectId !== subjectFilter) return false;
        if (statusFilter !== "ALL" && q.status !== statusFilter) return false;
        return true;
      }),
    [state.quizzes, subjectFilter, statusFilter]
  );

  function startQuiz(quiz) {
    setActiveQuiz(quiz);
    setAnswers(new Array(quiz.questions.length).fill(-1));
    setSecondsLeft(quiz.durationMinutes * 60);
    setMode("ATTEMPT");
  }

  function reviewQuiz(quiz) {
    setActiveQuiz(quiz);
    setAnswers(quiz.answers || []);
    setMode("REVIEW");
  }

  function handleSubmitQuiz() {
    if (!activeQuiz) return;
    const res = submitDemoQuiz(activeQuiz.id, answers);
    const updated = res.state.quizzes.find((q) => q.id === activeQuiz.id);
    setActiveQuiz(updated);
    setMode("REVIEW");
    onToast?.(`Quiz submitted! You scored ${res.score} / ${activeQuiz.totalMarks} (Demo).`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Academics / <strong style={{ color: "#17365d" }}>Quizzes</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)", display: "flex", alignItems: "center", gap: 9 }}>
              <CheckCircle2 size={24} color="#7c3aed" /> Quizzes
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Practice MCQ quizzes with timer and instant results for {student.studentName}. (Kept separate from official exam marks.)
            </p>
          </div>
          <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 11px", borderRadius: 99, background: "#fef3c7", border: "1px solid #fcd34d", color: "#92400e" }}>
            Demo data
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Quizzes", value: counts.total, bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8", Icon: CheckCircle2 },
          { label: "Available", value: counts.available, bg: "#fffbeb", border: "#fde68a", color: "#b45309", Icon: Play },
          { label: "Completed", value: counts.completed, bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d", Icon: Trophy },
          { label: "Average Score", value: `${counts.avgPct}%`, bg: "#f5f3ff", border: "#ddd6fe", color: "#6d28d9", Icon: Clock3 },
        ].map(({ label, value, bg, border, color, Icon }) => (
          <div key={label} style={{ background: bg, border: `1px solid ${border}`, borderRadius: 12, padding: "14px 16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>{label}</span>
              <Icon size={17} color={color} />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color, marginTop: 4 }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569", minWidth: 180 }}>
          Subject
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="ALL">All Subjects</option>
            {LEARNING_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569", minWidth: 160 }}>
          Status
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Completed">Completed</option>
          </Select>
        </label>
        <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSubjectFilter("ALL"); setStatusFilter("ALL"); }}>
          Reset
        </Button>
      </div>

      {/* Quiz Cards */}
      {filtered.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 36, textAlign: "center", color: "#64748b" }}>
          No data found
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
          {filtered.map((q) => {
            const done = q.status === "Completed";
            return (
              <article key={q.id} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 13, padding: 16, display: "flex", flexDirection: "column", gap: 9 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: q.subjectBg, color: q.subjectColor }}>
                    {q.subjectName}
                  </span>
                  <StatusBadge tone={done ? "success" : "blue"}>{q.status}</StatusBadge>
                </div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 750, color: "#17365d" }}>{q.title}</h2>
                <p style={{ margin: 0, fontSize: 12.5, color: "#475569", lineHeight: 1.5, flex: 1 }}>{q.description}</p>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Teacher: <strong style={{ color: "#334155" }}>{q.teacher}</strong>
                </div>
                <div style={{ fontSize: 12, color: "#64748b", display: "flex", justifyContent: "space-between", borderTop: "1px solid #f1f5f9", paddingTop: 8 }}>
                  <span>{q.questions.length} Questions · {q.durationMinutes} min</span>
                  <span>{formatLearningDate(q.date)}</span>
                </div>
                {done ? (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <strong style={{ color: "#15803d", fontSize: 14 }}>Score: {q.score} / {q.totalMarks}</strong>
                    <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => reviewQuiz(q)}>View Result</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="primary" icon={<Play size={13} />} style={{ justifyContent: "center" }} onClick={() => startQuiz(q)}>
                    Start Demo Quiz
                  </Button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Attempt / Result Modal */}
      {activeQuiz && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setActiveQuiz(null)}
        >
          <div className="ps-modal" style={{ width: "min(100%, 660px)", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, color: "#17365d" }}>{activeQuiz.title}</h3>
                <div style={{ fontSize: 12, color: "#64748b" }}>{activeQuiz.subjectName} · {activeQuiz.teacher}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {mode === "ATTEMPT" && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 99, background: secondsLeft < 60 ? "#fef2f2" : "#eff6ff", color: secondsLeft < 60 ? "#dc2626" : "#1d4ed8", fontWeight: 800, fontSize: 13 }}>
                    <Timer size={14} /> {formatClock(secondsLeft)}
                  </span>
                )}
                <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setActiveQuiz(null)} />
              </div>
            </div>

            {mode === "REVIEW" && (
              <div style={{ background: "#f0fdf4", border: "1.5px solid #86efac", borderRadius: 10, padding: 14, marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <div>
                  <strong style={{ fontSize: 16, color: "#14532d" }}>Quiz Result (Demo)</strong>
                  <div style={{ fontSize: 12.5, color: "#166534" }}>Completed on {formatLearningDate(activeQuiz.completedAt)}</div>
                </div>
                <strong style={{ fontSize: 22, color: "#15803d" }}>{activeQuiz.score} / {activeQuiz.totalMarks}</strong>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {activeQuiz.questions.map((item, qIdx) => {
                const chosen = answers[qIdx];
                return (
                  <div key={item.id} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12, background: "#f8fafc" }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: "#17365d", marginBottom: 8 }}>
                      Q{qIdx + 1}. {item.text}
                    </div>
                    <div style={{ display: "grid", gap: 6 }}>
                      {item.options.map((opt, oIdx) => {
                        const isPicked = chosen === oIdx;
                        const isCorrect = oIdx === item.answer;
                        let bg = "#fff";
                        let border = "#cbd5e1";
                        if (mode === "REVIEW") {
                          if (isCorrect) { bg = "#f0fdf4"; border = "#22c55e"; }
                          else if (isPicked && !isCorrect) { bg = "#fef2f2"; border = "#ef4444"; }
                        } else if (isPicked) {
                          bg = "#eff6ff";
                          border = "#2563eb";
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={mode === "REVIEW"}
                            onClick={() =>
                              setAnswers((prev) => prev.map((v, i) => (i === qIdx ? oIdx : v)))
                            }
                            style={{
                              textAlign: "left",
                              padding: "8px 11px",
                              borderRadius: 8,
                              border: `1.5px solid ${border}`,
                              background: bg,
                              color: "#1e293b",
                              fontSize: 13,
                              cursor: mode === "REVIEW" ? "default" : "pointer",
                              fontWeight: isPicked ? 700 : 500,
                            }}
                          >
                            {opt} {mode === "REVIEW" && isCorrect ? "✓" : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              {mode === "ATTEMPT" ? (
                <>
                  <Button variant="secondary" onClick={() => setActiveQuiz(null)}>Cancel</Button>
                  <Button variant="primary" icon={<CheckCircle2 size={14} />} onClick={handleSubmitQuiz}>
                    Submit Quiz
                  </Button>
                </>
              ) : (
                <Button variant="primary" onClick={() => setActiveQuiz(null)}>Close</Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
