import { Router } from 'express';
import { getDb } from '../db/setup';
import { getSettings, getPreviousWinnerNames } from '../db/queries';
import { requireAuth } from '../middleware';
import { broadcastState } from '../socket/broadcast';
import type { Participant } from '../types';

const router = Router();

function getEligiblePool(excludePrevWinners: boolean): Participant[] {
  const db = getDb();
  let participants = db
    .prepare('SELECT * FROM participants WHERE in_hat = 1')
    .all() as Participant[];

  if (excludePrevWinners) {
    const prevWinners = getPreviousWinnerNames();
    participants = participants.filter(p => !prevWinners.has(p.name));
  }
  return participants;
}

function drawParticipant(participant: Participant): void {
  const db = getDb();
  const nextOrder = (
    db.prepare('SELECT COALESCE(MAX(draw_order), 0) + 1 as next FROM drawn').get() as { next: number }
  ).next;

  db.transaction(() => {
    db.prepare('INSERT INTO drawn (participant_name, draw_order) VALUES (?, ?)').run(participant.name, nextOrder);
    db.prepare('UPDATE participants SET in_hat = 0 WHERE id = ?').run(participant.id);
  })();
}

// POST /api/draw/one
router.post('/one', requireAuth, (req, res) => {
  const settings = getSettings();
  const pool = getEligiblePool(settings.exclude_previous_winners);

  if (pool.length === 0) {
    res.status(400).json({ error: 'empty_pool', message: 'No eligible participants to draw.' });
    return;
  }

  const idx = Math.floor(Math.random() * pool.length);
  const selected = pool[idx]!;
  drawParticipant(selected);
  broadcastState();
  res.json({ drawn: selected.name });
});

// POST /api/draw/all
router.post('/all', requireAuth, (req, res) => {
  const settings = getSettings();
  const pool = getEligiblePool(settings.exclude_previous_winners);

  if (pool.length === 0) {
    res.status(400).json({ error: 'empty_pool', message: 'No eligible participants to draw.' });
    return;
  }

  // Fisher-Yates shuffle
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }

  const db = getDb();
  const startOrder = (
    db.prepare('SELECT COALESCE(MAX(draw_order), 0) + 1 as next FROM drawn').get() as { next: number }
  ).next;

  db.transaction(() => {
    shuffled.forEach((p, i) => {
      db.prepare('INSERT INTO drawn (participant_name, draw_order) VALUES (?, ?)').run(p.name, startOrder + i);
      db.prepare('UPDATE participants SET in_hat = 0 WHERE id = ?').run(p.id);
    });
  })();

  broadcastState();
  res.json({ drawn: shuffled.map(p => p.name) });
});

export default router;
