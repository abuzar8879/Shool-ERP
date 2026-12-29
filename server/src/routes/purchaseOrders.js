import { randomBytes } from "node:crypto";
import { z } from "zod";

const trim = (value) => typeof value === "string" ? value.trim() : value;
const optionalText = (max) => z.preprocess((value) => value === "" ? null : typeof value === "string" ? value.trim() || null : value, z.string().max(max).nullable().optional());
const lineInput = z.object({
  requisitionItemId: z.string().trim().min(1, "Select an approved requisition item."),
  quantity: z.coerce.number().finite().gt(0, "Quantity must be greater than zero.").max(999999999).refine((value) => Number.isInteger(value * 1000), "Quantity can have at most three decimal places."),
  rate: z.coerce.number().finite().gt(0, "Rate must be greater than zero.").max(999999999).refine((value) => Number.isInteger(value * 100), "Rate can have at most two decimal places."),
  taxPercent: z.coerce.number().finite().min(0).max(100).refine((value) => Number.isInteger(value * 100), "Tax can have at most two decimal places.").default(0),
});
const orderInput = z.object({
  poNumber: z.string().regex(/^DEMO-[A-Z0-9_-]+$/, "Demo Purchase Order numbers must start with DEMO-.").optional(),
  requisitionId: z.string().trim().min(1, "Approved requisition is required."),
  vendorId: z.string().trim().min(1, "Vendor is required."),
  orderDate: z.string().date("Enter a valid PO date."),
  expectedDeliveryDate: z.string().date("Enter a valid expected delivery date."),
  deliveryStoreId: z.string().trim().min(1, "Delivery store is required."),
  terms: optionalText(4000),
  remarks: optionalText(4000),
  items: z.array(lineInput).min(1, "Add at least one item.").max(100).refine((rows) => new Set(rows.map((row) => row.requisitionItemId)).size === rows.length, "An item cannot be added more than once."),
});
const reasonInput = z.object({ reason: z.preprocess(trim, z.string().min(1, "A reason is required.").max(2000)) });
const fail = (res, status, error, details) => res.status(status).json({ error, ...(details ? { details } : {}) });
const qText = (value) => typeof value === "string" ? value.trim() : "";
const positiveInt = (value, fallback, max) => Math.max(1, Math.min(max, Number.parseInt(value, 10) || fallback));
const parseDay = (value) => new Date(`${value}T00:00:00.000Z`);
const dayValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : null;
const roundCents = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const poNumber = () => `PO-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`;
const activeOrderStatuses = { notIn: ["REJECTED", "CANCELLED"] };
const listVendor = { select: { id: true, name: true, code: true, mobile: true, addressLine1: true, addressLine2: true, city: true, state: true, pinCode: true, country: true } };
const detailInclude = {
  vendor: listVendor,
  deliveryStore: { select: { id: true, name: true, code: true } },
  requisition: { select: { id: true, requisitionNumber: true, requisitionDate: true, department: { select: { name: true, code: true } }, requestedBy: { select: { username: true } } } },
  createdBy: { select: { id: true, username: true } },
  updatedBy: { select: { id: true, username: true } },
  submittedBy: { select: { id: true, username: true } },
  approvedBy: { select: { id: true, username: true } },
  rejectedBy: { select: { id: true, username: true } },
  cancelledBy: { select: { id: true, username: true } },
  items: { orderBy: { id: "asc" }, include: { goodsReceiptItems: { where: { goodsReceipt: { status: "POSTED" } }, select: { acceptedQuantity: true } } } },
};
const listInclude = {
  vendor: { select: { id: true, name: true, code: true } },
  requisition: { select: { requisitionNumber: true } },
  items: { select: { quantity: true, goodsReceiptItems: { where: { goodsReceipt: { status: "POSTED" } }, select: { acceptedQuantity: true } } } },
};

