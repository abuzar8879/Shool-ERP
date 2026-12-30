import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Download, Paperclip, Send, Upload } from "lucide-react";
import { Button, Input, Select, Textarea } from "../ui/index.js";
import { getSubjectById } from "../../data/subjectManagementStore.js";
import { getStudentLinkStatus } from "../../data/learningContentStore.js";
import {
  downloadAssignmentFile,
  getStudentAssignments,
  saveAssignmentFile,
  submitStudentAssignment,
  subscribeAssignmentStore,
} from "../../data/assignmentStore.js";

/**
 * Connected Student/Parent Portal Assignments view.
 * Strictly displays only published, non-future assignments assigned to the selected student.
 */
export default function ParentAssignmentsSection({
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
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [openId, setOpenId] = useState("");
  const [textResp, setTextResp] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => subscribeAssignmentStore(() => setTick((v) => v + 1)), []);

  const assignments = useMemo(() => {
    if (!activeStudent) return [];
    return getStudentAssignments(activeStudent.id, activeStudent.className, activeStudent.section)
      .filter((a) => subjectFilter === "ALL" || a.subjectId === subjectFilter)
      .filter((a) => {
        if (statusFilter === "ALL") return true;
        if (statusFilter === "Submitted") return Boolean(a.submission);
        if (statusFilter === "Pending") return !a.submission;
        return a.derivedStatus === statusFilter;
      });
  }, [activeStudent, subjectFilter, statusFilter, tick]);

  const subjects = useMemo(() => {
    const ids = new Set(assignments.map((a) => a.subjectId));
    return Array.from(ids).map((id) => ({ id, name: getSubjectById(id)?.name || id }));
  }, [assignments]);

  const handleUpload = async (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setBusy(true);
    try {
      const saved = [];
      for (const f of picked) saved.push(await saveAssignmentFile(f));
      setFiles((prev) => [...prev, ...saved]);
    } catch (err) {
      onToast?.(err.message, "error");
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const handleSubmit = (a) => {
    try {
      submitStudentAssignment({
        assignmentId: a.id,
        studentId: activeStudent.id,
        textResponse: textResp,
        attachments: files,
      });
      setOpenId("");
      setTextResp("");
      setFiles([]);
      onToast?.("Assignment submitted successfully.", "success");
    } catch (err) {
      onToast?.(err.message, "error");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>Assignments</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
          {activeStudent
            ? `${activeStudent.fullName} · ${activeStudent.className}-${activeStudent.section} · ${activeStudent.admissionNo}`
            : linkInfo.state === "PENDING_ADMISSION"
            ? "Admission not yet confirmed."
            : "Student profile not linked."}
        </p>
      </div>

      {!activeStudent ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 36, textAlign: "center", color: "var(--muted)" }}>
          <BookOpen size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
          <div style={{ fontWeight: 700, color: "#17365D", marginBottom: 4 }}>
            {linkInfo.state === "PENDING_ADMISSION" ? "Admission not yet confirmed" : "Student profile not linked."}
          </div>
          {linkInfo.state === "PENDING_ADMISSION" ? (
            <div style={{ fontSize: 12.5 }}>
              Application <strong>{linkInfo.application?.applicationNo || linkInfo.application?.id}</strong> is currently <strong>{linkInfo.application?.status}</strong>. Assignments appear once admission is confirmed.
            </div>
          ) : (
            <div style={{ fontSize: 12.5 }}>Your account is not linked to an active enrolled student record.</div>
          )}
        </div>
      ) : (
        <>
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 14, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Subject</label>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="ALL">All Subjects</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: "var(--muted)", display: "block", marginBottom: 4 }}>Status</label>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All</option>
            <option value="Pending">Pending</option>
            <option value="Submitted">Submitted</option>
            <option value="Overdue">Overdue</option>
          </Select>
        </div>
      </div>

      {assignments.length === 0 ? (
        <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 36, textAlign: "center", color: "var(--muted)" }}>
          <BookOpen size={28} style={{ opacity: 0.45, marginBottom: 8 }} />
          <div>No published assignments assigned to {activeStudent?.fullName || "this student"}.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {assignments.map((a) => {
            const sub = a.submission;
            const isOpen = openId === a.id;
            const canSubmit =
              a.derivedStatus !== "Closed" &&
              (!sub || a.allowResubmission || sub.evaluationStatus === "Resubmission Requested") &&
              (a.derivedStatus !== "Overdue" || a.allowLateSubmission || sub?.evaluationStatus === "Resubmission Requested");
            return (
              <div key={a.id} style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#17365D" }}>{a.title}</div>
                    <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>
                      {getSubjectById(a.subjectId)?.name || a.subjectId} · {a.assignmentType} · Due: {(a.dueAt || "").replace("T", " ")} {a.isGraded ? `· Max Marks: ${a.maxMarks}` : ""}
                    </div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, padding: "3px 9px", borderRadius: 99, background: sub ? "#DCFCE7" : "#FEF3C7", color: sub ? "#15803D" : "#B45309" }}>
                    {sub ? sub.status : a.derivedStatus}
                  </span>
                </div>
                <p style={{ fontSize: 13, color: "#334155", margin: "10px 0", whiteSpace: "pre-wrap" }}>{a.description}</p>
                {a.attachments?.length > 0 && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                    {a.attachments.map((att) => (
                      <button key={att.fileId} type="button" onClick={() => downloadAssignmentFile(att)} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, padding: "4px 10px", borderRadius: 6, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1D4ED8", cursor: "pointer" }}>
                        <Download size={12} /> {att.name}
                      </button>
                    ))}
                  </div>
                )}
                {sub && sub.evaluationStatus === "Resubmission Requested" && (
                  <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: 10, fontSize: 12.5, marginBottom: 10, color: "#B91C1C" }}>
                    <strong>Resubmission Requested</strong>{sub.resubmissionDeadline ? ` · Deadline: ${sub.resubmissionDeadline.replace("T", " ")}` : ""}{sub.feedback ? ` · Feedback: ${sub.feedback}` : ""}
                  </div>
                )}
                {sub && sub.resultReleased && (
                  <div style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8, padding: 10, fontSize: 12.5, marginBottom: 10 }}>
                    <strong>Marks Released:</strong> {sub.marksAwarded != null ? `${sub.marksAwarded}/${a.maxMarks}` : "Completed"} {sub.feedback ? `· Feedback: ${sub.feedback}` : ""}
                  </div>
                )}
                {canSubmit && !isOpen && (
                  <Button variant="primary" onClick={() => { setOpenId(a.id); setTextResp(sub?.textResponse || ""); setFiles(sub?.attachments || []); }}>
                    <Send size={13} /> {sub ? "Resubmit Assignment" : "Submit Assignment"}
                  </Button>
                )}
                {isOpen && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 8 }}>
                    {a.allowTextResponse !== false && (
                      <Textarea rows={3} value={textResp} onChange={(e) => setTextResp(e.target.value)} placeholder="Type your response..." />
                    )}
                    {a.allowFileUpload !== false && (
                      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <label style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 6, background: "#EFF6FF", color: "#1D4ED8", border: "1px solid #BFDBFE", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                          <Upload size={13} /> {busy ? "Uploading..." : "Attach Work"}
                          <input type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp" onChange={handleUpload} />
                        </label>
                        {files.map((f, i) => (
                          <span key={f.fileId || i} style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Paperclip size={12} /> {f.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 8 }}>
                      <Button variant="secondary" onClick={() => setOpenId("")}>Cancel</Button>
                      <Button variant="primary" onClick={() => handleSubmit(a)}><Send size={13} /> Submit</Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}
