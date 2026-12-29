import { z } from "zod";
import { ensureLateFeeHead } from "../domain/lateFee.js";

const feeHeadInput = z.object({
  name: z.string().trim().min(1, "Fee Head Name is required.").max(120),
  code: z.string().trim().min(1, "Fee Head Code is required.").max(30).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "Use letters, numbers, hyphens or underscores for the code."),
  description: z.string().trim().max(4000).nullable().optional(),
  defaultAmount: z.number().finite().min(0, "Default Amount cannot be negative.").max(9999999999.99).nullable().optional(),
  isActive: z.boolean().optional(),
});

function fail(res, status, error, details) {
  return res.status(status).json({ error, ...(details ? { details } : {}) });
}

function readInput(req, res, { includeStatus = false } = {}) {
  const schema = includeStatus ? feeHeadInput : feeHeadInput.omit({ isActive: true });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    fail(res, 400, "Please check the highlighted fields.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    return null;
  }
  return parsed.data;
}

function serialize(row) {
  return row ? { ...row, defaultAmount: row.defaultAmount === null ? null : Number(row.defaultAmount) } : row;
}

export function registerFeeHeadRoutes(app, prisma) {
  app.get("/api/fee-heads", async (req, res, next) => {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = ["ALL", "ACTIVE", "INACTIVE"].includes(req.query.status) ? req.query.status : "ALL";
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const pageSize = Math.max(1, Math.min(100, Number.parseInt(req.query.pageSize, 10) || 10));
    const where = {
      schoolId: req.auth.schoolId,
      ...(status === "ALL" ? {} : { isActive: status === "ACTIVE" }),
      ...(search ? { OR: [{ name: { contains: search } }, { code: { contains: search } }] } : {}),
    };
    try {
      await ensureLateFeeHead(prisma, req.auth.schoolId, req.auth.id);
      const [rows, total] = await Promise.all([
        prisma.feeHead.findMany({ where, orderBy: [{ name: "asc" }, { code: "asc" }], skip: (page - 1) * pageSize, take: pageSize }),
        prisma.feeHead.count({ where }),
      ]);
      res.json({ items: rows.map(serialize), page, pageSize, total });
    } catch (error) { next(error); }
  });

  app.get("/api/fee-heads/:id", async (req, res, next) => {
    try {
      const row = await prisma.feeHead.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { createdBy: { select: { id: true, username: true } }, updatedBy: { select: { id: true, username: true } } } });
      if (!row) return fail(res, 404, "Fee Head not found.");
      res.json(serialize(row));
    } catch (error) { next(error); }
  });

  app.post("/api/fee-heads", async (req, res, next) => {
    const data = readInput(req, res, { includeStatus: true });
    if (!data) return;
    const name = data.name.trim().toUpperCase();
    const code = data.code.toUpperCase();
    try {
      if (await prisma.feeHead.findFirst({ where: { schoolId: req.auth.schoolId, code } })) return fail(res, 409, "A Fee Head with this code already exists.");
      if (await prisma.feeHead.findFirst({ where: { schoolId: req.auth.schoolId, name } })) return fail(res, 409, "A Fee Head with this name already exists.");
      const row = await prisma.feeHead.create({ data: { schoolId: req.auth.schoolId, name, code, description: data.description || null, defaultAmount: data.defaultAmount ?? null, isActive: data.isActive ?? true, createdById: req.auth.id } });
      res.status(201).json(serialize(row));
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "A Fee Head with this code or name already exists.");
      next(error);
    }
  });

  app.patch("/api/fee-heads/:id", async (req, res, next) => {
    const data = readInput(req, res, { includeStatus: true });
    if (!data) return;
    try {
      const current = await prisma.feeHead.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Fee Head not found.");
      if (current.code === "LATE") return fail(res, 409, "LATE FEES is managed through Late Fee Setup and cannot be edited here.");
      const name = data.name.trim().toUpperCase();
      const sameName = await prisma.feeHead.findFirst({ where: { schoolId: req.auth.schoolId, name } });
      if (sameName && sameName.id !== current.id) return fail(res, 409, "A Fee Head with this name already exists.");
      const row = await prisma.feeHead.update({ where: { id: current.id }, data: { name, description: data.description || null, defaultAmount: data.defaultAmount ?? null, isActive: data.isActive ?? current.isActive, updatedById: req.auth.id } });
      res.json(serialize(row));
    } catch (error) { next(error); }
  });

  app.patch("/api/fee-heads/:id/status", async (req, res, next) => {
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Choose Active or Inactive status.");
    try {
      const current = await prisma.feeHead.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Fee Head not found.");
      if (current.code === "LATE") return fail(res, 409, "LATE FEES is managed through Late Fee Setup and cannot be deactivated.");
      const row = await prisma.feeHead.update({ where: { id: current.id }, data: { isActive: parsed.data.isActive, updatedById: req.auth.id } });
      res.json(serialize(row));
    } catch (error) { next(error); }
  });
}
