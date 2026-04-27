import { Request, Response, NextFunction } from 'express';

/**
 * Valid HELM roles (matches Prisma schema).
 */
export type HelmRole = 'ADMIN' | 'FINANCE' | 'APPROVER' | 'REQUESTOR' | 'VIEWER';

/**
 * Middleware factory: require the authenticated user to have one of the specified roles.
 * Must be used AFTER requireAuth middleware.
 *
 * Usage:
 *   router.get('/admin-only', requireAuth, requireRole('ADMIN'), handler)
 *   router.post('/finance-or-admin', requireAuth, requireRole('ADMIN', 'FINANCE'), handler)
 */
export function requireRole(...allowedRoles: HelmRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.helmUser;
    if (!user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    // System admins bypass role checks
    if (user.systemAdmin) {
      next();
      return;
    }

    if (!allowedRoles.includes(user.role as HelmRole)) {
      res.status(403).json({
        error: 'Insufficient permissions',
        required: allowedRoles,
        current: user.role,
      });
      return;
    }

    next();
  };
}

/**
 * Require the user to be an admin (either by role or systemAdmin flag).
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const user = req.helmUser;
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  if (user.role !== 'ADMIN' && !user.systemAdmin) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}
