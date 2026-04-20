import type { DecisionHistoryEntry, SOWRecord } from "../types";

const STORAGE_KEY = "sow-ar-invoice-tracker";

function normalizeStatus(value: unknown): SOWRecord["reviewStatus"] {
  switch (value) {
    case "Approved":
    case "Rejected":
    case "Pending Review":
    case "Not Submitted":
    case "N/A":
      return value;
    case "Submitted":
      return "Pending Review";
    default:
      return "N/A";
  }
}

function migrateRecord(value: unknown): SOWRecord | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const legacyRequests = Array.isArray(record.paymentRequests)
    ? record.paymentRequests
    : Array.isArray(record.invoices)
      ? record.invoices
      : [];
  const rawDecisionHistory = Array.isArray(record.decisionHistory) ? record.decisionHistory : [];
  const migratedDecisionHistory: DecisionHistoryEntry[] = rawDecisionHistory
    .filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object")
    .map((entry, index) => {
      const status = entry.status === "Rejected" ? "Rejected" : "Approved";

      return {
        id: typeof entry.id === "string" ? entry.id : `decision-${index}`,
        status,
        decisionDate: typeof entry.decisionDate === "string" ? entry.decisionDate : new Date().toISOString().slice(0, 10),
        amountSubmitted: typeof entry.amountSubmitted === "number" ? entry.amountSubmitted : undefined,
        financeRecordId: typeof entry.financeRecordId === "string" ? entry.financeRecordId : undefined,
        notes: typeof entry.notes === "string" ? entry.notes : undefined,
      };
    });
  const derivedDecisionHistory: DecisionHistoryEntry[] =
    migratedDecisionHistory.length > 0
      ? migratedDecisionHistory
      : record.reviewStatus === "Approved" || record.reviewStatus === "Rejected" || record.arStatus === "Approved" || record.arStatus === "Rejected"
        ? [
            {
              id: "decision-legacy",
              status: normalizeStatus(record.reviewStatus ?? record.arStatus) === "Rejected" ? "Rejected" : "Approved",
              decisionDate:
                typeof record.decisionDate === "string"
                  ? record.decisionDate
                  : typeof record.arDecisionDate === "string"
                    ? record.arDecisionDate
                    : new Date().toISOString().slice(0, 10),
              amountSubmitted:
                typeof record.amountSubmitted === "number"
                  ? record.amountSubmitted
                  : typeof (legacyRequests[legacyRequests.length - 1] as Record<string, unknown> | undefined)?.amount === "number"
                    ? ((legacyRequests[legacyRequests.length - 1] as Record<string, unknown>).amount as number)
                    : undefined,
              financeRecordId:
                typeof record.financeRecordId === "string"
                  ? record.financeRecordId
                  : typeof (legacyRequests[legacyRequests.length - 1] as Record<string, unknown> | undefined)?.invoiceNumber === "string"
                    ? ((legacyRequests[legacyRequests.length - 1] as Record<string, unknown>).invoiceNumber as string)
                    : typeof (legacyRequests[legacyRequests.length - 1] as Record<string, unknown> | undefined)?.requestNumber === "string"
                      ? ((legacyRequests[legacyRequests.length - 1] as Record<string, unknown>).requestNumber as string)
                      : undefined,
              notes:
                typeof record.decisionNotes === "string"
                  ? record.decisionNotes
                  : typeof record.arNotes === "string"
                    ? record.arNotes
                    : undefined,
            },
          ]
        : [];

  return {
    id: typeof record.id === "string" ? record.id : crypto.randomUUID(),
    projectId: typeof record.projectId === "string" ? record.projectId : "UNKNOWN",
    projectName: typeof record.projectName === "string" ? record.projectName : "Untitled Project",
    vendorName: typeof record.vendorName === "string" ? record.vendorName : "Unknown Vendor",
    sowStatus: record.sowStatus === "Received" || record.sowStatus === "Approved" || record.sowStatus === "Superseded" || record.sowStatus === "Closed" ? record.sowStatus : "Requested",
    sowRequestedDate: typeof record.sowRequestedDate === "string" ? record.sowRequestedDate : undefined,
    targetSowDueDate: typeof record.targetSowDueDate === "string" ? record.targetSowDueDate : undefined,
    vendorContact: typeof record.vendorContact === "string" ? record.vendorContact : undefined,
    sowTitle: typeof record.sowTitle === "string" ? record.sowTitle : undefined,
    sowAmount: typeof record.sowAmount === "number" ? record.sowAmount : undefined,
    sowEffectiveDate: typeof record.sowEffectiveDate === "string" ? record.sowEffectiveDate : undefined,
    sowEndDate: typeof record.sowEndDate === "string" ? record.sowEndDate : undefined,
    sowVersion: typeof record.sowVersion === "string" ? record.sowVersion : undefined,
    sowLink: typeof record.sowLink === "string" ? record.sowLink : undefined,
    reviewRequiredOverride: typeof record.reviewRequiredOverride === "boolean" ? record.reviewRequiredOverride : typeof record.arRequiredOverride === "boolean" ? record.arRequiredOverride : undefined,
    reviewStatus: normalizeStatus(record.reviewStatus ?? record.arStatus),
    amountSubmitted:
      typeof record.amountSubmitted === "number"
        ? record.amountSubmitted
        : typeof record.sowAmount === "number" && legacyRequests.length > 0
          ? ((legacyRequests[legacyRequests.length - 1] as Record<string, unknown>).amount as number | undefined)
          : undefined,
    amountSubmittedDate: typeof record.amountSubmittedDate === "string" ? record.amountSubmittedDate : typeof record.arSubmittedDate === "string" ? record.arSubmittedDate : undefined,
    financeRecordId:
      typeof record.financeRecordId === "string"
        ? record.financeRecordId
        : typeof (legacyRequests[legacyRequests.length - 1] as Record<string, unknown> | undefined)?.invoiceNumber === "string"
          ? ((legacyRequests[legacyRequests.length - 1] as Record<string, unknown>).invoiceNumber as string)
          : typeof (legacyRequests[legacyRequests.length - 1] as Record<string, unknown> | undefined)?.requestNumber === "string"
            ? ((legacyRequests[legacyRequests.length - 1] as Record<string, unknown>).requestNumber as string)
            : undefined,
    decisionDate: typeof record.decisionDate === "string" ? record.decisionDate : typeof record.arDecisionDate === "string" ? record.arDecisionDate : undefined,
    decisionNotes: typeof record.decisionNotes === "string" ? record.decisionNotes : typeof record.arNotes === "string" ? record.arNotes : undefined,
    decisionHistory: derivedDecisionHistory,
    paymentRequests: legacyRequests
      .filter((request): request is Record<string, unknown> => !!request && typeof request === "object")
      .map((request, index) => ({
        id: typeof request.id === "string" ? request.id : `request-${index}`,
        requestNumber:
          typeof request.requestNumber === "string"
            ? request.requestNumber
            : typeof request.invoiceNumber === "string"
              ? request.invoiceNumber
              : `REQ-${index + 1}`,
        requestDate:
          typeof request.requestDate === "string"
            ? request.requestDate
            : typeof request.invoiceDate === "string"
              ? request.invoiceDate
              : new Date().toISOString().slice(0, 10),
        requestPeriod:
          typeof request.requestPeriod === "string"
            ? request.requestPeriod
            : typeof request.invoicePeriod === "string"
              ? request.invoicePeriod
              : undefined,
        amount: typeof request.amount === "number" ? request.amount : 0,
        isFinal: request.isFinal === true,
        status:
          request.status === "Approved in Finance" || request.status === "Rejected in Finance" || request.status === "Awaiting Decision"
            ? request.status
            : request.status === "Approved for AP"
              ? "Approved in Finance"
              : "Received",
        notes: typeof request.notes === "string" ? request.notes : undefined,
      })),
    notes: typeof record.notes === "string" ? record.notes : undefined,
    lastUpdated: typeof record.lastUpdated === "string" ? record.lastUpdated : new Date().toISOString(),
  };
}

export function loadSOWs(): SOWRecord[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return null;
    }

    return parsed.map(migrateRecord).filter((record): record is SOWRecord => record !== null);
  } catch {
    return null;
  }
}

export function saveSOWs(sows: SOWRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sows));
}

export function resetSOWs(): void {
  localStorage.removeItem(STORAGE_KEY);
}