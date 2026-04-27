import { Router } from 'express';
import { getDb } from '../db/setup';
import { requireAuth } from '../middleware';
import type { Participant } from '../types';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const db = getDb();
  const user = req.user!;

  // Step 1: look up by entra_id (returning users)
  let participant = db
    .prepare('SELECT * FROM participants WHERE entra_id = ?')
    .get(user.userId) as Participant | undefined;

  if (!participant) {
    // Step 2: look up by email — links manually-added participants when they first log in
    // SWA sets userDetails to the UPN (e.g. john.doe@company.com), which matches the email
    // the admin entered when manually adding the participant.
    participant = db
      .prepare('SELECT * FROM participants WHERE LOWER(email) = LOWER(?)')
      .get(user.displayName) as Participant | undefined;

    if (participant) {
      // Link: store the real Entra object ID so future lookups hit Step 1
      db.prepare('UPDATE participants SET entra_id = ? WHERE id = ?')
        .run(user.userId, participant.id);
      participant = db
        .prepare('SELECT * FROM participants WHERE id = ?')
        .get(participant.id) as Participant;
    }
  }

  if (!participant) {
    // Step 3: auto-register new participant on first visit
    const result = db
      .prepare(
        'INSERT INTO participants (entra_id, name, email, in_hat, manual_previous_winner) VALUES (?, ?, ?, 1, 0)'
      )
      .run(user.userId, user.displayName, user.displayName);

    participant = db
      .prepare('SELECT * FROM participants WHERE id = ?')
      .get(result.lastInsertRowid) as Participant;
  } else {
    // Found — heal name; preserve existing in_hat (attendance-based)
    db.prepare('UPDATE participants SET name = ? WHERE entra_id = ?')
      .run(user.displayName, user.userId);

    participant = db
      .prepare('SELECT * FROM participants WHERE entra_id = ?')
      .get(user.userId) as Participant;
  }

  res.json(participant);
});

export default router;
