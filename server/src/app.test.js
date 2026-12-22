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
  const state = { presenters: [], schools: [], years: [], classes: [], sections: [], configs: [], enquiries: [], followUps: [], applications: [], guardians: [], applicationGuardians: [], decisions: [], payments: [] };
  let nextId = 0;
  const id = () => `row-${++nextId}`;
  const matches = (row, where = {}) => Object.entries(where).every(([key, expected]) => {
    if (key === "OR") return expected.some((item) => matches(row, item));
    if (key === "followUps" && expected.some) return state.followUps.some((item) => item.enquiryId === row.id && matches(item, expected.some));
    const actual = row[key];
    if (expected && typeof expected === "object" && !(expected instanceof Date)) {
      if (Object.hasOwn(expected, "contains") && !String(actual ?? "").toLowerCase().includes(String(expected.contains).toLowerCase())) return false;
      if (Object.hasOwn(expected, "equals") && actual !== expected.equals) return false;
      if (Object.hasOwn(expected, "lte") && new Date(actual) > new Date(expected.lte)) return false;
      if (Object.hasOwn(expected, "in") && !expected.in.includes(actual)) return false;
      return true;
    }
    return actual === expected;
  });
  const withApplication = (row, include = {}) => {
    if (!row) return null;
    const result = { ...row };
    if (include.schoolClass) result.schoolClass = state.classes.find((item) => item.id === row.classId) || null;
    if (include.section) result.section = state.sections.find((item) => item.id === row.sectionId) || null;
    if (include.guardians) result.guardians = state.applicationGuardians.filter((link) => link.applicationId === row.id).map((link) => ({ ...link, guardian: state.guardians.find((guardian) => guardian.id === link.guardianId) }));
    if (include.documents) result.documents = [];
    if (include.decisions) result.decisions = state.decisions.filter((item) => item.applicationId === row.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, include.decisions.take || undefined);
    if (include.enquiry) result.enquiry = state.enquiries.find((item) => item.applicationId === row.id) || null;
    return result;
  };
  const prisma = {
    presenterUser: {
      count: async () => state.presenters.length,
      create: async ({ data }) => { const row = { id: id(), isActive: true, ...data }; state.presenters.push(row); return row; },
      findUnique: async ({ where }) => state.presenters.find((item) => item.username === where.username) || null,
    },
    school: {
      count: async () => state.schools.length,
      findUnique: async ({ where }) => state.schools.find((item) => item.id === (where.id ?? state.schools.find((school) => school.slug === where.slug)?.id)) || null,
      findFirst: async ({ where }) => state.schools.find((item) => matches(item, where)) || null,
      findMany: async () => state.schools.filter((item) => item.isActive).map((school) => ({ ...school, years: state.years.filter((year) => year.schoolId === school.id && !year.isArchived), classes: state.classes.filter((item) => item.schoolId === school.id && !item.isArchived).map((item) => ({ ...item, sections: state.sections.filter((section) => section.classId === item.id && !section.isArchived) })) })),
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.schools.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.schools.find((item) => item.id === where.id), data),
    },
    academicYear: {
      findUnique: async ({ where }) => state.years.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.years.find((item) => item.id === where.id && item.schoolId === where.schoolId && !item.isArchived) || null,
      findMany: async ({ where = {}, orderBy }) => { const rows = state.years.filter((item) => matches(item, where)); if (orderBy) rows.sort((a, b) => Number(b.isActive) - Number(a.isActive)); return rows; },
      updateMany: async ({ where, data }) => { for (const row of state.years.filter((item) => item.schoolId === where.schoolId)) Object.assign(row, data); return { count: 1 }; },
      create: async ({ data }) => { const row = { id: id(), isArchived: false, createdAt: new Date(), ...data }; state.years.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.years.find((item) => item.id === where.id), data),
    },
    schoolClass: {
      findUnique: async ({ where }) => state.classes.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.classes.find((item) => item.id === where.id && item.schoolId === where.schoolId && !item.isArchived) || null,
      findMany: async ({ where = {}, include = {} }) => state.classes.filter((item) => matches(item, where)).map((item) => ({ ...item, ...(include.sections ? { sections: state.sections.filter((section) => section.classId === item.id && !section.isArchived) } : {}) })),
      create: async ({ data }) => { const row = { id: id(), isArchived: false, ...data }; state.classes.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.classes.find((item) => item.id === where.id), data),
    },
    section: {
      findFirst: async ({ where }) => state.sections.find((item) => matches(item, where)) || null,
      findMany: async ({ where = {} }) => state.sections.filter((item) => matches(item, where)).map((item) => ({ ...item, schoolClass: state.classes.find((schoolClass) => schoolClass.id === item.classId), enrolments: [] })),
      create: async ({ data }) => { const row = { id: id(), isArchived: false, ...data }; state.sections.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.sections.find((item) => item.id === where.id), data),
    },
    admissionConfig: {
      findFirst: async ({ where }) => state.configs.filter((item) => matches(item, where)).sort((a, b) => b.version - a.version)[0] || null,
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.configs.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.configs.find((item) => item.id === where.id), data),
    },
    enquiry: {
      findUnique: async ({ where }) => state.enquiries.find((item) => item.id === where.id) || null,
      findMany: async ({ where = {}, include = {}, select, take, orderBy }) => { let rows = state.enquiries.filter((item) => matches(item, where)); if (orderBy?.createdAt) rows.sort((a, b) => orderBy.createdAt === "desc" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt); if (take) rows = rows.slice(0, take); return rows.map((item) => { const result = select ? Object.fromEntries(Object.keys(select).map((key) => [key, item[key]])) : { ...item }; if (include.followUps) result.followUps = state.followUps.filter((follow) => follow.enquiryId === item.id).sort((a, b) => a.dueAt - b.dueAt); if (include.application) result.application = state.applications.find((application) => application.id === item.applicationId) || null; return result; }); },
      count: async ({ where = {} }) => state.enquiries.filter((item) => matches(item, where)).length,
      create: async ({ data }) => { const row = { id: id(), isArchived: false, applicationId: null, createdAt: new Date(), ...data }; state.enquiries.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.enquiries.find((item) => item.id === where.id), data),
      delete: async ({ where }) => { const index = state.enquiries.findIndex((item) => item.id === where.id); return state.enquiries.splice(index, 1)[0]; },
    },
    followUp: {
      findMany: async ({ where }) => state.followUps.filter((item) => matches(item, where)),
      create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.followUps.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.followUps.find((item) => item.id === where.id), data),
      delete: async ({ where }) => { const index = state.followUps.findIndex((item) => item.id === where.id); return state.followUps.splice(index, 1)[0]; },
    },
    application: {
      findUnique: async ({ where, include = {} }) => withApplication(state.applications.find((item) => item.id === where.id), include),
      findMany: async ({ where = {}, include = {}, select, orderBy }) => { let rows = state.applications.filter((item) => matches(item, where)); if (orderBy?.createdAt) rows.sort((a, b) => orderBy.createdAt === "desc" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt); return rows.map((item) => select ? Object.fromEntries(Object.keys(select).map((key) => [key, key === "schoolClass" ? { name: state.classes.find((cls) => cls.id === item.classId)?.name } : item[key]])) : withApplication(item, include)); },
      count: async ({ where = {} }) => state.applications.filter((item) => matches(item, where)).length,
      create: async ({ data }) => { const { enquiry, ...fields } = data; const row = { id: id(), createdAt: new Date(), updatedAt: new Date(), ...fields }; state.applications.push(row); if (enquiry?.connect) { const linked = state.enquiries.find((item) => item.id === enquiry.connect.id); if (linked) linked.applicationId = row.id; } return row; },
      update: async ({ where, data, include = {} }) => { const row = Object.assign(state.applications.find((item) => item.id === where.id), data, { updatedAt: new Date() }); return withApplication(row, include); },
      updateMany: async ({ where, data }) => { const rows = state.applications.filter((item) => matches(item, where)); for (const row of rows) Object.assign(row, data); return { count: rows.length }; },
      delete: async ({ where }) => { const index = state.applications.findIndex((item) => item.id === where.id); const [row] = state.applications.splice(index, 1); state.applicationGuardians = state.applicationGuardians.filter((link) => link.applicationId !== where.id); for (const enquiry of state.enquiries) if (enquiry.applicationId === where.id) enquiry.applicationId = null; return row; },
    },
    guardian: {
      findMany: async ({ where = {} }) => state.guardians.filter((guardian) => guardian.schoolId === where.schoolId && state.applicationGuardians.some((link) => link.guardianId === guardian.id && state.applications.some((application) => application.id === link.applicationId && application.schoolId === where.schoolId && application.academicYearId === where.applications?.some?.application?.academicYearId))).map((guardian) => ({ id: guardian.id, name: guardian.name, phone: guardian.phone, email: guardian.email, applications: state.applicationGuardians.filter((link) => link.guardianId === guardian.id).map((link) => ({ application: state.applications.find((item) => item.id === link.applicationId) })).filter(({ application }) => application && application.schoolId === where.schoolId && application.academicYearId === where.applications?.some?.application?.academicYearId).map(({ application }) => ({ application: { ...application, schoolClass: state.classes.find((item) => item.id === application.classId) } })) })),
      create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.guardians.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.guardians.find((item) => item.id === where.id), data),
    },
    applicationGuardian: {
      create: async ({ data }) => { const row = { ...data }; state.applicationGuardians.push(row); return row; },
      findFirst: async ({ where }) => state.applicationGuardians.find((item) => matches(item, where)) || null,
    },
    admissionDecision: { create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.decisions.push(row); return row; } },
    demoPayment: { findMany: async () => state.payments },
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

