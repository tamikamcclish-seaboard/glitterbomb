/**
 * Integration tests for /api/controls/* endpoints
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
  process.env.SQLITE_PATH = './test-controls-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_SUPER_USERS = 'test user'; // matches DEV_USER displayName
  process.env.PORT = '0';
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
import app from '../index';
import { setupDb, closeDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-controls-integration.db');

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

/** GET /api/state using the admin agent (admin is also authenticated). */
async function getState(agent: ReturnType<typeof request.agent>) {
  const res = await agent.get('/api/state').set('X-Dev-User', DEV_USER);
  expect(res.status).toBe(200);
  return res.body as {
    settings: {
      voting_open: boolean;
      winners_announced: boolean;
      voting_mode: string;
      exclude_previous_winners: boolean;
      current_week: number;
    };
  };
}

// ---------------------------------------------------------------------------
// Admin guard — 403 without admin session
// ---------------------------------------------------------------------------

describe('Admin guard — requireAdmin blocks non-admin users', () => {
  it('POST /api/controls/voting/open without admin session → 403', async () => {
    const res = await request(app)
      .post('/api/controls/voting/open')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  it('PUT /api/controls/voting/mode without admin session → 403', async () => {
    const res = await request(app)
      .put('/api/controls/voting/mode')
      .set('X-Dev-User', NON_ADMIN_USER)
      .send({ mode: 'free_vote' });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  it('PUT /api/controls/settings/week without admin session → 403', async () => {
    const res = await request(app)
      .put('/api/controls/settings/week')
      .set('X-Dev-User', NON_ADMIN_USER)
      .send({ week: 3 });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });
});

// ---------------------------------------------------------------------------
// POST /api/controls/voting/open
// ---------------------------------------------------------------------------

describe('POST /api/controls/voting/open', () => {
  it('returns 200 and sets voting_open to true in state', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .post('/api/controls/voting/open')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const state = await getState(agent);
    expect(state.settings.voting_open).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// POST /api/controls/voting/close
// ---------------------------------------------------------------------------

describe('POST /api/controls/voting/close', () => {
  it('returns 200 and sets voting_open to false in state', async () => {
    const agent = await makeAdminAgent();

    // Open first so we're toggling from true → false
    await agent
      .post('/api/controls/voting/open')
      .set('X-Dev-User', DEV_USER);

    const res = await agent
      .post('/api/controls/voting/close')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const state = await getState(agent);
    expect(state.settings.voting_open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// POST /api/controls/voting/announce
// ---------------------------------------------------------------------------

describe('POST /api/controls/voting/announce', () => {
  it('returns 200 and sets winners_announced to true in state', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .post('/api/controls/voting/announce')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const state = await getState(agent);
    expect(state.settings.winners_announced).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// POST /api/controls/voting/hide
// ---------------------------------------------------------------------------

describe('POST /api/controls/voting/hide', () => {
  it('returns 200 and sets winners_announced to false in state', async () => {
    const agent = await makeAdminAgent();

    // Announce first so we're toggling from true → false
    await agent
      .post('/api/controls/voting/announce')
      .set('X-Dev-User', DEV_USER);

    const res = await agent
      .post('/api/controls/voting/hide')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const state = await getState(agent);
    expect(state.settings.winners_announced).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// PUT /api/controls/voting/mode
// ---------------------------------------------------------------------------

describe('PUT /api/controls/voting/mode', () => {
  it('valid mode drawn_cant_vote → 200, state reflects new mode', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/voting/mode')
      .set('X-Dev-User', DEV_USER)
      .send({ mode: 'drawn_cant_vote' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const state = await getState(agent);
    expect(state.settings.voting_mode).toBe('drawn_cant_vote');
  });

  it('invalid mode → 400', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/voting/mode')
      .set('X-Dev-User', DEV_USER)
      .send({ mode: 'invalid' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

// ---------------------------------------------------------------------------
// PUT /api/controls/settings/exclude-previous-winners
// ---------------------------------------------------------------------------

describe('PUT /api/controls/settings/exclude-previous-winners', () => {
  it('enabled: true → 200, state has exclude_previous_winners: true', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/settings/exclude-previous-winners')
      .set('X-Dev-User', DEV_USER)
      .send({ enabled: true });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const state = await getState(agent);
    expect(state.settings.exclude_previous_winners).toBe(true);
  });

  it('non-boolean enabled → 400', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/settings/exclude-previous-winners')
      .set('X-Dev-User', DEV_USER)
      .send({ enabled: 'yes' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

// ---------------------------------------------------------------------------
// PUT /api/controls/settings/week
// ---------------------------------------------------------------------------

describe('PUT /api/controls/settings/week', () => {
  it('week: 5 → 200, state has current_week: 5', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/settings/week')
      .set('X-Dev-User', DEV_USER)
      .send({ week: 5 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    const state = await getState(agent);
    expect(state.settings.current_week).toBe(5);
  });

  it('week: 0 (non-positive) → 400', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/settings/week')
      .set('X-Dev-User', DEV_USER)
      .send({ week: 0 });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('week: 2.5 (non-integer) → 400', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/settings/week')
      .set('X-Dev-User', DEV_USER)
      .send({ week: 2.5 });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('week: "five" (string) → 400', async () => {
    const agent = await makeAdminAgent();

    const res = await agent
      .put('/api/controls/settings/week')
      .set('X-Dev-User', DEV_USER)
      .send({ week: 'five' });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});
