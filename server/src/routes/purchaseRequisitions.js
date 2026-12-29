import { randomBytes } from "node:crypto";
import { z } from "zod";

const optionalText = (max) => z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim() || null : value, z.string().max(max).nullable().optional());
const itemInput = z.object({
  itemId: z.string().trim().min(1, "Item is required."),
  quantity: z.number().finite().gt(0, "Quantity must be greater than zero.").max(999999999.999)
    .refine((value) => Math.abs(value * 1000 - Math.round(value * 1000)) < 0.000001, "Quantity can have at most three decimal places."),
  note: optionalText(1000),
});
const requisitionInput = z.object({
  requisitionNumber: z.string().regex(/^DEMO-[A-Z0-9_-]+$/, "Demo requisition numbers must start with DEMO-.").optional(),
  requisitionDate: z.string().date("Enter a valid requisition date."),
  departmentId: z.string().trim().min(1, "Department is required."),
  requiredDate: z.string().date("Enter a valid required date."),
  purpose: z.string().trim().min(1, "Purpose is required.").max(4000),
  academicYearId: z.preprocess((value) => value === "" ? null : value, z.string().trim().nullable().optional()),
  remarks: optionalText(4000),
  items: z.array(itemInput).min(1, "Add at least one item.").max(100).refine((rows) => new Set(rows.map((row) => row.itemId)).size === rows.length, "An item cannot be added more than once."),
  submit: z.boolean().optional().default(false),
});
const rejectInput = z.object({ reason: z.string().trim().min(1, "Rejection reason is required.").max(2000) });
const fail = (res, status, error, details) => res.status(status).json({ error, ...(details ? { details } : {}) });
const parseDay = (value) => new Date(`${value}T00:00:00.000Z`);
const dayValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : null;
const queryText = (value) => typeof value === "string" ? value.trim() : "";
const positiveInt = (value, fallback, max) => Math.max(1, Math.min(max, Number.parseInt(value, 10) || fallback));
const detailInclude = {
  department: true,
  academicYear: true,
  requestedBy: { select: { id: true, username: true } },
  createdBy: { select: { id: true, username: true } },
  updatedBy: { select: { id: true, username: true } },
  submittedBy: { select: { id: true, username: true } },
  approvedBy: { select: { id: true, username: true } },
  rejectedBy: { select: { id: true, username: true } },
  cancelledBy: { select: { id: true, username: true } },
  items: { orderBy: { id: "asc" } },
};
const listInclude = {
  department: { select: { id: true, name: true, code: true } },
  requestedBy: { select: { id: true, username: true } },
};
const serialize = (row, actorId, actorRole) => row ? ({
  ...row,
  requisitionDate: dayValue(row.requisitionDate),
  requiredDate: dayValue(row.requiredDate),
  canReview: row.status === "SUBMITTED" && actorRole === "SCHOOL_ADMIN",
  items: row.items?.map((item) => ({ ...item, quantity: Number(item.quantity) })) ?? undefined,
}) : row;

async function prepareItemRows(prisma, schoolId, rows, existingItemIds = new Set()) {
  const output = [];
  for (const row of rows) {
    const item = await prisma.inventoryItem.findFirst({ where: { id: row.itemId, schoolId }, include: { unit: true } });
    if (!item || (!item.isActive && !existingItemIds.has(item.id))) return { error: "Choose active inventory items from your school.", details: [{ path: "items", message: "Choose active inventory items from your school." }] };
    if (!item.unit || item.unit.schoolId !== schoolId) return { error: "The selected Item has no valid Unit of Measurement in your school." };
    output.push({
      schoolId, itemId: item.id, unitId: item.unitId,
      itemNameSnapshot: item.name, itemCodeSnapshot: item.code,
      unitNameSnapshot: item.unit.name, unitCodeSnapshot: item.unit.code,
      quantity: row.quantity, note: row.note || null,
    });
  }
  return { rows: output };
}

async function validateScope(prisma, schoolId, data, current = null) {
  const department = await prisma.department.findFirst({ where: { id: data.departmentId, schoolId } });
  if (!department || (!department.isActive && department.id !== current?.departmentId)) return { error: "Choose an active Department from your school.", details: [{ path: "departmentId", message: "Choose an active Department from your school." }] };
  if (data.academicYearId) {
    const year = await prisma.academicYear.findFirst({ where: { id: data.academicYearId, schoolId, isArchived: false } });
    if (!year) return { error: "Academic Year was not found in your school.", details: [{ path: "academicYearId", message: "Choose an Academic Year from your school." }] };
  }
  return null;
}

