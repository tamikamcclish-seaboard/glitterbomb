export type SOWStatus = "Requested" | "Received" | "Approved" | "Superseded" | "Closed";

export type ReviewStatus = "N/A" | "Not Submitted" | "Pending Review" | "Approved" | "Rejected";

export type PaymentRequestStatus = "Received" | "Awaiting Decision" | "Approved in Finance" | "Rejected in Finance";

export interface PaymentRequest {
  id: string;
  requestNumber: string;
  requestDate: string;
  requestPeriod?: string;
  amount: number;
  isFinal: boolean;
  status: PaymentRequestStatus;
  notes?: string;
}

export interface DecisionHistoryEntry {
  id: string;
  status: Extract<ReviewStatus, "Approved" | "Rejected">;
  decisionDate: string;
  amountSubmitted?: number;
  financeRecordId?: string;
  notes?: string;
}

export interface SOWRecord {
  id: string;
  projectId: string;
  projectName: string;
  vendorName: string;
  sowStatus: SOWStatus;
  sowRequestedDate?: string;
  targetSowDueDate?: string;
  vendorContact?: string;
  sowTitle?: string;
  sowAmount?: number;
  sowEffectiveDate?: string;
  sowEndDate?: string;
  sowVersion?: string;
  sowLink?: string;
  reviewRequiredOverride?: boolean;
  reviewStatus: ReviewStatus;
  amountSubmitted?: number;
  amountSubmittedDate?: string;
  financeRecordId?: string;
  decisionDate?: string;
  decisionNotes?: string;
  decisionHistory: DecisionHistoryEntry[];
  paymentRequests: PaymentRequest[];
  notes?: string;
  lastUpdated: string;
}

export interface ComputedRollup {
  reviewRequired: boolean;
  totalRequestedAmount: number;
  remainingAuthorized: number | null;
  finalRequestReceived: boolean;
  readyToClose: boolean;
  flags: string[];
}