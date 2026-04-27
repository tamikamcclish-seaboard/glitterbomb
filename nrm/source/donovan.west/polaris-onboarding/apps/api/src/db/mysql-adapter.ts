/**
 * @module mysql-adapter
 * MySQL implementation of DbAdapter. Uses mysql2/promise connection pool.
 * Designed for MySQL in-app on Azure App Service.
 */
import mysql from 'mysql2/promise';
import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import type { DbAdapter, DbRunResult } from './db-adapter.js';

export interface MysqlConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export class MysqlAdapter implements DbAdapter {
  private pool: Pool;

  constructor(cfg: MysqlConfig) {
    this.pool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(sql, params as any[]);
    return rows as T[];
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | undefined> {
    const [rows] = await this.pool.execute<RowDataPacket[]>(sql, params as any[]);
    return (rows[0] as T) ?? undefined;
  }

  async run(sql: string, params: unknown[] = []): Promise<DbRunResult> {
    const [result] = await this.pool.execute<ResultSetHeader>(sql, params as any[]);
    return {
      lastInsertId: result.insertId,
      changes: result.affectedRows,
    };
  }

  async exec(sql: string): Promise<void> {
    const conn = await this.pool.getConnection();
    try {
      // mysql2 execute doesn't support multi-statement; split on semicolons
      const statements = sql
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      for (const stmt of statements) {
        await conn.query(stmt);
      }
    } finally {
      conn.release();
    }
  }

  async transaction(fn: () => Promise<void>): Promise<void> {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      await fn();
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
