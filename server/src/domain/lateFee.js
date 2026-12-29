export function dateOnly(value) {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export function kolkataDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);
  const part = (type) => parts.find((item) => item.type === type)?.value || "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function ensureLateFeeHead(tx, schoolId, actorId) {
  let head = await tx.feeHead.findFirst({ where: { schoolId, name: "LATE FEES" } });
  if (head) return head;
  const codeOwner = await tx.feeHead.findFirst({ where: { schoolId, code: "LATE" } });
  if (codeOwner) {
    if (codeOwner.name === "LATE FEES") return codeOwner;
    throw Object.assign(new Error("Fee Head code LATE is already used by another Fee Head."), { status: 409 });
  }
  try {
    return await tx.feeHead.create({
      data: {
        schoolId,
        name: "LATE FEES",
        code: "LATE",
        description: "System Fee Head for charges configured in Late Fee Setup.",
        defaultAmount: null,
        isActive: true,
        createdById: actorId,
      },
    });
  } catch (error) {
    if (error?.code !== "P2002") throw error;
    head = await tx.feeHead.findFirst({ where: { schoolId, name: "LATE FEES" } });
    if (head) return head;
    throw error;
  }
}

function paymentPredatesDate(payment, date) {
  return payment?.createdAt && kolkataDate(new Date(payment.createdAt)) < date;
}

export async function quoteLateFee(tx, assignment, now = new Date()) {
  const setup = await tx.lateFeeSetup.findFirst({
    where: {
      schoolId: assignment.schoolId,
      academicYearId: assignment.academicYearId,
      classId: assignment.classId,
      isActive: true,
    },
  });
  if (!setup) return { amount: 0, setup: null };
  const applicableFrom = dateOnly(setup.applicableFrom);
  if (!applicableFrom || kolkataDate(now) < applicableFrom) return { amount: 0, setup: null };

  const assignments = await tx.studentFeeAssignment.findMany({
    where: { schoolId: assignment.schoolId, studentId: assignment.studentId, academicYearId: assignment.academicYearId },
    include: { feeReceipts: true, application: { include: { payments: true } } },
  });
  let alreadyCharged = false;
  let paidBeforeApplicableDate = false;
  for (const row of assignments) {
    for (const receipt of row.feeReceipts || []) {
      const lateAmount = Number(receipt.lateFeeAmount || 0);
      if (lateAmount > 0 && ["SUCCESS", "PENDING"].includes(receipt.status)) alreadyCharged = true;
      if (["SUCCESS", "PENDING"].includes(receipt.status) && paymentPredatesDate(receipt, applicableFrom)) paidBeforeApplicableDate = true;
    }
    for (const payment of row.application?.payments || []) {
      if (payment.purpose !== "ADMISSION_FEE" || payment.status !== "POSTED" || payment.reversal) continue;
      if (paymentPredatesDate(payment, applicableFrom)) paidBeforeApplicableDate = true;
    }
  }
  if (alreadyCharged || paidBeforeApplicableDate) return { amount: 0, setup: null };
  return { amount: Number(setup.amount), setup };
}
