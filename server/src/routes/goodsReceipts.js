import { randomBytes } from "node:crypto";
import { z } from "zod";

const trim = (value) => typeof value === "string" ? value.trim() : value;
const optionalText = (max) => z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim() || null : value, z.string().max(max).nullable().optional());
const qty = () => z.coerce.number().finite().min(0).max(999999999).refine((value) => Number.isInteger(value * 1000), "Quantity can have at most three decimal places.");
const itemInput = z.object({
  purchaseOrderItemId: z.string().trim().min(1, "Select a Purchase Order item."),
  receivedNow: qty(), acceptedQuantity: qty(), rejectedQuantity: qty(), rejectionReason: optionalText(2000),
}).refine((row) => Math.abs(row.receivedNow - row.acceptedQuantity - row.rejectedQuantity) < 0.000001, { path: ["receivedNow"], message: "Accepted plus rejected quantity must equal Received Now." })
  .refine((row) => row.receivedNow > 0, { path: ["receivedNow"], message: "Received Now must be greater than zero." })
  .refine((row) => row.rejectedQuantity === 0 || Boolean(row.rejectionReason?.trim()), { path: ["rejectionReason"], message: "A rejection reason is required when quantity is rejected." });
const receiptInput = z.object({
  grnNumber: z.string().regex(/^DEMO-[A-Z0-9_-]+$/, "Demo GRN numbers must start with DEMO-.").optional(),
  purchaseOrderId: z.string().trim().min(1, "Approved Purchase Order is required."),
  storeId: z.string().trim().min(1, "Delivery Store is required."),
  receivedDate: z.string().date("Enter a valid received date."),
  vendorInvoiceNumber: z.preprocess(trim, z.string().min(1, "Vendor invoice number is required.").max(100)),
  invoiceDate: z.string().date("Enter a valid invoice date."),
  remarks: optionalText(4000),
  items: z.array(itemInput).min(1, "Receive at least one item.").max(100).refine((rows) => new Set(rows.map((row) => row.purchaseOrderItemId)).size === rows.length, "A Purchase Order item cannot be added more than once."),
});
const fail = (res, status, error, details) => res.status(status).json({ error, ...(details ? { details } : {}) });
const text = (value) => typeof value === "string" ? value.trim() : "";
const positiveInt = (value, fallback, max) => Math.max(1, Math.min(max, Number.parseInt(value, 10) || fallback));
const parseDay = (value) => new Date(`${value}T00:00:00.000Z`);
const dayValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : null;
const grnNumber = () => `GRN-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`;
const postedItemsInclude = { where: { goodsReceipt: { status: "POSTED" } }, select: { acceptedQuantity: true } };
const detailInclude = {
  vendor: { select: { id: true, name: true, code: true, addressLine1: true, addressLine2: true, city: true, state: true, pinCode: true, country: true } },
  store: { select: { id: true, name: true, code: true } },
  purchaseOrder: { select: { id: true, poNumber: true, orderDate: true, expectedDeliveryDate: true, items: { include: { goodsReceiptItems: postedItemsInclude, requisitionItem: { include: { item: { select: { itemType: true } } } } } } } },
  createdBy: { select: { username: true } }, postedBy: { select: { username: true } },
  items: { orderBy: { id: "asc" }, include: { purchaseOrderItem: { include: { goodsReceiptItems: postedItemsInclude, requisitionItem: { include: { item: { select: { itemType: true } } } } } }, stockLedgerEntry: true } },
};
const listInclude = {
  vendor: { select: { id: true, name: true, code: true } },
  store: { select: { id: true, name: true, code: true } },
  purchaseOrder: { select: { id: true, poNumber: true, items: { select: { id: true, quantity: true, goodsReceiptItems: postedItemsInclude } } } },
};

