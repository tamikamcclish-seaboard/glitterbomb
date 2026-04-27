/**
 * @module db-adapter
 * Database abstraction layer. SQLite for local dev, MySQL for Azure.
 */

/** Result of an INSERT, UPDATE, or DELETE operation. */
export interface DbRunResult {
  lastInsertId: number;
  changes: number;
}

/** Database adapter interface — async to support both SQLite and MySQL. */
export interface DbAdapter {
  /** Execute a SELECT query that returns multiple rows. */
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;

  /** Execute a SELECT query that returns a single row (or undefined). */
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | undefined>;

  /** Execute an INSERT, UPDATE, or DELETE statement. */
  run(sql: string, params?: unknown[]): Promise<DbRunResult>;

  /** Execute raw SQL (DDL, multi-statement). */
  exec(sql: string): Promise<void>;

  /** Execute multiple statements inside a transaction. */
  transaction(fn: () => Promise<void>): Promise<void>;

  /** Close the connection / pool. */
  close(): Promise<void>;
}
