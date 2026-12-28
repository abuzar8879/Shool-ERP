import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import {
  ASSESSMENT_CLASSES,
  ASSESSMENT_TYPES,
  createAssessmentSlot,
  formatDateShort,
  formatTime12h,
  updateAssessmentSlot,
  useAssessmentStore,
} from "../data/assessmentStore.js";

const EMPTY_FORM = {
  className: "Class 1",
  assessmentType: "Entrance Test",
  date: "2026-12-28",
  maxStudents: "5",
  startTime: "10:00",
  endTime: "11:00",
  mode: "Offline",
  venue: "",
  meetingLink: "",
  instructions: "",
};

export default function AssessmentCreateSlotPage({ activeBranchName = "Main Campus", activeYearName = "2026-2027" }) {
  const navigate = useNavigate();
  const { slots, assignments } = useAssessmentStore();

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const assignedCountBySlot = useMemo(() => {
    const map = {};
    assignments.forEach((a) => {
      map[a.slotId] = (map[a.slotId] || 0) + 1;
    });
    return map;
  }, [assignments]);

  const summary = useMemo(() => {
    const total = slots.length;
    const upcoming = slots.filter((s) => s.status !== "COMPLETED").length;
    const completed = slots.filter((s) => s.status === "COMPLETED").length;
    const availablePlaces = slots.reduce((sum, s) => {
      const assigned = assignedCountBySlot[s.id] || 0;
      return sum + Math.max(0, Number(s.maxStudents || 0) - assigned);
    }, 0);
    return { total, upcoming, completed, availablePlaces };
  }, [slots, assignedCountBySlot]);

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
  }

  function startEdit(slot) {
    setEditingId(slot.id);
    setForm({
      className: slot.className,
      assessmentType: slot.assessmentType,
      date: slot.date,
      maxStudents: String(slot.maxStudents),
      startTime: slot.startTime,
      endTime: slot.endTime,
      mode: slot.mode,
      venue: slot.venue || "",
      meetingLink: slot.meetingLink || "",
      instructions: slot.instructions || "",
    });
    setFormError("");
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (!form.date || !form.startTime || !form.endTime) {
      setFormError("Please select date, start time, and end time.");
      return;
    }
    if (form.endTime <= form.startTime) {
      setFormError("End time must be later than start time.");
      return;
    }
    const maxNum = Number(form.maxStudents);
    if (!Number.isInteger(maxNum) || maxNum < 1) {
      setFormError("Maximum students must be a whole number of at least 1.");
      return;
    }
    if (form.mode === "Offline" && !form.venue.trim()) {
      setFormError("Enter a venue for offline mode.");
      return;
    }
    if (form.mode === "Online" && !form.meetingLink.trim()) {
      setFormError("Enter a valid meeting link for online mode.");
      return;
    }

    try {
      if (editingId) {
        updateAssessmentSlot(editingId, form);
        showToast(`Slot ${editingId} updated successfully.`);
      } else {
        const created = createAssessmentSlot(form);
        showToast(`Slot ${created.id} created successfully.`);
      }
      resetForm();
      setFormOpen(false);
    } catch (err) {
      setFormError(err.message);
    }
  }

  const cards = [
    { label: "Total Slots", value: summary.total, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Calendar },
    { label: "Upcoming Slots", value: summary.upcoming, bg: "var(--indigo-bg)", color: "var(--indigo)", Icon: CalendarClock },
    { label: "Completed Slots", value: summary.completed, bg: "var(--success-bg)", color: "var(--success)", Icon: CheckCircle2 },
    { label: "Available Places", value: summary.availablePlaces, bg: "var(--warning-bg)", color: "var(--warning)", Icon: Users },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Create Slot
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {activeBranchName} · Academic Year {activeYearName}
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          icon={<Plus size={15} />}
          onClick={() => {
            if (!formOpen) {
              resetForm();
              setFormOpen(true);
            } else {
              setFormOpen(false);
            }
          }}
        >
          {formOpen && !editingId ? "Hide Form" : "New Slot"}
        </Button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {cards.map(({ label, value, bg, color, Icon }) => (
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

      {/* Collapsible New / Edit Slot Form */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          aria-expanded={formOpen}
          style={{
            width: "100%",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 20px",
            border: 0,
            background: formOpen ? "var(--primary-soft)" : "#ffffff",
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9, fontSize: 15.5, fontWeight: 700, color: "var(--heading)" }}>
            <Plus size={17} style={{ color: "var(--primary)" }} />
            {editingId ? `Edit Slot (${editingId})` : "Create New Assessment Slot"}
          </span>
          {formOpen ? <ChevronUp size={18} style={{ color: "var(--heading)" }} /> : <ChevronDown size={18} style={{ color: "var(--text-secondary)" }} />}
        </button>

        {formOpen && (
          <form onSubmit={handleSubmit} style={{ padding: 20, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 14 }}>
            {formError && (
              <div role="alert" style={{ padding: "10px 13px", borderRadius: 8, background: "var(--danger-bg)", border: "1px solid #FECACA", color: "var(--danger)", fontSize: 13 }}>
                {formError}
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 13 }}>
              <FormField label="Class" required>
                <Select value={form.className} onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))}>
                  {ASSESSMENT_CLASSES.map((cls) => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Assessment Type" required>
                <Select value={form.assessmentType} onChange={(e) => setForm((p) => ({ ...p, assessmentType: e.target.value }))}>
                  {ASSESSMENT_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Date" required>
                <Input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} />
              </FormField>

              <FormField label="Maximum Students" required>
                <Input type="number" min={1} max={500} value={form.maxStudents} onChange={(e) => setForm((p) => ({ ...p, maxStudents: e.target.value }))} />
              </FormField>

              <FormField label="Start Time" required>
                <Input type="time" value={form.startTime} onChange={(e) => setForm((p) => ({ ...p, startTime: e.target.value }))} />
              </FormField>

              <FormField label="End Time" required>
                <Input type="time" value={form.endTime} onChange={(e) => setForm((p) => ({ ...p, endTime: e.target.value }))} />
              </FormField>

              <FormField label="Mode" required>
                <div style={{ display: "flex", gap: 8 }}>
                  {["Offline", "Online"].map((modeOption) => {
                    const active = form.mode === modeOption;
                    return (
                      <button
                        key={modeOption}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, mode: modeOption }))}
                        style={{
                          flex: 1,
                          height: 38,
                          borderRadius: 8,
                          border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                          background: active ? "var(--primary-soft)" : "#ffffff",
                          color: active ? "var(--primary)" : "var(--text-primary)",
                          fontWeight: 600,
                          fontSize: 13.5,
                          cursor: "pointer",
                        }}
                      >
                        {modeOption}
                      </button>
                    );
                  })}
                </div>
              </FormField>

              {form.mode === "Offline" ? (
                <FormField label="Venue" required>
                  <Input
                    value={form.venue}
                    onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
                    placeholder="e.g. Room 101, Main Block"
                  />
                </FormField>
              ) : (
                <FormField label="Meeting Link" required>
                  <Input
                    type="url"
                    value={form.meetingLink}
                    onChange={(e) => setForm((p) => ({ ...p, meetingLink: e.target.value }))}
                    placeholder="https://meet.example.com/slot"
                  />
                </FormField>
              )}

              <div style={{ gridColumn: "1 / -1" }}>
                <FormField label="Instructions">
                  <Input
                    value={form.instructions}
                    onChange={(e) => setForm((p) => ({ ...p, instructions: e.target.value }))}
                    placeholder="Optional reporting guidance, stationery or parent instructions"
                  />
                </FormField>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
              <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={resetForm}>
                Reset
              </Button>
              <Button type="submit" variant="primary" icon={editingId ? <Save size={15} /> : <Plus size={15} />}>
                {editingId ? "Update Slot" : "+ Create Slot"}
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* Existing Slots Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Existing Slots</h2>
          <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{slots.length} slot{slots.length === 1 ? "" : "s"}</span>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {["Slot", "Class", "Assessment", "Date & Time", "Assigned", "Actions"].map((label, idx) => (
                  <th
                    key={label}
                    style={{
                      textAlign: idx === 5 ? "right" : idx === 4 ? "center" : "left",
                      padding: "12px 16px",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "var(--heading)",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slots.map((slot) => {
                const assigned = assignedCountBySlot[slot.id] || 0;
                const isCompleted = slot.status === "COMPLETED";
                return (
                  <tr key={slot.id} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td style={{ padding: "13px 16px", fontWeight: 700, color: "var(--primary)", whiteSpace: "nowrap" }}>
                      {slot.id}
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>{slot.className}</td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>
                      <StatusBadge tone={slot.assessmentType === "Interview" ? "indigo" : "blue"}>
                        {slot.assessmentType}
                      </StatusBadge>
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap", color: "var(--text-primary)" }}>
                      {formatDateShort(slot.date)}, {formatTime12h(slot.startTime)}
                    </td>
                    <td style={{ padding: "13px 16px", textAlign: "center", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                      {assigned}/{slot.maxStudents}
                    </td>
                    <td style={{ padding: "13px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        {isCompleted ? (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<ClipboardCheck size={13} />}
                            onClick={() => navigate(`/workspace/assessments/marks-entry?slotId=${encodeURIComponent(slot.id)}`)}
                          >
                            Enter Results
                          </Button>
                        ) : (
                          <>
                            <Button size="sm" variant="ghost" icon={<Edit3 size={13} />} onClick={() => startEdit(slot)}>
                              Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="soft"
                              icon={<UserPlus size={13} />}
                              onClick={() => navigate(`/workspace/assessments/assign-slot?slotId=${encodeURIComponent(slot.id)}`)}
                            >
                              Assign Students
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
