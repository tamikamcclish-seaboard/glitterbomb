/**
 * Integration tests for GET /api/history, GET /api/export/csv, GET /api/export/raw
 *
 * Pattern mirrors draw.integration.test.ts:
 * - vi.hoisted() sets env vars before any module-level code runs.
 * - SQLITE_PATH → unique temp file (avoids collision with other test DBs).
 * - NODE_ENV=development → enables X-Dev-User bypass in requireAuth.
 * - Admin session established via supertest agent + POST /api/admin/login.
 */

import { vi, beforeEach, afterEach, describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';

// vi.hoisted runs before ANY static import in this file.
vi.hoisted(() => {
  process.env.SQLITE_PATH = './test-history-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_SUPER_USERS = 'test user'; // matches DEV_USER displayName
  process.env.PORT = '0';
});

import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-history-integration.db');

function cleanFile(): void {
  if (fs.existsSync(TEST_DB_FILE)) fs.unlinkSync(TEST_DB_FILE);
}

beforeEach(() => {
  closeDb();
  cleanFile();
  setupDb();
});

afterEach(() => {
  closeDb();
  cleanFile();
});

// ─── helpers ────────────────────────────────────────────────────────────────

const DEV_USER = JSON.stringify({ name: 'Test User', userId: 'test-u-1' });
const NON_ADMIN_USER = JSON.stringify({ name: 'Regular User', userId: 'regular-u-1' });

/** Returns a supertest agent with an active admin session. */
async function makeAdminAgent(): Promise<ReturnType<typeof request.agent>> {
  const agent = request.agent(app);
  const loginRes = await agent
    .post('/api/admin/login')
    .set('X-Dev-User', DEV_USER)
    .send({ password: 'admin' });
  expect(loginRes.status).toBe(200);
  return agent;
}

/** Seeds a history row directly into the DB. */
function seedHistory(
  week: number,
  drawnNames: string[],
  results: Record<string, { winner: string | null }>,
): void {
  getDb()
    .prepare('INSERT INTO history (week, drawn_names, results) VALUES (?, ?, ?)')
    .run(week, JSON.stringify(drawnNames), JSON.stringify(results));
}

// ---------------------------------------------------------------------------
// GET /api/history
// ---------------------------------------------------------------------------

describe('GET /api/history', () => {
  // ── 1. No auth → 401 ────────────────────────────────────────────────────
  it('no auth header → 401 unauthorized', async () => {
    const res = await request(app).get('/api/history');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'unauthorized' });
  });

  // ── 2. Empty history → empty array ──────────────────────────────────────
  it('authenticated, no history seeded → returns empty array', async () => {
    const res = await request(app)
      .get('/api/history')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  // ── 3. History row seeded → returns rows with correct fields ─────────────
  it('returns history rows with id, week, drawn_names, results fields', async () => {
    const drawnNames = ['Alice', 'Bob'];
    const results = { 'Best Dressed': { winner: 'Alice' } };
    seedHistory(5, drawnNames, results);

    const res = await request(app)
      .get('/api/history')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);

    const row = res.body[0];
    expect(row).toHaveProperty('id');
    expect(row.week).toBe(5);
    expect(row.drawn_names).toBe(JSON.stringify(drawnNames));
    expect(row.results).toBe(JSON.stringify(results));
  });
});

// ---------------------------------------------------------------------------
// GET /api/export/csv
// ---------------------------------------------------------------------------

describe('GET /api/export/csv', () => {
  // ── 4. Auth but no admin → 403 ──────────────────────────────────────────
  it('authenticated but not admin → 403 forbidden', async () => {
    const res = await request(app)
      .get('/api/export/csv')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  // ── 5. Response headers ──────────────────────────────────────────────────
  it('returns Content-Type text/csv and correct Content-Disposition header', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/export/csv')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="hat-voting-history.csv"',
    );
  });

  // ── 6. CSV data rows with one winner and one null ────────────────────────
  it('returns CSV header and correct data rows for seeded history', async () => {
    seedHistory(3, ['Alice', 'Bob'], {
      'Best Dressed': { winner: 'Alice' },
      'Most Likely To': { winner: null },
    });

    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/export/csv')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    const lines = res.text.split('\r\n').filter(Boolean);

    expect(lines[0]).toBe('Week,Category,Winner');
    // Two result categories — order follows Object.entries insertion order
    expect(lines).toContain('3,Best Dressed,Alice');
    expect(lines).toContain('3,Most Likely To,');
  });

  // ── 7. Empty history → only header row ──────────────────────────────────
  it('empty history → returns only the CSV header row', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/export/csv')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    // Strip the trailing CRLF and split — should be exactly ['Week,Category,Winner']
    const lines = res.text.split('\r\n').filter(Boolean);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toBe('Week,Category,Winner');
  });
});

// ---------------------------------------------------------------------------
// GET /api/export/raw
// ---------------------------------------------------------------------------

describe('GET /api/export/raw', () => {
  // ── 8. Auth but no admin → 403 ──────────────────────────────────────────
  it('authenticated but not admin → 403 forbidden', async () => {
    const res = await request(app)
      .get('/api/export/raw')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  // ── 9. Content-Disposition header ───────────────────────────────────────
  it('returns Content-Disposition attachment header with filename hat-voting-history.json', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/export/raw')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename="hat-voting-history.json"',
    );
  });

  // ── 10. Returns history array as JSON ────────────────────────────────────
  it('returns seeded history rows as JSON array', async () => {
    const drawnNames = ['Carol', 'Dave'];
    const results = { 'Funniest Moment': { winner: 'Carol' } };
    seedHistory(7, drawnNames, results);

    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/export/raw')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);

    const row = res.body[0];
    expect(row.week).toBe(7);
    expect(row.drawn_names).toBe(JSON.stringify(drawnNames));
    expect(row.results).toBe(JSON.stringify(results));
  });
});
