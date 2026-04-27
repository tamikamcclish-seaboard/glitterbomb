import type { Request, Response, NextFunction } from 'express';
import type { AuthenticatedUser } from '../types';

interface SwaClientPrincipal {
  userId: string;
  userDetails: string;
  identityProvider: string;
  userRoles: string[];
  claims?: Array<{ typ: string; val: string }>;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  // Dev bypass: when NODE_ENV=development, read X-Dev-User header
  if (process.env.NODE_ENV === 'development') {
    const devUserHeader = req.headers['x-dev-user'];
    if (devUserHeader && typeof devUserHeader === 'string') {
      try {
        const devUser = JSON.parse(devUserHeader) as { name: string; userId: string };
        req.user = { userId: devUser.userId, displayName: devUser.name };
        next();
        return;
      } catch {
        // Fall through to SWA header check
      }
    }
  }

  // Production: read SWA client principal header
  const principalHeader = req.headers['x-ms-client-principal'];
  if (!principalHeader || typeof principalHeader !== 'string') {
    res.status(401).json({ error: 'unauthorized', message: 'No authentication principal found.' });
    return;
  }

  try {
    const decoded = Buffer.from(principalHeader, 'base64').toString('utf-8');
    const principal = JSON.parse(decoded) as SwaClientPrincipal;

    if (!principal.userId || !principal.userDetails) {
      res.status(401).json({ error: 'unauthorized', message: 'Invalid authentication principal.' });
      return;
    }

    req.user = {
      userId: principal.userId,
      displayName: principal.userDetails,
    };
    next();
  } catch {
    res.status(401).json({ error: 'unauthorized', message: 'Malformed authentication principal.' });
  }
}
