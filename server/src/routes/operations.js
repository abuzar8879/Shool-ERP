import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { assertTransition } from "../domain/statusFlow.js";
import { isPhotoDocument, requiredDocumentTypesFromRules } from "../domain/documentRules.js";

const documentInput = z.object({ type: z.string().trim().min(1).max(120), fileName: z.string().trim().min(1).max(200), contentBase64: z.string().min(1).max(5_000_000) });
const reviewInput = z.object({ reviewStatus: z.enum(["APPROVED", "REJECTED"]), remarks: z.string().trim().max(1000).optional().nullable() }).refine((input) => input.reviewStatus !== "REJECTED" || Boolean(input.remarks?.trim()), { message: "A reason is required when rejecting a document.", path: ["remarks"] });
const paymentInput = z.object({ requestKey: z.string().trim().min(8).max(100), amount: z.number().positive().max(100000000), methodLabel: z.string().trim().min(2).max(60) });
const cancelInput = z.object({ reason: z.string().trim().min(2).max(1000) });
function fail(res, status, message, details) { return res.status(status).json({ error: message, ...(details ? { details } : {}) }); }
const uploadsRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "uploads", "demo");
const serverRoot = path.resolve(uploadsRoot, "..", "..");
function parse(schema, body, res) { const result = schema.safeParse(body); if (!result.success) { fail(res, 400, "Please check the highlighted fields.", result.error.issues.map(({ path, message }) => ({ path: path.join("."), message }))); return null; } return result.data; }
function ref(prefix) { return `${prefix}-${new Date().getFullYear().toString().slice(-2)}-${randomBytes(5).toString("hex").toUpperCase()}`; }
function parentOwned(user) { return { schoolId: user.schoolId, guardians: { some: { guardian: { portalUsers: { some: { parentUserId: user.id } } } } } }; }
async function saveSyntheticDocument(prisma, application, input) {
  if (application.status === "REJECTED") throw Object.assign(new Error("Rejected applications are final."), { status: 409 });
  if (["CONFIRMED", "CANCELLED"].includes(application.status)) throw Object.assign(new Error("Documents cannot be changed after this application is closed."), { status: 409 });
  if (!(application.rulesSnapshot?.documentTypes || []).includes(input.type)) throw Object.assign(new Error("Choose a document type required by this school and application."), { status: 400 });
  const extension = path.extname(input.fileName).toLowerCase();
  const allowedExtensions = isPhotoDocument(input.type) ? [".png", ".jpg", ".jpeg"] : [".pdf", ".png", ".jpg", ".jpeg"];
  if (!allowedExtensions.includes(extension)) {
    throw Object.assign(new Error(isPhotoDocument(input.type) ? "Photos must be JPG or PNG files." : "Use a demo PDF, JPG or PNG file."), { status: 400 });
  }
  const bytes = Buffer.from(input.contentBase64, "base64");
  if (!bytes.length || bytes.length > 3_500_000) throw Object.assign(new Error("Synthetic files must be smaller than 3.5 MB."), { status: 400 });
  const existing = await prisma.applicationDocument.findFirst({ where: { applicationId: application.id, typeSnapshot: input.type }, orderBy: { createdAt: "desc" } });
  if (existing && existing.reviewStatus !== "REJECTED") throw Object.assign(new Error("This document is already submitted. A rejected document can be replaced."), { status: 409 });
  await mkdir(uploadsRoot, { recursive: true });
  const safeName = path.basename(input.fileName).replace(/[^a-zA-Z0-9._-]/g, "_");
  const relativePath = path.join("uploads", "demo", `${randomBytes(8).toString("hex")}-${safeName}`).replaceAll("\\", "/");
  await writeFile(path.join(uploadsRoot, path.basename(relativePath)), bytes, { flag: "wx" });
  const document = existing
    ? await prisma.applicationDocument.update({ where: { id: existing.id }, data: { filePath: relativePath, reviewStatus: "PENDING", remarks: null, reviewedAt: null } })
    : await prisma.applicationDocument.create({ data: { applicationId: application.id, typeSnapshot: input.type, filePath: relativePath } });
  if (existing?.filePath?.startsWith("uploads/demo/")) await unlink(path.join(serverRoot, existing.filePath)).catch(() => {});
  return document;
}
const lockApplication = async (tx, id) => { if (tx.$queryRawUnsafe) await tx.$queryRawUnsafe("SELECT `id` FROM `Application` WHERE `id` = ? FOR UPDATE", id); };
async function reversePayment(tx, payment, presenterId, reason) {
  if (payment.status === "REVERSED") return payment.reversal || tx.paymentReversal.findUnique({ where: { paymentId: payment.id } });
  const reversal = await tx.paymentReversal.create({ data: { paymentId: payment.id, reference: ref("REV"), reason, presenterId } });
  await tx.demoPayment.update({ where: { id: payment.id }, data: { status: "REVERSED" } });
  return reversal;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}