test("enquiry, follow-up, draft registration, one-step decision, public application, and dashboard counts work", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "test-secret" }));
  await staff.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const school = (await staff.post("/api/schools").send({ name: "Example School", slug: "example-school" }).expect(201)).body;
  const year = (await staff.post(`/api/schools/${school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${school.id}/classes`).send({ name: "Class 6", sortOrder: 1 }).expect(201)).body;
  await staff.put(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).send({ requiredFields: ["Previous school"], documentTypes: [], entranceExamEnabled: false, examMaximumScore: null, interviewEnabled: false, interviewRequired: false, admissionFee: 5000 }).expect(201);

  const created = await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Fictional Applicant", guardianName: "Fictional Guardian", phone: "9000000000", source: "School desk" }).expect(201);
  const enquiry = created.body.enquiry;
  assert.equal(created.body.possibleDuplicates.length, 0);
  await staff.patch(`/api/enquiries/${enquiry.id}`).send({ source: "Desk follow-up", classId: schoolClass.id }).expect(200);
  const duplicate = await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Fictional Applicant", guardianName: "Fictional Guardian", phone: "9000000000" }).expect(201);
  assert.equal(duplicate.body.possibleDuplicates.length, 1);
  const firstFollowUp = (await staff.post(`/api/enquiries/${enquiry.id}/follow-ups`).send({ dueAt: "2027-01-10T10:00:00.000Z", ownerLabel: "Presenter", notes: "Call back" }).expect(201)).body;
  await staff.patch(`/api/follow-ups/${firstFollowUp.id}`).send({ dueAt: "2027-01-11T10:00:00.000Z", outcome: "Rescheduled", completedAt: "2027-01-10T10:00:00.000Z" }).expect(200);
  const followUps = await staff.get(`/api/enquiries/${enquiry.id}/follow-ups`).expect(200);
  assert.equal(followUps.body.length, 1);
  assert.equal(followUps.body[0].outcome, "Rescheduled");
  const disposable = (await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Temporary duplicate", guardianName: "Temporary guardian" }).expect(201)).body.enquiry;
  await staff.delete(`/api/enquiries/${disposable.id}`).expect(204);
  const disposableDraft = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Disposable draft", guardian: { name: "Temporary guardian" } }).expect(201)).body;
  await staff.delete(`/api/applications/${disposableDraft.id}`).expect(204);
  await staff.get("/api/applications?schoolId=missing&yearId=missing&status=BOGUS").expect(400);
  const draft = (await staff.post(`/api/enquiries/${enquiry.id}/application`).send({}).expect(201)).body;
  const repeated = await staff.post(`/api/enquiries/${enquiry.id}/application`).send({}).expect(200);
  assert.equal(repeated.body.id, draft.id);
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "REJECTED", remarks: "Invalid transition." }).expect(409);
  await staff.post(`/api/applications/${draft.id}/register`).send({}).expect(400);
  await staff.patch(`/api/applications/${draft.id}`).send({ customFieldValues: { "Previous school": "Fictional Primary" }, guardian: { name: "Fictional Guardian", phone: "9000000000" } }).expect(200);
  const registered = (await staff.post(`/api/applications/${draft.id}/register`).send({}).expect(200)).body;
  assert.equal(registered.status, "REGISTERED");
  assert.ok(registered.reference);
  assert.equal((await staff.post(`/api/applications/${draft.id}/register`).send({}).expect(200)).body.reference, registered.reference);
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "RETURNED", remarks: "Please confirm prior school details." }).expect(200);
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "REJECTED", remarks: "Invalid transition." }).expect(409);
  await staff.post(`/api/applications/${draft.id}/resubmit`).send({}).expect(200);
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "APPROVED", remarks: "Reviewed for demo." }).expect(200);
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "RETURNED", remarks: "Invalid transition." }).expect(409);
  await staff.delete(`/api/enquiries/${enquiry.id}`).expect(409);

  const publicBrowser = supertest.agent(createApp({ prisma: database, sessionSecret: "public-test-secret" }));
  const form = await publicBrowser.get(`/api/public/schools/${school.slug}/admission-form?yearId=${year.id}&classId=${schoolClass.id}`).expect(200);
  assert.deepEqual(form.body.rules.requiredFields, ["Previous school"]);
  await publicBrowser.post(`/api/public/schools/${school.slug}/applications`).send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Mobile Applicant", guardian: { name: "Mobile Guardian", phone: "9111111111" }, customFieldValues: {} }).expect(400);
  const publicApplication = await publicBrowser.post(`/api/public/schools/${school.slug}/applications`).send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Mobile Applicant", guardian: { name: "Mobile Guardian", phone: "9111111111" }, customFieldValues: { "Previous school": "Fictional Primary" } }).expect(201);
  assert.equal(publicApplication.body.status, "REGISTERED");
  const dashboard = await staff.get(`/api/dashboard?schoolId=${school.id}&yearId=${year.id}&view=PRINCIPAL`).expect(200);
  assert.equal(dashboard.body.counts.enquiries, 2);
  assert.equal(dashboard.body.counts.approved, 1);
  assert.equal(dashboard.body.counts.pendingApplications, 1);
  await publicBrowser.get(`/api/parent/guardians?schoolId=${school.id}&yearId=${year.id}`).expect(401);
  const family = await staff.get(`/api/parent/guardians?schoolId=${school.id}&yearId=${year.id}`).expect(200);
  assert.ok(family.body.some((item) => item.name === "Fictional Guardian"));
});
