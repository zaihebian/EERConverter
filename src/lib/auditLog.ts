import localforage from "localforage";
import type { AuditLogEntry, ErrSubmissionPayload, SubmissionResponse } from "@/types";

const auditStore = localforage.createInstance({
  name: "eer-converter",
  storeName: "audit_log",
});

const ENTRIES_KEY = "audit_entries";

/**
 * Create an audit log entry from a submission.
 */
export function createAuditEntry(
  payload: ErrSubmissionPayload,
  response: SubmissionResponse
): AuditLogEntry {
  const totalAmount = payload.expenseBenefitSubmissions.reduce(
    (sum, sub) =>
      sum +
      sub.travelAndSubsistence.reduce((s, item) => s + item.amount, 0),
    0
  );

  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    submissionID: response.submissionID,
    timestamp: response.timestamp,
    employerRegNumber: payload.employerRegistrationNumber,
    taxYear: payload.taxYear,
    employeeCount: payload.expenseBenefitSubmissions.length,
    totalAmount: Math.round(totalAmount * 100) / 100,
    status: response.status,
  };
}

/**
 * Save an audit log entry.
 */
export async function saveAuditEntry(entry: AuditLogEntry): Promise<void> {
  const entries = await getAuditEntries();
  entries.push(entry);
  await auditStore.setItem(ENTRIES_KEY, entries);
}

/**
 * Get all audit log entries.
 */
export async function getAuditEntries(): Promise<AuditLogEntry[]> {
  const entries = await auditStore.getItem<AuditLogEntry[]>(ENTRIES_KEY);
  return entries ?? [];
}

/**
 * Clear the audit log.
 */
export async function clearAuditLog(): Promise<void> {
  await auditStore.removeItem(ENTRIES_KEY);
}
