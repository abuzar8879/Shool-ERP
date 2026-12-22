export const applicationStatuses = Object.freeze([
  "DRAFT", "REGISTERED", "RETURNED", "APPROVED", "REJECTED", "WAITLISTED", "CONFIRMED", "CANCELLED",
]);

const edges = new Map([
  ["DRAFT", new Set(["REGISTERED"])],
  ["REGISTERED", new Set(["RETURNED", "REJECTED", "APPROVED", "WAITLISTED"])],
  ["RETURNED", new Set(["REGISTERED"])],
  ["APPROVED", new Set(["WAITLISTED", "CONFIRMED"])],
  ["WAITLISTED", new Set(["REGISTERED", "APPROVED"])],
  ["CONFIRMED", new Set(["CANCELLED"])],
  ["REJECTED", new Set()],
  ["CANCELLED", new Set()],
]);

export function canTransition(from, to) {
  return edges.get(from)?.has(to) ?? false;
}

export function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    const error = new Error(`Status cannot change from ${from} to ${to}.`);
    error.code = "INVALID_STATUS_TRANSITION";
    throw error;
  }
}
