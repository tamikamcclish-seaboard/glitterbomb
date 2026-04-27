/**
 * @module config
 * Typed configuration loaded from environment variables.
 */
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

/**
 * Parse MYSQLCONNSTR_localdb (injected by MySQL in-app on Azure).
 * Format: "Database=localdb;Data Source=127.0.0.1:{port};User Id=azure;Password={pw}"
 *
 * HttpPlatformHandler does NOT inherit this env var (only IISNode does),
 * so we also read the file D:\home\data\mysql\MYSQLCONNSTR_localdb.txt.
 */
function parseMySqlConnStr(): { host: string; port: number; user: string; password: string; database: string } {
  let connStr = process.env.MYSQLCONNSTR_localdb || '';

  // Fallback: read from file (MySQL in-app writes this to the data dir)
  if (!connStr) {
    const filePath = 'D:\\home\\data\\mysql\\MYSQLCONNSTR_localdb.txt';
    try {
      if (fs.existsSync(filePath)) {
        connStr = fs.readFileSync(filePath, 'utf-8').trim();
      }
    } catch { /* ignore — not on Azure or file not present */ }
  }

  const parts: Record<string, string> = {};
  for (const segment of connStr.split(';')) {
    const [key, ...rest] = segment.split('=');
    if (key) parts[key.trim()] = rest.join('=').trim();
  }
  const dataSource = parts['Data Source'] || '127.0.0.1:3306';
  const [host, portStr] = dataSource.split(':');
  return {
    host: host || '127.0.0.1',
    port: parseInt(portStr || '3306', 10),
    user: parts['User Id'] || process.env.MYSQL_USER || 'azure',
    password: parts['Password'] || process.env.MYSQL_PASSWORD || '',
    database: parts['Database'] || process.env.MYSQL_DATABASE || 'polaris_onboarding',
  };
}

const mysql = parseMySqlConnStr();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database engine: 'sqlite' (local default) or 'mysql' (Azure App Service)
  dbEngine: (process.env.DB_ENGINE || 'sqlite') as 'sqlite' | 'mysql',
  dbPath: process.env.DB_PATH || './data/polaris-onboarding.db',

  // MySQL settings — auto-parsed from MYSQLCONNSTR_localdb, with env var fallbacks
  mysqlHost: process.env.MYSQL_HOST || mysql.host,
  mysqlPort: parseInt(process.env.MYSQL_PORT || String(mysql.port), 10),
  mysqlUser: process.env.MYSQL_USER || mysql.user,
  mysqlPassword: process.env.MYSQL_PASSWORD || mysql.password,
  mysqlDatabase: process.env.MYSQL_DATABASE || mysql.database,

  logLevel: process.env.LOG_LEVEL || 'info',

  // SMTP (via Hybrid Connection to on-prem relay)
  smtpHost: process.env.SMTP_HOST || 'relay.sbdentapps.com',
  smtpPort: parseInt(process.env.SMTP_PORT || '25', 10),
  emailFrom: process.env.EMAIL_FROM || 'polaris-onboarding@seaboardfoods.com',
  helpdeskEmail: process.env.HELPDESK_EMAIL || 'ServiceDesk@seaboardfoods.com',
  fallbackEmail: process.env.FALLBACK_EMAIL || 'donovan.west@seaboardfoods.com',

  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:4280',

  // Export API key for Fabric / external service-to-service calls
  exportApiKey: process.env.EXPORT_API_KEY || '',

  isProduction: process.env.NODE_ENV === 'production',
} as const;
