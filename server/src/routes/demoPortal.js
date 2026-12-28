import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storePath = path.resolve(__dirname, "../../uploads/demo-portal-store.json");

function emptyStore() {
  return {
    accounts: [],
    applications: [],
    overrides: {},
    enquiryLinks: {},
    enquiryPrefills: {},
    updatedAt: null,
  };
}

function readStore() {
  try {
    if (!fs.existsSync(storePath)) return emptyStore();
    const raw = fs.readFileSync(storePath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      accounts: Array.isArray(parsed?.accounts) ? parsed.accounts : [],
      applications: Array.isArray(parsed?.applications) ? parsed.applications : [],
      overrides: parsed?.overrides && typeof parsed.overrides === "object" ? parsed.overrides : {},
      enquiryLinks: parsed?.enquiryLinks && typeof parsed.enquiryLinks === "object" ? parsed.enquiryLinks : {},
      enquiryPrefills: parsed?.enquiryPrefills && typeof parsed.enquiryPrefills === "object" ? parsed.enquiryPrefills : {},
      updatedAt: parsed?.updatedAt || null,
    };
  } catch {
    return emptyStore();
  }
}

function writeStore(data) {
  const next = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  const tmpPath = `${storePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(next), "utf8");
  fs.renameSync(tmpPath, storePath);
  return next;
}

function isDocUploadedOnServer(d) {
  if (!d) return false;
  const s = String(d.status || "").toLowerCase();
  const fn = String(d.fileName || "").trim().toLowerCase();
  const hasFile = Boolean(d.dataUrl) || (Boolean(fn) && fn !== "—" && fn !== "not uploaded" && fn !== "not uploaded yet");
  return hasFile && s !== "not uploaded" && s !== "not submitted";
}

function mergeDocumentsArray(currentDocs, patchDocs) {
  if (!Array.isArray(patchDocs)) return currentDocs;
  if (!Array.isArray(currentDocs) || currentDocs.length === 0) return patchDocs;
  const byKey = new Map();
  const docKey = (d) => String(d?.id || d?.name || "").trim().toLowerCase();
  currentDocs.forEach((d) => byKey.set(docKey(d), d));
  patchDocs.forEach((incoming) => {
    const k = docKey(incoming);
    const existing = byKey.get(k);
    // Never let a stale "Not uploaded" entry wipe out an already-uploaded document
    if (existing && isDocUploadedOnServer(existing) && !isDocUploadedOnServer(incoming)) {
      return;
    }
    byKey.set(k, existing ? { ...existing, ...incoming } : incoming);
  });
  return Array.from(byKey.values());
}

function mergeAppObjects(current, patch) {
  return {
    ...current,
    ...patch,
    documents: patch.documents ? mergeDocumentsArray(current.documents, patch.documents) : current.documents,
    fees: patch.fees ? { ...(current.fees || {}), ...patch.fees } : current.fees,
    parents: patch.parents ? { ...(current.parents || {}), ...patch.parents } : current.parents,
    correspondenceAddress: patch.correspondenceAddress
      ? { ...(current.correspondenceAddress || {}), ...patch.correspondenceAddress }
      : current.correspondenceAddress,
    permanentAddress: patch.permanentAddress
      ? { ...(current.permanentAddress || {}), ...patch.permanentAddress }
      : current.permanentAddress,
    previousEducation: patch.previousEducation
      ? { ...(current.previousEducation || {}), ...patch.previousEducation }
      : current.previousEducation,
  };
}

function sanitizeAccount(acc) {
  if (!acc) return null;
  const { password: _hidden, ...safe } = acc;
  return safe;
}

function attachCredentials(applications, accounts) {
  const byAppId = new Map();
  for (const acc of accounts || []) {
    if (acc?.applicationId && acc?.username && acc?.password) {
      byAppId.set(acc.applicationId, { username: acc.username, password: acc.password });
    }
  }
  return (applications || []).map((app) => {
    const creds = app?.loginCredentials || byAppId.get(app.id);
    return creds ? { ...app, loginCredentials: creds } : app;
  });
}

export function registerDemoPortalRoutes(app) {
  app.get("/api/public/demo-portal/state", (_req, res) => {
    const store = readStore();
    res.json({
      accounts: store.accounts.map(sanitizeAccount),
      applications: attachCredentials(store.applications, store.accounts),
      overrides: store.overrides,
      enquiryLinks: store.enquiryLinks,
      updatedAt: store.updatedAt,
    });
  });

  app.post("/api/public/demo-portal/accounts", (req, res) => {
    const acc = req.body;
    const username = String(acc?.username || "").trim();
    const password = String(acc?.password || "");
    if (!username || !password || !acc?.applicationId) {
      return res.status(400).json({ error: "username, password, and applicationId are required." });
    }
    const store = readStore();
    const record = {
      id: acc.id || `stu-acc-${Date.now().toString(36)}`,
      username,
      password,
      applicationId: acc.applicationId,
      fullName: acc.fullName || "Student",
      schoolName: acc.schoolName || "Greenwood Public School",
      role: "PARENT_STUDENT",
      createdAt: acc.createdAt || new Date().toISOString(),
    };
    const nextAccounts = [
      record,
      ...store.accounts.filter((a) => String(a.username || "").toLowerCase() !== username.toLowerCase()),
    ];
    writeStore({ ...store, accounts: nextAccounts });
    res.status(201).json({ account: sanitizeAccount(record) });
  });

  app.post("/api/public/demo-portal/login", (req, res) => {
    const username = String(req.body?.username || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!username || !password) {
      return res.status(404).json({ error: "Student account not found." });
    }
    const store = readStore();
    const account = store.accounts.find(
      (a) => String(a.username || "").trim().toLowerCase() === username && String(a.password || "") === password
    );
    if (!account) {
      return res.status(404).json({ error: "Student account not found." });
    }
    const rawApp = store.applications.find((a) => a.id === account.applicationId) || null;
    const application = rawApp
      ? { ...rawApp, loginCredentials: rawApp.loginCredentials || { username: account.username, password: account.password } }
      : null;
    res.json({ account: sanitizeAccount(account), application });
  });

  app.post("/api/public/demo-portal/applications", (req, res) => {
    const appRow = req.body;
    if (!appRow?.id) {
      return res.status(400).json({ error: "Application id is required." });
    }
    const store = readStore();
    const idx = store.applications.findIndex((a) => a.id === appRow.id);
    const nextApplications =
      idx >= 0
        ? store.applications.map((a, i) => (i === idx ? mergeAppObjects(a, appRow) : a))
        : [appRow, ...store.applications];
    writeStore({ ...store, applications: nextApplications });
    res.status(idx >= 0 ? 200 : 201).json({ ok: true, id: appRow.id });
  });

  app.patch("/api/public/demo-portal/applications/:id", (req, res) => {
    const appId = decodeURIComponent(req.params.id || "");
    const patch = req.body || {};
    if (!appId) {
      return res.status(400).json({ error: "Application id is required." });
    }
    const store = readStore();
    const idx = store.applications.findIndex((a) => a.id === appId);
    if (idx >= 0) {
      const nextApplications = [...store.applications];
      nextApplications[idx] = mergeAppObjects(nextApplications[idx], patch);
      writeStore({ ...store, applications: nextApplications });
      return res.json({ ok: true, application: nextApplications[idx] });
    }
    const prevOverride = store.overrides[appId] || {};
    const nextOverrides = {
      ...store.overrides,
      [appId]: {
        ...prevOverride,
        ...patch,
        fees: patch.fees ? { ...(prevOverride.fees || {}), ...patch.fees } : prevOverride.fees,
      },
    };
    writeStore({ ...store, overrides: nextOverrides });
    return res.json({ ok: true, override: nextOverrides[appId] });
  });

  app.post("/api/public/demo-portal/enquiry-links", (req, res) => {
    const { enquiryId, applicationId } = req.body || {};
    if (!enquiryId || !applicationId) {
      return res.status(400).json({ error: "enquiryId and applicationId are required." });
    }
    const store = readStore();
    const nextLinks = { ...store.enquiryLinks, [enquiryId]: applicationId };
    writeStore({ ...store, enquiryLinks: nextLinks });
    res.json({ ok: true });
  });

  app.post("/api/public/demo-portal/sync", (req, res) => {
    const incoming = req.body || {};
    const store = readStore();

    // Merge accounts (keep server accounts, add any missing local ones)
    const accMap = new Map();
    for (const a of store.accounts) {
      accMap.set(String(a.username || "").toLowerCase(), a);
    }
    if (Array.isArray(incoming.accounts)) {
      for (const a of incoming.accounts) {
        const key = String(a?.username || "").toLowerCase();
        if (key && a?.password && a?.applicationId && !accMap.has(key)) {
          accMap.set(key, a);
        }
      }
    }

    // Merge applications (keep server version if already present, add missing local ones)
    const appMap = new Map();
    for (const a of store.applications) {
      appMap.set(a.id, a);
    }
    if (Array.isArray(incoming.applications)) {
      for (const a of incoming.applications) {
        if (a?.id && !appMap.has(a.id)) {
          appMap.set(a.id, a);
        }
      }
    }

    // Merge overrides (server wins on overlapping keys)
    const mergedOverrides = {
      ...(incoming.overrides && typeof incoming.overrides === "object" ? incoming.overrides : {}),
      ...store.overrides,
    };

    const mergedLinks = {
      ...(incoming.enquiryLinks && typeof incoming.enquiryLinks === "object" ? incoming.enquiryLinks : {}),
      ...store.enquiryLinks,
    };

    const saved = writeStore({
      ...store,
      accounts: [...accMap.values()],
      applications: [...appMap.values()],
      overrides: mergedOverrides,
      enquiryLinks: mergedLinks,
    });

    res.json({
      accounts: saved.accounts.map(sanitizeAccount),
      applications: attachCredentials(saved.applications, saved.accounts),
      overrides: saved.overrides,
      enquiryLinks: saved.enquiryLinks,
      updatedAt: saved.updatedAt,
    });
  });
}
