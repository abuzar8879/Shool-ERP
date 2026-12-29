import express from "express";
import session from "express-session";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createHash, randomBytes } from "node:crypto";
import { prisma as defaultPrisma } from "./db.js";
import { registerAdmissionRoutes } from "./routes/admissions.js";
import { registerOperationRoutes } from "./routes/operations.js";
import { registerAssessmentRoutes } from "./routes/assessments.js";
import { registerDemoPortalRoutes } from "./routes/demoPortal.js";
import { registerFeeHeadRoutes } from "./routes/feeHeads.js";
import { registerFeeStructureRoutes } from "./routes/feeStructures.js";
import { registerFeeCollectionRoutes } from "./routes/feeCollections.js";
import { registerFeeReceiptRoutes } from "./routes/feeReceipts.js";
import { registerFeeReminderRoutes } from "./routes/feeReminders.js";
import { registerFeeCollectionReportRoutes } from "./routes/feeCollectionReports.js";
import { registerStudentFeesReportRoutes } from "./routes/studentFeesReport.js";
import { registerFeesSummaryReportRoutes } from "./routes/feesSummaryReport.js";
import { registerFinancialMisReportRoutes } from "./routes/financialMisReports.js";
import { registerLateFeeSetupRoutes } from "./routes/lateFeeSetups.js";
import { registerInventoryRoutes } from "./routes/inventory.js";
import { registerVendorRoutes } from "./routes/vendors.js";
import { registerPurchaseRequisitionRoutes } from "./routes/purchaseRequisitions.js";
import { registerPurchaseOrderRoutes } from "./routes/purchaseOrders.js";
import { registerGoodsReceiptRoutes } from "./routes/goodsReceipts.js";
import { registerInventoryOperationRoutes } from "./routes/inventoryOperations.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";


const accountSchema = z.object({
  username: z.string().trim().min(3).max(100),
  password: z.string().min(10).max(128),
});
const loginSchema = z.object({
  username: z.string().trim().min(3).max(100),
  password: z.string().min(4).max(128),
});
const schoolSchema = z.object({ name: z.string().trim().min(2).max(160), slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), logoPath: z.string().trim().max(500).nullable().optional() });
const yearSchema = z.object({ name: z.string().trim().min(2).max(80), startsOn: z.string(), endsOn: z.string(), isActive: z.boolean().optional() });
const classSchema = z.object({ name: z.string().trim().min(1).max(80), sortOrder: z.number().int().min(0).max(999).optional() });
const sectionSchema = z.object({ name: z.string().trim().min(1).max(80), seatLimit: z.number().int().min(0).max(10000) });
const configSchema = z.object({
  requiredFields: z.array(z.string().trim().min(1).max(80)).max(80),
  documentTypes: z.array(z.string().trim().min(1).max(120)).max(80),
  entranceExamEnabled: z.boolean(), examMaximumScore: z.number().positive().max(100000).nullable(),
  interviewEnabled: z.boolean(), interviewRequired: z.boolean(), admissionFee: z.number().min(0).max(100000000),
  formFee: z.number().min(0).max(100000000).default(0),
}).refine((data) => !data.interviewRequired || data.interviewEnabled, { message: "A required interview must be enabled.", path: ["interviewRequired"] })
  .refine((data) => !data.entranceExamEnabled || data.examMaximumScore !== null, { message: "Set the exam maximum score when the exam is enabled.", path: ["examMaximumScore"] });

function fail(res, status, message, details) {
  return res.status(status).json({ error: message, ...(details ? { details } : {}) });
}

function parse(schema, input, res) {
  const result = schema.safeParse(input);
  if (!result.success) {
    fail(res, 400, "Please check the highlighted fields.", result.error.issues.map(({ path, message }) => ({ path: path.join("."), message })));
    return null;
  }
  return result.data;
}

