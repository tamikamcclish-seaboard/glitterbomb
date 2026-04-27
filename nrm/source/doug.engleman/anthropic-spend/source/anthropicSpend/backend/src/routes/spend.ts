import { Router, Request, Response, NextFunction } from 'express';
import { SpendService } from '../services/SpendService.js';
import { GroupService } from '../services/GroupService.js';
import { authGuard } from '../middleware/authGuard.js';

export const spendRouter = Router();

// Validate & parse common query params
function parseSpendParams(req: Request): { start: string; end: string; tz: string } {
  const tz = (req.query.tz as string) ?? 'America/Chicago';
  const end = (req.query.end as string) ?? new Date().toISOString().split('T')[0];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  const start = (req.query.start as string) ?? startDate.toISOString().split('T')[0];
  return { start, end, tz };
}

// GET /api/spend — DailyBucket[] bucketed by tz
spendRouter.get('/', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { start, end, tz } = parseSpendParams(req);
    const buckets = await SpendService.getSpend(start, end, tz);
    res.json(buckets);
  } catch (err) {
    next(err);
  }
});

// GET /api/spend/keys — per-key spend summary
spendRouter.get('/keys', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { start, end, tz } = parseSpendParams(req);
    const [keyTotals, groups] = await Promise.all([
      SpendService.getKeySummaries(start, end, tz),
      GroupService.listGroups(),
    ]);
    const result = Object.entries(keyTotals).map(([keyId, spendUsd]) => {
      const groupId = GroupService.getAssignment(keyId);
      const group = groups.find(g => g.id === groupId) ?? null;
      return {
        id: keyId,
        displayName: null, // populated from Anthropic API key name if available
        groupId: groupId,
        groupName: group?.name ?? null,
        spendUsd,
      };
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/spend/refresh — invalidate cache + re-fetch
spendRouter.post('/refresh', authGuard, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { start, end, tz } = parseSpendParams(req);
    const buckets = await SpendService.refresh(start, end, tz);
    res.json({ buckets, refreshedAt: new Date().toISOString() });
  } catch (err) {
    next(err);
  }
});
