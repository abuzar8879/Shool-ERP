import test from "node:test";
import assert from "node:assert/strict";
import { kolkataDate, quoteLateFee } from "./lateFee.js";

const assignment = { id: "assignment-1", schoolId: "school-1", studentId: "student-1", academicYearId: "year-1", classId: "class-1" };

function tx({ setup = { amount: 25, applicableFrom: "2026-12-28", isActive: true }, rows = [] } = {}) {
  return {
    lateFeeSetup: { findFirst: async () => setup?.isActive ? setup : null },
    studentFeeAssignment: { findMany: async () => rows },
  };
}

test("late fee eligibility uses the server collection date on and after the effective date", async () => {
  const date = "2026-12-28";
  assert.equal(kolkataDate(new Date("2026-12-27T18:30:00.000Z")), date);
  assert.equal((await quoteLateFee(tx({ setup: { amount: 25, applicableFrom: date, isActive: true } }), assignment, new Date("2026-12-28T00:00:00.000Z"))).amount, 25);
  assert.equal((await quoteLateFee(tx({ setup: { amount: 25, applicableFrom: date, isActive: true } }), assignment, new Date("2026-12-29T00:00:00.000Z"))).amount, 25);
  assert.equal((await quoteLateFee(tx({ setup: { amount: 25, applicableFrom: "2026-12-29", isActive: true } }), assignment, new Date("2026-12-28T00:00:00.000Z"))).amount, 0);
});

test("a prior successful or pending payment before the date prevents late fee, while inactive or failed records do not charge", async () => {
  const setup = { amount: 25, applicableFrom: "2026-12-28", isActive: true };
  const before = new Date("2026-12-27T18:29:59.000Z");
  const after = new Date("2026-12-27T18:30:00.000Z");
  const paidBefore = [{ feeReceipts: [{ status: "SUCCESS", createdAt: before, lateFeeAmount: 0 }], application: { payments: [] } }];
  const pendingBefore = [{ feeReceipts: [{ status: "PENDING", createdAt: before, lateFeeAmount: 0 }], application: { payments: [] } }];
  const paidOnDate = [{ feeReceipts: [{ status: "SUCCESS", createdAt: after, lateFeeAmount: 0 }], application: { payments: [] } }];
  assert.equal((await quoteLateFee(tx({ setup, rows: paidBefore }), assignment, new Date("2026-12-28T00:00:00Z"))).amount, 0);
  assert.equal((await quoteLateFee(tx({ setup, rows: pendingBefore }), assignment, new Date("2026-12-28T00:00:00Z"))).amount, 0);
  assert.equal((await quoteLateFee(tx({ setup, rows: paidOnDate }), assignment, new Date("2026-12-28T00:00:00Z"))).amount, 25);
  assert.equal((await quoteLateFee(tx({ setup: { ...setup, isActive: false } }), assignment, new Date("2026-12-28T00:00:00Z"))).amount, 0);
});

test("a successful or pending late fee is charged once; a failed attempt is eligible again", async () => {
  const setup = { amount: 25, applicableFrom: "2026-12-28", isActive: true };
  const now = new Date("2026-12-28T00:00:00Z");
  for (const status of ["SUCCESS", "PENDING"]) {
    const rows = [{ feeReceipts: [{ status, createdAt: now, lateFeeAmount: 25 }], application: { payments: [] } }];
    assert.equal((await quoteLateFee(tx({ setup, rows }), assignment, now)).amount, 0);
  }
  const failed = [{ feeReceipts: [{ status: "FAILED", createdAt: now, lateFeeAmount: 25 }], application: { payments: [] } }];
  assert.equal((await quoteLateFee(tx({ setup, rows: failed }), assignment, now)).amount, 25);
});
