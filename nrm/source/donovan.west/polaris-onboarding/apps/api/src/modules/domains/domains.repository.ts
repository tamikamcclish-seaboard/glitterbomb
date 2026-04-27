/**
 * @module domains-repository
 * Data access layer for domains.
 */
import type { DbAdapter } from '../../db/db-adapter.js';
import { logger } from '../../utils/logger.js';

export interface DomainRow {
  id: number;
  name: string;
  created_at: string;
}

export class DomainsRepository {
  constructor(private db: DbAdapter) {}

  async findAll(): Promise<DomainRow[]> {
    return this.db.query<DomainRow>('SELECT id, name, created_at FROM domains ORDER BY name');
  }

  async findById(id: number): Promise<DomainRow | undefined> {
    return this.db.queryOne<DomainRow>('SELECT id, name, created_at FROM domains WHERE id = ?', [id]);
  }

  async create(name: string): Promise<number> {
    const result = await this.db.run(
      'INSERT INTO domains (name, created_at) VALUES (?, ?)',
      [name, new Date().toISOString()]
    );
    logger.info('Domain created', { module: 'domains-repo', id: result.lastInsertId, name });
    return result.lastInsertId;
  }

  async delete(id: number): Promise<void> {
    await this.db.run('DELETE FROM domains WHERE id = ?', [id]);
    logger.info('Domain deleted', { module: 'domains-repo', id });
  }
}
