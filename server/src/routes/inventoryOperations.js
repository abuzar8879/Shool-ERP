import { randomBytes } from "node:crypto";
import { z } from "zod";

const fail = (res, status, error, details) => res.status(status).json({ error, ...(details ? { details } : {}) });
const text = (value) => typeof value === "string" ? value.trim() : value;
const number = z.coerce.number().finite().positive().max(999999999.999);
const day = z.string().date();
const page = (value, fallback = 1, max = 100000) => Math.max(1, Math.min(max, Number.parseInt(value, 10) || fallback));
const parseDay = (value) => new Date(`${value}T00:00:00.000Z`);
const parseNextDay = (value) => new Date(parseDay(value).getTime() + 24 * 60 * 60 * 1000);
const dateRangeFilter = (fromDate, toDate) => {
  if (!fromDate && !toDate) return undefined;
  return {
    ...(fromDate ? { gte: parseDay(fromDate) } : {}),
    ...(toDate ? { lt: parseNextDay(toDate) } : {}),
  };
};
const VALID_REPORT_STATUSES = {
  purchase: new Set(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"]),
  grn: new Set(["DRAFT", "POSTED"]),
  asset: new Set(["IN_STORE", "ASSIGNED", "UNDER_REPAIR", "DISPOSED"]),
  vendor: new Set(["ACTIVE", "INACTIVE"]),
};
const numberId = (prefix) => `${prefix}-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`;
const dateText = (value) => value ? new Date(value).toISOString().slice(0, 10) : null;
const requestSchema = z.object({ requestType: z.enum(["OPENING", "ADJUSTMENT"]), inventoryItemId: z.string().trim().min(1), storeId: z.string().trim().min(1), direction: z.enum(["IN", "OUT"]), quantity: number, reason: z.string().trim().min(3).max(2000) }).superRefine((value, ctx) => { if (value.requestType === "OPENING" && value.direction !== "IN") ctx.addIssue({ code: "custom", path: ["direction"], message: "Opening stock must be an increase." }); });
const transferSchema = z.object({ transferNumber: z.string().regex(/^DEMO-[A-Z0-9_-]+$/).optional(), inventoryItemId: z.string().trim().min(1), fromStoreId: z.string().trim().min(1), toStoreId: z.string().trim().min(1), quantity: number, transferDate: day, reason: z.string().trim().min(3).max(2000) }).refine((value) => value.fromStoreId !== value.toStoreId, { path: ["toStoreId"], message: "Choose a different destination store." });
const returnSchema = z.object({ returnNumber: z.string().regex(/^DEMO-[A-Z0-9_-]+$/).optional(), inventoryItemId: z.string().trim().min(1), storeId: z.string().trim().min(1), quantity: number, returnDate: day, reason: z.string().trim().min(3).max(2000) });
const issueSchema = z.object({ issueNumber: z.string().regex(/^DEMO-[A-Z0-9_-]+$/).optional(), inventoryItemId: z.string().trim().min(1), storeId: z.string().trim().min(1), departmentId: z.string().trim().min(1), academicYearId: z.string().trim().min(1), staffName: z.string().trim().max(160).optional().nullable(), quantity: number, issuedAt: day, purpose: z.string().trim().min(3).max(2000) });
const assetSchema = z.object({ assetCode: z.string().trim().max(50).optional().nullable(), inventoryItemId: z.string().trim().min(1), categoryId: z.string().trim().min(1), currentStoreId: z.string().trim().min(1), sourceGoodsReceiptItemId: z.string().trim().optional().nullable(), serialNumber: z.string().trim().max(100).optional().nullable(), condition: z.enum(["NEW", "GOOD", "FAIR", "DAMAGED", "UNDER_REPAIR"]).default("NEW") });

async function currentStock(prisma, schoolId, inventoryItemId, storeId) {
  const rows = await prisma.inventoryStockLedger.findMany({ where: { schoolId, inventoryItemId, storeId }, select: { quantity: true, direction: true } });
  return rows.reduce((total, row) => total + (row.direction === "OUT" ? -1 : 1) * Number(row.quantity), 0);
}

async function ensureRefs(prisma, schoolId, { inventoryItemId, storeId, departmentId, academicYearId, categoryId }) {
  const [item, store, department, academicYear, category] = await Promise.all([
    inventoryItemId ? prisma.inventoryItem.findFirst({ where: { id: inventoryItemId, schoolId, isActive: true } }) : null,
    storeId ? prisma.inventoryStore.findFirst({ where: { id: storeId, schoolId, isActive: true } }) : null,
    departmentId ? prisma.department.findFirst({ where: { id: departmentId, schoolId, isActive: true } }) : null,
    academicYearId ? prisma.academicYear.findFirst({ where: { id: academicYearId, schoolId, isArchived: false } }) : null,
    categoryId ? prisma.inventoryCategory.findFirst({ where: { id: categoryId, schoolId, isActive: true } }) : null,
  ]);
  return { item, store, department, academicYear, category };
}

function serializeLedger(row, itemMap, storeMap) {
  return { ...row, quantity: Number(row.quantity), unitCost: row.unitCost == null ? null : Number(row.unitCost), item: itemMap.get(row.inventoryItemId) || null, store: storeMap.get(row.storeId) || null };
}

export function registerInventoryOperationRoutes(app, prisma) {
  app.get("/api/inventory/operations/options", async (req, res, next) => {
    try {
      const schoolId = req.auth.schoolId;
      const [items, stores, categories, departments, academicYears, vendors] = await Promise.all([
        prisma.inventoryItem.findMany({ where: { schoolId, isActive: true }, include: { category: true, unit: true }, orderBy: { name: "asc" } }),
        prisma.inventoryStore.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.inventoryCategory.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.department.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.academicYear.findMany({ where: { schoolId, isArchived: false }, orderBy: { startsOn: "desc" } }),
        prisma.vendor.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" } }),
      ]);
      res.json({ items, stores, categories, departments, academicYears, vendors });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/stock", async (req, res, next) => {
    const schoolId = req.auth.schoolId;
    const storeId = text(req.query.storeId); const categoryId = text(req.query.categoryId); const itemId = text(req.query.itemId);
    try {
      const [items, stores, ledger] = await Promise.all([
        prisma.inventoryItem.findMany({ where: { schoolId, ...(categoryId ? { categoryId } : {}), ...(itemId ? { id: itemId } : {}) }, include: { category: true, unit: true }, orderBy: { name: "asc" } }),
        prisma.inventoryStore.findMany({ where: { schoolId, ...(storeId ? { id: storeId } : {}) }, orderBy: { name: "asc" } }),
        prisma.inventoryStockLedger.findMany({ where: { schoolId, ...(storeId ? { storeId } : {}), ...(itemId ? { inventoryItemId: itemId } : {}), ...(categoryId ? { inventoryItem: { categoryId } } : {}) }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }),
      ]);
      const balances = new Map(); const costs = new Map();
      for (const entry of ledger) {
        const key = `${entry.inventoryItemId}:${entry.storeId}`;
        balances.set(key, (balances.get(key) || 0) + (entry.direction === "OUT" ? -1 : 1) * Number(entry.quantity));
        if (!costs.has(key) && entry.unitCost != null) costs.set(key, Number(entry.unitCost));
      }
      const rows = items.filter((item) => item.itemType === "CONSUMABLE").flatMap((item) => stores.map((store) => {
        const key = `${item.id}:${store.id}`; const quantity = balances.get(key) || 0;
        return { inventoryItemId: item.id, itemName: item.name, itemCode: item.code, itemType: item.itemType, unit: item.unit, category: item.category, storeId: store.id, storeName: store.name, quantity, unitCost: costs.get(key) ?? null, stockValue: costs.has(key) ? Math.max(0, quantity) * costs.get(key) : null, minimumStockLevel: item.minimumStockLevel == null ? null : Number(item.minimumStockLevel), reorderLevel: item.reorderLevel == null ? null : Number(item.reorderLevel) };
      }));
      const ledgerPage = page(req.query.ledgerPage); const pageSize = page(req.query.pageSize, 20, 100);
      const itemMap = new Map(items.map((item) => [item.id, { name: item.name, code: item.code }])); const storeMap = new Map(stores.map((store) => [store.id, { name: store.name, code: store.code }]));
      res.json({ rows, ledger: ledger.slice((ledgerPage - 1) * pageSize, ledgerPage * pageSize).map((entry) => serializeLedger(entry, itemMap, storeMap)), ledgerTotal: ledger.length, ledgerPage, pageSize });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/stock/approvals", async (req, res, next) => {
    try {
      const rows = await prisma.inventoryStockApproval.findMany({ where: { schoolId: req.auth.schoolId }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] });
      res.json({ items: rows });
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/stock/approvals", async (req, res, next) => {
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Check the stock request details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const schoolId = req.auth.schoolId; const data = parsed.data;
      const refs = await ensureRefs(prisma, schoolId, data);
      if (!refs.item || refs.item.itemType !== "CONSUMABLE") return fail(res, 400, "Choose an active consumable item from your school.");
      if (!refs.store) return fail(res, 400, "Choose an active store from your school.");
      if (data.requestType === "OPENING") {
        const openingKey = `OPEN:${schoolId}:${data.inventoryItemId}:${data.storeId}`;
        if (await prisma.inventoryStockLedger.findFirst({ where: { schoolId, openingKey } })) return fail(res, 409, "Opening stock has already been recorded for this item and store.");
        const pending = await prisma.inventoryStockApproval.findFirst({ where: { schoolId, inventoryItemId: data.inventoryItemId, storeId: data.storeId, requestType: "OPENING", status: "PENDING" } });
        if (pending) return fail(res, 409, "An opening stock request is already waiting for approval.");
      }
      const row = await prisma.inventoryStockApproval.create({ data: { schoolId, ...data, status: "PENDING", createdById: req.auth.id } });
      res.status(201).json(row);
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/stock/approvals/:id/:action", async (req, res, next) => {
    const action = req.params.action;
    if (!["approve", "reject"].includes(action)) return fail(res, 404, "Stock approval action not found.");
    if (req.auth.role !== "SCHOOL_ADMIN") return fail(res, 403, "Only a School Admin can approve or reject stock requests.");
    const reviewNote = text(req.body?.reason || "");
    if (action === "reject" && reviewNote.length < 3) return fail(res, 400, "A reason is required to reject a stock request.");
    try {
      const result = await prisma.$transaction(async (tx) => {
        const current = await tx.inventoryStockApproval.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
        if (!current) return { missing: true };
        if (current.status !== "PENDING") return { conflict: true };
        if (action === "approve") {
          const item = await tx.inventoryItem.findFirst({ where: { id: current.inventoryItemId, schoolId: req.auth.schoolId, isActive: true, itemType: "CONSUMABLE" } });
          const store = await tx.inventoryStore.findFirst({ where: { id: current.storeId, schoolId: req.auth.schoolId, isActive: true } });
          if (!item || !store) return { invalid: true };
          const stock = await currentStock(tx, req.auth.schoolId, current.inventoryItemId, current.storeId);
          if (current.direction === "OUT" && current.quantity.toNumber() > stock + 0.000001) return { insufficient: true, stock };
          const openingKey = current.requestType === "OPENING" ? `OPEN:${req.auth.schoolId}:${current.inventoryItemId}:${current.storeId}` : null;
          if (openingKey && await tx.inventoryStockLedger.findFirst({ where: { schoolId: req.auth.schoolId, openingKey } })) return { duplicateOpening: true };
          await tx.inventoryStockLedger.create({ data: { schoolId: req.auth.schoolId, inventoryItemId: current.inventoryItemId, storeId: current.storeId, quantity: current.quantity, direction: current.direction, movementType: current.requestType === "OPENING" ? "OPENING" : current.direction === "IN" ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT", openingKey, referenceId: current.id, note: current.reason, createdById: req.auth.id } });
        }
        const changed = await tx.inventoryStockApproval.updateMany({ where: { id: current.id, schoolId: req.auth.schoolId, status: "PENDING" }, data: { status: action === "approve" ? "APPROVED" : "REJECTED", reviewedById: req.auth.id, reviewedAt: new Date(), reviewNote: action === "reject" ? reviewNote : null } });
        if (!changed.count) return { conflict: true };
        return { row: await tx.inventoryStockApproval.findFirst({ where: { id: current.id, schoolId: req.auth.schoolId } }) };
      }, { isolationLevel: "Serializable" });
      if (result.missing) return fail(res, 404, "Stock request not found in your school.");
      if (result.conflict) return fail(res, 409, "This stock request has already been reviewed.");
      if (result.invalid) return fail(res, 409, "The item or store is no longer active in your school.");
      if (result.insufficient) return fail(res, 409, `This adjustment would make stock negative. Current stock is ${result.stock}.`);
      if (result.duplicateOpening) return fail(res, 409, "Opening stock has already been recorded for this item and store.");
      res.json(result.row);
    } catch (error) { if (error.code === "P2002") return fail(res, 409, "Opening stock has already been recorded for this item and store."); next(error); }
  });

  app.post("/api/inventory/stock/transfers", async (req, res, next) => {
    const parsed = transferSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Check the stock transfer details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const data = parsed.data; const schoolId = req.auth.schoolId;
      const result = await prisma.$transaction(async (tx) => {
        const refs = await ensureRefs(tx, schoolId, { inventoryItemId: data.inventoryItemId, storeId: data.fromStoreId });
        const destination = await tx.inventoryStore.findFirst({ where: { id: data.toStoreId, schoolId, isActive: true } });
        if (!refs.item || refs.item.itemType !== "CONSUMABLE" || !refs.store || !destination) return { invalid: true };
        const stock = await currentStock(tx, schoolId, data.inventoryItemId, data.fromStoreId);
        if (stock + 0.000001 < data.quantity) return { insufficient: true, stock };
        const transfer = await tx.inventoryStockTransfer.create({ data: { schoolId, transferNumber: data.transferNumber || numberId("TR"), inventoryItemId: data.inventoryItemId, fromStoreId: data.fromStoreId, toStoreId: data.toStoreId, quantity: data.quantity, transferDate: parseDay(data.transferDate), reason: data.reason, createdById: req.auth.id } });
        const common = { schoolId, inventoryItemId: data.inventoryItemId, quantity: data.quantity, referenceId: transfer.id, note: data.reason, createdById: req.auth.id };
        await tx.inventoryStockLedger.create({ data: { ...common, storeId: data.fromStoreId, direction: "OUT", movementType: "TRANSFER_OUT" } });
        await tx.inventoryStockLedger.create({ data: { ...common, storeId: data.toStoreId, direction: "IN", movementType: "TRANSFER_IN" } });
        return { row: transfer };
      }, { isolationLevel: "Serializable" });
      if (result.invalid) return fail(res, 400, "Choose an active consumable item and two active stores from your school.");
      if (result.insufficient) return fail(res, 409, `Transfer exceeds available stock. Current stock is ${result.stock}.`);
      res.status(201).json(result.row);
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/stock/returns", async (req, res, next) => {
    const parsed = returnSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Check the stock return details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const data = parsed.data; const refs = await ensureRefs(prisma, req.auth.schoolId, data);
      if (!refs.item || refs.item.itemType !== "CONSUMABLE" || !refs.store) return fail(res, 400, "Choose an active consumable item and store from your school.");
      const row = await prisma.$transaction(async (tx) => {
        const returned = await tx.inventoryStockReturn.create({ data: { schoolId: req.auth.schoolId, returnNumber: data.returnNumber || numberId("RT"), inventoryItemId: data.inventoryItemId, storeId: data.storeId, quantity: data.quantity, returnDate: parseDay(data.returnDate), reason: data.reason, createdById: req.auth.id } });
        await tx.inventoryStockLedger.create({ data: { schoolId: req.auth.schoolId, inventoryItemId: data.inventoryItemId, storeId: data.storeId, quantity: data.quantity, direction: "IN", movementType: "STOCK_RETURN", referenceId: returned.id, note: data.reason, createdById: req.auth.id } });
        return returned;
      });
      res.status(201).json(row);
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/consumables/issues", async (req, res, next) => {
    const fromDate = text(req.query.fromDate); const toDate = text(req.query.toDate);
    if ((fromDate && !day.safeParse(fromDate).success) || (toDate && !day.safeParse(toDate).success) || (fromDate && toDate && fromDate > toDate)) return fail(res, 400, "Enter a valid date range.");
    try {
      const where = { schoolId: req.auth.schoolId, ...(text(req.query.departmentId) ? { departmentId: text(req.query.departmentId) } : {}), ...(text(req.query.itemId) ? { inventoryItemId: text(req.query.itemId) } : {}), ...((fromDate || toDate) ? { issuedAt: { ...(fromDate ? { gte: parseDay(fromDate) } : {}), ...(toDate ? { lte: parseDay(toDate) } : {}) } } : {}) };
      const items = await prisma.inventoryConsumableIssue.findMany({ where, orderBy: [{ issuedAt: "desc" }, { createdAt: "desc" }] });
      const returns = await prisma.inventoryConsumableReturn.findMany({ where: { schoolId: req.auth.schoolId, issueId: { in: items.map((row) => row.id) } } });
      const itemIds = [...new Set(items.map((row) => row.inventoryItemId))]; const deptIds = [...new Set(items.map((row) => row.departmentId))];
      const [inventoryItems, departments] = await Promise.all([prisma.inventoryItem.findMany({ where: { schoolId: req.auth.schoolId, id: { in: itemIds } }, select: { id: true, name: true, code: true } }), prisma.department.findMany({ where: { schoolId: req.auth.schoolId, id: { in: deptIds } }, select: { id: true, name: true } })]);
      const returnedBy = new Map(); for (const row of returns) returnedBy.set(row.issueId, (returnedBy.get(row.issueId) || 0) + Number(row.quantity));
      res.json({ items: items.map((row) => ({ ...row, quantity: Number(row.quantity), returnedQuantity: returnedBy.get(row.id) || 0, usageQuantity: Math.max(0, Number(row.quantity) - (returnedBy.get(row.id) || 0)), item: inventoryItems.find((item) => item.id === row.inventoryItemId) || null, department: departments.find((department) => department.id === row.departmentId) || null })) });
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/consumables/issues", async (req, res, next) => {
    const parsed = issueSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Check the issue details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const data = parsed.data; const refs = await ensureRefs(prisma, req.auth.schoolId, data);
      if (!refs.item || refs.item.itemType !== "CONSUMABLE" || !refs.store || !refs.department || !refs.academicYear) return fail(res, 400, "Choose an active consumable item, store, department and academic year from your school.");
      const result = await prisma.$transaction(async (tx) => {
        const stock = await currentStock(tx, req.auth.schoolId, data.inventoryItemId, data.storeId);
        if (stock + 0.000001 < data.quantity) return { insufficient: true, stock };
        const issue = await tx.inventoryConsumableIssue.create({ data: { schoolId: req.auth.schoolId, issueNumber: data.issueNumber || numberId("ISS"), inventoryItemId: data.inventoryItemId, storeId: data.storeId, departmentId: data.departmentId, academicYearId: data.academicYearId, staffName: data.staffName || null, quantity: data.quantity, issuedAt: parseDay(data.issuedAt), purpose: data.purpose, createdById: req.auth.id } });
        await tx.inventoryStockLedger.create({ data: { schoolId: req.auth.schoolId, inventoryItemId: data.inventoryItemId, storeId: data.storeId, quantity: data.quantity, direction: "OUT", movementType: "CONSUMABLE_ISSUE", referenceId: issue.id, note: data.purpose, createdById: req.auth.id } });
        return { row: issue };
      }, { isolationLevel: "Serializable" });
      if (result.insufficient) return fail(res, 409, `Issue exceeds available stock. Current stock is ${result.stock}.`);
      res.status(201).json(result.row);
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/consumables/issues/:id/return", async (req, res, next) => {
    const parsed = z.object({ quantity: number, returnedAt: day, note: z.string().trim().max(2000).optional().nullable() }).safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Enter a valid return quantity and date.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const result = await prisma.$transaction(async (tx) => {
        const issue = await tx.inventoryConsumableIssue.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
        if (!issue) return { missing: true };
        const previous = await tx.inventoryConsumableReturn.findMany({ where: { schoolId: req.auth.schoolId, issueId: issue.id } });
        const returned = previous.reduce((sum, row) => sum + Number(row.quantity), 0);
        const remaining = Number(issue.quantity) - returned;
        if (parsed.data.quantity > remaining + 0.000001) return { excess: true, remaining };
        const row = await tx.inventoryConsumableReturn.create({ data: { schoolId: req.auth.schoolId, issueId: issue.id, quantity: parsed.data.quantity, returnedAt: parseDay(parsed.data.returnedAt), note: parsed.data.note || null, createdById: req.auth.id } });
        await tx.inventoryStockLedger.create({ data: { schoolId: req.auth.schoolId, inventoryItemId: issue.inventoryItemId, storeId: issue.storeId, quantity: parsed.data.quantity, direction: "IN", movementType: "CONSUMABLE_RETURN", referenceId: row.id, note: parsed.data.note || `Return for ${issue.issueNumber}`, createdById: req.auth.id } });
        return { row };
      }, { isolationLevel: "Serializable" });
      if (result.missing) return fail(res, 404, "Consumable issue not found in your school.");
      if (result.excess) return fail(res, 409, `Return exceeds the unreturned quantity (${result.remaining}).`);
      res.status(201).json(result.row);
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/assets/options", async (req, res, next) => {
    try {
      const schoolId = req.auth.schoolId;
      const [items, stores, categories, departments, receiptLines] = await Promise.all([
        prisma.inventoryItem.findMany({ where: { schoolId, itemType: "FIXED_ASSET", isActive: true }, include: { category: true, unit: true }, orderBy: { name: "asc" } }),
        prisma.inventoryStore.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.inventoryCategory.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.department.findMany({ where: { schoolId, isActive: true }, orderBy: { name: "asc" } }),
        prisma.goodsReceiptItem.findMany({
          where: { schoolId, itemTypeSnapshot: "FIXED_ASSET", goodsReceipt: { status: "POSTED" } },
          include: {
            goodsReceipt: { select: { grnNumber: true, storeId: true } },
            purchaseOrderItem: { include: { requisitionItem: { include: { item: { select: { id: true, name: true, code: true, categoryId: true } } } } } },
          },
        }),
      ]);
      const registered = await prisma.inventoryAsset.findMany({ where: { schoolId, sourceGoodsReceiptItemId: { in: receiptLines.map((line) => line.id) } }, select: { sourceGoodsReceiptItemId: true } });
      const count = new Map(); for (const row of registered) count.set(row.sourceGoodsReceiptItemId, (count.get(row.sourceGoodsReceiptItemId) || 0) + 1);
      const pendingAssets = receiptLines.map((line) => ({ id: line.id, grnNumber: line.goodsReceipt.grnNumber, storeId: line.goodsReceipt.storeId, inventoryItemId: line.purchaseOrderItem.requisitionItem.item.id, itemName: line.purchaseOrderItem.itemNameSnapshot, itemCode: line.purchaseOrderItem.itemCodeSnapshot, categoryId: line.purchaseOrderItem.requisitionItem.item.categoryId, acceptedQuantity: Number(line.acceptedQuantity), registered: count.get(line.id) || 0, pending: Math.max(0, Math.floor(Number(line.acceptedQuantity)) - (count.get(line.id) || 0)) })).filter((line) => line.pending > 0);
      res.json({ items, stores, categories, departments, pendingAssets });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/assets", async (req, res, next) => {
    try {
      const where = { schoolId: req.auth.schoolId, ...(text(req.query.categoryId) ? { categoryId: text(req.query.categoryId) } : {}), ...(text(req.query.storeId) ? { currentStoreId: text(req.query.storeId) } : {}), ...(text(req.query.status) && text(req.query.status) !== "ALL" ? { status: text(req.query.status) } : {}) };
      const rows = await prisma.inventoryAsset.findMany({ where, orderBy: [{ assetCode: "asc" }, { createdAt: "desc" }] });
      const ids = [...new Set(rows.map((row) => row.inventoryItemId))]; const itemRows = await prisma.inventoryItem.findMany({ where: { schoolId: req.auth.schoolId, id: { in: ids } }, select: { id: true, name: true, code: true } });
      res.json({ items: rows.map((row) => ({ ...row, item: itemRows.find((item) => item.id === row.inventoryItemId) || null })) });
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/assets", async (req, res, next) => {
    const parsed = assetSchema.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Check the asset details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const data = parsed.data; const refs = await ensureRefs(prisma, req.auth.schoolId, { inventoryItemId: data.inventoryItemId, storeId: data.currentStoreId, categoryId: data.categoryId });
      if (!refs.item || refs.item.itemType !== "FIXED_ASSET" || !refs.store || !refs.category || refs.item.categoryId !== data.categoryId) return fail(res, 400, "Choose an active fixed asset item, its category and an active store from your school.");
      if (data.sourceGoodsReceiptItemId) {
        const line = await prisma.goodsReceiptItem.findFirst({ where: { id: data.sourceGoodsReceiptItemId, schoolId: req.auth.schoolId, itemTypeSnapshot: "FIXED_ASSET", goodsReceipt: { status: "POSTED" }, purchaseOrderItem: { requisitionItem: { itemId: data.inventoryItemId } } } });
        if (!line) return fail(res, 400, "Choose a posted GRN line for this fixed asset item.");
        const count = await prisma.inventoryAsset.count({ where: { schoolId: req.auth.schoolId, sourceGoodsReceiptItemId: line.id } });
        if (count >= Math.floor(Number(line.acceptedQuantity))) return fail(res, 409, "All accepted units from this GRN line are already registered.");
      }
      const assetCode = data.assetCode || numberId("AST");
      const row = await prisma.$transaction(async (tx) => {
        const asset = await tx.inventoryAsset.create({ data: { schoolId: req.auth.schoolId, assetCode, inventoryItemId: data.inventoryItemId, categoryId: data.categoryId, currentStoreId: data.currentStoreId, sourceGoodsReceiptItemId: data.sourceGoodsReceiptItemId || null, serialNumber: data.serialNumber || null, condition: data.condition, status: "IN_STORE", createdById: req.auth.id } });
        await tx.inventoryAssetHistory.create({ data: { schoolId: req.auth.schoolId, assetId: asset.id, action: "REGISTERED", storeId: asset.currentStoreId, condition: asset.condition, status: asset.status, createdById: req.auth.id } });
        return asset;
      });
      res.status(201).json(row);
    } catch (error) { if (error.code === "P2002") return fail(res, 409, "This asset code is already in use in your school."); next(error); }
  });

  app.patch("/api/inventory/assets/:id", async (req, res, next) => {
    const parsed = z.object({ currentStoreId: z.string().trim().min(1).optional(), assignedTo: z.string().trim().max(160).optional().nullable(), departmentId: z.string().trim().optional().nullable(), condition: z.enum(["NEW", "GOOD", "FAIR", "DAMAGED", "UNDER_REPAIR"]).optional(), status: z.enum(["IN_STORE", "ASSIGNED", "UNDER_REPAIR", "DISPOSED"]).optional(), note: z.string().trim().max(2000).optional().nullable() }).refine((value) => Object.keys(value).length > 0, "Choose an asset update.").safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Check the asset update.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const current = await prisma.inventoryAsset.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Asset not found in your school.");
      const data = parsed.data; if (data.currentStoreId && !await prisma.inventoryStore.findFirst({ where: { id: data.currentStoreId, schoolId: req.auth.schoolId, isActive: true } })) return fail(res, 400, "Choose an active store from your school.");
      if (data.departmentId && !await prisma.department.findFirst({ where: { id: data.departmentId, schoolId: req.auth.schoolId, isActive: true } })) return fail(res, 400, "Choose an active department from your school.");
      const { note, ...changes } = data;
      const result = await prisma.$transaction(async (tx) => {
        const updated = await tx.inventoryAsset.update({ where: { id: current.id }, data: { ...changes, updatedById: req.auth.id } });
        await tx.inventoryAssetHistory.create({ data: { schoolId: req.auth.schoolId, assetId: current.id, action: data.currentStoreId ? "LOCATION_UPDATED" : data.assignedTo !== undefined ? "ASSIGNMENT_UPDATED" : "DETAIL_UPDATED", storeId: updated.currentStoreId, assignedTo: updated.assignedTo, departmentId: updated.departmentId, condition: updated.condition, status: updated.status, note: note || null, createdById: req.auth.id } });
        return updated;
      });
      res.json(result);
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/assets/:id/history", async (req, res, next) => {
    try {
      const asset = await prisma.inventoryAsset.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!asset) return fail(res, 404, "Asset not found in your school.");
      res.json({ items: await prisma.inventoryAssetHistory.findMany({ where: { assetId: asset.id, schoolId: req.auth.schoolId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] }) });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/stock-alerts", async (req, res, next) => {
    try {
      const stockResponse = await (async () => {
        const [items, stores, entries] = await Promise.all([
          prisma.inventoryItem.findMany({ where: { schoolId: req.auth.schoolId, isActive: true, itemType: "CONSUMABLE", ...(text(req.query.categoryId) ? { categoryId: text(req.query.categoryId) } : {}) }, include: { category: true, unit: true }, orderBy: { name: "asc" } }),
          prisma.inventoryStore.findMany({ where: { schoolId: req.auth.schoolId, isActive: true, ...(text(req.query.storeId) ? { id: text(req.query.storeId) } : {}) } }),
          prisma.inventoryStockLedger.findMany({ where: { schoolId: req.auth.schoolId, ...(text(req.query.storeId) ? { storeId: text(req.query.storeId) } : {}) } }),
        ]);
        const balances = new Map(); for (const entry of entries) { const key = `${entry.inventoryItemId}:${entry.storeId}`; balances.set(key, (balances.get(key) || 0) + (entry.direction === "OUT" ? -1 : 1) * Number(entry.quantity)); }
        return items.flatMap((item) => stores.map((store) => { const current = balances.get(`${item.id}:${store.id}`) || 0; const minimum = item.minimumStockLevel == null ? null : Number(item.minimumStockLevel); const reorder = item.reorderLevel == null ? null : Number(item.reorderLevel); const low = minimum != null && current <= minimum; const reorderNeeded = reorder != null && current <= reorder; return { itemId: item.id, itemName: item.name, itemCode: item.code, categoryId: item.categoryId, category: item.category?.name || "", unit: item.unit?.code || "", storeId: store.id, storeName: store.name, currentStock: current, minimumStockLevel: minimum, reorderLevel: reorder, alert: low ? "LOW_STOCK" : reorderNeeded ? "REORDER" : null }; })).filter((row) => row.alert);
      })();
      const categoryId = text(req.query.categoryId); const rows = stockResponse.filter((row) => !categoryId || row.categoryId === categoryId);
      res.json({ items: rows });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/dashboard", async (req, res, next) => {
    try {
      const schoolId = req.auth.schoolId;
      const fy = text(req.query.financialYear);
      const fyMatch = fy.match(/^(\d{4})-(\d{4})$/);
      if (fy && fy !== "ALL" && (!fyMatch || Number(fyMatch[2]) !== Number(fyMatch[1]) + 1)) return fail(res, 400, "Select a valid financial year.");
      const financialYear = fyMatch ? Number(fyMatch[1]) : null;
      const chartStart = financialYear ? new Date(Date.UTC(financialYear, 3, 1)) : null;
      const chartEnd = financialYear ? new Date(Date.UTC(financialYear + 1, 3, 1)) : null;
      const dateWhere = chartStart ? { gte: chartStart, lt: chartEnd } : undefined;
      const [items, assets, pendingRequisitions, pendingPurchaseOrders, ledger, grns, orders, issues, assetStatuses, itemRows, stores] = await Promise.all([
        prisma.inventoryItem.count({ where: { schoolId, isActive: true } }),
        prisma.inventoryAsset.count({ where: { schoolId } }),
        prisma.purchaseRequisition.count({ where: { schoolId, status: "SUBMITTED" } }),
        prisma.purchaseOrder.count({ where: { schoolId, status: "SUBMITTED" } }),
        prisma.inventoryStockLedger.findMany({ where: { schoolId }, include: { inventoryItem: { select: { categoryId: true, name: true } } }, orderBy: { createdAt: "desc" } }),
        prisma.goodsReceipt.findMany({ where: { schoolId, status: "POSTED" }, include: { vendor: { select: { name: true } }, store: { select: { name: true } } }, orderBy: [{ receivedDate: "desc" }, { createdAt: "desc" }], take: 8 }),
        prisma.purchaseOrder.findMany({ where: { schoolId, ...(dateWhere ? { orderDate: dateWhere } : {}) }, select: { id: true, orderDate: true, grandTotal: true, status: true, vendorId: true, vendor: { select: { id: true, name: true } } } }),
        prisma.inventoryConsumableIssue.findMany({ where: { schoolId, ...(dateWhere ? { issuedAt: dateWhere } : {}) }, select: { issuedAt: true, quantity: true, departmentId: true, inventoryItemId: true } }),
        prisma.inventoryAsset.groupBy({ by: ["status"], where: { schoolId }, _count: { _all: true } }),
        prisma.inventoryItem.findMany({ where: { schoolId, isActive: true }, select: { id: true, name: true, reorderLevel: true, minimumStockLevel: true, categoryId: true } }),
        prisma.inventoryStore.findMany({ where: { schoolId, isActive: true }, select: { id: true, name: true } }),
      ]);
      const current = new Map(); const costs = new Map(); const categories = new Map();
      for (const entry of ledger) { const key = `${entry.inventoryItemId}:${entry.storeId}`; current.set(key, (current.get(key) || 0) + (entry.direction === "OUT" ? -1 : 1) * Number(entry.quantity)); if (!costs.has(key) && entry.unitCost != null) costs.set(key, Number(entry.unitCost)); const categoryKey = entry.inventoryItem?.categoryId || "unknown"; categories.set(categoryKey, (categories.get(categoryKey) || 0) + (entry.direction === "OUT" ? -1 : 1) * Number(entry.quantity)); }
      const stockValue = [...current.entries()].reduce((sum, [key, quantity]) => sum + Math.max(0, quantity) * (costs.get(key) || 0), 0);
      const lowStock = await buildAlerts(prisma, schoolId);
      const monthKey = (date) => new Date(date).toISOString().slice(0, 7);
      const monthlyPurchases = new Map(); for (const po of orders) { const key = monthKey(po.orderDate); monthlyPurchases.set(key, (monthlyPurchases.get(key) || 0) + Number(po.grandTotal)); }
      const monthKeys = chartStart ? Array.from({ length: 12 }, (_, index) => monthKey(new Date(Date.UTC(financialYear, 3 + index, 1)))) : [...monthlyPurchases.keys()].sort().slice(-12);
      const monthlyPurchaseRows = monthKeys.map((key) => ({ month: key, amount: monthlyPurchases.get(key) || 0 }));
      const movementByMonth = new Map();
      for (const entry of ledger) {
        const happenedAt = entry.createdAt;
        if (dateWhere && (new Date(happenedAt) < chartStart || new Date(happenedAt) >= chartEnd)) continue;
        const key = monthKey(happenedAt); const currentMonth = movementByMonth.get(key) || { received: 0, issued: 0 };
        currentMonth[entry.direction === "OUT" ? "issued" : "received"] += Number(entry.quantity); movementByMonth.set(key, currentMonth);
      }
      const monthlyStockMovement = monthKeys.map((key) => ({ month: key, received: movementByMonth.get(key)?.received || 0, issued: movementByMonth.get(key)?.issued || 0 }));
      const stockByStore = stores.map((store) => ({ store: store.name, quantity: [...current.entries()].reduce((sum, [key, quantity]) => key.endsWith(`:${store.id}`) ? sum + quantity : sum, 0) })).filter((row) => row.quantity !== 0).sort((a, b) => b.quantity - a.quantity);
      const consumedItems = new Map(); const usage = new Map(); for (const row of issues) { consumedItems.set(row.inventoryItemId, (consumedItems.get(row.inventoryItemId) || 0) + Number(row.quantity)); usage.set(row.departmentId, (usage.get(row.departmentId) || 0) + Number(row.quantity)); }
      const itemNames = new Map(itemRows.map((item) => [item.id, item.name]));
      const topConsumedItems = [...consumedItems].map(([id, quantity]) => ({ item: itemNames.get(id) || "Item", quantity })).sort((a, b) => b.quantity - a.quantity).slice(0, 10);
      const purchaseByVendor = new Map(); for (const po of orders) { const key = po.vendorId; const value = purchaseByVendor.get(key) || { vendor: po.vendor?.name || "Vendor", amount: 0 }; value.amount += Number(po.grandTotal); purchaseByVendor.set(key, value); }
      const lowStockChart = lowStock.slice().sort((a, b) => a.currentStock - b.currentStock).slice(0, 10).map((row) => ({ item: row.itemName, current: row.currentStock, reorder: row.reorderLevel ?? row.minimumStockLevel ?? 0 }));
      const categoryIds = [...categories.keys()].filter((id) => id !== "unknown"); const categoryRows = await prisma.inventoryCategory.findMany({ where: { schoolId, id: { in: categoryIds } }, select: { id: true, name: true } });
      const departmentIds = [...new Set(issues.map((row) => row.departmentId))]; const departmentRows = await prisma.department.findMany({ where: { schoolId, id: { in: departmentIds } }, select: { id: true, name: true } });
      const poStatuses = new Map(); for (const po of orders) poStatuses.set(po.status, (poStatuses.get(po.status) || 0) + 1);
      res.json({ summary: { totalItems: items, stockValue, assets, pendingRequisitions, pendingPurchaseOrders, lowStock: lowStock.length }, financialYear: fy || "ALL", monthlyPurchases: monthlyPurchaseRows, monthlyStockMovement, stockByCategory: [...categories].map(([id, quantity]) => ({ category: categoryRows.find((row) => row.id === id)?.name || "Other", quantity })), stockByStore, topConsumedItems, departmentUsage: [...usage].map(([id, quantity]) => ({ department: departmentRows.find((row) => row.id === id)?.name || "Other", quantity })), assetStatus: assetStatuses.map((row) => ({ status: row.status, count: row._count._all })), purchaseOrderStatus: [...poStatuses].map(([status, count]) => ({ status, count })), purchaseByVendor: [...purchaseByVendor.values()].sort((a, b) => b.amount - a.amount).slice(0, 10), lowStockChart, lowStockItems: lowStock.slice(0, 8), recentGRNs: grns.map((row) => ({ id: row.id, grnNumber: row.grnNumber, receivedDate: dateText(row.receivedDate), vendor: row.vendor?.name, store: row.store?.name })) });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/reports/:kind", async (req, res, next) => {
    const kinds = ["stock", "purchase", "grn", "consumption", "asset", "vendor"];
    const kind = req.params.kind;
    if (!kinds.includes(kind)) return fail(res, 404, "Inventory report not found.");
    const fromDate = text(req.query.fromDate) || "";
    const toDate = text(req.query.toDate) || "";
    const rawStatus = text(req.query.status) || "";
    const status = rawStatus && rawStatus !== "ALL" ? rawStatus : "";
    if ((fromDate && !day.safeParse(fromDate).success) || (toDate && !day.safeParse(toDate).success) || (fromDate && toDate && fromDate > toDate)) {
      return fail(res, 400, "Enter a valid date range.");
    }
    if (status && VALID_REPORT_STATUSES[kind] && !VALID_REPORT_STATUSES[kind].has(status)) {
      return fail(res, 400, `Invalid status "${status}" for ${kind} report.`);
    }
    try {
      const schoolId = req.auth.schoolId;
      const storeId = text(req.query.storeId) || "";
      const categoryId = text(req.query.categoryId) || "";
      const departmentId = text(req.query.departmentId) || "";
      const vendorId = text(req.query.vendorId) || "";
      const itemId = text(req.query.itemId) || "";
      const search = text(req.query.search) || "";
      const range = dateRangeFilter(fromDate, toDate);
      let rows = [];
      let total = 0;

      const categoryItemIds = categoryId
        ? (await prisma.inventoryItem.findMany({ where: { schoolId, categoryId }, select: { id: true } })).map((row) => row.id)
        : null;

      if (kind === "stock") {
        rows = (await prisma.inventoryStockLedger.findMany({
          where: {
            schoolId,
            ...(categoryId ? { inventoryItem: { categoryId } } : {}),
            ...(storeId ? { storeId } : {}),
            ...(itemId ? { inventoryItemId: itemId } : {}),
            ...(range ? { createdAt: range } : {}),
          },
          orderBy: { createdAt: "desc" },
        })).map((row) => ({
          date: dateText(row.createdAt),
          itemId: row.inventoryItemId,
          storeId: row.storeId,
          quantity: Number(row.quantity) * (row.direction === "OUT" ? -1 : 1),
          movementType: row.movementType,
          amount: row.unitCost == null ? null : Number(row.quantity) * Number(row.unitCost),
        }));
      } else if (kind === "purchase") {
        rows = (await prisma.purchaseOrder.findMany({
          where: {
            schoolId,
            ...(vendorId ? { vendorId } : {}),
            ...(storeId ? { deliveryStoreId: storeId } : {}),
            ...(categoryId ? { items: { some: { requisitionItem: { item: { categoryId } } } } } : {}),
            ...(status ? { status } : {}),
            ...(range ? { orderDate: range } : {}),
          },
          include: { vendor: { select: { name: true } } },
          orderBy: { orderDate: "desc" },
        })).map((row) => ({
          date: dateText(row.orderDate),
          number: row.poNumber,
          vendor: row.vendor?.name || "—",
          status: row.status,
          amount: Number(row.grandTotal),
        }));
      } else if (kind === "grn") {
        rows = (await prisma.goodsReceipt.findMany({
          where: {
            schoolId,
            ...(vendorId ? { vendorId } : {}),
            ...(storeId ? { storeId } : {}),
            ...(categoryId ? { items: { some: { purchaseOrderItem: { requisitionItem: { item: { categoryId } } } } } } : {}),
            ...(status ? { status } : {}),
            ...(range ? { receivedDate: range } : {}),
          },
          include: { vendor: { select: { name: true } }, store: { select: { name: true } }, items: true },
          orderBy: { receivedDate: "desc" },
        })).map((row) => ({
          date: dateText(row.receivedDate),
          number: row.grnNumber,
          vendor: row.vendor?.name || "—",
          store: row.store?.name || "—",
          status: row.status,
          quantity: row.items.reduce((sum, line) => sum + Number(line.acceptedQuantity), 0),
        }));
      } else if (kind === "consumption") {
        rows = (await prisma.inventoryConsumableIssue.findMany({
          where: {
            schoolId,
            ...(categoryItemIds ? { inventoryItemId: { in: categoryItemIds } } : {}),
            ...(departmentId ? { departmentId } : {}),
            ...(itemId ? { inventoryItemId: itemId } : {}),
            ...(range ? { issuedAt: range } : {}),
          },
          orderBy: { issuedAt: "desc" },
        })).map((row) => ({
          date: dateText(row.issuedAt),
          number: row.issueNumber,
          departmentId: row.departmentId,
          itemId: row.inventoryItemId,
          quantity: Number(row.quantity),
          purpose: row.purpose,
        }));
      } else if (kind === "asset") {
        rows = (await prisma.inventoryAsset.findMany({
          where: {
            schoolId,
            ...(categoryId ? { categoryId } : {}),
            ...(storeId ? { currentStoreId: storeId } : {}),
            ...(status ? { status } : {}),
            ...(range ? { createdAt: range } : {}),
          },
          orderBy: { createdAt: "desc" },
        })).map((row) => ({
          date: dateText(row.createdAt),
          assetCode: row.assetCode,
          itemId: row.inventoryItemId,
          storeId: row.currentStoreId,
          categoryId: row.categoryId,
          status: row.status,
          condition: row.condition,
          assignedTo: row.assignedTo || "—",
        }));
      } else {
        rows = (await prisma.vendor.findMany({
          where: {
            schoolId,
            ...(vendorId ? { id: vendorId } : {}),
            ...(status ? { isActive: status === "ACTIVE" } : {}),
            ...(range ? { createdAt: range } : {}),
            ...(search ? { OR: [{ name: { contains: search } }, { code: { contains: search } }] } : {}),
          },
          orderBy: { name: "asc" },
        })).map((row) => ({
          vendorCode: row.code,
          vendor: row.name,
          type: row.vendorType,
          status: row.isActive ? "ACTIVE" : "INACTIVE",
          city: row.city || "—",
          quantity: 1,
        }));
      }

      const itemIds = [...new Set(rows.map((row) => row.itemId).filter(Boolean))];
      const storeIds = [...new Set(rows.map((row) => row.storeId).filter(Boolean))];
      const departmentIds = [...new Set(rows.map((row) => row.departmentId).filter(Boolean))];
      const categoryIds = [...new Set(rows.map((row) => row.categoryId).filter(Boolean))];
      const [itemRefs, storeRefs, departmentRefs, categoryRefs] = await Promise.all([
        itemIds.length ? prisma.inventoryItem.findMany({ where: { schoolId, id: { in: itemIds } }, select: { id: true, name: true } }) : [],
        storeIds.length ? prisma.inventoryStore.findMany({ where: { schoolId, id: { in: storeIds } }, select: { id: true, name: true } }) : [],
        departmentIds.length ? prisma.department.findMany({ where: { schoolId, id: { in: departmentIds } }, select: { id: true, name: true } }) : [],
        categoryIds.length ? prisma.inventoryCategory.findMany({ where: { schoolId, id: { in: categoryIds } }, select: { id: true, name: true } }) : [],
      ]);
      rows = rows.map((row) => ({
        ...row,
        itemName: row.itemName || itemRefs.find((item) => item.id === row.itemId)?.name || "",
        storeName: row.storeName || storeRefs.find((store) => store.id === row.storeId)?.name || "",
        departmentName: row.departmentName || departmentRefs.find((department) => department.id === row.departmentId)?.name || "",
        categoryName: row.categoryName || categoryRefs.find((category) => category.id === row.categoryId)?.name || "",
      }));
      total = rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
      const totalQuantity = rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0);
      res.json({ kind, items: rows, count: rows.length, total, totalQuantity });
    } catch (error) { next(error); }
  });
}

async function buildAlerts(prisma, schoolId) {
  const [items, stores, entries] = await Promise.all([
    prisma.inventoryItem.findMany({ where: { schoolId, isActive: true, itemType: "CONSUMABLE" }, include: { category: true, unit: true }, orderBy: { name: "asc" } }),
    prisma.inventoryStore.findMany({ where: { schoolId, isActive: true } }),
    prisma.inventoryStockLedger.findMany({ where: { schoolId } }),
  ]);
  const balances = new Map(); for (const entry of entries) { const key = `${entry.inventoryItemId}:${entry.storeId}`; balances.set(key, (balances.get(key) || 0) + (entry.direction === "OUT" ? -1 : 1) * Number(entry.quantity)); }
  return items.flatMap((item) => stores.map((store) => { const currentStock = balances.get(`${item.id}:${store.id}`) || 0; const min = item.minimumStockLevel == null ? null : Number(item.minimumStockLevel); const reorder = item.reorderLevel == null ? null : Number(item.reorderLevel); const alert = min != null && currentStock <= min ? "LOW_STOCK" : reorder != null && currentStock <= reorder ? "REORDER" : null; return alert ? { itemId: item.id, itemName: item.name, itemCode: item.code, categoryId: item.categoryId, category: item.category?.name || "", storeId: store.id, storeName: store.name, unit: item.unit?.code || "", currentStock, minimumStockLevel: min, reorderLevel: reorder, alert } : null; }).filter(Boolean));
}
