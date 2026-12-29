import { z } from "zod";

const amount = z.number().finite().min(0, "Amount cannot be negative.").max(9999999999.99)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, "Amount can have at most two decimal places.");
const itemSchema = z.object({ feeHeadId: z.string().trim().min(1), amount });
const createSchema = z.object({
  academicYearId: z.string().trim().min(1, "Academic Year is required."),
  classId: z.string().trim().min(1, "Class is required."),
  items: z.array(itemSchema).min(1, "Add at least one Fee Head."),
});
const editSchema = z.object({ items: z.array(itemSchema).min(1, "Keep at least one Fee Head in the structure.") });

function fail(res, status, error, details) {
  return res.status(status).json({ error, ...(details ? { details } : {}) });
}

function parse(schema, input, res) {
  const result = schema.safeParse(input);
  if (!result.success) {
    fail(res, 400, "Please check the fee structure details.", result.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    return null;
  }
  const ids = result.data.items.map((item) => item.feeHeadId);
  if (new Set(ids).size !== ids.length) {
    fail(res, 400, "A Fee Head can only be added once to a structure.");
    return null;
  }
  return result.data;
}

function cents(value) { return Math.round(Number(value) * 100); }

function serialize(row) {
  if (!row) return row;
  const details = (row.details || []).map((item) => ({ ...item, amount: Number(item.amount) }))
    .sort((a, b) => String(a.feeHead?.name || "").localeCompare(String(b.feeHead?.name || "")));
  return { ...row, totalAmount: Number(row.totalAmount), details };
}

async function findScope(prisma, schoolId, academicYearId, classId) {
  const [year, schoolClass, classYear] = await Promise.all([
    prisma.academicYear.findFirst({ where: { id: academicYearId, schoolId, isArchived: false } }),
    prisma.schoolClass.findFirst({ where: { id: classId, schoolId, isArchived: false } }),
    prisma.academicYearClass.findFirst({ where: { schoolId, academicYearId, classId, isActive: true } }),
  ]);
  return { year, schoolClass: classYear ? schoolClass : null };
}

function activeKeyError(error) {
  return error?.code === "P2002";
}

async function createVersion(tx, { schoolId, academicYearId, classId, items, actorId, previous = null, targetId = null }) {
  const combo = { schoolId, academicYearId, classId };
  const [latest, active] = await Promise.all([
    tx.feeStructure.findFirst({ where: combo, orderBy: { versionNumber: "desc" }, include: { details: { include: { feeHead: true } } } }),
    tx.feeStructure.findFirst({ where: { ...combo, isActive: true } }),
  ]);
  if (targetId && latest?.id !== targetId) throw Object.assign(new Error("This version is no longer the latest. Reload the fee structure and try again."), { status: 409 });
  if (active && active.id !== targetId) throw Object.assign(new Error("An active fee structure already exists for this Academic Year and Class."), { status: 409 });

  const existingDetails = new Map((previous?.details || latest?.details || []).map((line) => [line.feeHeadId, line]));
  const feeHeads = await tx.feeHead.findMany({ where: { schoolId, id: { in: items.map((item) => item.feeHeadId) } } });
  const byId = new Map(feeHeads.map((head) => [head.id, head]));
  const canonicalItems = [];
  for (const item of items) {
    const head = byId.get(item.feeHeadId);
    if (!head) throw Object.assign(new Error("One or more Fee Heads were not found in your school."), { status: 404 });
    if (head.code?.toUpperCase() === "LATE" || head.name?.toUpperCase() === "LATE FEES") throw Object.assign(new Error("LATE FEES is managed through Late Fee Setup and cannot be added to a Fee Structure."), { status: 409 });
    const old = existingDetails.get(item.feeHeadId);
    if (!head.isActive) {
      if (!old) throw Object.assign(new Error(`${head.name} is inactive and cannot be added to a fee structure.`), { status: 409 });
      canonicalItems.push({ feeHeadId: item.feeHeadId, amount: Number(old.amount) });
      continue;
    }
    if (head.defaultAmount == null) throw Object.assign(new Error(`${head.name} has no Default Amount. Set it in Fee Head Master before using it in a fee structure.`), { status: 409 });
    canonicalItems.push({ feeHeadId: item.feeHeadId, amount: Number(head.defaultAmount) });
  }

  if (active) await tx.feeStructure.update({ where: { id: active.id }, data: { isActive: false, activeKey: null, updatedById: actorId } });
  const totalCents = canonicalItems.reduce((sum, item) => sum + cents(item.amount), 0);
  const structure = await tx.feeStructure.create({
    data: {
      ...combo,
      versionNumber: (latest?.versionNumber || 0) + 1,
      isActive: true,
      activeKey: "ACTIVE",
      totalAmount: totalCents / 100,
      createdById: actorId,
      details: { create: canonicalItems.map((item) => ({ feeHeadId: item.feeHeadId, amount: item.amount })) },
    },
    include: { details: { include: { feeHead: true } } },
  });
  return structure;
}

export function registerFeeStructureRoutes(app, prisma) {
  app.get("/api/fee-structures/versions", async (req, res, next) => {
    const academicYearId = typeof req.query.academicYearId === "string" ? req.query.academicYearId : "";
    const classId = typeof req.query.classId === "string" ? req.query.classId : "";
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required.");
    try {
      const { year, schoolClass } = await findScope(prisma, req.auth.schoolId, academicYearId, classId);
      if (!year || !schoolClass) return fail(res, 404, "Academic Year or Class was not found in your school.");
      const versions = await prisma.feeStructure.findMany({ where: { schoolId: req.auth.schoolId, academicYearId, classId }, orderBy: { versionNumber: "desc" }, include: { details: { include: { feeHead: true } }, createdBy: { select: { username: true } } } });
      res.json(versions.map(serialize));
    } catch (error) { next(error); }
  });

  app.get("/api/fee-structures", async (req, res, next) => {
    const academicYearId = typeof req.query.academicYearId === "string" ? req.query.academicYearId : "";
    const classId = typeof req.query.classId === "string" ? req.query.classId : "";
    if (!academicYearId || !classId) return fail(res, 400, "Academic Year and Class are required.");
    try {
      const { year, schoolClass } = await findScope(prisma, req.auth.schoolId, academicYearId, classId);
      if (!year || !schoolClass) return fail(res, 404, "Academic Year or Class was not found in your school.");
      const structure = await prisma.feeStructure.findFirst({ where: { schoolId: req.auth.schoolId, academicYearId, classId, isActive: true }, include: { details: { include: { feeHead: true } }, academicYear: true, schoolClass: true } })
        || await prisma.feeStructure.findFirst({ where: { schoolId: req.auth.schoolId, academicYearId, classId }, orderBy: { versionNumber: "desc" }, include: { details: { include: { feeHead: true } }, academicYear: true, schoolClass: true } });
      res.json(structure ? serialize(structure) : null);
    } catch (error) { next(error); }
  });

  app.get("/api/fee-structures/:id", async (req, res, next) => {
    try {
      const structure = await prisma.feeStructure.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { details: { include: { feeHead: true } }, academicYear: true, schoolClass: true, createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } } });
      if (!structure) return fail(res, 404, "Fee Structure version not found.");
      res.json(serialize(structure));
    } catch (error) { next(error); }
  });

  app.post("/api/fee-structures", async (req, res, next) => {
    const data = parse(createSchema, req.body, res);
    if (!data) return;
    try {
      const { year, schoolClass } = await findScope(prisma, req.auth.schoolId, data.academicYearId, data.classId);
      if (!year || !schoolClass) return fail(res, 404, "Academic Year or Class was not found in your school.");
      const existing = await prisma.feeStructure.findFirst({ where: { schoolId: req.auth.schoolId, academicYearId: data.academicYearId, classId: data.classId, isActive: true } });
      if (existing) return fail(res, 409, "A fee structure already exists for this Academic Year and Class. Edit the existing structure to create a new version.");
      const structure = await prisma.$transaction((tx) => createVersion(tx, { schoolId: req.auth.schoolId, academicYearId: data.academicYearId, classId: data.classId, items: data.items, actorId: req.auth.id }));
      res.status(201).json(serialize(structure));
    } catch (error) {
      if (error.status) return fail(res, error.status, error.message);
      if (activeKeyError(error)) return fail(res, 409, "An active fee structure already exists for this Academic Year and Class.");
      next(error);
    }
  });

  app.put("/api/fee-structures/:id", async (req, res, next) => {
    const data = parse(editSchema, req.body, res);
    if (!data) return;
    try {
      const current = await prisma.feeStructure.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { details: { include: { feeHead: true } } } });
      if (!current) return fail(res, 404, "Fee Structure version not found.");
      const { year, schoolClass } = await findScope(prisma, req.auth.schoolId, current.academicYearId, current.classId);
      if (!year || !schoolClass) return fail(res, 404, "Academic Year or Class was not found in your school.");
      const structure = await prisma.$transaction((tx) => createVersion(tx, { schoolId: req.auth.schoolId, academicYearId: current.academicYearId, classId: current.classId, items: data.items, actorId: req.auth.id, previous: current, targetId: current.id }));
      res.json(serialize(structure));
    } catch (error) {
      if (error.status) return fail(res, error.status, error.message);
      if (activeKeyError(error)) return fail(res, 409, "An active fee structure already exists for this Academic Year and Class.");
      next(error);
    }
  });

  app.patch("/api/fee-structures/:id/status", async (req, res, next) => {
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Choose Active or Inactive status.");
    try {
      const current = await prisma.feeStructure.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { details: { include: { feeHead: true } } } });
      if (!current) return fail(res, 404, "Fee Structure version not found.");
      if (!parsed.data.isActive) {
        if (!current.isActive) return res.json(serialize(current));
        const updated = await prisma.feeStructure.update({ where: { id: current.id }, data: { isActive: false, activeKey: null, updatedById: req.auth.id }, include: { details: { include: { feeHead: true } } } });
        return res.json(serialize(updated));
      }
      if (current.isActive) return res.json(serialize(current));
      const active = await prisma.feeStructure.findFirst({ where: { schoolId: current.schoolId, academicYearId: current.academicYearId, classId: current.classId, isActive: true } });
      if (active) return fail(res, 409, "Another fee structure version is already active for this Academic Year and Class.");
      const next = await prisma.$transaction((tx) => createVersion(tx, { schoolId: current.schoolId, academicYearId: current.academicYearId, classId: current.classId, items: current.details.map((line) => ({ feeHeadId: line.feeHeadId, amount: Number(line.amount) })), actorId: req.auth.id, previous: current }));
      res.json(serialize(next));
    } catch (error) {
      if (error.status) return fail(res, error.status, error.message);
      if (activeKeyError(error)) return fail(res, 409, "An active fee structure already exists for this Academic Year and Class.");
      next(error);
    }
  });
}
