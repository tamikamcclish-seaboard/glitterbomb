import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser } from './helpers';

describe('User Views Routes', () => {
  const adminHeader = mockSWAHeader('admin@seaboard.com');

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
  });

  function mockAdminAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
    mockPrisma.user.update.mockResolvedValue(testAdminUser);
  }

  const sampleView = {
    id: 1,
    userId: 1,
    name: 'Active Investments',
    filtersJson: JSON.stringify({ status: 'APPROVED' }),
    isDefault: false,
    createdAt: new Date(),
  };

  describe('GET /api/user-views', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/user-views');
      expect(res.status).toBe(401);
    });

    it('returns user views', async () => {
      mockAdminAuth();
      mockPrisma.userView.findMany.mockResolvedValue([sampleView]);

      const res = await request(app)
        .get('/api/user-views')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('name', 'Active Investments');
      expect(res.body[0]).toHaveProperty('filters');
    });
  });

  describe('POST /api/user-views', () => {
    it('returns 400 when name is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/user-views')
        .set('x-ms-client-principal', adminHeader)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/[Nn]ame/);
    });

    it('creates a view', async () => {
      mockAdminAuth();
      mockPrisma.userView.create.mockResolvedValue({
        ...sampleView,
        id: 2,
        name: 'My View',
        filtersJson: null,
      });

      const res = await request(app)
        .post('/api/user-views')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'My View' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('name', 'My View');
    });
  });

  describe('PUT /api/user-views/:id', () => {
    it('returns 404 when view not found', async () => {
      mockAdminAuth();
      mockPrisma.userView.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/user-views/999')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Updated' });

      expect(res.status).toBe(404);
    });

    it('returns 403 when not owner', async () => {
      mockAdminAuth();
      mockPrisma.userView.findUnique.mockResolvedValue({ ...sampleView, userId: 999 });

      const res = await request(app)
        .put('/api/user-views/1')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Updated' });

      expect(res.status).toBe(403);
    });

    it('updates own view', async () => {
      mockAdminAuth();
      mockPrisma.userView.findUnique.mockResolvedValue(sampleView);
      mockPrisma.userView.update.mockResolvedValue({
        ...sampleView,
        name: 'Updated View',
        filtersJson: null,
      });

      const res = await request(app)
        .put('/api/user-views/1')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Updated View' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Updated View');
    });
  });

  describe('DELETE /api/user-views/:id', () => {
    it('returns 404 when view not found', async () => {
      mockAdminAuth();
      mockPrisma.userView.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .delete('/api/user-views/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('deletes own view', async () => {
      mockAdminAuth();
      mockPrisma.userView.findUnique.mockResolvedValue(sampleView);
      mockPrisma.userView.delete.mockResolvedValue({});

      const res = await request(app)
        .delete('/api/user-views/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(204);
    });
  });

  describe('PATCH /api/user-views/:id/default', () => {
    it('returns 404 when view not found', async () => {
      mockAdminAuth();
      mockPrisma.userView.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .patch('/api/user-views/999/default')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('sets view as default', async () => {
      mockAdminAuth();
      mockPrisma.userView.findUnique.mockResolvedValue(sampleView);
      mockPrisma.userView.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.userView.update.mockResolvedValue({
        ...sampleView,
        isDefault: true,
      });

      const res = await request(app)
        .patch('/api/user-views/1/default')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('isDefault', true);
    });
  });
});
