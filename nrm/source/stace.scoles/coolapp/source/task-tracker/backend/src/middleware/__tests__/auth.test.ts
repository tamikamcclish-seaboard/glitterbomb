import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../auth';

function createMockReq(overrides: Partial<Request> = {}): Request {
  return {
    path: '/api/tasks',
    headers: {},
    ...overrides,
  } as unknown as Request;
}

function createMockRes(): Response {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

describe('authMiddleware', () => {
  let next: NextFunction;

  beforeEach(() => {
    next = vi.fn();
  });

  it('should populate req.user when valid X-MS-CLIENT-PRINCIPAL header is provided', () => {
    // Arrange
    const principal = {
      userId: 'abc-123',
      userDetails: 'stace@seaboardfoods.com',
      identityProvider: 'aad',
      userRoles: ['authenticated', 'admin'],
      claims: [
        { typ: 'name', val: 'Stace Scoles' },
        { typ: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress', val: 'stace@seaboardfoods.com' },
      ],
    };
    const encoded = Buffer.from(JSON.stringify(principal)).toString('base64');
    const req = createMockReq({ headers: { 'x-ms-client-principal': encoded } });
    const res = createMockRes();

    // Act
    authMiddleware(req, res, next);

    // Assert
    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({
      userId: 'abc-123',
      userDetails: 'Stace Scoles',
      identityProvider: 'aad',
      userRoles: ['authenticated', 'admin'],
    });
  });

  it('should return 401 when X-MS-CLIENT-PRINCIPAL header is missing', () => {
    // Arrange
    const req = createMockReq({ headers: {} });
    const res = createMockRes();

    // Act
    authMiddleware(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized — no client principal header' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when header contains invalid Base64/JSON', () => {
    // Arrange
    const req = createMockReq({ headers: { 'x-ms-client-principal': '%%%not-valid-base64%%%' } });
    const res = createMockRes();

    // Act
    authMiddleware(req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized — invalid client principal' });
    expect(next).not.toHaveBeenCalled();
  });

  it('should skip auth and call next for /api/health endpoint', () => {
    // Arrange
    const req = createMockReq({ path: '/api/health', headers: {} });
    const res = createMockRes();

    // Act
    authMiddleware(req, res, next);

    // Assert
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should extract email claim as userDetails when name claim is absent', () => {
    // Arrange
    const principal = {
      userId: 'def-456',
      identityProvider: 'aad',
      userRoles: ['authenticated'],
      claims: [
        { typ: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress', val: 'user@example.com' },
      ],
    };
    const encoded = Buffer.from(JSON.stringify(principal)).toString('base64');
    const req = createMockReq({ headers: { 'x-ms-client-principal': encoded } });
    const res = createMockRes();

    // Act
    authMiddleware(req, res, next);

    // Assert
    expect(req.user).toEqual({
      userId: 'def-456',
      userDetails: 'user@example.com',
      identityProvider: 'aad',
      userRoles: ['authenticated'],
    });
  });
});
