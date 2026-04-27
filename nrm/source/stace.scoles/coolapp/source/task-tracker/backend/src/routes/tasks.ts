import { Router, Request, Response, NextFunction } from 'express';
import * as taskService from '../services/taskService';
import { ValidationError } from '../services/taskService';
import { TaskFilters } from '../repositories/taskRepository';

const router = Router();

function parseId(raw: string | string[]): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = parseInt(value, 10);
  return isNaN(id) ? null : id;
}

function parseCommaSeparated(value: unknown): string[] | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) return undefined;
  return value.split(',').map((v) => v.trim()).filter(Boolean);
}

// GET /api/tasks — list with filters
router.get('/api/tasks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters: TaskFilters = {
      status: parseCommaSeparated(req.query.status),
      assignee: parseCommaSeparated(req.query.assignee),
      priority: parseCommaSeparated(req.query.priority),
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sortBy: req.query.sortBy as TaskFilters['sortBy'],
      sortOrder: req.query.sortOrder as TaskFilters['sortOrder'],
    };

    const tasks = await taskService.getAllTasks(filters);
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks/summary — dashboard counts
router.get('/api/tasks/summary', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await taskService.getTaskSummary();
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

// GET /api/tasks/:id — single task
router.get('/api/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'Invalid task ID' });
      return;
    }

    const task = await taskService.getTaskById(id);
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json(task);
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks — create
router.post('/api/tasks', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, description, priority, assignee, due_date } = req.body;
    const createdBy = req.user?.userDetails ?? 'Unknown';

    const task = await taskService.createTask(
      { title, description, priority, assignee, due_date },
      createdBy,
    );
    res.status(201).json(task);
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
});

// PUT /api/tasks/:id — update
router.put('/api/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'Invalid task ID' });
      return;
    }

    const { title, description, priority, assignee, due_date } = req.body;
    const task = await taskService.updateTask(id, {
      title,
      description,
      priority,
      assignee,
      due_date,
    });

    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json(task);
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
});

// PATCH /api/tasks/:id/status — transition status
router.patch('/api/tasks/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'Invalid task ID' });
      return;
    }

    const { status } = req.body;
    const task = await taskService.changeStatus(id, status);

    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json(task);
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
});

// DELETE /api/tasks/:id — delete
router.delete('/api/tasks/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: 'Invalid task ID' });
      return;
    }

    const deleted = await taskService.deleteTask(id);
    if (!deleted) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
