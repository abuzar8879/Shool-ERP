import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import { registerInventoryRoutes } from "./inventory.js";
import { registerPurchaseRequisitionRoutes } from "./purchaseRequisitions.js";

function createDb() {
  const state = {
    departments: [], requisitions: [], requisitionItems: [],
    inventoryItems: [
      { id: "item-a", schoolId: "school-a", name: "Notebook", code: "NOTE", unitId: "unit-a", isActive: true, unit: { id: "unit-a", schoolId: "school-a", name: "Pieces", code: "PCS" } },
      { id: "item-b", schoolId: "school-a", name: "Chair", code: "CHAIR", unitId: "unit-a", isActive: true, unit: { id: "unit-a", schoolId: "school-a", name: "Pieces", code: "PCS" } },
      { id: "foreign-item", schoolId: "school-b", name: "Foreign Item", code: "F", unitId: "unit-b", isActive: true, unit: { id: "unit-b", schoolId: "school-b", name: "Each", code: "EA" } },
    ],
    academicYears: [{ id: "year-a", schoolId: "school-a", name: "2026-2027", isArchived: false, isActive: true }],
  };
  let nextId = 0;
  const users = new Map([["admin-a", { id: "admin-a", username: "admin-a" }], ["admin-b", { id: "admin-b", username: "admin-b" }]]);
  const matches = (row, where = {}) => Object.entries(where).every(([key, expected]) => {
    if (key === "OR") return expected.some((clause) => matches(row, clause));
    const actual = row[key];
    if (expected && typeof expected === "object" && !(expected instanceof Date)) {
      if (Object.hasOwn(expected, "contains") && !String(actual ?? "").toLowerCase().includes(String(expected.contains).toLowerCase())) return false;
      if (Object.hasOwn(expected, "gte") && new Date(actual) < new Date(expected.gte)) return false;
      if (Object.hasOwn(expected, "lte") && new Date(actual) > new Date(expected.lte)) return false;
      return true;
    }
    return actual === expected;
  });
  const departmentDelegate = {
    findFirst: async ({ where = {} }) => state.departments.find((row) => matches(row, where)) || null,
    findUnique: async ({ where = {} }) => state.departments.find((row) => matches(row, where)) || null,
    findMany: async ({ where = {}, skip = 0, take = 100 } = {}) => state.departments.filter((row) => matches(row, where)).sort((a, b) => a.name.localeCompare(b.name)).slice(skip, skip + take),
    count: async ({ where = {} } = {}) => state.departments.filter((row) => matches(row, where)).length,
    create: async ({ data }) => {
      if (state.departments.some((row) => row.schoolId === data.schoolId && row.code === data.code)) throw Object.assign(new Error("duplicate"), { code: "P2002" });
      const row = { id: `department-${++nextId}`, isActive: true, createdAt: new Date(), updatedAt: new Date(), ...data };
      state.departments.push(row);
      return row;
    },
    update: async ({ where, data }) => {
      const row = state.departments.find((entry) => entry.id === where.id);
      Object.assign(row, data, { updatedAt: new Date() });
      return row;
    },
  };
  const requestUser = (id) => users.get(id) || { id, username: id };
  const enrich = (row) => row ? ({
    ...row,
    department: state.departments.find((department) => department.id === row.departmentId) || null,
    academicYear: state.academicYears.find((year) => year.id === row.academicYearId) || null,
    requestedBy: requestUser(row.requestedById),
    createdBy: requestUser(row.createdById),
    updatedBy: row.updatedById ? requestUser(row.updatedById) : null,
    submittedBy: row.submittedById ? requestUser(row.submittedById) : null,
    approvedBy: row.approvedById ? requestUser(row.approvedById) : null,
    rejectedBy: row.rejectedById ? requestUser(row.rejectedById) : null,
    cancelledBy: row.cancelledById ? requestUser(row.cancelledById) : null,
    items: state.requisitionItems.filter((item) => item.requisitionId === row.id),
  }) : null;
  const requisitionDelegate = {
    findFirst: async ({ where = {} }) => enrich(state.requisitions.find((row) => matches(row, where)) || null),
    findMany: async ({ where = {}, skip = 0, take = 10 } = {}) => state.requisitions.filter((row) => matches(row, where)).sort((a, b) => new Date(b.requisitionDate) - new Date(a.requisitionDate)).slice(skip, skip + take).map(enrich),
    count: async ({ where = {} } = {}) => state.requisitions.filter((row) => matches(row, where)).length,
    create: async ({ data }) => {
      const { items, ...plain } = data;
      const row = { id: `requisition-${++nextId}`, createdAt: new Date(), updatedAt: new Date(), ...plain };
      state.requisitions.push(row);
      for (const item of items.create) state.requisitionItems.push({ id: `line-${++nextId}`, requisitionId: row.id, ...item });
      return enrich(row);
    },
    update: async ({ where, data }) => {
      const row = state.requisitions.find((entry) => entry.id === where.id);
      const { items, ...plain } = data;
      Object.assign(row, plain, { updatedAt: new Date() });
      if (items) {
        state.requisitionItems = state.requisitionItems.filter((item) => item.requisitionId !== row.id);
        for (const item of items.create) state.requisitionItems.push({ id: `line-${++nextId}`, requisitionId: row.id, ...item });
      }
      return enrich(row);
    },
    updateMany: async ({ where, data }) => {
      const row = state.requisitions.find((entry) => matches(entry, where));
      if (!row) return { count: 0 };
      Object.assign(row, data, { updatedAt: new Date() });
      return { count: 1 };
    },
  };
  const db = {
    department: departmentDelegate,
    purchaseRequisition: requisitionDelegate,
    inventoryItem: {
      findFirst: async ({ where = {}, include = {} }) => state.inventoryItems.find((row) => matches(row, where)) || null,
      findMany: async ({ where = {} }) => state.inventoryItems.filter((row) => matches(row, where)),
    },
    academicYear: {
      findFirst: async ({ where = {} }) => state.academicYears.find((row) => matches(row, where)) || null,
      findMany: async ({ where = {} }) => state.academicYears.filter((row) => matches(row, where)),
    },
  };
  db.$transaction = async (callback) => callback(db);
  return { db, state };
}

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    const schoolId = req.get("x-test-school");
    const id = req.get("x-test-user");
    if (!schoolId || !id) return res.status(401).json({ error: "Sign in required." });
    req.auth = { id, username: id, schoolId, role: req.get("x-test-role") || "SCHOOL_ADMIN" };
    next();
  });
  registerInventoryRoutes(app, db);
  registerPurchaseRequisitionRoutes(app, db);
  return app;
}

