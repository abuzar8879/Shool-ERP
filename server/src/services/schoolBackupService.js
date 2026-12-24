import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const RESERVED_DBS = new Set(["powerstudent_demo", "powerstudent_central", "mysql", "information_schema", "performance_schema", "sys"]);

function resolveMysqlBinary(envVar, defaultWinPath, fallbackCmd) {
  if (process.env[envVar] && fs.existsSync(process.env[envVar])) {
    return process.env[envVar];
  }
  if (process.platform === "win32" && fs.existsSync(defaultWinPath)) {
    return defaultWinPath;
  }
  return fallbackCmd;
}

function getDbConnectionConfig() {
  const base =
    process.env.PROVISIONING_DATABASE_URL ||
    process.env.CENTRAL_DATABASE_URL ||
    process.env.DATABASE_URL;
  if (!base) {
    throw Object.assign(new Error("Database connection URL is not configured."), { status: 500 });
  }
  const url = new URL(base);
  return {
    host: url.hostname || "127.0.0.1",
    port: url.port || "3306",
    user: decodeURIComponent(url.username || "root"),
    password: decodeURIComponent(url.password || ""),
  };
}

function sha256File(filePath) {
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function collectFilesRecursive(rootDir, currentDir = rootDir, out = []) {
  if (!fs.existsSync(currentDir)) return out;
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursive(rootDir, fullPath, out);
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).replace(/\\/g, "/");
      out.push({ fullPath, relPath });
    }
  }
  return out;
}

function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}-` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}-` +
    `${String(date.getUTCMilliseconds()).padStart(3, "0")}`
  );
}

async function logDeploymentEvent(centralPrisma, { tenantId, actorId, action, status, details }) {
  try {
    await centralPrisma.deploymentLog.create({
      data: {
        tenantId: tenantId || null,
        actorId: actorId || null,
        action,
        status,
        details: typeof details === "string" ? details : JSON.stringify(details),
      },
    });
  } catch {
    // Do not mask primary backup/restore result if audit logging fails
  }
}

/**
 * Creates a verified per-school database + uploaded-documents backup in an
 * external timestamped directory.
 */
