import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser, testFinanceUser } from './helpers';

describe('Budget Routes', () => {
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

  describe('GET /api/budgets', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/budgets');
      expect(res.status).toBe(401);
    });

    it('returns list of budgets', async () => {
      mockAdminAuth();
      mockPrisma.budget.findMany.mockResolvedValue([
        {
          id: 1,
          name: 'FY2026 IT Budget',
          fiscalYear: 2026,
          totalAmount: { toNumber: () => 1000000 },
          allocatedAmount: { toNumber: () => 500000 },
          spentAmount: { toNumber: () => 100000 },
          segment: { id: 1, name: 'Corporate', code: 'CORP' },
          _count: { investments: 5 },
        },
      ]);

      const res = await request(app)
        .get('/api/budgets')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    it('supports fiscalYear filter', async () => {
      mockAdminAuth();
      mockPrisma.budget.findMany.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/budgets?fiscalYear=2026')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(0);
    });
  });

  describe('GET /api/budgets/:id', () => {
    it('returns budget detail', async () => {
      mockAdminAuth();
      mockPrisma.budget.findUnique.mockResolvedValue({
        id: 1,
        name: 'FY2026 IT Budget',
        fiscalYear: 2026,
        totalAmount: { toNumber: () => 1000000 },
        allocatedAmount: { toNumber: () => 500000 },
        spentAmount: { toNumber: () => 100000 },
        segment: { id: 1, name: 'Corporate', code: 'CORP' },
        lineItems: [],
        investments: [],
      });

      const res = await request(app)
        .get('/api/budgets/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('FY2026 IT Budget');
    });

    it('returns 404 for non-existent budget', async () => {
      mockAdminAuth();
      mockPrisma.budget.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/budgets/9999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('returns 400 for invalid budget ID', async () => {
      mockAdminAuth();

      const res = await request(app)
        .get('/api/budgets/abc')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/budgets', () => {
    it('creates a budget as admin', async () => {
      mockAdminAuth();
      mockPrisma.budget.create.mockResolvedValue({
        id: 1,
        name: 'New Budget',
        segmentId: 1,
        fiscalYear: 2026,
        totalAmount: { toNumber: () => 500000 },
      });
      mockPrisma.budget.findUnique.mockResolvedValue({
        id: 1,
        name: 'New Budget',
        segmentId: 1,
        fiscalYear: 2026,
        totalAmount: { toNumber: () => 500000 },
        segment: { id: 1, name: 'Corporate', code: 'CORP' },
        lineItems: [],
      });

      const res = await request(app)
        .post('/api/budgets')
        .set('x-ms-client-principal', adminHeader)
        .send({
          name: 'New Budget',
          segmentId: 1,
          fiscalYear: 2026,
          totalAmount: 500000,
        });

      expect(res.status).toBe(201);
    });

    it('creates a budget as finance user', async () => {
      mockFinanceAuth();
      mockPrisma.budget.create.mockResolvedValue({
        id: 1,
        name: 'Finance Budget',
        segmentId: 1,
        fiscalYear: 2026,
        totalAmount: { toNumber: () => 500000 },
      });
      mockPrisma.budget.findUnique.mockResolvedValue({
        id: 1,
        name: 'Finance Budget',
        segmentId: 1,
        fiscalYear: 2026,
        totalAmount: { toNumber: () => 500000 },
        segment: { id: 1, name: 'Corporate', code: 'CORP' },
        lineItems: [],
      });

      const res = await request(app)
        .post('/api/budgets')
        .set('x-ms-client-principal', financeHeader)
        .send({
          name: 'Finance Budget',
          segmentId: 1,
          fiscalYear: 2026,
          totalAmount: 500000,
        });

      expect(res.status).toBe(201);
    });

    it('returns 403 for viewer creating budget', async () => {
      mockViewerAuth();

      const res = await request(app)
        .post('/api/budgets')
        .set('x-ms-client-principal', viewerHeader)
        .send({
          name: 'Should Fail',
          segmentId: 1,
          fiscalYear: 2026,
          totalAmount: 500000,
        });

      expect(res.status).toBe(403);
    });

    it('returns 400 when required fields are missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/budgets')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Missing Fields' });

      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/budgets/:id', () => {
    it('updates a budget as admin', async () => {
      mockAdminAuth();
      mockPrisma.budget.findUnique.mockResolvedValue({
        id: 1,
        name: 'Old Name',
        status: 'draft',
      });
      mockPrisma.budget.update.mockResolvedValue({
        id: 1,
        name: 'Updated Name',
        totalAmount: { toNumber: () => 600000 },
        segment: { id: 1, name: 'Corporate', code: 'CORP' },
        lineItems: [],
      });

      const res = await request(app)
        .put('/api/budgets/1')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Updated Name', totalAmount: 600000 });

      expect(res.status).toBe(200);
    });

    it('returns 403 for viewer updating budget', async () => {
      mockViewerAuth();

      const res = await request(app)
        .put('/api/budgets/1')
        .set('x-ms-client-principal', viewerHeader)
        .send({ name: 'Should Fail' });

      expect(res.status).toBe(403);
    });

    it('returns 404 for non-existent budget', async () => {
      mockAdminAuth();
      mockPrisma.budget.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/budgets/9999')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'Not Found' });

      expect(res.status).toBe(404);
    });

    it('returns 400 for invalid budget status', async () => {
      mockAdminAuth();
      mockPrisma.budget.findUnique.mockResolvedValue({ id: 1, name: 'Budget', status: 'draft' });

      const res = await request(app)
        .put('/api/budgets/1')
        .set('x-ms-client-principal', adminHeader)
        .send({ status: 'INVALID_STATUS' });

      expect(res.status).toBe(400);
    });
  });
});
