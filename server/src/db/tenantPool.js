import { PrismaClient as SchoolPrismaClient } from "../../node_modules/.prisma/school-client/index.js";

function defaultBuildTenantUrl(tenantDb) {
  const base = process.env.SCHOOL_DATABASE_URL || process.env.CENTRAL_DATABASE_URL || process.env.DATABASE_URL;
  if (!base) throw Object.assign(new Error("Database configuration is missing."), { status: 500 });
  const url = new URL(base);
  url.hostname = tenantDb.dbHost || url.hostname;
  url.port = String(tenantDb.dbPort || url.port || 3306);
  url.pathname = `/${tenantDb.dbName}`;
  return url.toString();
}

export function createTenantPool({
  centralPrisma,
  maxCached = 25,
  idleTtlMs = 15 * 60 * 1000,
  buildTenantUrl = defaultBuildTenantUrl,
} = {}) {
  const cache = new Map();

  async function evict(tenantId) {
    const entry = cache.get(tenantId);
    if (!entry) return;
    cache.delete(tenantId);
    await entry.client.$disconnect().catch(() => {});
  }

  async function pruneExpired(now = Date.now()) {
    for (const [tenantId, entry] of cache.entries()) {
      if (now - entry.lastUsedAt > idleTtlMs) {
        await evict(tenantId);
      }
    }
  }

  async function getTenantClient(tenantId) {
    if (!tenantId) throw Object.assign(new Error("School identification is required."), { status: 400 });
    await pruneExpired();

    const tenant = await centralPrisma.tenant.findUnique({
      where: { id: tenantId },
      include: { database: true },
    });
    if (!tenant) throw Object.assign(new Error("School not found."), { status: 404 });
    if (tenant.status !== "ACTIVE") {
      throw Object.assign(new Error("This school is currently inactive or suspended."), { status: 403 });
    }
    if (!tenant.database || tenant.database.provisioningStatus !== "READY") {
      throw Object.assign(new Error("This school database is not ready."), { status: 503 });
    }

    const existing = cache.get(tenantId);
    if (existing && existing.dbName === tenant.database.dbName) {
      cache.delete(tenantId);
      existing.lastUsedAt = Date.now();
      cache.set(tenantId, existing);
      return existing.client;
    }
    if (existing) await evict(tenantId);

    if (cache.size >= maxCached) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) await evict(oldestKey);
    }

    const client = new SchoolPrismaClient({
      datasources: { db: { url: buildTenantUrl(tenant.database) } },
    });
    cache.set(tenantId, { client, dbName: tenant.database.dbName, lastUsedAt: Date.now() });
    return client;
  }

  async function resolveTenantBySlug(slug) {
    const normalized = String(slug || "").trim().toLowerCase();
    if (!normalized) throw Object.assign(new Error("School URL is invalid."), { status: 404 });
    const domain = await centralPrisma.tenantDomain.findUnique({
      where: { domainOrSlug: normalized },
      include: { tenant: { include: { database: true } } },
    });
    const tenant = domain?.tenant || await centralPrisma.tenant.findUnique({
      where: { slug: normalized },
      include: { database: true },
    });
    if (!tenant) throw Object.assign(new Error("School not found."), { status: 404 });
    if (tenant.status !== "ACTIVE") {
      throw Object.assign(new Error("This school is currently inactive or suspended."), { status: 403 });
    }
    if (!tenant.database || tenant.database.provisioningStatus !== "READY") {
      throw Object.assign(new Error("This school database is not ready."), { status: 503 });
    }
    return tenant;
  }

  async function closeAll() {
    for (const tenantId of [...cache.keys()]) {
      await evict(tenantId);
    }
  }

  return {
    getTenantClient,
    resolveTenantBySlug,
    evict,
    closeAll,
    size: () => cache.size,
  };
}
