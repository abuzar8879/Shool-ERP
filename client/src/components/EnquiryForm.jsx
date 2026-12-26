import React, { useEffect, useState } from "react";
import { RotateCcw, Save, PlusCircle, ShieldCheck } from "lucide-react";
import { Button, FormField, Input, Select, Textarea } from "./ui/index.js";
import { BOARD_OPTIONS, INQUIRY_SOURCE_OPTIONS } from "../utils/enquiryUtils.js";

export const EMPTY_ENQUIRY_FORM = {
  classId: "",
  applicantName: "",
  dateOfBirth: "",
  gender: "",
  lastSchool: "",
  lastSchoolBoard: "",
  childHasAadhaar: "",
  source: "",
  residentialAddress: "",
  fatherName: "",
  fatherQualification: "",
  fatherOccupation: "",
  fatherContact: "",
  fatherOfficeAddress: "",
  motherName: "",
  motherQualification: "",
  motherOccupation: "",
  motherContact: "",
  motherOfficeAddress: "",
  parentSignature: "",
};

function sanitizePhone(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 10);
}

function buildInitialState(initialValues, defaultClassId) {
  if (!initialValues) {
    return {
      ...EMPTY_ENQUIRY_FORM,
      classId: defaultClassId,
    };
  }
  const hasExplicitParent =
    Boolean(initialValues.fatherName) ||
    Boolean(initialValues.motherName) ||
    Boolean(initialValues.fatherContact) ||
    Boolean(initialValues.motherContact);

  return {
    ...EMPTY_ENQUIRY_FORM,
    classId: initialValues.classId || defaultClassId,
    applicantName: initialValues.applicantName || "",
    dateOfBirth: initialValues.dateOfBirth || "",
    gender: initialValues.gender || "",
    lastSchool: initialValues.lastSchool || "",
    lastSchoolBoard: initialValues.lastSchoolBoard || "",
    childHasAadhaar: initialValues.childHasAadhaar || "",
    source: initialValues.source || "",
    residentialAddress: initialValues.residentialAddress || "",
    fatherName: initialValues.fatherName || (!hasExplicitParent ? initialValues.guardianName || "" : ""),
    fatherQualification: initialValues.fatherQualification || "",
    fatherOccupation: initialValues.fatherOccupation || "",
    fatherContact: sanitizePhone(
      initialValues.fatherContact || (!hasExplicitParent ? initialValues.phone || "" : "")
    ),
    fatherOfficeAddress: initialValues.fatherOfficeAddress || "",
    motherName: initialValues.motherName || "",
    motherQualification: initialValues.motherQualification || "",
    motherOccupation: initialValues.motherOccupation || "",
    motherContact: sanitizePhone(initialValues.motherContact || ""),
    motherOfficeAddress: initialValues.motherOfficeAddress || "",
    parentSignature: initialValues.parentSignature || "",
  };
}

/**
 * Full Admission Information Sheet form matching `/inquiry` (PublicInquiry),
 * styled with the Navy/Royal Blue workspace design system.
 * Used on `/workspace/enquiries/new` and inline Edit in `/workspace/enquiries/manage`.
 */
