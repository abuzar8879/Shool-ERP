import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Save,
  Search,
  Stethoscope,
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
  CHECKUP_REMARKS_SUGGESTIONS,
  HEALTH_CLASSES,
  calculateBmi,
  formatStudentName,
  getTodayIso,
  hasAllergies,
  healthActions,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";

const EMPTY_FORM = {
  studentId: "",
  date: getTodayIso(),
  heightCm: "",
  weightKg: "",
  vision: "6/6",
  dental: "Good",
  remarks: "",
};

export default function HealthCheckupsPage({ autoOpenAdd = false, onAddNewStudent }) {
  const { students, checkups } = useHealthSafetyStore();
  const [mode, setMode] = useState(autoOpenAdd ? "add" : "list"); // list | add | edit | view
  const [activeId, setActiveId] = useState("");
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, date: getTodayIso() }));
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const availableClasses = useMemo(() => {
    const set = new Set([...HEALTH_CLASSES, ...students.map((s) => s.className).filter(Boolean)]);
    return [...set].sort();
  }, [students]);

  const activeRecord = useMemo(
    () => checkups.find((c) => c.id === activeId) || null,
    [checkups, activeId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...checkups]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((c) => {
        const stu = studentById.get(c.studentId);
        if (classFilter && stu?.className !== classFilter) return false;
        if (dateFilter && c.date !== dateFilter) return false;
        if (q) {
          const hay = `${formatStudentName(stu)} ${stu?.className || ""} ${c.vision} ${c.dental} ${c.remarks}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [checkups, studentById, search, classFilter, dateFilter]);

  const liveBmi = calculateBmi(form.heightCm, form.weightKg);

  function openAdd() {
    setForm({ ...EMPTY_FORM, date: getTodayIso() });
    setActiveId("");
    setError("");
    setMode("add");
  }

  function openEdit(item) {
    setActiveId(item.id);
    setForm({
      studentId: item.studentId,
      date: item.date,
      heightCm: String(item.heightCm ?? ""),
      weightKg: String(item.weightKg ?? ""),
      vision: item.vision || "6/6",
      dental: item.dental || "Good",
      remarks: item.remarks || "",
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
      setError("Please search and select a student.");
      return;
    }
    if (!form.date) {
      setError("Check-up date is required.");
      return;
    }
    const h = Number(form.heightCm);
    const w = Number(form.weightKg);
    if (!h || h <= 40 || h > 250) {
      setError("Enter a valid height in cm (41–250).");
      return;
    }
    if (!w || w <= 5 || w > 200) {
      setError("Enter a valid weight in kg (6–200).");
      return;
    }

    const stuName = formatStudentName(studentById.get(form.studentId));
    if (mode === "edit" && activeId) {
      healthActions.updateCheckup(activeId, form);
      setToast(`Health check-up updated for ${stuName}.`);
    } else {
      healthActions.addCheckup(form);
      setToast(`Health check-up added for ${stuName}.`);
    }
    setMode("list");
  }

  const viewedStudent = activeRecord ? studentById.get(activeRecord.studentId) : null;
  const viewedBmi = activeRecord ? calculateBmi(activeRecord.heightCm, activeRecord.weightKg) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--primary-soft)", color: "var(--primary)", border: "1px solid var(--primary-light)", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <Stethoscope size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Health Check-ups
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Record student height, weight, automatic BMI, vision, dental checks, and remarks.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={openAdd}>
            Add Check-up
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
              <div style={{ position: "relative", flex: "1 1 220px", maxWidth: 320 }}>
                <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student or remarks..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} style={{ width: 150 }}>
                <option value="">All Classes</option>
                {availableClasses.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} style={{ width: 160 }} />
              <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setClassFilter(""); setDateFilter(""); }}>
                Reset
              </Button>
            </div>
          </section>

          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 840 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>DATE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STUDENT</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>HEIGHT / WEIGHT</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>BMI</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>VISION</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>DENTAL</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>No data found</td></tr>
                  ) : (
                    filtered.map((item) => {
                      const stu = studentById.get(item.studentId);
                      const bmi = calculateBmi(item.heightCm, item.weightKg);
                      return (
                        <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{item.date}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <strong style={{ color: "var(--heading)", display: "block" }}>{formatStudentName(stu)}</strong>
                            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                              {stu ? `${stu.className}${stu.division ? ` · Div ${stu.division}` : ""}` : "—"}
                            </span>
                          </td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{item.heightCm} cm / {item.weightKg} kg</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <StatusBadge tone={bmi.tone}>{bmi.bmi} · {bmi.label}</StatusBadge>
                          </td>
                          <td style={{ padding: "12px 14px" }}>{item.vision}</td>
                          <td style={{ padding: "12px 14px" }}>
                            <StatusBadge tone={item.dental === "Good" ? "success" : "amber"}>{item.dental}</StatusBadge>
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
          <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
            {mode === "edit" ? "Edit Health Check-up" : "Add Health Check-up"}
          </h2>

          {error && (
            <div role="alert" style={{ padding: "10px 12px", marginBottom: 14, borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: "grid", gap: 14 }}>
            <StudentPicker
              value={form.studentId}
              onChange={(studentId) => setForm({ ...form, studentId })}
              onAddNewStudent={(name) => onAddNewStudent?.(name)}
            />

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <FormField label="Date" required>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </FormField>
              <FormField label="Height (cm)" required>
                <Input type="number" step="0.1" placeholder="e.g. 140" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} />
              </FormField>
              <FormField label="Weight (kg)" required>
                <Input type="number" step="0.1" placeholder="e.g. 34" value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} />
              </FormField>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>BMI (Automatic)</span>
                <div style={{ height: 40, padding: "0 12px", borderRadius: 9, border: "1px solid var(--border)", background: "var(--surface-secondary)", display: "flex", alignItems: "center" }}>
                  {liveBmi.bmi ? (
                    <StatusBadge tone={liveBmi.tone}>{liveBmi.bmi} · {liveBmi.label}</StatusBadge>
                  ) : (
                    <span style={{ fontSize: 13, color: "var(--text-muted)" }}>Enter height &amp; weight</span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              <FormField label="Vision">
                <Select value={form.vision} onChange={(e) => setForm({ ...form, vision: e.target.value })}>
                  <option value="6/6">6/6 (Normal)</option>
                  <option value="6/9">6/9</option>
                  <option value="6/9 (with glasses)">6/9 (with glasses)</option>
                  <option value="Needs Check">Needs Check</option>
                </Select>
              </FormField>
              <FormField label="Dental">
                <Select value={form.dental} onChange={(e) => setForm({ ...form, dental: e.target.value })}>
                  <option value="Good">Good</option>
                  <option value="Minor Cavity">Minor Cavity</option>
                  <option value="Needs Care">Needs Care</option>
                </Select>
              </FormField>
            </div>

            <FormField label="Remarks">
              <SuggestionInput
                ariaLabel="Remarks"
                value={form.remarks}
                onChange={(val) => setForm({ ...form, remarks: val })}
                suggestions={CHECKUP_REMARKS_SUGGESTIONS}
                placeholder="Type a remark or choose a demo example..."
                helperText="Demo examples only; enter observations relevant to this check-up."
              />
            </FormField>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <Button variant="secondary" onClick={backToList}>Cancel</Button>
              <Button type="submit" variant="primary" icon={<Save size={15} />}>Save</Button>
            </div>
          </form>
        </section>
      )}

      {/* VIEW (READ-ONLY) */}
      {mode === "view" && activeRecord && (
        <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--heading)" }}>
                {formatStudentName(viewedStudent)}
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                Check-up Date: <strong>{activeRecord.date}</strong>
                {viewedStudent ? ` · ${viewedStudent.className}${viewedStudent.division ? ` · Div ${viewedStudent.division}` : ""}` : ""}
              </p>
            </div>
            <Button size="sm" variant="primary" icon={<Edit3 size={13} />} onClick={() => openEdit(activeRecord)}>
              Edit
            </Button>
          </div>

          {viewedStudent && hasAllergies(viewedStudent) && (
            <div style={{ background: "#FEF2F2", border: "1.5px solid #EF4444", borderRadius: 10, padding: "10px 14px", color: "#991B1B", display: "flex", alignItems: "center", gap: 8, fontSize: 13.5 }}>
              <AlertTriangle size={17} style={{ color: "#DC2626" }} />
              <span><strong>Allergy Alert:</strong> {viewedStudent.allergies}</span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
            <ReadBox label="Height" value={`${activeRecord.heightCm} cm`} />
            <ReadBox label="Weight" value={`${activeRecord.weightKg} kg`} />
            <div style={{ padding: "11px 13px", borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>BMI</div>
              <div style={{ marginTop: 4 }}>
                <StatusBadge tone={viewedBmi?.tone || "neutral"}>{viewedBmi?.bmi} · {viewedBmi?.label}</StatusBadge>
              </div>
            </div>
            <ReadBox label="Vision" value={activeRecord.vision} />
            <ReadBox label="Dental" value={activeRecord.dental} />
          </div>

          <ReadBox label="Remarks" value={activeRecord.remarks || "—"} />

          <div style={{ display: "flex", justifyContent: "flex-end", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <Button variant="secondary" onClick={backToList}>Back to List</Button>
          </div>
        </section>
      )}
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
