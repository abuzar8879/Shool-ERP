import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import { registerInventoryOperationRoutes } from "./inventoryOperations.js";

function stockApp() {
  const state = { approvals: [], ledger: [] };
  let nextId = 0;
  const item = { id: "item-a", schoolId: "school-a", isActive: true, itemType: "CONSUMABLE" };
  const store = { id: "store-a", schoolId: "school-a", isActive: true };
  const db = {
    inventoryItem: { findFirst: async ({ where }) => where.id === item.id && where.schoolId === item.schoolId ? item : null },
    inventoryStore: { findFirst: async ({ where }) => where.id === store.id && where.schoolId === store.schoolId ? store : null },
    inventoryStockApproval: {
      findFirst: async ({ where }) => state.approvals.find((row) => row.id === where.id && row.schoolId === where.schoolId && (!where.status || row.status === where.status)) || null,
      findMany: async ({ where }) => state.approvals.filter((row) => row.schoolId === where.schoolId),
      create: async ({ data }) => { const row = { id: `approval-${++nextId}`, createdAt: new Date(), ...data, quantity: { toNumber: () => data.quantity } }; state.approvals.push(row); return row; },
      updateMany: async ({ where, data }) => { const row = state.approvals.find((entry) => entry.id === where.id && entry.schoolId === where.schoolId && entry.status === where.status); if (!row) return { count: 0 }; Object.assign(row, data); return { count: 1 }; },
    },
    inventoryStockLedger: {
      findMany: async ({ where }) => state.ledger.filter((row) => row.schoolId === where.schoolId && (!where.inventoryItemId || row.inventoryItemId === where.inventoryItemId) && (!where.storeId || row.storeId === where.storeId)),
      findFirst: async ({ where }) => state.ledger.find((row) => row.schoolId === where.schoolId && row.openingKey === where.openingKey) || null,
      create: async ({ data }) => { const row = { id: `ledger-${++nextId}`, ...data }; state.ledger.push(row); return row; },
    },
    $transaction: async (callback) => callback(db),
  };
  const app = express(); app.use(express.json());
  app.use((req, res, next) => { req.auth = { id: "admin-a", username: "admin-a", schoolId: "school-a", role: req.get("x-test-role") || "SCHOOL_ADMIN" }; next(); });
  registerInventoryOperationRoutes(app, db);
  return { app, state };
}

test("School Admin can approve their own opening stock and adjustment requests with audit fields", async () => {
  const { app, state } = stockApp();
  const request = (type, quantity = 7) => supertest(app).post("/api/inventory/stock/approvals").send({ requestType: type, inventoryItemId: "item-a", storeId: "store-a", direction: "IN", quantity, reason: `${type.toLowerCase()} stock entry` });
  for (const type of ["OPENING", "ADJUSTMENT"]) {
    const created = (await request(type).expect(201)).body;
    const approved = (await supertest(app).post(`/api/inventory/stock/approvals/${created.id}/approve`).send({}).expect(200)).body;
    assert.equal(approved.status, "APPROVED");
    assert.equal(approved.createdById, "admin-a");
    assert.equal(approved.reviewedById, "admin-a");
    assert.ok(approved.reviewedAt);
  }
  assert.equal(state.ledger.length, 2);
  assert.ok(state.ledger.every((row) => row.createdById === "admin-a"));
});

