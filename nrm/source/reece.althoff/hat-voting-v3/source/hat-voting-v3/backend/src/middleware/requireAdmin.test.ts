import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { requireAdmin } from './requireAdmin';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type MockRes = { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };

function makeMockRes(): MockRes {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('requireAdmin', () => {
  // ── 1. Superuser identity → next() called ───────────────────────────────────
  it('superuser identity → next() called', () => {
    const savedEnv = process.env.ADMIN_SUPER_USERS;
    process.env.ADMIN_SUPER_USERS = 'admin@example.com';
    const req = { user: { displayName: 'admin@example.com', userId: 'u-admin' }, headers: {} };
    const res = makeMockRes();
    const next = vi.fn();

    requireAdmin(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
    process.env.ADMIN_SUPER_USERS = savedEnv;
  });

  // ── 2. isAdmin=false → 403 ────────────────────────────────────────────────
  it('session with isAdmin=false → 403', () => {
    const req = { session: { isAdmin: false } };
    const res = makeMockRes();
    const next = vi.fn();

    requireAdmin(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'forbidden' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 3. No isAdmin property on session → 403 ───────────────────────────────
  it('session with no isAdmin property → 403', () => {
    const req = { session: {} };
    const res = makeMockRes();
    const next = vi.fn();

    requireAdmin(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'forbidden' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 4. No session object at all → 403 ─────────────────────────────────────
  it('no session object → 403', () => {
    const req = {};
    const res = makeMockRes();
    const next = vi.fn();

    requireAdmin(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ error: 'forbidden' }));
    expect(next).not.toHaveBeenCalled();
  });

  // ── 5. 403 response includes correct error shape ───────────────────────────
  it('403 response includes correct error shape', () => {
    const req = { session: { isAdmin: false } };
    const res = makeMockRes();
    const next = vi.fn();

    requireAdmin(req as unknown as Request, res as unknown as Response, next as NextFunction);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      error: 'forbidden',
      message: expect.any(String),
    });
  });
});
