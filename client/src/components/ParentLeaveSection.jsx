import React, { useEffect, useMemo, useState } from "react";
import { Eye, RotateCcw, Send, X } from "lucide-react";
import { Button, Input, Select, StatusBadge } from "./ui/index.js";
import {
  calculateTotalDays,
  getLeaveApplicationsForParent,
  submitLeaveApplication,
  subscribeLeaveStore,
} from "../data/studentLeaveStore.js";

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ParentLeaveSection({ childrenApps = [], parentId, parentName, onToast }) {
  const [tick, setTick] = useState(0);
  useEffect(() => subscribeLeaveStore(() => setTick((t) => t + 1)), []);

  const [tab, setTab] = useState("APPLY"); // APPLY | LIST
  const [childId, setChildId] = useState(() => childrenApps[0]?.id || "");
  const [fromDate, setFromDate] = useState(getTodayIso);
  const [toDate, setToDate] = useState(getTodayIso);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const [listChild, setListChild] = useState("");
  const [listStatus, setListStatus] = useState("ALL");
  const [viewModal, setViewModal] = useState(null);

  const selectedChild = childrenApps.find((c) => c.id === childId) || childrenApps[0] || null;
  const totalDays = calculateTotalDays(fromDate, toDate);

  const myApplications = useMemo(
    () =>
      getLeaveApplicationsForParent({
        parentId,
        studentIds: childrenApps.map((c) => c.id),
      }),
    [parentId, childrenApps, tick]
  );

  const filteredApps = useMemo(
    () =>
      myApplications.filter((a) => {
        if (listChild && a.studentId !== listChild) return false;
        if (listStatus !== "ALL" && a.status !== listStatus) return false;
        return true;
      }),
    [myApplications, listChild, listStatus]
  );

  function resetForm() {
    setFromDate(getTodayIso());
    setToDate(getTodayIso());
    setReason("");
    setError("");
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!selectedChild) {
      setError("Please select a child.");
      return;
    }
    try {
      const created = submitLeaveApplication({
        scope: {
          schoolId: "default-school",
          branchId: selectedChild.branchId || "main-campus",
          academicYearId: selectedChild.academicYearId || "ay-2026-27",
        },
        student: {
          id: selectedChild.id,
          name: selectedChild.applicantName,
          admissionNo: selectedChild.admissionNo || selectedChild.applicationNo,
          className: selectedChild.className || "Class 1",
          section: selectedChild.sectionName || "A",
          branchId: selectedChild.branchId || "main-campus",
          academicYearId: selectedChild.academicYearId || "ay-2026-27",
        },
        parentId,
        parentName,
        fromDate,
        toDate,
        reason,
      });
      resetForm();
      setTab("LIST");
      onToast?.(`Leave application ${created.applicationNo} submitted successfully.`);
    } catch (err) {
      setError(err.message);
    }
  }

  const badgeTone = (s) => (s === "APPROVED" ? "success" : s === "REJECTED" ? "red" : "amber");
  const badgeText = (s) => (s === "APPROVED" ? "Approved" : s === "REJECTED" ? "Rejected" : "Pending");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--heading)" }}>Leave Management</h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
          Submit leave requests and track approval status for your children.
        </p>
      </div>

      <div style={{ display: "inline-flex", gap: 6, background: "#E2E8F0", padding: 4, borderRadius: 10, width: "fit-content" }}>
        {[
          { id: "APPLY", label: "Apply for Leave" },
          { id: "LIST", label: `My Leave Applications (${myApplications.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            style={{
              border: 0,
              borderRadius: 7,
              padding: "7px 15px",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer",
              background: tab === t.id ? "#FFFFFF" : "transparent",
              color: tab === t.id ? "var(--heading)" : "var(--text-secondary)",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "APPLY" ? (
        <form className="ps-card" onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14, maxWidth: 680 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Select Child *</span>
              <Select value={selectedChild?.id || ""} onChange={(e) => setChildId(e.target.value)} required>
                {childrenApps.map((c) => (
                  <option key={c.id} value={c.id}>{c.applicantName}</option>
                ))}
              </Select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Class</span>
              <Input value={selectedChild?.className || "—"} readOnly />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Section</span>
              <Input value={selectedChild?.sectionName || "A"} readOnly />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Admission No.</span>
              <Input value={selectedChild?.admissionNo || selectedChild?.applicationNo || "—"} readOnly />
            </label>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>From Date *</span>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>To Date *</span>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} required />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>Total Days</span>
              <Input value={totalDays > 0 ? `${totalDays} day${totalDays === 1 ? "" : "s"}` : "Invalid range"} readOnly />
            </label>
          </div>

          <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Reason for Leave *</span>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Briefly describe the reason for leave..."
              style={{ border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontFamily: "inherit", fontSize: 13.5 }}
            />
          </label>

          {error && <div style={{ color: "#B91C1C", fontSize: 13, fontWeight: 600 }}>{error}</div>}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button type="button" variant="secondary" icon={<RotateCcw size={14} />} onClick={resetForm}>Reset</Button>
            <Button type="submit" variant="primary" icon={<Send size={14} />}>Submit Application</Button>
          </div>
        </form>
      ) : (
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: 12, borderBottom: "1px solid var(--border)", display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Select value={listChild} onChange={(e) => setListChild(e.target.value)} style={{ maxWidth: 200 }}>
              <option value="">All Children</option>
              {childrenApps.map((c) => <option key={c.id} value={c.id}>{c.applicantName}</option>)}
            </Select>
            <Select value={listStatus} onChange={(e) => setListStatus(e.target.value)} style={{ maxWidth: 170 }}>
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </Select>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>App No.</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Student</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Leave Dates</th>
                  <th style={{ textAlign: "center", padding: "11px 10px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Days</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Status</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Remarks</th>
                  <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredApps.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--text-secondary)" }}>No leave applications found.</td></tr>
                ) : (
                  filteredApps.map((a) => (
                    <tr key={a.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 14px", fontFamily: "monospace", fontWeight: 600 }}>{a.applicationNo}</td>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>{a.studentName}</td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{a.fromDate === a.toDate ? a.fromDate : `${a.fromDate} → ${a.toDate}`}</td>
                      <td style={{ padding: "10px 10px", textAlign: "center" }}>{a.totalDays}</td>
                      <td style={{ padding: "10px 12px" }}><StatusBadge tone={badgeTone(a.status)}>{badgeText(a.status)}</StatusBadge></td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)", fontSize: 12.5 }}>{a.decisionNote || "—"}</td>
                      <td style={{ padding: "10px 14px", textAlign: "right" }}>
                        <Button size="sm" variant="secondary" icon={<Eye size={13} />} onClick={() => setViewModal(a)}>View</Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {viewModal && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewModal(null); }}>
          <div className="ps-modal" style={{ maxWidth: 460, width: "92vw", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, fontSize: 17, color: "var(--heading)" }}>{viewModal.applicationNo}</h3>
              <Button size="sm" variant="ghost" icon={<X size={15} />} onClick={() => setViewModal(null)} />
            </div>
            <div style={{ fontSize: 13 }}>
              <strong>{viewModal.studentName}</strong> · {viewModal.className}-{viewModal.section}<br />
              {viewModal.fromDate} to {viewModal.toDate} ({viewModal.totalDays} day{viewModal.totalDays === 1 ? "" : "s"})
            </div>
            <div style={{ background: "#F8FAFC", padding: 10, borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 }}>
              <strong>Reason:</strong> {viewModal.reason}
            </div>
            {viewModal.decisionNote && (
              <div style={{ fontSize: 13, color: viewModal.status === "REJECTED" ? "#B91C1C" : "var(--success)" }}>
                <strong>School Remarks:</strong> {viewModal.decisionNote}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button variant="primary" onClick={() => setViewModal(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