export async function backupSchoolDatabase({
  centralPrisma,
  tenantId,
  backupRootDir,
  uploadsDir = null,
  actorId = null,
}) {
  if (!centralPrisma) throw new Error("centralPrisma is required");
  if (!tenantId) throw Object.assign(new Error("tenantId is required"), { status: 400 });
  if (!backupRootDir) throw Object.assign(new Error("backupRootDir is required"), { status: 400 });

  const tenant = await centralPrisma.tenant.findUnique({
    where: { id: tenantId },
    include: { database: true },
  });
  if (!tenant || !tenant.database) {
    throw Object.assign(new Error("Tenant or tenant database registration not found."), { status: 404 });
  }
  if (tenant.status === "PROVISIONING" || tenant.status === "FAILED") {
    throw Object.assign(new Error(`Cannot back up tenant in ${tenant.status} state.`), { status: 409 });
  }

  const dbName = tenant.database.dbName;
  if (RESERVED_DBS.has(dbName.toLowerCase())) {
    throw Object.assign(new Error(`Refusing to back up reserved database: ${dbName}`), { status: 403 });
  }

  const mysqldumpBin = resolveMysqlBinary(
    "MYSQLDUMP_PATH",
    "C:\\Program Files\\MySQL\\MySQL Server 8.4\\bin\\mysqldump.exe",
    "mysqldump"
  );
  const conn = getDbConnectionConfig();

  const backupDir = path.join(path.resolve(backupRootDir), `${tenant.slug}-${formatTimestamp()}`);
  fs.mkdirSync(backupDir, { recursive: true });

  const sqlPath = path.join(backupDir, "database.sql");
  try {
    const dumpSql = execFileSync(
      mysqldumpBin,
      [
        `--host=${conn.host}`,
        `--port=${conn.port}`,
        `--user=${conn.user}`,
        "--single-transaction",
        "--routines",
        "--triggers",
        "--no-create-db",
        "--default-character-set=utf8mb4",
        dbName,
      ],
      {
        env: { ...process.env, MYSQL_PWD: conn.password },
        maxBuffer: 100 * 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    fs.writeFileSync(sqlPath, dumpSql);

    const dbSha256 = sha256File(sqlPath);
    const dbSizeBytes = fs.statSync(sqlPath).size;

    const uploadedFilesManifest = [];
    if (uploadsDir && fs.existsSync(uploadsDir)) {
      const targetUploadsDir = path.join(backupDir, "uploads");
      const files = collectFilesRecursive(uploadsDir);
      for (const f of files) {
        const dest = path.join(targetUploadsDir, f.relPath);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(f.fullPath, dest);
        uploadedFilesManifest.push({
          relativePath: f.relPath,
          sizeBytes: fs.statSync(dest).size,
          sha256: sha256File(dest),
        });
      }
    }

    const manifest = {
      version: "1.0",
      tenantId: tenant.id,
      schoolCode: tenant.schoolCode,
      slug: tenant.slug,
      dbName,
      createdAt: new Date().toISOString(),
      database: {
        file: "database.sql",
        sizeBytes: dbSizeBytes,
        sha256: dbSha256,
      },
      uploads: {
        fileCount: uploadedFilesManifest.length,
        files: uploadedFilesManifest,
      },
    };

    const manifestPath = path.join(backupDir, "manifest.json");
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

    await logDeploymentEvent(centralPrisma, {
      tenantId: tenant.id,
      actorId,
      action: "BACKUP",
      status: "SUCCESS",
      details: { dbName, backupDir, dbSha256, uploadCount: uploadedFilesManifest.length },
    });

    return { backupDir, manifestPath, manifest };
  } catch (err) {
    await logDeploymentEvent(centralPrisma, {
      tenantId: tenant.id,
      actorId,
      action: "BACKUP",
      status: "FAILED",
      details: { dbName, error: err.message },
    });
    throw err;
  }
}

/**
 * Verifies SHA-256 checksums and restores a per-school backup into the
 * tenant's database (or an explicit isolated target database for testing).
 */
export async function restoreSchoolDatabase({
  centralPrisma,
  tenantId,
  backupDir,
  targetDbNameOverride = null,
  uploadsTargetDir = null,
  actorId = null,
}) {
  if (!centralPrisma) throw new Error("centralPrisma is required");
  if (!tenantId) throw Object.assign(new Error("tenantId is required"), { status: 400 });
  if (!backupDir) throw Object.assign(new Error("backupDir is required"), { status: 400 });

  const tenant = await centralPrisma.tenant.findUnique({
    where: { id: tenantId },
    include: { database: true },
  });
  if (!tenant || !tenant.database) {
    throw Object.assign(new Error("Tenant or tenant database registration not found."), { status: 404 });
  }

  const targetDbName = targetDbNameOverride || tenant.database.dbName;
  if (RESERVED_DBS.has(targetDbName.toLowerCase())) {
    throw Object.assign(new Error(`Refusing to restore into reserved database: ${targetDbName}`), { status: 403 });
  }

  const manifestPath = path.join(path.resolve(backupDir), "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw Object.assign(new Error("Backup manifest.json not found."), { status: 404 });
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (manifest.tenantId !== tenant.id) {
    throw Object.assign(new Error("Backup manifest tenantId does not match target tenant."), { status: 400 });
  }

  const sqlPath = path.join(path.resolve(backupDir), manifest.database?.file || "database.sql");
  if (!fs.existsSync(sqlPath)) {
    throw Object.assign(new Error("Backup database.sql file not found."), { status: 404 });
  }
  const actualSqlSha = sha256File(sqlPath);
  if (actualSqlSha !== manifest.database?.sha256) {
    throw Object.assign(new Error("Backup database.sql SHA-256 checksum mismatch."), { status: 422 });
  }

  const backupUploadsDir = path.join(path.resolve(backupDir), "uploads");
  const expectedFiles = manifest.uploads?.files || [];
  for (const entry of expectedFiles) {
    const fileOnDisk = path.join(backupUploadsDir, entry.relativePath);
    if (!fs.existsSync(fileOnDisk)) {
      throw Object.assign(new Error(`Missing backed-up upload file: ${entry.relativePath}`), { status: 404 });
    }
    if (sha256File(fileOnDisk) !== entry.sha256) {
      throw Object.assign(
        new Error(`SHA-256 checksum mismatch for upload file: ${entry.relativePath}`),
        { status: 422 }
      );
    }
  }

  const mysqlBin = resolveMysqlBinary(
    "MYSQL_PATH",
    "C:\\Program Files\\MySQL\\MySQL Server 8.4\\bin\\mysql.exe",
    "mysql"
  );
  const conn = getDbConnectionConfig();

  try {
    const sqlBuffer = fs.readFileSync(sqlPath);
    execFileSync(
      mysqlBin,
      [
        `--host=${conn.host}`,
        `--port=${conn.port}`,
        `--user=${conn.user}`,
        "--default-character-set=utf8mb4",
        targetDbName,
      ],
      {
        env: { ...process.env, MYSQL_PWD: conn.password },
        input: sqlBuffer,
        maxBuffer: 50 * 1024 * 1024,
        stdio: ["pipe", "pipe", "pipe"],
      }
    );

    let restoredFileCount = 0;
    if (uploadsTargetDir) {
      fs.mkdirSync(uploadsTargetDir, { recursive: true });
      for (const entry of expectedFiles) {
        const src = path.join(backupUploadsDir, entry.relativePath);
        const dest = path.join(uploadsTargetDir, entry.relativePath);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(src, dest);
        if (sha256File(dest) !== entry.sha256) {
          throw new Error(`Post-copy SHA-256 verification failed for ${entry.relativePath}`);
        }
        restoredFileCount += 1;
      }
    }

    await logDeploymentEvent(centralPrisma, {
      tenantId: tenant.id,
      actorId,
      action: "RESTORE",
      status: "SUCCESS",
      details: { targetDbName, backupDir, dbSha256: actualSqlSha, restoredFileCount },
    });

    return {
      restoredDbName: targetDbName,
      restoredFileCount,
      verifiedChecksum: actualSqlSha,
    };
  } catch (err) {
    await logDeploymentEvent(centralPrisma, {
      tenantId: tenant.id,
      actorId,
      action: "RESTORE",
      status: "FAILED",
      details: { targetDbName, backupDir, error: err.message },
    });
    throw err;
  }
}
