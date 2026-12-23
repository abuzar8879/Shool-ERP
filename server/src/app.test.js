import test, { after } from "node:test";
import assert from "node:assert/strict";
import { rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import supertest from "supertest";
import { createApp } from "./app.js";

after(async () => { const here = path.dirname(fileURLToPath(import.meta.url)); await rm(path.join(here, "..", "uploads", "demo"), { recursive: true, force: true }); });

function createMemoryPrisma() {
  let presenter = null; const throttles = new Map();
  return {
    portalUser: {
      count: async ({ where } = {}) => presenter && (!where?.role || where.role === presenter.role) ? 1 : 0,
      create: async ({ data }) => {
        if (presenter && presenter.username === data.username) throw Object.assign(new Error("unique"), { code: "P2002" });
        const row = { id: `portal-${data.username}`, isActive: true, credentialVersion: 0, ...data }; if (data.role === "SUPER_ADMIN") presenter = row; return row;
      },
      findUnique: async ({ where }) => presenter && (presenter.username === where.username || presenter.id === where.id) ? presenter : null,
      findFirst: async () => presenter,
    },
    loginThrottle: {
      findUnique: async ({where}) => throttles.get(where.keyHash)||null,
      findMany: async ({where}) => where.keyHash.in.map((keyHash)=>throttles.get(keyHash)).filter(Boolean),
      upsert: async ({where,create,update}) => {const row={...(throttles.get(where.keyHash)||create),...update};throttles.set(where.keyHash,row);return row;},
      deleteMany: async ({where}) => {for(const key of where.keyHash.in)throttles.delete(key);return {count:1};},
    },
    school: { findMany: async () => [] },
  };
}

function createSetupMemoryPrisma() {
  const state = { presenters: [], schools: [], years: [], classes: [], sections: [], configs: [], enquiries: [], enquiryStatusHistory: [], followUps: [], applications: [], guardians: [], applicationGuardians: [], decisions: [], payments: [], receipts: [], documents: [], reversals: [], students: [], studentGuardians: [], enrolments: [], throttles: [], parentLinks: [] };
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
    if (include.documents) result.documents = state.documents.filter((item) => item.applicationId === row.id);
    if (include.decisions) result.decisions = state.decisions.filter((item) => item.applicationId === row.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, include.decisions.take || undefined);
    if (include.enquiry) result.enquiry = state.enquiries.find((item) => item.applicationId === row.id) || null;
    if (include.student) result.student = state.students.find((item) => item.applicationId === row.id) || null;
    if (include.payments) result.payments = state.payments.filter((item) => item.applicationId === row.id).map((item) => ({ ...item, receipt: state.receipts.find((receipt) => receipt.paymentId === item.id) || null, reversal: state.reversals.find((reversal) => reversal.paymentId === item.id) || null }));
    if (include.section) result.section = state.sections.find((item) => item.id === row.sectionId) || null;
    if (include.documents?.orderBy) result.documents = state.documents.filter((item) => item.applicationId === row.id);
    return result;
  };
  const prisma = {
    portalUser: {
      count: async ({ where } = {}) => state.presenters.filter((row)=>!where?.role||row.role===where.role).length,
      create: async ({ data }) => { const row = { id: id(), isActive: true, credentialVersion:0, ...data }; state.presenters.push(row); return row; },
      findUnique: async ({ where }) => state.presenters.find((item) => item.username === where.username || item.id===where.id) || null,
      findFirst: async ({where={}}={}) => state.presenters.find((item)=>matches(item,where))||null,
      findMany: async ({where={}}={}) => state.presenters.filter((item)=>!where?.username?.startsWith||String(item.username||"").startsWith(where.username.startsWith)),
      update: async ({where,data}) => Object.assign(state.presenters.find((item)=>item.id===where.id),data),
    },
    loginThrottle: {
      findUnique: async ({where}) => state.throttles.find((item)=>item.keyHash===where.keyHash)||null,
      findMany: async ({where}) => where.keyHash.in.map((keyHash)=>state.throttles.find((item)=>item.keyHash===keyHash)).filter(Boolean),
      upsert: async ({where,create,update}) => {let row=state.throttles.find((item)=>item.keyHash===where.keyHash);if(row)Object.assign(row,update);else{row={...create};state.throttles.push(row);}return row;},
      deleteMany: async ({where}) => {state.throttles=state.throttles.filter((item)=>!where.keyHash.in.includes(item.keyHash));return {count:1};},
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
      findUnique: async ({ where }) => state.sections.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.sections.find((item) => matches(item, where)) || null,
      findMany: async ({ where = {} }) => state.sections.filter((item) => matches(item, where)).map((item) => ({ ...item, schoolClass: state.classes.find((schoolClass) => schoolClass.id === item.classId), enrolments: [] })),
      create: async ({ data }) => { const row = { id: id(), isArchived: false, ...data }; state.sections.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.sections.find((item) => item.id === where.id), data),
    },
    enrolment: {
      count: async ({ where = {} }) => state.enrolments.filter((item) => matches(item, where)).length,
      create: async ({ data }) => { const row = { id: id(), isActive: true, ...data }; state.enrolments.push(row); return row; },
      updateMany: async ({ where, data }) => { const rows = state.enrolments.filter((item) => matches(item, where)); for (const row of rows) Object.assign(row, data); return { count: rows.length }; },
    },
    student: {
      create: async ({ data }) => { const row = { id: id(), isActive: true, ...data }; state.students.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.students.find((item) => item.id === where.id), data),
    },
    studentGuardian: { create: async ({ data }) => { state.studentGuardians.push(data); return data; } },
    applicationDocument: {
      findFirst: async ({ where }) => state.documents.find((item) => matches(item, where)) || null,
      findUnique: async ({ where, include = {} }) => { const item = state.documents.find((row) => row.id === where.id); return item && include.application ? { ...item, application: state.applications.find((application) => application.id === item.applicationId) } : item || null; },
      findMany: async ({ where }) => state.documents.filter((item) => matches(item, where)),
      create: async ({ data }) => { const row = { id: id(), reviewStatus: "PENDING", createdAt: new Date(), ...data }; state.documents.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.documents.find((item) => item.id === where.id), data),
    },
    demoPayment: {
      findUnique: async ({ where, include = {} }) => { const item = state.payments.find((row) => row.requestKey === where.requestKey || row.id === where.id); return item ? { ...item, application: include.application ? state.applications.find((application)=>application.id===item.applicationId) : undefined, receipt: include.receipt ? state.receipts.find((receipt) => receipt.paymentId === item.id) || null : undefined, reversal: include.reversal ? state.reversals.find((reversal) => reversal.paymentId === item.id) || null : undefined } : null; },
      findMany: async ({ where = {}, include = {} }) => state.payments.filter((item) => matches(item, where)).map((item) => ({ ...item, ...(include.reversal ? { reversal: state.reversals.find((reversal) => reversal.paymentId === item.id) || null } : {}) })),
      create: async ({ data }) => { const row = { id: id(), status: "POSTED", createdAt: new Date(), ...data }; state.payments.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.payments.find((item) => item.id === where.id), data),
    },
    receipt: {
      create: async ({ data }) => { const row = { id: id(), demoLabel: "DEMO", issuedAt: new Date(), ...data }; state.receipts.push(row); return row; },
      findUnique: async ({ where }) => { const row = state.receipts.find((item) => item.id === where.id); const payment = row && state.payments.find((item) => item.id === row.paymentId); const application = payment && state.applications.find((item) => item.id === payment.applicationId); const school = application && state.schools.find((item) => item.id === application.schoolId); return row ? { ...row, payment: { ...payment, application }, school } : null; },
    },
    paymentReversal: {
      findUnique: async ({ where }) => state.reversals.find((item) => item.paymentId === where.paymentId) || null,
      create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.reversals.push(row); return row; },
    },
    admissionConfig: {
      findFirst: async ({ where }) => state.configs.filter((item) => matches(item, where)).sort((a, b) => b.version - a.version)[0] || null,
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.configs.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.configs.find((item) => item.id === where.id), data),
    },
    enquiry: {
      findUnique: async ({ where, include = {} }) => { const item = state.enquiries.find((row) => row.id === where.id); return item ? { ...item, ...(include.statusHistory ? { statusHistory: state.enquiryStatusHistory.filter((history) => history.enquiryId === item.id) } : {}) } : null; },
      findMany: async ({ where = {}, include = {}, select, take, orderBy }) => { let rows = state.enquiries.filter((item) => matches(item, where)); if (orderBy?.createdAt) rows.sort((a, b) => orderBy.createdAt === "desc" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt); if (take) rows = rows.slice(0, take); return rows.map((item) => { const result = select ? Object.fromEntries(Object.keys(select).map((key) => [key, item[key]])) : { ...item }; if (include.followUps) result.followUps = state.followUps.filter((follow) => follow.enquiryId === item.id).sort((a, b) => a.dueAt - b.dueAt); if (include.statusHistory) result.statusHistory = state.enquiryStatusHistory.filter((history) => history.enquiryId === item.id); if (include.application) result.application = state.applications.find((application) => application.id === item.applicationId) || null; return result; }); },
      count: async ({ where = {} }) => state.enquiries.filter((item) => matches(item, where)).length,
      create: async ({ data }) => { const row = { id: id(), isArchived: false, status: "NEW", applicationId: null, createdAt: new Date(), ...data }; state.enquiries.push(row); return row; },
      updateMany: async ({ where, data }) => { const rows = state.enquiries.filter((item) => matches(item, where)); for (const row of rows) Object.assign(row, data); return { count: rows.length }; },
      update: async ({ where, data }) => Object.assign(state.enquiries.find((item) => item.id === where.id), data),
      delete: async ({ where }) => { const index = state.enquiries.findIndex((item) => item.id === where.id); return state.enquiries.splice(index, 1)[0]; },
    },
    enquiryStatusHistory: { create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.enquiryStatusHistory.push(row); return row; } },
    followUp: {
      findUnique: async ({ where, include = {} }) => {const row=state.followUps.find((item)=>item.id===where.id);return row&&include.enquiry?{...row,enquiry:state.enquiries.find((item)=>item.id===row.enquiryId)}:row||null;},
      findMany: async ({ where }) => state.followUps.filter((item) => matches(item, where)),
      create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.followUps.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.followUps.find((item) => item.id === where.id), data),
      delete: async ({ where }) => { const index = state.followUps.findIndex((item) => item.id === where.id); return state.followUps.splice(index, 1)[0]; },
    },
    application: {
      findFirst: async ({ where, include = {}, select }) => { const row=state.applications.find((item)=>{if(where.id&&item.id!==where.id)return false;if(where.schoolId&&item.schoolId!==where.schoolId)return false;if(where.status&&item.status!==where.status)return false;const parentId=where.guardians?.some?.guardian?.portalUsers?.some?.parentUserId;if(parentId){const guardianIds=state.applicationGuardians.filter((link)=>link.applicationId===item.id).map((link)=>link.guardianId);return item.schoolId===where.schoolId&&state.parentLinks.some((link)=>guardianIds.includes(link.guardianId)&&link.parentUserId===parentId);}return true;});return row?(select?Object.fromEntries(Object.keys(select).map((key)=>[key,row[key]])):withApplication(row,include)):null;},
      findUnique: async ({ where, include = {} }) => withApplication(state.applications.find((item) => item.id === where.id || item.registrationRequestKey===where.registrationRequestKey), include),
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
    parentGuardianAccess: {
      create: async ({data}) => {const row={id:id(),createdAt:new Date(),...data};state.parentLinks.push(row);return row;},
      findFirst: async ({where}) => state.parentLinks.find((item)=>matches(item,where))||null,
      findUnique: async ({where}) => state.parentLinks.find((item)=>item.parentUserId===where.parentUserId_guardianId.parentUserId&&item.guardianId===where.parentUserId_guardianId.guardianId)||null,
    },
    applicationGuardian: {
      create: async ({ data }) => { const row = { ...data }; state.applicationGuardians.push(row); return row; },
      findFirst: async ({ where }) => state.applicationGuardians.find((item) => matches(item, where)) || null,
      findMany: async ({ where }) => state.applicationGuardians.filter((item) => matches(item, where)),
    },
    admissionDecision: { create: async ({ data }) => { const row = { id: id(), createdAt: new Date(), ...data }; state.decisions.push(row); return row; } },
    $queryRawUnsafe: async (query, sectionId, yearId) => query.includes("FROM `Enrolment`") ? state.enrolments.filter((item) => item.sectionId === sectionId && item.academicYearId === yearId && item.isActive) : [],
    $transaction: async (callback) => callback(prisma),
  };
  return prisma;
}

