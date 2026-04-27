import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware';
import { getDb } from '../db/setup';
import type { HistoryEntry } from '../types';

const router = Router();

// GET /api/export/csv
router.get('/csv', requireAuth, requireAdmin, (_req, res) => {
  const rows = getDb()
    .prepare('SELECT * FROM history ORDER BY week ASC')
    .all() as HistoryEntry[];

  let csv = 'Week,Category,Winner\r\n';

  for (const row of rows) {
    let results: Record<string, { winner: string | null }> = {};
    try {
      results = JSON.parse(row.results) as Record<string, { winner: string | null }>;
    } catch {
      // malformed JSON — skip this row's results
    }
    for (const [category, data] of Object.entries(results)) {
      const winner = data.winner ?? '';
      csv += `${row.week},${category},${winner}\r\n`;
    }
  }

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="hat-voting-history.csv"');
  res.send(csv);
});

// GET /api/export/raw
router.get('/raw', requireAuth, requireAdmin, (_req, res) => {
  const rows = getDb()
    .prepare('SELECT * FROM history ORDER BY week ASC')
    .all() as HistoryEntry[];

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="hat-voting-history.json"');
  res.json(rows);
});

export default router;
