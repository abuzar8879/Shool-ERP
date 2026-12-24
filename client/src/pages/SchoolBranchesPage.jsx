import React, { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Archive,
  Building2,
  Check,
  Edit3,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Search,
  Star,
  Upload,
  X,
} from "lucide-react";
import {
  Button,
  Checkbox,
  FormField,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
  useDialog,
} from "../components/ui/index.js";

const BOARD_OPTIONS = ["CBSE", "ICSE", "State Board", "IB", "Other"];

const EMPTY_BRANCH_FORM = {
  name: "",
  code: "",
  address: "",
  isDefault: false,
};

export default function SchoolBranchesPage({
  schoolInfo,
  onUpdateSchoolInfo,
  branches,
  onUpdateBranches,
  activeBranchId,
  onSwitchBranch,
}) {
  const { confirm } = useDialog();
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  // School Information inline editing state
  const [editingSchool, setEditingSchool] = useState(false);
  const [schoolDraft, setSchoolDraft] = useState(() => ({
    name: schoolInfo?.name || "",
    board: schoolInfo?.board || "CBSE",
    logoUrl: schoolInfo?.logoUrl || "",
  }));
  const [schoolErrors, setSchoolErrors] = useState({});

  // Branch inline Add/Edit form state (collapsed by default)
  const [branchFormOpen, setBranchFormOpen] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState(null);
  const [branchForm, setBranchForm] = useState(EMPTY_BRANCH_FORM);
  const [branchErrors, setBranchErrors] = useState({});

  // Branch table search & status filter
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const showToast = (message, tone = "success") => {
    setToastTone(tone);
    setToast(message);
  };

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === activeBranchId) || branches.find((b) => b.isDefault) || branches[0],
    [branches, activeBranchId]
  );

  const filterCounts = useMemo(() => {
    const active = branches.filter((b) => b.status === "ACTIVE").length;
    const archived = branches.filter((b) => b.status === "ARCHIVED").length;
    return { all: branches.length, active, archived };
  }, [branches]);

  const filteredBranches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return branches.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q)
      );
    });
  }, [branches, searchQuery, statusFilter]);

  // --- School Information Handlers ---
  function startEditSchool() {
    setSchoolDraft({
      name: schoolInfo?.name || "",
      board: schoolInfo?.board || "CBSE",
      logoUrl: schoolInfo?.logoUrl || "",
    });
    setSchoolErrors({});
    setEditingSchool(true);
  }

  function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp|svg\+xml)$/i.test(file.type)) {
      setSchoolErrors((prev) => ({ ...prev, logo: "Please upload a PNG, JPG, WEBP, or SVG image." }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSchoolDraft((prev) => ({ ...prev, logoUrl: String(reader.result || "") }));
      setSchoolErrors((prev) => ({ ...prev, logo: "" }));
    };
    reader.readAsDataURL(file);
  }

  function saveSchoolDetails(e) {
    e.preventDefault();
    const errs = {};
    if (!schoolDraft.name.trim()) errs.name = "School name is required.";
    if (!BOARD_OPTIONS.includes(schoolDraft.board)) errs.board = "Please select an education board.";
    if (Object.keys(errs).length > 0) {
      setSchoolErrors(errs);
      return;
    }
    onUpdateSchoolInfo({
      ...schoolInfo,
      name: schoolDraft.name.trim(),
      board: schoolDraft.board,
      logoUrl: schoolDraft.logoUrl,
    });
    setEditingSchool(false);
    showToast("School details updated.");
  }

  // --- Branch Add / Edit Handlers ---
  function openAddBranch() {
    setEditingBranchId(null);
    setBranchForm(EMPTY_BRANCH_FORM);
    setBranchErrors({});
    setBranchFormOpen(true);
  }

  function openEditBranch(branch) {
    setEditingBranchId(branch.id);
    setBranchForm({
      name: branch.name,
      code: branch.code,
      address: branch.address,
      isDefault: Boolean(branch.isDefault),
    });
    setBranchErrors({});
    setBranchFormOpen(true);
  }

  function closeBranchForm() {
    setBranchFormOpen(false);
    setEditingBranchId(null);
    setBranchForm(EMPTY_BRANCH_FORM);
    setBranchErrors({});
  }

  function validateBranchForm() {
    const errs = {};
    const name = branchForm.name.trim();
    const code = branchForm.code.trim().toUpperCase();
    const address = branchForm.address.trim();

    if (!name) errs.name = "Branch name is required.";
    if (!code) {
      errs.code = "Branch code is required.";
    } else {
      const duplicate = branches.find(
        (b) => b.code.trim().toUpperCase() === code && b.id !== editingBranchId
      );
      if (duplicate) {
        errs.code = `Branch code "${code}" is already assigned to ${duplicate.name}.`;
      }
    }
    if (!address) errs.address = "Branch address is required.";

    const editingTarget = editingBranchId ? branches.find((b) => b.id === editingBranchId) : null;
    if (editingTarget?.status === "ARCHIVED" && branchForm.isDefault) {
      errs.isDefault = "Restore this branch before setting it as default.";
    }
    if (editingTarget?.isDefault && !branchForm.isDefault) {
      errs.isDefault = "Select another branch as default instead of unchecking the only default branch.";
    }
    return errs;
  }

  function handleSaveBranch(addAnother = false) {
    const errs = validateBranchForm();
    if (Object.keys(errs).length > 0) {
      setBranchErrors(errs);
      return;
    }

    const normalizedCode = branchForm.code.trim().toUpperCase();
    const cleanName = branchForm.name.trim();
    const cleanAddress = branchForm.address.trim();
    const makeDefault = Boolean(branchForm.isDefault);

    if (editingBranchId) {
      onUpdateBranches((prev) =>
        prev.map((b) => {
          if (b.id === editingBranchId) {
            return { ...b, name: cleanName, code: normalizedCode, address: cleanAddress, isDefault: makeDefault };
          }
          return makeDefault ? { ...b, isDefault: false } : b;
        })
      );
      showToast(`Branch "${cleanName}" updated.`);
      closeBranchForm();
      return;
    }

    const newId = `branch-${Date.now()}`;
    const newBranch = {
      id: newId,
      name: cleanName,
      code: normalizedCode,
      address: cleanAddress,
      isDefault: makeDefault,
      status: "ACTIVE",
    };

    onUpdateBranches((prev) => {
      const base = makeDefault ? prev.map((b) => ({ ...b, isDefault: false })) : prev;
      return [...base, newBranch];
    });
    showToast(`Branch "${cleanName}" added.`);

    if (addAnother) {
      setEditingBranchId(null);
      setBranchForm(EMPTY_BRANCH_FORM);
      setBranchErrors({});
    } else {
      closeBranchForm();
    }
  }

  // --- Branch Quick Actions ---
  function handleSetDefault(branch) {
    if (branch.status === "ARCHIVED") {
      showToast("Archived branches cannot be set as default. Restore it first.", "error");
      return;
    }
    onUpdateBranches((prev) =>
      prev.map((b) => ({ ...b, isDefault: b.id === branch.id }))
    );
    showToast(`${branch.name} is now the default branch.`);
  }

  function handleSwitchBranch(branch) {
    if (branch.status === "ARCHIVED") {
      showToast("Archived branches cannot be selected as active.", "error");
      return;
    }
    onSwitchBranch(branch.id);
    showToast(`Switched active branch to ${branch.name}.`);
  }

  async function handleArchive(branch) {
    if (branch.isDefault) {
      showToast("Default branch cannot be archived until another branch is selected as default.", "error");
      return;
    }
    const ok = await confirm({
      title: `Archive ${branch.name}?`,
      message: `Archived branches cannot be selected as active in the header switcher. You can restore ${branch.name} later if needed.`,
      confirmLabel: "Archive Branch",
      tone: "danger",
    });
    if (!ok) return;

    onUpdateBranches((prev) =>
      prev.map((b) => (b.id === branch.id ? { ...b, status: "ARCHIVED" } : b))
    );

    // If the archived branch was currently active in the header, fall back to default or first active branch
    if (activeBranchId === branch.id) {
      const fallback = branches.find((b) => b.id !== branch.id && b.isDefault && b.status === "ACTIVE")
        || branches.find((b) => b.id !== branch.id && b.status === "ACTIVE");
      if (fallback) onSwitchBranch(fallback.id);
    }
    showToast(`${branch.name} archived.`);
  }

  function handleRestore(branch) {
    onUpdateBranches((prev) =>
      prev.map((b) => (b.id === branch.id ? { ...b, status: "ACTIVE" } : b))
    );
    showToast(`${branch.name} restored to active branches.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          School &amp; Branches
        </h1>
        {activeBranch && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "6px 12px",
              borderRadius: 999,
              background: "var(--primary-soft)",
              border: "1px solid var(--primary-light)",
              color: "var(--heading)",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            <MapPin size={14} style={{ color: "var(--primary)" }} />
            <span>Active Branch: {activeBranch.name}</span>
          </div>
        )}
      </div>

      {/* SECTION 2: SCHOOL INFORMATION */}
      <section className="ps-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", paddingBottom: 14, borderBottom: "1px solid var(--border)", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
              }}
            >
              <Building2 size={19} />
            </div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
              School Information
            </h2>
          </div>

          {!editingSchool && (
            <Button size="sm" variant="secondary" icon={<Edit3 size={14} />} onClick={startEditSchool}>
              Edit School Details
            </Button>
          )}
        </div>

        {!editingSchool ? (
          <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 14,
                border: "1px solid var(--primary-light)",
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {schoolInfo?.logoUrl ? (
                <img src={schoolInfo.logoUrl} alt={schoolInfo.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
              ) : (
                <Building2 size={30} />
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 16, flex: 1, minWidth: 240 }}>
              <div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 3 }}>School Name</div>
                <strong style={{ fontSize: 16, color: "var(--heading)" }}>{schoolInfo?.name}</strong>
              </div>
              <div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 3 }}>School Code</div>
                <span
                  style={{
                    display: "inline-block",
                    padding: "3px 10px",
                    borderRadius: 6,
                    background: "var(--table-header)",
                    border: "1px solid var(--border)",
                    fontFamily: "ui-monospace, monospace",
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: "var(--heading)",
                  }}
                >
                  {schoolInfo?.schoolCode}
                </span>
              </div>
              <div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginBottom: 3 }}>Default Education Board</div>
                <StatusBadge tone="blue">{schoolInfo?.board}</StatusBadge>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={saveSchoolDetails} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 14,
                  border: "1px solid var(--primary-light)",
                  background: "var(--primary-soft)",
                  color: "var(--primary)",
                  display: "grid",
                  placeItems: "center",
                  overflow: "hidden",
                  flexShrink: 0,
                }}
              >
                {schoolDraft.logoUrl ? (
                  <img src={schoolDraft.logoUrl} alt="School logo preview" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                ) : (
                  <Building2 size={30} />
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <label className="ps-btn ps-btn-soft ps-btn-sm" style={{ cursor: "pointer" }}>
                    <Upload size={14} />
                    <span>Upload School Logo</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogoUpload} style={{ display: "none" }} />
                  </label>
                  {schoolDraft.logoUrl && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<X size={14} />}
                      onClick={() => setSchoolDraft((prev) => ({ ...prev, logoUrl: "" }))}
                    >
                      Remove Logo
                    </Button>
                  )}
                </div>
                <span style={{ fontSize: 12.5, color: schoolErrors.logo ? "var(--danger)" : "var(--text-secondary)" }}>
                  {schoolErrors.logo || "PNG, JPG, WEBP, or SVG. Displayed in header and printable forms."}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              <FormField label="School Name" required error={schoolErrors.name}>
                <Input
                  value={schoolDraft.name}
                  invalid={Boolean(schoolErrors.name)}
                  onChange={(e) => {
                    setSchoolDraft((prev) => ({ ...prev, name: e.target.value }));
                    if (schoolErrors.name) setSchoolErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="Enter school name"
                />
              </FormField>

              <FormField label="School Code" hint="Read-only, generated by Super Admin">
                <Input value={schoolInfo?.schoolCode || ""} readOnly disabled />
              </FormField>

              <FormField label="Default Education Board" required error={schoolErrors.board}>
                <Select
                  value={schoolDraft.board}
                  invalid={Boolean(schoolErrors.board)}
                  onChange={(e) => setSchoolDraft((prev) => ({ ...prev, board: e.target.value }))}
                >
                  {BOARD_OPTIONS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </Select>
              </FormField>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
              <Button variant="ghost" onClick={() => setEditingSchool(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" icon={<Save size={15} />}>
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* SECTION 3: BRANCH MANAGEMENT */}
      <section className="ps-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
              Branches
            </h2>
            <StatusBadge tone="blue">{branches.length} {branches.length === 1 ? "branch" : "branches"}</StatusBadge>
          </div>
          <Button
            variant="primary"
            size="md"
            icon={<Plus size={15} />}
            onClick={openAddBranch}
          >
            Add Branch
          </Button>
        </div>

        {/* SECTION 4: COLLAPSIBLE INLINE ADD / EDIT BRANCH FORM */}
        {branchFormOpen && (
          <div
            style={{
              marginBottom: 18,
              padding: 16,
              borderRadius: 12,
              background: "var(--primary-soft)",
              border: "1px solid var(--primary-light)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <strong style={{ fontSize: 15, color: "var(--heading)" }}>
                {editingBranchId ? "Edit Branch" : "Add New Branch"}
              </strong>
              <button
                type="button"
                onClick={closeBranchForm}
                aria-label="Close branch form"
                style={{ border: 0, background: "transparent", color: "var(--heading)", cursor: "pointer", display: "grid", placeItems: "center" }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              <FormField label="Branch Name" required error={branchErrors.name}>
                <Input
                  value={branchForm.name}
                  invalid={Boolean(branchErrors.name)}
                  onChange={(e) => {
                    setBranchForm((prev) => ({ ...prev, name: e.target.value }));
                    if (branchErrors.name) setBranchErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="e.g. North Campus"
                />
              </FormField>

              <FormField label="Branch Code" required error={branchErrors.code}>
                <Input
                  value={branchForm.code}
                  invalid={Boolean(branchErrors.code)}
                  onChange={(e) => {
                    setBranchForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }));
                    if (branchErrors.code) setBranchErrors((prev) => ({ ...prev, code: "" }));
                  }}
                  placeholder="e.g. BR006"
                />
              </FormField>

              <FormField label="Branch Address" required error={branchErrors.address}>
                <Input
                  value={branchForm.address}
                  invalid={Boolean(branchErrors.address)}
                  onChange={(e) => {
                    setBranchForm((prev) => ({ ...prev, address: e.target.value }));
                    if (branchErrors.address) setBranchErrors((prev) => ({ ...prev, address: "" }));
                  }}
                  placeholder="e.g. Baner, Pune"
                />
              </FormField>
            </div>

            <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 4 }}>
              <Checkbox
                id="branch-default-check"
                checked={branchForm.isDefault}
                onChange={(e) => {
                  setBranchForm((prev) => ({ ...prev, isDefault: e.target.checked }));
                  if (branchErrors.isDefault) setBranchErrors((prev) => ({ ...prev, isDefault: "" }));
                }}
                label="Set as Default Branch"
              />
              {branchErrors.isDefault && (
                <span className="ps-field-error">{branchErrors.isDefault}</span>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--primary-light)" }}>
              <Button variant="ghost" onClick={closeBranchForm}>
                Cancel
              </Button>
              {!editingBranchId && (
                <Button variant="secondary" onClick={() => handleSaveBranch(true)}>
                  Save &amp; Add Another
                </Button>
              )}
              <Button variant="primary" icon={<Save size={15} />} onClick={() => handleSaveBranch(false)}>
                Save Branch
              </Button>
            </div>
          </div>
        )}

        {/* Search & Status Filters */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <div style={{ position: "relative", flex: "1 1 260px", maxWidth: 360 }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search branch name, code, or address..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              { id: "ALL", label: `All (${filterCounts.all})` },
              { id: "ACTIVE", label: `Active (${filterCounts.active})` },
              { id: "ARCHIVED", label: `Archived (${filterCounts.archived})` },
            ].map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  style={{
                    padding: "7px 13px",
                    borderRadius: 8,
                    border: active ? "1px solid var(--primary)" : "1px solid var(--border)",
                    background: active ? "var(--primary-soft)" : "#ffffff",
                    color: active ? "var(--primary)" : "var(--text-secondary)",
                    fontSize: 13.5,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Branches Table */}
        <div style={{ overflowX: "auto", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Branch Name</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Branch Code</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Address</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Default Branch</th>
                <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Status</th>
                <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase", letterSpacing: "0.04em" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBranches.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--text-secondary)" }}>
                    No branches match your search or filter.
                  </td>
                </tr>
              ) : (
                filteredBranches.map((branch) => {
                  const isCurrent = branch.id === activeBranch?.id;
                  const isArchived = branch.status === "ARCHIVED";
                  return (
                    <tr
                      key={branch.id}
                      style={{
                        borderBottom: "1px solid var(--border)",
                        background: isCurrent ? "#F8FBFF" : "#ffffff",
                      }}
                    >
                      <td style={{ padding: "12px 14px", fontWeight: 600, color: "var(--heading)", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <span>{branch.name}</span>
                          {isCurrent && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                                padding: "2px 7px",
                                borderRadius: 999,
                                fontSize: 11,
                                fontWeight: 600,
                                background: "var(--primary-soft)",
                                color: "var(--primary)",
                                border: "1px solid var(--primary-light)",
                              }}
                            >
                              <Check size={11} /> Selected
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", fontFamily: "ui-monospace, monospace", fontSize: 13, color: "var(--text-primary)", whiteSpace: "nowrap" }}>
                        {branch.code}
                      </td>
                      <td style={{ padding: "12px 14px", color: "var(--text-secondary)" }}>
                        {branch.address}
                      </td>
                      <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                        {branch.isDefault ? (
                          <StatusBadge tone="blue">Default</StatusBadge>
                        ) : (
                          <span style={{ fontSize: 13, color: "var(--text-muted)" }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={isArchived ? "neutral" : "success"}>
                          {isArchived ? "Archived" : "Active"}
                        </StatusBadge>
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, justifyContent: "flex-end" }}>
                          <Button
                            size="sm"
                            variant="soft"
                            icon={<Edit3 size={13} />}
                            onClick={() => openEditBranch(branch)}
                          >
                            Edit
                          </Button>

                          {!isArchived && !branch.isDefault && (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={<Star size={13} />}
                              onClick={() => handleSetDefault(branch)}
                            >
                              Set as Default
                            </Button>
                          )}

                          {!isArchived && !isCurrent && (
                            <Button
                              size="sm"
                              variant="soft"
                              icon={<ArrowLeftRight size={13} />}
                              onClick={() => handleSwitchBranch(branch)}
                            >
                              Switch Branch
                            </Button>
                          )}

                          {!isArchived ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={<Archive size={13} />}
                              onClick={() => handleArchive(branch)}
                              style={{ color: branch.isDefault ? "var(--text-muted)" : "var(--danger)" }}
                            >
                              Archive
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={<RotateCcw size={13} />}
                              onClick={() => handleRestore(branch)}
                            >
                              Restore
                            </Button>
                          )}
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
    </div>
  );
}
