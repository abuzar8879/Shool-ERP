import { execSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { PrismaClient as SchoolPrismaClient } from "../../node_modules/.prisma/school-client/index.js";
import {
  DEFAULT_DOCUMENT_TEMPLATES,
  DEFAULT_PERMISSIONS,
  DEFAULT_SYSTEM_ROLES,
  ROLE_PERMISSION_MAP,
} from "../domain/defaultPermissions.js";

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const activeProvisionSlugs = new Set();

const EXPECTED_SCHOOL_TABLES = [
  "academic_years", "admission_applications", "admission_approvals", "admission_configs",
  "application_parents", "application_status_histories", "audit_logs", "branches", "classes",
  "enquiry_follow_ups", "enquiry_status_history", "entrance_exam_slots", "exam_results",
  "fee_payments", "fee_receipts", "interview_results", "interview_slots", "login_throttles",
  "parents", "payment_reversals", "permissions", "role_permissions", "roles",
  "school_custom_fields", "school_settings", "schools", "section_capacities", "sections",
  "student_documents", "student_enquiries", "student_enrolments", "student_parents", "students",
  "user_branches", "user_roles", "users", "waitlist_entries",
];

function toSlug(input) {
  return String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70) || "school";
}

async function generateUniqueSlug(centralPrisma, baseSlug) {
  let candidate = toSlug(baseSlug);
  let suffix = 1;
  while (
    (await centralPrisma.tenant.findUnique({ where: { slug: candidate } })) ||
    (await centralPrisma.tenantDomain.findUnique({ where: { domainOrSlug: candidate } }))
  ) {
    suffix += 1;
    candidate = `${toSlug(baseSlug).slice(0, 60)}-${suffix}`;
  }
  return candidate;
}

async function nextSchoolCode(centralPrisma) {
  const tenants = await centralPrisma.tenant.findMany({ select: { schoolCode: true } });
  let max = 0;
  for (const t of tenants) {
    if (/^\d+$/.test(t.schoolCode)) {
      const n = Number(t.schoolCode);
      if (n > max) max = n;
    }
  }
  let next = max + 1;
  while (await centralPrisma.tenant.findUnique({ where: { schoolCode: String(next).padStart(3, "0") } })) {
    next += 1;
  }
  return String(next).padStart(3, "0");
}

function getProvisioningUrl(dbName) {
  const base = process.env.PROVISIONING_DATABASE_URL || process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
  if (!base) throw Object.assign(new Error("Provisioning database URL is not configured."), { status: 500 });
  const url = new URL(base);
  url.pathname = `/${dbName}`;
  return url;
}

