/**
 * @module onboarding-repository
 * Data access layer for onboarding requests.
 */
import type { DbAdapter } from '../../db/db-adapter.js';
import { logger } from '../../utils/logger.js';

export interface OnboardingRequestRow {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  locations: string | null;
  contract_company_name: string | null;
  security_group_id: number;
  security_group_name: string;
  submitted_at: string;
  submitted_by: string;
  status: string;
  approval_token: string | null;
  approved_at: string | null;
  approved_by: string | null;
}

export class OnboardingRepository {
  constructor(private db: DbAdapter) {}

  async findAll(): Promise<OnboardingRequestRow[]> {
    return this.db.query<OnboardingRequestRow>(
      'SELECT id, first_name, last_name, email, phone, locations, contract_company_name, security_group_id, security_group_name, submitted_at, submitted_by, status, approval_token, approved_at, approved_by FROM onboarding_requests ORDER BY submitted_at DESC'
    );
  }

  async create(row: Omit<OnboardingRequestRow, 'id'>): Promise<number> {
    const result = await this.db.run(
      `INSERT INTO onboarding_requests
        (first_name, last_name, email, phone, locations, contract_company_name, security_group_id, security_group_name, submitted_at, submitted_by, status, approval_token)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.first_name,
        row.last_name,
        row.email,
        row.phone,
        row.locations,
        row.contract_company_name,
        row.security_group_id,
        row.security_group_name,
        row.submitted_at,
        row.submitted_by,
        row.status,
        row.approval_token,
      ]
    );
    logger.info('Onboarding request created', {
      module: 'onboarding-repo',
      id: result.lastInsertId,
      email: row.email,
    });
    return result.lastInsertId;
  }

  /** Finds a request by its approval token. Returns null if not found. */
  async findByToken(token: string): Promise<OnboardingRequestRow | null> {
    const rows = await this.db.query<OnboardingRequestRow>(
      'SELECT id, first_name, last_name, email, phone, locations, contract_company_name, security_group_id, security_group_name, submitted_at, submitted_by, status, approval_token, approved_at, approved_by FROM onboarding_requests WHERE approval_token = ?',
      [token]
    );
    return rows[0] ?? null;
  }

  /** Marks a request as approved. */
  async markApproved(token: string, approvedBy: string, approvedAt: string): Promise<void> {
    await this.db.run(
      "UPDATE onboarding_requests SET status = 'approved', approved_at = ?, approved_by = ? WHERE approval_token = ?",
      [approvedAt, approvedBy, token]
    );
    logger.info('Onboarding request approved', {
      module: 'onboarding-repo',
      approvedBy,
    });
  }

  /** Marks a request as denied. */
  async markDenied(token: string, deniedBy: string, deniedAt: string): Promise<void> {
    await this.db.run(
      "UPDATE onboarding_requests SET status = 'denied', approved_at = ?, approved_by = ? WHERE approval_token = ?",
      [deniedAt, deniedBy, token]
    );
    logger.info('Onboarding request denied', {
      module: 'onboarding-repo',
      deniedBy,
    });
  }

  /** Finds pending requests for groups where the given email is an approver. */
  async findPendingForApprover(approverEmail: string): Promise<OnboardingRequestRow[]> {
    return this.db.query<OnboardingRequestRow>(
      `SELECT DISTINCT r.id, r.first_name, r.last_name, r.email, r.phone, r.locations,
              r.contract_company_name, r.security_group_id, r.security_group_name,
              r.submitted_at, r.submitted_by, r.status, r.approval_token, r.approved_at, r.approved_by
       FROM onboarding_requests r
       INNER JOIN security_group_approvers a ON a.security_group_id = r.security_group_id
       WHERE r.status = 'pending' AND LOWER(a.email) = LOWER(?)
       ORDER BY r.submitted_at DESC`,
      [approverEmail]
    );
  }
}
