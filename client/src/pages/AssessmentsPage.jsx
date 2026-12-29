import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Award,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  RotateCcw,
  Save,
  Search,
  UserCheck,
  UserX,
  Users,
  Video,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
} from "../components/ui/index.js";
import {
  ASSESSMENT_CLASSES,
  ASSESSMENT_TYPES,
  formatDateShort,
  formatTime12h,
  saveSlotResults,
  useAssessmentStore,
} from "../data/assessmentStore.js";

export default function AssessmentsPage({ routeSlotId = "" }) {
  const [searchParams] = useSearchParams();
  const { slots, students, assignments } = useAssessmentStore();

  const initialSlotId =
    routeSlotId ||
    searchParams.get("slotId") ||
    slots.find((s) => s.status === "COMPLETED")?.id ||
    slots[0]?.id ||
    "";
  const initialSlot = slots.find((s) => s.id === initialSlotId) || slots[0];

  const [className, setClassName] = useState(initialSlot?.className || "Class 2");
  const [assessmentType, setAssessmentType] = useState(initialSlot?.assessmentType || "Entrance Test");
  const [slotId, setSlotId] = useState(initialSlot?.id || "");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  // Sync slot when navigated from Create Slot -> Enter Results
  useEffect(() => {
    const incomingId = routeSlotId || searchParams.get("slotId");
    if (!incomingId) return;
    const match = slots.find((s) => s.id === incomingId);
    if (match) {
      setClassName(match.className);
      setAssessmentType(match.assessmentType);
      setSlotId(match.id);
    }
  }, [routeSlotId, searchParams, slots]);

  const matchingSlots = useMemo(
    () => slots.filter((s) => s.className === className && s.assessmentType === assessmentType),
    [slots, className, assessmentType]
  );

  useEffect(() => {
    if (!matchingSlots.some((s) => s.id === slotId)) {
      setSlotId(matchingSlots[0]?.id || "");
    }
  }, [matchingSlots, slotId]);

  const activeSlot = slots.find((s) => s.id === slotId) || null;
  const maxMarks = activeSlot?.maxMarks || (assessmentType === "Interview" ? 50 : 100);

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const initialRows = useMemo(() => {
    if (!activeSlot) return [];
    return assignments
      .filter((a) => a.slotId === activeSlot.id)
      .map((a) => {
        const st = studentMap.get(a.studentId);
        return {
          studentId: a.studentId,
          studentName: st?.name || "Student",
          applicationNo: st?.applicationNo || "",
          initials: st?.initials || "ST",
          avatarBg: st?.avatarBg || "#DBEAFE",
          avatarColor: st?.avatarColor || "#1D4ED8",
          attendance: a.attendance === "Absent" ? "Absent" : "Present",
          marks: a.attendance === "Absent" ? "" : String(a.marks ?? ""),
          remarks: a.attendance === "Absent" ? "" : String(a.remarks ?? ""),
        };
      });
  }, [activeSlot, assignments, studentMap]);

  const [rows, setRows] = useState(initialRows);

  useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const isDirty = useMemo(
    () => JSON.stringify(rows) !== JSON.stringify(initialRows),
    [rows, initialRows]
  );

  function getRowStatus(row) {
    if (row.attendance === "Absent") return "Absent";
    return row.marks !== "" ? "Completed" : "Pending";
  }

  const summary = useMemo(() => {
    const total = rows.length;
    const present = rows.filter((r) => r.attendance === "Present").length;
    const absent = rows.filter((r) => r.attendance === "Absent").length;
    const marksPending = rows.filter((r) => r.attendance === "Present" && r.marks === "").length;
    const marksEntered = present - marksPending;
    return { total, present, absent, marksPending, marksEntered };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.applicationNo.toLowerCase().includes(q)
    );
  }, [rows, search]);

  function updateAttendance(studentId, nextAttendance) {
    setRows((prev) =>
      prev.map((r) =>
        r.studentId === studentId
          ? {
              ...r,
              attendance: nextAttendance,
              ...(nextAttendance === "Absent" ? { marks: "", remarks: "" } : {}),
            }
          : r
      )
    );
  }

  function markAllPresent() {
    setRows((prev) => prev.map((r) => ({ ...r, attendance: "Present" })));
    showToast("Marked all students in this slot as Present.", "info");
  }

  function updateMarks(studentId, raw) {
    if (raw === "") {
      setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, marks: "" } : r)));
      return;
    }
    const digits = raw.replace(/[^\d]/g, "");
    if (digits === "") {
      setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, marks: "" } : r)));
      return;
    }
    const numeric = Number(digits);
    if (numeric > maxMarks) {
      showToast(`Marks cannot exceed maximum (${maxMarks}).`, "warning");
    }
    const clamped = Math.min(maxMarks, Math.max(0, numeric));
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, marks: String(clamped) } : r))
    );
  }

  function updateRemarks(studentId, remarks) {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r)));
  }

  function handleMarkKeyDown(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      let nextRow = e.currentTarget.closest("tr")?.nextElementSibling;
      while (nextRow) {
        const nextInput = nextRow.querySelector('input[type="number"]:not(:disabled)');
        if (nextInput) {
          nextInput.focus();
          nextInput.select?.();
          break;
        }
        nextRow = nextRow.nextElementSibling;
      }
    }
  }

  function handleSaveAll() {
    if (!activeSlot) return;
    saveSlotResults(activeSlot.id, rows);
    showToast(`Saved attendance and marks for slot ${activeSlot.id}.`);
  }

  function handleCancelChanges() {
    setRows(initialRows);
    showToast("Unsaved changes discarded.", "info");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Attendance &amp; Marks Entry
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            Record attendance, marks, and remarks for students assigned to the selected slot.
          </p>
        </div>
        <Button
          variant="secondary"
          size="md"
          icon={<UserCheck size={15} />}
          onClick={markAllPresent}
          disabled={rows.length === 0}
        >
          Mark All Present
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Students", value: summary.total, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users },
          { label: "Present", value: summary.present, bg: "var(--success-bg)", color: "var(--success)", Icon: UserCheck },
          { label: "Absent", value: summary.absent, bg: "var(--danger-bg)", color: "var(--danger)", Icon: UserX },
          { label: "Marks Pending", value: summary.marksPending, bg: "var(--warning-bg)", color: "var(--warning)", Icon: Clock },
        ].map(({ label, value, bg, color, Icon }) => (
          <div key={label} className="ps-kpi-card" style={{ cursor: "default", padding: "16px 18px", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                {value}
              </div>
            </div>
            <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Selected Slot Info */}
      <section className="ps-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, alignItems: "end" }}>
          <FormField label="Class">
            <Select value={className} onChange={(e) => setClassName(e.target.value)}>
              {ASSESSMENT_CLASSES.map((cls) => (
                <option key={cls} value={cls}>{cls}</option>
              ))}
            </Select>
          </FormField>

          <FormField label="Assessment Type">
            <Select value={assessmentType} onChange={(e) => setAssessmentType(e.target.value)}>
              {ASSESSMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </Select>
          </FormField>

          <FormField label="Slot">
            <Select value={slotId} onChange={(e) => setSlotId(e.target.value)}>
              {matchingSlots.length === 0 ? (
                <option value="">No slots available</option>
              ) : (
                matchingSlots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {formatDateShort(s.date)}, {formatTime12h(s.startTime)}
                  </option>
                ))
              )}
            </Select>
          </FormField>

          <FormField label="Search">
            <div style={{ position: "relative" }}>
              <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Student name or app no..."
                style={{ paddingLeft: 34 }}
              />
            </div>
          </FormField>
        </div>

        {activeSlot && (
          <div style={{ padding: "12px 15px", borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", fontSize: 13.5, color: "var(--heading)" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Calendar size={15} style={{ color: "var(--primary)" }} />
              <strong>{formatDateShort(activeSlot.date)}</strong>
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Clock size={15} style={{ color: "var(--primary)" }} />
              {formatTime12h(activeSlot.startTime)} – {formatTime12h(activeSlot.endTime)}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              {activeSlot.mode === "Online" ? <Video size={15} style={{ color: "var(--primary)" }} /> : <MapPin size={15} style={{ color: "var(--primary)" }} />}
              {activeSlot.mode === "Online" ? activeSlot.meetingLink : activeSlot.venue}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, marginLeft: "auto" }}>
              <Award size={15} style={{ color: "var(--primary)" }} />
              Maximum Marks: <strong>{maxMarks}</strong>
            </span>
          </div>
        )}
      </section>

      {/* Marks Entry Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>Student</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", whiteSpace: "nowrap" }}>Application No.</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 145 }}>Attendance</th>
                <th style={{ textAlign: "right", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 145, whiteSpace: "nowrap" }}>Marks / {maxMarks}</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", minWidth: 200 }}>Remarks</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 130 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    <ClipboardCheck size={20} style={{ marginBottom: 6, color: "var(--text-muted)" }} />
                    <div>No assigned students match the selected slot or search filter.</div>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isAbsent = row.attendance === "Absent";
                  const status = getRowStatus(row);
                  const tone = status === "Completed" ? "success" : status === "Absent" ? "red" : "amber";
                  return (
                    <tr key={row.studentId} style={{ borderBottom: "1px solid var(--border)", opacity: isAbsent ? 0.78 : 1 }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ width: 34, height: 34, borderRadius: "999px", background: row.avatarBg, color: row.avatarColor, display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 700, flexShrink: 0 }}>
                            {row.initials}
                          </span>
                          <strong style={{ color: "var(--heading)" }}>{row.studentName}</strong>
                        </div>
                      </td>

                      <td style={{ padding: "12px 16px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                        {row.applicationNo}
                      </td>

                      <td style={{ padding: "12px 16px" }}>
                        <Select
                          aria-label={`${row.studentName} attendance`}
                          value={row.attendance}
                          onChange={(e) => updateAttendance(row.studentId, e.target.value)}
                        >
                          <option value="Present">Present</option>
                          <option value="Absent">Absent</option>
                        </Select>
                      </td>

                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <Input
                          type="number"
                          min={0}
                          max={maxMarks}
                          disabled={isAbsent}
                          aria-label={`${row.studentName} marks`}
                          value={isAbsent ? "" : row.marks}
                          placeholder="—"
                          onChange={(e) => updateMarks(row.studentId, e.target.value)}
                          onKeyDown={handleMarkKeyDown}
                          style={{ width: 90, marginLeft: "auto", textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}
                        />
                      </td>

                      <td style={{ padding: "12px 16px" }}>
                        <Input
                          disabled={isAbsent}
                          aria-label={`${row.studentName} remarks`}
                          value={isAbsent ? "" : row.remarks}
                          placeholder="—"
                          onChange={(e) => updateRemarks(row.studentId, e.target.value)}
                        />
                      </td>

                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={tone}>{status}</StatusBadge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sticky Bottom Action Bar */}
      <StickyActionBar
        left={
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)", display: "inline-flex", alignItems: "center", gap: 8 }}>
            <CheckCircle2 size={16} style={{ color: "var(--primary)" }} />
            {summary.marksEntered} of {summary.present} present students&apos; marks entered.
            {isDirty && <span style={{ fontSize: 12, fontWeight: 500, color: "var(--warning)" }}>· Unsaved changes</span>}
          </span>
        }
      >
        <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleCancelChanges} disabled={!isDirty}>
          Cancel Changes
        </Button>
        <Button variant="primary" icon={<Save size={15} />} onClick={handleSaveAll} disabled={rows.length === 0}>
          Save All Results
        </Button>
      </StickyActionBar>
    </div>
  );
}