async function useSchoolAdmin(agent, created) {
  await agent.delete("/api/auth/session").expect(204);
  await agent.post("/api/auth/login").send({username:created.adminCredentials.username,password:created.adminCredentials.temporaryPassword}).expect(200);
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
  const createdSchool = (await agent.post("/api/schools").send({ name: "Example School", slug: "example-school" }).expect(201)).body;
  const school = createdSchool.school; await useSchoolAdmin(agent, createdSchool);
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

async function uploadAndApproveStandardDocs(staff, applicationId, { skip = [] } = {}) {
  const specs = [
    { type: "Student photo", fileName: "student.png" },
    { type: "Father photo", fileName: "father.png" },
    { type: "Mother photo", fileName: "mother.png" },
    { type: "Birth certificate", fileName: "birth.pdf" },
  ];
  for (const spec of specs) {
    if (skip.includes(spec.type)) continue;
    const doc = (await staff.post(`/api/applications/${applicationId}/documents`).send({ type: spec.type, fileName: spec.fileName, contentBase64: Buffer.from(`fictional ${spec.type}`).toString("base64") }).expect(201)).body;
    await staff.patch(`/api/documents/${doc.id}/review`).send({ reviewStatus: "APPROVED" }).expect(200);
  }
}

test("enquiry, follow-up, draft registration, one-step decision, public application, and dashboard counts work", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "test-secret" }));
  await staff.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Example School", slug: "example-school" }).expect(201)).body;
  const school = createdSchool.school;
  const createdForeignSchool = (await staff.post("/api/schools").send({ name: "Other School", slug: "other-school" }).expect(201)).body;
  await useSchoolAdmin(staff, createdForeignSchool);
  const foreignYear = (await staff.post(`/api/schools/${createdForeignSchool.school.id}/years`).send({ name:"2026-2027",startsOn:"2026-04-01",endsOn:"2027-03-31",isActive:true }).expect(201)).body;
  const foreignClass = (await staff.post(`/api/schools/${createdForeignSchool.school.id}/classes`).send({name:"Class 1",sortOrder:1}).expect(201)).body;
  const foreignApplication = (await staff.post(`/api/public/schools/${createdForeignSchool.school.slug}/applications`).send({schoolId:createdForeignSchool.school.id,academicYearId:foreignYear.id,classId:foreignClass.id,applicantName:"Foreign Child",guardian:{name:"Foreign Guardian"},requestKey:"foreign-school-registration-request-0001"}).expect(201)).body;
  assert.equal(foreignApplication.receipt,null);
  await staff.delete("/api/auth/session").expect(204); await staff.post("/api/auth/login").send({username:"presenter",password:"presenter-password-123"}).expect(200);
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${school.id}/classes`).send({ name: "Class 6", sortOrder: 1 }).expect(201)).body;
  await staff.patch(`/api/years/${foreignYear.id}`).send({name:"Changed by other school"}).expect(404);
  await staff.get(`/api/applications/${foreignApplication.id}/records`).expect(404);
  await staff.put(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).send({ requiredFields: ["Previous school"], documentTypes: ["Birth certificate"], entranceExamEnabled: false, examMaximumScore: null, interviewEnabled: false, interviewRequired: false, admissionFee: 5000, formFee:250 }).expect(201);

  const created = await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Fictional Applicant", guardianName: "Fictional Guardian", phone: "9000000000", source: "School desk" }).expect(201);
  const enquiry = created.body.enquiry;
  assert.equal(created.body.possibleDuplicates.length, 0);
  assert.equal(enquiry.status, "NEW");
  await staff.post(`/api/enquiries/${enquiry.id}/application`).send({}).expect(409);
  await staff.patch(`/api/enquiries/${enquiry.id}`).send({ source: "Desk follow-up", classId: schoolClass.id }).expect(200);
  const duplicate = await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Fictional Applicant", guardianName: "Fictional Guardian", phone: "9000000000" }).expect(201);
  assert.equal(duplicate.body.possibleDuplicates.length, 1);
  const firstFollowUp = (await staff.post(`/api/enquiries/${enquiry.id}/follow-ups`).send({ dueAt: "2027-01-10T10:00:00.000Z", ownerLabel: "Presenter", notes: "Call back", enquiryStatus: "INTERESTED" }).expect(201)).body;
  await staff.patch(`/api/follow-ups/${firstFollowUp.id}`).send({ dueAt: "2027-01-11T10:00:00.000Z", outcome: "Rescheduled", completedAt: "2027-01-10T10:00:00.000Z" }).expect(200);
  const followUps = await staff.get(`/api/enquiries/${enquiry.id}/follow-ups`).expect(200);
  assert.equal(followUps.body.length, 1);
  assert.equal(followUps.body[0].outcome, "Rescheduled");
  assert.equal((await staff.get(`/api/enquiries/${enquiry.id}`).expect(200)).body.status, "INTERESTED");
  const disposable = (await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Temporary duplicate", guardianName: "Temporary guardian" }).expect(201)).body.enquiry;
  await staff.delete(`/api/enquiries/${disposable.id}`).expect(204);
  const disposableDraft = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Disposable draft", guardian: { name: "Temporary guardian" } }).expect(201)).body;
  await staff.delete(`/api/applications/${disposableDraft.id}`).expect(204);
  await staff.get("/api/applications?schoolId=missing&yearId=missing&status=BOGUS").expect(403);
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
  await uploadAndApproveStandardDocs(staff, draft.id);
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "APPROVED", remarks: "Reviewed for demo." }).expect(200);
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "RETURNED", remarks: "Invalid transition." }).expect(409);
  await staff.delete(`/api/enquiries/${enquiry.id}`).expect(409);

  const ownParent = supertest.agent(createApp({ prisma: database, sessionSecret: "public-test-secret" }));
  const otherParent = supertest.agent(createApp({ prisma: database, sessionSecret: "public-test-secret" }));
  const form = await ownParent.get(`/api/public/schools/${school.slug}/admission-form?yearId=${year.id}&classId=${schoolClass.id}`).expect(200);
  assert.deepEqual(form.body.rules.requiredFields, ["Previous school"]);
  const incompleteRegistration={schoolId:school.id,academicYearId:year.id,classId:schoolClass.id,applicantName:"Mobile Applicant",guardian:{name:"Mobile Guardian",phone:"9111111111"},customFieldValues:{},requestKey:"public-registration-request-key-0001",demoPaymentConfirmed:true};
  await ownParent.post(`/api/public/schools/${school.slug}/applications`).send(incompleteRegistration).expect(400);
  const completeRegistration={...incompleteRegistration,customFieldValues:{"Previous school":"Fictional Primary"},requestKey:"public-registration-request-key-0002"};
  const publicApplication = await ownParent.post(`/api/public/schools/${school.slug}/applications`).send(completeRegistration).expect(201);
  assert.equal(publicApplication.body.status, "REGISTERED");
  assert.equal(publicApplication.body.credentials, null);
  assert.equal(Number(publicApplication.body.receipt.amount),250);
  const duplicateRegistration=await ownParent.post(`/api/public/schools/${school.slug}/applications`).send(completeRegistration).expect(200);
  assert.equal(duplicateRegistration.body.id,publicApplication.body.id);assert.equal(duplicateRegistration.body.credentials,null);
  const publicApplicationTwo = (await otherParent.post(`/api/public/schools/${school.slug}/applications`).send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Second Mobile Applicant", guardian: { name: "Second Mobile Guardian", phone: "9222222222" }, customFieldValues: { "Previous school": "Fictional Primary" }, requestKey:"public-registration-request-key-0003",demoPaymentConfirmed:true }).expect(201)).body;
  const docOne = (await ownParent.post(`/api/parent/applications/${publicApplication.body.id}/documents`).send({type:"Birth certificate",fileName:"parent-one.pdf",contentBase64:Buffer.from("fictional one").toString("base64")}).expect(201)).body;
  await staff.patch(`/api/documents/${docOne.id}/review`).send({reviewStatus:"REJECTED",remarks:"Please include the complete page."}).expect(200);
  await ownParent.get(`/api/parent/applications/${publicApplication.body.id}`).expect(200).expect((response)=>assert.equal(response.body.documents[0].remarks,"Please include the complete page."));
  await ownParent.post(`/api/parent/applications/${publicApplication.body.id}/documents`).send({type:"Birth certificate",fileName:"parent-one-corrected.png",contentBase64:Buffer.from("corrected fictional one").toString("base64")}).expect(200);
  await ownParent.get(`/api/parent/applications/${publicApplication.body.id}`).expect(200).expect((response)=>assert.equal(response.body.documents[0].reviewStatus,"PENDING"));
  await staff.patch(`/api/documents/${docOne.id}/review`).send({reviewStatus:"APPROVED"}).expect(200);
  await ownParent.get(`/api/parent/applications/${publicApplication.body.id}`).expect(200).expect((response)=>assert.equal(response.body.documents[0].reviewStatus,"APPROVED"));
  await uploadAndApproveStandardDocs(staff, publicApplication.body.id, { skip: ["Birth certificate"] });
  await staff.post(`/api/applications/${publicApplication.body.id}/decision`).send({decision:"APPROVED",remarks:"Documents verified."}).expect(200);
  const docTwo = (await staff.post(`/api/applications/${publicApplicationTwo.id}/documents`).send({type:"Birth certificate",fileName:"parent-two.pdf",contentBase64:Buffer.from("fictional two").toString("base64")}).expect(201)).body;
  await ownParent.get(`/api/parent/applications/${publicApplication.body.id}`).expect(200);
  await ownParent.post(`/api/parent/applications/${publicApplicationTwo.id}/documents`).send({type:"Birth certificate",fileName:"cross-school-attempt.pdf",contentBase64:Buffer.from("not owned").toString("base64")}).expect(404);
  await ownParent.get(`/api/parent/applications/${publicApplicationTwo.id}`).expect(404);
  await ownParent.get(`/api/parent/documents/${docTwo.id}/file`).expect(404);
  await otherParent.get(`/api/parent/applications/${publicApplication.body.id}`).expect(404);
  await otherParent.get(`/api/parent/documents/${docOne.id}/file`).expect(404);
  const dashboard = await staff.get(`/api/dashboard?schoolId=${school.id}&yearId=${year.id}&view=PRINCIPAL`).expect(200);
  assert.equal(dashboard.body.counts.enquiries, 2);
  assert.equal(dashboard.body.counts.approved, 2);
  assert.equal(dashboard.body.counts.pendingApplications, 1);
  const closedEnquiry = (await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Closed enquiry", guardianName: "Fictional guardian" }).expect(201)).body.enquiry;
  assert.equal(closedEnquiry.status, "NEW");
  await staff.post(`/api/enquiries/${closedEnquiry.id}/follow-ups`).send({ dueAt: "2027-01-12T10:00:00.000Z", ownerLabel: "Presenter", notes: "Parent declined for now.", enquiryStatus: "NOT_INTERESTED" }).expect(201);
  await staff.post(`/api/enquiries/${closedEnquiry.id}/application`).send({}).expect(409);
  await staff.patch(`/api/enquiries/${closedEnquiry.id}/archive`).send({}).expect(409);
  await staff.delete(`/api/enquiries/${closedEnquiry.id}`).expect(409);
  await staff.post(`/api/enquiries/${closedEnquiry.id}/reopen`).send({ note: "" }).expect(400);
  const reopened = (await staff.post(`/api/enquiries/${closedEnquiry.id}/reopen`).send({ note: "Parent called back and wants to apply." }).expect(200)).body;
  assert.equal(reopened.status, "INTERESTED");
  assert.equal(reopened.statusHistory.length, 2);
  await staff.post(`/api/enquiries/${closedEnquiry.id}/application`).send({}).expect(201);
  const pendingEnquiry = (await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Pending follow-up enquiry", guardianName: "Fictional guardian" }).expect(201)).body.enquiry;
  await staff.post(`/api/enquiries/${pendingEnquiry.id}/follow-ups`).send({ dueAt: "2027-01-13T10:00:00.000Z", ownerLabel: "Presenter", notes: "Call tomorrow." }).expect(201);
  assert.equal((await staff.get(`/api/enquiries/${pendingEnquiry.id}`).expect(200)).body.status, "FOLLOW_UP_PENDING");
  await supertest(createApp({ prisma: database, sessionSecret: "public-test-secret" })).get(`/api/parent/guardians?schoolId=${school.id}&yearId=${year.id}`).expect(401);
  await staff.get(`/api/parent/guardians?schoolId=${school.id}&yearId=${year.id}`).expect(403);
});

test("documents, capped demo fees, retry-safe confirmation, cancellation and receipt retention work", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "phase-three-secret" }));
  await staff.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Phase Three School", slug: "phase-three-school" }).expect(201)).body;
  const school = createdSchool.school; await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${school.id}/classes`).send({ name: "Class 4", sortOrder: 1 }).expect(201)).body;
  const section = (await staff.post(`/api/classes/${schoolClass.id}/sections`).send({ name: "A", seatLimit: 1 }).expect(201)).body;
  await staff.put(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).send({ requiredFields: [], documentTypes: ["Birth Certificate"], entranceExamEnabled: false, examMaximumScore: null, interviewEnabled: false, interviewRequired: false, admissionFee: 5000 }).expect(201);
  const application = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, sectionId: section.id, applicantName: "Demo Child", guardian: { name: "Demo Guardian" } }).expect(201)).body;
  await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
  await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Approval must wait for the document." }).expect(400);
  const document = (await staff.post(`/api/applications/${application.id}/documents`).send({ type: "Birth Certificate", fileName: "fictional-birth-certificate.pdf", contentBase64: Buffer.from("Fictional birth certificate for testing.").toString("base64") }).expect(201)).body;
  await staff.get(`/api/documents/${document.id}/file`).expect(200).expect((response) => assert.match(response.headers["content-type"], /application\/pdf/));
  await staff.post(`/api/applications/${application.id}/confirm`).send({}).expect(409);
  await staff.patch(`/api/documents/${document.id}/review`).send({ reviewStatus: "REJECTED" }).expect(400);
  await staff.patch(`/api/documents/${document.id}/review`).send({ reviewStatus: "REJECTED", remarks: "Missing page." }).expect(200);
  const replaced = (await staff.post(`/api/applications/${application.id}/documents`).send({ type: "Birth Certificate", fileName: "fictional-birth-certificate-fixed.pdf", contentBase64: Buffer.from("Replacement fictional certificate.").toString("base64") }).expect(200)).body;
  await staff.patch(`/api/documents/${replaced.id}/review`).send({ reviewStatus: "APPROVED" }).expect(200);
  await uploadAndApproveStandardDocs(staff, application.id);
  await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Approved after document verification." }).expect(200);
  await staff.post(`/api/applications/${application.id}/payments`).send({ requestKey: "phase-three-over-limit", amount: 5001, methodLabel: "Demo cash" }).expect(400);
  const firstPayment = (await staff.post(`/api/applications/${application.id}/payments`).send({ requestKey: "phase-three-payment-0001", amount: 3000, methodLabel: "Demo cash" }).expect(201)).body.payment;
  assert.equal(firstPayment.receipt.demoLabel, "DEMO");
  const repeatedPayment = (await staff.post(`/api/applications/${application.id}/payments`).send({ requestKey: "phase-three-payment-0001", amount: 3000, methodLabel: "Demo cash" }).expect(200)).body;
  assert.equal(repeatedPayment.duplicate, true);
  await staff.post(`/api/payments/${firstPayment.id}/reversal`).send({ reason: "Test reversal before confirmation." }).expect(200);
  await staff.post(`/api/payments/${firstPayment.id}/reversal`).send({ reason: "Repeated reversal request." }).expect(200);
  let records = (await staff.get(`/api/applications/${application.id}/records`).expect(200)).body;
  assert.equal(records.fee.paid, 0);
  assert.equal(records.application.payments[0].receipt.demoLabel, "DEMO");
  const paidAgain = (await staff.post(`/api/applications/${application.id}/payments`).send({ requestKey: "phase-three-payment-0002", amount: 3000, methodLabel: "Demo UPI" }).expect(201)).body.payment;
  await staff.post(`/api/applications/${application.id}/payments`).send({ requestKey: "phase-three-payment-0003", amount: 2001, methodLabel: "Demo UPI" }).expect(400);
  await staff.post(`/api/applications/${application.id}/payments`).send({ requestKey: "phase-three-payment-0004", amount: 2000, methodLabel: "Demo UPI" }).expect(201);
  const confirmed = (await staff.post(`/api/applications/${application.id}/confirm`).send({}).expect(201)).body;
  assert.equal(confirmed.application.status, "CONFIRMED");
  assert.equal(confirmed.student.applicationId, application.id);
  assert.equal((await staff.post(`/api/applications/${application.id}/confirm`).send({}).expect(200)).body.student.id, confirmed.student.id);
  const second = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Second Demo Child", guardian: { name: "Second Demo Guardian" } }).expect(201)).body;
  await staff.post(`/api/applications/${second.id}/register`).send({}).expect(200);
  const secondDoc = (await staff.post(`/api/applications/${second.id}/documents`).send({ type: "Birth Certificate", fileName: "second-fictional-birth-certificate.pdf", contentBase64: Buffer.from("Second fictional document").toString("base64") }).expect(201)).body;
  await staff.patch(`/api/documents/${secondDoc.id}/review`).send({ reviewStatus: "APPROVED" }).expect(200);
  await uploadAndApproveStandardDocs(staff, second.id);
  await staff.post(`/api/applications/${second.id}/decision`).send({ decision: "APPROVED", remarks: "Approved for capacity test." }).expect(200);
  await staff.post(`/api/applications/${second.id}/payments`).send({ requestKey: "phase-three-payment-second", amount: 5000, methodLabel: "Demo cash" }).expect(201);
  await staff.post(`/api/applications/${second.id}/confirm`).send({ sectionId: section.id }).expect(409);
  const cancelled = await staff.post(`/api/applications/${application.id}/cancel`).send({ reason: "Family changed plans for demo." }).expect(200);
  assert.equal(cancelled.body.application.status, "CANCELLED");
  await staff.post(`/api/applications/${application.id}/cancel`).send({ reason: "Repeated cancellation." }).expect(200);
  const secondConfirmed = (await staff.post(`/api/applications/${second.id}/confirm`).send({ sectionId: section.id }).expect(201)).body;
  assert.equal(secondConfirmed.application.status, "CONFIRMED");
  records = (await staff.get(`/api/applications/${application.id}/records`).expect(200)).body;
  assert.equal(records.application.payments.length, 3);
  assert.ok(records.application.payments.every((payment) => payment.receipt?.demoLabel === "DEMO"));
  assert.equal(records.application.payments.filter((payment) => payment.status === "REVERSED").length, 3);
  assert.equal(records.application.student.isActive, false);
  assert.ok(paidAgain.id);
});

