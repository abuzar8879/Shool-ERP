import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  Database,
  Download,
  ExternalLink,
  History,
  Loader2,
  Maximize2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import { getActiveSubjectsForClass, getAllSubjects, getSubjectById } from "../../data/subjectManagementStore.js";
import { getPublishedSyllabusForLessonPlanning } from "../../data/syllabusPlanningStore.js";
import { saveLearningContent } from "../../data/learningContentStore.js";
import { saveQuestion } from "../../data/questionBankStore.js";
import { getAiContentById, markAiContentLinked, saveAiContent } from "../../data/aiContentStore.js";
import {
  AI_CONTENT_TYPES,
  AI_DIFFICULTIES,
  AI_LANGUAGES,
  AI_LENGTHS,
  AI_QUESTION_COUNTS,
  AI_QUESTION_TYPES,
  generateEducationalContent,
} from "../../services/aiContentService.js";

function escapeHtml(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function GenerateContentPage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  user = null,
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const abortRef = useRef(null);

  // Content details (Left panel)
  const [draftId, setDraftId] = useState("");
  const [cls, setCls] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [contentType, setContentType] = useState("Study Notes");
  const [language, setLanguage] = useState("English");
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState(10);
  const [customCount, setCustomCount] = useState(10);
  const [contentLength, setContentLength] = useState("Medium");

  // Settings checkboxes
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [includeExplanations, setIncludeExplanations] = useState(true);
  const [includeExamples, setIncludeExamples] = useState(true);
  const [includeObjectives, setIncludeObjectives] = useState(true);
  const [includeWordProblems, setIncludeWordProblems] = useState(false);
  const [instructions, setInstructions] = useState("");

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [variationSeed, setVariationSeed] = useState(1);
  const [generated, setGenerated] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [formError, setFormError] = useState("");

  // Modals
  const [expandOpen, setExpandOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [regenWarnOpen, setRegenWarnOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool?.id, activeBranch?.id, activeYear?.id]
  );

  const classList = useMemo(() => getClassCapacityData() || [], []);
  const subjectOptions = useMemo(() => {
    const list = cls ? getActiveSubjectsForClass(cls, scope.academicYearId) : getAllSubjects({ activeOnly: true });
    return list.map((s) => ({ value: s.id, label: `${s.name} (${s.code || "SUB"})` }));
  }, [cls, scope.academicYearId]);

  const firstSection = useMemo(() => {
    const c = classList.find((x) => x.name === cls);
    return c?.sections?.[0]?.name || "A";
  }, [classList, cls]);

  const syllabus = useMemo(
    () => (cls && subjectId ? getPublishedSyllabusForLessonPlanning(scope, cls, firstSection, subjectId) : null),
    [scope, cls, firstSection, subjectId]
  );
  const units = syllabus?.units || [];
  const activeUnit = useMemo(() => units.find((u) => u.id === unitId) || null, [units, unitId]);
  const topics = activeUnit?.topics || [];
  const activeTopic = useMemo(() => topics.find((t) => t.id === topicId) || null, [topics, topicId]);

  const isQuestionBased = AI_QUESTION_TYPES.has(contentType);
  const effectiveCount = questionCount === "Custom" ? Number(customCount) || 5 : Number(questionCount);

  // Load saved draft if opened from History (?draftId=...)
  useEffect(() => {
    const id = searchParams.get("draftId");
    if (!id) return;
    const rec = getAiContentById(id);
    if (!rec) return;
    setDraftId(rec.id);
    setCls(rec.className || "");
    setSubjectId(rec.subjectId || "");
    setUnitId(rec.unitId || "");
    setTopicId(rec.topicId || "");
    setContentType(rec.contentType || "Study Notes");
    setLanguage(rec.language || "English");
    setDifficulty(rec.difficulty || "Medium");
    setInstructions(rec.instructions || "");
    setGenerated(rec.editedContent || rec.generatedContent || null);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const runGenerate = async (seed = 1) => {
    setFormError("");
    if (!cls) { setFormError("Select a class."); return; }
    if (!subjectId) { setFormError("Select a subject."); return; }
    const chapterLabel = activeUnit?.unitName || getSubjectById(subjectId)?.name || "";
    if (isQuestionBased && (!Number.isFinite(effectiveCount) || effectiveCount < 1 || effectiveCount > 50)) {
      setFormError("Number of questions must be between 1 and 50.");
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setEditMode(false);
    try {
      const result = await generateEducationalContent({
        className: cls,
        subjectName: getSubjectById(subjectId)?.name || subjectId,
        chapterName: chapterLabel,
        topicName: activeTopic?.name || "",
        contentType,
        language,
        difficulty,
        questionCount: effectiveCount,
        contentLength,
        includeAnswerKey,
        includeExplanations,
        includeExamples,
        includeObjectives,
        includeWordProblems,
        instructions,
        variationSeed: seed,
        signal: controller.signal,
      });
      setGenerated(result);
      setIsDirty(false);
      setVariationSeed(seed);
      // Automatically record each successful generation (re-uses same ID on Save Draft)
      const autoSaved = saveAiContent({
        id: seed === 1 && draftId ? draftId : undefined,
        schoolId: scope.schoolId,
        branchId: scope.branchId,
        academicYearId: scope.academicYearId,
        teacherId: user?.id || "",
        teacherName: user?.name || user?.username || "School Admin",
        className: cls,
        subjectId,
        unitId,
        chapterName: activeUnit?.unitName || "",
        topicId,
        topicName: activeTopic?.name || "",
        title: result.title,
        contentType,
        language,
        difficulty,
        settings: { questionCount: effectiveCount, contentLength, includeAnswerKey, includeExplanations, includeExamples, includeObjectives, includeWordProblems },
        instructions,
        generatedContent: result,
        editedContent: null,
        status: "Generated",
        generationMode: "Demo",
      });
      setDraftId(autoSaved.id);
      setToast({ type: "success", message: "Demo AI content generated and logged to History." });
    } catch (e) {
      if (e.name !== "AbortError") setFormError(e.message || "Generation failed.");
    } finally {
      setGenerating(false);
      abortRef.current = null;
    }
  };

  const handleSaveDraft = () => {
    if (!generated) return;
    const saved = saveAiContent({
      id: draftId || undefined,
      schoolId: scope.schoolId,
      branchId: scope.branchId,
      academicYearId: scope.academicYearId,
      teacherId: user?.id || "",
      className: cls,
      subjectId,
      unitId,
      chapterName: activeUnit?.unitName || "",
      topicId,
      topicName: activeTopic?.name || "",
      title: generated.title,
      contentType,
      language,
      difficulty,
      settings: { questionCount: effectiveCount, contentLength, includeAnswerKey, includeExplanations, includeExamples, includeObjectives, includeWordProblems },
      instructions,
      generatedContent: generated,
      editedContent: isDirty ? generated : null,
      status: "Draft",
      generationMode: "Demo",
    });
    setDraftId(saved.id);
    setIsDirty(false);
    setToast({ type: "success", message: "Saved to Generated Content History." });
    return saved;
  };

  const handleDownloadPdf = (includeKey = false) => {
    if (!generated) return;
    const subName = getSubjectById(subjectId)?.name || subjectId;
    const isSheet = contentType === "Worksheet" || contentType === "Practice Test" || isQuestionBased;
    const qHtml = (generated.questions || [])
      .map(
        (q, i) => `
        <div style="margin-bottom:14px;page-break-inside:avoid;">
          <div><strong>Q${i + 1}.</strong> ${escapeHtml(q.text)} <span style="color:#64748b;font-size:11px;">(${q.marks}m)</span></div>
          ${q.options?.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0 0 18px;font-size:12px;">${q.options.map((o, oi) => `<div>(${String.fromCharCode(65 + oi)}) ${escapeHtml(o)}</div>`).join("")}</div>` : isSheet ? `<div style="border-bottom:1px dashed #94a3b8;height:28px;margin-top:4px;"></div>` : ""}
        </div>`
      )
      .join("");
    const keyHtml =
      includeKey && (generated.questions || []).length > 0
        ? `<div style="page-break-before:always;"><h3>Teacher Answer Key — ${escapeHtml(generated.title)}</h3>${generated.questions.map((q, i) => `<div style="margin-bottom:6px;font-size:12px;"><strong>Q${i + 1}:</strong> ${escapeHtml(q.correctAnswer || "—")}${q.explanation ? `<div style="color:#475569;margin-left:14px;">${escapeHtml(q.explanation)}</div>` : ""}</div>`).join("")}</div>`
        : "";
    const html = `<!doctype html><html><head><title>${escapeHtml(generated.title)}</title>
      <style>body{font-family:Arial,sans-serif;margin:24px;color:#0f172a;font-size:13px;line-height:1.5}@media print{body{margin:16px}}</style>
      </head><body>
      <div style="border-bottom:2px solid #17365D;padding-bottom:8px;margin-bottom:14px;">
        <h2 style="margin:0;color:#17365D;">${escapeHtml(activeSchool?.name || "PowerStudent School")}</h2>
        <div style="font-size:12px;color:#475569;">${escapeHtml(cls)} · ${escapeHtml(subName)} ${activeUnit ? `· ${escapeHtml(activeUnit.unitName)}` : ""} ${activeTopic ? `· ${escapeHtml(activeTopic.name)}` : ""}</div>
      </div>
      ${isSheet ? `<div style="display:flex;justify-content:space-between;margin-bottom:14px;font-size:12px;border:1px solid #cbd5e1;padding:8px 10px;border-radius:4px;"><span>Student Name: ______________________</span><span>Date: _______________</span><span>Max Marks: ${generated.totalMarks}</span></div>` : ""}
      <h3 style="margin:0 0 10px;">${escapeHtml(generated.title)}</h3>
      ${generated.htmlBody || qHtml}
      ${keyHtml}
      </body></html>`;
    const win = window.open("", "_blank", "width=950,height=780");
    if (!win) { setToast({ type: "error", message: "Please allow pop-ups to download PDF." }); return; }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 220);
    setPdfModalOpen(false);
  };

  const handlePublishToCourseContent = () => {
    const savedDraft = handleSaveDraft();
    const html =
      generated.htmlBody ||
      (generated.questions || []).map((q, i) => `<p><strong>Q${i + 1}.</strong> ${escapeHtml(q.text)}</p>${q.options?.length ? `<ul>${q.options.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul>` : ""}`).join("");
    const cc = saveLearningContent({
      data: {
        schoolId: scope.schoolId,
        branchId: scope.branchId,
        academicYearId: scope.academicYearId,
        className: cls,
        sectionNames: [],
        subjectId,
        unitId,
        chapterName: activeUnit?.unitName || "",
        topicId,
        topicName: activeTopic?.name || "",
        title: generated.title,
        contentType: "Text-based Lesson",
        description: `Demo AI generated ${contentType} (${language}, ${difficulty}). Select sections and publish.`,
        language,
        textContent: html,
        source: "AI_GENERATED",
      },
      publishMode: "DRAFT",
      createdBy: user?.name || "School Admin",
    });
    if (savedDraft) markAiContentLinked(savedDraft.id, "courseContentId", cc.id);
    setPublishOpen(false);
    navigate(`/workspace/learning/content/add?editId=${encodeURIComponent(cc.id)}`, {
      state: { prefillContent: cc },
    });
  };

  const handleSaveToQuestionBank = () => {
    const savedDraft = handleSaveDraft();
    let added = 0;
    (generated.questions || []).forEach((q) => {
      try {
        saveQuestion(
          {
            className: cls,
            subjectId,
            chapter: activeUnit?.unitName || "",
            topic: activeTopic?.name || "",
            questionType: q.type,
            text: q.text,
            options: q.options || [],
            correctAnswer: q.correctAnswer || "",
            marks: q.marks || 1,
            explanation: q.explanation || "",
            difficulty: difficulty === "Mixed" ? "Medium" : difficulty,
          },
          scope
        );
        added += 1;
      } catch {
        // skip invalid
      }
    });
    if (savedDraft) markAiContentLinked(savedDraft.id, "questionBankCount", added);
    setPublishOpen(false);
    setToast({ type: "success", message: `Saved ${added} question(s) to Question Bank.` });
  };

  const handleCreateAssignment = () => {
    handleSaveDraft();
    const text = (generated.questions || []).map((q, i) => `Q${i + 1}. ${q.text}`).join("\n");
    const params = new URLSearchParams({
      fromDiary: `ai-${Date.now()}`,
      class: cls,
      subject: subjectId,
      topic: generated.title,
      homework: text || (generated.htmlBody || "").replace(/<[^>]+>/g, " ").slice(0, 600),
    });
    setPublishOpen(false);
    navigate(`/workspace/academics/assignments?${params.toString()}`);
  };

  const renderPreviewBody = () => {
    if (!generated) return null;
    if (editMode) {
      return isQuestionBased ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(generated.questions || []).map((q, i) => (
            <div key={q.id} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ fontSize: 12.5 }}>Question {i + 1}</strong>
                <button type="button" onClick={() => { setGenerated((g) => ({ ...g, questions: g.questions.filter((_, idx) => idx !== i) })); setIsDirty(true); }} style={{ ...iconBtnStyle, color: "#DC2626" }}><Trash2 size={13} /></button>
              </div>
              <Textarea rows={2} value={q.text} onChange={(e) => { setGenerated((g) => ({ ...g, questions: g.questions.map((x, idx) => idx === i ? { ...x, text: e.target.value } : x) })); setIsDirty(true); }} />
              <div style={{ display: "flex", gap: 8 }}>
                <Input type="number" min="0.5" step="0.5" value={q.marks} style={{ width: 90 }} onChange={(e) => { setGenerated((g) => ({ ...g, questions: g.questions.map((x, idx) => idx === i ? { ...x, marks: Number(e.target.value) } : x) })); setIsDirty(true); }} />
                <Input value={q.correctAnswer || ""} placeholder="Answer key..." onChange={(e) => { setGenerated((g) => ({ ...g, questions: g.questions.map((x, idx) => idx === i ? { ...x, correctAnswer: e.target.value } : x) })); setIsDirty(true); }} />
              </div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => { setGenerated((g) => ({ ...g, questions: [...(g.questions || []), { id: `demo-q-custom-${Date.now()}`, type: "Short Answer", text: "New question...", options: [], correctAnswer: "", marks: 2 }] })); setIsDirty(true); }}>
            <Plus size={13} /> Add Question
          </Button>
        </div>
      ) : (
        <Textarea rows={12} value={generated.htmlBody} onChange={(e) => { setGenerated((g) => ({ ...g, htmlBody: e.target.value })); setIsDirty(true); }} />
      );
    }

    return (
      <div style={{ fontSize: 13.5, lineHeight: 1.6, color: "#1E293B" }}>
        <div style={{ borderBottom: "2px solid #17365D", paddingBottom: 8, marginBottom: 12 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#17365D" }}>{activeSchool?.name || "Greenwood Public School"}</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>{cls} · {getSubjectById(subjectId)?.name} {activeUnit ? `· ${activeUnit.unitName}` : ""} {activeTopic ? `· ${activeTopic.name}` : ""}</div>
        </div>
        {(contentType === "Worksheet" || contentType === "Practice Test") && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, background: "#F8FAFC", border: "1px solid var(--border)", padding: "7px 10px", borderRadius: 6, marginBottom: 12 }}>
            <span>Student Name: ______________</span>
            <span>Date: __________</span>
            <span>Marks: {generated.totalMarks}</span>
          </div>
        )}
        <h3 style={{ margin: "0 0 10px", fontSize: 15.5, color: "#0F172A" }}>{generated.title}</h3>
        {generated.htmlBody ? (
          <div dangerouslySetInnerHTML={{ __html: generated.htmlBody }} />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {(generated.questions || []).map((q, i) => (
              <div key={q.id}>
                <div><strong>Q{i + 1}.</strong> {q.text} <span style={{ fontSize: 11.5, color: "var(--muted)" }}>({q.marks}m)</span></div>
                {q.options?.length > 0 && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, marginTop: 4, marginLeft: 18, fontSize: 12.5 }}>
                    {q.options.map((o, oi) => <div key={oi}>({String.fromCharCode(65 + oi)}) {o}</div>)}
                  </div>
                )}
              </div>
            ))}
            {includeAnswerKey && (generated.questions || []).length > 0 && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px dashed #94A3B8" }}>
                <div style={{ fontWeight: 700, color: "#15803D", marginBottom: 6 }}>Answer Key (Teacher Copy Only)</div>
                {generated.questions.map((q, i) => (
                  <div key={q.id} style={{ fontSize: 12.5, marginBottom: 4 }}>
                    <strong>Q{i + 1}:</strong> {q.correctAnswer || "—"} {q.explanation && <span style={{ color: "var(--muted)" }}>— {q.explanation}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="ai-gen-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 28 }}>
      <style>{`
        .ai-gen-page .ai-grid {
          display: grid;
          grid-template-columns: minmax(0, 40fr) minmax(0, 60fr);
          gap: 16px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .ai-gen-page .ai-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>AI Content Generator</h1>
            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: "#FEF3C7", color: "#B45309", border: "1px solid #FDE68A" }}>Demo AI</span>
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
            Simulated educational content generator ready for future OpenAI / Gemini backend integration.
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigate("/workspace/learning/ai/history")}>
          <History size={14} /> History
        </Button>
      </div>

      {formError && (
        <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#B91C1C", borderRadius: 10, padding: "10px 14px", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
          <AlertTriangle size={16} /> {formError}
        </div>
      )}

      {/* Two-panel 40% / 60% */}
      <div className="ai-grid">
        {/* LEFT PANEL (40%) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Content Details</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><label style={labelStyle}>Class *</label><SearchableSelect options={classList.map((c) => ({ value: c.name, label: c.name }))} value={cls} onChange={(v) => { setCls(v); setSubjectId(""); setUnitId(""); setTopicId(""); }} placeholder="Select class..." /></div>
              <div><label style={labelStyle}>Subject *</label><SearchableSelect options={subjectOptions} value={subjectId} onChange={(v) => { setSubjectId(v); setUnitId(""); setTopicId(""); }} placeholder="Select subject..." disabled={!cls} /></div>
              <div>
                <label style={labelStyle}>Chapter *</label>
                <Select value={unitId} onChange={(e) => { setUnitId(e.target.value); setTopicId(""); }} disabled={!syllabus}>
                  <option value="">{syllabus ? "Select chapter..." : "General / No syllabus"}</option>
                  {units.map((u) => <option key={u.id} value={u.id}>Unit {u.unitNumber}: {u.unitName}</option>)}
                </Select>
              </div>
              <div>
                <label style={labelStyle}>Topic</label>
                <Select value={topicId} onChange={(e) => setTopicId(e.target.value)} disabled={!activeUnit}>
                  <option value="">All topics</option>
                  {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label style={labelStyle}>Content Type *</label>
                <Select value={contentType} onChange={(e) => setContentType(e.target.value)}>
                  {AI_CONTENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>
              <div><label style={labelStyle}>Language *</label><Select value={language} onChange={(e) => setLanguage(e.target.value)}>{AI_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
              <div><label style={labelStyle}>Difficulty Level *</label><Select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>{AI_DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}</Select></div>
              {isQuestionBased ? (
                <div>
                  <label style={labelStyle}>Number of Questions</label>
                  <Select value={questionCount} onChange={(e) => setQuestionCount(e.target.value === "Custom" ? "Custom" : Number(e.target.value))}>
                    {AI_QUESTION_COUNTS.map((n) => <option key={n} value={n}>{n}</option>)}
                    <option value="Custom">Custom</option>
                  </Select>
                </div>
              ) : (
                <div>
                  <label style={labelStyle}>Content Length</label>
                  <Select value={contentLength} onChange={(e) => setContentLength(e.target.value)}>
                    {AI_LENGTHS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </Select>
                </div>
              )}
              {isQuestionBased && questionCount === "Custom" && (
                <div><label style={labelStyle}>Custom Count</label><Input type="number" min="1" max="50" value={customCount} onChange={(e) => setCustomCount(e.target.value)} /></div>
              )}
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Generation Settings</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12.5 }}>
              {isQuestionBased && <label style={chkStyle}><input type="checkbox" checked={includeAnswerKey} onChange={(e) => setIncludeAnswerKey(e.target.checked)} /> Include Answer Key</label>}
              <label style={chkStyle}><input type="checkbox" checked={includeExplanations} onChange={(e) => setIncludeExplanations(e.target.checked)} /> Include Explanations</label>
              {!isQuestionBased && <label style={chkStyle}><input type="checkbox" checked={includeExamples} onChange={(e) => setIncludeExamples(e.target.checked)} /> Include Examples</label>}
              <label style={chkStyle}><input type="checkbox" checked={includeObjectives} onChange={(e) => setIncludeObjectives(e.target.checked)} /> Learning Objectives</label>
              {isQuestionBased && <label style={chkStyle}><input type="checkbox" checked={includeWordProblems} onChange={(e) => setIncludeWordProblems(e.target.checked)} /> Word Problems</label>}
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={secTitleStyle}>Additional Instructions</h3>
            <Textarea rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g., Generate questions suitable for Class 5 with real-life word problems..." />
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="primary" onClick={() => runGenerate(1)} disabled={generating} style={{ flex: 1, height: 42, justifyContent: "center" }}>
              {generating ? <><Loader2 size={16} className="spin" /> Generating your content...</> : <><Sparkles size={16} /> Generate Content</>}
            </Button>
            {generating && (
              <Button variant="secondary" onClick={() => abortRef.current?.abort()}>Cancel</Button>
            )}
          </div>
        </div>

        {/* RIGHT PANEL (60%) */}
        <div style={{ ...cardStyle, display: "flex", flexDirection: "column", gap: 12, minHeight: 460 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#17365D" }}>Generated Preview</h3>
            {generated && (
              <div style={{ display: "flex", gap: 6 }}>
                <Button variant="secondary" onClick={() => setEditMode((v) => !v)}><Pencil size={13} /> {editMode ? "Done" : "Edit"}</Button>
                <Button variant="secondary" onClick={() => setPdfModalOpen(true)}><Download size={13} /> Download PDF</Button>
                <button type="button" title="Expand" onClick={() => setExpandOpen(true)} style={iconBtnStyle}><Maximize2 size={14} /></button>
              </div>
            )}
          </div>

          <div style={{ flex: 1 }}>
            {!generated ? (
              <div style={{ minHeight: 320, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 8, color: "var(--muted)" }}>
                <Sparkles size={28} style={{ opacity: 0.45 }} />
                <div style={{ fontWeight: 600, color: "var(--heading)" }}>Select content details and click Generate Content to preview your material.</div>
              </div>
            ) : renderPreviewBody()}
          </div>

          {generated && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" onClick={() => (isDirty ? setRegenWarnOpen(true) : runGenerate(variationSeed + 1))}><RefreshCw size={13} /> Regenerate</Button>
              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="secondary" onClick={handleSaveDraft}><Save size={13} /> Save Draft</Button>
                <Button variant="primary" onClick={() => setPublishOpen(true)}><Send size={13} /> Publish Material</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expand Modal */}
      {expandOpen && generated && (
        <div style={modalOverlayStyle} onClick={() => setExpandOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 860 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>{generated.title}</h3>
              <button type="button" onClick={() => setExpandOpen(false)} style={iconBtnStyle}><X size={16} /></button>
            </div>
            {renderPreviewBody()}
          </div>
        </div>
      )}

      {/* PDF Options Modal */}
      {pdfModalOpen && (
        <div style={modalOverlayStyle} onClick={() => setPdfModalOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 10px", color: "#17365D" }}>Download PDF Copy</h3>
            <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 0 }}>Choose whether to include the teacher answer key on a separate page.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Button variant="primary" onClick={() => handleDownloadPdf(false)}>Student Copy (No Answer Key)</Button>
              {isQuestionBased && <Button variant="secondary" onClick={() => handleDownloadPdf(true)}>Teacher Copy (With Answer Key)</Button>}
            </div>
          </div>
        </div>
      )}

      {/* Publish Material Destination Modal */}
      {publishOpen && generated && (
        <div style={modalOverlayStyle} onClick={() => setPublishOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: "#17365D" }}>Choose Destination Module</h3>
              <button type="button" onClick={() => setPublishOpen(false)} style={iconBtnStyle}><X size={15} /></button>
            </div>
            <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 0 }}>Material opens as a pre-filled draft for your review — nothing is auto-published.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <Button variant="primary" onClick={handlePublishToCourseContent}><BookOpen size={14} /> Publish as Course Content</Button>
              {isQuestionBased && <Button variant="secondary" onClick={handleCreateAssignment}><ClipboardCheck size={14} /> Create Assignment</Button>}
              {isQuestionBased && <Button variant="secondary" onClick={handleSaveToQuestionBank}><Database size={14} /> Save Questions to Question Bank</Button>}
              {contentType === "Lesson Plan" && <Button variant="secondary" onClick={() => { handleSaveDraft(); setPublishOpen(false); navigate("/workspace/academics/lesson-planning"); }}><ExternalLink size={14} /> Open in Lesson Planning</Button>}
            </div>
          </div>
        </div>
      )}

      {/* Unsaved edits warning on Regenerate */}
      {regenWarnOpen && (
        <div style={modalOverlayStyle} onClick={() => setRegenWarnOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>Discard Manual Edits?</h3>
            <p style={{ fontSize: 13, color: "var(--muted)" }}>Regenerating will replace your current manual edits.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
              <Button variant="secondary" onClick={() => setRegenWarnOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => { setRegenWarnOpen(false); runGenerate(variationSeed + 1); }}>Regenerate</Button>
            </div>
          </div>
        </div>
      )}

      {toast && <ToastNotification type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const secTitleStyle = { margin: "0 0 12px", fontSize: 15, fontWeight: 700, color: "#17365D" };
const labelStyle = { fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 };
const chkStyle = { display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" };
const iconBtnStyle = { width: 28, height: 28, borderRadius: 6, border: "1px solid var(--border)", background: "#fff", color: "#334155", display: "inline-grid", placeItems: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", display: "grid", placeItems: "center", padding: 16, zIndex: 1000 };
const modalCardStyle = { width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#fff", borderRadius: 14, padding: 20, boxShadow: "0 20px 50px rgba(15,23,42,0.25)" };
