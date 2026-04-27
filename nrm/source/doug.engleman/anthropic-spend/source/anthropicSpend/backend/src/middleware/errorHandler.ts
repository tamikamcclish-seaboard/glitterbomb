import { Request, Response, NextFunction } from 'express';
import { AuthError, AnthropicApiError, GroupError } from '../types/index.js';
import { sanitize } from './sanitize.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AuthError) {
    const safeMessage = sanitize(err.message);
    res.status(401).json({ error: safeMessage, code: err.code });
    return;
  }

  if (err instanceof AnthropicApiError) {
    const safeMessage = sanitize(err.message);
    const status = err.status ?? 500;
    res.status(status).json({ error: safeMessage, code: err.code });
    return;
  }

  if (err instanceof GroupError) {
    const safeMessage = sanitize(err.message);
    res.status(400).json({ error: safeMessage, code: err.code });
    return;
  }

  if (err instanceof Error) {
    const safeMessage = sanitize(err.message);
    console.error(sanitize(`[errorHandler] Unhandled error: ${err.message}`));
    res.status(500).json({ error: safeMessage, code: 'INTERNAL_ERROR' });
    return;
  }

  res.status(500).json({ error: 'An unexpected error occurred', code: 'INTERNAL_ERROR' });
}
