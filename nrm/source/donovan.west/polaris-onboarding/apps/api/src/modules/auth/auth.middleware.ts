/**
 * @module auth-middleware
 * Express middleware that reads the x-ms-client-principal header injected by
 * Azure Static Web Apps (or the SWA CLI emulator) and checks the allowed_users table.
 */
import { Request, Response, NextFunction } from 'express';
import type { DbAdapter } from '../../db/db-adapter.js';
import { logger } from '../../utils/logger.js';

declare global {
  namespace Express {
    interface Request {
      user?: {
        email: string;
        name: string;
        isAdmin: boolean;
      };
    }
  }
}

interface ClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims?: { typ: string; val: string }[];
}

export function createAuthMiddleware(db: DbAdapter) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const header = req.headers['x-ms-client-principal'] as string | undefined;

    if (!header) {
      res.status(401).json({ code: 'UNAUTHENTICATED', message: 'Not authenticated' });
      return;
    }

    let principal: ClientPrincipal;
    try {
      const decoded = Buffer.from(header, 'base64').toString('utf-8');
      principal = JSON.parse(decoded) as ClientPrincipal;
    } catch {
      res.status(401).json({ code: 'UNAUTHENTICATED', message: 'Invalid client principal' });
      return;
    }

    const email =
      principal.claims?.find((c) => c.typ === 'preferred_username')?.val ||
      principal.claims?.find((c) => c.typ === 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress')?.val ||
      principal.userDetails ||
      '';

    const name =
      principal.claims?.find((c) => c.typ === 'name')?.val ||
      principal.userDetails ||
      'Unknown';

    if (!email) {
      res.status(401).json({ code: 'UNAUTHENTICATED', message: 'No email found in identity' });
      return;
    }

    if (!/@seaboard/i.test(email)) {
      logger.warn('Access denied — email domain not permitted', { email, module: 'auth' });
      res.status(403).json({ code: 'FORBIDDEN', message: 'You are not authorized to use this application' });
      return;
    }

    const openAccess = await db.queryOne<{ value: string }>("SELECT `value` FROM app_settings WHERE `key` = 'open_access'");
    const isOpenAccess = openAccess?.value === '1';

    const allowed = await db.queryOne<{ id: number; is_admin: number }>('SELECT id, is_admin FROM allowed_users WHERE LOWER(email) = LOWER(?)', [email]);

    if (!allowed && !isOpenAccess) {
      logger.warn('Access denied — user not in allowed_users', { email, module: 'auth' });
      res.status(403).json({ code: 'FORBIDDEN', message: 'You are not authorized to use this application' });
      return;
    }

    req.user = { email, name, isAdmin: allowed?.is_admin === 1 };

    logger.debug('Authenticated via SWA client principal', {
      email,
      identityProvider: principal.identityProvider,
      module: 'auth',
    });

    next();
  };
}
