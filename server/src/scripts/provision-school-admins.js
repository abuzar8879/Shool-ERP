import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../db.js";

try {
  const schools = await prisma.school.findMany({ orderBy: { name: "asc" } });
  const issued = [];
  for (const school of schools) {
    const existing = await prisma.portalUser.findFirst({ where: { schoolId: school.id, role: "SCHOOL_ADMIN", isActive: true } });
    if (existing) continue;
    let username;
    do { username = `admin-${school.slug}-${randomBytes(2).toString("hex")}`; } while (await prisma.portalUser.findUnique({ where: { username } }));
    const temporaryPassword = randomBytes(15).toString("base64url");
    await prisma.portalUser.create({ data: { username, passwordHash: await bcrypt.hash(temporaryPassword, 12), role: "SCHOOL_ADMIN", schoolId: school.id, mustChangePassword: true } });
    issued.push({ school: school.name, username, temporaryPassword });
  }
  if (!issued.length) console.log("No school admin accounts needed provisioning.");
  else { console.log("One-time school admin credentials (passwords are stored only as hashes):"); for (const item of issued) console.log(JSON.stringify(item)); }
} finally {
  await prisma.$disconnect();
}