const requestBody = (departmentId, overrides = {}) => ({
  requisitionDate: "2026-12-29", departmentId, requiredDate: "2027-01-15",
  purpose: "Prepare classroom materials", academicYearId: "year-a", remarks: "",
  items: [{ itemId: "item-a", quantity: 12, note: "For Term 2" }],
  ...overrides,
});

test("Department Master and Purchase Requisition enforce validation, workflow, audit, ownership and allow self-approval", async () => {
  const { db, state } = createDb();
  const app = createApp(db);
  await supertest(app).get("/api/inventory/requisitions").expect(401);
  const as = (schoolId, userId, role = "SCHOOL_ADMIN") => {
    const methods = ["get", "post", "patch"];
    return Object.fromEntries(methods.map((method) => [method, (path) => supertest(app)[method](path).set("x-test-school", schoolId).set("x-test-user", userId).set("x-test-role", role)]));
  };
  const adminA = as("school-a", "admin-a");
  const adminB = as("school-a", "admin-b");
  const parent = as("school-a", "parent-c", "PARENT_STUDENT");
  const otherSchool = as("school-b", "admin-b");

  const department = (await adminA.post("/api/inventory/departments").send({ name: "Science", code: "SCI" }).expect(201)).body;
  await adminA.post("/api/inventory/departments").send({ name: "Science Duplicate", code: "SCI" }).expect(409);
  await adminA.get("/api/inventory/departments?search=sci&status=ACTIVE").expect(200);
  await adminA.patch(`/api/inventory/departments/${department.id}`).send({ name: "Science Department", code: "SCI", isActive: true }).expect(200);
  await otherSchool.get(`/api/inventory/departments/${department.id}`).expect(404);
  state.inventoryItems.find((item) => item.id === "item-b").isActive = false;
  const options = (await adminA.get("/api/inventory/requisitions/options").expect(200)).body;
  assert.equal(options.items.length, 1);
  assert.equal(options.departments[0].name, "Science Department");
  assert.equal(options.items[0].unitCode, "PCS");

  const savedDraft = (await adminA.post("/api/inventory/requisitions").send(requestBody(department.id)).expect(201)).body;
  assert.match(savedDraft.requisitionNumber, /^PR-\d{8}-[A-F0-9]{8}$/);
  assert.equal(savedDraft.status, "DRAFT");
  assert.equal(savedDraft.items[0].unitCodeSnapshot, "PCS");
  assert.equal(savedDraft.items[0].quantity, 12);
  await adminA.patch(`/api/inventory/requisitions/${savedDraft.id}`).send(requestBody(department.id, { items: [{ itemId: "item-a", quantity: 18, note: "" }] })).expect(200);
  await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { departmentId: "" })).expect(400);
  await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { purpose: "   " })).expect(400);
  await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { items: [{ itemId: "item-a", quantity: 2 }, { itemId: "item-a", quantity: 4 }] })).expect(400);
  await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { items: [{ itemId: "item-a", quantity: 0 }] })).expect(400);
  await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { items: [{ itemId: "foreign-item", quantity: 1 }] })).expect(400);
  await otherSchool.post("/api/inventory/requisitions").send(requestBody(department.id)).expect(400);

  const selfApproval = (await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { submit: true })).expect(201)).body;
  assert.equal(selfApproval.canReview, true);
  const selfApproved = (await adminA.post(`/api/inventory/requisitions/${selfApproval.id}/approve`).send({}).expect(200)).body;
  assert.equal(selfApproved.status, "APPROVED");
  assert.equal(selfApproved.approvedById, "admin-a");
  assert.ok(selfApproved.approvedAt);
  await parent.post(`/api/inventory/requisitions/${selfApproval.id}/approve`).send({}).expect(403);
  const selfReject = (await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { submit: true })).expect(201)).body;
  await adminA.post(`/api/inventory/requisitions/${selfReject.id}/reject`).send({ reason: "No" }).expect(403);
  await adminB.post(`/api/inventory/requisitions/${selfReject.id}/reject`).send({ reason: "" }).expect(400);
  const rejected = (await adminB.post(`/api/inventory/requisitions/${selfReject.id}/reject`).send({ reason: "Need updated quantities." }).expect(200)).body;
  assert.equal(rejected.status, "REJECTED");
  assert.equal(rejected.rejectedById, "admin-b");
  assert.ok(rejected.rejectedAt);
  assert.equal(rejected.rejectionReason, "Need updated quantities.");
  await adminA.patch(`/api/inventory/requisitions/${selfReject.id}`).send(requestBody(department.id)).expect(409);

  const approvedRequest = (await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { submit: true })).expect(201)).body;
  const approved = (await adminA.post(`/api/inventory/requisitions/${approvedRequest.id}/approve`).send({}).expect(200)).body;
  assert.equal(approved.status, "APPROVED");
  assert.equal(approved.approvedById, "admin-a");
  assert.ok(approved.approvedAt);
  const cancelDraft = (await adminA.post("/api/inventory/requisitions").send(requestBody(department.id)).expect(201)).body;
  const cancelled = (await adminA.post(`/api/inventory/requisitions/${cancelDraft.id}/cancel`).send({}).expect(200)).body;
  assert.equal(cancelled.status, "CANCELLED");
  assert.equal(cancelled.cancelledById, "admin-a");
  const cancelSubmitted = (await adminA.post("/api/inventory/requisitions").send(requestBody(department.id, { submit: true })).expect(201)).body;
  const cancelledSubmitted = (await adminB.post(`/api/inventory/requisitions/${cancelSubmitted.id}/cancel`).send({}).expect(200)).body;
  assert.equal(cancelledSubmitted.status, "CANCELLED");
  assert.equal(cancelledSubmitted.cancelledById, "admin-b");
  const dateFiltered = await adminB.get(`/api/inventory/requisitions?fromDate=2026-12-29&toDate=2026-12-29&departmentId=${department.id}&status=APPROVED&requisitionNumber=${approvedRequest.requisitionNumber}`).expect(200);
  assert.equal(dateFiltered.body.total, 1);
  await adminB.get("/api/inventory/requisitions?fromDate=2027-01-01&toDate=2026-12-01").expect(400);
  await adminA.patch(`/api/inventory/departments/${department.id}/status`).send({ isActive: false }).expect(200);
  await adminA.post("/api/inventory/requisitions").send(requestBody(department.id)).expect(400);
  assert.equal(state.inventoryItems.find((item) => item.id === "item-a").isActive, true);
  assert.equal(state.requisitions.length, 6);
});
