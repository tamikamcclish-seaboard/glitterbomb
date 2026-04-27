import { Router } from 'express';
import { getAppState } from '../db/queries';
import { requireAuth } from '../middleware';

const router = Router();

router.get('/', requireAuth, (_req, res) => {
  res.json(getAppState());
});

export default router;
