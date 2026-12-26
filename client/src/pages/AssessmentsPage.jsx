import React, { useMemo, useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Save,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  Textarea,
  ToastNotification,
} from "../components/ui/index.js";

const INITIAL_RECORDS = [
  {
    id: "asm-1",
    applicationNo: "APP-2026-001",
    applicantName: "Aarav Sharma",
    initials: "AS",
    avatarBg: "#DBEAFE",
    avatarColor: "#1D4ED8",
    className: "Class 1",
    testSchedule: "28 Dec 2026 · 09:30 AM",
    interviewSchedule: "29 Dec 2026 · 10:00 AM",
    testScore: "85",
    interviewScore: "40",
    remarks: "Good communication",
  },
  {
    id: "asm-2",
    applicationNo: "APP-2026-002",
    applicantName: "Ananya Patel",
    initials: "AP",
    avatarBg: "#DCFCE7",
    avatarColor: "#15803D",
    className: "KG-1",
    testSchedule: "28 Dec 2026 · 09:30 AM",
    interviewSchedule: "29 Dec 2026 · 10:30 AM",
    testScore: "90",
    interviewScore: "45",
    remarks: "Excellent",
  },
  {
    id: "asm-3",
    applicationNo: "APP-2026-003",
    applicantName: "Rohan Verma",
    initials: "RV",
    avatarBg: "#FEF3C7",
    avatarColor: "#B45309",
    className: "Class 2",
    testSchedule: "28 Dec 2026 · 11:00 AM",
    interviewSchedule: "29 Dec 2026 · 11:00 AM",
    testScore: "75",
    interviewScore: "35",
    remarks: "Satisfactory",
  },
  {
    id: "asm-4",
    applicationNo: "APP-2026-004",
    applicantName: "Diya Nair",
    initials: "DN",
    avatarBg: "#F3E8FF",
    avatarColor: "#7E22CE",
    className: "Nursery",
    testSchedule: "28 Dec 2026 · 11:00 AM",
    interviewSchedule: "30 Dec 2026 · 09:30 AM",
    testScore: "88",
    interviewScore: "42",
    remarks: "Confident",
  },
  {
    id: "asm-5",
    applicationNo: "APP-2026-005",
    applicantName: "Kabir Khan",
    initials: "KK",
    avatarBg: "#E0E7FF",
    avatarColor: "#4338CA",
    className: "Class 3",
    testSchedule: "28 Dec 2026 · 09:30 AM",
    interviewSchedule: "30 Dec 2026 · 10:30 AM",
    testScore: "65",
    interviewScore: "",
    remarks: "",
  },
];

const INITIAL_TEST_SCHEDULES = [
  "28 Dec 2026 · 09:30 AM",
  "28 Dec 2026 · 11:00 AM",
];

const INITIAL_INTERVIEW_SCHEDULES = [
  "29 Dec 2026 · 10:00 AM",
  "29 Dec 2026 · 10:30 AM",
  "29 Dec 2026 · 11:00 AM",
  "30 Dec 2026 · 09:30 AM",
  "30 Dec 2026 · 10:30 AM",
];

const CLASS_OPTIONS = ["Nursery", "KG-1", "Class 1", "Class 2", "Class 3"];

const EMPTY_SLOT_FORM = {
  className: "Class 1",
  assessmentType: "Admission Test",
  date: "2026-12-30",
  startTime: "10:00",
  endTime: "11:00",
  mode: "Offline",
  venueOrLink: "",
  instructions: "",
};

function hasScore(val) {
  return val !== "" && val !== null && val !== undefined && !Number.isNaN(Number(val));
}

function getRecordStatus(record) {
  return hasScore(record.testScore) && hasScore(record.interviewScore)
    ? "Completed"
    : "Pending";
}

function formatSlotLabel(dateStr, timeStr) {
  if (!dateStr) return "New Slot";
  const [y, m, d] = dateStr.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const datePart = `${d} ${months[(m || 1) - 1]} ${y}`;
  if (!timeStr) return datePart;
  const [hh, mm] = timeStr.split(":").map(Number);
  const period = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 || 12;
  return `${datePart} · ${String(h12).padStart(2, "0")}:${String(mm || 0).padStart(2, "0")} ${period}`;
}

