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
  is_admin: number;
  created_at: string;
}

export class AllowedUsersRepository {
  constructor(private db: DbAdapter) {}

  async getAll(): Promise<AllowedUser[]> {
    return this.db.query<AllowedUser>('SELECT * FROM allowed_users ORDER BY email');
  }

  async add(email: string, name: string, isAdmin: boolean = true): Promise<number> {
    const now = new Date().toISOString();
    const result = await this.db.run(
      'INSERT INTO allowed_users (email, name, is_admin, created_at) VALUES (?, ?, ?, ?)',
      [email.toLowerCase(), name, isAdmin ? 1 : 0, now]
    );
    logger.info('Allowed user added', { module: 'allowed-users-repo', email, isAdmin });
    return result.lastInsertId;
  }

  async updateAdmin(id: number, isAdmin: boolean): Promise<void> {
    await this.db.run('UPDATE allowed_users SET is_admin = ? WHERE id = ?', [isAdmin ? 1 : 0, id]);
    logger.info('Allowed user admin status updated', { module: 'allowed-users-repo', id, isAdmin });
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
