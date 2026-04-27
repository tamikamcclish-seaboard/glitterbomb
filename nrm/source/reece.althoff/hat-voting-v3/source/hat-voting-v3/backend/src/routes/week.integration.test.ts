/**
 * Integration tests for POST /api/week/close, /reset, and /wipe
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
  process.env.SQLITE_PATH = './test-week-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_SUPER_USERS = 'test user'; // matches DEV_USER displayName
  process.env.PORT = '0';
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-week-integration.db');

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

/** Inserts a drawn entry directly into the DB for test seeding. */
function seedDrawn(participantName: string, drawOrder: number): void {
  getDb()
    .prepare('INSERT INTO drawn (participant_name, draw_order) VALUES (?, ?)')
    .run(participantName, drawOrder);
}

/** Inserts a vote directly into the DB for test seeding. */
function seedVote(categoryId: number, voterName: string, votedForName: string): void {
  getDb()
    .prepare(
      'INSERT INTO votes (category_id, voter_name, voted_for_name) VALUES (?, ?, ?)'
    )
    .run(categoryId, voterName, votedForName);
}

/** Inserts a history row directly into the DB for test seeding. */
function seedHistory(
  week: number,
  drawnNames: string[],
  results: Record<string, { winner: string | null }>
): void {
  getDb()
    .prepare('INSERT INTO history (week, drawn_names, results) VALUES (?, ?, ?)')
    .run(week, JSON.stringify(drawnNames), JSON.stringify(results));
}

/** Sets a settings key to a new value directly in the DB. */
function setSettingValue(key: string, value: string): void {
  getDb().prepare('UPDATE settings SET value = ? WHERE key = ?').run(value, key);
}

// ---------------------------------------------------------------------------
// POST /api/week/close
// ---------------------------------------------------------------------------

