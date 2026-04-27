import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { errorHandler } from '../errorHandler';

function createMockReq(): Request {
  return {
    method: 'GET',
    path: '/api/tasks',
  } as unknown as Request;
}

function createMockRes(): Response {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  } as unknown as Response;
  return res;
}

describe('errorHandler', () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('should return 500 with safe generic message', () => {
    // Arrange
    const err = new Error('Database connection failed: password=hunter2');
    const req = createMockReq();
    const res = createMockRes();
    const next: NextFunction = vi.fn();

    // Act
    errorHandler(err, req, res, next);

    // Assert
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Internal server error' });
  });

  it('should never leak stack traces or internal error messages to the client', () => {
    // Arrange
    const err = new Error('SECRET: mysql://root:password@db:3306/prod');
    err.stack = 'Error: SECRET at Object.<anonymous> (/app/src/db.ts:42:15)';
    const req = createMockReq();
    const res = createMockRes();
    const next: NextFunction = vi.fn();

    // Act
    errorHandler(err, req, res, next);

    // Assert
    const responseBody = (res.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(responseBody).toEqual({ error: 'Internal server error' });
    expect(JSON.stringify(responseBody)).not.toContain('SECRET');
    expect(JSON.stringify(responseBody)).not.toContain('stack');
    expect(JSON.stringify(responseBody)).not.toContain('password');
  });

  it('should log the real error details server-side', () => {
    // Arrange
    const err = new Error('Something broke');
    const req = createMockReq();
    const res = createMockRes();
    const next: NextFunction = vi.fn();

    // Act
    errorHandler(err, req, res, next);

    // Assert
    expect(consoleErrorSpy).toHaveBeenCalled();
    const loggedMessage = consoleErrorSpy.mock.calls[0][0] as string;
    expect(loggedMessage).toContain('Something broke');
  });
});
