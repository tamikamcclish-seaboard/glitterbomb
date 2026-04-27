import path from 'path';
import fs from 'fs';

const isDev = process.env.NODE_ENV !== 'production';

export interface DbPool {
  execute<T = any>(sql: string, params?: unknown[]): Promise<[T, any]>;
}

/** Adapt MySQL DDL/DML to SQLite-compatible syntax */
function adaptSql(sql: string): string {
  let s = sql;
  s = s.replace(/CURDATE\(\)/g, "date('now')");
  s = s.replace(/INT\s+AUTO_INCREMENT\s+PRIMARY\s+KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT');
  s = s.replace(/ENUM\s*\([^)]+\)/gi, 'TEXT');
  s = s.replace(/VARCHAR\s*\(\d+\)/gi, 'TEXT');
  s = s.replace(/\bTIMESTAMP\b/gi, 'TEXT');
  s = s.replace(/ON\s+UPDATE\s+CURRENT_TIMESTAMP/gi, '');
  s = s.replace(/DEFAULT\s+CURRENT_TIMESTAMP/gi, "DEFAULT (datetime('now'))");
  // Remove inline INDEX declarations from CREATE TABLE
  s = s.replace(/,?\s*INDEX\s+\w+\s*\([^)]+\)/gi, '');
  // Clean trailing commas before closing paren
  s = s.replace(/,(\s*\))/g, '$1');
  return s;
}

function createSqliteAdapter() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Database = require('better-sqlite3');
  const dataDir = path.join(__dirname, '../../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const db = new Database(path.join(dataDir, 'tasks.db'));
  db.pragma('journal_mode = WAL');

  return {
    async execute(sql: string, params?: unknown[]): Promise<[any, any]> {
      const adapted = adaptSql(sql);
      const isRead = /^\s*(SELECT|SHOW|PRAGMA)/i.test(adapted.trim());

      if (isRead) {
        const stmt = db.prepare(adapted);
        const rows = params && params.length ? stmt.all(...params) : stmt.all();
        return [rows, []];
      } else {
        const stmt = db.prepare(adapted);
        const result = params && params.length ? stmt.run(...params) : stmt.run();
        return [
          { insertId: Number(result.lastInsertRowid), affectedRows: result.changes },
          undefined,
        ];
      }
    },
  };
}

function createMysqlPool() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mysql = require('mysql2/promise');
  return mysql.createPool({
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306', 10),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'tasktracker',
    ssl: process.env.MYSQL_SSL === 'true' ? {} : undefined,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
  });
}

const pool: DbPool = isDev ? createSqliteAdapter() : createMysqlPool();

if (isDev) {
  console.log('Using SQLite for local development (./data/tasks.db)');
}

export default pool;