const acceptedSoFar = (poItem) => (poItem.goodsReceiptItems || []).reduce((sum, receipt) => sum + Number(receipt.acceptedQuantity), 0);
const serialize = (row) => {
  if (!row) return row;
  const acceptedByPoItem = new Map((row.purchaseOrder?.items || []).map((item) => [item.id, acceptedSoFar(item)]));
  const items = row.items?.map((item) => {
    const itemType = item.itemTypeSnapshot || item.purchaseOrderItem?.requisitionItem?.item?.itemType || "CONSUMABLE";
    return { ...item, receivedNow: Number(item.receivedNow), acceptedQuantity: Number(item.acceptedQuantity), rejectedQuantity: Number(item.rejectedQuantity), itemTypeSnapshot: itemType,
      alreadyReceived: acceptedByPoItem.get(item.purchaseOrderItemId) || 0,
      pendingQuantity: Math.max(0, Number(item.purchaseOrderItem?.quantity || 0) - (acceptedByPoItem.get(item.purchaseOrderItemId) || 0)),
      assetRegistrationPending: itemType === "FIXED_ASSET" && Number(item.acceptedQuantity) > 0 };
  });
  const receivedAccepted = (row.purchaseOrder?.items || []).reduce((sum, item) => sum + acceptedSoFar(item), 0);
  const orderedTotal = (row.purchaseOrder?.items || []).reduce((sum, item) => sum + Number(item.quantity), 0);
  const purchaseOrderReceiptStatus = receivedAccepted <= 0 ? "NOT_RECEIVED" : receivedAccepted + 0.0000001 >= orderedTotal ? "FULLY_RECEIVED" : "PARTIALLY_RECEIVED";
  return { ...row, receivedDate: dayValue(row.receivedDate), invoiceDate: dayValue(row.invoiceDate), purchaseOrderReceiptStatus, items };
};

async function getPendingAccepted(prisma, schoolId, poId, excludeReceiptId = null) {
  const posted = await prisma.goodsReceipt.findMany({ where: { schoolId, purchaseOrderId: poId, status: "POSTED", ...(excludeReceiptId ? { id: { not: excludeReceiptId } } : {}) }, include: { items: { select: { purchaseOrderItemId: true, acceptedQuantity: true } } } });
  const result = new Map();
  for (const receipt of posted) for (const item of receipt.items || []) result.set(item.purchaseOrderItemId, (result.get(item.purchaseOrderItemId) || 0) + Number(item.acceptedQuantity));
  return result;
}

async function getEligiblePO(prisma, schoolId, poId) {
  return prisma.purchaseOrder.findFirst({ where: { id: poId, schoolId, status: "APPROVED" }, include: {
    vendor: { select: { id: true, name: true, code: true } },
    items: { include: { goodsReceiptItems: postedItemsInclude, requisitionItem: { include: { item: { select: { itemType: true } } } } } },
  } });
}

async function validateReceipt(prisma, schoolId, data, currentId = null) {
  const po = await getEligiblePO(prisma, schoolId, data.purchaseOrderId);
  if (!po) return { error: "Choose an approved Purchase Order from your school.", path: "purchaseOrderId" };
  const store = await prisma.inventoryStore.findFirst({ where: { id: data.storeId, schoolId, isActive: true } });
  if (!store) return { error: "Choose an active store from your school.", path: "storeId" };
  const duplicate = await prisma.goodsReceipt.findFirst({ where: { schoolId, vendorId: po.vendorId, vendorInvoiceNumber: data.vendorInvoiceNumber, ...(currentId ? { id: { not: currentId } } : {}) }, select: { id: true } });
  if (duplicate) return { conflict: true, error: "This vendor invoice number has already been used for this vendor.", path: "vendorInvoiceNumber" };
  const poItems = new Map(po.items.map((item) => [item.id, item]));
  const received = await getPendingAccepted(prisma, schoolId, po.id, currentId);
  const problems = [];
  const items = [];
  for (const [index, entry] of data.items.entries()) {
    const poItem = poItems.get(entry.purchaseOrderItemId);
    if (!poItem) { problems.push({ path: `items.${index}.purchaseOrderItemId`, message: "Choose an item from the selected Purchase Order." }); continue; }
    const already = received.get(poItem.id) || 0;
    const pending = Math.max(0, Number(poItem.quantity) - already);
    if (entry.acceptedQuantity > pending + 0.0000001) { problems.push({ path: `items.${index}.acceptedQuantity`, message: `Accepted quantity exceeds the remaining ordered quantity (${pending.toFixed(3)}).` }); continue; }
    const itemType = poItem.requisitionItem?.item?.itemType || "CONSUMABLE";
    items.push({ schoolId, purchaseOrderItemId: poItem.id, itemTypeSnapshot: itemType, receivedNow: entry.receivedNow, acceptedQuantity: entry.acceptedQuantity, rejectedQuantity: entry.rejectedQuantity, rejectionReason: entry.rejectionReason || null });
  }
  return problems.length ? { errors: problems } : { po, vendorId: po.vendorId, items };
}

const txRun = (prisma, callback) => prisma.$transaction(callback, { isolationLevel: "Serializable" });

