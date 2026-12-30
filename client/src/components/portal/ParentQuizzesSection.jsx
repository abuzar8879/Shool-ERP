import React, { useEffect, useMemo, useState } from "react";
import { Clock, Flag, Play, Send } from "lucide-react";
import { Button, Input, Select, Textarea } from "../ui/index.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getStudentLinkStatus } from "../../data/learningContentStore.js";
import {
  getAttemptById,
  getStudentQuizzes,
  saveAttemptAnswer,
  startOrResumeAttempt,
  submitQuizAttempt,
  subscribeQuizStore,
} from "../../data/quizStore.js";

function fmtSecs(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export default function ParentQuizzesSection({
  studentSession = null,
  selectedApp = null,
  presenter = null,
  onToast,
}) {
  const [tick, setTick] = useState(0);
  const linkInfo = useMemo(
    () => getStudentLinkStatus({ studentSession, selectedApp, presenter }),
    [studentSession, selectedApp, presenter, tick]
  );
  const activeStudent = linkInfo.student;
  const [subTab, setSubTab] = useState("available"); // upcoming | available | completed
  const [activeAttemptId, setActiveAttemptId] = useState("");
  const [qIdx, setQIdx] = useState(0);
  const [remainingSecs, setRemainingSecs] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => subscribeQuizStore(() => setTick((v) => v + 1)), []);

  const quizzes = useMemo(
    () => (activeStudent ? getStudentQuizzes(activeStudent.id, activeStudent.className, activeStudent.section) : []),
    [activeStudent, tick]
  );

  const activeAttempt = useMemo(() => (activeAttemptId ? getAttemptById(activeAttemptId) : null), [activeAttemptId, tick]);
  const activeQuiz = useMemo(() => (activeAttempt ? quizzes.find((q) => q.id === activeAttempt.quizId) : null), [activeAttempt, quizzes]);

  // Live countdown timer persisted via deadlineAt (never resets on reload)
  useEffect(() => {
    if (!activeAttempt || activeAttempt.status !== "In Progress") return undefined;
    const update = () => {
      const diff = (new Date(activeAttempt.deadlineAt).getTime() - Date.now()) / 1000;
      setRemainingSecs(Math.max(0, diff));
      if (diff <= 0) {
        submitQuizAttempt(activeAttempt.id, { autoSubmitted: true });
        setActiveAttemptId("");
        onToast?.("Time expired. Quiz submitted automatically.", "success");
      }
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [activeAttempt?.id, activeAttempt?.deadlineAt, activeAttempt?.status, onToast]);

  const filtered = useMemo(() => {
    if (subTab === "upcoming") return quizzes.filter((q) => q.derivedStatus === "Scheduled");
    if (subTab === "completed") return quizzes.filter((q) => q.latestAttempt?.status === "Submitted" || q.derivedStatus === "Closed");
    return quizzes.filter((q) => q.derivedStatus === "Active" && (!q.latestAttempt || q.inProgressAttempt || q.allowMultipleAttempts));
  }, [quizzes, subTab]);

  // Active distraction-free attempt screen
  if (activeAttempt && activeQuiz && activeAttempt.status === "In Progress") {
    const qs = activeQuiz.questions || [];
    const curQ = qs[qIdx];
    const ans = activeAttempt.answers?.[curQ?.id];
    const answeredCount = qs.filter((q) => {
      const v = activeAttempt.answers?.[q.id];
      return v !== undefined && v !== null && String(v).trim() !== "" && (!Array.isArray(v) || v.length > 0);
    }).length;
    const reviewCount = qs.filter((q) => activeAttempt.markedForReview?.[q.id]).length;

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Header */}
        <div style={{ background: "#17365D", color: "#fff", borderRadius: 12, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{activeQuiz.title}</div>
            <div style={{ fontSize: 12, opacity: 0.85 }}>{activeStudent?.fullName} · {getSubjectById(activeQuiz.subjectId)?.name}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontWeight: 700, fontSize: 15, background: remainingSecs < 60 ? "#DC2626" : "rgba(255,255,255,0.15)", padding: "5px 12px", borderRadius: 8 }}>
              <Clock size={15} /> {fmtSecs(remainingSecs)}
            </span>
            <Button variant="primary" onClick={() => setConfirmOpen(true)}><Send size={14} /> Submit Quiz</Button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 240px", gap: 14 }}>
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 18 }}>
            {curQ && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5, color: "var(--muted)", marginBottom: 8 }}>
                  <strong>Question {qIdx + 1} of {qs.length}</strong>
                  <span>{curQ.marks} mark(s)</span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#0f172a", marginBottom: 14 }}>{curQ.text}</div>

                {curQ.questionType === "Multiple Choice (Single Answer)" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {(curQ.options || []).filter(Boolean).map((opt) => (
                      <label key={opt} style={{ display: "flex", alignItems: "center", gap: 8, padding: 10, borderRadius: 8, border: ans === opt ? "1.5px solid #2563EB" : "1px solid var(--border)", cursor: "pointer" }}>
                        <input type="radio" name={curQ.id} checked={ans === opt} onChange={() => saveAttemptAnswer({ attemptId: activeAttempt.id, questionId: curQ.id, answer: opt })} />
                        {opt}
                      </label>
                    ))}
                  </div>
                )}

                {curQ.questionType === "Multiple Choice (Multiple Answers)" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {(curQ.options || []).filter(Boolean).map((opt) => {
                      const arr = Array.isArray(ans) ? ans : [];
                      const checked = arr.includes(opt);
                      return (
                        <label key={opt} style={{ display: "flex", alignItems: "center", gap: 8, padding: 10, borderRadius: 8, border: checked ? "1.5px solid #2563EB" : "1px solid var(--border)", cursor: "pointer" }}>
                          <input type="checkbox" checked={checked} onChange={() => saveAttemptAnswer({ attemptId: activeAttempt.id, questionId: curQ.id, answer: checked ? arr.filter((x) => x !== opt) : [...arr, opt] })} />
                          {opt}
                        </label>
                      );
                    })}
                  </div>
                )}

                {curQ.questionType === "True / False" && (
                  <div style={{ display: "flex", gap: 10 }}>
                    {["True", "False"].map((opt) => (
                      <button key={opt} type="button" onClick={() => saveAttemptAnswer({ attemptId: activeAttempt.id, questionId: curQ.id, answer: opt })} style={{ padding: "8px 18px", borderRadius: 8, fontWeight: 600, background: ans === opt ? "#2563EB" : "#F1F5F9", color: ans === opt ? "#fff" : "#334155", border: "none", cursor: "pointer" }}>{opt}</button>
                    ))}
                  </div>
                )}

                {curQ.questionType === "Fill in the Blanks" && (
                  <Input value={ans || ""} onChange={(e) => saveAttemptAnswer({ attemptId: activeAttempt.id, questionId: curQ.id, answer: e.target.value })} placeholder="Type your answer..." />
                )}

                {(curQ.questionType === "Short Answer" || curQ.questionType === "Descriptive Answer") && (
                  <Textarea rows={4} value={ans || ""} onChange={(e) => saveAttemptAnswer({ attemptId: activeAttempt.id, questionId: curQ.id, answer: e.target.value })} placeholder="Write your response..." />
                )}

                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18, flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Button variant="secondary" disabled={qIdx === 0 || activeQuiz.allowPreviousNav === false} onClick={() => setQIdx((i) => Math.max(0, i - 1))}>Previous</Button>
                    <Button variant="secondary" onClick={() => saveAttemptAnswer({ attemptId: activeAttempt.id, questionId: curQ.id, answer: "" })}>Clear</Button>
                    <Button variant="secondary" onClick={() => saveAttemptAnswer({ attemptId: activeAttempt.id, questionId: curQ.id, markedForReview: !activeAttempt.markedForReview?.[curQ.id] })}>
                      <Flag size={13} /> {activeAttempt.markedForReview?.[curQ.id] ? "Unmark" : "Mark for Review"}
                    </Button>
                  </div>
                  <Button variant="primary" disabled={qIdx >= qs.length - 1} onClick={() => setQIdx((i) => Math.min(qs.length - 1, i + 1))}>Save & Next</Button>
                </div>
              </>
            )}
          </div>

          {/* Right Navigator */}
          <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#17365D", marginBottom: 10 }}>Question Navigator</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
              {qs.map((q, i) => {
                const v = activeAttempt.answers?.[q.id];
                const isAns = v !== undefined && v !== null && String(v).trim() !== "" && (!Array.isArray(v) || v.length > 0);
                const isRev = Boolean(activeAttempt.markedForReview?.[q.id]);
                const bg = i === qIdx ? "#2563EB" : isRev ? "#7C3AED" : isAns ? "#15803D" : activeAttempt.visited?.[q.id] ? "#DC2626" : "#94A3B8";
                return <button key={q.id} type="button" onClick={() => setQIdx(i)} style={{ height: 32, borderRadius: 6, border: "none", background: bg, color: "#fff", fontWeight: 700, cursor: "pointer" }}>{i + 1}</button>;
              })}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 12 }}>
              Answered: <strong>{answeredCount}</strong> · Unanswered: <strong>{qs.length - answeredCount}</strong> · Review: <strong>{reviewCount}</strong>
            </div>
          </div>
        </div>

        {confirmOpen && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", zIndex: 1000 }}>
            <div style={{ background: "#fff", borderRadius: 12, padding: 20, maxWidth: 400, width: "100%" }}>
              <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Submit Quiz?</h3>
              <p style={{ fontSize: 13, color: "var(--muted)" }}>Answered: <strong>{answeredCount}</strong> · Unanswered: <strong>{qs.length - answeredCount}</strong> · Marked for Review: <strong>{reviewCount}</strong></p>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
                <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Cancel</Button>
                <Button variant="primary" onClick={() => {
                  submitQuizAttempt(activeAttempt.id, { autoSubmitted: false });
                  setConfirmOpen(false);
                  setActiveAttemptId("");
                  setSubTab("completed");
                  onToast?.("Quiz submitted successfully.", "success");
                }}>Confirm Submit</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 10 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>Quizzes</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            {activeStudent
              ? `${activeStudent.fullName} · ${activeStudent.className}-${activeStudent.section} · ${activeStudent.admissionNo}`
              : linkInfo.state === "PENDING_ADMISSION"
              ? "Admission not yet confirmed."
              : "Student profile not linked."}
          </p>
        </div>
      </div>

      {!activeStudent ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 36, textAlign: "center", color: "var(--muted)" }}>
          <div style={{ fontWeight: 700, color: "#17365D", marginBottom: 4 }}>
            {linkInfo.state === "PENDING_ADMISSION" ? "Admission not yet confirmed" : "Student profile not linked."}
          </div>
          {linkInfo.state === "PENDING_ADMISSION" ? (
            <div style={{ fontSize: 12.5 }}>
              Application <strong>{linkInfo.application?.applicationNo || linkInfo.application?.id}</strong> is currently <strong>{linkInfo.application?.status}</strong>. Quizzes appear once admission is confirmed.
            </div>
          ) : (
            <div style={{ fontSize: 12.5 }}>Your account is not linked to an active enrolled student record.</div>
          )}
        </div>
      ) : (
        <>

      <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)" }}>
        {[["upcoming", "Upcoming"], ["available", "Available"], ["completed", "Completed"]].map(([id, lbl]) => (
          <button key={id} type="button" onClick={() => setSubTab(id)} style={{ padding: "8px 14px", fontSize: 13, fontWeight: subTab === id ? 700 : 500, color: subTab === id ? "#2563EB" : "var(--muted)", background: "none", border: "none", borderBottom: subTab === id ? "2.5px solid #2563EB" : "2.5px solid transparent", cursor: "pointer" }}>{lbl}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 32, textAlign: "center", color: "var(--muted)" }}>No {subTab} quizzes for {activeStudent?.fullName}.</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
          {filtered.map((q) => (
            <div key={q.id} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#17365D" }}>{q.title}</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{getSubjectById(q.subjectId)?.name} · {q.questions?.length || 0} Qs · {q.totalMarks} marks · {q.durationMinutes} min</div>
              <div style={{ fontSize: 11.5, color: "var(--muted)" }}>Ends: {(q.endAt || "").replace("T", " ")}</div>
              {q.latestAttempt?.status === "Submitted" && (q.latestAttempt.resultReleased || (q.showResultImmediately && !q.latestAttempt.result?.needsManual)) && q.latestAttempt.result && (
                <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, padding: 8, fontSize: 12 }}>
                  <strong>{q.latestAttempt.resultReleased ? "Result Released" : q.latestAttempt.evaluationStatus}:</strong>{" "}
                  {q.latestAttempt.result.needsManual ? "Awaiting teacher evaluation" : `${q.latestAttempt.result.obtainedMarks}/${q.latestAttempt.result.totalMarks} (${q.latestAttempt.result.percentage}%)`}
                </div>
              )}
              {q.derivedStatus === "Active" && (
                <Button variant="primary" onClick={() => {
                  try {
                    const att = startOrResumeAttempt({ quizId: q.id, studentId: activeStudent.id });
                    setQIdx(0);
                    setActiveAttemptId(att.id);
                  } catch (e) { onToast?.(e.message, "error"); }
                }}>
                  <Play size={13} /> {q.inProgressAttempt ? "Resume Quiz" : "Start Quiz"}
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  );
}
