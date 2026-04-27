// Verifies: SPEC.md F6-F9, F11-F12 — API key entry, validation, keyring persistence
// Verifies: PLAN.md §6.2 — integration tests using supertest + nock against full Express app

import { describe, it, expect, vi, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import nock from 'nock';
import { app } from '../index.js';
import { AuthService } from '../services/AuthService.js';
import { KeyringService } from '../services/KeyringService.js';

const TEST_KEY = 'sk-ant-admin-test-key-xxxxxxxxxxxx';
const ANTHROPIC_BASE = 'https://api.anthropic.com';

beforeAll(() => {
  // Block all external network calls; allow loopback so supertest can connect
  nock.disableNetConnect();
  nock.enableNetConnect('127.0.0.1');
});

beforeEach(() => {
  nock.cleanAll();
  vi.restoreAllMocks();
  AuthService.clearKey();
});

afterAll(() => {
  nock.cleanAll();
  nock.restore();
  nock.enableNetConnect();
});

// ── POST /api/auth/validate ──────────────────────────────────────────────────

describe('POST /api/auth/validate', () => {
  it('returns 200 with { masked, valid: true, source: "manual" } for a valid key', async () => {
    // Arrange
    nock(ANTHROPIC_BASE).get('/v1/organizations').reply(200, { id: 'org_test' });
    // Act
    const res = await request(app).post('/api/auth/validate').send({ key: TEST_KEY });
    // Assert
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(true);
    expect(res.body.source).toBe('manual');
    expect(res.body.masked).toBe('••••xxxx');
  });

  it('returns 401 with { error, code: INVALID_KEY } for an invalid key', async () => {
    // Arrange — Anthropic returns 401
    nock(ANTHROPIC_BASE).get('/v1/organizations').reply(401, { error: 'invalid_api_key' });
    // Act
    const res = await request(app).post('/api/auth/validate').send({ key: TEST_KEY });
    // Assert
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_KEY');
  });

  it('returns 400 with { error, code: MISSING_KEY } when key field is absent', async () => {
    // Act — no key in body; no nock needed (route rejects before Anthropic call)
    const res = await request(app).post('/api/auth/validate').send({});
    // Assert
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('key is required');
    expect(res.body.code).toBe('MISSING_KEY');
  });

  it('response body does NOT contain the raw test key string', async () => {
    // Arrange
    nock(ANTHROPIC_BASE).get('/v1/organizations').reply(200, { id: 'org_test' });
    // Act
    const res = await request(app).post('/api/auth/validate').send({ key: TEST_KEY });
    // Assert — response should only contain masked form, never the raw key
    expect(JSON.stringify(res.body)).not.toContain(TEST_KEY);
  });
});

// ── GET /api/auth/load-from-keyring ─────────────────────────────────────────

describe('GET /api/auth/load-from-keyring', () => {
  it('returns 503 with { code: KEYRING_UNAVAILABLE } when keyring is unavailable', async () => {
    // Arrange
    vi.spyOn(KeyringService, 'isAvailable').mockReturnValue(false);
    // Act
    const res = await request(app).get('/api/auth/load-from-keyring');
    // Assert
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('KEYRING_UNAVAILABLE');
  });
});

// ── POST /api/auth/save-to-keyring ──────────────────────────────────────────

describe('POST /api/auth/save-to-keyring', () => {
  it('returns 401 from authGuard when no key is loaded in memory', async () => {
    // No AuthService.validate() called — hasKey() returns false
    const res = await request(app).post('/api/auth/save-to-keyring');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('NO_KEY');
  });
});

// ── DELETE /api/auth/clear-from-keyring ─────────────────────────────────────

describe('DELETE /api/auth/clear-from-keyring', () => {
  it('returns 204 and AuthService.hasKey() returns false after', async () => {
    // Arrange — load a key so we have state to clear
    nock(ANTHROPIC_BASE).get('/v1/organizations').reply(200, {});
    await AuthService.validate(TEST_KEY);
    expect(AuthService.hasKey()).toBe(true);
    // Stub keyring unavailable so we skip deleteKey() (avoids real keytar call)
    vi.spyOn(KeyringService, 'isAvailable').mockReturnValue(false);
    // Act
    const res = await request(app).delete('/api/auth/clear-from-keyring');
    // Assert
    expect(res.status).toBe(204);
    expect(AuthService.hasKey()).toBe(false);
  });
});

// ── GET /api/health ──────────────────────────────────────────────────────────

describe('GET /api/health', () => {
  it('returns 200 with { status: "ok" }', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
