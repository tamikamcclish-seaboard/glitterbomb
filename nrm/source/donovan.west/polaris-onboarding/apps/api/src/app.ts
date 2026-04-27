/**
 * @module app
 * Express application entry point for Polaris Onboarding API.
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import swaggerUi from 'swagger-ui-express';

import { config } from './utils/config.js';
import { logger } from './utils/logger.js';
import { swaggerSpec } from './utils/swagger.js';
import { requestLoggerMiddleware } from './middleware/request-logger.middleware.js';
import { errorMiddleware } from './middleware/error.middleware.js';

import { createDbAdapter } from './db/db-factory.js';
import { createAuthMiddleware } from './modules/auth/auth.middleware.js';

import { SecurityGroupsRepository } from './modules/security-groups/security-groups.repository.js';
import { SecurityGroupsService } from './modules/security-groups/security-groups.service.js';
import { createSecurityGroupsRouter } from './modules/security-groups/security-groups.routes.js';

import { OnboardingRepository } from './modules/onboarding/onboarding.repository.js';
import { OnboardingService } from './modules/onboarding/onboarding.service.js';
import { createOnboardingRouter, createApproveRouter } from './modules/onboarding/onboarding.routes.js';

import { AllowedUsersRepository } from './modules/allowed-users/allowed-users.repository.js';
import { AllowedUsersService } from './modules/allowed-users/allowed-users.service.js';
import { createAllowedUsersRouter } from './modules/allowed-users/allowed-users.routes.js';

import { LocationsRepository } from './modules/locations/locations.repository.js';
import { LocationsService } from './modules/locations/locations.service.js';
import { createLocationsRouter } from './modules/locations/locations.routes.js';

import { createSettingsRouter } from './modules/settings/settings.routes.js';

import { DomainsRepository } from './modules/domains/domains.repository.js';
import { DomainsService } from './modules/domains/domains.service.js';
import { createDomainsRouter } from './modules/domains/domains.routes.js';

import { createExportRouter } from './modules/export/export.routes.js';

// Read version
let version = '0.0.0';
try {
  const versionPaths = [
    path.resolve(__dirname, '../../VERSION'),
    path.resolve(process.cwd(), 'VERSION'),
    path.resolve(process.cwd(), '../../VERSION'),
  ];
  for (const vp of versionPaths) {
    if (fs.existsSync(vp)) {
      version = fs.readFileSync(vp, 'utf-8').trim();
      break;
    }
  }
} catch {
  logger.warn('Could not read VERSION file', { module: 'app' });
}

// Initialize database adapter (SQLite locally, MySQL in Azure)
const db = createDbAdapter();
logger.info(`Database engine: ${config.dbEngine}`, { module: 'app' });

// Initialize repositories and services
const securityGroupsRepo = new SecurityGroupsRepository(db);
const securityGroupsService = new SecurityGroupsService(securityGroupsRepo);

const onboardingRepo = new OnboardingRepository(db);
const onboardingService = new OnboardingService(
  onboardingRepo,
  securityGroupsService
);

const allowedUsersRepo = new AllowedUsersRepository(db);
const allowedUsersService = new AllowedUsersService(allowedUsersRepo);

const locationsRepo = new LocationsRepository(db);
const locationsService = new LocationsService(locationsRepo);

const domainsRepo = new DomainsRepository(db);
const domainsService = new DomainsService(domainsRepo);

// Create Express app
const app = express();

// Auth middleware — decodes SWA x-ms-client-principal header and checks allowed_users
const requireAuth = createAuthMiddleware(db);

// Middleware
app.use(helmet());
app.use(cors({
  origin: config.frontendUrl,
  credentials: true,
}));
app.use(express.json());
app.use(requestLoggerMiddleware);

// Swagger docs (unauthenticated)
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (_req, res) => {
  res.json(swaggerSpec);
});

/**
 * @openapi
 * /api/v1/health:
 *   get:
 *     summary: Health check
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Health status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HealthResponse'
 */
const startTime = Date.now();
app.get('/api/v1/health', async (_req, res) => {
  const isDbHealthy = await securityGroupsRepo.isHealthy();
  res.json({
    status: isDbHealthy ? 'healthy' : 'degraded',
    version,
    uptimeSeconds: Math.floor((Date.now() - startTime) / 1000),
    timestamp: new Date().toISOString(),
    checks: {
      database: isDbHealthy,
    },
  });
});

// TEMPORARY: Debug endpoint — remove after initial deploy
app.get('/api/v1/debug-env', (_req, res) => {
  const keys = Object.keys(process.env).filter(k => k.includes('MYSQL') || k.includes('DB_') || k.includes('PORT') || k.includes('NODE') || k.includes('HTTP_PLATFORM'));
  const safe: Record<string, string> = {};
  for (const k of keys) {
    safe[k] = k.includes('PASSWORD') || k.includes('CONNSTR') ? '***' + (process.env[k] || '').length + 'chars' : (process.env[k] || '');
  }
  res.json({ env: safe, mysqlConfig: { host: config.mysqlHost, port: config.mysqlPort, user: config.mysqlUser, database: config.mysqlDatabase } });
});

