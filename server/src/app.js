import express from "express";
import session from "express-session";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma as defaultPrisma } from "./db.js";
import { registerAdmissionRoutes } from "./routes/admissions.js";
import { registerOperationRoutes } from "./routes/operations.js";
import { registerAssessmentRoutes } from "./routes/assessments.js";

const accountSchema = z.object({
  username: z.string().trim().min(3).max(100),
  password: z.string().min(10).max(128),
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

function requirePresenter(req, res, next) {
  if (!req.session.presenterId) return fail(res, 401, "Presenter login required.");
  next();
}

export function createApp({ prisma = defaultPrisma, sessionSecret = process.env.SESSION_SECRET || "local-demo-change-this-secret" } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "6mb" }));
  app.use(session({
    name: "powerstudent.presenter",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 8 * 60 * 60 * 1000 },
  }));

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.get("/api/auth/state", async (_req, res, next) => {
    try { res.json({ setupRequired: (await prisma.presenterUser.count()) === 0 }); } catch (error) { next(error); }
  });
  app.post("/api/auth/setup", async (req, res, next) => {
    const input = parse(accountSchema, req.body, res);
    if (!input) return;
    try {
      if (await prisma.presenterUser.count()) return fail(res, 409, "Presenter setup is already complete.");
      const presenter = await prisma.presenterUser.create({ data: { username: input.username, passwordHash: await bcrypt.hash(input.password, 12) } });
      req.session.presenterId = presenter.id;
      req.session.username = presenter.username;
      res.status(201).json({ username: presenter.username });
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "Presenter setup has already been completed.");
      next(error);
    }
  });
  app.post("/api/auth/login", async (req, res, next) => {
    const input = parse(accountSchema, req.body, res);
    if (!input) return;
    try {
      const presenter = await prisma.presenterUser.findUnique({ where: { username: input.username } });
      if (!presenter || !presenter.isActive || !(await bcrypt.compare(input.password, presenter.passwordHash))) return fail(res, 401, "Username or password is incorrect.");
      req.session.presenterId = presenter.id;
      req.session.username = presenter.username;
      res.json({ username: presenter.username });
    } catch (error) { next(error); }
  });
  app.get("/api/auth/me", requirePresenter, (req, res) => res.json({ username: req.session.username }));
  app.delete("/api/auth/session", requirePresenter, (req, res, next) => req.session.destroy((error) => error ? next(error) : res.clearCookie("powerstudent.presenter", { httpOnly: true, sameSite: "lax" }).status(204).end()));

  app.use("/api", (req, res, next) => req.path.startsWith("/auth/") || req.path.startsWith("/public/") || req.path === "/health" ? next() : requirePresenter(req, res, next));

  app.get("/api/schools", async (_req, res, next) => {
    try {
      const schools = await prisma.school.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" }, include: { years: { where: { isArchived: false }, orderBy: { startsOn: "desc" } }, classes: { where: { isArchived: false }, orderBy: { sortOrder: "asc" }, include: { sections: { where: { isArchived: false }, orderBy: { name: "asc" } } } } } });
      res.json(schools);
    } catch (error) { next(error); }
  });
  app.post("/api/schools", async (req, res, next) => {
    const data = parse(schoolSchema, req.body, res); if (!data) return;
    try { res.status(201).json(await prisma.school.create({ data })); } catch (error) { next(error); }
  });
  app.patch("/api/schools/:id", async (req, res, next) => {
    const data = parse(schoolSchema.partial().refine((v) => Object.keys(v).length > 0), req.body, res); if (!data) return;
    try { res.json(await prisma.school.update({ where: { id: req.params.id }, data })); } catch (error) { next(error); }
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
      res.json(await prisma.admissionConfig.findFirst({ where: { schoolId: req.params.schoolId, academicYearId: yearId, classId, isActive: true }, orderBy: { version: "desc" } }));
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
  registerAssessmentRoutes(app, prisma);

  app.use((error, _req, res, _next) => {
    if (res.headersSent) return;
    if (error.status) return fail(res, error.status, error.message);
    if (error.code === "P2002") return fail(res, 409, "That value is already in use.");
    if (error.code === "P2025") return fail(res, 404, "Record not found.");
    if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message);
    console.error(error);
    fail(res, 500, "The request could not be saved. Check the server and database setup.");
  });
  return app;
}
