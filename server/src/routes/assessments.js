import { z } from "zod";
import { assertTransition } from "../domain/statusFlow.js";
import { requiredDocumentTypesFromRules } from "../domain/documentRules.js";

const fail = (res, status, error) => res.status(status).json({ error });
const slotInput = z.object({ schoolId: z.string().min(1), academicYearId: z.string().min(1), classId: z.string().min(1), startsAt: z.string().datetime(), capacity: z.number().int().min(1).max(10000), maximumScore: z.number().positive().max(100000).optional() });
const resultInput = z.object({ slotId: z.string().min(1), score: z.number().min(0).max(100000), remarks: z.string().trim().max(1000).optional().default("") });
const interviewInput = z.object({ slotId: z.string().min(1), outcome: z.string().trim().min(1).max(80), remarks: z.string().trim().max(1000).optional().default("") });

const batchResultsInput = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  classId: z.string().min(1),
  items: z.array(z.object({
    applicationId: z.string().min(1),
    examSlotId: z.string().min(1).optional().nullable(),
    testScore: z.number().min(0).max(100000).nullable().optional(),
    interviewSlotId: z.string().min(1).optional().nullable(),
    interviewScore: z.number().min(0).max(100000).nullable().optional(),
    remarks: z.string().trim().max(1000).optional().default(""),
  })).min(1).max(200),
});

const meritSelectionInput = z.object({
  schoolId: z.string().min(1),
  academicYearId: z.string().min(1),
  classId: z.string().min(1),
  mode: z.enum(["AUTOMATIC", "MANUAL"]),
  selectedIds: z.array(z.string().min(1)).max(500),
  sendForApproval: z.boolean().optional().default(false),
});