const serialize = (row, actorId, actorRole) => row ? (() => {
  const received = (row.items || []).reduce((sum, item) => sum + (item.goodsReceiptItems || []).reduce((itemSum, receipt) => itemSum + Number(receipt.acceptedQuantity), 0), 0);
  const ordered = (row.items || []).reduce((sum, item) => sum + Number(item.quantity), 0);
  return {
  ...row,
  orderDate: dayValue(row.orderDate),
  expectedDeliveryDate: dayValue(row.expectedDeliveryDate),
  subtotal: Number(row.subtotal), taxTotal: Number(row.taxTotal), grandTotal: Number(row.grandTotal),
  canReview: row.status === "SUBMITTED" && actorRole === "SCHOOL_ADMIN",
  receivedQuantity: received,
  receiptStatus: received <= 0 ? "NOT_RECEIVED" : received + 0.0000001 >= ordered ? "FULLY_RECEIVED" : "PARTIALLY_RECEIVED",
  items: row.items?.map((item) => ({ ...item, quantity: Number(item.quantity), rate: Number(item.rate), taxPercent: Number(item.taxPercent), subtotal: Number(item.subtotal), taxAmount: Number(item.taxAmount), lineTotal: Number(item.lineTotal) })) ?? undefined,
  };
})() : row;

async function getApprovedRequisition(prisma, schoolId, requisitionId) {
  const row = await prisma.purchaseRequisition.findFirst({
    where: { id: requisitionId, schoolId, status: "APPROVED" },
    include: { items: true, department: { select: { name: true, code: true } } },
  });
  return row;
}

async function prepareLines(prisma, schoolId, requisition, rows, existingOrderId = null) {
  const requisitionLines = new Map((requisition.items || []).map((line) => [line.id, line]));
  const existingOrders = await prisma.purchaseOrder.findMany({
    where: { schoolId, requisitionId: requisition.id, status: activeOrderStatuses },
    include: { items: { select: { requisitionItemId: true, quantity: true } } },
  });
  const ordered = new Map();
  for (const order of existingOrders) {
    if (order.id === existingOrderId) continue;
    for (const line of order.items || []) ordered.set(line.requisitionItemId, (ordered.get(line.requisitionItemId) || 0) + Number(line.quantity));
  }
  const errors = [];
  const prepared = [];
  let subtotal = 0;
  let taxTotal = 0;
  for (const [index, row] of rows.entries()) {
    const source = requisitionLines.get(row.requisitionItemId);
    if (!source) {
      errors.push({ path: `items.${index}.requisitionItemId`, message: "Choose an item from this approved requisition." });
      continue;
    }
    const remaining = Number(source.quantity) - (ordered.get(source.id) || 0);
    if (row.quantity > remaining + 0.0000001) {
      errors.push({ path: `items.${index}.quantity`, message: `Quantity exceeds the remaining approved quantity (${Math.max(0, remaining).toFixed(3)}).` });
      continue;
    }
    const lineSubtotal = roundCents(row.quantity * row.rate);
    const lineTax = roundCents(lineSubtotal * row.taxPercent / 100);
    const lineTotal = roundCents(lineSubtotal + lineTax);
    subtotal = roundCents(subtotal + lineSubtotal);
    taxTotal = roundCents(taxTotal + lineTax);
    prepared.push({
      schoolId,
      requisitionItemId: source.id,
      itemNameSnapshot: source.itemNameSnapshot,
      itemCodeSnapshot: source.itemCodeSnapshot,
      unitNameSnapshot: source.unitNameSnapshot,
      unitCodeSnapshot: source.unitCodeSnapshot,
      quantity: row.quantity, rate: row.rate, taxPercent: row.taxPercent,
      subtotal: lineSubtotal, taxAmount: lineTax, lineTotal,
    });
  }
  return errors.length ? { errors } : { rows: prepared, subtotal, taxTotal, grandTotal: roundCents(subtotal + taxTotal) };
}

