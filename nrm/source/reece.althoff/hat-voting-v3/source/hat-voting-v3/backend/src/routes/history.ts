import { Router } from 'express';
import { requireAuth } from '../middleware';
import { getHistory } from '../db/queries';

const router = Router();

// GET /api/history
router.get('/', requireAuth, (_req, res) => {
  const history = getHistory();
  res.json(history);
});

export default router;
