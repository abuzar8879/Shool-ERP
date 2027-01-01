import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Edit3,
  Eye,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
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
import {
  SAFETY_SEVERITIES,
  SAFETY_STATUSES,
  SAFETY_TYPES,
  getTodayIso,
  healthActions,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";

const SEVERITY_TONE = {
  Low: "blue",
  Medium: "amber",
  High: "red",
  Critical: "red",
};

const STATUS_TONE = {
  Open: "red",
  "Under Review": "amber",
  Closed: "success",
};

const EMPTY_FORM = {
  date: getTodayIso(),
  time: "10:00",
  place: "",
  type: "Fall",
  peopleInvolved: "",
  severity: "Medium",
  description: "",
  actionTaken: "",
  photoName: "",
  photoDataUrl: "",
  status: "Open",
};

export default function SafetyIncidentsPage({ autoOpenAdd = false }) {
  const { safetyIncidents } = useHealthSafetyStore();
  const [mode, setMode] = useState(autoOpenAdd ? "add" : "list"); // list | add | edit | view
  const [activeId, setActiveId] = useState("");
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, date: getTodayIso() }));
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const activeRecord = useMemo(
    () => safetyIncidents.find((item) => item.id === activeId) || null,
    [safetyIncidents, activeId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...safetyIncidents]
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
      .filter((item) => {
        if (typeFilter && item.type !== typeFilter) return false;
        if (severityFilter && item.severity !== severityFilter) return false;
        if (statusFilter && item.status !== statusFilter) return false;
        if (q) {
          const hay = `${item.place} ${item.type} ${item.peopleInvolved} ${item.description} ${item.actionTaken}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [safetyIncidents, search, typeFilter, severityFilter, statusFilter]);

  function openAdd() {
    setForm({ ...EMPTY_FORM, date: getTodayIso() });
    setActiveId("");
    setError("");
    setMode("add");
  }

  function openEdit(item) {
    setActiveId(item.id);
    setForm({
      date: item.date || getTodayIso(),
      time: item.time || "10:00",
      place: item.place || "",
      type: item.type || "Fall",
      peopleInvolved: item.peopleInvolved || "",
      severity: item.severity || "Medium",
      description: item.description || "",
      actionTaken: item.actionTaken || "",
      photoName: item.photoName || "",
      photoDataUrl: item.photoDataUrl || "",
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

  function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (PNG, JPG, WebP, etc.).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Image size must be under 4 MB for demo preview.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setError("");
      setForm((prev) => ({
        ...prev,
        photoName: file.name,
        photoDataUrl: String(reader.result || ""),
      }));
    };
    reader.readAsDataURL(file);
  }

  function handleSave(e) {
    e.preventDefault();
    setError("");
    if (!form.date || !form.time) {
      setError("Date and time are required.");
      return;
    }
    if (!form.place.trim()) {
      setError("Place / location is required.");
      return;
    }
    if (!form.peopleInvolved.trim()) {
      setError("Please enter people involved.");
      return;
    }
    if (!form.description.trim() || !form.actionTaken.trim()) {
      setError("Description and Action Taken are required.");
      return;
    }

    if (mode === "edit" && activeId) {
      healthActions.updateSafetyIncident(activeId, form);
      setToast(`Safety incident updated (${form.type} · ${form.place.trim()}).`);
    } else {
      healthActions.addSafetyIncident(form);
      setToast(`Safety incident added (${form.type} · ${form.place.trim()}).`);
    }
    setMode("list");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <ShieldAlert size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Safety Incidents
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Track campus safety events, hazards, actions taken, and photo previews.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={openAdd}>
            Add Safety Incident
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
                  placeholder="Search place, people, or description..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ width: 140 }}>
                <option value="">All Types</option>
                {SAFETY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} style={{ width: 145 }}>
                <option value="">All Severities</option>
                {SAFETY_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 155 }}>
                <option value="">All Statuses</option>
                {SAFETY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Button
                size="sm"
                variant="secondary"
                icon={<RotateCcw size={13} />}
                onClick={() => {
                  setSearch("");
                  setTypeFilter("");
                  setSeverityFilter("");
                  setStatusFilter("");
                }}
              >
                Reset
              </Button>
            </div>
          </section>

          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 920 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>DATE &amp; TIME</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>PLACE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>TYPE</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>PEOPLE INVOLVED</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>SEVERITY</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>PHOTO</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STATUS</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={8} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>No data found</td></tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{item.date} · {item.time}</td>
                        <td style={{ padding: "12px 14px" }}>
                          <strong style={{ color: "var(--heading)" }}>{item.place}</strong>
                        </td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone="blue">{item.type}</StatusBadge>
                        </td>
                        <td style={{ padding: "12px 14px", maxWidth: 210 }}>{item.peopleInvolved}</td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone={SEVERITY_TONE[item.severity] || "amber"}>{item.severity}</StatusBadge>
                        </td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          {item.photoDataUrl ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12.5, color: "#15803D", fontWeight: 600 }}>
                              <ImageIcon size={14} /> Attached
                            </span>
                          ) : (
                            <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>None</span>
                          )}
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
                    ))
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
            {mode === "edit" ? "Edit Safety Incident" : "Add Safety Incident"}
          </h2>

          {error && (
            <div role="alert" style={{ padding: "10px 12px", marginBottom: 14, borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <FormField label="Date" required>
                <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </FormField>
              <FormField label="Time" required>
                <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
              </FormField>
              <FormField label="Incident Type" required>
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {SAFETY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </FormField>
              <FormField label="Severity" required>
                <Select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                  {SAFETY_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </FormField>
              <FormField label="Status" required>
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {SAFETY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </FormField>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
              <FormField label="Place / Location" required>
                <Input
                  value={form.place}
                  onChange={(e) => setForm({ ...form, place: e.target.value })}
                  placeholder="e.g. Main Gate, Science Lab B, Playground"
                />
              </FormField>
              <FormField label="People Involved" required>
                <Input
                  value={form.peopleInvolved}
                  onChange={(e) => setForm({ ...form, peopleInvolved: e.target.value })}
                  placeholder="Type names or roles involved"
                />
              </FormField>
            </div>

            <FormField label="Description" required>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what happened and any safety risk observed..."
              />
            </FormField>

            <FormField label="Action Taken" required>
              <Textarea
                rows={3}
                value={form.actionTaken}
                onChange={(e) => setForm({ ...form, actionTaken: e.target.value })}
                placeholder="Describe immediate safety steps and follow-up action..."
              />
            </FormField>

            {/* Photo Preview Upload */}
            <div style={{ padding: 14, borderRadius: 10, background: "var(--surface-secondary)", border: "1px dashed var(--border-strong)", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <div>
                  <strong style={{ fontSize: 13.5, color: "var(--heading)", display: "block" }}>Photo Preview (Demo Only — stored in browser memory)</strong>
                  <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>Optional image attachment for visual reference.</span>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <label className="ps-btn ps-btn-sm" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Upload size={14} />
                    <span>{form.photoDataUrl ? "Change Photo" : "Upload Photo"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      style={{ display: "none" }}
                    />
                  </label>
                  {form.photoDataUrl && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={14} />}
                      onClick={() => setForm({ ...form, photoName: "", photoDataUrl: "" })}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              {form.photoDataUrl && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <img
                    src={form.photoDataUrl}
                    alt={form.photoName || "Safety incident preview"}
                    style={{ maxWidth: 360, width: "100%", maxHeight: 220, objectFit: "cover", borderRadius: 10, border: "1px solid var(--border)" }}
                  />
                  {form.photoName && <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{form.photoName}</span>}
                </div>
              )}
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
                {activeRecord.place}
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                {activeRecord.date} at {activeRecord.time}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <StatusBadge tone="blue">{activeRecord.type}</StatusBadge>
              <StatusBadge tone={SEVERITY_TONE[activeRecord.severity] || "amber"}>{activeRecord.severity}</StatusBadge>
              <StatusBadge tone={STATUS_TONE[activeRecord.status] || "neutral"}>{activeRecord.status}</StatusBadge>
              <Button size="sm" variant="primary" icon={<Edit3 size={13} />} onClick={() => openEdit(activeRecord)}>
                Edit
              </Button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            <ReadBox label="Date & Time" value={`${activeRecord.date} · ${activeRecord.time}`} />
            <ReadBox label="Incident Type" value={activeRecord.type} />
            <ReadBox label="Severity" value={activeRecord.severity} />
            <ReadBox label="Status" value={activeRecord.status} />
          </div>

          <ReadBox label="People Involved" value={activeRecord.peopleInvolved} />
          <ReadBox label="Description" value={activeRecord.description} />
          <ReadBox label="Action Taken" value={activeRecord.actionTaken} />

          <div style={{ padding: 14, borderRadius: 10, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 8 }}>
              Photo Preview
            </div>
            {activeRecord.photoDataUrl ? (
              <div>
                <img
                  src={activeRecord.photoDataUrl}
                  alt={activeRecord.photoName || "Safety incident photo"}
                  style={{ maxWidth: 440, width: "100%", maxHeight: 260, objectFit: "cover", borderRadius: 10, border: "1px solid var(--border)" }}
                />
                {activeRecord.photoName && (
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>{activeRecord.photoName}</div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: 13.5, color: "var(--text-muted)" }}>No photo attached</div>
            )}
          </div>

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
