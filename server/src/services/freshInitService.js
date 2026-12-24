/**
 * Fresh Database Initialization Service (Phase 1, Step 1.5)
 *
 * Ensures `powerstudent_central` contains only the essential `ApplicationVersion`
 * record and provides idempotent, concurrency-safe `setupRequired` detection.
 *
 * Strict Fresh Database Policy:
 * - Never creates a default Super Admin / SystemUser or hardcodes credentials.
 * - Never imports records from `powerstudent_demo`.
 * - Never creates sample schools, users, students, academic years, classes, or transactions.
 * - Never resets or deletes existing records.
 */

const DEFAULT_APP_VERSION = "1.0.0";
const DEFAULT_APP_NOTES = "Initial PowerStudent multi-tenant schema";

/**
 * Checks whether first-time Super Admin registration is required.
 * Counts ALL `SystemUser` rows regardless of `isActive`, so deactivating
 * an existing Super Admin does NOT reopen initial setup.
 *
 * @param {import("../../node_modules/.prisma/central-client/index.js").PrismaClient} centralPrisma
 * @returns {Promise<boolean>}
 */
export async function isSetupRequired(centralPrisma) {
  if (!centralPrisma) {
    throw new Error("centralPrisma client is required");
  }
  const totalSystemUsers = await centralPrisma.systemUser.count();
  return totalSystemUsers === 0;
}

/**
 * Idempotently initializes `powerstudent_central` with only the essential
 * `ApplicationVersion` record (1.0.0 by default). Safe under repeated and
 * concurrent invocations.
 *
 * @param {import("../../node_modules/.prisma/central-client/index.js").PrismaClient} centralPrisma
 * @param {object} [options]
 * @param {string} [options.version="1.0.0"]
 * @param {string} [options.notes]
 * @returns {Promise<{ applicationVersion: object, setupRequired: boolean, created: boolean }>}
 */
export async function ensureCentralInitialized(
  centralPrisma,
  { version = DEFAULT_APP_VERSION, notes = DEFAULT_APP_NOTES } = {}
) {
  if (!centralPrisma) {
    throw new Error("centralPrisma client is required");
  }

  let applicationVersion = await centralPrisma.applicationVersion.findUnique({
    where: { version },
  });
  let created = false;

  if (!applicationVersion) {
    try {
      applicationVersion = await centralPrisma.applicationVersion.create({
        data: { version, notes },
      });
      created = true;
    } catch (err) {
      // Concurrent initialization may race on the unique `version` key.
      if (err && err.code === "P2002") {
        applicationVersion = await centralPrisma.applicationVersion.findUnique({
          where: { version },
        });
        created = false;
      } else {
        throw err;
      }
    }
  }

  const setupRequired = await isSetupRequired(centralPrisma);

  return {
    applicationVersion,
    setupRequired,
    created,
  };
}