export async function provisionSchoolDb({
  centralPrisma,
  schoolName,
  slug,
  logoPath = null,
  actorId = null,
  dbPrefix = "powerstudent_school_",
  credentialRef = "env:TENANT_DB_CRED_DEFAULT",
  retryFailedTenantId = null,
  _simulateFailureAfterCreate = false,
}) {
  const requestedSlug = toSlug(slug || schoolName);
  if (activeProvisionSlugs.has(requestedSlug)) {
    throw Object.assign(new Error("Provisioning for this school is already in progress."), { status: 409 });
  }
  activeProvisionSlugs.add(requestedSlug);

  let tenant = null;
  let dbName = null;
  let dbCreatedByUs = false;
  let schoolPrisma = null;

  try {
    if (retryFailedTenantId) {
      tenant = await centralPrisma.tenant.findUnique({
        where: { id: retryFailedTenantId },
        include: { database: true },
      });
      if (!tenant || tenant.status !== "FAILED") {
        throw Object.assign(new Error("Only a failed school registration can be retried."), { status: 409 });
      }
      dbName = tenant.database?.dbName || `${dbPrefix}${tenant.schoolCode}`;
      await centralPrisma.tenant.update({ where: { id: tenant.id }, data: { status: "PROVISIONING" } });
      await centralPrisma.tenantDatabase.update({
        where: { tenantId: tenant.id },
        data: { provisioningStatus: "PENDING" },
      });
    } else {
      if (slug) {
        const existingSlug = await centralPrisma.tenant.findUnique({ where: { slug: requestedSlug } });
        if (existingSlug) throw Object.assign(new Error("A school with this URL key already exists."), { status: 409 });
      }
      const finalSlug = slug ? requestedSlug : await generateUniqueSlug(centralPrisma, schoolName);
      const schoolCode = await nextSchoolCode(centralPrisma);
      dbName = `${dbPrefix}${schoolCode}`;

      if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        throw Object.assign(new Error("Generated database name is invalid."), { status: 400 });
      }

      const dbUrl = getProvisioningUrl(dbName);
      tenant = await centralPrisma.$transaction(async (tx) => {
        const created = await tx.tenant.create({
          data: {
            schoolCode,
            schoolName: String(schoolName).trim(),
            slug: finalSlug,
            logoPath: logoPath || null,
            status: "PROVISIONING",
          },
        });
        await tx.tenantDomain.create({
          data: { tenantId: created.id, domainOrSlug: finalSlug, isPrimary: true },
        });
        await tx.tenantDatabase.create({
          data: {
            tenantId: created.id,
            dbName,
            dbHost: dbUrl.hostname,
            dbPort: Number(dbUrl.port || 3306),
            credentialRef,
            schemaVersion: "1.0.0",
            provisioningStatus: "PENDING",
          },
        });
        await tx.deploymentLog.create({
          data: {
            tenantId: created.id,
            actorId: actorId || null,
            action: "PROVISION",
            status: "STARTED",
            details: `Starting provisioning for ${dbName}`,
          },
        });
        return created;
      });
    }

    const existingSchema = await centralPrisma.$queryRawUnsafe(
      "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?",
      dbName,
    );
    if (existingSchema.length > 0) {
      throw Object.assign(new Error(`Target database ${dbName} already exists; refusing to overwrite.`), { status: 409 });
    }

    await centralPrisma.$executeRawUnsafe(
      `CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    dbCreatedByUs = true;

    if (_simulateFailureAfterCreate) {
      throw new Error("Simulated migration failure after database creation.");
    }

    const targetUrl = getProvisioningUrl(dbName).toString();
    execSync("npx prisma migrate deploy --schema prisma/school/schema.prisma", {
      cwd: serverDir,
      stdio: "pipe",
      env: { ...process.env, SCHOOL_DATABASE_URL: targetUrl },
    });

    schoolPrisma = new SchoolPrismaClient({ datasources: { db: { url: targetUrl } } });
    const tables = (
      await schoolPrisma.$queryRawUnsafe(
        "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'",
        dbName,
      )
    ).map((r) => r.TABLE_NAME);

    const missingTables = EXPECTED_SCHOOL_TABLES.filter((t) => !tables.includes(t));
    if (missingTables.length > 0) {
      throw new Error(`School schema verification failed; missing tables: ${missingTables.join(", ")}`);
    }

    const adminUsername = `admin-${tenant.slug}-${randomBytes(2).toString("hex")}`;
    const temporaryPassword = randomBytes(12).toString("base64url");
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await schoolPrisma.$transaction(async (tx) => {
      await tx.schoolProfile.create({
        data: {
          schoolCode: tenant.schoolCode,
          schoolName: tenant.schoolName,
          slug: tenant.slug,
          logoPath: tenant.logoPath,
        },
      });
      const mainBranch = await tx.branch.create({
        data: { branchName: "Main Campus", branchCode: "MAIN", isDefault: true },
      });

      const permMap = new Map();
      for (const perm of DEFAULT_PERMISSIONS) {
        const createdPerm = await tx.permission.create({ data: perm });
        permMap.set(perm.permissionCode, createdPerm.id);
      }

      const roleMap = new Map();
      for (const role of DEFAULT_SYSTEM_ROLES) {
        const createdRole = await tx.role.create({ data: role });
        roleMap.set(role.roleCode, createdRole.id);
        for (const pCode of ROLE_PERMISSION_MAP[role.roleCode] || []) {
          const pId = permMap.get(pCode);
          if (pId) {
            await tx.rolePermission.create({ data: { roleId: createdRole.id, permissionId: pId } });
          }
        }
      }

      const adminUser = await tx.user.create({
        data: {
          username: adminUsername,
          fullName: `${tenant.schoolName} Admin`,
          passwordHash,
          mustChangePassword: true,
          tempPasswordExpiresAt: expiresAt,
        },
      });
      await tx.userRole.create({
        data: { userId: adminUser.id, roleId: roleMap.get("SCHOOL_ADMIN") },
      });
      await tx.userBranch.create({
        data: { userId: adminUser.id, branchId: mainBranch.id },
      });

      await tx.schoolSetting.create({
        data: {
          settingKey: "default_document_templates",
          settingValue: DEFAULT_DOCUMENT_TEMPLATES,
        },
      });
    });

    await schoolPrisma.$disconnect();
    schoolPrisma = null;

    const activated = await centralPrisma.$transaction(async (tx) => {
      const updated = await tx.tenant.update({
        where: { id: tenant.id },
        data: { status: "ACTIVE" },
      });
      await tx.tenantDatabase.update({
        where: { tenantId: tenant.id },
        data: { provisioningStatus: "READY", lastMigratedAt: new Date() },
      });
      await tx.deploymentLog.create({
        data: {
          tenantId: tenant.id,
          actorId: actorId || null,
          action: "PROVISION",
          status: "SUCCESS",
          details: `Provisioned and verified ${dbName} (${EXPECTED_SCHOOL_TABLES.length} tables)`,
        },
      });
      return updated;
    });

    return {
      tenant: activated,
      dbName,
      adminCredentials: { username: adminUsername, temporaryPassword, expiresAt },
    };
  } catch (error) {
    if (schoolPrisma) await schoolPrisma.$disconnect().catch(() => {});
    if (dbCreatedByUs && dbName) {
      await centralPrisma.$executeRawUnsafe(`DROP DATABASE IF EXISTS \`${dbName}\``).catch(() => {});
    }
    if (tenant?.id) {
      await centralPrisma.tenant.update({ where: { id: tenant.id }, data: { status: "FAILED" } }).catch(() => {});
      await centralPrisma.tenantDatabase.update({
        where: { tenantId: tenant.id },
        data: { provisioningStatus: "FAILED" },
      }).catch(() => {});
      await centralPrisma.deploymentLog.create({
        data: {
          tenantId: tenant.id,
          actorId: actorId || null,
          action: "ROLLBACK",
          status: "SUCCESS",
          details: `Provisioning failed (${error.message}); rolled back ${dbCreatedByUs ? dbName : "registration only"}`,
        },
      }).catch(() => {});
    }
    throw error;
  } finally {
    activeProvisionSlugs.delete(requestedSlug);
  }
}