async function validateReferences(prisma, schoolId, data) {
  const [requisition, vendor, store] = await Promise.all([
    getApprovedRequisition(prisma, schoolId, data.requisitionId),
    prisma.vendor.findFirst({ where: { id: data.vendorId, schoolId, isActive: true, vendorType: { in: ["GOODS_SUPPLIER", "BOTH"] } } }),
    prisma.inventoryStore.findFirst({ where: { id: data.deliveryStoreId, schoolId, isActive: true } }),
  ]);
  if (!requisition) return { error: "Purchase Orders can only be created from an approved requisition in your school.", path: "requisitionId" };
  if (!vendor) return { error: "Choose an active Goods Supplier or Both vendor from your school.", path: "vendorId" };
  if (!store) return { error: "Choose an active delivery store from your school.", path: "deliveryStoreId" };
  if (data.expectedDeliveryDate < data.orderDate) return { error: "Expected delivery date cannot be before the PO date.", path: "expectedDeliveryDate" };
  return { requisition };
}

async function transaction(prisma, callback) {
  return prisma.$transaction(callback, { isolationLevel: "Serializable" });
}

async function transition(prisma, req, id, expectedStatus, data) {
  const changed = await prisma.purchaseOrder.updateMany({ where: { id, schoolId: req.auth.schoolId, status: expectedStatus }, data });
  if (!changed.count) return null;
  return prisma.purchaseOrder.findFirst({ where: { id, schoolId: req.auth.schoolId }, include: detailInclude });
}

