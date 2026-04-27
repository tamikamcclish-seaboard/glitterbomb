import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser } from './helpers';

describe('Settings Routes', () => {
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

  describe('GET /api/settings/users', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/settings/users');
      expect(res.status).toBe(401);
    });

    it('returns 403 for non-admin', async () => {
      mockViewerAuth();

      const res = await request(app)
        .get('/api/settings/users')
        .set('x-ms-client-principal', viewerHeader);

      expect(res.status).toBe(403);
    });

    it('returns paginated user list for admin', async () => {
      mockAdminAuth();
      mockPrisma.user.findMany.mockResolvedValue([
        {
          id: 1,
          email: 'admin@seaboard.com',
          firstName: 'Test',
          lastName: 'Admin',
          role: 'ADMIN',
          isActive: true,
          systemAdmin: true,
          segment: null,
          department: null,
        },
      ]);
      mockPrisma.user.count.mockResolvedValue(1);

      const res = await request(app)
        .get('/api/settings/users')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination.total).toBe(1);
    });

    it('supports search parameter', async () => {
      mockAdminAuth();
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/settings/users?search=admin')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(0);
    });

    it('supports role filter', async () => {
      mockAdminAuth();
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/settings/users?role=ADMIN')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
    });
  });

  describe('POST /api/settings/users', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app)
        .post('/api/settings/users')
        .send({ email: 'new@seaboard.com', firstName: 'New', lastName: 'User', role: 'VIEWER' });
      expect(res.status).toBe(401);
    });

    it('returns 403 for non-admin', async () => {
      mockViewerAuth();

      const res = await request(app)
        .post('/api/settings/users')
        .set('x-ms-client-principal', viewerHeader)
        .send({ email: 'new@seaboard.com', firstName: 'New', lastName: 'User', role: 'VIEWER' });

      expect(res.status).toBe(403);
    });

    it('creates a new user as admin', async () => {
      mockAdminAuth();
      mockPrisma.user.findUnique
        .mockResolvedValueOnce(testAdminUser)  // resolveHelmUser
        .mockResolvedValueOnce(null);          // check existing user before create
      mockPrisma.user.create.mockResolvedValue({
        id: 5,
        email: 'new@seaboard.com',
        firstName: 'New',
        lastName: 'User',
        role: 'VIEWER',
        isActive: true,
      });
      mockPrisma.auditLog.create.mockResolvedValue({});

      const res = await request(app)
        .post('/api/settings/users')
        .set('x-ms-client-principal', adminHeader)
        .send({ email: 'new@seaboard.com', firstName: 'New', lastName: 'User', role: 'VIEWER' });

      expect(res.status).toBe(201);
    });

    it('returns 400 when required fields are missing', async () => {
      mockAdminAuth();

      const res = await request(app)
        .post('/api/settings/users')
        .set('x-ms-client-principal', adminHeader)
        .send({ email: 'incomplete@seaboard.com' });

      expect(res.status).toBe(400);
    });

    it('returns 409 when email already exists', async () => {
      mockAdminAuth();
      // After auth user lookup, the check for existing finds a duplicate
      mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);

      const res = await request(app)
        .post('/api/settings/users')
        .set('x-ms-client-principal', adminHeader)
        .send({ email: 'admin@seaboard.com', firstName: 'Dup', lastName: 'User', role: 'VIEWER' });

      expect(res.status).toBe(409);
    });
  });

  describe('PUT /api/settings/users/:id', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app)
        .put('/api/settings/users/1')
        .send({ firstName: 'Updated' });
      expect(res.status).toBe(401);
    });

    it('returns 403 for non-admin', async () => {
      mockViewerAuth();

      const res = await request(app)
        .put('/api/settings/users/1')
        .set('x-ms-client-principal', viewerHeader)
        .send({ firstName: 'Updated' });

      expect(res.status).toBe(403);
    });

    it('updates user as admin', async () => {
      mockAdminAuth();
      mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
      mockPrisma.user.update.mockResolvedValue({
        ...testAdminUser,
        firstName: 'Updated',
      });
      mockPrisma.auditLog.create.mockResolvedValue({});

      const res = await request(app)
        .put('/api/settings/users/1')
        .set('x-ms-client-principal', adminHeader)
        .send({ firstName: 'Updated' });

      expect(res.status).toBe(200);
    });

    it('returns 400 for invalid user ID', async () => {
      mockAdminAuth();

      const res = await request(app)
        .put('/api/settings/users/abc')
        .set('x-ms-client-principal', adminHeader)
        .send({ firstName: 'Updated' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/settings/audit-log', () => {
    it('returns 401 without auth', async () => {
      const res = await request(app).get('/api/settings/audit-log');
      expect(res.status).toBe(401);
    });

    it('returns 403 for non-admin', async () => {
      mockViewerAuth();

      const res = await request(app)
        .get('/api/settings/audit-log')
        .set('x-ms-client-principal', viewerHeader);

      expect(res.status).toBe(403);
    });

    it('returns paginated audit entries for admin', async () => {
      mockAdminAuth();
      mockPrisma.auditLog.findMany.mockResolvedValue([
        {
          id: 1,
          action: 'CREATE',
          entityType: 'User',
          entityId: 5,
          createdAt: new Date(),
          user: { id: 1, firstName: 'Test', lastName: 'Admin' },
        },
      ]);
      mockPrisma.auditLog.count.mockResolvedValue(1);

      const res = await request(app)
        .get('/api/settings/audit-log')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.pagination.total).toBe(1);
    });

    it('supports action filter', async () => {
      mockAdminAuth();
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/settings/audit-log?action=CREATE')
        .set('x-ms-client-principal', adminHeader);

      expect(res.status).toBe(200);
    });
  });
});
