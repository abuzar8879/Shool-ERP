import { randomInt } from "node:crypto";

const DIGITS = "0123456789";
const LETTERS = "abcdefghjkmnpqrstuvwxyz";

export function academicYearPrefix(yearName) {
  const matches = String(yearName || "").match(/\d{4}/g);
  if (matches && matches.length >= 2) {
    return `${matches[0].slice(-2)}${matches[1].slice(-2)}`;
  }
  if (matches && matches.length === 1) {
    const start = Number(matches[0].slice(-2));
    const end = (start + 1) % 100;
    return `${String(start).padStart(2, "0")}${String(end).padStart(2, "0")}`;
  }
  const now = new Date().getFullYear() % 100;
  return `${String(now).padStart(2, "0")}${String((now + 1) % 100).padStart(2, "0")}`;
}

export function generateShortPassword() {
  const d1 = DIGITS[randomInt(DIGITS.length)];
  const l1 = LETTERS[randomInt(LETTERS.length)];
  const d2 = DIGITS[randomInt(DIGITS.length)];
  const l2 = LETTERS[randomInt(LETTERS.length)];
  return `${d1}${l1}${d2}${l2}`;
}

export async function nextParentUsername(tx, academicYearName) {
  const prefix = academicYearPrefix(academicYearName);
  let maxSeq = 100;
  if (typeof tx.portalUser.findMany === "function") {
    const existing = await tx.portalUser.findMany({
      where: { username: { startsWith: prefix } },
      select: { username: true },
    });
    for (const row of existing) {
      const tail = String(row.username || "").slice(prefix.length);
      if (/^\d+$/.test(tail)) {
        const num = Number(tail);
        if (num > maxSeq) maxSeq = num;
      }
    }
  }
  let seq = maxSeq + 1;
  while (await tx.portalUser.findUnique({ where: { username: `${prefix}${seq}` } })) {
    seq += 1;
  }
  return `${prefix}${seq}`;
}
