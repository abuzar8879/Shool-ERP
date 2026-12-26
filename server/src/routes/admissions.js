import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { applicationStatuses, assertTransition } from "../domain/statusFlow.js";
import { mergeDocumentRules, requiredDocumentTypesFromRules } from "../domain/documentRules.js";
import { generateShortPassword, nextParentUsername } from "../domain/parentCredentials.js";

const phone10 = z.string().trim().regex(/^\d{10}$/, "Phone number must be exactly 10 digits.").optional().or(z.literal("")).default("");
const enquiryInput = z.object({
  schoolId: z.string().min(1), academicYearId: z.string().min(1), classId: z.string().min(1),
  applicantName: z.string().trim().min(2).max(160), guardianName: z.string().trim().max(160).optional().default(""),
  phone: phone10, source: z.string().trim().max(100).optional().default(""),
});
const guardianInput = z.object({ name: z.string().trim().min(2).max(160), phone: phone10, email: z.string().trim().email("Enter a valid email address.").max(190).optional().or(z.literal("")).default(""), relationship: z.string().trim().max(80).optional().default("") });
const applicationInput = z.object({
  schoolId: z.string().min(1), academicYearId: z.string().min(1), classId: z.string().min(1), sectionId: z.string().min(1).nullable().optional(),
  applicantName: z.string().trim().min(2).max(160), applicantData: z.record(z.string(), z.string().max(2000)).default({}),
  guardian: guardianInput, customFieldValues: z.record(z.string(), z.string().max(2000)).default({}),
});
const registrationInput = applicationInput.extend({ guardian: guardianInput.optional(), requestKey: z.string().trim().min(20).max(100), demoPaymentConfirmed: z.boolean().optional().default(false) });
const localApplicationImportInput = z.object({
  localId: z.string().trim().min(1).max(160), reference: z.string().trim().min(1).max(80).optional(),
  academicYearName: z.string().trim().min(1).max(80), className: z.string().trim().min(1).max(80), sectionName: z.string().trim().max(80).optional().default(""),
  applicantName: z.string().trim().min(2).max(160), applicantData: z.record(z.string(), z.string().max(2000)).default({}),
  guardian: guardianInput, customFieldValues: z.record(z.string(), z.string().max(2000)).default({}),
});
const applicationPatch = z.object({
  applicantName: z.string().trim().min(2).max(160).optional(), applicantData: z.record(z.string(), z.string().max(2000)).optional(),
  customFieldValues: z.record(z.string(), z.string().max(2000)).optional(), guardian: guardianInput.optional(), sectionId: z.string().min(1).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: "Provide at least one field to update." });
const parentCorrectionPatch = z.object({ applicantName: z.string().trim().min(2).max(160).optional(), applicantData: z.record(z.string(), z.string().max(2000)).optional(), customFieldValues: z.record(z.string(), z.string().max(2000)).optional() }).refine((value) => Object.keys(value).length > 0, { message: "Provide at least one correction." });
const parentAccessInput = z.discriminatedUnion("mode", [z.object({ mode: z.literal("create") }), z.object({ mode: z.literal("link"), parentUserId: z.string().min(1) })]);
const feeAssignmentInput = z.object({
  paymentType: z.enum(["FULL", "INSTALLMENT"]),
  installmentFrequency: z.enum(["MONTHLY", "QUARTERLY"]).nullable().optional(),
  installments: z.array(z.object({ amount: z.number().positive().max(100000000), dueDate: z.string().date() })).max(36).default([]),
});
const decisionInput = z.object({ decision: z.enum(["APPROVED", "REJECTED", "RETURNED"]), remarks: z.string().trim().min(2).max(1500), feeAssignment: feeAssignmentInput.optional() });
const inquirySources = ["Ex-student", "Family/Friend", "Social Media", "Banner", "Word of Mouth"];
const inquiryBoards = ["Playgroup", "SSC", "CBSE", "ICSE", "IGCSE"];
const enquiryStatuses = ["NEW", "FOLLOW_UP_PENDING", "INTERESTED", "NOT_INTERESTED"];
const followUpInput = z.object({ dueAt: z.string().datetime(), ownerLabel: z.string().trim().min(2).max(120), notes: z.string().trim().min(1).max(5000), outcome: z.string().trim().max(500).optional().nullable(), completedAt: z.string().datetime().optional().nullable(), enquiryStatus: z.enum(enquiryStatuses).optional().default("FOLLOW_UP_PENDING") });
const followUpPatch = followUpInput.omit({ enquiryStatus: true }).partial().extend({ enquiryStatus: z.enum(enquiryStatuses).optional() }).refine((value) => Object.keys(value).length > 0, { message: "Provide at least one field to update." });
const reopenEnquiryInput = z.object({ note: z.string().trim().min(2).max(1000) });
const publicInquiryInput = z.object({
  schoolId: z.string().min(1), academicYearId: z.string().min(1), classId: z.string().min(1),
  applicantName: z.string().trim().min(2).max(160), dateOfBirth: z.string().date(), gender: z.enum(["Boy", "Girl"]),
  lastSchool: z.string().trim().max(200).optional().default(""), lastSchoolBoard: z.union([z.enum(inquiryBoards), z.literal("")]).optional().default(""), childHasAadhaar: z.enum(["Yes", "No"]).optional().nullable().default(null),
  source: z.union([z.enum(inquirySources), z.literal("")]).optional().default(""), residentialAddress: z.string().trim().max(2000).optional().default(""),
  fatherName: z.string().trim().max(160).optional().default(""), fatherQualification: z.string().trim().max(160).optional().default(""), fatherOccupation: z.string().trim().max(160).optional().default(""), fatherContact: phone10, fatherOfficeAddress: z.string().trim().max(1000).optional().default(""),
  motherName: z.string().trim().max(160).optional().default(""), motherQualification: z.string().trim().max(160).optional().default(""), motherOccupation: z.string().trim().max(160).optional().default(""), motherContact: phone10, motherOfficeAddress: z.string().trim().max(1000).optional().default(""), parentSignature: z.string().trim().max(160).optional().default(""),
}).refine((data) => Boolean(data.fatherName || data.motherName), { message: "Enter at least one parent or guardian name.", path: ["fatherName"] })
  .refine((data) => Boolean(data.fatherContact || data.motherContact), { message: "Enter at least one parent or guardian contact number.", path: ["fatherContact"] });

