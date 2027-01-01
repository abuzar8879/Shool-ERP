import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpDown,
  Briefcase,
  CalendarDays,
  GraduationCap,
  Info,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  UserRoundPlus,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  FormField,
  Input,
  Select,
  StatusBadge,
  Textarea,
  ToastNotification,
  useDialog,
} from "../../components/ui/index.js";
import {
  CATEGORY_STYLES,
  formatDisplayDate,
  useEventsStore,
} from "../../data/eventCalendarStore.js";
import {
  DEMO_DEPARTMENTS,
  DEMO_EVENT_STAFF,
  DEMO_EVENT_STUDENTS,
  PARTICIPATION_TYPES,
  REGISTRATION_STATUSES,
  REG_STATUS_STYLES,
  getRegistrationOptionsForEvent,
  registrationActions,
  useEventRegistrationsStore,
} from "../../data/eventPhase2Store.js";

const PAGE_SIZE = 8;

export default function EventRegistrationPage({
  initialEventFilter = "",
  academicYears = [],
  classes = [],
}) {
  const events = useEventsStore();
  const registrations = useEventRegistrationsStore();
  const { confirm } = useDialog();

  const [mode, setMode] = useState("list"); // list | add
  const [toast, setToast] = useState("");
  const [toastTone, setToastTone] = useState("success");

  // List Filters
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState(initialEventFilter);
  const [personTypeFilter, setPersonTypeFilter] = useState(""); // "" | Student | Staff
  const [yearFilter, setYearFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("registrationDate");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);

  // Add Form State
  const [formEventId, setFormEventId] = useState(initialEventFilter || "");
  const [formYearId, setFormYearId] = useState("");
  const [personType, setPersonType] = useState("Student"); // Student | Staff
  const [subMode, setSubMode] = useState("Individual Student"); // Individual Student | Entire Class | Individual Staff | All Staff
  const [studentQuery, setStudentQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDropOpen, setStudentDropOpen] = useState(false);
  const [formClass, setFormClass] = useState("");
  const [formSection, setFormSection] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [formDepartment, setFormDepartment] = useState("");
  const [participationType, setParticipationType] = useState("Participant");
  const [remarks, setRemarks] = useState("");
  const [formError, setFormError] = useState("");

  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const selectedEvent = formEventId ? eventById.get(formEventId) : null;
  const selectedEventCat = selectedEvent ? CATEGORY_STYLES[selectedEvent.category] : null;
  const eventRules = useMemo(() => getRegistrationOptionsForEvent(selectedEvent), [selectedEvent]);

  const yearOptions = useMemo(
    () =>
      (academicYears || [])
        .filter((y) => y && !y.isArchived)
        .map((y) => ({ id: y.id, name: y.name, isActive: Boolean(y.isActive) })),
    [academicYears]
  );

  const classOptions = useMemo(() => {
    const names = new Set();
    for (const c of classes || []) {
      if (!c || c.isArchived) continue;
      if (formYearId && mode === "add" && c.academicYearId && c.academicYearId !== formYearId) continue;
      const n = c.name || c.className;
      if (n) names.add(n);
    }
    if (names.size === 0) DEMO_EVENT_STUDENTS.forEach((s) => names.add(s.className));
    return [...names].sort();
  }, [classes, formYearId, mode]);

  const sectionOptions = useMemo(() => {
    const secs = new Set();
    for (const c of classes || []) {
      if (!c || c.isArchived) continue;
      if (formClass && (c.name || c.className) !== formClass) continue;
      (c.sections || []).forEach((s) => {
        const sn = s.name || s.sectionName;
        if (sn) secs.add(sn);
      });
    }
    if (secs.size === 0) {
      DEMO_EVENT_STUDENTS.forEach((s) => {
        if (!formClass || s.className === formClass) {
          if (s.section) secs.add(s.section);
        }
      });
    }
    return [...secs].sort();
  }, [classes, formClass]);

  const studentSuggestions = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return DEMO_EVENT_STUDENTS.filter((s) => {
      if (!q) return true;
      return `${s.name} ${s.admissionNo} ${s.className} ${s.section}`.toLowerCase().includes(q);
    });
  }, [studentQuery]);

  const filteredStaffOptions = useMemo(
    () =>
      DEMO_EVENT_STAFF.filter(
        (st) => !formDepartment || st.department === formDepartment
      ),
    [formDepartment]
  );

  function syncFormForEvent(nextEventId) {
    setFormEventId(nextEventId);
    setFormError("");
    setSelectedStudent(null);
    setSelectedStaffId("");
    const ev = eventById.get(nextEventId);
    const rules = getRegistrationOptionsForEvent(ev);
    if (!rules.required) return;
    if (rules.allowStaff && !rules.allowStudent) {
      setPersonType("Staff");
      setSubMode(rules.staffModes[0] || "Individual Staff");
    } else if (rules.allowStudent && !rules.allowStaff) {
      setPersonType("Student");
      setSubMode(rules.studentModes[0] || "Individual Student");
    } else {
      setPersonType("Student");
      setSubMode("Individual Student");
    }
  }

  function switchPersonType(nextType) {
    setPersonType(nextType);
    setFormError("");
    if (nextType === "Staff") {
      setSubMode(eventRules.staffModes[0] || "Individual Staff");
    } else {
      setSubMode(eventRules.studentModes[0] || "Individual Student");
    }
  }

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const yrName = yearFilter ? yearOptions.find((y) => y.id === yearFilter)?.name || "" : "";
    const rows = registrations.filter((r) => {
      const pType = r.personType || "Student";
      if (eventFilter && r.eventId !== eventFilter) return false;
      if (personTypeFilter && pType !== personTypeFilter) return false;
      if (yrName && r.academicYearName !== yrName && r.academicYearId !== yearFilter) return false;
      if (classFilter && pType === "Student" && r.className !== classFilter) return false;
      if (classFilter && pType !== "Student") return false;
      if (departmentFilter && pType === "Staff" && r.department !== departmentFilter) return false;
      if (departmentFilter && pType !== "Staff") return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (q) {
        const ev = eventById.get(r.eventId);
        const hay = `${r.id} ${r.personName || r.studentName} ${r.identifier || r.admissionNo || r.employeeId} ${pType} ${ev?.name || ""} ${r.className || ""} ${r.department || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    rows.sort((a, b) => {
      const av =
        sortBy === "eventName"
          ? eventById.get(a.eventId)?.name || ""
          : sortBy === "personName"
          ? a.personName || a.studentName || ""
          : String(a[sortBy] || "");
      const bv =
        sortBy === "eventName"
          ? eventById.get(b.eventId)?.name || ""
          : sortBy === "personName"
          ? b.personName || b.studentName || ""
          : String(b[sortBy] || "");
      const cmp = av.localeCompare(bv);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [registrations, search, eventFilter, personTypeFilter, yearFilter, yearOptions, classFilter, departmentFilter, statusFilter, sortBy, sortDir, eventById]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const summary = useMemo(() => {
    const scope = eventFilter ? registrations.filter((r) => r.eventId === eventFilter) : registrations;
    return {
      total: scope.length,
      students: scope.filter((r) => (r.personType || "Student") === "Student").length,
      staff: scope.filter((r) => r.personType === "Staff").length,
      attended: scope.filter((r) => r.status === "Attended").length,
      absent: scope.filter((r) => r.status === "Absent").length,
    };
  }, [registrations, eventFilter]);

  function notify(msg, tone = "success") {
    setToastTone(tone);
    setToast(msg);
  }

  function openAddForm() {
    const activeYr = yearOptions.find((y) => y.isActive) || yearOptions[0];
    setFormYearId(activeYr?.id || "");
    setFormClass("");
    setFormSection("");
    setFormDepartment("");
    setParticipationType("Participant");
    setRemarks("");
    setStudentQuery("");
    setSelectedStudent(null);
    setSelectedStaffId("");
    setFormError("");
    syncFormForEvent(eventFilter || "");
    setMode("add");
  }

  function toggleSort(col) {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setEventFilter("");
    setPersonTypeFilter("");
    setYearFilter("");
    setClassFilter("");
    setDepartmentFilter("");
    setStatusFilter("");
    setPage(1);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (!formEventId) {
      setFormError("Please select an Event.");
      return;
    }
    if (!eventRules.required) {
      setFormError("Registration is not required for this event.");
      return;
    }
    const yearName = yearOptions.find((y) => y.id === formYearId)?.name || "2026-2027";

    // STAFF FLOW
    if (personType === "Staff") {
      if (subMode === "Individual Staff") {
        const staff = DEMO_EVENT_STAFF.find((s) => s.id === selectedStaffId);
        if (!staff) {
          setFormError("Please select a staff member.");
          return;
        }
        const res = registrationActions.addIndividualStaff({
          eventId: formEventId,
          academicYearId: formYearId,
          academicYearName: yearName,
          staff,
          participationType,
          remarks,
        });
        if (!res.ok) {
          setFormError(res.error);
          return;
        }
        notify(`Registered ${staff.name} (Staff) for "${selectedEvent?.name}".`);
        setMode("list");
        return;
      }

      // All Staff
      const targetList = DEMO_EVENT_STAFF.filter(
        (s) => !formDepartment || s.department === formDepartment
      );
      const ok = await confirm({
        title: "Confirm All Staff Registration",
        message: `Register ${targetList.length} demo staff member(s)${formDepartment ? ` from ${formDepartment}` : ""} for "${selectedEvent?.name}"? Duplicates will be skipped automatically.`,
        confirmLabel: `Register ${targetList.length} Staff`,
      });
      if (!ok) return;
      const res = registrationActions.addAllStaff({
        eventId: formEventId,
        academicYearId: formYearId,
        academicYearName: yearName,
        department: formDepartment,
        participationType,
        remarks,
      });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      notify(`Registered ${res.addedCount} staff member(s)${res.skippedCount ? ` (${res.skippedCount} already registered skipped)` : ""}.`);
      setMode("list");
      return;
    }

    // STUDENT FLOW
    if (yearOptions.length > 0 && !formYearId) {
      setFormError("Please select an Academic Year.");
      return;
    }
    if (subMode === "Individual Student") {
      if (!selectedStudent) {
        setFormError("Please choose a student from the search suggestions.");
        return;
      }
      const res = registrationActions.addIndividual({
        eventId: formEventId,
        academicYearId: formYearId,
        academicYearName: yearName,
        student: selectedStudent,
        participationType,
        remarks,
      });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      notify(`Registered ${selectedStudent.name} for "${selectedEvent?.name}".`);
      setMode("list");
      return;
    }

    // Entire Class
    if (!formClass) {
      setFormError("Please select a Class.");
      return;
    }
    const count = DEMO_EVENT_STUDENTS.filter(
      (s) => s.className === formClass && (!formSection || s.section === formSection)
    ).length;
    if (count === 0) {
      setFormError(`No demo students found in ${formClass}${formSection ? ` · Sec ${formSection}` : ""}.`);
      return;
    }
    const ok = await confirm({
      title: "Confirm Entire Class Registration",
      message: `Register ${count} demo student(s) from ${formClass}${formSection ? ` (Section ${formSection})` : ""} for "${selectedEvent?.name}"? Duplicates will be skipped.`,
      confirmLabel: `Register ${count} Student(s)`,
    });
    if (!ok) return;
    const res = registrationActions.addEntireClass({
      eventId: formEventId,
      academicYearId: formYearId,
      academicYearName: yearName,
      className: formClass,
      section: formSection,
      participationType,
      remarks,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    notify(`Registered ${res.addedCount} student(s) from ${formClass}${formSection ? ` · ${formSection}` : ""}${res.skippedCount ? ` (${res.skippedCount} skipped)` : ""}.`);
    setMode("list");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} tone={toastTone} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#EEF2FF", color: "#4338CA", border: "1px solid #C7D2FE", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <UserRoundPlus size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Event Registration
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Register students or staff according to each event&apos;s audience and track attendance.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <button
            type="button"
            onClick={openAddForm}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
          >
            <Plus size={16} /> Add Registration
          </button>
        ) : (
          <Button variant="secondary" icon={<ArrowLeft size={15} />} onClick={() => setMode("list")}>
            Back to List
          </Button>
        )}
      </div>

      {/* LIST MODE */}
      {mode === "list" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(155px, 1fr))", gap: 12 }}>
            {[
              { label: "Total Registered", value: summary.total, color: "#2563EB" },
              { label: "Students", value: summary.students, color: "#4338CA" },
              { label: "Staff", value: summary.staff, color: "#0D9488" },
              { label: "Attended", value: summary.attended, color: "#16A34A" },
              { label: "Absent", value: summary.absent, color: "#D97706" },
            ].map((c) => (
              <div key={c.label} className="ps-card" style={{ padding: "14px 16px", borderTop: `3px solid ${c.color}` }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>{c.label}</div>
                <div style={{ fontSize: 25, fontWeight: 800, color: "var(--heading)", marginTop: 4 }}>{c.value}</div>
              </div>
            ))}
          </div>

          {/* Relevant Filters */}
          <section className="ps-card" style={{ padding: 14 }}>
            <div style={{ display: "flex", gap: 9, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ position: "relative", flex: "1 1 200px", maxWidth: 250 }}>
                <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Search ID, name, Adm/Emp ID..."
                  style={{ paddingLeft: 34 }}
                />
              </div>

              <Select value={eventFilter} onChange={(e) => { setEventFilter(e.target.value); setPage(1); }} style={{ width: 190 }}>
                <option value="">All Events</option>
                {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
              </Select>

              <Select
                value={personTypeFilter}
                onChange={(e) => {
                  const next = e.target.value;
                  setPersonTypeFilter(next);
                  if (next === "Staff") {
                    setClassFilter("");
                    setYearFilter("");
                  } else if (next === "Student") {
                    setDepartmentFilter("");
                  }
                  setPage(1);
                }}
                style={{ width: 135 }}
              >
                <option value="">All Types</option>
                <option value="Student">Student</option>
                <option value="Staff">Staff</option>
              </Select>

              {personTypeFilter !== "Staff" && (
                <>
                  <Select value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1); }} style={{ width: 145 }}>
                    <option value="">All Years</option>
                    {yearOptions.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}
                  </Select>
                  <Select value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }} style={{ width: 130 }}>
                    <option value="">All Classes</option>
                    {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </>
              )}

              {personTypeFilter !== "Student" && (
                <Select value={departmentFilter} onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1); }} style={{ width: 150 }}>
                  <option value="">All Depts</option>
                  {DEMO_DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </Select>
              )}

              <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} style={{ width: 138 }}>
                <option value="">All Statuses</option>
                {REGISTRATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>

              <Button size="sm" variant="secondary" icon={<RotateCcw size={13} />} onClick={clearFilters}>
                Reset
              </Button>
            </div>
          </section>

          {/* Table */}
          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 1020 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <SortTh label="REG ID" col="id" onSort={toggleSort} />
                    <SortTh label="EVENT NAME" col="eventName" onSort={toggleSort} />
                    <SortTh label="PERSON NAME" col="personName" onSort={toggleSort} />
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>PERSON TYPE</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>ADM / EMP ID</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>CLASS / DEPT</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>PARTICIPATION</th>
                    <SortTh label="STATUS" col="status" onSort={toggleSort} />
                    <th style={{ textAlign: "right", padding: "11px 12px", fontSize: 12, color: "var(--heading)" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.length === 0 ? (
                    <tr><td colSpan={9} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>No registrations found.</td></tr>
                  ) : (
                    pageRows.map((row) => {
                      const ev = eventById.get(row.eventId);
                      const pType = row.personType || "Student";
                      const st = REG_STATUS_STYLES[row.status] || REG_STATUS_STYLES.Registered;
                      const idCode = pType === "Staff" ? row.employeeId || row.identifier : row.admissionNo || row.identifier;
                      const groupLabel = pType === "Staff" ? row.department || "—" : `${row.className || "—"}${row.section ? ` · ${row.section}` : ""}`;
                      return (
                        <tr key={row.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "11px 12px", whiteSpace: "nowrap", fontSize: 12.5, fontWeight: 700, color: "var(--text-secondary)" }}>{row.id}</td>
                          <td style={{ padding: "11px 12px", minWidth: 165 }}><strong style={{ color: "var(--heading)" }}>{ev?.name || row.eventId}</strong></td>
                          <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}><strong style={{ color: "var(--heading)" }}>{row.personName || row.studentName}</strong></td>
                          <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>
                            <StatusBadge tone={pType === "Staff" ? "purple" : "blue"}>{pType}</StatusBadge>
                          </td>
                          <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{idCode || "—"}</td>
                          <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{groupLabel}</td>
                          <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}>{row.participationType}</td>
                          <td style={{ padding: "11px 12px", whiteSpace: "nowrap" }}><StatusBadge tone={st.tone}>{row.status}</StatusBadge></td>
                          <td style={{ padding: "11px 12px", textAlign: "right", whiteSpace: "nowrap" }}>
                            <Select
                              aria-label={`Status for ${row.personName || row.studentName}`}
                              value={row.status}
                              onChange={(e) => {
                                registrationActions.updateStatus(row.id, e.target.value);
                                notify(`Updated ${row.personName || row.studentName} to ${e.target.value}.`);
                              }}
                              style={{ width: 130, padding: "5px 8px", fontSize: 12.5 }}
                            >
                              {REGISTRATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </Select>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 13 }}>
              <span style={{ color: "var(--text-secondary)" }}>
                Showing <strong>{filteredRows.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}</strong>–
                <strong>{Math.min(safePage * PAGE_SIZE, filteredRows.length)}</strong> of <strong>{filteredRows.length}</strong>
              </span>
              <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                <Button size="sm" variant="secondary" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <span style={{ padding: "0 8px", fontWeight: 600 }}>Page {safePage} / {totalPages}</span>
                <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </div>
            </div>
          </section>
        </>
      )}

      {/* ADD REGISTRATION FORM */}
      {mode === "add" && (
        <section className="ps-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
            Add Event Registration
          </h2>

          {formError && (
            <div role="alert" style={{ padding: "10px 12px", marginBottom: 14, borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
              <FormField label="Select Event" required>
                <Select value={formEventId} onChange={(e) => syncFormForEvent(e.target.value)}>
                  <option value="">Choose an event...</option>
                  {events.filter((e) => e.status !== "Cancelled").map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.name} ({ev.targetAudience}{!ev.registrationRequired ? " · No Reg." : ""})
                    </option>
                  ))}
                </Select>
              </FormField>

              {personType === "Student" && (
                <FormField label="Academic Year" required>
                  <Select value={formYearId} onChange={(e) => setFormYearId(e.target.value)}>
                    <option value="">Select Academic Year</option>
                    {yearOptions.map((y) => (
                      <option key={y.id} value={y.id}>{y.name}{y.isActive ? " · Active" : ""}</option>
                    ))}
                  </Select>
                </FormField>
              )}

              {personType === "Staff" && yearOptions.length > 0 && (
                <FormField label="Academic Year (Optional)">
                  <Select value={formYearId} onChange={(e) => setFormYearId(e.target.value)}>
                    <option value="">Optional</option>
                    {yearOptions.map((y) => (
                      <option key={y.id} value={y.id}>{y.name}{y.isActive ? " · Active" : ""}</option>
                    ))}
                  </Select>
                </FormField>
              )}
            </div>

            {selectedEvent && (
              <div style={{ padding: "12px 14px", borderRadius: 10, background: selectedEventCat?.bg || "#EFF6FF", border: `1px solid ${selectedEventCat?.border || "#BFDBFE"}`, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", fontSize: 13.5 }}>
                <strong style={{ color: selectedEventCat?.text || "#1D4ED8" }}>{selectedEvent.category}</strong>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><CalendarDays size={14} /> {formatDisplayDate(selectedEvent.date)}</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><MapPin size={14} /> {selectedEvent.venue}</span>
                <StatusBadge tone={selectedEvent.targetAudience === "Staff" ? "purple" : "blue"}>
                  Audience: {selectedEvent.targetAudience}
                </StatusBadge>
              </div>
            )}

            {selectedEvent && !eventRules.required ? (
              <div style={{ padding: "14px 16px", borderRadius: 10, background: "#F8FAFC", border: "1px solid var(--border-strong)", color: "var(--heading)", display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}>
                <Info size={19} style={{ color: "#2563EB", flexShrink: 0 }} />
                <span><strong>Registration is not required for this event.</strong> Choose a different event that requires registration.</span>
              </div>
            ) : (
              <>
                {selectedEvent && eventRules.note && (
                  <div style={{ fontSize: 12.5, color: "#1E3A8A", background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 8, padding: "8px 12px" }}>
                    {eventRules.note}
                  </div>
                )}

                {/* Registration For: Student / Staff */}
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                    Registration For <span style={{ color: "#DC2626" }}>*</span>
                  </span>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {eventRules.allowStudent && (
                      <button
                        type="button"
                        onClick={() => switchPersonType("Student")}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 15px",
                          borderRadius: 9,
                          border: personType === "Student" ? "1.5px solid #2563EB" : "1px solid var(--border-strong)",
                          background: personType === "Student" ? "#EFF6FF" : "#fff",
                          color: personType === "Student" ? "#1D4ED8" : "var(--heading)",
                          fontWeight: personType === "Student" ? 700 : 500,
                          fontSize: 13.5,
                          cursor: "pointer",
                        }}
                      >
                        <GraduationCap size={16} /> Student
                      </button>
                    )}
                    {eventRules.allowStaff && (
                      <button
                        type="button"
                        onClick={() => switchPersonType("Staff")}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "8px 15px",
                          borderRadius: 9,
                          border: personType === "Staff" ? "1.5px solid #7C3AED" : "1px solid var(--border-strong)",
                          background: personType === "Staff" ? "#F5F3FF" : "#fff",
                          color: personType === "Staff" ? "#6D28D9" : "var(--heading)",
                          fontWeight: personType === "Staff" ? 700 : 500,
                          fontSize: 13.5,
                          cursor: "pointer",
                        }}
                      >
                        <Briefcase size={15} /> Staff
                      </button>
                    )}
                  </div>
                </div>

                {/* Sub-mode Toggle based on Student / Staff */}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {(personType === "Staff" ? eventRules.staffModes : eventRules.studentModes).map((m) => {
                    const active = subMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => { setSubMode(m); setFormError(""); }}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "7px 14px",
                          borderRadius: 999,
                          border: active ? "1.5px solid var(--primary)" : "1px solid var(--border-strong)",
                          background: active ? "var(--primary-soft)" : "#fff",
                          color: active ? "var(--primary)" : "var(--heading)",
                          fontWeight: active ? 700 : 500,
                          fontSize: 13,
                          cursor: "pointer",
                        }}
                      >
                        {m.startsWith("All") || m.startsWith("Entire") ? <Users size={14} /> : <UserCheck size={14} />}
                        {m}
                      </button>
                    );
                  })}
                </div>

                {/* STUDENT SUB-FORMS */}
                {personType === "Student" && subMode === "Individual Student" && (
                  <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 6 }}>
                    <label style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
                      Student Name <span style={{ color: "#DC2626" }}>*</span>
                    </label>
                    {selectedStudent ? (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, background: "var(--primary-soft)", border: "1px solid var(--primary-light)" }}>
                        <div>
                          <strong style={{ color: "var(--heading)", fontSize: 14.5 }}>{selectedStudent.name}</strong>
                          <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                            {selectedStudent.admissionNo} · {selectedStudent.className}{selectedStudent.section ? ` · Sec ${selectedStudent.section}` : ""}
                          </div>
                        </div>
                        <Button size="sm" variant="secondary" icon={<X size={13} />} onClick={() => { setSelectedStudent(null); setStudentQuery(""); setStudentDropOpen(true); }}>
                          Change
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div style={{ position: "relative" }}>
                          <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                          <Input
                            value={studentQuery}
                            placeholder="Search demo student by name or admission number..."
                            onFocus={() => setStudentDropOpen(true)}
                            onChange={(e) => { setStudentQuery(e.target.value); setStudentDropOpen(true); }}
                            style={{ paddingLeft: 34 }}
                          />
                        </div>
                        {studentDropOpen && (
                          <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 35, background: "#fff", border: "1px solid var(--border-strong)", borderRadius: 10, boxShadow: "0 12px 26px rgba(15,23,42,0.14)", maxHeight: 220, overflowY: "auto", padding: 6 }}>
                            {studentSuggestions.length === 0 ? (
                              <div style={{ padding: 12, textAlign: "center", fontSize: 13, color: "var(--text-muted)" }}>No matching demo student found.</div>
                            ) : (
                              studentSuggestions.map((stu) => (
                                <button
                                  key={stu.id}
                                  type="button"
                                  onClick={() => { setSelectedStudent(stu); setStudentQuery(""); setStudentDropOpen(false); }}
                                  style={{ width: "100%", textAlign: "left", border: 0, background: "transparent", padding: "8px 10px", borderRadius: 8, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                                  onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                                >
                                  <div>
                                    <strong style={{ display: "block", fontSize: 13.5, color: "var(--heading)" }}>{stu.name}</strong>
                                    <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{stu.admissionNo}</span>
                                  </div>
                                  <StatusBadge tone="blue">{stu.className} · {stu.section}</StatusBadge>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {personType === "Student" && subMode === "Entire Class" && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                    <FormField label="Class" required>
                      <Select value={formClass} onChange={(e) => { setFormClass(e.target.value); setFormSection(""); }}>
                        <option value="">Select Class</option>
                        {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                      </Select>
                    </FormField>
                    <FormField label="Section (Optional)">
                      <Select value={formSection} onChange={(e) => setFormSection(e.target.value)}>
                        <option value="">All Sections</option>
                        {sectionOptions.map((s) => <option key={s} value={s}>Section {s}</option>)}
                      </Select>
                    </FormField>
                  </div>
                )}

                {/* STAFF SUB-FORMS */}
                {personType === "Staff" && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                    <FormField label="Department (Optional)">
                      <Select
                        value={formDepartment}
                        onChange={(e) => {
                          setFormDepartment(e.target.value);
                          setSelectedStaffId("");
                        }}
                      >
                        <option value="">All Departments</option>
                        {DEMO_DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </Select>
                    </FormField>

                    {subMode === "Individual Staff" && (
                      <FormField label="Staff Name" required>
                        <Select value={selectedStaffId} onChange={(e) => setSelectedStaffId(e.target.value)}>
                          <option value="">Select Staff Member</option>
                          {filteredStaffOptions.map((stf) => (
                            <option key={stf.id} value={stf.id}>
                              {stf.name} ({stf.employeeId} · {stf.department})
                            </option>
                          ))}
                        </Select>
                      </FormField>
                    )}

                    {subMode === "All Staff" && (
                      <div style={{ padding: "11px 13px", borderRadius: 9, background: "#F5F3FF", border: "1px solid #DDD6FE", color: "#5B21B6", fontSize: 13, alignSelf: "end" }}>
                        <strong>{filteredStaffOptions.length}</strong> demo staff member(s) will be registered upon confirmation.
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
                  <FormField label="Participation Type">
                    <Select value={participationType} onChange={(e) => setParticipationType(e.target.value)}>
                      {PARTICIPATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </Select>
                  </FormField>
                </div>

                <FormField label="Remarks">
                  <Textarea rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional role or coordination note..." />
                </FormField>
              </>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <Button variant="secondary" onClick={() => setMode("list")}>Cancel</Button>
              {(!selectedEvent || eventRules.required) && (
                <button
                  type="submit"
                  style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 9, border: 0, background: "#16A34A", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
                >
                  <Plus size={15} /> Save Registration
                </button>
              )}
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

function SortTh({ label, col, onSort }) {
  return (
    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 12, color: "var(--heading)", whiteSpace: "nowrap" }}>
      <button
        type="button"
        onClick={() => onSort(col)}
        style={{ border: 0, background: "transparent", padding: 0, font: "inherit", fontWeight: 700, color: "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
      >
        {label} <ArrowUpDown size={12} style={{ opacity: 0.55 }} />
      </button>
    </th>
  );
}
