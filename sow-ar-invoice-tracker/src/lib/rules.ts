import type { ComputedRollup, SOWRecord } from "../types";

const REVIEW_THRESHOLD = 5000;

export function computeRollup(sow: SOWRecord): ComputedRollup {
  const sowAmount = typeof sow.sowAmount === "number" && !Number.isNaN(sow.sowAmount) ? sow.sowAmount : undefined;
  const sowAmountKnown = sowAmount !== undefined;
  const amountSubmitted = typeof sow.amountSubmitted === "number" && !Number.isNaN(sow.amountSubmitted) ? sow.amountSubmitted : undefined;
  const basisAmount = amountSubmitted ?? sowAmount;

  const reviewRequired =
    typeof sow.reviewRequiredOverride === "boolean"
      ? sow.reviewRequiredOverride
      : basisAmount !== undefined
        ? basisAmount > REVIEW_THRESHOLD
        : false;

  const totalRequestedAmount = sow.paymentRequests.reduce((sum, request) => sum + (request.amount || 0), 0);
  const remainingAuthorized = sowAmountKnown ? Math.round((sowAmount - totalRequestedAmount) * 100) / 100 : null;
  const finalRequestReceived = sow.paymentRequests.some((request) => request.isFinal);
  const readyToClose = sowAmountKnown && remainingAuthorized === 0 && finalRequestReceived && sow.reviewStatus !== "Rejected" && sow.sowStatus !== "Requested";

  const flags: string[] = [];

  if (sow.sowStatus === "Requested") {
    flags.push("Pending vendor SOW");
    if (sow.targetSowDueDate && new Date(sow.targetSowDueDate) < new Date()) {
      flags.push("SOW overdue (past target due date)");
    }
  }

  if (sow.sowStatus !== "Requested" && !sowAmountKnown) {
    flags.push("SOW amount missing (needed for decision checks)");
  }

  if (reviewRequired) {
    if (sow.reviewStatus === "N/A" || sow.reviewStatus === "Not Submitted") {
      flags.push("Amount review required");
    }
    if (sow.reviewStatus === "Pending Review") {
      flags.push("Amount pending your review");
    }
    if (sow.reviewStatus === "Rejected") {
      flags.push("Amount rejected - finance follow-up needed");
    }
  }

  const requestReceived = sow.paymentRequests.length > 0;
  const decisionComplete = sow.reviewStatus === "Approved" || !reviewRequired;

  if (requestReceived && !decisionComplete) {
    flags.push("Finance request received but awaiting your decision");
  }

  if (sowAmountKnown && amountSubmitted !== undefined && amountSubmitted > sowAmount) {
    flags.push("Submitted amount exceeds SOW value");
  }

  if (sowAmountKnown && totalRequestedAmount > sowAmount) {
    flags.push("Cumulative requests exceed SOW value");
  }

  if (sowAmountKnown && remainingAuthorized !== null) {
    if (remainingAuthorized === 0 && !finalRequestReceived) {
      flags.push("Balance is $0 but no request marked Final");
    }
    if (remainingAuthorized > 0 && finalRequestReceived) {
      flags.push("Final request marked, but remaining balance > $0");
    }
  }

  if (readyToClose) {
    flags.push("Ready for closeout review");
  }

  return {
    reviewRequired,
    totalRequestedAmount: Math.round(totalRequestedAmount * 100) / 100,
    remainingAuthorized,
    finalRequestReceived,
    readyToClose,
    flags,
  };
}