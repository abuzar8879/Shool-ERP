import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import { registerPurchaseOrderRoutes } from "./purchaseOrders.js";

function createDb() {
  const state = {
    vendors: [{ id: "vendor-a", schoolId: "school-a", name: "School Supply Co", code: "SUP", vendorType: "GOODS_SUPPLIER", isActive: true }, { id: "service-a", schoolId: "school-a", name: "Repair Co", code: "REP", vendorType: "SERVICE_PROVIDER", isActive: true }],
    stores: [{ id: "store-a", schoolId: "school-a", name: "Main Store", code: "MAIN", isActive: true }],
    requisitions: [{ id: "req-a", schoolId: "school-a", requisitionNumber: "PR-1", status: "APPROVED", requisitionDate: new Date("2026-12-29T00:00:00Z"), department: { name: "Science" }, items: [{ id: "req-line-a", schoolId: "school-a", itemNameSnapshot: "Microscope", itemCodeSnapshot: "MIC", unitNameSnapshot: "Pieces", unitCodeSnapshot: "PCS", quantity: 10 }] }],
    orders: [], receipts: [],
  };
  let next = 0;
  const matches = (row, where = {}) => Object.entries(where).every(([key, value]) => {
    if (key === "status" && value && typeof value === "object" && value.notIn) return !value.notIn.includes(row.status);
    if (key === "vendorType" && value && typeof value === "object" && value.in) return value.in.includes(row.vendorType);
    if (value && typeof value === "object" && value.contains !== undefined) return String(row[key] || "").includes(value.contains);
    return row[key] === value;
  });
  const withItems = (row) => row ? ({ ...row, items: row.items || [], vendor: state.vendors.find((vendor) => vendor.id === row.vendorId) || null, deliveryStore: state.stores.find((store) => store.id === row.deliveryStoreId) || null, requisition: state.requisitions.find((requisition) => requisition.id === row.requisitionId) || null }) : null;
  const db = {
    vendor: {
      findFirst: async ({ where }) => state.vendors.find((row) => matches(row, where)) || null,
      findMany: async ({ where = {} }) => state.vendors.filter((row) => matches(row, where)),
    },
    inventoryStore: {
      findFirst: async ({ where }) => state.stores.find((row) => matches(row, where)) || null,
      findMany: async ({ where = {} }) => state.stores.filter((row) => matches(row, where)),
    },
    purchaseRequisition: {
      findFirst: async ({ where }) => state.requisitions.find((row) => matches(row, where)) || null,
      findMany: async ({ where = {} }) => state.requisitions.filter((row) => matches(row, where)),
    },
    purchaseOrder: {
      findMany: async ({ where = {}, skip = 0, take = 100 } = {}) => state.orders.filter((row) => matches(row, where)).slice(skip, skip + take).map(withItems),
      findFirst: async ({ where = {} }) => withItems(state.orders.find((row) => matches(row, where)) || null),
      count: async ({ where = {} }) => state.orders.filter((row) => matches(row, where)).length,
      create: async ({ data }) => {
        const { items, ...plain } = data;
        const row = { id: `po-${++next}`, createdAt: new Date(), updatedAt: new Date(), ...plain, items: (items?.create || []).map((item) => ({ id: `line-${++next}`, ...item })) };
        state.orders.push(row);
        return withItems(row);
      },
      update: async ({ where, data }) => {
        const row = state.orders.find((entry) => entry.id === where.id);
        const { items, ...plain } = data;
        Object.assign(row, plain, { updatedAt: new Date() });
        if (items) row.items = items.create.map((item) => ({ id: `line-${++next}`, ...item }));
        return withItems(row);
      },
      updateMany: async ({ where, data }) => {
        const row = state.orders.find((entry) => matches(entry, where));
        if (!row) return { count: 0 };
        Object.assign(row, data, { updatedAt: new Date() });
        return { count: 1 };
      },
    },
    goodsReceipt: { count: async ({ where = {} }) => state.receipts.filter((row) => matches(row, where)).length },
    $transaction: async (callback) => callback(db),
  };
  return { db, state };
}

function createApp(db) {
  const app = express(); app.use(express.json());
  app.use((req, res, next) => {
    const schoolId = req.get("x-test-school"); const id = req.get("x-test-user");
    if (!schoolId || !id) return res.status(401).json({ error: "Sign in required." });
    req.auth = { id, username: id, schoolId, role: req.get("x-test-role") || "SCHOOL_ADMIN" }; next();
  });
  registerPurchaseOrderRoutes(app, db); return app;
}

test("Purchase Orders calculate totals, reserve split requisition quantities, allow self-approval and enforce ownership", async () => {
  const { db, state } = createDb(); const app = createApp(db);
  const as = (schoolId, userId, role = "SCHOOL_ADMIN") => (method, path) => supertest(app)[method](path).set("x-test-school", schoolId).set("x-test-user", userId).set("x-test-role", role);
  const adminA = as("school-a", "admin-a"); const adminB = as("school-a", "admin-b"); const otherSchool = as("school-b", "admin-x");
  const options = (await adminA("get", "/api/inventory/purchase-orders/options").expect(200)).body;
  assert.equal(options.vendors.length, 1);
  assert.equal(options.requisitions[0].items[0].remainingQuantity, 10);
  const payload = (quantity) => ({ requisitionId: "req-a", vendorId: "vendor-a", orderDate: "2026-12-29", expectedDeliveryDate: "2027-01-05", deliveryStoreId: "store-a", items: [{ requisitionItemId: "req-line-a", quantity, rate: 100, taxPercent: 18 }] });
  const first = (await adminA("post", "/api/inventory/purchase-orders").send(payload(6)).expect(201)).body;
  assert.equal(first.subtotal, 600); assert.equal(first.taxTotal, 108); assert.equal(first.grandTotal, 708); assert.equal(first.status, "DRAFT");
  const second = (await adminA("post", "/api/inventory/purchase-orders").send(payload(4)).expect(201)).body;
  await adminA("post", "/api/inventory/purchase-orders").send(payload(0.001)).expect(400);
  await otherSchool("get", `/api/inventory/purchase-orders/${first.id}`).expect(404);
  await adminA("post", `/api/inventory/purchase-orders/${first.id}/submit`).send({}).expect(200);
  const approved = (await adminA("post", `/api/inventory/purchase-orders/${first.id}/approve`).send({}).expect(200)).body;
  assert.equal(approved.approvedById, "admin-a"); assert.ok(approved.approvedAt);
  await adminA("post", `/api/inventory/purchase-orders/${second.id}/submit`).send({}).expect(200);
  await adminB("post", `/api/inventory/purchase-orders/${second.id}/reject`).send({}).expect(400);
  await adminB("post", `/api/inventory/purchase-orders/${second.id}/reject`).send({ reason: "Vendor quote expired." }).expect(200);
  const availAfterReject = (await adminA("get", "/api/inventory/purchase-orders/options").expect(200)).body;
  assert.equal(availAfterReject.requisitions[0].items[0].remainingQuantity, 4);
  await adminB("post", `/api/inventory/purchase-orders/${first.id}/cancel`).send({}).expect(400);
  const cancelled = (await adminB("post", `/api/inventory/purchase-orders/${first.id}/cancel`).send({ reason: "Budget revision." }).expect(200)).body;
  assert.equal(cancelled.status, "CANCELLED");
  const released = (await adminA("get", "/api/inventory/purchase-orders/options").expect(200)).body;
  assert.equal(released.requisitions[0].items[0].remainingQuantity, 10);
  assert.equal(state.orders.find((row) => row.id === first.id).cancelledById, "admin-b");
});
