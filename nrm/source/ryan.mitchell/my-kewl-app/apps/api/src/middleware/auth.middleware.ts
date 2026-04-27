/**
 * @module middleware/auth
 * @description Entra ID (Azure AD) JWT authentication middleware.
 * Validates Bearer tokens against the tenant's JWKS endpoint and
 * enforces single-user access via the `ALLOWED_USER_OID` config.
 *
 * In development, when `DEV_AUTH_BYPASS=true`, the middleware skips
 * token validation and assigns the configured user OID directly.
 */
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import jwksRsa from 'jwks-rsa';
import { getConfig } from '../utils/config.js';
import { AppError } from '../utils/errors.js';
import logger from '../utils/logger.js';

const jwksClient = jwksRsa({
  jwksUri: '', // Initialized lazily
  cache: true,
  cacheMaxAge: 600000, // 10 minutes
  rateLimit: true,
});

let clientInitialized = false;

function getJwksClient() {
  if (!clientInitialized) {
    const config = getConfig();
    (jwksClient as unknown as { jwksUri: string }).jwksUri =
      `https://login.microsoftonline.com/${config.AZURE_AD_TENANT_ID}/discovery/v2.0/keys`;
    clientInitialized = true;
  }
  return jwksClient;
}

function getSigningKey(header: jwt.JwtHeader): Promise<string> {
  return new Promise((resolve, reject) => {
    getJwksClient().getSigningKey(header.kid, (err, key) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(key!.getPublicKey());
    });
  });
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const config = getConfig();

    // Dev-only auth bypass
    if (config.DEV_AUTH_BYPASS && config.NODE_ENV === 'development') {
      req.userId = config.ALLOWED_USER_OID;
      next();
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw AppError.unauthorized('Missing or invalid Authorization header');
    }

    const token = authHeader.slice(7);

    // Decode header to get kid for JWKS lookup
    const decoded = jwt.decode(token, { complete: true });
    if (!decoded) {
      throw AppError.unauthorized('Invalid token');
    }

    const signingKey = await getSigningKey(decoded.header);

    const payload = jwt.verify(token, signingKey, {
      issuer: `https://login.microsoftonline.com/${config.AZURE_AD_TENANT_ID}/v2.0`,
      audience: config.AZURE_AD_CLIENT_ID,
      algorithms: ['RS256'],
    }) as jwt.JwtPayload;

    // Single-user gate: only the allowed user OID can proceed
    if (payload.oid !== config.ALLOWED_USER_OID) {
      logger.warn(
        {
          correlationId: req.correlationId,
          attemptedOid: payload.oid,
        },
        'Forbidden: user OID does not match allowed user',
      );
      throw AppError.forbidden();
    }

    req.userId = payload.oid;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    logger.error(
      { correlationId: req.correlationId, error: (error as Error).message },
      'Auth middleware error',
    );
    next(AppError.unauthorized('Authentication failed'));
  }
}
