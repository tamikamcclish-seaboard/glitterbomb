import { describe, it, expect, vi, beforeEach } from 'vitest';
import express from 'express';
import request from 'supertest';
import { errorMiddleware } from './error.middleware.js';
import { AppError } from '../utils/errors.js';

// Suppress logger output during tests
vi.mock('../utils/logger.js', () => ({
  default: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

function buildApp(handler: express.RequestHandler) {
  const app = express();
  app.get('/test', handler);
  app.use(errorMiddleware);
  return app;
}

describe('errorMiddleware', () => {
  it('returns 400 for AppError.badRequest', async () => {
    const app = buildApp((_req, _res, next) => {
      next(AppError.badRequest('Bad input'));
    });

    const res = await request(app).get('/test');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('Bad input');
  });

  it('returns 404 for AppError.notFound', async () => {
    const app = buildApp((_req, _res, next) => {
      next(AppError.notFound('Not here'));
    });

    const res = await request(app).get('/test');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Not here');
  });

  it('returns 500 for unknown errors', async () => {
    const app = buildApp((_req, _res, next) => {
      next(new Error('oops'));
    });

    const res = await request(app).get('/test');
    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('An unexpected error occurred');
  });
});
