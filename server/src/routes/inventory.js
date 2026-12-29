import { z } from "zod";

const text = (value) => typeof value === "string" ? value.trim() : value;
const optionalText = (max) => z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim() : value, z.string().max(max).nullable().optional());
const baseSchema = (nameMax, codeMax, descriptionMax = 4000) => z.object({
  name: z.preprocess(text, z.string().min(1, "Name is required.").max(nameMax)),
  code: z.preprocess(text, z.string().min(1, "Code is required.").max(codeMax).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "Use letters, numbers, hyphens or underscores for the code.")),
  description: optionalText(descriptionMax),
  isActive: z.boolean().optional(),
});
const categorySchema = baseSchema(120, 30);
const unitSchema = baseSchema(80, 20);
const departmentSchema = baseSchema(120, 30).omit({ description: true });
const storeSchema = baseSchema(120, 30).omit({ description: true }).extend({
  locationDescription: optionalText(4000),
  responsiblePerson: optionalText(160),
});
const level = z.number().finite().min(0, "Stock levels cannot be negative.").max(999999999.999).nullable().optional();
const itemSchema = z.object({
  name: z.preprocess(text, z.string().min(1, "Item Name is required.").max(160)),
  code: z.preprocess(text, z.string().min(1, "Item Code is required.").max(40).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/, "Use letters, numbers, hyphens or underscores for the code.")),
  categoryId: z.string().trim().min(1, "Category is required."),
  itemType: z.enum(["CONSUMABLE", "FIXED_ASSET"]),
  unitId: z.string().trim().min(1, "Unit of Measurement is required."),
  description: optionalText(4000),
  minimumStockLevel: level,
  reorderLevel: level,
  defaultStoreId: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
});

const fail = (res, status, error, details) => res.status(status).json({ error, ...(details ? { details } : {}) });
const serializeItem = (row) => row ? ({ ...row, minimumStockLevel: row.minimumStockLevel == null ? null : Number(row.minimumStockLevel), reorderLevel: row.reorderLevel == null ? null : Number(row.reorderLevel) }) : row;
const searchValue = (value) => typeof value === "string" ? value.trim() : "";
const pageValue = (value, fallback, max) => Math.max(1, Math.min(max, Number.parseInt(value, 10) || fallback));

function registerSimpleMaster(app, { path, delegate, schema, searchFields, include }) {
  app.get(`/api/inventory/${path}`, async (req, res, next) => {
    const search = searchValue(req.query.search);
    const status = ["ALL", "ACTIVE", "INACTIVE"].includes(req.query.status) ? req.query.status : "ALL";
    const page = pageValue(req.query.page, 1, 100000);
    const pageSize = pageValue(req.query.pageSize, 10, 100);
    const where = { schoolId: req.auth.schoolId, ...(status === "ALL" ? {} : { isActive: status === "ACTIVE" }), ...(search ? { OR: searchFields.map((field) => ({ [field]: { contains: search } })) } : {}) };
    try {
      const [items, total] = await Promise.all([
        delegate.findMany({ where, include, orderBy: { name: "asc" }, skip: (page - 1) * pageSize, take: pageSize }),
        delegate.count({ where }),
      ]);
      res.json({ items, page, pageSize, total });
    } catch (error) { next(error); }
  });

  app.get(`/api/inventory/${path}/:id`, async (req, res, next) => {
    try {
      const row = await delegate.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include });
      if (!row) return fail(res, 404, "Inventory record not found in your school.");
      res.json(row);
    } catch (error) { next(error); }
  });

  app.post(`/api/inventory/${path}`, async (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the highlighted fields.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    const data = parsed.data;
    try {
      const row = await delegate.create({ data: { schoolId: req.auth.schoolId, ...data, isActive: data.isActive ?? true, createdById: req.auth.id } });
      res.status(201).json(row);
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "A record with this code already exists in your school.");
      next(error);
    }
  });

  app.patch(`/api/inventory/${path}/:id`, async (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the highlighted fields.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const current = await delegate.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Inventory record not found in your school.");
      const row = await delegate.update({ where: { id: current.id }, data: { ...parsed.data, updatedById: req.auth.id } });
      res.json(row);
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "A record with this code already exists in your school.");
      next(error);
    }
  });

  app.patch(`/api/inventory/${path}/:id/status`, async (req, res, next) => {
    if (typeof req.body?.isActive !== "boolean") return fail(res, 400, "Choose Active or Inactive status.");
    try {
      const current = await delegate.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Inventory record not found in your school.");
      const row = await delegate.update({ where: { id: current.id }, data: { isActive: req.body.isActive, updatedById: req.auth.id } });
      res.json(row);
    } catch (error) { next(error); }
  });
}