function fail(res, status, message, details) { return res.status(status).json({ error: message, ...(details ? { details } : {}) }); }
function parse(schema, input, res) {
  const result = schema.safeParse(input);
  if (!result.success) { fail(res, 400, "Please check the highlighted fields.", result.error.issues.map(({ path, message }) => ({ path: path.join("."), message }))); return null; }
  return result.data;
}
function reference() { return `PS-${new Date().getFullYear().toString().slice(-2)}-${randomBytes(4).toString("hex").toUpperCase()}`; }
function jsonRules(config) {
  const { documentTypes, optionalDocumentTypes } = mergeDocumentRules(config?.documentTypes || []);
  return config ? {
    requiredFields: config.requiredFields,
    documentTypes,
    optionalDocumentTypes,
    entranceExamEnabled: config.entranceExamEnabled,
    examMaximumScore: config.examMaximumScore === null ? null : Number(config.examMaximumScore),
    interviewEnabled: config.interviewEnabled,
    interviewRequired: config.interviewRequired,
    admissionFee: Number(config.admissionFee),
    formFee: Number(config.formFee || 0),
  } : { requiredFields: [], documentTypes, optionalDocumentTypes, entranceExamEnabled: false, examMaximumScore: null, interviewEnabled: false, interviewRequired: false, admissionFee: 0, formFee: 0 };
}
function requiredFieldErrors(requiredFields, values) {
  return requiredFields.filter((field) => !String(values?.[field] ?? "").trim()).map((field) => ({ path: `customFieldValues.${field}`, message: `${field} is required.` }));
}
function parentOwnedApplicationWhere(user) { return { schoolId: user.schoolId, guardians: { some: { guardian: { portalUsers: { some: { parentUserId: user.id } } } } } }; }
async function schoolScope(prisma, schoolId, academicYearId, classId) {
  const [school, year, schoolClass] = await Promise.all([
    prisma.school.findFirst({ where: { id: schoolId, isActive: true } }),
    prisma.academicYear.findFirst({ where: { id: academicYearId, schoolId, isArchived: false } }),
    classId ? prisma.schoolClass.findFirst({ where: { id: classId, schoolId, isArchived: false } }) : Promise.resolve(true),
  ]);
  return school && year && schoolClass ? { school, year, schoolClass: classId ? schoolClass : null } : null;
}
async function getRules(prisma, schoolId, academicYearId, classId) {
  return jsonRules(await prisma.admissionConfig.findFirst({ where: { schoolId, academicYearId, classId, isActive: true }, orderBy: { version: "desc" } }));
}
async function createApplication(prisma, input, rules, { status = "DRAFT", enquiryId = null, registrationRequestKey = null, existingGuardianId = null, providedReference = null } = {}) {
  const row = await prisma.application.create({ data: {
    schoolId: input.schoolId, academicYearId: input.academicYearId, classId: input.classId, sectionId: input.sectionId || null,
    status, reference: status === "REGISTERED" ? (providedReference || reference()) : null, registrationRequestKey, applicantName: input.applicantName,
    applicantData: input.applicantData, guardianData: input.guardian, customFieldValues: input.customFieldValues,
    rulesSnapshot: rules, registeredAt: status === "REGISTERED" ? new Date() : null,
    ...(enquiryId ? { enquiry: { connect: { id: enquiryId } } } : {}),
  }, include: { guardians: { include: { guardian: true } }, schoolClass: true } });
  if (input.guardian.name) {
    const guardian = existingGuardianId
      ? await prisma.guardian.findUnique({ where: { id: existingGuardianId } })
      : await prisma.guardian.create({ data: { schoolId: input.schoolId, name: input.guardian.name, phone: input.guardian.phone || null, email: input.guardian.email || null, relationship: input.guardian.relationship || null } });
    if (!guardian || guardian.schoolId !== input.schoolId) throw Object.assign(new Error("Parent account is not linked to a guardian in this school."), { status: 403 });
    await prisma.applicationGuardian.create({ data: { applicationId: row.id, guardianId: guardian.id, relationship: input.guardian.relationship || null, isPrimary: true, contactAllowed: true } });
  }
  return prisma.application.findUnique({ where: { id: row.id }, include: { guardians: { include: { guardian: true } }, schoolClass: true } });
}
async function recordFormFee(tx, schoolId, applicationId, amount, requestKey) {
  if (!amount) return null;
  const payment = await tx.demoPayment.create({ data: { applicationId, requestKey: `FORM-${createHash("sha256").update(requestKey).digest("hex")}`, amount, methodLabel: "DEMO FORM FEE", purpose: "APPLICATION_FORM_FEE" } });
  return tx.receipt.create({ data: { schoolId, paymentId: payment.id, number: `FORM-${new Date().getFullYear().toString().slice(-2)}-${randomBytes(5).toString("hex").toUpperCase()}`, amount } });
}

