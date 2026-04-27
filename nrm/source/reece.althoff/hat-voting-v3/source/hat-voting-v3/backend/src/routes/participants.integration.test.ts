/**
 * Integration tests for participant management endpoints
 *
 * Endpoints covered:
 *   GET    /api/participants
 *   POST   /api/participants
 *   DELETE /api/participants/:id
 *   PUT    /api/participants/:id/return-to-hat
 *   PUT    /api/participants/:id/mark-previous-winner
 *   PUT    /api/participants/:id/unmark-previous-winner
 *
 * Strategy mirrors draw.integration.test.ts:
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
  process.env.SQLITE_PATH = './test-participants-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_SUPER_USERS = 'test user'; // matches DEV_USER displayName
  process.env.PORT = '0';
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-participants-integration.db');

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
function seedParticipant(
  name: string,
  entraId: string,
  inHat = 1,
  manualPreviousWinner = 0,
): number {
  const result = getDb()
    .prepare(
      'INSERT INTO participants (entra_id, name, in_hat, manual_previous_winner) VALUES (?, ?, ?, ?)',
    )
    .run(entraId, name, inHat, manualPreviousWinner);
  return result.lastInsertRowid as number;
}

/** Inserts a drawn row directly into the DB. */
function seedDrawn(participantName: string, drawOrder = 1): void {
  getDb()
    .prepare('INSERT INTO drawn (participant_name, draw_order) VALUES (?, ?)')
    .run(participantName, drawOrder);
}

/** Returns the first available category id from the seeded defaults. */
function getFirstCategoryId(): number {
  const row = getDb()
    .prepare('SELECT id FROM categories LIMIT 1')
    .get() as { id: number };
  return row.id;
}

// ---------------------------------------------------------------------------
// GET /api/participants
// ---------------------------------------------------------------------------

describe('GET /api/participants', () => {
  // ── 1. No admin session → 403 ────────────────────────────────────────────
  it('authenticated but not admin → 403 forbidden', async () => {
    const res = await request(app)
      .get('/api/participants')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  // ── 2. Empty table → [] ──────────────────────────────────────────────────
  it('returns empty array when no participants exist', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/participants')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  // ── 3. Returns all participants ordered by name ──────────────────────────
  it('returns all participants ordered by name ascending', async () => {
    seedParticipant('Zara', 'entra-z');
    seedParticipant('Alice', 'entra-a');
    seedParticipant('Mike', 'entra-m');

    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/participants')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(3);
    expect(res.body.map((p: { name: string }) => p.name)).toEqual([
      'Alice',
      'Mike',
      'Zara',
    ]);
  });
});

// ---------------------------------------------------------------------------
// POST /api/participants
// ---------------------------------------------------------------------------

describe('POST /api/participants', () => {
  // ── 4. Empty name → 400 ──────────────────────────────────────────────────
  it('empty name → 400 bad_request', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/participants')
      .set('X-Dev-User', DEV_USER)
      .send({ name: '   ' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'bad_request' });
  });

  // ── 5. Name over 100 chars → 400 ─────────────────────────────────────────
  it('name over 100 characters → 400 bad_request', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/participants')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'A'.repeat(101) });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'bad_request' });
  });

  // ── 6. Valid name → 201 with in_hat=1 ────────────────────────────────────
  it('valid name → 201 with participant having in_hat=1', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/participants')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'Alice' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: 'Alice',
      in_hat: 1,
      manual_previous_winner: 0,
    });
    expect(typeof res.body.id).toBe('number');

    // Verify persistence via list endpoint
    const listRes = await agent
      .get('/api/participants')
      .set('X-Dev-User', DEV_USER);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].name).toBe('Alice');
  });

  // ── 7. Duplicate name (case-insensitive) → 409 name_taken ────────────────
  it('duplicate name (case-insensitive) → 409 name_taken', async () => {
    const agent = await makeAdminAgent();

    // Add Alice
    const first = await agent
      .post('/api/participants')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'Alice' });
    expect(first.status).toBe(201);

    // Try to add alice (lowercase) — should conflict
    const second = await agent
      .post('/api/participants')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'alice' });

    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({ error: 'name_taken' });
  });
});

// ---------------------------------------------------------------------------
// DELETE /api/participants/:id
// ---------------------------------------------------------------------------