export default function AssessmentsPage() {
  const [savedRecords, setSavedRecords] = useState(INITIAL_RECORDS);
  const [records, setRecords] = useState(INITIAL_RECORDS);
  const [testSchedules, setTestSchedules] = useState(INITIAL_TEST_SCHEDULES);
  const [interviewSchedules, setInterviewSchedules] = useState(INITIAL_INTERVIEW_SCHEDULES);

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [testScheduleFilter, setTestScheduleFilter] = useState("");
  const [interviewScheduleFilter, setInterviewScheduleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [slotModalOpen, setSlotModalOpen] = useState(false);
  const [slotForm, setSlotForm] = useState(EMPTY_SLOT_FORM);
  const [slotError, setSlotError] = useState("");

  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const summary = useMemo(() => {
    const total = records.length;
    const testsCompleted = records.filter((r) => hasScore(r.testScore)).length;
    const interviewsCompleted = records.filter((r) => hasScore(r.interviewScore)).length;
    return { total, testsCompleted, interviewsCompleted };
  }, [records]);

  const isDirty = useMemo(
    () => JSON.stringify(records) !== JSON.stringify(savedRecords),
    [records, savedRecords]
  );

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (q && !r.applicantName.toLowerCase().includes(q) && !r.applicationNo.toLowerCase().includes(q)) {
        return false;
      }
      if (classFilter && r.className !== classFilter) return false;
      if (testScheduleFilter && r.testSchedule !== testScheduleFilter) return false;
      if (interviewScheduleFilter && r.interviewSchedule !== interviewScheduleFilter) return false;
      if (statusFilter && getRecordStatus(r) !== statusFilter) return false;
      return true;
    });
  }, [records, search, classFilter, testScheduleFilter, interviewScheduleFilter, statusFilter]);

  function updateScore(id, field, rawValue, max) {
    if (rawValue === "") {
      setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: "" } : r)));
      return;
    }
    const digitsOnly = rawValue.replace(/[^\d]/g, "");
    if (digitsOnly === "") {
      setRecords((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: "" } : r)));
      return;
    }
    const numeric = Math.min(max, Math.max(0, Number(digitsOnly)));
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: String(numeric) } : r))
    );
  }

  function updateRemarks(id, value) {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, remarks: value } : r))
    );
  }

  function handleCancelChanges() {
    setRecords(savedRecords);
    showToast("Unsaved changes discarded.", "info");
  }

  function handleSaveAll() {
    setSavedRecords(records);
    showToast("All test and interview results saved.");
  }

  function openSlotModal() {
    setSlotForm(EMPTY_SLOT_FORM);
    setSlotError("");
    setSlotModalOpen(true);
  }

  function handleSaveSlot(e) {
    e.preventDefault();
    if (!slotForm.date || !slotForm.startTime || !slotForm.endTime) {
      setSlotError("Please select date, start time, and end time.");
      return;
    }
    if (slotForm.endTime <= slotForm.startTime) {
      setSlotError("End time must be after start time.");
      return;
    }
    if (!slotForm.venueOrLink.trim()) {
      setSlotError(
        slotForm.mode === "Online"
          ? "Please enter a meeting link."
          : "Please enter a venue."
      );
      return;
    }

    const label = formatSlotLabel(slotForm.date, slotForm.startTime);
    if (slotForm.assessmentType === "Admission Test") {
      setTestSchedules((prev) => (prev.includes(label) ? prev : [...prev, label]));
    } else {
      setInterviewSchedules((prev) => (prev.includes(label) ? prev : [...prev, label]));
    }

    setSlotModalOpen(false);
    showToast(
      `${slotForm.assessmentType} slot scheduled for ${slotForm.className} (${label}).`
    );
  }

  const summaryCards = [
    { label: "Applicants", value: summary.total, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users },
    { label: "Test Completed", value: summary.testsCompleted, bg: "var(--indigo-bg)", color: "var(--indigo)", Icon: ClipboardCheck },
    { label: "Interviews Completed", value: summary.interviewsCompleted, bg: "var(--success-bg)", color: "var(--success)", Icon: CheckCircle2 },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Admission Test &amp; Interview
        </h1>
        <Button variant="primary" size="md" icon={<CalendarPlus size={16} />} onClick={openSlotModal}>
          Schedule Slot
        </Button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        {summaryCards.map(({ label, value, bg, color, Icon }) => (
          <div key={label} className="ps-kpi-card" style={{ cursor: "default", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 30, fontWeight: 700, marginTop: 4, color: "var(--heading)", lineHeight: 1.15 }}>
                {value}
              </div>
            </div>
            <div className="ps-kpi-icon" style={{ background: bg, color }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or application number..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select aria-label="Filter by class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {CLASS_OPTIONS.map((cls) => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </Select>

          <Select aria-label="Filter by test schedule" value={testScheduleFilter} onChange={(e) => setTestScheduleFilter(e.target.value)}>
            <option value="">All Test Schedules</option>
            {testSchedules.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </Select>

          <Select aria-label="Filter by interview schedule" value={interviewScheduleFilter} onChange={(e) => setInterviewScheduleFilter(e.target.value)}>
            <option value="">All Interview Schedules</option>
            {interviewSchedules.map((slot) => (
              <option key={slot} value={slot}>{slot}</option>
            ))}
          </Select>

          <Select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
          </Select>
        </div>
      </section>

      {/* Marks Entry Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
                  Applicant
                </th>
                <th style={{ textAlign: "right", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 145 }}>
                  Test / 100
                </th>
                <th style={{ textAlign: "right", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 155 }}>
                  Interview / 50
                </th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", minWidth: 220 }}>
                  Remarks
                </th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.03em", width: 130 }}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No applicants match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((row) => {
                  const status = getRecordStatus(row);
                  const isCompleted = status === "Completed";
                  return (
                    <tr key={row.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                          <span
                            aria-hidden="true"
                            style={{
                              width: 36, height: 36, borderRadius: "999px",
                              background: row.avatarBg, color: row.avatarColor,
                              display: "grid", placeItems: "center",
                              fontSize: 13, fontWeight: 700, flexShrink: 0,
                            }}
                          >
                            {row.initials}
                          </span>
                          <div>
                            <div style={{ fontWeight: 600, color: "var(--heading)" }}>{row.applicantName}</div>
                            <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                              {row.applicationNo} · {row.className}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          aria-label={`${row.applicantName} test score`}
                          value={row.testScore}
                          placeholder="—"
                          onChange={(e) => updateScore(row.id, "testScore", e.target.value, 100)}
                          style={{ width: 88, marginLeft: "auto", textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 600 }}
                        />
                      </td>

                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <Input
                          type="number"
                          min={0}
                          max={50}
                          aria-label={`${row.applicantName} interview score`}
                          value={row.interviewScore}
                          placeholder="—"
                          onChange={(e) => updateScore(row.id, "interviewScore", e.target.value, 50)}
                          style={{ width: 88, marginLeft: "auto", textAlign: "right", fontVariantNumeric: "tabular-nums", fontWeight: 600 }}
                        />
                      </td>

                      <td style={{ padding: "12px 16px" }}>
                        <Input
                          aria-label={`${row.applicantName} remarks`}
                          value={row.remarks}
                          placeholder="—"
                          onChange={(e) => updateRemarks(row.id, e.target.value)}
                        />
                      </td>

                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={isCompleted ? "success" : "amber"}>{status}</StatusBadge>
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
            {summary.interviewsCompleted} of {summary.total} interviews recorded
            {isDirty && <span style={{ fontSize: 12, fontWeight: 500, color: "var(--warning)" }}>· Unsaved changes</span>}
          </span>
        }
      >
        <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={handleCancelChanges}>
          Cancel Changes
        </Button>
        <Button variant="primary" icon={<Save size={15} />} onClick={handleSaveAll}>
          Save All Results
        </Button>
      </StickyActionBar>

      {/* Schedule Slot Modal */}
      {slotModalOpen && (
        <div
          className="ps-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-slot-title"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setSlotModalOpen(false); }}
        >
          <div className="ps-modal" style={{ maxWidth: 540, width: "92vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid var(--border)" }}>
              <h2 id="schedule-slot-title" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
                Schedule Slot
              </h2>
              <Button size="sm" variant="ghost" aria-label="Close modal" icon={<X size={16} />} onClick={() => setSlotModalOpen(false)} />
            </div>

            <form onSubmit={handleSaveSlot} style={{ display: "flex", flexDirection: "column", gap: 13 }}>
              {slotError && (
                <div role="alert" style={{ padding: "9px 12px", borderRadius: 8, background: "var(--danger-bg)", border: "1px solid #FECACA", color: "var(--danger)", fontSize: 13 }}>
                  {slotError}
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <FormField label="Class" required>
                  <Select value={slotForm.className} onChange={(e) => setSlotForm((p) => ({ ...p, className: e.target.value }))}>
                    {CLASS_OPTIONS.map((cls) => (
                      <option key={cls} value={cls}>{cls}</option>
                    ))}
                  </Select>
                </FormField>

                <FormField label="Assessment Type" required>
                  <Select value={slotForm.assessmentType} onChange={(e) => setSlotForm((p) => ({ ...p, assessmentType: e.target.value }))}>
                    <option value="Admission Test">Admission Test</option>
                    <option value="Interview">Interview</option>
                  </Select>
                </FormField>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 12 }}>
                <FormField label="Date" required>
                  <Input type="date" value={slotForm.date} onChange={(e) => setSlotForm((p) => ({ ...p, date: e.target.value }))} />
                </FormField>
                <FormField label="Start Time" required>
                  <Input type="time" value={slotForm.startTime} onChange={(e) => setSlotForm((p) => ({ ...p, startTime: e.target.value }))} />
                </FormField>
                <FormField label="End Time" required>
                  <Input type="time" value={slotForm.endTime} onChange={(e) => setSlotForm((p) => ({ ...p, endTime: e.target.value }))} />
                </FormField>
              </div>

              <FormField label="Mode" required>
                <div style={{ display: "flex", gap: 10 }}>
                  {["Offline", "Online"].map((modeOption) => {
                    const active = slotForm.mode === modeOption;
                    return (
                      <button
                        key={modeOption}
                        type="button"
                        onClick={() => setSlotForm((p) => ({ ...p, mode: modeOption }))}
                        style={{
                          flex: 1, padding: "9px 12px", borderRadius: 8,
                          border: `1px solid ${active ? "var(--primary)" : "var(--border)"}`,
                          background: active ? "var(--primary-soft)" : "#ffffff",
                          color: active ? "var(--primary)" : "var(--text-primary)",
                          fontWeight: 600, fontSize: 13.5, cursor: "pointer",
                        }}
                      >
                        {modeOption}
                      </button>
                    );
                  })}
                </div>
              </FormField>

              <FormField label={slotForm.mode === "Online" ? "Meeting Link" : "Venue"} required>
                <Input
                  value={slotForm.venueOrLink}
                  onChange={(e) => setSlotForm((p) => ({ ...p, venueOrLink: e.target.value }))}
                  placeholder={slotForm.mode === "Online" ? "https://meet.example.com/admission-slot" : "e.g. Room 204, Main Academic Block"}
                />
              </FormField>

              <FormField label="Instructions">
                <Textarea
                  rows={3}
                  value={slotForm.instructions}
                  onChange={(e) => setSlotForm((p) => ({ ...p, instructions: e.target.value }))}
                  placeholder="Optional reporting time, required stationery, or parent guidance"
                />
              </FormField>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6, paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                <Button variant="secondary" onClick={() => setSlotModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" icon={<Save size={15} />}>Save Schedule</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
