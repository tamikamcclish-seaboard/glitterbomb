import { Router } from 'express';
import { getDb } from '../db/setup';
import { requireAuth, requireAdmin } from '../middleware';
import { broadcastState } from '../socket/broadcast';
import type { Category } from '../types';

const router = Router();

function parsePositiveInt(value: string): number | null {
  const n = parseInt(value, 10);
  return Number.isInteger(n) && n > 0 && String(n) === value ? n : null;
}

function isUniquenessError(err: unknown): boolean {
  return (
    err instanceof Error &&
    (err.message.includes('UNIQUE constraint failed') ||
      (err as NodeJS.ErrnoException & { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE')
  );
}

// GET /api/categories
router.get('/', requireAuth, requireAdmin, (_req, res) => {
  const categories = getDb()
    .prepare('SELECT * FROM categories ORDER BY name ASC')
    .all() as Category[];
  res.json(categories);
});

// POST /api/categories
router.post('/', requireAuth, requireAdmin, (req, res) => {
  const { name } = req.body as { name?: unknown };

  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }

  const trimmedName = name.trim();

  try {
    const result = getDb()
      .prepare('INSERT INTO categories (name) VALUES (?)')
      .run(trimmedName);

    const created = getDb()
      .prepare('SELECT * FROM categories WHERE id = ?')
      .get(result.lastInsertRowid) as Category;

    broadcastState();
    res.status(201).json({ id: created.id, name: created.name });
  } catch (err) {
    if (isUniquenessError(err)) {
      res.status(409).json({ error: 'name_taken' });
      return;
    }
    throw err;
  }
});

// DELETE /api/categories/:id
router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(id) as Category | undefined;

  if (!existing) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(id);

  broadcastState();
  res.json({ ok: true });
});

// PUT /api/categories/:id
router.put('/:id', requireAuth, requireAdmin, (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (id === null) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM categories WHERE id = ?').get(id) as Category | undefined;

  if (!existing) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  const { name } = req.body as { name?: unknown };

  if (typeof name !== 'string' || name.trim().length === 0 || name.trim().length > 100) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }

  const trimmedName = name.trim();

  try {
    db.prepare('UPDATE categories SET name = ? WHERE id = ?').run(trimmedName, id);

    const updated = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Category;

    broadcastState();
    res.json({ id: updated.id, name: updated.name });
  } catch (err) {
    if (isUniquenessError(err)) {
      res.status(409).json({ error: 'name_taken' });
      return;
    }
    throw err;
  }
});

export default router;
