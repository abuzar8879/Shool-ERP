import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Clock,
  Edit3,
  Eye,
  Pill,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
  ToastNotification,
} from "../../components/ui/index.js";
import StudentPicker from "../../components/health/StudentPicker.jsx";
import SuggestionInput from "../../components/health/SuggestionInput.jsx";
import {
  DOSE_SUGGESTIONS,
  HEALTH_STAFF_SUGGESTIONS,
  MEDICATION_STATUSES,
  MEDICATION_STATUS_STYLES,
  MEDICINE_SUGGESTIONS,
  PARENT_PERMISSION_OPTIONS,
  WHEN_TO_GIVE_SUGGESTIONS,
  formatStudentName,
  getTodayIso,
  hasAllergies,
  healthActions,
  normalizeMedStatus,
  normalizePermission,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";

const EMPTY_FORM = {
  studentId: "",
  medicine: "",
  dose: "",
  time: "",
  givenBy: "",
  parentPermission: "Not Yet Confirmed",
  status: "Not Given Yet",
  actualDate: "",
  actualTime: "",
  notes: "",
};

function PermissionBadge({ permission }) {
  const tone = permission === "Yes" ? "success" : permission === "No" ? "red" : "amber";
  return <StatusBadge tone={tone}>{permission}</StatusBadge>;
}

export default function MedicationRecordsPage({ autoOpenAdd = false, onAddNewStudent }) {
  const { students, medications } = useHealthSafetyStore();
  const [mode, setMode] = useState(autoOpenAdd ? "add" : "list"); // list | add | edit | view
  const [activeId, setActiveId] = useState("");
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [permissionFilter, setPermissionFilter] = useState("");

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const activeRecord = useMemo(
    () => medications.find((m) => m.id === activeId) || null,
    [medications, activeId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medications.filter((m) => {
      const stu = studentById.get(m.studentId);
      const mStatus = normalizeMedStatus(m.status);
      const perm = normalizePermission(m);
      if (statusFilter && mStatus !== statusFilter) return false;
      if (permissionFilter && perm !== permissionFilter) return false;
      if (q) {
        const hay = `${formatStudentName(stu)} ${m.medicine} ${m.dose} ${m.time} ${m.givenBy}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [medications, studentById, search, statusFilter, permissionFilter]);

  function openAdd() {
    setForm({ ...EMPTY_FORM });
    setActiveId("");
    setError("");
    setMode("add");
  }

  function openEdit(item) {
    setActiveId(item.id);
    setForm({
      studentId: item.studentId,
      medicine: item.medicine || "",
      dose: item.dose || "",
      time: item.time || "",
      givenBy: item.givenBy || "",
      parentPermission: normalizePermission(item),
      status: normalizeMedStatus(item.status),
      actualDate: item.actualDate || "",
      actualTime: item.actualTime || "",
      notes: item.notes || "",
    });
    setError("");
    setMode("edit");
  }

  function openView(item) {
    setActiveId(item.id);
    setError("");
    setMode("view");
  }

  function backToList() {
    setError("");
    setMode("list");
  }

  function handleSave(e) {
    e.preventDefault();
    setError("");
    if (!form.studentId) {
      setError("Please select a Student Name.");
      return;
    }
    if (!form.medicine.trim()) {
      setError("Please enter or select a Medicine Name.");
      return;
    }
    if (!form.dose.trim()) {
      setError("Please enter or select a Dose / Amount.");
      return;
    }
    if (!form.time.trim()) {
      setError("Please enter or select When to Give.");
      return;
    }
    if (!PARENT_PERMISSION_OPTIONS.includes(form.parentPermission)) {
      setError("Please select whether the parent has given permission.");
      return;
    }
    if (form.status === "Given" && form.parentPermission !== "Yes") {
      setError('Cannot mark medicine as Given unless "Has Parent Given Permission?" is Yes.');
      return;
    }
    if (form.status === "Given" && (!form.actualDate || !form.actualTime)) {
      setError("Please enter Actual Date and Actual Time when marking medicine as Given.");
      return;
    }

    const payload = {
      ...form,
      parentConsent: form.parentPermission === "Yes",
    };

    const res =
      mode === "edit" && activeId
        ? healthActions.updateMedication(activeId, payload)
        : healthActions.addMedication(payload);

    if (!res.ok) {
      setError(res.error || "Could not save medication record.");
      return;
    }

    const stuName = formatStudentName(studentById.get(form.studentId));
    setToastTone("success");
    setToast(
      mode === "edit"
        ? `Medicine record updated for ${stuName}.`
        : `Medicine record saved for ${stuName}.`
    );
    setMode("list");
  }

  const viewedStudent = activeRecord ? studentById.get(activeRecord.studentId) : null;
  const permissionYes = form.parentPermission === "Yes";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--primary-soft)", color: "var(--primary)", border: "1px solid var(--primary-light)", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <Pill size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Medication Records
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Record scheduled medicines, parent permission, and actual giving details.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={openAdd}>
            Add Medicine
          </Button>
        ) : (
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={backToList}>
            Back to List
          </Button>
        )}
      </div>

      {/* LIST MODE */}
      {mode === "list" && (
        <>
          <section className="ps-card" style={{ padding: 14 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 300 }}>
                <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student, medicine, staff..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 170 }}>
                <option value="">All Statuses</option>
                {MEDICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Select value={permissionFilter} onChange={(e) => setPermissionFilter(e.target.value)} style={{ width: 185 }}>
                <option value="">All Permissions</option>
                {PARENT_PERMISSION_OPTIONS.map((p) => <option key={p} value={p}>Permission: {p}</option>)}
              </Select>
              <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setStatusFilter(""); setPermissionFilter(""); }}>
                Reset
              </Button>
            </div>
          </section>

          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", borderRadius: 10, background: "#EFF6FF", border: "1px solid #BFDBFE", color: "#1E3A8A", fontSize: 13.5 }}>
            <ShieldAlert size={18} style={{ flexShrink: 0 }} />
            <span>
              <strong>Safety Rule:</strong> Medicine cannot be marked as <strong>Given</strong> unless <strong>Has Parent Given Permission?</strong> is set to <strong>Yes</strong>. Demo suggestions are examples only, not medical advice.
            </span>
          </div>

          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 920 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STUDENT NAME</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>MEDICINE &amp; DOSE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>WHEN TO GIVE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>HAS PARENT GIVEN PERMISSION?</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>MEDICINE GIVEN BY</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STATUS</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>No data found</td></tr>
                  ) : (
                    filtered.map((item) => {
                      const stu = studentById.get(item.studentId);
                      const mStatus = normalizeMedStatus(item.status);
                      const perm = normalizePermission(item);
                      const badgeStyle = MEDICATION_STATUS_STYLES[mStatus] || MEDICATION_STATUS_STYLES["Not Given Yet"];
                      return (
                        <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <strong style={{ color: "var(--heading)", display: "block" }}>{formatStudentName(stu)}</strong>
                            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                              {stu ? `${stu.className}${stu.division ? ` · Div ${stu.division}` : ""}` : "—"}
                            </span>
                            {stu && hasAllergies(stu) && (
                              <div style={{ marginTop: 2, fontSize: 11.5, color: "#DC2626", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                                <AlertTriangle size={12} /> {stu.allergies}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: "12px 14px" }}>
                            <strong style={{ color: "var(--heading)", display: "block" }}>{item.medicine}</strong>
                            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{item.dose}</span>
                          </td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{item.time}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <PermissionBadge permission={perm} />
                          </td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            {item.givenBy || "—"}
                            {mStatus === "Given" && item.actualDate && (
                              <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                                {item.actualDate}{item.actualTime ? ` · ${item.actualTime}` : ""}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <StatusBadge tone={badgeStyle.tone}>{mStatus}</StatusBadge>
                          </td>
                          <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 6 }}>
                              <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => openView(item)}>
                                View
                              </Button>
                              <Button size="sm" variant="secondary" icon={<Edit3 size={13} />} onClick={() => openEdit(item)}>
                                Edit
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* ADD / EDIT FORM */}
      {(mode === "add" || mode === "edit") && (
        <section className="ps-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
            {mode === "edit" ? "Edit Medication Record" : "Add Medication Record"}
          </h2>
          <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--text-secondary)" }}>
            Predefined suggestions are demo examples only — not medical recommendations or dose calculations.
          </p>

          {error && (
            <div role="alert" style={{ padding: "10px 12px", marginBottom: 14, borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: "grid", gap: 15 }}>
            {/* 1. Student Name* */}
            <StudentPicker
              label="Student Name"
              value={form.studentId}
              onChange={(studentId) => setForm({ ...form, studentId })}
              onAddNewStudent={(name) => onAddNewStudent?.(name)}
            />

            {/* 2–4. Medicine Name*, Dose / Amount*, When to Give* */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              <FormField label="Medicine Name" required>
                <SuggestionInput
                  ariaLabel="Medicine Name"
                  value={form.medicine}
                  onChange={(val) => setForm({ ...form, medicine: val })}
                  suggestions={MEDICINE_SUGGESTIONS}
                  icon={<Pill size={15} />}
                  placeholder="Type or choose medicine name"
                  helperText="Demo examples only — type any custom medicine name."
                />
              </FormField>

              <FormField label="Dose / Amount" required>
                <SuggestionInput
                  ariaLabel="Dose / Amount"
                  value={form.dose}
                  onChange={(val) => setForm({ ...form, dose: val })}
                  suggestions={DOSE_SUGGESTIONS}
                  placeholder="e.g. As prescribed by doctor"
                  helperText="Enter exact amount written on the prescription."
                />
              </FormField>

              <FormField label="When to Give" required>
                <SuggestionInput
                  ariaLabel="When to Give"
                  value={form.time}
                  onChange={(val) => setForm({ ...form, time: val })}
                  suggestions={WHEN_TO_GIVE_SUGGESTIONS}
                  icon={<Clock size={15} />}
                  placeholder="e.g. Morning or 12:30 PM"
                  helperText="Choose a time slot or type a custom time."
                />
              </FormField>
            </div>

            {/* 5. Medicine Given By */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
              <FormField label="Medicine Given By">
                <SuggestionInput
                  ariaLabel="Medicine Given By"
                  value={form.givenBy}
                  onChange={(val) => setForm({ ...form, givenBy: val })}
                  suggestions={HEALTH_STAFF_SUGGESTIONS}
                  icon={<UserRound size={15} />}
                  placeholder="Search staff name..."
                  suggestionLabel="Demo staff"
                />
              </FormField>
            </div>

            {/* 6. Has Parent Given Permission?* */}
            <div style={{ display: "flex", flexDirection: "column", gap: 7, padding: "13px 14px", borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
              <label style={{ fontSize: 13.5, fontWeight: 700, color: "var(--heading)" }}>
                Has Parent Given Permission? <span style={{ color: "#DC2626" }}>*</span>
              </label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {PARENT_PERMISSION_OPTIONS.map((opt) => {
                  const active = form.parentPermission === opt;
                  const activeColor = opt === "Yes" ? "#16A34A" : opt === "No" ? "#DC2626" : "#D97706";
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        if (opt !== "Yes" && form.status === "Given") {
                          setError('This medicine is already marked Given. Keep permission as Yes or edit the medicine status first.');
                          return;
                        }
                        setForm({
                          ...form,
                          parentPermission: opt,
                        });
                        setError("");
                      }}
                      style={{
                        padding: "8px 16px",
                        borderRadius: 9,
                        border: active ? `1.5px solid ${activeColor}` : "1px solid var(--border-strong)",
                        background: active ? `${activeColor}15` : "#ffffff",
                        color: active ? activeColor : "var(--heading)",
                        fontWeight: active ? 700 : 500,
                        fontSize: 13.5,
                        cursor: "pointer",
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                Select Yes only after the parent or authorised guardian has provided permission.
              </span>
            </div>

            {/* 7. Medicine Status* */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, alignItems: "start" }}>
              <FormField label="Medicine Status" required>
                <Select
                  ariaLabel="Medicine Status"
                  value={form.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value;
                    if (nextStatus === "Given" && !permissionYes) {
                      setError('Cannot mark medicine as Given unless "Has Parent Given Permission?" is Yes.');
                      return;
                    }
                    setError("");
                    setForm({
                      ...form,
                      status: nextStatus,
                      actualDate: nextStatus === "Given" ? form.actualDate || getTodayIso() : "",
                      actualTime: nextStatus === "Given" ? form.actualTime || new Date().toTimeString().slice(0, 5) : "",
                    });
                  }}
                >
                  {MEDICATION_STATUSES.map((s) => (
                    <option key={s} value={s} disabled={s === "Given" && !permissionYes}>
                      {s}{s === "Given" && !permissionYes ? " (Permission required)" : ""}
                    </option>
                  ))}
                </Select>
              </FormField>

              {!permissionYes && (
                <div style={{ padding: "10px 12px", borderRadius: 9, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 12.5, marginTop: 22 }}>
                  <strong>Blocked:</strong> Status cannot be set to <strong>Given</strong> until parent permission is <strong>Yes</strong>.
                </div>
              )}
            </div>

            {/* Conditional Actual Date / Time / Given By when Status = Given */}
            {form.status === "Given" && permissionYes && (
              <div style={{ padding: 14, borderRadius: 10, background: "#F0FDF4", border: "1px solid #BBF7D0", display: "grid", gap: 12 }}>
                <strong style={{ fontSize: 13.5, color: "#166534", display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <CalendarDays size={15} /> Actual Details (Medicine Given)
                </strong>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                  <FormField label="Actual Date" required>
                    <Input
                      type="date"
                      value={form.actualDate}
                      onChange={(e) => setForm({ ...form, actualDate: e.target.value })}
                    />
                  </FormField>
                  <FormField label="Actual Time" required>
                    <Input
                      type="time"
                      value={form.actualTime}
                      onChange={(e) => setForm({ ...form, actualTime: e.target.value })}
                    />
                  </FormField>
                  <FormField label="Medicine Given By">
                    <SuggestionInput
                      value={form.givenBy}
                      onChange={(val) => setForm({ ...form, givenBy: val })}
                      suggestions={HEALTH_STAFF_SUGGESTIONS}
                      placeholder="Select or type staff name"
                      suggestionLabel="Demo staff"
                    />
                  </FormField>
                </div>
              </div>
            )}

            <FormField label="Notes (Optional)">
              <Textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Any extra prescription notes or precautions..."
              />
            </FormField>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <Button variant="secondary" onClick={backToList}>Cancel</Button>
              <Button type="submit" variant="primary" icon={<Save size={15} />}>Save Record</Button>
            </div>
          </form>
        </section>
      )}

      {/* VIEW (READ-ONLY) */}
      {mode === "view" && activeRecord && (() => {
        const mStatus = normalizeMedStatus(activeRecord.status);
        const perm = normalizePermission(activeRecord);
        const badgeStyle = MEDICATION_STATUS_STYLES[mStatus] || MEDICATION_STATUS_STYLES["Not Given Yet"];
        return (
          <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--heading)" }}>
                  {activeRecord.medicine}
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                  Student: <strong>{formatStudentName(viewedStudent)}</strong>
                  {viewedStudent ? ` · ${viewedStudent.className}${viewedStudent.division ? ` · Div ${viewedStudent.division}` : ""}` : ""}
                </p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <StatusBadge tone={badgeStyle.tone}>{mStatus}</StatusBadge>
                <Button size="sm" variant="primary" icon={<Edit3 size={13} />} onClick={() => openEdit(activeRecord)}>
                  Edit
                </Button>
              </div>
            </div>

            {viewedStudent && hasAllergies(viewedStudent) && (
              <div style={{ background: "#FFF7ED", border: "1.5px solid #EA580C", borderRadius: 10, padding: "10px 14px", color: "#9A3412", display: "flex", alignItems: "center", gap: 8, fontSize: 13.5 }}>
                <AlertTriangle size={17} style={{ color: "#EA580C" }} />
                <span><strong>Allergy Warning:</strong> {viewedStudent.allergies}</span>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
              <ReadBox label="Medicine Name" value={activeRecord.medicine} />
              <ReadBox label="Dose / Amount" value={activeRecord.dose} />
              <ReadBox label="When to Give" value={activeRecord.time} />
              <ReadBox label="Medicine Given By" value={activeRecord.givenBy || "—"} />
              <div style={{ padding: "11px 13px", borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>Has Parent Given Permission?</div>
                <div style={{ marginTop: 4 }}><PermissionBadge permission={perm} /></div>
              </div>
              {mStatus === "Given" && (
                <>
                  <ReadBox label="Actual Date" value={activeRecord.actualDate || "—"} />
                  <ReadBox label="Actual Time" value={activeRecord.actualTime || "—"} />
                </>
              )}
            </div>

            <ReadBox label="Notes" value={activeRecord.notes || "—"} />

            <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <Button variant="secondary" onClick={backToList}>Back to List</Button>
            </div>
          </section>
        );
      })()}
    </div>
  );
}

function ReadBox({ label, value }) {
  return (
    <div style={{ padding: "11px 13px", borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
      <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.03em" }}>
        {label}
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--heading)", marginTop: 3 }}>
        {value}
      </div>
    </div>
  );
}
