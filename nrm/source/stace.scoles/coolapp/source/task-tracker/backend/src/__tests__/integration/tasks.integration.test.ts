import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import type { Task, TaskSummary } from '../../types/task';

// ─── Mock repository layer (hoisted before imports) ──────────────────────
const mockFindAll = vi.hoisted(() => vi.fn());
const mockFindById = vi.hoisted(() => vi.fn());
const mockCreate = vi.hoisted(() => vi.fn());
const mockUpdate = vi.hoisted(() => vi.fn());
const mockUpdateStatus = vi.hoisted(() => vi.fn());
const mockDeleteById = vi.hoisted(() => vi.fn());
const mockGetSummary = vi.hoisted(() => vi.fn());

vi.mock('../../repositories/taskRepository', () => ({
  findAll: mockFindAll,
  findById: mockFindById,
  create: mockCreate,
  update: mockUpdate,
  updateStatus: mockUpdateStatus,
  deleteById: mockDeleteById,
  getSummary: mockGetSummary,
}));

// ─── Mock db connection (prevents real MySQL connections) ────────────────
vi.mock('../../db/connection', () => ({
  default: { execute: vi.fn() },
}));

// ─── Build an authenticated app with mocked auth ────────────────────────
import express from 'express';
import cors from 'cors';
import { authMiddleware } from '../../middleware/auth';
import { errorHandler } from '../../middleware/errorHandler';
import taskRoutes from '../../routes/tasks';
import userRoutes from '../../routes/users';

function createApp(options: { withAuth?: boolean } = {}) {
  const app = express();
  app.use(express.json());
  app.use(cors());

  if (options.withAuth) {
    // Use real auth middleware — requests without header will get 401
    app.use(authMiddleware);
  } else {
    // Inject a test user for all requests
    app.use((req, _res, next) => {
      req.user = {
        userId: 'test-uid-001',
        userDetails: 'Test User',
        identityProvider: 'aad',
        userRoles: ['authenticated'],
      };
      next();
    });
  }

  app.use(taskRoutes);
  app.use(userRoutes);
  app.use(errorHandler);
  return app;
}

// Helper to build a mock Task
function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: 'Integration test task',
    description: null,
    priority: 'Medium',
    status: 'To Do',
    assignee: null,
    due_date: null,
    created_by: 'Test User',
    created_at: '2026-03-26T00:00:00Z',
    updated_at: '2026-03-26T00:00:00Z',
    ...overrides,
  };
}

