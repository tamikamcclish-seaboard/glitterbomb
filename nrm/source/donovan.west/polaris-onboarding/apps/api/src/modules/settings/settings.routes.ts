/**
 * @module settings-routes
 * Express routes for app-level settings (admin only).
 */
import { Router, Request, Response, NextFunction } from 'express';
import type { DbAdapter } from '../../db/db-adapter.js';
import { AppError } from '../../middleware/error.middleware.js';
import { config } from '../../utils/config.js';

export function createSettingsRouter(db: DbAdapter): Router {
  const router = Router();

  function requireAdmin(req: Request, res: Response, next: NextFunction): void {
    if (!req.user?.isAdmin) {
      res.status(403).json({ code: 'FORBIDDEN', message: 'Admin access required' });
      return;
    }
    next();
  }

  router.get('/open-access', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const row = await db.queryOne<{ value: string }>("SELECT `value` FROM app_settings WHERE `key` = 'open_access'");
      res.json({ enabled: row?.value === '1' });
    } catch (err) {
      next(err);
    }
  });

  router.put('/open-access', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { enabled } = req.body;
      if (typeof enabled !== 'boolean') {
        throw new AppError(400, 'VALIDATION_ERROR', 'enabled must be a boolean');
      }
      const upsert = config.dbEngine === 'mysql'
        ? "INSERT INTO app_settings (`key`, `value`) VALUES ('open_access', ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)"
        : "INSERT INTO app_settings (`key`, `value`) VALUES ('open_access', ?) ON CONFLICT(`key`) DO UPDATE SET `value` = excluded.`value`";
      await db.run(upsert, [enabled ? '1' : '0']);
      res.json({ enabled });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
