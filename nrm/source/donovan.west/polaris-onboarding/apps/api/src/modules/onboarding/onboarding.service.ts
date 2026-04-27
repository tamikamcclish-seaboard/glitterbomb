/**
 * @module onboarding-service
 * Business logic for onboarding request submission and email dispatch.
 */
import { randomBytes } from 'crypto';
import type { OnboardingRequest, CreateOnboardingRequest } from '@polaris-onboarding/shared';
import { OnboardingRepository } from './onboarding.repository.js';
import { SecurityGroupsService } from '../security-groups/security-groups.service.js';
import { sendEmail } from '../../utils/email.js';
import { config } from '../../utils/config.js';
import { logger } from '../../utils/logger.js';
import { AppError } from '../../middleware/error.middleware.js';

export class OnboardingService {
  constructor(
    private repo: OnboardingRepository,
    private securityGroupsService: SecurityGroupsService
  ) {}

  async getAll(): Promise<OnboardingRequest[]> {
    const rows = await this.repo.findAll();
    return rows.map((r) => ({
      id: r.id,
      firstName: r.first_name,
      lastName: r.last_name,
      email: r.email,
      phone: r.phone,
      locations: r.locations,
      contractCompanyName: r.contract_company_name,
      securityGroupId: r.security_group_id,
      securityGroupName: r.security_group_name,
      submittedAt: r.submitted_at,
      submittedBy: r.submitted_by,
      status: r.status as 'pending' | 'approved',
      approvedAt: r.approved_at,
      approvedBy: r.approved_by,
    }));
  }

  /**
   * Submits a new onboarding request: validates, saves, sends approver email.
   * @param data - Form data from client
   * @param submittedBy - Email of the authenticated user
   * @returns The created OnboardingRequest
   */
  async submit(
    data: CreateOnboardingRequest,
    submittedBy: string
  ): Promise<OnboardingRequest> {
    // Validate security group exists and get its details
    const group = await this.securityGroupsService.getById(data.securityGroupId);

    const now = new Date().toISOString();
    const approvalToken = randomBytes(32).toString('hex');

    // Save to database with pending status and approval token
    const id = await this.repo.create({
      first_name: data.firstName,
      last_name: data.lastName,
      email: data.email,
      phone: data.phone,
      locations: data.locations || null,
      contract_company_name: data.contractCompanyName || null,
      security_group_id: data.securityGroupId,
      security_group_name: group.name,
      submitted_at: now,
      submitted_by: submittedBy,
      status: 'pending',
      approval_token: approvalToken,
      approved_at: null,
      approved_by: null,
    });

    // Build shared display values
    const locationsDisplay = data.locations
      ? data.locations.split('\n').filter((p) => p.trim()).map((p) => escapeHtml(p.trim())).join(', ')
      : 'N/A';
    const contractDisplay = data.contractCompanyName || 'N/A';
    const locationsConsole = data.locations
      ? data.locations.split('\n').filter((p) => p.trim()).join(', ')
      : 'N/A';

    const allApproverEmails = group.approvers.map((a) => a.email);
    const approverEmails = allApproverEmails
      .filter((email) => email.toLowerCase() !== submittedBy.toLowerCase());
    const submitterWasFiltered = approverEmails.length < allApproverEmails.length;

    // Console log
    console.log('=== Polaris Onboarding Request (Pending Approval) ===');
    console.log(`First Name: ${data.firstName}`);
    console.log(`Last Name: ${data.lastName}`);
    console.log(`Email: ${data.email}`);
    console.log(`Phone: ${data.phone}`);
    console.log(`Locations: ${locationsConsole}`);
    console.log(`Contract Company Name: ${contractDisplay}`);
    console.log(`Security Group: ${group.name}`);
    console.log(`Submitted By: ${submittedBy}`);
    console.log(`Submitted At: ${now}`);
    console.log(`Approval Token: ${approvalToken}`);
    if (approverEmails.length > 0) {
      console.log(`Approvers: ${approverEmails.join(', ')}`);
    } else {
      console.log('WARNING: No valid approvers for this security group (submitter excluded) — approver email skipped.');
    }
    console.log('=====================================================');

    // Send approver emails
    if (approverEmails.length === 0) {
      logger.warn('No valid approvers for security group after excluding submitter — approver email skipped', {
        module: 'onboarding-service',
        securityGroupId: data.securityGroupId,
        requestId: id,
        submittedBy,
      });
      throw new AppError(
        422,
        'NO_VALID_APPROVERS',
        submitterWasFiltered
          ? 'There are no valid approvers for this security group. You cannot approve your own request.'
          : 'There are no approvers configured for this security group.'
      );
    } else {
      const requestDetails = `
        <p style="margin: 2px 0;"><strong>First Name:</strong> ${escapeHtml(data.firstName)}</p>
        <p style="margin: 2px 0;"><strong>Last Name:</strong> ${escapeHtml(data.lastName)}</p>
        <p style="margin: 2px 0;"><strong>Email:</strong> ${escapeHtml(data.email)}</p>
        <p style="margin: 2px 0;"><strong>Phone:</strong> ${escapeHtml(data.phone)}</p>
        <p style="margin: 2px 0;"><strong>Locations:</strong> ${locationsDisplay}</p>
        <p style="margin: 2px 0;"><strong>Contract Company Name:</strong> ${escapeHtml(contractDisplay)}</p>
        <p style="margin: 2px 0;"><strong>Security Group:</strong> ${escapeHtml(group.name)}</p>
        <p style="margin-top: 16px; color: #666; font-size: 12px;">Submitted by ${escapeHtml(submittedBy)} on ${formatDate(now)}</p>
      `;

      for (const approverEmail of approverEmails) {
        const approvalLink = `${config.frontendUrl}/approve/${approvalToken}?approver=${encodeURIComponent(approverEmail)}`;
        const recipientEmail = config.isProduction ? approverEmail : submittedBy || config.fallbackEmail;

        const html = `
          <p style="margin-bottom: 12px;">A user has requested access to a Polaris security group and requires your approval. Please review the details below and click the link to approve the request.</p>
          ${requestDetails}
          <p style="margin-top: 20px;">
            <a href="${approvalLink}" style="display: inline-block; padding: 10px 20px; background-color: #1565C0; color: #ffffff; text-decoration: none; border-radius: 4px; font-weight: bold;">Review &amp; Approve Request</a>
          </p>
          <p style="margin-top: 24px; color: #666; font-size: 12px;">Do not forward this email. The approval link above is intended for the named recipient only.</p>
        `;

        try {
          await sendEmail({
            to: recipientEmail,
            subject: `Polaris Onboarding Approval Request - ${data.firstName} ${data.lastName}`,
            html,
          });
        } catch (err) {
          logger.error('Failed to send approver email', {
            module: 'onboarding-service',
            error: (err as Error).message,
            approverEmail,
            requestId: id,
          });
        }
      }

      if (!config.isProduction) {
        logger.info(
          `Non-production: approver emails sent to ${submittedBy || config.fallbackEmail} instead of actual approvers`,
          { module: 'onboarding-service' }
        );
      }
    }

    return {
      id,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      locations: data.locations || null,
      contractCompanyName: data.contractCompanyName || null,
      securityGroupId: data.securityGroupId,
      securityGroupName: group.name,
      submittedAt: now,
      submittedBy: submittedBy,
      status: 'pending',
      approvedAt: null,
      approvedBy: null,
    };
  }