describe('POST /api/week/close', () => {
  // ── 1. No admin session → 403 ────────────────────────────────────────────
  it('authenticated but not admin → 403 forbidden', async () => {
    const res = await request(app)
      .post('/api/week/close')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  // ── 2. Empty drawn table → 400 ───────────────────────────────────────────
  it('drawn table is empty → 400 nothing_to_close', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/week/close')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'nothing_to_close' });
  });

  // ── Full round scenario: Alice(2 votes) vs Bob(1 vote) in Most Creative ──
  describe('full round: Alice wins over Bob in Most Creative', () => {
    beforeEach(() => {
      // Participants are out of hat (already drawn)
      seedParticipant('Alice', 'entra-alice', 0);
      seedParticipant('Bob', 'entra-bob', 0);
      // Drawn entries (order matters for drawn_names in response)
      seedDrawn('Alice', 1);
      seedDrawn('Bob', 2);
      // Votes in category 1 (Most Creative): Alice=2, Bob=1
      seedVote(1, 'voter-1', 'Alice');
      seedVote(1, 'voter-2', 'Alice');
      seedVote(1, 'voter-3', 'Bob');
    });

    // ── 3. Correct drawn_names and winner in response ─────────────────────
    it('returns drawn_names in draw order and correct category winner', async () => {
      const agent = await makeAdminAgent();
      const res = await agent
        .post('/api/week/close')
        .set('X-Dev-User', DEV_USER);

      expect(res.status).toBe(200);
      expect(res.body.week).toBe(1);
      expect(res.body.drawn_names).toEqual(['Alice', 'Bob']);
      // Alice has the most votes in Best Problem Framing / Business Judgement
      expect(res.body.results['Best Problem Framing / Business Judgement']).toBe('Alice');
      // Categories with no votes → null
      expect(res.body.results['Strongest Ownership & Intent']).toBeNull();
    });

    // ── 5. Post-close DB state ────────────────────────────────────────────
    it('drawn table is empty, all participants have in_hat=1, votes cleared', async () => {
      const agent = await makeAdminAgent();
      await agent.post('/api/week/close').set('X-Dev-User', DEV_USER);

      const db = getDb();

      const drawnCount = (
        db.prepare('SELECT COUNT(*) as cnt FROM drawn').get() as { cnt: number }
      ).cnt;
      expect(drawnCount).toBe(0);

      const outOfHat = (
        db
          .prepare('SELECT COUNT(*) as cnt FROM participants WHERE in_hat = 0')
          .get() as { cnt: number }
      ).cnt;
      expect(outOfHat).toBe(0);

      const voteCount = (
        db.prepare('SELECT COUNT(*) as cnt FROM votes').get() as { cnt: number }
      ).cnt;
      expect(voteCount).toBe(0);
    });

    // ── 6. Week increments from 1 → 2 ────────────────────────────────────
    it('current_week is 2 after close (verified via GET /api/state)', async () => {
      const agent = await makeAdminAgent();
      await agent.post('/api/week/close').set('X-Dev-User', DEV_USER);

      const stateRes = await agent
        .get('/api/state')
        .set('X-Dev-User', DEV_USER);

      expect(stateRes.status).toBe(200);
      expect(stateRes.body.settings.current_week).toBe(2);
    });

    // ── 7. History entry created with correct data ────────────────────────
    it('history entry has week=1, drawn_names JSON array, results JSON with storage format', async () => {
      const agent = await makeAdminAgent();
      await agent.post('/api/week/close').set('X-Dev-User', DEV_USER);

      const db = getDb();
      const rows = db
        .prepare('SELECT * FROM history')
        .all() as Array<{ id: number; week: number; drawn_names: string; results: string }>;

      expect(rows).toHaveLength(1);
      const row = rows[0]!;

      expect(row.week).toBe(1);
      expect(JSON.parse(row.drawn_names)).toEqual(['Alice', 'Bob']);

      // Storage format: { catName: { winner: string | null } }
      const parsedResults = JSON.parse(row.results) as Record<
        string,
        { winner: string | null }
      >;
      expect(parsedResults['Best Problem Framing / Business Judgement']).toEqual({ winner: 'Alice' });
      expect(parsedResults['Strongest Ownership & Intent']).toEqual({ winner: null });
    });
  });

  // ── 4. Tiebreak: alphabetically first wins ───────────────────────────────
  it('tied vote count → alphabetically first participant wins', async () => {
    // Bob drawn first, Alice drawn second — but Alice sorts before Bob alphabetically
    seedParticipant('Bob', 'entra-bob', 0);
    seedParticipant('Alice', 'entra-alice', 0);
    seedDrawn('Bob', 1);
    seedDrawn('Alice', 2);
    // 1 vote each in Best Problem Framing / Business Judgement → tie
    seedVote(1, 'voter-1', 'Bob');
    seedVote(1, 'voter-2', 'Alice');

    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/week/close')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    // Alice < Bob lexicographically → Alice wins the tie
    expect(res.body.results['Best Problem Framing / Business Judgement']).toBe('Alice');
  });
});

// ---------------------------------------------------------------------------
// POST /api/week/reset
// ---------------------------------------------------------------------------

describe('POST /api/week/reset', () => {
  // ── 8. 200 even when drawn is empty ──────────────────────────────────────
  it('200 ok even when drawn table is already empty', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/week/reset')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });
  });

  // ── 9. State after reset ──────────────────────────────────────────────────
  it('after reset: drawn empty, in_hat=1, votes cleared, week unchanged, no history', async () => {
    // Seed a participant who is out of the hat and has a drawn entry + vote
    seedParticipant('Alice', 'entra-alice', 0);
    seedDrawn('Alice', 1);
    seedVote(1, 'voter-1', 'Alice');
    // Set week to 3 to verify it doesn't change
    setSettingValue('current_week', '3');

    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/week/reset')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);

    const db = getDb();

    const drawnCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM drawn').get() as { cnt: number }
    ).cnt;
    expect(drawnCount).toBe(0);

    const outOfHat = (
      db
        .prepare('SELECT COUNT(*) as cnt FROM participants WHERE in_hat = 0')
        .get() as { cnt: number }
    ).cnt;
    expect(outOfHat).toBe(0);

    const voteCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM votes').get() as { cnt: number }
    ).cnt;
    expect(voteCount).toBe(0);

    const weekRow = db
      .prepare("SELECT value FROM settings WHERE key = 'current_week'")
      .get() as { value: string };
    expect(parseInt(weekRow.value, 10)).toBe(3); // week NOT incremented

    const historyCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM history').get() as { cnt: number }
    ).cnt;
    expect(historyCount).toBe(0); // no history entry created
  });
});

// ---------------------------------------------------------------------------
// POST /api/week/wipe
// ---------------------------------------------------------------------------

describe('POST /api/week/wipe', () => {
  // ── 10. Full wipe ─────────────────────────────────────────────────────────
  it('after wipe: history empty, drawn empty, participants deleted, votes cleared, current_week=1', async () => {
    // Pre-seed a mix of state to wipe
    seedParticipant('Alice', 'entra-alice', 0); // out of hat
    seedParticipant('Bob', 'entra-bob', 1);     // in hat
    seedDrawn('Alice', 1);
    seedVote(1, 'voter-1', 'Alice');
    seedHistory(1, ['Alice'], { 'Best Problem Framing / Business Judgement': { winner: 'Alice' } });
    // Advance week so wipe must reset it back to 1
    setSettingValue('current_week', '5');

    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/week/wipe')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const db = getDb();

    const historyCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM history').get() as { cnt: number }
    ).cnt;
    expect(historyCount).toBe(0);

    const drawnCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM drawn').get() as { cnt: number }
    ).cnt;
    expect(drawnCount).toBe(0);

    const participantCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM participants').get() as { cnt: number }
    ).cnt;
    expect(participantCount).toBe(0);

    const voteCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM votes').get() as { cnt: number }
    ).cnt;
    expect(voteCount).toBe(0);

    const weekRow = db
      .prepare("SELECT value FROM settings WHERE key = 'current_week'")
      .get() as { value: string };
    expect(parseInt(weekRow.value, 10)).toBe(1); // reset to 1
  });
});
