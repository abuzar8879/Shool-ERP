/**
 * Shared notification automation execution service.
 * Reuses communicationStore.js and notificationAutomationStore.js so every ERP
 * module triggers notifications through one deduplicated pipeline.
 */

import { saveNotification } from "../data/communicationStore.js";
import {
  getAutomationRule,
  hasProcessedEvent,
  markEventProcessed,
} from "../data/notificationAutomationStore.js";
import {
  getChannelEnabledMap,
  getCommunicationSettings,
  isWithinQuietHours,
} from "../data/communicationSettingsStore.js";

function replaceVars(text, vars = {}) {
  return String(text || "").replace(/\{[A-Za-z0-9_]+\}/g, (tok) =>
    vars[tok] !== undefined && vars[tok] !== null ? String(vars[tok]) : tok
  );
}

/**
 * Evaluates and dispatches an automated (or test) notification.
 * Deduplicates by `(eventKey, sourceRecordId, recipientId, channel)` unless `isTest` is true.
 */
export function triggerAutomationEvent({
  eventKey,
  sourceRecordId = "",
  recipients = [],
  variables = {},
  scope = {},
  sender = { name: "Automation Engine", role: "SCHOOL_ADMIN" },
  isTest = false,
  overrideChannels = null,
}) {
  const rule = getAutomationRule(eventKey);
  if (!rule) return { triggered: false, reason: "Rule not found" };
  if (!rule.integrationReady) return { triggered: false, reason: "Integration Pending" };
  if (!isTest && !rule.enabled) return { triggered: false, reason: "Rule disabled" };

  const settings = getCommunicationSettings(scope);
  if (!isTest && !settings.general?.enableAutomated) {
    return { triggered: false, reason: "Automated notifications disabled in Communication Settings" };
  }
  const isEmergency = rule.priority === "Urgent" || rule.module === "EMERGENCY";
  if (!isTest && isWithinQuietHours(settings) && !(isEmergency && settings.general?.allowEmergencyInQuietHours)) {
    return { triggered: false, reason: "Paused during configured quiet hours" };
  }

  const enabledMap = getChannelEnabledMap(scope);
  const activeChannels = (overrideChannels
    ? overrideChannels
    : Object.entries(rule.channels || {})
        .filter(([, on]) => Boolean(on))
        .map(([k]) => k)
  ).filter((ch) => isTest || enabledMap[ch]);
  if (!activeChannels.length) return { triggered: false, reason: "No enabled channels available" };

  const eligibleRecipients = [];
  recipients.forEach((r) => {
    const refKey = `${eventKey}::${sourceRecordId || "evt"}::${r.id || r.baseId}`;
    if (!isTest && hasProcessedEvent(refKey)) return;
    eligibleRecipients.push({ r, refKey });
  });

  if (!eligibleRecipients.length) return { triggered: false, reason: "Duplicate event prevented" };

  const subject = replaceVars(rule.subject, variables);
  const message = replaceVars(rule.message, variables);

  const saved = saveNotification({
    data: {
      schoolId: scope.schoolId || "default-school",
      branchId: scope.branchId || "main-campus",
      academicYearId: scope.academicYearId || "ay-2026-27",
      sendTo: isTest ? "Test Notification" : `Automated: ${rule.label}`,
      recipientType: (rule.selectedRecipients || []).join(", "),
      recipients: eligibleRecipients.map((x) => x.r),
      channels: activeChannels,
      category: rule.module === "FEES" ? "Fees" : rule.module === "ATTENDANCE" ? "Attendance" : "General",
      priority: rule.priority || "Normal",
      subject: isTest ? `[TEST] ${subject}` : subject,
      message,
      sourceType: isTest ? "Test" : "Automated",
      sourceModule: rule.module,
      sourceEvent: eventKey,
      sourceRecordId,
      automationRuleId: rule.key,
    },
    mode: "SEND_NOW",
    sender,
  });

  if (!isTest) {
    eligibleRecipients.forEach(({ refKey }) => markEventProcessed(eventKey, refKey));
  }

  return { triggered: true, count: eligibleRecipients.length, channels: activeChannels, notificationId: saved.id };
}
