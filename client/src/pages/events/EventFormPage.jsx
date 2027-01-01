import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarPlus,
  Globe,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { Button, FormField, Input, Select, Textarea } from "../../components/ui/index.js";
import {
  EVENT_CATEGORIES,
  TARGET_AUDIENCES,
  eventActions,
  getTodayIso,
  useEventsStore,
} from "../../data/eventCalendarStore.js";

function buildInitialForm(existing, prefillDate, academicYearOptions) {
  if (existing) {
    const matchedYear =
      academicYearOptions.find((y) => existing.academicYearId && y.id === existing.academicYearId) ||
      academicYearOptions.find((y) => existing.academicYearName && y.name === existing.academicYearName) ||
      null;
    return {
      name: existing.name || "",
      category: existing.category || EVENT_CATEGORIES[0],
      description: existing.description || "",
      date: existing.date || getTodayIso(),
      startTime: existing.startTime || "09:00",
      endTime: existing.endTime || "11:00",
      venue: existing.venue || "",
      targetAudience: existing.targetAudience || "All School",
      registrationRequired: Boolean(existing.registrationRequired),
      academicYearId: matchedYear?.id || "",
      academicYearName: existing.academicYearName || matchedYear?.name || "",
      classId: existing.classId || "",
      className: existing.className || "",
      coordinator: existing.coordinator || "",
      contactDetails: existing.contactDetails || "",
      instructions: existing.instructions || "",
      bannerUrl: existing.bannerUrl || "",
      bannerName: existing.bannerName || "",
    };
  }
  const activeYear = academicYearOptions.find((y) => y.isActive) || academicYearOptions[0] || null;
  return {
    name: "",
    category: EVENT_CATEGORIES[0],
    description: "",
    date: prefillDate || getTodayIso(),
    startTime: "09:00",
    endTime: "11:00",
    venue: "",
    targetAudience: "All School",
    registrationRequired: false,
    academicYearId: activeYear?.id || "",
    academicYearName: activeYear?.name || "",
    classId: "",
    className: "",
    coordinator: "",
    contactDetails: "",
    instructions: "",
    bannerUrl: "",
    bannerName: "",
  };
}

