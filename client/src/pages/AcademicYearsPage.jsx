import React, { useMemo, useState } from "react";
import {
  Archive,
  Calendar,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  Upload,
  X,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
  useDialog,
} from "../components/ui/index.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDisplayDate(iso) {
  if (!iso) return "—";
  const parts = String(iso).split("-");
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  const monthIdx = Number(m) - 1;
  return `${d} ${MONTHS[monthIdx] || m} ${y}`;
}

function shiftIsoYear(iso, delta = 1) {
  if (!iso) return "";
  const parts = String(iso).split("-");
  if (parts.length !== 3) return "";
  const nextYear = Number(parts[0]) + delta;
  if (!Number.isFinite(nextYear)) return "";
  return `${nextYear}-${parts[1]}-${parts[2]}`;
}

function suggestNextAcademicYear(years = [], defaultBranchId = "ALL") {
  const sorted = [...years].sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
  const latest = sorted[sorted.length - 1];
  if (!latest) {
    const nowY = new Date().getFullYear();
    return {
      name: `${nowY}-${nowY + 1}`,
      startDate: `${nowY}-04-01`,
      endDate: `${nowY + 1}-03-31`,
      branchId: defaultBranchId,
      isActive: false,
    };
  }
  const match = String(latest.name).match(/^(\d{4})\s*-\s*(\d{4})$/);
  const nextName = match
    ? `${Number(match[1]) + 1}-${Number(match[2]) + 1}`
    : "";
  return {
    name: nextName,
    startDate: shiftIsoYear(latest.startDate, 1),
    endDate: shiftIsoYear(latest.endDate, 1),
    branchId: defaultBranchId || latest.branchId || "ALL",
    isActive: false,
  };
}

