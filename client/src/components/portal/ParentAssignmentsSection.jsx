import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Eye,
  RotateCcw,
  Search,
  Send,
  Upload,
  X,
} from "lucide-react";
import { Button, Input, Select, StatusBadge } from "../ui/index.js";
import {
  LEARNING_SUBJECTS,
  formatLearningDate,
  loadLearningDemoState,
  resolveLearningStudent,
  submitDemoAssignment,
  subscribeLearningDemoState,
} from "../../data/studentLearningDemoStore.js";

function statusTone(status) {
  if (status === "Evaluated") return "success";
  if (status === "Submitted") return "blue";
  return "amber";
}

export default function ParentAssignmentsSection({
  studentSession = null,
  selectedApp = null,
  onToast,
}) {
  const student = useMemo(
    () => resolveLearningStudent(selectedApp, studentSession),
    [selectedApp, studentSession]
  );
  const [state, setState] = useState(loadLearningDemoState);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [activeItem, setActiveItem] = useState(null);
  const [submissionText, setSubmissionText] = useState("");
  const [submissionFile, setSubmissionFile] = useState("");

  useEffect(() => subscribeLearningDemoState(setState), []);

  const counts = useMemo(
    () => ({
      total: state.assignments.length,
      pending: state.assignments.filter((a) => a.status === "Pending").length,
      submitted: state.assignments.filter((a) => a.status === "Submitted").length,
      evaluated: state.assignments.filter((a) => a.status === "Evaluated").length,
    }),
    [state.assignments]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.assignments.filter((a) => {
      if (subjectFilter !== "ALL" && a.subjectId !== subjectFilter) return false;
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (q && !`${a.title} ${a.subjectName} ${a.teacher}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.assignments, search, subjectFilter, statusFilter]);

  function openModal(item) {
    setActiveItem(item);
    setSubmissionText(item.submissionText || "");
    setSubmissionFile(item.submissionFile || "");
  }

  function handleSubmitDemo(e) {
    e.preventDefault();
    if (!activeItem) return;
    if (!submissionText.trim() && !submissionFile.trim()) {
      onToast?.("Please enter a short note or attach a file name.", "error");
      return;
    }
    submitDemoAssignment(activeItem.id, {
      text: submissionText.trim(),
      fileName: submissionFile.trim(),
    });
    onToast?.(`Demo submission saved for "${activeItem.title}".`);
    setActiveItem(null);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <div style={{ fontSize: 12.5, color: "#64748b", marginBottom: 4 }}>
          Academics / <strong style={{ color: "#17365d" }}>Assignments</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 25, fontWeight: 750, letterSpacing: "-0.02em", color: "var(--heading)", display: "flex", alignItems: "center", gap: 9 }}>
              <BookOpen size={24} color="#2563eb" /> Assignments
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#64748b" }}>
              View assignments, upload demo submissions, and check marks &amp; remarks for {student.studentName}.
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
          { label: "Total Assignments", value: counts.total, bg: "#eff6ff", border: "#bfdbfe", color: "#1d4ed8", Icon: BookOpen },
          { label: "Pending", value: counts.pending, bg: "#fffbeb", border: "#fde68a", color: "#b45309", Icon: Clock3 },
          { label: "Submitted", value: counts.submitted, bg: "#f0f9ff", border: "#bae6fd", color: "#0369a1", Icon: Upload },
          { label: "Evaluated", value: counts.evaluated, bg: "#f0fdf4", border: "#bbf7d0", color: "#15803d", Icon: CheckCircle2 },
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
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10, alignItems: "end" }}>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Search
          <div style={{ position: "relative" }}>
            <Search size={14} color="#94a3b8" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }} />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Assignment or teacher..." style={{ paddingLeft: 32 }} />
          </div>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Subject
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="ALL">All Subjects</option>
            {LEARNING_SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </label>
        <label style={{ display: "grid", gap: 4, fontSize: 11.5, fontWeight: 650, color: "#475569" }}>
          Status
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Submitted">Submitted</option>
            <option value="Evaluated">Evaluated</option>
          </Select>
        </label>
        <div>
          <Button variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setSubjectFilter("ALL"); setStatusFilter("ALL"); }}>
            Reset
          </Button>
        </div>
      </div>

      {/* Table */}
      <section style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 14, padding: 16 }}>
        {filtered.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center", color: "#64748b" }}>No data found</div>
        ) : (
          <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 10 }}>
            <table style={{ width: "100%", minWidth: 820, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                  {["Assignment", "Subject / Teacher", "Due Date", "Marks", "Status", "Action"].map((h) => (
                    <th key={h} style={{ padding: "10px 12px", borderBottom: "1px solid #e2e8f0", textAlign: h === "Action" ? "right" : "left" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "11px 12px" }}>
                      <strong style={{ color: "#17365d" }}>{a.title}</strong>
                      <div style={{ fontSize: 11.5, color: "#64748b" }}>Assigned {formatLearningDate(a.assignedDate)}</div>
                    </td>
                    <td style={{ padding: "11px 12px" }}>
                      <span style={{ fontWeight: 700, color: a.subjectColor }}>{a.subjectName}</span>
                      <div style={{ fontSize: 11.5, color: "#64748b" }}>{a.teacher}</div>
                    </td>
                    <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{formatLearningDate(a.dueDate)}</td>
                    <td style={{ padding: "11px 12px", fontWeight: 700 }}>
                      {a.marksObtained != null ? `${a.marksObtained} / ${a.maxMarks}` : `— / ${a.maxMarks}`}
                    </td>
                    <td style={{ padding: "11px 12px" }}>
                      <StatusBadge tone={statusTone(a.status)}>{a.status}</StatusBadge>
                    </td>
                    <td style={{ padding: "11px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <Button
                        size="sm"
                        variant={a.status === "Pending" ? "primary" : "soft"}
                        icon={a.status === "Pending" ? <Upload size={13} /> : <Eye size={13} />}
                        onClick={() => openModal(a)}
                      >
                        {a.status === "Pending" ? "Submit" : "View"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Details & Demo Submission Modal */}
      {activeItem && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setActiveItem(null)}
        >
          <div className="ps-modal" style={{ width: "min(100%, 600px)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
              <div>
                <StatusBadge tone={statusTone(activeItem.status)}>{activeItem.status}</StatusBadge>
                <h3 style={{ margin: "6px 0 0", fontSize: 18, color: "#17365d" }}>{activeItem.title}</h3>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  {activeItem.subjectName} · {activeItem.teacher} · Due {formatLearningDate(activeItem.dueDate)}
                </div>
              </div>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setActiveItem(null)} />
            </div>

            <p style={{ margin: "0 0 14px", fontSize: 13.5, color: "#334155", lineHeight: 1.55 }}>
              {activeItem.description}
            </p>

            {activeItem.status === "Pending" ? (
              <form onSubmit={handleSubmitDemo} style={{ display: "grid", gap: 12 }}>
                <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", color: "#92400e", borderRadius: 7, padding: "6px 10px", fontSize: 11.5, fontWeight: 700 }}>
                  Demo submission — saved in your browser only
                </div>
                <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                  Answer / Submission Notes
                  <textarea
                    rows={3}
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder="Write a brief note for your teacher..."
                    style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit", fontSize: 13 }}
                  />
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 12.5, fontWeight: 650, color: "#334155" }}>
                  Attach Sample File (Local Filename Only)
                  <input
                    type="file"
                    onChange={(e) => setSubmissionFile(e.target.files?.[0]?.name || "")}
                  />
                  {submissionFile && <span style={{ fontSize: 12, color: "#15803d" }}>Selected: {submissionFile}</span>}
                </label>
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                  <Button type="button" variant="secondary" onClick={() => setActiveItem(null)}>Cancel</Button>
                  <Button type="submit" variant="primary" icon={<Send size={13} />}>Submit Demo Work</Button>
                </div>
              </form>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 9, padding: 12, fontSize: 13 }}>
                  <div><strong>Submitted on:</strong> {formatLearningDate(activeItem.submittedAt)}</div>
                  <div style={{ marginTop: 4 }}><strong>File:</strong> {activeItem.submissionFile || "—"}</div>
                  <div style={{ marginTop: 4 }}><strong>Notes:</strong> {activeItem.submissionText || "—"}</div>
                </div>
                <div style={{ background: activeItem.status === "Evaluated" ? "#f0fdf4" : "#eff6ff", border: `1px solid ${activeItem.status === "Evaluated" ? "#bbf7d0" : "#bfdbfe"}`, borderRadius: 9, padding: 12, fontSize: 13 }}>
                  <div><strong>Marks:</strong> {activeItem.marksObtained != null ? `${activeItem.marksObtained} / ${activeItem.maxMarks}` : `Pending (Max ${activeItem.maxMarks})`}</div>
                  <div style={{ marginTop: 4 }}><strong>Teacher Remarks:</strong> {activeItem.remarks || "Awaiting review."}</div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Button variant="primary" onClick={() => setActiveItem(null)}>Close</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
