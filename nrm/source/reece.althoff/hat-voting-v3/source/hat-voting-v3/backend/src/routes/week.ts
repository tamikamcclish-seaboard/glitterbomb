import { Router } from 'express';
import { getDb } from '../db/setup';
import { requireAuth, requireAdmin } from '../middleware';
import { broadcastState } from '../socket/broadcast';

const router = Router();

// All week endpoints require authentication and admin privileges
router.use(requireAuth, requireAdmin);

// POST /api/week/close
router.post('/close', (_req, res) => {
  const db = getDb();

  const drawnCount = (
    db.prepare('SELECT COUNT(*) as cnt FROM drawn').get() as { cnt: number }
  ).cnt;

  if (drawnCount === 0) {
    res.status(400).json({
      error: 'nothing_to_close',
      message: 'No participants have been drawn this week.',
    });
    return;
  }

  let previousWeek = 0;
  let drawnNames: string[] = [];
  let responseResults: Record<string, string | null> = {};

  db.transaction(() => {
    // Step 1: Read current_week
    const currentWeek = parseInt(
      (
        db
          .prepare('SELECT value FROM settings WHERE key = ?')
          .get('current_week') as { value: string }
      ).value,
      10
    );
    previousWeek = currentWeek;

    // Step 2: Read drawn participant names
    const drawnRows = db
      .prepare('SELECT participant_name FROM drawn ORDER BY draw_order ASC')
      .all() as { participant_name: string }[];
    drawnNames = drawnRows.map(r => r.participant_name);

    // Step 3: Compute winners per category
    const categories = db
      .prepare('SELECT id, name FROM categories ORDER BY id ASC')
      .all() as { id: number; name: string }[];

    // Storage format compatible with getPreviousWinnerNames(): { categoryName: { winner } }
    const storageResults: Record<string, { winner: string | null }> = {};
    responseResults = {};

    for (const cat of categories) {
      const votes = db
        .prepare('SELECT voted_for_name FROM votes WHERE category_id = ?')
        .all(cat.id) as { voted_for_name: string }[];

      let winner: string | null = null;

      if (votes.length > 0) {
        const tally = new Map<string, number>();
        for (const v of votes) {
          tally.set(v.voted_for_name, (tally.get(v.voted_for_name) ?? 0) + 1);
        }
        const maxCount = Math.max(...tally.values());
        const topNames = [...tally.entries()]
          .filter(([, count]) => count === maxCount)
          .map(([name]) => name)
          .sort((a, b) => a.localeCompare(b));
        winner = topNames[0] ?? null;
      }

      storageResults[cat.name] = { winner };
      responseResults[cat.name] = winner;
    }

    // Steps 6-12: Write operations
    db.prepare(
      'INSERT INTO history (week, drawn_names, results) VALUES (?, ?, ?)'
    ).run(currentWeek, JSON.stringify(drawnNames), JSON.stringify(storageResults));

    db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(
      String(currentWeek + 1),
      'current_week'
    );
    db.prepare("UPDATE settings SET value = '0' WHERE key = 'voting_open'").run();
    db.prepare("UPDATE settings SET value = '0' WHERE key = 'winners_announced'").run();

    db.prepare('DELETE FROM drawn').run();
    db.prepare('UPDATE participants SET in_hat = 0').run();
    db.prepare('DELETE FROM votes').run();
  })();

  broadcastState();

  res.json({
    week: previousWeek,
    drawn_names: drawnNames,
    results: responseResults,
  });
});

// POST /api/week/reset
router.post('/reset', (_req, res) => {
  const db = getDb();

  db.transaction(() => {
    db.prepare('DELETE FROM drawn').run();
    db.prepare('UPDATE participants SET in_hat = 0').run();
    db.prepare('DELETE FROM votes').run();
    db.prepare("UPDATE settings SET value = '0' WHERE key = 'voting_open'").run();
    db.prepare("UPDATE settings SET value = '0' WHERE key = 'winners_announced'").run();
  })();

  broadcastState();
  res.json({ ok: true });
});

// POST /api/week/wipe
router.post('/wipe', (_req, res) => {
  const db = getDb();

  db.transaction(() => {
    db.prepare('DELETE FROM history').run();
    db.prepare('DELETE FROM drawn').run();
    db.prepare('DELETE FROM participants').run();
    db.prepare('DELETE FROM votes').run();
    db.prepare('DELETE FROM categories').run();
    db.prepare("UPDATE settings SET value = '0' WHERE key = 'voting_open'").run();
    db.prepare("UPDATE settings SET value = '0' WHERE key = 'winners_announced'").run();
    db.prepare("UPDATE settings SET value = '1' WHERE key = 'current_week'").run();
    const insertCat = db.prepare('INSERT INTO categories (name) VALUES (?)');
    insertCat.run('Best Problem Framing / Business Judgement');
    insertCat.run('Strongest Ownership & Intent');
  })();

  broadcastState();
  res.json({ ok: true });
});

export default router;
