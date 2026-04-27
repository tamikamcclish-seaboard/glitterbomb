/**
 * @module locations-repository
 * Data access layer for locations.
 */
import type { DbAdapter } from '../../db/db-adapter.js';
import { logger } from '../../utils/logger.js';

export interface LocationRow {
  id: number;
  name: string;
  created_at: string;
}

export class LocationsRepository {
  private db: DbAdapter;

  constructor(db: DbAdapter) {
    this.db = db;
  }

  async findAll(): Promise<LocationRow[]> {
    return this.db.query<LocationRow>('SELECT id, name, created_at FROM locations ORDER BY name');
  }

  async create(name: string): Promise<LocationRow> {
    const now = new Date().toISOString();
    const result = await this.db.run(
      'INSERT INTO locations (name, created_at) VALUES (?, ?)',
      [name, now]
    );
    logger.info('Location created', {
      module: 'locations-repo',
      id: result.lastInsertId,
      name,
    });
    return {
      id: result.lastInsertId,
      name,
      created_at: now,
    };
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.db.run('DELETE FROM locations WHERE id = ?', [id]);
    return result.changes > 0;
  }

  async isHealthy(): Promise<boolean> {
    try {
      await this.db.queryOne('SELECT 1 FROM locations LIMIT 1');
      return true;
    } catch {
      return false;
    }
  }
}