function requisitionNumber() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `PR-${date}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

async function transition(prisma, req, id, expectedStatus, data) {
  const changed = await prisma.purchaseRequisition.updateMany({ where: { id, schoolId: req.auth.schoolId, status: expectedStatus }, data });
  if (!changed.count) return null;
  return prisma.purchaseRequisition.findFirst({ where: { id, schoolId: req.auth.schoolId }, include: detailInclude });
}

export function registerPurchaseRequisitionRoutes(app, prisma) {
  app.get("/api/inventory/requisitions/options", async (req, res, next) => {
    try {
      const [departments, items, academicYears] = await Promise.all([
        prisma.department.findMany({ where: { schoolId: req.auth.schoolId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.inventoryItem.findMany({ where: { schoolId: req.auth.schoolId, isActive: true }, include: { unit: true }, orderBy: { name: "asc" } }),
        prisma.academicYear.findMany({ where: { schoolId: req.auth.schoolId, isArchived: false }, orderBy: { startsOn: "desc" } }),
      ]);
      res.json({
        departments: departments.map(({ id, name, code }) => ({ id, name, code })),
        items: items.map((item) => ({ id: item.id, name: item.name, code: item.code, unitId: item.unitId, unitName: item.unit?.name || "", unitCode: item.unit?.code || "" })),
        academicYears: academicYears.map(({ id, name, isActive, isArchived }) => ({ id, name, isActive, isArchived })),
        requestedBy: { id: req.auth.id, username: req.auth.username },
      });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/requisitions", async (req, res, next) => {
    const fromDate = queryText(req.query.fromDate);
    const toDate = queryText(req.query.toDate);
    const dateSchema = z.string().date();
    if ((fromDate && !dateSchema.safeParse(fromDate).success) || (toDate && !dateSchema.safeParse(toDate).success)) return fail(res, 400, "Enter valid From and To dates.");
    if (fromDate && toDate && fromDate > toDate) return fail(res, 400, "From Date cannot be after To Date.");
    const status = ["ALL", "DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"].includes(req.query.status) ? req.query.status : "ALL";
    const departmentId = queryText(req.query.departmentId);
    const number = queryText(req.query.requisitionNumber);
    const page = positiveInt(req.query.page, 1, 100000);
    const pageSize = positiveInt(req.query.pageSize, 10, 100);
    const where = {
      schoolId: req.auth.schoolId,
      ...(status === "ALL" ? {} : { status }),
      ...(departmentId && departmentId !== "ALL" ? { departmentId } : {}),
      ...(number ? { requisitionNumber: { contains: number } } : {}),
      ...((fromDate || toDate) ? { requisitionDate: { ...(fromDate ? { gte: parseDay(fromDate) } : {}), ...(toDate ? { lte: parseDay(toDate) } : {}) } } : {}),
    };
    try {
      const [rows, total] = await Promise.all([
        prisma.purchaseRequisition.findMany({ where, include: listInclude, orderBy: [{ requisitionDate: "desc" }, { createdAt: "desc" }], skip: (page - 1) * pageSize, take: pageSize }),
        prisma.purchaseRequisition.count({ where }),
      ]);
      res.json({ items: rows.map((row) => serialize(row, req.auth.id, req.auth.role)), page, pageSize, total });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/requisitions/:id", async (req, res, next) => {
    try {
      const row = await prisma.purchaseRequisition.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: detailInclude });
      if (!row) return fail(res, 404, "Purchase Requisition not found in your school.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/requisitions", async (req, res, next) => {
    const parsed = requisitionInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the requisition details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    const data = parsed.data;
    try {
      const scopeError = await validateScope(prisma, req.auth.schoolId, data);
      if (scopeError) return fail(res, 400, scopeError.error, scopeError.details);
      const prepared = await prepareItemRows(prisma, req.auth.schoolId, data.items);
      if (prepared.error) return fail(res, 400, prepared.error, prepared.details);
      const now = new Date();
      let created;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          created = await prisma.purchaseRequisition.create({
            data: {
              schoolId: req.auth.schoolId, requisitionNumber: data.requisitionNumber || requisitionNumber(),
              requisitionDate: parseDay(data.requisitionDate), departmentId: data.departmentId,
              requestedById: req.auth.id, requiredDate: parseDay(data.requiredDate), purpose: data.purpose,
              academicYearId: data.academicYearId || null, remarks: data.remarks || null,
              status: data.submit ? "SUBMITTED" : "DRAFT", createdById: req.auth.id,
              ...(data.submit ? { submittedById: req.auth.id, submittedAt: now } : {}),
              items: { create: prepared.rows },
            },
            include: detailInclude,
          });
          break;
        } catch (error) {
          if (error.code !== "P2002" || attempt === 2) throw error;
        }
      }
      res.status(201).json(serialize(created, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.patch("/api/inventory/requisitions/:id", async (req, res, next) => {
    const parsed = requisitionInput.safeParse({ ...req.body, submit: false });
    if (!parsed.success) return fail(res, 400, "Please check the requisition details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    const data = parsed.data;
    try {
      const current = await prisma.purchaseRequisition.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { items: { select: { itemId: true } } } });
      if (!current) return fail(res, 404, "Purchase Requisition not found in your school.");
      if (current.status !== "DRAFT") return fail(res, 409, "Only Draft requisitions can be edited.");
      const scopeError = await validateScope(prisma, req.auth.schoolId, data, current);
      if (scopeError) return fail(res, 400, scopeError.error, scopeError.details);
      const existingItemIds = new Set(current.items.map((item) => item.itemId));
      const prepared = await prepareItemRows(prisma, req.auth.schoolId, data.items, existingItemIds);
      if (prepared.error) return fail(res, 400, prepared.error, prepared.details);
      const updated = await prisma.$transaction(async (tx) => {
        const reserved = await tx.purchaseRequisition.updateMany({ where: { id: current.id, schoolId: req.auth.schoolId, status: "DRAFT" }, data: { updatedById: req.auth.id } });
        if (!reserved.count) return null;
        return tx.purchaseRequisition.update({
          where: { id: current.id },
          data: {
            requisitionDate: parseDay(data.requisitionDate), departmentId: data.departmentId,
            requiredDate: parseDay(data.requiredDate), purpose: data.purpose,
            academicYearId: data.academicYearId || null, remarks: data.remarks || null,
            updatedById: req.auth.id, items: { deleteMany: {}, create: prepared.rows },
          },
          include: detailInclude,
        });
      });
      if (!updated) return fail(res, 409, "Only Draft requisitions can be edited.");
      res.json(serialize(updated, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/requisitions/:id/submit", async (req, res, next) => {
    try {
      const current = await prisma.purchaseRequisition.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Requisition not found in your school.");
      if (current.status !== "DRAFT") return fail(res, 409, "Only Draft requisitions can be submitted.");
      const row = await transition(prisma, req, current.id, "DRAFT", { status: "SUBMITTED", submittedById: req.auth.id, submittedAt: new Date(), updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This requisition changed before it could be submitted. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/requisitions/:id/approve", async (req, res, next) => {
    try {
      const current = await prisma.purchaseRequisition.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Requisition not found in your school.");
      if (req.auth.role !== "SCHOOL_ADMIN") return fail(res, 403, "Only an authorised School Admin can approve requisitions.");
      if (current.status !== "SUBMITTED") return fail(res, 409, "Only Submitted requisitions can be approved.");
      const row = await transition(prisma, req, current.id, "SUBMITTED", { status: "APPROVED", approvedById: req.auth.id, approvedAt: new Date(), updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This requisition changed before it could be approved. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/requisitions/:id/reject", async (req, res, next) => {
    const parsed = rejectInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "A rejection reason is required.");
    try {
      const current = await prisma.purchaseRequisition.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Requisition not found in your school.");
      if (req.auth.role !== "SCHOOL_ADMIN") return fail(res, 403, "Only an authorised School Admin can reject requisitions.");
      if (current.createdById === req.auth.id) return fail(res, 403, "You cannot reject your own requisition.");
      if (current.status !== "SUBMITTED") return fail(res, 409, "Only Submitted requisitions can be rejected.");
      const row = await transition(prisma, req, current.id, "SUBMITTED", { status: "REJECTED", rejectedById: req.auth.id, rejectedAt: new Date(), rejectionReason: parsed.data.reason, updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This requisition changed before it could be rejected. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/requisitions/:id/cancel", async (req, res, next) => {
    try {
      const current = await prisma.purchaseRequisition.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Requisition not found in your school.");
      if (!["DRAFT", "SUBMITTED"].includes(current.status)) return fail(res, 409, "Only Draft or Submitted requisitions can be cancelled.");
      const row = await transition(prisma, req, current.id, current.status, { status: "CANCELLED", cancelledById: req.auth.id, cancelledAt: new Date(), updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This requisition changed before it could be cancelled. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });
}
