import test from "node:test";
import assert from "node:assert/strict";
import supertest from "supertest";
import { createApp } from "./app.js";

function createMemoryPrisma() {
  let presenter = null;
  return {
    presenterUser: {
      count: async () => presenter ? 1 : 0,
      create: async ({ data }) => {
        if (presenter) throw Object.assign(new Error("unique"), { code: "P2002" });
        presenter = { id: "presenter-1", isActive: true, ...data };
        return presenter;
      },
      findUnique: async ({ where }) => presenter?.username === where.username ? presenter : null,
    },
    school: { findMany: async () => [] },
  };
}

function createSetupMemoryPrisma() {
  const state = { presenters: [], schools: [], years: [], classes: [], sections: [], configs: [] };
  let nextId = 0;
  const id = () => `row-${++nextId}`;
  const prisma = {
    presenterUser: {
      count: async () => state.presenters.length,
      create: async ({ data }) => { const row = { id: id(), isActive: true, ...data }; state.presenters.push(row); return row; },
      findUnique: async ({ where }) => state.presenters.find((item) => item.username === where.username) || null,
    },
    school: {
      count: async () => state.schools.length,
      findUnique: async ({ where }) => state.schools.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.schools.find((item) => item.id === where.id) || null,
      findMany: async () => state.schools.filter((item) => item.isActive).map((school) => ({ ...school, years: state.years.filter((year) => year.schoolId === school.id && !year.isArchived), classes: state.classes.filter((item) => item.schoolId === school.id && !item.isArchived).map((item) => ({ ...item, sections: state.sections.filter((section) => section.classId === item.id && !section.isArchived) })) })),
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.schools.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.schools.find((item) => item.id === where.id), data),
    },
    academicYear: {
      findUnique: async ({ where }) => state.years.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.years.find((item) => item.id === where.id && item.schoolId === where.schoolId && !item.isArchived) || null,
      updateMany: async ({ where, data }) => { for (const row of state.years.filter((item) => item.schoolId === where.schoolId)) Object.assign(row, data); return { count: 1 }; },
      create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.years.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.years.find((item) => item.id === where.id), data),
    },
    schoolClass: {
      findUnique: async ({ where }) => state.classes.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.classes.find((item) => item.id === where.id && item.schoolId === where.schoolId && !item.isArchived) || null,
      create: async ({ data }) => { const row = { id: id(), isArchived: false, ...data }; state.classes.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.classes.find((item) => item.id === where.id), data),
    },
    section: {
      create: async ({ data }) => { const row = { id: id(), isArchived: false, ...data }; state.sections.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.sections.find((item) => item.id === where.id), data),
    },
    admissionConfig: {
      findFirst: async ({ where }) => state.configs.filter((item) => item.schoolId === where.schoolId && item.academicYearId === where.academicYearId && item.classId === where.classId && item.isActive).sort((a, b) => b.version - a.version)[0] || null,
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.configs.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.configs.find((item) => item.id === where.id), data),
    },
    $transaction: async (callback) => callback(prisma),
  };
  return prisma;
}

test("empty database offers one-time presenter setup and protects staff settings", async () => {
  const agent = supertest.agent(createApp({ prisma: createMemoryPrisma(), sessionSecret: "test-secret" }));
  const initial = await agent.get("/api/auth/state").expect(200);
  assert.deepEqual(initial.body, { setupRequired: true });
  await agent.get("/api/schools").expect(401);
  await agent.post("/api/auth/setup").send({ username: "demo-presenter", password: "presenter-pass-123" }).expect(201);
  await agent.get("/api/auth/me").expect(200).expect(({ body }) => assert.equal(body.username, "demo-presenter"));
  await agent.get("/api/schools").expect(200).expect(({ body }) => assert.deepEqual(body, []));
  await agent.post("/api/auth/setup").send({ username: "another-presenter", password: "presenter-pass-456" }).expect(409);
  await agent.delete("/api/auth/session").expect(204);
  await agent.get("/api/schools").expect(401);
});

test("presenter login rejects bad credentials and accepts the configured account", async () => {
  const agent = supertest.agent(createApp({ prisma: createMemoryPrisma(), sessionSecret: "test-secret" }));
  await agent.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  await agent.delete("/api/auth/session").expect(204);
  await agent.post("/api/auth/login").send({ username: "presenter", password: "wrong-password" }).expect(401);
  await agent.post("/api/auth/login").send({ username: "presenter", password: "presenter-password-123" }).expect(200);
  await agent.get("/api/auth/me").expect(200);
});

test("first-run setup validates input and is not available after the first account", async () => {
  const agent = supertest.agent(createApp({ prisma: createMemoryPrisma(), sessionSecret: "test-secret" }));
  await agent.post("/api/auth/setup").send({ username: "a", password: "short" }).expect(400);
  assert.deepEqual((await agent.get("/api/auth/state")).body, { setupRequired: true });
});

test("school setup persists an empty-start hierarchy and versioned admission rules", async () => {
  const agent = supertest.agent(createApp({ prisma: createSetupMemoryPrisma(), sessionSecret: "test-secret" }));
  await agent.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  assert.deepEqual((await agent.get("/api/schools")).body, []);
  const school = (await agent.post("/api/schools").send({ name: "Example School", slug: "example-school" }).expect(201)).body;
  const year = (await agent.post(`/api/schools/${school.id}/years`).send({ name: "2026–2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await agent.post(`/api/schools/${school.id}/classes`).send({ name: "Class 6", sortOrder: 1 }).expect(201)).body;
  const section = (await agent.post(`/api/classes/${schoolClass.id}/sections`).send({ name: "Section A", seatLimit: 24 }).expect(201)).body;
  const rules = { requiredFields: ["Previous school"], documentTypes: ["Birth certificate"], entranceExamEnabled: true, examMaximumScore: 100, interviewEnabled: true, interviewRequired: false, admissionFee: 5000 };
  await agent.put(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).send(rules).expect(201);
  const saved = await agent.get(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).expect(200);
  assert.deepEqual(saved.body.requiredFields, rules.requiredFields);
  assert.equal(Number(saved.body.admissionFee), 5000);
  await agent.put(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).send({ ...rules, admissionFee: 7500 }).expect(200);
  await agent.patch(`/api/sections/${section.id}/archive`).send({}).expect(200);
  await agent.patch(`/api/classes/${schoolClass.id}/archive`).send({}).expect(200);
  await agent.patch(`/api/years/${year.id}/archive`).send({}).expect(200);
});
