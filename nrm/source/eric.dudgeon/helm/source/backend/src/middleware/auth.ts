import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface SWAClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims: Array<{ typ: string; val: string }>;
}

declare global {
  namespace Express {
    interface Request {
      swaUser?: SWAClientPrincipal | null;
      helmUser?: {
        id: number;
        email: string;
        firstName: string;
        lastName: string;
        role: string;
        segmentId: number | null;
        departmentId: number | null;
        isActive: boolean;
        systemAdmin: boolean;
        investmentAdmin: boolean;
      } | null;
    }
  }
}

/**
 * Parse X-MS-CLIENT-PRINCIPAL header from SWA.
 */
export function parseSWAAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers['x-ms-client-principal'] as string | undefined;
  if (header) {
    try {
      const decoded = Buffer.from(header, 'base64').toString('utf-8');
      req.swaUser = JSON.parse(decoded);
    } catch {
      req.swaUser = null;
    }
  } else {
    req.swaUser = null;
  }
  next();
}

/**
 * Resolve SWA principal to a HELM User record.
 * Looks up by email (from userDetails claim).
 * If not found and this is a first login, auto-provisions with viewer role.
 */
export async function resolveHelmUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
  if (!req.swaUser) {
    req.helmUser = null;
    next();
    return;
  }

  const email = req.swaUser.userDetails?.toLowerCase();
  if (!email) {
    req.helmUser = null;
    next();
    return;
  }

  try {
    let user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        segmentId: true,
        departmentId: true,
        isActive: true,
        systemAdmin: true,
        investmentAdmin: true,
      },
    });

    if (!user) {
      // Auto-provision: extract name from claims or email
      const claims = req.swaUser.claims || [];
      const givenName = claims.find(c => c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname')?.val
        || claims.find(c => c.typ === 'name')?.val?.split(' ')[0]
        || email.split('@')[0];
      const surname = claims.find(c => c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname')?.val
        || claims.find(c => c.typ === 'name')?.val?.split(' ').slice(1).join(' ')
        || '';

      user = await prisma.user.create({
        data: {
          email,
          firstName: givenName,
          lastName: surname || 'User',
          role: 'VIEWER',
          isActive: true,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          segmentId: true,
          departmentId: true,
          isActive: true,
          systemAdmin: true,
          investmentAdmin: true,
        },
      });
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    req.helmUser = user;
  } catch (err) {
    console.error('Failed to resolve HELM user:', err);
    req.helmUser = null;
  }

  next();
}

/**
 * Require authenticated + resolved HELM user. Returns 401 if missing.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.helmUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (!req.helmUser.isActive) {
    res.status(403).json({ error: 'Account deactivated' });
    return;
  }
  next();
}