export default function AcademicYearsPage({
  academicYears = [],
  onUpdateAcademicYears,
  onImportExistingYears,
  branches = [],
  activeBranchId = "",
}) {
  const { confirm } = useDialog();
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");
  const [importingExisting, setImportingExisting] = useState(false);

  const activeBranches = useMemo(
    () => branches.filter((b) => b.status === "ACTIVE"),
    [branches]
  );

  // Collapsible form state (collapsed by default)
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => suggestNextAcademicYear(academicYears, "ALL"));
  const [errors, setErrors] = useState({});

  const showToast = (message, tone = "success") => {
    setToastTone(tone);
    setToast(message);
  };

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const branchLabelMap = useMemo(() => {
    const map = { ALL: "School-wide" };
    branches.forEach((b) => {
      map[b.id] = b.name;
    });
    return map;
  }, [branches]);

  function getDerivedStatus(year) {
    if (year.isArchived) return { label: "Archived", tone: "neutral" };
    if (year.isActive) return { label: "Active", tone: "blue" };
    if (year.startDate && year.startDate > todayIso) {
      return { label: "Upcoming", tone: "indigo" };
    }
    return { label: "Inactive", tone: "amber" };
  }

  function openCreateForm() {
    const defaultScope = activeBranchId && activeBranches.some((b) => b.id === activeBranchId)
      ? "ALL"
      : "ALL";
    setEditingId(null);
    setForm(suggestNextAcademicYear(academicYears, defaultScope));
    setErrors({});
    setFormOpen(true);
  }

  function openEditForm(year) {
    setEditingId(year.id);
    setForm({
      name: year.name,
      startDate: year.startDate,
      endDate: year.endDate,
      branchId: year.branchId || "ALL",
      isActive: Boolean(year.isActive),
    });
    setErrors({});
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setErrors({});
  }

  function validateForm() {
    const errs = {};
    const cleanName = form.name.trim();
    const scopeBranch = form.branchId || "ALL";

    if (!cleanName) {
      errs.name = "Academic year is required (e.g. 2027-2028).";
    } else {
      const duplicate = academicYears.find(
        (y) =>
          y.name.trim().toLowerCase() === cleanName.toLowerCase() &&
          (y.branchId || "ALL") === scopeBranch &&
          y.id !== editingId
      );
      if (duplicate) {
        errs.name = `Academic year "${cleanName}" already exists for ${branchLabelMap[scopeBranch] || "this branch"}.`;
      }
    }

    if (!form.startDate) errs.startDate = "Start date is required.";
    if (!form.endDate) errs.endDate = "End date is required.";
    if (form.startDate && form.endDate && form.startDate >= form.endDate) {
      errs.endDate = "End date must be later than start date.";
    }

    const editingTarget = editingId ? academicYears.find((y) => y.id === editingId) : null;
    if (editingTarget?.isArchived && form.isActive) {
      errs.isActive = "Restore this archived academic year before setting it as active.";
    }

    return errs;
  }

  async function handleSave(createNext = false) {
    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const cleanName = form.name.trim();
    const scopeBranch = form.branchId || "ALL";
    const wantActive = Boolean(form.isActive);

    const existingActiveInScope = academicYears.find(
      (y) => y.isActive && !y.isArchived && (y.branchId || "ALL") === scopeBranch && y.id !== editingId
    );

    if (wantActive && existingActiveInScope) {
      const ok = await confirm({
        title: `Activate ${cleanName}?`,
        message: `Activating ${cleanName} will deactivate the current active academic year (${existingActiveInScope.name}) for ${branchLabelMap[scopeBranch] || "this scope"}.`,
        confirmLabel: "Activate Year",
      });
      if (!ok) return;
    }

    let updatedList;
    if (editingId) {
      updatedList = academicYears.map((y) => {
        if (y.id === editingId) {
          return {
            ...y,
            name: cleanName,
            startDate: form.startDate,
            endDate: form.endDate,
            branchId: scopeBranch,
            isActive: wantActive,
          };
        }
        if (wantActive && (y.branchId || "ALL") === scopeBranch) {
          return { ...y, isActive: false };
        }
        return y;
      });
      onUpdateAcademicYears(updatedList);
      showToast(`Academic year "${cleanName}" updated.`);
      closeForm();
      return;
    }

    const newYear = {
      id: `ay-${Date.now()}`,
      name: cleanName,
      startDate: form.startDate,
      endDate: form.endDate,
      branchId: scopeBranch,
      isActive: wantActive,
      isArchived: false,
    };

    updatedList = [
      ...academicYears.map((y) =>
        wantActive && (y.branchId || "ALL") === scopeBranch ? { ...y, isActive: false } : y
      ),
      newYear,
    ];
    onUpdateAcademicYears(updatedList);
    showToast(`Academic year "${cleanName}" created.`);

    if (createNext) {
      setEditingId(null);
      setForm(suggestNextAcademicYear(updatedList, scopeBranch));
      setErrors({});
    } else {
      closeForm();
    }
  }

  async function handleSetActive(year) {
    if (year.isArchived) {
      showToast("Archived years cannot be activated without restoration.", "error");
      return;
    }
    const scopeBranch = year.branchId || "ALL";
    const currentActive = academicYears.find(
      (y) => y.isActive && !y.isArchived && (y.branchId || "ALL") === scopeBranch && y.id !== year.id
    );

    const ok = await confirm({
      title: `Set ${year.name} as Active Academic Year?`,
      message: currentActive
        ? `This will deactivate ${currentActive.name} and make ${year.name} the active academic year for ${branchLabelMap[scopeBranch] || "this scope"}.`
        : `This will make ${year.name} the active academic year.`,
      confirmLabel: "Set Active",
    });
    if (!ok) return;

    onUpdateAcademicYears((prev) =>
      prev.map((y) => {
        if (y.id === year.id) return { ...y, isActive: true };
        if ((y.branchId || "ALL") === scopeBranch) return { ...y, isActive: false };
        return y;
      })
    );
    showToast(`${year.name} is now the active academic year.`);
  }

  async function handleArchive(year) {
    if (year.isActive) {
      showToast("The currently active academic year cannot be archived. Activate another year first.", "error");
      return;
    }
    const ok = await confirm({
      title: `Archive ${year.name}?`,
      message: `${year.name} will be marked as Archived and cannot be activated until restored.`,
      confirmLabel: "Archive Year",
      tone: "danger",
    });
    if (!ok) return;

    onUpdateAcademicYears((prev) =>
      prev.map((y) => (y.id === year.id ? { ...y, isArchived: true, isActive: false } : y))
    );
    showToast(`${year.name} archived.`);
  }

  function handleRestore(year) {
    onUpdateAcademicYears((prev) =>
      prev.map((y) => (y.id === year.id ? { ...y, isArchived: false } : y))
    );
    showToast(`${year.name} restored.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* 2. PAGE HEADER */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Academic Years
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" size="md" icon={<Upload size={15} />} disabled={importingExisting} onClick={async () => {
            setImportingExisting(true);
            try {
              const result = await onImportExistingYears?.();
              setToastTone(result?.conflicts?.length ? "error" : "success");
              setToast(`${result?.yearsCreated || 0} Academic Year(s) added. Existing records were preserved.${result?.conflicts?.length ? ` ${result.conflicts.length} conflict(s) need review.` : ""}`);
            } catch (error) { setToastTone("error"); setToast(error.message); }
            finally { setImportingExisting(false); }
          }}>{importingExisting ? "Saving…" : "Save existing years"}</Button>
          <Button variant="primary" size="md" icon={<Plus size={15} />} onClick={openCreateForm}>Create Academic Year</Button>
        </div>
      </div>

      {/* 3. COLLAPSIBLE CREATE / EDIT ACADEMIC YEAR FORM */}
      {formOpen && (
        <section
          className="ps-card"
          style={{
            background: "var(--primary-soft)",
            border: "1px solid var(--primary-light)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Calendar size={18} style={{ color: "var(--primary)" }} />
              <strong style={{ fontSize: 16, color: "var(--heading)" }}>
                {editingId ? "Edit Academic Year" : "Create Academic Year"}
              </strong>
            </div>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close form"
              style={{ border: 0, background: "transparent", color: "var(--heading)", cursor: "pointer", display: "grid", placeItems: "center" }}
            >
              <X size={16} />
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            <FormField label="Academic Year" required error={errors.name}>
              <Input
                value={form.name}
                invalid={Boolean(errors.name)}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, name: e.target.value }));
                  if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                }}
                placeholder="e.g. 2027-2028"
              />
            </FormField>

            <FormField label="Start Date" required error={errors.startDate}>
              <Input
                type="date"
                value={form.startDate}
                invalid={Boolean(errors.startDate)}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, startDate: e.target.value }));
                  if (errors.startDate) setErrors((prev) => ({ ...prev, startDate: "" }));
                }}
              />
            </FormField>

            <FormField label="End Date" required error={errors.endDate}>
              <Input
                type="date"
                value={form.endDate}
                invalid={Boolean(errors.endDate)}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, endDate: e.target.value }));
                  if (errors.endDate) setErrors((prev) => ({ ...prev, endDate: "" }));
                }}
              />
            </FormField>

            <FormField label="Branch">
              <Select
                value={form.branchId}
                onChange={(e) => setForm((prev) => ({ ...prev, branchId: e.target.value }))}
              >
                <option value="ALL">School-wide</option>
                {activeBranches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </FormField>
          </div>

          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(form.isActive)}
              onClick={() => {
                setForm((prev) => ({ ...prev, isActive: !prev.isActive }));
                if (errors.isActive) setErrors((prev) => ({ ...prev, isActive: "" }));
              }}
              className={`toggle ${form.isActive ? "toggle-on" : ""}`}
              style={{ flexShrink: 0 }}
            >
              <span />
            </button>
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--heading)" }}>
              Set as Active Academic Year
            </span>
            {errors.isActive && <span className="ps-field-error">{errors.isActive}</span>}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--primary-light)" }}>
            <Button variant="ghost" onClick={closeForm}>
              Cancel
            </Button>
            {!editingId && (
              <Button variant="secondary" onClick={() => handleSave(true)}>
                Save &amp; Create Next
              </Button>
            )}
            <Button variant="primary" icon={<Save size={15} />} onClick={() => handleSave(false)}>
              Save Academic Year
            </Button>
          </div>
        </section>
      )}

      {/* 4. EXISTING ACADEMIC YEARS TABLE */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Academic Year</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Start Date</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>End Date</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Branch</th>
                <th style={{ textAlign: "left", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Status</th>
                <th style={{ textAlign: "right", padding: "12px 16px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {academicYears.map((year) => {
                const status = getDerivedStatus(year);
                const isRowActive = year.isActive && !year.isArchived;
                return (
                  <tr
                    key={year.id}
                    style={{
                      borderBottom: "1px solid var(--border)",
                      background: isRowActive ? "var(--primary-soft)" : "#ffffff",
                    }}
                  >
                    <td style={{ padding: "13px 16px", fontWeight: 700, color: "var(--heading)", whiteSpace: "nowrap" }}>
                      {year.name}
                    </td>
                    <td style={{ padding: "13px 16px", color: "var(--text-primary)", whiteSpace: "nowrap" }}>
                      {formatDisplayDate(year.startDate)}
                    </td>
                    <td style={{ padding: "13px 16px", color: "var(--text-primary)", whiteSpace: "nowrap" }}>
                      {formatDisplayDate(year.endDate)}
                    </td>
                    <td style={{ padding: "13px 16px", color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
                      {branchLabelMap[year.branchId || "ALL"] || "School-wide"}
                    </td>
                    <td style={{ padding: "13px 16px", whiteSpace: "nowrap" }}>
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </td>
                    <td style={{ padding: "13px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
                        <Button
                          size="sm"
                          variant="soft"
                          icon={<Edit3 size={13} />}
                          onClick={() => openEditForm(year)}
                        >
                          Edit
                        </Button>

                        {!year.isArchived && !year.isActive && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<CheckCircle2 size={13} />}
                            onClick={() => handleSetActive(year)}
                          >
                            Set Active
                          </Button>
                        )}

                        {!year.isArchived ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Archive size={13} />}
                            onClick={() => handleArchive(year)}
                            style={{ color: year.isActive ? "var(--text-muted)" : "var(--danger)" }}
                          >
                            Archive
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<RotateCcw size={13} />}
                            onClick={() => handleRestore(year)}
                          >
                            Restore
                          </Button>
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
