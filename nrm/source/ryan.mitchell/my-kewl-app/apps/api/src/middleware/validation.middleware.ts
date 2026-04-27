/**
 * @module middleware/validation
 * @description Zod-based request validation middleware.
 * Validates `body`, `query`, or `params` against a Zod schema and
 * overwrites the request property with the parsed (coerced) result.
 * On failure, passes a structured {@link AppError} with field-level details.
 */
import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

/** Which part of the request to validate. */
type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Returns Express middleware that validates the specified request property
 * against the given Zod schema.
 *
 * @param schema - Zod schema to validate against
 * @param target - Request property to validate (default: `'body'`)
 * @returns Express middleware function
 */
export function validate(schema: ZodSchema, target: ValidationTarget = 'body') {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const data = schema.parse(req[target]);
      // Replace with parsed (and coerced/defaulted) data
      (req as unknown as Record<string, unknown>)[target] = data;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        }));
        next(AppError.badRequest('Validation failed', details));
        return;
      }
      next(error);
    }
  };
}
