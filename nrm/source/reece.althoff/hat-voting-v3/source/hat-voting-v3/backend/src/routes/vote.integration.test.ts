/**
 * Integration tests for POST /api/vote
 *
 * Strategy mirrors draw.integration.test.ts:
 * - vi.hoisted() sets env vars before any module-level code runs.
 * - SQLITE_PATH → unique temp file (avoids collision with other test DBs).
 * - NODE_ENV=development → enables X-Dev-User bypass in requireAuth.
 * - PORT=0 → httpServer.listen(0) picks an OS-assigned ephemeral port.
 *
 * Default seed state after setupDb():
 *   categories: 'Most Creative' (id=1), 'Best Execution' (id=2),
 *               'Most Impactful' (id=3), 'Best Teamwork' (id=4)
 *   settings:   voting_open='0', voting_mode='cant_self_vote'
 */

import { vi, beforeEach, afterEach, describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';

// vi.hoisted runs before ANY static import in this file.
vi.hoisted(() => {
  process.env.SQLITE_PATH = './test-vote-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_PASSWORD_HASH =
    '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918'; // sha256('admin')
  process.env.PORT = '0';
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-vote-integration.db');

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

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Serialised X-Dev-User header value. */
function devUser(name: string, userId: string): string {
  return JSON.stringify({ name, userId });
}

/** Default test voter — name becomes voter_name in the votes table. */
const TEST_USER = devUser('Test User', 'test-u-1');

/** Inserts a participant directly into the DB. */
function seedParticipant(name: string, entraId: string, inHat = 0): void {
  getDb()
    .prepare('INSERT INTO participants (entra_id, name, in_hat) VALUES (?, ?, ?)')
    .run(entraId, name, inHat);
}

/** Inserts a row into the drawn table so that `name` is a valid vote target. */
function seedDrawn(name: string, drawOrder = 1): void {
  getDb()
    .prepare('INSERT INTO drawn (participant_name, draw_order) VALUES (?, ?)')
    .run(name, drawOrder);
}

/** Updates a settings key. */
function setSetting(key: string, value: string): void {
  getDb().prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key);
}

/**
 * Returns the id of the first seeded category ('Most Creative', id=1 after a
 * fresh setupDb()).  Using a query keeps tests resilient to seed-order changes.
 */
function firstCategoryId(): number {
  const row = getDb()
    .prepare('SELECT id FROM categories ORDER BY id ASC LIMIT 1')
    .get() as { id: number };
  return row.id;
}

// ─── POST /api/vote ───────────────────────────────────────────────────────────

describe('POST /api/vote', () => {

  // ── 1. No auth → 401 ───────────────────────────────────────────────────────
  it('401 — no X-Dev-User header returns unauthorized', async () => {
    const res = await request(app)
      .post('/api/vote')
      .send({ category_id: 1, voted_for_name: 'Alice' });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'unauthorized' });
  });

  // ── 2. voting_open='0' → 409 voting_closed ─────────────────────────────────
  it('409 — voting_closed when voting_open is 0 (default seed)', async () => {
    // Default seed has voting_open='0' — no change needed
    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: 1, voted_for_name: 'Alice' });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: 'voting_closed' });
  });

  // ── 3. Missing body fields → 400 invalid_input ─────────────────────────────
  it('400 — invalid_input when category_id is missing', async () => {
    setSetting('voting_open', '1');

    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ voted_for_name: 'Alice' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'invalid_input' });
  });

  it('400 — invalid_input when voted_for_name is missing', async () => {
    setSetting('voting_open', '1');

    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: 1 });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'invalid_input' });
  });

  // ── 4. Non-existent category → 404 category_not_found ─────────────────────
  it('404 — category_not_found for unknown category_id', async () => {
    setSetting('voting_open', '1');

    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: 9999, voted_for_name: 'Alice' });

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'category_not_found' });
  });

  // ── 5. voted_for_name not in drawn table → 400 invalid_vote_target ─────────
  it('400 — invalid_vote_target when voted_for_name is not a drawn participant', async () => {
    setSetting('voting_open', '1');
    seedParticipant('Test User', 'test-u-1');
    // NOTE: Alice is NOT seeded into the drawn table

    const catId = firstCategoryId();
    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: catId, voted_for_name: 'Alice' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'invalid_vote_target' });
  });

  // ── 6. Happy path — free_vote mode → 201 ok ────────────────────────────────
  it('201 — successful vote in free_vote mode (happy path)', async () => {
    setSetting('voting_open', '1');
    setSetting('voting_mode', 'free_vote');
    seedParticipant('Test User', 'test-u-1');
    seedDrawn('Alice');

    const catId = firstCategoryId();
    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: catId, voted_for_name: 'Alice' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ok: true });
  });

  // ── 7. Same voter votes twice in same category → 409 already_voted ──────────
  it('409 — already_voted when same voter votes twice in the same category', async () => {
    setSetting('voting_open', '1');
    setSetting('voting_mode', 'free_vote');
    seedParticipant('Test User', 'test-u-1');
    seedDrawn('Alice');

    const catId = firstCategoryId();
    const payload = { category_id: catId, voted_for_name: 'Alice' };

    const first = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send(payload);
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send(payload);

    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({ error: 'already_voted' });
  });

  // ── 8. cant_self_vote — self vote → 400 ────────────────────────────────────
  it('400 — self_vote_not_allowed in cant_self_vote mode when voter votes for themselves', async () => {
    setSetting('voting_open', '1');
    setSetting('voting_mode', 'cant_self_vote');
    seedParticipant('Test User', 'test-u-1');
    seedDrawn('Test User'); // voter is also a drawn participant

    const catId = firstCategoryId();
    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: catId, voted_for_name: 'Test User' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'self_vote_not_allowed' });
  });

  // ── 9. cant_self_vote — voting for others → 201 ────────────────────────────
  it('201 — cant_self_vote mode allows voter to vote for a different drawn person', async () => {
    setSetting('voting_open', '1');
    setSetting('voting_mode', 'cant_self_vote');
    seedParticipant('Test User', 'test-u-1');
    seedDrawn('Test User', 1);
    seedDrawn('Alice', 2);

    const catId = firstCategoryId();
    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: catId, voted_for_name: 'Alice' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ok: true });
  });

  // ── 10. drawn_cant_vote — drawn voter → 403 ────────────────────────────────
  it('403 — drawn_cannot_vote when the voter is in the drawn table', async () => {
    setSetting('voting_open', '1');
    setSetting('voting_mode', 'drawn_cant_vote');
    seedParticipant('Test User', 'test-u-1');
    seedDrawn('Test User', 1); // voter is drawn → ineligible to vote
    seedDrawn('Alice', 2);     // valid vote target

    const catId = firstCategoryId();
    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: catId, voted_for_name: 'Alice' });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'drawn_cannot_vote' });
  });

  // ── 11. drawn_cant_vote — non-drawn voter → 201 ────────────────────────────
  it('201 — drawn_cant_vote mode allows a non-drawn voter to vote', async () => {
    setSetting('voting_open', '1');
    setSetting('voting_mode', 'drawn_cant_vote');
    seedParticipant('Test User', 'test-u-1');
    // 'Test User' is NOT in the drawn table — they are eligible to vote
    seedDrawn('Alice');

    const catId = firstCategoryId();
    const res = await request(app)
      .post('/api/vote')
      .set('X-Dev-User', TEST_USER)
      .send({ category_id: catId, voted_for_name: 'Alice' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ok: true });
  });

});