describe('DELETE /api/participants/:id', () => {
  // ── 8. Non-existent id → 404 ─────────────────────────────────────────────
  it('non-existent id → 404 not_found', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .delete('/api/participants/99999')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'not_found' });
  });

  // ── 9. Delete cascades to drawn and votes ─────────────────────────────────
  it('deletes participant and removes associated drawn rows and votes', async () => {
    const id = seedParticipant('Bob', 'entra-bob');
    const categoryId = getFirstCategoryId();

    // Seed a drawn entry for Bob
    seedDrawn('Bob');

    // Seed a vote where Bob is the voter
    getDb()
      .prepare(
        'INSERT INTO votes (category_id, voter_name, voted_for_name) VALUES (?, ?, ?)',
      )
      .run(categoryId, 'Bob', 'Alice');

    const db = getDb();

    // Pre-condition: drawn and vote rows exist
    expect(
      (db.prepare('SELECT COUNT(*) as c FROM drawn WHERE participant_name = ?').get('Bob') as { c: number }).c,
    ).toBe(1);
    expect(
      (db.prepare('SELECT COUNT(*) as c FROM votes WHERE voter_name = ?').get('Bob') as { c: number }).c,
    ).toBe(1);

    const agent = await makeAdminAgent();
    const res = await agent
      .delete(`/api/participants/${id}`)
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    // Post-condition: participant, drawn row, and vote are all gone
    expect(
      db.prepare('SELECT COUNT(*) as c FROM participants WHERE id = ?').get(id) as { c: number },
    ).toMatchObject({ c: 0 });
    expect(
      (db.prepare('SELECT COUNT(*) as c FROM drawn WHERE participant_name = ?').get('Bob') as { c: number }).c,
    ).toBe(0);
    expect(
      (db.prepare('SELECT COUNT(*) as c FROM votes WHERE voter_name = ?').get('Bob') as { c: number }).c,
    ).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// PUT /api/participants/:id/return-to-hat
// ---------------------------------------------------------------------------

describe('PUT /api/participants/:id/return-to-hat', () => {
  // ── 10. Non-existent id → 404 ────────────────────────────────────────────
  it('non-existent id → 404 not_found', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .put('/api/participants/99999/return-to-hat')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'not_found' });
  });

  // ── 11. Sets in_hat=1 and removes drawn entry ─────────────────────────────
  it('sets in_hat=1 and removes the drawn entry for the participant', async () => {
    // Seed participant with in_hat=0 and a drawn row
    const id = seedParticipant('Carol', 'entra-carol', 0);
    seedDrawn('Carol');

    const db = getDb();
    // Pre-condition
    expect(
      (db.prepare('SELECT in_hat FROM participants WHERE id = ?').get(id) as { in_hat: number }).in_hat,
    ).toBe(0);
    expect(
      (db.prepare('SELECT COUNT(*) as c FROM drawn WHERE participant_name = ?').get('Carol') as { c: number }).c,
    ).toBe(1);

    const agent = await makeAdminAgent();
    const res = await agent
      .put(`/api/participants/${id}/return-to-hat`)
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, name: 'Carol', in_hat: 1 });

    // Post-condition: in_hat=1, drawn row removed
    expect(
      (db.prepare('SELECT in_hat FROM participants WHERE id = ?').get(id) as { in_hat: number }).in_hat,
    ).toBe(1);
    expect(
      (db.prepare('SELECT COUNT(*) as c FROM drawn WHERE participant_name = ?').get('Carol') as { c: number }).c,
    ).toBe(0);

    // Verify via list endpoint
    const listRes = await agent
      .get('/api/participants')
      .set('X-Dev-User', DEV_USER);
    const carol = listRes.body.find((p: { name: string }) => p.name === 'Carol');
    expect(carol.in_hat).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// PUT /api/participants/:id/mark-previous-winner
// ---------------------------------------------------------------------------

describe('PUT /api/participants/:id/mark-previous-winner', () => {
  // ── 12. Sets manual_previous_winner=1 ─────────────────────────────────────
  it('200 — sets manual_previous_winner to 1', async () => {
    const id = seedParticipant('Dave', 'entra-dave');

    const agent = await makeAdminAgent();
    const res = await agent
      .put(`/api/participants/${id}/mark-previous-winner`)
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, name: 'Dave', manual_previous_winner: 1 });

    // Verify persistence via list endpoint
    const listRes = await agent
      .get('/api/participants')
      .set('X-Dev-User', DEV_USER);
    const dave = listRes.body.find((p: { name: string }) => p.name === 'Dave');
    expect(dave.manual_previous_winner).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// PUT /api/participants/:id/unmark-previous-winner
// ---------------------------------------------------------------------------

describe('PUT /api/participants/:id/unmark-previous-winner', () => {
  // ── 13. Sets manual_previous_winner=0 ─────────────────────────────────────
  it('200 — sets manual_previous_winner to 0 (previously marked)', async () => {
    // Seed with manual_previous_winner=1
    const id = seedParticipant('Eve', 'entra-eve', 1, 1);

    const agent = await makeAdminAgent();
    const res = await agent
      .put(`/api/participants/${id}/unmark-previous-winner`)
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, name: 'Eve', manual_previous_winner: 0 });

    // Verify persistence via list endpoint
    const listRes = await agent
      .get('/api/participants')
      .set('X-Dev-User', DEV_USER);
    const eve = listRes.body.find((p: { name: string }) => p.name === 'Eve');
    expect(eve.manual_previous_winner).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// POST /api/participants/clear-hat
// ---------------------------------------------------------------------------

describe('POST /api/participants/clear-hat', () => {
  // ── 14. Admin → ok:true, all in_hat set to 0 ─────────────────────────────
  it('admin auth → { ok: true } and all participants have in_hat=0', async () => {
    // Seed three participants with in_hat=1
    seedParticipant('Alice', 'entra-a', 1);
    seedParticipant('Bob', 'entra-b', 1);
    seedParticipant('Carol', 'entra-c', 1);

    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/participants/clear-hat')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    // Verify all participants now have in_hat=0
    const listRes = await agent
      .get('/api/participants')
      .set('X-Dev-User', DEV_USER);
    expect(listRes.status).toBe(200);
    const allInHat = listRes.body.map((p: { in_hat: number }) => p.in_hat);
    expect(allInHat.every((v: number) => v === 0)).toBe(true);
  });

  // ── 15. Non-admin auth → 403 ──────────────────────────────────────────────
  it('non-admin auth → 403 forbidden', async () => {
    const res = await request(app)
      .post('/api/participants/clear-hat')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });
});
