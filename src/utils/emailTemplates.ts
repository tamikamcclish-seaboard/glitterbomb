// ─────────────────────────────────────────────────────────────
// Email Template Generators
// Pure functions — return plain text ready to paste into any
// email client. No HTML, no external dependencies.
// ─────────────────────────────────────────────────────────────

// ── Shared types ─────────────────────────────────────────────

export interface TemplateInputs {
  vendorName: string;
  projectName: string;
  sowId: string;
  requestedDate: string; // ISO-8601 date string
  dueDate: string;       // ISO-8601 date string
  invoiceNumber?: string;
  /** Name of the person sending the email. Defaults to 'the project team'. */
  senderName?: string;
  /** The sender's title/role. Optional. */
  senderTitle?: string;
  /** Contact email shown in the signature block. Optional. */
  senderEmail?: string;
}

export interface EmailTemplate {
  subject: string;
  body: string;
}

// ── Date formatting ───────────────────────────────────────────

const DATE_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

function fmtDate(iso: string): string {
  if (!iso) return '[date not set]';
  return DATE_FMT.format(new Date(iso + 'T00:00:00Z'));
}

// ── Signature block ───────────────────────────────────────────

function signature(inputs: TemplateInputs): string {
  const name  = inputs.senderName  ?? 'the project team';
  const title = inputs.senderTitle ? `\n${inputs.senderTitle}` : '';
  const email = inputs.senderEmail ? `\n${inputs.senderEmail}` : '';
  return `Best regards,\n${name}${title}${email}`;
}

// ─────────────────────────────────────────────────────────────
// Template 1 — Pending Vendor SOW Follow-Up
// ─────────────────────────────────────────────────────────────

/**
 * Generates a follow-up email to the vendor when the SOW has been
 * requested but not yet returned.
 *
 * @example
 * const email = pendingVendorSowFollowUp({
 *   vendorName:    'Apex Systems LLC',
 *   projectName:   'Project Phoenix',
 *   sowId:         'SOW-2025-001',
 *   requestedDate: '2026-03-10',
 *   dueDate:       '2026-04-30',
 * });
 */
export function pendingVendorSowFollowUp(inputs: TemplateInputs): EmailTemplate {
  const { vendorName, projectName, sowId, requestedDate, dueDate } = inputs;

  const subject =
    `Follow-Up: Pending Statement of Work — ${sowId} | ${projectName}`;

  const body = `
Dear ${vendorName},

I hope this message finds you well. I am writing to follow up on the Statement of Work (SOW) referenced below, which was requested on ${fmtDate(requestedDate)} and has not yet been received.

  Project:       ${projectName}
  SOW Reference: ${sowId}
  Requested:     ${fmtDate(requestedDate)}
  Target Due:    ${fmtDate(dueDate)}

Timely execution of this SOW is critical to maintaining our project schedule. Could you please provide an estimated return date or flag any questions or blockers on your end?

If the document has already been sent, please resend it at your earliest convenience so we can confirm receipt and proceed with internal review.

Thank you for your prompt attention to this matter.

${signature(inputs)}
`.trimStart();

  return { subject, body };
}

// ─────────────────────────────────────────────────────────────
// Template 2 — AR Status Request
// ─────────────────────────────────────────────────────────────

/**
 * Generates a status-check email to Finance / AR team requesting an
 * update on approval for the given SOW.
 *
 * @example
 * const email = arStatusRequest({
 *   vendorName:    'DataBridge Partners',
 *   projectName:   'Project Atlas',
 *   sowId:         'SOW-2026-002',
 *   requestedDate: '2026-03-10',
 *   dueDate:       '2026-04-30',
 * });
 */
export function arStatusRequest(inputs: TemplateInputs): EmailTemplate {
  const { vendorName, projectName, sowId, requestedDate, dueDate } = inputs;

  const subject =
    `AR Approval Status Request — ${sowId} | ${projectName}`;

  const body = `
Hello,

I am writing to request a status update on the Accounts Receivable (AR) approval for the following Statement of Work. AR approval is required before invoicing can proceed.

  Project:       ${projectName}
  Vendor:        ${vendorName}
  SOW Reference: ${sowId}
  SOW Requested: ${fmtDate(requestedDate)}
  Target Due:    ${fmtDate(dueDate)}

Could you please provide:
  1. The current status of the AR approval.
  2. An estimated approval date, if pending.
  3. Any outstanding items required from the project team.

Please note that invoicing is blocked until AR approval is confirmed. Any delay will impact the vendor payment schedule and project timeline.

Thank you for your assistance.

${signature(inputs)}
`.trimStart();

  return { subject, body };
}

// ─────────────────────────────────────────────────────────────
// Template 3 — Invoice Blocked Notice to Stakeholders
// ─────────────────────────────────────────────────────────────

/**
 * Generates a stakeholder notification that a specific invoice cannot
 * be processed because AR approval has not been received.
 *
 * Requires `invoiceNumber` in the inputs.
 *
 * @example
 * const email = invoiceBlockedNotice({
 *   vendorName:    'IoT Solutions Inc.',
 *   projectName:   'Cold Chain Compliance',
 *   sowId:         'SOW-2026-005',
 *   requestedDate: '2026-03-28',
 *   dueDate:       '2026-09-30',
 *   invoiceNumber: 'INV-2026-0071',
 * });
 */
export function invoiceBlockedNotice(inputs: TemplateInputs): EmailTemplate {
  const { vendorName, projectName, sowId, requestedDate, dueDate, invoiceNumber } = inputs;
  const invRef = invoiceNumber ?? '[invoice number not provided]';

  const subject =
    `ACTION REQUIRED: Invoice Blocked — ${invRef} | ${projectName}`;

  const body = `
Dear Team,

This is a notification that the following invoice cannot be processed at this time due to a missing AR approval for the associated Statement of Work.

  Project:        ${projectName}
  Vendor:         ${vendorName}
  SOW Reference:  ${sowId}
  Invoice Number: ${invRef}
  SOW Requested:  ${fmtDate(requestedDate)}
  SOW Due Date:   ${fmtDate(dueDate)}

REASON FOR BLOCK:
  AR approval is required for SOWs exceeding $5,000. This SOW has not
  received Finance approval. No invoices can be submitted or paid until
  the approval is on record.

REQUIRED ACTION:
  • Finance team — please expedite the AR approval for ${sowId}.
  • Project Manager — please confirm that all supporting documentation
    has been submitted to Finance.
  • Vendor (${vendorName}) — please be advised of this hold and contact
    the project team with any questions.

Once AR approval is received, the invoice will be re-queued for processing. We apologise for any inconvenience and appreciate your cooperation in resolving this promptly.

${signature(inputs)}
`.trimStart();

  return { subject, body };
}

// ─────────────────────────────────────────────────────────────
// Convenience — generate all three templates at once
// ─────────────────────────────────────────────────────────────

export interface AllTemplates {
  pendingVendorSow: EmailTemplate;
  arStatusRequest: EmailTemplate;
  invoiceBlocked: EmailTemplate;
}

/**
 * Returns all three email templates for a given SOW in one call.
 */
export function generateAllTemplates(inputs: TemplateInputs): AllTemplates {
  return {
    pendingVendorSow: pendingVendorSowFollowUp(inputs),
    arStatusRequest:  arStatusRequest(inputs),
    invoiceBlocked:   invoiceBlockedNotice(inputs),
  };
}
