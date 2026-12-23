import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../db.js";
import { generateShortPassword, nextParentUsername } from "../domain/parentCredentials.js";

try {
  const parents = await prisma.portalUser.findMany({
    where: { role: "PARENT_STUDENT" },
    orderBy: { createdAt: "asc" },
    include: {
      guardianLinks: {
        include: {
          guardian: {
            include: {
              applications: {
                include: {
                  application: {
                    include: { academicYear: { select: { name: true } } },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const updated = [];
  for (const user of parents) {
    const alreadyNumeric = /^\d{7,}$/.test(user.username);
    if (alreadyNumeric && !user.mustChangePassword) continue;

    let yearName = null;
    for (const link of user.guardianLinks) {
      const appYear = link.guardian?.applications?.[0]?.application?.academicYear?.name;
      if (appYear) {
        yearName = appYear;
        break;
      }
    }
    if (!yearName && user.schoolId) {
      const activeYear = await prisma.academicYear.findFirst({
        where: { schoolId: user.schoolId, isArchived: false },
        orderBy: [{ isActive: "desc" }, { startsOn: "desc" }],
        select: { name: true },
      });
      yearName = activeYear?.name || null;
    }

    const newUsername = alreadyNumeric ? user.username : await nextParentUsername(prisma, yearName);
    const newPassword = generateShortPassword();
    const passwordHash = await bcrypt.hash(newPassword, 12);

    await prisma.portalUser.update({
      where: { id: user.id },
      data: {
        username: newUsername,
        passwordHash,
        mustChangePassword: false,
        credentialVersion: { increment: 1 },
      },
    });

    updated.push({ oldUsername: user.username, newUsername, newPassword });
  }

  if (!updated.length) {
    console.log("All existing parent/student accounts are already up to date.");
  } else {
    console.log(`Updated ${updated.length} parent/student account(s):`);
    for (const item of updated) {
      console.log(JSON.stringify(item));
    }
  }
} finally {
  await prisma.$disconnect();
}
