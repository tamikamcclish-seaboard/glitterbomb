/**
 * Integration tests for category management endpoints
 *
 * Endpoints covered:
 *   GET    /api/categories
 *   POST   /api/categories
 *   PUT    /api/categories/:id
 *   DELETE /api/categories/:id
 *
 * Strategy mirrors participants.integration.test.ts:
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
  process.env.SQLITE_PATH = './test-categories-integration.db';
  process.env.NODE_ENV = 'development';
  process.env.SESSION_SECRET = 'test-secret-at-least-32-chars-long';
  process.env.FRONTEND_URL = 'http://localhost:5173';
  process.env.ADMIN_SUPER_USERS = 'test user'; // matches DEV_USER displayName
  process.env.PORT = '0';
});

// Importing index.ts triggers: setupDb() + httpServer.listen(0) at module level.
import app from '../index';
import { setupDb, closeDb, getDb } from '../db/setup';

const TEST_DB_FILE = path.resolve('./test-categories-integration.db');

function cleanFile(): void {
  if (fs.existsSync(TEST_DB_FILE)) fs.unlinkSync(TEST_DB_FILE);
}

beforeEach(() => {
  closeDb();   // release any open DB connection
  cleanFile(); // remove leftover temp DB
  setupDb();   // open fresh DB with seeded defaults (4 categories)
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

/** Seeds a category directly into the DB; returns its new id. */
function seedCategory(name: string): number {
  const result = getDb()
    .prepare('INSERT INTO categories (name) VALUES (?)')
    .run(name);
  return result.lastInsertRowid as number;
}

/** Seeds a vote row directly into the DB. */
function seedVote(categoryId: number, voterName: string, votedForName: string): void {
  getDb()
    .prepare('INSERT INTO votes (category_id, voter_name, voted_for_name) VALUES (?, ?, ?)')
    .run(categoryId, voterName, votedForName);
}

// ---------------------------------------------------------------------------
// GET /api/categories
// ---------------------------------------------------------------------------

describe('GET /api/categories', () => {
  // ── 1. No admin session → 403 ────────────────────────────────────────────
  it('authenticated but not admin → 403 forbidden', async () => {
    const res = await request(app)
      .get('/api/categories')
      .set('X-Dev-User', NON_ADMIN_USER);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: 'forbidden' });
  });

  // ── 2. Returns seeded categories (4 defaults, alphabetical) ──────────────
  it('returns the 4 default seeded categories ordered by name ascending', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .get('/api/categories')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(2);

    const names: string[] = res.body.map((c: { name: string }) => c.name);
    // Verify alphabetical order
    expect(names).toEqual([...names].sort());
    // Verify the 2 expected defaults are present
    expect(names).toContain('Best Problem Framing / Business Judgement');
    expect(names).toContain('Strongest Ownership & Intent');
    // Each category has id and name
    res.body.forEach((c: { id: unknown; name: unknown }) => {
      expect(typeof c.id).toBe('number');
      expect(typeof c.name).toBe('string');
    });
  });
});

// ---------------------------------------------------------------------------
// POST /api/categories
// ---------------------------------------------------------------------------

describe('POST /api/categories', () => {
  // ── 3. Empty name → 400 ──────────────────────────────────────────────────
  it('empty (whitespace-only) name → 400 invalid_input', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/categories')
      .set('X-Dev-User', DEV_USER)
      .send({ name: '   ' });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'invalid_input' });
  });

  // ── 4. Name over 100 chars → 400 ─────────────────────────────────────────
  it('name over 100 characters → 400 invalid_input', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/categories')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'A'.repeat(101) });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: 'invalid_input' });
  });

  // ── 5. Valid name → 201 with id and name ─────────────────────────────────
  it('valid name → 201 with created category id and name', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .post('/api/categories')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'Best Innovation' });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Best Innovation' });
    expect(typeof res.body.id).toBe('number');

    // Verify persistence via list endpoint
    const listRes = await agent
      .get('/api/categories')
      .set('X-Dev-User', DEV_USER);
    expect(listRes.status).toBe(200);
    const names: string[] = listRes.body.map((c: { name: string }) => c.name);
    expect(names).toContain('Best Innovation');
    expect(listRes.body).toHaveLength(3); // 2 defaults + 1 new
  });

  // ── 6. Duplicate name → 409 name_taken ───────────────────────────────────
  it('duplicate category name → 409 name_taken', async () => {
    const agent = await makeAdminAgent();

    // First insert succeeds
    const first = await agent
      .post('/api/categories')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'Best Innovation' });
    expect(first.status).toBe(201);

    // Second insert with same name → conflict
    const second = await agent
      .post('/api/categories')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'Best Innovation' });

    expect(second.status).toBe(409);
    expect(second.body).toMatchObject({ error: 'name_taken' });
  });
});

