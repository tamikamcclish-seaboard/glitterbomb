import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testRequestorUser } from './helpers';

// Mock the ApprovalEngine service since it has complex DB logic
vi.mock('../services/approvalEngine', () => ({
  ApprovalEngine: {
    submit: vi.fn().mockResolvedValue({ routeName: 'Default Route', maxRequiredStep: 2 }),
    processAction: vi.fn().mockResolvedValue({ newStatus: 'APPROVED', newStep: 2, fullyApproved: true }),
    forceApprove: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  },
}));

describe('Approval Routes', () => {
  const adminHeader = mockSWAHeader('admin@seaboard.com');
  const requestorHeader = mockSWAHeader('requestor@seaboard.com');

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
  });

  function mockAdminAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
    mockPrisma.user.update.mockResolvedValue(testAdminUser);
  }

  function mockRequestorAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testRequestorUser);
    mockPrisma.user.update.mockResolvedValue(testRequestorUser);
  }

  describe('POST /api/investments/:id/submit', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).post('/api/investments/1/submit');
      expect(res.status).toBe(401);
    });

    it('submits an investment for approval', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue({
        id: 1,
        requestorId: 1,
      });
      mockPrisma.investmentChecklistItem.count.mockResolvedValue(0);
      mockPrisma.investmentChecklistItem.createMany.mockResolvedValue({ count: 4 });

      const res = await request(app)
        .post('/api/investments/1/submit')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.routeName).toBeDefined();
    });

    it('returns 400 for invalid investment ID', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/abc/submit')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
    });

    it('returns 404 when investment does not exist', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/investments/9999/submit')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('returns 403 when non-requestor/non-admin tries to submit', async () => {
      mockRequestorAuth();
      mockPrisma.investment.findUnique.mockResolvedValue({
        id: 1,
        requestorId: 999, // different user
      });

      const res = await request(app)
        .post('/api/investments/1/submit')
        .set('x-ms-client-principal', requestorHeader);

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/investments/:id/approve', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).post('/api/investments/1/approve');
      expect(res.status).toBe(401);
    });

    it('approves an investment', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/approve')
        .set('x-ms-client-principal', adminHeader)
        .send({ comment: 'Looks good' });

      expect(res.status).toBe(200);
    });

    it('approves without comment', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/approve')
        .set('x-ms-client-principal', adminHeader)
        .send({});

      expect(res.status).toBe(200);
    });
  });

  describe('POST /api/investments/:id/reject', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).post('/api/investments/1/reject');
      expect(res.status).toBe(401);
    });

    it('returns 400 when comment is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/reject')
        .set('x-ms-client-principal', adminHeader)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('comment');
    });

    it('returns 400 when comment is empty', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/reject')
        .set('x-ms-client-principal', adminHeader)
        .send({ comment: '   ' });

      expect(res.status).toBe(400);
    });

    it('rejects with a valid comment', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/reject')
        .set('x-ms-client-principal', adminHeader)
        .send({ comment: 'Budget concerns' });

      expect(res.status).toBe(200);
    });
  });

  describe('POST /api/investments/:id/return', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).post('/api/investments/1/return');
      expect(res.status).toBe(401);
    });

    it('returns 400 when comment is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/return')
        .set('x-ms-client-principal', adminHeader)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('comment');
    });

    it('returns investment with a valid comment', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/return')
        .set('x-ms-client-principal', adminHeader)
        .send({ comment: 'Need more details' });

      expect(res.status).toBe(200);
    });
  });
});