export function registerAdmissionRoutes(app, prisma) {
  app.post("/api/local-application-imports", async (req, res, next) => {
    const data = parse(localApplicationImportInput, req.body, res); if (!data) return;
    if (!req.auth.schoolId) return fail(res, 403, "A school admin account is required to import local applications.");
    try {
      const schoolId = req.auth.schoolId;
      const requestKey = `LOCAL-${createHash("sha256").update(`${schoolId}:${data.localId}`).digest("hex")}`;
      const prior = await prisma.application.findUnique({ where: { registrationRequestKey: requestKey } });
      if (prior) return res.json({ id: prior.id, reference: prior.reference, alreadyImported: true });
      const [year, schoolClass] = await Promise.all([
        prisma.academicYear.findFirst({ where: { schoolId, name: { equals: data.academicYearName }, isArchived: false } }),
        prisma.schoolClass.findFirst({ where: { schoolId, name: { equals: data.className }, isArchived: false } }),
      ]);
      if (!year || !schoolClass) return fail(res, 409, `Cannot import ${data.reference || data.localId}: Academic Year or Class “${data.academicYearName} / ${data.className}” is not configured for your school.`);
      let sectionId = null;
      if (data.sectionName) {
        const section = await prisma.section.findFirst({ where: { schoolId, classId: schoolClass.id, name: { equals: data.sectionName }, isArchived: false } });
        if (section) sectionId = section.id;
      }
      if (data.reference) {
        const byReference = await prisma.application.findFirst({ where: { schoolId, reference: data.reference } });
        if (byReference) {
          if (byReference.applicantName !== data.applicantName) return fail(res, 409, `Application number ${data.reference} already belongs to another student in this school.`);
          return res.json({ id: byReference.id, reference: byReference.reference, alreadyImported: true });
        }
      }
      const rules = await getRules(prisma, schoolId, year.id, schoolClass.id);
      const fieldErrors = requiredFieldErrors(rules.requiredFields, data.customFieldValues);
      if (fieldErrors.length) return fail(res, 409, `Cannot import ${data.reference || data.localId}: required application fields are missing.`, fieldErrors);
      const saved = await prisma.$transaction(async (tx) => createApplication(tx, {
        schoolId, academicYearId: year.id, classId: schoolClass.id, sectionId,
        applicantName: data.applicantName, applicantData: data.applicantData, guardian: data.guardian,
        customFieldValues: data.customFieldValues,
      }, rules, { status: "REGISTERED", registrationRequestKey: requestKey, providedReference: data.reference }));
      res.status(201).json({ id: saved.id, reference: saved.reference, alreadyImported: false });
    } catch (error) { if (error.code === "P2002") return fail(res, 409, "This local application was imported by another request. Refresh the Applications list."); next(error); }
  });
  app.get("/api/applications/:id/fee-assignment-options", async (req, res, next) => {
    try {
      const item = await prisma.application.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { schoolClass: true, academicYear: true } });
      if (!item) return fail(res, 404, "Application not found in your school.");
      if (!item.academicYear || item.academicYear.schoolId !== item.schoolId || !item.schoolClass || item.schoolClass.schoolId !== item.schoolId) return fail(res, 409, "The application's Academic Year and Class do not belong to its school.");
      const structure = await prisma.feeStructure.findFirst({
        where: { schoolId: item.schoolId, academicYearId: item.academicYearId, classId: item.classId, isActive: true },
        orderBy: { versionNumber: "desc" }, include: { details: { include: { feeHead: true } } },
      });
      if (!structure || !structure.details.length) return fail(res, 409, `No active Fee Structure is configured for ${item.schoolClass.name} · ${item.academicYear.name}. Configure one before approving this admission.`);
      const lines = structure.details.map(({ feeHead, amount }) => ({ feeHeadId: feeHead.id, name: feeHead.name, code: feeHead.code, amount: Number(amount) }));
      const totalAmount = Math.round(lines.reduce((sum, line) => sum + Math.round(line.amount * 100), 0));
      const assignment = await prisma.studentFeeAssignment.findUnique({ where: { applicationId: item.id }, include: { installments: { orderBy: { installmentNumber: "asc" } } } });
      res.json({ application: { id: item.id, reference: item.reference, applicantName: item.applicantName, academicYear: item.academicYear.name, className: item.schoolClass.name }, feeStructureId: structure.id, lines, totalAmount: totalAmount / 100, existingAssignment: assignment });
    } catch (error) { next(error); }
  });
  app.get("/api/public/inquiry-options", async (_req, res, next) => {
    try {
      const schools = await prisma.school.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, include: { years: { where: { isArchived: false }, orderBy: [{ isActive: "desc" }, { startsOn: "desc" }] }, classes: { where: { isArchived: false }, orderBy: { sortOrder: "asc" } } } });
      res.json(schools.map((school) => ({ id: school.id, name: school.name, slug: school.slug, logoPath: school.logoPath, years: school.years, classes: school.classes })));
    } catch (error) { next(error); }
  });
  app.post("/api/public/inquiries", async (req, res, next) => {
    const data = parse(publicInquiryInput, req.body, res); if (!data) return;
    try {
      if (!(await schoolScope(prisma, data.schoolId, data.academicYearId, data.classId))) return fail(res, 404, "School, academic year or class was not found.");
      const { schoolId, academicYearId, classId, ...details } = data;
      const enquiry = await prisma.enquiry.create({ data: { schoolId, academicYearId, classId, applicantName: data.applicantName, guardianName: data.fatherName || data.motherName, phone: data.fatherContact || data.motherContact, source: data.source || null, details } });
      res.status(201).json({ id: enquiry.id, inquiryNumber: `INQ-${enquiry.id.slice(-8).toUpperCase()}`, applicantName: enquiry.applicantName, schoolId, academicYearId, classId, createdAt: enquiry.createdAt });
    } catch (error) { next(error); }
  });
  app.get("/api/enquiries", async (req, res, next) => {
    const { schoolId, yearId, classId, q, owner, outstanding } = req.query;
    if (typeof schoolId !== "string" || typeof yearId !== "string") return fail(res, 400, "schoolId and yearId are required.");
    try {
      const scope = await schoolScope(prisma, schoolId, yearId, typeof classId === "string" && classId ? classId : undefined);
      if (!scope && typeof classId === "string" && classId) return fail(res, 404, "School, year or class was not found in this school.");
      const where = { schoolId, academicYearId: yearId, ...(typeof classId === "string" && classId ? { classId } : {}), isArchived: false };
      if (typeof q === "string" && q.trim()) where.OR = [{ applicantName: { contains: q.trim() } }, { guardianName: { contains: q.trim() } }, { phone: { contains: q.trim() } }];
      const followUpFilter = {};
      if (typeof owner === "string" && owner) followUpFilter.ownerLabel = owner;
      if (outstanding === "true") Object.assign(followUpFilter, { completedAt: null, dueAt: { lte: new Date() } });
      if (Object.keys(followUpFilter).length) where.followUps = { some: followUpFilter };
      const rows = await prisma.enquiry.findMany({ where, orderBy: { createdAt: "desc" }, include: { followUps: { orderBy: { dueAt: "asc" } }, statusHistory: { orderBy: { createdAt: "desc" } }, application: { select: { id: true, reference: true, status: true } } } });
      res.json(rows);
    } catch (error) { next(error); }
  });
  app.post("/api/enquiries", async (req, res, next) => {
    const data = parse(enquiryInput, req.body, res); if (!data) return;
    try {
      if (!(await schoolScope(prisma, data.schoolId, data.academicYearId, data.classId))) return fail(res, 404, "School, year or class was not found in this school.");
      const possibleDuplicates = await prisma.enquiry.findMany({ where: { schoolId: data.schoolId, academicYearId: data.academicYearId, classId: data.classId, isArchived: false, OR: [{ applicantName: { equals: data.applicantName } }, ...(data.phone ? [{ phone: data.phone }] : [])] }, take: 5, select: { id: true, applicantName: true, phone: true, createdAt: true } });
      const enquiry = await prisma.enquiry.create({ data: { ...data, guardianName: data.guardianName || null, phone: data.phone || null, source: data.source || null } });
      res.status(201).json({ enquiry, possibleDuplicates });
    } catch (error) { next(error); }
  });
  app.get("/api/enquiries/:id", async (req, res, next) => {
    try { const item = await prisma.enquiry.findUnique({ where: { id: req.params.id }, include: { followUps: { orderBy: { dueAt: "asc" } }, statusHistory: { orderBy: { createdAt: "desc" } }, application: true } }); if (!item) return fail(res, 404, "Enquiry not found."); res.json(item); } catch (error) { next(error); }
  });
  app.get("/api/enquiries/:id/form", async (req, res, next) => {
    try {
      const item = await prisma.enquiry.findUnique({
        where: { id: req.params.id },
        include: { school: true, academicYear: true, schoolClass: true, followUps: { orderBy: { dueAt: "asc" } }, statusHistory: { orderBy: { createdAt: "desc" } }, application: { select: { reference: true, status: true } } },
      });
      if (!item) return fail(res, 404, "Enquiry not found.");
      const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
      const row = (label, value) => `<div class="row"><span>${esc(label)}</span><strong>${esc(value || "—")}</strong></div>`;
      const d = item.details || {};
      const schoolObj = item.school || await prisma.school.findUnique({ where: { id: item.schoolId } });
      const yearObj = item.academicYear || await prisma.academicYear.findUnique({ where: { id: item.academicYearId } });
      const classObj = item.schoolClass || (item.classId ? await prisma.schoolClass.findUnique({ where: { id: item.classId } }) : null);
      const inqNo = `INQ-${item.id.slice(-8).toUpperCase()}`;
      const followUpRows = (item.followUps || []).map((f) => `<div class="row"><span>${esc(new Date(f.dueAt).toLocaleString("en-IN"))} · ${esc(f.ownerLabel)}</span><strong>${esc(f.notes)}${f.outcome ? ` (${esc(f.outcome)})` : ""}</strong></div>`).join("");
      const historyRows = (item.statusHistory || []).map((h) => `<div class="row"><span>${esc(h.fromStatus || "NEW")} → ${esc(h.toStatus)}</span><strong>${esc(h.note)}</strong></div>`).join("");
      res.type("html").send(`<!doctype html><html><head><meta charset="utf-8"><title>Enquiry Form · ${esc(inqNo)}</title><style>body{font:16px/1.6 Arial,sans-serif;color:#24372b;margin:32px;background:#f8faf8}.sheet{max-width:780px;margin:auto;background:#fff;border:1px solid #d5e0d8;border-radius:12px;padding:32px}.head{border-bottom:2px solid #e6eee8;padding-bottom:18px;margin-bottom:20px}h1{margin:0 0 4px;font-size:26px}h2{font-size:18px;margin:24px 0 8px;color:#17613d;border-bottom:1px solid #e6eee8;padding-bottom:4px}.row{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid #f0f4f1}.row span{color:#53675b}.actions{margin-top:24px}button{padding:11px 18px;border-radius:8px;border:1px solid #17613d;background:#17613d;color:#fff;cursor:pointer;font-weight:bold;font-size:15px}@media print{body{margin:0;background:#fff}.sheet{border:0;padding:0}.actions{display:none}}</style></head><body><main class="sheet"><div class="head"><small>DEMO ENQUIRY FORM · AADHAAR EXCLUDED</small><h1>${esc(schoolObj?.name || "")}</h1><p>${esc(yearObj?.name || "")}${classObj ? ` · ${esc(classObj.name)}` : ""}</p></div><h2>Enquiry Summary</h2>${row("Enquiry number", inqNo)}${row("Status", item.status)}${row("Created", new Date(item.createdAt).toLocaleString("en-IN"))}${row("Source", d.source || item.source)}${item.application ? row("Linked application", `${item.application.reference || "Draft"} (${item.application.status})`) : ""}<h2>Student Details</h2>${row("Child's full name", item.applicantName)}${row("Date of birth", d.dateOfBirth)}${row("Gender", d.gender)}${row("Last school attended", d.lastSchool)}${row("Last school board", d.lastSchoolBoard)}${row("Residential address", d.residentialAddress)}<h2>Parent / Guardian Details</h2>${row("Primary guardian", item.guardianName)}${row("Primary phone", item.phone)}${row("Father's name", d.fatherName)}${row("Father's qualification", d.fatherQualification)}${row("Father's occupation", d.fatherOccupation)}${row("Father's contact", d.fatherContact)}${row("Father's office address", d.fatherOfficeAddress)}${row("Mother's name", d.motherName)}${row("Mother's qualification", d.motherQualification)}${row("Mother's occupation", d.motherOccupation)}${row("Mother's contact", d.motherContact)}${row("Mother's office address", d.motherOfficeAddress)}${row("Parent signature", d.parentSignature)}${followUpRows ? `<h2>Follow-ups</h2>${followUpRows}` : ""}${historyRows ? `<h2>Status History</h2>${historyRows}` : ""}<div class="actions"><button onclick="window.print()">Print enquiry form</button></div></main></body></html>`);
    } catch (error) { next(error); }
  });
  app.patch("/api/enquiries/:id", async (req, res, next) => {
    const data = parse(enquiryInput.omit({ schoolId: true, academicYearId: true }).partial().refine((value) => Object.keys(value).length > 0), req.body, res); if (!data) return;
    try {
      const existing = await prisma.enquiry.findUnique({ where: { id: req.params.id } });
      if (!existing) return fail(res, 404, "Enquiry not found.");
      if (existing.applicationId) return fail(res, 409, "This enquiry is linked to an application and can no longer be edited here.");
      if (data.classId && !(await prisma.schoolClass.findFirst({ where: { id: data.classId, schoolId: existing.schoolId, isArchived: false } }))) return fail(res, 404, "Class was not found in this school.");
      res.json(await prisma.enquiry.update({ where: { id: req.params.id }, data: { ...data, guardianName: data.guardianName === "" ? null : data.guardianName, phone: data.phone === "" ? null : data.phone, source: data.source === "" ? null : data.source } }));
    } catch (error) { next(error); }
  });
  app.patch("/api/enquiries/:id/archive", async (req, res, next) => {
    try { const item = await prisma.enquiry.findUnique({ where: { id: req.params.id } }); if (!item) return fail(res, 404, "Enquiry not found."); if (item.status === "NOT_INTERESTED") return fail(res, 409, "Reopen this enquiry before archiving it so its history stays available."); res.json(await prisma.enquiry.update({ where: { id: item.id }, data: { isArchived: true } })); } catch (error) { next(error); }
  });
  app.delete("/api/enquiries/:id", async (req, res, next) => {
    try { const item = await prisma.enquiry.findUnique({ where: { id: req.params.id } }); if (!item) return fail(res, 404, "Enquiry not found."); if (item.status === "NOT_INTERESTED") return fail(res, 409, "Reopen this enquiry before removing it so its history stays available."); if (item.applicationId) return fail(res, 409, "Archive a linked enquiry to preserve its application history."); await prisma.enquiry.delete({ where: { id: item.id } }); res.status(204).end(); } catch (error) { next(error); }
  });

  app.get("/api/enquiries/:id/follow-ups", async (req, res, next) => {
    try { const enquiry = await prisma.enquiry.findUnique({ where: { id: req.params.id }, select: { id: true } }); if (!enquiry) return fail(res, 404, "Enquiry not found."); res.json(await prisma.followUp.findMany({ where: { enquiryId: enquiry.id }, orderBy: { dueAt: "asc" } })); } catch (error) { next(error); }
  });
  app.post("/api/enquiries/:id/follow-ups", async (req, res, next) => {
    const data = parse(followUpInput, req.body, res); if (!data) return;
    try {
      const enquiry = await prisma.enquiry.findUnique({ where: { id: req.params.id } }); if (!enquiry) return fail(res, 404, "Enquiry not found.");
      if (enquiry.applicationId && data.enquiryStatus === "NOT_INTERESTED") return fail(res, 409, "A linked enquiry cannot be closed as not interested.");
      const { enquiryStatus, ...fields } = data;
      const created = await prisma.$transaction(async (tx) => {
        const item = await tx.followUp.create({ data: { enquiryId: enquiry.id, ...fields, dueAt: new Date(fields.dueAt), completedAt: fields.completedAt ? new Date(fields.completedAt) : null } });
        if (enquiry.status !== enquiryStatus) {
          await tx.enquiry.update({ where: { id: enquiry.id }, data: { status: enquiryStatus } });
          await tx.enquiryStatusHistory.create({ data: { enquiryId: enquiry.id, fromStatus: enquiry.status, toStatus: enquiryStatus, note: fields.notes } });
        }
        return item;
      });
      res.status(201).json(created);
    } catch (error) { next(error); }
  });
  app.patch("/api/follow-ups/:id", async (req, res, next) => {
    const data = parse(followUpPatch, req.body, res); if (!data) return;
    try {
      const current = await prisma.followUp.findUnique({ where: { id: req.params.id }, include: { enquiry: true } }); if (!current) return fail(res, 404, "Follow-up not found.");
      if (current.enquiry.applicationId && data.enquiryStatus === "NOT_INTERESTED") return fail(res, 409, "A linked enquiry cannot be closed as not interested.");
      const { enquiryStatus, ...fields } = data;
      const saved = await prisma.$transaction(async (tx) => {
        const item = await tx.followUp.update({ where: { id: req.params.id }, data: { ...fields, ...(fields.dueAt ? { dueAt: new Date(fields.dueAt) } : {}), ...(fields.completedAt !== undefined ? { completedAt: fields.completedAt ? new Date(fields.completedAt) : null } : {}) } });
        if (enquiryStatus && current.enquiry.status !== enquiryStatus) {
          await tx.enquiry.update({ where: { id: current.enquiryId }, data: { status: enquiryStatus } });
          await tx.enquiryStatusHistory.create({ data: { enquiryId: current.enquiryId, fromStatus: current.enquiry.status, toStatus: enquiryStatus, note: fields.notes || fields.outcome || "Follow-up status updated." } });
        }
        return item;
      }); res.json(saved);
    } catch (error) { next(error); }
  });
  app.post("/api/enquiries/:id/reopen", async (req, res, next) => {
    const data = parse(reopenEnquiryInput, req.body, res); if (!data) return;
    try {
      const enquiry = await prisma.enquiry.findUnique({ where: { id: req.params.id } });
      if (!enquiry) return fail(res, 404, "Enquiry not found.");
      if (enquiry.status !== "NOT_INTERESTED") return fail(res, 409, "Only a not-interested enquiry can be reopened.");
      const saved = await prisma.$transaction(async (tx) => {
        const result = await tx.enquiry.updateMany({ where: { id: enquiry.id, status: "NOT_INTERESTED" }, data: { status: "INTERESTED" } });
        if (!result.count) throw Object.assign(new Error("This enquiry changed before it could be reopened."), { status: 409 });
        await tx.enquiryStatusHistory.create({ data: { enquiryId: enquiry.id, fromStatus: "NOT_INTERESTED", toStatus: "INTERESTED", note: data.note } });
        return tx.enquiry.findUnique({ where: { id: enquiry.id }, include: { statusHistory: { orderBy: { createdAt: "desc" } } } });
      }); res.json(saved);
    } catch (error) { if (error.status) return fail(res, error.status, error.message); next(error); }
  });
  app.delete("/api/follow-ups/:id", async (req, res, next) => { try { await prisma.followUp.delete({ where: { id: req.params.id } }); res.status(204).end(); } catch (error) { next(error); } });

  app.get("/api/applications", async (req, res, next) => {
    const { schoolId, yearId, classId, status, q } = req.query;
    const scopedSchoolId = req.auth.schoolId || schoolId;
    if (typeof scopedSchoolId !== "string" || (yearId && typeof yearId !== "string")) return fail(res, 400, "A school and a valid Academic Year are required.");
    if (typeof status === "string" && status && !applicationStatuses.includes(status)) return fail(res, 400, "Choose a valid application status.");
    try {
      const where = { schoolId: scopedSchoolId, ...(typeof yearId === "string" && yearId ? { academicYearId: yearId } : {}), ...(typeof classId === "string" && classId ? { classId } : {}), ...(typeof status === "string" && status ? { status } : {}) };
      if (typeof q === "string" && q.trim()) where.OR = [{ applicantName: { contains: q.trim() } }, { reference: { contains: q.trim() } }];
      res.json(await prisma.application.findMany({ where, orderBy: { createdAt: "desc" }, include: { schoolClass: true, academicYear: true, section: true, student: true, guardians: { include: { guardian: true } }, documents: { orderBy: { createdAt: "desc" } }, decisions: { orderBy: { createdAt: "desc" }, take: 1 } } }));
    } catch (error) { next(error); }
  });
  app.post("/api/applications", async (req, res, next) => {
    const data = parse(applicationInput, req.body, res); if (!data) return;
    try {
      const scope = await schoolScope(prisma, data.schoolId, data.academicYearId, data.classId);
      if (!scope) return fail(res, 404, "School, year or class was not found in this school.");
      if (data.sectionId) { const section = await prisma.section.findFirst({ where: { id: data.sectionId, classId: data.classId, schoolId: data.schoolId, isArchived: false } }); if (!section) return fail(res, 404, "Section was not found in this class."); }
      res.status(201).json(await createApplication(prisma, data, await getRules(prisma, data.schoolId, data.academicYearId, data.classId)));
    } catch (error) { next(error); }
  });
  app.get("/api/applications/:id", async (req, res, next) => {
    try { const item = await prisma.application.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { schoolClass: true, academicYear: true, section: true, student: true, guardians: { include: { guardian: true } }, documents: { orderBy: { createdAt: "desc" } }, decisions: { orderBy: { createdAt: "desc" } }, enquiry: true } }); if (!item) return fail(res, 404, "Application not found in your school."); res.json(item); } catch (error) { next(error); }
  });
  app.patch("/api/applications/:id", async (req, res, next) => {
    const data = parse(applicationPatch, req.body, res); if (!data) return;
    try {
      const current = await prisma.application.findUnique({ where: { id: req.params.id } });
      if (!current) return fail(res, 404, "Application not found.");
      if (!["DRAFT", "RETURNED"].includes(current.status)) return fail(res, 409, "Only a draft or returned application can be edited.");
      if (data.sectionId) { const section = await prisma.section.findFirst({ where: { id: data.sectionId, schoolId: current.schoolId, classId: current.classId, isArchived: false } }); if (!section) return fail(res, 404, "Section was not found in this class."); }
      const { guardian, ...fields } = data;
      const updated = await prisma.$transaction(async (tx) => {
        await tx.application.update({ where: { id: current.id }, data: fields });
        if (guardian) {
          const currentLink = await tx.applicationGuardian.findFirst({ where: { applicationId: current.id, isPrimary: true } });
          if (currentLink) await tx.guardian.update({ where: { id: currentLink.guardianId }, data: { name: guardian.name, phone: guardian.phone || null, email: guardian.email || null, relationship: guardian.relationship || null } });
          else { const created = await tx.guardian.create({ data: { schoolId: current.schoolId, name: guardian.name, phone: guardian.phone || null, email: guardian.email || null, relationship: guardian.relationship || null } }); await tx.applicationGuardian.create({ data: { applicationId: current.id, guardianId: created.id, relationship: guardian.relationship || null, isPrimary: true } }); }
          await tx.application.update({ where: { id: current.id }, data: { guardianData: guardian } });
        }
        return tx.application.findUnique({ where: { id: current.id }, include: { guardians: { include: { guardian: true } }, schoolClass: true } });
      }); res.json(updated);
    } catch (error) { next(error); }
  });
  app.delete("/api/applications/:id", async (req, res, next) => {
    try {
      const item = await prisma.application.findUnique({ where: { id: req.params.id } });
      if (!item) return fail(res, 404, "Application not found.");
      if (item.status !== "DRAFT" || item.reference) return fail(res, 409, "Only an unregistered draft can be deleted.");
      await prisma.application.delete({ where: { id: item.id } });
      res.status(204).end();
    } catch (error) { next(error); }
  });

  app.post("/api/enquiries/:id/application", async (req, res, next) => {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const enquiry = await tx.enquiry.findUnique({ where: { id: req.params.id } });
        if (!enquiry) throw Object.assign(new Error("Enquiry not found."), { status: 404 });
        if (enquiry.status !== "INTERESTED") throw Object.assign(new Error("Only an interested enquiry can be converted or linked to an application."), { status: 409 });
        if (enquiry.applicationId) return { application: await tx.application.findUnique({ where: { id: enquiry.applicationId }, include: { schoolClass: true, guardians: { include: { guardian: true } } } }), created: false };
        const scope = await schoolScope(tx, enquiry.schoolId, enquiry.academicYearId, enquiry.classId);
        if (!scope) throw Object.assign(new Error("The enquiry school, year or class is no longer active."), { status: 409 });
        const input = { schoolId: enquiry.schoolId, academicYearId: enquiry.academicYearId, classId: enquiry.classId, applicantName: enquiry.applicantName, applicantData: {}, guardian: { name: enquiry.guardianName || "", phone: enquiry.phone || "", email: "", relationship: "" }, customFieldValues: {} };
        const application = await createApplication(tx, input, await getRules(tx, enquiry.schoolId, enquiry.academicYearId, enquiry.classId), { enquiryId: enquiry.id });
        await tx.enquiry.update({ where: { id: enquiry.id }, data: { applicationId: application.id } });
        return { application, created: true };
      });
      res.status(result.created ? 201 : 200).json(result.application);
    } catch (error) { next(error); }
  });
  app.post("/api/applications/:id/register", async (req, res, next) => {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const item = await tx.application.findUnique({ where: { id: req.params.id } });
        if (!item) throw Object.assign(new Error("Application not found."), { status: 404 });
        if (item.status !== "DRAFT") return { item, changed: false };
        const errors = requiredFieldErrors(item.rulesSnapshot?.requiredFields || [], item.customFieldValues);
        if (!String(item.applicantName || "").trim()) errors.push({ path: "applicantName", message: "Applicant name is required." });
        if (!String(item.guardianData?.name || "").trim()) errors.push({ path: "guardian.name", message: "Guardian name is required." });
        if (errors.length) throw Object.assign(new Error("Complete the required fields before registration."), { status: 400, details: errors });
        assertTransition(item.status, "REGISTERED");
        const result = await tx.application.updateMany({ where: { id: item.id, status: "DRAFT" }, data: { status: "REGISTERED", reference: reference(), registeredAt: new Date() } });
        const saved = await tx.application.findUnique({ where: { id: item.id }, include: { schoolClass: true, guardians: { include: { guardian: true } } } });
        return { item: saved, changed: result.count === 1 };
      });
      res.status(result.changed ? 200 : 200).json(result.item);
    } catch (error) { if (error.details) return fail(res, error.status || 400, error.message, error.details); next(error); }
  });
  app.post("/api/applications/:id/resubmit", async (req, res, next) => {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const item = await tx.application.findUnique({ where: { id: req.params.id } });
        if (!item) throw Object.assign(new Error("Application not found."), { status: 404 });
        assertTransition(item.status, "REGISTERED");
        const errors = requiredFieldErrors(item.rulesSnapshot?.requiredFields || [], item.customFieldValues);
        if (errors.length) throw Object.assign(new Error("Complete the returned fields before resubmitting."), { status: 400, details: errors });
        const saved = await tx.application.update({ where: { id: item.id }, data: { status: "REGISTERED" }, include: { schoolClass: true } });
        return saved;
      }); res.json(result);
    } catch (error) { if (error.details) return fail(res, error.status || 400, error.message, error.details); next(error); }
  });
  app.post("/api/applications/:id/decision", async (req, res, next) => {
    const data = parse(decisionInput, req.body, res); if (!data) return;
    try {
      const result = await prisma.$transaction(async (tx) => {
        const item = await tx.application.findUnique({ where: { id: req.params.id } });
        if (!item) throw Object.assign(new Error("Application not found."), { status: 404 });
        if (item.schoolId !== req.auth.schoolId) throw Object.assign(new Error("This application is outside your school."), { status: 403 });
        const nextStatus = data.decision === "APPROVED" ? "APPROVED" : data.decision === "REJECTED" ? "REJECTED" : "RETURNED";
        assertTransition(item.status, nextStatus);
        let feeAssignmentData = null;
        if (data.decision === "APPROVED") {
          if (!data.feeAssignment) throw Object.assign(new Error("Choose a payment type and confirm the fee assignment before approving."), { status: 400 });
          const existingAssignment = await tx.studentFeeAssignment.findUnique({ where: { applicationId: item.id } });
          if (existingAssignment) throw Object.assign(new Error("A fee assignment already exists for this application."), { status: 409 });
          const [year, schoolClass] = await Promise.all([
            tx.academicYear.findFirst({ where: { id: item.academicYearId, schoolId: req.auth.schoolId, isArchived: false } }),
            tx.schoolClass.findFirst({ where: { id: item.classId, schoolId: req.auth.schoolId, isArchived: false } }),
          ]);
          if (!year || !schoolClass) throw Object.assign(new Error("The application's Academic Year and Class must belong to your school."), { status: 409 });
          const structure = await tx.feeStructure.findFirst({
            where: { schoolId: req.auth.schoolId, academicYearId: item.academicYearId, classId: item.classId, isActive: true },
            orderBy: { versionNumber: "desc" }, include: { details: { include: { feeHead: true } } },
          });
          if (!structure || !structure.details.length) throw Object.assign(new Error("No active Fee Structure is configured for this student's Academic Year and Class."), { status: 409 });
          const feeSnapshot = structure.details.map(({ feeHead, amount }) => ({ feeHeadId: feeHead.id, name: feeHead.name, code: feeHead.code, amount: Number(amount) }));
          const totalCents = feeSnapshot.reduce((sum, line) => sum + Math.round(line.amount * 100), 0);
          const installments = data.feeAssignment.installments || [];
          if (data.feeAssignment.paymentType === "FULL") {
            if (installments.length || data.feeAssignment.installmentFrequency) throw Object.assign(new Error("Full Payment must not include an installment schedule."), { status: 400 });
          } else {
            if (!data.feeAssignment.installmentFrequency) throw Object.assign(new Error("Select Monthly or Quarterly installments."), { status: 400 });
            if (installments.length < 2) throw Object.assign(new Error("An installment plan must contain at least two installments."), { status: 400 });
            const dates = installments.map((row) => row.dueDate);
            if (dates.some((date, index) => index > 0 && date <= dates[index - 1])) throw Object.assign(new Error("Installment due dates must be in increasing order."), { status: 400 });
            const installmentCents = installments.reduce((sum, row) => sum + Math.round(row.amount * 100), 0);
            if (installmentCents !== totalCents) throw Object.assign(new Error("Installment amounts must add up exactly to the assigned fee."), { status: 400 });
          }
          feeAssignmentData = { structure, feeSnapshot, totalCents, installments, paymentType: data.feeAssignment.paymentType, installmentFrequency: data.feeAssignment.installmentFrequency || null };
          const rules = item.rulesSnapshot || {};
          if (rules.entranceExamEnabled) {
            const results = await tx.examResult.findMany({ where: { applicationId: item.id }, include: { slot: true } });
            const result = results.filter((row) => row.slot.schoolId === item.schoolId && row.slot.academicYearId === item.academicYearId && row.slot.classId === item.classId).sort((a, b) => new Date(b.slot.startsAt) - new Date(a.slot.startsAt))[0];
            if (!result) throw Object.assign(new Error("Save an entrance exam score before approval."), { status: 400 });
            if (Number(result.score) > Number(result.slot.maximumScore)) throw Object.assign(new Error("The entrance exam score exceeds its configured maximum."), { status: 400 });
          }
          if (rules.interviewRequired) {
            const results = await tx.interviewResult.findMany({ where: { applicationId: item.id }, include: { slot: true } });
            if (!results.some((row) => row.slot.schoolId === item.schoolId && row.slot.academicYearId === item.academicYearId && row.slot.classId === item.classId && row.outcome.trim())) throw Object.assign(new Error("Save the required interview outcome before approval."), { status: 400 });
          }
          const requiredDocuments = requiredDocumentTypesFromRules(rules);
          if (requiredDocuments.length) {
            const documents = await tx.applicationDocument.findMany({ where: { applicationId: item.id }, orderBy: { createdAt: "desc" }, select: { typeSnapshot: true, reviewStatus: true } });
            const latest = new Map();
            for (const document of documents) if (!latest.has(document.typeSnapshot)) latest.set(document.typeSnapshot, document.reviewStatus);
            const missing = requiredDocuments.filter((type) => latest.get(type) !== "APPROVED");
            if (missing.length) throw Object.assign(new Error(`Verify every required document before approval: ${missing.join(", ")}.`), { status: 400 });
          }
        }
        const changed = await tx.application.updateMany({ where: { id: item.id, status: "REGISTERED" }, data: { status: nextStatus } });
        if (changed.count !== 1) {
          const latest = await tx.application.findUnique({ where: { id: item.id } });
          if (latest) assertTransition(latest.status, nextStatus);
          throw Object.assign(new Error("A decision was saved for this application before this request completed."), { status: 409 });
        }
        const updated = await tx.application.findUnique({ where: { id: item.id } });
        let feeAssignment = null;
        if (feeAssignmentData) {
          const student = await tx.student.create({ data: {
            schoolId: item.schoolId, applicationId: item.id,
            admissionNo: item.reference || `ADM-${item.id.slice(-12).toUpperCase()}`, name: item.applicantName,
          } });
          feeAssignment = await tx.studentFeeAssignment.create({ data: {
            schoolId: item.schoolId, applicationId: item.id, studentId: student.id,
            feeStructureId: feeAssignmentData.structure.id, academicYearId: item.academicYearId, classId: item.classId,
            paymentType: feeAssignmentData.paymentType, installmentFrequency: feeAssignmentData.installmentFrequency,
            totalAmount: feeAssignmentData.totalCents / 100, feeSnapshot: feeAssignmentData.feeSnapshot, createdById: req.auth.id,
            installments: { create: feeAssignmentData.installments.map((row, index) => ({ installmentNumber: index + 1, amount: row.amount, dueAt: new Date(`${row.dueDate}T00:00:00.000Z`) })) },
          }, include: { installments: { orderBy: { installmentNumber: "asc" } } } });
        }
        const decision = await tx.admissionDecision.create({ data: { applicationId: item.id, decision: data.decision, remarks: data.remarks, presenterId: req.auth.id } });
        return { application: updated, decision, ...(feeAssignment ? { feeAssignment } : {}) };
      }); res.json(result);
    } catch (error) { if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message); if (error.status) return fail(res, error.status, error.message); next(error); }
  });

  app.get("/api/dashboard/parent-guardians", async (req, res, next) => {
    const { yearId } = req.query; const schoolId = req.auth.schoolId;
    if (typeof schoolId !== "string" || typeof yearId !== "string") return fail(res, 400, "schoolId and yearId are required.");
    try {
      const guardians = await prisma.guardian.findMany({
        where: { schoolId, applications: { some: { application: { schoolId, academicYearId: yearId } } } },
        orderBy: { name: "asc" },
        select: { id: true, name: true, phone: true, email: true, applications: { where: { application: { schoolId, academicYearId: yearId } }, select: { application: { select: { id: true, reference: true, status: true, applicantName: true, registeredAt: true, schoolClass: { select: { name: true } } } } } } },
      });
      res.json(guardians.map((guardian) => ({ ...guardian, applications: guardian.applications.map(({ application }) => application) })));
    } catch (error) { next(error); }
  });

  app.get("/api/parent/guardians", async (req, res, next) => {
    const { yearId } = req.query; const schoolId = req.auth.schoolId;
    if (req.query.schoolId && req.query.schoolId !== schoolId) return fail(res, 403, "This request is outside your school.");
    if (typeof schoolId !== "string" || typeof yearId !== "string") return fail(res, 400, "schoolId and yearId are required.");
    try {
      const guardians = await prisma.guardian.findMany({
        where: { schoolId, portalUsers: { some: { parentUserId: req.auth.id } }, applications: { some: { application: { schoolId, academicYearId: yearId } } } },
        orderBy: { name: "asc" },
        select: { id: true, name: true, phone: true, email: true, applications: { where: { application: { schoolId, academicYearId: yearId } }, select: { application: { select: { id: true, reference: true, status: true, applicantName: true, registeredAt: true, schoolClass: { select: { name: true } } } } } } },
      });
      res.json(guardians.map((guardian) => ({ ...guardian, applications: guardian.applications.map(({ application }) => application) })));
    } catch (error) { next(error); }
  });

  app.get("/api/parent/applications", async (req, res, next) => {
    try { const items = await prisma.application.findMany({ where: parentOwnedApplicationWhere(req.auth), orderBy: { createdAt: "desc" }, include: { schoolClass: true, section: true, enquiry: { select: { id: true, details: true, createdAt: true } }, documents: { orderBy: { createdAt: "desc" } }, payments: { include: { receipt: true, reversal: true }, orderBy: { createdAt: "asc" } }, decisions: { orderBy: { createdAt: "desc" }, take: 1 }, guardians: { include: { guardian: true } } } }); res.json(items); } catch (error) { next(error); }
  });
  app.get("/api/parent/profile", async (req, res, next) => {
    try { const school = await prisma.school.findFirst({ where: { id: req.auth.schoolId, isActive: true }, select: { id: true, name: true, slug: true, logoPath: true } }); if (!school) return fail(res, 404, "Your school is unavailable."); res.json({ username: req.auth.username, school }); } catch (error) { next(error); }
  });
  app.get("/api/parent/applications/:id", async (req, res, next) => {
    try { const item = await prisma.application.findFirst({ where: { id: req.params.id, ...parentOwnedApplicationWhere(req.auth) }, include: { schoolClass: true, section: true, enquiry: { select: { id: true, details: true, createdAt: true } }, documents: { orderBy: { createdAt: "desc" } }, payments: { include: { receipt: true, reversal: true }, orderBy: { createdAt: "asc" } }, decisions: { orderBy: { createdAt: "desc" } }, guardians: { include: { guardian: true } } } }); if (!item) return fail(res, 404, "Application not found in your parent portal."); res.json(item); } catch (error) { next(error); }
  });
  app.patch("/api/parent/applications/:id", async (req, res, next) => {
    const data = parse(parentCorrectionPatch, req.body, res); if (!data) return;
    try { const item = await prisma.application.findFirst({ where: { id: req.params.id, ...parentOwnedApplicationWhere(req.auth) } }); if (!item) return fail(res, 404, "Application not found in your parent portal."); if (item.status === "REJECTED") return fail(res, 409, "Rejected applications are final."); if (item.status !== "RETURNED") return fail(res, 409, "Only an application returned for correction can be edited."); res.json(await prisma.application.update({ where: { id: item.id }, data })); } catch (error) { next(error); }
  });
  app.post("/api/parent/applications/:id/resubmit", async (req, res, next) => {
    try { const item = await prisma.application.findFirst({ where: { id: req.params.id, ...parentOwnedApplicationWhere(req.auth) } }); if (!item) return fail(res, 404, "Application not found in your parent portal."); if (item.status === "REJECTED") return fail(res, 409, "Rejected applications are final."); assertTransition(item.status, "REGISTERED"); const errors = requiredFieldErrors(item.rulesSnapshot?.requiredFields || [], item.customFieldValues); if (errors.length) return fail(res, 400, "Complete the returned fields before resubmitting.", errors); const changed = await prisma.application.updateMany({ where: { id: item.id, status: "RETURNED" }, data: { status: "REGISTERED" } }); if (!changed.count) return fail(res, 409, "This application has already changed status."); res.json(await prisma.application.findUnique({ where: { id: item.id } })); } catch (error) { if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message); next(error); }
  });

  app.get("/api/parent-access", async (req, res, next) => {
    try { const guardians = await prisma.guardian.findMany({ where: { schoolId: req.auth.schoolId }, orderBy: { name: "asc" }, include: { applications: { include: { application: { select: { id: true, applicantName: true, reference: true, status: true, academicYearId: true, classId: true } } } }, portalUsers: { include: { parentUser: { select: { id: true, username: true, isActive: true } } } } } }); res.json(guardians.map((item) => ({ id: item.id, name: item.name, phone: item.phone, applications: item.applications.map((link) => link.application), parentUsers: item.portalUsers.map((link) => link.parentUser) }))); } catch (error) { next(error); }
  });
  app.get("/api/parent-users", async (req, res, next) => {
    try { res.json(await prisma.portalUser.findMany({ where: { schoolId: req.auth.schoolId, role: "PARENT_STUDENT", isActive: true }, orderBy: { username: "asc" }, select: { id: true, username: true } })); } catch (error) { next(error); }
  });
  app.post("/api/guardians/:id/portal-access", async (req, res, next) => {
    const data = parse(parentAccessInput, req.body, res); if (!data) return;
    try {
      const guardian = await prisma.guardian.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!guardian) return fail(res, 404, "Guardian not found in your school.");
      if (data.mode === "link") {
        const parent = await prisma.portalUser.findFirst({ where: { id: data.parentUserId, role: "PARENT_STUDENT", schoolId: req.auth.schoolId, isActive: true } });
        if (!parent) return fail(res, 404, "Choose an active parent account from this school.");
        if (await prisma.parentGuardianAccess.findUnique({ where: { parentUserId_guardianId: { parentUserId: parent.id, guardianId: guardian.id } } })) return fail(res, 409, "This guardian is already linked to that account.");
        await prisma.parentGuardianAccess.create({ data: { parentUserId: parent.id, guardianId: guardian.id } }); return res.status(201).json({ linked: true });
      }
      const appLink = await prisma.applicationGuardian.findFirst({ where: { guardianId: guardian.id }, include: { application: { include: { academicYear: { select: { name: true } } } } } });
      const activeYear = appLink?.application?.academicYear || await prisma.academicYear.findFirst({ where: { schoolId: req.auth.schoolId, isArchived: false }, orderBy: [{ isActive: "desc" }, { startsOn: "desc" }], select: { name: true } });
      await prisma.$transaction(async (tx) => {
        const username = await nextParentUsername(tx, activeYear?.name);
        const temporaryPassword = generateShortPassword();
        const user = await tx.portalUser.create({ data: { username, passwordHash: await bcrypt.hash(temporaryPassword, 12), role: "PARENT_STUDENT", schoolId: req.auth.schoolId, mustChangePassword: false } });
        await tx.parentGuardianAccess.create({ data: { parentUserId: user.id, guardianId: guardian.id } });
        return user;
      });
      res.status(201).json({ linked: true });
    } catch (error) { if (error.code === "P2002") return fail(res, 409, "This guardian already has a portal link or username."); next(error); }
  });
  app.post("/api/parent-users/:id/reset-password", async (req, res, next) => {
    try { const user = await prisma.portalUser.findFirst({ where: { id: req.params.id, role: "PARENT_STUDENT", schoolId: req.auth.schoolId } }); if (!user) return fail(res, 404, "Parent account not found in your school."); const temporaryPassword = generateShortPassword(); await prisma.portalUser.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(temporaryPassword, 12), mustChangePassword: false, credentialVersion: { increment: 1 } } }); res.json({ reset: true }); } catch (error) { next(error); }
  });

  app.get("/api/public/schools/:slug/admission-form", async (req, res, next) => {
    try {
      const school = await prisma.school.findUnique({ where: { slug: req.params.slug } });
      if (!school || !school.isActive) return fail(res, 404, "This school’s admission form is not available.");
      const [years, classes] = await Promise.all([
        prisma.academicYear.findMany({ where: { schoolId: school.id, isArchived: false }, orderBy: [{ isActive: "desc" }, { startsOn: "desc" }] }),
        prisma.schoolClass.findMany({ where: { schoolId: school.id, isArchived: false }, orderBy: { sortOrder: "asc" }, include: { sections: { where: { isArchived: false }, orderBy: { name: "asc" }, select: { id: true, name: true } } } }),
      ]);
      const yearId = typeof req.query.yearId === "string" ? req.query.yearId : years.find((item) => item.isActive)?.id || years[0]?.id;
      const classId = typeof req.query.classId === "string" ? req.query.classId : undefined;
      const classItem = classId ? classes.find((item) => item.id === classId) : null;
      if (classId && !classItem) return fail(res, 404, "Class not found for this school.");
      const year = yearId ? years.find((item) => item.id === yearId) : null;
      if (yearId && !year) return fail(res, 404, "Academic year not found for this school.");
      const config = year && classItem ? await prisma.admissionConfig.findFirst({ where: { schoolId: school.id, academicYearId: year.id, classId: classItem.id, isActive: true }, orderBy: { version: "desc" } }) : null;
          res.json({ school: { id: school.id, name: school.name, slug: school.slug, logoPath: school.logoPath }, years: years.map(({ id, name, isActive }) => ({ id, name, isActive })), classes: classes.map(({ id, name, sections }) => ({ id, name, sections })), selectedYearId: year?.id || null, selectedClassId: classItem?.id || null, rules: jsonRules(config) });
    } catch (error) { next(error); }
  });
  app.post("/api/public/schools/:slug/applications", async (req, res, next) => {
    const data = parse(registrationInput, req.body, res); if (!data) return;
    try {
      const school = await prisma.school.findUnique({ where: { slug: req.params.slug } });
      if (!school || !school.isActive) return fail(res, 404, "This school’s admission form is not available.");
      const prior = await prisma.application.findUnique({ where: { registrationRequestKey: data.requestKey }, include: { payments: { include: { receipt: true } } } });
      if (prior) { if (prior.schoolId !== school.id) return fail(res, 409, "This request key was used for another school."); return res.json({ id: prior.id, reference: prior.reference, status: prior.status, alreadyCompleted: true, credentials: null, receipt: prior.payments.find((payment) => payment.purpose === "APPLICATION_FORM_FEE")?.receipt || null }); }
      if (school.id !== data.schoolId) return fail(res, 404, "This school’s admission form is not available.");
      const scope = await schoolScope(prisma, school.id, data.academicYearId, data.classId);
      if (!scope) return fail(res, 404, "School, year or class was not found in this school.");
      if (data.sectionId) { const section = await prisma.section.findFirst({ where: { id: data.sectionId, classId: data.classId, schoolId: school.id, isArchived: false } }); if (!section) return fail(res, 404, "Section was not found in this class."); }
      const rules = await getRules(prisma, school.id, data.academicYearId, data.classId);
      if (!data.guardian?.name) return fail(res, 400, "Parent or guardian details are required.");
      if (rules.formFee > 0 && !data.demoPaymentConfirmed) return fail(res, 402, `Complete the DEMO form-fee step of ₹${rules.formFee.toFixed(2)} before registration.`);
      const errors = requiredFieldErrors(rules.requiredFields, data.customFieldValues);
      if (errors.length) return fail(res, 400, "Complete the required school fields before submitting.", errors);
      assertTransition("DRAFT", "REGISTERED");
      const result = await prisma.$transaction(async (tx) => {
        const application = await createApplication(tx, data, rules, { status: "REGISTERED", registrationRequestKey: data.requestKey });
        const guardianId = application.guardians?.[0]?.guardianId;
        if (!guardianId) throw Object.assign(new Error("A parent or guardian is required to create the portal login."), { status: 400 });
        const username = await nextParentUsername(tx, scope.year.name);
        const temporaryPassword = generateShortPassword();
        const parent = await tx.portalUser.create({ data: { username, passwordHash: await bcrypt.hash(temporaryPassword, 12), role: "PARENT_STUDENT", schoolId: school.id, mustChangePassword: false } });
        await tx.parentGuardianAccess.create({ data: { parentUserId: parent.id, guardianId } });
        const receipt = await recordFormFee(tx, school.id, application.id, rules.formFee, data.requestKey);
        return { application, parent, receipt };
      });
      req.session.portalUserId = result.parent.id; req.session.username = result.parent.username; req.session.role = result.parent.role; req.session.schoolId = school.id; req.session.credentialVersion = result.parent.credentialVersion; req.session.mustChangePassword = false;
      res.status(201).json({ id: result.application.id, reference: result.application.reference, status: result.application.status, schoolName: school.name, className: scope.schoolClass.name, registeredAt: result.application.registeredAt, applicantName: result.application.applicantName, applicantData: result.application.applicantData, guardianData: result.application.guardianData, customFieldValues: result.application.customFieldValues, alreadyCompleted: false, credentials: null, receipt: result.receipt });
    } catch (error) {
      if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message);
      if (error.code === "P2002") { const [school, prior] = await Promise.all([prisma.school.findUnique({ where: { slug: req.params.slug } }), prisma.application.findUnique({ where: { registrationRequestKey: data.requestKey }, include: { payments: { include: { receipt: true } } } })]); if (prior && prior.schoolId === school?.id) return res.json({ id: prior.id, reference: prior.reference, status: prior.status, alreadyCompleted: true, credentials: null, receipt: prior.payments.find((payment) => payment.purpose === "APPLICATION_FORM_FEE")?.receipt || null }); }
      if (error.status) return fail(res, error.status, error.message);
      next(error);
    }
  });

  app.post("/api/parent/registrations", async (req, res, next) => {
    const data = parse(registrationInput, req.body, res); if (!data) return;
    if (data.schoolId !== req.auth.schoolId) return fail(res, 403, "A parent account can register children only in its own school.");
    try {
      const existing = await prisma.application.findUnique({ where: { registrationRequestKey: data.requestKey }, include: { payments: { include: { receipt: true } } } });
      if (existing) {
        const own = await prisma.application.findFirst({ where: { id: existing.id, ...parentOwnedApplicationWhere(req.auth) } });
        if (!own) return fail(res, 409, "This request key was used for another account or school.");
        return res.json({ id: existing.id, reference: existing.reference, status: existing.status, alreadyCompleted: true, credentials: null, receipt: existing.payments.find((payment) => payment.purpose === "APPLICATION_FORM_FEE")?.receipt || null });
      }
      const scope = await schoolScope(prisma, req.auth.schoolId, data.academicYearId, data.classId);
      if (!scope) return fail(res, 404, "Choose an active year and class in your school.");
      if (!data.applicantName?.trim()) return fail(res, 400, "Applicant name is required.");
      const rules = await getRules(prisma, req.auth.schoolId, data.academicYearId, data.classId);
      if (rules.formFee > 0 && !data.demoPaymentConfirmed) return fail(res, 402, `Complete the DEMO form-fee step of ₹${rules.formFee.toFixed(2)} before registration.`);
      const errors = requiredFieldErrors(rules.requiredFields, data.customFieldValues);
      if (errors.length) return fail(res, 400, "Complete the required school fields before submitting.", errors);
      const link = await prisma.parentGuardianAccess.findFirst({ where: { parentUserId: req.auth.id, guardian: { schoolId: req.auth.schoolId } }, include: { guardian: true } });
      if (!link) return fail(res, 403, "Ask your school admin to link a guardian record to this parent account.");
      assertTransition("DRAFT", "REGISTERED");
      const result = await prisma.$transaction(async (tx) => {
        const guardian = link.guardian;
        const input = { ...data, guardian: { name: guardian.name, phone: guardian.phone || "", email: guardian.email || "", relationship: guardian.relationship || "" } };
        const application = await createApplication(tx, input, rules, { status: "REGISTERED", registrationRequestKey: data.requestKey, existingGuardianId: guardian.id });
        const receipt = await recordFormFee(tx, req.auth.schoolId, application.id, rules.formFee, data.requestKey);
        return { application, receipt };
      });
      res.status(201).json({ id: result.application.id, reference: result.application.reference, status: result.application.status, alreadyCompleted: false, credentials: null, receipt: result.receipt });
    } catch (error) {
      if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message);
      if (error.code === "P2002") { const existing = await prisma.application.findUnique({ where: { registrationRequestKey: data.requestKey } }); if (existing?.schoolId === req.auth.schoolId) return res.json({ id: existing.id, reference: existing.reference, status: existing.status, alreadyCompleted: true, credentials: null, receipt: null }); }
      if (error.status) return fail(res, error.status, error.message);
      next(error);
    }
  });

  app.get("/api/dashboard", async (req, res, next) => {
    const { schoolId, yearId, classId, view } = req.query;
    if (typeof schoolId !== "string" || typeof yearId !== "string") return fail(res, 400, "schoolId and yearId are required.");
    const roles = ["SCHOOL_ADMIN", "PRINCIPAL", "ACCOUNTANT", "PARENT"];
    if (typeof view === "string" && !roles.includes(view)) return fail(res, 400, "Choose a supported dashboard view.");
    try {
      const school = await prisma.school.findFirst({ where: { id: schoolId, isActive: true } });
      const year = await prisma.academicYear.findFirst({ where: { id: yearId, schoolId, isArchived: false } });
      if (!school || !year) return fail(res, 404, "School or academic year not found.");
      const where = { schoolId, academicYearId: yearId, ...(typeof classId === "string" && classId ? { classId } : {}) };
      const enquiryWhere = { schoolId, academicYearId: yearId, isArchived: false, ...(typeof classId === "string" && classId ? { classId } : {}) };
      const [enquiryCount, draftApplications, pendingApplications, approved, rejected, returned, waitlisted, confirmed, cancelled, applicationRows, enquiryRows, sections, payments] = await Promise.all([
        prisma.enquiry.count({ where: enquiryWhere }),
        prisma.application.count({ where: { ...where, status: "DRAFT" } }),
        prisma.application.count({ where: { ...where, status: "REGISTERED" } }),
        prisma.application.count({ where: { ...where, status: "APPROVED" } }),
        prisma.application.count({ where: { ...where, status: "REJECTED" } }),
        prisma.application.count({ where: { ...where, status: "RETURNED" } }),
        prisma.application.count({ where: { ...where, status: "WAITLISTED" } }),
        prisma.application.count({ where: { ...where, status: "CONFIRMED" } }),
        prisma.application.count({ where: { ...where, status: "CANCELLED" } }),
        prisma.application.findMany({ where, select: { id: true, status: true, createdAt: true, classId: true, rulesSnapshot: true, schoolClass: { select: { name: true } } } }),
        prisma.enquiry.findMany({ where: enquiryWhere, select: { createdAt: true } }),
        prisma.section.findMany({ where: { schoolId, isArchived: false, ...(typeof classId === "string" && classId ? { classId } : {}) }, include: { schoolClass: { select: { name: true } }, enrolments: { where: { academicYearId: yearId, isActive: true }, select: { id: true } } } }),
        prisma.demoPayment.findMany({ where: { purpose: "ADMISSION_FEE", application: { schoolId, academicYearId: yearId, ...(typeof classId === "string" && classId ? { classId } : {}) } }, select: { amount: true, status: true } }),
      ]);
      const feeCharged = applicationRows.filter((item) => !["DRAFT", "REJECTED", "CANCELLED"].includes(item.status)).reduce((sum, item) => sum + Number(item.rulesSnapshot?.admissionFee || 0), 0);
      const feeRecorded = payments.filter((item) => item.status === "POSTED").reduce((sum, item) => sum + Number(item.amount), 0);
      const vacanciesByClass = new Map();
      for (const section of sections) {
        const key = section.classId; const current = vacanciesByClass.get(key) || { classId: key, className: section.schoolClass.name, seats: 0, occupied: 0 };
        current.seats += section.seatLimit; current.occupied += section.enrolments.length; vacanciesByClass.set(key, current);
      }
      const months = Array.from({ length: 12 }, (_, index) => { const date = new Date(year.startsOn); date.setMonth(date.getMonth() + index, 1); return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, label: new Intl.DateTimeFormat("en", { month: "short" }).format(date), enquiries: 0, registrations: 0, confirmations: 0 }; });
      const monthMap = new Map(months.map((item) => [item.key, item]));
      for (const item of enquiryRows) { const date = new Date(item.createdAt); const point = monthMap.get(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`); if (point) point.enquiries += 1; }
      for (const item of applicationRows) { const date = new Date(item.createdAt); const point = monthMap.get(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`); if (point && item.status !== "DRAFT") point.registrations += 1; if (point && item.status === "CONFIRMED") point.confirmations += 1; }
      const byClass = [...vacanciesByClass.values()].map((item) => ({ ...item, available: Math.max(0, item.seats - item.occupied) }));
      res.json({ scope: { schoolId, schoolName: school.name, yearId, yearName: year.name, classId: typeof classId === "string" ? classId : null, view: typeof view === "string" ? view : "SCHOOL_ADMIN" }, counts: { enquiries: enquiryCount, draftApplications, pendingApplications, approved, rejected, returned, waitlisted, confirmed, cancelled }, fees: { charged: feeCharged, recorded: feeRecorded, outstanding: Math.max(0, feeCharged - feeRecorded) }, vacanciesByClass: byClass, monthly: months, generatedAt: new Date().toISOString() });
    } catch (error) { next(error); }
  });
}
