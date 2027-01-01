import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Save,
  Search,
} from "lucide-react";
import {
  Button,
  Checkbox,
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
  FIRST_AID_SUGGESTIONS,
  INCIDENT_DESCRIPTION_SUGGESTIONS,
  formatStudentName,
  getTodayIso,
  hasAllergies,
  healthActions,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";

const STATUS_TONE = {
  Open: "red",
  Monitoring: "amber",
  Resolved: "success",
};

const EMPTY_FORM = {
  studentId: "",
  date: getTodayIso(),
  time: "10:30",
  whatHappened: "",
  firstAid: "",
  action: "",
  parentInformed: false,
  status: "Open",
};

export default function IncidentsFirstAidPage({ autoOpenAdd = false, onAddNewStudent }) {
  const { students, incidents } = useHealthSafetyStore();
  const [mode, setMode] = useState(autoOpenAdd ? "add" : "list"); // list | add | edit | view
  const [activeId, setActiveId] = useState("");
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, date: getTodayIso() }));
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [informedFilter, setInformedFilter] = useState("");

  const studentById = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  );

  const activeRecord = useMemo(
    () => incidents.find((i) => i.id === activeId) || null,
    [incidents, activeId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...incidents]
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
      .filter((inc) => {
        const stu = studentById.get(inc.studentId);
        if (statusFilter && inc.status !== statusFilter) return false;
        if (informedFilter === "YES" && !inc.parentInformed) return false;
        if (informedFilter === "NO" && inc.parentInformed) return false;
        if (q) {
          const hay = `${formatStudentName(stu)} ${inc.whatHappened} ${inc.firstAid} ${inc.action}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [incidents, studentById, search, statusFilter, informedFilter]);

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
      time: item.time,
      whatHappened: item.whatHappened || "",
      firstAid: item.firstAid || "",
      action: item.action || "",
      parentInformed: Boolean(item.parentInformed),
      status: item.status || "Open",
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
    if (!form.date || !form.time) {
      setError("Date and time are required.");
      return;
    }
    if (!form.whatHappened.trim() || !form.firstAid.trim() || !form.action.trim()) {
      setError("Please fill in What Happened, First Aid Given, and Action Taken.");
      return;
    }

    const stuName = formatStudentName(studentById.get(form.studentId));
    if (mode === "edit" && activeId) {
      healthActions.updateIncident(activeId, form);
      setToast(`Incident updated for ${stuName}.`);
    } else {
      healthActions.addIncident(form);
      setToast(`Incident recorded for ${stuName}.`);
    }
    setMode("list");
  }

  const viewedStudent = activeRecord ? studentById.get(activeRecord.studentId) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#FFFBEB", color: "#D97706", border: "1px solid #FDE68A", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <Activity size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Incidents &amp; First Aid
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Log incidents, first aid provided, follow-up actions, and parent notification status.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={openAdd}>
            Add Incident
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
                  placeholder="Search student or incident details..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 150 }}>
                <option value="">All Statuses</option>
                <option value="Open">Open</option>
                <option value="Monitoring">Monitoring</option>
                <option value="Resolved">Resolved</option>
              </Select>
              <Select value={informedFilter} onChange={(e) => setInformedFilter(e.target.value)} style={{ width: 175 }}>
                <option value="">Parent Informed: All</option>
                <option value="YES">Informed: Yes</option>
                <option value="NO">Informed: No</option>
              </Select>
              <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setStatusFilter(""); setInformedFilter(""); }}>
                Reset
              </Button>
            </div>
          </section>

          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 840 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>DATE &amp; TIME</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STUDENT</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>WHAT HAPPENED</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>PARENT INFORMED</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STATUS</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>No data found</td></tr>
                  ) : (
                    filtered.map((item) => {
                      const stu = studentById.get(item.studentId);
                      return (
                        <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{item.date} · {item.time}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <strong style={{ color: "var(--heading)", display: "block" }}>{formatStudentName(stu)}</strong>
                            <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                              {stu ? `${stu.className}${stu.division ? ` · Div ${stu.division}` : ""}` : "—"}
                            </span>
                          </td>
                          <td style={{ padding: "12px 14px", maxWidth: 280 }}>{item.whatHappened}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <StatusBadge tone={item.parentInformed ? "success" : "amber"}>
                              {item.parentInformed ? "Yes" : "No"}
                            </StatusBadge>
                          </td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <StatusBadge tone={STATUS_TONE[item.status] || "neutral"}>{item.status}</StatusBadge>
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

      {/* ADD / EDIT — ONE SIMPLE FORM */}
      {(mode === "add" || mode === "edit") && (
        <section className="ps-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
            {mode === "edit" ? "Edit Incident Record" : "Record New Incident"}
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
              <FormField label="Time" required>
                <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
              </FormField>
              <FormField label="Status">
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="Open">Open</option>
                  <option value="Monitoring">Monitoring</option>
                  <option value="Resolved">Resolved</option>
                </Select>
              </FormField>
            </div>

            <FormField label="What Happened" required>
              <SuggestionInput
                ariaLabel="What Happened"
                value={form.whatHappened}
                onChange={(val) => setForm({ ...form, whatHappened: val })}
                suggestions={INCIDENT_DESCRIPTION_SUGGESTIONS}
                placeholder="Describe what happened or choose an example..."
                helperText="Examples are demo suggestions; enter the details that apply."
              />
            </FormField>

            <FormField label="First Aid Given" required>
              <SuggestionInput
                ariaLabel="First Aid Given"
                value={form.firstAid}
                onChange={(val) => setForm({ ...form, firstAid: val })}
                suggestions={FIRST_AID_SUGGESTIONS}
                placeholder="Describe first aid or choose an example..."
                helperText="Demo examples only; type a custom action when needed."
              />
            </FormField>

            <FormField label="Action Taken" required>
              <Textarea rows={2} value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} placeholder="e.g. Rested in nurse room, returned to class..." />
            </FormField>

            <div style={{ padding: "10px 12px", borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
              <Checkbox
                id="inc-parent-informed"
                checked={Boolean(form.parentInformed)}
                onChange={(e) => setForm({ ...form, parentInformed: e.target.checked })}
                label="Parent Informed"
              />
            </div>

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
                {activeRecord.date} at {activeRecord.time}
                {viewedStudent ? ` · ${viewedStudent.className}${viewedStudent.division ? ` · Div ${viewedStudent.division}` : ""}` : ""}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <StatusBadge tone={STATUS_TONE[activeRecord.status] || "neutral"}>{activeRecord.status}</StatusBadge>
              <Button size="sm" variant="primary" icon={<Edit3 size={13} />} onClick={() => openEdit(activeRecord)}>
                Edit
              </Button>
            </div>
          </div>

          {viewedStudent && hasAllergies(viewedStudent) && (
            <div style={{ background: "#FEF2F2", border: "1.5px solid #EF4444", borderRadius: 10, padding: "10px 14px", color: "#991B1B", display: "flex", alignItems: "center", gap: 8, fontSize: 13.5 }}>
              <AlertTriangle size={17} style={{ color: "#DC2626" }} />
              <span><strong>Allergy Alert:</strong> {viewedStudent.allergies}</span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            <ReadBox label="Date & Time" value={`${activeRecord.date} · ${activeRecord.time}`} />
            <div style={{ padding: "11px 13px", borderRadius: 9, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase" }}>Parent Informed</div>
              <div style={{ marginTop: 4 }}>
                <StatusBadge tone={activeRecord.parentInformed ? "success" : "amber"}>
                  {activeRecord.parentInformed ? "Yes" : "No"}
                </StatusBadge>
              </div>
            </div>
          </div>

          <ReadBox label="What Happened" value={activeRecord.whatHappened} />
          <ReadBox label="First Aid Given" value={activeRecord.firstAid} />
          <ReadBox label="Action Taken" value={activeRecord.action} />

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
