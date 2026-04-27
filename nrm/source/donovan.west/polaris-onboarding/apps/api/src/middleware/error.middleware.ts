/**
 * @module error-middleware
 * Global error handling middleware with safe error envelope.
 */
import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger.js';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: { field: string; message: string }[]
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorMiddleware(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const correlationId = (req as any).correlationId || 'unknown';

  if (err instanceof AppError) {
    logger.warn('Application error', {
      module: 'error-middleware',
      correlationId,
      code: err.code,
      message: err.message,
      statusCode: err.statusCode,
    });
    res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      traceId: correlationId,
      details: err.details,
    });
  } else {
    logger.error('Unhandled error', {
      module: 'error-middleware',
      correlationId,
      message: err.message,
      stack: err.stack,
    });
    res.status(500).json({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      traceId: correlationId,
    });
  }
}
