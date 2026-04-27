import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser } from './helpers';

describe('Analytics Routes', () => {
  const adminHeader = mockSWAHeader('admin@seaboard.com');

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
  });

  function mockAdminAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
    mockPrisma.user.update.mockResolvedValue(testAdminUser);
  }

  function mockAggregateDefaults() {
    mockPrisma.investment.aggregate.mockResolvedValue({
      _sum: { approvedAmount: null, requestedAmount: null },
      _count: { id: 0 },
    });
    mockPrisma.investment.count.mockResolvedValue(0);
    mockPrisma.budget.aggregate.mockResolvedValue({
      _sum: { totalAmount: null, spentAmount: null },
    });
  }

  describe('GET /api/analytics/kpis', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/analytics/kpis');
      expect(res.status).toBe(401);
    });

    it('returns KPI summary', async () => {
      mockAdminAuth();
      mockAggregateDefaults();

      const res = await request(app)
        .get('/api/analytics/kpis')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('totalCapex');
      expect(res.body).toHaveProperty('activeArs');
      expect(res.body).toHaveProperty('pendingAmount');
      expect(res.body).toHaveProperty('budgetUtilization');
    });

    it('accepts fiscalYear query param', async () => {
      mockAdminAuth();
      mockAggregateDefaults();

      const res = await request(app)
        .get('/api/analytics/kpis?fiscalYear=2025')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.totalCapex).toBe(0);
    });
  });

  describe('GET /api/analytics/capex-by-segment', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/analytics/capex-by-segment');
      expect(res.status).toBe(401);
    });

    it('returns capex grouped by segment', async () => {
      mockAdminAuth();
      mockPrisma.investment.groupBy.mockResolvedValue([
        { segmentId: 1, _sum: { approvedAmount: 500000 } },
      ]);
      mockPrisma.segment.findMany.mockResolvedValue([
        { id: 1, name: 'Corporate', code: 'CORP', color: '#1976D2' },
      ]);

      const res = await request(app)
        .get('/api/analytics/capex-by-segment')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('segment', 'Corporate');
      expect(res.body[0]).toHaveProperty('total');
    });
  });

  describe('GET /api/analytics/pipeline-status', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/analytics/pipeline-status');
      expect(res.status).toBe(401);
    });

    it('returns pipeline status counts', async () => {
      mockAdminAuth();
      mockPrisma.investment.groupBy.mockResolvedValue([
        { status: 'APPROVED', _count: { id: 5 } },
        { status: 'PENDING', _count: { id: 3 } },
      ]);

      const res = await request(app)
        .get('/api/analytics/pipeline-status')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toHaveProperty('status');
      expect(res.body[0]).toHaveProperty('count');
      expect(res.body[0]).toHaveProperty('color');
    });
  });

  describe('GET /api/analytics/budget-utilization', () => {
    it('returns budget utilization by segment', async () => {
      mockAdminAuth();
      mockPrisma.segment.findMany.mockResolvedValue([
        { id: 1, name: 'Corporate', code: 'CORP', color: '#1976D2', parentId: null, isActive: true },
      ]);
      mockPrisma.budget.findMany.mockResolvedValue([]);
      mockPrisma.investment.findMany.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/analytics/budget-utilization')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
    });
  });
});
