import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser, testRequestorUser } from './helpers';

describe('Role Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
  });

  describe('requireAdmin', () => {
    it('allows admin users', async () => {
      const header = mockSWAHeader('admin@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
      mockPrisma.user.update.mockResolvedValue(testAdminUser);
      // Settings users endpoint requires admin
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/settings/users')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(200);
    });

    it('allows systemAdmin users (even if role is not ADMIN)', async () => {
      const systemAdminUser = {
        ...testRequestorUser,
        systemAdmin: true,
        email: 'sysadmin@seaboard.com',
      };
      const header = mockSWAHeader('sysadmin@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue(systemAdminUser);
      mockPrisma.user.update.mockResolvedValue(systemAdminUser);
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/settings/users')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(200);
    });

    it('blocks viewer users from admin routes', async () => {
      const header = mockSWAHeader('viewer@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue(testViewerUser);
      mockPrisma.user.update.mockResolvedValue(testViewerUser);

      const res = await request(app)
        .get('/api/settings/users')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Admin access required');
    });

    it('blocks requestor users from admin routes', async () => {
      const header = mockSWAHeader('requestor@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue(testRequestorUser);
      mockPrisma.user.update.mockResolvedValue(testRequestorUser);

      const res = await request(app)
        .get('/api/settings/users')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(403);
    });
  });

  describe('requireRole', () => {
    it('systemAdmin bypasses role checks', async () => {
      // Force-approve requires ADMIN via requireAdmin
      const systemAdminUser = {
        ...testViewerUser,
        systemAdmin: true,
        email: 'bypass@seaboard.com',
      };
      const header = mockSWAHeader('bypass@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue(systemAdminUser);
      mockPrisma.user.update.mockResolvedValue(systemAdminUser);

      // Try accessing admin settings — should succeed due to systemAdmin
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/settings/users')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(200);
    });

    it('blocks non-privileged users from finance-restricted endpoints (budget create)', async () => {
      const header = mockSWAHeader('viewer@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue(testViewerUser);
      mockPrisma.user.update.mockResolvedValue(testViewerUser);

      const res = await request(app)
        .post('/api/budgets')
        .set('x-ms-client-principal', header)
        .send({ name: 'Test Budget', segmentId: 1, fiscalYear: 2026, totalAmount: 100000 });

      expect(res.status).toBe(403);
    });
  });
});