  /**
   * Retrieves an onboarding request by its approval token.
   * @param token - The approval token from the URL
   * @returns The OnboardingRequest
   */
  async getByToken(token: string): Promise<OnboardingRequest> {
    const row = await this.repo.findByToken(token);
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', 'Approval request not found');
    }

    return {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      phone: row.phone,
      locations: row.locations,
      contractCompanyName: row.contract_company_name,
      securityGroupId: row.security_group_id,
      securityGroupName: row.security_group_name,
      submittedAt: row.submitted_at,
      submittedBy: row.submitted_by,
      status: row.status as 'pending' | 'approved',
      approvedAt: row.approved_at,
      approvedBy: row.approved_by,
    };
  }

  /**
   * Approves an onboarding request by token, validates the approver, and sends the helpdesk email.
   * @param token - The approval token from the URL
   * @param approverEmail - The email of the person approving
   * @returns The updated OnboardingRequest
   */
  async approve(token: string, approverEmail: string): Promise<OnboardingRequest> {
    const row = await this.repo.findByToken(token);
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', 'Approval request not found');
    }

    if (row.status === 'approved') {
      throw new AppError(409, 'ALREADY_APPROVED', 'This request has already been approved');
    }

    // Prevent self-approval
    if (row.submitted_by.toLowerCase() === approverEmail.toLowerCase()) {
      throw new AppError(403, 'SELF_APPROVAL', 'You cannot approve your own request');
    }

    // Validate approverEmail is a configured approver for the security group
    const group = await this.securityGroupsService.getById(row.security_group_id);
    const isAuthorized = group.approvers.some(
      (a) => a.email.toLowerCase() === approverEmail.toLowerCase()
    );
    if (!isAuthorized) {
      throw new AppError(403, 'FORBIDDEN', 'You are not an authorized approver for this security group');
    }

    const approvedAt = new Date().toISOString();
    await this.repo.markApproved(token, approverEmail, approvedAt);

    // Build email body
    const locationsDisplay = row.locations
      ? row.locations.split('\n').filter((p) => p.trim()).map((p) => escapeHtml(p.trim())).join(', ')
      : 'N/A';
    const contractDisplay = row.contract_company_name || 'N/A';

    const html = `
      <p style="margin-bottom: 12px;">The following onboarding request has been approved and is ready for processing.</p>
      <p style="margin: 2px 0;"><strong>First Name:</strong> ${escapeHtml(row.first_name)}</p>
      <p style="margin: 2px 0;"><strong>Last Name:</strong> ${escapeHtml(row.last_name)}</p>
      <p style="margin: 2px 0;"><strong>Email:</strong> ${escapeHtml(row.email)}</p>
      <p style="margin: 2px 0;"><strong>Phone:</strong> ${escapeHtml(row.phone)}</p>
      <p style="margin: 2px 0;"><strong>Locations:</strong> ${locationsDisplay}</p>
      <p style="margin: 2px 0;"><strong>Contract Company Name:</strong> ${escapeHtml(contractDisplay)}</p>
      <p style="margin: 2px 0;"><strong>Security Group:</strong> ${escapeHtml(row.security_group_name)}</p>
      <p style="margin: 2px 0;"><strong>Approved By:</strong> ${escapeHtml(approverEmail)}</p>
      <p style="margin: 2px 0;"><strong>Approved At:</strong> ${formatDate(approvedAt)}</p>
      <p style="margin-top: 16px; color: #666; font-size: 12px;">Originally submitted by ${escapeHtml(row.submitted_by)} on ${formatDate(row.submitted_at)}</p>
    `;

    const recipientEmail = config.isProduction
      ? config.helpdeskEmail
      : row.submitted_by || config.fallbackEmail;

    try {
      await sendEmail({
        to: recipientEmail,
        subject: `Polaris Onboarding Request - ${row.first_name} ${row.last_name} [Approved]`,
        html,
      });
    } catch (err) {
      logger.error('Failed to send helpdesk email after approval', {
        module: 'onboarding-service',
        error: (err as Error).message,
        token,
      });
      // Don't fail the approval if email fails — the record is already marked approved
    }

    if (!config.isProduction) {
      logger.info(
        `Non-production: helpdesk email sent to ${recipientEmail} instead of ${config.helpdeskEmail}`,
        { module: 'onboarding-service' }
      );
    }

    return {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      phone: row.phone,
      locations: row.locations,
      contractCompanyName: row.contract_company_name,
      securityGroupId: row.security_group_id,
      securityGroupName: row.security_group_name,
      submittedAt: row.submitted_at,
      submittedBy: row.submitted_by,
      status: 'approved',
      approvedAt,
      approvedBy: approverEmail,
    };
  }

  /**
   * Gets all pending requests assigned to the given approver email.
   */
  async getPendingForApprover(approverEmail: string): Promise<OnboardingRequest[]> {
    const rows = await this.repo.findPendingForApprover(approverEmail);
    return rows.map((r) => ({
      id: r.id,
      firstName: r.first_name,
      lastName: r.last_name,
      email: r.email,
      phone: r.phone,
      locations: r.locations,
      contractCompanyName: r.contract_company_name,
      securityGroupId: r.security_group_id,
      securityGroupName: r.security_group_name,
      submittedAt: r.submitted_at,
      submittedBy: r.submitted_by,
      status: r.status as 'pending' | 'approved' | 'denied',
      approvalToken: r.approval_token,
      approvedAt: r.approved_at,
      approvedBy: r.approved_by,
    }));
  }

  /**
   * Denies an onboarding request by token, validates the approver.
   */
  async deny(token: string, approverEmail: string): Promise<OnboardingRequest> {
    const row = await this.repo.findByToken(token);
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', 'Approval request not found');
    }

    if (row.status !== 'pending') {
      throw new AppError(409, 'ALREADY_PROCESSED', 'This request has already been processed');
    }

    // Prevent self-denial
    if (row.submitted_by.toLowerCase() === approverEmail.toLowerCase()) {
      throw new AppError(403, 'SELF_APPROVAL', 'You cannot deny your own request');
    }

    const group = await this.securityGroupsService.getById(row.security_group_id);
    const isAuthorized = group.approvers.some(
      (a) => a.email.toLowerCase() === approverEmail.toLowerCase()
    );
    if (!isAuthorized) {
      throw new AppError(403, 'FORBIDDEN', 'You are not an authorized approver for this security group');
    }

    const deniedAt = new Date().toISOString();
    await this.repo.markDenied(token, approverEmail, deniedAt);

    return {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      phone: row.phone,
      locations: row.locations,
      contractCompanyName: row.contract_company_name,
      securityGroupId: row.security_group_id,
      securityGroupName: row.security_group_name,
      submittedAt: row.submitted_at,
      submittedBy: row.submitted_by,
      status: 'denied',
      approvedAt: deniedAt,
      approvedBy: approverEmail,
    };
  }
}

/** Formats an ISO date string as a human-readable string, e.g. "Apr 9, 2026 at 3:05 PM". */
function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'America/Chicago',
  });
}

/** Escapes HTML special characters to prevent XSS in email bodies. */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

