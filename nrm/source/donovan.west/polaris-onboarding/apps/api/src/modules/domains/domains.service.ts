/**
 * @module domains-service
 * Business logic for domain management.
 */
import type { Domain } from '@polaris-onboarding/shared';
import { DomainsRepository } from './domains.repository.js';
import { AppError } from '../../middleware/error.middleware.js';

export class DomainsService {
  constructor(private repo: DomainsRepository) {}

  async getAll(): Promise<Domain[]> {
    const rows = await this.repo.findAll();
    return rows.map((d) => ({
      id: d.id,
      name: d.name,
      createdAt: d.created_at,
    }));
  }

  async getById(id: number): Promise<Domain> {
    const row = await this.repo.findById(id);
    if (!row) {
      throw new AppError(404, 'NOT_FOUND', `Domain ${id} not found`);
    }
    return { id: row.id, name: row.name, createdAt: row.created_at };
  }

  async create(name: string): Promise<Domain> {
    const id = await this.repo.create(name);
    return this.getById(id);
  }

  async delete(id: number): Promise<void> {
    await this.getById(id);
    await this.repo.delete(id);
  }
}