function hasVerifiedRequiredDocs(app) {
  const required = requiredDocumentTypesFromRules(app.rulesSnapshot || {});
  if (!required.length) return { verified: true, verifiedCount: 0, requiredCount: 0 };
  const latest = new Map();
  const docs = [...(app.documents || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  for (const doc of docs) {
    if (!latest.has(doc.typeSnapshot)) latest.set(doc.typeSnapshot, doc.reviewStatus);
  }
  const verifiedCount = required.filter((type) => latest.get(type) === "APPROVED").length;
  return { verified: verifiedCount === required.length, verifiedCount, requiredCount: required.length };
}

function parseNumericScore(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(String(raw).trim());
  return Number.isFinite(num) ? num : null;
}

function deriveStage(app, { testRequired, interviewRequired, testScore, interviewDone, waitlistEntry, meritStatus }) {
  if (app.status === "APPROVED") return "Fee Payment Pending";
  if (app.status === "CONFIRMED") return "Confirmed";
  if (app.status === "REJECTED") return "Rejected";
  if (app.status === "CANCELLED") return "Cancelled";
  if (app.status === "WAITLISTED") return waitlistEntry?.position ? `Waiting #${waitlistEntry.position}` : "Waiting List";
  if (meritStatus === "PRINCIPAL_APPROVAL_PENDING" || meritStatus === "SELECTED") return "Principal Approval Pending";
  if (testRequired && testScore === null) return "Assessment Pending";
  if (interviewRequired && !interviewDone) return "Interview Pending";
  return "Awaiting Merit Selection";
}

function displayStatusLabel(dbStatus) {
  if (dbStatus === "REGISTERED") return "Under Review";
  if (dbStatus === "WAITLISTED") return "Waiting List";
  if (dbStatus === "APPROVED") return "Approved";
  if (dbStatus === "CONFIRMED") return "Confirmed";
  if (dbStatus === "REJECTED") return "Rejected";
  if (dbStatus === "RETURNED") return "Returned";
  if (dbStatus === "CANCELLED") return "Cancelled";
  return dbStatus;
}

function resolveWeightage(config, rules = {}) {
  const testWeight = Number(rules.testWeightage ?? config?.testWeightage ?? 0);
  const interviewWeight = Number(rules.interviewWeightage ?? config?.interviewWeightage ?? 0);
  if (testWeight > 0 || interviewWeight > 0) {
    return {
      configured: true,
      testWeightage: testWeight,
      interviewWeightage: interviewWeight,
    };
  }
  return {
    configured: false,
    testWeightage: config?.entranceExamEnabled ? 100 : 0,
    interviewWeightage: 0,
  };
}

function computeMeritPercent({ testScore, examMax, interviewScore, interviewMax, examEnabled, interviewEnabled, weightage }) {
  const examPct = examEnabled && testScore !== null && examMax > 0 ? Math.min(100, (testScore / examMax) * 100) : null;
  const intPct = interviewEnabled && interviewScore !== null && interviewMax > 0 ? Math.min(100, (interviewScore / interviewMax) * 100) : null;

  if (!examEnabled && !interviewEnabled) return null;
  if (weightage.configured && (examPct !== null || intPct !== null)) {
    const totalWeight = (examPct !== null ? weightage.testWeightage : 0) + (intPct !== null ? weightage.interviewWeightage : 0);
    if (totalWeight > 0) {
      const score = ((examPct ?? 0) * (examPct !== null ? weightage.testWeightage : 0) + (intPct ?? 0) * (intPct !== null ? weightage.interviewWeightage : 0)) / totalWeight;
      return Number(score.toFixed(1));
    }
  }
  if (examPct !== null) return Number(examPct.toFixed(1));
  if (intPct !== null) return Number(intPct.toFixed(1));
  return null;
}

async function getSeatSummary(prisma, schoolId, academicYearId, classId) {
  const sections = await prisma.section.findMany({
    where: { schoolId, classId, isArchived: false },
    orderBy: { name: "asc" },
  });
  const sectionIds = sections.map((s) => s.id);
  const enrolledCount = sectionIds.length
    ? await prisma.enrolment.count({
        where: { sectionId: { in: sectionIds }, academicYearId, isActive: true },
      })
    : 0;
  const totalSeats = sections.reduce((sum, s) => sum + Number(s.seatLimit || 0), 0);
  return {
    totalSeats,
    enrolledSeats: enrolledCount,
    availableSeats: Math.max(0, totalSeats - enrolledCount),
    sections: sections.map((s) => ({ id: s.id, name: s.name, seatLimit: s.seatLimit })),
  };
}

export function registerAssessmentRoutes(app, prisma) {
  app.get("/api/assessments", async (req, res, next) => {
    const { schoolId, yearId, classId } = req.query;
    if (![schoolId, yearId, classId].every((value) => typeof value === "string" && value)) return fail(res, 400, "schoolId, yearId and classId are required.");
    try {
      const scope = { schoolId, academicYearId: yearId, classId };
      const [exams, interviews, applications] = await Promise.all([
        prisma.entranceExamSlot.findMany({ where: scope, include: { results: { include: { application: { select: { id: true, applicantName: true, reference: true, status: true } } } } }, orderBy: { startsAt: "asc" } }),
        prisma.interviewSlot.findMany({ where: scope, include: { results: { include: { application: { select: { id: true, applicantName: true, reference: true, status: true } } } } }, orderBy: { startsAt: "asc" } }),
        prisma.application.findMany({ where: { ...scope, status: { in: ["REGISTERED", "APPROVED", "WAITLISTED"] } }, include: { examResults: { include: { slot: true } }, interviewResults: { include: { slot: true } }, waitlistEntry: true }, orderBy: { registeredAt: "asc" } }),
      ]);
      const merit = applications.map((item) => {
        const relevant = item.examResults.filter((row) => row.slot.schoolId === schoolId && row.slot.academicYearId === yearId && row.slot.classId === classId).sort((a, b) => new Date(b.slot.startsAt) - new Date(a.slot.startsAt));
        return { id: item.id, applicantName: item.applicantName, reference: item.reference, status: item.status, score: relevant.length ? Number(relevant[0].score) : null, waitlist: item.waitlistEntry };
      }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.applicantName.localeCompare(b.applicantName));
      let rank = 0; let prior = Symbol();
      for (const row of merit) { if (row.score !== null) { if (row.score !== prior) rank++; row.rank = rank; prior = row.score; } else row.rank = null; }
      res.json({ exams, interviews, merit });
    } catch (error) { next(error); }
  });
  app.post("/api/exam-slots", async (req, res, next) => {
    const parsed = slotInput.safeParse(req.body); if (!parsed.success) return fail(res, 400, "Enter a valid exam slot, capacity and maximum score.");
    const input = parsed.data; if (input.maximumScore === undefined) return fail(res, 400, "Exam slots need a maximum score.");
    try {
      const config = await prisma.admissionConfig.findFirst({ where: { schoolId: input.schoolId, academicYearId: input.academicYearId, classId: input.classId, isActive: true }, orderBy: { version: "desc" } });
      if (!config?.entranceExamEnabled || Number(input.maximumScore) !== Number(config.examMaximumScore)) return fail(res, 400, "The exam maximum must match the active admission settings.");
      res.status(201).json(await prisma.entranceExamSlot.create({ data: { ...input, startsAt: new Date(input.startsAt), maximumScore: input.maximumScore } }));
    } catch (error) { next(error); }
  });
  app.patch("/api/exam-slots/:id", async (req, res, next) => {
    const parsed = slotInput.partial().omit({ schoolId: true, academicYearId: true, classId: true }).safeParse(req.body); if (!parsed.success || !Object.keys(parsed.data || {}).length) return fail(res, 400, "Provide valid exam slot changes.");
    try { const slot = await prisma.entranceExamSlot.findUnique({ where: { id: req.params.id } }); if (!slot) return fail(res, 404, "Exam slot not found."); const data = { ...parsed.data, ...(parsed.data.startsAt ? { startsAt: new Date(parsed.data.startsAt) } : {}) }; if (parsed.data.maximumScore !== undefined) { const config = await prisma.admissionConfig.findFirst({ where: { schoolId: slot.schoolId, academicYearId: slot.academicYearId, classId: slot.classId, isActive: true }, orderBy: { version: "desc" } }); if (Number(parsed.data.maximumScore) !== Number(config?.examMaximumScore)) return fail(res, 400, "The exam maximum must match the active admission settings."); } if (parsed.data.capacity !== undefined && parsed.data.capacity < await prisma.examResult.count({ where: { slotId: slot.id } })) return fail(res, 409, "Capacity cannot be lower than the assigned applicants."); res.json(await prisma.entranceExamSlot.update({ where: { id: slot.id }, data })); } catch (error) { next(error); }
  });
  app.post("/api/applications/:id/exam-results", async (req, res, next) => {
    const parsed = resultInput.safeParse(req.body); if (!parsed.success) return fail(res, 400, "Enter a valid slot and score.");
    try { const application = await prisma.application.findUnique({ where: { id: req.params.id } }); const slot = await prisma.entranceExamSlot.findUnique({ where: { id: parsed.data.slotId } }); if (!application || !slot) return fail(res, 404, "Application or exam slot not found."); if (application.status !== "REGISTERED" || application.schoolId !== slot.schoolId || application.academicYearId !== slot.academicYearId || application.classId !== slot.classId) return fail(res, 409, "Only a registered applicant in this school, year and class can be assigned."); if (parsed.data.score > Number(slot.maximumScore)) return fail(res, 400, "Score exceeds the configured maximum."); const existing = await prisma.examResult.findUnique({ where: { applicationId_slotId: { applicationId: application.id, slotId: slot.id } } }); if (!existing && await prisma.examResult.count({ where: { slotId: slot.id } }) >= slot.capacity) return fail(res, 409, "This exam slot is full."); res.status(existing ? 200 : 201).json(await prisma.examResult.upsert({ where: { applicationId_slotId: { applicationId: application.id, slotId: slot.id } }, create: { applicationId: application.id, slotId: slot.id, score: parsed.data.score, remarks: parsed.data.remarks || null }, update: { score: parsed.data.score, remarks: parsed.data.remarks || null } })); } catch (error) { next(error); }
  });
  app.post("/api/interview-slots", async (req, res, next) => {
    const parsed = slotInput.omit({ maximumScore: true }).safeParse(req.body); if (!parsed.success) return fail(res, 400, "Enter a valid interview slot and capacity.");
    const input = parsed.data; try { const config = await prisma.admissionConfig.findFirst({ where: { schoolId: input.schoolId, academicYearId: input.academicYearId, classId: input.classId, isActive: true }, orderBy: { version: "desc" } }); if (!config?.interviewEnabled) return fail(res, 400, "Interviews are disabled in admission settings."); res.status(201).json(await prisma.interviewSlot.create({ data: { ...input, startsAt: new Date(input.startsAt) } })); } catch (error) { next(error); }
  });
  app.patch("/api/interview-slots/:id", async (req, res, next) => {
    const parsed = slotInput.omit({ maximumScore: true }).partial().omit({ schoolId: true, academicYearId: true, classId: true }).safeParse(req.body); if (!parsed.success || !Object.keys(parsed.data || {}).length) return fail(res, 400, "Provide valid interview slot changes.");
    try { const slot = await prisma.interviewSlot.findUnique({ where: { id: req.params.id } }); if (!slot) return fail(res, 404, "Interview slot not found."); if (parsed.data.capacity !== undefined && parsed.data.capacity < await prisma.interviewResult.count({ where: { slotId: slot.id } })) return fail(res, 409, "Capacity cannot be lower than assigned applicants."); res.json(await prisma.interviewSlot.update({ where: { id: slot.id }, data: { ...parsed.data, ...(parsed.data.startsAt ? { startsAt: new Date(parsed.data.startsAt) } : {}) } })); } catch (error) { next(error); }
  });
  app.post("/api/applications/:id/interview-results", async (req, res, next) => {
    const parsed = interviewInput.safeParse(req.body); if (!parsed.success) return fail(res, 400, "Enter a valid interview slot and outcome.");
    try { const application = await prisma.application.findUnique({ where: { id: req.params.id } }); const slot = await prisma.interviewSlot.findUnique({ where: { id: parsed.data.slotId } }); if (!application || !slot) return fail(res, 404, "Application or interview slot not found."); if (application.status !== "REGISTERED" || application.schoolId !== slot.schoolId || application.academicYearId !== slot.academicYearId || application.classId !== slot.classId) return fail(res, 409, "Only a registered applicant in this school, year and class can be scheduled."); const existing = await prisma.interviewResult.findUnique({ where: { applicationId_slotId: { applicationId: application.id, slotId: slot.id } } }); if (!existing && await prisma.interviewResult.count({ where: { slotId: slot.id } }) >= slot.capacity) return fail(res, 409, "This interview slot is full."); res.status(existing ? 200 : 201).json(await prisma.interviewResult.upsert({ where: { applicationId_slotId: { applicationId: application.id, slotId: slot.id } }, create: { applicationId: application.id, slotId: slot.id, outcome: parsed.data.outcome, remarks: parsed.data.remarks || null }, update: { outcome: parsed.data.outcome, remarks: parsed.data.remarks || null } })); } catch (error) { next(error); }
  });
  app.post("/api/applications/:id/waitlist", async (req, res, next) => {
    const bodySectionId = typeof req.body?.sectionId === "string" && req.body.sectionId.trim() ? req.body.sectionId.trim() : null;
    try { const application = await prisma.application.findUnique({ where: { id: req.params.id } }); if (!application) return fail(res, 404, "Application not found."); if (!["REGISTERED", "APPROVED"].includes(application.status)) return fail(res, 409, "Only registered or approved applicants can join the waiting list."); if (application.status === "REGISTERED") { const rules = application.rulesSnapshot || {}; if (rules.entranceExamEnabled) { const score = await prisma.examResult.findFirst({ where: { applicationId: application.id, slot: { schoolId: application.schoolId, academicYearId: application.academicYearId, classId: application.classId } } }); if (!score) return fail(res, 400, "Complete the entrance exam before waitlisting this applicant."); } if (rules.interviewRequired) { const outcome = await prisma.interviewResult.findFirst({ where: { applicationId: application.id, slot: { schoolId: application.schoolId, academicYearId: application.academicYearId, classId: application.classId } } }); if (!outcome?.outcome?.trim()) return fail(res, 400, "Complete the required interview before waitlisting this applicant."); } } const targetSectionId = application.sectionId || bodySectionId; if (!targetSectionId) return fail(res, 400, "Choose a section before checking its seat limit."); const section = await prisma.section.findFirst({ where: { id: targetSectionId, schoolId: application.schoolId, classId: application.classId, isArchived: false } }); if (!section) return fail(res, 409, "The application's section is not active."); const occupied = await prisma.enrolment.count({ where: { sectionId: section.id, academicYearId: application.academicYearId, isActive: true } }); if (occupied < section.seatLimit) return fail(res, 409, "A seat is available; keep the applicant in the admission queue."); assertTransition(application.status, "WAITLISTED"); const entry = await prisma.$transaction(async (tx) => { const current = await tx.waitlistEntry.findUnique({ where: { applicationId: application.id } }); if (current && !current.releasedAt) return current; const position = (await tx.waitlistEntry.count({ where: { application: { schoolId: application.schoolId, academicYearId: application.academicYearId, classId: application.classId } } })) + 1; await tx.application.update({ where: { id: application.id }, data: { status: "WAITLISTED", ...(application.sectionId ? {} : { sectionId: section.id }) } }); if (current) return tx.waitlistEntry.update({ where: { id: current.id }, data: { resumeStatus: application.status, position, releasedAt: null } }); return tx.waitlistEntry.create({ data: { applicationId: application.id, resumeStatus: application.status, position } }); }); res.status(201).json(entry); } catch (error) { if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message); next(error); }
  });
  app.post("/api/applications/:id/waitlist/release", async (req, res, next) => {
    try { const application = await prisma.application.findUnique({ where: { id: req.params.id }, include: { waitlistEntry: true } }); if (!application || application.status !== "WAITLISTED" || !application.waitlistEntry || application.waitlistEntry.releasedAt) return fail(res, 409, "This application is not on the waiting list."); if (!application.sectionId) return fail(res, 400, "Choose a section before releasing the applicant."); const earlier = await prisma.waitlistEntry.count({ where: { releasedAt: null, position: { lt: application.waitlistEntry.position }, application: { schoolId: application.schoolId, academicYearId: application.academicYearId, classId: application.classId, sectionId: application.sectionId } } }); if (earlier) return fail(res, 409, "Review the next applicant in the waiting list first."); const section = await prisma.section.findFirst({ where: { id: application.sectionId, schoolId: application.schoolId, classId: application.classId, isArchived: false } }); if (!section) return fail(res, 409, "The application's section is not active."); const occupied = await prisma.enrolment.count({ where: { sectionId: section.id, academicYearId: application.academicYearId, isActive: true } }); if (occupied >= section.seatLimit) return fail(res, 409, "No seat has opened in this section yet."); const status = application.waitlistEntry.resumeStatus; assertTransition("WAITLISTED", status); const updated = await prisma.$transaction(async (tx) => { await tx.waitlistEntry.update({ where: { id: application.waitlistEntry.id }, data: { releasedAt: new Date() } }); return tx.application.update({ where: { id: application.id }, data: { status } }); }); res.json(updated); } catch (error) { if (error.code === "INVALID_STATUS_TRANSITION") return fail(res, 409, error.message); next(error); }
  });

  // ── Limited Backend Integration: Assessment Workspace ──────────────────────
  app.get("/api/assessments/workspace", async (req, res, next) => {
    const { schoolId, yearId, classId } = req.query;
    if (typeof schoolId !== "string" || !schoolId || typeof yearId !== "string" || !yearId) {
      return fail(res, 400, "schoolId and yearId are required.");
    }
    try {
      const hasClass = typeof classId === "string" && Boolean(classId);
      const scope = { schoolId, academicYearId: yearId, ...(hasClass ? { classId } : {}) };
      const [classes, configs, examSlots, interviewSlots, applications] = await Promise.all([
        prisma.schoolClass.findMany({ where: { schoolId, isArchived: false }, orderBy: { sortOrder: "asc" }, include: { sections: { where: { isArchived: false } } } }),
        prisma.admissionConfig.findMany({ where: scope, orderBy: { version: "desc" } }),
        prisma.entranceExamSlot.findMany({ where: scope, orderBy: { startsAt: "asc" } }),
        prisma.interviewSlot.findMany({ where: scope, orderBy: { startsAt: "asc" } }),
        prisma.application.findMany({
          where: { ...scope, status: { in: ["REGISTERED", "APPROVED", "WAITLISTED"] } },
          include: {
            schoolClass: { select: { id: true, name: true } },
            documents: { orderBy: { createdAt: "desc" } },
            examResults: { include: { slot: true } },
            interviewResults: { include: { slot: true } },
            waitlistEntry: true,
          },
          orderBy: { registeredAt: "asc" },
        }),
      ]);

      const activeConfigByClass = new Map();
      for (const cfg of configs) {
        if (cfg.isActive && !activeConfigByClass.has(cfg.classId)) activeConfigByClass.set(cfg.classId, cfg);
      }

      const applicants = [];
      for (const appRow of applications) {
        const docCheck = hasVerifiedRequiredDocs(appRow);
        if (!docCheck.verified) continue; // Only verified-document applications enter assessments

        const rules = appRow.rulesSnapshot || {};
        const cfg = activeConfigByClass.get(appRow.classId) || null;
        const examEnabled = Boolean(rules.entranceExamEnabled ?? cfg?.entranceExamEnabled);
        const interviewEnabled = Boolean(rules.interviewEnabled ?? cfg?.interviewEnabled);
        const interviewRequired = Boolean(rules.interviewRequired ?? cfg?.interviewRequired);
        const examMaximumScore = Number(rules.examMaximumScore ?? cfg?.examMaximumScore ?? 100) || 100;
        const interviewMaximumScore = Number(rules.interviewMaximumScore ?? 50) || 50;

        const latestExam = (appRow.examResults || [])
          .filter((r) => r.slot.schoolId === schoolId && r.slot.academicYearId === yearId && r.slot.classId === appRow.classId)
          .sort((a, b) => new Date(b.slot.startsAt) - new Date(a.slot.startsAt))[0] || null;

        const latestInterview = (appRow.interviewResults || [])
          .filter((r) => r.slot.schoolId === schoolId && r.slot.academicYearId === yearId && r.slot.classId === appRow.classId)
          .sort((a, b) => new Date(b.slot.startsAt) - new Date(a.slot.startsAt))[0] || null;

        const testScore = latestExam ? Number(latestExam.score) : null;
        const interviewScore = latestInterview ? parseNumericScore(latestInterview.outcome) : null;
        const interviewDone = Boolean(latestInterview && String(latestInterview.outcome || "").trim());
        const remarks = latestInterview?.remarks || latestExam?.remarks || "";
        const meritMeta = appRow.applicantData?._meritSelection || null;

        const testComplete = !examEnabled || testScore !== null;
        const interviewComplete = !interviewRequired || interviewDone;
        const isCompleted = testComplete && interviewComplete;

        const currentStage = deriveStage(appRow, {
          testRequired: examEnabled,
          interviewRequired,
          testScore,
          interviewDone,
          waitlistEntry: appRow.waitlistEntry && !appRow.waitlistEntry.releasedAt ? appRow.waitlistEntry : null,
          meritStatus: meritMeta?.status || null,
        });

        applicants.push({
          id: appRow.id,
          applicationNo: appRow.reference || appRow.id.slice(-8).toUpperCase(),
          applicantName: appRow.applicantName,
          classId: appRow.classId,
          className: appRow.schoolClass?.name || "",
          status: appRow.status,
          statusLabel: displayStatusLabel(appRow.status),
          currentStage,
          examEnabled,
          interviewEnabled,
          interviewRequired,
          examMaximumScore,
          interviewMaximumScore,
          examSlotId: latestExam?.slotId || null,
          examSchedule: latestExam?.slot?.startsAt || null,
          testScore,
          interviewSlotId: latestInterview?.slotId || null,
          interviewSchedule: latestInterview?.slot?.startsAt || null,
          interviewScore,
          interviewOutcome: latestInterview?.outcome || "",
          remarks,
          isCompleted,
          isExempt: !examEnabled && !interviewRequired,
        });
      }

      const activeConfig = hasClass ? activeConfigByClass.get(classId) || null : null;

      res.json({
        classes: classes.map((c) => ({ id: c.id, name: c.name, seatLimit: c.sections.reduce((sum, s) => sum + s.seatLimit, 0) })),
        config: activeConfig
          ? {
              entranceExamEnabled: activeConfig.entranceExamEnabled,
              examMaximumScore: activeConfig.examMaximumScore !== null ? Number(activeConfig.examMaximumScore) : null,
              interviewEnabled: activeConfig.interviewEnabled,
              interviewRequired: activeConfig.interviewRequired,
            }
          : null,
        examSlots: examSlots.map((s) => ({
          id: s.id,
          classId: s.classId,
          startsAt: s.startsAt,
          capacity: s.capacity,
          maximumScore: Number(s.maximumScore),
        })),
        interviewSlots: interviewSlots.map((s) => ({
          id: s.id,
          classId: s.classId,
          startsAt: s.startsAt,
          capacity: s.capacity,
        })),
        applicants,
        summary: {
          applicants: applicants.length,
          testsCompleted: applicants.filter((a) => !a.examEnabled || a.testScore !== null).length,
          interviewsCompleted: applicants.filter((a) => a.interviewScore !== null || Boolean(a.interviewOutcome)).length,
        },
      });
    } catch (error) { next(error); }
  });

  app.post("/api/assessments/batch-results", async (req, res, next) => {
    const parsed = batchResultsInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Provide valid assessment results to save.");
    const { schoolId, academicYearId, classId, items } = parsed.data;
    try {
      const config = await prisma.admissionConfig.findFirst({
        where: { schoolId, academicYearId, classId, isActive: true },
        orderBy: { version: "desc" },
      });

      const saved = await prisma.$transaction(async (tx) => {
        let defaultExamSlot = await tx.entranceExamSlot.findFirst({
          where: { schoolId, academicYearId, classId },
          orderBy: { startsAt: "asc" },
        });
        let defaultInterviewSlot = await tx.interviewSlot.findFirst({
          where: { schoolId, academicYearId, classId },
          orderBy: { startsAt: "asc" },
        });

        const updatedIds = [];

        for (const item of items) {
          const application = await tx.application.findFirst({
            where: { id: item.applicationId, schoolId, academicYearId, classId },
          });
          if (!application) continue;

          if (item.testScore !== null && item.testScore !== undefined) {
            let examSlot = item.examSlotId
              ? await tx.entranceExamSlot.findFirst({ where: { id: item.examSlotId, schoolId, academicYearId, classId } })
              : defaultExamSlot;

            if (!examSlot) {
              const maxScore = Number(config?.examMaximumScore ?? application.rulesSnapshot?.examMaximumScore ?? 100) || 100;
              examSlot = await tx.entranceExamSlot.create({
                data: { schoolId, academicYearId, classId, startsAt: new Date(), capacity: 500, maximumScore: maxScore },
              });
              defaultExamSlot = examSlot;
            }

            if (item.testScore > Number(examSlot.maximumScore)) {
              throw Object.assign(new Error(`Test score for ${application.applicantName} exceeds maximum (${Number(examSlot.maximumScore)}).`), { status: 400 });
            }

            await tx.examResult.upsert({
              where: { applicationId_slotId: { applicationId: application.id, slotId: examSlot.id } },
              create: { applicationId: application.id, slotId: examSlot.id, score: item.testScore, remarks: item.remarks || null },
              update: { score: item.testScore, remarks: item.remarks || null },
            });
          }

          if (item.interviewScore !== null && item.interviewScore !== undefined) {
            let interviewSlot = item.interviewSlotId
              ? await tx.interviewSlot.findFirst({ where: { id: item.interviewSlotId, schoolId, academicYearId, classId } })
              : defaultInterviewSlot;

            if (!interviewSlot) {
              interviewSlot = await tx.interviewSlot.create({
                data: { schoolId, academicYearId, classId, startsAt: new Date(), capacity: 500 },
              });
              defaultInterviewSlot = interviewSlot;
            }

            await tx.interviewResult.upsert({
              where: { applicationId_slotId: { applicationId: application.id, slotId: interviewSlot.id } },
              create: { applicationId: application.id, slotId: interviewSlot.id, outcome: String(item.interviewScore), remarks: item.remarks || null },
              update: { outcome: String(item.interviewScore), remarks: item.remarks || null },
            });
          }

          updatedIds.push(application.id);
        }

        return updatedIds;
      });

      res.json({ ok: true, updatedCount: saved.length, updatedIds: saved });
    } catch (error) {
      if (error.status) return fail(res, error.status, error.message);
      next(error);
    }
  });

  // ── Limited Backend Integration: Merit List & Selection ────────────────────
  app.get("/api/merit-list", async (req, res, next) => {
    const { schoolId, yearId, classId } = req.query;
    if (typeof schoolId !== "string" || !schoolId || typeof yearId !== "string" || !yearId || typeof classId !== "string" || !classId) {
      return fail(res, 400, "schoolId, yearId and classId are required.");
    }
    try {
      const scope = { schoolId, academicYearId: yearId, classId };
      const [config, seatSummary, applications] = await Promise.all([
        prisma.admissionConfig.findFirst({ where: { ...scope, isActive: true }, orderBy: { version: "desc" } }),
        getSeatSummary(prisma, schoolId, yearId, classId),
        prisma.application.findMany({
          where: { ...scope, status: { in: ["REGISTERED", "APPROVED", "WAITLISTED"] } },
          include: {
            schoolClass: { select: { id: true, name: true } },
            documents: { orderBy: { createdAt: "desc" } },
            examResults: { include: { slot: true } },
            interviewResults: { include: { slot: true } },
            waitlistEntry: true,
          },
          orderBy: { registeredAt: "asc" },
        }),
      ]);

      const weightage = resolveWeightage(config, {});
      const eligible = [];

      for (const appRow of applications) {
        const docCheck = hasVerifiedRequiredDocs(appRow);
        if (!docCheck.verified) continue;

        const rules = appRow.rulesSnapshot || {};
        const examEnabled = Boolean(rules.entranceExamEnabled ?? config?.entranceExamEnabled);
        const interviewEnabled = Boolean(rules.interviewEnabled ?? config?.interviewEnabled);
        const interviewRequired = Boolean(rules.interviewRequired ?? config?.interviewRequired);
        const examMax = Number(rules.examMaximumScore ?? config?.examMaximumScore ?? 100) || 100;
        const interviewMax = Number(rules.interviewMaximumScore ?? 50) || 50;

        const latestExam = (appRow.examResults || [])
          .filter((r) => r.slot.schoolId === schoolId && r.slot.academicYearId === yearId && r.slot.classId === classId)
          .sort((a, b) => new Date(b.slot.startsAt) - new Date(a.slot.startsAt))[0] || null;
        const latestInterview = (appRow.interviewResults || [])
          .filter((r) => r.slot.schoolId === schoolId && r.slot.academicYearId === yearId && r.slot.classId === classId)
          .sort((a, b) => new Date(b.slot.startsAt) - new Date(a.slot.startsAt))[0] || null;

        const testScore = latestExam ? Number(latestExam.score) : null;
        const interviewScore = latestInterview ? parseNumericScore(latestInterview.outcome) : null;
        const interviewDone = Boolean(latestInterview && String(latestInterview.outcome || "").trim());

        // Only applicants who completed required assessments (or are exempt) enter Merit List
        if (examEnabled && testScore === null) continue;
        if (interviewRequired && !interviewDone) continue;

        const rowWeightage = resolveWeightage(config, rules);
        const meritScore = computeMeritPercent({
          testScore,
          examMax: latestExam ? Number(latestExam.slot.maximumScore) : examMax,
          interviewScore,
          interviewMax,
          examEnabled,
          interviewEnabled,
          weightage: rowWeightage,
        });

        const meritMeta = appRow.applicantData?._meritSelection || null;
        const activeWaitlist = appRow.waitlistEntry && !appRow.waitlistEntry.releasedAt ? appRow.waitlistEntry : null;

        const isSelected = appRow.status === "APPROVED" || (appRow.status === "REGISTERED" && (meritMeta?.status === "SELECTED" || meritMeta?.status === "PRINCIPAL_APPROVAL_PENDING"));
        const isWaitlisted = appRow.status === "WAITLISTED" || Boolean(activeWaitlist);

        eligible.push({
          id: appRow.id,
          applicationNo: appRow.reference || appRow.id.slice(-8).toUpperCase(),
          applicantName: appRow.applicantName,
          classId: appRow.classId,
          className: appRow.schoolClass?.name || "",
          status: appRow.status,
          statusLabel: displayStatusLabel(appRow.status),
          currentStage: deriveStage(appRow, {
            testRequired: examEnabled,
            interviewRequired,
            testScore,
            interviewDone,
            waitlistEntry: activeWaitlist,
            meritStatus: meritMeta?.status || null,
          }),
          examEnabled,
          interviewEnabled,
          isExempt: !examEnabled && !interviewRequired,
          testScore,
          examMaximumScore: latestExam ? Number(latestExam.slot.maximumScore) : examMax,
          interviewScore,
          interviewMaximumScore: interviewMax,
          meritScore,
          isSelected,
          isWaitlisted,
          waitlistPosition: activeWaitlist?.position || null,
          selectionState: isSelected ? "SELECTED" : isWaitlisted ? "WAITING" : "UNASSIGNED",
        });
      }

      eligible.sort((a, b) => (b.meritScore ?? -1) - (a.meritScore ?? -1) || (b.testScore ?? -1) - (a.testScore ?? -1) || a.applicantName.localeCompare(b.applicantName));

      let rank = 0;
      let prior = Symbol();
      for (const row of eligible) {
        if (row.meritScore !== null) {
          if (row.meritScore !== prior) rank += 1;
          row.rank = rank;
          prior = row.meritScore;
        } else {
          rank += 1;
          row.rank = rank;
        }
      }

      res.json({
        seats: seatSummary,
        weightage,
        applicants: eligible,
        summary: {
          eligible: eligible.length,
          availableSeats: seatSummary.availableSeats,
          selected: eligible.filter((r) => r.selectionState === "SELECTED").length,
          waiting: eligible.filter((r) => r.selectionState === "WAITING").length,
        },
      });
    } catch (error) { next(error); }
  });

  app.post("/api/merit-list/selection", async (req, res, next) => {
    const parsed = meritSelectionInput.safeParse(req.body);
    if (!parsed.success) return fail(res, 400, "Provide a valid selection mode and applicant list.");
    const { schoolId, academicYearId, classId, mode, selectedIds, sendForApproval } = parsed.data;
    try {
      const seatSummary = await getSeatSummary(prisma, schoolId, academicYearId, classId);
      const uniqueSelected = [...new Set(selectedIds)];
      if (uniqueSelected.length > seatSummary.availableSeats) {
        return fail(res, 409, `Selected applicants (${uniqueSelected.length}) exceed available seats (${seatSummary.availableSeats}).`);
      }

      const apps = await prisma.application.findMany({
        where: { schoolId, academicYearId, classId, status: { in: ["REGISTERED", "WAITLISTED"] } },
        include: { documents: { orderBy: { createdAt: "desc" } }, waitlistEntry: true, examResults: { include: { slot: true } }, interviewResults: { include: { slot: true } } },
        orderBy: { registeredAt: "asc" },
      });

      const eligible = apps.filter((row) => {
        if (!hasVerifiedRequiredDocs(row).verified) return false;
        const rules = row.rulesSnapshot || {};
        if (rules.entranceExamEnabled) {
          const hasExam = (row.examResults || []).some((e) => e.slot.schoolId === schoolId && e.slot.academicYearId === academicYearId && e.slot.classId === classId);
          if (!hasExam) return false;
        }
        if (rules.interviewRequired) {
          const hasInt = (row.interviewResults || []).some((i) => i.slot.schoolId === schoolId && i.slot.academicYearId === academicYearId && i.slot.classId === classId && String(i.outcome || "").trim());
          if (!hasInt) return false;
        }
        return true;
      });

      const selectedSet = new Set(uniqueSelected);

      const result = await prisma.$transaction(async (tx) => {
        let waitPos = 0;
        const selectedOut = [];
        const waitlistedOut = [];

        for (const appRow of eligible) {
          const currentData = (appRow.applicantData && typeof appRow.applicantData === "object") ? appRow.applicantData : {};
          if (selectedSet.has(appRow.id)) {
            if (appRow.status === "WAITLISTED" && appRow.waitlistEntry && !appRow.waitlistEntry.releasedAt) {
              await tx.waitlistEntry.update({ where: { id: appRow.waitlistEntry.id }, data: { releasedAt: new Date() } });
            }
            const nextMeta = {
              status: sendForApproval ? "PRINCIPAL_APPROVAL_PENDING" : "SELECTED",
              mode,
              updatedAt: new Date().toISOString(),
              updatedById: req.auth?.id || null,
            };
            await tx.application.update({
              where: { id: appRow.id },
              data: {
                status: "REGISTERED",
                applicantData: { ...currentData, _meritSelection: nextMeta },
              },
            });
            selectedOut.push(appRow.id);
          } else {
            waitPos += 1;
            const nextMeta = {
              status: "WAITING",
              mode,
              waitlistPosition: waitPos,
              updatedAt: new Date().toISOString(),
              updatedById: req.auth?.id || null,
            };
            await tx.application.update({
              where: { id: appRow.id },
              data: {
                status: "WAITLISTED",
                applicantData: { ...currentData, _meritSelection: nextMeta },
              },
            });
            if (appRow.waitlistEntry) {
              await tx.waitlistEntry.update({
                where: { id: appRow.waitlistEntry.id },
                data: { position: waitPos, releasedAt: null, resumeStatus: "REGISTERED" },
              });
            } else {
              await tx.waitlistEntry.create({
                data: { applicationId: appRow.id, position: waitPos, resumeStatus: "REGISTERED" },
              });
            }
            waitlistedOut.push({ id: appRow.id, position: waitPos });
          }
        }

        return { selectedCount: selectedOut.length, waitlistedCount: waitlistedOut.length, sendForApproval };
      });

      res.json({ ok: true, availableSeats: seatSummary.availableSeats, ...result });
    } catch (error) { next(error); }
  });
}
