import test from "node:test";
import assert from "node:assert/strict";
import { applicationStatuses, assertTransition, canTransition } from "./statusFlow.js";

test("status enum includes the approved lifecycle, including cancellation", () => {
  assert.deepEqual(applicationStatuses, ["DRAFT", "REGISTERED", "RETURNED", "APPROVED", "REJECTED", "WAITLISTED", "CONFIRMED", "CANCELLED"]);
});

test("registration, return, waitlist release, confirmation and cancellation follow only approved edges", () => {
  for (const [from, to] of [["DRAFT", "REGISTERED"], ["REGISTERED", "RETURNED"], ["REGISTERED", "REJECTED"], ["REGISTERED", "APPROVED"], ["REGISTERED", "WAITLISTED"], ["RETURNED", "REGISTERED"], ["APPROVED", "WAITLISTED"], ["APPROVED", "CONFIRMED"], ["WAITLISTED", "REGISTERED"], ["WAITLISTED", "APPROVED"], ["CONFIRMED", "CANCELLED"]]) {
    assert.equal(canTransition(from, to), true, `${from} -> ${to}`);
    assert.doesNotThrow(() => assertTransition(from, to));
  }
});

test("rejection and return for correction are permitted only from REGISTERED", () => {
  assert.equal(canTransition("REGISTERED", "REJECTED"), true);
  assert.equal(canTransition("REGISTERED", "RETURNED"), true);
  for (const from of applicationStatuses.filter((status) => status !== "REGISTERED")) {
    assert.equal(canTransition(from, "REJECTED"), false, `${from} -> REJECTED`);
    assert.equal(canTransition(from, "RETURNED"), false, `${from} -> RETURNED`);
  }
});

test("all unlisted status changes are blocked", () => {
  for (const from of applicationStatuses) for (const to of applicationStatuses) {
    if (!canTransition(from, to)) assert.throws(() => assertTransition(from, to), { code: "INVALID_STATUS_TRANSITION" });
  }
});
