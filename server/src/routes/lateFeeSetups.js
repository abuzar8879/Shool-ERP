import { z } from "zod";

function fail(res, status, error) { return res.status(status).json({ error }); }
const text = (value) => typeof value === "string" ? value.trim() : "";
const amountSchema = z.number().finite().gt(0, "Amount must be greater than zero.").max(9999999999.99)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Amount can have at most two decimal places.");
const setupSchema = z.object({
  academicYearId: z.string().trim().min(1, "Academic Year is required."),
  classId: z.string().trim().min(1, "Class is required."),
  amount: amountSchema,
  applicableFrom: z.string().date(),
  isActive: z.boolean().optional().default(true),
});

function serialize(row) {
  return row ? { ...row, amount: Number(row.amount), applicableFrom: new Date(row.applicableFrom).toISOString().slice(0, 10) } : row;
}

async function validateScope(prisma, schoolId, academicYearId, classId) {
  const [year, schoolClass, mapping] = await Promise.all([
    prisma.academicYear.findFirst({ where: { id: academicYearId, schoolId, isArchived: false } }),
    prisma.schoolClass.findFirst({ where: { id: classId, schoolId, isArchived: false } }),
    prisma.academicYearClass.findFirst({ where: { schoolId, academicYearId, classId, isActive: true } }),
  ]);
  return Boolean(year && schoolClass && mapping);
}

function duplicateActive(error) { return error?.code === "P2002"; }

export function registerLateFeeSetupRoutes(app, prisma) {
  app.get("/api/late-fee-setups", async (req, res, next) => {
    const academicYearId = text(req.query.academicYearId);
    const classId = text(req.query.classId);
    try {
      const rows = await prisma.lateFeeSetup.findMany({
        where: { schoolId: req.auth.schoolId, ...(academicYearId ? { academicYearId } : {}), ...(classId ? { classId } : {}) },
        include: { academicYear: true, schoolClass: true, createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } },
        orderBy: [{ academicYear: { startsOn: "desc" } }, { schoolClass: { sortOrder: "asc" } }, { createdAt: "desc" }],
      });
      res.json({ items: rows.map(serialize) });
    } catch (error) { next(error); }
  });

  app.get("/api/late-fee-setups/:id", async (req, res, next) => {
    try {
      const row = await prisma.lateFeeSetup.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { academicYear: true, schoolClass: true, createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } } });
      if (!row) return fail(res, 404, "Late Fee Setup not found.");
      res.json(serialize(row));
    } catch (error) { next(error); }
  });

  app.post("/api/late-fee-setups", async (req, res, next) => {
    const parsed = setupSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, parsed.error.issues[0]?.message || "Check the Late Fee Setup details.");
    const data = parsed.data;
    try {
      if (!(await validateScope(prisma, req.auth.schoolId, data.academicYearId, data.classId))) return fail(res, 404, "Academic Year or Class was not found in your school.");
      if (data.isActive && await prisma.lateFeeSetup.findFirst({ where: { schoolId: req.auth.schoolId, academicYearId: data.academicYearId, classId: data.classId, isActive: true } })) return fail(res, 409, "An active Late Fee Setup already exists for this Academic Year and Class.");
      const row = await prisma.lateFeeSetup.create({ data: { schoolId: req.auth.schoolId, academicYearId: data.academicYearId, classId: data.classId, amount: data.amount, applicableFrom: new Date(`${data.applicableFrom}T00:00:00.000Z`), isActive: data.isActive, activeKey: data.isActive ? "ACTIVE" : null, createdById: req.auth.id }, include: { academicYear: true, schoolClass: true, createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } } });
      res.status(201).json(serialize(row));
    } catch (error) { if (duplicateActive(error)) return fail(res, 409, "An active Late Fee Setup already exists for this Academic Year and Class."); next(error); }
  });

  app.put("/api/late-fee-setups/:id", async (req, res, next) => {
    const parsed = setupSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, parsed.error.issues[0]?.message || "Check the Late Fee Setup details.");
    const data = parsed.data;
    try {
      const current = await prisma.lateFeeSetup.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Late Fee Setup not found.");
      if (!(await validateScope(prisma, req.auth.schoolId, data.academicYearId, data.classId))) return fail(res, 404, "Academic Year or Class was not found in your school.");
      if (data.isActive && await prisma.lateFeeSetup.findFirst({ where: { schoolId: req.auth.schoolId, academicYearId: data.academicYearId, classId: data.classId, isActive: true, id: { not: current.id } } })) return fail(res, 409, "An active Late Fee Setup already exists for this Academic Year and Class.");
      const row = await prisma.lateFeeSetup.update({ where: { id: current.id }, data: { academicYearId: data.academicYearId, classId: data.classId, amount: data.amount, applicableFrom: new Date(`${data.applicableFrom}T00:00:00.000Z`), isActive: data.isActive, activeKey: data.isActive ? "ACTIVE" : null, updatedById: req.auth.id }, include: { academicYear: true, schoolClass: true, createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } } });
      res.json(serialize(row));
    } catch (error) { if (duplicateActive(error)) return fail(res, 409, "An active Late Fee Setup already exists for this Academic Year and Class."); next(error); }
  });

  app.patch("/api/late-fee-setups/:id/status", async (req, res, next) => {
    const active = req.body?.isActive;
    if (typeof active !== "boolean") return fail(res, 400, "Choose Active or Inactive status.");
    try {
      const current = await prisma.lateFeeSetup.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Late Fee Setup not found.");
      if (active && await prisma.lateFeeSetup.findFirst({ where: { schoolId: req.auth.schoolId, academicYearId: current.academicYearId, classId: current.classId, isActive: true, id: { not: current.id } } })) return fail(res, 409, "An active Late Fee Setup already exists for this Academic Year and Class.");
      const row = await prisma.lateFeeSetup.update({ where: { id: current.id }, data: { isActive: active, activeKey: active ? "ACTIVE" : null, updatedById: req.auth.id }, include: { academicYear: true, schoolClass: true, createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } } });
      res.json(serialize(row));
    } catch (error) { if (duplicateActive(error)) return fail(res, 409, "An active Late Fee Setup already exists for this Academic Year and Class."); next(error); }
  });
}
