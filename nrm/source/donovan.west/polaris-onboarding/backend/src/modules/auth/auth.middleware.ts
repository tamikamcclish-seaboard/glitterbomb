/**
 * @module auth-middleware
 * Express middleware that reads the x-ms-client-principal header injected by
 * Azure Static Web Apps (or the SWA CLI emulator) and checks the allowed_users table.
 */
import { Request, Response, NextFunction } from 'express';
import type { DbAdapter } from '../../db/db-adapter.js';
import { logger } from '../../utils/logger.js';

/** Extend Express Request to carry authenticated user info. */
declare global {
  namespace Express {
    interface Request {
      user?: {
        email: string;
        name: string;
      };
    }
  }
}

/** Shape of the decoded x-ms-client-principal payload. */
interface ClientPrincipal {
  identityProvider: string;
  userId: string;
  userDetails: string;
  userRoles: string[];
  claims?: { typ: string; val: string }[];
}

/**
 * Creates middleware that decodes the SWA client principal header,
 * verifies the user is in the allowed_users table, and attaches req.user.
 */
export function createAuthMiddleware(db: DbAdapter) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    let header = req.headers['x-ms-client-principal'] as string | undefined;

    // Fallback: accept frontend-provided principal when SWA doesn't forward the header
    if (!header) {
      header = req.headers['x-swa-principal-fallback'] as string | undefined;
      if (header) {
        logger.debug('Using fallback principal from frontend header', { module: 'auth' });
      }
    }

    // Dev bypass: synthesize a client principal when running locally
    if (!header && process.env.NODE_ENV !== 'production') {
      const devPrincipal: ClientPrincipal = {
        identityProvider: 'aad',
        userId: 'dev-user',
        userDetails: 'stace.scoles@seaboardfoods.com',
        userRoles: ['authenticated', 'anonymous'],
        claims: [
          { typ: 'name', val: 'Stace Scoles' },
          { typ: 'preferred_username', val: 'stace.scoles@seaboardfoods.com' },
        ],
      };
      header = Buffer.from(JSON.stringify(devPrincipal)).toString('base64');
      logger.debug('Dev auth bypass — injecting client principal', { module: 'auth' });
    }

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

    // Extract email and name from claims or userDetails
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

    // Restrict access to @seaboard* email addresses
    if (!/@seaboard/i.test(email)) {
      logger.warn('Access denied — email domain not permitted', { email, module: 'auth' });
      res.status(403).json({ code: 'FORBIDDEN', message: 'You are not authorized to use this application' });
      return;
    }

    // Check allowed_users table
    const allowed = await db.queryOne(
      'SELECT id FROM allowed_users WHERE LOWER(email) = LOWER(?)',
      [email]
    );

    if (!allowed) {
      logger.warn('Access denied — user not in allowed_users', { email, module: 'auth' });
      res.status(403).json({ code: 'FORBIDDEN', message: 'You are not authorized to use this application' });
      return;
    }

    req.user = { email, name };

    logger.debug('Authenticated via SWA client principal', {
      email,
      identityProvider: principal.identityProvider,
      module: 'auth',
    });

    next();
  };
}
