/**
 * @module db-factory
 * Creates the correct DbAdapter based on DB_ENGINE config.
 * SQLite for local dev (default), MySQL for Azure.
 */
import type { DbAdapter } from './db-adapter.js';
import { config } from '../utils/config.js';

export function createDbAdapter(): DbAdapter {
  if (config.dbEngine === 'mysql') {
    // Dynamic require avoids loading mysql2 when using sqlite locally
    const { MysqlAdapter } = require('./mysql-adapter.js');
    return new MysqlAdapter({
      host: config.mysqlHost,
      port: config.mysqlPort,
      user: config.mysqlUser,
      password: config.mysqlPassword,
      database: config.mysqlDatabase,
    });
  }

  const { SqliteAdapter } = require('./sqlite-adapter.js');
  return new SqliteAdapter(config.dbPath);
}
