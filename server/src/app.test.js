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
  const state = { presenters: [], schools: [], years: [], classes: [], sections: [], classYearMappings: [], classYearSections: [], configs: [], feeHeads: [], feeStructures: [], feeStructureDetails: [], lateFeeSetups: [], feeAssignments: [], feeInstallments: [], feeReceipts: [], feeReceiptDetails: [], feeReminders: [], enquiries: [], enquiryStatusHistory: [], followUps: [], applications: [], guardians: [], applicationGuardians: [], decisions: [], payments: [], receipts: [], documents: [], reversals: [], students: [], studentGuardians: [], enrolments: [], throttles: [], parentLinks: [] };
  let nextId = 0;
  const id = () => `row-${++nextId}`;
  const matches = (row, where = {}) => Object.entries(where).every(([key, expected]) => {
    if (key === "OR") return expected.some((item) => matches(row, item));
    if (key === "followUps" && expected.some) return state.followUps.some((item) => item.enquiryId === row.id && matches(item, expected.some));
    const actual = row[key];
    if (expected && typeof expected === "object" && !(expected instanceof Date)) {
      if (Array.isArray(expected.path)) {
        const value = expected.path.reduce((current, key) => current?.[key], actual);
        return value === expected.equals;
      }
      if (Object.hasOwn(expected, "contains") && !String(actual ?? "").toLowerCase().includes(String(expected.contains).toLowerCase())) return false;
      if (Object.hasOwn(expected, "equals") && actual !== expected.equals) return false;
      if (Object.hasOwn(expected, "not") && actual === expected.not) return false;
      if (Object.hasOwn(expected, "gte") && new Date(actual) < new Date(expected.gte)) return false;
      if (Object.hasOwn(expected, "lt") && !(new Date(actual) < new Date(expected.lt))) return false;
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
    if (include.academicYear) result.academicYear = state.years.find((item) => item.id === row.academicYearId) || null;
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
  const withFeeStructure = (row, include = {}) => {
    if (!row) return null;
    const result = { ...row };
    if (include.details) result.details = state.feeStructureDetails.filter((item) => item.feeStructureId === row.id).map((item) => ({ ...item, ...(include.details.include?.feeHead ? { feeHead: state.feeHeads.find((head) => head.id === item.feeHeadId) || null } : {}) }));
    if (include.academicYear) result.academicYear = state.years.find((item) => item.id === row.academicYearId) || null;
    if (include.schoolClass) result.schoolClass = state.classes.find((item) => item.id === row.classId) || null;
    if (include.createdBy) result.createdBy = state.presenters.find((item) => item.id === row.createdById) || null;
    if (include.updatedBy) result.updatedBy = state.presenters.find((item) => item.id === row.updatedById) || null;
    return result;
  };
  const receiptMatches = (item, where = {}) => {
    const flat = { ...where };
    const assignmentWhere = flat.assignment?.is;
    const studentWhere = flat.student?.is;
    delete flat.assignment;
    delete flat.student;
    if (!matches(item, flat)) return false;
    const assignment = state.feeAssignments.find((row) => row.id === item.assignmentId);
    if (assignmentWhere && (!assignment || !matches(assignment, assignmentWhere))) return false;
    const student = state.students.find((row) => row.id === item.studentId);
    if (studentWhere && (!student || !matches(student, studentWhere))) return false;
    return true;
  };
  const hydrateReceipt = (row, include = {}) => {
    if (!row) return null;
    const result = { ...row };
    if (include.details) result.details = state.feeReceiptDetails.filter((item) => item.feeReceiptId === row.id);
    if (include.school) result.school = state.schools.find((item) => item.id === row.schoolId) || null;
    if (include.student) result.student = state.students.find((item) => item.id === row.studentId) || null;
    if (include.assignment) {
      const assignment = state.feeAssignments.find((item) => item.id === row.assignmentId) || null;
      result.assignment = assignment ? { ...assignment, academicYear: state.years.find((item) => item.id === assignment.academicYearId) || null, schoolClass: state.classes.find((item) => item.id === assignment.classId) || null } : null;
    }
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
    feeHead: {
      findUnique: async ({ where }) => state.feeHeads.find((item) => item.id === where.id) || null,
      findFirst: async ({ where = {}, include = {} }) => {
        const row = state.feeHeads.find((item) => matches(item, where)) || null;
        return row && include.createdBy ? { ...row, createdBy: state.presenters.find((user) => user.id === row.createdById) || null, updatedBy: state.presenters.find((user) => user.id === row.updatedById) || null } : row;
      },
      findMany: async ({ where = {}, orderBy, skip = 0, take = 10 }) => {
        let rows = state.feeHeads.filter((item) => matches(item, where) && (!where.id?.in || where.id.in.includes(item.id)));
        if (orderBy?.[0]?.name) rows.sort((a, b) => a.name.localeCompare(b.name));
        return rows.slice(skip, skip + take);
      },
      count: async ({ where = {} }) => state.feeHeads.filter((item) => matches(item, where)).length,
      create: async ({ data }) => {
        if (state.feeHeads.some((item) => item.schoolId === data.schoolId && item.code === data.code)) throw Object.assign(new Error("unique"), { code: "P2002" });
        const row = { id: id(), createdAt: new Date(), updatedAt: new Date(), ...data };
        state.feeHeads.push(row);
        return row;
      },
      update: async ({ where, data }) => Object.assign(state.feeHeads.find((item) => item.id === where.id), data, { updatedAt: new Date() }),
    },
    lateFeeSetup: {
      findFirst: async ({ where = {}, include = {} }) => {
        const row = state.lateFeeSetups.find((item) => matches(item, where)) || null;
        if (!row) return null;
        return { ...row, ...(include.academicYear ? { academicYear: state.years.find((item) => item.id === row.academicYearId) || null } : {}), ...(include.schoolClass ? { schoolClass: state.classes.find((item) => item.id === row.classId) || null } : {}), ...(include.createdBy ? { createdBy: state.presenters.find((item) => item.id === row.createdById) || null } : {}), ...(include.updatedBy ? { updatedBy: state.presenters.find((item) => item.id === row.updatedById) || null } : {}) };
      },
      findMany: async ({ where = {}, include = {} }) => state.lateFeeSetups.filter((item) => matches(item, where)).map((row) => ({ ...row, ...(include.academicYear ? { academicYear: state.years.find((item) => item.id === row.academicYearId) || null } : {}), ...(include.schoolClass ? { schoolClass: state.classes.find((item) => item.id === row.classId) || null } : {}), ...(include.createdBy ? { createdBy: state.presenters.find((item) => item.id === row.createdById) || null } : {}), ...(include.updatedBy ? { updatedBy: state.presenters.find((item) => item.id === row.updatedById) || null } : {}) })),
      create: async ({ data, include = {} }) => {
        if (data.activeKey && state.lateFeeSetups.some((item) => item.schoolId === data.schoolId && item.academicYearId === data.academicYearId && item.classId === data.classId && item.activeKey === data.activeKey)) throw Object.assign(new Error("unique"), { code: "P2002" });
        const row = { id: id(), createdAt: new Date(), updatedAt: new Date(), ...data }; state.lateFeeSetups.push(row);
        return { ...row, ...(include.academicYear ? { academicYear: state.years.find((item) => item.id === row.academicYearId) || null } : {}), ...(include.schoolClass ? { schoolClass: state.classes.find((item) => item.id === row.classId) || null } : {}), ...(include.createdBy ? { createdBy: state.presenters.find((item) => item.id === row.createdById) || null } : {}), ...(include.updatedBy ? { updatedBy: state.presenters.find((item) => item.id === row.updatedById) || null } : {}) };
      },
      update: async ({ where, data, include = {} }) => {
        const current = state.lateFeeSetups.find((item) => item.id === where.id);
        if (data.activeKey && state.lateFeeSetups.some((item) => item.id !== where.id && item.schoolId === (data.schoolId || current.schoolId) && item.academicYearId === (data.academicYearId || current.academicYearId) && item.classId === (data.classId || current.classId) && item.activeKey === data.activeKey)) throw Object.assign(new Error("unique"), { code: "P2002" });
        Object.assign(current, data, { updatedAt: new Date() });
        return { ...current, ...(include.academicYear ? { academicYear: state.years.find((item) => item.id === current.academicYearId) || null } : {}), ...(include.schoolClass ? { schoolClass: state.classes.find((item) => item.id === current.classId) || null } : {}), ...(include.createdBy ? { createdBy: state.presenters.find((item) => item.id === current.createdById) || null } : {}), ...(include.updatedBy ? { updatedBy: state.presenters.find((item) => item.id === current.updatedById) || null } : {}) };
      },
    },
    feeStructure: {
      findUnique: async ({ where }) => state.feeStructures.find((item) => item.id === where.id) || null,
      findFirst: async ({ where = {}, orderBy, include = {} }) => {
        const rows = state.feeStructures.filter((item) => matches(item, where)).sort((a, b) => orderBy?.versionNumber === "desc" ? b.versionNumber - a.versionNumber : 0);
        return withFeeStructure(rows[0], include);
      },
      findMany: async ({ where = {}, orderBy, include = {} }) => {
        const rows = state.feeStructures.filter((item) => matches(item, where));
        if (orderBy?.versionNumber === "desc") rows.sort((a, b) => b.versionNumber - a.versionNumber);
        return rows.map((item) => withFeeStructure(item, include));
      },
      create: async ({ data, include = {} }) => {
        const { details, ...fields } = data;
        const row = { id: id(), createdAt: new Date(), updatedAt: new Date(), ...fields };
        state.feeStructures.push(row);
        for (const line of details?.create || []) state.feeStructureDetails.push({ id: id(), feeStructureId: row.id, createdAt: new Date(), updatedAt: new Date(), ...line });
        return withFeeStructure(row, include);
      },
      update: async ({ where, data, include = {} }) => withFeeStructure(Object.assign(state.feeStructures.find((item) => item.id === where.id), data, { updatedAt: new Date() }), include),
    },
    studentFeeAssignment: {
      findUnique: async ({ where, include = {} }) => { const row = state.feeAssignments.find((item) => item.applicationId === where.applicationId || item.id === where.id); return row ? { ...row, ...(include.installments ? { installments: state.feeInstallments.filter((item) => item.assignmentId === row.id).sort((a, b) => a.installmentNumber - b.installmentNumber) } : {}) } : null; },
      findFirst: async ({ where = {}, include = {} }) => {
        const row = state.feeAssignments.find((item) => item.id === where.id && item.schoolId === where.schoolId && (() => {
          const student = state.students.find((entry) => entry.id === item.studentId);
          const application = state.applications.find((entry) => entry.id === item.applicationId);
          return Boolean(student && application && matches(student, where.student?.is || {}) && matches(application, where.application?.is || {}));
        })());
        if (!row) return null;
        const student = state.students.find((entry) => entry.id === row.studentId);
        const application = state.applications.find((entry) => entry.id === row.applicationId);
        return { ...row, student, application: withApplication(application, include.application?.include || {}), schoolClass: state.classes.find((entry) => entry.id === row.classId), academicYear: state.years.find((entry) => entry.id === row.academicYearId), installments: state.feeInstallments.filter((item) => item.assignmentId === row.id).sort((a, b) => a.installmentNumber - b.installmentNumber), feeReceipts: state.feeReceipts.filter((item) => item.assignmentId === row.id).map((item) => ({ ...item, details: state.feeReceiptDetails.filter((detail) => detail.feeReceiptId === item.id) })) };
      },
      findMany: async ({ where = {}, include = {}, take = 200 }) => state.feeAssignments.filter((item) => {
        const student = state.students.find((entry) => entry.id === item.studentId);
        const application = state.applications.find((entry) => entry.id === item.applicationId);
        return matches(item, Object.fromEntries(Object.entries(where).filter(([key]) => !["student", "application"].includes(key)))) && Boolean(student && application && matches(student, where.student?.is || {}) && matches(application, where.application?.is || {}));
      }).slice(0, take).map((row) => ({ ...row, student: state.students.find((entry) => entry.id === row.studentId), application: withApplication(state.applications.find((entry) => entry.id === row.applicationId), include.application?.include || {}), schoolClass: state.classes.find((entry) => entry.id === row.classId), academicYear: state.years.find((entry) => entry.id === row.academicYearId), installments: state.feeInstallments.filter((item) => item.assignmentId === row.id).sort((a, b) => a.installmentNumber - b.installmentNumber), feeReceipts: state.feeReceipts.filter((item) => item.assignmentId === row.id).map((item) => ({ ...item, details: state.feeReceiptDetails.filter((detail) => detail.feeReceiptId === item.id) })) })),
      create: async ({ data, include = {} }) => { const { installments, ...fields } = data; const row = { id: id(), createdAt: new Date(), ...fields }; state.feeAssignments.push(row); for (const item of installments?.create || []) state.feeInstallments.push({ id: id(), createdAt: new Date(), paidAmount: 0, paidAt: null, assignmentId: row.id, ...item }); return { ...row, ...(include.installments ? { installments: state.feeInstallments.filter((item) => item.assignmentId === row.id).sort((a, b) => a.installmentNumber - b.installmentNumber) } : {}) }; },
    },
    studentFeeInstallment: {
      findFirst: async ({ where = {} }) => state.feeInstallments.find((item) => matches(item, where)) || null,
      update: async ({ where, data }) => { const row = state.feeInstallments.find((item) => item.id === where.id); if (data.paidAmount?.increment != null) row.paidAmount = Number(row.paidAmount || 0) + Number(data.paidAmount.increment); if (data.paidAt) row.paidAt = data.paidAt; return row; },
    },
    feeReceipt: {
      findUnique: async ({ where }) => state.feeReceipts.find((item) => item.requestKey === where.requestKey || item.id === where.id) || null,
      findFirst: async ({ where = {}, include = {} }) => hydrateReceipt(state.feeReceipts.find((item) => matches(item, where)) || null, include),
      findMany: async ({ where = {}, include = {}, orderBy, skip = 0, take }) => {
        const rows = state.feeReceipts.filter((item) => receiptMatches(item, where)).sort((a, b) => orderBy?.createdAt === "desc" ? new Date(b.createdAt) - new Date(a.createdAt) : 0);
        return rows.slice(skip, take == null ? undefined : skip + take).map((item) => hydrateReceipt(item, include));
      },
      count: async ({ where = {} }) => state.feeReceipts.filter((item) => receiptMatches(item, where)).length,
      create: async ({ data, include = {} }) => { const { details, ...fields } = data; const row = { id: id(), createdAt: new Date(), ...fields }; state.feeReceipts.push(row); for (const detail of details?.create || []) state.feeReceiptDetails.push({ id: id(), feeReceiptId: row.id, ...detail }); return hydrateReceipt(row, include); },
      update: async ({ where, data }) => Object.assign(state.feeReceipts.find((item) => item.id === where.id), data),
      updateMany: async ({ where = {}, data }) => { const rows = state.feeReceipts.filter((item) => matches(item, where)); for (const row of rows) Object.assign(row, data); return { count: rows.length }; },
    },
    feeReminder: {
      findMany: async ({ where = {}, orderBy, include = {} }) => {
        const rows = state.feeReminders.filter((item) => matches(item, where)).sort((a, b) => orderBy?.createdAt === "desc" ? new Date(b.createdAt) - new Date(a.createdAt) : new Date(a.createdAt) - new Date(b.createdAt));
        return rows.map((row) => ({ ...row, ...(include.student ? { student: state.students.find((item) => item.id === row.studentId) || null } : {}), ...(include.academicYear ? { academicYear: state.years.find((item) => item.id === row.academicYearId) || null } : {}), ...(include.schoolClass ? { schoolClass: state.classes.find((item) => item.id === row.classId) || null } : {}), ...(include.createdBy ? { createdBy: state.presenters.find((item) => item.id === row.createdById) || null } : {}) }));
      },
      create: async ({ data, include = {} }) => {
        if (state.feeReminders.some((item) => item.requestKey === data.requestKey)) throw Object.assign(new Error("unique"), { code: "P2002" });
        const row = { id: id(), createdAt: new Date(), ...data };
        state.feeReminders.push(row);
        return { ...row, ...(include.student ? { student: state.students.find((item) => item.id === row.studentId) || null } : {}), ...(include.academicYear ? { academicYear: state.years.find((item) => item.id === row.academicYearId) || null } : {}), ...(include.schoolClass ? { schoolClass: state.classes.find((item) => item.id === row.classId) || null } : {}), ...(include.createdBy ? { createdBy: state.presenters.find((item) => item.id === row.createdById) || null } : {}) };
      },
    },
    loginThrottle: {
      findUnique: async ({where}) => state.throttles.find((item)=>item.keyHash===where.keyHash)||null,
      findMany: async ({where}) => where.keyHash.in.map((keyHash)=>state.throttles.find((item)=>item.keyHash===keyHash)).filter(Boolean),
      upsert: async ({where,create,update}) => {let row=state.throttles.find((item)=>item.keyHash===where.keyHash);if(row)Object.assign(row,update);else{row={...create};state.throttles.push(row);}return row;},
      deleteMany: async ({where}) => {state.throttles=state.throttles.filter((item)=>!where.keyHash.in.includes(item.keyHash));return {count:1};},
    },
    school: {
      count: async () => state.schools.length,
      findUnique: async ({ where, include = {} }) => {
        const row = state.schools.find((item) => item.id === (where.id ?? state.schools.find((school) => school.slug === where.slug)?.id)) || null;
        if (!row) return null;
        const result = { ...row };
        if (include.years) result.years = state.years.filter((item) => item.schoolId === row.id && (!include.years.where || matches(item, include.years.where))).sort((a, b) => b.startsOn - a.startsOn);
        if (include.classes) result.classes = state.classes.filter((item) => item.schoolId === row.id && (!include.classes.where || matches(item, include.classes.where))).sort((a, b) => a.sortOrder - b.sortOrder).map((item) => ({ ...item, ...(include.classes.include?.sections ? { sections: state.sections.filter((section) => section.classId === item.id && !section.isArchived) } : {}) }));
        if (include.classYearMappings) result.classYearMappings = state.classYearMappings.filter((mapping) => mapping.schoolId === row.id && (!include.classYearMappings.where || matches(mapping, Object.fromEntries(Object.entries(include.classYearMappings.where).filter(([key]) => key !== "academicYear" && key !== "schoolClass")))) && (!include.classYearMappings.where?.academicYear || matches(state.years.find((year) => year.id === mapping.academicYearId) || {}, include.classYearMappings.where.academicYear)) && (!include.classYearMappings.where?.schoolClass || matches(state.classes.find((item) => item.id === mapping.classId) || {}, include.classYearMappings.where.schoolClass))).map((mapping) => ({ ...mapping, academicYear: state.years.find((year) => year.id === mapping.academicYearId), schoolClass: state.classes.find((item) => item.id === mapping.classId), sections: state.classYearSections.filter((item) => item.academicYearClassId === mapping.id && (!include.classYearMappings.include?.sections?.where || matches(item, include.classYearMappings.include.sections.where))).map((item) => ({ ...item, section: state.sections.find((section) => section.id === item.sectionId) })) }));
        if (include.admissionConfigs) result.admissionConfigs = state.configs.filter((item) => item.schoolId === row.id && item.isActive);
        return result;
      },
      findFirst: async ({ where }) => state.schools.find((item) => matches(item, where)) || null,
      findMany: async () => state.schools.filter((item) => item.isActive).map((school) => ({ ...school, years: state.years.filter((year) => year.schoolId === school.id && !year.isArchived), classes: state.classes.filter((item) => item.schoolId === school.id && !item.isArchived).map((item) => ({ ...item, sections: state.sections.filter((section) => section.classId === item.id && !section.isArchived) })) })),
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.schools.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.schools.find((item) => item.id === where.id), data),
    },
    academicYear: {
      findUnique: async ({ where }) => state.years.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.years.find((item) => matches(item, where) && (!Object.hasOwn(where, "isArchived") || item.isArchived === where.isArchived)) || null,
      findMany: async ({ where = {}, orderBy }) => { const rows = state.years.filter((item) => matches(item, where)); if (orderBy) rows.sort((a, b) => Number(b.isActive) - Number(a.isActive)); return rows; },
      updateMany: async ({ where, data }) => { for (const row of state.years.filter((item) => item.schoolId === where.schoolId)) Object.assign(row, data); return { count: 1 }; },
      create: async ({ data }) => { const row = { id: id(), isArchived: false, createdAt: new Date(), ...data }; state.years.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.years.find((item) => item.id === where.id), data),
    },
    schoolClass: {
      findUnique: async ({ where }) => state.classes.find((item) => item.id === where.id) || null,
      findFirst: async ({ where }) => state.classes.find((item) => matches(item, where) && (!Object.hasOwn(where, "isArchived") || item.isArchived === where.isArchived)) || null,
      findMany: async ({ where = {}, include = {} }) => state.classes.filter((item) => matches(item, where)).map((item) => ({ ...item, ...(include.sections ? { sections: state.sections.filter((section) => section.classId === item.id && !section.isArchived) } : {}) })),
      create: async ({ data }) => { const row = { id: id(), isArchived: false, ...data }; state.classes.push(row); return row; },
      update: async ({ where, data }) => Object.assign(state.classes.find((item) => item.id === where.id), data),
    },
    academicYearClass: {
      findFirst: async ({ where = {} }) => state.classYearMappings.find((item) => matches(item, where)) || null,
      findMany: async ({ where = {} }) => state.classYearMappings.filter((item) => matches(item, where)),
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.classYearMappings.push(row); return row; },
    },
    academicYearClassSection: {
      findFirst: async ({ where = {} }) => state.classYearSections.find((item) => matches(item, where)) || null,
      create: async ({ data }) => { const row = { id: id(), isActive: true, createdAt: new Date(), ...data }; state.classYearSections.push(row); return row; },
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
      create: async ({ data }) => { const { enquiry, ...fields } = data; const row = { id: id(), createdAt: new Date(), updatedAt: new Date(), ...fields }; state.applications.push(row); if (enquiry?.connect) { const linked = state.enquiries.find((item) => item.id === enquiry.connect.id); if (linked) linked.applicationId = row.id; } if (!state.feeStructures.some((item) => item.schoolId === row.schoolId && item.academicYearId === row.academicYearId && item.classId === row.classId)) { const head = { id: id(), schoolId: row.schoolId, name: "Admission Fee", code: "ADM", isActive: true }; state.feeHeads.push(head); const structure = { id: id(), schoolId: row.schoolId, academicYearId: row.academicYearId, classId: row.classId, versionNumber: 1, isActive: true, totalAmount: 500 }; state.feeStructures.push(structure); state.feeStructureDetails.push({ id: id(), feeStructureId: structure.id, feeHeadId: head.id, amount: 500 }); } return row; },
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
  prisma.testState = state;
  return prisma;
}

async function useSchoolAdmin(agent, created) {
  await agent.delete("/api/auth/session").expect(204);
  await agent.post("/api/auth/login").send({username:created.adminCredentials.username,password:created.adminCredentials.temporaryPassword}).expect(200);
}

const fullFeeApproval = { paymentType: "FULL", installmentFrequency: null, installments: [] };

test("database connection failures are reported as unavailable instead of API failures", async () => {
  const prisma = {
    portalUser: {
      count: async () => { throw Object.assign(new Error("database server is offline"), { name: "PrismaClientInitializationError" }); },
    },
  };
  const response = await supertest(createApp({ prisma })).get("/api/auth/state").expect(503);
  assert.deepEqual(response.body, { error: "The configured database connection is unavailable." });
});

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
  const year = (await agent.post(`/api/schools/${school.id}/years`).send({ name: "2026â€“2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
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
  await staff.post(`/api/applications/${draft.id}/decision`).send({ decision: "APPROVED", remarks: "Reviewed for demo.", feeAssignment: fullFeeApproval }).expect(200);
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
  await staff.post(`/api/applications/${publicApplication.body.id}/decision`).send({decision:"APPROVED",remarks:"Documents verified.",feeAssignment:fullFeeApproval}).expect(200);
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
  await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Approved after document verification.", feeAssignment: fullFeeApproval }).expect(200);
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
  await staff.post(`/api/applications/${second.id}/decision`).send({ decision: "APPROVED", remarks: "Approved for capacity test.", feeAssignment: fullFeeApproval }).expect(200);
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

test("Fee Structure Configuration scopes, totals, versions, and protects historical fee amounts", async () => {
  const database = createSetupMemoryPrisma();
  const presenter = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-structure-test-secret" }));
  const otherAdmin = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-structure-test-secret" }));
  await presenter.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const school = (await presenter.post("/api/schools").send({ name: "Structure Test School", slug: "structure-test-school" }).expect(201)).body;
  const otherSchool = (await presenter.post("/api/schools").send({ name: "Other Structure School", slug: "other-structure-school" }).expect(201)).body;
  await useSchoolAdmin(presenter, school);
  const yearOne = (await presenter.post(`/api/schools/${school.school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const yearTwo = (await presenter.post(`/api/schools/${school.school.id}/years`).send({ name: "2027-2028", startsOn: "2027-04-01", endsOn: "2028-03-31", isActive: false }).expect(201)).body;
  const classOne = (await presenter.post(`/api/schools/${school.school.id}/classes`).send({ name: "Class 1", sortOrder: 1 }).expect(201)).body;
  const classTwo = (await presenter.post(`/api/schools/${school.school.id}/classes`).send({ name: "Class 2", sortOrder: 2 }).expect(201)).body;
  await presenter.post("/api/master-data/import").send({ classes: [
    { academicYearName: yearOne.name, className: classOne.name, sections: [] },
    { academicYearName: yearOne.name, className: classTwo.name, sections: [] },
    { academicYearName: yearTwo.name, className: classOne.name, sections: [] },
    { academicYearName: yearTwo.name, className: classTwo.name, sections: [] },
  ] }).expect(200);
  const headOne = (await presenter.post("/api/fee-heads").send({ name: "Tuition", code: "TUIT", defaultAmount: 10 }).expect(201)).body;
  const headTwo = (await presenter.post("/api/fee-heads").send({ name: "Library", code: "LIB", defaultAmount: 20 }).expect(201)).body;
  const inactiveHead = (await presenter.post("/api/fee-heads").send({ name: "Activity", code: "ACT", defaultAmount: 5, isActive: false }).expect(201)).body;
  const masterData = (await presenter.get("/api/my-school").expect(200)).body;
  assert.deepEqual(masterData.years.map((item) => item.id), [yearTwo.id, yearOne.id]);
  assert.deepEqual(masterData.classes.map((item) => item.id), [classOne.id, classTwo.id]);
  assert.equal(masterData.classRecords.find((item) => item.className === "Class 1" && item.academicYearId === yearOne.id).id, classOne.id);
  assert.ok(masterData.classRecords.find((item) => item.className === "Class 1" && item.academicYearId === yearOne.id).mappingId);
  const eligibleHeads = (await presenter.get("/api/fee-heads?status=ACTIVE&page=1&pageSize=100").expect(200)).body.items;
  assert.deepEqual(eligibleHeads.filter((item) => item.code !== "LATE").map((item) => item.id).sort(), [headOne.id, headTwo.id].sort());
  const lateFeeHead = eligibleHeads.find((item) => item.code === "LATE");
  assert.equal(lateFeeHead.name, "LATE FEES");
  await presenter.post("/api/fee-structures").send({ academicYearId: yearTwo.id, classId: classTwo.id, items: [{ feeHeadId: lateFeeHead.id, amount: 20 }] }).expect(409);

  await presenter.post("/api/fee-structures").send({ academicYearId: yearOne.id, classId: classOne.id, items: [{ feeHeadId: headOne.id, amount: -1 }] }).expect(400);
  await presenter.post("/api/fee-structures").send({ academicYearId: yearOne.id, classId: classOne.id, items: [{ feeHeadId: headOne.id, amount: 1 }, { feeHeadId: headOne.id, amount: 2 }] }).expect(400);
  const first = (await presenter.post("/api/fee-structures").send({ academicYearId: yearOne.id, classId: classOne.id, items: [{ feeHeadId: headOne.id, amount: 100 }, { feeHeadId: headTwo.id, amount: 200 }] }).expect(201)).body;
  assert.equal(first.totalAmount, 30);
  assert.equal(first.details.find((item) => item.feeHeadId === headOne.id).amount, 10);
  assert.equal(first.versionNumber, 1);
  await presenter.post("/api/fee-structures").send({ academicYearId: yearOne.id, classId: classOne.id, items: [{ feeHeadId: headOne.id, amount: 100 }] }).expect(409);
  const loaded = (await presenter.get(`/api/fee-structures?academicYearId=${yearOne.id}&classId=${classOne.id}`).expect(200)).body;
  assert.equal(loaded.id, first.id);
  await presenter.patch(`/api/fee-heads/${headOne.id}`).send({ name: headOne.name, code: headOne.code, description: headOne.description, defaultAmount: 150, isActive: true }).expect(200);
  const second = (await presenter.put(`/api/fee-structures/${first.id}`).send({ items: [{ feeHeadId: headOne.id, amount: 150 }, { feeHeadId: headTwo.id, amount: 200 }] }).expect(200)).body;
  assert.equal(second.versionNumber, 2);
  assert.equal(second.totalAmount, 170);
  const third = (await presenter.put(`/api/fee-structures/${second.id}`).send({ items: [{ feeHeadId: headOne.id, amount: 175 }] }).expect(200)).body;
  assert.equal(third.versionNumber, 3);
  assert.equal(third.totalAmount, 150);
  assert.equal(third.details.length, 1);
  const versions = (await presenter.get(`/api/fee-structures/versions?academicYearId=${yearOne.id}&classId=${classOne.id}`).expect(200)).body;
  assert.deepEqual(versions.map((item) => item.versionNumber), [3, 2, 1]);
  assert.equal(versions[1].details.length, 2);
  assert.equal(versions[2].details.find((item) => item.feeHeadId === headOne.id).amount, 10);

  const anotherClass = (await presenter.post("/api/fee-structures").send({ academicYearId: yearOne.id, classId: classTwo.id, items: [{ feeHeadId: headOne.id, amount: 400 }] }).expect(201)).body;
  const anotherYear = (await presenter.post("/api/fee-structures").send({ academicYearId: yearTwo.id, classId: classOne.id, items: [{ feeHeadId: headOne.id, amount: 700 }] }).expect(201)).body;
  assert.equal(anotherClass.totalAmount, 150);
  assert.equal(anotherYear.totalAmount, 150);
  await presenter.post("/api/fee-structures").send({ academicYearId: yearTwo.id, classId: classTwo.id, items: [{ feeHeadId: inactiveHead.id, amount: 5 }] }).expect(409);

  await presenter.patch(`/api/fee-structures/${third.id}/status`).send({ isActive: false }).expect(200);
  const reactivated = (await presenter.patch(`/api/fee-structures/${third.id}/status`).send({ isActive: true }).expect(200)).body;
  assert.equal(reactivated.versionNumber, 4);
  await useSchoolAdmin(otherAdmin, otherSchool);
  await otherAdmin.get(`/api/fee-structures/${first.id}`).expect(404);
});

test("legacy master data import is idempotent and preserves existing database values", async () => {
  const database = createSetupMemoryPrisma();
  const presenter = supertest.agent(createApp({ prisma: database, sessionSecret: "master-import-test-secret" }));
  await presenter.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const school = (await presenter.post("/api/schools").send({ name: "Master Import School", slug: "master-import-school" }).expect(201)).body;
  await useSchoolAdmin(presenter, school);
  const source = { years: [{ name: "2026-2027", startDate: "2026-04-01", endDate: "2027-03-31", isActive: true }], classes: [{ academicYearName: "2026-2027", className: "Nursery", sections: [{ sectionName: "A", seatLimit: 30, enrolledCount: 12 }] }], feeHeads: [{ name: "Admission Fee", code: "ADM", defaultAmount: 500 }] };
  const first = (await presenter.post("/api/master-data/import").send(source).expect(200)).body;
  assert.equal(first.yearsCreated, 1);
  assert.equal(first.classesCreated, 1);
  assert.equal(first.sectionsCreated, 1);
  assert.equal(first.feeHeadsCreated, 1);
  const second = (await presenter.post("/api/master-data/import").send({ ...source, classes: [{ ...source.classes[0], sections: [{ sectionName: "A", seatLimit: 45, enrolledCount: 18 }] }] }).expect(200)).body;
  assert.equal(second.yearsCreated, 0);
  assert.equal(second.classesCreated, 0);
  assert.equal(second.mappingsCreated, 0);
  assert.equal(second.conflicts.length, 1);
  assert.equal(second.feeHeadsCreated, 0);
  const master = (await presenter.get("/api/my-school").expect(200)).body;
  assert.equal(master.years.length, 1);
  assert.equal(master.classRecords.length, 1);
  assert.equal(master.classRecords[0].sections[0].seatLimit, 30);
  assert.equal(master.classRecords[0].sections[0].enrolledCount, 12);
});

test("Fee Head Master validates, persists, filters, edits, and changes status within the signed-in school", async () => {
  const database = createSetupMemoryPrisma();
  const presenter = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-head-test-secret" }));
  const otherAdmin = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-head-test-secret" }));
  const anonymous = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-head-test-secret" }));
  await presenter.post("/api/auth/setup").send({ username: "presenter", password: "presenter-password-123" }).expect(201);
  const school = (await presenter.post("/api/schools").send({ name: "Fee Head School", slug: "fee-head-school" }).expect(201)).body;
  const otherSchool = (await presenter.post("/api/schools").send({ name: "Other Fee School", slug: "other-fee-school" }).expect(201)).body;
  await useSchoolAdmin(presenter, school);
  await anonymous.get("/api/fee-heads").expect(401);
  await presenter.post("/api/fee-heads").send({}).expect(400);
  await presenter.post("/api/fee-heads").send({ name: "Tuition Fee", code: "TUIT", defaultAmount: -1 }).expect(400);
  const created = (await presenter.post("/api/fee-heads").send({ name: "Tuition Fee", code: "tuit", description: "Annual tuition reference", defaultAmount: 2000 }).expect(201)).body;
  assert.equal(created.code, "TUIT");
  assert.equal(created.isActive, true);
  assert.equal(created.defaultAmount, 2000);
  await presenter.post("/api/fee-heads").send({ name: "Another Tuition", code: "TUIT" }).expect(409);
  await presenter.post("/api/fee-heads").send({ name: "Tuition Fee", code: "TUIT2" }).expect(409);
  const detail = (await presenter.get(`/api/fee-heads/${created.id}`).expect(200)).body;
  assert.equal(detail.createdBy.username, school.adminCredentials.username);
  const edited = (await presenter.patch(`/api/fee-heads/${created.id}`).send({ name: "Tuition Fee Revised", code: "IGNORED", description: "Updated reference", defaultAmount: 0, isActive: true }).expect(200)).body;
  assert.equal(edited.name, "TUITION FEE REVISED");
  assert.equal(edited.code, "TUIT");
  assert.equal(edited.defaultAmount, 0);
  assert.equal((await presenter.get("/api/fee-heads?search=revised&status=ACTIVE").expect(200)).body.total, 1);
  await presenter.patch(`/api/fee-heads/${created.id}/status`).send({ isActive: false }).expect(200);
  assert.equal((await presenter.get("/api/fee-heads?status=ACTIVE").expect(200)).body.total, 1);
  assert.equal((await presenter.get("/api/fee-heads?search=TUIT&status=INACTIVE").expect(200)).body.items[0].id, created.id);
  await presenter.patch(`/api/fee-heads/${created.id}/status`).send({ isActive: true }).expect(200);
  await useSchoolAdmin(otherAdmin, otherSchool);
  await otherAdmin.get(`/api/fee-heads/${created.id}`).expect(404);
  assert.equal(await database.feeHead.count({ where: { schoolId: school.school.id } }), 2);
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
  assert.ok(!/aadhaar/i.test(formHtml.replace("DEMO APPLICATION FORM Â· AADHAAR EXCLUDED", "")));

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
  await staff.post(`/api/applications/${reg1.id}/decision`).send({ decision: "APPROVED", remarks: "Required docs verified.", feeAssignment: fullFeeApproval }).expect(200);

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

test("fee assignment options, installment approval, missing structures, and duplicate protection work", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-assignment-secret" }));
  await staff.post("/api/auth/setup").send({ username: "fee-presenter", password: "presenter-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Fee Assignment School", slug: "fee-assignment-school" }).expect(201)).body;
  const school = createdSchool.school;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;
  const application = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Installment Student", guardian: { name: "Student Guardian" } }).expect(201)).body;
  await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
  await staff.get("/api/applications").expect(200).expect(({ body }) => assert.ok(body.some((row) => row.id === application.id)));
  await staff.get(`/api/applications/${application.id}`).expect(200).expect(({ body }) => assert.equal(body.academicYear.name, year.name));
  const options = (await staff.get(`/api/applications/${application.id}/fee-assignment-options`).expect(200)).body;
  assert.equal(options.lines[0].name, "Admission Fee");
  assert.equal(options.totalAmount, 500);
  const feeAssignment = { paymentType: "INSTALLMENT", installmentFrequency: "QUARTERLY", installments: [
    { amount: 125, dueDate: "2027-01-15" }, { amount: 125, dueDate: "2027-04-15" },
    { amount: 125, dueDate: "2027-07-15" }, { amount: 125, dueDate: "2027-10-15" },
  ] };
  await uploadAndApproveStandardDocs(staff, application.id);
  const approved = (await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Verified.", feeAssignment }).expect(200)).body;
  assert.equal(approved.feeAssignment.paymentType, "INSTALLMENT");
  assert.equal(approved.feeAssignment.installments.length, 4);
  assert.equal(approved.feeAssignment.installments.reduce((sum, row) => sum + Number(row.amount), 0), 500);
  assert.equal(approved.feeAssignment.feeSnapshot[0].code, "ADM");
  const quarterlyRows = (await staff.get("/api/student-fee-collections?studentName=Installment").expect(200)).body;
  assert.equal(quarterlyRows.length, 1);
  assert.equal(quarterlyRows[0].paymentType, "Quarterly Installment");
  assert.equal(quarterlyRows[0].paidAmount, 0);
  assert.equal(quarterlyRows[0].balance, 500);
  const quarterlyDetails = (await staff.get(`/api/student-fee-collections/${approved.feeAssignment.id}`).expect(200)).body;
  assert.equal(quarterlyDetails.feeBreakdown[0].code, "ADM");
  assert.equal(quarterlyDetails.installments.length, 4);
  assert.equal(quarterlyDetails.installments[0].status, "UNPAID");
  const qrReceipt = (await staff.post(`/api/student-fee-collections/${approved.feeAssignment.id}/receipts`).send({ requestKey: "quarterly-demo-qr-001", paymentMode: "ONLINE_QR_DEMO", installmentCount: 1, transactionDate: "2027-01-15", demoReference: "QR-DEMO-001" }).expect(201)).body;
  assert.equal(qrReceipt.status, "SUCCESS");
  assert.equal(qrReceipt.isDemo, true);
  assert.equal(qrReceipt.amount, 125);
  assert.match(qrReceipt.receiptNumber, /^FEES-/);
  const replayedQr = (await staff.post(`/api/student-fee-collections/${approved.feeAssignment.id}/receipts`).send({ requestKey: "quarterly-demo-qr-001", paymentMode: "ONLINE_QR_DEMO", installmentCount: 1, transactionDate: "2027-01-15", demoReference: "QR-DEMO-001" }).expect(200)).body;
  assert.equal(replayedQr.duplicate, true);
  assert.equal(replayedQr.id, qrReceipt.id);
  assert.equal(database.testState.feeReceipts.filter((row) => row.requestKey === "quarterly-demo-qr-001").length, 1);
  const secondQr = (await staff.post(`/api/student-fee-collections/${approved.feeAssignment.id}/receipts`).send({ requestKey: "quarterly-demo-qr-002", paymentMode: "ONLINE_QR_DEMO", installmentCount: 1, transactionDate: "2027-04-15", demoReference: "QR-DEMO-002" }).expect(201)).body;
  assert.notEqual(secondQr.id, qrReceipt.id);
  assert.notEqual(secondQr.receiptNumber, qrReceipt.receiptNumber);
  assert.equal(secondQr.amount, 125);
  const quarterlyAfterQr = (await staff.get(`/api/student-fee-collections/${approved.feeAssignment.id}`).expect(200)).body;
  assert.equal(quarterlyAfterQr.paidAmount, 250);
  assert.equal(quarterlyAfterQr.installments[0].status, "PAID");
  assert.equal(quarterlyAfterQr.installments[1].status, "PAID");
  assert.equal(quarterlyAfterQr.receipts.filter((row) => row.status === "SUCCESS").length, 2);
  assert.equal(database.testState.students.length, 1);
  await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Duplicate.", feeAssignment }).expect(409);
  assert.equal(database.testState.feeAssignments.length, 1);

  const monthlyApp = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Monthly Student", guardian: { name: "Monthly Guardian" } }).expect(201)).body;
  await staff.post(`/api/applications/${monthlyApp.id}/register`).send({}).expect(200);
  await uploadAndApproveStandardDocs(staff, monthlyApp.id);
  const monthlyInstallments = Array.from({ length: 12 }, (_, index) => {
    const due = new Date(Date.UTC(2027, index, 15));
    return { amount: index === 0 ? 41.63 : 41.67, dueDate: due.toISOString().slice(0, 10) };
  });
  const monthlyApproved = (await staff.post(`/api/applications/${monthlyApp.id}/decision`).send({ decision: "APPROVED", remarks: "Monthly plan.", feeAssignment: { paymentType: "INSTALLMENT", installmentFrequency: "MONTHLY", installments: monthlyInstallments } }).expect(200)).body;
  assert.equal(monthlyApproved.feeAssignment.installments.length, 12);
  const monthlyRows = (await staff.get(`/api/student-fee-collections?academicYearId=${year.id}&classId=${schoolClass.id}&studentName=Monthly`).expect(200)).body;
  assert.equal(monthlyRows.length, 1);
  assert.equal(monthlyRows[0].paymentType, "Monthly Installment");
  const monthlyDetails = (await staff.get(`/api/student-fee-collections/${monthlyApproved.feeAssignment.id}`).expect(200)).body;
  assert.equal(monthlyDetails.installments.length, 12);
  const chequeReceipt = (await staff.post(`/api/student-fee-collections/${monthlyApproved.feeAssignment.id}/receipts`).send({ requestKey: "monthly-cheque-pending-01", paymentMode: "CHEQUE", installmentCount: 1, chequeNumber: "CHQ-101", chequeDate: "2027-01-15", bankName: "Demo Bank", remarks: "Test pending cheque" }).expect(201)).body;
  assert.equal(chequeReceipt.status, "PENDING");
  const pendingReceipt = (await staff.get(`/api/fee-receipts/${chequeReceipt.id}`).expect(200)).body;
  assert.equal(pendingReceipt.status, "PENDING");
  assert.equal(pendingReceipt.referenceValue.includes("CHQ-101"), true);
  const monthlyStudent = database.testState.students.find((item) => item.applicationId === monthlyApp.id);
  assert.equal(database.testState.feeReceipts.find((item) => item.id === chequeReceipt.id).paymentData.chequeDate, "2027-01-15");
  await staff.get("/api/fee-receipts?studentName=Monthly").expect(400);
  const receiptsByYearAndClass = (await staff.get(`/api/fee-receipts?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(receiptsByYearAndClass.items.some((item) => item.id === chequeReceipt.id), true);
  const receiptsByStudentName = (await staff.get(`/api/fee-receipts?academicYearId=${year.id}&classId=${schoolClass.id}&studentName=Monthly`).expect(200)).body;
  assert.equal(receiptsByStudentName.total, 1);
  assert.equal(receiptsByStudentName.items[0].id, chequeReceipt.id);
  const receiptsByAdmissionNumber = (await staff.get(`/api/fee-receipts?academicYearId=${year.id}&classId=${schoolClass.id}&admissionNo=${monthlyStudent.admissionNo}`).expect(200)).body;
  assert.equal(receiptsByAdmissionNumber.total, 1);
  const receiptSearch = (await staff.get(`/api/fee-receipts?academicYearId=${year.id}&classId=${schoolClass.id}&studentName=Monthly&admissionNo=${monthlyStudent.admissionNo}&paymentMode=CHEQUE&receiptDate=2027-01-15&status=PENDING`).expect(200)).body;
  assert.equal(receiptSearch.total, 1);
  assert.equal(receiptSearch.items[0].id, chequeReceipt.id);
  assert.equal(receiptSearch.items[0].statusLabel, "Pending");
  const receiptCountWhilePending = database.testState.feeReceipts.length;
  await staff.get(`/api/fee-receipts/${chequeReceipt.id}/pdf`).expect(200);
  assert.equal(database.testState.feeReceipts.length, receiptCountWhilePending);
  const monthlyPending = (await staff.get(`/api/student-fee-collections/${monthlyApproved.feeAssignment.id}`).expect(200)).body;
  assert.equal(monthlyPending.paidAmount, 0);
  assert.equal(monthlyPending.pendingAmount, 41.63);
  assert.equal(monthlyPending.installments[0].status, "PENDING");
  await staff.post(`/api/student-fee-collections/${monthlyApproved.feeAssignment.id}/receipts`).send({ requestKey: "monthly-cheque-repeat-01", paymentMode: "CHEQUE", installmentCount: 1, chequeNumber: "CHQ-102", chequeDate: "2027-01-15", bankName: "Demo Bank" }).expect(409);
  await staff.post(`/api/student-fee-collections/receipts/${chequeReceipt.id}/resolve`).send({ decision: "FAILED" }).expect(200);
  const monthlyAfterFailedCheque = (await staff.get(`/api/student-fee-collections/${monthlyApproved.feeAssignment.id}`).expect(200)).body;
  assert.equal(monthlyAfterFailedCheque.paidAmount, 0);
  assert.equal(monthlyAfterFailedCheque.pendingAmount, 0);
  const ddReceipt = (await staff.post(`/api/student-fee-collections/${monthlyApproved.feeAssignment.id}/receipts`).send({ requestKey: "monthly-dd-pending-01", paymentMode: "DD", installmentCount: 1, ddNumber: "DD-101", ddDate: "2027-01-15", bankName: "Demo Bank" }).expect(201)).body;
  assert.equal(ddReceipt.status, "PENDING");
  await staff.post(`/api/student-fee-collections/receipts/${ddReceipt.id}/resolve`).send({ decision: "CLEARED" }).expect(200);
  const monthlyCleared = (await staff.get(`/api/student-fee-collections/${monthlyApproved.feeAssignment.id}`).expect(200)).body;
  assert.equal(monthlyCleared.paidAmount, 41.63);
  assert.equal(monthlyCleared.pendingAmount, 0);
  assert.equal(monthlyCleared.installments[0].status, "PAID");
  await staff.post(`/api/applications/${monthlyApp.id}/decision`).send({ decision: "APPROVED", remarks: "bad sum", feeAssignment: { paymentType: "INSTALLMENT", installmentFrequency: "MONTHLY", installments: [{ amount: 249, dueDate: "2027-01-15" }, { amount: 250, dueDate: "2027-02-15" }] } }).expect(409);

  const fullApp = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Full Payment Student", guardian: { name: "Full Payment Guardian" } }).expect(201)).body;
  await staff.post(`/api/applications/${fullApp.id}/register`).send({}).expect(200);
  await uploadAndApproveStandardDocs(staff, fullApp.id);
  const fullApproved = (await staff.post(`/api/applications/${fullApp.id}/decision`).send({ decision: "APPROVED", remarks: "Full payment plan.", feeAssignment: fullFeeApproval }).expect(200)).body;
  const fullStudent = database.testState.students.find((item) => item.applicationId === fullApp.id);
  const fullBeforePayment = (await staff.get(`/api/student-fee-collections?admissionNo=${encodeURIComponent(fullStudent.admissionNo)}`).expect(200)).body[0];
  assert.equal(fullBeforePayment.paymentType, "Full Payment");
  assert.equal(fullBeforePayment.paidAmount, 0);
  assert.equal(fullBeforePayment.balance, 500);
  database.testState.payments.push(
    { id: "posted-fee-test-01", applicationId: fullApp.id, amount: 500, purpose: "ADMISSION_FEE", status: "POSTED" },
    { id: "reversed-fee-test-01", applicationId: fullApp.id, amount: 200, purpose: "ADMISSION_FEE", status: "REVERSED" },
    { id: "posted-form-test-01", applicationId: fullApp.id, amount: 300, purpose: "APPLICATION_FORM_FEE", status: "POSTED" },
  );
  const fullAfterPayment = (await staff.get(`/api/student-fee-collections/${fullApproved.feeAssignment.id}`).expect(200)).body;
  assert.equal(fullAfterPayment.paidAmount, 500);
  assert.equal(fullAfterPayment.balance, 0);
  assert.equal(fullAfterPayment.paymentStatus, "PAID");

  const cashApp = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Cash Collection Student", guardian: { name: "Cash Guardian" } }).expect(201)).body;
  await staff.post(`/api/applications/${cashApp.id}/register`).send({}).expect(200);
  await uploadAndApproveStandardDocs(staff, cashApp.id);
  const cashApproved = (await staff.post(`/api/applications/${cashApp.id}/decision`).send({ decision: "APPROVED", remarks: "Cash collection test.", feeAssignment: fullFeeApproval }).expect(200)).body;
  const cashReceipt = (await staff.post(`/api/student-fee-collections/${cashApproved.feeAssignment.id}/receipts`).send({ requestKey: "full-cash-receipt-01", paymentMode: "CASH", receiptDate: "2027-01-15", remarks: "Cash test" }).expect(201)).body;
  assert.equal(cashReceipt.status, "SUCCESS");
  assert.equal(cashReceipt.amount, 500);
  assert.equal(database.testState.feeReceiptDetails.filter((row) => row.feeReceiptId === cashReceipt.id).reduce((sum, row) => sum + Number(row.amount), 0), 500);
  assert.equal(database.testState.feeInstallments.filter((row) => row.assignmentId === cashApproved.feeAssignment.id).length, 0);
  await staff.post(`/api/student-fee-collections/${cashApproved.feeAssignment.id}/receipts`).send({ requestKey: "full-cash-repeat-01", paymentMode: "CASH", receiptDate: "2027-01-15" }).expect(409);

  const pendingRows = (await staff.get("/api/student-fee-collections?studentName=Missing%20Structure").expect(200)).body;
  assert.equal(pendingRows.length, 0);

  const noStructureApp = (await staff.post("/api/applications").send({ schoolId: school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Missing Structure Student", guardian: { name: "Other Guardian" } }).expect(201)).body;
  await staff.post(`/api/applications/${noStructureApp.id}/register`).send({}).expect(200);
  await uploadAndApproveStandardDocs(staff, noStructureApp.id);
  database.testState.feeStructures = database.testState.feeStructures.filter((row) => row.classId !== schoolClass.id);
  await staff.get(`/api/applications/${noStructureApp.id}/fee-assignment-options`).expect(409);
  await staff.post(`/api/applications/${noStructureApp.id}/decision`).send({ decision: "APPROVED", remarks: "Missing fee configuration.", feeAssignment: fullFeeApproval }).expect(409);
  assert.equal(database.testState.students.length, 4);
});

test("late fee setup charges once from the server date, stays outside fee balance, and rechecks after failed cheque", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "late-fee-integration-secret" }));
  await staff.post("/api/auth/setup").send({ username: "late-fee-presenter", password: "late-fee-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Late Fee School", slug: "late-fee-school" }).expect(201)).body;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${createdSchool.school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${createdSchool.school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;
  database.testState.classYearMappings.push({ id: "late-fee-active-map", schoolId: createdSchool.school.id, academicYearId: year.id, classId: schoolClass.id, isActive: true });
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [yearText, monthText, dayText] = today.split("-").map(Number);
  const applicableFrom = new Date(Date.UTC(yearText, monthText - 1, dayText - 1)).toISOString().slice(0, 10);
  const setup = (await staff.post("/api/late-fee-setups").send({ academicYearId: year.id, classId: schoolClass.id, amount: 20, applicableFrom, isActive: true }).expect(201)).body;
  assert.equal(setup.amount, 20);
  await staff.post("/api/late-fee-setups").send({ academicYearId: year.id, classId: schoolClass.id, amount: 25, applicableFrom, isActive: true }).expect(409);

  async function applicant(name, paymentType = "FULL") {
    const application = (await staff.post("/api/applications").send({ schoolId: createdSchool.school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: name, guardian: { name: `${name} Parent` } }).expect(201)).body;
    await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
    await uploadAndApproveStandardDocs(staff, application.id);
    const feeAssignment = paymentType === "FULL" ? fullFeeApproval : { paymentType: "INSTALLMENT", installmentFrequency: "MONTHLY", installments: [{ amount: 250, dueDate: "2026-12-28" }, { amount: 250, dueDate: "2027-01-28" }] };
    const approved = (await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Late fee test.", feeAssignment }).expect(200)).body;
    return { application, assignmentId: approved.feeAssignment.id };
  }

  const installment = await applicant("Installment Late Fee Student", "INSTALLMENT");
  const firstInstallment = (await staff.post(`/api/student-fee-collections/${installment.assignmentId}/receipts`).send({ requestKey: "late-installment-first-001", paymentMode: "CASH", installmentCount: 1, receiptDate: today }).expect(201)).body;
  assert.equal(firstInstallment.amount, 270);
  assert.equal(firstInstallment.lateFeeAmount, 20);
  const installmentAfterFirst = (await staff.get(`/api/student-fee-collections/${installment.assignmentId}`).expect(200)).body;
  assert.equal(installmentAfterFirst.paidAmount, 250);
  assert.equal(installmentAfterFirst.balance, 250);
  assert.equal(installmentAfterFirst.lateFeePaid, 20);
  assert.equal(installmentAfterFirst.installments[0].paidAmount, 250);
  const secondInstallment = (await staff.post(`/api/student-fee-collections/${installment.assignmentId}/receipts`).send({ requestKey: "late-installment-second-001", paymentMode: "CASH", installmentCount: 1, receiptDate: today }).expect(201)).body;
  assert.equal(secondInstallment.amount, 250);
  assert.equal(secondInstallment.lateFeeAmount, 0);

  const failedChequeStudent = await applicant("Failed Cheque Late Fee Student");
  const pending = (await staff.post(`/api/student-fee-collections/${failedChequeStudent.assignmentId}/receipts`).send({ requestKey: "late-cheque-pending-001", paymentMode: "CHEQUE", chequeNumber: "CHQ-LATE-1", chequeDate: today, bankName: "Demo Bank" }).expect(201)).body;
  assert.equal(pending.status, "PENDING");
  assert.equal(pending.amount, 520);
  assert.equal(pending.lateFeeAmount, 20);
  const failedReceipt = (await staff.post(`/api/student-fee-collections/receipts/${pending.id}/resolve`).send({ decision: "FAILED" }).expect(200)).body;
  assert.equal(failedReceipt.status, "FAILED");
  const retryQuote = (await staff.get(`/api/student-fee-collections/${failedChequeStudent.assignmentId}`).expect(200)).body;
  assert.equal(retryQuote.lateFeeQuote, 20);
  const retried = (await staff.post(`/api/student-fee-collections/${failedChequeStudent.assignmentId}/receipts`).send({ requestKey: "late-cheque-retry-001", paymentMode: "CASH", receiptDate: today }).expect(201)).body;
  assert.equal(retried.amount, 520);

  const earlyPaid = await applicant("Paid Before Late Fee Date Student");
  database.testState.payments.push({ id: "late-fee-early-payment", applicationId: earlyPaid.application.id, purpose: "ADMISSION_FEE", status: "POSTED", amount: 50, createdAt: new Date(Date.parse(`${applicableFrom}T00:00:00.000Z`) - 86400000) });
  const earlyQuote = (await staff.get(`/api/student-fee-collections/${earlyPaid.assignmentId}`).expect(200)).body;
  assert.equal(earlyQuote.lateFeeQuote, 0);

  await staff.patch(`/api/late-fee-setups/${setup.id}/status`).send({ isActive: false }).expect(200);
  const inactive = await applicant("Inactive Late Fee Setup Student");
  const inactiveQuote = (await staff.get(`/api/student-fee-collections/${inactive.assignmentId}`).expect(200)).body;
  assert.equal(inactiveQuote.lateFeeQuote, 0);

  const studentReport = (await staff.get(`/api/student-fees-report?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(studentReport.rows.reduce((sum, row) => sum + row.lateFees, 0), 40);
  const summaryReport = (await staff.get(`/api/fees-summary-report?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(summaryReport.totalReceived, 1090);
  assert.equal(summaryReport.lateFeesCollected, 40);
  assert.equal(summaryReport.totalBalance, 950);
  const dailyReport = (await staff.get(`/api/fee-collection-reports?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(dailyReport.summary.totalAmountCollected, 1090);
  assert.equal(dailyReport.rows.reduce((sum, row) => sum + row.lateFees, 0), 40);
  const misReport = (await staff.get(`/api/financial-mis-reports?academicYearId=${year.id}`).expect(200)).body;
  assert.equal(misReport.totalCollected, 1090);
  assert.equal(misReport.totalLateFees, 40);
  assert.equal(misReport.totalOutstanding, 950);
});

test("Fee Reminders search active balances and record retry-safe demo reminder history", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-reminder-secret" }));
  await staff.post("/api/auth/setup").send({ username: "reminder-presenter", password: "reminder-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Reminder School", slug: "reminder-school" }).expect(201)).body;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${createdSchool.school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${createdSchool.school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;
  const application = (await staff.post("/api/applications").send({ schoolId: createdSchool.school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Reminder Student", guardian: { name: "Reminder Parent" } }).expect(201)).body;
  await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
  await uploadAndApproveStandardDocs(staff, application.id);
  const approved = (await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Reminder test", feeAssignment: fullFeeApproval }).expect(200)).body;

  await staff.get("/api/fee-reminders?studentName=Reminder").expect(400);
  const list = (await staff.get(`/api/fee-reminders?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(list.length, 1);
  assert.equal(list[0].studentName, "Reminder Student");
  assert.equal(list[0].pendingBalance, 500);
  assert.match(list[0].reminderMessage, /â‚¹500\.00.*Reminder Student.*2026-2027/);
  assert.equal((await staff.get(`/api/fee-reminders?academicYearId=${year.id}&classId=${schoolClass.id}&studentName=No%20Match`).expect(200)).body.length, 0);
  const student = database.testState.students.find((item) => item.applicationId === application.id);
  const byAdmission = (await staff.get(`/api/fee-reminders?academicYearId=${year.id}&classId=${schoolClass.id}&admissionNo=${encodeURIComponent(student.admissionNo)}`).expect(200)).body;
  assert.equal(byAdmission.length, 1);

  const body = { assignmentIds: [approved.feeAssignment.id], pendingAmounts: [{ assignmentId: approved.feeAssignment.id, amount: 500 }], requestKey: "demo-reminder-request-01" };
  const sent = (await staff.post("/api/fee-reminders").send(body).expect(201)).body;
  assert.equal(sent.message, "Reminder marked as sent successfully (Demo â€“ No SMS was sent).");
  assert.equal(sent.reminders[0].statusLabel, "Demo");
  assert.equal(sent.reminders[0].pendingAmount, 500);
  assert.equal(sent.reminders[0].sentBy, createdSchool.adminCredentials.username);
  const repeated = (await staff.post("/api/fee-reminders").send(body).expect(200)).body;
  assert.equal(repeated.duplicate, true);
  assert.equal(database.testState.feeReminders.length, 1);
  const history = (await staff.get(`/api/fee-reminders/${approved.feeAssignment.id}/history`).expect(200)).body;
  assert.equal(history.length, 1);
  assert.match(history[0].message, /Reminder Student/);
  assert.equal(history[0].sentBy, createdSchool.adminCredentials.username);
  assert.ok(history[0].createdAt);
});

test("Fee Collection Reports filter transactions and exclude non-successful payments from collected totals", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "fee-report-secret" }));
  await staff.post("/api/auth/setup").send({ username: "report-presenter", password: "report-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Report School", slug: "report-school" }).expect(201)).body;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${createdSchool.school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${createdSchool.school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;
  const application = (await staff.post("/api/applications").send({ schoolId: createdSchool.school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: "Report Student", guardian: { name: "Report Parent" } }).expect(201)).body;
  await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
  await uploadAndApproveStandardDocs(staff, application.id);
  const approved = (await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Report test", feeAssignment: fullFeeApproval }).expect(200)).body;
  const assignment = database.testState.feeAssignments.find((item) => item.id === approved.feeAssignment.id);
  const student = database.testState.students.find((item) => item.id === assignment.studentId);
  const rows = [
    { id: "report-cash-01", amount: 100, paymentMode: "CASH", status: "SUCCESS", isDemo: false, paymentData: { receiptDate: "2027-01-10" }, receiptNumber: "FEES-REPORT-1", feeHeadNameSnapshot: "Admission Fee" },
    { id: "report-qr-01", amount: 200, paymentMode: "ONLINE_QR_DEMO", status: "SUCCESS", isDemo: true, paymentData: { transactionDate: "2027-02-10" }, receiptNumber: "FEES-REPORT-2", feeHeadNameSnapshot: "Tuition Fee" },
    { id: "report-cheque-01", amount: 50, paymentMode: "CHEQUE", status: "PENDING", isDemo: false, paymentData: { chequeDate: "2027-02-12" }, receiptNumber: "FEES-REPORT-3", feeHeadNameSnapshot: "Admission Fee" },
    { id: "report-dd-01", amount: 25, paymentMode: "DD", status: "FAILED", isDemo: false, paymentData: { ddDate: "2027-02-15" }, receiptNumber: "FEES-REPORT-4", feeHeadNameSnapshot: "Admission Fee" },
  ];
  for (const [index, row] of rows.entries()) {
    database.testState.feeReceipts.push({ id: row.id, schoolId: createdSchool.school.id, assignmentId: assignment.id, applicationId: application.id, studentId: student.id, receiptNumber: row.receiptNumber, amount: row.amount, paymentMode: row.paymentMode, status: row.status, isDemo: row.isDemo, paymentData: row.paymentData, createdAt: new Date(Date.UTC(2027, index, 15)) });
    database.testState.feeReceiptDetails.push({ id: `report-detail-${index}`, feeReceiptId: row.id, feeHeadNameSnapshot: row.feeHeadNameSnapshot, amount: row.amount });
  }
  database.testState.payments.push({ id: "report-reversed-legacy", applicationId: application.id, amount: 75, purpose: "ADMISSION_FEE", status: "REVERSED", methodLabel: "Demo cash", createdAt: new Date("2027-02-16T00:00:00.000Z") });

  await staff.get("/api/fee-collection-reports").expect(400);
  await staff.get(`/api/fee-collection-reports?academicYearId=${year.id}`).expect(400);
  const all = (await staff.get(`/api/fee-collection-reports?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(all.summary.totalFeeAssigned, 500);
  assert.equal(all.summary.totalAmountCollected, 300);
  assert.equal(all.summary.totalOutstanding, 200);
  assert.equal(all.summary.totalSuccessfulTransactions, 2);
  assert.equal(all.summary.pendingPaymentAmount, 50);
  assert.equal(all.breakdowns.classWise[0].collected, 300);
  assert.equal(all.rows.length, 2);
  assert.equal(new Set(all.rows.map((item) => item.receiptNumber)).size, 2);
  assert.equal(all.rows.every((item) => item.totalFees === 500), true);
  assert.equal(all.rows.reduce((sum, item) => sum + item.paymentAmount, 0), 300);
  assert.equal(all.rows.find((item) => item.receiptNumber === "FEES-REPORT-2").isDemo, true);
  assert.equal(all.rows.find((item) => item.receiptNumber === "FEES-REPORT-2").paymentModeLabel, "Online QR (Demo)");
  assert.equal(all.rows[0].receiptNumber, "FEES-REPORT-2");
  assert.equal(all.breakdowns.feeHeadWise.reduce((sum, item) => sum + item.amount, 0), 300);
  const dateFiltered = (await staff.get(`/api/fee-collection-reports?academicYearId=${year.id}&classId=${schoolClass.id}&fromDate=2027-02-01&toDate=2027-02-28`).expect(200)).body;
  assert.equal(dateFiltered.rows.length, 1);
  assert.equal(dateFiltered.summary.totalAmountCollected, 200);
  assert.equal(dateFiltered.summary.totalFeeAssigned, all.summary.totalFeeAssigned);
  assert.equal(dateFiltered.summary.totalOutstanding, all.summary.totalOutstanding);
  assert.equal(dateFiltered.breakdowns.classWise[0].collected, 200);
  await staff.get(`/api/fee-collection-reports?academicYearId=${year.id}&classId=${schoolClass.id}&fromDate=2027-03-01&toDate=2027-02-01`).expect(400);
});

test("Student Fees Report returns one name-sorted row per approved assignment with successful payments only", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "student-fees-report-secret" }));
  await staff.post("/api/auth/setup").send({ username: "student-fees-presenter", password: "student-fees-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Student Fees School", slug: "student-fees-school" }).expect(201)).body;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${createdSchool.school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${createdSchool.school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;

  async function approveApplicant(name) {
    const application = (await staff.post("/api/applications").send({ schoolId: createdSchool.school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: name, guardian: { name: `${name} Parent` } }).expect(201)).body;
    await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
    await uploadAndApproveStandardDocs(staff, application.id);
    const approved = (await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Student fee report test.", feeAssignment: fullFeeApproval }).expect(200)).body;
    return database.testState.feeAssignments.find((item) => item.id === approved.feeAssignment.id);
  }

  const zaraAssignment = await approveApplicant("Zara Student");
  const amyAssignment = await approveApplicant("Amy Student");
  for (const [index, receipt] of [
    { amount: 125, status: "SUCCESS" },
    { amount: 75, status: "SUCCESS" },
    { amount: 50, status: "PENDING" },
    { amount: 25, status: "FAILED" },
    { amount: 30, status: "CANCELLED" },
  ].entries()) {
    database.testState.feeReceipts.push({ id: `student-fees-report-receipt-${index}`, schoolId: createdSchool.school.id, assignmentId: amyAssignment.id, amount: receipt.amount, paymentMode: "CASH", status: receipt.status, paymentData: {}, createdAt: new Date(Date.UTC(2027, index, 1)) });
  }

  await staff.get("/api/student-fees-report").expect(400);
  await staff.get(`/api/student-fees-report?academicYearId=${year.id}`).expect(400);
  const result = (await staff.get(`/api/student-fees-report?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(result.rows.length, 2);
  assert.deepEqual(result.rows.map((row) => row.studentName), ["Amy Student", "Zara Student"]);
  assert.deepEqual(result.rows.map((row) => [row.totalFees, row.paidFees, row.pendingFees]), [[500, 200, 300], [500, 0, 500]]);
  assert.equal(new Set(result.rows.map((row) => row.id)).size, 2);
  assert.ok(zaraAssignment);
  await staff.get("/api/balance-fees-report").expect(400);
  await staff.get(`/api/balance-fees-report?academicYearId=${year.id}`).expect(400);
  database.testState.feeReceipts.push({ id: "balance-fees-paid-in-full", schoolId: createdSchool.school.id, assignmentId: zaraAssignment.id, amount: 500, paymentMode: "CASH", status: "SUCCESS", paymentData: {}, createdAt: new Date() });
  const balanceReport = (await staff.get(`/api/balance-fees-report?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.deepEqual(balanceReport.rows.map((row) => [row.studentName, row.totalFees, row.paidFees, row.balanceFees]), [["Amy Student", 500, 200, 300]]);
  assert.deepEqual(balanceReport.totals, { totalFees: 500, paidFees: 200, balanceFees: 300 });
});

test("Fees Summary Report groups saved fee snapshots and successful receipt modes without double-counting", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "fees-summary-report-secret" }));
  await staff.post("/api/auth/setup").send({ username: "fees-summary-presenter", password: "fees-summary-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Fees Summary School", slug: "fees-summary-school" }).expect(201)).body;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${createdSchool.school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${createdSchool.school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;

  async function approveApplicant(name) {
    const application = (await staff.post("/api/applications").send({ schoolId: createdSchool.school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: name, guardian: { name: `${name} Parent` } }).expect(201)).body;
    await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
    await uploadAndApproveStandardDocs(staff, application.id);
    const approved = (await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Fees summary test.", feeAssignment: fullFeeApproval }).expect(200)).body;
    return { applicationId: application.id, assignment: database.testState.feeAssignments.find((item) => item.id === approved.feeAssignment.id) };
  }

  const first = await approveApplicant("First Student");
  const second = await approveApplicant("Second Student");
  for (const assignment of [first.assignment, second.assignment]) {
    assignment.feeSnapshot = [
      { feeHeadId: "saved-admission-head", name: "Admission Fee", amount: 300 },
      { feeHeadId: "saved-tuition-head", name: "Tuition Fee", amount: 200 },
    ];
  }
  const firstStudent = database.testState.students.find((student) => student.applicationId === first.applicationId);
  const secondStudent = database.testState.students.find((student) => student.applicationId === second.applicationId);
  const feeReceipts = [
    { student: firstStudent, assignment: first.assignment, number: "SUMMARY-CASH-1", mode: "CASH", status: "SUCCESS", amount: 100 },
    { student: firstStudent, assignment: first.assignment, number: "SUMMARY-CHQ-PENDING", mode: "CHEQUE", status: "PENDING", amount: 50 },
    { student: firstStudent, assignment: first.assignment, number: "SUMMARY-DD-1", mode: "DD", status: "SUCCESS", amount: 75 },
    { student: firstStudent, assignment: first.assignment, number: "SUMMARY-QR-1", mode: "ONLINE_QR_DEMO", status: "SUCCESS", amount: 125 },
    { student: firstStudent, assignment: first.assignment, number: "SUMMARY-FAILED-1", mode: "CASH", status: "FAILED", amount: 40 },
    { student: firstStudent, assignment: first.assignment, number: "SUMMARY-CANCELLED-1", mode: "DD", status: "CANCELLED", amount: 30 },
    { student: secondStudent, assignment: second.assignment, number: "SUMMARY-CASH-2", mode: "CASH", status: "SUCCESS", amount: 100 },
  ];
  for (const [index, item] of feeReceipts.entries()) database.testState.feeReceipts.push({ id: `fees-summary-receipt-${index}`, schoolId: createdSchool.school.id, assignmentId: item.assignment.id, applicationId: item.assignment.applicationId, studentId: item.student.id, receiptNumber: item.number, amount: item.amount, paymentMode: item.mode, status: item.status, paymentData: {}, createdAt: new Date(Date.UTC(2027, index, 1)) });
  const legacyPaymentId = "fees-summary-legacy-posted";
  database.testState.payments.push({ id: legacyPaymentId, applicationId: first.applicationId, requestKey: "fees-summary-legacy-request", amount: 50, purpose: "ADMISSION_FEE", status: "POSTED", methodLabel: "Cash", createdAt: new Date("2027-02-01T00:00:00.000Z") });
  database.testState.receipts.push({ id: "fees-summary-legacy-receipt-id", paymentId: legacyPaymentId, number: "SUMMARY-LEGACY-CASH", issuedAt: new Date("2027-02-01T00:00:00.000Z") });

  const studentReport = (await staff.get(`/api/student-fees-report?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  const summary = (await staff.get(`/api/fees-summary-report?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  await staff.get("/api/fees-summary-report").expect(400);
  assert.equal(studentReport.rows.length, 2);
  assert.equal(studentReport.rows.reduce((total, row) => total + row.totalFees, 0), summary.grandTotal);
  assert.equal(studentReport.rows.reduce((total, row) => total + row.paidFees, 0), summary.totalReceived);
  assert.equal(studentReport.rows.reduce((total, row) => total + row.pendingFees, 0), summary.totalBalance);
  assert.equal(summary.grandTotal, 1000);
  assert.equal(summary.totalReceived, 450);
  assert.equal(summary.totalBalance, 550);
  assert.equal(summary.totalStudents, 2);
  assert.deepEqual(summary.feeHeadRows.map((row) => [row.feeType, row.amount, row.students, row.total]), [["Admission Fee", 300, 2, 600], ["Tuition Fee", 200, 2, 400]]);
  assert.equal(summary.paymentModeRows.find((row) => row.mode === "Cash").receiptCount, 3);
  assert.equal(summary.paymentModeRows.find((row) => row.mode === "Cash").amount, 250);
  assert.equal(summary.paymentModeRows.at(-1).amount, summary.totalReceived);
  assert.equal(summary.receiptNumbers.length, 5);
  assert.equal(summary.receiptNumbers.includes("SUMMARY-CHQ-PENDING"), false);
  assert.equal(summary.pendingChequeDd, 50);
});

test("Financial MIS Reports reconcile with Student Fees Report and exclude non-success payments", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "financial-mis-report-secret" }));
  await staff.post("/api/auth/setup").send({ username: "financial-mis-presenter", password: "financial-mis-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Financial MIS School", slug: "financial-mis-school" }).expect(201)).body;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${createdSchool.school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${createdSchool.school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;

  async function approveApplicant(name) {
    const application = (await staff.post("/api/applications").send({ schoolId: createdSchool.school.id, academicYearId: year.id, classId: schoolClass.id, applicantName: name, guardian: { name: `${name} Parent` } }).expect(201)).body;
    await staff.post(`/api/applications/${application.id}/register`).send({}).expect(200);
    await uploadAndApproveStandardDocs(staff, application.id);
    const approved = (await staff.post(`/api/applications/${application.id}/decision`).send({ decision: "APPROVED", remarks: "Financial MIS test.", feeAssignment: fullFeeApproval }).expect(200)).body;
    return { applicationId: application.id, assignment: database.testState.feeAssignments.find((item) => item.id === approved.feeAssignment.id) };
  }

  const full = await approveApplicant("Full Payment Student");
  const installment = await approveApplicant("Installment Student");
  for (const { assignment } of [full, installment]) assignment.feeSnapshot = [
    { feeHeadId: "mis-admission-head", name: "Admission Fee", amount: 300 },
    { feeHeadId: "mis-tuition-head", name: "Tuition Fee", amount: 200 },
  ];
  full.assignment.paymentType = "FULL";
  installment.assignment.paymentType = "INSTALLMENT";
  database.testState.feeInstallments.push(
    { id: "mis-installment-1", assignmentId: installment.assignment.id, installmentNumber: 1, amount: 250, paidAmount: 200, dueAt: new Date("2026-01-15T00:00:00.000Z") },
    { id: "mis-installment-2", assignmentId: installment.assignment.id, installmentNumber: 2, amount: 250, paidAmount: 0, dueAt: new Date("2027-12-15T00:00:00.000Z") },
  );
  const fullStudent = database.testState.students.find((student) => student.applicationId === full.applicationId);
  const installmentStudent = database.testState.students.find((student) => student.applicationId === installment.applicationId);
  const transactions = [
    { student: fullStudent, assignment: full.assignment, mode: "CASH", status: "SUCCESS", amount: 100, headId: "mis-admission-head", headName: "Admission Fee" },
    { student: fullStudent, assignment: full.assignment, mode: "ONLINE_QR_DEMO", status: "SUCCESS", amount: 50, headId: "mis-tuition-head", headName: "Tuition Fee", isDemo: true },
    { student: installmentStudent, assignment: installment.assignment, mode: "DD", status: "SUCCESS", amount: 200, headId: "mis-tuition-head", headName: "Tuition Fee" },
    { student: installmentStudent, assignment: installment.assignment, mode: "CHEQUE", status: "PENDING", amount: 50 },
    { student: installmentStudent, assignment: installment.assignment, mode: "CASH", status: "FAILED", amount: 40 },
    { student: installmentStudent, assignment: installment.assignment, mode: "DD", status: "CANCELLED", amount: 30 },
  ];
  for (const [index, transaction] of transactions.entries()) {
    const id = `mis-report-receipt-${index}`;
    database.testState.feeReceipts.push({ id, schoolId: createdSchool.school.id, assignmentId: transaction.assignment.id, applicationId: transaction.assignment.applicationId, studentId: transaction.student.id, receiptNumber: `MIS-${index + 1}`, amount: transaction.amount, paymentMode: transaction.mode, status: transaction.status, isDemo: transaction.isDemo || false, paymentData: {}, createdAt: new Date(Date.UTC(2026, index, 1)) });
    if (transaction.headId) database.testState.feeReceiptDetails.push({ id: `mis-report-detail-${index}`, feeReceiptId: id, feeHeadId: transaction.headId, feeHeadNameSnapshot: transaction.headName, amount: transaction.amount });
  }

  await staff.get("/api/financial-mis-reports").expect(400);
  const studentReport = (await staff.get(`/api/student-fees-report?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  const report = (await staff.get(`/api/financial-mis-reports?academicYearId=${year.id}`).expect(200)).body;
  assert.equal(studentReport.rows.reduce((sum, row) => sum + row.totalFees, 0), report.totalExpected);
  assert.equal(studentReport.rows.reduce((sum, row) => sum + row.paidFees, 0), report.totalCollected);
  assert.equal(studentReport.rows.reduce((sum, row) => sum + row.pendingFees, 0), report.totalOutstanding);
  assert.equal(report.totalExpected, 1000);
  assert.equal(report.totalCollected, 350);
  assert.equal(report.totalOutstanding, 650);
  assert.equal(report.totalOverdue, 50);
  assert.equal(report.fullPaymentMissingDueDateBalance, 350);
  assert.equal(report.demoCollected, 50);
  assert.equal(report.classes.length, 1);
  assert.deepEqual([report.classes[0].students, report.classes[0].expected, report.classes[0].collected, report.classes[0].outstanding, report.classes[0].collectionPercent], [2, 1000, 350, 650, 35]);
  assert.deepEqual(report.feeHeads.map((row) => [row.feeHeadName, row.expected, row.collected, row.outstanding]), [["Admission Fee", 600, 100, 500], ["Tuition Fee", 400, 250, 150]]);
  assert.deepEqual(report.studentStatuses.map((row) => [row.status, row.count, row.outstanding]), [["Fully Paid", 0, 0], ["Partly Paid", 2, 650], ["Not Paid", 0, 0], ["Total", 2, 650]]);
  const filtered = (await staff.get(`/api/financial-mis-reports?academicYearId=${year.id}&classId=${schoolClass.id}`).expect(200)).body;
  assert.equal(filtered.totalExpected, report.totalExpected);
  assert.equal(filtered.totalCollected, report.totalCollected);
});

test("local application import preserves the application number and is retry-safe", async () => {
  const database = createSetupMemoryPrisma();
  const staff = supertest.agent(createApp({ prisma: database, sessionSecret: "local-import-secret" }));
  await staff.post("/api/auth/setup").send({ username: "import-presenter", password: "presenter-password-123" }).expect(201);
  const createdSchool = (await staff.post("/api/schools").send({ name: "Local Import School", slug: "local-import-school" }).expect(201)).body;
  const school = createdSchool.school;
  await useSchoolAdmin(staff, createdSchool);
  const year = (await staff.post(`/api/schools/${school.id}/years`).send({ name: "2026-2027", startsOn: "2026-04-01", endsOn: "2027-03-31", isActive: true }).expect(201)).body;
  const schoolClass = (await staff.post(`/api/schools/${school.id}/classes`).send({ name: "Nursery", sortOrder: 1 }).expect(201)).body;
  await staff.put(`/api/schools/${school.id}/admission-config?yearId=${year.id}&classId=${schoolClass.id}`).send({ requiredFields: [], documentTypes: ["Birth Certificate"], entranceExamEnabled: false, examMaximumScore: null, interviewEnabled: false, interviewRequired: false, admissionFee: 500 }).expect(201);
  const body = { localId: "app-local-test11", reference: "APP-2026-010", academicYearName: year.name, className: schoolClass.name, applicantName: "test11 test11 test11", applicantData: { firstName: "test11", lastName: "test11", dob: "2020-01-02" }, guardian: { name: "teest", phone: "3333333333", email: "" }, customFieldValues: {} };
  const first = await staff.post("/api/local-application-imports").send(body).expect(201);
  assert.equal(first.body.reference, "APP-2026-010");
  assert.equal((await staff.get(`/api/applications/${first.body.id}`).expect(200)).body.status, "REGISTERED");
  const uploaded = (await staff.post(`/api/applications/${first.body.id}/documents`).send({ type: "Birth Certificate", fileName: "test11.jpg", contentBase64: Buffer.from("preserved local document").toString("base64") }).expect(201)).body;
  await staff.patch(`/api/documents/${uploaded.id}/review`).send({ reviewStatus: "APPROVED" }).expect(200);
  assert.equal((await staff.get(`/api/applications/${first.body.id}`).expect(200)).body.documents[0].reviewStatus, "APPROVED");
  const repeated = await staff.post("/api/local-application-imports").send(body).expect(200);
  assert.equal(repeated.body.id, first.body.id);
  assert.equal(database.testState.applications.length, 1);
});
