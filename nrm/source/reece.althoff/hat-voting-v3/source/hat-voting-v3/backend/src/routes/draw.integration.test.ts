/**
 * Integration tests for POST /api/draw/one and POST /api/draw/all
 *
 * Strategy mirrors admin.integration.test.ts:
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
  process.env.SQLITE_PATH = './test-draw-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_SUPER_USERS = 'test user'; // matches DEV_USER displayName
  process.env.PORT = '0';
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-draw-integration.db');

function cleanFile(): void {
  if (fs.existsSync(TEST_DB_FILE)) fs.unlinkSync(TEST_DB_FILE);
}

beforeEach(() => {
  closeDb();   // release any open DB connection
  cleanFile(); // remove leftover temp DB
  setupDb();   // open fresh DB with seeded defaults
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

/** Inserts a participant directly into the DB for test seeding. */
function seedParticipant(name: string, entraId: string, inHat = 1): void {
  getDb()
    .prepare('INSERT INTO participants (entra_id, name, in_hat) VALUES (?, ?, ?)')
    .run(entraId, name, inHat);
}

/** Seeds a history entry that marks `winnerName` as a past winner. */
function seedHistoryWinner(winnerName: string, week = 1): void {
  const results = JSON.stringify({ 'Category 1': { winner: winnerName } });
  getDb()
    .prepare('INSERT INTO history (week, drawn_names, results) VALUES (?, ?, ?)')
    .run(week, JSON.stringify([winnerName]), results);
}

/** Sets a single settings key to a new value. */
function setSetting(key: string, value: string): void {
  getDb().prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key);
}

// ---------------------------------------------------------------------------
// POST /api/draw/one
// ---------------------------------------------------------------------------

describe('POST /api/draw/one', () => {
  // ── 1. No auth → 401 ────────────────────────────────────────────────────
  it('no auth header → 401 unauthorized', async () => {
    const res = await request(app).post('/api/draw/one');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'unauthorized' });
  });

  // ── 2. Any authenticated user can draw — empty pool → 400 ───────────────
  it('authenticated non-admin → 400 empty_pool', async () => {
    const res = await request(app)
      .post('/api/draw/one')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'empty_pool' });
  });

  // ── 3. Empty pool → 400 ─────────────────────────────────────────────────
  it('empty pool (no participants with in_hat=1) → 400 empty_pool', async () => {
    // No participants seeded — pool is empty
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/draw/one')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'empty_pool' });
  });

  // ── 4. Draws 1 participant from pool of 3 ───────────────────────────────
  it('draws one participant, updates in_hat to 0, inserts drawn row', async () => {
    const names = ['Alice', 'Bob', 'Carol'];
    names.forEach((n, i) => seedParticipant(n, `entra-${i}`));

    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/draw/one')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(names).toContain(res.body.drawn);

    const db = getDb();

    // Drawn table has exactly 1 row matching the response name
    const drawnRows = db
      .prepare('SELECT * FROM drawn')
      .all() as Array<{ participant_name: string }>;
    expect(drawnRows).toHaveLength(1);
    expect(drawnRows[0]!.participant_name).toBe(res.body.drawn);

    // The drawn participant now has in_hat = 0
    const participant = db
      .prepare('SELECT in_hat FROM participants WHERE name = ?')
      .get(res.body.drawn) as { in_hat: number };
    expect(participant.in_hat).toBe(0);
  });

  // ── 5. Respects exclude_previous_winners ────────────────────────────────
  it('exclude_previous_winners=1 — previous winner excluded, pool becomes empty → 400', async () => {
    // Seed only Alice who is a previous winner — after exclusion the pool is empty
    seedParticipant('Alice', 'entra-alice');
    seedHistoryWinner('Alice');
    setSetting('exclude_previous_winners', '1');

    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/draw/one')
      .set('X-Dev-User', DEV_USER);

    // Alice is excluded → pool empty → 400
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'empty_pool' });
  });
});

// ---------------------------------------------------------------------------
// POST /api/draw/all
// ---------------------------------------------------------------------------

describe('POST /api/draw/all', () => {
  // ── 6. Empty pool → 400 ─────────────────────────────────────────────────
  it('empty pool → 400 empty_pool', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/draw/all')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'empty_pool' });
  });

  // ── 7. Draws all 3 eligible participants ────────────────────────────────
  it('draws all 3 participants, all have in_hat=0, drawn table has 3 rows', async () => {
    const names = ['Alice', 'Bob', 'Carol'];
    names.forEach((n, i) => seedParticipant(n, `entra-${i}`));

    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/draw/all')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.drawn)).toBe(true);
    expect(res.body.drawn).toHaveLength(3);
    expect([...res.body.drawn].sort()).toEqual([...names].sort());

    const db = getDb();

    // All participants now have in_hat = 0
    const stillInHat = db
      .prepare('SELECT COUNT(*) as cnt FROM participants WHERE in_hat = 1')
      .get() as { cnt: number };
    expect(stillInHat.cnt).toBe(0);

    // Drawn table has exactly 3 rows
    const drawnRows = db.prepare('SELECT * FROM drawn ORDER BY draw_order ASC').all();
    expect(drawnRows).toHaveLength(3);
  });

  // ── 8. Second draw/all → 400 (all already drawn) ────────────────────────
  it('second draw/all after all participants drawn → 400 empty_pool', async () => {
    const names = ['Alice', 'Bob', 'Carol'];
    names.forEach((n, i) => seedParticipant(n, `entra-${i}`));

    const agent = await makeAdminAgent();

    const firstRes = await agent
      .post('/api/draw/all')
      .set('X-Dev-User', DEV_USER);
    expect(firstRes.status).toBe(200);

    const secondRes = await agent
      .post('/api/draw/all')
      .set('X-Dev-User', DEV_USER);
    expect(secondRes.status).toBe(400);
    expect(secondRes.body).toMatchObject({ error: 'empty_pool' });
  });
});
