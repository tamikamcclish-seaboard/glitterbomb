// Verifies: SPEC.md F13-F15 — spend data routes (GET /api/spend, keys, refresh)
// Verifies: SPEC.md F20-F28 — group CRUD routes (/api/groups)
// Verifies: SPEC.md F29-F30 — key assignment routes (/api/keys/:id/group)
// Verifies: PLAN.md §6.2 — integration tests using supertest + nock

import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest';
import request from 'supertest';
import nock from 'nock';
import fs from 'fs';
import path from 'path';
import { app } from '../index.js';
import { AuthService } from '../services/AuthService.js';

const TEST_KEY = 'sk-ant-admin-test-key-xxxxxxxxxxxx';
const ANTHROPIC_BASE = 'https://api.anthropic.com';

// Path GroupService writes to — clean up before each test for isolation
const GROUPS_PATH = path.join(__dirname, '../../data/groups.json');

function clearGroupsFile(): void {
  if (fs.existsSync(GROUPS_PATH)) fs.unlinkSync(GROUPS_PATH);
}

// ── Suite setup ───────────────────────────────────────────────────────────────

beforeAll(async () => {
  // Block real network calls; allow loopback so supertest can connect
  nock.disableNetConnect();
  nock.enableNetConnect('127.0.0.1');
  // Load a valid key into AuthService memory for auth-guarded endpoints
  nock(ANTHROPIC_BASE).get('/v1/organizations').reply(200, { id: 'org_test' });
  await AuthService.validate(TEST_KEY);
});

beforeEach(() => {
  // Fresh groups state for every test
  clearGroupsFile();
  nock.cleanAll();
  vi.restoreAllMocks();
});

afterAll(() => {
  AuthService.clearKey();
  nock.cleanAll();
  nock.enableNetConnect();
  clearGroupsFile();
});

// ── GET /api/spend (demo mode) ────────────────────────────────────────────────

