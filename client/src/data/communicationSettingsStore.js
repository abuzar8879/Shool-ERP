/**
 * Shared frontend store for Module 8 — Communication Settings.
 *
 * SECURITY:
 * - Persists ONLY non-sensitive configuration preferences in localStorage (`ps_communication_settings_v1`).
 * - Real API keys, access tokens, webhook verification tokens, and SMTP passwords
 *   are NEVER stored in localStorage or IndexedDB. They must be managed by the backend later.
 */

const STORAGE_KEY = "ps_communication_settings_v1";

export const SMS_PROVIDERS = ["MSG91", "Textlocal", "Fast2SMS", "Twilio", "Custom Provider"];
export const WHATSAPP_PROVIDERS = ["Meta WhatsApp Cloud API", "Twilio", "Interakt", "WATI", "Custom Provider"];
export const EMAIL_PROVIDERS = ["Custom SMTP", "Gmail SMTP", "Microsoft 365", "Brevo", "Amazon SES"];
export const LANGUAGES = ["English", "Hindi", "Marathi", "Gujarati", "Tamil", "Telugu", "Kannada"];
export const TIMEZONES = ["Asia/Kolkata", "UTC", "Asia/Dubai", "Asia/Singapore", "Europe/London", "America/New_York"];

export const PERMISSION_ROWS = [
  { key: "sendIndividual", label: "Send Individual Notification" },
  { key: "sendBulk", label: "Send Bulk Notification" },
  { key: "sendSchoolWide", label: "Send School-wide Notification" },
  { key: "sendSms", label: "Send SMS" },
  { key: "sendWhatsapp", label: "Send WhatsApp" },
  { key: "sendEmail", label: "Send Email" },
  { key: "sendInApp", label: "Send In-app Notification" },
  { key: "createCircular", label: "Create Circular" },
  { key: "publishCircular", label: "Publish Circular" },
  { key: "createNotice", label: "Create Notice" },
  { key: "publishNotice", label: "Publish Notice" },
  { key: "manageTemplates", label: "Manage Message Templates" },
  { key: "manageAutomations", label: "Manage Automation Rules" },
  { key: "viewHistory", label: "View Communication History" },
  { key: "retryFailed", label: "Retry Failed Messages" },
  { key: "exportHistory", label: "Export Communication History" },
  { key: "manageSettings", label: "Manage Communication Settings" },
];

export const PERMISSION_ROLES = [
  { key: "SCHOOL_ADMIN", label: "School Admin" },
  { key: "TEACHER", label: "Teacher" },
  { key: "STAFF", label: "Authorised Staff" },
];

function buildDefaultPermissions() {
  const admin = {};
  const teacher = {};
  const staff = {};
  PERMISSION_ROWS.forEach(({ key }) => {
    admin[key] = true;
    teacher[key] = ["sendIndividual", "sendBulk", "sendInApp", "sendEmail", "createCircular", "createNotice"].includes(key);
    staff[key] = ["sendIndividual", "sendInApp", "viewHistory"].includes(key);
  });
  return { SCHOOL_ADMIN: admin, TEACHER: teacher, STAFF: staff };
}

export function createDefaultCommunicationSettings(schoolName = "Greenwood Public School", branchName = "Main Campus") {
  return {
    general: {
      shortName: String(schoolName || "GPS").split(/\s+/).map((w) => w[0]).join("").slice(0, 6).toUpperCase(),
      senderName: schoolName || "Greenwood Public School",
      language: "English",
      timezone: "Asia/Kolkata",
      defaultChannels: ["IN_APP"],
      enableScheduled: true,
      enableAutomated: true,
      enableDeliveryTracking: true,
      enableReadTracking: true,
      enableRetry: true,
      maxRetryAttempts: 3,
      retryIntervalMinutes: 15,
      quietHoursEnabled: false,
      quietStart: "21:00",
      quietEnd: "07:00",
      allowEmergencyInQuietHours: true,
      branchName: branchName || "Main Campus",
    },
    sms: {
      enabled: false,
      provider: "MSG91",
      providerName: "",
      apiEndpoint: "",
      senderId: "",
      dltEntityId: "",
      defaultTemplateId: "",
      countryCode: "+91",
      unicodeSupport: true,
    },
    whatsapp: {
      enabled: false,
      provider: "Meta WhatsApp Cloud API",
      businessAccountId: "",
      phoneNumberId: "",
      businessNumber: "",
      apiEndpoint: "",
      webhookUrl: "",
      defaultTemplateLanguage: "en",
    },
    email: {
      enabled: false,
      provider: "Custom SMTP",
      smtpHost: "",
      smtpPort: 587,
      encryption: "STARTTLS",
      smtpUsername: "",
      senderName: schoolName || "Greenwood Public School",
      senderEmail: "",
      replyToEmail: "",
      signature: `Warm regards,\n${schoolName || "Greenwood Public School"}\n${branchName || "Main Campus"}`,
    },
    inApp: {
      enabled: true,
      showBell: true,
      showUnreadCount: true,
      showDashboard: true,
      enableSound: false,
      enablePopup: true,
      markReadOnOpen: true,
      allowMarkAllRead: true,
      recipients: {
        ADMIN: true,
        TEACHER: true,
        PARENT: true,
        STUDENT: true,
      },
    },
    permissions: buildDefaultPermissions(),
    updatedBy: "",
    updatedAt: "",
  };
}

// Defensive strip so secrets can never enter localStorage
const FORBIDDEN_SECRET_KEYS = new Set(["apiKey", "accessToken", "webhookVerifyToken", "smtpPassword", "password", "secret"]);
function stripSecrets(obj) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(stripSecrets);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_SECRET_KEYS.has(k)) continue;
    out[k] = stripSecrets(v);
  }
  return out;
}