export function registerPurchaseOrderRoutes(app, prisma) {
  app.get("/api/inventory/purchase-orders/options", async (req, res, next) => {
    try {
      const [vendors, stores, requisitions] = await Promise.all([
        prisma.vendor.findMany({ where: { schoolId: req.auth.schoolId, isActive: true, vendorType: { in: ["GOODS_SUPPLIER", "BOTH"] } }, select: { id: true, name: true, code: true }, orderBy: { name: "asc" } }),
        prisma.inventoryStore.findMany({ where: { schoolId: req.auth.schoolId, isActive: true }, select: { id: true, name: true, code: true }, orderBy: { name: "asc" } }),
        prisma.purchaseRequisition.findMany({ where: { schoolId: req.auth.schoolId, status: "APPROVED" }, include: { items: true, department: { select: { name: true } } }, orderBy: [{ requisitionDate: "desc" }, { createdAt: "desc" }] }),
      ]);
      const activeOrders = await prisma.purchaseOrder.findMany({ where: { schoolId: req.auth.schoolId, status: activeOrderStatuses }, include: { items: { select: { requisitionItemId: true, quantity: true } } } });
      const used = new Map();
      for (const order of activeOrders) for (const line of order.items || []) used.set(line.requisitionItemId, (used.get(line.requisitionItemId) || 0) + Number(line.quantity));
      const availableRequisitions = requisitions.map((requisition) => ({
        id: requisition.id, requisitionNumber: requisition.requisitionNumber, departmentName: requisition.department?.name || "",
        items: requisition.items.map((line) => ({ ...line, quantity: Number(line.quantity), remainingQuantity: Math.max(0, Number(line.quantity) - (used.get(line.id) || 0)) })).filter((line) => Number(line.remainingQuantity.toFixed(3)) > 0),
      })).filter((requisition) => requisition.items.length);
      res.json({ vendors, stores, requisitions: availableRequisitions });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/purchase-orders", async (req, res, next) => {
    const fromDate = qText(req.query.fromDate);
    const toDate = qText(req.query.toDate);
    if ((fromDate && !z.string().date().safeParse(fromDate).success) || (toDate && !z.string().date().safeParse(toDate).success)) return fail(res, 400, "Enter valid From and To dates.");
    if (fromDate && toDate && fromDate > toDate) return fail(res, 400, "From Date cannot be after To Date.");
    const status = ["ALL", "DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "CANCELLED"].includes(req.query.status) ? req.query.status : "ALL";
    const vendorId = qText(req.query.vendorId);
    const number = qText(req.query.poNumber);
    const page = positiveInt(req.query.page, 1, 100000);
    const pageSize = positiveInt(req.query.pageSize, 10, 100);
    const where = { schoolId: req.auth.schoolId, ...(status === "ALL" ? {} : { status }), ...(vendorId && vendorId !== "ALL" ? { vendorId } : {}), ...(number ? { poNumber: { contains: number } } : {}), ...((fromDate || toDate) ? { orderDate: { ...(fromDate ? { gte: parseDay(fromDate) } : {}), ...(toDate ? { lte: parseDay(toDate) } : {}) } } : {}) };
    try {
      const [items, total] = await Promise.all([
        prisma.purchaseOrder.findMany({ where, include: listInclude, orderBy: [{ orderDate: "desc" }, { createdAt: "desc" }], skip: (page - 1) * pageSize, take: pageSize }),
        prisma.purchaseOrder.count({ where }),
      ]);
      res.json({ items: items.map((row) => serialize(row, req.auth.id, req.auth.role)), page, pageSize, total });
    } catch (error) { next(error); }
  });

  app.get("/api/inventory/purchase-orders/:id", async (req, res, next) => {
    try {
      const row = await prisma.purchaseOrder.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId }, include: detailInclude });
      if (!row) return fail(res, 404, "Purchase Order not found in your school.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/purchase-orders", async (req, res, next) => {
    const parsed = orderInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the Purchase Order details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    const data = parsed.data;
    try {
      const refs = await validateReferences(prisma, req.auth.schoolId, data);
      if (refs.error) return fail(res, 400, refs.error, [{ path: refs.path, message: refs.error }]);
      const created = await transaction(prisma, async (tx) => {
        const prepared = await prepareLines(tx, req.auth.schoolId, refs.requisition, data.items);
        if (prepared.errors) return { validation: prepared.errors };
        const now = new Date();
        return { row: await tx.purchaseOrder.create({ data: {
          schoolId: req.auth.schoolId, poNumber: data.poNumber || poNumber(), requisitionId: refs.requisition.id, vendorId: data.vendorId, deliveryStoreId: data.deliveryStoreId,
          orderDate: parseDay(data.orderDate), expectedDeliveryDate: parseDay(data.expectedDeliveryDate), terms: data.terms || null, remarks: data.remarks || null,
          subtotal: prepared.subtotal, taxTotal: prepared.taxTotal, grandTotal: prepared.grandTotal, status: "DRAFT", createdById: req.auth.id,
          items: { create: prepared.rows },
        }, include: detailInclude }) };
      });
      if (created.validation) return fail(res, 400, "One or more item quantities exceed the approved requisition balance.", created.validation);
      res.status(201).json(serialize(created.row, req.auth.id, req.auth.role));
    } catch (error) { if (error.code === "P2002") return fail(res, 409, "The Purchase Order number already exists. Try again."); next(error); }
  });

  app.patch("/api/inventory/purchase-orders/:id", async (req, res, next) => {
    const parsed = orderInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Please check the Purchase Order details.", parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })));
    const data = parsed.data;
    try {
      const current = await prisma.purchaseOrder.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Order not found in your school.");
      if (current.status !== "DRAFT") return fail(res, 409, "Only Draft Purchase Orders can be edited.");
      const refs = await validateReferences(prisma, req.auth.schoolId, data);
      if (refs.error) return fail(res, 400, refs.error, [{ path: refs.path, message: refs.error }]);
      const updated = await transaction(prisma, async (tx) => {
        const reserved = await tx.purchaseOrder.updateMany({ where: { id: current.id, schoolId: req.auth.schoolId, status: "DRAFT" }, data: { updatedById: req.auth.id } });
        if (!reserved.count) return { conflict: true };
        const prepared = await prepareLines(tx, req.auth.schoolId, refs.requisition, data.items, current.id);
        if (prepared.errors) return { validation: prepared.errors };
        return { row: await tx.purchaseOrder.update({ where: { id: current.id }, data: {
          requisitionId: refs.requisition.id, vendorId: data.vendorId, deliveryStoreId: data.deliveryStoreId, orderDate: parseDay(data.orderDate), expectedDeliveryDate: parseDay(data.expectedDeliveryDate),
          terms: data.terms || null, remarks: data.remarks || null, subtotal: prepared.subtotal, taxTotal: prepared.taxTotal, grandTotal: prepared.grandTotal,
          updatedById: req.auth.id, items: { deleteMany: {}, create: prepared.rows },
        }, include: detailInclude }) };
      });
      if (updated.conflict) return fail(res, 409, "Only Draft Purchase Orders can be edited.");
      if (updated.validation) return fail(res, 400, "One or more item quantities exceed the approved requisition balance.", updated.validation);
      res.json(serialize(updated.row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/purchase-orders/:id/submit", async (req, res, next) => {
    try {
      const current = await prisma.purchaseOrder.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Order not found in your school.");
      if (current.status !== "DRAFT") return fail(res, 409, "Only Draft Purchase Orders can be submitted.");
      const row = await transition(prisma, req, current.id, "DRAFT", { status: "SUBMITTED", submittedById: req.auth.id, submittedAt: new Date(), updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This Purchase Order changed before it could be submitted. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/purchase-orders/:id/approve", async (req, res, next) => {
    try {
      const current = await prisma.purchaseOrder.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Order not found in your school.");
      if (req.auth.role !== "SCHOOL_ADMIN") return fail(res, 403, "Only an authorised School Admin can approve Purchase Orders.");
      if (current.status !== "SUBMITTED") return fail(res, 409, "Only Submitted Purchase Orders can be approved.");
      const row = await transition(prisma, req, current.id, "SUBMITTED", { status: "APPROVED", approvedById: req.auth.id, approvedAt: new Date(), updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This Purchase Order changed before it could be approved. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/purchase-orders/:id/reject", async (req, res, next) => {
    const parsed = reasonInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "A rejection reason is required.");
    try {
      const current = await prisma.purchaseOrder.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Order not found in your school.");
      if (req.auth.role !== "SCHOOL_ADMIN") return fail(res, 403, "Only an authorised School Admin can reject Purchase Orders.");
      if (current.createdById === req.auth.id) return fail(res, 403, "You cannot reject your own Purchase Order.");
      if (current.status !== "SUBMITTED") return fail(res, 409, "Only Submitted Purchase Orders can be rejected.");
      const row = await transition(prisma, req, current.id, "SUBMITTED", { status: "REJECTED", rejectedById: req.auth.id, rejectedAt: new Date(), rejectionReason: parsed.data.reason, updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This Purchase Order changed before it could be rejected. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });

  app.post("/api/inventory/purchase-orders/:id/cancel", async (req, res, next) => {
    const parsed = reasonInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "A cancellation reason is required.");
    try {
      const current = await prisma.purchaseOrder.findFirst({ where: { id: req.params.id, schoolId: req.auth.schoolId } });
      if (!current) return fail(res, 404, "Purchase Order not found in your school.");
      if (current.status === "APPROVED") {
        const postedReceipts = await prisma.goodsReceipt.count({ where: { schoolId: req.auth.schoolId, purchaseOrderId: current.id, status: "POSTED" } });
        if (postedReceipts > 0) return fail(res, 409, "A Purchase Order with a posted Goods Receipt cannot be cancelled.");
      }
      if (current.status === "APPROVED" && req.auth.role !== "SCHOOL_ADMIN") return fail(res, 403, "Only an authorised School Admin can cancel an approved Purchase Order.");
      if (!["DRAFT", "SUBMITTED", "APPROVED"].includes(current.status)) return fail(res, 409, "This Purchase Order cannot be cancelled.");
      const row = await transition(prisma, req, current.id, current.status, { status: "CANCELLED", cancelledById: req.auth.id, cancelledAt: new Date(), cancellationReason: parsed.data.reason, updatedById: req.auth.id });
      if (!row) return fail(res, 409, "This Purchase Order changed before it could be cancelled. Reload and try again.");
      res.json(serialize(row, req.auth.id, req.auth.role));
    } catch (error) { next(error); }
  });
}
