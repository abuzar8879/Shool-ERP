import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import { registerVendorRoutes } from "./vendors.js";

function createVendorDb() {
  const vendors = [];
  let nextId = 0;
  const matches = (row, where = {}) => Object.entries(where).every(([key, expected]) => {
    if (key === "OR") return expected.some((clause) => matches(row, clause));
    if (expected && typeof expected === "object" && Object.hasOwn(expected, "contains")) return String(row[key] || "").toLowerCase().includes(String(expected.contains).toLowerCase());
    return row[key] === expected;
  });
  return {
    vendors,
    vendor: {
      findFirst: async ({ where = {} }) => vendors.find((row) => matches(row, where)) || null,
      findUnique: async ({ where = {} }) => vendors.find((row) => matches(row, where)) || null,
      findMany: async ({ where = {}, skip = 0, take = 10 }) => vendors.filter((row) => matches(row, where)).sort((a, b) => a.name.localeCompare(b.name)).slice(skip, skip + take),
      count: async ({ where = {} }) => vendors.filter((row) => matches(row, where)).length,
      create: async ({ data }) => {
        if (vendors.some((row) => row.schoolId === data.schoolId && row.code.toUpperCase() === data.code.toUpperCase())) throw Object.assign(new Error("duplicate"), { code: "P2002" });
        const row = { id: `vendor-${++nextId}`, createdAt: new Date(), updatedAt: new Date(), ...data };
        vendors.push(row);
        return row;
      },
      update: async ({ where, data }) => {
        const row = vendors.find((candidate) => candidate.id === where.id);
        Object.assign(row, data, { updatedAt: new Date() });
        return row;
      },
    },
  };
}

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    const schoolId = req.get("x-test-school");
    if (!schoolId) return res.status(401).json({ error: "Sign in required." });
    req.auth = { id: `admin-${schoolId}`, schoolId, role: "SCHOOL_ADMIN" };
    next();
  });
  registerVendorRoutes(app, db);
  return app;
}

const validVendor = (values = {}) => ({
  name: "North Star Supplies", code: "NORTH-01", vendorType: "GOODS_SUPPLIER", contactPerson: "Riya Patel",
  mobile: "9876543210", alternateMobile: "", email: "sales@example.com", addressLine1: "12 Market Road",
  addressLine2: "", city: "Pune", state: "Maharashtra", pinCode: "411001", country: "India",
  gstNumber: "27ABCDE1234F1Z5", panNumber: "ABCDE1234F", website: "northstar.example.com",
  bankName: "Example Bank", bankAccountHolderName: "North Star Supplies", accountNumber: "1234567890",
  ifscCode: "HDFC0001234", remarks: "", isActive: true, ...values,
});

test("Vendor Management validates, searches, filters, paginates and scopes vendors by school", async () => {
  const db = createVendorDb();
  const app = createApp(db);
  await supertest(app).get("/api/inventory/vendors").expect(401);
  const school = (id) => Object.fromEntries(["get", "post", "patch"].map((method) => [method, (path) => supertest(app)[method](path).set("x-test-school", id)]));
  const own = school("school-a");
  const other = school("school-b");

  const created = (await own.post("/api/inventory/vendors").send(validVendor()).expect(201)).body;
  assert.equal(created.mobile, "9876543210");
  assert.equal(created.vendorType, "GOODS_SUPPLIER");
  await own.post("/api/inventory/vendors").send(validVendor({ name: "Duplicate", code: "north-01" })).expect(409);
  await own.get(`/api/inventory/vendors/${created.id}`).expect(200);
  await other.get(`/api/inventory/vendors/${created.id}`).expect(404);

  await own.post("/api/inventory/vendors").send(validVendor({ name: "", code: "BAD" })).expect(400);
  await own.post("/api/inventory/vendors").send(validVendor({ code: "BAD-MOBILE", mobile: "12345" })).expect(400);
  await own.post("/api/inventory/vendors").send(validVendor({ code: "BAD-EMAIL", email: "bad-email" })).expect(400);
  await own.post("/api/inventory/vendors").send(validVendor({ code: "BAD-PIN", pinCode: "1234" })).expect(400);
  await own.post("/api/inventory/vendors").send(validVendor({ code: "BAD-GST", gstNumber: "notgst" })).expect(400);
  await own.post("/api/inventory/vendors").send(validVendor({ code: "BAD-PAN", panNumber: "wrong" })).expect(400);

  const updated = (await own.patch(`/api/inventory/vendors/${created.id}`).send(validVendor({ name: "North Star Updated", vendorType: "BOTH" })).expect(200)).body;
  assert.equal(updated.name, "North Star Updated");
  assert.equal(updated.vendorType, "BOTH");
  await own.patch(`/api/inventory/vendors/${created.id}/status`).send({ isActive: false }).expect(200);

  const searchResult = await own.get("/api/inventory/vendors?search=9876543210&status=INACTIVE&vendorType=BOTH&page=1&pageSize=1").expect(200);
  assert.equal(searchResult.body.total, 1);
  assert.equal(searchResult.body.items[0].id, created.id);
  await own.patch(`/api/inventory/vendors/${created.id}/status`).send({ isActive: true }).expect(200);
  assert.equal(db.vendors.length, 1);
});
