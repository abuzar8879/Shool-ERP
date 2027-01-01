import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Edit3,
  Eye,
  HeartPulse,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Search,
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
import AllergyTagInput from "../../components/health/AllergyTagInput.jsx";
import {
  BLOOD_GROUPS,
  GENDERS,
  formatStudentName,
  getDemoStudentsForYear,
  hasAllergies,
  healthActions,
  useHealthSafetyStore,
} from "../../data/healthSafetyStore.js";

const EMPTY_FORM = {
  academicYearId: "",
  studentName: "",
  dob: "",
  gender: "Male",
  bloodGroup: "O+",
  allergies: "",
  medicalHistory: "",
  emergencyContactName: "",
  emergencyContactMobile: "",
};

export default function StudentHealthCardPage({
  autoOpenAdd = false,
  prefillName = "",
  academicYears = [],
  classes = [],
}) {
  const { students } = useHealthSafetyStore();

  // Academic Year options from the existing Academic Year Master (no hardcoded options)
  const academicYearOptions = useMemo(
    () =>
      (academicYears || [])
        .filter((y) => y && !y.isArchived)
        .map((y) => ({ id: y.id, name: y.name, isActive: Boolean(y.isActive) })),
    [academicYears]
  );

  // Class filter options from existing Class Master
  const classFilterOptions = useMemo(() => {
    const active = (classes || []).filter((c) => c && !c.isArchived);
    return [
      ...new Map(
        active.map((c) => [c.id, { id: c.id, name: c.name || c.className || "", academicYearId: c.academicYearId }])
      ).values(),
    ].filter((c) => c.name);
  }, [classes]);

  const [mode, setMode] = useState(autoOpenAdd ? "add" : "list"); // list | add | edit | view
  const [activeId, setActiveId] = useState("");
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM }));
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // List filters
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [allergyFilter, setAllergyFilter] = useState("");

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeId) || null,
    [students, activeId]
  );

  const selectedFormYear = useMemo(
    () => academicYearOptions.find((y) => y.id === form.academicYearId) || null,
    [academicYearOptions, form.academicYearId]
  );

  // Demo student options filtered by selected Academic Year
  const demoStudentOptions = useMemo(() => {
    if (!selectedFormYear) return [];
    const options = getDemoStudentsForYear(selectedFormYear.name);
    // When editing an existing record whose name isn't in the demo list for that year, keep it selectable
    if (
      mode === "edit" &&
      form.studentName &&
      !options.some((opt) => opt.name.toLowerCase() === form.studentName.trim().toLowerCase())
    ) {
      return [
        {
          id: `existing-${activeId}`,
          academicYearName: selectedFormYear.name,
          name: form.studentName.trim(),
          className: activeStudent?.className || "",
          division: activeStudent?.division || "",
        },
        ...options,
      ];
    }
    return options;
  }, [selectedFormYear, mode, form.studentName, activeId, activeStudent]);

  const visibleListClasses = useMemo(() => {
    if (!yearFilter) {
      const seen = new Map();
      for (const c of classFilterOptions) {
        if (!seen.has(c.name)) seen.set(c.name, c);
      }
      return [...seen.values()];
    }
    return classFilterOptions.filter((c) => c.academicYearId === yearFilter);
  }, [classFilterOptions, yearFilter]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const selectedYearObj = yearFilter ? academicYearOptions.find((y) => y.id === yearFilter) : null;
    const selectedClassObj = classFilter ? classFilterOptions.find((c) => c.id === classFilter) : null;

    return students.filter((s) => {
      if (selectedYearObj) {
        const matchesYear = s.academicYearId
          ? s.academicYearId === selectedYearObj.id
          : s.academicYearName === selectedYearObj.name;
        if (!matchesYear) return false;
      }
      if (selectedClassObj) {
        const clsName = String(selectedClassObj.name || "").trim().toLowerCase();
        if (String(s.className || "").trim().toLowerCase() !== clsName) return false;
      }
      if (allergyFilter === "YES" && !hasAllergies(s)) return false;
      if (allergyFilter === "NO" && hasAllergies(s)) return false;
      if (q) {
        const hay = `${formatStudentName(s)} ${s.academicYearName || ""} ${s.className} ${s.division} ${s.bloodGroup} ${s.allergies} ${s.emergencyContactName} ${s.emergencyContactMobile}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [students, search, yearFilter, classFilter, allergyFilter, academicYearOptions, classFilterOptions]);

  function openAdd() {
    setForm({
      ...EMPTY_FORM,
      studentName: prefillName || "",
    });
    setActiveId("");
    setError("");
    setMode("add");
  }

  function openEdit(student) {
    setActiveId(student.id);
    // Match master academic year by real ID first, then by name
    const matchedYear =
      academicYearOptions.find((y) => student.academicYearId && y.id === student.academicYearId) ||
      academicYearOptions.find((y) => student.academicYearName && y.name === student.academicYearName) ||
      null;

    setForm({
      academicYearId: matchedYear?.id || "",
      studentName: formatStudentName(student),
      dob: student.dob || "",
      gender: student.gender || "Male",
      bloodGroup: student.bloodGroup || "O+",
      allergies: student.allergies || "",
      medicalHistory: student.medicalHistory || "",
      emergencyContactName: student.emergencyContactName || "",
      emergencyContactMobile: student.emergencyContactMobile || "",
    });
    setError("");
    setMode("edit");
  }

  function openView(student) {
    setActiveId(student.id);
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
    if (!form.academicYearId || !selectedFormYear) {
      setError("Please select an Academic Year.");
      return;
    }
    if (!form.studentName.trim()) {
      setError("Please select a Student Name.");
      return;
    }
    if (!form.emergencyContactName.trim()) {
      setError("Emergency Contact Name is required.");
      return;
    }
    if (!/^\d{10}$/.test(form.emergencyContactMobile.trim())) {
      setError("Emergency Contact Mobile must be a valid 10-digit number.");
      return;
    }

    const pickedDemo = demoStudentOptions.find((opt) => opt.name === form.studentName);
    const payload = {
      academicYearId: selectedFormYear.id,
      academicYearName: selectedFormYear.name,
      studentName: form.studentName.trim(),
      firstName: pickedDemo?.firstName || undefined,
      middleName: pickedDemo?.middleName !== undefined ? pickedDemo.middleName : undefined,
      lastName: pickedDemo?.lastName || undefined,
      className: pickedDemo?.className || (mode === "edit" ? activeStudent?.className || "" : ""),
      division: pickedDemo?.division || (mode === "edit" ? activeStudent?.division || "" : ""),
      dob: form.dob,
      gender: form.gender,
      bloodGroup: form.bloodGroup,
      allergies: form.allergies,
      medicalHistory: form.medicalHistory,
      emergencyContactName: form.emergencyContactName,
      emergencyContactMobile: form.emergencyContactMobile,
    };

    if (mode === "edit" && activeId) {
      healthActions.updateStudent(activeId, payload);
      setToast(`Student health record updated for ${payload.studentName}.`);
    } else {
      healthActions.addStudent(payload);
      setToast(`Student health record added for ${payload.studentName}.`);
    }
    setMode("list");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--primary-soft)", color: "var(--primary)", border: "1px solid var(--primary-light)", display: "grid", placeItems: "center", flexShrink: 0 }}>
            <HeartPulse size={22} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
              Student Health Records
            </h1>
            <p style={{ margin: "2px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
              Manage student health profiles, allergies, medical history, and emergency contacts.
            </p>
          </div>
        </div>

        {mode === "list" ? (
          <Button variant="primary" icon={<Plus size={16} />} onClick={openAdd}>
            Add Student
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
                  placeholder="Search name, year, class, allergy..."
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <Select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value);
                  setClassFilter("");
                }}
                style={{ width: 170 }}
              >
                <option value="">All Academic Years</option>
                {academicYearOptions.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}{y.isActive ? " · Active" : ""}
                  </option>
                ))}
              </Select>
              <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} style={{ width: 150 }}>
                <option value="">All Classes</option>
                {visibleListClasses.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
              <Select value={allergyFilter} onChange={(e) => setAllergyFilter(e.target.value)} style={{ width: 155 }}>
                <option value="">All Students</option>
                <option value="YES">With Allergies</option>
                <option value="NO">No Allergies</option>
              </Select>
              <Button
                size="sm"
                variant="secondary"
                icon={<RotateCcw size={13} />}
                onClick={() => {
                  setSearch("");
                  setYearFilter("");
                  setClassFilter("");
                  setAllergyFilter("");
                }}
              >
                Reset
              </Button>
            </div>
          </section>

          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5, minWidth: 880 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>STUDENT NAME</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACADEMIC YEAR</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>BLOOD GROUP</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ALLERGIES</th>
                    <th style={{ textAlign: "left", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>EMERGENCY CONTACT</th>
                    <th style={{ textAlign: "right", padding: "11px 14px", fontSize: 12, color: "var(--heading)" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--text-muted)" }}>
                        No data found
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((stu) => (
                      <tr key={stu.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <strong style={{ color: "var(--heading)", display: "block" }}>{formatStudentName(stu)}</strong>
                          <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                            {stu.className ? `${stu.className}${stu.division ? ` · Div ${stu.division}` : ""} · ` : ""}
                            {stu.gender || "—"}{stu.dob ? ` · DOB ${stu.dob}` : ""}
                          </span>
                        </td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          {stu.academicYearName || "—"}
                        </td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <StatusBadge tone="blue">{stu.bloodGroup || "—"}</StatusBadge>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          {hasAllergies(stu) ? (
                            <StatusBadge tone="red">{stu.allergies}</StatusBadge>
                          ) : (
                            <StatusBadge tone="success">None</StatusBadge>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <div style={{ fontWeight: 600, color: "var(--heading)" }}>{stu.emergencyContactName}</div>
                          <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{stu.emergencyContactMobile}</div>
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <Button size="sm" variant="soft" icon={<Eye size={13} />} onClick={() => openView(stu)}>
                              View
                            </Button>
                            <Button size="sm" variant="secondary" icon={<Edit3 size={13} />} onClick={() => openEdit(stu)}>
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

      {/* ADD / EDIT FORM MODE */}
      {(mode === "add" || mode === "edit") && (
        <section className="ps-card" style={{ padding: 20 }}>
          <h2 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 700, color: "var(--heading)" }}>
            {mode === "edit" ? "Edit Student Health Record" : "Add Student Health Record"}
          </h2>

          {error && (
            <div role="alert" style={{ padding: "10px 12px", marginBottom: 14, borderRadius: 8, background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", fontSize: 13.5 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: "grid", gap: 14 }}>
            {/* Only two identity fields: Academic Year* and Student Name* */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
              <FormField label="Academic Year" required>
                <Select
                  value={form.academicYearId}
                  onChange={(e) => {
                    const nextYearId = e.target.value;
                    setForm({ ...form, academicYearId: nextYearId, studentName: "" });
                    setError("");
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

              <FormField label="Student Name" required>
                <Select
                  value={form.studentName}
                  disabled={!form.academicYearId}
                  onChange={(e) => {
                    setForm({ ...form, studentName: e.target.value });
                    setError("");
                  }}
                >
                  <option value="">
                    {form.academicYearId ? "Select Student Name" : "Select Academic Year first"}
                  </option>
                  {demoStudentOptions.map((stu) => (
                    <option key={stu.id} value={stu.name}>
                      {stu.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>

            {academicYearOptions.length === 0 && (
              <div style={{ padding: "10px 12px", borderRadius: 8, background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E", fontSize: 13 }}>
                No active academic years found in Academic Year Master.
              </div>
            )}

            {/* Existing health-related fields retained */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <FormField label="Date of Birth">
                <Input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                />
              </FormField>
              <FormField label="Gender">
                <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                </Select>
              </FormField>
              <FormField label="Blood Group">
                <Select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                  {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                </Select>
              </FormField>
            </div>

            <AllergyTagInput
              value={form.allergies}
              onChange={(nextVal) => setForm({ ...form, allergies: nextVal })}
            />

            <FormField label="Medical History">
              <Textarea
                rows={3}
                value={form.medicalHistory}
                onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
                placeholder="Past conditions, surgeries, asthma, spectacles, vaccinations, etc."
              />
            </FormField>

            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>
                Emergency Contact
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <FormField label="Emergency Contact Name" required>
                  <Input
                    value={form.emergencyContactName}
                    onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
                    placeholder="Full name"
                  />
                </FormField>
                <FormField label="Emergency Contact Mobile" required>
                  <Input
                    maxLength={10}
                    value={form.emergencyContactMobile}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        emergencyContactMobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                      })
                    }
                    placeholder="10-digit mobile number"
                  />
                </FormField>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <Button variant="secondary" onClick={backToList}>Cancel</Button>
              <Button type="submit" variant="primary" icon={<Save size={15} />}>Save</Button>
            </div>
          </form>
        </section>
      )}

      {/* VIEW (READ-ONLY) MODE */}
      {mode === "view" && activeStudent && (
        <section className="ps-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 21, fontWeight: 700, color: "var(--heading)" }}>
                {formatStudentName(activeStudent)}
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                {activeStudent.academicYearName ? `Academic Year: ${activeStudent.academicYearName}` : ""}
                {activeStudent.className
                  ? `${activeStudent.academicYearName ? " · " : ""}${activeStudent.className}${activeStudent.division ? ` · Div ${activeStudent.division}` : ""}`
                  : ""}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <StatusBadge tone="blue">Blood: {activeStudent.bloodGroup || "—"}</StatusBadge>
              <Button size="sm" variant="primary" icon={<Edit3 size={13} />} onClick={() => openEdit(activeStudent)}>
                Edit
              </Button>
            </div>
          </div>

          {hasAllergies(activeStudent) && (
            <div
              role="alert"
              style={{
                background: "#FEF2F2",
                border: "1.5px solid #EF4444",
                borderRadius: 10,
                padding: "12px 14px",
                color: "#991B1B",
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 14,
              }}
            >
              <AlertTriangle size={20} style={{ color: "#DC2626", flexShrink: 0 }} />
              <span><strong>Allergy Alert:</strong> {activeStudent.allergies}</span>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
            <ReadField label="Academic Year" value={activeStudent.academicYearName || "—"} />
            <ReadField label="Student Name" value={formatStudentName(activeStudent)} />
            <ReadField label="Date of Birth" value={activeStudent.dob || "—"} />
            <ReadField label="Gender" value={activeStudent.gender || "—"} />
            <ReadField label="Blood Group" value={activeStudent.bloodGroup || "—"} />
          </div>

          <ReadField label="Allergies" value={activeStudent.allergies || "None recorded"} />
          <ReadField label="Medical History" value={activeStudent.medicalHistory || "No medical history recorded"} />

          <div style={{ padding: 14, borderRadius: 10, background: "var(--primary-soft)", border: "1px solid var(--primary-light)", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 999, background: "#ffffff", color: "var(--primary)", display: "grid", placeItems: "center", flexShrink: 0 }}>
              <Phone size={18} />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Emergency Contact</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "var(--heading)" }}>{activeStudent.emergencyContactName}</div>
              <div style={{ fontSize: 13.5, color: "var(--text-primary)" }}>{activeStudent.emergencyContactMobile}</div>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <Button variant="secondary" onClick={backToList}>Back to List</Button>
          </div>
        </section>
      )}
    </div>
  );
}

function ReadField({ label, value }) {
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