function renderReceiptHtml(receipt) {
  const amount = Number(receipt.amount).toLocaleString("en-IN", { style: "currency", currency: "INR" });
  const feeLabel = receipt.payment.purpose === "APPLICATION_FORM_FEE" ? "Application form fee receipt" : "Admission fee receipt";
  return `<!doctype html><html><head><meta charset="utf-8"><title>DEMO Receipt ${escapeHtml(receipt.number)}</title><style>body{font:16px Arial,sans-serif;color:#24372b;margin:48px}.receipt{max-width:620px;margin:auto;border:1px solid #c9d8ce;padding:32px;border-radius:12px}.label{display:inline-block;background:#e5f5eb;color:#17613d;padding:7px 12px;font-weight:bold;border-radius:20px}h1{font-size:26px;margin-bottom:4px}small,p{color:#53675b}.row{display:flex;justify-content:space-between;border-bottom:1px solid #e6eee8;padding:14px 0}.amount{font-size:28px;font-weight:bold}@media print{body{margin:0}.receipt{border:0}button{display:none}}</style></head><body><main class="receipt"><span class="label">DEMO RECEIPT · NO PAYMENT TAKEN</span><h1>${escapeHtml(receipt.school.name)}</h1><p>${escapeHtml(feeLabel)}</p><div class="row"><span>Receipt number</span><strong>${escapeHtml(receipt.number)}</strong></div><div class="row"><span>Applicant</span><strong>${escapeHtml(receipt.payment.application.applicantName)}</strong></div><div class="row"><span>Application reference</span><strong>${escapeHtml(receipt.payment.application.reference)}</strong></div><div class="row"><span>Recorded</span><strong>${escapeHtml(new Date(receipt.issuedAt).toLocaleString("en-IN"))}</strong></div><div class="row"><span>Method</span><strong>${escapeHtml(receipt.payment.methodLabel)}</strong></div><div class="row"><span>Amount</span><strong class="amount">${escapeHtml(amount)}</strong></div><p>Fictional demonstration record only. This receipt does not represent a real transaction.</p><button onclick="window.print()">Print this DEMO receipt</button></main></body></html>`;
}

