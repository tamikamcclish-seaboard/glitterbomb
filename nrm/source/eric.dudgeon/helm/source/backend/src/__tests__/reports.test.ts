import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser } from './helpers';

describe('Report Routes', () => {
  const adminHeader = mockSWAHeader('admin@seaboard.com');

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
  });

  function mockAdminAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
    mockPrisma.user.update.mockResolvedValue(testAdminUser);
  }

  const sampleReport = {
    id: 1,
    name: 'Test Report',
    description: 'A report',
    entityType: 'investments',
    columnsJson: JSON.stringify(['title', 'status', 'requested_amount']),
    filtersJson: JSON.stringify({ status: 'APPROVED' }),
    sortBy: 'title',
    sortDir: 'asc',
    isShared: false,
    isSystem: false,
    createdById: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: { firstName: 'Test', lastName: 'Admin' },
  };

  describe('GET /api/reports/columns', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/reports/columns');
      expect(res.status).toBe(401);
    });

    it('returns column definitions', async () => {
      mockAdminAuth();

      const res = await request(app)
        .get('/api/reports/columns')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      expect(res.body[0]).toHaveProperty('key');
      expect(res.body[0]).toHaveProperty('label');
      expect(res.body[0]).toHaveProperty('type');
    });
  });

  describe('GET /api/reports', () => {
    it('returns list of reports', async () => {
      mockAdminAuth();
      mockPrisma.savedReport.findMany.mockResolvedValue([sampleReport]);

      const res = await request(app)
        .get('/api/reports')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('name', 'Test Report');
      expect(res.body[0]).toHaveProperty('columns');
    });
  });

  describe('GET /api/reports/:id', () => {
    it('returns 404 when report not found', async () => {
      mockAdminAuth();
      mockPrisma.savedReport.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/reports/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('returns report detail', async () => {
      mockAdminAuth();
      mockPrisma.savedReport.findUnique.mockResolvedValue(sampleReport);

      const res = await request(app)
        .get('/api/reports/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Test Report');
      expect(res.body).toHaveProperty('columns');
    });

    it('returns 400 for invalid ID', async () => {
      mockAdminAuth();

      const res = await request(app)
        .get('/api/reports/abc')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/reports', () => {
    it('returns 400 when name is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/reports')
        .set('x-ms-client-principal', adminHeader)
        .send({ columns: ['title'] });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/[Nn]ame/);
    });

    it('returns 400 when columns are missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/reports')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'My Report' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/column/i);
    });

    it('returns 400 for invalid column keys', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/reports')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'My Report', columns: ['invalid_col'] });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/[Ii]nvalid columns/);
    });

    it('creates a report successfully', async () => {
      mockAdminAuth();
      mockPrisma.savedReport.create.mockResolvedValue({
        id: 2,
        name: 'New Report',
        columnsJson: JSON.stringify(['title', 'status']),
        createdById: 1,
      });

      const res = await request(app)
        .post('/api/reports')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'New Report', columns: ['title', 'status'] });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('name', 'New Report');
    });
  });

  describe('DELETE /api/reports/:id', () => {
    it('returns 404 when report not found', async () => {
      mockAdminAuth();
      mockPrisma.savedReport.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .delete('/api/reports/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('deletes owned report', async () => {
      mockAdminAuth();
      mockPrisma.savedReport.findUnique.mockResolvedValue({
        ...sampleReport,
        createdById: 1,
        isSystem: false,
      });
      mockPrisma.savedReport.delete.mockResolvedValue({});

      const res = await request(app)
        .delete('/api/reports/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message');
    });
  });
});
