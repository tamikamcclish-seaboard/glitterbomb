import { SOWRecord, ComputedRollup } from "../types";

const AR_THRESHOLD = 5000;

export function computeRollup(sow: SOWRecord): ComputedRollup {
  const sowAmountKnown = typeof sow.sowAmount === "number" && !Number.isNaN(sow.sowAmount);
  const sowAmount = sowAmountKnown ? (sow.sowAmount as number) : null;

  const arRequired =
    typeof sow.arRequiredOverride === "boolean"
      ? sow.arRequiredOverride
      : sowAmountKnown
        ? (sow.sowAmount as number) > AR_THRESHOLD
        : false;

  const totalInvoiced = sow.invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);

  const remainingBalance = sowAmountKnown ? Math.round((sowAmount! - totalInvoiced) * 100) / 100 : null;

  const finalInvoiceReceived = sow.invoices.some(i => i.isFinal);

  const financiallyComplete =
    sowAmountKnown && remainingBalance === 0 && finalInvoiceReceived && sow.sowStatus !== "Requested";

  const flags: string[] = [];

  // Missing SOW doc
  if (sow.sowStatus === "Requested") {
    flags.push("Pending vendor SOW");
    if (sow.targetSowDueDate && new Date(sow.targetSowDueDate) < new Date()) {
      flags.push("SOW overdue (past target due date)");
    }
  }

  // Missing amount
  if (sow.sowStatus !== "Requested" && !sowAmountKnown) {
    flags.push("SOW amount missing (needed for AR/invoice checks)");
  }

  // AR compliance
  if (arRequired) {
    if (sow.arStatus === "N/A" || sow.arStatus === "Not Submitted") flags.push("AR required (> $5,000) — not submitted");
    if (sow.arStatus === "Submitted") flags.push("AR pending approval");
    if (sow.arStatus === "Rejected") flags.push("AR rejected — invoices blocked");
  }

  // Invoice gating
  const invoiceReceived = sow.invoices.length > 0;
  const arApproved = sow.arStatus === "Approved" || !arRequired;
  if (invoiceReceived && !arApproved) flags.push("Invoice(s) received but blocked (AR not approved)");

  // Overbilling
  if (sowAmountKnown && totalInvoiced > sowAmount!) flags.push("Overbilled vs SOW amount");

  // Final invoice logic
  if (sowAmountKnown && remainingBalance !== null) {
    if (remainingBalance === 0 && !finalInvoiceReceived) flags.push("Balance is $0 but no invoice marked Final");
    if (remainingBalance! > 0 && finalInvoiceReceived) flags.push("Final invoice marked, but remaining balance > $0");
  }

  // Closeout suggestion
  if (financiallyComplete) flags.push("Ready for financial closeout");

  return {
    arRequired,
    totalInvoiced: Math.round(totalInvoiced * 100) / 100,
    remainingBalance,
    finalInvoiceReceived,
    financiallyComplete,
    flags
  };
}
