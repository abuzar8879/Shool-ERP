import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import { registerGoodsReceiptRoutes } from "./goodsReceipts.js";
import { registerPurchaseOrderRoutes } from "./purchaseOrders.js";

function createDb() {
  const state = {
    vendors: [{ id: "vendor-a", schoolId: "school-a", name: "Campus Supply", code: "SUP", isActive: true }],
    stores: [{ id: "store-a", schoolId: "school-a", name: "Main Store", code: "MAIN", isActive: true }],
    orders: [{ id: "po-a", schoolId: "school-a", poNumber: "PO-1", vendorId: "vendor-a", deliveryStoreId: "store-a", status: "APPROVED", items: [
      { id: "poi-cons", schoolId: "school-a", quantity: 10, itemNameSnapshot: "Notebook", itemCodeSnapshot: "NOTE", unitNameSnapshot: "Pieces", unitCodeSnapshot: "PCS", requisitionItem: { itemId: "item-cons", item: { itemType: "CONSUMABLE" } } },
      { id: "poi-asset", schoolId: "school-a", quantity: 2, itemNameSnapshot: "Projector", itemCodeSnapshot: "PROJ", unitNameSnapshot: "Pieces", unitCodeSnapshot: "PCS", requisitionItem: { itemId: "item-asset", item: { itemType: "FIXED_ASSET" } } },
    ] }],
    receipts: [], ledger: [],
  };
  let next = 0;
  const matches = (row, where = {}) => Object.entries(where).every(([key, value]) => {
    if (key === "id" && value && typeof value === "object" && value.not) return row.id !== value.not;
    if (value && typeof value === "object" && value.contains !== undefined) return String(row[key] || "").includes(value.contains);
    if (value && typeof value === "object" && value.notIn) return !value.notIn.includes(row[key]);
    return row[key] === value;
  });
  const postedForPoItem = (poItemId) => state.receipts.filter((receipt) => receipt.status === "POSTED").flatMap((receipt) => receipt.items).filter((line) => line.purchaseOrderItemId === poItemId);
  const enrichedOrder = (po) => po && ({ ...po, vendor: state.vendors.find((vendor) => vendor.id === po.vendorId) || null, deliveryStore: state.stores.find((store) => store.id === po.deliveryStoreId) || null,
    items: po.items.map((item) => ({ ...item, goodsReceiptItems: postedForPoItem(item.id) })) });
  const enrichedReceipt = (row) => row && ({ ...row, vendor: state.vendors.find((vendor) => vendor.id === row.vendorId) || null, store: state.stores.find((store) => store.id === row.storeId) || null,
    purchaseOrder: enrichedOrder(state.orders.find((po) => po.id === row.purchaseOrderId)),
    items: row.items.map((item) => ({ ...item, purchaseOrderItem: { ...state.orders[0].items.find((poItem) => poItem.id === item.purchaseOrderItemId), goodsReceiptItems: postedForPoItem(item.purchaseOrderItemId) }, stockLedgerEntry: state.ledger.find((entry) => entry.goodsReceiptItemId === item.id) || null })),
  });
  const db = {
    purchaseOrder: {
      findFirst: async ({ where = {} }) => enrichedOrder(state.orders.find((row) => matches(row, where)) || null),
      findMany: async ({ where = {} }) => state.orders.filter((row) => matches(row, where)).map(enrichedOrder),
    },
    vendor: { findFirst: async ({ where = {} }) => state.vendors.find((row) => matches(row, where)) || null },
    inventoryStore: {
      findFirst: async ({ where = {} }) => state.stores.find((row) => matches(row, where)) || null,
      findMany: async ({ where = {} }) => state.stores.filter((row) => matches(row, where)),
    },
    goodsReceipt: {
      findFirst: async ({ where = {} }) => enrichedReceipt(state.receipts.find((row) => matches(row, where)) || null),
      findMany: async ({ where = {}, skip = 0, take = 100 } = {}) => state.receipts.filter((row) => matches(row, where)).slice(skip, skip + take).map(enrichedReceipt),
      count: async ({ where = {} }) => state.receipts.filter((row) => matches(row, where)).length,
      create: async ({ data }) => {
        const { items, ...header } = data;
        const row = { id: `grn-${++next}`, createdAt: new Date(), ...header, items: (items?.create || []).map((item) => ({ id: `grn-line-${++next}`, ...item })) };
        state.receipts.push(row); return enrichedReceipt(row);
      },
      updateMany: async ({ where = {}, data }) => {
        const row = state.receipts.find((entry) => matches(entry, where)); if (!row) return { count: 0 }; Object.assign(row, data); return { count: 1 };
      },
      update: async ({ where, data }) => {
        const row = state.receipts.find((entry) => entry.id === where.id); const { items, ...header } = data; Object.assign(row, header);
        if (items) row.items = items.create.map((item) => ({ id: `grn-line-${++next}`, ...item })); return enrichedReceipt(row);
      },
    },
    inventoryStockLedger: { create: async ({ data }) => { const row = { id: `stock-${++next}`, ...data }; state.ledger.push(row); return row; } },
    $transaction: async (callback) => callback(db),
  };
  return { db, state };
}

