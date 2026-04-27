/**
 * @module utils/errors
 * @description Application-level error class hierarchy.
 * {@link AppError} is the base class for all known errors, providing
 * HTTP status code, machine-readable error code, human message,
 * and optional field-level validation details.
 */

/**
 * Structured application error thrown by services and middleware.
 * Caught by the centralized {@link module:middleware/error errorMiddleware}
 * and serialized into the standard {@link ApiError} response shape.
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(message: string, details?: Array<{ field: string; message: string }>) {
    return new AppError(400, 'VALIDATION_ERROR', message, details);
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError(401, 'UNAUTHORIZED', message);
  }

  static forbidden(message = 'Access denied') {
    return new AppError(403, 'FORBIDDEN', message);
  }

  static notFound(message = 'Resource not found') {
    return new AppError(404, 'NOT_FOUND', message);
  }

  static internal(message = 'An unexpected error occurred') {
    return new AppError(500, 'INTERNAL_ERROR', message);
  }
}
