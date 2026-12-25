import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BellPlus,
  CalendarClock,
  ClipboardList,
  Edit3,
  Eye,
  FilePlus2,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UsersRound,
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
import {
  resolveApplicableActiveYear,
  resolveViewedYear,
} from "../utils/academicScope.js";
import {
  getEnquiryLinks,
  saveEnquiryPrefill,
  subscribeDemoStoreChange,
} from "../data/demoApplicationStore.js";

const STATUS_META = {
  NEW: { label: "New", tone: "blue" },
  FOLLOW_UP_PENDING: { label: "Follow-up pending", tone: "amber" },
  INTERESTED: { label: "Interested", tone: "indigo" },
  NOT_INTERESTED: { label: "Not interested", tone: "red" },
  LINKED: { label: "Application linked", tone: "success" },
};

const EMPTY_FORM = {
  applicantName: "",
  classId: "",
  guardianName: "",
  phone: "",
  email: "",
  source: "Walk-in",
  notes: "",
};

export default function EnquiriesPage({
  activeSchool,
  activeBranch,
  academicYears = [],
  selectedYear,
  classes = [],
  enquiries = [],
  onUpdateEnquiries,
}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { confirm, prompt } = useDialog();

  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Collapsible Add/Edit Enquiry form
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  // Follow-up modal
  const [followUpTarget, setFollowUpTarget] = useState(null);
  const [followUpForm, setFollowUpForm] = useState({
    followUpDate: "",
    followUpOwner: "",
    status: "FOLLOW_UP_PENDING",
    notes: "",
  });

  // View enquiry form modal
  const [viewTarget, setViewTarget] = useState(null);

  const showToast = (msg, tone = "success") => {
    setToastTone(tone);
    setToast(msg);
  };

  const branchId = activeBranch?.id || "main-campus";
  const applicableActiveYear = useMemo(
    () => resolveApplicableActiveYear(academicYears, branchId),
    [academicYears, branchId]
  );
  const viewedYear = useMemo(
    () => resolveViewedYear(academicYears, selectedYear?.id, branchId),
    [academicYears, selectedYear?.id, branchId]
  );

  // Open new enquiry form automatically when navigated from Dashboard (+ New Enquiry -> ?new=1)
  useEffect(() => {
    if (searchParams.get("new") === "1" && applicableActiveYear) {
      setEditingId(null);
      setForm({ ...EMPTY_FORM, classId: classes[0]?.id || "" });
      setErrors({});
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, applicableActiveYear, classes, setSearchParams]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const scopedEnquiries = useMemo(() => {
    if (!viewedYear) return [];
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (item.academicYearId !== viewedYear.id) return false;
      if (item.branchId && item.branchId !== "ALL" && item.branchId !== branchId) return false;
      if (classFilter && item.classId !== classFilter) return false;
      if (statusFilter && item.status !== statusFilter) return false;
      if (overdueOnly) {
        if (!item.followUpDate || item.followUpDate >= todayIso || item.status === "NOT_INTERESTED" || item.applicationId) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.applicantName.toLowerCase().includes(q) ||
        item.guardianName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q)
      );
    });
  }, [enquiries, viewedYear, branchId, classFilter, statusFilter, overdueOnly, search, todayIso]);

  // Genuine missing active academic year guard
  if (!applicableActiveYear) {
    return (
      <div className="ps-card" style={{ textAlign: "center", padding: "48px 24px" }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: "var(--primary-soft)",
            color: "var(--primary)",
            display: "grid",
            placeItems: "center",
            margin: "0 auto 14px",
          }}
        >
          <ClipboardList size={22} />
        </div>
        <h2 style={{ margin: "0 0 6px", fontSize: 19, fontWeight: 700, color: "var(--heading)" }}>
          Add an academic year
        </h2>
        <p style={{ margin: "0 auto 18px", maxWidth: 420, fontSize: 14, color: "var(--text-secondary)" }}>
          Create and activate an academic year for {activeBranch?.name || "this branch"} before opening its admission queue.
        </p>
        <Button variant="primary" icon={<ArrowRight size={15} />} onClick={() => navigate("/workspace/academic-years")}>
          Go to Academic Years
        </Button>
      </div>
    );
  }

  function openNewForm() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, classId: classes[0]?.id || "" });
    setErrors({});
    setFormOpen(true);
  }

  function openEditForm(item) {
    setEditingId(item.id);
    setForm({
      applicantName: item.applicantName,
      classId: item.classId,
      guardianName: item.guardianName,
      phone: item.phone,
      email: item.email || "",
      source: item.source || "Walk-in",
      notes: item.notes || "",
    });
    setErrors({});
    setFormOpen(true);
  }

  function handleSaveEnquiry(e) {
    e.preventDefault();
    const errs = {};
    if (!form.applicantName.trim()) errs.applicantName = "Student name is required.";
    if (!form.classId) errs.classId = "Class is required.";
    if (!form.guardianName.trim()) errs.guardianName = "Guardian name is required.";
    if (!/^\d{10}$/.test(form.phone.trim())) errs.phone = "Enter a valid 10-digit mobile number.";
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const clsObj = classes.find((c) => c.id === form.classId);
    const className = clsObj?.className || clsObj?.name || "Class 1";

    if (editingId) {
      onUpdateEnquiries((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                applicantName: form.applicantName.trim(),
                classId: form.classId,
                className,
                guardianName: form.guardianName.trim(),
                phone: form.phone.trim(),
                email: form.email.trim(),
                source: form.source,
                notes: form.notes.trim(),
              }
            : item
        )
      );
      showToast(`Enquiry for ${form.applicantName.trim()} updated.`);
    } else {
      const newEnquiry = {
        id: `enq-${Date.now()}`,
        applicantName: form.applicantName.trim(),
        classId: form.classId,
        className,
        branchId,
        academicYearId: viewedYear.id,
        guardianName: form.guardianName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        source: form.source,
        status: "NEW",
        followUpDate: "",
        followUpOwner: "",
        notes: form.notes.trim(),
        createdAt: todayIso,
        applicationId: null,
      };
      onUpdateEnquiries((prev) => [newEnquiry, ...prev]);
      showToast(`Enquiry for ${newEnquiry.applicantName} captured.`);
    }

    setFormOpen(false);
    setEditingId(null);
    setErrors({});
  }

  function openFollowUpModal(item) {
    setFollowUpTarget(item);
    setFollowUpForm({
      followUpDate: item.followUpDate || todayIso,
      followUpOwner: item.followUpOwner || "Meera Kulkarni",
      status: item.status === "NEW" ? "FOLLOW_UP_PENDING" : item.status,
      notes: item.notes || "",
    });
  }

  function saveFollowUp(e) {
    e.preventDefault();
    if (!followUpTarget) return;
    onUpdateEnquiries((prev) =>
      prev.map((item) =>
        item.id === followUpTarget.id
          ? {
              ...item,
              followUpDate: followUpForm.followUpDate,
              followUpOwner: followUpForm.followUpOwner.trim() || "Admission Staff",
              status: followUpForm.status,
              notes: followUpForm.notes.trim(),
            }
          : item
      )
    );
    showToast(`Follow-up updated for ${followUpTarget.applicantName}.`);
    setFollowUpTarget(null);
  }

  // Sync enquiries linked by offline registration completed in a new tab
  useEffect(() => {
    const syncLinks = () => {
      const links = getEnquiryLinks();
      if (!links || Object.keys(links).length === 0) return;
      onUpdateEnquiries((prev) => {
        let changed = false;
        const next = prev.map((e) => {
          if (!e.applicationId && links[e.id]) {
            changed = true;
            return { ...e, applicationId: links[e.id] };
          }
          return e;
        });
        return changed ? next : prev;
      });
    };
    syncLinks();
    return subscribeDemoStoreChange(syncLinks);
  }, [onUpdateEnquiries]);

  function handleConvert(item) {
    if (item.status !== "INTERESTED") {
      showToast("Only Interested enquiries can be converted to admission.", "error");
      return;
    }
    saveEnquiryPrefill({
      ...item,
      branchId: item.branchId || branchId,
      academicYearId: item.academicYearId || viewedYear?.id || "",
    });
    window.open(
      `/register-student?from=workspace&enquiryId=${encodeURIComponent(item.id)}`,
      "_blank"
    );
    showToast(`Opened registration form for ${item.applicantName} in a new tab with enquiry details pre-filled.`);
  }

  async function handleReopen(item) {
    const note = await prompt({
      title: `Reopen enquiry — ${item.applicantName}`,
      label: "Reason for reopening",
      placeholder: "Note explaining why the parent is interested again",
      multiline: true,
      confirmLabel: "Reopen Enquiry",
    });
    if (!note?.trim()) return;
    onUpdateEnquiries((prev) =>
      prev.map((e) =>
        e.id === item.id
          ? { ...e, status: "FOLLOW_UP_PENDING", notes: `${e.notes ? `${e.notes} · ` : ""}Reopened: ${note.trim()}` }
          : e
      )
    );
    showToast(`Enquiry for ${item.applicantName} reopened.`);
  }

  async function handleDelete(item) {
    const ok = await confirm({
      title: `Delete enquiry for ${item.applicantName}?`,
      message: "This unlinked enquiry will be removed from the current session.",
      confirmLabel: "Delete Enquiry",
      tone: "danger",
    });
    if (!ok) return;
    onUpdateEnquiries((prev) => prev.filter((e) => e.id !== item.id));
    showToast(`Enquiry for ${item.applicantName} deleted.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Enquiries &amp; Follow-ups
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, fontSize: 13, color: "var(--text-secondary)", flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <MapPin size={13} style={{ color: "var(--primary)" }} />
              <strong>{activeBranch?.name || "Main Campus"}</strong>
            </span>
            <span>·</span>
            <span>Academic Year: <strong>{viewedYear?.name}</strong></span>
            {viewedYear?.id !== applicableActiveYear.id && (
              <StatusBadge tone="amber">Viewing non-active year (Active: {applicableActiveYear.name})</StatusBadge>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Button
            variant="secondary"
            size="md"
            icon={<ArrowRight size={14} />}
            onClick={() => window.open(`/apply/${encodeURIComponent(activeSchool?.slug || "greenwood-public")}`, "_blank", "noopener,noreferrer")}
          >
            Open Public Form
          </Button>
          <Button variant="primary" size="md" icon={<Plus size={15} />} onClick={openNewForm}>
            New Enquiry
          </Button>
        </div>
      </div>

      {/* Collapsible New / Edit Enquiry Form */}
      {formOpen && (
        <section
          className="ps-card"
          style={{ background: "var(--primary-soft)", border: "1px solid var(--primary-light)" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <strong style={{ fontSize: 15.5, color: "var(--heading)" }}>
              {editingId ? "Edit Enquiry" : "New Admission Enquiry"}
            </strong>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close enquiry form"
              style={{ border: 0, background: "transparent", color: "var(--heading)", cursor: "pointer", display: "grid", placeItems: "center" }}
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSaveEnquiry} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
              <FormField label="Student Name" required error={errors.applicantName}>
                <Input
                  value={form.applicantName}
                  invalid={Boolean(errors.applicantName)}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, applicantName: e.target.value }));
                    if (errors.applicantName) setErrors((p) => ({ ...p, applicantName: "" }));
                  }}
                  placeholder="e.g. Aarav Kulkarni"
                />
              </FormField>

              <FormField label="Class Applied For" required error={errors.classId}>
                <Select
                  value={form.classId}
                  invalid={Boolean(errors.classId)}
                  onChange={(e) => setForm((p) => ({ ...p, classId: e.target.value }))}
                >
                  <option value="">Select class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.className || c.name}</option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Guardian Name" required error={errors.guardianName}>
                <Input
                  value={form.guardianName}
                  invalid={Boolean(errors.guardianName)}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, guardianName: e.target.value }));
                    if (errors.guardianName) setErrors((p) => ({ ...p, guardianName: "" }));
                  }}
                  placeholder="e.g. Rajesh Kulkarni"
                />
              </FormField>

              <FormField label="Mobile Number" required error={errors.phone}>
                <Input
                  maxLength={10}
                  value={form.phone}
                  invalid={Boolean(errors.phone)}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }));
                    if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
                  }}
                  placeholder="10-digit mobile"
                />
              </FormField>

              <FormField label="Email Address">
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="parent@example.com"
                />
              </FormField>

              <FormField label="Enquiry Source">
                <Select value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}>
                  <option value="Walk-in">Walk-in</option>
                  <option value="Phone">Phone</option>
                  <option value="Website">Website</option>
                  <option value="Referral">Referral</option>
                  <option value="Social Media">Social Media</option>
                </Select>
              </FormField>
            </div>

            <FormField label="Notes">
              <Input
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Optional admission notes or parent questions"
              />
            </FormField>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 10, borderTop: "1px solid var(--primary-light)" }}>
              <Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary" icon={<Save size={15} />}>
                {editingId ? "Update Enquiry" : "Save Enquiry"}
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filters */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ position: "relative", flex: "1 1 220px" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, guardian, or mobile..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} style={{ width: 160 }}>
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.className || c.name}</option>
            ))}
          </Select>

          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 185 }}>
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="FOLLOW_UP_PENDING">Follow-up pending</option>
            <option value="INTERESTED">Interested</option>
            <option value="NOT_INTERESTED">Not interested</option>
          </Select>

          <Checkbox
            id="enq-overdue-check"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
            label="Overdue follow-ups"
          />
        </div>
      </section>

      {/* Enquiries Table or Empty State */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        {scopedEnquiries.length === 0 ? (
          <div style={{ padding: "42px 24px", textAlign: "center" }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "var(--primary-soft)",
                color: "var(--primary)",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 12px",
              }}
            >
              <UsersRound size={20} />
            </div>
            <h3 style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>
              No enquiries yet
            </h3>
            <p style={{ margin: "0 auto 16px", maxWidth: 400, fontSize: 14, color: "var(--text-secondary)" }}>
              No enquiries match {activeBranch?.name} · {viewedYear?.name}. Capture a new enquiry to begin follow-ups.
            </p>
            <Button variant="primary" icon={<Plus size={15} />} onClick={openNewForm}>
              New Enquiry
            </Button>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Applicant</th>
                  <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Class</th>
                  <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Guardian / Contact</th>
                  <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Follow-up</th>
                  <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Status</th>
                  <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {scopedEnquiries.map((item) => {
                  const meta = item.applicationId
                    ? STATUS_META.LINKED
                    : STATUS_META[item.status] || STATUS_META.NEW;
                  return (
                    <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ display: "block", color: "var(--heading)" }}>{item.applicantName}</strong>
                        <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                          {item.source} · {item.createdAt}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{item.className}</td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 500 }}>{item.guardianName}</div>
                        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{item.phone}</div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        {item.followUpDate ? (
                          <div>
                            <div style={{ fontWeight: 600, color: "var(--heading)" }}>{item.followUpDate}</div>
                            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{item.followUpOwner}</div>
                          </div>
                        ) : (
                          <span style={{ color: "var(--text-muted)", fontSize: 13 }}>None scheduled</span>
                        )}
                      </td>
                      <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <Button size="sm" variant="ghost" icon={<Eye size={13} />} onClick={() => setViewTarget(item)}>
                            View
                          </Button>
                          {item.status !== "NOT_INTERESTED" && (
                            <Button
                              size="sm"
                              variant="soft"
                              icon={item.followUpDate ? <CalendarClock size={13} /> : <BellPlus size={13} />}
                              onClick={() => openFollowUpModal(item)}
                            >
                              Follow-up
                            </Button>
                          )}
                          {!item.applicationId && item.status !== "NOT_INTERESTED" && (
                            <>
                              <Button size="sm" variant="ghost" icon={<Edit3 size={13} />} onClick={() => openEditForm(item)}>
                                Edit
                              </Button>
                              {item.status === "INTERESTED" && (
                                <Button size="sm" variant="primary" icon={<FilePlus2 size={13} />} onClick={() => handleConvert(item)}>
                                  Convert to Admission
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                icon={<Trash2 size={13} />}
                                onClick={() => handleDelete(item)}
                                style={{ color: "var(--danger)" }}
                              />
                            </>
                          )}
                          {item.status === "NOT_INTERESTED" && (
                            <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={() => handleReopen(item)}>
                              Reopen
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
        )}
      </section>

      {/* Follow-up Modal */}
      {followUpTarget && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--heading)" }}>
                Follow-up — {followUpTarget.applicantName}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setFollowUpTarget(null)} icon={<X size={15} />} />
            </div>
            <form onSubmit={saveFollowUp} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <FormField label="Status">
                <Select
                  value={followUpForm.status}
                  onChange={(e) => setFollowUpForm((p) => ({ ...p, status: e.target.value }))}
                >
                  <option value="FOLLOW_UP_PENDING">Follow-up pending</option>
                  <option value="INTERESTED">Interested</option>
                  <option value="NOT_INTERESTED">Not interested</option>
                </Select>
              </FormField>
              <FormField label="Follow-up Date">
                <Input
                  type="date"
                  value={followUpForm.followUpDate}
                  onChange={(e) => setFollowUpForm((p) => ({ ...p, followUpDate: e.target.value }))}
                />
              </FormField>
              <FormField label="Assigned Staff">
                <Input
                  value={followUpForm.followUpOwner}
                  onChange={(e) => setFollowUpForm((p) => ({ ...p, followUpOwner: e.target.value }))}
                />
              </FormField>
              <FormField label="Follow-up Note">
                <Input
                  value={followUpForm.notes}
                  onChange={(e) => setFollowUpForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </FormField>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 6 }}>
                <Button variant="ghost" onClick={() => setFollowUpTarget(null)}>Cancel</Button>
                <Button type="submit" variant="primary">Save Follow-up</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Enquiry Modal */}
      {viewTarget && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--heading)" }}>
                Enquiry Details — {viewTarget.applicantName}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setViewTarget(null)} icon={<X size={15} />} />
            </div>
            <div style={{ display: "grid", gap: 10, fontSize: 14 }}>
              <div><strong>Student:</strong> {viewTarget.applicantName}</div>
              <div><strong>Class:</strong> {viewTarget.className}</div>
              <div><strong>Academic Year:</strong> {viewedYear?.name}</div>
              <div><strong>Branch:</strong> {activeBranch?.name}</div>
              <div><strong>Guardian:</strong> {viewTarget.guardianName} ({viewTarget.phone})</div>
              <div><strong>Source:</strong> {viewTarget.source}</div>
              <div><strong>Notes:</strong> {viewTarget.notes || "—"}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
              <Button variant="primary" onClick={() => setViewTarget(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
