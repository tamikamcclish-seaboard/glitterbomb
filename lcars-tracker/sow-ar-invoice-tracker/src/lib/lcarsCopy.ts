import type { PaymentRequestStatus, ReviewStatus, SOWStatus } from "../types";
import type { Filter } from "../components/tracker/types";

export const filterLabels: Record<Filter, string> = {
  All: "All Records",
  "Pending SOW": "SOW Intake Pending",
  "Decision Needed": "Command Decision Pending",
  Rejected: "Declined State",
  "Amount Over SOW": "Over-Authorization Alert",
  "Ready Closeout": "Closeout Queue",
};

export function formatSowStatus(status: SOWStatus): string {
  switch (status) {
    case "Requested":
      return "Intake Requested";
    case "Received":
      return "Logged";
    case "Approved":
      return "Authorized";
    case "Superseded":
      return "Superseded";
    case "Closed":
      return "Archived";
    default:
      return status;
  }
}

export function formatReviewStatus(status: ReviewStatus): string {
  switch (status) {
    case "N/A":
      return "Standby";
    case "Not Submitted":
      return "Log Pending";
    case "Pending Review":
      return "Review Pending";
    case "Approved":
      return "Authorized";
    case "Rejected":
      return "Declined";
    default:
      return status;
  }
}

export function formatPaymentRequestStatus(status: PaymentRequestStatus): string {
  switch (status) {
    case "Received":
      return "Logged";
    case "Awaiting Decision":
      return "Command Pending";
    case "Approved in Finance":
      return "Finance Authorized";
    case "Rejected in Finance":
      return "Finance Declined";
    default:
      return status;
  }
}

export function formatFlag(flag: string): string {
  const labels: Record<string, string> = {
    "Pending vendor SOW": "Alert: Vendor SOW Pending",
    "SOW overdue (past target due date)": "Alert: SOW Due Date Exceeded",
    "SOW amount missing (needed for decision checks)": "Alert: SOW Amount Parameter Missing",
    "Amount review required": "Command Review Required",
    "Amount pending your review": "Command Review Pending",
    "Amount rejected - finance follow-up needed": "Alert: Declined Amount Requires Finance Follow-up",
    "Finance request received but awaiting your decision": "Finance Log Received - Command Decision Pending",
    "Submitted amount exceeds SOW value": "Alert: Submitted Amount Exceeds Authorized SOW",
    "Cumulative requests exceed SOW value": "Alert: Cumulative Requests Exceed Authorized SOW",
    "Balance is $0 but no request marked Final": "Alert: Final Ledger State Not Logged",
    "Final request marked, but remaining balance > $0": "Alert: Residual Balance Conflicts With Final Log",
    "Ready for closeout review": "Closeout Review Ready",
  };

  return labels[flag] ?? flag;
}