// TEMPORARY: Debug auth headers — remove after initial deploy
app.get('/api/v1/debug-auth', (req, res) => {
  const principal = req.headers['x-ms-client-principal'] as string | undefined;
  let decoded: unknown = null;
  if (principal) {
    try { decoded = JSON.parse(Buffer.from(principal, 'base64').toString('utf-8')); } catch { decoded = 'DECODE_FAILED'; }
  }
  const authHeaders: Record<string, string | string[] | undefined> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (k.startsWith('x-ms-') || k === 'authorization' || k === 'cookie') {
      authHeaders[k] = k === 'cookie' ? '***' + String(v).length + 'chars' : v as string;
    }
  }
  res.json({ hasClientPrincipal: !!principal, decoded, authHeaders });
});

// API routes (all require authentication — SWA handles login/logout via /.auth/*)
app.use('/api/v1/security-groups', requireAuth, createSecurityGroupsRouter(securityGroupsService));
// Public approval routes — no auth required (approvers access via emailed link)
app.use('/api/v1/onboarding-requests', createApproveRouter(onboardingService));
app.use('/api/v1/onboarding-requests', requireAuth, createOnboardingRouter(onboardingService));
app.use('/api/v1/allowed-users', requireAuth, createAllowedUsersRouter(allowedUsersService));
app.use('/api/v1/locations', requireAuth, createLocationsRouter(locationsService));
app.use('/api/v1/domains', requireAuth, createDomainsRouter(domainsService));
app.use('/api/v1/settings', requireAuth, createSettingsRouter(db));

// Export endpoints for Fabric integration (API key auth, no SWA principal needed)
app.use('/api/v1/export', createExportRouter(db));

