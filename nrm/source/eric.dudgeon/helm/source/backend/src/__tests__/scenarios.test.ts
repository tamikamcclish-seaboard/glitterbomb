import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser, testFinanceUser } from './helpers';

describe('Scenario Routes', () => {
  const adminHeader = mockSWAHeader('admin@seaboard.com');
  const viewerHeader = mockSWAHeader('viewer@seaboard.com');
  const financeHeader = mockSWAHeader('finance@seaboard.com');

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
  });

  function mockAdminAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
    mockPrisma.user.update.mockResolvedValue(testAdminUser);
  }

  function mockViewerAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testViewerUser);
    mockPrisma.user.update.mockResolvedValue(testViewerUser);
  }

  function mockFinanceAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testFinanceUser);
    mockPrisma.user.update.mockResolvedValue(testFinanceUser);
  }

  describe('GET /api/scenarios', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/scenarios');
      expect(res.status).toBe(401);
    });

    it('returns 403 for viewer role', async () => {
      mockViewerAuth();

      const res = await request(app)
        .get('/api/scenarios')
        .set('x-ms-client-principal', viewerHeader);

      expect(res.status).toBe(403);
    });

    it('returns scenarios for admin', async () => {
      mockAdminAuth();
      mockPrisma.scenario.findMany.mockResolvedValue([
        {
          id: 1,
          name: 'Scenario A',
          description: null,
          fiscalYear: 2026,
          createdAt: new Date(),
          updatedAt: new Date(),
          items: [],
        },
      ]);

      const res = await request(app)
        .get('/api/scenarios')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('name', 'Scenario A');
    });

    it('returns scenarios for finance user', async () => {
      mockFinanceAuth();
      mockPrisma.scenario.findMany.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/scenarios')
        .set('x-ms-client-principal', financeHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(0);
    });
  });

  describe('GET /api/scenarios/:id', () => {
    it('returns 404 when not found', async () => {
      mockAdminAuth();
      mockPrisma.scenario.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/scenarios/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('returns scenario detail', async () => {
      mockAdminAuth();
      mockPrisma.scenario.findUnique.mockResolvedValue({
        id: 1,
        name: 'Scenario A',
        description: 'Test',
        fiscalYear: 2026,
        createdBy: { id: 1, firstName: 'Test', lastName: 'Admin', email: 'admin@seaboard.com' },
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      });

      const res = await request(app)
        .get('/api/scenarios/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Scenario A');
      expect(res.body).toHaveProperty('items');
      expect(res.body).toHaveProperty('segmentBreakdown');
    });

    it('returns 400 for invalid ID', async () => {
      mockAdminAuth();

      const res = await request(app)
        .get('/api/scenarios/abc')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/scenarios', () => {
    it('returns 400 when name is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/scenarios')
        .set('x-ms-client-principal', adminHeader)
        .send({ fiscalYear: 2026 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/i);
    });

    it('returns 400 when fiscalYear is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/scenarios')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Test Scenario' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/fiscalYear/i);
    });

    it('creates scenario successfully', async () => {
      mockAdminAuth();
      mockPrisma.investment.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);

      const res = await request(app)
        .post('/api/scenarios')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'New Scenario', fiscalYear: 2026 });

      expect(res.status).toBe(201);
    });
  });

  describe('DELETE /api/scenarios/:id', () => {
    it('returns 404 when not found', async () => {
      mockAdminAuth();
      mockPrisma.scenario.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .delete('/api/scenarios/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });
  });
});