const roleOf = (user) => user?.role || "SUPER_ADMIN";
const throttleWindowMs = 15 * 60 * 1000;
const throttleLimit = 5;
function throttleKey(kind, value) { return createHash("sha256").update(`${kind}:${String(value).toLowerCase()}`).digest("hex"); }
async function blockedFor(prisma, keys, now = new Date()) {
  const rows = await prisma.loginThrottle.findMany({ where: { keyHash: { in: keys } } });
  return rows.some((row) => row.blockedUntil && row.blockedUntil > now);
}
async function recordFailure(prisma, keys, now = new Date()) {
  for (const keyHash of keys) {
    const prior = await prisma.loginThrottle.findUnique({ where: { keyHash } });
    const fresh = !prior || now.getTime() - new Date(prior.windowStartedAt).getTime() >= throttleWindowMs;
    const attempts = fresh ? 1 : prior.attempts + 1;
    const windowStartedAt = fresh ? now : prior.windowStartedAt;
    const blockedUntil = attempts >= throttleLimit ? new Date(now.getTime() + throttleWindowMs) : null;
    await prisma.loginThrottle.upsert({ where: { keyHash }, create: { keyHash, attempts, windowStartedAt, blockedUntil }, update: { attempts, windowStartedAt, blockedUntil } });
  }
}
function roleAllowed(req, user) {
  const route = req.path;
  if (user.role === "SUPER_ADMIN") return (req.method === "GET" && route === "/schools") || (req.method === "POST" && route === "/schools") || (req.method === "PATCH" && /^\/schools\/[^/]+$/.test(route)) || /^\/schools\/[^/]+\/admin-account(?:\/reset-password)?$/.test(route);
  if (user.role === "SCHOOL_ADMIN") return !route.startsWith("/parent/") && route !== "/schools" && !/^\/schools\/[^/]+\/admin-account/.test(route);
  if (user.role === "PARENT_STUDENT") return route.startsWith("/parent/");
  return false;
}
async function verifySchoolResource(prisma, req, schoolId) {
  if (req.path === "/fee-structures/versions") return true;
  if (req.path === "/inventory/requisitions/options") return true;
  const id = req.params.id || req.path.match(/^\/(?:years|classes|sections|enquiries|follow-ups|applications|documents|payments|receipts|exam-slots|interview-slots|guardians|parent-users|fee-heads|fee-structures|inventory\/categories|inventory\/units|inventory\/stores|inventory\/departments|inventory\/items|inventory\/vendors|inventory\/requisitions)\/([^/]+)/)?.[1] || req.path.match(/^\/schools\/([^/]+)/)?.[1];
  if (!id) return true;
  let row;
  if (/^\/schools\//.test(req.path)) row = await prisma.school.findUnique({ where: { id } });
  else if (/^\/years\//.test(req.path)) row = await prisma.academicYear.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/classes\//.test(req.path)) row = await prisma.schoolClass.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/sections\//.test(req.path)) row = await prisma.section.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/enquiries\//.test(req.path)) row = await prisma.enquiry.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/follow-ups\//.test(req.path)) row = await prisma.followUp.findUnique({ where: { id }, include: { enquiry: { select: { schoolId: true } } } });
  else if (/^\/applications\//.test(req.path)) row = await prisma.application.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/documents\//.test(req.path)) row = await prisma.applicationDocument.findUnique({ where: { id }, include: { application: { select: { schoolId: true } } } });
  else if (/^\/payments\//.test(req.path)) row = await prisma.demoPayment.findUnique({ where: { id }, include: { application: { select: { schoolId: true } } } });
  else if (/^\/receipts\//.test(req.path)) row = await prisma.receipt.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/exam-slots\//.test(req.path)) row = await prisma.entranceExamSlot.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/interview-slots\//.test(req.path)) row = await prisma.interviewSlot.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/guardians\//.test(req.path)) row = await prisma.guardian.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/parent-users\//.test(req.path)) row = await prisma.portalUser.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/fee-heads\//.test(req.path)) row = await prisma.feeHead.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/fee-structures\//.test(req.path)) row = await prisma.feeStructure.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/fee-receipts\//.test(req.path)) row = await prisma.feeReceipt.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/inventory\/categories\//.test(req.path)) row = await prisma.inventoryCategory.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/inventory\/units\//.test(req.path)) row = await prisma.inventoryUnit.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/inventory\/stores\//.test(req.path)) row = await prisma.inventoryStore.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/inventory\/departments\//.test(req.path)) row = await prisma.department.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/inventory\/requisitions\//.test(req.path)) row = await prisma.purchaseRequisition.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/inventory\/items\//.test(req.path)) row = await prisma.inventoryItem.findUnique({ where: { id }, select: { schoolId: true } });
  else if (/^\/inventory\/vendors\//.test(req.path)) row = await prisma.vendor.findUnique({ where: { id }, select: { schoolId: true } });
  if (!row) return id ? false : true;
  return (row.id === id && /^\/schools\//.test(req.path)) || (row.schoolId || row.enquiry?.schoolId || row.application?.schoolId) === schoolId;
}

export function createApp({ prisma = defaultPrisma, sessionSecret = process.env.SESSION_SECRET || "local-demo-change-this-secret", sessionStore } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "25mb" }));
  app.use(session({
    name: "powerstudent.session",
    secret: sessionSecret,
    ...(sessionStore ? { store: sessionStore } : {}),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : "auto",
      maxAge: 8 * 60 * 60 * 1000,
    },
  }));

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.get("/api/auth/state", async (_req, res, next) => {
    try { res.json({ setupRequired: (await prisma.portalUser.count({ where: { role: "SUPER_ADMIN" } })) === 0 }); } catch (error) { next(error); }
  });
  app.post("/api/auth/setup", async (req, res, next) => {
    const input = parse(accountSchema, req.body, res);
    if (!input) return;
    try {
      if (await prisma.portalUser.count({ where: { role: "SUPER_ADMIN" } })) return fail(res, 409, "Super Admin setup is already complete.");
      const user = await prisma.portalUser.create({ data: { setupKey: "primary", username: input.username, passwordHash: await bcrypt.hash(input.password, 12), role: "SUPER_ADMIN" } });
      req.session.portalUserId = user.id; req.session.username = user.username; req.session.role = user.role; req.session.schoolId = null; req.session.credentialVersion = user.credentialVersion;
      res.status(201).json({ username: user.username, role: user.role, mustChangePassword: false });
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "Presenter setup has already been completed.");
      next(error);
    }
  });
  app.post("/api/auth/login", async (req, res, next) => {
    const input = parse(loginSchema, req.body, res);
    if (!input) return;
    try {
      const userKey = throttleKey("user", input.username.trim()); const ipKey = throttleKey("ip", req.ip || req.socket.remoteAddress || "unknown"); const keys = [userKey, ipKey];
      if (await blockedFor(prisma, keys)) return fail(res, 429, "Too many failed sign-in attempts. Try again in 15 minutes.");
      const user = await prisma.portalUser.findUnique({ where: { username: input.username.trim() } });
      if (!user || !user.isActive || !(await bcrypt.compare(input.password, user.passwordHash))) { await recordFailure(prisma, keys); return fail(res, 401, "Username or password is incorrect."); }
      await prisma.loginThrottle.deleteMany({ where: { keyHash: { in: keys } } });
      req.session.portalUserId = user.id; req.session.username = user.username; req.session.role = user.role; req.session.schoolId = user.schoolId; req.session.credentialVersion = user.credentialVersion;
      req.session.mustChangePassword = user.mustChangePassword;
      res.json({ username: user.username, role: user.role, schoolId: user.schoolId, mustChangePassword: user.mustChangePassword });
    } catch (error) { next(error); }
  });
  app.get("/api/auth/me", async (req, res, next) => { if (!req.session.portalUserId) return fail(res, 401, "Sign in required."); try { const user = await prisma.portalUser.findUnique({ where: { id: req.session.portalUserId } }); if (!user || !user.isActive || user.credentialVersion !== req.session.credentialVersion) return fail(res, 401, "Your sign-in has expired. Sign in again."); res.json({ id: user.id, username: user.username, role: user.role, schoolId: user.schoolId, mustChangePassword: user.mustChangePassword }); } catch (error) { next(error); } });
  app.patch("/api/auth/password", async (req, res, next) => { if (!req.session.portalUserId) return fail(res, 401, "Sign in required."); const data = parse(z.object({ password: z.string().min(10).max(128) }), req.body, res); if (!data) return; try { const user = await prisma.portalUser.update({ where: { id: req.session.portalUserId }, data: { passwordHash: await bcrypt.hash(data.password, 12), mustChangePassword: false, credentialVersion: { increment: 1 } } }); req.session.credentialVersion = user.credentialVersion; req.session.mustChangePassword = false; res.json({ ok: true }); } catch (error) { next(error); } });
  app.delete("/api/auth/session", (req, res, next) => req.session.destroy((error) => error ? next(error) : res.clearCookie("powerstudent.session", { httpOnly: true, sameSite: "lax" }).status(204).end()));

  app.use("/api", async (req, res, next) => {
    if (req.path.startsWith("/auth/") || req.path.startsWith("/public/") || req.path === "/health") return next();
    if (!req.session.portalUserId) return fail(res, 401, "Sign in required.");
    try {
      const user = await prisma.portalUser.findUnique({ where: { id: req.session.portalUserId } });
      if (!user || !user.isActive || user.credentialVersion !== req.session.credentialVersion) return fail(res, 401, "Your sign-in has expired. Sign in again.");
      req.auth = user;
      if (!roleAllowed(req, user)) return fail(res, 403, "This account does not have access to that screen.");
      if (user.role === "SCHOOL_ADMIN") {
        const pathSchoolId = req.path.match(/^\/schools\/([^/]+)/)?.[1];
        const requested = [req.params.schoolId, pathSchoolId, req.query.schoolId, req.body?.schoolId].filter(Boolean);
        if (requested.some((value) => value !== user.schoolId)) return fail(res, 403, "This request is outside your school.");
        if (req.query.schoolId) req.query.schoolId = user.schoolId;
        if (req.path === "/my-school") return next();
        if (!await verifySchoolResource(prisma, req, user.schoolId)) return fail(res, 404, "Record not found in your school.");
      }
      next();
    } catch (error) { next(error); }
  });

  app.get("/api/schools", async (_req, res, next) => {
    try { res.json(await prisma.school.findMany({ orderBy: { createdAt: "asc" }, select: { id: true, name: true, slug: true, logoPath: true, isActive: true, createdAt: true, portalUsers: { where: { role: "SCHOOL_ADMIN", isActive: true }, select: { id: true, username: true } } } })); } catch (error) { next(error); }
  });
  app.get("/api/my-school", async (req, res, next) => { try { const school = await prisma.school.findUnique({ where: { id: req.auth.schoolId }, include: { years: { orderBy: { startsOn: "desc" } }, classes: { where: { isArchived: false }, orderBy: { sortOrder: "asc" }, include: { sections: { where: { isArchived: false }, orderBy: { name: "asc" } } } }, classYearMappings: { where: { isActive: true, academicYear: { isArchived: false }, schoolClass: { isArchived: false } }, include: { academicYear: true, schoolClass: true, sections: { where: { isActive: true }, include: { section: true } } } }, admissionConfigs: { where: { isActive: true }, take: 1, select: { id: true } } } }); if (!school || !school.isActive) return fail(res, 404, "Your school is unavailable."); const classRecords = school.classYearMappings.map((mapping) => ({ id: mapping.classId, mappingId: mapping.id, schoolClassId: mapping.classId, academicYearId: mapping.academicYearId, academicYearName: mapping.academicYear.name, name: mapping.schoolClass.name, className: mapping.schoolClass.name, isArchived: false, sections: mapping.sections.map((item) => ({ id: item.id, sectionId: item.sectionId, name: item.section.name, sectionName: item.section.name, seatLimit: item.seatLimit, enrolledCount: item.legacyEnrolledSnapshot })) })); res.json({ ...school, classRecords, hasAdmissionConfig: school.admissionConfigs.length > 0 }); } catch (error) { next(error); } });

  // Merge values already present in the former browser-backed master screens. This endpoint
  // only creates missing identities; it never updates or deletes database master records.
  app.post("/api/master-data/import", async (req, res, next) => {
    const importSchema = z.object({
      years: z.array(z.object({ name: z.string().trim().min(1).max(80), startDate: z.string(), endDate: z.string(), isActive: z.boolean().optional(), isArchived: z.boolean().optional() })).max(100).optional().default([]),
      classes: z.array(z.object({ academicYearName: z.string().trim().min(1).max(80), className: z.string().trim().min(1).max(80), sections: z.array(z.object({ sectionName: z.string().trim().min(1).max(80), seatLimit: z.number().int().min(0).max(10000), enrolledCount: z.number().int().min(0).max(100000).optional().default(0) })).max(100) })).max(500).optional().default([]),
      feeHeads: z.array(z.object({ name: z.string().trim().min(1).max(120), code: z.string().trim().min(1).max(30), description: z.string().max(10000).nullable().optional(), defaultAmount: z.number().finite().min(0).nullable().optional(), isActive: z.boolean().optional() })).max(500).optional().default([]),
    });
    const data = parse(importSchema, req.body, res); if (!data) return;
    if (req.auth.role !== "SCHOOL_ADMIN" || !req.auth.schoolId) return fail(res, 403, "A school administrator is required to import school master data.");
    try {
      const result = await prisma.$transaction(async (tx) => {
        const schoolId = req.auth.schoolId;
        const summary = { yearsCreated: 0, classesCreated: 0, sectionsCreated: 0, mappingsCreated: 0, feeHeadsCreated: 0, conflicts: [], preserved: [] };
        const yearByName = new Map();
        for (const item of data.years) {
          const startsOn = new Date(item.startDate); const endsOn = new Date(item.endDate);
          if (!Number.isFinite(startsOn.getTime()) || !Number.isFinite(endsOn.getTime()) || startsOn >= endsOn) { summary.conflicts.push(`Academic Year ${item.name}: invalid dates; skipped.`); continue; }
          let row = await tx.academicYear.findFirst({ where: { schoolId, name: { equals: item.name } } });
          if (!row) {
            const activeExists = item.isActive ? await tx.academicYear.findFirst({ where: { schoolId, isActive: true, isArchived: false } }) : null;
            if (activeExists) summary.conflicts.push(`Academic Year ${item.name}: ${activeExists.name} is already active; imported year was saved inactive.`);
            row = await tx.academicYear.create({ data: { schoolId, name: item.name, startsOn, endsOn, isActive: Boolean(item.isActive && !activeExists), isArchived: Boolean(item.isArchived) } });
            summary.yearsCreated += 1;
          } else if (row.startsOn.toISOString().slice(0, 10) !== startsOn.toISOString().slice(0, 10) || row.endsOn.toISOString().slice(0, 10) !== endsOn.toISOString().slice(0, 10) || row.isArchived !== Boolean(item.isArchived)) {
            summary.conflicts.push(`Academic Year ${item.name}: a database record already exists with different dates or archive status; existing record was preserved.`);
          } else summary.preserved.push(`Academic Year ${item.name} already exists.`);
          yearByName.set(item.name.trim().toLowerCase(), row);
        }
        for (const item of data.classes) {
          let year = yearByName.get(item.academicYearName.trim().toLowerCase());
          if (!year) year = await tx.academicYear.findFirst({ where: { schoolId, name: { equals: item.academicYearName } } });
          if (!year) { summary.conflicts.push(`${item.className}: academic year ${item.academicYearName} was not found; class row skipped.`); continue; }
          let schoolClass = await tx.schoolClass.findFirst({ where: { schoolId, name: { equals: item.className } } });
          if (!schoolClass) { schoolClass = await tx.schoolClass.create({ data: { schoolId, name: item.className } }); summary.classesCreated += 1; }
          else summary.preserved.push(`Class ${item.className} already exists.`);
          let mapping = await tx.academicYearClass.findFirst({ where: { academicYearId: year.id, classId: schoolClass.id } });
          if (!mapping) { mapping = await tx.academicYearClass.create({ data: { schoolId, academicYearId: year.id, classId: schoolClass.id, isActive: !year.isArchived } }); summary.mappingsCreated += 1; }
          for (const sectionItem of item.sections) {
            let section = await tx.section.findFirst({ where: { schoolId, classId: schoolClass.id, name: { equals: sectionItem.sectionName } } });
            if (!section) { section = await tx.section.create({ data: { schoolId, classId: schoolClass.id, name: sectionItem.sectionName, seatLimit: 0 } }); summary.sectionsCreated += 1; }
            let sectionMapping = await tx.academicYearClassSection.findFirst({ where: { academicYearClassId: mapping.id, sectionId: section.id } });
            if (!sectionMapping) { await tx.academicYearClassSection.create({ data: { academicYearClassId: mapping.id, sectionId: section.id, seatLimit: sectionItem.seatLimit, legacyEnrolledSnapshot: sectionItem.enrolledCount, isActive: true } }); }
            else if (sectionMapping.seatLimit !== sectionItem.seatLimit || sectionMapping.legacyEnrolledSnapshot !== sectionItem.enrolledCount) summary.conflicts.push(`${item.academicYearName} / ${item.className} / ${sectionItem.sectionName}: an existing section mapping differs; its capacity and enrollment snapshot were preserved.`);
          }
        }
        for (const item of data.feeHeads) {
          const normalizedName = item.name.trim().toUpperCase();
          const existing = await tx.feeHead.findFirst({ where: { schoolId, OR: [{ code: { equals: item.code } }, { name: { equals: normalizedName } }] } });
          if (existing) {
            const sameIdentity = existing.code.toLowerCase() === item.code.toLowerCase() && existing.name.toUpperCase() === normalizedName;
            const sameValues = sameIdentity && (existing.description || null) === (item.description || null) && (existing.defaultAmount == null ? null : Number(existing.defaultAmount)) === (item.defaultAmount ?? null) && existing.isActive === (item.isActive ?? true);
            if (sameValues) summary.preserved.push(`Fee Head ${item.name} (${item.code}) already exists.`);
            else summary.conflicts.push(`Fee Head ${item.name} (${item.code}) conflicts with an existing code or name; the existing record was preserved.`);
            continue;
          }
          await tx.feeHead.create({ data: { schoolId, name: normalizedName, code: item.code.toUpperCase(), description: item.description || null, defaultAmount: item.defaultAmount ?? null, isActive: item.isActive ?? true, createdById: req.auth.id } });
          summary.feeHeadsCreated += 1;
        }
        return summary;
      });
      res.json(result);
    } catch (error) { next(error); }
  });
  app.get("/api/master-data/export", async (req, res, next) => {
    try {
      const schoolId = req.auth.schoolId;
      if (!schoolId) return fail(res, 403, "A school account is required to export school master data.");
      const [years, classYearMappings, feeHeads] = await Promise.all([
        prisma.academicYear.findMany({ where: { schoolId }, orderBy: { startsOn: "asc" } }),
        prisma.academicYearClass.findMany({ where: { schoolId }, include: { academicYear: true, schoolClass: true, sections: { include: { section: true } } } }),
        prisma.feeHead.findMany({ where: { schoolId }, orderBy: { name: "asc" }, select: { name: true, code: true, description: true, defaultAmount: true, isActive: true } }),
      ]);
      res.json({ exportedAt: new Date().toISOString(), years: years.map((row) => ({ name: row.name, startDate: row.startsOn.toISOString().slice(0, 10), endDate: row.endsOn.toISOString().slice(0, 10), isActive: row.isActive, isArchived: row.isArchived })), classes: classYearMappings.map((row) => ({ academicYearName: row.academicYear.name, className: row.schoolClass.name, sections: row.sections.map((section) => ({ sectionName: section.section.name, seatLimit: section.seatLimit, enrolledCount: section.legacyEnrolledSnapshot })) })), feeHeads: feeHeads.map((row) => ({ ...row, defaultAmount: row.defaultAmount == null ? null : Number(row.defaultAmount) })) });
    } catch (error) { next(error); }
  });
  app.post("/api/schools", async (req, res, next) => {
    const data = parse(schoolSchema, req.body, res); if (!data) return;
    try {
      const school = await prisma.$transaction(async (tx) => {
        const created = await tx.school.create({ data });
        const username = `admin-${data.slug}-${randomBytes(2).toString("hex")}`;
        const temporaryPassword = randomBytes(15).toString("base64url");
        await tx.portalUser.create({ data: { username, passwordHash: await bcrypt.hash(temporaryPassword, 12), role: "SCHOOL_ADMIN", schoolId: created.id, mustChangePassword: true } });
        return { school: created, adminCredentials: { username, temporaryPassword } };
      });
      res.status(201).json(school);
    } catch (error) { next(error); }
  });
  app.patch("/api/schools/:id", async (req, res, next) => {
    const data = parse(schoolSchema.partial().refine((v) => Object.keys(v).length > 0), req.body, res); if (!data) return;
    try { res.json(await prisma.school.update({ where: { id: req.params.id }, data })); } catch (error) { next(error); }
  });
  app.post("/api/schools/:schoolId/admin-account/reset-password", async (req, res, next) => {
    try { const account = await prisma.portalUser.findFirst({ where: { schoolId: req.params.schoolId, role: "SCHOOL_ADMIN", isActive: true }, orderBy: { createdAt: "asc" } }); if (!account) return fail(res, 404, "This school has no active admin login."); const temporaryPassword = randomBytes(15).toString("base64url"); const updated = await prisma.portalUser.update({ where: { id: account.id }, data: { passwordHash: await bcrypt.hash(temporaryPassword, 12), mustChangePassword: true, credentialVersion: { increment: 1 } } }); res.json({ username: updated.username, temporaryPassword }); } catch (error) { next(error); }
  });

  app.post("/api/schools/:schoolId/years", async (req, res, next) => {
    const data = parse(yearSchema, req.body, res); if (!data) return;
    const startsOn = new Date(data.startsOn); const endsOn = new Date(data.endsOn);
    if (!Number.isFinite(startsOn.getTime()) || !Number.isFinite(endsOn.getTime()) || startsOn >= endsOn) return fail(res, 400, "Academic year end date must follow its start date.");
    try {
      const year = await prisma.$transaction(async (tx) => {
        if (!(await tx.school.findUnique({ where: { id: req.params.schoolId } }))) throw Object.assign(new Error("School not found."), { status: 404 });
        if (data.isActive) await tx.academicYear.updateMany({ where: { schoolId: req.params.schoolId }, data: { isActive: false } });
        return tx.academicYear.create({ data: { schoolId: req.params.schoolId, name: data.name, startsOn, endsOn, isActive: data.isActive ?? false } });
      }); res.status(201).json(year);
    } catch (error) { next(error); }
  });
  app.patch("/api/years/:id", async (req, res, next) => {
    const data = parse(yearSchema.partial().refine((v) => Object.keys(v).length > 0), req.body, res); if (!data) return;
    try {
      const current = await prisma.academicYear.findUnique({ where: { id: req.params.id } });
      if (!current) return fail(res, 404, "Academic year not found.");
      const startsOn = data.startsOn ? new Date(data.startsOn) : current.startsOn;
      const endsOn = data.endsOn ? new Date(data.endsOn) : current.endsOn;
      if (!Number.isFinite(startsOn.getTime()) || !Number.isFinite(endsOn.getTime()) || startsOn >= endsOn) return fail(res, 400, "Academic year end date must follow its start date.");
      const year = await prisma.$transaction(async (tx) => {
        if (data.isActive) await tx.academicYear.updateMany({ where: { schoolId: current.schoolId }, data: { isActive: false } });
        return tx.academicYear.update({ where: { id: req.params.id }, data: { ...data, startsOn, endsOn } });
      }); res.json(year);
    } catch (error) { next(error); }
  });
  app.patch("/api/years/:id/archive", async (req, res, next) => {
    try { res.json(await prisma.academicYear.update({ where: { id: req.params.id }, data: { isArchived: true, isActive: false } })); } catch (error) { next(error); }
  });
  app.patch("/api/years/:id/restore", async (req, res, next) => {
    try { res.json(await prisma.academicYear.update({ where: { id: req.params.id }, data: { isArchived: false } })); } catch (error) { next(error); }
  });

  app.post("/api/schools/:schoolId/classes", async (req, res, next) => {
    const data = parse(classSchema, req.body, res); if (!data) return;
    try { res.status(201).json(await prisma.schoolClass.create({ data: { schoolId: req.params.schoolId, ...data } })); } catch (error) { next(error); }
  });
  app.patch("/api/classes/:id", async (req, res, next) => {
    const data = parse(classSchema.partial().refine((v) => Object.keys(v).length > 0), req.body, res); if (!data) return;
    try { res.json(await prisma.schoolClass.update({ where: { id: req.params.id }, data })); } catch (error) { next(error); }
  });
  app.patch("/api/classes/:id/archive", async (req, res, next) => {
    try { res.json(await prisma.schoolClass.update({ where: { id: req.params.id }, data: { isArchived: true } })); } catch (error) { next(error); }
  });

  app.post("/api/classes/:classId/sections", async (req, res, next) => {
    const data = parse(sectionSchema, req.body, res); if (!data) return;
    try {
      const schoolClass = await prisma.schoolClass.findUnique({ where: { id: req.params.classId } });
      if (!schoolClass) return fail(res, 404, "Class not found.");
      res.status(201).json(await prisma.section.create({ data: { schoolId: schoolClass.schoolId, classId: schoolClass.id, ...data } }));
    } catch (error) { next(error); }
  });
  app.put("/api/academic-year-classes/:id", async (req, res, next) => {
    const data = parse(z.object({ className: z.string().trim().min(1).max(80), sections: z.array(z.object({ name: z.string().trim().min(1).max(80), seatLimit: z.number().int().min(1).max(10000), enrolledCount: z.number().int().min(0).max(100000).optional().default(0) })).min(1).max(100) }), req.body, res); if (!data) return;
    if (new Set(data.sections.map((item) => item.name.toLowerCase())).size !== data.sections.length) return fail(res, 400, "Section names must be unique within a class.");
    try {
      const mapping = await prisma.academicYearClass.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { schoolClass: true, sections: { include: { section: true } } } });
      if (!mapping) return fail(res, 404, "Class and Academic Year mapping not found.");
      const saved = await prisma.$transaction(async (tx) => {
        if (mapping.schoolClass.name !== data.className) {
          const duplicate = await tx.schoolClass.findFirst({ where: { schoolId: req.auth.schoolId, name: { equals: data.className }, id: { not: mapping.classId } } });
          if (duplicate) throw Object.assign(new Error(`Class ${data.className} already exists.`), { status: 409 });
          await tx.schoolClass.update({ where: { id: mapping.classId }, data: { name: data.className } });
        }
        const keptIds = [];
        for (const item of data.sections) {
          let section = await tx.section.findFirst({ where: { schoolId: req.auth.schoolId, classId: mapping.classId, name: { equals: item.name } } });
          if (!section) section = await tx.section.create({ data: { schoolId: req.auth.schoolId, classId: mapping.classId, name: item.name, seatLimit: 0 } });
          const existing = await tx.academicYearClassSection.findFirst({ where: { academicYearClassId: mapping.id, sectionId: section.id } });
          const relation = existing
            ? await tx.academicYearClassSection.update({ where: { id: existing.id }, data: { seatLimit: item.seatLimit, isActive: true } })
            : await tx.academicYearClassSection.create({ data: { academicYearClassId: mapping.id, sectionId: section.id, seatLimit: item.seatLimit, legacyEnrolledSnapshot: item.enrolledCount, isActive: true } });
          keptIds.push(relation.id);
        }
        for (const old of mapping.sections) {
          if (keptIds.includes(old.id) || !old.isActive) continue;
          const [applications, enrolments] = await Promise.all([
            tx.application.count({ where: { schoolId: req.auth.schoolId, academicYearId: mapping.academicYearId, classId: mapping.classId, sectionId: old.sectionId } }),
            tx.enrolment.count({ where: { schoolId: req.auth.schoolId, academicYearId: mapping.academicYearId, classId: mapping.classId, sectionId: old.sectionId } }),
          ]);
          if (applications || enrolments) throw Object.assign(new Error(`Section ${old.section.name} is linked to admission or enrollment records and cannot be removed.`), { status: 409 });
          await tx.academicYearClassSection.update({ where: { id: old.id }, data: { isActive: false } });
        }
        return tx.academicYearClass.findUnique({ where: { id: mapping.id }, include: { academicYear: true, schoolClass: true, sections: { where: { isActive: true }, include: { section: true } } } });
      });
      res.json({ id: saved.classId, mappingId: saved.id, schoolClassId: saved.classId, academicYearId: saved.academicYearId, academicYearName: saved.academicYear.name, className: saved.schoolClass.name, name: saved.schoolClass.name, sections: saved.sections.map((item) => ({ id: item.id, sectionId: item.sectionId, name: item.section.name, sectionName: item.section.name, seatLimit: item.seatLimit, enrolledCount: item.legacyEnrolledSnapshot })) });
    } catch (error) { next(error); }
  });
  app.patch("/api/sections/:id", async (req, res, next) => {
    const data = parse(sectionSchema.partial().refine((v) => Object.keys(v).length > 0), req.body, res); if (!data) return;
    try { res.json(await prisma.section.update({ where: { id: req.params.id }, data })); } catch (error) { next(error); }
  });
  app.patch("/api/sections/:id/archive", async (req, res, next) => {
    try { res.json(await prisma.section.update({ where: { id: req.params.id }, data: { isArchived: true } })); } catch (error) { next(error); }
  });

  app.get("/api/schools/:schoolId/admission-config", async (req, res, next) => {
    const { yearId, classId } = req.query;
    if (typeof yearId !== "string") return fail(res, 400, "yearId is required.");
    if (typeof classId !== "string" || !classId) return fail(res, 400, "classId is required.");
    try {
      const config = await prisma.admissionConfig.findFirst({ where: { schoolId: req.params.schoolId, academicYearId: yearId, classId, isActive: true }, orderBy: { version: "desc" } });
      res.json(config ? { ...config, formFee: Number(config.formFee || 0) } : null);
    } catch (error) { next(error); }
  });
  app.put("/api/schools/:schoolId/admission-config", async (req, res, next) => {
    const data = parse(configSchema, req.body, res); if (!data) return;
    const yearId = req.query.yearId; const classId = req.query.classId;
    if (typeof yearId !== "string") return fail(res, 400, "yearId is required.");
    if (typeof classId !== "string" || !classId) return fail(res, 400, "classId is required.");
    try {
      const [school, year] = await Promise.all([prisma.school.findUnique({ where: { id: req.params.schoolId } }), prisma.academicYear.findFirst({ where: { id: yearId, schoolId: req.params.schoolId, isArchived: false } })]);
      if (!school || !year) return fail(res, 404, "School or academic year not found in this school.");
      if (!(await prisma.schoolClass.findFirst({ where: { id: classId, schoolId: req.params.schoolId, isArchived: false } }))) return fail(res, 404, "Class not found in this school.");
      const { config, existed } = await prisma.$transaction(async (tx) => {
        const existing = await tx.admissionConfig.findFirst({ where: { schoolId: req.params.schoolId, academicYearId: yearId, classId, isActive: true }, orderBy: { version: "desc" } });
        if (existing) await tx.admissionConfig.update({ where: { id: existing.id }, data: { isActive: false } });
        const config = await tx.admissionConfig.create({ data: { schoolId: req.params.schoolId, academicYearId: yearId, classId, version: (existing?.version ?? 0) + 1, ...data } });
        return { config, existed: Boolean(existing) };
      });
      res.status(existed ? 200 : 201).json(config);
    } catch (error) { next(error); }
  });

  registerAdmissionRoutes(app, prisma);
  registerOperationRoutes(app, prisma);
  registerDemoPortalRoutes(app);
  registerFeeHeadRoutes(app, prisma);
  registerFeeStructureRoutes(app, prisma);
  registerFeeCollectionRoutes(app, prisma);
  registerFeeReceiptRoutes(app, prisma);
  registerFeeReminderRoutes(app, prisma);
  registerFeeCollectionReportRoutes(app, prisma);
  registerStudentFeesReportRoutes(app, prisma);
  registerFeesSummaryReportRoutes(app, prisma);
  registerFinancialMisReportRoutes(app, prisma);
  registerLateFeeSetupRoutes(app, prisma);
  registerInventoryRoutes(app, prisma);
  registerVendorRoutes(app, prisma);
  registerPurchaseRequisitionRoutes(app, prisma);
  registerPurchaseOrderRoutes(app, prisma);
  registerGoodsReceiptRoutes(app, prisma);
  registerInventoryOperationRoutes(app, prisma);

  //this block for server 
  registerAssessmentRoutes(app, prisma);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistDir = path.resolve(__dirname, "../../client/dist");

if (fs.existsSync(path.join(clientDistDir, "index.html"))) {
  app.use(express.static(clientDistDir));
  app.get(/^(?!\/api).*/, (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    res.sendFile(path.join(clientDistDir, "index.html"));
  });
}

// till here   

  

  app.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    if (error.status) return fail(res, error.status, error.message);
    if (error.code === "P1001" || error.name === "PrismaClientInitializationError") {
      return fail(res, 503, "The configured database connection is unavailable.");
    }
    if (error.code === "P2002") return fail(res, 409, "That value is already in use.");
    if (error.code === "P2025") return fail(res, 404, "Record not found.");
    if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message);
    console.error(error);
    fail(res, 500, "The request could not be saved. Check the server and database setup.");
  });
  return app;
}
