import { describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { validate } from './validation.middleware.js';
import { z } from 'zod';

// Suppress logger
vi.mock('../utils/logger.js', () => ({
  default: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

const schema = z.object({
  name: z.string().min(1),
});

function buildApp() {
  const app = express();
  app.use(express.json());
  app.post('/test', validate(schema), (req, res) => {
    res.json({ name: req.body.name });
  });
  // Simple error handler for test
  app.use(
    (
      err: { statusCode?: number; message?: string; details?: unknown },
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      res.status(err.statusCode ?? 500).json({ error: err.message, details: err.details });
    },
  );
  return app;
}

describe('validate middleware', () => {
  it('passes valid data through', async () => {
    const app = buildApp();

    const res = await request(app).post('/test').send({ name: 'hello' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('hello');
  });

  it('returns 400 for invalid data', async () => {
    const app = buildApp();

    const res = await request(app).post('/test').send({ name: '' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details).toHaveLength(1);
  });

  it('returns 400 for missing body', async () => {
    const app = buildApp();

    const res = await request(app)
      .post('/test')
      .set('Content-Type', 'application/json')
      .send('{}');
    // Empty object has no 'name' field
    expect(res.status).toBe(400);
  });
});
