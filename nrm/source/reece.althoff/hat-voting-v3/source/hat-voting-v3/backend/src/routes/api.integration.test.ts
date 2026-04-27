/**
 * Integration tests for GET /api/me and GET /api/state
 *
 * Strategy: vi.hoisted() sets env vars before any module-level code runs.
 * - SQLITE_PATH → temp file (avoids polluting the real DB)
 * - NODE_ENV=development → enables X-Dev-User bypass in requireAuth
 * - PORT=0 → httpServer.listen(0) picks an OS-assigned ephemeral port (no EADDRINUSE)
 *
 * Importing index.ts triggers setupDb() at module level (expected — that's
 * what index.ts does). Each test then gets a fresh DB via closeDb() + delete
 * file + setupDb() in beforeEach, mirroring the pattern in setup.test.ts.
 *
 * supertest receives the express `app` (not the httpServer), so it creates
 * its own ephemeral server per request chain — independent of httpServer.
 */

import { vi, beforeEach, afterEach, describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';

// vi.hoisted runs before ANY static import in this file.
// setup.ts captures SQLITE_PATH at module-evaluation time, so this must be
// set here — before index.ts (and transitively setup.ts) is first loaded.
vi.hoisted(() => {
  process.env.SQLITE_PATH = './test-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_PASSWORD_HASH =
    '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918'; // sha256('admin')
  process.env.PORT = '0'; // safe ephemeral port for httpServer.listen()
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
// That is fine — setupDb() uses our test SQLITE_PATH; listen(0) is harmless.
import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-integration.db');

function cleanFile(): void {
  if (fs.existsSync(TEST_DB_FILE)) fs.unlinkSync(TEST_DB_FILE);
}

beforeEach(() => {
  closeDb();   // sets _db = null (releases any open connection)
  cleanFile(); // delete leftover temp DB from previous test
  setupDb();   // open fresh DB at TEST_DB_FILE and seed default data
});

afterEach(() => {
  closeDb();
  cleanFile();
});

// ─── helpers ────────────────────────────────────────────────────────────────

function devUserHeader(name: string, userId: string): string {
  return JSON.stringify({ name, userId });
}

// ---------------------------------------------------------------------------
// GET /api/me
// ---------------------------------------------------------------------------

describe('GET /api/me', () => {
  // ── 1. Unauthenticated → 401 ──────────────────────────────────────────────
  it('no auth headers → 401', async () => {
    const res = await request(app).get('/api/me');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'unauthorized' });
  });

  // ── 2. First visit auto-registers participant ──────────────────────────────
  it('first visit with X-Dev-User → 200 with auto-registered participant', async () => {
    const res = await request(app)
      .get('/api/me')
      .set('X-Dev-User', devUserHeader('Alice Smith', 'entra-alice-001'));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      entra_id: 'entra-alice-001',
      name: 'Alice Smith',
      in_hat: 1,
      manual_previous_winner: 0,
    });
    expect(typeof res.body.id).toBe('number');
  });

  // ── 3. Second visit returns same participant — no duplicate insert ─────────
  it('second visit with same X-Dev-User → same id, only 1 DB row', async () => {
    const header = devUserHeader('Alice Smith', 'entra-alice-001');

    const res1 = await request(app).get('/api/me').set('X-Dev-User', header);
    const res2 = await request(app).get('/api/me').set('X-Dev-User', header);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(res1.body.id).toBe(res2.body.id);

    // Verify the DB has exactly one row for this entra_id
    const db = getDb();
    const count = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM participants WHERE entra_id = 'entra-alice-001'")
        .get() as { cnt: number }
    ).cnt;
    expect(count).toBe(1);
  });

  // ── 4. Preserves Entra display name casing exactly ────────────────────────
  it('name casing is preserved exactly as provided in X-Dev-User', async () => {
    const res = await request(app)
      .get('/api/me')
      .set('X-Dev-User', devUserHeader('alice SMITH', 'entra-alice-002'));

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('alice SMITH');
  });
});

// ---------------------------------------------------------------------------
// GET /api/state
// ---------------------------------------------------------------------------

describe('GET /api/state', () => {
  // ── 5. Unauthenticated → 401 ──────────────────────────────────────────────
  it('no auth headers → 401', async () => {
    const res = await request(app).get('/api/state');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ error: 'unauthorized' });
  });

  // ── 6. Correct shape and default seed values ───────────────────────────────
  it('returns correct shape and default seed values with auth', async () => {
    const res = await request(app)
      .get('/api/state')
      .set('X-Dev-User', devUserHeader('Bob Jones', 'entra-bob-001'));

    expect(res.status).toBe(200);

    // Required top-level keys
    expect(res.body).toHaveProperty('settings');
    expect(res.body).toHaveProperty('participants');
    expect(res.body).toHaveProperty('drawn');
    expect(res.body).toHaveProperty('categories');
    expect(res.body).toHaveProperty('votes');
    expect(res.body).toHaveProperty('history');

    // Default seed values from setupDb()
    expect(res.body.settings.current_week).toBe(1);
    expect(res.body.settings.voting_open).toBe(false);

    // Default 2 categories seeded by setupDb()
    expect(res.body.categories).toHaveLength(2);

    // All collection fields must be arrays
    expect(Array.isArray(res.body.participants)).toBe(true);
    expect(Array.isArray(res.body.drawn)).toBe(true);
    expect(Array.isArray(res.body.votes)).toBe(true);
    expect(Array.isArray(res.body.history)).toBe(true);
  });

  // ── 7. Participant registered via /api/me appears in state.participants ────
  it('participant auto-registered via /api/me appears in state.participants', async () => {
    const header = devUserHeader('Carol Lee', 'entra-carol-001');

    // Register by calling /api/me first
    const meRes = await request(app).get('/api/me').set('X-Dev-User', header);
    expect(meRes.status).toBe(200);

    // Fetch state — participant must appear
    const stateRes = await request(app).get('/api/state').set('X-Dev-User', header);
    expect(stateRes.status).toBe(200);

    const participants: Array<{ entra_id: string; name: string }> = stateRes.body.participants;
    const found = participants.find((p) => p.entra_id === 'entra-carol-001');

    expect(found).toBeDefined();
    expect(found?.name).toBe('Carol Lee');
  });
});
