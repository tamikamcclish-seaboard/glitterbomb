import type { SOWRecord } from "../../types";

export type ReadinessStatus = "ready" | "followUp" | "blocked";

export interface ReadinessAssessment {
  status: ReadinessStatus;
  reasons: string[];
  nextAction: string;
}

/**
 * Analyzes a SOW record and returns a readiness assessment for command execution.
 * Used by ReadinessBanner to communicate the handoff state from Evidence → Decision.
 */
export function getCommandReadiness(record: SOWRecord): ReadinessAssessment {
  const issues: string[] = [];
  const positives: string[] = [];

  // ─────────────────────────────────────────────────────────────
  // SOW Status Check
  // ─────────────────────────────────────────────────────────────
  if (record.sowStatus === "Requested") {
    issues.push("SOW not yet received from vendor");
  } else if (record.sowStatus === "Approved") {
    positives.push("SOW approved and active");
  } else if (record.sowStatus === "Superseded") {
    issues.push("SOW has been superseded");
  } else if (record.sowStatus === "Closed") {
    issues.push("SOW is closed");
  }

  // ─────────────────────────────────────────────────────────────
  // Amount Check: has submission occurred?
  // ─────────────────────────────────────────────────────────────
  if (record.amountSubmitted === undefined || record.amountSubmitted === null) {
    if (record.paymentRequests.length === 0) {
      issues.push("No amount submitted yet");
    }
  } else if (record.sowAmount !== undefined) {
    // Amount was submitted — check alignment
    if (record.amountSubmitted > record.sowAmount) {
      issues.push(`Submitted amount (${record.amountSubmitted}) exceeds SOW (${record.sowAmount})`);
    } else {
      positives.push("Amount alignment verified");
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Finance Reference Check
  // ─────────────────────────────────────────────────────────────
  if (record.reviewStatus === "Approved" || record.reviewStatus === "Rejected") {
    if (!record.financeRecordId) {
      issues.push("Finance record reference missing");
    } else {
      positives.push("Finance reference recorded");
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Decision History Check
  // ─────────────────────────────────────────────────────────────
  if (record.decisionHistory.length > 0) {
    const latestDecision = record.decisionHistory[record.decisionHistory.length - 1];
    if (latestDecision.status === "Approved") {
      positives.push("Previously approved");
    } else if (latestDecision.status === "Rejected") {
      positives.push("Previously rejected");
    }
  }

  // ─────────────────────────────────────────────────────────────
  // Determine Readiness Status
  // ─────────────────────────────────────────────────────────────

  let status: ReadinessStatus;
  let nextAction: string;

  // BLOCKED: Multiple issues or critical failures
  if (
    record.sowStatus === "Requested" ||
    record.sowStatus === "Superseded" ||
    record.sowStatus === "Closed" ||
    (record.reviewStatus === "Approved" && !record.financeRecordId) ||
    (record.reviewStatus === "Rejected" && !record.financeRecordId)
  ) {
    status = "blocked";
    if (record.sowStatus === "Requested") {
      nextAction = "Transmit SOW follow-up to vendor";
    } else if (record.sowStatus === "Superseded" || record.sowStatus === "Closed") {
      nextAction = "Review record status; may require archival";
    } else {
      nextAction = "Add finance reference before transmitting";
    }
  }
  // FOLLOW-UP: SOW received but amount not submitted yet
  else if (
    record.sowStatus === "Received" ||
    (record.amountSubmitted === undefined && record.paymentRequests.length === 0)
  ) {
    status = "followUp";
    nextAction = "Await vendor submission or follow up on pending amount";
  }
  // READY: All key fields present, ready for decision
  else if (
    record.sowStatus === "Approved" &&
    (record.amountSubmitted !== undefined || record.paymentRequests.length > 0) &&
    record.reviewStatus !== "Approved" &&
    record.reviewStatus !== "Rejected"
  ) {
    status = "ready";
    nextAction = "Review invoice and authorize or decline";
  }
  // READY: Already approved or rejected but not yet recorded in finance
  else if (record.reviewStatus === "Approved" || record.reviewStatus === "Rejected") {
    status = "ready";
    nextAction = "Transmit decision to finance";
  } else {
    status = "ready";
    nextAction = "Proceed with decision";
  }

  // ─────────────────────────────────────────────────────────────
  // Compile Final Assessment
  // ─────────────────────────────────────────────────────────────
  const reasons =
    status === "blocked"
      ? issues.slice(0, 3) // Show up to 3 blockers
      : status === "followUp"
        ? issues.slice(0, 2) // Show up to 2 follow-up reasons
        : positives.slice(0, 2); // Show up to 2 positive confirmations

  return {
    status,
    reasons: reasons.length > 0 ? reasons : ["No issues detected"],
    nextAction,
  };
}
