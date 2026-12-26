import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BellPlus,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  FilePlus2,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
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
import { EnquiryForm } from "../components/EnquiryForm.jsx";
import {
  resolveApplicableActiveYear,
  resolveViewedYear,
} from "../utils/academicScope.js";
import {
  getEnquiryNumber,
  getEnquiryStatusMeta,
  getTodayIso,
  isEnquiryConverted,
  isFollowUpOverdue,
  isFollowUpToday,
} from "../utils/enquiryUtils.js";
import {
  getEnquiryLinks,
  saveEnquiryPrefill,
  subscribeDemoStoreChange,
} from "../data/demoApplicationStore.js";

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

  const [cardFilter, setCardFilter] = useState("ALL"); // ALL | TODAY | OVERDUE | INTERESTED | CONVERTED
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState(() => searchParams.get("from") || "");
  const [toDate, setToDate] = useState(() => searchParams.get("to") || "");
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Inline Edit Enquiry state
  const [editingItem, setEditingItem] = useState(null);

  // Follow-up modal
  const [followUpTarget, setFollowUpTarget] = useState(null);
  const [followUpForm, setFollowUpForm] = useState({
    followUpDate: "",
    followUpOwner: "",
    status: "FOLLOW_UP_PENDING",
    notes: "",
  });

  // View enquiry modal (includes history)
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

  // Sync URL date filters when arriving from New Enquiry summary cards
  useEffect(() => {
    const qFrom = searchParams.get("from") || "";
    const qTo = searchParams.get("to") || "";
    if (qFrom || qTo) {
      setFromDate(qFrom);
      setToDate(qTo);
    }
  }, [searchParams]);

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

  const todayIso = useMemo(() => getTodayIso(), []);

  // All enquiries in active branch + viewed academic year (before card/search filters)
  const baseScopedEnquiries = useMemo(() => {
    if (!viewedYear) return [];
    return enquiries.filter((item) => {
      if (item.academicYearId !== viewedYear.id) return false;
      if (item.branchId && item.branchId !== "ALL" && item.branchId !== branchId) return false;
      return true;
    });
  }, [enquiries, viewedYear, branchId]);

  // Dynamic counts for the 5 clickable summary cards
  const cardCounts = useMemo(() => {
    const total = baseScopedEnquiries.length;
    const today = baseScopedEnquiries.filter((e) => isFollowUpToday(e, todayIso)).length;
    const overdue = baseScopedEnquiries.filter((e) => isFollowUpOverdue(e, todayIso)).length;
    const interested = baseScopedEnquiries.filter(
      (e) => !isEnquiryConverted(e) && e.status === "INTERESTED"
    ).length;
    const converted = baseScopedEnquiries.filter((e) => isEnquiryConverted(e)).length;
    return { total, today, overdue, interested, converted };
  }, [baseScopedEnquiries, todayIso]);

  const scopedEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return baseScopedEnquiries.filter((item, idx) => {
      if (cardFilter === "TODAY" && !isFollowUpToday(item, todayIso)) return false;
      if (cardFilter === "OVERDUE" && !isFollowUpOverdue(item, todayIso)) return false;
      if (cardFilter === "INTERESTED" && (isEnquiryConverted(item) || item.status !== "INTERESTED")) return false;
      if (cardFilter === "CONVERTED" && !isEnquiryConverted(item)) return false;

      if (fromDate && (item.createdAt || "") < fromDate) return false;
      if (toDate && (item.createdAt || "") > toDate) return false;
      if (classFilter && item.classId !== classFilter) {
        const clsObj = classes.find((c) => c.id === classFilter);
        if (!clsObj || item.className !== (clsObj.className || clsObj.name)) return false;
      }
      if (statusFilter) {
        if (statusFilter === "CONVERTED") {
          if (!isEnquiryConverted(item)) return false;
        } else if (isEnquiryConverted(item) || item.status !== statusFilter) {
          return false;
        }
      }
      if (overdueOnly && !isFollowUpOverdue(item, todayIso)) return false;
      if (!q) return true;
      const enqNo = getEnquiryNumber(item, idx).toLowerCase();
      return (
        item.applicantName.toLowerCase().includes(q) ||
        item.guardianName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        enqNo.includes(q)
      );
    });
  }, [baseScopedEnquiries, cardFilter, fromDate, toDate, classFilter, statusFilter, overdueOnly, search, todayIso, classes]);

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

  function handleSaveEdit(payload) {
    if (!editingItem) return false;
    onUpdateEnquiries((prev) =>
      prev.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              ...payload,
              history: [
                {
                  date: todayIso,
                  action: "Enquiry Updated",
                  note: "Details updated from Manage Enquiries.",
                },
                ...(item.history || []),
              ],
            }
          : item
      )
    );
    showToast(`Enquiry for ${payload.applicantName} updated.`);
    setEditingItem(null);
    return true;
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
              lastFollowUpDate: todayIso,
              status: followUpForm.status,
              notes: followUpForm.notes.trim(),
              history: [
                {
                  date: todayIso,
                  action: `Follow-up (${followUpForm.status.replaceAll("_", " ")})`,
                  note: followUpForm.notes.trim() || `Next follow-up: ${followUpForm.followUpDate || "—"}`,
                },
                ...(item.history || []),
              ],
            }
          : item
      )
    );
    showToast(`Follow-up updated for ${followUpTarget.applicantName}.`);
    setFollowUpTarget(null);
  }

  function handleConvert(item) {
    if (isEnquiryConverted(item)) {
      showToast("This enquiry has already been converted to an application.", "error");
      return;
    }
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
          ? {
              ...e,
              status: "FOLLOW_UP_PENDING",
              lastFollowUpDate: todayIso,
              notes: `${e.notes ? `${e.notes} · ` : ""}Reopened: ${note.trim()}`,
              history: [
                { date: todayIso, action: "Enquiry Reopened", note: note.trim() },
                ...(e.history || []),
              ],
            }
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

  function clearDateFilter() {
    setFromDate("");
    setToDate("");
    setSearchParams({}, { replace: true });
  }

  const summaryCards = [
    {
      id: "ALL",
      label: "Total Enquiries",
      value: cardCounts.total,
      sub: "Show all",
      bg: "var(--primary-soft)",
      color: "var(--primary)",
      borderColor: "var(--primary)",
      Icon: Users,
    },
    {
      id: "TODAY",
      label: "Follow-ups Today",
      value: cardCounts.today,
      sub: "Due today",
      bg: "var(--indigo-bg)",
      color: "var(--indigo)",
      borderColor: "var(--indigo)",
      Icon: CalendarClock,
    },
    {
      id: "OVERDUE",
      label: "Overdue Follow-ups",
      value: cardCounts.overdue,
      sub: "Needs action",
      bg: "var(--danger-bg)",
      color: "var(--danger)",
      borderColor: "var(--danger)",
      Icon: AlertCircle,
    },
    {
      id: "INTERESTED",
      label: "Interested",
      value: cardCounts.interested,
      sub: "Ready to convert",
      bg: "var(--purple-bg)",
      color: "var(--purple)",
      borderColor: "var(--purple)",
      Icon: Sparkles,
    },
    {
      id: "CONVERTED",
      label: "Converted",
      value: cardCounts.converted,
      sub: "Application linked",
      bg: "var(--success-bg)",
      color: "var(--success)",
      borderColor: "var(--success)",
      Icon: CheckCircle2,
    },
  ];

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
          <Button variant="primary" size="md" icon={<Plus size={15} />} onClick={() => navigate("/workspace/enquiries/new")}>
            New Enquiry
          </Button>
        </div>
      </div>

      {/* 5 Clickable Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: 12,
        }}
      >
        {summaryCards.map(({ id, label, value, sub, bg, color, borderColor, Icon }) => {
          const isSelected = cardFilter === id;
          return (
            <button
              key={id}
              type="button"
              className="ps-kpi-card clickable"
              onClick={() => setCardFilter(id)}
              style={{
                borderColor: isSelected ? borderColor : "var(--border)",
                boxShadow: isSelected ? `0 0 0 2px ${bg}, var(--shadow-md)` : "var(--shadow-sm)",
                background: isSelected ? "#F8FBFF" : "#ffffff",
              }}
            >
              <div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, margin: "4px 0", color: "var(--heading)" }}>{value}</div>
                <div style={{ fontSize: 12, color, fontWeight: 600 }}>{sub}</div>
              </div>
              <div className="ps-kpi-icon" style={{ background: bg, color, width: 38, height: 38 }}>
                <Icon size={18} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Inline Edit Enquiry Card (shown when editing) */}
      {editingItem && (
        <section
          className="ps-card"
          style={{ background: "var(--primary-soft)", border: "1px solid var(--primary-light)" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <strong style={{ fontSize: 15.5, color: "var(--heading)" }}>
              Edit Enquiry — {editingItem.applicantName}
            </strong>
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              aria-label="Close edit form"
              style={{ border: 0, background: "transparent", color: "var(--heading)", cursor: "pointer", display: "grid", placeItems: "center" }}
            >
              <X size={16} />
            </button>
          </div>
          <EnquiryForm
            classes={classes}
            initialValues={editingItem}
            activeSchoolName={activeSchool?.name || "Greenwood Public School"}
            activeBranchName={activeBranch?.name || "Main Campus"}
            activeYearName={viewedYear?.name || ""}
            isEditing
            onSave={handleSaveEdit}
            onCancel={() => setEditingItem(null)}
          />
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
              placeholder="Search student, guardian, mobile or enquiry no..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} style={{ width: 155 }}>
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.className || c.name}</option>
            ))}
          </Select>

          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 180 }}>
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="FOLLOW_UP_PENDING">Follow-up pending</option>
            <option value="INTERESTED">Interested</option>
            <option value="CONVERTED">Converted</option>
            <option value="NOT_INTERESTED">Not interested</option>
          </Select>

          <Checkbox
            id="enq-overdue-check"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
            label="Overdue follow-ups"
          />

          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={clearDateFilter}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 10px",
                borderRadius: 999,
                border: "1px solid var(--primary-light)",
                background: "var(--primary-soft)",
                color: "var(--primary)",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <span>Date: {fromDate || "…"} → {toDate || "…"}</span>
              <X size={13} />
            </button>
          )}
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
              No enquiries match
            </h3>
            <p style={{ margin: "0 auto 16px", maxWidth: 400, fontSize: 14, color: "var(--text-secondary)" }}>
              No enquiries match the selected filters for {activeBranch?.name} · {viewedYear?.name}.
            </p>
            <Button variant="primary" icon={<Plus size={15} />} onClick={() => navigate("/workspace/enquiries/new")}>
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
                {scopedEnquiries.map((item, idx) => {
                  const meta = getEnquiryStatusMeta(item);
                  const overdue = isFollowUpOverdue(item, todayIso);
                  const dueToday = isFollowUpToday(item, todayIso);
                  const converted = isEnquiryConverted(item);
                  return (
                    <tr key={item.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ display: "block", color: "var(--heading)" }}>{item.applicantName}</strong>
                        <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                          {getEnquiryNumber(item, idx)} · {item.source} · {item.createdAt}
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
                            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                              <span style={{ fontWeight: 600, color: overdue ? "var(--danger)" : dueToday ? "var(--indigo)" : "var(--heading)" }}>
                                {item.followUpDate}
                              </span>
                              {overdue && <StatusBadge tone="red">Overdue</StatusBadge>}
                              {dueToday && <StatusBadge tone="indigo">Today</StatusBadge>}
                            </div>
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
                          {!converted && item.status !== "NOT_INTERESTED" && (
                            <Button
                              size="sm"
                              variant="soft"
                              icon={item.followUpDate ? <CalendarClock size={13} /> : <BellPlus size={13} />}
                              onClick={() => openFollowUpModal(item)}
                            >
                              Follow-up
                            </Button>
                          )}
                          {!converted && item.status !== "NOT_INTERESTED" && (
                            <>
                              <Button size="sm" variant="ghost" icon={<Edit3 size={13} />} onClick={() => setEditingItem(item)}>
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
              <FormField label="Next Follow-up Date">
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
              <FormField label="Remarks / Follow-up Note">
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

      {/* View Enquiry Modal (with History) */}
      {viewTarget && (
        <div className="ps-backdrop" role="dialog" aria-modal="true">
          <div className="ps-modal" style={{ maxWidth: 680, width: "92vw", maxHeight: "88vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: "var(--heading)" }}>
                Enquiry Details — {viewTarget.applicantName}
              </h3>
              <Button size="sm" variant="ghost" onClick={() => setViewTarget(null)} icon={<X size={15} />} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, fontSize: 13.5 }}>
              <div><strong>Enquiry No:</strong> {getEnquiryNumber(viewTarget)}</div>
              <div><strong>Student:</strong> {viewTarget.applicantName}</div>
              <div><strong>Class:</strong> {viewTarget.className}</div>
              <div><strong>Academic Year:</strong> {viewedYear?.name}</div>
              <div><strong>Branch:</strong> {activeBranch?.name}</div>
              <div><strong>Date of Birth:</strong> {viewTarget.dateOfBirth || "—"}</div>
              <div><strong>Gender:</strong> {viewTarget.gender || "—"}</div>
              <div><strong>Last School:</strong> {viewTarget.lastSchool || "—"}</div>
              <div><strong>Last School Board:</strong> {viewTarget.lastSchoolBoard || "—"}</div>
              <div><strong>Aadhaar Card:</strong> {viewTarget.childHasAadhaar || "—"}</div>
              <div><strong>Source:</strong> {viewTarget.source || "—"}</div>
              <div><strong>Email:</strong> {viewTarget.email || "—"}</div>
              <div style={{ gridColumn: "1 / -1" }}><strong>Residential Address:</strong> {viewTarget.residentialAddress || "—"}</div>
              <div style={{ gridColumn: "1 / -1", paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                <strong style={{ color: "var(--heading)" }}>Father’s Information</strong>
              </div>
              <div><strong>Name:</strong> {viewTarget.fatherName || (!viewTarget.motherName ? viewTarget.guardianName : "—") || "—"}</div>
              <div><strong>Contact:</strong> {viewTarget.fatherContact || (!viewTarget.motherContact ? viewTarget.phone : "—") || "—"}</div>
              <div><strong>Qualification:</strong> {viewTarget.fatherQualification || "—"}</div>
              <div><strong>Occupation:</strong> {viewTarget.fatherOccupation || "—"}</div>
              <div style={{ gridColumn: "1 / -1" }}><strong>Office Address:</strong> {viewTarget.fatherOfficeAddress || "—"}</div>
              <div style={{ gridColumn: "1 / -1", paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                <strong style={{ color: "var(--heading)" }}>Mother’s Information</strong>
              </div>
              <div><strong>Name:</strong> {viewTarget.motherName || "—"}</div>
              <div><strong>Contact:</strong> {viewTarget.motherContact || "—"}</div>
              <div><strong>Qualification:</strong> {viewTarget.motherQualification || "—"}</div>
              <div><strong>Occupation:</strong> {viewTarget.motherOccupation || "—"}</div>
              <div style={{ gridColumn: "1 / -1" }}><strong>Office Address:</strong> {viewTarget.motherOfficeAddress || "—"}</div>
              {viewTarget.parentSignature && (
                <div style={{ gridColumn: "1 / -1", paddingTop: 8, borderTop: "1px solid var(--border)" }}>
                  <strong>Parent / Guardian Signature:</strong> {viewTarget.parentSignature}
                </div>
              )}
              {viewTarget.notes && (
                <div style={{ gridColumn: "1 / -1" }}><strong>Remarks:</strong> {viewTarget.notes}</div>
              )}
              {Array.isArray(viewTarget.history) && viewTarget.history.length > 0 && (
                <div style={{ gridColumn: "1 / -1", marginTop: 8, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
                  <strong style={{ display: "block", marginBottom: 6, color: "var(--heading)" }}>History</strong>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {viewTarget.history.map((h, i) => (
                      <div key={i} style={{ fontSize: 12.5, padding: "6px 9px", borderRadius: 7, background: "var(--surface-secondary)", border: "1px solid var(--border)" }}>
                        <strong>{h.action}</strong> · <span style={{ color: "var(--text-secondary)" }}>{h.date}</span>
                        {h.note && <div style={{ color: "var(--text-secondary)", marginTop: 2 }}>{h.note}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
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
