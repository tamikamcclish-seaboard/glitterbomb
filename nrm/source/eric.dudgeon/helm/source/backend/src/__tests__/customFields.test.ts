import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser } from './helpers';

describe('Custom Fields Routes', () => {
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

  describe('GET /api/settings/custom-fields/sections', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/settings/custom-fields/sections');
      expect(res.status).toBe(401);
    });

    it('returns 403 for non-admin', async () => {
      mockViewerAuth();

      const res = await request(app)
        .get('/api/settings/custom-fields/sections')
        .set('x-ms-client-principal', viewerHeader);

      expect(res.status).toBe(403);
    });

    it('returns sections with fields for admin', async () => {
      mockAdminAuth();
      mockPrisma.customFieldSection.findMany.mockResolvedValue([
        { id: 1, name: 'General', sortOrder: 0, isActive: true, fields: [] },
      ]);

      const res = await request(app)
        .get('/api/settings/custom-fields/sections')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('name', 'General');
    });
  });

  describe('POST /api/settings/custom-fields/sections', () => {
    it('returns 400 when name is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/settings/custom-fields/sections')
        .set('x-ms-client-principal', adminHeader)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/i);
    });

    it('creates section successfully', async () => {
      mockAdminAuth();
      mockPrisma.customFieldSection.create.mockResolvedValue({
        id: 1,
        name: 'General',
        sortOrder: 0,
        isActive: true,
        fields: [],
      });

      const res = await request(app)
        .post('/api/settings/custom-fields/sections')
        .set('x-ms-client-principal', adminHeader)
        .send({ name: 'General' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('name', 'General');
    });
  });

  describe('DELETE /api/settings/custom-fields/sections/:id', () => {
    it('returns 409 when section has fields', async () => {
      mockAdminAuth();
      mockPrisma.customInvestmentField.count.mockResolvedValue(3);

      const res = await request(app)
        .delete('/api/settings/custom-fields/sections/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/fields/i);
    });

    it('deletes empty section', async () => {
      mockAdminAuth();
      mockPrisma.customInvestmentField.count.mockResolvedValue(0);
      mockPrisma.customFieldSection.delete.mockResolvedValue({});

      const res = await request(app)
        .delete('/api/settings/custom-fields/sections/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('message');
    });
  });

  describe('POST /api/settings/custom-fields/sections/:sectionId/fields', () => {
    it('returns 400 when fieldName is missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/settings/custom-fields/sections/1/fields')
        .set('x-ms-client-principal', adminHeader)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/[Ff]ield name/);
    });

    it('returns 404 when section not found', async () => {
      mockAdminAuth();
      mockPrisma.customFieldSection.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/settings/custom-fields/sections/999/fields')
        .set('x-ms-client-principal', adminHeader)
        .send({ fieldName: 'Priority Level' });

      expect(res.status).toBe(404);
    });

    it('creates field successfully', async () => {
      mockAdminAuth();
      mockPrisma.customFieldSection.findUnique.mockResolvedValue({ id: 1, name: 'General' });
      mockPrisma.customInvestmentField.create.mockResolvedValue({
        id: 1,
        sectionId: 1,
        fieldName: 'Priority Level',
        fieldType: 'text',
        sequence: 0,
        isRequired: false,
      });

      const res = await request(app)
        .post('/api/settings/custom-fields/sections/1/fields')
        .set('x-ms-client-principal', adminHeader)
        .send({ fieldName: 'Priority Level' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('fieldName', 'Priority Level');
    });

    it('returns 400 for invalid field type', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/settings/custom-fields/sections/1/fields')
        .set('x-ms-client-principal', adminHeader)
        .send({ fieldName: 'Test Field', fieldType: 'invalid' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/[Ff]ield type/);
    });
  });
});
