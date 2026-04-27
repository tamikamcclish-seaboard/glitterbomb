/**
 * @module request-logger-middleware
 * Attaches correlation IDs and logs request lifecycle.
 */
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';

export function requestLoggerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const correlationId =
    (req.headers['x-correlation-id'] as string) || uuidv4();

  (req as any).correlationId = correlationId;
  res.setHeader('x-correlation-id', correlationId);

  const start = Date.now();

  logger.info(`${req.method} ${req.path}`, {
    module: 'request-logger',
    correlationId,
  });

  res.on('finish', () => {
    const durationMs = Date.now() - start;
    logger.info(`${req.method} ${req.path} ${res.statusCode} ${durationMs}ms`, {
      module: 'request-logger',
      correlationId,
      statusCode: res.statusCode,
      durationMs,
    });
  });

  next();
}
