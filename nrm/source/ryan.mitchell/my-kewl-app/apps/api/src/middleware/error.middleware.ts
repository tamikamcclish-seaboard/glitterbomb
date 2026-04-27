/**
 * @module middleware/error
 * @description Centralized Express error-handling middleware.
 * Catches both {@link AppError} instances (known application errors) and
 * unexpected errors, formatting them into the standard {@link ApiError} shape
 * with correlation IDs for traceability.
 */
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors.js';
import logger from '../utils/logger.js';

/**
 * Express error-handling middleware. Must be registered **last** in the
 * middleware chain (after all routes).
 *
 * @param err - The thrown error
 * @param req - Express request (used for `correlationId`)
 * @param res - Express response
 * @param _next - Express next function (required signature for error middleware)
 */
export function errorMiddleware(err: Error, req: Request, res: Response, _next: NextFunction) {
  const correlationId = req.correlationId;

  if (err instanceof AppError) {
    logger.warn(
      {
        correlationId,
        statusCode: err.statusCode,
        code: err.code,
        message: err.message,
      },
      'Application error',
    );

    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
        correlationId,
      },
    });
    return;
  }

  // Unexpected error — log full details, return safe response
  logger.error(
    {
      correlationId,
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    },
    'Unhandled error',
  );

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      correlationId,
    },
  });
}
