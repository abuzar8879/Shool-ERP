import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Presentation,
  RotateCcw,
  Search,
  Video,
  X,
} from "lucide-react";
import { Button, Input, Select, StatusBadge } from "../ui/index.js";
import {
  LEARNING_SUBJECTS,
  formatLearningDate,
  loadLearningDemoState,
  markMaterialViewed,
  resolveLearningStudent,
  subscribeLearningDemoState,
} from "../../data/studentLearningDemoStore.js";

function typeIcon(type) {
  if (type === "Video Lesson") return <Video size={15} color="#dc2626" />;
  if (type === "Presentation") return <Presentation size={15} color="#7c3aed" />;
  if (type === "Worksheet") return <BookOpen size={15} color="#15803d" />;
  return <FileText size={15} color="#2563eb" />;
}

function downloadSampleFile(material) {
  const body = `${material.title}\nSubject: ${material.subjectName}\nTeacher: ${material.teacher}\nType: ${material.type}\nDate: ${formatLearningDate(material.date)}\n\n${material.description}\n\n---\n${material.sampleContent}\n\n(DEMO SAMPLE MATERIAL — Frontend preview only)`;
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${material.id}_sample_material.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function StudentStudyMaterialsSection({
  studentSession = null,
  selectedApp = null,
  initialOpenMaterialId = "",
  onConsumeInitialMaterial,
  onToast,
}) {
  const student = useMemo(
    () => resolveLearningStudent(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [state, setState] = useState(loadLearningDemoState);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [viewing, setViewing] = useState(null);

  useEffect(() => subscribeLearningDemoState(setState), []);

  useEffect(() => {
    if (initialOpenMaterialId) {
      const target = state.materials.find((m) => m.id === initialOpenMaterialId);
      if (target) {
        setViewing(target);
        markMaterialViewed(target.id);
      }
      onConsumeInitialMaterial?.();
    }
  }, [initialOpenMaterialId]);

  const materialTypes = useMemo(
    () => Array.from(new Set(state.materials.map((m) => m.type))),
    [state.materials]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.materials.filter((m) => {
      if (subjectFilter !== "ALL" && m.subjectId !== subjectFilter) return false;
      if (typeFilter !== "ALL" && m.type !== typeFilter) return false;
      if (
        q &&
        !`${m.title} ${m.subjectName} ${m.teacher} ${m.description}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [state.materials, search, subjectFilter, typeFilter]);

  function handleView(material) {
    setViewing(material);
    markMaterialViewed(material.id);
    onToast?.(`Opened "${material.title}" (marked viewed).`);
  }

  function handleDownload(material) {
    markMaterialViewed(material.id);
    downloadSampleFile(material);
    onToast?.(`Downloaded sample file for "${material.title}".`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          My Learning / <strong style={{ color: "#17365d" }}>Study Materials</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)", display: "flex", alignItems: "center", gap: 9 }}>
              <BookOpen size={24} color="#2563eb" /> Study Materials
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              Notes, worksheets, slides, and video lessons for {student.studentName} · Class {student.className}-{student.section}.
            </p>
          </div>
          <span style={{ fontSize: 11.5, fontWeight: 700, padding: "4px 11px", borderRadius: 99, background: "#fef3c7", border: "1px solid #fcd34d", color: "#92400e" }}>
            Demo data
          </span>
        </div>
      </div>

      {/* Filters */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "end" }}>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Search
          <div style={{ position: "relative" }}>
            <Search size={14} color="#94a3b8" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Title, teacher, topic..."
              style={{ paddingLeft: 32 }}
            />
          </div>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Subject
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="ALL">All Subjects</option>
            {LEARNING_SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Type
          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="ALL">All Types</option>
            {materialTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
        </label>
        <div>
          <Button
            variant="secondary"
            icon={<RotateCcw size={13} />}
            onClick={() => { setSearch(""); setSubjectFilter("ALL"); setTypeFilter("ALL"); }}
          >
            Reset
          </Button>
        </div>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 40, textAlign: "center", color: "#64748b" }}>
          No data found
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 14 }}>
          {filtered.map((mat) => (
            <article
              key={mat.id}
              style={{
                background: "#fff",
                border: "1px solid var(--border)",
                borderRadius: 13,
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: mat.subjectBg, color: mat.subjectColor }}>
                  {mat.subjectName}
                </span>
                {mat.viewed ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11.5, fontWeight: 700, color: "#15803d" }}>
                    <CheckCircle2 size={13} /> Viewed
                  </span>
                ) : (
                  <StatusBadge tone="amber">New</StatusBadge>
                )}
              </div>

              <div>
                <h2 style={{ margin: 0, fontSize: 15.5, fontWeight: 750, color: "#17365d", lineHeight: 1.35 }}>
                  {mat.title}
                </h2>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4, display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{typeIcon(mat.type)} {mat.type}</span>
                  <span>·</span>
                  <span>{mat.duration}</span>
                  <span>·</span>
                  <span>{formatLearningDate(mat.date)}</span>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.5, flex: 1 }}>
                {mat.description}
              </p>

              <div style={{ fontSize: 12, color: "#64748b", borderTop: "1px solid #f1f5f9", paddingTop: 9 }}>
                Teacher: <strong style={{ color: "#334155" }}>{mat.teacher}</strong>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <Button size="sm" variant="primary" icon={<Eye size={13} />} style={{ flex: 1, justifyContent: "center" }} onClick={() => handleView(mat)}>
                  View
                </Button>
                <Button size="sm" variant="secondary" icon={<Download size={13} />} style={{ flex: 1, justifyContent: "center" }} onClick={() => handleDownload(mat)}>
                  Download
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {viewing && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setViewing(null)}
        >
          <div className="ps-modal" style={{ width: "min(100%, 620px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div>
                <span style={{ fontSize: 11.5, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: viewing.subjectBg, color: viewing.subjectColor }}>
                  {viewing.subjectName} · {viewing.type}
                </span>
                <h3 style={{ margin: "6px 0 0", fontSize: 18, color: "#17365d" }}>{viewing.title}</h3>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  {viewing.teacher} · {formatLearningDate(viewing.date)} · {viewing.duration}
                </div>
              </div>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setViewing(null)} />
            </div>

            <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", color: "#92400e", borderRadius: 7, padding: "6px 10px", fontSize: 11.5, fontWeight: 700, marginBottom: 12 }}>
              Demo data — sample study material preview
            </div>

            <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "#334155" }}>{viewing.description}</p>

            <pre
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 9,
                padding: 14,
                fontSize: 12.5,
                whiteSpace: "pre-wrap",
                fontFamily: "inherit",
                lineHeight: 1.6,
                color: "#1e293b",
                margin: 0,
              }}
            >
              {viewing.sampleContent}
            </pre>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
              <Button variant="primary" icon={<Download size={14} />} onClick={() => handleDownload(viewing)}>
                Download Sample
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