test("public inquiry options and school-sheet submission are saved by school, year and class", async () => {
  const database = createSetupMemoryPrisma();
  const presenter = supertest.agent(createApp({ prisma: database, sessionSecret: "public-inquiry-secret" }));
  const publicBrowser = supertest.agent(createApp({ prisma: database, sessionSecret: "public-inquiry-secret" }));
  await presenter.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const createdSchool = (await presenter.post("/api/schools").send({ name: "Inquiry Test School", slug: "inquiry-test-school" }).expect(201)).body;
  const school = createdSchool.school; await useSchoolAdmin(presenter, createdSchool);
  const year = (await presenter.post(`/api/schools/${school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await presenter.post(`/api/schools/${school.id}/classes`).send({ name: "Class 1", sortOrder: 1 }).expect(201)).body;
  const options = await publicBrowser.get("/api/public/inquiry-options").expect(200);
  assert.equal(options.body[0].name, school.name);
  assert.equal(options.body[0].years[0].id, year.id);
  const input = { schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Inquiry Child", dateOfBirth: "2020-02-10", gender: "Girl", lastSchool: "Fictional Nursery", lastSchoolBoard: "Playgroup", childHasAadhaar: "No", source: "Family/Friend", residentialAddress: "123 Fictional Lane, Demo City", fatherName: "Fictional Father", fatherQualification: "Graduate", fatherOccupation: "Teacher", fatherContact: "9000001111", fatherOfficeAddress: "Fictional Office", motherName: "Fictional Mother", motherQualification: "Graduate", motherOccupation: "Designer", motherContact: "9000002222", motherOfficeAddress: "Fictional Studio", parentSignature: "Fictional Father" };
  const response = await publicBrowser.post("/api/public/inquiries").send(input).expect(201);
  assert.match(response.body.inquiryNumber, /^INQ-/);
  await publicBrowser.post("/api/public/inquiries").send({ ...input, academicYearId: "different-school-year" }).expect(404);
  const saved = await presenter.get(`/api/enquiries?schoolId=${school.id}&yearId=${year.id}`).expect(200);
  assert.equal(saved.body.length, 1);
  assert.equal(saved.body[0].details.fatherContact, input.fatherContact);
  assert.equal(saved.body[0].details.childHasAadhaar, "No");
  await publicBrowser.post("/api/public/inquiries").send({ ...input, fatherName: "", fatherContact: "", motherContact: "" }).expect(400);
});

test("standard document rules, optional Aadhaar, form-fee non-refundability, parent receipts, dashboard parent tab, and printable application form work", async () => {
  const database = createSetupMemoryPrisma();
  const app = createApp({ prisma: database, sessionSecret: "comprehensive-test-secret" });
  const staff = supertest.agent(app);
  const publicBrowser = supertest.agent(app);
  const parentAgent = supertest.agent(app);
  const otherParent = supertest.agent(app);

  await staff.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Oakridge Demo", slug: "oakridge-demo" }).expect(201)).body;
  const school = createdSchool.school;
  const secondSchool = (await staff.post("/api/schools").send({ name: "Pinewood Demo", slug: "pinewood-demo" }).expect(201)).body;
  const otherStaff = supertest.agent(app);
  await useSchoolAdmin(otherStaff, secondSchool);
  await useSchoolAdmin(staff, createdSchool);

  const year = (await staff.post(`/api/schools/${school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${school.id}/classes`).send({ name: "Class 5", sortOrder: 1 }).expect(201)).body;
  const section = (await staff.post(`/api/classes/${schoolClass.id}/sections`).send({ name: "A", seatLimit: 2 }).expect(201)).body;
  await staff.put(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).send({
    requiredFields: [],
    documentTypes: [],
    entranceExamEnabled: false,
    examMaximumScore: null,
    interviewEnabled: false,
    interviewRequired: false,
    admissionFee: 2000,
    formFee: 500,
  }).expect(201);

  const reg1 = (await parentAgent.post(`/api/public/schools/${school.slug}/applications`).send({
    schoolId: school.id,
    academicYearId: year.id,
    classId: schoolClass.id,
    sectionId: section.id,
    applicantName: "Aarav Demo",
    applicantData: { address: "123 Demo St" },
    guardian: { name: "Parent One", phone: "9000000001" },
    customFieldValues: {},
    requestKey: "form-fee-test-key-000001",
    demoPaymentConfirmed: true,
  }).expect(201)).body;
  assert.equal(Number(reg1.receipt.amount), 500);
  assert.equal(reg1.credentials, null);

  // 10-digit phone validation
  await publicBrowser.post(`/api/public/schools/${school.slug}/applications`).send({
    schoolId: school.id,
    academicYearId: year.id,
    classId: schoolClass.id,
    applicantName: "Bad Phone",
    guardian: { name: "Parent Bad", phone: "12345" },
    customFieldValues: {},
    requestKey: "bad-phone-key-0000001",
    demoPaymentConfirmed: true,
  }).expect(400);

  const reg2 = (await otherParent.post(`/api/public/schools/${school.slug}/applications`).send({
    schoolId: school.id,
    academicYearId: year.id,
    classId: schoolClass.id,
    sectionId: section.id,
    applicantName: "Meera Demo",
    guardian: { name: "Parent Two", phone: "9000000002" },
    customFieldValues: {},
    requestKey: "form-fee-test-key-000002",
    demoPaymentConfirmed: true,
  }).expect(201)).body;

  // School Admin dashboard parent tab works via /api/dashboard/parent-guardians while /api/parent/guardians stays 403
  await staff.get(`/api/parent/guardians?schoolId=${school.id}&yearId=${year.id}`).expect(403);
  const dashGuardians = (await staff.get(`/api/dashboard/parent-guardians?schoolId=${school.id}&yearId=${year.id}`).expect(200)).body;
  assert.equal(dashGuardians.length, 2);

  // Fee payment is blocked before required documents are uploaded
  await staff.post(`/api/applications/${reg1.id}/payments`).send({ requestKey: "too-early-fee-001", amount: 500, methodLabel: "Demo cash" }).expect(400);

  // Parent can print own receipt, but not other parent's receipt; School Admin cannot use /api/parent/receipts/*
  await parentAgent.get(`/api/parent/receipts/${reg1.receipt.id}/print`).expect(200);
  await otherParent.get(`/api/parent/receipts/${reg1.receipt.id}/print`).expect(404);
  await staff.get(`/api/parent/receipts/${reg1.receipt.id}/print`).expect(403);

  // Photos reject PDF, accept PNG/JPG
  await parentAgent.post(`/api/parent/applications/${reg1.id}/documents`).send({
    type: "Student photo",
    fileName: "not-a-photo.pdf",
    contentBase64: Buffer.from("fake pdf").toString("base64"),
  }).expect(400);

  // Upload and reject Student Aadhaar card (optional) -> should NOT block approval or confirmation
  const aadhaarDoc = (await parentAgent.post(`/api/parent/applications/${reg1.id}/documents`).send({
    type: "Student Aadhaar card",
    fileName: "aadhaar.pdf",
    contentBase64: Buffer.from("aadhaar pdf").toString("base64"),
  }).expect(201)).body;
  await staff.patch(`/api/documents/${aadhaarDoc.id}/review`).send({ reviewStatus: "REJECTED", remarks: "Blurry scan" }).expect(200);

  // Upload and approve the 4 required documents (Student photo, Father photo, Mother photo, Birth certificate)
  await uploadAndApproveStandardDocs(staff, reg1.id);

  // Printable application form: accessible only to that school's admin, excludes Aadhaar and credentials/reset
  await parentAgent.get(`/api/applications/${reg1.id}/form`).expect(403);
  await otherStaff.get(`/api/applications/${reg1.id}/form`).expect(404);
  const formHtml = (await staff.get(`/api/applications/${reg1.id}/form`).expect(200)).text;
  assert.ok(!formHtml.includes("Reset password"));
  assert.ok(!formHtml.includes("Parent portal username"));
  assert.ok(!/aadhaar/i.test(formHtml.replace("DEMO APPLICATION FORM · AADHAAR EXCLUDED", "")));

  // Enquiry printable form
  const enq = (await staff.post("/api/enquiries").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Enquiry Form Child", guardianName: "Enquiry Guardian", phone: "9876543210" }).expect(201)).body.enquiry;
  const enqHtml = (await staff.get(`/api/enquiries/${enq.id}/form`).expect(200)).text;
  assert.ok(enqHtml.includes("Enquiry Form Child"));
  await parentAgent.get(`/api/enquiries/${enq.id}/form`).expect(403);

  // Sequential parent usernames (2627101, 2627102) & mustChangePassword=false
  const createdParents = await database.portalUser.findMany({ where: { username: { startsWith: "2627" } } });
  assert.ok(createdParents.some((u) => u.username === "2627101"));
  assert.ok(createdParents.some((u) => u.username === "2627102"));
  assert.ok(createdParents.every((u) => u.mustChangePassword === false));

  // Parent can open own application form, not another parent's; School Admin cannot open /api/parent/applications/:id/form
  const parentFormHtml = (await parentAgent.get(`/api/parent/applications/${reg1.id}/form`).expect(200)).text;
  assert.ok(parentFormHtml.includes("Aarav Demo"));
  assert.ok(!parentFormHtml.includes("Reset password"));
  await otherParent.get(`/api/parent/applications/${reg1.id}/form`).expect(404);
  await staff.get(`/api/parent/applications/${reg1.id}/form`).expect(403);

  // Approval succeeds even though Aadhaar is REJECTED
  await staff.post(`/api/applications/${reg1.id}/decision`).send({ decision: "APPROVED", remarks: "Required docs verified." }).expect(200);

  // Form fee does not count toward admission fee (due must still be 2000) and cannot be reversed
  let records = (await staff.get(`/api/applications/${reg1.id}/records`).expect(200)).body;
  assert.equal(records.fee.due, 2000);
  const formPayment = records.application.payments.find((p) => p.purpose === "APPLICATION_FORM_FEE");
  assert.ok(formPayment);
  await staff.post(`/api/payments/${formPayment.id}/reversal`).send({ reason: "Should be blocked" }).expect(409);

  // Confirm is blocked until admission fee (2000) is paid (form fee of 500 does not satisfy it)
  await staff.post(`/api/applications/${reg1.id}/confirm`).send({ sectionId: section.id }).expect(400);
  await staff.post(`/api/applications/${reg1.id}/payments`).send({ requestKey: "adm-fee-pay-0001", amount: 2000, methodLabel: "Demo cash" }).expect(201);
  await staff.post(`/api/applications/${reg1.id}/confirm`).send({ sectionId: section.id }).expect(201);

  // Cancellation reverses ADMISSION_FEE but keeps APPLICATION_FORM_FEE as POSTED
  await staff.post(`/api/applications/${reg1.id}/cancel`).send({ reason: "Withdrawn" }).expect(200);
  records = (await staff.get(`/api/applications/${reg1.id}/records`).expect(200)).body;
  const afterFormPay = records.application.payments.find((p) => p.purpose === "APPLICATION_FORM_FEE");
  const afterAdmPay = records.application.payments.find((p) => p.purpose === "ADMISSION_FEE");
  assert.equal(afterFormPay.status, "POSTED");
  assert.equal(afterAdmPay.status, "REVERSED");
});
