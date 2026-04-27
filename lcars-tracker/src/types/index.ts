// ─────────────────────────────────────────────────────────────
// Domain Types — SOW, AR, Invoice
// ─────────────────────────────────────────────────────────────

// ── SOW & AR Status ──────────────────────────────────────────

export type SOWStatus = 'Requested' | 'Received' | 'Approved' | 'Superseded' | 'Closed';

export type ARStatus = 'N/A' | 'Not Submitted' | 'Submitted' | 'Approved' | 'Rejected';

// ─────────────────────────────────────────────────────────────
// Invoice
// ─────────────────────────────────────────────────────────────

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string; // ISO date
  invoicePeriod?: string; // e.g., "2026-04"
  amount: number;
  isFinal: boolean;
  status: 'Received' | 'Under Review' | 'Hold' | 'Approved for AP';
  notes?: string;
}

// ─────────────────────────────────────────────────────────────
// SOW Record (consolidated Project + SOW + AR + Invoices)
// ─────────────────────────────────────────────────────────────

export interface SOWRecord {
  id: string;
  projectId: string;
  projectName: string;
  vendorName: string;

  // Pending SOW tracking
  sowStatus: SOWStatus;
  sowRequestedDate?: string; // ISO
  targetSowDueDate?: string; // ISO
  vendorContact?: string;

  // SOW details (once received)
  sowTitle?: string;
  sowAmount?: number; // total NTE / total fees
  sowEffectiveDate?: string;
  sowEndDate?: string;
  sowVersion?: string;
  sowLink?: string;

  // AR tracking (status only)
  arRequiredOverride?: boolean; // optional manual override
  arStatus: ARStatus;
  arSubmittedDate?: string;
  arDecisionDate?: string;
  arNotes?: string;

  invoices: Invoice[];

  // general
  notes?: string;
  lastUpdated: string; // ISO
}

// ─────────────────────────────────────────────────────────────
// Computed Rollup
// ─────────────────────────────────────────────────────────────

export interface ComputedRollup {
  arRequired: boolean;
  totalInvoiced: number;
  remainingBalance: number | null; // null when sowAmount not known
  finalInvoiceReceived: boolean;
  financiallyComplete: boolean;
  flags: string[];
}
