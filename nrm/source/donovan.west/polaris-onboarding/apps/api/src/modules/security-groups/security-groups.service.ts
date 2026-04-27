/**
 * @module security-groups-service
 * Business logic for security group management.
 */
import type { SecurityGroup, Approver } from '@polaris-onboarding/shared';
import { SecurityGroupsRepository } from './security-groups.repository.js';
import { AppError } from '../../middleware/error.middleware.js';

export class SecurityGroupsService {
  constructor(private repo: SecurityGroupsRepository) {}

  async getAll(): Promise<SecurityGroup[]> {
    const groups = await this.repo.findAll();
    const allApprovers = await this.repo.findAllApprovers();

    return groups.map((g) => ({
      id: g.id,
      domainId: g.domain_id,
      name: g.name,
      createdAt: g.created_at,
      approvers: allApprovers
        .filter((a) => a.security_group_id === g.id)
        .map((a) => ({
          id: a.id,
          securityGroupId: a.security_group_id,
          email: a.email,
          createdAt: a.created_at,
        })),
    }));
  }

  async getById(id: number): Promise<SecurityGroup> {
    const group = await this.repo.findById(id);
    if (!group) {
      throw new AppError(404, 'NOT_FOUND', `Security group ${id} not found`);
    }
    const approvers = await this.repo.findApprovers(id);
    return {
      id: group.id,
      domainId: group.domain_id,
      name: group.name,
      createdAt: group.created_at,
      approvers: approvers.map((a) => ({
        id: a.id,
        securityGroupId: a.security_group_id,
        email: a.email,
        createdAt: a.created_at,
      })),
    };
  }

  async create(domainId: number, name: string): Promise<SecurityGroup> {
    const id = await this.repo.create(domainId, name);
    return this.getById(id);
  }

  async update(id: number, name: string): Promise<SecurityGroup> {
    await this.getById(id);
    await this.repo.update(id, name);
    return this.getById(id);
  }

  async delete(id: number): Promise<void> {
    await this.getById(id);
    await this.repo.delete(id);
  }

  async addApprover(securityGroupId: number, email: string): Promise<Approver> {
    await this.getById(securityGroupId);
    const id = await this.repo.addApprover(securityGroupId, email);
    const approvers = await this.repo.findApprovers(securityGroupId);
    const added = approvers.find((a) => a.id === id);
    return {
      id: added!.id,
      securityGroupId: added!.security_group_id,
      email: added!.email,
      createdAt: added!.created_at,
    };
  }

  async removeApprover(securityGroupId: number, approverId: number): Promise<void> {
    await this.getById(securityGroupId);
    await this.repo.removeApprover(approverId);
  }
}
