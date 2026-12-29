import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import { registerInventoryRoutes } from "./inventory.js";

function createInventoryDb() {
  const state = { categories: [], units: [], stores: [], items: [] };
  let nextId = 0;
  const matches = (row, where = {}) => Object.entries(where).every(([key, expected]) => {
    if (key === "OR") return expected.some((clause) => matches(row, clause));
    if (expected && typeof expected === "object" && Object.hasOwn(expected, "contains")) return String(row[key] || "").toLowerCase().includes(String(expected.contains).toLowerCase());
    return row[key] === expected;
  });
  const delegate = (bucket, enrich = (row) => row) => ({
    findFirst: async ({ where = {} }) => {
      const row = state[bucket].find((candidate) => matches(candidate, where));
      return row ? enrich(row) : null;
    },
    findUnique: async ({ where = {} }) => {
      const row = state[bucket].find((candidate) => matches(candidate, where));
      return row ? enrich(row) : null;
    },
    findMany: async ({ where = {}, skip = 0, take = 100 } = {}) => state[bucket].filter((row) => matches(row, where)).sort((a, b) => a.name.localeCompare(b.name)).slice(skip, skip + take).map(enrich),
    count: async ({ where = {} } = {}) => state[bucket].filter((row) => matches(row, where)).length,
    create: async ({ data }) => {
      if (state[bucket].some((row) => row.schoolId === data.schoolId && row.code === data.code)) throw Object.assign(new Error("duplicate"), { code: "P2002" });
      const row = { id: `inventory-${++nextId}`, createdAt: new Date(), updatedAt: new Date(), ...data };
      state[bucket].push(row);
      return enrich(row);
    },
    update: async ({ where, data }) => {
      const row = state[bucket].find((candidate) => candidate.id === where.id);
      Object.assign(row, data, { updatedAt: new Date() });
      return enrich(row);
    },
  });
  const db = {
    inventoryCategory: delegate("categories"),
    inventoryUnit: delegate("units"),
    inventoryStore: delegate("stores"),
    inventoryItem: null,
  };
  db.inventoryItem = delegate("items", (row) => ({
    ...row,
    category: state.categories.find((candidate) => candidate.id === row.categoryId) || null,
    unit: state.units.find((candidate) => candidate.id === row.unitId) || null,
    defaultStore: state.stores.find((candidate) => candidate.id === row.defaultStoreId) || null,
  }));
  return { db, state };
}

function createInventoryApp(db) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    const schoolId = req.get("x-test-school");
    if (!schoolId) return res.status(401).json({ error: "Sign in required." });
    req.auth = { id: `user-${schoolId}`, schoolId, role: "SCHOOL_ADMIN" };
    next();
  });
  registerInventoryRoutes(app, db);
  return app;
}

test("inventory masters enforce authentication, school ownership, duplicate codes, validation and item dropdown scope", async () => {
  const { db, state } = createInventoryDb();
  const app = createInventoryApp(db);
  await supertest(app).get("/api/inventory/categories").expect(401);

  const school = (id) => Object.fromEntries(["get", "post", "patch", "delete"].map((method) => [method, (path) => supertest(app)[method](path).set("x-test-school", id)]));
  const schoolA = school("school-a");
  const schoolB = school("school-b");
  const category = (await schoolA.post("/api/inventory/categories").send({ name: "Stationery", code: "STAT" }).expect(201)).body;
  await schoolA.post("/api/inventory/categories").send({ name: "Different Name", code: "STAT" }).expect(409);
  await schoolA.get(`/api/inventory/categories/${category.id}`).expect(200);
  const editedCategory = (await schoolA.patch(`/api/inventory/categories/${category.id}`).send({ name: "Stationery and Supplies", code: "STAT", isActive: true }).expect(200)).body;
  assert.equal(editedCategory.name, "Stationery and Supplies");
  const unit = (await schoolA.post("/api/inventory/units").send({ name: "Pieces", code: "PCS" }).expect(201)).body;
  await schoolA.get(`/api/inventory/units/${unit.id}`).expect(200);
  await schoolA.patch(`/api/inventory/units/${unit.id}`).send({ name: "Piece", code: "PCS", isActive: true }).expect(200);
  const store = (await schoolA.post("/api/inventory/stores").send({ name: "Main Store", code: "MAIN", responsiblePerson: "Office Manager" }).expect(201)).body;
  await schoolA.get(`/api/inventory/stores/${store.id}`).expect(200);
  await schoolA.patch(`/api/inventory/stores/${store.id}`).send({ name: "Main Store", code: "MAIN", responsiblePerson: "Store Manager", isActive: true }).expect(200);

  const createItem = await schoolA.post("/api/inventory/items").send({
    name: "Notebook", code: "NOTEBOOK", categoryId: category.id, itemType: "CONSUMABLE", unitId: unit.id,
    minimumStockLevel: 0, reorderLevel: 2, defaultStoreId: store.id,
  });
  assert.equal(createItem.status, 201, JSON.stringify(createItem.body));
  const item = createItem.body;
  assert.equal(item.category.name, "Stationery and Supplies");
  assert.equal(item.unit.code, "PCS");
  assert.equal(item.defaultStore.name, "Main Store");
  assert.equal(item.minimumStockLevel, 0);
  assert.equal((await schoolA.get("/api/inventory/items?search=note&itemType=CONSUMABLE").expect(200)).body.total, 1);
  await schoolA.get(`/api/inventory/items/${item.id}`).expect(200);
  const editedItem = (await schoolA.patch(`/api/inventory/items/${item.id}`).send({
    name: "Notebook", code: "NOTEBOOK", categoryId: category.id, itemType: "FIXED_ASSET", unitId: unit.id,
    minimumStockLevel: 0, reorderLevel: 3, defaultStoreId: store.id, isActive: true,
  }).expect(200)).body;
  assert.equal(editedItem.itemType, "FIXED_ASSET");
  assert.equal(editedItem.reorderLevel, 3);
  await schoolA.post("/api/inventory/items").send({ name: "Broken", code: "BROKEN", categoryId: category.id, itemType: "CONSUMABLE", unitId: unit.id, minimumStockLevel: -1 }).expect(400);
  await schoolA.patch(`/api/inventory/items/${item.id}/status`).send({ isActive: false }).expect(200);
  await schoolB.get(`/api/inventory/categories/${category.id}`).expect(404);
  await schoolA.patch(`/api/inventory/categories/${category.id}/status`).send({ isActive: false }).expect(200);
  const result = await schoolA.post("/api/inventory/items").send({ name: "Pencil", code: "PENCIL", categoryId: category.id, itemType: "CONSUMABLE", unitId: unit.id }).expect(400);
  assert.match(result.body.error, /active category/i);
  await schoolA.delete(`/api/inventory/categories/${category.id}`).expect(404);
  assert.equal(state.items.length, 1);
});