export function registerInventoryRoutes(app, prisma) {
  const audit = { createdBy: { select: { username: true } }, updatedBy: { select: { username: true } } };
  registerSimpleMaster(app, { path: "categories", delegate: prisma.inventoryCategory, schema: categorySchema, searchFields: ["name", "code"], include: audit });
  registerSimpleMaster(app, { path: "units", delegate: prisma.inventoryUnit, schema: unitSchema, searchFields: ["name", "code"], include: audit });
  registerSimpleMaster(app, { path: "stores", delegate: prisma.inventoryStore, schema: storeSchema, searchFields: ["name", "code"], include: audit });
  registerSimpleMaster(app, { path: "departments", delegate: prisma.department, schema: departmentSchema, searchFields: ["name", "code"], include: audit });

  app.get("/api/inventory/items", async (req, res, next) => {
    const search = searchValue(req.query.search);
    const status = ["ALL", "ACTIVE", "INACTIVE"].includes(req.query.status) ? req.query.status : "ALL";
    const page = pageValue(req.query.page, 1, 100000);
    const pageSize = pageValue(req.query.pageSize, 10, 100);
    const itemType = ["CONSUMABLE", "FIXED_ASSET"].includes(req.query.itemType) ? req.query.itemType : "ALL";
    const where = {
      schoolId: req.auth.schoolId,
      ...(status === "ALL" ? {} : { isActive: status === "ACTIVE" }),
      ...(itemType === "ALL" ? {} : { itemType }),
      ...(req.query.categoryId ? { categoryId: String(req.query.categoryId) } : {}),
      ...(search ? { OR: [{ name: { contains: search } }, { code: { contains: search } }] } : {}),
    };
    try {
      const [items, total] = await Promise.all([
        prisma.inventoryItem.findMany({ where, include: { category: true, unit: true, defaultStore: true }, orderBy: { name: "asc" }, skip: (page - 1) * pageSize, take: pageSize }),
        prisma.inventoryItem.count({ where }),
      ]);
      res.json({ items: items.map(serializeItem), page, pageSize, total });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/items/:id", async (req, res, next) => {
    try {
      const row = await prisma.inventoryItem.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { category: true, unit: true, defaultStore: true, ...audit } });
      if (!row) return fail(res, 404, "Inventory record not found in your school.");
      res.json(serializeItem(row));
    } catch (error) { next(error); }
  });

  const validateRelated = async (data, schoolId, current = null) => {
    const [category, unit, store] = await Promise.all([
      prisma.inventoryCategory.findFirst({ where: { id: data.categoryId, schoolId } }),
      prisma.inventoryUnit.findFirst({ where: { id: data.unitId, schoolId } }),
      data.defaultStoreId ? prisma.inventoryStore.findFirst({ where: { id: data.defaultStoreId, schoolId } }) : null,
    ]);
    if (!category || (!category.isActive && category.id !== current?.categoryId)) return { field: "categoryId", message: "Choose an active category from your school." };
    if (!unit || (!unit.isActive && unit.id !== current?.unitId)) return { field: "unitId", message: "Choose an active unit from your school." };
    if (data.defaultStoreId && (!store || (!store.isActive && store.id !== current?.defaultStoreId))) return { field: "defaultStoreId", message: "Choose an active store from your school." };
    return null;
  };

  app.post("/api/inventory/items", async (req, res, next) => {
    const parsed = itemSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the highlighted fields.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const issue = await validateRelated(parsed.data, req.auth.schoolId);
      if (issue) return fail(res, 400, issue.message, [issue]);
      const row = await prisma.inventoryItem.create({ data: { schoolId: req.auth.schoolId, ...parsed.data, isActive: parsed.data.isActive ?? true, defaultStoreId: parsed.data.defaultStoreId || null, createdById: req.auth.id }, include: { category: true, unit: true, defaultStore: true } });
      res.status(201).json(serializeItem(row));
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "An Item with this code already exists in your school.");
      next(error);
    }
  });

  app.patch("/api/inventory/items/:id", async (req, res, next) => {
    const parsed = itemSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the highlighted fields.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const current = await prisma.inventoryItem.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Inventory record not found in your school.");
      const issue = await validateRelated(parsed.data, req.auth.schoolId, current);
      if (issue) return fail(res, 400, issue.message, [issue]);
      const row = await prisma.inventoryItem.update({ where: { id: current.id }, data: { ...parsed.data, defaultStoreId: parsed.data.defaultStoreId || null, updatedById: req.auth.id }, include: { category: true, unit: true, defaultStore: true } });
      res.json(serializeItem(row));
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "An Item with this code already exists in your school.");
      next(error);
    }
  });

  app.patch("/api/inventory/items/:id/status", async (req, res, next) => {
    if (typeof req.body?.isActive !== "boolean") return fail(res, 400, "Choose Active or Inactive status.");
    try {
      const current = await prisma.inventoryItem.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Inventory record not found in your school.");
      const row = await prisma.inventoryItem.update({ where: { id: current.id }, data: { isActive: req.body.isActive, updatedById: req.auth.id }, include: { category: true, unit: true, defaultStore: true } });
      res.json(serializeItem(row));
    } catch (error) { next(error); }
  });
}
