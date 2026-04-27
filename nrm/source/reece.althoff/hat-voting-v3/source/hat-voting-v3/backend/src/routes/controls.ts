import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware';
import { setSetting } from '../db/queries';
import { broadcastState, broadcastWinnersAnnounced } from '../socket/broadcast';
import type { VotingMode } from '../types';

const router = Router();

const VALID_VOTING_MODES: VotingMode[] = ['cant_self_vote', 'drawn_cant_vote', 'free_vote'];

// All controls require authentication and admin privileges
router.use(requireAuth, requireAdmin);

// POST /api/controls/voting/open
router.post('/voting/open', (_req, res) => {
  setSetting('voting_open', '1');
  broadcastState();
  res.json({ ok: true });
});

// POST /api/controls/voting/close
router.post('/voting/close', (_req, res) => {
  setSetting('voting_open', '0');
  broadcastState();
  res.json({ ok: true });
});

// POST /api/controls/voting/announce
router.post('/voting/announce', (_req, res) => {
  setSetting('winners_announced', '1');
  broadcastState();
  broadcastWinnersAnnounced();
  res.json({ ok: true });
});

// POST /api/controls/voting/hide
router.post('/voting/hide', (_req, res) => {
  setSetting('winners_announced', '0');
  broadcastState();
  res.json({ ok: true });
});

// PUT /api/controls/voting/mode
router.put('/voting/mode', (req, res) => {
  const { mode } = req.body as { mode: unknown };
  if (!VALID_VOTING_MODES.includes(mode as VotingMode)) {
    res.status(400).json({ error: `mode must be one of: ${VALID_VOTING_MODES.join(', ')}` });
    return;
  }
  setSetting('voting_mode', mode as string);
  broadcastState();
  res.json({ ok: true });
});

// PUT /api/controls/settings/exclude-previous-winners
router.put('/settings/exclude-previous-winners', (req, res) => {
  const { enabled } = req.body as { enabled: unknown };
  if (typeof enabled !== 'boolean') {
    res.status(400).json({ error: 'enabled must be a boolean' });
    return;
  }
  setSetting('exclude_previous_winners', enabled ? '1' : '0');
  broadcastState();
  res.json({ ok: true });
});

// PUT /api/controls/settings/week
router.put('/settings/week', (req, res) => {
  const { week } = req.body as { week: unknown };
  if (typeof week !== 'number' || !Number.isInteger(week) || week < 1) {
    res.status(400).json({ error: 'week must be a positive integer' });
    return;
  }
  setSetting('current_week', String(week));
  broadcastState();
  res.json({ ok: true });
});

export default router;
