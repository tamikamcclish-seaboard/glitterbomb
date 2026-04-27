import { Router } from 'express';
import { getDb } from '../db/setup';
import { getSettings } from '../db/queries';
import { requireAuth } from '../middleware';
import { broadcastTally } from '../socket/broadcast';

const router = Router();

export function computeTally(): { tally: Record<string, Record<string, number>>; participation: { voted: number; eligible: number } } {
  const db = getDb();

  const rows = db.prepare(`
    SELECT c.name as category_name, v.voted_for_name, COUNT(*) as cnt
    FROM votes v
    JOIN categories c ON c.id = v.category_id
    GROUP BY v.category_id, v.voted_for_name
  `).all() as { category_name: string; voted_for_name: string; cnt: number }[];

  const tally: Record<string, Record<string, number>> = {};
  for (const row of rows) {
    if (!tally[row.category_name]) tally[row.category_name] = {};
    tally[row.category_name]![row.voted_for_name] = row.cnt;
  }

  const votedCount = (db.prepare('SELECT COUNT(DISTINCT voter_name) as c FROM votes').get() as { c: number }).c;
  const eligibleCount = (db.prepare('SELECT COUNT(*) as c FROM drawn').get() as { c: number }).c;

  return { tally, participation: { voted: votedCount, eligible: eligibleCount } };
}

// POST /api/vote
router.post('/', requireAuth, (req, res) => {
  const settings = getSettings();

  if (!settings.voting_open) {
    res.status(409).json({ error: 'voting_closed', message: 'Voting is not open.' });
    return;
  }

  const { category_id, voted_for_name } = req.body as { category_id: unknown; voted_for_name: unknown };

  if (typeof category_id !== 'number' || !voted_for_name || typeof voted_for_name !== 'string') {
    res.status(400).json({ error: 'invalid_input', message: 'category_id (number) and voted_for_name (string) are required.' });
    return;
  }

  const db = getDb();
  const voter_name = req.user!.displayName;

  // Validate category exists
  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(category_id) as { id: number } | undefined;
  if (!category) {
    res.status(404).json({ error: 'category_not_found', message: 'Category not found.' });
    return;
  }

  // All modes require voted_for_name to be a drawn participant (F12)
  const drawnTarget = db.prepare('SELECT id FROM drawn WHERE participant_name = ?').get(voted_for_name);
  if (!drawnTarget) {
    res.status(400).json({ error: 'invalid_vote_target', message: 'voted_for_name must be a drawn participant.' });
    return;
  }

  const mode = settings.voting_mode;

  // cant_self_vote: voter cannot vote for themselves (F15)
  if (mode === 'cant_self_vote') {
    if (voter_name === voted_for_name) {
      res.status(400).json({ error: 'self_vote_not_allowed', message: 'You cannot vote for yourself.' });
      return;
    }
  }

  // drawn_cant_vote: drawn participants cannot vote at all (F16)
  if (mode === 'drawn_cant_vote') {
    const voterDrawn = db.prepare('SELECT id FROM drawn WHERE participant_name = ?').get(voter_name);
    if (voterDrawn) {
      res.status(403).json({ error: 'drawn_cannot_vote', message: 'Drawn participants cannot vote.' });
      return;
    }
  }

  try {
    db.prepare('INSERT INTO votes (category_id, voter_name, voted_for_name) VALUES (?, ?, ?)')
      .run(category_id, voter_name, voted_for_name);
  } catch (err: unknown) {
    // UNIQUE constraint violation — already voted in this category
    if (err instanceof Error && err.message.includes('UNIQUE constraint failed')) {
      res.status(409).json({ error: 'already_voted', message: 'You have already voted in this category.' });
      return;
    }
    throw err;
  }

  const { tally, participation } = computeTally();
  broadcastTally(tally, participation);

  res.status(201).json({ ok: true });
});

export default router;