export function registerGoodsReceiptRoutes(app, prisma) {
  app.get("/api/inventory/grn/options", async (req, res, next) => {
    try {
      const [orders, stores] = await Promise.all([
        prisma.purchaseOrder.findMany({ where: { schoolId: req.auth.schoolId, status: "APPROVED" }, include: {
          vendor: { select: { id: true, name: true, code: true } }, deliveryStore: { select: { id: true, name: true, code: true } },
          items: { include: { goodsReceiptItems: postedItemsInclude, requisitionItem: { include: { item: { select: { itemType: true } } } } } },
        }, orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }] }),
        prisma.inventoryStore.findMany({ where: { schoolId: req.auth.schoolId, isActive: true }, select: { id: true, name: true, code: true }, orderBy: { name: "asc" } }),
      ]);
      const available = orders.map((po) => ({ ...po, items: po.items.map((item) => {
        const alreadyReceived = acceptedSoFar(item);
        return { id: item.id, itemName: item.itemNameSnapshot, itemCode: item.itemCodeSnapshot, unitName: item.unitNameSnapshot, unitCode: item.unitCodeSnapshot,
          itemType: item.requisitionItem?.item?.itemType || "CONSUMABLE", ordered: Number(item.quantity), alreadyReceived, pending: Math.max(0, Number(item.quantity) - alreadyReceived) };
      }).filter((item) => item.pending > 0.0000001) })).filter((po) => po.items.length).map(({ id, poNumber, vendor, deliveryStore, items }) => ({ id, poNumber, vendor, deliveryStore, items }));
      res.json({ purchaseOrders: available, stores });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/grn", async (req, res, next) => {
    const fromDate = text(req.query.fromDate); const toDate = text(req.query.toDate);
    if ((fromDate && !z.string().date().safeParse(fromDate).success) || (toDate && !z.string().date().safeParse(toDate).success)) return fail(res, 400, "Enter valid From and To dates.");
    if (fromDate && toDate && fromDate > toDate) return fail(res, 400, "From Date cannot be after To Date.");
    const status = ["ALL", "DRAFT", "POSTED"].includes(req.query.status) ? req.query.status : "ALL";
    const vendorId = text(req.query.vendorId); const number = text(req.query.grnNumber);
    const page = positiveInt(req.query.page, 1, 100000); const pageSize = positiveInt(req.query.pageSize, 10, 100);
    const where = { schoolId: req.auth.schoolId, ...(status === "ALL" ? {} : { status }), ...(vendorId && vendorId !== "ALL" ? { vendorId } : {}), ...(number ? { grnNumber: { contains: number } } : {}), ...((fromDate || toDate) ? { receivedDate: { ...(fromDate ? { gte: parseDay(fromDate) } : {}), ...(toDate ? { lte: parseDay(toDate) } : {}) } } : {}) };
    try {
      const [items, total] = await Promise.all([
        prisma.goodsReceipt.findMany({ where, include: listInclude, orderBy: [{ receivedDate: "desc" }, { createdAt: "desc" }], skip: (page - 1) * pageSize, take: pageSize }),
        prisma.goodsReceipt.count({ where }),
      ]);
      res.json({ items: items.map(serialize), page, pageSize, total });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/grn/:id", async (req, res, next) => {
    try {
      const row = await prisma.goodsReceipt.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: detailInclude });
      if (!row) return fail(res, 404, "Goods Receipt not found in your school.");
      res.json(serialize(row));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/grn", async (req, res, next) => {
    const parsed = receiptInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the Goods Receipt details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const valid = await validateReceipt(prisma, req.auth.schoolId, parsed.data);
      if (valid.error) return fail(res, valid.conflict ? 409 : 400, valid.error, [{ path: valid.path, message: valid.error }]);
      if (valid.errors) return fail(res, 400, "Check the received quantities.", valid.errors);
      const created = await prisma.goodsReceipt.create({ data: {
        schoolId: req.auth.schoolId, grnNumber: parsed.data.grnNumber || grnNumber(), purchaseOrderId: parsed.data.purchaseOrderId, vendorId: valid.vendorId,
        storeId: parsed.data.storeId, vendorInvoiceNumber: parsed.data.vendorInvoiceNumber, invoiceDate: parseDay(parsed.data.invoiceDate),
        receivedDate: parseDay(parsed.data.receivedDate), remarks: parsed.data.remarks || null, status: "DRAFT", createdById: req.auth.id,
        items: { create: valid.items },
      }, include: detailInclude });
      res.status(201).json(serialize(created));
    } catch (error) {
      if (error.code === "P2002") return fail(res, 409, "This vendor invoice number has already been used for this vendor.");
      next(error);
    }
  });

  app.patch("/api/inventory/grn/:id", async (req, res, next) => {
    const parsed = receiptInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the Goods Receipt details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    try {
      const current = await prisma.goodsReceipt.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Goods Receipt not found in your school.");
      if (current.status !== "DRAFT") return fail(res, 409, "Only Draft Goods Receipts can be edited.");
      const valid = await validateReceipt(prisma, req.auth.schoolId, parsed.data, current.id);
      if (valid.error) return fail(res, valid.conflict ? 409 : 400, valid.error, [{ path: valid.path, message: valid.error }]);
      if (valid.errors) return fail(res, 400, "Check the received quantities.", valid.errors);
      const updated = await prisma.$transaction(async (tx) => {
        const lock = await tx.goodsReceipt.updateMany({ where: { id: current.id, schoolId: req.auth.schoolId, status: "DRAFT" }, data: { vendorInvoiceNumber: parsed.data.vendorInvoiceNumber } });
        if (!lock.count) return null;
        return tx.goodsReceipt.update({ where: { id: current.id }, data: {
          purchaseOrderId: parsed.data.purchaseOrderId, vendorId: valid.vendorId, storeId: parsed.data.storeId, vendorInvoiceNumber: parsed.data.vendorInvoiceNumber,
          invoiceDate: parseDay(parsed.data.invoiceDate), receivedDate: parseDay(parsed.data.receivedDate), remarks: parsed.data.remarks || null,
          items: { deleteMany: {}, create: valid.items },
        }, include: detailInclude });
      });
      if (!updated) return fail(res, 409, "Only Draft Goods Receipts can be edited.");
      res.json(serialize(updated));
    } catch (error) { if (error.code === "P2002") return fail(res, 409, "This vendor invoice number has already been used for this vendor."); next(error); }
  });

  app.post("/api/inventory/grn/:id/post", async (req, res, next) => {
    try {
      const result = await txRun(prisma, async (tx) => {
        const current = await tx.goodsReceipt.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: { items: true } });
        if (!current) return { notFound: true };
        if (current.status !== "DRAFT") return { conflict: true };
        const po = await getEligiblePO(tx, req.auth.schoolId, current.purchaseOrderId);
        if (!po) return { invalidPO: true };
        const already = await getPendingAccepted(tx, req.auth.schoolId, po.id, current.id);
        const poItems = new Map(po.items.map((item) => [item.id, item]));
        const errors = [];
        for (const item of current.items) {
          const poItem = poItems.get(item.purchaseOrderItemId);
          const pending = poItem ? Number(poItem.quantity) - (already.get(item.purchaseOrderItemId) || 0) : 0;
          if (!poItem || Number(item.acceptedQuantity) > pending + 0.0000001) errors.push({ path: `items.${item.id}`, message: "Accepted quantity now exceeds the Purchase Order balance. Edit the Draft and reload quantities." });
        }
        if (errors.length) return { errors };
        const postedAt = new Date();
        const changed = await tx.goodsReceipt.updateMany({ where: { id: current.id, schoolId: req.auth.schoolId, status: "DRAFT" }, data: { status: "POSTED", postedById: req.auth.id, postedAt } });
        if (!changed.count) return { conflict: true };
        const posted = await tx.goodsReceipt.findFirst({ where: { id: current.id, schoolId: req.auth.schoolId }, include: detailInclude });
        for (const item of current.items) {
          if (item.itemTypeSnapshot !== "CONSUMABLE" || Number(item.acceptedQuantity) <= 0) continue;
          const poItem = poItems.get(item.purchaseOrderItemId);
          await tx.inventoryStockLedger.create({ data: { schoolId: req.auth.schoolId, inventoryItemId: poItem.requisitionItem.itemId, storeId: current.storeId, goodsReceiptItemId: item.id, quantity: item.acceptedQuantity, direction: "IN", movementType: "GRN_INWARD", unitCost: poItem.rate, referenceId: current.id, createdById: req.auth.id } });
        }
        return { row: posted };
      });
      if (result.notFound) return fail(res, 404, "Goods Receipt not found in your school.");
      if (result.conflict) return fail(res, 409, "This Goods Receipt is already posted or changed. Refresh the page.");
      if (result.invalidPO) return fail(res, 409, "The Purchase Order is no longer approved.");
      if (result.errors) return fail(res, 409, "The Purchase Order balance changed. Review this Draft before posting.", result.errors);
      res.json(serialize(result.row));
    } catch (error) { next(error); }
  });
}
