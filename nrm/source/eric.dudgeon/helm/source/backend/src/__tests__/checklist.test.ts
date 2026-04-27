import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser } from './helpers';

describe('Checklist Routes', () => {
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

  describe('PATCH /api/investments/:id/checklist/:itemId/toggle', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).patch('/api/investments/1/checklist/1/toggle');
      expect(res.status).toBe(401);
    });

    it('returns 404 when item not found', async () => {
      mockAdminAuth();
      mockPrisma.investmentChecklistItem.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .patch('/api/investments/1/checklist/999/toggle')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('toggles checklist item from unchecked to checked', async () => {
      mockAdminAuth();
      mockPrisma.investmentChecklistItem.findFirst.mockResolvedValue({
        id: 1,
        investmentId: 1,
        label: 'Review specs',
        isChecked: false,
        checkedById: null,
        checkedAt: null,
      });
      mockPrisma.investmentChecklistItem.update.mockResolvedValue({
        id: 1,
        investmentId: 1,
        label: 'Review specs',
        isChecked: true,
        checkedById: 1,
        checkedAt: new Date(),
        checkedBy: { firstName: 'Test', lastName: 'Admin' },
      });

      const res = await request(app)
        .patch('/api/investments/1/checklist/1/toggle')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.isChecked).toBe(true);
    });

    it('returns 400 for invalid IDs', async () => {
      mockAdminAuth();

      const res = await request(app)
        .patch('/api/investments/abc/checklist/xyz/toggle')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/investments/:id/checklist', () => {
    it('returns 400 when label is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/investments/1/checklist')
        .set('x-ms-client-principal', adminHeader)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/[Ll]abel/);
    });

    it('returns 404 when investment not found', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/investments/999/checklist')
        .set('x-ms-client-principal', adminHeader)
        .send({ label: 'New item' });

      expect(res.status).toBe(404);
    });

    it('creates checklist item', async () => {
      mockAdminAuth();
      mockPrisma.investment.findUnique.mockResolvedValue({ id: 1 });
      mockPrisma.investmentChecklistItem.create.mockResolvedValue({
        id: 1,
        investmentId: 1,
        label: 'Review specs',
        isChecked: false,
        sortOrder: 0,
      });

      const res = await request(app)
        .post('/api/investments/1/checklist')
        .set('x-ms-client-principal', adminHeader)
        .send({ label: 'Review specs' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('label', 'Review specs');
    });
  });

  describe('DELETE /api/investments/:id/checklist/:itemId', () => {
    it('returns 403 for non-admin', async () => {
      mockViewerAuth();

      const res = await request(app)
        .delete('/api/investments/1/checklist/1')
        .set('x-ms-client-principal', viewerHeader);

      expect(res.status).toBe(403);
    });

    it('returns 404 when item not found', async () => {
      mockAdminAuth();
      mockPrisma.investmentChecklistItem.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .delete('/api/investments/1/checklist/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('deletes checklist item', async () => {
      mockAdminAuth();
      mockPrisma.investmentChecklistItem.findFirst.mockResolvedValue({
        id: 1,
        investmentId: 1,
        label: 'Old item',
      });
      mockPrisma.investmentChecklistItem.delete.mockResolvedValue({});

      const res = await request(app)
        .delete('/api/investments/1/checklist/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(204);
    });
  });
});