// TEMPORARY: Database setup endpoint — remove after initial deploy
app.post('/api/v1/setup', async (_req, res) => {
  try {
    const autoInc = config.dbEngine === 'mysql' ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    const textShort = config.dbEngine === 'mysql' ? 'VARCHAR(200)' : 'TEXT';
    const textLong = config.dbEngine === 'mysql' ? 'TEXT' : 'TEXT';
    const insertIgnore = config.dbEngine === 'mysql' ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
    const log: string[] = [];
    await db.exec(`CREATE TABLE IF NOT EXISTS domains (id ${autoInc}, name ${textShort} NOT NULL UNIQUE, created_at ${textShort} NOT NULL)`);
    await db.exec(`CREATE TABLE IF NOT EXISTS security_groups (id ${autoInc}, domain_id INT, name ${textShort} NOT NULL UNIQUE, created_at ${textShort} NOT NULL)`);
    await db.exec(`CREATE TABLE IF NOT EXISTS security_group_approvers (id ${autoInc}, security_group_id INT NOT NULL, email ${textShort} NOT NULL, created_at ${textShort} NOT NULL, FOREIGN KEY (security_group_id) REFERENCES security_groups(id) ON DELETE CASCADE, UNIQUE(security_group_id, email))`);
    await db.exec(`CREATE TABLE IF NOT EXISTS locations (id ${autoInc}, name ${textShort} NOT NULL UNIQUE, created_at ${textShort} NOT NULL)`);
    await db.exec(`CREATE TABLE IF NOT EXISTS onboarding_requests (id ${autoInc}, first_name ${textShort} NOT NULL, last_name ${textShort} NOT NULL, email ${textShort} NOT NULL, phone ${textShort} NOT NULL, locations ${textLong}, contract_company_name ${textShort}, security_group_id INT NOT NULL, security_group_name ${textShort} NOT NULL, submitted_at ${textShort} NOT NULL, submitted_by ${textShort} NOT NULL, status ${textShort} NOT NULL DEFAULT 'pending', approval_token ${textShort}, approved_at ${textShort}, approved_by ${textShort}, FOREIGN KEY (security_group_id) REFERENCES security_groups(id))`);
    await db.exec(`CREATE TABLE IF NOT EXISTS allowed_users (id ${autoInc}, email ${textShort} NOT NULL UNIQUE, name ${textShort} NOT NULL DEFAULT '', is_admin INT NOT NULL DEFAULT 1, created_at ${textShort} NOT NULL)`);
    await db.exec(`CREATE TABLE IF NOT EXISTS app_settings (\`key\` ${textShort} PRIMARY KEY, \`value\` ${textShort} NOT NULL)`);
    log.push('Tables created');

    try { await db.exec(`ALTER TABLE onboarding_requests ADD COLUMN updated_at ${textShort} NULL`); log.push('Added updated_at to onboarding_requests'); } catch { log.push('updated_at already exists'); }
    try { await db.exec(`ALTER TABLE onboarding_requests ADD COLUMN email_sent_at ${textShort} NULL`); log.push('Added email_sent_at to onboarding_requests'); } catch { log.push('email_sent_at already exists'); }
    try { await db.exec(`ALTER TABLE security_groups ADD COLUMN updated_at ${textShort} NULL`); log.push('Added updated_at to security_groups'); } catch { log.push('updated_at already exists on security_groups'); }
    try { await db.exec(`ALTER TABLE security_group_approvers ADD COLUMN updated_at ${textShort} NULL`); log.push('Added updated_at to security_group_approvers'); } catch { log.push('updated_at already exists on security_group_approvers'); }
    try { await db.exec(`ALTER TABLE locations ADD COLUMN updated_at ${textShort} NULL`); log.push('Added updated_at to locations'); } catch { log.push('updated_at already exists on locations'); }
    try { await db.exec(`ALTER TABLE allowed_users ADD COLUMN updated_at ${textShort} NULL`); log.push('Added updated_at to allowed_users'); } catch { log.push('updated_at already exists on allowed_users'); }
    try { await db.exec(`ALTER TABLE allowed_users ADD COLUMN is_admin INT NOT NULL DEFAULT 0`); log.push('Added is_admin to allowed_users'); } catch { log.push('is_admin already exists on allowed_users'); }

    const now = new Date().toISOString();
    const sgCount = await db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM security_groups');
    if (sgCount && sgCount.count === 0) {
      const groups = ['Owners/Builders','Sr Directors','Vets','Production Managers','Sow Farms','Growing Pig (Seaboard)','Growing Pig (Contract)','Feed mill (Seaboard)','Feed mill (contract)','Transportation/Scheduling Managers','Maintenance (Seaboard)','Maintenance (Contract)','RNG','External (not listed above)','Internal Drivers (all)','Contract Drivers (all)','Warehouse','Safety','Other Support Services'];
      for (const name of groups) { await db.run('INSERT INTO security_groups (name, created_at) VALUES (?, ?)', [name, now]); }
      log.push(`Seeded ${groups.length} security groups`);
    } else { log.push(`Skipped security groups (${sgCount?.count} exist)`); }
    const auCount = await db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM allowed_users');
    if (auCount && auCount.count === 0) {
      await db.run('INSERT INTO allowed_users (email, name, is_admin, created_at) VALUES (?, ?, ?, ?)', ['donovan.west@seaboardfoods.com', 'Donovan West', 1, now]);
      await db.run('INSERT INTO allowed_users (email, name, is_admin, created_at) VALUES (?, ?, ?, ?)', ['stace.scoles@seaboardfoods.com', 'Stace Scoles', 1, now]);
      log.push('Seeded 2 allowed users');
    } else { log.push(`Skipped allowed users (${auCount?.count} exist)`); }
    const apCount = await db.queryOne<{ count: number }>('SELECT COUNT(*) as count FROM security_group_approvers');
    if (apCount && apCount.count === 0) {
      const allGroups = await db.query<{ id: number }>('SELECT id FROM security_groups');
      for (const g of allGroups) { await db.run(`${insertIgnore} INTO security_group_approvers (security_group_id, email, created_at) VALUES (?, ?, ?)`, [g.id, 'stace.scoles@seaboardfoods.com', now]); }
      log.push(`Seeded approvers for ${allGroups.length} groups`);
    } else { log.push(`Skipped approvers (${apCount?.count} exist)`); }
    res.json({ success: true, log });
  } catch (err) {
    res.status(500).json({ success: false, error: String(err) });
  }
});

// TEMPORARY: Seed locations from POST body
app.post('/api/v1/seed-locations', async (req, res) => {
  try {
    const locations: string[] = req.body.locations || [];
    const now = new Date().toISOString();
    const insertIgnore = config.dbEngine === 'mysql' ? 'INSERT IGNORE' : 'INSERT OR IGNORE';
    let inserted = 0;
    for (const name of locations) {
      const result = await db.run(`${insertIgnore} INTO locations (name, created_at) VALUES (?, ?)`, [name, now]);
      if (result.changes > 0) inserted++;
    }
    res.json({ success: true, total: locations.length, inserted });
  } catch (err) {
    res.status(500).json({ success: false, error: String(err) });
  }
});

// Error middleware (must be last)
app.use(errorMiddleware);

// Start server
app.listen(config.port, () => {
  logger.info(`Polaris Onboarding API v${version} running on port ${config.port}`, {
    module: 'app',
    environment: config.nodeEnv,
  });
  logger.info(`Swagger docs: http://localhost:${config.port}/api/docs`, {
    module: 'app',
  });
});

export default app;
