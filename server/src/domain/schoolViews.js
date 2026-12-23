const DIRECT_SCHOOL_TABLES = [
  "AcademicYear",
  "SchoolClass",
  "Section",
  "AdmissionConfig",
  "Guardian",
  "Enquiry",
  "Application",
  "Student",
  "Receipt",
  "EntranceExamSlot",
  "InterviewSlot",
];

export function schoolViewPrefix(slug) {
  return String(slug || "school").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "school";
}

export async function createSchoolViews(prisma, school) {
  if (!school?.id || !school?.slug || typeof prisma?.$executeRawUnsafe !== "function") return [];
  if (!/^[a-zA-Z0-9_-]+$/.test(school.id)) return [];
  const prefix = schoolViewPrefix(school.slug);
  const created = [];

  for (const table of DIRECT_SCHOOL_TABLES) {
    const viewName = `${prefix}_${table}`;
    await prisma.$executeRawUnsafe(
      `CREATE OR REPLACE VIEW \`${viewName}\` AS SELECT * FROM \`${table}\` WHERE \`schoolId\` = '${school.id}'`,
    );
    created.push(viewName);
  }

  await prisma.$executeRawUnsafe(`DROP VIEW IF EXISTS \`${prefix}_PresenterUser\``);

  const joinedViews = [
    [
      `${prefix}_StudentLogin`,
      `SELECT * FROM \`PresenterUser\` WHERE \`schoolId\` = '${school.id}' AND \`role\` = 'PARENT_STUDENT'`,
    ],
    [
      `${prefix}_SchoolAdmin`,
      `SELECT * FROM \`PresenterUser\` WHERE \`schoolId\` = '${school.id}' AND \`role\` = 'SCHOOL_ADMIN'`,
    ],
    [
      `${prefix}_FollowUp`,
      `SELECT f.* FROM \`FollowUp\` f INNER JOIN \`Enquiry\` e ON f.\`enquiryId\` = e.\`id\` WHERE e.\`schoolId\` = '${school.id}'`,
    ],
    [
      `${prefix}_ApplicationDocument`,
      `SELECT d.* FROM \`ApplicationDocument\` d INNER JOIN \`Application\` a ON d.\`applicationId\` = a.\`id\` WHERE a.\`schoolId\` = '${school.id}'`,
    ],
    [
      `${prefix}_DemoPayment`,
      `SELECT p.* FROM \`DemoPayment\` p INNER JOIN \`Application\` a ON p.\`applicationId\` = a.\`id\` WHERE a.\`schoolId\` = '${school.id}'`,
    ],
    [
      `${prefix}_Enrolment`,
      `SELECT en.* FROM \`Enrolment\` en INNER JOIN \`Student\` s ON en.\`studentId\` = s.\`id\` WHERE s.\`schoolId\` = '${school.id}'`,
    ],
  ];

  for (const [viewName, selectSql] of joinedViews) {
    await prisma.$executeRawUnsafe(`CREATE OR REPLACE VIEW \`${viewName}\` AS ${selectSql}`);
    created.push(viewName);
  }

  return created;
}
