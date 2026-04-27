/**
 * @module allowed-users-repository
 * Data access for the allowed_users table.
 */
import type { DbAdapter } from '../../db/db-adapter.js';
import { logger } from '../../utils/logger.js';

export interface AllowedUser {
  id: number;
  email: string;
  name: string;
  created_at: string;
}

export class AllowedUsersRepository {
  constructor(private db: DbAdapter) {}

  async getAll(): Promise<AllowedUser[]> {
    return this.db.query<AllowedUser>('SELECT * FROM allowed_users ORDER BY email');
  }

  async add(email: string, name: string): Promise<number> {
    const now = new Date().toISOString();
    const result = await this.db.run(
      'INSERT INTO allowed_users (email, name, created_at) VALUES (?, ?, ?)',
      [email.toLowerCase(), name, now]
    );
    logger.info('Allowed user added', { module: 'allowed-users-repo', email });
    return result.lastInsertId;
  }

  async delete(id: number): Promise<void> {
    await this.db.run('DELETE FROM allowed_users WHERE id = ?', [id]);
    logger.info('Allowed user deleted', { module: 'allowed-users-repo', id });
  }

  async isHealthy(): Promise<boolean> {
    try {
      await this.db.queryOne('SELECT 1 FROM allowed_users LIMIT 1');
      return true;
    } catch {
      return false;
    }
  }
}
