import { Router, Request, Response, NextFunction } from 'express';
import { GroupService } from '../services/GroupService.js';
import { authGuard } from '../middleware/authGuard.js';

export const keysRouter = Router();

// GET /api/keys â€” list all known keys with assignments
keysRouter.get('/', authGuard, (_req: Request, res: Response, next: NextFunction) => {
  try {
    const groups = GroupService.listGroups();
    // Return empty array if no data yet â€” frontend requests /api/spend/keys for the enriched version
    res.json({ keys: [], groups });
  } catch (err) { next(err); }
});

// PATCH /api/keys/:id/group
keysRouter.patch('/:id/group', authGuard, (req: Request, res: Response, next: NextFunction) => {
  try {
    const { groupId } = req.body as { groupId?: string | null };
    if (groupId === undefined) {
      return void res.status(400).json({ error: 'groupId is required (use null to unassign)', code: 'MISSING_GROUP_ID' });
    }
    GroupService.assignKey(String(req.params.id), groupId ?? null);
    res.status(204).send();
  } catch (err) { next(err); }
});