describe('GET /api/spend (demo mode)', () => {
  beforeAll(() => { process.env.DEMO_MODE = 'true'; });
  afterAll(() => { delete process.env.DEMO_MODE; });

  it('returns 200 with a non-empty DailyBucket array', async () => {
    // Act
    const res = await request(app).get('/api/spend');
    // Assert
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    // Each bucket has required shape
    const bucket = res.body[0] as { date: string; totalSpendUsd: number; byKey: object };
    expect(typeof bucket.date).toBe('string');
    expect(bucket.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(typeof bucket.totalSpendUsd).toBe('number');
    expect(typeof bucket.byKey).toBe('object');
  });

  it('accepts optional tz, start, end query params without error', async () => {
    // Act
    const res = await request(app)
      .get('/api/spend')
      .query({ tz: 'UTC', start: '2024-12-01', end: '2024-12-31' });
    // Assert
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ── GET /api/spend — authGuard ────────────────────────────────────────────────

describe('GET /api/spend — authGuard', () => {
  beforeEach(async () => {
    // Clear the key so authGuard denies the request
    AuthService.clearKey();
  });
  afterEach(async () => {
    // Restore the key for tests that run after this describe block
    nock(ANTHROPIC_BASE).get('/v1/organizations').reply(200, { id: 'org_test' });
    await AuthService.validate(TEST_KEY);
  });

  it('returns 401 with { code: NO_KEY } when no key is loaded', async () => {
    // Act
    const res = await request(app).get('/api/spend');
    // Assert
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('NO_KEY');
  });
});

// ── GET /api/spend/keys (demo mode) ──────────────────────────────────────────

describe('GET /api/spend/keys (demo mode)', () => {
  beforeAll(() => { process.env.DEMO_MODE = 'true'; });
  afterAll(() => { delete process.env.DEMO_MODE; });

  it('returns 200 with an array of key summaries', async () => {
    // Act
    const res = await request(app).get('/api/spend/keys');
    // Assert
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    // Each entry has required ApiKey shape
    const entry = res.body[0] as {
      id: string; displayName: unknown; groupId: unknown;
      groupName: unknown; spendUsd: number;
    };
    expect(typeof entry.id).toBe('string');
    expect(typeof entry.spendUsd).toBe('number');
  });
});

// ── POST /api/spend/refresh (demo mode) ──────────────────────────────────────

describe('POST /api/spend/refresh (demo mode)', () => {
  beforeAll(() => { process.env.DEMO_MODE = 'true'; });
  afterAll(() => { delete process.env.DEMO_MODE; });

  it('returns 200 with { buckets, refreshedAt }', async () => {
    // Act
    const res = await request(app).post('/api/spend/refresh');
    // Assert
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.buckets)).toBe(true);
    expect(typeof res.body.refreshedAt).toBe('string');
    // refreshedAt must be a valid ISO timestamp
    expect(() => new Date(res.body.refreshedAt as string)).not.toThrow();
    expect(new Date(res.body.refreshedAt as string).toISOString()).toBe(res.body.refreshedAt);
  });
});

// ── GET /api/groups ────────────────────────────────────────────────────────────

describe('GET /api/groups', () => {
  it('returns 200 with an empty array when no groups exist', async () => {
    // Act
    const res = await request(app).get('/api/groups');
    // Assert
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(0);
  });

  it('returns existing groups after creation', async () => {
    // Arrange — create a group first
    await request(app).post('/api/groups').send({ name: 'PreExisting' });
    // Act
    const res = await request(app).get('/api/groups');
    // Assert
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('PreExisting');
  });
});

// ── POST /api/groups ───────────────────────────────────────────────────────────

describe('POST /api/groups', () => {
  it('returns 201 with { id, name, createdAt } for a valid name', async () => {
    // Act
    const res = await request(app).post('/api/groups').send({ name: 'TestGroup' });
    // Assert
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('TestGroup');
    expect(typeof res.body.id).toBe('string');
    expect(res.body.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(typeof res.body.createdAt).toBe('string');
    expect(() => new Date(res.body.createdAt as string)).not.toThrow();
  });

  it('returns 400 with MISSING_NAME when name field is absent', async () => {
    // Act
    const res = await request(app).post('/api/groups').send({});
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('MISSING_NAME');
  });

  it('returns 400 with MISSING_NAME when name is empty string (route treats falsy as missing)', async () => {
    // Act
    const res = await request(app).post('/api/groups').send({ name: '' });
    // Assert — route handler: `if (!name)` catches empty string, returns MISSING_NAME before
    // GroupService is ever called (empty string is falsy, same branch as absent field)
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('MISSING_NAME');
  });

  it('returns 400 with DUPLICATE_GROUP_NAME on duplicate create', async () => {
    // Arrange
    await request(app).post('/api/groups').send({ name: 'Unique' });
    // Act
    const res = await request(app).post('/api/groups').send({ name: 'Unique' });
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('DUPLICATE_GROUP_NAME');
  });
});

// ── PATCH /api/groups/:id ──────────────────────────────────────────────────────

describe('PATCH /api/groups/:id', () => {
  it('returns 200 with the updated group after rename', async () => {
    // Arrange — create a group
    const createRes = await request(app).post('/api/groups').send({ name: 'OldName' });
    const { id } = createRes.body as { id: string };
    // Act
    const res = await request(app)
      .patch(`/api/groups/${id}`)
      .send({ name: 'NewName' });
    // Assert
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.name).toBe('NewName');
  });

  it('returns 400 with MISSING_NAME when name field is absent', async () => {
    // Arrange
    const createRes = await request(app).post('/api/groups').send({ name: 'Rename Me' });
    const { id } = createRes.body as { id: string };
    // Act
    const res = await request(app).patch(`/api/groups/${id}`).send({});
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('MISSING_NAME');
  });

  it('returns 400 with GROUP_NOT_FOUND for unknown id', async () => {
    // Act — patch with a non-existent UUID
    const res = await request(app)
      .patch('/api/groups/00000000-0000-0000-0000-000000000000')
      .send({ name: 'Whatever' });
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('GROUP_NOT_FOUND');
  });
});

// ── DELETE /api/groups/:id ────────────────────────────────────────────────────

describe('DELETE /api/groups/:id', () => {
  it('returns 204 No Content on successful delete', async () => {
    // Arrange — create then delete
    const createRes = await request(app).post('/api/groups').send({ name: 'Deletable' });
    const { id } = createRes.body as { id: string };
    // Act
    const res = await request(app).delete(`/api/groups/${id}`);
    // Assert
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('group is gone from list after delete', async () => {
    // Arrange
    const createRes = await request(app).post('/api/groups').send({ name: 'Gone' });
    const { id } = createRes.body as { id: string };
    await request(app).delete(`/api/groups/${id}`);
    // Act
    const listRes = await request(app).get('/api/groups');
    // Assert
    expect(listRes.body).toHaveLength(0);
  });

  it('returns 400 with GROUP_NOT_FOUND for non-existent id', async () => {
    // Act
    const res = await request(app).delete('/api/groups/00000000-0000-0000-0000-000000000000');
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('GROUP_NOT_FOUND');
  });
});

// ── PATCH /api/keys/:id/group ─────────────────────────────────────────────────

describe('PATCH /api/keys/:id/group', () => {
  it('returns 204 when assigning a key to null (unassign)', async () => {
    // Act — groupId: null is a valid unassign operation (no group existence check)
    const res = await request(app)
      .patch('/api/keys/sk-ant-xK7f/group')
      .send({ groupId: null });
    // Assert
    expect(res.status).toBe(204);
  });

  it('returns 400 with MISSING_GROUP_ID when groupId field is absent', async () => {
    // Act — send body with no groupId property
    const res = await request(app)
      .patch('/api/keys/sk-ant-xK7f/group')
      .send({ someOtherField: 'oops' });
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('MISSING_GROUP_ID');
  });

  it('returns 204 when assigning a key to an existing group', async () => {
    // Arrange — create a group first
    const createRes = await request(app).post('/api/groups').send({ name: 'KeyGroup' });
    const { id: groupId } = createRes.body as { id: string };
    // Act
    const res = await request(app)
      .patch('/api/keys/sk-ant-xK7f/group')
      .send({ groupId });
    // Assert
    expect(res.status).toBe(204);
  });

  it('returns 400 with GROUP_NOT_FOUND when assigning to non-existent group', async () => {
    // Act
    const res = await request(app)
      .patch('/api/keys/sk-ant-xK7f/group')
      .send({ groupId: '00000000-0000-0000-0000-000000000000' });
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('GROUP_NOT_FOUND');
  });
});