const listeners = new Set();

function scopeKey(scope = {}) {
  return `${scope.schoolId || "default-school"}::${scope.branchId || "main-campus"}`;
}

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) || {} : {};
  } catch {
    return {};
  }
}

let cache = readAll();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    throw new Error("Could not save settings to browser storage.");
  }
}

function notify() {
  listeners.forEach((fn) => fn(cache));
}

export function subscribeCommunicationSettings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      cache = readAll();
      notify();
    }
  });
}

function mergeDeep(base, saved) {
  if (!saved || typeof saved !== "object") return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(saved)) {
    if (v && typeof v === "object" && !Array.isArray(v) && base[k] && typeof base[k] === "object") {
      out[k] = mergeDeep(base[k], v);
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export function getCommunicationSettings(scope = {}, schoolName = "Greenwood Public School", branchName = "Main Campus") {
  const defaults = createDefaultCommunicationSettings(schoolName, branchName);
  const saved = cache[scopeKey(scope)];
  return saved ? mergeDeep(defaults, stripSecrets(saved)) : defaults;
}

export function saveCommunicationSettings(scope = {}, nextSettings = {}, user = null) {
  const clean = stripSecrets(nextSettings);
  const now = new Date().toISOString();
  const key = scopeKey(scope);
  cache = {
    ...cache,
    [key]: {
      ...clean,
      updatedBy: user?.name || user?.username || "School Admin",
      updatedAt: now,
    },
  };
  persist();
  notify();
  return cache[key];
}

export function getChannelEnabledMap(scope = {}) {
  const s = getCommunicationSettings(scope);
  return {
    SMS: Boolean(s.sms?.enabled),
    WHATSAPP: Boolean(s.whatsapp?.enabled),
    EMAIL: Boolean(s.email?.enabled),
    IN_APP: Boolean(s.inApp?.enabled),
  };
}

export function getDefaultEnabledChannels(scope = {}) {
  const s = getCommunicationSettings(scope);
  const map = getChannelEnabledMap(scope);
  const list = (s.general?.defaultChannels || ["IN_APP"]).filter((ch) => map[ch]);
  return list.length ? list : map.IN_APP ? ["IN_APP"] : [];
}

/**
 * Checks whether a given date/time falls inside configured Quiet Hours.
 * Handles overnight windows (e.g. 21:00 to 07:00).
 */
export function isWithinQuietHours(settings, nowDate = new Date()) {
  if (!settings?.general?.quietHoursEnabled) return false;
  const start = settings.general.quietStart || "21:00";
  const end = settings.general.quietEnd || "07:00";
  const toMin = (hhmm) => {
    const [h, m] = String(hhmm).split(":").map(Number);
    return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
  };
  const s = toMin(start);
  const e = toMin(end);
  const cur = nowDate.getHours() * 60 + nowDate.getMinutes();
  if (s === e) return false;
  if (s < e) return cur >= s && cur < e;
  return cur >= s || cur < e; // overnight window
}

export function validateEmail(v) {
  if (!v) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim());
}

export function validateCountryCode(v) {
  if (!v) return true;
  return /^\+\d{1,4}$/.test(String(v).trim());
}

export function validateUrl(v) {
  if (!v) return true;
  try {
    const u = new URL(String(v).trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function validateCommunicationSettings(s) {
  const errors = [];
  const enabledMap = {
    SMS: Boolean(s.sms?.enabled),
    WHATSAPP: Boolean(s.whatsapp?.enabled),
    EMAIL: Boolean(s.email?.enabled),
    IN_APP: Boolean(s.inApp?.enabled),
  };
  const badDefaults = (s.general?.defaultChannels || []).filter((c) => !enabledMap[c]);
  if (badDefaults.length) errors.push(`Default channel(s) cannot be disabled: ${badDefaults.join(", ")}.`);

  const retries = Number(s.general?.maxRetryAttempts);
  if (!Number.isFinite(retries) || retries < 0 || retries > 10) errors.push("Maximum retry attempts must be between 0 and 10.");

  const interval = Number(s.general?.retryIntervalMinutes);
  if (!Number.isFinite(interval) || interval < 1 || interval > 1440) errors.push("Retry interval must be between 1 and 1440 minutes.");

  if (s.general?.quietHoursEnabled && s.general.quietStart === s.general.quietEnd) {
    errors.push("Quiet hours start time and end time cannot be the same.");
  }

  if (!validateCountryCode(s.sms?.countryCode)) errors.push("SMS country code must start with + followed by 1–4 digits (e.g. +91).");
  if (!validateUrl(s.sms?.apiEndpoint)) errors.push("SMS API endpoint must be a valid HTTP/HTTPS URL.");

  if (!validateUrl(s.whatsapp?.apiEndpoint)) errors.push("WhatsApp API endpoint must be a valid HTTP/HTTPS URL.");
  if (!validateUrl(s.whatsapp?.webhookUrl)) errors.push("WhatsApp Webhook URL must be a valid HTTP/HTTPS URL.");

  const port = Number(s.email?.smtpPort);
  if (s.email?.smtpPort !== "" && (!Number.isInteger(port) || port < 1 || port > 65535)) {
    errors.push("SMTP port must be an integer between 1 and 65535.");
  }
  if (!validateEmail(s.email?.senderEmail)) errors.push("Sender Email is not a valid email address.");
  if (!validateEmail(s.email?.replyToEmail)) errors.push("Reply-To Email is not a valid email address.");

  return errors;
}
