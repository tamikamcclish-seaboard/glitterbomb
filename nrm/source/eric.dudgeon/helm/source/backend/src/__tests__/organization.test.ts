import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser } from './helpers';

describe('Organization Routes', () => {
  const adminHeader = mockSWAHeader('admin@seaboard.com');

  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
  });

  function mockAdminAuth() {
    mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
    mockPrisma.user.update.mockResolvedValue(testAdminUser);
  }

  describe('GET /api/segments', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/segments');
      expect(res.status).toBe(401);
    });

    it('returns list of segments', async () => {
      mockAdminAuth();
      mockPrisma.segment.findMany.mockResolvedValue([
        { id: 1, name: 'Corporate', code: 'CORP', isActive: true, parentId: null, parent: null },
        { id: 2, name: 'Farms', code: 'FARM', isActive: true, parentId: null, parent: null },
      ]);

      const res = await request(app)
        .get('/api/segments')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0]).toHaveProperty('name', 'Corporate');
    });
  });

  describe('GET /api/segments/:id', () => {
    it('returns 404 when not found', async () => {
      mockAdminAuth();
      mockPrisma.segment.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/segments/999')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(404);
    });

    it('returns segment with children', async () => {
      mockAdminAuth();
      mockPrisma.segment.findUnique.mockResolvedValue({
        id: 1,
        name: 'Corporate',
        code: 'CORP',
        isActive: true,
        parent: null,
        children: [{ id: 3, name: 'IT', code: 'IT', isActive: true }],
        departments: [{ id: 1, name: 'Engineering' }],
      });

      const res = await request(app)
        .get('/api/segments/1')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('name', 'Corporate');
      expect(res.body).toHaveProperty('children');
      expect(res.body).toHaveProperty('departments');
    });
  });

  describe('GET /api/departments', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/departments');
      expect(res.status).toBe(401);
    });

    it('returns list of departments', async () => {
      mockAdminAuth();
      mockPrisma.department.findMany.mockResolvedValue([
        { id: 1, name: 'Engineering', segmentId: 1, segment: { id: 1, name: 'Corporate', code: 'CORP' } },
      ]);

      const res = await request(app)
        .get('/api/departments')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('name', 'Engineering');
    });
  });

  describe('GET /api/groups', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/groups');
      expect(res.status).toBe(401);
    });

    it('returns list of groups with member count', async () => {
      mockAdminAuth();
      mockPrisma.group.findMany.mockResolvedValue([
        { id: 1, name: 'Executive Committee', _count: { members: 5 } },
      ]);

      const res = await request(app)
        .get('/api/groups')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toHaveProperty('name', 'Executive Committee');
      expect(res.body[0]).toHaveProperty('memberCount', 5);
    });
  });
});
