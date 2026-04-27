import { Router } from 'express';
import { getDb } from '../db/setup';
import { requireAuth, requireAdmin } from '../middleware';
import { broadcastState } from '../socket/broadcast';
import type { Participant } from '../types';

const router = Router();

function parsePositiveInt(value: string): number | null {
  const n = parseInt(value, 10);
  return Number.isInteger(n) && n > 0 && String(n) === value ? n : null;
}

// GET /api/participants
router.get('/', requireAuth, requireAdmin, (_req, res) => {
  const participants = getDb()
    .prepare('SELECT * FROM participants ORDER BY name ASC')
    .all() as Participant[];
  res.json(participants);
});

// POST /api/participants
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const { name, email, entraId } = req.body as { name?: unknown; email?: unknown; entraId?: unknown };

  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
    res.status(400).json({ error: 'bad_request', message: 'name must be a non-empty string of 1-100 characters.' });
    return;
  }

  const trimmedName = name.trim();
  const trimmedEmail = typeof email === 'string' && email.trim().length > 0 ? email.trim().toLowerCase() : null;
  const resolvedEntraId = typeof entraId === 'string' && entraId.trim().length > 0
    ? entraId.trim()
    : 'manual-' + Date.now();

  const db = getDb();

  // Check for duplicate name
  const existing = db
    .prepare('SELECT id FROM participants WHERE LOWER(name) = LOWER(?)')
    .get(trimmedName) as { id: number } | undefined;

  if (existing) {
    res.status(409).json({ error: 'name_taken' });
    return;
  }

  // Check for duplicate email (if provided)
  if (trimmedEmail) {
    const emailConflict = db
      .prepare('SELECT id FROM participants WHERE LOWER(email) = LOWER(?)')
      .get(trimmedEmail) as { id: number } | undefined;

    if (emailConflict) {
      res.status(409).json({ error: 'email_taken' });
      return;
    }
  }

  // Check for duplicate entraId (prevents double-adding an AD user)
  if (typeof entraId === 'string' && entraId.trim().length > 0) {
    const entraConflict = db
      .prepare('SELECT id FROM participants WHERE entra_id = ?')
      .get(resolvedEntraId) as { id: number } | undefined;

    if (entraConflict) {
      res.status(409).json({ error: 'already_exists' });
      return;
    }
  }

  const result = db
    .prepare('INSERT INTO participants (entra_id, name, email, in_hat, manual_previous_winner) VALUES (?, ?, ?, 1, 0)')
    .run(resolvedEntraId, trimmedName, trimmedEmail);

  const newParticipant = db
    .prepare('SELECT * FROM participants WHERE id = ?')
    .get(result.lastInsertRowid) as Participant;

  broadcastState();
  res.status(201).json(newParticipant);
});

// POST /api/participants/clear-hat
router.post('/clear-hat', requireAuth, requireAdmin, (_req, res) => {
  getDb().prepare('UPDATE participants SET in_hat = 0').run();
  broadcastState();
  res.json({ ok: true });
});

// DELETE /api/participants/:id
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'bad_request', message: 'id must be a positive integer.' });
    return;
  }

  const db = getDb();
  const participant = db
    .prepare('SELECT * FROM participants WHERE id = ?')
    .get(id) as Participant | undefined;

  if (!participant) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  db.transaction(() => {
    db.prepare('DELETE FROM votes WHERE voter_name = ? OR voted_for_name = ?').run(participant.name, participant.name);
    db.prepare('DELETE FROM drawn WHERE participant_name = ?').run(participant.name);
    db.prepare('DELETE FROM participants WHERE id = ?').run(id);
  })();

  broadcastState();
  res.json({ ok: true });
});

// PUT /api/participants/:id/return-to-hat
router.put('/:id/return-to-hat', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'bad_request', message: 'id must be a positive integer.' });
    return;
  }

  const db = getDb();
  const participant = db
    .prepare('SELECT * FROM participants WHERE id = ?')
    .get(id) as Participant | undefined;

  if (!participant) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  db.transaction(() => {
    db.prepare('DELETE FROM drawn WHERE participant_name = ?').run(participant.name);
    db.prepare('UPDATE participants SET in_hat = 1 WHERE id = ?').run(id);
  })();

  const updated = db.prepare('SELECT * FROM participants WHERE id = ?').get(id) as Participant;
  broadcastState();
  res.json(updated);
});

// PUT /api/participants/:id/mark-previous-winner
router.put('/:id/mark-previous-winner', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'bad_request', message: 'id must be a positive integer.' });
    return;
  }

  const db = getDb();
  const participant = db
    .prepare('SELECT * FROM participants WHERE id = ?')
    .get(id) as Participant | undefined;

  if (!participant) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  db.prepare('UPDATE participants SET manual_previous_winner = 1 WHERE id = ?').run(id);

  const updated = db.prepare('SELECT * FROM participants WHERE id = ?').get(id) as Participant;
  broadcastState();
  res.json(updated);
});

// PUT /api/participants/:id/unmark-previous-winner
router.put('/:id/unmark-previous-winner', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'bad_request', message: 'id must be a positive integer.' });
    return;
  }

  const db = getDb();
  const participant = db
    .prepare('SELECT * FROM participants WHERE id = ?')
    .get(id) as Participant | undefined;

  if (!participant) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  db.prepare('UPDATE participants SET manual_previous_winner = 0 WHERE id = ?').run(id);

  const updated = db.prepare('SELECT * FROM participants WHERE id = ?').get(id) as Participant;
  broadcastState();
  res.json(updated);
});

export default router;
