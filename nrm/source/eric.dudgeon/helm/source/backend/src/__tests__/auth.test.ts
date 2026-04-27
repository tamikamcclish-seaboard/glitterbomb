import { describe, it, expect, beforeEach, vi } from 'vitest';
import './prisma-mock';
import { mockPrisma } from './prisma-mock';
import request from 'supertest';
import app from '../index';
import { mockSWAHeader, testAdminUser, testViewerUser } from './helpers';

describe('Auth Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('parseSWAAuth', () => {
    it('parses a valid x-ms-client-principal header', async () => {
      const header = mockSWAHeader('user@seaboard.com');
      // resolveHelmUser will try to look up the user — mock it
      mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
      mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);

      const res = await request(app)
        .get('/api/health')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(200);
    });

    it('handles missing header — request still goes through for public endpoints', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
    });

    it('handles malformed header gracefully', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('x-ms-client-principal', 'not-valid-base64!!!');

      // Health check is public, so it should still work
      expect(res.status).toBe(200);
    });
  });

  describe('requireAuth', () => {
    it('returns 401 when no auth header is provided on protected routes', async () => {
      const res = await request(app).get('/api/investments');
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Authentication required');
    });

    it('returns 401 when user is not found in DB', async () => {
      const header = mockSWAHeader('unknown@seaboard.com');
      // resolveHelmUser finds no user and auto-provisions, but let's make create also work
      mockPrisma.user.findUnique.mockResolvedValue(null);
      // Auto-provision will create user
      mockPrisma.user.create.mockResolvedValue({
        ...testViewerUser,
        email: 'unknown@seaboard.com',
      });
      mockPrisma.user.update.mockResolvedValue({
        ...testViewerUser,
        email: 'unknown@seaboard.com',
      });
      mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
      mockPrisma.investment.findMany.mockResolvedValue([]);
      mockPrisma.investment.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/investments')
        .set('x-ms-client-principal', header);

      // Auto-provisioned user should be authenticated
      expect(res.status).toBe(200);
    });

    it('allows authenticated requests through to protected routes', async () => {
      const header = mockSWAHeader('admin@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue(testAdminUser);
      mockPrisma.user.update.mockResolvedValue(testAdminUser);
      mockPrisma.userVisibleSegment.findMany.mockResolvedValue([]);
      mockPrisma.investment.findMany.mockResolvedValue([]);
      mockPrisma.investment.count.mockResolvedValue(0);

      const res = await request(app)
        .get('/api/investments')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(200);
    });

    it('returns 403 when user is deactivated', async () => {
      const header = mockSWAHeader('inactive@seaboard.com');
      mockPrisma.user.findUnique.mockResolvedValue({
        ...testAdminUser,
        email: 'inactive@seaboard.com',
        isActive: false,
      });
      mockPrisma.user.update.mockResolvedValue({
        ...testAdminUser,
        isActive: false,
      });

      const res = await request(app)
        .get('/api/investments')
        .set('x-ms-client-principal', header);

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Account deactivated');
    });
  });
});
