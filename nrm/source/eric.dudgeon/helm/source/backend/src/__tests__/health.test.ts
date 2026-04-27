import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader } from './helpers';

describe('Health & Ping', () => {
  it('GET /api/health returns 200 with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
  });

  it('GET /api/ping returns pong', async () => {
    const res = await request(app).get('/api/ping');
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('pong');
  });
});