test("dashboard purchase and stock movement chart totals reconcile with the matching reports", async () => {
  const schoolId = "school-a";
  const item = { id: "item-a", schoolId, name: "Paper", categoryId: "cat-a", itemType: "CONSUMABLE", isActive: true, minimumStockLevel: 3, reorderLevel: 4, unit: { code: "PCS" }, category: { name: "Stationery" } };
  const store = { id: "store-a", schoolId, name: "Main Store", isActive: true };
  const ledger = [
    { id: "in-a", schoolId, inventoryItemId: item.id, storeId: store.id, direction: "IN", movementType: "GRN_INWARD", quantity: 5, unitCost: 10, createdAt: new Date("2026-06-02T12:00:00Z"), inventoryItem: item },
    { id: "out-a", schoolId, inventoryItemId: item.id, storeId: store.id, direction: "OUT", movementType: "CONSUMABLE_ISSUE", quantity: 2, unitCost: 10, createdAt: new Date("2026-07-02T12:00:00Z"), inventoryItem: item },
    { id: "out-old", schoolId, inventoryItemId: item.id, storeId: store.id, direction: "OUT", movementType: "CONSUMABLE_ISSUE", quantity: 1, unitCost: 10, createdAt: new Date("2025-06-02T12:00:00Z"), inventoryItem: item },
  ];
  const orders = [
    { id: "po-a", schoolId, orderDate: new Date("2026-06-01T00:00:00Z"), grandTotal: 100, status: "APPROVED", vendorId: "vendor-a", vendor: { id: "vendor-a", name: "School Supplier" } },
    { id: "po-b", schoolId, orderDate: new Date("2027-01-31T00:00:00Z"), grandTotal: 200, status: "APPROVED", vendorId: "vendor-a", vendor: { id: "vendor-a", name: "School Supplier" } },
    { id: "po-old", schoolId, orderDate: new Date("2025-06-01T00:00:00Z"), grandTotal: 50, status: "APPROVED", vendorId: "vendor-a", vendor: { id: "vendor-a", name: "School Supplier" } },
  ];
  const inRange = (date, range) => !range || ((!range.gte || date >= range.gte) && (!range.lt || date < range.lt) && (!range.lte || date <= range.lte));
  const db = {
    inventoryItem: { count: async () => 1, findMany: async ({ where = {} } = {}) => where.id?.in ? [item].filter((row) => where.id.in.includes(row.id)) : [item] },
    inventoryStore: { findMany: async ({ where = {} } = {}) => where.id?.in ? [store].filter((row) => where.id.in.includes(row.id)) : [store] },
    inventoryCategory: { findMany: async () => [{ id: "cat-a", name: "Stationery" }] },
    inventoryStockLedger: { findMany: async ({ where = {} } = {}) => ledger.filter((row) => row.schoolId === where.schoolId && (!where.inventoryItemId || row.inventoryItemId === where.inventoryItemId) && (!where.storeId || row.storeId === where.storeId) && inRange(row.createdAt, where.createdAt)) },
    inventoryAsset: { count: async () => 1, groupBy: async () => [{ status: "IN_STORE", _count: { _all: 1 } }] },
    inventoryConsumableIssue: { findMany: async ({ where = {} } = {}) => [{ issuedAt: new Date("2026-07-02T12:00:00Z"), quantity: 2, departmentId: "dept-a", inventoryItemId: "item-a" }].filter((row) => inRange(row.issuedAt, where.issuedAt)) },
    department: { findMany: async () => [{ id: "dept-a", name: "Science" }] },
    purchaseRequisition: { count: async () => 0 },
    purchaseOrder: {
      count: async () => 0,
      findMany: async ({ where = {} } = {}) => orders.filter((row) => row.schoolId === where.schoolId && inRange(row.orderDate, where.orderDate)),
    },
    goodsReceipt: { findMany: async () => [] },
  };
  const app = express(); app.use(express.json()); app.use((req, res, next) => { req.auth = { id: "admin-a", schoolId, role: "SCHOOL_ADMIN" }; next(); }); registerInventoryOperationRoutes(app, db);
  const dashboard = (await supertest(app).get("/api/inventory/dashboard?financialYear=2026-2027").expect(200)).body;
  const purchaseReport = (await supertest(app).get("/api/inventory/reports/purchase?fromDate=2026-04-01&toDate=2027-03-31").expect(200)).body;
  const stockReport = (await supertest(app).get("/api/inventory/reports/stock?fromDate=2026-04-01&toDate=2027-03-31").expect(200)).body;
  const consumptionReport = (await supertest(app).get("/api/inventory/reports/consumption?fromDate=2026-04-01&toDate=2027-03-31").expect(200)).body;
  assert.equal(dashboard.monthlyPurchases.reduce((sum, row) => sum + row.amount, 0), purchaseReport.total);
  assert.equal(dashboard.monthlyStockMovement.reduce((sum, row) => sum + row.received - row.issued, 0), stockReport.totalQuantity);
  assert.equal(dashboard.topConsumedItems.reduce((sum, row) => sum + row.quantity, 0), consumptionReport.totalQuantity);
  assert.equal(dashboard.departmentUsage.reduce((sum, row) => sum + row.quantity, 0), consumptionReport.totalQuantity);
  assert.equal(dashboard.stockByStore[0].quantity, 2);
  assert.equal(dashboard.topConsumedItems[0].quantity, 2);
});