export default function EventFormPage({
  editEventId = "",
  prefillDate = "",
  academicYears = [],
  classes = [],
  onCancel,
  onSaved,
}) {
  const events = useEventsStore();
  const existing = editEventId ? events.find((e) => e.id === editEventId) || null : null;

  const academicYearOptions = useMemo(
    () =>
      (academicYears || [])
        .filter((y) => y && !y.isArchived)
        .map((y) => ({ id: y.id, name: y.name, isActive: Boolean(y.isActive) })),
    [academicYears]
  );

  const [form, setForm] = useState(() => buildInitialForm(existing, prefillDate, academicYearOptions));
  const [error, setError] = useState("");

  const classOptions = useMemo(() => {
    const active = (classes || []).filter((c) => c && !c.isArchived);
    const filtered = form.academicYearId
      ? active.filter((c) => c.academicYearId === form.academicYearId)
      : active;
    return [
      ...new Map(
        filtered.map((c) => [c.id, { id: c.id, name: c.name || c.className || "" }])
      ).values(),
    ].filter((c) => c.name);
  }, [classes, form.academicYearId]);

  function handleBannerUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please upload a valid image file (PNG, JPG, WebP, SVG).");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError("Banner image must be under 4 MB for demo preview.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setError("");
      setForm((prev) => ({
        ...prev,
        bannerUrl: String(reader.result || ""),
        bannerName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  }

  function submitWithStatus(targetStatus) {
    setError("");
    if (!form.name.trim()) {
      setError("Event Name is required.");
      return;
    }
    if (!form.category) {
      setError("Event Category is required.");
      return;
    }
    if (!form.description.trim()) {
      setError("Event Description is required.");
      return;
    }
    if (!form.date || !form.startTime || !form.endTime) {
      setError("Event Date, Start Time, and End Time are required.");
      return;
    }
    if (form.endTime <= form.startTime) {
      setError("End Time must be later than Start Time.");
      return;
    }
    if (!form.venue.trim()) {
      setError("Venue is required.");
      return;
    }
    if (!form.targetAudience) {
      setError("Target Audience is required.");
      return;
    }

    const pickedYear = academicYearOptions.find((y) => y.id === form.academicYearId) || null;
    const pickedClass = classOptions.find((c) => c.id === form.classId) || null;
    const payload = {
      ...form,
      academicYearId: pickedYear?.id || "",
      academicYearName: pickedYear?.name || form.academicYearName || "",
      classId: form.targetAudience === "Selected Classes" ? pickedClass?.id || "" : "",
      className:
        form.targetAudience === "Selected Classes"
          ? pickedClass?.name || form.className || ""
          : "",
      status: targetStatus,
    };

    const result = existing
      ? eventActions.updateEvent(existing.id, payload)
      : eventActions.addEvent(payload);

    if (!result.ok) {
      setError(result.error || "Could not save event.");
      return;
    }

    const actionWord = existing ? "updated" : targetStatus === "Published" ? "published" : "saved as Draft";
    onSaved?.(result.record, `Event "${result.record.name}" ${actionWord} successfully.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#EFF6FF", color: "#2563EB", border: "1px solid #BFDBFE", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <CalendarPlus size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              {existing ? `Edit Event (${existing.id})` : "Add New Event"}
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              {existing
                ? "Update event details, schedule, audience, or banner."
                : "Create a school event as Draft or publish it directly to the School Calendar."}
            </p>
          </div>
        </div>

        <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={onCancel}>
          Cancel
        </Button>
      </div>

      {error && (
        <div role="alert" style={{ padding: "12px 14px", borderRadius: 10, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5, fontWeight: 500 }}>
          {error}
        </div>
      )}

      {/* Section 1: Basic Information */}
      <section className="ps-card" style={{ padding: 20, display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)", borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
          1. Basic Information
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          <FormField label="Event Name" required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Annual Day Celebration"
            />
          </FormField>

          <FormField label="Event Category" required>
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Event Description" required>
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the purpose, highlights, and key agenda of the event..."
          />
        </FormField>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          <FormField label="Event Date" required>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </FormField>
          <FormField label="Start Time" required>
            <Input
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
          </FormField>
          <FormField label="End Time" required>
            <Input
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </FormField>
        </div>
      </section>

      {/* Section 2: Venue & Audience */}
      <section className="ps-card" style={{ padding: 20, display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)", borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
          2. Venue &amp; Audience
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          <FormField label="Venue" required>
            <Input
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              placeholder="e.g. Main Auditorium, Playground"
            />
          </FormField>

          <FormField label="Target Audience" required>
            <Select
              value={form.targetAudience}
              onChange={(e) => {
                const nextAud = e.target.value;
                setForm({
                  ...form,
                  targetAudience: nextAud,
                  classId: nextAud === "Selected Classes" ? form.classId : "",
                  className: nextAud === "Selected Classes" ? form.className : "",
                });
              }}
            >
              {TARGET_AUDIENCES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </Select>
          </FormField>

          <FormField label="Registration Required?" required>
            <div style={{ display: "flex", gap: 8, height: 40, alignItems: "center" }}>
              {[
                { val: false, label: "No" },
                { val: true, label: "Yes" },
              ].map((opt) => {
                const active = Boolean(form.registrationRequired) === opt.val;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setForm({ ...form, registrationRequired: opt.val })}
                    style={{
                      flex: 1,
                      height: 40,
                      borderRadius: 9,
                      border: active ? "1.5px solid var(--primary)" : "1px solid var(--border-strong)",
                      background: active ? "var(--primary-soft)" : "#ffffff",
                      color: active ? "var(--primary)" : "var(--heading)",
                      fontWeight: active ? 700 : 500,
                      fontSize: 13.5,
                      cursor: "pointer",
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </FormField>

          <FormField label="Academic Year">
            <Select
              value={form.academicYearId}
              onChange={(e) => {
                const nextId = e.target.value;
                const yr = academicYearOptions.find((y) => y.id === nextId);
                setForm({
                  ...form,
                  academicYearId: nextId,
                  academicYearName: yr?.name || "",
                  classId: "",
                  className: "",
                });
              }}
            >
              <option value="">Select Academic Year</option>
              {academicYearOptions.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}{y.isActive ? " · Active" : ""}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div
          style={{
            padding: "10px 13px",
            borderRadius: 9,
            background: form.registrationRequired ? "#EFF6FF" : "var(--surface-secondary)",
            border: `1px solid ${form.registrationRequired ? "#BFDBFE" : "var(--border)"}`,
            fontSize: 13,
            color: form.registrationRequired ? "#1E3A8A" : "var(--text-secondary)",
          }}
        >
          {!form.registrationRequired ? (
            <>Registration is <strong>not required</strong>. The event can be published, conducted, and completed normally.</>
          ) : form.targetAudience === "Staff" ? (
            <>Available registration options: <strong>Individual Staff</strong> and <strong>All Staff</strong> (student options hidden).</>
          ) : form.targetAudience === "Selected Students" ? (
            <>Available registration option: <strong>Individual Student</strong>.</>
          ) : form.targetAudience === "Selected Classes" ? (
            <>Available registration option: <strong>Entire Class</strong>.</>
          ) : (
            <>All School event — registration is <strong>optional</strong> (individual registration is not forced).</>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>

          {form.targetAudience === "Selected Classes" && (
            <FormField label="Class">
              {classOptions.length > 0 ? (
                <Select
                  value={form.classId}
                  onChange={(e) => {
                    const cls = classOptions.find((c) => c.id === e.target.value);
                    setForm({
                      ...form,
                      classId: e.target.value,
                      className: cls?.name || "",
                    });
                  }}
                >
                  <option value="">Select Class</option>
                  {classOptions.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              ) : (
                <Input
                  value={form.className}
                  onChange={(e) => setForm({ ...form, className: e.target.value })}
                  placeholder="Enter class(es) e.g. Class 1 – Class 5"
                />
              )}
            </FormField>
          )}
        </div>
      </section>

      {/* Section 3: Additional Information */}
      <section className="ps-card" style={{ padding: 20, display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)", borderBottom: "1px solid var(--border)", paddingBottom: 10 }}>
          3. Additional Information
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          <FormField label="Event Coordinator">
            <Input
              value={form.coordinator}
              onChange={(e) => setForm({ ...form, coordinator: e.target.value })}
              placeholder="e.g. Mrs. Kavita Deshmukh"
            />
          </FormField>
          <FormField label="Contact Details">
            <Input
              value={form.contactDetails}
              onChange={(e) => setForm({ ...form, contactDetails: e.target.value })}
              placeholder="Phone or email"
            />
          </FormField>
        </div>

        <FormField label="Instructions / Remarks">
          <Textarea
            rows={2}
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            placeholder="Dress code, reporting time, special notes..."
          />
        </FormField>

        {/* Banner upload with local preview */}
        <div style={{ padding: 14, borderRadius: 10, background: "var(--surface-secondary)", border: "1px dashed var(--border-strong)", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div>
              <strong style={{ fontSize: 13.5, color: "var(--heading)", display: "block" }}>
                Event Image / Banner (Local Preview Only)
              </strong>
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                Optional banner image displayed on the Event Details page.
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <label className="ps-btn ps-btn-sm" style={{ cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Upload size={14} />
                <span>{form.bannerUrl ? "Change Banner" : "Upload Banner"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  style={{ display: "none" }}
                />
              </label>
              {form.bannerUrl && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 size={14} />}
                  onClick={() => setForm({ ...form, bannerUrl: "", bannerName: "" })}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>

          {form.bannerUrl && (
            <div>
              <img
                src={form.bannerUrl}
                alt={form.bannerName || "Event banner preview"}
                style={{ maxWidth: 480, width: "100%", maxHeight: 190, objectFit: "cover", borderRadius: 10, border: "1px solid var(--border)" }}
              />
              {form.bannerName && (
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>{form.bannerName}</div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <section className="ps-card" style={{ padding: "14px 20px", display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <button
          type="button"
          onClick={() => submitWithStatus("Draft")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "9px 16px",
            borderRadius: 9,
            border: 0,
            background: "#EA580C",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          <Save size={15} /> Save as Draft
        </button>
        <button
          type="button"
          onClick={() => submitWithStatus("Published")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "9px 16px",
            borderRadius: 9,
            border: 0,
            background: "#16A34A",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          <Globe size={15} /> Publish Event
        </button>
      </section>
    </div>
  );
}
