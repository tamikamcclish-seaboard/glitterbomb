import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { requireAuth } from './requireAuth';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type MockReq = { headers: Record<string, string>; user?: { userId: string; displayName: string } };
type MockRes = { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };

function makeMockReq(headers: Record<string, string> = {}): MockReq {
  return { headers };
}

function makeMockRes(): MockRes {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}

function encodePrincipal(obj: object): string {
  return Buffer.from(JSON.stringify(obj)).toString('base64');
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('requireAuth', () => {
  let savedNodeEnv: string | undefined;

  beforeEach(() => {
    savedNodeEnv = process.env.NODE_ENV;
  });

  afterEach(() => {
    process.env.NODE_ENV = savedNodeEnv;
  });

  // ── 1. Valid SWA principal ─────────────────────────────────────────────────
  it('valid SWA principal header → req.user populated, next() called', () => {
    const principal = {
      userId: 'user-123',
      userDetails: 'Alice Smith',
      identityProvider: 'aad',
      userRoles: ['authenticated'],
    };
    const req = makeMockReq({ 'x-ms-client-principal': encodePrincipal(principal) });
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(req.user).toEqual({ userId: 'user-123', displayName: 'Alice Smith' });
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  // ── 2. Missing principal header ────────────────────────────────────────────
  it('missing principal header → 401', () => {
    process.env.NODE_ENV = 'production';
    const req = makeMockReq({});
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'unauthorized' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 3. Malformed base64 (non-JSON after decode) ────────────────────────────
  it('malformed base64 (not valid JSON after decode) → 401', () => {
    process.env.NODE_ENV = 'production';
    const req = makeMockReq({
      'x-ms-client-principal': Buffer.from('not-valid-json!!!').toString('base64'),
    });
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'unauthorized' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 4. Principal missing userId ────────────────────────────────────────────
  it('principal missing userId → 401', () => {
    process.env.NODE_ENV = 'production';
    const principal = { userDetails: 'Alice Smith', identityProvider: 'aad', userRoles: ['authenticated'] };
    const req = makeMockReq({ 'x-ms-client-principal': encodePrincipal(principal) });
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'unauthorized' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 5. Principal missing userDetails ──────────────────────────────────────
  it('principal missing userDetails → 401', () => {
    process.env.NODE_ENV = 'production';
    const principal = { userId: 'user-123', identityProvider: 'aad', userRoles: ['authenticated'] };
    const req = makeMockReq({ 'x-ms-client-principal': encodePrincipal(principal) });
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'unauthorized' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 6. Dev bypass: valid X-Dev-User in development mode ───────────────────
  it('dev bypass: X-Dev-User header in development mode → req.user populated', () => {
    process.env.NODE_ENV = 'development';
    const req = makeMockReq({
      'x-dev-user': JSON.stringify({ name: 'Bob', userId: 'dev-456' }),
    });
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(req.user).toEqual({ userId: 'dev-456', displayName: 'Bob' });
    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  // ── 7. Dev bypass: malformed X-Dev-User falls through to SWA check ────────
  it('dev bypass: malformed X-Dev-User falls through to SWA header check → 401', () => {
    process.env.NODE_ENV = 'development';
    const req = makeMockReq({ 'x-dev-user': '{not-valid-json' });
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'unauthorized' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 8. Production mode: X-Dev-User header is ignored ──────────────────────
  it('production mode: X-Dev-User header is ignored → 401', () => {
    process.env.NODE_ENV = 'production';
    const req = makeMockReq({
      'x-dev-user': JSON.stringify({ name: 'Eve', userId: 'dev-789' }),
    });
    const res = makeMockRes();
    const next = vi.fn();

    requireAuth(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'unauthorized' }));
    expect(next).not.toHaveBeenCalled();
  });
});
