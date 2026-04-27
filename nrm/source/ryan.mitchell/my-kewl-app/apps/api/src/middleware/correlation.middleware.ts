/**
 * @module middleware/correlation
 * @description Assigns a unique correlation ID to every incoming request.
 * If the client sends an `X-Correlation-ID` header, that value is reused;
 * otherwise a new UUID v4 is generated. The ID is attached to `req.correlationId`
 * for downstream logging and error responses.
 */
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

declare global {
  namespace Express {
    interface Request {
      correlationId: string;
      userId?: string;
    }
  }
}

export function correlationMiddleware(req: Request, _res: Response, next: NextFunction) {
  req.correlationId = (req.headers['x-correlation-id'] as string) || uuidv4();
  next();
}
