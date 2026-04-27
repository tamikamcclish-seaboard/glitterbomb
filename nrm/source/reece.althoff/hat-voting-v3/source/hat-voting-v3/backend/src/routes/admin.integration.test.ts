/**
 * Integration tests for POST /api/admin/login and POST /api/admin/logout
 *
 * Strategy mirrors api.integration.test.ts:
 * - vi.hoisted() sets env vars before any module-level code runs.
 * - SQLITE_PATH → temp file (different name to avoid collisions with api test).
 * - NODE_ENV=development → enables X-Dev-User bypass in requireAuth.
 * - PORT=0 → httpServer.listen(0) picks an OS-assigned ephemeral port.
 * - ADMIN_SUPER_USERS contains 'admin user' to match DEV_USER displayName.
 *
 * Admin login is identity-based: isSuperUser(displayName) is checked against
 * ADMIN_SUPER_USERS env var and the super_users DB table — no password needed.
 */

import { vi, beforeEach, afterEach, describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';

// vi.hoisted runs before ANY static import in this file.
vi.hoisted(() => {
  process.env.SQLITE_PATH = './test-admin-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_SUPER_USERS = 'admin user'; // matches DEV_USER displayName
  process.env.PORT = '0';
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-admin-integration.db');

function cleanFile(): void {
  if (fs.existsSync(TEST_DB_FILE)) fs.unlinkSync(TEST_DB_FILE);
}

beforeEach(() => {
  closeDb();   // release any open DB connection
  cleanFile(); // remove leftover temp DB
  setupDb();   // open fresh DB with seeded defaults
  // Seed admin user into DB so isSuperUser() finds them via DB lookup
  // (env var check is unreliable in vitest vmForks pool)
  getDb().prepare('INSERT OR IGNORE INTO super_users (email) VALUES (?)').run('admin user');
});

afterEach(() => {
  closeDb();
  cleanFile();
});

// ─── helpers ────────────────────────────────────────────────────────────────

function devUserHeader(name: string, userId: string): string {
  return JSON.stringify({ name, userId });
}

const DEV_USER = devUserHeader('Admin User', 'entra-admin-001');

// ---------------------------------------------------------------------------
// POST /api/admin/login
// ---------------------------------------------------------------------------

describe('POST /api/admin/login', () => {
  // ── 1. Correct password → 200 { ok: true } ──────────────────────────────
  it('correct password → 200 { ok: true }', async () => {
    const res = await request(app)
      .post('/api/admin/login')
      .set('X-Dev-User', DEV_USER)
      .send({ password: 'admin' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  // ── 2. Non-super-user identity → 403 forbidden ────────────────────────────
  it('non-super-user identity → 403 forbidden', async () => {
    const res = await request(app)
      .post('/api/admin/login')
      .set('X-Dev-User', JSON.stringify({ name: 'Regular User', userId: 'entra-regular-001' }));

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  // ── 3. Identity-based: body is irrelevant — superuser always allowed → 200 ─
  it('identity-based login — body is irrelevant, superuser always succeeds → 200', async () => {
    const res = await request(app)
      .post('/api/admin/login')
      .set('X-Dev-User', DEV_USER)
      .send({});

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  // ── 4. No auth header → 401 from requireAuth (before password check) ────
  it('no auth header → 401 from requireAuth', async () => {
    const res = await request(app)
      .post('/api/admin/login')
      .send({ password: 'admin' });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'unauthorized' });
  });

  // ── 5. Session persists after login — cookie allows immediate logout ─────
  it('session persists after login — can immediately log out', async () => {
    const agent = request.agent(app);

    const loginRes = await agent
      .post('/api/admin/login')
      .set('X-Dev-User', DEV_USER)
      .send({ password: 'admin' });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body).toEqual({ ok: true });

    // requireAdmin dev bypass: logout route has no requireAuth so req.user is nil;
    // x-dev-admin activates the dev bypass path in requireAdmin.
    const logoutRes = await agent
      .post('/api/admin/logout')
      .set('X-Dev-User', DEV_USER)
      .set('x-dev-admin', 'true');

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body).toEqual({ ok: true });
  });
});

// ---------------------------------------------------------------------------
// POST /api/admin/logout
// ---------------------------------------------------------------------------

describe('POST /api/admin/logout', () => {
  // ── 6. Admin user can logout any time (identity-based, no session required) ─
  it('Admin user can logout any time (identity-based, no session required)', async () => {
    const res = await request(app)
      .post('/api/admin/logout')
      .set('X-Dev-User', DEV_USER)
      .set('x-dev-admin', 'true');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  // ── 7. After login → 200 { ok: true } ───────────────────────────────────
  it('after login → 200 { ok: true }', async () => {
    const agent = request.agent(app);

    await agent
      .post('/api/admin/login')
      .set('X-Dev-User', DEV_USER)
      .send({ password: 'admin' });

    const res = await agent
      .post('/api/admin/logout')
      .set('X-Dev-User', DEV_USER)
      .set('x-dev-admin', 'true');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  // ── 8. Identity-based auth — super user can always logout regardless of session ─
  it('identity-based auth — super user can logout multiple times', async () => {
    const agent = request.agent(app);

    await agent
      .post('/api/admin/login')
      .set('X-Dev-User', DEV_USER)
      .send({ password: 'admin' });

    const firstLogout = await agent
      .post('/api/admin/logout')
      .set('X-Dev-User', DEV_USER)
      .set('x-dev-admin', 'true');

    expect(firstLogout.status).toBe(200);

    // Identity-based requireAdmin: super user identity grants access regardless of session state
    const secondLogout = await agent
      .post('/api/admin/logout')
      .set('X-Dev-User', DEV_USER)
      .set('x-dev-admin', 'true');

    expect(secondLogout.status).toBe(200);
    expect(secondLogout.body).toEqual({ ok: true });
  });
});