describe('Task API Integration Tests', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ────────────────────────────────────────────────────
  // CRUD Operations
  // ────────────────────────────────────────────────────
  describe('POST /api/tasks', () => {
    it('should create a task with valid input and return 201', async () => {
      // Arrange
      const created = buildTask({ title: 'New task' });
      mockCreate.mockResolvedValue(created);

      // Act
      const res = await request(app)
        .post('/api/tasks')
        .send({ title: 'New task', priority: 'High' });

      // Assert
      expect(res.status).toBe(201);
      expect(res.body.title).toBe('New task');
    });

    it('should return 400 when title is missing', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .send({ priority: 'High' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/title/i);
    });
  });

  describe('GET /api/tasks', () => {
    it('should return an array of tasks with 200', async () => {
      // Arrange
      const tasks = [buildTask(), buildTask({ id: 2, title: 'Second task' })];
      mockFindAll.mockResolvedValue(tasks);

      // Act
      const res = await request(app).get('/api/tasks');

      // Assert
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(2);
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('should return a task with 200 when ID exists', async () => {
      const task = buildTask({ id: 42 });
      mockFindById.mockResolvedValue(task);

      const res = await request(app).get('/api/tasks/42');

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(42);
    });

    it('should return 404 when task does not exist', async () => {
      mockFindById.mockResolvedValue(null);

      const res = await request(app).get('/api/tasks/999');

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });

    it('should return 400 for invalid (non-numeric) ID', async () => {
      const res = await request(app).get('/api/tasks/abc');

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Invalid task ID');
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('should update fields and return 200', async () => {
      // Arrange
      const existing = buildTask();
      const updated = buildTask({ title: 'Updated title' });
      mockFindById.mockResolvedValue(existing);
      mockUpdate.mockResolvedValue(updated);

      // Act
      const res = await request(app)
        .put('/api/tasks/1')
        .send({ title: 'Updated title' });

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated title');
    });

    it('should return 404 when task does not exist', async () => {
      mockFindById.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/tasks/999')
        .send({ title: 'Updated' });

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });
  });

  describe('PATCH /api/tasks/:id/status', () => {
    it('should return 200 for a valid status transition', async () => {
      // Arrange
      const existing = buildTask({ status: 'To Do' });
      const transitioned = buildTask({ status: 'In Progress' });
      mockFindById.mockResolvedValue(existing);
      mockUpdateStatus.mockResolvedValue(transitioned);

      // Act
      const res = await request(app)
        .patch('/api/tasks/1/status')
        .send({ status: 'In Progress' });

      // Assert
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('In Progress');
    });

    it('should return 400 for an invalid status transition', async () => {
      // Arrange — task is "To Do", trying to skip to "Done"
      const existing = buildTask({ status: 'To Do' });
      mockFindById.mockResolvedValue(existing);

      // Act
      const res = await request(app)
        .patch('/api/tasks/1/status')
        .send({ status: 'Done' });

      // Assert
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/cannot transition/i);
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('should return 204 when task is deleted', async () => {
      mockDeleteById.mockResolvedValue(true);

      const res = await request(app).delete('/api/tasks/1');

      expect(res.status).toBe(204);
    });

    it('should return 404 when task does not exist', async () => {
      mockDeleteById.mockResolvedValue(false);

      const res = await request(app).delete('/api/tasks/999');

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Task not found');
    });
  });

  // ────────────────────────────────────────────────────
  // Filter & Search
  // ────────────────────────────────────────────────────
  describe('GET /api/tasks — filters', () => {
    it('should pass status filter to the service', async () => {
      mockFindAll.mockResolvedValue([]);

      await request(app).get('/api/tasks?status=To Do');

      expect(mockFindAll).toHaveBeenCalledWith(
        expect.objectContaining({ status: ['To Do'] }),
      );
    });

    it('should pass search query to the service', async () => {
      mockFindAll.mockResolvedValue([]);

      await request(app).get('/api/tasks?search=keyword');

      expect(mockFindAll).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'keyword' }),
      );
    });

    it('should pass sort parameters to the service', async () => {
      mockFindAll.mockResolvedValue([]);

      await request(app).get('/api/tasks?sortBy=priority&sortOrder=asc');

      expect(mockFindAll).toHaveBeenCalledWith(
        expect.objectContaining({ sortBy: 'priority', sortOrder: 'asc' }),
      );
    });
  });

  // ────────────────────────────────────────────────────
  // Summary
  // ────────────────────────────────────────────────────
  describe('GET /api/tasks/summary', () => {
    it('should return 200 with TaskSummary object', async () => {
      // Arrange
      const summary: TaskSummary = {
        total: 10,
        todo: 4,
        inProgress: 3,
        done: 2,
        overdue: 1,
      };
      mockGetSummary.mockResolvedValue(summary);

      // Act
      const res = await request(app).get('/api/tasks/summary');

      // Assert
      expect(res.status).toBe(200);
      expect(res.body).toEqual(summary);
    });
  });

  // ────────────────────────────────────────────────────
  // Users
  // ────────────────────────────────────────────────────
  describe('GET /api/users', () => {
    it('should return 200 with array of 3 team members', async () => {
      const res = await request(app).get('/api/users');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(3);
      expect(res.body[0]).toHaveProperty('name');
      expect(res.body[0]).toHaveProperty('email');
    });
  });
});

// ────────────────────────────────────────────────────
// Auth — separate app with real auth middleware
// ────────────────────────────────────────────────────
describe('Auth Integration Tests', () => {
  const authApp = createApp({ withAuth: true });

  it('should return 401 when no auth header is provided', async () => {
    const res = await request(authApp).get('/api/tasks');

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/unauthorized/i);
  });
});
