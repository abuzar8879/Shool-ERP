import "dotenv/config";
import { prisma } from "../db.js";
import { createSchoolViews } from "../domain/schoolViews.js";

try {
  const schools = await prisma.school.findMany({ orderBy: { createdAt: "asc" } });
  if (!schools.length) {
    console.log("No schools found.");
  } else {
    for (const school of schools) {
      const views = await createSchoolViews(prisma, school);
      console.log(`${school.name} (${school.slug}): created/updated ${views.length} views`);
    }
  }
} finally {
  await prisma.$disconnect();
}
