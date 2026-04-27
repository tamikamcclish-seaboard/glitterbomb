import type { Request, Response, NextFunction } from 'express';
import { isSuperUser } from '../db/queries';

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  // Check super user status directly — sessions don't persist cross-origin
  if (req.user && isSuperUser(req.user.displayName)) {
    next();
    return;
  }
  // Dev bypass: allows E2E test helpers to call admin endpoints without a real session.
  if (process.env.NODE_ENV === 'development' && req.headers['x-dev-admin'] === 'true') {
    next();
    return;
  }
  res.status(403).json({ error: 'forbidden', message: 'Admin access required.' });
}