export function EnquiryForm({
  classes = [],
  initialValues = null,
  activeSchoolName = "",
  activeBranchName = "",
  activeYearName = "",
  isEditing = false,
  showSaveAndAddAnother = false,
  onSave,
  onCancel,
}) {
  const defaultClassId = classes[0]?.id || "";
  const [form, setForm] = useState(() => buildInitialState(initialValues, defaultClassId));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (initialValues) {
      setForm(buildInitialState(initialValues, defaultClassId));
      setErrors({});
      setFormError("");
    }
  }, [initialValues, defaultClassId]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: "" }));
    }
    if (formError) setFormError("");
  };

  function validate() {
    const errs = {};
    if (!form.classId) errs.classId = "Choose a class for admission.";
    if (!form.applicantName.trim()) errs.applicantName = "Child’s full name is required.";
    if (!form.dateOfBirth) errs.dateOfBirth = "Date of birth is required.";
    if (!form.gender) errs.gender = "Gender is required.";

    const fatherPhone = form.fatherContact.trim();
    const motherPhone = form.motherContact.trim();

    if (fatherPhone && !/^\d{10}$/.test(fatherPhone)) {
      errs.fatherContact = "Enter a valid 10-digit mobile number.";
    }
    if (motherPhone && !/^\d{10}$/.test(motherPhone)) {
      errs.motherContact = "Enter a valid 10-digit mobile number.";
    }

    const fatherComplete = Boolean(form.fatherName.trim()) && /^\d{10}$/.test(fatherPhone);
    const motherComplete = Boolean(form.motherName.trim()) && /^\d{10}$/.test(motherPhone);

    let generalError = "";
    if (!fatherComplete && !motherComplete) {
      generalError = "Please enter at least one parent or guardian name and 10-digit contact number.";
    }

    return { errs, generalError };
  }

  function resetFields() {
    setForm({
      ...EMPTY_ENQUIRY_FORM,
      classId: defaultClassId,
    });
    setErrors({});
    setFormError("");
  }

  function submit(addAnother = false) {
    const { errs, generalError } = validate();
    if (Object.keys(errs).length > 0 || generalError) {
      setErrors(errs);
      setFormError(generalError);
      return;
    }

    const clsObj = classes.find((c) => c.id === form.classId);
    const fatherName = form.fatherName.trim();
    const motherName = form.motherName.trim();
    const fatherContact = form.fatherContact.trim();
    const motherContact = form.motherContact.trim();
    const parentSignature = form.parentSignature.trim();

    const payload = {
      classId: form.classId,
      className: clsObj?.className || clsObj?.name || "Class 1",
      applicantName: form.applicantName.trim(),
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      lastSchool: form.lastSchool.trim(),
      lastSchoolBoard: form.lastSchoolBoard,
      childHasAadhaar: form.childHasAadhaar,
      source: form.source || "Walk-in",
      residentialAddress: form.residentialAddress.trim(),
      fatherName,
      fatherQualification: form.fatherQualification.trim(),
      fatherOccupation: form.fatherOccupation.trim(),
      fatherContact,
      fatherOfficeAddress: form.fatherOfficeAddress.trim(),
      motherName,
      motherQualification: form.motherQualification.trim(),
      motherOccupation: form.motherOccupation.trim(),
      motherContact,
      motherOfficeAddress: form.motherOfficeAddress.trim(),
      parentSignature,
      // Backward-compatible summary fields for Manage, Reports, Excel export & Convert
      guardianName: fatherName || motherName || parentSignature,
      phone: fatherContact || motherContact,
      email: initialValues?.email || "",
      notes: initialValues?.notes || "",
    };

    const ok = onSave?.(payload, { addAnother });
    if (ok !== false && addAnother) {
      resetFields();
    }
  }

  // Keep any legacy source selectable when editing older mock records
  const sourceChoices =
    form.source && !INQUIRY_SOURCE_OPTIONS.includes(form.source)
      ? [form.source, ...INQUIRY_SOURCE_OPTIONS]
      : INQUIRY_SOURCE_OPTIONS;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      style={{ display: "flex", flexDirection: "column", gap: 18 }}
    >
      {formError && (
        <div
          role="alert"
          style={{
            padding: "11px 14px",
            borderRadius: 10,
            background: "var(--danger-bg)",
            border: "1px solid #FECACA",
            color: "var(--danger)",
            fontSize: 13.5,
            fontWeight: 500,
          }}
        >
          {formError}
        </div>
      )}

      {/* Section 01: School and admission */}
      <div className="ps-card" style={{ padding: 20 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 18,
            paddingBottom: 12,
            borderBottom: "1px solid var(--border)",
          }}
        >
          <span
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "var(--primary-soft)",
              color: "var(--primary)",
              fontWeight: 700,
              fontSize: 13,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            01
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
              School and admission
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
              Choose where and which class you are asking about.
            </p>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 14,
          }}
        >
          {activeSchoolName && (
            <FormField label="School" required>
              <Input value={activeSchoolName} readOnly disabled />
            </FormField>
          )}

          {activeBranchName && (
            <FormField label="Branch">
              <Input value={activeBranchName} readOnly disabled />
            </FormField>
          )}

          {activeYearName && (
            <FormField label="Academic year" required>
              <Input value={activeYearName} readOnly disabled />
            </FormField>
          )}

          <FormField label="Class for admission" required error={errors.classId}>
            <Select
              value={form.classId}
              invalid={Boolean(errors.classId)}
              onChange={(e) => setField("classId", e.target.value)}
            >
              <option value="">Choose a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className || c.name}
                </option>
              ))}
            </Select>
          </FormField>

          <div style={{ gridColumn: "span 2" }}>
            <FormField
              label="Child’s full name"
              required
              error={errors.applicantName}
            >
              <Input
                value={form.applicantName}
                invalid={Boolean(errors.applicantName)}
                onChange={(e) => setField("applicantName", e.target.value)}
                placeholder="Enter child’s full name"
              />
            </FormField>
          </div>

          <FormField label="Date of birth" required error={errors.dateOfBirth}>
            <Input
              type="date"
              value={form.dateOfBirth}
              invalid={Boolean(errors.dateOfBirth)}
              onChange={(e) => setField("dateOfBirth", e.target.value)}
            />
          </FormField>

          <FormField label="Gender" required error={errors.gender}>
            <Select
              value={form.gender}
              invalid={Boolean(errors.gender)}
              onChange={(e) => setField("gender", e.target.value)}
            >
              <option value="">Choose</option>
              <option value="Boy">Boy</option>
              <option value="Girl">Girl</option>
            </Select>
          </FormField>

          <div style={{ gridColumn: "span 2" }}>
            <FormField label="Last school attended">
              <Input
                value={form.lastSchool}
                onChange={(e) => setField("lastSchool", e.target.value)}
                placeholder="Previous school name (if any)"
              />
            </FormField>
          </div>

          <FormField label="Last school board">
            <Select
              value={form.lastSchoolBoard}
              onChange={(e) => setField("lastSchoolBoard", e.target.value)}
            >
              <option value="">Choose board</option>
              {BOARD_OPTIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Child has Aadhaar card?">
            <Select
              value={form.childHasAadhaar}
              onChange={(e) => setField("childHasAadhaar", e.target.value)}
            >
              <option value="">Choose</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </Select>
          </FormField>

          <FormField label="Source of information">
            <Select
              value={form.source}
              onChange={(e) => setField("source", e.target.value)}
            >
              <option value="">Choose source</option>
              {sourceChoices.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </FormField>

          <div style={{ gridColumn: "1 / -1" }}>
            <FormField label="Residential address">
              <Textarea
                rows={3}
                maxLength={2000}
                value={form.residentialAddress}
                onChange={(e) => setField("residentialAddress", e.target.value)}
                placeholder="House / flat no., street, locality, city, pin code"
              />
            </FormField>
          </div>
        </div>
      </div>

      {/* Sections 02 & 03: Father's and Mother's information side by side on desktop */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 18,
        }}
      >
        {[
          { num: "02", title: "Father’s information", prefix: "father" },
          { num: "03", title: "Mother’s information", prefix: "mother" },
        ].map(({ num, title, prefix }) => (
          <section key={prefix} className="ps-card" style={{ padding: 20 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: "1px solid var(--border)",
              }}
            >
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: "var(--primary-soft)",
                  color: "var(--primary)",
                  fontWeight: 700,
                  fontSize: 13,
                  display: "grid",
                  placeItems: "center",
                  flexShrink: 0,
                }}
              >
                {num}
              </span>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>
                  {title}
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
                  Enter the details available for your family.
                </p>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 13,
              }}
            >
              <div style={{ gridColumn: "1 / -1" }}>
                <FormField label="Name">
                  <Input
                    value={form[`${prefix}Name`]}
                    onChange={(e) => setField(`${prefix}Name`, e.target.value)}
                    placeholder={`Enter ${prefix}’s full name`}
                  />
                </FormField>
              </div>

              <FormField label="Qualification">
                <Input
                  value={form[`${prefix}Qualification`]}
                  onChange={(e) => setField(`${prefix}Qualification`, e.target.value)}
                  placeholder="e.g. Graduate"
                />
              </FormField>

              <FormField label="Occupation">
                <Input
                  value={form[`${prefix}Occupation`]}
                  onChange={(e) => setField(`${prefix}Occupation`, e.target.value)}
                  placeholder="e.g. Engineer"
                />
              </FormField>

              <div style={{ gridColumn: "1 / -1" }}>
                <FormField
                  label="Contact number"
                  error={errors[`${prefix}Contact`]}
                >
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form[`${prefix}Contact`]}
                    invalid={Boolean(errors[`${prefix}Contact`])}
                    onChange={(e) => setField(`${prefix}Contact`, sanitizePhone(e.target.value))}
                    placeholder="10-digit mobile number"
                  />
                </FormField>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <FormField label="Office address">
                  <Input
                    value={form[`${prefix}OfficeAddress`]}
                    onChange={(e) => setField(`${prefix}OfficeAddress`, e.target.value)}
                    placeholder="Company / workplace address"
                  />
                </FormField>
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Parent / guardian typed signature & actions */}
      <div className="ps-card" style={{ padding: 20 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 16,
            alignItems: "end",
          }}
        >
          <FormField label="Parent / guardian typed signature">
            <Input
              value={form.parentSignature}
              onChange={(e) => setField("parentSignature", e.target.value)}
              placeholder="Type parent or guardian name"
            />
          </FormField>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
            By submitting, you confirm these details are accurate for this inquiry. At least one
            parent or guardian name and contact number are needed.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginTop: 18,
            paddingTop: 14,
            borderTop: "1px solid var(--border)",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13,
              color: "var(--text-secondary)",
            }}
          >
            <ShieldCheck size={15} style={{ color: "var(--primary)" }} />
            Saved in the school’s enquiries workspace.
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {onCancel ? (
              <Button variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            ) : (
              <Button variant="secondary" icon={<RotateCcw size={14} />} onClick={resetFields}>
                Reset Form
              </Button>
            )}

            {showSaveAndAddAnother && !isEditing && (
              <Button
                variant="secondary"
                icon={<PlusCircle size={15} />}
                onClick={() => submit(true)}
              >
                Save &amp; Add Another
              </Button>
            )}

            <Button type="submit" variant="primary" icon={<Save size={15} />}>
              {isEditing ? "Update Enquiry" : "Save Enquiry"}
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
