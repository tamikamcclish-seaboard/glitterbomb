import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser, testRequestorUser } from './helpers';

describe('Investment Routes', () => {
  const adminHeader = mockSWAHeader('admin@seaboard.com');
  const viewerHeader = mockSWAHeader('viewer@seaboard.com');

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

  describe('GET /api/investments', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/investments');
      expect(res.status).toBe(401);
    });

    it('returns paginated list', async () => {
      mockAdminAuth();
      mockPrisma.investment.findMany.mockResolvedValue([
        {
          id: 1,
          title: 'Test Investment',
          arNumber: 'AR-2026-0001',
          status: 'UNSUBMITTED',
          category: 'IT',
          requestedAmount: { toNumber: () => 50000 },
          segment: { id: 1, name: 'Segment A', code: 'SA' },
          requestor: { id: 1, firstName: 'Test', lastName: 'Admin', email: 'admin@seaboard.com' },
          approvalRoute: null,
        },
      ]);
      mockPrisma.investment.count.mockResolvedValue(1);

      const res = await request(app)
        .get('/api/investments')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.total).toBe(1);
      expect(res.body.page).toBe(1);
    });

    it('supports status filter', async () => {
      mockAdminAuth();
      mockPrisma.investment.findMany.mockResolvedValue([]);
      mockPrisma.investment.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/investments?status=PENDING')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('supports pagination params', async () => {
      mockAdminAuth();
      mockPrisma.investment.findMany.mockResolvedValue([]);
      mockPrisma.investment.count.mockResolvedValue(50);

      const res = await request(app)
        .get('/api/investments?page=2&pageSize=10')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.page).toBe(2);
      expect(res.body.pageSize).toBe(10);
      expect(res.body.totalPages).toBe(5);
    });
  });

  describe('GET /api/investments/stats', () => {
    it('returns dashboard statistics', async () => {
      mockAdminAuth();
      mockPrisma.investment.count.mockResolvedValue(10);
      mockPrisma.investment.groupBy.mockResolvedValue([
        { status: 'UNSUBMITTED', _count: 3 },
        { status: 'PENDING', _count: 5 },
        { status: 'APPROVED', _count: 2 },
      ]);
      mockPrisma.investment.aggregate.mockResolvedValue({
        _sum: {
          requestedAmount: { toNumber: () => 500000 },
          approvedAmount: { toNumber: () => 200000 },
          spentAmount: { toNumber: () => 50000 },
        },
      });

      const res = await request(app)
        .get('/api/investments/stats')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(10);
      expect(res.body.byStatus).toBeDefined();
      expect(res.body.byStatus.PENDING).toBe(5);
    });
  });

  describe('GET /api/investments/:id', () => {
    it('returns investment detail', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValueOnce({
        id: 1,
        title: 'Test',
        arNumber: 'AR-2026-0001',
        status: 'UNSUBMITTED',
        category: 'IT',
        segmentId: 1,
        requestedAmount: { toNumber: () => 50000 },
        costLines: [],
        comments: [],
        attachments: [],
        checklistItems: [],
        customFieldValues: [],
        approvalActions: [],
      });

      const res = await request(app)
        .get('/api/investments/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
    });

    it('returns 404 for non-existent investment', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/investments/9999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('returns 400 for invalid ID', async () => {
      mockAdminAuth();

      const res = await request(app)
        .get('/api/investments/abc')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/investments', () => {
    it('creates a new investment', async () => {
      mockAdminAuth();
      mockPrisma.investment.findFirst.mockResolvedValue(null); // for AR number generation
      mockPrisma.investment.create.mockResolvedValue({
        id: 1,
        title: 'New Investment',
        arNumber: 'AR-2026-0001',
        segmentId: 1,
        category: 'IT',
        requestedAmount: { toNumber: () => 75000 },
        fiscalYear: 2026,
        status: 'UNSUBMITTED',
        segment: { id: 1, name: 'Segment A', code: 'SA' },
        requestor: { id: 1, firstName: 'Test', lastName: 'Admin', email: 'admin@seaboard.com' },
      });

      const res = await request(app)
        .post('/api/investments')
        .set('x-ms-client-principal', adminHeader)
        .send({
          title: 'New Investment',
          segmentId: 1,
          category: 'IT',
          requestedAmount: 75000,
          fiscalYear: 2026,
        });

      expect(res.status).toBe(201);
      expect(res.body.arNumber).toBeDefined();
    });

    it('returns 400 when title is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments')
        .set('x-ms-client-principal', adminHeader)
        .send({
          segmentId: 1,
          category: 'IT',
          requestedAmount: 75000,
          fiscalYear: 2026,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('title');
    });

    it('returns 400 when required fields are missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments')
        .set('x-ms-client-principal', adminHeader)
        .send({ title: 'Missing Fields' });

      expect(res.status).toBe(400);
    });

    it('returns 400 for invalid category', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments')
        .set('x-ms-client-principal', adminHeader)
        .send({
          title: 'Bad Category',
          segmentId: 1,
          category: 'INVALID_CATEGORY',
          requestedAmount: 50000,
          fiscalYear: 2026,
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('category');
    });
  });

  describe('PUT /api/investments/:id', () => {
    it('updates an existing investment', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue({
        id: 1,
        status: 'UNSUBMITTED',
        requestorId: 1,
        segmentId: 1,
      });
      mockPrisma.investment.update.mockResolvedValue({
        id: 1,
        title: 'Updated Title',
        arNumber: 'AR-2026-0001',
        status: 'UNSUBMITTED',
        category: 'IT',
        requestedAmount: { toNumber: () => 60000 },
        segment: { id: 1, name: 'Segment A', code: 'SA' },
        requestor: { id: 1, firstName: 'Test', lastName: 'Admin', email: 'admin@seaboard.com' },
      });

      const res = await request(app)
        .put('/api/investments/1')
        .set('x-ms-client-principal', adminHeader)
        .send({ title: 'Updated Title', requestedAmount: 60000 });

      expect(res.status).toBe(200);
    });

    it('returns 404 for non-existent investment', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/investments/9999')
        .set('x-ms-client-principal', adminHeader)
        .send({ title: 'Updated' });

      expect(res.status).toBe(404);
    });

    it('returns 409 when investment is not in editable status', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue({
        id: 1,
        status: 'APPROVED',
        requestorId: 1,
        segmentId: 1,
      });

      const res = await request(app)
        .put('/api/investments/1')
        .set('x-ms-client-principal', adminHeader)
        .send({ title: 'Cannot Edit' });

      expect(res.status).toBe(409);
    });
  });

  describe('DELETE /api/investments/:id', () => {
    it('returns 405 — delete is not supported', async () => {
      mockAdminAuth();

      const res = await request(app)
        .delete('/api/investments/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(405);
      expect(res.body.error).toContain('not supported');
    });
  });
});