export function registerOperationRoutes(app, prisma) {
  app.get("/api/receipts/:id/print", async (req, res, next) => {
    try {
      const receipt = await prisma.receipt.findUnique({ where: { id: req.params.id }, include: { school: true, payment: { include: { application: true } } } });
      if (!receipt) return fail(res, 404, "Receipt not found.");
      res.type("html").send(renderReceiptHtml(receipt));
    } catch (error) { next(error); }
  });
  app.get("/api/parent/receipts/:id/print", async (req, res, next) => {
    try {
      const receipt = await prisma.receipt.findUnique({ where: { id: req.params.id }, include: { school: true, payment: { include: { application: true } } } });
      if (!receipt) return fail(res, 404, "Receipt not found.");
      const own = await prisma.application.findFirst({ where: { id: receipt.payment.applicationId, ...parentOwned(req.auth) }, select: { id: true } });
      if (!own) return fail(res, 404, "Receipt not found in your parent portal.");
      res.type("html").send(renderReceiptHtml(receipt));
    } catch (error) { next(error); }
  });
function renderApplicationFormHtml({ appRow, schoolObj, yearObj, photoDoc, parentUser, isParentView = false }) {
  const enquiryDetails = appRow.enquiry?.details || {};
  const applicantData = appRow.applicantData || {};
  const customFields = appRow.customFieldValues || {};
  const guardian = appRow.guardians[0]?.guardian || appRow.guardianData || {};
  const safeEntries = (obj) => Object.entries(obj || {}).filter(([k, v]) => !/aadhaar/i.test(k) && v !== null && v !== undefined && String(v).trim() !== "");
  const photoBase = isParentView ? "/api/parent/documents" : "/api/documents";
  const photoHtml = photoDoc
    ? `<div class="photo-box"><img src="${photoBase}/${escapeHtml(photoDoc.id)}/file" alt="Student photo"/>${photoDoc.reviewStatus !== "APPROVED" ? `<span class="photo-badge">${escapeHtml(photoDoc.reviewStatus === "REJECTED" ? "Rejected · not verified" : "Under review · not yet verified")}</span>` : `<span class="photo-badge photo-ok">Verified photo</span>`}</div>`
    : `<div class="photo-box photo-placeholder"><span>No student photo uploaded</span></div>`;
  const rowHtml = (label, value) => `<div class="row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || "—")}</strong></div>`;
  const customRows = [...safeEntries(applicantData), ...safeEntries(customFields)].map(([k, v]) => rowHtml(k, v)).join("");
  const enquiryRows = safeEntries(enquiryDetails).filter(([k]) => !["applicantName", "schoolId", "academicYearId", "classId"].includes(k)).map(([k, v]) => rowHtml(k, v)).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Application Form · ${escapeHtml(appRow.reference || appRow.applicantName)}</title><style>body{font:16px/1.6 Arial,sans-serif;color:#24372b;margin:32px;background:#f8faf8}.sheet{max-width:780px;margin:auto;background:#fff;border:1px solid #d5e0d8;border-radius:12px;padding:32px}.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;border-bottom:2px solid #e6eee8;padding-bottom:20px;margin-bottom:20px}.photo-box{width:140px;text-align:center;flex-shrink:0}.photo-box img{width:140px;height:160px;object-fit:cover;border-radius:8px;border:1px solid #c9d8ce}.photo-placeholder{height:160px;border:2px dashed #c9d8ce;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#627569;font-size:13px;padding:8px}.photo-badge{display:inline-block;margin-top:6px;font-size:11px;padding:3px 8px;border-radius:12px;background:#fef3c7;color:#92400e;font-weight:bold}.photo-ok{background:#e5f5eb;color:#17613d}h1{margin:0 0 4px;font-size:26px}h2{font-size:18px;margin:24px 0 8px;color:#17613d;border-bottom:1px solid #e6eee8;padding-bottom:4px}.row{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid #f0f4f1}.row span{color:#53675b}.actions{display:flex;gap:12px;margin-top:24px;flex-wrap:wrap}button{padding:11px 18px;border-radius:8px;border:1px solid #17613d;background:#17613d;color:#fff;cursor:pointer;font-weight:bold;font-size:15px}@media print{body{margin:0;background:#fff}.sheet{border:0;padding:0}.actions{display:none}}</style></head><body><main class="sheet"><div class="head"><div><small>DEMO APPLICATION FORM · AADHAAR EXCLUDED</small><h1>${escapeHtml(schoolObj?.name || "")}</h1><p>${escapeHtml(yearObj?.name || "")} · ${escapeHtml(appRow.schoolClass?.name || "")}${appRow.section ? ` (${escapeHtml(appRow.section.name)})` : ""}</p></div>${photoHtml}</div><h2>Application Summary</h2>${rowHtml("Application reference", appRow.reference || "Draft (unregistered)")}${rowHtml("Status", appRow.status)}${rowHtml("Registered", appRow.registeredAt ? new Date(appRow.registeredAt).toLocaleString("en-IN") : "Not yet registered")}<h2>Student Details</h2>${rowHtml("Applicant name", appRow.applicantName)}${customRows}<h2>Parent / Guardian Details</h2>${rowHtml("Guardian name", guardian.name)}${rowHtml("Relationship", guardian.relationship || appRow.guardianData?.relationship)}${rowHtml("Phone", guardian.phone || appRow.guardianData?.phone)}${rowHtml("Email", guardian.email || appRow.guardianData?.email)}${enquiryRows ? `<h2>Inquiry Sheet Details</h2>${enquiryRows}` : ""}<div class="actions"><button onclick="window.print()">Print application form</button></div></body></html>`;
}

  app.get("/api/applications/:id/form", async (req, res, next) => {
    try {
      const appRow = await prisma.application.findUnique({
        where: { id: req.params.id },
        include: {
          school: true,
          academicYear: true,
          schoolClass: true,
          section: true,
          enquiry: true,
          documents: { orderBy: { createdAt: "desc" } },
          guardians: { include: { guardian: true } },
        },
      });
      if (!appRow) return fail(res, 404, "Application not found.");
      const schoolObj = appRow.school || await prisma.school.findUnique({ where: { id: appRow.schoolId } });
      const yearObj = appRow.academicYear || await prisma.academicYear.findUnique({ where: { id: appRow.academicYearId } });
      const photoDoc = appRow.documents.find((doc) => doc.typeSnapshot === "Student photo");
      const guardianIds = appRow.guardians.map((g) => g.guardianId);
      const accessLink = guardianIds.length
        ? await prisma.parentGuardianAccess.findFirst({ where: { guardianId: { in: guardianIds } }, include: { parentUser: { select: { id: true, username: true, isActive: true } } } })
        : null;
      const rawParentUser = accessLink
        ? (accessLink.parentUser || await prisma.portalUser.findUnique({ where: { id: accessLink.parentUserId }, select: { id: true, username: true, isActive: true } }))
        : null;
      const parentUser = rawParentUser?.isActive ? rawParentUser : null;
      res.type("html").send(renderApplicationFormHtml({ appRow, schoolObj, yearObj, photoDoc, parentUser, isParentView: false }));
    } catch (error) { next(error); }
  });
  app.get("/api/parent/applications/:id/form", async (req, res, next) => {
    try {
      const appRow = await prisma.application.findFirst({
        where: { id: req.params.id, ...parentOwned(req.auth) },
        include: {
          school: true,
          academicYear: true,
          schoolClass: true,
          section: true,
          enquiry: true,
          documents: { orderBy: { createdAt: "desc" } },
          guardians: { include: { guardian: true } },
        },
      });
      if (!appRow) return fail(res, 404, "Application not found in your parent portal.");
      const schoolObj = appRow.school || await prisma.school.findUnique({ where: { id: appRow.schoolId } });
      const yearObj = appRow.academicYear || await prisma.academicYear.findUnique({ where: { id: appRow.academicYearId } });
      const photoDoc = appRow.documents.find((doc) => doc.typeSnapshot === "Student photo");
      res.type("html").send(renderApplicationFormHtml({ appRow, schoolObj, yearObj, photoDoc, parentUser: req.auth, isParentView: true }));
    } catch (error) { next(error); }
  });
  app.get("/api/applications/:id/records", async (req, res, next) => {
    try {
      const application = await prisma.application.findUnique({ where: { id: req.params.id }, include: { schoolClass: true, section: true, documents: { orderBy: { createdAt: "desc" } }, payments: { orderBy: { createdAt: "asc" }, include: { receipt: true, reversal: true } }, student: true } });
      if (!application) return fail(res, 404, "Application not found.");
      const requiredFee = Number(application.rulesSnapshot?.admissionFee || 0);
      const paid = application.payments.filter((payment) => payment.status === "POSTED" && payment.purpose === "ADMISSION_FEE").reduce((sum, payment) => sum + Number(payment.amount), 0);
      const requiredDocuments = application.rulesSnapshot?.documentTypes || [];
      const optionalDocuments = application.rulesSnapshot?.optionalDocumentTypes || [];
      const latestDocs = new Map();
      for (const doc of application.documents) if (!latestDocs.has(doc.typeSnapshot)) latestDocs.set(doc.typeSnapshot, doc.reviewStatus);
      const missingDocs = requiredDocumentTypesFromRules(application.rulesSnapshot).filter((type) => {
        const status = latestDocs.get(type);
        return !status || status === "REJECTED";
      });
      res.json({ application, fee: { required: requiredFee, paid, due: Math.max(0, requiredFee - paid) }, requiredDocuments, optionalDocuments, allRequiredDocsUploaded: missingDocs.length === 0 });
    } catch (error) { next(error); }
  });

  app.post("/api/applications/:id/documents", async (req, res, next) => {
    const input = parse(documentInput, req.body, res); if (!input) return;
    try {
      const application = await prisma.application.findUnique({ where: { id: req.params.id } });
      if (!application) return fail(res, 404, "Application not found.");
      const existing = await prisma.applicationDocument.findFirst({ where: { applicationId: application.id, typeSnapshot: input.type }, orderBy: { createdAt: "desc" } });
      const document = await saveSyntheticDocument(prisma, application, input);
      res.status(existing ? 200 : 201).json(document);
    } catch (error) { if (error.status) return fail(res, error.status, error.message); next(error); }
  });
  app.patch("/api/documents/:id/review", async (req, res, next) => {
    const input = parse(reviewInput, req.body, res); if (!input) return;
    try {
      const document = await prisma.applicationDocument.findUnique({ where: { id: req.params.id }, include: { application: true } });
      if (!document) return fail(res, 404, "Document not found.");
      if (["CONFIRMED", "CANCELLED", "REJECTED"].includes(document.application.status)) return fail(res, 409, "Documents cannot be reviewed after this application is closed.");
      if (document.reviewStatus !== "PENDING") return fail(res, 409, "Only a document under review can be verified or rejected.");
      res.json(await prisma.applicationDocument.update({ where: { id: document.id }, data: { reviewStatus: input.reviewStatus, remarks: input.remarks || null, reviewedAt: new Date() } }));
    } catch (error) { next(error); }
  });
  app.get("/api/documents/:id/file", async (req, res, next) => {
    try {
      const document = await prisma.applicationDocument.findUnique({ where: { id: req.params.id } });
      if (!document || !document.filePath.startsWith("uploads/demo/")) return fail(res, 404, "Synthetic file not found.");
      const file = path.resolve(serverRoot, document.filePath);
      if (!file.startsWith(`${path.resolve(uploadsRoot)}${path.sep}`)) return fail(res, 400, "Invalid file path.");
      const bytes = await readFile(file);
      res.type(path.extname(file)).set("Content-Disposition", `inline; filename="${path.basename(file)}"`).send(bytes);
    } catch (error) { if (error.code === "ENOENT") return fail(res, 404, "Synthetic file not found."); next(error); }
  });
  app.post("/api/parent/applications/:id/documents", async (req, res, next) => {
    const input = parse(documentInput, req.body, res); if (!input) return;
    try {
      const application = await prisma.application.findFirst({ where: { id: req.params.id, ...parentOwned(req.auth) } });
      if (!application) return fail(res, 404, "Application not found in your parent portal.");
      const existing = await prisma.applicationDocument.findFirst({ where: { applicationId: application.id, typeSnapshot: input.type }, orderBy: { createdAt: "desc" } });
      const document = await saveSyntheticDocument(prisma, application, input);
      res.status(existing ? 200 : 201).json(document);
    } catch (error) { if (error.status) return fail(res, error.status, error.message); next(error); }
  });
  app.get("/api/parent/documents/:id/file", async (req, res, next) => {
    try {
      const document = await prisma.applicationDocument.findUnique({ where: { id: req.params.id } });
      if (!document || !document.filePath.startsWith("uploads/demo/")) return fail(res, 404, "Synthetic file not found.");
      const application = await prisma.application.findFirst({ where: { id: document.applicationId, ...parentOwned(req.auth) }, select: { id: true } });
      if (!application) return fail(res, 404, "Synthetic file not found.");
      const file = path.resolve(serverRoot, document.filePath);
      if (!file.startsWith(`${path.resolve(uploadsRoot)}${path.sep}`)) return fail(res, 400, "Invalid file path.");
      const bytes = await readFile(file);
      res.type(path.extname(file)).set("Content-Disposition", `inline; filename="${path.basename(file)}"`).send(bytes);
    } catch (error) { if (error.code === "ENOENT") return fail(res, 404, "Synthetic file not found."); next(error); }
  });

  app.post("/api/applications/:id/payments", async (req, res, next) => {
    const input = parse(paymentInput, req.body, res); if (!input) return;
    try {
      const result = await prisma.$transaction(async (tx) => {
        await lockApplication(tx, req.params.id);
        const duplicate = await tx.demoPayment.findUnique({ where: { requestKey: input.requestKey }, include: { receipt: true } });
        if (duplicate) {
          if (duplicate.applicationId !== req.params.id) throw Object.assign(new Error("This request key was already used for another application."), { status: 409 });
          return { payment: duplicate, duplicate: true };
        }
        const application = await tx.application.findUnique({ where: { id: req.params.id } });
        if (!application) throw Object.assign(new Error("Application not found."), { status: 404 });
        if (!["REGISTERED", "APPROVED"].includes(application.status)) throw Object.assign(new Error("Demo fees can only be recorded for a registered or approved application."), { status: 409 });
        const docs = await tx.applicationDocument.findMany({ where: { applicationId: application.id }, orderBy: { createdAt: "desc" } });
        const latestDocs = new Map();
        for (const doc of docs) if (!latestDocs.has(doc.typeSnapshot)) latestDocs.set(doc.typeSnapshot, doc.reviewStatus);
        const missingDocs = requiredDocumentTypesFromRules(application.rulesSnapshot).filter((type) => {
          const status = latestDocs.get(type);
          return !status || status === "REJECTED";
        });
        if (missingDocs.length) throw Object.assign(new Error(`Upload all required documents before paying the admission fee: ${missingDocs.join(", ")}.`), { status: 400 });
        const fee = Number(application.rulesSnapshot?.admissionFee || 0);
        const payments = await tx.demoPayment.findMany({ where: { applicationId: application.id } });
        const paid = payments.filter((item) => item.status === "POSTED" && item.purpose === "ADMISSION_FEE").reduce((sum, item) => sum + Number(item.amount), 0);
        const due = Math.max(0, fee - paid);
        if (input.amount > due) throw Object.assign(new Error(`Amount exceeds the remaining admission fee (${due.toFixed(2)}).`), { status: 400 });
        const payment = await tx.demoPayment.create({ data: { applicationId: application.id, requestKey: input.requestKey, amount: input.amount, methodLabel: input.methodLabel, purpose: "ADMISSION_FEE" } });
        const receipt = await tx.receipt.create({ data: { schoolId: application.schoolId, paymentId: payment.id, number: ref("DEMO-RCPT"), amount: input.amount, demoLabel: "DEMO" } });
        return { payment: { ...payment, receipt }, duplicate: false };
      });
      res.status(result.duplicate ? 200 : 201).json(result);
    } catch (error) { if (error.status) return fail(res, error.status, error.message); next(error); }
  });
  app.post("/api/payments/:id/reversal", async (req, res, next) => {
    const input = parse(z.object({ reason: z.string().trim().min(2).max(1000) }), req.body, res); if (!input) return;
    try {
      const result = await prisma.$transaction(async (tx) => {
        const payment = await tx.demoPayment.findUnique({ where: { id: req.params.id }, include: { reversal: true } });
        if (!payment) throw Object.assign(new Error("Payment not found."), { status: 404 });
        if (payment.purpose === "APPLICATION_FORM_FEE") throw Object.assign(new Error("Application form fees are non-refundable and cannot be reversed."), { status: 409 });
        await lockApplication(tx, payment.applicationId);
        return reversePayment(tx, payment, req.auth.id, input.reason);
      });
      res.json(result);
    } catch (error) { if (error.status) return fail(res, error.status, error.message); next(error); }
  });

  app.post("/api/applications/:id/confirm", async (req, res, next) => {
    const input = parse(z.object({ sectionId: z.string().min(1).optional() }), req.body, res); if (!input) return;
    try {
      const result = await prisma.$transaction(async (tx) => {
        await lockApplication(tx, req.params.id);
        const application = await tx.application.findUnique({ where: { id: req.params.id, }, include: { student: true, section: true } });
        if (!application) throw Object.assign(new Error("Application not found."), { status: 404 });
        if (application.status === "CONFIRMED" && application.student) return { application, student: application.student, duplicate: true };
        assertTransition(application.status, "CONFIRMED");
        const sectionId = input.sectionId || application.sectionId;
        if (!sectionId) throw Object.assign(new Error("Choose a section before confirming this admission."), { status: 400 });
        if (sectionId !== application.sectionId) {
          const selected = await tx.section.findFirst({ where: { id: sectionId, schoolId: application.schoolId, classId: application.classId, isArchived: false } });
          if (!selected) throw Object.assign(new Error("Choose an active section in this application’s class."), { status: 400 });
        }
        const section = await tx.section.findFirst({ where: { id: sectionId, schoolId: application.schoolId, classId: application.classId, isArchived: false } });
        if (!section) throw Object.assign(new Error("The selected section is not active."), { status: 409 });
        if (tx.$queryRawUnsafe) await tx.$queryRawUnsafe("SELECT `id` FROM `Section` WHERE `id` = ? FOR UPDATE", section.id);
        const occupied = tx.$queryRawUnsafe
          ? (await tx.$queryRawUnsafe("SELECT `id` FROM `Enrolment` WHERE `sectionId` = ? AND `academicYearId` = ? AND `isActive` = 1 FOR UPDATE", section.id, application.academicYearId)).length
          : await tx.enrolment.count({ where: { sectionId: section.id, academicYearId: application.academicYearId, isActive: true } });
        if (occupied >= section.seatLimit) throw Object.assign(new Error("No seats remain in this section."), { status: 409 });
        const documents = await tx.applicationDocument.findMany({ where: { applicationId: application.id } });
        const missing = requiredDocumentTypesFromRules(application.rulesSnapshot).filter((type) => !documents.some((doc) => doc.typeSnapshot === type && doc.reviewStatus === "APPROVED"));
        if (missing.length) throw Object.assign(new Error("Required documents must be approved before confirmation."), { status: 400, details: missing.map((type) => ({ path: "documents", message: `${type} is missing or not approved.` })) });
        const payments = await tx.demoPayment.findMany({ where: { applicationId: application.id } });
        const legacyPaid = payments
          .filter((payment) => payment.status === "POSTED" && payment.purpose === "ADMISSION_FEE")
          .reduce((sum, payment) => sum + Number(payment.amount), 0);
        const feeAssignments = tx.studentFeeAssignment?.findMany
          ? await tx.studentFeeAssignment.findMany({
              where: { applicationId: application.id },
              include: { feeReceipts: { where: { status: "SUCCESS" } } },
            })
          : [];
        const receiptPaid = feeAssignments.reduce(
          (sum, assignment) =>
            sum +
            (assignment.feeReceipts || []).reduce(
              (rSum, receipt) => rSum + Math.max(0, Number(receipt.amount || 0) - Number(receipt.lateFeeAmount || 0)),
              0
            ),
          0
        );
        const totalAssignedFee = feeAssignments.reduce((sum, assignment) => sum + Number(assignment.totalAmount || 0), 0);
        const paid = legacyPaid + receiptPaid;
        const fee = Number(application.rulesSnapshot?.admissionFee || 0);
        const assignmentPaidInFull = totalAssignedFee > 0 && paid >= totalAssignedFee;
        if (paid < fee && !assignmentPaidInFull) {
          throw Object.assign(new Error(`The admission fee is not complete. Remaining amount: ${(fee - paid).toFixed(2)}.`), { status: 400 });
        }
        const student = application.student || await tx.student.create({ data: { schoolId: application.schoolId, applicationId: application.id, admissionNo: ref("ADM"), name: application.applicantName } });
        if (!application.student) {
          for (const guardian of await tx.applicationGuardian.findMany({ where: { applicationId: application.id } })) await tx.studentGuardian.create({ data: { studentId: student.id, guardianId: guardian.guardianId, relationship: guardian.relationship, isPrimary: guardian.isPrimary, contactAllowed: guardian.contactAllowed } });
        }
        await tx.enrolment.create({ data: { studentId: student.id, academicYearId: application.academicYearId, sectionId: section.id } });
        const updated = await tx.application.update({ where: { id: application.id }, data: { status: "CONFIRMED", sectionId: section.id }, include: { schoolClass: true, section: true, student: true } });
        return { application: updated, student, duplicate: false };
      });
      res.status(result.duplicate ? 200 : 201).json(result);
    } catch (error) { if (error.details) return fail(res, error.status || 400, error.message, error.details); if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message); if (error.status) return fail(res, error.status, error.message); next(error); }
  });
  app.post("/api/applications/:id/cancel", async (req, res, next) => {
    const input = parse(cancelInput, req.body, res); if (!input) return;
    try {
      const result = await prisma.$transaction(async (tx) => {
        await lockApplication(tx, req.params.id);
        const application = await tx.application.findUnique({ where: { id: req.params.id }, include: { student: true } });
        if (!application) throw Object.assign(new Error("Application not found."), { status: 404 });
        if (application.status === "CANCELLED") return { application, reversals: [], duplicate: true };
        assertTransition(application.status, "CANCELLED");
        const payments = await tx.demoPayment.findMany({ where: { applicationId: application.id }, include: { reversal: true } });
        const reversals = [];
        for (const payment of payments) if (payment.status === "POSTED" && payment.purpose === "ADMISSION_FEE") reversals.push(await reversePayment(tx, payment, req.auth.id, `Admission cancelled: ${input.reason}`));
        if (application.student) {
          await tx.enrolment.updateMany({ where: { studentId: application.student.id, academicYearId: application.academicYearId, isActive: true }, data: { isActive: false, cancelledAt: new Date(), cancelReason: input.reason } });
          await tx.student.update({ where: { id: application.student.id }, data: { isActive: false } });
        }
        const updated = await tx.application.update({ where: { id: application.id }, data: { status: "CANCELLED" } });
        return { application: updated, reversals, duplicate: false };
      });
      res.json(result);
    } catch (error) { if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message); if (error.status) return fail(res, error.status, error.message); next(error); }
  });
}