// ---------------------------------------------------------------------------
// PUT /api/categories/:id
// ---------------------------------------------------------------------------

describe('PUT /api/categories/:id', () => {
  // ── 7. Non-existent id → 404 ─────────────────────────────────────────────
  it('non-existent id → 404 not_found', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .put('/api/categories/99999')
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'Anything' });

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'not_found' });
  });

  // ── 8. Valid rename → 200 with updated name ───────────────────────────────
  it('valid rename → 200 with updated id and name', async () => {
    const id = seedCategory('Old Name');
    const agent = await makeAdminAgent();
    const res = await agent
      .put(`/api/categories/${id}`)
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'New Name' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, name: 'New Name' });

    // Verify persistence via list endpoint
    const listRes = await agent
      .get('/api/categories')
      .set('X-Dev-User', DEV_USER);
    const names: string[] = listRes.body.map((c: { name: string }) => c.name);
    expect(names).toContain('New Name');
    expect(names).not.toContain('Old Name');
  });

  // ── 9. Rename to existing name → 409 name_taken ──────────────────────────
  it('rename to an already-existing category name → 409 name_taken', async () => {
    const idA = seedCategory('Category Alpha');
    seedCategory('Category Beta');

    const agent = await makeAdminAgent();
    // Try renaming Alpha → Beta (Beta already exists)
    const res = await agent
      .put(`/api/categories/${idA}`)
      .set('X-Dev-User', DEV_USER)
      .send({ name: 'Category Beta' });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ error: 'name_taken' });
  });
});

// ---------------------------------------------------------------------------
// DELETE /api/categories/:id
// ---------------------------------------------------------------------------

describe('DELETE /api/categories/:id', () => {
  // ── 10. Non-existent id → 404 ────────────────────────────────────────────
  it('non-existent id → 404 not_found', async () => {
    const agent = await makeAdminAgent();
    const res = await agent
      .delete('/api/categories/99999')
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ error: 'not_found' });
  });

  // ── 11. Delete category → 200, no longer in GET ──────────────────────────
  it('deletes category → 200 ok:true and category absent from subsequent GET', async () => {
    const id = seedCategory('Temporary Category');
    const agent = await makeAdminAgent();

    const res = await agent
      .delete(`/api/categories/${id}`)
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    // Verify it's gone from the list
    const listRes = await agent
      .get('/api/categories')
      .set('X-Dev-User', DEV_USER);
    expect(listRes.status).toBe(200);
    const names: string[] = listRes.body.map((c: { name: string }) => c.name);
    expect(names).not.toContain('Temporary Category');
  });

  // ── 12. Cascade: deleting category removes votes for that category ────────
  it('cascade: deleting category removes all associated votes from the DB', async () => {
    const id = seedCategory('Cascaded Category');
    seedVote(id, 'Voter One', 'Nominee Alpha');
    seedVote(id, 'Voter Two', 'Nominee Beta');

    const db = getDb();

    // Pre-condition: votes exist
    const voteBefore = db
      .prepare('SELECT COUNT(*) as c FROM votes WHERE category_id = ?')
      .get(id) as { c: number };
    expect(voteBefore.c).toBe(2);

    const agent = await makeAdminAgent();
    const res = await agent
      .delete(`/api/categories/${id}`)
      .set('X-Dev-User', DEV_USER);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true });

    // Post-condition: votes for that category are gone (ON DELETE CASCADE)
    const voteAfter = db
      .prepare('SELECT COUNT(*) as c FROM votes WHERE category_id = ?')
      .get(id) as { c: number };
    expect(voteAfter.c).toBe(0);

    // Category row itself is also gone
    const catAfter = db
      .prepare('SELECT COUNT(*) as c FROM categories WHERE id = ?')
      .get(id) as { c: number };
    expect(catAfter.c).toBe(0);
  });
});
