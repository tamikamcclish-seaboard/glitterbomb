import { Router, Request, Response } from 'express';
import { db } from '../db';

const router = Router();

function parseCoordinator(raw: string): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch { /* not JSON, treat as plain string */ }
  return raw.trim() ? [raw.trim()] : [];
}

function formatExerciseRow(row: any) {
  return {
    id: row.id,
    name: row.name,
    coordinator: parseCoordinator(row.coordinator).join(', '),
    startDate: row.start_date,
    endDate: row.end_date,
    readyByDate: row.ready_by_date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parsePlanData(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function formatFullExerciseRow(row: any) {
  return {
    ...formatExerciseRow(row),
    coordinator: parseCoordinator(row.coordinator),
    selectedApplications: [],
    selectedServers: {},
    applicationStatuses: {},
    applicationNotes: {},
    ...parsePlanData(row.plan_data),
  };
}

function sanitizeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function buildPlanData(body: any): string {
  return JSON.stringify({
    selectedApplications: Array.isArray(body.selectedApplications) ? body.selectedApplications : [],
    selectedServers: body.selectedServers && typeof body.selectedServers === 'object' && !Array.isArray(body.selectedServers) ? body.selectedServers : {},
    applicationStatuses: body.applicationStatuses && typeof body.applicationStatuses === 'object' && !Array.isArray(body.applicationStatuses) ? body.applicationStatuses : {},
    applicationNotes: body.applicationNotes && typeof body.applicationNotes === 'object' && !Array.isArray(body.applicationNotes) ? body.applicationNotes : {},
  });
}

// F1: List all exercises (summary only, no plan_data)
router.get('/', (_req: Request, res: Response) => {
  const rows = db.prepare(
    `SELECT id, name, coordinator, start_date, end_date, ready_by_date, notes, created_at, updated_at FROM exercises ORDER BY id DESC`
  ).all();
  res.json(rows.map(formatExerciseRow));
});

// F2: Get full exercise by id (includes parsed plan_data)
router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare(
    `SELECT * FROM exercises WHERE id = ?`
  ).get(req.params.id);

  if (!row) {
    res.status(404).json({ error: 'Exercise not found' });
    return;
  }

  res.json(formatFullExerciseRow(row));
});

// F3: Create exercise
router.post('/', (req: Request, res: Response) => {
  const name = sanitizeString(req.body.name);

  if (!name) {
    res.status(400).json({ error: 'Name is required and must be a non-empty string' });
    return;
  }

  const coordinator = Array.isArray(req.body.coordinator)
    ? JSON.stringify(req.body.coordinator.map((c: unknown) => typeof c === 'string' ? c.trim() : '').filter(Boolean))
    : sanitizeString(req.body.coordinator);
  const startDate = sanitizeString(req.body.startDate);
  const endDate = sanitizeString(req.body.endDate);
  const readyByDate = sanitizeString(req.body.readyByDate);
  const notes = sanitizeString(req.body.notes);
  const planData = buildPlanData(req.body);

  const result = db.prepare(
    `INSERT INTO exercises (name, coordinator, start_date, end_date, ready_by_date, notes, plan_data) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(name, coordinator, startDate, endDate, readyByDate, notes, planData);

  const created = db.prepare(
    `SELECT * FROM exercises WHERE id = ?`
  ).get(result.lastInsertRowid);

  res.status(201).json(formatFullExerciseRow(created));
});

// F4: Update exercise
router.put('/:id', (req: Request, res: Response) => {
  const existing = db.prepare(
    `SELECT id FROM exercises WHERE id = ?`
  ).get(req.params.id);

  if (!existing) {
    res.status(404).json({ error: 'Exercise not found' });
    return;
  }

  const name = sanitizeString(req.body.name);

  if (!name) {
    res.status(400).json({ error: 'Name is required and must be a non-empty string' });
    return;
  }

  const coordinator = Array.isArray(req.body.coordinator)
    ? JSON.stringify(req.body.coordinator.map((c: unknown) => typeof c === 'string' ? c.trim() : '').filter(Boolean))
    : sanitizeString(req.body.coordinator);
  const startDate = sanitizeString(req.body.startDate);
  const endDate = sanitizeString(req.body.endDate);
  const readyByDate = sanitizeString(req.body.readyByDate);
  const notes = sanitizeString(req.body.notes);
  const planData = buildPlanData(req.body);

  db.prepare(
    `UPDATE exercises SET name = ?, coordinator = ?, start_date = ?, end_date = ?, ready_by_date = ?, notes = ?, plan_data = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(name, coordinator, startDate, endDate, readyByDate, notes, planData, req.params.id);

  const updated = db.prepare(
    `SELECT * FROM exercises WHERE id = ?`
  ).get(req.params.id);

  res.json(formatFullExerciseRow(updated));
});

// F5: Delete exercise
router.delete('/:id', (req: Request, res: Response) => {
  const existing = db.prepare(
    `SELECT id FROM exercises WHERE id = ?`
  ).get(req.params.id);

  if (!existing) {
    res.status(404).json({ error: 'Exercise not found' });
    return;
  }

  db.prepare(
    `DELETE FROM exercises WHERE id = ?`
  ).run(req.params.id);

  res.status(204).send();
});

export default router;