function createApp(db) {
  const app = express(); app.use(express.json());
  app.use((req, res, next) => { const schoolId = req.get("x-test-school"); const id = req.get("x-test-user"); if (!schoolId || !id) return res.status(401).json({ error: "Sign in required." }); req.auth = { id, username: id, schoolId, role: "SCHOOL_ADMIN" }; next(); });
  registerPurchaseOrderRoutes(app, db); registerGoodsReceiptRoutes(app, db); return app;
}

test("GRN draft/post handles partial then full accepted receipts, rejection, stock inward, and blocks double posting", async () => {
  const { db, state } = createDb(); const app = createApp(db);
  const api = (method, path) => supertest(app)[method](path).set("x-test-school", "school-a").set("x-test-user", "admin-a");
  const payload = (invoice, cons, accepted, rejected, asset = 0) => ({
    purchaseOrderId: "po-a", storeId: "store-a", receivedDate: "2026-12-29", vendorInvoiceNumber: invoice, invoiceDate: "2026-12-28", remarks: "",
    items: [
      { purchaseOrderItemId: "poi-cons", receivedNow: cons, acceptedQuantity: accepted, rejectedQuantity: rejected, rejectionReason: rejected ? "Damaged on arrival" : "" },
      ...(asset ? [{ purchaseOrderItemId: "poi-asset", receivedNow: asset, acceptedQuantity: asset, rejectedQuantity: 0, rejectionReason: "" }] : []),
    ],
  });
  const first = (await api("post", "/api/inventory/grn").send(payload("INV-1", 4, 3, 1)).expect(201)).body;
  assert.equal(first.status, "DRAFT"); assert.equal(state.ledger.length, 0);
  await api("post", `/api/inventory/grn/${first.id}/post`).send({}).expect(200);
  assert.equal(state.ledger.length, 1); assert.equal(Number(state.ledger[0].quantity), 3);
  await api("post", `/api/inventory/grn/${first.id}/post`).send({}).expect(409);
  const partialPO = (await api("get", "/api/inventory/purchase-orders/po-a").expect(200)).body;
  assert.equal(partialPO.receiptStatus, "PARTIALLY_RECEIVED"); assert.equal(partialPO.receivedQuantity, 3);
  await api("post", "/api/inventory/grn").send(payload("INV-1", 1, 1, 0)).expect(409);
  await api("post", "/api/inventory/grn").send(payload("INV-2", 8, 8, 0)).expect(400);
  const second = (await api("post", "/api/inventory/grn").send(payload("INV-2", 7, 7, 0, 2)).expect(201)).body;
  const posted = (await api("post", `/api/inventory/grn/${second.id}/post`).send({}).expect(200)).body;
  assert.equal(posted.status, "POSTED");
  assert.equal(posted.items.find((item) => item.itemTypeSnapshot === "FIXED_ASSET").assetRegistrationPending, true);
  assert.equal(state.ledger.length, 2); assert.ok(state.ledger.every((entry) => entry.inventoryItemId === "item-cons"));
  const fullPO = (await api("get", "/api/inventory/purchase-orders/po-a").expect(200)).body;
  assert.equal(fullPO.receiptStatus, "FULLY_RECEIVED"); assert.equal(fullPO.receivedQuantity, 12);
  await api("post", "/api/inventory/purchase-orders/po-a/cancel").send({ reason: "No longer needed." }).expect(409);
  assert.equal(state.ledger.reduce((sum, entry) => sum + Number(entry.quantity), 0), 10);
});

test("GRN validation requires received quantity breakdown, rejection reason, and school-owned approved orders and stores", async () => {
  const { db } = createDb(); const app = createApp(db);
  const api = (method, path, school = "school-a") => supertest(app)[method](path).set("x-test-school", school).set("x-test-user", "admin-a");
  const body = { purchaseOrderId: "po-a", storeId: "store-a", receivedDate: "2026-12-29", vendorInvoiceNumber: "INV-X", invoiceDate: "2026-12-28", items: [{ purchaseOrderItemId: "poi-cons", receivedNow: 2, acceptedQuantity: 1, rejectedQuantity: 0, rejectionReason: "" }] };
  await api("post", "/api/inventory/grn", "school-b").send(body).expect(400);
  await api("post", "/api/inventory/grn").send({ ...body, items: [{ ...body.items[0], receivedNow: 3 }] }).expect(400);
  await api("post", "/api/inventory/grn").send({ ...body, items: [{ ...body.items[0], acceptedQuantity: 0, rejectedQuantity: 2 }] }).expect(400);
});
