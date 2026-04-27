import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { correlationMiddleware } from './correlation.middleware.js';

function buildApp() {
  const app = express();
  app.use(correlationMiddleware);
  app.get('/test', (req, res) => {
    res.json({ correlationId: req.correlationId });
  });
  return app;
}

describe('correlationMiddleware', () => {
  it('generates a correlation ID when none is provided', async () => {
    const app = buildApp();

    const res = await request(app).get('/test');
    expect(res.status).toBe(200);
    expect(res.body.correlationId).toBeDefined();
    expect(typeof res.body.correlationId).toBe('string');
    // Middleware sets req.correlationId but does not echo in response header
  });

  it('uses X-Correlation-ID header if provided', async () => {
    const app = buildApp();

    const res = await request(app)
      .get('/test')
      .set('X-Correlation-ID', 'my-custom-id');

    expect(res.status).toBe(200);
    expect(res.body.correlationId).toBe('my-custom-id');
  });
});
