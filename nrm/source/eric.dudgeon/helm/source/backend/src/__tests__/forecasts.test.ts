import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser, testFinanceUser } from './helpers';

describe('Forecast Routes', () => {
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

  describe('GET /api/forecasts', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/forecasts');
      expect(res.status).toBe(401);
    });

    it('returns list of forecasts', async () => {
      mockAdminAuth();
      mockPrisma.forecast.findMany.mockResolvedValue([
        {
          id: 1,
          name: 'FY2026 Forecast',
          fiscalYear: 2026,
          segmentId: 1,
          segment: { id: 1, name: 'Corporate', code: 'CORP' },
          createdBy: { id: 1, firstName: 'Test', lastName: 'Admin', email: 'admin@seaboard.com' },
          _count: { entries: 12 },
        },
      ]);

      const res = await request(app)
        .get('/api/forecasts')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('name', 'FY2026 Forecast');
    });
  });

  describe('GET /api/forecasts/summary', () => {
    it('returns 400 without fiscalYear param', async () => {
      mockAdminAuth();

      const res = await request(app)
        .get('/api/forecasts/summary')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/fiscalYear/i);
    });

    it('returns forecast summary', async () => {
      mockAdminAuth();
      mockPrisma.investment.findMany.mockResolvedValue([]);
      mockPrisma.segment.findMany.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/forecasts/summary?fiscalYear=2026')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('monthly');
      expect(res.body).toHaveProperty('segments');
      expect(res.body).toHaveProperty('totals');
      expect(res.body.monthly).toHaveLength(12);
    });
  });

  describe('GET /api/forecasts/:id', () => {
    it('returns 404 when not found', async () => {
      mockAdminAuth();
      mockPrisma.forecast.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/forecasts/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('returns forecast detail', async () => {
      mockAdminAuth();
      mockPrisma.forecast.findUnique.mockResolvedValue({
        id: 1,
        name: 'FY2026 Forecast',
        fiscalYear: 2026,
        segmentId: 1,
        segment: { id: 1, name: 'Corporate', code: 'CORP' },
        createdBy: { id: 1, firstName: 'Test', lastName: 'Admin', email: 'admin@seaboard.com' },
        entries: [],
      });

      const res = await request(app)
        .get('/api/forecasts/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'FY2026 Forecast');
      expect(res.body).toHaveProperty('entries');
    });

    it('returns 400 for invalid ID', async () => {
      mockAdminAuth();

      const res = await request(app)
        .get('/api/forecasts/abc')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/forecasts', () => {
    it('returns 403 for viewer role', async () => {
      mockViewerAuth();

      const res = await request(app)
        .post('/api/forecasts')
        .set('x-ms-client-principal', viewerHeader)
        .send({ name: 'Test', segmentId: 1, fiscalYear: 2026 });

      expect(res.status).toBe(403);
    });

    it('returns 400 when required fields missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/forecasts')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Forecast Only' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/required/i);
    });

    it('creates forecast successfully', async () => {
      mockAdminAuth();
      const createdForecast = {
        id: 1,
        name: 'New Forecast',
        segmentId: 1,
        fiscalYear: 2026,
        segment: { id: 1, name: 'Corporate', code: 'CORP' },
        entries: [],
      };
      // The route uses $transaction which the mock proxy handles
      mockPrisma.forecast.create.mockResolvedValue(createdForecast);
      mockPrisma.forecast.findUnique.mockResolvedValue(createdForecast);

      const res = await request(app)
        .post('/api/forecasts')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'New Forecast', segmentId: 1, fiscalYear: 2026 });

      expect(res.status).toBe(201);
    });
  });
});
