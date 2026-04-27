import { Request, Response, NextFunction } from 'express';
import { AuthUser } from '../types/task';

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  // Skip auth for health check
  if (req.path === '/api/health') {
    return next();
  }

  // In development, use a mock user
  if (process.env.NODE_ENV !== 'production') {
    req.user = {
      userId: 'dev-user-001',
      userDetails: 'Alice Johnson',
      identityProvider: 'aad',
      userRoles: ['authenticated', 'admin'],
    };
    return next();
  }

  const principalHeader = req.headers['x-ms-client-principal'] as string | undefined;

  if (!principalHeader) {
    res.status(401).json({ error: 'Unauthorized — no client principal header' });
    return;
  }

  try {
    const decoded = Buffer.from(principalHeader, 'base64').toString('utf-8');
    const principal = JSON.parse(decoded);

    // Extract claims
    const claims = principal.claims || [];
    const nameClaim = claims.find((c: { typ: string; val: string }) => c.typ === 'name' || c.typ === 'preferred_username');
    const emailClaim = claims.find((c: { typ: string; val: string }) => c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress');

    req.user = {
      userId: principal.userId || '',
      userDetails: nameClaim?.val || emailClaim?.val || principal.userDetails || 'Unknown',
      identityProvider: principal.identityProvider || 'aad',
      userRoles: principal.userRoles || [],
    };

    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized — invalid client principal' });
  }
}
