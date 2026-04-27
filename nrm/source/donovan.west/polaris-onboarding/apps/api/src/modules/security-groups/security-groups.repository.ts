/**
 * @module security-groups-repository
 * Data access layer for security groups and approvers.
 */
import type { DbAdapter } from '../../db/db-adapter.js';
import { logger } from '../../utils/logger.js';

export interface SecurityGroupRow {
  id: number;
  domain_id: number;
  name: string;
  created_at: string;
}

export interface ApproverRow {
  id: number;
  security_group_id: number;
  email: string;
  created_at: string;
}

export class SecurityGroupsRepository {
  private db: DbAdapter;

  constructor(db: DbAdapter) {
    this.db = db;
  }

  async findAll(): Promise<SecurityGroupRow[]> {
    return this.db.query<SecurityGroupRow>('SELECT id, domain_id, name, created_at FROM security_groups ORDER BY name');
  }

  async findById(id: number): Promise<SecurityGroupRow | undefined> {
    return this.db.queryOne<SecurityGroupRow>('SELECT id, domain_id, name, created_at FROM security_groups WHERE id = ?', [id]);
  }

  async findApprovers(securityGroupId: number): Promise<ApproverRow[]> {
    return this.db.query<ApproverRow>(
      'SELECT id, security_group_id, email, created_at FROM security_group_approvers WHERE security_group_id = ? ORDER BY email',
      [securityGroupId]
    );
  }

  async findAllApprovers(): Promise<ApproverRow[]> {
    return this.db.query<ApproverRow>(
      'SELECT id, security_group_id, email, created_at FROM security_group_approvers ORDER BY email'
    );
  }

  async create(domainId: number, name: string): Promise<number> {
    const result = await this.db.run(
      'INSERT INTO security_groups (domain_id, name, created_at) VALUES (?, ?, ?)',
      [domainId, name, new Date().toISOString()]
    );
    logger.info('Security group created', { module: 'security-groups-repo', id: result.lastInsertId, domainId, name });
    return result.lastInsertId;
  }

  async update(id: number, name: string): Promise<void> {
    await this.db.run('UPDATE security_groups SET name = ? WHERE id = ?', [name, id]);
    logger.info('Security group updated', { module: 'security-groups-repo', id, name });
  }

  async delete(id: number): Promise<void> {
    await this.db.transaction(async () => {
      await this.db.run('DELETE FROM onboarding_requests WHERE security_group_id = ?', [id]);
      await this.db.run('DELETE FROM security_groups WHERE id = ?', [id]);
    });
    logger.info('Security group deleted', { module: 'security-groups-repo', id });
  }

  async addApprover(securityGroupId: number, email: string): Promise<number> {
    const result = await this.db.run(
      'INSERT INTO security_group_approvers (security_group_id, email, created_at) VALUES (?, ?, ?)',
      [securityGroupId, email, new Date().toISOString()]
    );
    logger.info('Approver added', { module: 'security-groups-repo', securityGroupId, email });
    return result.lastInsertId;
  }

  async removeApprover(approverId: number): Promise<void> {
    await this.db.run('DELETE FROM security_group_approvers WHERE id = ?', [approverId]);
    logger.info('Approver removed', { module: 'security-groups-repo', approverId });
  }

  async isHealthy(): Promise<boolean> {
    try {
      await this.db.queryOne('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}
